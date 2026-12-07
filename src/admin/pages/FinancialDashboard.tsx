import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
    IconDownload as Download,
    IconPlus as Plus,
    IconTrendingUp as TrendingUp,
    IconTrendingDown as TrendingDown,
    IconActivity as Activity,
    IconFileText as FileText,
    IconTrash as Trash2,
    IconBuildingBank as BuildingBank,
    IconReceipt as Receipt,
    IconRefresh as Refresh,
    IconSearch as Search,
    IconScale as Scale,
    IconDiscount as Discount
} from '@tabler/icons-react';
import { financeService } from '../../services/financeService';
import { supabase } from '../../lib/supabase';
import AddTransactionModal from '../components/AddTransactionModal';
import StudentPaymentStatus from '../components/StudentPaymentStatus';
import DetailedExpenditures from '../components/DetailedExpenditures';
import MonthlyAndYoYReports from '../components/MonthlyAndYoYReports';
import IncomeTaxAuditExport from '../components/IncomeTaxAuditExport';
import PayrollManager from '../components/PayrollManager';
import type { Database } from '../../types/supabase';
import { useToast } from '../../contexts/ToastContext';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { resolveAdminPath } from '../../utils/subdomain';

type Transaction = Database['public']['Tables']['institution_transactions']['Row'];

