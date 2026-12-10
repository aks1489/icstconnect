import { Handler } from '@netlify/functions';
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { createClient } from '@supabase/supabase-js';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Content-Type': 'application/json',
};

const normId = (id?: string | null) => (id || '').replace(/^<|>$/g, '').trim().toLowerCase();

function formatImapError(err: any): string {
  if (!err) return 'Failed to synchronize mailbox from IMAP';
  if (err.authenticationFailed) {
    return `IMAP authentication failed (${err.responseText || 'Invalid credentials'}). Verify IMAP_USER / SMTP_USER and IMAP_PASS / SMTP_PASS in server environment variables.`;
  }
  if (err.responseText) {
    return `${err.message || 'IMAP error'}: ${err.responseText}${err.executedCommand ? ` (${err.executedCommand})` : ''}`;
  }
  return err.message || 'Failed to synchronize mailbox from IMAP';
}

function htmlToPlainText(html?: string | false): string {
  if (!html) return '';
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<\/h[1-6]>/gi, '\n\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<a\s+(?:[^>]*?\s+)?href="([^"]*)"[^>]*>(.*?)<\/a>/gi, '$2 ($1)')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n\s*\n\s*\n/g, '\n\n')
    .trim();
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function getTrashMailbox(client: ImapFlow): Promise<string> {
  try {
    const mailboxes = await client.list();
    const trash = mailboxes.find((m) => m.specialUse === '\\Trash');
    if (trash) return trash.path;
  } catch {}
  return '[Gmail]/Bin';
}

interface ExistingRecord {
  message_id: string;
  folder: string;
  is_starred: boolean;
  is_read: boolean;
}

const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers,
      body: '',
    };
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';
  const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

  const imapHost = (process.env.IMAP_HOST || 'imap.gmail.com').trim();
  const imapPort = parseInt(process.env.IMAP_PORT || '993', 10);
  const imapUser = (process.env.IMAP_USER || process.env.SMTP_USER || 'info@icstconnect.in').trim();
  const imapPass = (process.env.IMAP_PASS || process.env.SMTP_PASS || '').replace(/\s+/g, '');

  if (!imapUser || !imapPass) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, error: 'IMAP credentials not configured on server' }),
    };
  }

  // Pre-load existing records so sync preserves DB folders, read, and starred state
  const existingMap = new Map<string, ExistingRecord>();
  const supabaseInboxRows: ExistingRecord[] = [];
  if (supabase) {
    try {
      const { data: existingRows, error: preloadErr } = await supabase
        .from('institution_emails')
        .select('message_id, folder, is_starred, is_read');
      if (preloadErr) {
        console.warn('[mailbox-sync] Supabase pre-load error:', preloadErr.message);
      } else if (existingRows) {
        existingRows.forEach((r) => {
          const rec: ExistingRecord = {
            message_id: r.message_id,
            folder: r.folder,
            is_starred: Boolean(r.is_starred),
            is_read: Boolean(r.is_read),
          };
          existingMap.set(rec.message_id, rec);
          existingMap.set(normId(rec.message_id), rec);
          if (rec.folder === 'inbox') {
            supabaseInboxRows.push(rec);
          }
        });
      }
    } catch (e) {
      console.warn('[mailbox-sync] Supabase pre-load warning:', e);
    }
  }

  const client = new ImapFlow({
    host: imapHost,
    port: imapPort,
    secure: true,
    auth: {
      user: imapUser,
      pass: imapPass,
    },
    logger: false,
  });

  try {
    await client.connect();
    const trashFolder = await getTrashMailbox(client);
    const lock = await client.getMailboxLock('INBOX');
    let syncedCount = 0;
    const gmailInboxIds = new Set<string>();

    try {
      const mailboxStatus = client.mailbox;
      const totalMessages =
        typeof mailboxStatus === 'object' && mailboxStatus && 'exists' in mailboxStatus
          ? Number(mailboxStatus.exists) || 0
          : 0;

      if (totalMessages > 0) {
        // 1. Fetch lightweight metadata across ALL inbox messages so reverse sync never falsely trashes older mail
        const envelopeEntries: Array<{ uid: number; messageId: string; flags: Set<string> }> = [];
        for await (const meta of client.fetch('1:*', { envelope: true, flags: true, uid: true })) {
          const messageId = meta.envelope?.messageId || `msg-${meta.uid}`;
          const nid = normId(messageId);
          if (nid) gmailInboxIds.add(nid);
          gmailInboxIds.add(messageId);
          gmailInboxIds.add(String(meta.uid));
          envelopeEntries.push({
            uid: meta.uid,
            messageId,
            flags: meta.flags || new Set<string>(),
          });
        }

        // 2. Process the newest 50 messages; download full MIME source ONLY for messages not yet in DB
        const recentEntries = envelopeEntries.slice(-50);
        const uidsToDownloadSource: number[] = [];

        for (const entry of recentEntries) {
          const existing =
            existingMap.get(entry.messageId) || existingMap.get(normId(entry.messageId));

          if (existing?.folder === 'trash') {
            try {
              await client.messageMove(String(entry.uid), trashFolder, { uid: true });
            } catch {}
            continue;
          }

          if (!existing) {
            uidsToDownloadSource.push(entry.uid);
          } else if (supabase) {
            // Sync read/star flags cleanly if IMAP has them set without clobbering existing DB stars
            const imapRead = entry.flags.has('\\Seen');
            const imapStarred = entry.flags.has('\\Flagged');
            const nextStarred = existing.is_starred || imapStarred || existing.folder === 'starred';
            if (existing.is_read !== imapRead || existing.is_starred !== nextStarred) {
              const { error: updErr } = await supabase
                .from('institution_emails')
                .update({ is_read: imapRead, is_starred: nextStarred })
                .eq('message_id', existing.message_id);
              if (updErr) {
                console.warn('[mailbox-sync] Flag update warning:', updErr.message);
              }
            }
          }
        }

        if (uidsToDownloadSource.length > 0) {
          const fetchUidList = uidsToDownloadSource.join(',');
          const messagesStream = client.fetch(fetchUidList, {
            envelope: true,
            source: true,
            flags: true,
            uid: true,
          }, { uid: true });

          for await (const msg of messagesStream) {
            try {
              if (!msg.source) continue;
              const parsed = await simpleParser(msg.source);
              const messageId = parsed.messageId || msg.envelope?.messageId || `msg-${msg.uid}`;
              const currentNormId = normId(messageId);
              const envNormId = normId(msg.envelope?.messageId);

              gmailInboxIds.add(currentNormId);
              if (envNormId) gmailInboxIds.add(envNormId);

              const existing =
                existingMap.get(messageId) || existingMap.get(currentNormId);
              const targetFolder = existing?.folder || 'inbox';

              if (targetFolder === 'trash') {
                try {
                  await client.messageMove(String(msg.uid), trashFolder, { uid: true });
                } catch {}
                continue;
              }

              const fromAddress = parsed.from?.value?.[0]?.address || 'unknown@domain.com';
              const fromName = parsed.from?.value?.[0]?.name || fromAddress.split('@')[0];
              const toAddress = Array.isArray(parsed.to)
                ? parsed.to.map((t) => t.text).join(', ')
                : parsed.to?.text || imapUser;

              const subject = parsed.subject || '(No Subject)';
              const parsedHtml = typeof parsed.html === 'string' ? parsed.html : '';
              const textAsHtml = typeof parsed.textAsHtml === 'string' ? parsed.textAsHtml : '';
              const bodyHtml =
                parsedHtml ||
                textAsHtml ||
                `<p>${escapeHtml(parsed.text || '').replace(/\n/g, '<br/>')}</p>`;
              const bodyText = parsed.text || htmlToPlainText(parsedHtml);
              const snippet = bodyText.slice(0, 160).replace(/\s+/g, ' ').trim();
              const receivedAt = parsed.date || new Date();
              const isRead = msg.flags?.has('\\Seen') || false;
              const isStarred =
                Boolean(msg.flags?.has('\\Flagged')) ||
                Boolean(existing?.is_starred) ||
                targetFolder === 'starred';

              const emailRecord = {
                message_id: messageId,
                in_reply_to: parsed.inReplyTo || null,
                folder: targetFolder,
                from_name: fromName,
                from_email: fromAddress,
                to_email: toAddress,
                subject,
                snippet,
                body_html: bodyHtml,
                body_text: bodyText,
                has_attachments: Boolean(parsed.attachments && parsed.attachments.length > 0),
                attachments: (parsed.attachments || []).map((att) => ({
                  filename: att.filename || 'attachment',
                  contentType: att.contentType,
                  size: att.size,
                })),
                is_read: isRead,
                is_starred: isStarred,
                received_at: receivedAt.toISOString(),
              };

              if (supabase) {
                const { error: upsertErr } = await supabase
                  .from('institution_emails')
                  .upsert(emailRecord, { onConflict: 'message_id' });
                if (upsertErr) {
                  console.warn('[mailbox-sync] Upsert error:', upsertErr.message);
                }
              }

              syncedCount++;
            } catch (parseErr) {
              console.warn('[mailbox-sync] Error parsing message uid', msg.uid, parseErr);
            }
          }
        }
      }
    } finally {
      lock.release();
    }

    // Reverse sync check (safe because gmailInboxIds now reflects ALL messages in INBOX)
    const missingFromInbox = supabaseInboxRows.filter((r) => {
      const nid = normId(r.message_id);
      return !gmailInboxIds.has(nid) && !gmailInboxIds.has(r.message_id);
    });

    if (missingFromInbox.length > 0 && supabase) {
      console.log(`[Netlify reverse-sync] ${missingFromInbox.length} messages missing from Gmail INBOX`);
      for (const missing of missingFromInbox) {
        const { error: trashErr } = await supabase
          .from('institution_emails')
          .update({ folder: 'trash' })
          .eq('message_id', missing.message_id);
        if (trashErr) {
          console.warn('[Netlify reverse-sync] DB update warning:', trashErr.message);
        }
      }
    }

    await client.logout();

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        syncedCount,
        message: `Successfully synchronized ${syncedCount} new message${syncedCount === 1 ? '' : 's'} from IMAP`,
      }),
    };
  } catch (error: any) {
    try {
      await client.logout();
    } catch {}
    const formatted = formatImapError(error);
    console.error('Mailbox sync error:', formatted, error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: formatted,
      }),
    };
  }
};

export { handler };
