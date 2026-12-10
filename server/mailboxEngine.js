import nodemailer from 'nodemailer'
import dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'
import { ImapFlow } from 'imapflow'
import { simpleParser } from 'mailparser'

dotenv.config()

// Lazy Supabase client factory
let _supabase = null
export const getSupabaseClient = () => {
    if (!_supabase) {
        const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
        const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
        if (supabaseUrl && supabaseAnonKey) {
            _supabase = createClient(supabaseUrl, supabaseAnonKey)
        }
    }
    return _supabase
}

// In-memory fallback message cache if Supabase table is pending or inaccessible
export const inMemoryMailbox = new Map()
export const permanentlyDeletedIds = new Set()

export const normId = (id) => (id || '').replace(/^<|>$/g, '').trim().toLowerCase()

function escapeHtml(str = '') {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
}

export const getTransporter = () => {
    const user = (process.env.SMTP_USER || '').trim()
    const pass = process.env.SMTP_PASS ? process.env.SMTP_PASS.replace(/\s+/g, '') : ''
    if (!user || !pass) {
        throw new Error('SMTP credentials (SMTP_USER / SMTP_PASS) are not configured on server')
    }
    const port = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 465
    return nodemailer.createTransport({
        host: (process.env.SMTP_HOST || 'smtp.gmail.com').trim(),
        port,
        secure: port === 465,
        auth: { user, pass }
    })
}

export const getImapClient = () => {
    const user = (process.env.IMAP_USER || process.env.SMTP_USER || '').trim()
    const pass = (process.env.IMAP_PASS || process.env.SMTP_PASS || '').replace(/\s+/g, '')
    if (!user || !pass) {
        throw new Error('IMAP credentials (IMAP_USER / IMAP_PASS) are not configured on server')
    }
    return new ImapFlow({
        host: (process.env.IMAP_HOST || 'imap.gmail.com').trim(),
        port: parseInt(process.env.IMAP_PORT || '993', 10),
        secure: true,
        auth: { user, pass },
        logger: false
    })
}

export function formatImapError(err) {
    if (!err) return 'IMAP command failed'
    if (err.authenticationFailed) {
        return `IMAP authentication failed (${err.responseText || 'Invalid credentials'}). Verify IMAP_USER / SMTP_USER and IMAP_PASS / SMTP_PASS.`
    }
    if (err.responseText) {
        return `${err.message || 'IMAP error'}: ${err.responseText}${err.executedCommand ? ` (${err.executedCommand})` : ''}`
    }
    return err.message || 'IMAP command failed'
}

// Cached Gmail special folder paths
export const resolvedFolders = {
    inbox: 'INBOX',
    trash: '[Gmail]/Bin',
    all: '[Gmail]/All Mail',
    sent: '[Gmail]/Sent Mail',
    starred: '[Gmail]/Starred'
}

let foldersDetected = false
export async function detectGmailFolders(client) {
    if (foldersDetected) return resolvedFolders
    try {
        const list = await client.list()
        for (const m of list) {
            if (m.specialUse === '\\Trash') resolvedFolders.trash = m.path
            else if (m.specialUse === '\\All') resolvedFolders.all = m.path
            else if (m.specialUse === '\\Sent') resolvedFolders.sent = m.path
            else if (m.specialUse === '\\Flagged') resolvedFolders.starred = m.path
        }
        foldersDetected = true
    } catch (e) {
        console.warn('[mailboxEngine] Folder detection fallback to defaults:', e.message)
    }
    return resolvedFolders
}

export function htmlToPlainText(html) {
    if (!html) return ''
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
        .trim()
}

/**
 * Fast server-side IMAP search for one or many message IDs with fallback scan
 */
