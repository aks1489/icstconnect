import { Handler } from '@netlify/functions';
import { ImapFlow } from 'imapflow';
import { createClient } from '@supabase/supabase-js';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Content-Type': 'application/json',
};

const normId = (id?: string | null) => (id || '').replace(/^<|>$/g, '').trim().toLowerCase();

async function getTrashMailbox(client: ImapFlow): Promise<string> {
  try {
    const mailboxes = await client.list();
    const trash = mailboxes.find((m) => m.specialUse === '\\Trash');
    if (trash) return trash.path;
  } catch {}
  return '[Gmail]/Bin';
}

async function findUidsByMessageId(client: ImapFlow, targetMessageIds: string[]): Promise<number[]> {
  if (!client.mailbox || typeof client.mailbox !== 'object' || !('exists' in client.mailbox)) {
    return [];
  }
  const total = Number(client.mailbox.exists) || 0;
  if (total === 0) return [];

  const matchedUids = new Set<number>();
  const targetNorms = new Set(targetMessageIds.map((id) => normId(id)).filter(Boolean));
  const rawUids = new Set(
    targetMessageIds
      .filter((id) => id.startsWith('msg-'))
      .map((id) => Number(id.replace(/^msg-/, '')))
      .filter((n) => Number.isFinite(n) && n > 0)
  );

  // Fast server-side IMAP HEADER Message-ID lookup
  for (const rawId of targetMessageIds) {
    const nid = normId(rawId);
    if (!nid || rawId.startsWith('msg-')) continue;
    try {
      const searchCandidates = [`<${nid}>`, nid];
      for (const candidate of searchCandidates) {
        const res = await client.search({ header: { 'message-id': candidate } }, { uid: true });
        if (Array.isArray(res)) {
          res.forEach((uid) => matchedUids.add(uid));
        }
      }
    } catch {}
  }

  rawUids.forEach((uid) => matchedUids.add(uid));

  // Fallback scan of the latest 100 messages if server-side search missed any
  if (matchedUids.size < targetMessageIds.length) {
    const range = total > 100 ? `${total - 99}:*` : '1:*';
    for await (const msg of client.fetch(range, { envelope: true, uid: true })) {
      const envNorm = normId(msg.envelope?.messageId);
      if (targetNorms.has(envNorm) || rawUids.has(msg.uid)) {
        matchedUids.add(msg.uid);
      }
    }
  }

  return Array.from(matchedUids);
}

async function executeImapAction(action: string, messageIds: string[], value = true) {
  const imapHost = (process.env.IMAP_HOST || 'imap.gmail.com').trim();
  const imapPort = parseInt(process.env.IMAP_PORT || '993', 10);
  const imapUser = (process.env.IMAP_USER || process.env.SMTP_USER || 'info@icstconnect.in').trim();
  const imapPass = (process.env.IMAP_PASS || process.env.SMTP_PASS || '').replace(/\s+/g, '');

  if (!imapUser || !imapPass) return;

  const client = new ImapFlow({
    host: imapHost,
    port: imapPort,
    secure: true,
    auth: { user: imapUser, pass: imapPass },
    logger: false,
  });

  try {
    await client.connect();
    const trashFolder = await getTrashMailbox(client);

    if (action === 'trash') {
      const lock = await client.getMailboxLock('INBOX');
      try {
        const uids = await findUidsByMessageId(client, messageIds);
        if (uids.length > 0) {
          await client.messageMove(uids.join(','), trashFolder, { uid: true });
        }
      } finally {
        lock.release();
      }
    } else if (action === 'restore') {
      const lock = await client.getMailboxLock(trashFolder);
      try {
        const uids = await findUidsByMessageId(client, messageIds);
        if (uids.length > 0) {
          await client.messageMove(uids.join(','), 'INBOX', { uid: true });
        }
      } finally {
        lock.release();
      }
    } else if (action === 'delete_permanent') {
      const binLock = await client.getMailboxLock(trashFolder);
      try {
        const uids = await findUidsByMessageId(client, messageIds);
        if (uids.length > 0) {
          await client.messageDelete(uids.join(','), { uid: true });
        }
      } finally {
        binLock.release();
      }

      const inboxLock = await client.getMailboxLock('INBOX');
      try {
        const uids = await findUidsByMessageId(client, messageIds);
        if (uids.length > 0) {
          await client.messageDelete(uids.join(','), { uid: true });
        }
      } finally {
        inboxLock.release();
      }

      try {
        const allLock = await client.getMailboxLock('[Gmail]/All Mail');
        try {
          const uids = await findUidsByMessageId(client, messageIds);
          if (uids.length > 0) {
            await client.messageDelete(uids.join(','), { uid: true });
          }
        } finally {
          allLock.release();
        }
      } catch (allErr: any) {
        console.warn('[Netlify mailbox-action All Mail warning]:', allErr.message);
      }
    } else if (action === 'empty_trash') {
      const lock = await client.getMailboxLock(trashFolder);
      try {
        const total =
          client.mailbox && typeof client.mailbox === 'object' && 'exists' in client.mailbox
            ? Number(client.mailbox.exists) || 0
            : 0;
        if (total > 0) {
          await client.messageDelete('1:*');
        }
      } finally {
        lock.release();
      }
    } else if (action === 'read' || action === 'unread') {
      const isRead = action === 'read' ? value !== false : false;
      const lock = await client.getMailboxLock('INBOX');
      try {
        const uids = await findUidsByMessageId(client, messageIds);
        if (uids.length > 0) {
          if (isRead) {
            await client.messageFlagsAdd(uids.join(','), ['\\Seen'], { uid: true });
          } else {
            await client.messageFlagsRemove(uids.join(','), ['\\Seen'], { uid: true });
          }
        }
      } finally {
        lock.release();
      }
    } else if (action === 'star' || action === 'unstar') {
      const isStarred = action === 'star' ? value !== false : false;
      const mailboxesToCheck = ['INBOX', '[Gmail]/Sent Mail'];
      for (const box of mailboxesToCheck) {
        try {
          const lock = await client.getMailboxLock(box);
          try {
            const uids = await findUidsByMessageId(client, messageIds);
            if (uids.length > 0) {
              if (isStarred) {
                await client.messageFlagsAdd(uids.join(','), ['\\Flagged'], { uid: true });
              } else {
                await client.messageFlagsRemove(uids.join(','), ['\\Flagged'], { uid: true });
              }
            }
          } finally {
            lock.release();
          }
        } catch {}
      }
    }

    await client.logout();
  } catch (err: any) {
    try {
      await client.logout();
    } catch {}
    console.warn('[Netlify mailbox-action IMAP warning]:', err.message);
  }
}