export default function FinancialDashboard() {
    const { showToast } = useToast();
    const [confirmModal, setConfirmModal] = useState<{
        isOpen: boolean;
        title: string;
        description: string;
        confirmLabel: string;
        variant: 'danger' | 'warning' | 'primary';
        action: () => Promise<void>;
    } | null>(null);
    const [isConfirmLoading, setIsConfirmLoading] = useState(false);

    // Active Tab
    const [activeTab, setActiveTab] = useState<'overview' | 'payments' | 'expenses' | 'monthly' | 'tax' | 'payroll'>('overview');

    // Financial Data State
    const [stats, setStats] = useState({
        totalIncome: 0,
        totalExpense: 0,
        totalAssets: 0,
        totalLiabilities: 0
    });
    const [totalOutstandingDues, setTotalOutstandingDues] = useState<number>(0);
    const [transactions, setTransactions] = useState<Transaction[]>([]);

    // Modals
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [defaultTxType, setDefaultTxType] = useState<'income' | 'expense' | 'asset' | 'liability'>('expense');

    // Search and filter for Overview transaction table
    const [overviewSearch, setOverviewSearch] = useState('');
    const [overviewTypeFilter, setOverviewTypeFilter] = useState<string>('all');

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [statsData, txData] = await Promise.all([
                financeService.getDashboardStats(),
                financeService.getTransactions()
            ]);
            setStats(statsData);
            setTransactions(txData);

            // Fetch student fees to compute total receivables
            const { data: fees } = await supabase.from('student_fees').select('final_total_fee, student_id');
            const { data: feePays } = await supabase.from('fee_payments').select('amount_paid, student_id');

            const totalBilled = (fees || []).reduce((acc, f) => acc + (f.final_total_fee || 0), 0);
            const totalPaid = (feePays || []).reduce((acc, p) => acc + (p.amount_paid || 0), 0);
            setTotalOutstandingDues(Math.max(0, totalBilled - totalPaid));
        } catch (error) {
            console.error('Error fetching financial data:', error);
            showToast('Failed to load financial data', 'error');
        }
    };

    const netSurplus = stats.totalIncome - stats.totalExpense;
    const profitMargin = stats.totalIncome > 0 ? Math.round((netSurplus / stats.totalIncome) * 100) : 0;

    const handleExportCSV = () => {
        if (transactions.length === 0) {
            showToast('No transactions to export', 'info');
            return;
        }

        const headers = ['Date', 'Type', 'Category', 'Sub Category', 'Amount (INR)', 'Payment Mode', 'Payee / Particulars', 'Voucher / Remarks'];
        const csvContent = [
            headers.join(','),
            ...transactions.map(tx => [
                new Date(tx.transaction_date).toLocaleDateString(),
                tx.type.toUpperCase(),
                `"${tx.category || ''}"`,
                `"${tx.sub_category || ''}"`,
                tx.amount,
                tx.payment_mode,
                `"${tx.description || ''}"`,
                `"${tx.remarks || ''}"`
            ].join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.href = url;
        link.download = `icst_financial_ledger_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        showToast('Complete financial ledger exported successfully', 'success');
    };

    const handleDeleteTransaction = (id: string) => {
        setConfirmModal({
            isOpen: true,
            title: 'Delete Transaction',
            description: 'Are you sure you want to delete this transaction? This will affect the institute balance sheet and profit calculation.',
            confirmLabel: 'Delete',
            variant: 'danger',
            action: async () => {
                setIsConfirmLoading(true);
                try {
                    await financeService.deleteTransaction(id);
                    showToast('Transaction deleted successfully', 'success');
                    fetchData();
                } catch (error) {
                    console.error('Error deleting transaction:', error);
                    showToast('Failed to delete transaction', 'error');
                } finally {
                    setIsConfirmLoading(false);
                    setConfirmModal(null);
                }
            }
        });
    };

    const filteredOverviewTx = useMemo(() => {
        return transactions.filter(t => {
            const matchesSearch =
                (t.category || '').toLowerCase().includes(overviewSearch.toLowerCase()) ||
                (t.sub_category || '').toLowerCase().includes(overviewSearch.toLowerCase()) ||
                (t.description || '').toLowerCase().includes(overviewSearch.toLowerCase()) ||
                (t.remarks || '').toLowerCase().includes(overviewSearch.toLowerCase());

            if (!matchesSearch) return false;
            if (overviewTypeFilter !== 'all' && t.type !== overviewTypeFilter) return false;
            return true;
        });
    }, [transactions, overviewSearch, overviewTypeFilter]);

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            {/* Top Bar */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight flex items-center gap-2.5">
                        <BuildingBank className="text-[#2572AB]" size={28} />
                        Financial Overview & Balance Sheet
                    </h1>
                    <p className="text-[#475569] text-sm mt-0.5">
                        Complete institute financial manager: student fee ledger, spending, profit, monthly YoY & tax filing
                    </p>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                    <button
                        onClick={fetchData}
                        className="p-2.5 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#475569] hover:bg-[#EFF6FF] hover:text-[#2572AB] hover:border-[#BFDBFE]/90 transition-colors cursor-pointer"
                        title="Refresh data"
                    >
                        <Refresh size={18} />
                    </button>

                    <Link
                        to={resolveAdminPath('/admin/discount-claims')}
                        className="flex items-center gap-2 px-3.5 py-2.5 border border-amber-200/90 bg-amber-50 text-amber-800 rounded-xl hover:bg-amber-100 text-xs font-semibold transition-colors shadow-sm"
                        title="Review student discount inquiries"
                    >
                        <Discount size={16} className="text-amber-600" />
                        <span>Discount Claims</span>
                    </Link>

                    <button
                        onClick={handleExportCSV}
                        className="flex items-center gap-2 px-3.5 py-2.5 border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] rounded-xl hover:bg-[#F8FAFC] text-xs font-semibold transition-colors cursor-pointer"
                    >
                        <Download size={16} />
                        <span>Export Ledger CSV</span>
                    </button>

                    <button
                        onClick={() => {
                            setDefaultTxType('expense');
                            setIsAddModalOpen(true);
                        }}
                        className="flex items-center gap-2 px-4 py-2.5 bg-[#0F172A] text-white rounded-xl hover:bg-[#2572AB] text-xs font-semibold transition-colors cursor-pointer"
                    >
                        <Plus size={16} />
                        <span>Add Transaction</span>
                    </button>
                </div>
            </div>

            {/* Core Financial Health KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
                {/* Total Collections */}
                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 shadow-sm space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
                        <span>Total Income</span>
                        <TrendingUp size={16} className="text-emerald-600" />
                    </div>
                    <p className="text-xl font-bold tabular-nums text-emerald-700">
                        ₹{stats.totalIncome.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-slate-500">Gross inflows</p>
                </div>

                {/* Total Operating Costs */}
                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 shadow-sm space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
                        <span>Total Expenses</span>
                        <TrendingDown size={16} className="text-red-600" />
                    </div>
                    <p className="text-xl font-bold tabular-nums text-red-600">
                        ₹{stats.totalExpense.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-slate-500">Operating costs</p>
                </div>

                {/* Net Operating Surplus / Profit */}
                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 shadow-sm space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
                        <span>Net Profit</span>
                        <span className={`text-[11px] font-bold tabular-nums ${netSurplus >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                            {profitMargin}%
                        </span>
                    </div>
                    <p className={`text-xl font-bold tabular-nums ${netSurplus >= 0 ? 'text-[#2572AB]' : 'text-red-600'}`}>
                        ₹{netSurplus.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-slate-500">Surplus / Deficit</p>
                </div>

                {/* Outstanding Student Dues */}
                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 shadow-sm space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
                        <span>Pending Dues</span>
                        <Receipt size={16} className="text-amber-600" />
                    </div>
                    <p className="text-xl font-bold tabular-nums text-amber-700">
                        ₹{totalOutstandingDues.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-slate-500">Receivables</p>
                </div>

                {/* Capital Assets */}
                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 shadow-sm space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
                        <span>Fixed Assets</span>
                        <Scale size={16} className="text-[#2572AB]" />
                    </div>
                    <p className="text-xl font-bold tabular-nums text-[#2572AB]">
                        ₹{stats.totalAssets.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-slate-500">Lab & Furniture</p>
                </div>

                {/* Liabilities */}
                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 shadow-sm space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
                        <span>Liabilities</span>
                        <Activity size={16} className="text-[#475569]" />
                    </div>
                    <p className="text-xl font-bold tabular-nums text-[#0F172A]">
                        ₹{stats.totalLiabilities.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-slate-500">Payables</p>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className="border-b border-slate-200/90">
                <nav className="-mb-px flex gap-6 overflow-x-auto">
                    <button
                        onClick={() => setActiveTab('overview')}
                        className={`py-3.5 px-1 border-b-2 font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer ${activeTab === 'overview'
                            ? 'border-[#2572AB] text-[#2572AB]'
                            : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                            }`}
                    >
                        Overview & Balance Sheet
                    </button>

                    <button
                        onClick={() => setActiveTab('payments')}
                        className={`py-3.5 px-1 border-b-2 font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer ${activeTab === 'payments'
                            ? 'border-[#2572AB] text-[#2572AB]'
                            : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                            }`}
                    >
                        Student Fee Ledger
                    </button>

                    <button
                        onClick={() => setActiveTab('expenses')}
                        className={`py-3.5 px-1 border-b-2 font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer ${activeTab === 'expenses'
                            ? 'border-[#2572AB] text-[#2572AB]'
                            : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                            }`}
                    >
                        Detailed Expenditures
                    </button>

                    <button
                        onClick={() => setActiveTab('monthly')}
                        className={`py-3.5 px-1 border-b-2 font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer ${activeTab === 'monthly'
                            ? 'border-[#2572AB] text-[#2572AB]'
                            : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                            }`}
                    >
                        Monthly & YoY Reports
                    </button>

                    <button
                        onClick={() => setActiveTab('tax')}
                        className={`py-3.5 px-1 border-b-2 font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer ${activeTab === 'tax'
                            ? 'border-[#2572AB] text-[#2572AB]'
                            : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                            }`}
                    >
                        Income Tax & Audit Export
                    </button>

                    <button
                        onClick={() => setActiveTab('payroll')}
                        className={`py-3.5 px-1 border-b-2 font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer ${activeTab === 'payroll'
                            ? 'border-[#2572AB] text-[#2572AB]'
                            : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                            }`}
                    >
                        Payroll & Payslips
                    </button>
                </nav>
            </div>

            {/* TAB CONTENT */}

            {/* TAB 1: OVERVIEW & BALANCE SHEET */}
            {activeTab === 'overview' && (
                <div className="space-y-6">
                    {/* Institutional Balance Sheet Snapshot */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Liabilities & Capital Fund */}
                        <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 shadow-sm space-y-3">
                            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
                                    Liabilities & Capital Reserves
                                </h3>
                                <span className="text-xs font-bold tabular-nums text-[#0F172A]">
                                    ₹{(Math.max(0, netSurplus) + stats.totalLiabilities).toLocaleString()}
                                </span>
                            </div>
                            <div className="space-y-2 text-xs">
                                <div className="flex justify-between py-1 border-b border-slate-100">
                                    <span className="text-[#475569]">Accumulated Institutional Surplus</span>
                                    <span className="font-bold tabular-nums text-[#0F172A]">₹{Math.max(0, netSurplus).toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between py-1 border-b border-slate-100">
                                    <span className="text-[#475569]">Current Outstanding Liabilities / Payables</span>
                                    <span className="font-bold tabular-nums text-[#0F172A]">₹{stats.totalLiabilities.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between py-1">
                                    <span className="text-[#475569]">Institutional Reserves & Provisions</span>
                                    <span className="font-bold tabular-nums text-[#0F172A]">₹0</span>
                                </div>
                            </div>
                        </div>

                        {/* Assets & Receivables */}
                        <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 shadow-sm space-y-3">
                            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
                                    Assets & Current Receivables
                                </h3>
                                <span className="text-xs font-bold tabular-nums text-[#0F172A]">
                                    ₹{(stats.totalAssets + Math.max(0, netSurplus) + totalOutstandingDues).toLocaleString()}
                                </span>
                            </div>
                            <div className="space-y-2 text-xs">
                                <div className="flex justify-between py-1 border-b border-slate-100">
                                    <span className="text-[#475569]">Fixed Assets (Lab Computers, Machinery & Furniture)</span>
                                    <span className="font-bold tabular-nums text-[#0F172A]">₹{stats.totalAssets.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between py-1 border-b border-slate-100">
                                    <span className="text-[#475569]">Cash In Hand & Bank Working Capital</span>
                                    <span className="font-bold tabular-nums text-[#0F172A]">₹{Math.max(0, netSurplus).toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between py-1">
                                    <span className="text-[#475569]">Current Student Fee Receivables (Pending Dues)</span>
                                    <span className="font-bold tabular-nums text-amber-700">₹{totalOutstandingDues.toLocaleString()}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Recent Transactions Journal */}
                    <div className="bg-[#FFFFFF] rounded-2xl shadow-sm border border-slate-200/90 overflow-hidden">
                        <div className="p-4 border-b border-slate-200/90 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-[#F8FAFC]">
                            <div>
                                <h2 className="font-semibold text-[#0F172A] text-sm flex items-center gap-2">
                                    <FileText size={18} className="text-[#2572AB]" />
                                    General Journal & Ledger Transactions
                                </h2>
                                <p className="text-xs text-slate-500 tabular-nums">{filteredOverviewTx.length} of {transactions.length} records</p>
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                                    <input
                                        type="text"
                                        placeholder="Search journal..."
                                        value={overviewSearch}
                                        onChange={(e) => setOverviewSearch(e.target.value)}
                                        className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] text-xs outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20"
                                    />
                                </div>

                                <select
                                    value={overviewTypeFilter}
                                    onChange={(e) => setOverviewTypeFilter(e.target.value)}
                                    className="px-2.5 py-1.5 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20"
                                >
                                    <option value="all">All Types</option>
                                    <option value="income">Income</option>
                                    <option value="expense">Expense</option>
                                    <option value="asset">Asset</option>
                                    <option value="liability">Liability</option>
                                </select>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-[#F8FAFC] text-slate-500 font-semibold text-xs border-b border-slate-200/90">
                                    <tr>
                                        <th className="px-4 py-3">Date</th>
                                        <th className="px-4 py-3">Type</th>
                                        <th className="px-4 py-3">Ledger Head</th>
                                        <th className="px-4 py-3">Sub Category</th>
                                        <th className="px-4 py-3">Payee / Description</th>
                                        <th className="px-4 py-3">Mode</th>
                                        <th className="px-4 py-3 text-right">Amount</th>
                                        <th className="px-4 py-3 w-10"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 font-medium">
                                    {filteredOverviewTx.length === 0 ? (
                                        <tr>
                                            <td colSpan={8} className="px-4 py-8 text-center text-[#475569]">
                                                No transactions found matching your search.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredOverviewTx.map((tx) => (
                                            <tr key={tx.id} className="hover:bg-[#F8FAFC] transition-colors group">
                                                <td className="px-4 py-3 text-[#475569] text-xs tabular-nums">
                                                    {new Date(tx.transaction_date).toLocaleDateString()}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border
                                                        ${tx.type === 'income' ? 'bg-emerald-50 text-emerald-700 border-emerald-200/90' :
                                                            tx.type === 'expense' ? 'bg-red-50 text-red-700 border-red-200/90' :
                                                                tx.type === 'asset' ? 'bg-[#EFF6FF] text-[#2572AB] border-[#BFDBFE]/90' :
                                                                    'bg-amber-50 text-amber-800 border-amber-200/90'}`}>
                                                        {tx.type}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-[#0F172A] font-semibold text-xs">{tx.category || '-'}</td>
                                                <td className="px-4 py-3 text-[#475569] text-xs">{tx.sub_category || '-'}</td>
                                                <td className="px-4 py-3 text-[#475569] text-xs max-w-xs truncate">{tx.description || '-'}</td>
                                                <td className="px-4 py-3 text-[#475569] text-xs capitalize">{tx.payment_mode?.replace('_', ' ')}</td>
                                                <td className={`px-4 py-3 text-right font-bold tabular-nums text-sm ${tx.type === 'income' ? 'text-emerald-700' : tx.type === 'expense' ? 'text-red-600' : 'text-[#0F172A]'}`}>
                                                    ₹{tx.amount.toLocaleString()}
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <button
                                                        onClick={() => handleDeleteTransaction(tx.id)}
                                                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                                        title="Delete transaction"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 2: STUDENT FEE LEDGER */}
            {activeTab === 'payments' && (
                <StudentPaymentStatus />
            )}

            {/* TAB 3: DETAILED EXPENDITURES */}
            {activeTab === 'expenses' && (
                <DetailedExpenditures
                    transactions={transactions}
                    onRefresh={fetchData}
                    onOpenAddExpense={() => {
                        setDefaultTxType('expense');
                        setIsAddModalOpen(true);
                    }}
                />
            )}

            {/* TAB 4: MONTHLY & YOY REPORTS */}
            {activeTab === 'monthly' && (
                <MonthlyAndYoYReports transactions={transactions} />
            )}

            {/* TAB 5: INCOME TAX & AUDIT EXPORT */}
            {activeTab === 'tax' && (
                <IncomeTaxAuditExport transactions={transactions} />
            )}

            {/* TAB 6: PAYROLL & PAYSLIPS */}
            {activeTab === 'payroll' && (
                <PayrollManager />
            )}

            {/* Add Transaction Modal */}
            <AddTransactionModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                onSuccess={fetchData}
                defaultType={defaultTxType}
            />

            {/* Confirm Dialog */}
            {confirmModal && (
                <ConfirmDialog
                    isOpen={confirmModal.isOpen}
                    title={confirmModal.title}
                    description={confirmModal.description}
                    confirmLabel={confirmModal.confirmLabel}
                    variant={confirmModal.variant}
                    isLoading={isConfirmLoading}
                    onConfirm={confirmModal.action}
                    onCancel={() => setConfirmModal(null)}
                />
            )}
        </div>
    );
}