async function findUidsInMailbox(client, targetMessageIds) {
    if (!client.mailbox || (client.mailbox.exists || 0) === 0) return []
    const ids = Array.isArray(targetMessageIds) ? targetMessageIds.filter(Boolean) : [targetMessageIds].filter(Boolean)
    if (ids.length === 0) return []

    const matchedUids = new Set()
    const targetNorms = new Set(ids.map(normId).filter(Boolean))
    const rawUids = new Set(
        ids
            .filter(id => id.startsWith('msg-'))
            .map(id => Number(id.replace(/^msg-/, '')))
            .filter(n => Number.isFinite(n) && n > 0)
    )

    for (const rawId of ids) {
        const nid = normId(rawId)
        if (!nid || rawId.startsWith('msg-')) continue
        try {
            for (const candidate of [`<${nid}>`, nid]) {
                const res = await client.search({ header: { 'message-id': candidate } }, { uid: true })
                if (Array.isArray(res)) {
                    res.forEach(uid => matchedUids.add(uid))
                }
            }
        } catch {}
    }

    rawUids.forEach(uid => matchedUids.add(uid))

    if (matchedUids.size < ids.length) {
        const total = client.mailbox.exists || 0
        const range = total > 100 ? `${total - 99}:*` : '1:*'
        for await (const msg of client.fetch(range, { envelope: true, uid: true })) {
            const envNorm = normId(msg.envelope?.messageId)
            if (targetNorms.has(envNorm) || rawUids.has(msg.uid)) {
                matchedUids.add(msg.uid)
            }
        }
    }

    return Array.from(matchedUids)
}

// ==============================================================================
// 1. EXECUTE IMAP ACTION (Single or Batch: Trash, Restore, Delete, Empty, Read, Star)
// ==============================================================================
export async function executeImapAction(action, messageIdOrIds, value = true) {
    let client = null
    const targetIds = Array.isArray(messageIdOrIds)
        ? messageIdOrIds.filter(Boolean)
        : messageIdOrIds
            ? [messageIdOrIds]
            : []

    try {
        client = getImapClient()
        await client.connect()
        await detectGmailFolders(client)

        const trashFolder = resolvedFolders.trash || '[Gmail]/Bin'
        const allMailFolder = resolvedFolders.all || '[Gmail]/All Mail'
        const sentFolder = resolvedFolders.sent || '[Gmail]/Sent Mail'

        if (action === 'trash') {
            let moved = 0
            const inboxLock = await client.getMailboxLock('INBOX')
            try {
                const uids = await findUidsInMailbox(client, targetIds)
                if (uids.length > 0) {
                    try {
                        await client.messageMove(uids.join(','), trashFolder, { uid: true })
                        moved = uids.length
                    } catch {
                        const altTrash = trashFolder === '[Gmail]/Bin' ? '[Gmail]/Trash' : '[Gmail]/Bin'
                        await client.messageMove(uids.join(','), altTrash, { uid: true })
                        moved = uids.length
                    }
                }
            } finally {
                inboxLock.release()
            }

            if (moved < targetIds.length) {
                try {
                    const allLock = await client.getMailboxLock(allMailFolder)
                    try {
                        const uids = await findUidsInMailbox(client, targetIds)
                        if (uids.length > 0) {
                            await client.messageMove(uids.join(','), trashFolder, { uid: true })
                        }
                    } finally {
                        allLock.release()
                    }
                } catch (allErr) {
                    console.warn('[mailboxEngine] All Mail check error:', allErr.message)
                }
            }
        } else if (action === 'restore') {
            const trashLock = await client.getMailboxLock(trashFolder)
            try {
                const uids = await findUidsInMailbox(client, targetIds)
                if (uids.length > 0) {
                    await client.messageMove(uids.join(','), 'INBOX', { uid: true })
                }
            } finally {
                trashLock.release()
            }
        } else if (action === 'delete_permanent') {
            targetIds.forEach(id => {
                permanentlyDeletedIds.add(id)
                permanentlyDeletedIds.add(normId(id))
            })

            try {
                const binLock = await client.getMailboxLock(trashFolder)
                try {
                    const uids = await findUidsInMailbox(client, targetIds)
                    if (uids.length > 0) {
                        await client.messageDelete(uids.join(','), { uid: true })
                    }
                } finally {
                    binLock.release()
                }
            } catch (binErr) {
                console.warn('[mailboxEngine] Trash folder check error:', binErr.message)
            }

            try {
                const inboxLock = await client.getMailboxLock('INBOX')
                try {
                    const uids = await findUidsInMailbox(client, targetIds)
                    if (uids.length > 0) {
                        try {
                            await client.messageMove(uids.join(','), trashFolder, { uid: true })
                        } catch {}
                        await client.messageDelete(uids.join(','), { uid: true })
                    }
                } finally {
                    inboxLock.release()
                }
            } catch (inboxErr) {
                console.warn('[mailboxEngine] INBOX purge error:', inboxErr.message)
            }

            try {
                const allLock = await client.getMailboxLock(allMailFolder)
                try {
                    const uids = await findUidsInMailbox(client, targetIds)
                    if (uids.length > 0) {
                        await client.messageDelete(uids.join(','), { uid: true })
                    }
                } finally {
                    allLock.release()
                }
            } catch (allErr) {
                console.warn('[mailboxEngine] All Mail purge check error:', allErr.message)
            }
        } else if (action === 'empty_trash') {
            try {
                const lock = await client.getMailboxLock(trashFolder)
                try {
                    const total = client.mailbox.exists || 0
                    if (total > 0) {
                        await client.messageDelete('1:*')
                    }
                } finally {
                    lock.release()
                }
            } catch (binErr) {
                console.warn('[mailboxEngine] Empty trash error on', trashFolder, binErr.message)
            }
        } else if (action === 'read' || action === 'unread') {
            const isRead = action === 'read' ? value !== false : false
            const lock = await client.getMailboxLock('INBOX')
            try {
                const uids = await findUidsInMailbox(client, targetIds)
                if (uids.length > 0) {
                    if (isRead) {
                        await client.messageFlagsAdd(uids.join(','), ['\\Seen'], { uid: true })
                    } else {
                        await client.messageFlagsRemove(uids.join(','), ['\\Seen'], { uid: true })
                    }
                }
            } finally {
                lock.release()
            }
        } else if (action === 'star' || action === 'unstar') {
            const isStarred = action === 'star' ? value !== false : false
            for (const box of ['INBOX', sentFolder]) {
                try {
                    const lock = await client.getMailboxLock(box)
                    try {
                        const uids = await findUidsInMailbox(client, targetIds)
                        if (uids.length > 0) {
                            if (isStarred) {
                                await client.messageFlagsAdd(uids.join(','), ['\\Flagged'], { uid: true })
                            } else {
                                await client.messageFlagsRemove(uids.join(','), ['\\Flagged'], { uid: true })
                            }
                        }
                    } finally {
                        lock.release()
                    }
                } catch {}
            }
        }

        await client.logout()
        return { success: true }
    } catch (e) {
        if (client) {
            try { await client.logout() } catch {}
        }
        console.warn('[mailboxEngine executeImapAction warning]:', e.message)
        return { success: false, error: e.message }
    }
}