const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers,
      body: '',
    };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ success: false, error: 'Method Not Allowed' }),
    };
  }

  let body: any = {};
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ success: false, error: 'Invalid JSON body' }),
    };
  }

  const { messageId, messageIds, action, value } = body;
  if (!action) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ success: false, error: 'action required' }),
    };
  }

  const targetIds: string[] = Array.isArray(messageIds)
    ? messageIds.filter((id): id is string => typeof id === 'string' && id.length > 0)
    : typeof messageId === 'string' && messageId.length > 0
      ? [messageId]
      : [];

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';
  const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

  try {
    if (action === 'delete_permanent') {
      if (targetIds.length === 0) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ success: false, error: 'messageId or messageIds required' }),
        };
      }
      if (supabase) {
        const { error: delErr } = await supabase
          .from('institution_emails')
          .delete()
          .in('message_id', targetIds);
        if (delErr) {
          console.warn('[Netlify mailbox-action delete_permanent DB error]:', delErr.message);
        }
      }
      await executeImapAction('delete_permanent', targetIds);
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true, message: 'Message(s) permanently deleted' }),
      };
    }

    if (action === 'empty_trash') {
      if (supabase) {
        const { error: emptyErr } = await supabase
          .from('institution_emails')
          .delete()
          .eq('folder', 'trash');
        if (emptyErr) {
          console.warn('[Netlify mailbox-action empty_trash DB error]:', emptyErr.message);
        }
      }
      await executeImapAction('empty_trash', []);
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true, message: 'Trash emptied permanently' }),
      };
    }

    if (targetIds.length === 0) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ success: false, error: 'messageId or messageIds required' }),
      };
    }

    const updateData: Record<string, any> = {};
    if (action === 'read') updateData.is_read = value !== false;
    if (action === 'unread') updateData.is_read = false;
    if (action === 'star') updateData.is_starred = value !== false;
    if (action === 'unstar') updateData.is_starred = false;
    if (action === 'trash') updateData.folder = 'trash';
    if (action === 'restore') updateData.folder = 'inbox';

    if (supabase && Object.keys(updateData).length > 0) {
      const { error: updErr } = await supabase
        .from('institution_emails')
        .update(updateData)
        .in('message_id', targetIds);
      if (updErr) {
        console.warn('[Netlify mailbox-action update DB error]:', updErr.message);
      }
    }

    if (['trash', 'restore', 'read', 'unread', 'star', 'unstar'].includes(action)) {
      await executeImapAction(action, targetIds, value);
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true, message: `Action ${action} updated` }),
    };
  } catch (error: any) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, error: error.message || 'Action failed' }),
    };
  }
};

export { handler };
