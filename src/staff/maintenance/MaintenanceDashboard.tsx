import { useState } from 'react'
import {
    IconTools as Tools,
    IconCheck as Check,
    IconClipboardCheck as ClipboardCheck,
    IconBox as Box,
    IconPlus as Plus,
    IconCircleCheck as CircleCheck
} from '@tabler/icons-react'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import MyPayslips from '../components/MyPayslips'

interface ChecklistItem {
    id: string
    task: string
    area: string
    frequency: 'Morning' | 'Afternoon' | 'Evening'
    completed: boolean
}

interface SupplyRequest {
    id: string
    item: string
    quantity: string
    status: 'pending' | 'approved' | 'received'
}

export default function MaintenanceDashboard() {
    const { profile } = useAuth()
    const { showToast } = useToast()
    const [activeTab, setActiveTab] = useState<'facilities' | 'payslips'>('facilities')

    const [checklist, setChecklist] = useState<ChecklistItem[]>([
        { id: 'c1', task: 'Sanitize Computer Lab Workstations & Keyboards', area: 'Lab A & B', frequency: 'Morning', completed: true },
        { id: 'c2', task: 'Classroom Floor Mopping & Dustbin Clearance', area: 'Classrooms 1-4', frequency: 'Morning', completed: true },
        { id: 'c3', task: 'Drinking Water Purifier Filter Inspection', area: 'Ground Floor Hub', frequency: 'Morning', completed: false },
        { id: 'c4', task: 'Washroom Hygiene & Hand Sanitizer Refill', area: 'All Floors', frequency: 'Afternoon', completed: false },
        { id: 'c5', task: 'Air Conditioner Air Filter Dust Clearance', area: 'Server & Lab Room', frequency: 'Evening', completed: false }
    ])

    const [supplies, setSupplies] = useState<SupplyRequest[]>([
        { id: 's1', item: 'Microfiber Cleaning Cloths (Pack of 10)', quantity: '2 packs', status: 'approved' },
        { id: 's2', item: 'Antiseptic Floor Disinfectant Liquid (5L)', quantity: '2 cans', status: 'pending' },
        { id: 's3', item: 'Keyboard Compressed Air Dusters', quantity: '4 cans', status: 'pending' }
    ])

    const [isAddSupplyOpen, setIsAddSupplyOpen] = useState(false)
    const [supplyForm, setSupplyForm] = useState({ item: '', quantity: '' })

    const toggleChecklist = (id: string) => {
        setChecklist(prev => prev.map(item => {
            if (item.id === id) {
                const nextVal = !item.completed
                showToast(`Task marked as ${nextVal ? 'Completed' : 'Pending'}`, 'info')
                return { ...item, completed: nextVal }
            }
            return item
        }))
    }

    const handleAddSupply = (e: React.FormEvent) => {
        e.preventDefault()
        if (!supplyForm.item || !supplyForm.quantity) {
            showToast('Please specify item and required quantity', 'error')
            return
        }

        const newReq: SupplyRequest = {
            id: `sup-${Date.now()}`,
            item: supplyForm.item,
            quantity: supplyForm.quantity,
            status: 'pending'
        }

        setSupplies([newReq, ...supplies])
        showToast('Supplies requisition submitted to Admin', 'success')
        setSupplyForm({ item: '', quantity: '' })
        setIsAddSupplyOpen(false)
    }

    const completedCount = checklist.filter(c => c.completed).length

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-semibold text-[#0F172A] flex items-center gap-2">
                        <Tools className="text-[#2572AB]" size={28} />
                        Campus Facilities &amp; Maintenance Portal
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Welcome, {profile?.full_name || 'Maintenance Staff'} • Campus Cleanliness, Supplies &amp; Facilities Checklist
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setActiveTab('facilities')}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${activeTab === 'facilities'
                            ? 'bg-[#2572AB] text-white'
                            : 'bg-[#FFFFFF] border border-slate-200/90 text-slate-700 hover:bg-slate-100/80'
                            }`}
                    >
                        Daily Maintenance Hub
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
                                <span>Today&apos;s Task Completion</span>
                                <ClipboardCheck size={18} className="text-emerald-600" />
                            </div>
                            <p className="text-2xl font-semibold text-emerald-600">
                                {completedCount} / {checklist.length}
                            </p>
                            <p className="text-[11px] text-slate-500">Routine hygiene checkpoints</p>
                        </div>

                        <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 shadow-xs space-y-1">
                            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                                <span>Supplies Requisitions</span>
                                <Box size={18} className="text-[#2572AB]" />
                            </div>
                            <p className="text-2xl font-semibold text-[#2572AB]">
                                {supplies.length}
                            </p>
                            <p className="text-[11px] text-slate-500">Facility supplies requested</p>
                        </div>

                        <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 shadow-xs space-y-1">
                            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                                <span>Shift Status</span>
                                <CircleCheck size={18} className="text-emerald-600" />
                            </div>
                            <p className="text-sm font-semibold text-[#0F172A]">
                                Morning Shift Active
                            </p>
                            <p className="text-[11px] text-emerald-600 font-semibold">Campus Sanitized</p>
                        </div>
                    </div>

                    {/* Checklist & Supplies Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Daily Tasks Checklist */}
                        <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
                            <div>
                                <h2 className="text-base font-semibold text-[#0F172A]">
                                    Sanitation &amp; Facilities Checklist
                                </h2>
                                <p className="text-xs text-slate-500">Daily hygiene and safety protocol</p>
                            </div>

                            <div className="space-y-2.5">
                                {checklist.map(task => (
                                    <div
                                        key={task.id}
                                        onClick={() => toggleChecklist(task.id)}
                                        className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition-colors ${task.completed
                                            ? 'bg-emerald-50/70 border-emerald-200 text-slate-700'
                                            : 'bg-[#F8FAFC] border-slate-200/80 text-[#0F172A] hover:border-[#BFDBFE]'
                                            }`}
                                    >
                                        <div className="space-y-0.5">
                                            <div className={`text-xs font-semibold ${task.completed ? 'line-through text-slate-400' : ''}`}>
                                                {task.task}
                                            </div>
                                            <div className="text-[10px] text-slate-500">
                                                {task.area} • {task.frequency} Routine
                                            </div>
                                        </div>

                                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-colors ${task.completed
                                            ? 'bg-emerald-600 border-emerald-600 text-white'
                                            : 'border-slate-300 text-transparent'
                                            }`}>
                                            <Check size={14} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Supplies Requests */}
                        <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-base font-semibold text-[#0F172A]">
                                        Consumable Supplies Requisition
                                    </h2>
                                    <p className="text-xs text-slate-500">Sanitizer, cleaning liquids, tools</p>
                                </div>
                                <button
                                    onClick={() => setIsAddSupplyOpen(!isAddSupplyOpen)}
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2572AB] hover:bg-[#1E5E91] text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                                >
                                    <Plus size={14} />
                                    <span>Request Item</span>
                                </button>
                            </div>

                            {/* Add Form */}
                            {isAddSupplyOpen && (
                                <form onSubmit={handleAddSupply} className="p-3 bg-[#EFF6FF]/60 rounded-xl border border-[#BFDBFE]/80 space-y-2.5">
                                    <input
                                        type="text"
                                        placeholder="Item description (e.g. Floor Disinfectant 5L) *"
                                        required
                                        value={supplyForm.item}
                                        onChange={e => setSupplyForm({ ...supplyForm, item: e.target.value })}
                                        className="w-full text-xs p-2 rounded-lg border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] outline-none focus:ring-2 focus:ring-[#2572AB]"
                                    />
                                    <input
                                        type="text"
                                        placeholder="Quantity needed (e.g. 2 cans) *"
                                        required
                                        value={supplyForm.quantity}
                                        onChange={e => setSupplyForm({ ...supplyForm, quantity: e.target.value })}
                                        className="w-full text-xs p-2 rounded-lg border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] outline-none focus:ring-2 focus:ring-[#2572AB]"
                                    />
                                    <div className="flex justify-end gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setIsAddSupplyOpen(false)}
                                            className="px-2.5 py-1 text-xs text-slate-600 hover:text-[#0F172A] cursor-pointer"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            className="px-3 py-1 bg-[#2572AB] hover:bg-[#1E5E91] text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                                        >
                                            Submit Requisition
                                        </button>
                                    </div>
                                </form>
                            )}

                            <div className="space-y-2.5">
                                {supplies.map(sup => (
                                    <div key={sup.id} className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80 flex justify-between items-center text-xs">
                                        <div>
                                            <div className="font-semibold text-[#0F172A]">{sup.item}</div>
                                            <div className="text-[11px] text-slate-500">Qty: {sup.quantity}</div>
                                        </div>
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase border ${sup.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                                            {sup.status}
                                        </span>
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