// ==============================================================================
// 2. BI-DIRECTIONAL MAILBOX SYNC ENGINE (Inbound & Safe Reverse Sync)
// ==============================================================================
let isSyncRunning = false
let lastSyncTimestamp = Date.now()

export async function performImapSync() {
    if (isSyncRunning) {
        return { success: true, syncedCount: 0, skipped: true, message: 'Sync already in progress' }
    }

    isSyncRunning = true
    let client = null
    let syncedCount = 0
    const supabase = getSupabaseClient()

    try {
        // Fetch existing records from Supabase (preserve folder, star, read state)
        const existingMap = new Map()
        const supabaseInboxRows = []

        if (supabase) {
            try {
                const { data: existingRows, error: dbReadErr } = await supabase
                    .from('institution_emails')
                    .select('message_id, folder, is_starred, is_read')

                if (dbReadErr) {
                    console.warn('[mailboxEngine sync] Supabase existing check error:', dbReadErr.message)
                } else if (existingRows) {
                    existingRows.forEach(r => {
                        const nid = normId(r.message_id)
                        existingMap.set(r.message_id, r)
                        existingMap.set(nid, r)
                        if (r.folder === 'inbox') {
                            supabaseInboxRows.push(r)
                        }
                    })
                }
            } catch (dbReadErr) {
                console.warn('[mailboxEngine sync] Supabase existing check error:', dbReadErr.message)
            }
        }

        client = getImapClient()
        await client.connect()
        await detectGmailFolders(client)

        const trashFolder = resolvedFolders.trash || '[Gmail]/Bin'
        const gmailInboxIds = new Set()

        // --------------------------------------------------------------------------
        // Phase 1: Lightweight Metadata Scan across ALL INBOX messages,
        // then download MIME source ONLY for newly arrived messages
        // --------------------------------------------------------------------------
        const inboxLock = await client.getMailboxLock('INBOX')
        try {
            const mailboxStatus = client.mailbox
            const totalMessages = mailboxStatus.exists || 0

            if (totalMessages > 0) {
                const envelopeEntries = []
                for await (const meta of client.fetch('1:*', { envelope: true, flags: true, uid: true })) {
                    const messageId = meta.envelope?.messageId || `msg-${meta.uid}`
                    const nid = normId(messageId)
                    if (nid) gmailInboxIds.add(nid)
                    gmailInboxIds.add(messageId)
                    gmailInboxIds.add(String(meta.uid))
                    envelopeEntries.push({
                        uid: meta.uid,
                        messageId,
                        flags: meta.flags || new Set()
                    })
                }

                const recentEntries = envelopeEntries.slice(-50)
                const uidsToDownloadSource = []

                for (const entry of recentEntries) {
                    const nid = normId(entry.messageId)
                    if (permanentlyDeletedIds.has(entry.messageId) || permanentlyDeletedIds.has(nid)) {
                        try {
                            await client.messageDelete(String(entry.uid), { uid: true })
                        } catch {}
                        continue
                    }

                    const existing = existingMap.get(entry.messageId) || existingMap.get(nid)
                    if (existing?.folder === 'trash') {
                        try {
                            await client.messageMove(String(entry.uid), trashFolder, { uid: true })
                        } catch {}
                        continue
                    }

                    if (!existing) {
                        uidsToDownloadSource.push(entry.uid)
                    } else if (supabase) {
                        const imapRead = entry.flags.has('\\Seen')
                        const imapStarred = entry.flags.has('\\Flagged')
                        const nextStarred = Boolean(existing.is_starred) || imapStarred || existing.folder === 'starred'
                        if (Boolean(existing.is_read) !== imapRead || Boolean(existing.is_starred) !== nextStarred) {
                            const { error: updErr } = await supabase
                                .from('institution_emails')
                                .update({ is_read: imapRead, is_starred: nextStarred })
                                .eq('message_id', existing.message_id)
                            if (updErr) {
                                console.warn('[mailboxEngine sync] Flag update warning:', updErr.message)
                            }
                        }
                    }
                }

                if (uidsToDownloadSource.length > 0) {
                    const messagesStream = client.fetch(uidsToDownloadSource.join(','), {
                        envelope: true,
                        source: true,
                        flags: true,
                        uid: true
                    }, { uid: true })

                    for await (const msg of messagesStream) {
                        try {
                            if (!msg.source) continue
                            const parsed = await simpleParser(msg.source)
                            const messageId = parsed.messageId || msg.envelope?.messageId || `msg-${msg.uid}`
                            const currentNormId = normId(messageId)
                            const envNormId = normId(msg.envelope?.messageId)

                            gmailInboxIds.add(currentNormId)
                            if (envNormId) gmailInboxIds.add(envNormId)

                            if (permanentlyDeletedIds.has(messageId) || permanentlyDeletedIds.has(currentNormId) || permanentlyDeletedIds.has(envNormId)) {
                                try {
                                    await client.messageDelete(String(msg.uid), { uid: true })
                                } catch {}
                                continue
                            }

                            const existing = existingMap.get(messageId) || existingMap.get(currentNormId)
                            const targetFolder = existing?.folder || 'inbox'

                            if (targetFolder === 'trash') {
                                try {
                                    await client.messageMove(String(msg.uid), trashFolder, { uid: true })
                                } catch {}
                                continue
                            }

                            const fromAddress = parsed.from?.value?.[0]?.address || 'unknown@domain.com'
                            const fromName = parsed.from?.value?.[0]?.name || fromAddress.split('@')[0]
                            const toAddress = Array.isArray(parsed.to)
                                ? parsed.to.map(t => t.text).join(', ')
                                : (parsed.to?.text || process.env.SMTP_USER || 'info@icstconnect.in')

                            const subject = parsed.subject || '(No Subject)'
                            const parsedHtml = typeof parsed.html === 'string' ? parsed.html : ''
                            const textAsHtml = typeof parsed.textAsHtml === 'string' ? parsed.textAsHtml : ''
                            const bodyHtml = parsedHtml || textAsHtml || `<p>${escapeHtml(parsed.text || '').replace(/\n/g, '<br/>')}</p>`
                            const bodyText = parsed.text || htmlToPlainText(parsedHtml)
                            const snippet = bodyText.slice(0, 160).replace(/\s+/g, ' ').trim()
                            const receivedAt = parsed.date || new Date()
                            const isRead = msg.flags?.has('\\Seen') || false
                            const isStarred = Boolean(msg.flags?.has('\\Flagged')) || Boolean(existing?.is_starred) || targetFolder === 'starred'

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
                                attachments: (parsed.attachments || []).map(att => ({
                                    filename: att.filename || 'attachment',
                                    contentType: att.contentType,
                                    size: att.size
                                })),
                                is_read: isRead,
                                is_starred: isStarred,
                                received_at: receivedAt.toISOString()
                            }

                            if (supabase) {
                                const { error: upsertErr } = await supabase
                                    .from('institution_emails')
                                    .upsert(emailRecord, { onConflict: 'message_id' })
                                if (upsertErr) {
                                    console.warn('[mailboxEngine sync] Upsert error:', upsertErr.message)
                                }
                            }

                            inMemoryMailbox.set(messageId, emailRecord)
                            syncedCount++
                        } catch (parseErr) {
                            console.warn('[mailboxEngine sync] Error parsing message uid', msg.uid, parseErr.message)
                        }
                    }
                }
            }
        } finally {
            inboxLock.release()
        }

        // --------------------------------------------------------------------------
        // Phase 2: Reverse Sync (Safe: gmailInboxIds includes ALL messages in INBOX)
        // --------------------------------------------------------------------------
        const missingFromInbox = supabaseInboxRows.filter(r => {
            const nid = normId(r.message_id)
            return !gmailInboxIds.has(nid) && !gmailInboxIds.has(r.message_id)
        })

        if (missingFromInbox.length > 0) {
            console.log(`[mailboxEngine reverse-sync] ${missingFromInbox.length} messages missing from Gmail INBOX. Updating DB to 'trash'...`)
            for (const missing of missingFromInbox) {
                if (supabase) {
                    const { error: trashErr } = await supabase
                        .from('institution_emails')
                        .update({ folder: 'trash' })
                        .eq('message_id', missing.message_id)
                    if (trashErr) {
                        console.warn('[mailboxEngine reverse-sync] DB update warning:', trashErr.message)
                    }
                }
                if (inMemoryMailbox.has(missing.message_id)) {
                    inMemoryMailbox.get(missing.message_id).folder = 'trash'
                }
            }
        }

        await client.logout()
        lastSyncTimestamp = Date.now()
        return { success: true, syncedCount, lastSyncTimestamp }
    } catch (err) {
        if (client) {
            try { await client.logout() } catch {}
        }
        throw new Error(formatImapError(err))
    } finally {
        isSyncRunning = false
    }
}

