import { useState, useEffect } from 'react'
import {
    IconHistory,
    IconSearch,
    IconFilter,
    IconRefresh,
    IconUser,
    IconClock,
    IconEye,
    IconX,
    IconDatabase
} from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { auditService, type AuditLogEntry } from '../../services/auditService'
import { useToast } from '../../contexts/ToastContext'

export default function AdminAuditLogs() {
    const { showToast } = useToast()
    const [logs, setLogs] = useState<AuditLogEntry[]>([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [actionFilter, setActionFilter] = useState<string>('all')
    const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null)

    const fetchLogs = async () => {
        setLoading(true)
        try {
            const data = await auditService.getRecentLogs(100)
            setLogs(data)
        } catch (err: any) {
            console.error('Error loading audit logs:', err)
            showToast('Failed to load audit logs', 'error')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchLogs()
    }, [])

    const filteredLogs = logs.filter(log => {
        const matchesSearch =
            (log.user_email?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
            (log.action?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
            (log.resource_type?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
            (log.resource_id?.toLowerCase() || '').includes(searchTerm.toLowerCase())

        const matchesAction = actionFilter === 'all' || log.resource_type === actionFilter
        return matchesSearch && matchesAction
    })

    const resourceTypes = Array.from(new Set(logs.map(l => l.resource_type).filter(Boolean)))

    const formatTimestamp = (ts?: string) => {
        if (!ts) return 'Unknown'
        try {
            return new Date(ts).toLocaleString('en-IN', {
                dateStyle: 'medium',
                timeStyle: 'medium'
            })
        } catch {
            return ts
        }
    }

    return (
        <div className="space-y-6 max-w-7xl mx-auto pb-16">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#FFFFFF] p-6 rounded-2xl border border-slate-200/90 shadow-sm">
                <div>
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-[#EFF6FF] border border-[#BFDBFE]/90 text-[#2572AB] rounded-xl">
                            <IconHistory size={24} />
                        </div>
                        <div>
                            <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Security & Audit Logs</h1>
                            <p className="text-[#475569] text-sm">
                                Immutable chronological record of administrative actions, enrollments, and ledger changes
                            </p>
                        </div>
                    </div>
                </div>

                <button
                    onClick={fetchLogs}
                    disabled={loading}
                    className="flex items-center gap-2 px-4 py-2 bg-[#F8FAFC] hover:bg-[#EFF6FF] hover:border-[#BFDBFE]/90 border border-slate-200/90 text-[#0F172A] rounded-xl text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
                >
                    {loading ? <ThinkingOrb state="working" size={20} theme="light" color="#2572AB" /> : <IconRefresh size={18} />}
                    <span>Refresh Logs</span>
                </button>
            </div>

            {/* Filter / Search Bar */}
            <div className="flex flex-col sm:flex-row gap-4 bg-[#FFFFFF] p-4 rounded-2xl border border-slate-200/90">
                <div className="relative flex-1">
                    <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                        type="text"
                        placeholder="Search logs by actor email, action, resource, or ID..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-[#F8FAFC] border border-slate-200/90 rounded-xl text-sm text-[#0F172A] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2572AB]/20 focus:border-[#2572AB] focus:bg-[#FFFFFF] transition-colors"
                    />
                </div>

                <div className="flex items-center gap-2">
                    <IconFilter size={18} className="text-slate-400 shrink-0" />
                    <select
                        value={actionFilter}
                        onChange={(e) => setActionFilter(e.target.value)}
                        className="px-3 py-2 bg-[#F8FAFC] border border-slate-200/90 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2572AB]/20 focus:border-[#2572AB] focus:bg-[#FFFFFF] transition-colors"
                    >
                        <option value="all">All Domains</option>
                        {resourceTypes.map(rt => (
                            <option key={rt} value={rt}>{rt.toUpperCase()}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Logs Table */}
            <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                {loading ? (
                    <div className="p-12 flex flex-col items-center justify-center gap-3">
                        <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
                        <p className="text-sm font-medium text-[#475569]">Loading audit records...</p>
                    </div>
                ) : filteredLogs.length === 0 ? (
                    <div className="p-12 text-center text-[#475569]">
                        <IconDatabase size={40} className="mx-auto mb-2 text-slate-400" />
                        <p className="font-medium text-[#0F172A]">No audit logs found</p>
                        <p className="text-xs text-slate-500 mt-1">Actions performed by administrators will appear here in real time.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm border-collapse">
                            <thead>
                                <tr className="border-b border-slate-200/90 bg-[#F8FAFC] text-slate-500 font-semibold text-xs uppercase tracking-wider">
                                    <th className="py-3.5 px-6">Timestamp</th>
                                    <th className="py-3.5 px-6">Actor</th>
                                    <th className="py-3.5 px-6">Action</th>
                                    <th className="py-3.5 px-6">Domain</th>
                                    <th className="py-3.5 px-6">Resource ID</th>
                                    <th className="py-3.5 px-6 text-right">Details</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium text-[#475569]">
                                {filteredLogs.map((log, idx) => (
                                    <tr key={log.id || idx} className="hover:bg-[#F8FAFC] transition-colors">
                                        <td className="py-3.5 px-6 whitespace-nowrap text-xs text-[#475569] font-mono tabular-nums flex items-center gap-1.5">
                                            <IconClock size={14} className="text-slate-400" />
                                            {formatTimestamp(log.created_at)}
                                        </td>
                                        <td className="py-3.5 px-6">
                                            <div className="flex items-center gap-2">
                                                <div className="w-6 h-6 rounded-full bg-[#F8FAFC] border border-slate-200/90 flex items-center justify-center text-[#475569]">
                                                    <IconUser size={14} />
                                                </div>
                                                <div>
                                                    <span className="text-[#0F172A] font-medium block truncate max-w-[180px]">
                                                        {log.user_email || 'System Action'}
                                                    </span>
                                                    {log.user_role && (
                                                        <span className="text-[10px] uppercase font-semibold text-[#2572AB] bg-[#EFF6FF] border border-[#BFDBFE]/90 px-1.5 py-0.5 rounded">
                                                            {log.user_role}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-3.5 px-6">
                                            <span className="font-semibold text-[#0F172A] font-mono text-xs">
                                                {log.action}
                                            </span>
                                        </td>
                                        <td className="py-3.5 px-6">
                                            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#F8FAFC] text-[#475569] border border-slate-200/90">
                                                {log.resource_type || 'system'}
                                            </span>
                                        </td>
                                        <td className="py-3.5 px-6 font-mono text-xs text-slate-500 max-w-[140px] truncate">
                                            {log.resource_id || '—'}
                                        </td>
                                        <td className="py-3.5 px-6 text-right">
                                            <button
                                                onClick={() => setSelectedLog(log)}
                                                className="p-1.5 text-slate-400 hover:text-[#2572AB] hover:bg-[#EFF6FF] rounded-lg transition-colors cursor-pointer"
                                                title="View raw payload"
                                            >
                                                <IconEye size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Inspect Modal */}
            {selectedLog && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-[#FFFFFF] rounded-2xl max-w-xl w-full border border-slate-200/90 shadow-2xl overflow-hidden">
                        <div className="flex items-center justify-between p-5 border-b border-slate-200/90 bg-[#F8FAFC]">
                            <div>
                                <h3 className="font-semibold text-[#0F172A] text-lg">Audit Record Details</h3>
                                <p className="text-xs text-[#475569] font-mono mt-0.5">
                                    Action: {selectedLog.action}
                                </p>
                            </div>
                            <button
                                onClick={() => setSelectedLog(null)}
                                className="p-1.5 text-slate-400 hover:text-[#0F172A] rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
                            >
                                <IconX size={20} />
                            </button>
                        </div>

                        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                            <div className="grid grid-cols-2 gap-4 text-xs">
                                <div>
                                    <span className="text-slate-500 block mb-1">Actor Email</span>
                                    <span className="font-medium text-[#0F172A]">{selectedLog.user_email || 'System'}</span>
                                </div>
                                <div>
                                    <span className="text-slate-500 block mb-1">Timestamp</span>
                                    <span className="font-medium text-[#0F172A] tabular-nums">{formatTimestamp(selectedLog.created_at)}</span>
                                </div>
                                <div>
                                    <span className="text-slate-500 block mb-1">Target Entity</span>
                                    <span className="font-medium text-[#0F172A]">{selectedLog.resource_type} ({selectedLog.resource_id || 'N/A'})</span>
                                </div>
                                <div>
                                    <span className="text-slate-500 block mb-1">User Agent</span>
                                    <span className="font-mono text-[#475569] truncate block">{selectedLog.user_agent || 'Unknown'}</span>
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2">
                                    Structured Metadata Payload
                                </label>
                                <pre className="p-4 bg-[#F8FAFC] text-[#0F172A] rounded-xl text-xs font-mono overflow-x-auto border border-slate-200/90 leading-relaxed">
                                    {JSON.stringify(selectedLog.details || {}, null, 2)}
                                </pre>
                            </div>
                        </div>

                        <div className="p-4 border-t border-slate-200/90 bg-[#F8FAFC] flex justify-end">
                            <button
                                onClick={() => setSelectedLog(null)}
                                className="px-4 py-2 bg-[#FFFFFF] border border-slate-200/90 hover:bg-slate-100 text-[#0F172A] rounded-xl text-sm font-semibold transition-colors cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
