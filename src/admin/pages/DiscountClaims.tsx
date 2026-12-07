import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import {
    IconSearch as Search,
    IconClock as Clock,
    IconCircleCheck as CheckCircle,
    IconCircleX as XCircle,
    IconCalendar as Calendar,
    IconPhone as Phone,
    IconTrash as Trash2,
    IconAlertTriangle as AlertTriangle,
    IconX as X,
    IconRefresh as Refresh,
    IconDiscount as Discount
} from '@tabler/icons-react';
import { format } from 'date-fns';
import { ThinkingOrb } from 'thinking-orbs';
import { useToast } from '../../contexts/ToastContext';
import { SEOHead } from '../../components/common/SEOHead';

interface Inquiry {
    id: string;
    student_name: string;
    guardian_name: string;
    course: string;
    class: string;
    contact_number: string;
    discount_percentage: number;
    duration_months: number;
    status: 'pending' | 'contacted' | 'admitted' | 'rejected';
    created_at: string;
}

const DiscountClaims = () => {
    const { showToast } = useToast();
    const [inquiries, setInquiries] = useState<Inquiry[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');

    // Custom Delete Confirmation State
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    useEffect(() => {
        fetchInquiries();
    }, []);

    const fetchInquiries = async () => {
        try {
            const { data, error } = await supabase
                .from('discount_inquiries')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setInquiries(data || []);
        } catch (error) {
            console.error('Error fetching inquiries:', error);
        } finally {
            setLoading(false);
        }
    };

    const updateStatus = async (id: string, newStatus: string) => {
        try {
            const { error } = await supabase
                .from('discount_inquiries')
                .update({ status: newStatus })
                .eq('id', id);

            if (error) throw error;

            // Optimistic update
            setInquiries(inquiries.map(item =>
                item.id === id ? { ...item, status: newStatus as any } : item
            ));
        } catch (error) {
            console.error('Error updating status:', error);
        }
    };

    const confirmDelete = (id: string) => {
        setDeleteId(id);
        setShowDeleteModal(true);
    };

    const handleDelete = async () => {
        if (!deleteId) return;

        try {
            // We use .select() to ensure the row was actually deleted and returned.
            // If RLS blocks the delete, count will be 0 or data will be empty.
            const { data, error } = await supabase
                .from('discount_inquiries')
                .delete()
                .eq('id', deleteId)
                .select();

            if (error) throw error;

            // RLS Check: If no data returned, it means nothing was deleted (permission denied)
            if (!data || data.length === 0) {
                console.error('Delete operation failed: No records deleted. Check RLS policies.');
                showToast('Permission Denied: Unable to delete record from database.', 'error');
                setShowDeleteModal(false);
                return;
            }

            // Update local state only if DB delete was successful
            setInquiries(inquiries.filter(item => item.id !== deleteId));
            showToast('Record deleted successfully', 'success');
            setShowDeleteModal(false);
            setDeleteId(null);
        } catch (error) {
            console.error('Error deleting inquiry:', error);
            showToast('Failed to delete record: ' + (error as any).message, 'error');
            setShowDeleteModal(false);
        }
    };

    const filteredInquiries = inquiries.filter(inquiry => {
        const matchesSearch =
            inquiry.student_name.toLowerCase().includes(search.toLowerCase()) ||
            inquiry.contact_number.includes(search);
        const matchesFilter = filter === 'all' || inquiry.status === filter;
        return matchesSearch && matchesFilter;
    });

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending': return 'bg-amber-50 text-amber-800 border border-amber-200/90';
            case 'contacted': return 'bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/90';
            case 'admitted': return 'bg-emerald-50 text-emerald-700 border border-emerald-200/90';
            case 'rejected': return 'bg-red-50 text-red-700 border border-red-200/90';
            default: return 'bg-[#F8FAFC] text-[#475569] border border-slate-200/90';
        }
    };

    const stats = {
        total: inquiries.length,
        pending: inquiries.filter(i => i.status === 'pending').length,
        contacted: inquiries.filter(i => i.status === 'contacted').length,
        admitted: inquiries.filter(i => i.status === 'admitted').length,
        rejected: inquiries.filter(i => i.status === 'rejected').length
    };

    return (
        <div className="space-y-6 relative">
            <SEOHead
                title="Discount Claims - Admin Portal"
                description="Manage prospective student discount voucher inquiries, claims, and enrollment status."
                canonical="/admin/discount-claims"
                noindex={true}
            />

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight flex items-center gap-2">
                        <Discount className="text-[#2572AB]" size={26} />
                        Discount Claims
                    </h1>
                    <p className="text-[#475569]">
                        Manage student course discount voucher inquiries and enrollment conversions
                    </p>
                </div>
                <button
                    onClick={fetchInquiries}
                    className="self-start md:self-auto flex items-center gap-2 px-3.5 py-2 border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] rounded-xl hover:bg-[#EFF6FF] hover:border-[#BFDBFE]/90 hover:text-[#2572AB] text-xs font-semibold transition-colors shadow-sm cursor-pointer"
                    title="Refresh inquiries"
                >
                    <Refresh size={16} />
                    <span>Refresh</span>
                </button>
            </div>

            {/* Quick KPI Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <button
                    onClick={() => setFilter('all')}
                    className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                        filter === 'all'
                            ? 'bg-[#EFF6FF] border-[#BFDBFE]/90 shadow-sm'
                            : 'bg-[#FFFFFF] border-slate-200/90 hover:border-[#2572AB]/50'
                    }`}
                >
                    <p className="text-xs font-medium text-[#475569]">Total Claims</p>
                    <p className="text-2xl font-bold tabular-nums text-[#0F172A] mt-1">{stats.total}</p>
                </button>

                <button
                    onClick={() => setFilter('pending')}
                    className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                        filter === 'pending'
                            ? 'bg-amber-50 border-amber-300 shadow-sm'
                            : 'bg-[#FFFFFF] border-slate-200/90 hover:border-amber-300'
                    }`}
                >
                    <p className="text-xs font-semibold text-amber-700">Pending Action</p>
                    <p className="text-2xl font-bold tabular-nums text-amber-700 mt-1">{stats.pending}</p>
                </button>

                <button
                    onClick={() => setFilter('contacted')}
                    className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                        filter === 'contacted'
                            ? 'bg-[#EFF6FF] border-[#2572AB] shadow-sm'
                            : 'bg-[#FFFFFF] border-slate-200/90 hover:border-[#BFDBFE]'
                    }`}
                >
                    <p className="text-xs font-semibold text-[#2572AB]">Contacted</p>
                    <p className="text-2xl font-bold tabular-nums text-[#2572AB] mt-1">{stats.contacted}</p>
                </button>

                <button
                    onClick={() => setFilter('admitted')}
                    className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                        filter === 'admitted'
                            ? 'bg-emerald-50 border-emerald-300 shadow-sm'
                            : 'bg-[#FFFFFF] border-slate-200/90 hover:border-emerald-300'
                    }`}
                >
                    <p className="text-xs font-semibold text-emerald-700">Admitted</p>
                    <p className="text-2xl font-bold tabular-nums text-emerald-700 mt-1">{stats.admitted}</p>
                </button>
            </div>

            {/* Filters */}
            <div className="bg-[#FFFFFF] p-4 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                    <input
                        type="text"
                        placeholder="Search student name or phone..."
                        className="w-full pl-10 pr-4 py-2 border border-slate-200/90 bg-[#F8FAFC] text-[#0F172A] placeholder-slate-400 rounded-xl focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 focus:bg-[#FFFFFF] transition-colors text-sm"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="flex gap-2 overflow-x-auto">
                    {['all', 'pending', 'contacted', 'admitted', 'rejected'].map((status) => (
                        <button
                            key={status}
                            onClick={() => setFilter(status)}
                            className={`px-4 py-2 rounded-xl text-sm font-medium capitalize whitespace-nowrap transition-colors cursor-pointer ${filter === status
                                ? 'bg-[#2572AB] text-white'
                                : 'bg-[#F8FAFC] border border-slate-200/90 text-[#475569] hover:bg-[#EFF6FF] hover:text-[#2572AB]'
                                }`}
                        >
                            {status}
                        </button>
                    ))}
                </div>
            </div>

            {/* Table */}
            <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-[#F8FAFC] border-b border-slate-200/90 text-slate-500">
                            <tr>
                                <th className="px-6 py-4 font-semibold">Student Details</th>
                                <th className="px-6 py-4 font-semibold">Course Interest</th>
                                <th className="px-6 py-4 font-semibold">Discount</th>
                                <th className="px-6 py-4 font-semibold">Date</th>
                                <th className="px-6 py-4 font-semibold">Status</th>
                                <th className="px-6 py-4 font-semibold">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center">
                                        <div className="flex flex-col items-center justify-center gap-3">
                                            <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
                                            <p className="text-sm font-medium text-[#475569]">Loading inquiries...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredInquiries.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-8 text-center text-[#475569]">
                                        No inquiries found matching your criteria.
                                    </td>
                                </tr>
                            ) : (
                                filteredInquiries.map((inquiry) => (
                                    <tr key={inquiry.id} className="hover:bg-[#F8FAFC] transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-start gap-3">
                                                <div className="w-10 h-10 rounded-full bg-[#EFF6FF] border border-[#BFDBFE]/90 flex items-center justify-center text-[#2572AB] font-semibold shrink-0">
                                                    {inquiry.student_name.charAt(0)}
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-[#0F172A]">{inquiry.student_name}</div>
                                                    <div className="text-xs text-[#475569]">G: {inquiry.guardian_name}</div>
                                                    <div className="flex items-center gap-1 text-xs text-[#475569] mt-1 tabular-nums">
                                                        <Phone size={12} />
                                                        <a href={`tel:${inquiry.contact_number}`} className="hover:text-[#2572AB]">
                                                            {inquiry.contact_number}
                                                        </a>
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="font-medium text-[#0F172A]">{inquiry.course}</div>
                                            <div className="text-xs text-[#475569]">Class: {inquiry.class || 'N/A'}</div>
                                            <div className="text-xs text-[#475569] flex items-center gap-1 mt-1 tabular-nums">
                                                <Clock size={12} />
                                                {inquiry.duration_months} Months
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums bg-emerald-50 text-emerald-700 border border-emerald-200/90">
                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                                {inquiry.discount_percentage}% OFF
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2 text-[#0F172A] tabular-nums">
                                                <Calendar size={14} className="text-slate-400" />
                                                {format(new Date(inquiry.created_at), 'MMM d, yyyy')}
                                            </div>
                                            <div className="text-xs text-slate-500 pl-6 tabular-nums">
                                                {format(new Date(inquiry.created_at), 'h:mm a')}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <select
                                                value={inquiry.status}
                                                onChange={(e) => updateStatus(inquiry.id, e.target.value)}
                                                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer focus:ring-2 focus:ring-offset-1 focus:ring-[#2572AB]/40 ${getStatusColor(inquiry.status)}`}
                                            >
                                                <option value="pending">Pending</option>
                                                <option value="contacted">Contacted</option>
                                                <option value="admitted">Admitted</option>
                                                <option value="rejected">Rejected</option>
                                            </select>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => updateStatus(inquiry.id, 'admitted')}
                                                    className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                                                    title="Mark Admitted"
                                                >
                                                    <CheckCircle size={18} />
                                                </button>
                                                <button
                                                    onClick={() => updateStatus(inquiry.id, 'rejected')}
                                                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                                    title="Reject"
                                                >
                                                    <XCircle size={18} />
                                                </button>
                                                <button
                                                    onClick={() => confirmDelete(inquiry.id)}
                                                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                                    title="Delete"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Custom Delete Confirmation Modal */}
            {showDeleteModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
                        onClick={() => setShowDeleteModal(false)}
                    />

                    {/* Modal Content */}
                    <div className="relative bg-[#FFFFFF] border border-slate-200/90 rounded-2xl shadow-xl p-6 max-w-sm w-full">
                        <button
                            onClick={() => setShowDeleteModal(false)}
                            className="absolute top-4 right-4 text-slate-400 hover:text-[#0F172A] cursor-pointer"
                        >
                            <X size={20} />
                        </button>

                        <div className="flex flex-col items-center text-center">
                            <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200/90 flex items-center justify-center text-red-600 mb-4">
                                <AlertTriangle size={24} />
                            </div>

                            <h3 className="text-lg font-semibold text-[#0F172A] mb-2">Delete Inquiry?</h3>
                            <p className="text-sm text-[#475569] mb-6">
                                Are you sure you want to delete this record? This action cannot be undone.
                            </p>

                            <div className="flex gap-3 w-full">
                                <button
                                    onClick={() => setShowDeleteModal(false)}
                                    className="flex-1 px-4 py-2 bg-[#F8FAFC] border border-slate-200/90 text-[#0F172A] font-semibold rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleDelete}
                                    className="flex-1 px-4 py-2 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-700 transition-colors cursor-pointer"
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DiscountClaims;