// ==============================================================================
// 3. FETCH MAILBOX MESSAGES (Supabase with Memory Fallback)
// ==============================================================================
export async function getMailboxMessages(folder = 'inbox', search = '') {
    const supabase = getSupabaseClient()
    const cleanSearch = (search || '').trim().replace(/[(),]/g, ' ').trim()
    let messages = []
    let unreadCount = 0
    let fetchedFromDb = false

    if (supabase) {
        try {
            let query = supabase
                .from('institution_emails')
                .select('*')
                .order('received_at', { ascending: false })

            if (folder === 'starred') {
                query = query.eq('is_starred', true).neq('folder', 'trash')
            } else {
                query = query.eq('folder', folder)
            }

            if (cleanSearch) {
                query = query.or(
                    `subject.ilike.%${cleanSearch}%,from_name.ilike.%${cleanSearch}%,from_email.ilike.%${cleanSearch}%,to_email.ilike.%${cleanSearch}%,snippet.ilike.%${cleanSearch}%`
                )
            }

            const [{ data, error }, { count }] = await Promise.all([
                query.limit(50),
                supabase
                    .from('institution_emails')
                    .select('*', { count: 'exact', head: true })
                    .eq('folder', 'inbox')
                    .eq('is_read', false)
            ])

            if (!error && data) {
                messages = data
                unreadCount = count || 0
                fetchedFromDb = true
            } else if (error) {
                console.warn('[mailboxEngine getMailboxMessages] Supabase error:', error.message)
            }
        } catch (dbErr) {
            console.warn('[mailboxEngine getMailboxMessages] Supabase read fallback:', dbErr.message)
        }
    }

    if (!fetchedFromDb && inMemoryMailbox.size > 0) {
        const allValues = Array.from(inMemoryMailbox.values())
        const lowerSearch = cleanSearch.toLowerCase()
        messages = allValues
            .filter(m => {
                if (folder === 'starred') return m.is_starred && m.folder !== 'trash'
                return m.folder === folder
            })
            .filter(m => {
                if (!lowerSearch) return true
                return (
                    (m.subject && m.subject.toLowerCase().includes(lowerSearch)) ||
                    (m.from_name && m.from_name.toLowerCase().includes(lowerSearch)) ||
                    (m.from_email && m.from_email.toLowerCase().includes(lowerSearch)) ||
                    (m.to_email && m.to_email.toLowerCase().includes(lowerSearch)) ||
                    (m.snippet && m.snippet.toLowerCase().includes(lowerSearch))
                )
            })
            .sort((a, b) => new Date(b.received_at) - new Date(a.received_at))
        unreadCount = allValues.filter(m => m.folder === 'inbox' && !m.is_read).length
    }

    return {
        success: true,
        folder,
        total: messages.length,
        unreadCount,
        messages
    }
}

