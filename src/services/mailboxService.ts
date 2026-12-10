import { supabase } from '../lib/supabase';

export interface MailboxMessage {
    id?: string;
    message_id: string;
    in_reply_to?: string | null;
    thread_id?: string | null;
    folder: 'inbox' | 'sent' | 'starred' | 'trash';
    from_name: string;
    from_email: string;
    to_email: string;
    subject: string;
    snippet?: string;
    body_html?: string;
    body_text?: string;
    has_attachments?: boolean;
    attachments?: Array<{
        filename: string;
        contentType?: string;
        size?: number;
    }>;
    is_read: boolean;
    is_starred: boolean;
    received_at: string;
}

export interface MailboxResponse {
    success: boolean;
    folder: string;
    total: number;
    unreadCount: number;
    messages: MailboxMessage[];
    error?: string;
}

export interface SendMailboxPayload {
    to: string;
    subject: string;
    html: string;
    text?: string;
    inReplyTo?: string;
    references?: string;
}

async function parseJsonSafe(res: Response): Promise<any> {
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
        const text = await res.text().catch(() => '');
        return {
            success: false,
            error: res.ok
                ? 'Unexpected non-JSON response from mailbox endpoint'
                : `HTTP ${res.status}: ${text.slice(0, 120) || 'Mailbox service error'}`,
        };
    }
    return res.json().catch(() => ({ success: false, error: `HTTP ${res.status}: Invalid JSON response` }));
}

export const fetchMailbox = async (folder: string = 'inbox', search: string = ''): Promise<MailboxResponse> => {
    const cleanSearch = search.trim().replace(/[(),]/g, ' ').trim();

    // 1. First attempt: Direct Supabase query
    try {
        let query = supabase
            .from('institution_emails')
            .select('*')
            .order('received_at', { ascending: false });

        if (folder === 'starred') {
            query = query.eq('is_starred', true).neq('folder', 'trash');
        } else {
            query = query.eq('folder', folder);
        }

        if (cleanSearch) {
            query = query.or(
                `subject.ilike.%${cleanSearch}%,from_name.ilike.%${cleanSearch}%,from_email.ilike.%${cleanSearch}%,to_email.ilike.%${cleanSearch}%,snippet.ilike.%${cleanSearch}%`
            );
        }

        const [{ data, error }, { count: unreadCount }] = await Promise.all([
            query.limit(50),
            supabase
                .from('institution_emails')
                .select('*', { count: 'exact', head: true })
                .eq('folder', 'inbox')
                .eq('is_read', false),
        ]);

        if (!error && data) {
            return {
                success: true,
                folder,
                total: data.length,
                unreadCount: unreadCount || 0,
                messages: data as MailboxMessage[],
            };
        }
    } catch (e) {
        console.warn('[mailboxService] Supabase direct query fallback:', e);
    }

    // 2. Secondary fallback: local/serverless API endpoint
    try {
        const queryParams = new URLSearchParams({ folder });
        if (cleanSearch) queryParams.set('search', cleanSearch);

        const res = await fetch(`/api/mailbox/messages?${queryParams.toString()}`);
        const data = await parseJsonSafe(res);
        if (!res.ok || data.success === false) {
            return {
                success: false,
                folder,
                total: 0,
                unreadCount: 0,
                messages: [],
                error: data.error || `HTTP ${res.status}: Failed to load messages`,
            };
        }
        return data;
    } catch (err: any) {
        return {
            success: false,
            folder,
            total: 0,
            unreadCount: 0,
            messages: [],
            error: err.message || 'Failed to reach mailbox service',
        };
    }
};

export const syncMailbox = async (): Promise<{ success: boolean; message?: string; error?: string }> => {
    try {
        const res = await fetch('/api/mailbox/sync', { method: 'POST' });
        const data = await parseJsonSafe(res);
        if (!res.ok && data.success !== false) {
            return { success: false, error: data.error || `HTTP ${res.status}: Sync failed` };
        }
        return data;
    } catch (err: any) {
        return { success: false, error: err.message || 'Sync network error' };
    }
};

