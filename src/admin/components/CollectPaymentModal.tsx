import { useState, useEffect } from 'react';
import {
    IconX as X,
    IconCheck as Check,
    IconReceipt as Receipt,
    IconCreditCard as CreditCard,
    IconCurrencyRupee as CurrencyRupee,
    IconCalendar as Calendar,
    IconUser as User
} from '@tabler/icons-react';
import { ThinkingOrb } from 'thinking-orbs';
import { feesService } from '../../services/feesService';
import { useToast } from '../../contexts/ToastContext';

export interface CollectPaymentModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    student: {
        id: string;
        name: string;
        courseId?: number | null;
        courseName?: string;
        studentFeeId?: string;
        totalFee?: number;
        paidAmount?: number;
        dueAmount?: number;
    } | null;
}

export default function CollectPaymentModal({
    isOpen,
    onClose,
    onSuccess,
    student
}: CollectPaymentModalProps) {
    const { showToast } = useToast();
    const [loading, setLoading] = useState(false);

    // Form fields
    const [amount, setAmount] = useState<number>(500);
    const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().split('T')[0]);
    const [paymentMode, setPaymentMode] = useState<'cash' | 'online' | 'bank_transfer' | 'cheque' | 'other'>('cash');
    const [receiptNo, setReceiptNo] = useState<string>('');
    const [monthAllocated, setMonthAllocated] = useState<string>('');
    const [remarks, setRemarks] = useState<string>('');

    // Pre-fill fields on open
    useEffect(() => {
        if (isOpen && student) {
            const currentMonthName = new Date().toLocaleString('default', { month: 'short' });
            const currentYear = new Date().getFullYear();
            setMonthAllocated(`${currentMonthName}-${currentYear}`);

            // Pre-fill amount to remaining due or reasonable default
            const suggestedAmount = student.dueAmount && student.dueAmount > 0
                ? Math.min(student.dueAmount, 1000)
                : 500;
            setAmount(suggestedAmount);

            // Auto-generate reference code
            const randomCode = Math.floor(1000 + Math.random() * 9000);
            setReceiptNo(`REC-${currentYear}-${randomCode}`);
            setRemarks('');
        }
    }, [isOpen, student]);

    if (!isOpen || !student) return null;

    const remainingAfter = Math.max(0, (student.dueAmount ?? 0) - amount);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (amount <= 0) {
            showToast('Please enter a valid payment amount.', 'warning');
            return;
        }

        setLoading(true);
        try {
            await feesService.collectFeeAndSyncTransaction({
                studentId: student.id,
                studentName: student.name,
                studentFeeId: student.studentFeeId,
                courseId: student.courseId,
                courseName: student.courseName,
                amount,
                paymentDate,
                paymentMethod: paymentMode,
                receiptNo: receiptNo.trim() || undefined,
                monthAllocated: monthAllocated.trim() || undefined,
                remarks: remarks.trim() || undefined
            });

            showToast(`Payment of ₹${amount.toLocaleString()} recorded successfully for ${student.name}!`, 'success');
            onSuccess();
            onClose();
        } catch (error) {
            console.error('Error collecting fee:', error);
            showToast('Failed to record payment. Please try again.', 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-3xl w-full max-w-lg shadow-xl overflow-hidden flex flex-col">
                {/* Header */}
                <div className="p-6 border-b border-slate-200/90 flex items-center justify-between bg-[#F8FAFC]">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-[#EFF6FF] text-[#2572AB] flex items-center justify-center border border-[#BFDBFE]">
                            <Receipt size={22} />
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-[#0F172A]">Collect Student Fee</h2>
                            <p className="text-xs text-[#64748B]">Record payment & generate receipt voucher</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-xl text-slate-400 hover:text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    {/* Student Info Card */}
                    <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200/80 space-y-2">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-[#0F172A] font-semibold text-sm">
                                <User size={16} className="text-[#2572AB]" />
                                <span>{student.name}</span>
                            </div>
                            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]">
                                {student.courseName || 'Course Enrolled'}
                            </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80 text-center">
                            <div>
                                <p className="text-[11px] text-[#64748B] uppercase font-semibold">Total Fee</p>
                                <p className="text-xs font-bold tabular-nums text-[#0F172A]">
                                    ₹{(student.totalFee ?? 0).toLocaleString()}
                                </p>
                            </div>
                            <div>
                                <p className="text-[11px] text-[#64748B] uppercase font-semibold">Paid To Date</p>
                                <p className="text-xs font-bold tabular-nums text-emerald-600">
                                    ₹{(student.paidAmount ?? 0).toLocaleString()}
                                </p>
                            </div>
                            <div>
                                <p className="text-[11px] text-[#64748B] uppercase font-semibold">Due Balance</p>
                                <p className="text-xs font-bold tabular-nums text-amber-600">
                                    ₹{(student.dueAmount ?? 0).toLocaleString()}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Amount & Date */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5 flex items-center gap-1.5">
                                <CurrencyRupee size={14} className="text-[#2572AB]" />
                                Payment Amount (₹) <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                required
                                min="1"
                                step="1"
                                value={amount || ''}
                                onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-[#FFFFFF] text-[#0F172A] font-bold tabular-nums text-base focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none"
                                placeholder="500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5 flex items-center gap-1.5">
                                <Calendar size={14} className="text-[#2572AB]" />
                                Payment Date <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="date"
                                required
                                value={paymentDate}
                                onChange={(e) => setPaymentDate(e.target.value)}
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-[#FFFFFF] text-[#0F172A] font-medium text-sm focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none"
                            />
                        </div>
                    </div>

                    {/* Mode & Allocation */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5 flex items-center gap-1.5">
                                <CreditCard size={14} className="text-[#2572AB]" />
                                Payment Mode <span className="text-red-500">*</span>
                            </label>
                            <select
                                value={paymentMode}
                                onChange={(e) => setPaymentMode(e.target.value as any)}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#FFFFFF] text-[#0F172A] text-sm font-medium focus:border-[#2572AB] outline-none"
                            >
                                <option value="cash">Cash In Hand</option>
                                <option value="online">Online / UPI / QR</option>
                                <option value="bank_transfer">Direct Bank Transfer</option>
                                <option value="cheque">Bank Cheque</option>
                                <option value="other">Other Mode</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                                Allocated Month / Purpose
                            </label>
                            <input
                                type="text"
                                value={monthAllocated}
                                onChange={(e) => setMonthAllocated(e.target.value)}
                                placeholder="e.g. Oct-2026, Admission"
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#FFFFFF] text-[#0F172A] text-sm font-medium focus:border-[#2572AB] outline-none"
                            />
                        </div>
                    </div>

                    {/* Receipt No & Remarks */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                                Receipt / Voucher Ref
                            </label>
                            <input
                                type="text"
                                value={receiptNo}
                                onChange={(e) => setReceiptNo(e.target.value)}
                                placeholder="REC-2026-001"
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#FFFFFF] text-[#0F172A] text-sm font-mono focus:border-[#2572AB] outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                                Internal Remarks (Optional)
                            </label>
                            <input
                                type="text"
                                value={remarks}
                                onChange={(e) => setRemarks(e.target.value)}
                                placeholder="Note / bank tx ID..."
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#FFFFFF] text-[#0F172A] text-sm focus:border-[#2572AB] outline-none"
                            />
                        </div>
                    </div>

                    {/* Due calculation preview */}
                    {student.dueAmount !== undefined && (
                        <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80 flex items-center justify-between text-xs">
                            <span className="text-[#64748B]">Balance remaining after this payment:</span>
                            <span className="font-bold tabular-nums text-[#0F172A]">
                                ₹{remainingAfter.toLocaleString()}
                            </span>
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-3 px-4 rounded-xl border border-slate-200 text-[#475569] hover:bg-slate-50 text-sm font-semibold transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading || amount <= 0}
                            className="flex-1 py-3 px-4 rounded-xl bg-[#2572AB] hover:bg-[#1E5E91] disabled:opacity-50 text-white text-sm font-semibold shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                            {loading ? (
                                <ThinkingOrb state="working" size={20} theme="dark" color="#FFFFFF" aria-label="Recording" />
                            ) : (
                                <>
                                    <Check size={18} />
                                    <span className="tabular-nums">Collect ₹{amount.toLocaleString()}</span>
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