// ==============================================================================
// 4. DISPATCH OUTBOUND EMAIL & LOG SENT RECORD
// ==============================================================================
export async function sendMailboxEmail({ to, subject, html, text, inReplyTo, references, isTransactional: explicitTransactional }) {
    const cleanTo = typeof to === 'string' ? to.trim() : ''
    const cleanSubject = typeof subject === 'string' ? subject.trim() : ''
    const rawHtml = typeof html === 'string' ? html : ''
    const rawText = typeof text === 'string' ? text : ''

    if (!cleanTo || !cleanSubject || (!rawHtml && !rawText)) {
        throw new Error('Missing required fields: to, subject, and html or text')
    }

    const transporter = getTransporter()
    const senderAddress = process.env.SMTP_FROM || process.env.SMTP_USER || 'info@icstconnect.in'
    const finalHtml =
        rawHtml ||
        `<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #0f172a;">${escapeHtml(rawText).replace(/\n/g, '<br/>')}</div>`
    const plainText = rawText || htmlToPlainText(finalHtml)
    const isTransactional =
        !inReplyTo &&
        (explicitTransactional === true ||
            /verify your icst|otp|password reset|security alert/i.test(cleanSubject))

    const headers = {}
    if (inReplyTo) {
        headers['In-Reply-To'] = inReplyTo.trim()
        headers['References'] = (references ? `${references} ` : '') + inReplyTo.trim()
    } else if (references) {
        headers['References'] = references.trim()
    }

    if (isTransactional) {
        headers['X-Priority'] = '1'
        headers['X-MSMail-Priority'] = 'High'
        headers['Importance'] = 'high'
        headers['Priority'] = 'urgent'
    }

    const senderName = isTransactional ? 'ICST Connect Security' : 'ICST Chowberia'
    const info = await transporter.sendMail({
        from: `"${senderName}" <${senderAddress}>`,
        to: cleanTo,
        replyTo: senderAddress,
        subject: cleanSubject,
        text: plainText,
        html: finalHtml,
        headers
    })

    const sentRecord = {
        message_id: info.messageId,
        in_reply_to: inReplyTo || null,
        folder: 'sent',
        from_name: senderName,
        from_email: senderAddress,
        to_email: cleanTo,
        subject: cleanSubject,
        snippet: plainText.slice(0, 160).replace(/\s+/g, ' ').trim(),
        body_html: finalHtml,
        body_text: plainText,
        has_attachments: false,
        attachments: [],
        is_read: true,
        is_starred: false,
        received_at: new Date().toISOString()
    }

    const supabase = getSupabaseClient()
    if (supabase) {
        const { error: insertErr } = await supabase.from('institution_emails').insert(sentRecord)
        if (insertErr) {
            console.warn('[mailboxEngine sendMailboxEmail] Supabase insert warning:', insertErr.message)
            inMemoryMailbox.set(info.messageId, sentRecord)
        }
    } else {
        inMemoryMailbox.set(info.messageId, sentRecord)
    }

    // Trigger background sync
    performImapSync().catch(() => {})

    return {
        success: true,
        messageId: info.messageId,
        message: 'Email dispatched successfully'
    }
}