export const sendMailboxMessage = async (payload: SendMailboxPayload): Promise<{ success: boolean; messageId?: string; error?: string }> => {
    try {
        const res = await fetch('/api/mailbox/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const data = await parseJsonSafe(res);
        if (!res.ok && data.success !== false) {
            return { success: false, error: data.error || `HTTP ${res.status}: Failed to dispatch email` };
        }
        return data;
    } catch (err: any) {
        return { success: false, error: err.message || 'Error dispatching message' };
    }
};

export const updateMailAction = async (
    messageId: string,
    action: 'read' | 'unread' | 'star' | 'unstar' | 'trash' | 'restore' | 'delete_permanent' | 'empty_trash',
    value?: boolean
): Promise<{ success: boolean; error?: string }> => {
    // 1. Direct Supabase operation
    try {
        if (action === 'delete_permanent') {
            const { error } = await supabase
                .from('institution_emails')
                .delete()
                .eq('message_id', messageId);
            if (error) console.warn('[mailboxService] Direct delete warning:', error.message);
        } else if (action === 'empty_trash') {
            const { error } = await supabase
                .from('institution_emails')
                .delete()
                .eq('folder', 'trash');
            if (error) console.warn('[mailboxService] Direct empty_trash warning:', error.message);
        } else {
            const updateData: Record<string, any> = {};
            if (action === 'read') updateData.is_read = value !== false;
            if (action === 'unread') updateData.is_read = false;
            if (action === 'star') updateData.is_starred = value !== false;
            if (action === 'unstar') updateData.is_starred = false;
            if (action === 'trash') updateData.folder = 'trash';
            if (action === 'restore') updateData.folder = 'inbox';

            if (Object.keys(updateData).length > 0) {
                const { error } = await supabase
                    .from('institution_emails')
                    .update(updateData)
                    .eq('message_id', messageId);
                if (error) console.warn('[mailboxService] Direct update warning:', error.message);
            }
        }
    } catch (dbErr) {
        console.warn('[mailboxService] Direct update warning:', dbErr);
    }

    // 2. Sync with backend server / IMAP
    try {
        const res = await fetch('/api/mailbox/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messageId, action, value }),
        });
        const data = await parseJsonSafe(res);
        if (!res.ok || data.success === false) {
            return { success: false, error: data.error || `HTTP ${res.status}: Server action failed` };
        }
        return data;
    } catch (err: any) {
        return { success: false, error: err.message || 'Server action failed' };
    }
};

export const batchMailAction = async (
    messageIds: string[],
    action: 'read' | 'unread' | 'star' | 'unstar' | 'trash' | 'restore' | 'delete_permanent',
    value?: boolean
): Promise<{ success: boolean; error?: string }> => {
    if (!messageIds || messageIds.length === 0) return { success: true };

    // 1. Direct Supabase batch execution
    try {
        if (action === 'delete_permanent') {
            const { error } = await supabase
                .from('institution_emails')
                .delete()
                .in('message_id', messageIds);
            if (error) console.warn('[mailboxService] batch delete warning:', error.message);
        } else {
            const updateData: Record<string, any> = {};
            if (action === 'read') updateData.is_read = value !== false;
            if (action === 'unread') updateData.is_read = false;
            if (action === 'star') updateData.is_starred = value !== false;
            if (action === 'unstar') updateData.is_starred = false;
            if (action === 'trash') updateData.folder = 'trash';
            if (action === 'restore') updateData.folder = 'inbox';

            if (Object.keys(updateData).length > 0) {
                const { error } = await supabase
                    .from('institution_emails')
                    .update(updateData)
                    .in('message_id', messageIds);
                if (error) console.warn('[mailboxService] batch update warning:', error.message);
            }
        }
    } catch (dbErr) {
        console.warn('[mailboxService] batch direct update warning:', dbErr);
    }

    // 2. Single-connection batch IMAP sync via server
    try {
        const res = await fetch('/api/mailbox/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messageIds, action, value }),
        });
        const data = await parseJsonSafe(res);
        if (!res.ok || data.success === false) {
            return { success: false, error: data.error || `HTTP ${res.status}: Batch server action failed` };
        }
        return data;
    } catch (err: any) {
        return { success: false, error: err.message || 'Batch server action failed' };
    }
};

/**
 * Real-time Postgres subscription to institution_emails table.
 * Automatically notifies callback when any email arrives, changes folder, or updates read/star state.
 */
export const subscribeToMailboxChanges = (onUpdate: (payload: any) => void) => {
    const channel = supabase
        .channel('institution_emails_realtime_' + Math.random().toString(36).substring(2, 7))
        .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'institution_emails' },
            (payload) => {
                onUpdate(payload);
            }
        )
        .subscribe();

    return () => {
        supabase.removeChannel(channel);
    };
};
