import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
    IconMail,
    IconSend,
    IconInbox,
    IconStar,
    IconStarFilled,
    IconTrash,
    IconRefresh,
    IconSearch,
    IconArrowBackUp,
    IconPaperclip,
    IconX,
    IconClock,
    IconCheck,
    IconCopy,
    IconPencil,
    IconAlertTriangle,
    IconMailOpened,
    IconKeyboard,
    IconEye,
    IconEyeOff,
    IconShieldCheck
} from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { animate, stagger } from 'animejs'
import {
    fetchMailbox,
    syncMailbox,
    sendMailboxMessage,
    updateMailAction,
    batchMailAction,
    subscribeToMailboxChanges,
    type MailboxMessage
} from '../../services/mailboxService'
import { useToast } from '../../contexts/ToastContext'
import SEOHead from '../../components/common/SEOHead'

// Curated Institutional Tonal Avatar Palette
const getAvatarStyle = (str: string = '') => {
    const styles = [
        'bg-[#EFF6FF] text-[#2572AB] border-[#BFDBFE]/90',
        'bg-emerald-50 text-emerald-700 border-emerald-200',
        'bg-sky-50 text-sky-700 border-sky-200',
        'bg-amber-50 text-amber-700 border-amber-200',
        'bg-slate-100 text-[#475569] border-slate-200',
        'bg-[#EFF6FF] text-[#1E5E91] border-[#BFDBFE]/90'
    ]
    let hash = 0
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash)
    }
    return styles[Math.abs(hash) % styles.length]
}

// Clean date formatting
const formatEmailTime = (isoString?: string) => {
    if (!isoString) return ''
    try {
        const date = new Date(isoString)
        const now = new Date()
        const diffMs = now.getTime() - date.getTime()
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

        if (diffDays === 0) {
            return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        } else if (diffDays === 1) {
            return 'Yesterday'
        } else if (diffDays < 7) {
            return date.toLocaleDateString([], { weekday: 'short' })
        } else {
            return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
        }
    } catch {
        return ''
    }
}

