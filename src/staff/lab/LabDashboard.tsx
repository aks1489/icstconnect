import { useState } from 'react'
import {
    IconDeviceLaptop as Laptop,
    IconTools as Tools,
    IconAlertTriangle as AlertTriangle,
    IconCheck as Check,
    IconPlus as Plus
} from '@tabler/icons-react'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import MyPayslips from '../components/MyPayslips'

interface Workstation {
    id: string
    name: string
    lab: string
    os: string
    status: 'online' | 'maintenance' | 'offline'
}

interface FaultTicket {
    id: string
    workstation: string
    issue: string
    reportedAt: string
    status: 'open' | 'resolving' | 'closed'
}

export default function LabDashboard() {
    const { profile } = useAuth()
    const { showToast } = useToast()
    const [activeTab, setActiveTab] = useState<'infrastructure' | 'payslips'>('infrastructure')

    const [workstations] = useState<Workstation[]>([
        { id: 'ws1', name: 'PC-01 (Master)', lab: 'Lab A (Programming)', os: 'Windows 11 / VS Code / Python', status: 'online' },
        { id: 'ws2', name: 'PC-02', lab: 'Lab A (Programming)', os: 'Windows 11 / GCC / DevC++', status: 'online' },
        { id: 'ws3', name: 'PC-03', lab: 'Lab A (Programming)', os: 'Windows 11 / VS Code', status: 'maintenance' },
        { id: 'ws4', name: 'PC-04', lab: 'Lab B (Hardware & Office)', os: 'Windows 10 / MS Office', status: 'online' },
        { id: 'ws5', name: 'PC-05', lab: 'Lab B (Hardware & Office)', os: 'Windows 10 / Typing Master', status: 'online' },
        { id: 'ws6', name: 'PC-06', lab: 'Lab B (Hardware & Office)', os: 'Windows 10 / TallyPrime', status: 'offline' }
    ])

    const [tickets, setTickets] = useState<FaultTicket[]>([
        { id: 't1', workstation: 'PC-03 (Lab A)', issue: 'Keyboard USB port loose / intermittent disconnect', reportedAt: 'Yesterday', status: 'resolving' },
        { id: 't2', workstation: 'PC-06 (Lab B)', issue: 'RAM memory beep on cold boot', reportedAt: '2 days ago', status: 'open' }
    ])

    const [isAddTicketOpen, setIsAddTicketOpen] = useState(false)
    const [ticketForm, setTicketForm] = useState({ workstation: '', issue: '' })

    const handleAddTicket = (e: React.FormEvent) => {
        e.preventDefault()
        if (!ticketForm.workstation || !ticketForm.issue) {
            showToast('Please specify workstation and problem description', 'error')
            return
        }

        const newTicket: FaultTicket = {
            id: `t-${Date.now()}`,
            workstation: ticketForm.workstation,
            issue: ticketForm.issue,
            reportedAt: 'Just now',
            status: 'open'
        }

        setTickets([newTicket, ...tickets])
        showToast('Hardware maintenance ticket registered', 'success')
        setTicketForm({ workstation: '', issue: '' })
        setIsAddTicketOpen(false)
    }

    const onlineCount = workstations.filter(w => w.status === 'online').length
    const maintCount = workstations.filter(w => w.status === 'maintenance').length

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-semibold text-[#0F172A] flex items-center gap-2">
                        <Laptop className="text-[#2572AB]" size={28} />
                        Lab Infrastructure &amp; Hardware Portal
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Welcome, {profile?.full_name || 'Lab Assistant'} • Computer Lab Workstation Status &amp; Maintenance
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setActiveTab('infrastructure')}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${activeTab === 'infrastructure'
                            ? 'bg-[#2572AB] text-white'
                            : 'bg-[#FFFFFF] border border-slate-200/90 text-slate-700 hover:bg-slate-100/80'
                            }`}
                    >
                        Lab Workstations
                    </button>
                    <button
                        onClick={() => setActiveTab('payslips')}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${activeTab === 'payslips'
                            ? 'bg-[#2572AB] text-white'
                            : 'bg-[#FFFFFF] border border-slate-200/90 text-slate-700 hover:bg-slate-100/80'
                            }`}
                    >
                        My Payslips &amp; Salary
                    </button>
                </div>
            </div>

            {/* TAB CONTENT */}
            {activeTab === 'payslips' ? (
                <MyPayslips embedded />
            ) : (
                <div className="space-y-6">
                    {/* Operational KPIs */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 shadow-xs space-y-1">
                            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                                <span>Operational Workstations</span>
                                <Check size={18} className="text-emerald-600" />
                            </div>
                            <p className="text-2xl font-semibold text-emerald-600">
                                {onlineCount} / {workstations.length}
                            </p>
                            <p className="text-[11px] text-slate-500">Ready for batch sessions</p>
                        </div>

                        <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 shadow-xs space-y-1">
                            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                                <span>Active Maintenance</span>
                                <Tools size={18} className="text-amber-600" />
                            </div>
                            <p className="text-2xl font-semibold text-amber-600">
                                {maintCount}
                            </p>
                            <p className="text-[11px] text-slate-500">Hardware checks in progress</p>
                        </div>

                        <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 shadow-xs space-y-1">
                            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                                <span>Open Tickets</span>
                                <AlertTriangle size={18} className="text-rose-600" />
                            </div>
                            <p className="text-2xl font-semibold text-rose-600">
                                {tickets.length}
                            </p>
                            <p className="text-[11px] text-slate-500">Requires technical repair</p>
                        </div>
                    </div>

                    {/* Workstations Grid & Maintenance Tickets */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Workstations Status */}
                        <div className="lg:col-span-2 bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-base font-semibold text-[#0F172A]">
                                        Workstation Roster
                                    </h2>
                                    <p className="text-xs text-slate-500">Lab PC hardware inventory</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {workstations.map(ws => (
                                    <div key={ws.id} className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-2">
                                        <div className="flex justify-between items-start">
                                            <div className="font-semibold text-xs text-[#0F172A] flex items-center gap-1.5">
                                                <Laptop size={16} className="text-[#2572AB]" />
                                                <span>{ws.name}</span>
                                            </div>
                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase border ${ws.status === 'online'
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                : ws.status === 'maintenance'
                                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                                    : 'bg-rose-50 text-rose-700 border-rose-200'
                                                }`}>
                                                {ws.status}
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-slate-600">{ws.lab}</p>
                                        <p className="text-[10px] font-mono text-slate-500">{ws.os}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Fault Tickets */}
                        <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-base font-semibold text-[#0F172A]">
                                        Fault Tickets
                                    </h2>
                                    <p className="text-xs text-slate-500">Incident reporting</p>
                                </div>
                                <button
                                    onClick={() => setIsAddTicketOpen(!isAddTicketOpen)}
                                    className="p-1.5 bg-[#2572AB] hover:bg-[#1E5E91] text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                                    title="Add Ticket"
                                    aria-label="Add Ticket"
                                >
                                    <Plus size={16} />
                                </button>
                            </div>

                            {/* Ticket Form */}
                            {isAddTicketOpen && (
                                <form onSubmit={handleAddTicket} className="p-3 bg-[#EFF6FF]/60 rounded-xl border border-[#BFDBFE]/80 space-y-2.5">
                                    <input
                                        type="text"
                                        placeholder="Workstation / Component *"
                                        required
                                        value={ticketForm.workstation}
                                        onChange={e => setTicketForm({ ...ticketForm, workstation: e.target.value })}
                                        className="w-full text-xs p-2 rounded-lg border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] outline-none focus:ring-2 focus:ring-[#2572AB]"
                                    />
                                    <textarea
                                        rows={2}
                                        placeholder="Fault Description *"
                                        required
                                        value={ticketForm.issue}
                                        onChange={e => setTicketForm({ ...ticketForm, issue: e.target.value })}
                                        className="w-full text-xs p-2 rounded-lg border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] outline-none focus:ring-2 focus:ring-[#2572AB] resize-none"
                                    />
                                    <div className="flex justify-end gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setIsAddTicketOpen(false)}
                                            className="px-2.5 py-1 text-xs text-slate-600 hover:text-[#0F172A] cursor-pointer"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            className="px-3 py-1 bg-[#2572AB] hover:bg-[#1E5E91] text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                                        >
                                            Submit Ticket
                                        </button>
                                    </div>
                                </form>
                            )}

                            <div className="space-y-2.5">
                                {tickets.map(tk => (
                                    <div key={tk.id} className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-xs space-y-1">
                                        <div className="flex justify-between items-center">
                                            <span className="font-semibold text-[#0F172A]">{tk.workstation}</span>
                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase border ${tk.status === 'open' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                                                {tk.status}
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-slate-600">{tk.issue}</p>
                                        <p className="text-[10px] text-slate-400 font-mono">{tk.reportedAt}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
