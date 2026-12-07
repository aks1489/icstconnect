import { useState, useEffect, useMemo } from 'react'
import { ThinkingOrb } from 'thinking-orbs'
import {
    IconReceipt as Receipt,
    IconPrinter as Printer,
    IconCheck as Check,
    IconClock as Clock,
    IconBuildingBank as BuildingBank,
    IconRefresh as Refresh,
    IconFileText as FileText,
    IconCalendar as Calendar
} from '@tabler/icons-react'
import { useAuth } from '../../contexts/AuthContext'
import { payrollService, type StaffPayslip } from '../../services/payrollService'
import PayslipPrintModal from '../../admin/components/PayslipPrintModal'
import { useToast } from '../../contexts/ToastContext'

export default function MyPayslips({ embedded = false }: { embedded?: boolean }) {
    const { profile } = useAuth()
    const { showToast } = useToast()
    const [payslips, setPayslips] = useState<StaffPayslip[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedPayslip, setSelectedPayslip] = useState<StaffPayslip | null>(null)

    useEffect(() => {
        if (profile?.id) {
            loadMyPayslips()
        }
    }, [profile?.id])

    const loadMyPayslips = async () => {
        if (!profile?.id) return
        setLoading(true)
        try {
            const data = await payrollService.getPayslipsByEmployee(profile.id)
            setPayslips(data)
        } catch (err) {
            console.error('Error fetching employee payslips:', err)
            showToast('Unable to load your payslip history', 'error')
        } finally {
            setLoading(false)
        }
    }

    const stats = useMemo(() => {
        const totalReceived = payslips
            .filter(p => p.status === 'paid')
            .reduce((sum, p) => sum + (Number(p.net_salary) || 0), 0)

        const latestPaid = payslips.find(p => p.status === 'paid')

        return {
            totalReceived,
            latestNet: latestPaid ? latestPaid.net_salary : 0,
            latestPeriod: latestPaid
                ? `${payrollService.getMonthShort(latestPaid.pay_period_month)} ${latestPaid.pay_period_year}`
                : 'N/A',
            count: payslips.length
        }
    }, [payslips])

    const HeadingTag = embedded ? 'h2' : 'h1'

    return (
        <div className="space-y-6">
            {/* Top Bar */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <HeadingTag className="text-2xl font-semibold text-[#0F172A] flex items-center gap-2">
                        <Receipt className="text-[#2572AB]" size={24} />
                        My Salary &amp; Payslip Vault
                    </HeadingTag>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Official monthly institutional salary disbursals, vouchers, and tax breakdown
                    </p>
                </div>

                <button
                    onClick={loadMyPayslips}
                    className="p-2.5 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-slate-600 hover:bg-slate-100/80 hover:text-[#0F172A] transition-colors cursor-pointer"
                    title="Refresh Payslips"
                    aria-label="Refresh Payslips"
                >
                    <Refresh size={18} />
                </button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 shadow-xs space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                        <span>Total Disbursed (To Date)</span>
                        <BuildingBank size={18} className="text-emerald-600" />
                    </div>
                    <p className="text-2xl font-semibold text-emerald-600">
                        ₹{stats.totalReceived.toLocaleString()}
                    </p>
                    <p className="text-[11px] text-slate-500">Across verified payroll periods</p>
                </div>

                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 shadow-xs space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                        <span>Latest Disbursed Salary</span>
                        <Receipt size={18} className="text-[#2572AB]" />
                    </div>
                    <p className="text-2xl font-semibold text-[#2572AB]">
                        {stats.latestNet ? `₹${stats.latestNet.toLocaleString()}` : '—'}
                    </p>
                    <p className="text-[11px] text-slate-500">Period: {stats.latestPeriod}</p>
                </div>

                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 shadow-xs space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                        <span>Payslips on File</span>
                        <FileText size={18} className="text-[#2572AB]" />
                    </div>
                    <p className="text-2xl font-semibold text-[#0F172A]">
                        {stats.count}
                    </p>
                    <p className="text-[11px] text-slate-500">Institutional vouchers issued</p>
                </div>
            </div>

            {/* Payslip History Table */}
            <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-slate-200/90 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                <th className="p-4">Pay Period</th>
                                <th className="p-4">Voucher No</th>
                                <th className="p-4">Basic Pay</th>
                                <th className="p-4">Allowances</th>
                                <th className="p-4">Deductions</th>
                                <th className="p-4">Net Salary</th>
                                <th className="p-4">Status</th>
                                <th className="p-4 text-right">Download / Print</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                            {loading ? (
                                <tr>
                                    <td colSpan={8} className="p-8 text-center text-slate-500">
                                        <div className="flex items-center justify-center gap-2.5">
                                            <ThinkingOrb state="working" size={20} theme="light" color="#2572AB" aria-label="Loading payslips" />
                                            <span>Loading your personal payslips...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : payslips.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="p-12 text-center">
                                        <Receipt size={40} className="mx-auto text-slate-300 mb-3" />
                                        <p className="text-sm font-semibold text-[#0F172A]">
                                            No payslips issued yet
                                        </p>
                                        <p className="text-xs text-slate-500 mt-1">
                                            Once accounts or admin disburse your monthly payslips, they will appear here.
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                payslips.map(slip => {
                                    const monthLabel = payrollService.getMonthName(slip.pay_period_month)

                                    return (
                                        <tr key={slip.id} className="hover:bg-[#F8FAFC] transition-colors">
                                            {/* Period */}
                                            <td className="p-4 font-semibold text-[#0F172A] flex items-center gap-2">
                                                <Calendar size={15} className="text-[#2572AB]" />
                                                <span>{monthLabel} {slip.pay_period_year}</span>
                                            </td>

                                            {/* Voucher No */}
                                            <td className="p-4 font-mono font-semibold text-[#2572AB]">
                                                {slip.voucher_no}
                                            </td>

                                            {/* Basic */}
                                            <td className="p-4 font-mono text-slate-700">
                                                ₹{(slip.basic_salary || 0).toLocaleString()}
                                            </td>

                                            {/* Allowances */}
                                            <td className="p-4 font-mono text-emerald-600">
                                                +₹{(slip.allowances || 0).toLocaleString()}
                                            </td>

                                            {/* Deductions */}
                                            <td className="p-4 font-mono text-rose-600">
                                                -₹{(slip.deductions || 0).toLocaleString()}
                                            </td>

                                            {/* Net Salary */}
                                            <td className="p-4 font-mono font-semibold text-[#0F172A] text-sm">
                                                ₹{(slip.net_salary || 0).toLocaleString()}
                                            </td>

                                            {/* Status */}
                                            <td className="p-4">
                                                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${slip.status === 'paid'
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                    : slip.status === 'approved'
                                                        ? 'bg-[#EFF6FF] text-[#2572AB] border-[#BFDBFE]/80'
                                                        : 'bg-amber-50 text-amber-700 border-amber-200'
                                                    }`}>
                                                    {slip.status === 'paid' && <Check size={12} />}
                                                    {slip.status === 'pending' && <Clock size={12} />}
                                                    {slip.status}
                                                </span>
                                            </td>

                                            {/* Action */}
                                            <td className="p-4 text-right">
                                                <button
                                                    onClick={() => setSelectedPayslip(slip)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] text-[#2572AB] hover:bg-[#2572AB] hover:text-white font-semibold text-xs transition-colors cursor-pointer"
                                                >
                                                    <Printer size={14} />
                                                    <span>View Payslip</span>
                                                </button>
                                            </td>
                                        </tr>
                                    )
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Printable Payslip Modal */}
            <PayslipPrintModal
                isOpen={!!selectedPayslip}
                onClose={() => setSelectedPayslip(null)}
                payslip={selectedPayslip}
            />
        </div>
    )
}