// Sanitize untrusted email HTML (strip scripts, active embeds, inline event handlers, javascript: URIs)
const sanitizeEmailHtml = (html: string = ''): string => {
    if (!html) return ''
    return html
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, '')
        .replace(/<object\b[^>]*>[\s\S]*?<\/object>/gi, '')
        .replace(/<embed\b[^>]*>/gi, '')
        .replace(/<meta\b[^>]*http-equiv\s*=\s*["']?refresh["']?[^>]*>/gi, '')
        .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"')
}

// Isolated document wrapper so external HTML styles never leak and text is always high-contrast
const buildIsolatedEmailDoc = (rawHtml: string): string => {
    const safeHtml = sanitizeEmailHtml(rawHtml)
    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<base target="_blank" />
<style>
  html, body {
    margin: 0;
    padding: 0;
    background-color: #ffffff !important;
    color: #0f172a !important;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    font-size: 14px;
    line-height: 1.65;
    word-wrap: break-word;
    overflow-wrap: anywhere;
  }
  a { color: #2572AB; }
  img { max-width: 100%; height: auto; }
  table { max-width: 100%; }
  pre, code { white-space: pre-wrap; word-break: break-word; }
</style>
</head>
<body>${safeHtml}</body>
</html>`
}

const EmailBodyFrame: React.FC<{ html: string }> = ({ html }) => {
    const iframeRef = useRef<HTMLIFrameElement>(null)
    const [frameHeight, setFrameHeight] = useState(180)
    const srcDoc = React.useMemo(() => buildIsolatedEmailDoc(html), [html])

    const updateHeight = useCallback(() => {
        const iframe = iframeRef.current
        if (!iframe) return
        try {
            const doc = iframe.contentDocument
            if (!doc) return
            const h = Math.max(
                doc.body?.scrollHeight || 0,
                doc.documentElement?.scrollHeight || 0,
                140
            )
            setFrameHeight(h + 12)
        } catch {
            // Fallback height if browser restricts measurement
        }
    }, [])

    useEffect(() => {
        setFrameHeight(180)
        const timer = setTimeout(updateHeight, 120)
        const timer2 = setTimeout(updateHeight, 450)
        return () => {
            clearTimeout(timer)
            clearTimeout(timer2)
        }
    }, [srcDoc, updateHeight])

    return (
        <iframe
            ref={iframeRef}
            title="Email Message Content"
            srcDoc={srcDoc}
            onLoad={updateHeight}
            sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            style={{ width: '100%', height: `${frameHeight}px`, border: 'none', background: '#ffffff' }}
            className="block rounded-lg"
        />
    )
}

const getReplyRecipient = (msg: MailboxMessage): string => {
    const fromLower = (msg.from_email || '').toLowerCase()
    if (msg.folder === 'sent' || fromLower.includes('info@icstconnect.in')) {
        return msg.to_email || msg.from_email
    }
    return msg.from_email
}

const doesMessageBelongToFolder = (
    msg: MailboxMessage,
    targetFolder: 'inbox' | 'sent' | 'starred' | 'trash'
): boolean => {
    if (targetFolder === 'starred') {
        return Boolean(msg.is_starred) && msg.folder !== 'trash'
    }
    return msg.folder === targetFolder
}

// Quick reply templates
const REPLY_TEMPLATES = [
    {
        label: 'Acknowledge',
        text: 'Thank you for contacting ICST Chowberia. We have received your message and our office will follow up shortly.'
    },
    {
        label: 'Admissions Open',
        text: 'Admissions are currently open for DCA, ADCA, TallyPrime, Web Development, and Python programming. Campus counseling is open Monday to Saturday, 9:00 AM - 6:00 PM.'
    },
    {
        label: 'Campus Counseling',
        text: 'You are welcome to visit our Chowberia campus for in-person counseling. Please bring your educational certificates and photo ID.'
    },
    {
        label: 'Fee Receipt Verified',
        text: 'Your payment confirmation and official computerized fee receipt have been verified by the administration desk.'
    }
]

export default function AdminMailbox() {
    const { showToast } = useToast()

    // Mailbox state
    const [folder, setFolder] = useState<'inbox' | 'sent' | 'starred' | 'trash'>('inbox')
    const [messages, setMessages] = useState<MailboxMessage[]>([])
    const [selectedMessage, setSelectedMessage] = useState<MailboxMessage | null>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const [loading, setLoading] = useState(true)
    const [isSyncing, setIsSyncing] = useState(false)
    const [lastSyncText, setLastSyncText] = useState('Just now')
    const [syncStatus, setSyncStatus] = useState<'ok' | 'syncing' | 'error'>('ok')
    const [syncErrorMsg, setSyncErrorMsg] = useState<string | null>(null)
    const [unreadCount, setUnreadCount] = useState(0)
    const [filterUnreadOnly, setFilterUnreadOnly] = useState(false)
    const [copiedEmail, setCopiedEmail] = useState(false)

    // Multi-Select Batch State
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

    // Quick Reply State
    const [isReplying, setIsReplying] = useState(false)
    const [replyBody, setReplyBody] = useState('')
    const [isSendingReply, setIsSendingReply] = useState(false)

    // Compose Modal State
    const [isComposeOpen, setIsComposeOpen] = useState(false)
    const [composeTo, setComposeTo] = useState('')
    const [composeSubject, setComposeSubject] = useState('')
    const [composeBody, setComposeBody] = useState('')
    const [isSendingCompose, setIsSendingCompose] = useState(false)

    // Shortcuts Modal State
    const [isShortcutsOpen, setIsShortcutsOpen] = useState(false)

    // Confirmation Modal State (Anime.js animated)
    const [confirmDialog, setConfirmDialog] = useState<{
        title: string
        message: string
        confirmLabel?: string
        confirmColor?: 'red' | 'blue'
        onConfirm: () => void
    } | null>(null)

    // DOM Refs for Anime.js
    const listContainerRef = useRef<HTMLDivElement>(null)
    const readerRef = useRef<HTMLDivElement>(null)
    const replyBoxRef = useRef<HTMLFormElement>(null)
    const replyTextareaRef = useRef<HTMLTextAreaElement>(null)
    const modalBackdropRef = useRef<HTMLDivElement>(null)
    const modalContentRef = useRef<HTMLDivElement>(null)
    const confirmBackdropRef = useRef<HTMLDivElement>(null)
    const confirmCardRef = useRef<HTMLDivElement>(null)
    const shortcutsBackdropRef = useRef<HTMLDivElement>(null)
    const shortcutsContentRef = useRef<HTMLDivElement>(null)
    const syncButtonRef = useRef<HTMLButtonElement>(null)
    const searchInputRef = useRef<HTMLInputElement>(null)
    const batchBarRef = useRef<HTMLDivElement>(null)
    const folderRef = useRef(folder)
    const searchQueryRef = useRef(searchQuery)

    useEffect(() => {
        folderRef.current = folder
    }, [folder])

    useEffect(() => {
        searchQueryRef.current = searchQuery
    }, [searchQuery])

    // =========================================================================
    // 1. LOAD MESSAGES
    // =========================================================================
    const loadMessages = useCallback(async (targetFolder = folderRef.current, search = searchQueryRef.current, silent = false) => {
        if (!silent) setLoading(true)
        try {
            const res = await fetchMailbox(targetFolder, search)
            if (res.success) {
                setMessages(res.messages || [])
                setUnreadCount(res.unreadCount || 0)
                setSelectedMessage(curr => {
                    if (!curr) return null
                    const updated = (res.messages || []).find(m => m.message_id === curr.message_id)
                    return updated || curr
                })
            } else if (!silent) {
                showToast(res.error || 'Failed to load messages', 'error')
            }
        } catch {
            if (!silent) showToast('Unable to connect to mailbox service', 'error')
        } finally {
            if (!silent) setLoading(false)
        }
    }, [showToast])

    useEffect(() => {
        setSelectedIds(new Set())
        setSelectedMessage(null)
        loadMessages(folder, searchQuery)
    }, [folder])

    // =========================================================================
    // 2. REAL-TIME SUBSCRIPTION
    // =========================================================================
    useEffect(() => {
        setSyncStatus('syncing')
        syncMailbox()
            .then(res => {
                if (res.success) {
                    setSyncStatus('ok')
                    setSyncErrorMsg(null)
                    setLastSyncText('Just now')
                    loadMessages(folderRef.current, searchQueryRef.current, true)
                } else {
                    setSyncStatus('error')
                    setSyncErrorMsg(res.error || 'Sync failed')
                    setLastSyncText('Sync issue')
                }
            })
            .catch((err) => {
                setSyncStatus('error')
                setSyncErrorMsg(err?.message || 'Sync error')
                setLastSyncText('Sync issue')
            })

        const unsubscribe = subscribeToMailboxChanges((payload) => {
            const currentFolder = folderRef.current

            if (payload.eventType === 'INSERT') {
                const newRecord = payload.new as MailboxMessage
                if (doesMessageBelongToFolder(newRecord, currentFolder)) {
                    setMessages(prev => {
                        const exists = prev.some(m => m.message_id === newRecord.message_id)
                        if (exists) return prev
                        return [newRecord, ...prev]
                    })
                }

                if (newRecord.folder === 'inbox' && !newRecord.is_read) {
                    setUnreadCount(prev => prev + 1)
                }
                setLastSyncText('Just now')
                if (newRecord.folder === 'inbox') {
                    showToast(`New email: ${newRecord.subject || '(No Subject)'}`, 'info')
                }
            } else if (payload.eventType === 'UPDATE') {
                const updatedRecord = payload.new as MailboxMessage
                setMessages(prev => {
                    const belongs = doesMessageBelongToFolder(updatedRecord, currentFolder)
                    const exists = prev.some(m => m.message_id === updatedRecord.message_id)
                    if (!belongs) {
                        return prev.filter(m => m.message_id !== updatedRecord.message_id)
                    }
                    if (exists) {
                        return prev.map(m => m.message_id === updatedRecord.message_id ? updatedRecord : m)
                    }
                    return [updatedRecord, ...prev]
                })
                setSelectedMessage(curr => {
                    if (!curr || curr.message_id !== updatedRecord.message_id) return curr
                    return doesMessageBelongToFolder(updatedRecord, currentFolder) ? updatedRecord : null
                })
            } else if (payload.eventType === 'DELETE') {
                const deletedRecord = payload.old as { message_id: string }
                setMessages(prev => prev.filter(m => m.message_id !== deletedRecord.message_id))
                setSelectedMessage(curr => curr?.message_id === deletedRecord.message_id ? null : curr)
                setSelectedIds(prev => {
                    const next = new Set(prev)
                    next.delete(deletedRecord.message_id)
                    return next
                })
            }
        })

        const interval = setInterval(() => {
            syncMailbox().catch(() => {})
        }, 120000)

        return () => {
            unsubscribe()
            clearInterval(interval)
        }
    }, [loadMessages, showToast])

    // =========================================================================
    // 3. ANIME.JS V4 MOTION CHOREOGRAPHY
    // =========================================================================
    // List Cards Stagger
    useEffect(() => {
        if (!loading && listContainerRef.current) {
            const cards = listContainerRef.current.querySelectorAll<HTMLElement>('.mailbox-msg-card')
            if (cards.length > 0) {
                animate(cards, {
                    opacity: [0, 1],
                    translateY: [6, 0],
                    duration: 180,
                    delay: stagger(15),
                    ease: 'outCubic'
                })
            }
        }
    }, [messages.length, loading, folder, filterUnreadOnly])

    // Reader Pane Crossfade
    useEffect(() => {
        if (selectedMessage && readerRef.current) {
            animate(readerRef.current, {
                opacity: [0.3, 1],
                translateY: [4, 0],
                duration: 150,
                ease: 'outCubic'
            })
        }
    }, [selectedMessage?.message_id])

    // Quick Reply Accordion Expand
    useEffect(() => {
        if (isReplying && replyBoxRef.current) {
            animate(replyBoxRef.current, {
                opacity: [0, 1],
                translateY: [8, 0],
                duration: 180,
                ease: 'outCubic'
            })
        }
    }, [isReplying])

    // Compose Modal
    useEffect(() => {
        if (isComposeOpen && modalContentRef.current && modalBackdropRef.current) {
            animate(modalBackdropRef.current, {
                opacity: [0, 1],
                duration: 160,
                ease: 'linear'
            })
            animate(modalContentRef.current, {
                opacity: [0, 1],
                scale: [0.93, 1],
                translateY: [8, 0],
                duration: 200,
                ease: 'outCubic'
            })
        }
    }, [isComposeOpen])

    const closeComposeModal = (onDone?: () => void) => {
        if (modalContentRef.current && modalBackdropRef.current) {
            animate(modalBackdropRef.current, {
                opacity: [1, 0],
                duration: 140,
                ease: 'linear'
            })
            animate(modalContentRef.current, {
                opacity: [1, 0],
                scale: [1, 0.95],
                duration: 140,
                ease: 'inCubic',
                onComplete: () => {
                    setIsComposeOpen(false)
                    if (onDone) onDone()
                }
            })
        } else {
            setIsComposeOpen(false)
            if (onDone) onDone()
        }
    }

    // Confirmation Dialog
    useEffect(() => {
        if (confirmDialog && confirmCardRef.current && confirmBackdropRef.current) {
            animate(confirmBackdropRef.current, {
                opacity: [0, 1],
                duration: 160,
                ease: 'linear'
            })
            animate(confirmCardRef.current, {
                opacity: [0, 1],
                scale: [0.93, 1],
                translateY: [10, 0],
                duration: 220,
                ease: 'outCubic'
            })
        }
    }, [confirmDialog])

    const closeConfirmModal = (onDone?: () => void) => {
        if (confirmCardRef.current && confirmBackdropRef.current) {
            animate(confirmBackdropRef.current, {
                opacity: [1, 0],
                duration: 140,
                ease: 'linear'
            })
            animate(confirmCardRef.current, {
                opacity: [1, 0],
                scale: [1, 0.95],
                duration: 140,
                ease: 'inCubic',
                onComplete: () => {
                    setConfirmDialog(null)
                    if (onDone) onDone()
                }
            })
        } else {
            setConfirmDialog(null)
            if (onDone) onDone()
        }
    }

    // Shortcuts Modal
    useEffect(() => {
        if (isShortcutsOpen && shortcutsContentRef.current && shortcutsBackdropRef.current) {
            animate(shortcutsBackdropRef.current, {
                opacity: [0, 1],
                duration: 160,
                ease: 'linear'
            })
            animate(shortcutsContentRef.current, {
                opacity: [0, 1],
                scale: [0.93, 1],
                translateY: [8, 0],
                duration: 200,
                ease: 'outCubic'
            })
        }
    }, [isShortcutsOpen])

    const closeShortcutsModal = () => {
        if (shortcutsContentRef.current && shortcutsBackdropRef.current) {
            animate(shortcutsBackdropRef.current, {
                opacity: [1, 0],
                duration: 140,
                ease: 'linear'
            })
            animate(shortcutsContentRef.current, {
                opacity: [1, 0],
                scale: [1, 0.95],
                duration: 140,
                ease: 'inCubic',
                onComplete: () => setIsShortcutsOpen(false)
            })
        } else {
            setIsShortcutsOpen(false)
        }
    }

    // =========================================================================
    // 4. MANUAL SYNC
    // =========================================================================
    const handleManualSync = async () => {
        if (isSyncing) return
        setIsSyncing(true)
        setSyncStatus('syncing')

        if (syncButtonRef.current) {
            animate(syncButtonRef.current.querySelector('.sync-icon') as HTMLElement, {
                rotate: [0, 360],
                duration: 750,
                ease: 'outElastic(1, .8)'
            })
        }

        try {
            const res = await syncMailbox()
            if (res.success) {
                setSyncStatus('ok')
                setSyncErrorMsg(null)
                setLastSyncText('Just now')
                await loadMessages(folder, searchQuery, true)
                showToast('Mailbox synchronized with Google Workspace', 'success')
            } else {
                setSyncStatus('error')
                setSyncErrorMsg(res.error || 'Sync failed')
                setLastSyncText('Sync issue')
                showToast(res.error || 'Sync failed', 'error')
            }
        } catch (err: any) {
            setSyncStatus('error')
            setSyncErrorMsg(err?.message || 'Sync error')
            setLastSyncText('Sync issue')
            showToast('Sync error', 'error')
        } finally {
            setIsSyncing(false)
        }
    }

    // =========================================================================
    // 5. MESSAGE INTERACTIONS
    // =========================================================================
    const handleToggleStar = useCallback(async (msg: MailboxMessage, e?: React.MouseEvent) => {
        if (e) e.stopPropagation()
        const nextState = !msg.is_starred
        setMessages(prev => prev.map(m => m.message_id === msg.message_id ? { ...m, is_starred: nextState } : m))
        if (selectedMessage?.message_id === msg.message_id) {
            setSelectedMessage(prev => prev ? { ...prev, is_starred: nextState } : null)
        }
        await updateMailAction(msg.message_id, 'star', nextState)
    }, [selectedMessage])

    const handleToggleRead = useCallback(async (msg: MailboxMessage, e?: React.MouseEvent) => {
        if (e) e.stopPropagation()
        const nextState = !msg.is_read
        setMessages(prev => prev.map(m => m.message_id === msg.message_id ? { ...m, is_read: nextState } : m))
        if (selectedMessage?.message_id === msg.message_id) {
            setSelectedMessage(prev => prev ? { ...prev, is_read: nextState } : null)
        }
        setUnreadCount(prev => nextState ? Math.max(0, prev - 1) : prev + 1)
        await updateMailAction(msg.message_id, 'read', nextState)
    }, [selectedMessage])

    const handleSelectMessage = useCallback(async (msg: MailboxMessage) => {
        setSelectedMessage(msg)
        setIsReplying(false)
        setReplyBody('')

        if (!msg.is_read) {
            setMessages(prev => prev.map(m => m.message_id === msg.message_id ? { ...m, is_read: true } : m))
            setUnreadCount(prev => Math.max(0, prev - 1))
            await updateMailAction(msg.message_id, 'read', true)
        }
    }, [])

    const handlePermanentDelete = useCallback((msg: MailboxMessage, e?: React.MouseEvent) => {
        if (e) e.stopPropagation()
        setConfirmDialog({
            title: 'Delete Message Permanently?',
            message: `Are you sure you want to permanently delete "${msg.subject || '(No Subject)'}"? This will expunge it forever from both the database and Google Workspace.`,
            confirmLabel: 'Delete Permanently',
            confirmColor: 'red',
            onConfirm: async () => {
                setMessages(prev => prev.filter(m => m.message_id !== msg.message_id))
                if (msg.folder === 'inbox' && !msg.is_read) {
                    setUnreadCount(prev => Math.max(0, prev - 1))
                }
                if (selectedMessage?.message_id === msg.message_id) {
                    setSelectedMessage(null)
                }
                setSelectedIds(prev => {
                    const next = new Set(prev)
                    next.delete(msg.message_id)
                    return next
                })
                showToast('Message permanently deleted', 'info')
                await updateMailAction(msg.message_id, 'delete_permanent')
            }
        })
    }, [selectedMessage, showToast])

    const handleTrash = useCallback(async (msg: MailboxMessage, e?: React.MouseEvent) => {
        if (e) e.stopPropagation()

        if (folder === 'trash' || msg.folder === 'trash') {
            handlePermanentDelete(msg, e)
            return
        }

        setMessages(prev => prev.filter(m => m.message_id !== msg.message_id))
        if (msg.folder === 'inbox' && !msg.is_read) {
            setUnreadCount(prev => Math.max(0, prev - 1))
        }
        if (selectedMessage?.message_id === msg.message_id) {
            setSelectedMessage(null)
        }
        setSelectedIds(prev => {
            const next = new Set(prev)
            next.delete(msg.message_id)
            return next
        })
        showToast('Moved to Trash', 'info')
        await updateMailAction(msg.message_id, 'trash')
    }, [folder, handlePermanentDelete, selectedMessage, showToast])

    const handleRestore = useCallback(async (msg: MailboxMessage, e?: React.MouseEvent) => {
        if (e) e.stopPropagation()
        setMessages(prev => prev.filter(m => m.message_id !== msg.message_id))
        if (!msg.is_read) {
            setUnreadCount(prev => prev + 1)
        }
        if (selectedMessage?.message_id === msg.message_id) {
            setSelectedMessage(null)
        }
        setSelectedIds(prev => {
            const next = new Set(prev)
            next.delete(msg.message_id)
            return next
        })
        showToast('Restored to Inbox', 'success')
        await updateMailAction(msg.message_id, 'restore')
    }, [selectedMessage, showToast])

    const handleEmptyTrash = () => {
        setConfirmDialog({
            title: 'Empty Trash Permanently?',
            message: 'Are you sure you want to permanently delete all messages in Trash? This action cannot be undone and will expunge all trashed items from Google Workspace.',
            confirmLabel: 'Empty Trash',
            confirmColor: 'red',
            onConfirm: async () => {
                setMessages([])
                setSelectedMessage(null)
                setSelectedIds(new Set())
                showToast('Trash permanently emptied', 'info')
                await updateMailAction('all', 'empty_trash')
            }
        })
    }

    const handleCopyEmail = (email: string) => {
        navigator.clipboard.writeText(email)
        setCopiedEmail(true)
        setTimeout(() => setCopiedEmail(false), 2000)
    }

    // =========================================================================
    // 6. MULTI-SELECT BATCH OPERATIONS
    // =========================================================================
    const handleToggleSelectId = useCallback((id: string, e?: React.MouseEvent) => {
        if (e) e.stopPropagation()
        setSelectedIds(prev => {
            const next = new Set(prev)
            if (next.has(id)) {
                next.delete(id)
            } else {
                next.add(id)
            }
            return next
        })
    }, [])

    const filteredMessages = messages.filter(m => {
        if (filterUnreadOnly && m.is_read) return false
        return true
    })

    const handleSelectAll = useCallback(() => {
        if (selectedIds.size === filteredMessages.length && filteredMessages.length > 0) {
            setSelectedIds(new Set())
        } else {
            setSelectedIds(new Set(filteredMessages.map(m => m.message_id)))
        }
    }, [filteredMessages, selectedIds.size])

    const handleBatchMarkRead = useCallback(async (readState: boolean) => {
        const ids = Array.from(selectedIds)
        if (ids.length === 0) return

        const inboxDelta = messages.filter(
            m => ids.includes(m.message_id) && m.folder === 'inbox' && m.is_read !== readState
        ).length

        setMessages(prev => prev.map(m => ids.includes(m.message_id) ? { ...m, is_read: readState } : m))
        if (inboxDelta > 0) {
            setUnreadCount(prev => readState ? Math.max(0, prev - inboxDelta) : prev + inboxDelta)
        }
        if (selectedMessage && ids.includes(selectedMessage.message_id)) {
            setSelectedMessage(prev => prev ? { ...prev, is_read: readState } : null)
        }
        showToast(`Marked ${ids.length} message${ids.length > 1 ? 's' : ''} as ${readState ? 'read' : 'unread'}`, 'info')
        setSelectedIds(new Set())
        await batchMailAction(ids, 'read', readState)
    }, [messages, selectedIds, selectedMessage, showToast])

    const handleBatchToggleStar = useCallback(async () => {
        const ids = Array.from(selectedIds)
        if (ids.length === 0) return
        const hasUnstarred = messages.some(m => ids.includes(m.message_id) && !m.is_starred)
        const nextState = hasUnstarred

        setMessages(prev => prev.map(m => ids.includes(m.message_id) ? { ...m, is_starred: nextState } : m))
        if (selectedMessage && ids.includes(selectedMessage.message_id)) {
            setSelectedMessage(prev => prev ? { ...prev, is_starred: nextState } : null)
        }
        showToast(`${nextState ? 'Starred' : 'Unstarred'} ${ids.length} message${ids.length > 1 ? 's' : ''}`, 'info')
        setSelectedIds(new Set())
        await batchMailAction(ids, 'star', nextState)
    }, [messages, selectedIds, selectedMessage, showToast])

    const handleBatchTrash = useCallback(async () => {
        const ids = Array.from(selectedIds)
        if (ids.length === 0) return

        if (folder === 'trash') {
            setConfirmDialog({
                title: `Permanently Delete ${ids.length} Message${ids.length > 1 ? 's' : ''}?`,
                message: `Are you sure you want to permanently delete these ${ids.length} messages? This action cannot be undone.`,
                confirmLabel: 'Delete Permanently',
                confirmColor: 'red',
                onConfirm: async () => {
                    setMessages(prev => prev.filter(m => !ids.includes(m.message_id)))
                    if (selectedMessage && ids.includes(selectedMessage.message_id)) {
                        setSelectedMessage(null)
                    }
                    setSelectedIds(new Set())
                    showToast(`Permanently deleted ${ids.length} messages`, 'info')
                    await batchMailAction(ids, 'delete_permanent')
                }
            })
            return
        }

        const unreadTrashedCount = messages.filter(
            m => ids.includes(m.message_id) && m.folder === 'inbox' && !m.is_read
        ).length
        if (unreadTrashedCount > 0) {
            setUnreadCount(prev => Math.max(0, prev - unreadTrashedCount))
        }

        setMessages(prev => prev.filter(m => !ids.includes(m.message_id)))
        if (selectedMessage && ids.includes(selectedMessage.message_id)) {
            setSelectedMessage(null)
        }
        setSelectedIds(new Set())
        showToast(`Moved ${ids.length} message${ids.length > 1 ? 's' : ''} to trash`, 'info')
        await batchMailAction(ids, 'trash')
    }, [folder, messages, selectedIds, selectedMessage, showToast])

    // =========================================================================
    // 7. KEYBOARD SHORTCUTS ENGINE (Superhuman style)
    // =========================================================================
    const handleSelectNext = useCallback(() => {
        if (filteredMessages.length === 0) return
        if (!selectedMessage) {
            handleSelectMessage(filteredMessages[0])
            return
        }
        const currentIndex = filteredMessages.findIndex(m => m.message_id === selectedMessage.message_id)
        if (currentIndex < filteredMessages.length - 1) {
            const nextMsg = filteredMessages[currentIndex + 1]
            handleSelectMessage(nextMsg)
            const cardEl = listContainerRef.current?.querySelector(`[data-message-id="${nextMsg.message_id}"]`)
            cardEl?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
        }
    }, [filteredMessages, handleSelectMessage, selectedMessage])

    const handleSelectPrev = useCallback(() => {
        if (filteredMessages.length === 0) return
        if (!selectedMessage) {
            handleSelectMessage(filteredMessages[0])
            return
        }
        const currentIndex = filteredMessages.findIndex(m => m.message_id === selectedMessage.message_id)
        if (currentIndex > 0) {
            const prevMsg = filteredMessages[currentIndex - 1]
            handleSelectMessage(prevMsg)
            const cardEl = listContainerRef.current?.querySelector(`[data-message-id="${prevMsg.message_id}"]`)
            cardEl?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
        }
    }, [filteredMessages, handleSelectMessage, selectedMessage])

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null
            const isInput = target && (
                target.tagName === 'INPUT' ||
                target.tagName === 'TEXTAREA' ||
                target.isContentEditable ||
                target.getAttribute('role') === 'textbox'
            )

            // Escape always works
            if (e.key === 'Escape') {
                if (isInput) {
                    target.blur()
                    return
                }
                if (confirmDialog) {
                    closeConfirmModal()
                    return
                }
                if (isShortcutsOpen) {
                    closeShortcutsModal()
                    return
                }
                if (isComposeOpen) {
                    closeComposeModal()
                    return
                }
                if (isReplying) {
                    setIsReplying(false)
                    return
                }
                if (selectedIds.size > 0) {
                    setSelectedIds(new Set())
                    return
                }
                if (selectedMessage) {
                    setSelectedMessage(null)
                    return
                }
            }

            // Quick reply send shortcut: Ctrl+Enter or Cmd+Enter
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                if (isReplying && replyBody.trim()) {
                    e.preventDefault()
                    const form = replyBoxRef.current
                    form?.requestSubmit()
                    return
                }
            }

            // Skip single-key shortcuts if inside an input/textarea
            if (isInput) return

            // Focus search: '/'
            if (e.key === '/') {
                e.preventDefault()
                searchInputRef.current?.focus()
                searchInputRef.current?.select()
                return
            }

            // Open shortcuts cheat-sheet: '?'
            if (e.key === '?') {
                e.preventDefault()
                setIsShortcutsOpen(true)
                return
            }

            // Compose new email: 'c' or 'C'
            if (e.key === 'c' || e.key === 'C') {
                e.preventDefault()
                setIsComposeOpen(true)
                return
            }

            // Next message: 'j' or 'ArrowDown'
            if (e.key === 'j' || e.key === 'ArrowDown') {
                e.preventDefault()
                handleSelectNext()
                return
            }

            // Prev message: 'k' or 'ArrowUp'
            if (e.key === 'k' || e.key === 'ArrowUp') {
                e.preventDefault()
                handleSelectPrev()
                return
            }

            // Quick reply to selected: 'r' or 'R'
            if (e.key === 'r' || e.key === 'R') {
                if (selectedMessage) {
                    e.preventDefault()
                    setIsReplying(true)
                    setTimeout(() => replyTextareaRef.current?.focus(), 50)
                }
                return
            }

            // Toggle star: 's' or 'S'
            if (e.key === 's' || e.key === 'S') {
                e.preventDefault()
                if (selectedIds.size > 0) {
                    handleBatchToggleStar()
                } else if (selectedMessage) {
                    handleToggleStar(selectedMessage)
                }
                return
            }

            // Toggle read / unread: 'e' or 'E'
            if (e.key === 'e' || e.key === 'E') {
                e.preventDefault()
                if (selectedIds.size > 0) {
                    handleBatchMarkRead(true)
                } else if (selectedMessage) {
                    handleToggleRead(selectedMessage)
                }
                return
            }

            // Trash: '#' or 'Delete'
            if (e.key === '#' || e.key === 'Delete') {
                e.preventDefault()
                if (selectedIds.size > 0) {
                    handleBatchTrash()
                } else if (selectedMessage) {
                    handleTrash(selectedMessage)
                }
                return
            }

            // Toggle select checkbox: 'x' or 'X'
            if (e.key === 'x' || e.key === 'X') {
                e.preventDefault()
                if (selectedMessage) {
                    handleToggleSelectId(selectedMessage.message_id)
                }
                return
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [
        confirmDialog,
        handleBatchMarkRead,
        handleBatchToggleStar,
        handleBatchTrash,
        handleSelectNext,
        handleSelectPrev,
        handleToggleRead,
        handleToggleSelectId,
        handleToggleStar,
        handleTrash,
        isComposeOpen,
        isReplying,
        isShortcutsOpen,
        replyBody,
        selectedIds,
        selectedMessage
    ])

    // =========================================================================
    // 8. SEND DIRECT REPLY
    // =========================================================================
    const handleSendReply = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!selectedMessage || !replyBody.trim()) return

        setIsSendingReply(true)
        try {
            const cleanSubject = selectedMessage.subject.startsWith('Re:')
                ? selectedMessage.subject
                : `Re: ${selectedMessage.subject}`

            const replyToAddress = getReplyRecipient(selectedMessage)

            const res = await sendMailboxMessage({
                to: replyToAddress,
                subject: cleanSubject,
                html: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #0f172a; background: #ffffff;">
                    <div style="margin: 0 0 16px 0;">${replyBody.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>')}</div>
                    <div style="border-top: 1px solid rgba(100, 116, 139, 0.25); padding-top: 14px; margin-top: 20px; color: #64748b; font-size: 12px; line-height: 1.5;">
                        <strong style="color: #0f172a;">ICST Chowberia</strong><br/>
                        Institute of Computer Science and Technology<br/>
                        Vill & P.O. Chowberia, North 24 Parganas, WB 743273<br/>
                        Email: <a href="mailto:info@icstconnect.in" style="color: #2572AB; text-decoration: none;">info@icstconnect.in</a> | Web: <a href="https://icstconnect.in" style="color: #2572AB; text-decoration: none;">https://icstconnect.in</a>
                    </div>
                </div>`,
                text: `${replyBody}\n\n--\nICST Chowberia\nInstitute of Computer Science and Technology\nVill & P.O. Chowberia, North 24 Parganas, WB 743273\ninfo@icstconnect.in`,
                inReplyTo: selectedMessage.message_id,
                references: selectedMessage.message_id
            })

            if (res.success) {
                showToast('Reply dispatched successfully!', 'success')
                setReplyBody('')
                setIsReplying(false)
                if (folder === 'sent') loadMessages('sent', searchQuery, true)
            } else {
                showToast(res.error || 'Failed to dispatch reply', 'error')
            }
        } catch {
            showToast('Network error sending reply', 'error')
        } finally {
            setIsSendingReply(false)
        }
    }

    // =========================================================================
    // 9. COMPOSE EMAIL
    // =========================================================================
    const handleSendCompose = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!composeTo || !composeSubject || !composeBody.trim()) {
            showToast('Please provide recipient, subject and message body', 'warning')
            return
        }

        setIsSendingCompose(true)
        try {
            const res = await sendMailboxMessage({
                to: composeTo.trim(),
                subject: composeSubject.trim(),
                html: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #0f172a; background: #ffffff;">
                    <div style="margin: 0 0 16px 0;">${composeBody.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>')}</div>
                    <div style="border-top: 1px solid rgba(100, 116, 139, 0.25); padding-top: 14px; margin-top: 20px; color: #64748b; font-size: 12px; line-height: 1.5;">
                        <strong style="color: #0f172a;">ICST Chowberia</strong><br/>
                        Institute of Computer Science and Technology<br/>
                        Vill & P.O. Chowberia, North 24 Parganas, WB 743273<br/>
                        Email: <a href="mailto:info@icstconnect.in" style="color: #2572AB; text-decoration: none;">info@icstconnect.in</a> | Web: <a href="https://icstconnect.in" style="color: #2572AB; text-decoration: none;">https://icstconnect.in</a>
                    </div>
                </div>`,
                text: `${composeBody}\n\n--\nICST Chowberia\nInstitute of Computer Science and Technology\nVill & P.O. Chowberia, North 24 Parganas, WB 743273\ninfo@icstconnect.in`
            })

            if (res.success) {
                showToast('Email sent successfully', 'success')
                closeComposeModal(() => {
                    setComposeTo('')
                    setComposeSubject('')
                    setComposeBody('')
                })
                if (folder === 'sent') loadMessages('sent', searchQuery, true)
            } else {
                showToast(res.error || 'Failed to send email', 'error')
            }
        } catch {
            showToast('Network error sending email', 'error')
        } finally {
            setIsSendingCompose(false)
        }
    }

    return (
        <div className="w-full h-full flex flex-col bg-[#F8FAFC] overflow-hidden font-sans">
            <SEOHead
                title="Institution Mailbox - ICST Connect"
                description="Institution email and communications center."
                noindex={true}
            />

            {/* 3-Pane Edge-to-Edge Grid Layout */}
            <div className="flex-1 flex overflow-hidden w-full h-full">

                {/* ========================================================= */}
                {/* 1. FOLDERS SIDEBAR                                        */}
                {/* ========================================================= */}
                <aside className="w-56 bg-[#FFFFFF] border-r border-slate-200/90 flex flex-col justify-between p-3 shrink-0 hidden md:flex">
                    <div className="space-y-1">
                        {/* Compose CTA Button */}
                        <button
                            onClick={() => setIsComposeOpen(true)}
                            className="w-full h-9 px-3.5 mb-3 rounded-lg bg-[#0F172A] hover:bg-[#2572AB] text-white font-medium text-xs flex items-center justify-between shadow-xs active:scale-98 transition-[background-color,transform] duration-150 cursor-pointer"
                            title="Compose New Email (c)"
                        >
                            <div className="flex items-center gap-2">
                                <IconPencil size={14} />
                                <span>Compose</span>
                            </div>
                            <kbd className="text-[10px] bg-white/15 px-1.5 py-0.2 rounded font-mono text-white/90">
                                c
                            </kbd>
                        </button>

                        {/* Navigation Items */}
                        {[
                            { id: 'inbox', label: 'Inbox', icon: IconInbox, badge: unreadCount },
                            { id: 'sent', label: 'Sent', icon: IconSend },
                            { id: 'starred', label: 'Starred', icon: IconStar },
                            { id: 'trash', label: 'Trash', icon: IconTrash },
                        ].map(item => {
                            const isActive = folder === item.id
                            return (
                                <button
                                    key={item.id}
                                    onClick={() => { setFolder(item.id as any); setSelectedMessage(null); }}
                                    className={`w-full h-8 flex items-center justify-between px-2.5 rounded-lg text-xs transition-colors cursor-pointer group ${
                                        isActive
                                            ? 'bg-[#EFF6FF] text-[#2572AB] font-semibold'
                                            : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A] font-medium'
                                    }`}
                                >
                                    <div className="flex items-center gap-2.5">
                                        <item.icon size={15} className={isActive ? 'text-[#2572AB]' : 'text-slate-500 group-hover:text-[#0F172A]'} />
                                        <span>{item.label}</span>
                                    </div>
                                    {item.badge && item.badge > 0 ? (
                                        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-semibold bg-[#2572AB] text-white tabular-nums">
                                            {item.badge}
                                        </span>
                                    ) : null}
                                </button>
                            )
                        })}
                    </div>

                    {/* Bottom Status & Mailbox Identity */}
                    <div className="pt-3 border-t border-slate-200/80 space-y-2">
                        <div className="flex items-center justify-between text-[11px] text-[#475569] px-1">
                            <span
                                className={`flex items-center gap-1.5 font-medium ${syncStatus === 'error' ? 'text-red-600' : ''}`}
                                title={syncErrorMsg || 'Mailbox connected'}
                            >
                                <span
                                    className={`w-2 h-2 rounded-full inline-block ${
                                        syncStatus === 'error'
                                            ? 'bg-red-500'
                                            : syncStatus === 'syncing'
                                                ? 'bg-amber-400 animate-pulse'
                                                : 'bg-emerald-500'
                                    }`}
                                />
                                <span>
                                    {syncStatus === 'error'
                                        ? lastSyncText
                                        : syncStatus === 'syncing'
                                            ? 'Syncing...'
                                            : `Live • ${lastSyncText}`}
                                </span>
                            </span>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => setIsShortcutsOpen(true)}
                                    className="p-1 rounded text-slate-400 hover:text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer active:scale-95"
                                    title="Keyboard Shortcuts (?)"
                                >
                                    <IconKeyboard size={13} />
                                </button>
                                <button
                                    ref={syncButtonRef}
                                    onClick={handleManualSync}
                                    disabled={isSyncing}
                                    className="p-1 rounded text-slate-400 hover:text-[#2572AB] hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50 active:scale-95"
                                    title="Sync with Google Workspace"
                                >
                                    <IconRefresh size={13} className={`sync-icon inline-block origin-center ${isSyncing ? 'text-[#2572AB]' : ''}`} />
                                </button>
                            </div>
                        </div>
                        <div className="px-1 text-[11px] text-[#64748B] font-mono truncate">
                            info@icstconnect.in
                        </div>
                    </div>
                </aside>

                {/* ========================================================= */}
                {/* 2. MESSAGE LIST COLUMN                                    */}
                {/* ========================================================= */}
                <div className={`w-full md:w-80 lg:w-96 flex flex-col bg-[#FFFFFF] border-r border-slate-200/90 shrink-0 h-full overflow-hidden ${
                    selectedMessage ? 'hidden md:flex' : 'flex'
                }`}>
                    {/* Mobile Folder & Quick Actions Bar (< md) */}
                    <div className="md:hidden px-3 py-2 border-b border-slate-200/80 bg-[#FFFFFF] flex items-center justify-between gap-2 shrink-0">
                        <div className="flex items-center gap-1 overflow-x-auto">
                            {(['inbox', 'sent', 'starred', 'trash'] as const).map(f => (
                                <button
                                    key={f}
                                    onClick={() => { setFolder(f); setSelectedMessage(null); }}
                                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize shrink-0 cursor-pointer ${
                                        folder === f
                                            ? 'bg-[#EFF6FF] text-[#2572AB] font-semibold'
                                            : 'text-[#475569] hover:bg-slate-100'
                                    }`}
                                >
                                    {f}
                                    {f === 'inbox' && unreadCount > 0 ? ` (${unreadCount})` : ''}
                                </button>
                            ))}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                            <button
                                onClick={handleManualSync}
                                disabled={isSyncing}
                                className="p-1.5 rounded-md text-[#475569] hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                                title="Sync"
                            >
                                <IconRefresh size={14} className={isSyncing ? 'animate-spin text-[#2572AB]' : ''} />
                            </button>
                            <button
                                onClick={() => setIsComposeOpen(true)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0F172A] text-white text-[11px] font-medium cursor-pointer"
                            >
                                <IconPencil size={12} />
                                <span>Compose</span>
                            </button>
                        </div>
                    </div>

                    {/* Fixed 48px Header */}
                    <div className="h-12 px-3 border-b border-slate-200/80 flex items-center justify-between gap-2 bg-[#F8FAFC] shrink-0">
                        <div className="relative flex-1">
                            <IconSearch size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                ref={searchInputRef}
                                type="text"
                                placeholder="Search mail (Press '/' to focus)..."
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && loadMessages(folder, searchQuery)}
                                className="w-full pl-7 pr-7 py-1.5 bg-[#FFFFFF] border border-slate-200 rounded-md text-xs text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#2572AB] transition-colors"
                            />
                            {searchQuery && (
                                <button
                                    onClick={() => { setSearchQuery(''); loadMessages(folder, ''); }}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0F172A] cursor-pointer"
                                >
                                    <IconX size={12} />
                                </button>
                            )}
                        </div>

                        {/* Unread Filter Toggle */}
                        <button
                            onClick={() => setFilterUnreadOnly(!filterUnreadOnly)}
                            className={`cursor-pointer transition-colors px-2 py-1 rounded text-[11px] font-medium shrink-0 ${
                                filterUnreadOnly
                                    ? 'bg-[#EFF6FF] text-[#2572AB] font-semibold'
                                    : 'text-[#475569] hover:text-[#0F172A]'
                            }`}
                        >
                            {filterUnreadOnly ? 'Unread' : 'All'}
                        </button>
                    </div>

                    {/* Sub-header: Count and Batch Actions */}
                    <div className="px-3 py-1.5 bg-[#F8FAFC]/70 border-b border-slate-200/70 flex items-center justify-between text-[11px] text-[#475569] shrink-0">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={filteredMessages.length > 0 && selectedIds.size === filteredMessages.length}
                                onChange={handleSelectAll}
                                className="w-3.5 h-3.5 rounded border-slate-300 text-[#2572AB] focus:ring-[#2572AB] cursor-pointer accent-[#2572AB]"
                            />
                            <span className="font-medium capitalize text-[#0F172A] tabular-nums">
                                {folder} • {filteredMessages.length}
                            </span>
                        </label>

                        {folder === 'trash' && messages.length > 0 && (
                            <button
                                onClick={handleEmptyTrash}
                                className="text-red-600 hover:text-red-700 font-semibold cursor-pointer transition-colors"
                            >
                                Empty Trash
                            </button>
                        )}
                    </div>

                    {/* Batch Action Bar */}
                    {selectedIds.size > 0 && (
                        <div
                            ref={batchBarRef}
                            className="px-3 py-1.5 bg-[#EFF6FF] border-b border-[#BFDBFE] flex items-center justify-between text-xs shrink-0"
                        >
                            <span className="font-mono text-[11px] font-medium text-[#2572AB] tabular-nums">
                                {selectedIds.size} selected
                            </span>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => handleBatchMarkRead(true)}
                                    className="p-1 rounded text-[#475569] hover:bg-[#BFDBFE]/50 hover:text-[#0F172A] transition-colors cursor-pointer"
                                    title="Mark as read (e)"
                                >
                                    <IconMailOpened size={13} />
                                </button>
                                <button
                                    onClick={handleBatchToggleStar}
                                    className="p-1 rounded text-[#475569] hover:bg-[#BFDBFE]/50 hover:text-[#0F172A] transition-colors cursor-pointer"
                                    title="Star (s)"
                                >
                                    <IconStar size={13} />
                                </button>
                                <button
                                    onClick={handleBatchTrash}
                                    className="p-1 rounded text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                                    title={folder === 'trash' ? 'Delete Permanently (#)' : 'Move to Trash (#)'}
                                >
                                    <IconTrash size={13} />
                                </button>
                                <button
                                    onClick={() => setSelectedIds(new Set())}
                                    className="p-1 rounded text-slate-400 hover:text-[#0F172A] cursor-pointer ml-1"
                                    title="Clear selection (Esc)"
                                >
                                    <IconX size={13} />
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Message List */}
                    <div ref={listContainerRef} className="flex-1 overflow-y-auto divide-y divide-slate-100 select-text">
                        {loading ? (
                            <div className="p-8 flex flex-col items-center justify-center gap-2 text-[#475569] text-xs">
                                <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
                                <span>Loading messages...</span>
                            </div>
                        ) : filteredMessages.length === 0 ? (
                            <div className="p-12 text-center text-[#64748B] text-xs space-y-1.5">
                                <IconMail size={24} className="mx-auto text-slate-400 stroke-1" />
                                <p className="font-medium text-[#0F172A]">No messages in {folder}</p>
                                <p className="text-[11px] text-[#64748B]">All messages in this folder are cleared.</p>
                            </div>
                        ) : (
                            filteredMessages.map(msg => {
                                const isSelected = selectedMessage?.message_id === msg.message_id
                                const isChecked = selectedIds.has(msg.message_id)
                                const displayParty = folder === 'sent'
                                    ? `To: ${msg.to_email || 'Recipient'}`
                                    : (msg.from_name || msg.from_email)
                                const avatarKey = folder === 'sent'
                                    ? (msg.to_email || msg.from_email)
                                    : (msg.from_email || msg.from_name)
                                const avatarStyle = getAvatarStyle(avatarKey)
                                const senderInitial = (avatarKey || '?')[0].toUpperCase()

                                return (
                                    <div
                                        key={msg.message_id}
                                        data-message-id={msg.message_id}
                                        onClick={() => handleSelectMessage(msg)}
                                        className={`mailbox-msg-card group px-3.5 py-2.5 transition-colors cursor-pointer relative flex gap-2.5 items-start ${
                                            isSelected
                                                ? 'bg-[#EFF6FF] border-l-2 border-l-[#2572AB]'
                                                : isChecked
                                                ? 'bg-[#EFF6FF]/45 border-l-2 border-l-transparent'
                                                : 'border-l-2 border-l-transparent hover:bg-[#F8FAFC]'
                                        }`}
                                    >
                                        {/* Avatar & Checkbox Column */}
                                        <div className="relative shrink-0 mt-0.5">
                                            <div
                                                onClick={(e) => handleToggleSelectId(msg.message_id, e)}
                                                className={`absolute inset-0 rounded-full flex items-center justify-center bg-[#FFFFFF] border border-slate-200 transition-opacity cursor-pointer ${
                                                    isChecked || selectedIds.size > 0
                                                        ? 'opacity-100 z-10'
                                                        : 'opacity-0 group-hover:opacity-100 z-10'
                                                }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={isChecked}
                                                    onChange={() => {}}
                                                    className="w-3.5 h-3.5 rounded border-slate-300 text-[#2572AB] focus:ring-[#2572AB] cursor-pointer accent-[#2572AB]"
                                                />
                                            </div>
                                            <div className={`w-7 h-7 rounded-full border ${avatarStyle} text-[11px] font-semibold flex items-center justify-center`}>
                                                {senderInitial}
                                            </div>
                                        </div>

                                        {/* Content Column */}
                                        <div className="flex-1 min-w-0">
                                            {/* Line 1: Sender & Date / Hover Action Bar */}
                                            <div className="flex items-center justify-between gap-1 mb-0.5">
                                                <span className={`text-[13px] truncate ${!msg.is_read ? 'text-[#0F172A] font-semibold' : 'text-[#475569] font-medium'}`}>
                                                    {displayParty}
                                                </span>

                                                {/* Timestamp (Normal state) */}
                                                <span className="text-[11px] text-[#64748B] group-hover:hidden shrink-0 tabular-nums">
                                                    {formatEmailTime(msg.received_at)}
                                                </span>

                                                {/* Hover Action Bar (Reveals on hover) */}
                                                <div className="hidden group-hover:flex items-center gap-1 shrink-0 text-slate-400">
                                                    <button
                                                        onClick={(e) => handleToggleStar(msg, e)}
                                                        className="hover:text-amber-500 p-0.5 transition-colors cursor-pointer"
                                                        title={msg.is_starred ? 'Unstar (s)' : 'Star (s)'}
                                                    >
                                                        {msg.is_starred ? <IconStarFilled size={13} className="text-amber-500" /> : <IconStar size={13} />}
                                                    </button>
                                                    <button
                                                        onClick={(e) => handleTrash(msg, e)}
                                                        className="hover:text-red-500 p-0.5 transition-colors cursor-pointer"
                                                        title={folder === 'trash' ? 'Delete Permanently (#)' : 'Move to trash (#)'}
                                                    >
                                                        <IconTrash size={13} />
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Line 2: Subject */}
                                            <p className={`text-xs truncate mb-0.5 ${!msg.is_read ? 'text-[#0F172A] font-semibold' : 'text-[#475569] font-normal'}`}>
                                                {msg.subject || '(No Subject)'}
                                            </p>

                                            {/* Line 3: Snippet & Attachment */}
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="text-[11px] text-[#64748B] truncate font-normal flex-1">
                                                    {msg.snippet || 'No preview text.'}
                                                </p>
                                                {msg.has_attachments && (
                                                    <IconPaperclip size={12} className="text-slate-400 shrink-0" />
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )
                            })
                        )}
                    </div>
                </div>

                {/* ========================================================= */}
                {/* 3. READING PANE (Continuous Document Canvas)               */}
                {/* ========================================================= */}
                <main className={`flex-1 flex flex-col bg-[#F8FAFC] overflow-hidden h-full ${
                    !selectedMessage ? 'hidden md:flex' : 'flex'
                }`}>
                    {selectedMessage ? (
                        <div ref={readerRef} className="flex-1 flex flex-col h-full overflow-hidden">
                            {/* Fixed 48px Header Toolbar */}
                            <div className="h-12 px-6 border-b border-slate-200/90 flex items-center justify-between shrink-0 bg-[#FFFFFF]">
                                <div className="flex items-center gap-1.5">
                                    <button
                                        onClick={() => setSelectedMessage(null)}
                                        className="md:hidden p-1.5 rounded-md text-[#475569] hover:bg-slate-100 cursor-pointer mr-1"
                                        title="Back to list"
                                    >
                                        <IconX size={16} />
                                    </button>

                                    {folder === 'trash' ? (
                                        <>
                                            <button
                                                onClick={() => handleRestore(selectedMessage)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs transition-colors cursor-pointer shadow-xs active:scale-98"
                                            >
                                                <IconArrowBackUp size={14} />
                                                <span>Restore</span>
                                            </button>
                                            <button
                                                onClick={() => handlePermanentDelete(selectedMessage)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium text-xs transition-colors cursor-pointer shadow-xs active:scale-98"
                                            >
                                                <IconTrash size={14} />
                                                <span>Delete Permanently</span>
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <button
                                                onClick={() => {
                                                    setIsReplying(true)
                                                    setTimeout(() => replyTextareaRef.current?.focus(), 50)
                                                }}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2572AB] hover:bg-[#1E5E91] text-white font-medium text-xs shadow-xs transition-colors cursor-pointer active:scale-98"
                                            >
                                                <IconArrowBackUp size={14} />
                                                <span>Reply</span>
                                                <kbd className="hidden lg:inline-block ml-0.5 text-[9px] font-mono text-white/80">r</kbd>
                                            </button>
                                            <button
                                                onClick={() => handleToggleRead(selectedMessage)}
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer"
                                                title={selectedMessage.is_read ? 'Mark as unread (e)' : 'Mark as read (e)'}
                                            >
                                                {selectedMessage.is_read ? <IconEyeOff size={15} /> : <IconEye size={15} />}
                                            </button>
                                            <button
                                                onClick={(e) => handleToggleStar(selectedMessage, e)}
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-slate-100 transition-colors cursor-pointer"
                                                title={selectedMessage.is_starred ? 'Unstar (s)' : 'Star (s)'}
                                            >
                                                {selectedMessage.is_starred ? <IconStarFilled size={15} className="text-amber-500" /> : <IconStar size={15} />}
                                            </button>
                                            <button
                                                onClick={() => handleTrash(selectedMessage)}
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-slate-100 transition-colors cursor-pointer"
                                                title="Move to trash (#)"
                                            >
                                                <IconTrash size={15} />
                                            </button>
                                        </>
                                    )}
                                </div>

                                <div className="text-[11px] text-[#64748B] font-mono flex items-center gap-2">
                                    <span className="capitalize px-2 py-0.5 rounded bg-slate-100 text-[#475569] font-medium text-[10px]">
                                        {selectedMessage.folder}
                                    </span>
                                    <span className="tabular-nums">{new Date(selectedMessage.received_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                            </div>

                            {/* Elevated Document Reader Canvas */}
                            <div className="flex-1 overflow-y-auto p-4 lg:p-8 select-text">
                                <div className="max-w-4xl mx-auto bg-[#FFFFFF] border border-slate-200/90 rounded-2xl shadow-xs p-6 lg:p-8 space-y-6">
                                    {/* Subject Title */}
                                    <h1 className="text-xl lg:text-2xl font-semibold text-[#0F172A] tracking-tight leading-snug">
                                        {selectedMessage.subject || '(No Subject)'}
                                    </h1>

                                    {/* Sender & Recipient Metadata */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-slate-200/80 gap-3">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-10 h-10 rounded-full border ${getAvatarStyle(selectedMessage.from_email || selectedMessage.from_name)} font-semibold text-sm flex items-center justify-center shrink-0`}>
                                                {selectedMessage.from_name ? selectedMessage.from_name[0].toUpperCase() : 'U'}
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="font-semibold text-[#0F172A] text-sm">
                                                        {selectedMessage.from_name || selectedMessage.from_email}
                                                    </span>
                                                    {selectedMessage.from_email?.toLowerCase().includes('icstconnect.in') ? (
                                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                            <IconShieldCheck size={11} /> Institutional
                                                        </span>
                                                    ) : (
                                                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono text-[#475569] bg-slate-100 border border-slate-200">
                                                            External
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-1.5 text-xs text-[#475569] font-mono mt-0.5">
                                                    <span>&lt;{selectedMessage.from_email}&gt;</span>
                                                    <button
                                                        onClick={() => handleCopyEmail(selectedMessage.from_email)}
                                                        className="text-slate-400 hover:text-[#2572AB] transition-colors cursor-pointer p-0.5"
                                                        title="Copy address"
                                                    >
                                                        {copiedEmail ? <IconCheck size={12} className="text-emerald-600" /> : <IconCopy size={12} />}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex flex-col sm:items-end text-xs text-[#64748B] font-mono space-y-1">
                                            <div className="flex items-center gap-1.5">
                                                <IconClock size={12} className="text-slate-400" />
                                                <span>
                                                    {new Date(selectedMessage.received_at).toLocaleDateString([], {
                                                        weekday: 'short',
                                                        year: 'numeric',
                                                        month: 'short',
                                                        day: 'numeric'
                                                    })}
                                                </span>
                                            </div>
                                            <div className="text-[#64748B]">
                                                to: <span className="text-[#0F172A] font-medium">{selectedMessage.to_email || 'info@icstconnect.in'}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Email Message Content (Isolated Sanitized White Canvas) */}
                                    <div className="email-body-content bg-[#FFFFFF] text-[#0F172A] text-sm leading-relaxed overflow-x-auto min-h-[140px]">
                                        {selectedMessage.body_html && selectedMessage.body_html.trim() ? (
                                            <EmailBodyFrame key={selectedMessage.message_id} html={selectedMessage.body_html} />
                                        ) : (
                                            <pre className="whitespace-pre-wrap font-sans text-sm text-[#0F172A] leading-relaxed">
                                                {selectedMessage.body_text || selectedMessage.snippet || 'No message body.'}
                                            </pre>
                                        )}
                                    </div>

                                    {/* Attachments */}
                                    {selectedMessage.attachments && selectedMessage.attachments.length > 0 && (
                                        <div className="pt-4 border-t border-slate-200/80 space-y-2">
                                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                                                <IconPaperclip size={13} />
                                                <span>Attachments ({selectedMessage.attachments.length})</span>
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                {selectedMessage.attachments.map((att, idx) => (
                                                    <div key={idx} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#F8FAFC] text-xs font-medium text-[#0F172A] border border-slate-200">
                                                        <span className="truncate max-w-[200px]">{att.filename}</span>
                                                        {att.size && <span className="text-[10px] text-[#64748B] font-mono tabular-nums">({Math.round(att.size / 1024)} KB)</span>}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Inline Quick Reply Drawer */}
                                    {isReplying ? (
                                        <form
                                            ref={replyBoxRef}
                                            onSubmit={handleSendReply}
                                            className="pt-5 border-t border-slate-200/80 space-y-3"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-semibold text-[#2572AB] flex items-center gap-1.5">
                                                    <IconArrowBackUp size={14} />
                                                    Replying to {getReplyRecipient(selectedMessage)}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => setIsReplying(false)}
                                                    className="text-[#64748B] hover:text-[#0F172A] text-xs cursor-pointer"
                                                >
                                                    Cancel (Esc)
                                                </button>
                                            </div>

                                            {/* Quick Templates */}
                                            <div className="flex flex-wrap gap-1.5">
                                                {REPLY_TEMPLATES.map((tmpl, idx) => (
                                                    <button
                                                        key={idx}
                                                        type="button"
                                                        onClick={() => setReplyBody(tmpl.text)}
                                                        className="px-2.5 py-1 rounded-md text-[11px] font-medium text-[#475569] bg-slate-100 hover:bg-[#EFF6FF] hover:text-[#2572AB] transition-colors cursor-pointer border border-slate-200/70"
                                                    >
                                                        {tmpl.label}
                                                    </button>
                                                ))}
                                            </div>

                                            <textarea
                                                ref={replyTextareaRef}
                                                rows={5}
                                                placeholder="Write your official response..."
                                                value={replyBody}
                                                onChange={e => setReplyBody(e.target.value)}
                                                required
                                                className="w-full p-3.5 rounded-xl border border-slate-200 bg-[#FFFFFF] text-xs text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2572AB]/20 focus:border-[#2572AB] leading-relaxed font-sans"
                                            />

                                            <div className="flex items-center justify-between pt-1">
                                                <span className="text-[11px] text-[#64748B] font-mono">
                                                    Press <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] text-[#0F172A]">Ctrl</kbd> + <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] text-[#0F172A]">Enter</kbd> to send
                                                </span>
                                                <button
                                                    type="submit"
                                                    disabled={isSendingReply}
                                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2572AB] hover:bg-[#1E5E91] text-white font-medium text-xs shadow-xs transition-colors cursor-pointer active:scale-98 disabled:opacity-50"
                                                >
                                                    <IconSend size={14} />
                                                    <span>{isSendingReply ? 'Sending...' : 'Send Reply'}</span>
                                                </button>
                                            </div>
                                        </form>
                                    ) : (
                                        <div className="pt-4 border-t border-slate-200/80 flex items-center justify-between">
                                            <button
                                                onClick={() => {
                                                    setIsReplying(true)
                                                    setTimeout(() => replyTextareaRef.current?.focus(), 50)
                                                }}
                                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 hover:border-[#2572AB]/45 bg-[#FFFFFF] text-[#0F172A] font-medium text-xs transition-colors cursor-pointer active:scale-98"
                                            >
                                                <IconArrowBackUp size={15} className="text-[#2572AB]" />
                                                <span>Click here to reply (r)</span>
                                            </button>

                                            <button
                                                onClick={() => setIsShortcutsOpen(true)}
                                                className="text-[#64748B] hover:text-[#0F172A] text-xs flex items-center gap-1.5 cursor-pointer"
                                            >
                                                <IconKeyboard size={14} />
                                                <span>Shortcuts (?)</span>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : (
                        /* Empty State when no message selected */
                        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[#64748B]">
                            <div className="w-16 h-16 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 flex items-center justify-center mb-4 shadow-xs">
                                <IconMail size={28} className="text-[#2572AB]" />
                            </div>
                            <h3 className="text-sm font-semibold text-[#0F172A] mb-1">
                                No message selected
                            </h3>
                            <p className="text-xs text-[#475569] max-w-xs mb-4">
                                Select an email from the list or use keyboard shortcuts to triage quickly.
                            </p>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setIsShortcutsOpen(true)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-slate-200 text-[#0F172A] text-xs font-medium hover:bg-slate-100 transition-colors cursor-pointer"
                                >
                                    <IconKeyboard size={13} />
                                    <span>Keyboard Shortcuts (?)</span>
                                </button>
                                <button
                                    onClick={() => setIsComposeOpen(true)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#2572AB] text-white text-xs font-medium transition-colors cursor-pointer"
                                >
                                    <IconPencil size={13} />
                                    <span>Compose (c)</span>
                                </button>
                            </div>
                        </div>
                    )}
                </main>

            </div>

            {/* Compose Modal */}
            {isComposeOpen && (
                <div
                    ref={modalBackdropRef}
                    onClick={() => closeComposeModal()}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/45 backdrop-blur-xs"
                >
                    <div
                        ref={modalContentRef}
                        onClick={e => e.stopPropagation()}
                        className="bg-[#FFFFFF] border border-slate-200/90 rounded-2xl max-w-lg w-full shadow-[0_24px_54px_-16px_rgba(15,23,42,0.22)] overflow-hidden flex flex-col"
                    >
                        <div className="px-5 py-3.5 border-b border-slate-200/80 flex items-center justify-between bg-[#F8FAFC]">
                            <span className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
                                <IconPencil size={15} className="text-[#2572AB]" />
                                New Message
                            </span>
                            <button
                                type="button"
                                onClick={() => closeComposeModal()}
                                className="p-1 rounded text-slate-400 hover:text-[#0F172A] cursor-pointer"
                                title="Close (Esc)"
                            >
                                <IconX size={16} />
                            </button>
                        </div>

                        <form onSubmit={handleSendCompose} className="p-5 space-y-3.5">
                            <div>
                                <label className="block text-[11px] font-semibold text-[#0F172A] mb-1">
                                    To
                                </label>
                                <input
                                    type="email"
                                    required
                                    placeholder="student@example.com..."
                                    value={composeTo}
                                    onChange={e => setComposeTo(e.target.value)}
                                    className="w-full px-3 py-2 bg-[#FFFFFF] border border-slate-200 rounded-lg text-xs text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#2572AB]"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-semibold text-[#0F172A] mb-1">
                                    Subject
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Subject..."
                                    value={composeSubject}
                                    onChange={e => setComposeSubject(e.target.value)}
                                    className="w-full px-3 py-2 bg-[#FFFFFF] border border-slate-200 rounded-lg text-xs text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#2572AB]"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-semibold text-[#0F172A] mb-1">
                                    Message
                                </label>
                                <textarea
                                    rows={8}
                                    required
                                    placeholder="Type your message here..."
                                    value={composeBody}
                                    onChange={e => setComposeBody(e.target.value)}
                                    className="w-full p-3.5 bg-[#FFFFFF] border border-slate-200 rounded-lg text-xs text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#2572AB] leading-relaxed font-sans"
                                />
                            </div>

                            <div className="flex items-center justify-between pt-3 border-t border-slate-200/80">
                                <span className="text-[11px] text-[#64748B] font-mono">
                                    From: info@icstconnect.in
                                </span>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => closeComposeModal()}
                                        className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-[#475569] hover:bg-slate-100 transition-colors cursor-pointer"
                                    >
                                        Discard
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSendingCompose}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2572AB] hover:bg-[#1E5E91] text-white font-medium text-xs shadow-xs transition-colors cursor-pointer active:scale-98 disabled:opacity-50"
                                    >
                                        <IconSend size={13} />
                                        <span>{isSendingCompose ? 'Sending...' : 'Send'}</span>
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Shortcuts Cheat-sheet Modal */}
            {isShortcutsOpen && (
                <div
                    ref={shortcutsBackdropRef}
                    onClick={closeShortcutsModal}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/45 backdrop-blur-xs"
                >
                    <div
                        ref={shortcutsContentRef}
                        onClick={e => e.stopPropagation()}
                        className="bg-[#FFFFFF] border border-slate-200/90 rounded-2xl max-w-md w-full shadow-[0_24px_54px_-16px_rgba(15,23,42,0.22)] overflow-hidden p-6 flex flex-col"
                    >
                        <div className="flex items-center justify-between pb-3.5 border-b border-slate-200/80">
                            <div className="flex items-center gap-2 text-[#0F172A] font-semibold text-sm">
                                <IconKeyboard size={16} className="text-[#2572AB]" />
                                <span>Keyboard Shortcuts</span>
                            </div>
                            <button
                                onClick={closeShortcutsModal}
                                className="p-1 rounded text-slate-400 hover:text-[#0F172A] cursor-pointer"
                            >
                                <IconX size={15} />
                            </button>
                        </div>

                        <div className="py-4 space-y-4 text-xs">
                            <div>
                                <h4 className="text-[11px] font-semibold text-[#64748B] mb-2.5">
                                    Navigation
                                </h4>
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[#0F172A]">Next message</span>
                                        <kbd className="px-2 py-0.5 text-[11px] font-mono bg-slate-100 border border-slate-200 rounded text-[#0F172A]">j / ↓</kbd>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-[#0F172A]">Previous message</span>
                                        <kbd className="px-2 py-0.5 text-[11px] font-mono bg-slate-100 border border-slate-200 rounded text-[#0F172A]">k / ↑</kbd>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-[#0F172A]">Focus search</span>
                                        <kbd className="px-2 py-0.5 text-[11px] font-mono bg-slate-100 border border-slate-200 rounded text-[#0F172A]">/</kbd>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-[#0F172A]">Close / Deselect</span>
                                        <kbd className="px-2 py-0.5 text-[11px] font-mono bg-slate-100 border border-slate-200 rounded text-[#0F172A]">Esc</kbd>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-3 border-t border-slate-200/80">
                                <h4 className="text-[11px] font-semibold text-[#64748B] mb-2.5">
                                    Actions
                                </h4>
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[#0F172A]">Compose new email</span>
                                        <kbd className="px-2 py-0.5 text-[11px] font-mono bg-slate-100 border border-slate-200 rounded text-[#0F172A]">c</kbd>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-[#0F172A]">Quick reply to selected</span>
                                        <kbd className="px-2 py-0.5 text-[11px] font-mono bg-slate-100 border border-slate-200 rounded text-[#0F172A]">r</kbd>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-[#0F172A]">Toggle read / unread</span>
                                        <kbd className="px-2 py-0.5 text-[11px] font-mono bg-slate-100 border border-slate-200 rounded text-[#0F172A]">e</kbd>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-[#0F172A]">Toggle star</span>
                                        <kbd className="px-2 py-0.5 text-[11px] font-mono bg-slate-100 border border-slate-200 rounded text-[#0F172A]">s</kbd>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-[#0F172A]">Move to trash / Delete</span>
                                        <kbd className="px-2 py-0.5 text-[11px] font-mono bg-slate-100 border border-slate-200 rounded text-[#0F172A]"># / Del</kbd>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-[#0F172A]">Select checkbox</span>
                                        <kbd className="px-2 py-0.5 text-[11px] font-mono bg-slate-100 border border-slate-200 rounded text-[#0F172A]">x</kbd>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="pt-3 border-t border-slate-200/80 text-center">
                            <span className="text-[11px] text-[#64748B]">
                                Press <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-100 rounded border border-slate-200 text-[#0F172A]">?</kbd> anywhere to toggle this guide
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* Custom Anime.js Confirmation Dialog */}
            {confirmDialog && (
                <div
                    ref={confirmBackdropRef}
                    onClick={() => closeConfirmModal()}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/45 backdrop-blur-xs"
                >
                    <div
                        ref={confirmCardRef}
                        onClick={e => e.stopPropagation()}
                        className="bg-[#FFFFFF] border border-slate-200/90 rounded-2xl max-w-sm w-full shadow-[0_24px_54px_-16px_rgba(15,23,42,0.22)] overflow-hidden p-6 flex flex-col"
                    >
                        <div className="flex items-start gap-4 mb-3">
                            <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0 border border-red-200">
                                <IconAlertTriangle size={20} />
                            </div>
                            <div>
                                <h3 className="text-sm font-semibold text-[#0F172A]">
                                    {confirmDialog.title}
                                </h3>
                                <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                                    {confirmDialog.message}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 mt-3">
                            <button
                                type="button"
                                onClick={() => closeConfirmModal()}
                                className="px-4 py-2 rounded-lg text-xs font-medium text-[#475569] hover:bg-slate-100 transition-colors cursor-pointer active:scale-98"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const action = confirmDialog.onConfirm
                                    closeConfirmModal(action)
                                }}
                                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-700 shadow-xs transition-colors cursor-pointer active:scale-98"
                            >
                                {confirmDialog.confirmLabel || 'Confirm'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