// ==============================================================================
// 5. UPDATE MESSAGE ACTION (Database & Single/Batch IMAP Sync)
// ==============================================================================
export async function updateMessageAction({ messageId, messageIds, action, value }) {
    if (!action) throw new Error('action required')

    const targetIds = Array.isArray(messageIds)
        ? messageIds.filter(Boolean)
        : messageId
            ? [messageId]
            : []

    const supabase = getSupabaseClient()

    if (action === 'delete_permanent') {
        if (targetIds.length === 0) throw new Error('messageId or messageIds required')

        targetIds.forEach(id => {
            permanentlyDeletedIds.add(id)
            permanentlyDeletedIds.add(normId(id))
            inMemoryMailbox.delete(id)
        })

        if (supabase) {
            const { error: delErr } = await supabase
                .from('institution_emails')
                .delete()
                .in('message_id', targetIds)
            if (delErr) {
                console.warn('[mailboxEngine delete_permanent DB error]:', delErr.message)
            }
        }

        executeImapAction('delete_permanent', targetIds).catch(err => {
            console.warn('[mailboxEngine executeImapAction delete_permanent warning]:', err.message)
        })

        return { success: true, message: 'Message(s) permanently deleted' }
    }

    if (action === 'empty_trash') {
        if (supabase) {
            const { data: trashedRows } = await supabase
                .from('institution_emails')
                .select('message_id')
                .eq('folder', 'trash')
            if (trashedRows) {
                trashedRows.forEach(r => {
                    permanentlyDeletedIds.add(r.message_id)
                    permanentlyDeletedIds.add(normId(r.message_id))
                })
            }
            const { error: emptyErr } = await supabase
                .from('institution_emails')
                .delete()
                .eq('folder', 'trash')
            if (emptyErr) {
                console.warn('[mailboxEngine empty_trash DB error]:', emptyErr.message)
            }
        }

        for (const [id, msg] of inMemoryMailbox.entries()) {
            if (msg.folder === 'trash') {
                permanentlyDeletedIds.add(id)
                permanentlyDeletedIds.add(normId(id))
                inMemoryMailbox.delete(id)
            }
        }

        executeImapAction('empty_trash', []).catch(err => {
            console.warn('[mailboxEngine executeImapAction empty_trash warning]:', err.message)
        })

        return { success: true, message: 'Trash emptied permanently' }
    }

    if (targetIds.length === 0) throw new Error('messageId or messageIds required')

    const updateData = {}
    if (action === 'read') updateData.is_read = value !== false
    if (action === 'unread') updateData.is_read = false
    if (action === 'star') updateData.is_starred = value !== false
    if (action === 'unstar') updateData.is_starred = false
    if (action === 'trash') updateData.folder = 'trash'
    if (action === 'restore') updateData.folder = 'inbox'

    if (supabase && Object.keys(updateData).length > 0) {
        const { error: updErr } = await supabase
            .from('institution_emails')
            .update(updateData)
            .in('message_id', targetIds)
        if (updErr) {
            console.warn('[mailboxEngine DB update error]:', updErr.message)
        }
    }

    targetIds.forEach(id => {
        if (inMemoryMailbox.has(id)) {
            const item = inMemoryMailbox.get(id)
            Object.assign(item, updateData)
            inMemoryMailbox.set(id, item)
        }
    })

    executeImapAction(action, targetIds, value).catch(err => {
        console.warn(`[mailboxEngine action ${action} IMAP warning]:`, err.message)
    })

    return { success: true, message: `Action ${action} updated` }
}

// ==============================================================================
// 6. BACKGROUND SYNC CONTROLLER
// ==============================================================================
let backgroundSyncTimer = null

export function startBackgroundSync(intervalMs = 120000) {
    if (backgroundSyncTimer) return

    setTimeout(() => {
        performImapSync().catch(err => console.warn('[mailboxEngine] Initial sync warning:', err.message))
    }, 3000)

    backgroundSyncTimer = setInterval(() => {
        performImapSync().catch(() => {})
    }, intervalMs)

    console.log(`[mailboxEngine] Background sync scheduled every ${intervalMs / 1000} seconds`)
}
