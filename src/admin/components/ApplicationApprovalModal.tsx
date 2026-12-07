import { useState, useEffect } from 'react'
import { IconX as X, IconCircleCheck as CheckCircle, IconAlertTriangle as AlertTriangle, IconBook2 as BookOpen, IconUserPlus as UserPlus, IconInfoCircle as Info, IconCreditCard as CreditCard } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { supabase } from '../../lib/supabase'
import { enrollmentService } from '../../services/enrollmentService'
import type { EnrollmentApplication } from '../../types'

interface ApplicationApprovalModalProps {
    isOpen: boolean
    onClose: () => void
    application: EnrollmentApplication
    onSuccess: () => void
}

export default function ApplicationApprovalModal({ isOpen, onClose, application, onSuccess }: ApplicationApprovalModalProps) {
    
    // Core State
    const [classes, setClasses] = useState<any[]>([])
    const [loadingClasses, setLoadingClasses] = useState(true)
    const [selectedClassId, setSelectedClassId] = useState<string>('') 
    
    // Dynamic Creation State
    const [isCreatingClass, setIsCreatingClass] = useState(false)
    const [newBatchCapacity, setNewBatchCapacity] = useState(30)

    // Override State
    const [overrideBaseFee, setOverrideBaseFee] = useState<number>(0)
    const [overrideDiscount, setOverrideDiscount] = useState<number>(0)

    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (isOpen) {
            fetchClasses()
            // Assume default overrides based on mock 
            setOverrideBaseFee(12000)
            if (application.payment_plan === 'one_time') setOverrideDiscount(1200)
        }
    }, [isOpen, application])

    const fetchClasses = async () => {
        setLoadingClasses(true)
        try {
            const { data, error } = await supabase
                .from('classes')
                .select('*')
                .eq('course_id', application.course_id)
                .order('batch_number', { ascending: false })

            if (error) throw error
            setClasses(data || [])
            if (data && data.length > 0) {
                setSelectedClassId(data[0].id)
                setIsCreatingClass(false)
            } else {
                setSelectedClassId('new')
                setIsCreatingClass(true)
            }
        } catch (err: any) {
            console.error("Error fetching classes", err)
            setError("Failed to load classes for this course.")
        } finally {
            setLoadingClasses(false)
        }
    }

    const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const val = e.target.value
        setSelectedClassId(val)
        if (val === 'new') {
            setIsCreatingClass(true)
        } else {
            setIsCreatingClass(false)
        }
    }

    const handleApprove = async () => {
        if (!selectedClassId) {
            setError("Please select or create a class to assign.")
            return
        }

        setSubmitting(true)
        setError(null)
        try {
            let finalClassId = selectedClassId

            // 1. Create class dynamically if selected
            if (finalClassId === 'new') {
                const nextNumber = classes.length > 0 ? classes[0].batch_number + 1 : 1
                const batchName = `Batch ${nextNumber}`

                const { data: newClass, error: classError } = await supabase
                    .from('classes')
                    .insert({
                        course_id: application.course_id,
                        batch_name: batchName,
                        batch_number: nextNumber,
                        capacity: newBatchCapacity
                    })
                    .select()
                    .single()

                if (classError) throw new Error("Failed to create new class: " + classError.message)
                finalClassId = newClass.id
            }

            // 2. Approve and Enroll with overridden fees
            await enrollmentService.approveApplication(
                application.id, 
                parseInt(finalClassId), 
                { base_fee: overrideBaseFee, discount: overrideDiscount }, 
                application
            )

            onSuccess()
        } catch (err: any) {
            console.error(err)
            setError(err.message || "Approval failed")
        } finally {
            setSubmitting(false)
        }
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm" onClick={onClose}></div>
            
            <div className="relative w-full max-w-2xl bg-[#FFFFFF] border border-slate-200/90 rounded-3xl shadow-xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
                <div className="px-6 py-4 border-b border-slate-200/90 flex items-center justify-between bg-[#FFFFFF] sticky top-0 z-10">
                    <h2 className="text-xl font-semibold text-[#0F172A] flex items-center gap-2">
                        <CheckCircle className="text-emerald-600" /> Approve & Assign
                    </h2>
                    <button onClick={onClose} className="p-2 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-500 hover:text-[#0F172A] transition-colors cursor-pointer">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto flex-1 bg-[#F8FAFC] space-y-6">
                    {error && (
                        <div className="bg-red-50 text-red-700 p-4 rounded-xl flex items-start gap-3 border border-red-200">
                            <AlertTriangle className="mt-0.5 shrink-0" size={18} />
                            <p className="text-sm font-medium">{error}</p>
                        </div>
                    )}

                    {/* Applicant Summary */}
                    <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-2xl p-5 shadow-xs">
                        <h3 className="text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-4 border-b border-slate-100 pb-2">Student Assignment</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-xs text-[#64748B]">Applicant</p>
                                <p className="font-semibold text-[#0F172A]">{application.full_name}</p>
                            </div>
                            <div>
                                <p className="text-xs text-[#64748B]">Target Course</p>
                                <p className="font-semibold text-[#0F172A]">{application.course?.course_name}</p>
                            </div>
                        </div>
                    </div>

                    {/* Class Assignment & Creation */}
                    <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-2xl p-5 shadow-xs">
                        <h3 className="text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
                            <BookOpen size={16} className="text-[#2572AB]"/> Select / Create Class
                        </h3>
                        
                        {loadingClasses ? (
                            <div className="h-14 flex items-center justify-center gap-2.5 text-[#64748B] text-sm">
                                <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" aria-label="Loading classes" />
                                <span>Loading available classes...</span>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <label className="block">
                                    <span className="text-sm font-semibold text-[#0F172A] mb-2 block">Choose Active Batch</span>
                                    <select 
                                        value={selectedClassId}
                                        onChange={handleSelectChange}
                                        className="w-full bg-[#FFFFFF] border border-slate-200 text-[#0F172A] rounded-xl px-4 py-3 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none"
                                    >
                                        {classes.length > 0 && <optgroup label="Existing Batches">
                                            {classes.map(cls => (
                                                <option key={cls.id} value={cls.id}>
                                                    {cls.batch_name} (Capacity: {cls.capacity})
                                                </option>
                                            ))}
                                        </optgroup>}
                                        <optgroup label="Actions">
                                            <option value="new" className="font-semibold text-[#2572AB]">+ Create New Class Batch</option>
                                        </optgroup>
                                    </select>
                                </label>

                                {isCreatingClass && (
                                    <div className="bg-[#EFF6FF] p-4 rounded-xl border border-[#BFDBFE] animate-in slide-in-from-top-2">
                                        <div className="flex items-start gap-3 mb-3">
                                            <Info size={18} className="text-[#2572AB] mt-0.5" />
                                            <div>
                                                <p className="text-sm font-semibold text-[#0F172A]">Dynamic Class Creation</p>
                                                <p className="text-xs text-[#475569]">A new sequential batch will be automatically created and assigned.</p>
                                            </div>
                                        </div>
                                        <label className="block mt-2 text-sm font-semibold text-[#0F172A]">
                                            New Batch Capacity
                                            <input 
                                                type="number" 
                                                value={newBatchCapacity}
                                                onChange={e => setNewBatchCapacity(parseInt(e.target.value) || 30)}
                                                className="w-full mt-1 px-3 py-2 border border-[#BFDBFE] bg-[#FFFFFF] text-[#0F172A] rounded-lg outline-none focus:border-[#2572AB]"
                                            />
                                        </label>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Fee Overrides */}
                    <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-2xl p-5 shadow-xs">
                        <h3 className="text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
                            <CreditCard size={16} className="text-[#2572AB]"/> Fee Configuration
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                            <label className="block text-sm font-semibold text-[#0F172A]">
                                Base Fee (Total)
                                <div className="relative mt-1">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">₹</span>
                                    <input 
                                        type="number" 
                                        value={overrideBaseFee}
                                        onChange={e => setOverrideBaseFee(parseInt(e.target.value) || 0)}
                                        className="w-full pl-8 pr-4 py-2 bg-[#FFFFFF] border border-slate-200 text-[#0F172A] tabular-nums rounded-xl focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-[border-color,box-shadow]"
                                    />
                                </div>
                            </label>
                            <label className="block text-sm font-semibold text-[#0F172A]">
                                Custom Discount
                                <div className="relative mt-1">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">₹</span>
                                    <input 
                                        type="number" 
                                        value={overrideDiscount}
                                        onChange={e => setOverrideDiscount(parseInt(e.target.value) || 0)}
                                        className="w-full pl-8 pr-4 py-2 bg-[#FFFFFF] border border-slate-200 text-[#0F172A] tabular-nums rounded-xl focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-[border-color,box-shadow]"
                                    />
                                </div>
                            </label>
                        </div>
                        <div className="mt-4 p-3 bg-[#F8FAFC] rounded-lg flex justify-between items-center text-sm border border-slate-200/80">
                            <span className="text-[#64748B] font-medium">Final Projected Fee:</span>
                            <span className="font-bold tabular-nums text-lg text-[#0F172A]">₹{overrideBaseFee - overrideDiscount}</span>
                        </div>
                    </div>
                </div>

                <div className="px-6 py-4 bg-[#FFFFFF] border-t border-slate-200/90 flex justify-end gap-3 sticky bottom-0">
                    <button 
                        onClick={onClose}
                        disabled={submitting}
                        className="px-6 py-2.5 rounded-xl font-semibold text-[#475569] hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button 
                        onClick={handleApprove}
                        disabled={submitting || (!selectedClassId && !isCreatingClass)}
                        className="px-6 py-2.5 rounded-xl font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-2 transition-colors shadow-sm cursor-pointer"
                    >
                        {submitting ? (
                            <><ThinkingOrb state="working" size={20} theme="dark" color="#FFFFFF" aria-label="Processing" /> Processing...</>
                        ) : (
                            <><UserPlus size={18} /> Confirm Profile & Enroll</>
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}
