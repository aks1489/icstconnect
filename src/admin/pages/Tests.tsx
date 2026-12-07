import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { IconPlus as Plus, IconSearch as Search, IconFileText as FileText, IconClock as Clock, IconChartBar as BarChart3, IconPencil as Pencil, IconTrash as Trash2, IconWorld as Globe, IconLock as Lock } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import type { Test } from '../../types'
import { useToast } from '../../contexts/ToastContext'
import ConfirmDialog from '../../components/ui/ConfirmDialog'

export default function Tests() {
    const navigate = useNavigate()
    const { showToast } = useToast()
    const [confirmModal, setConfirmModal] = useState<{
        isOpen: boolean
        title: string
        description: string
        confirmLabel: string
        variant: 'danger' | 'warning' | 'primary'
        action: () => Promise<void>
    } | null>(null)
    const [isConfirmLoading, setIsConfirmLoading] = useState(false)
    const [tests, setTests] = useState<Test[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')
    const [isAdminOrTeacher, setIsAdminOrTeacher] = useState(false)

    useEffect(() => {
        checkUserRole()
        fetchTests()
    }, [])

    const checkUserRole = async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
            const { data: profile } = await supabase
                .from('profiles')
                .select('role')
                .eq('id', user.id)
                .single()

            setIsAdminOrTeacher(profile?.role === 'admin' || profile?.role === 'teacher')
        }
    }

    const fetchTests = async () => {
        try {
            setLoading(true)
            const { data, error } = await supabase
                .from('tests')
                .select('*')
                .order('created_at', { ascending: false })

            if (error) throw error
            setTests(data || [])
        } catch (error) {
            console.error('Error fetching tests:', error)
            showToast('Failed to load tests', 'error')
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = (id: string) => {
        setConfirmModal({
            isOpen: true,
            title: 'Delete Test',
            description: 'Are you sure you want to delete this test? This action cannot be undone and will remove all student submissions.',
            confirmLabel: 'Delete Test',
            variant: 'danger',
            action: async () => {
                setIsConfirmLoading(true)
                try {
                    const { error } = await supabase
                        .from('tests')
                        .delete()
                        .eq('id', id)

                    if (error) throw error

                    // Remove from local state
                    setTests(tests.filter(t => t.id !== id))
                    showToast('Test deleted successfully', 'success')
                } catch (error) {
                    console.error('Error deleting test:', error)
                    showToast('Failed to delete test', 'error')
                } finally {
                    setIsConfirmLoading(false)
                    setConfirmModal(null)
                }
            }
        })
    }

    const filteredTests = tests.filter(test =>
        test.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (test.description && test.description.toLowerCase().includes(searchQuery.toLowerCase()))
    )

    return (
        <div className="space-y-8 pb-20">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Test Management</h1>
                    <p className="text-sm text-[#475569] mt-1">Create and manage your assessments</p>
                </div>

                {isAdminOrTeacher && (
                    <button
                        onClick={() => navigate('/admin/tests/new')}
                        className="px-5 py-2.5 bg-[#0F172A] hover:bg-[#2572AB] text-white font-semibold text-sm rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
                    >
                        <Plus size={20} /> Create New Test
                    </button>
                )}
            </div>

            {/* Filters */}
            <div className="bg-[#FFFFFF] p-4 rounded-2xl shadow-sm border border-slate-200/90">
                <div className="relative max-w-md">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                        type="text"
                        placeholder="Search tests..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200/90 bg-[#F8FAFC] text-[#0F172A] placeholder-slate-400 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 focus:bg-[#FFFFFF] outline-none transition-colors text-sm"
                    />
                </div>
            </div>

            {/* Tests Grid */}
            {loading ? (
                <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-2xl p-12 flex flex-col items-center justify-center gap-3">
                    <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
                    <p className="text-sm font-medium text-[#475569]">Loading assessments...</p>
                </div>
            ) : filteredTests.length === 0 ? (
                <div className="text-center py-20 bg-[#FFFFFF] rounded-3xl border border-dashed border-slate-200/90">
                    <div className="w-16 h-16 bg-[#F8FAFC] border border-slate-200/90 rounded-full flex items-center justify-center mx-auto mb-4">
                        <FileText className="text-slate-400" size={32} />
                    </div>
                    <h3 className="text-lg font-semibold text-[#0F172A]">No tests found</h3>
                    <p className="text-[#475569] mt-1 text-sm">Get started by creating your first test.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredTests.map(test => (
                        <div key={test.id} className="group bg-[#FFFFFF] rounded-2xl border border-slate-200/90 hover:border-[#2572AB]/50 hover:shadow-md transition-[border-color,box-shadow] duration-200 overflow-hidden flex flex-col">
                            <div className="p-6 flex-1">
                                <div className="flex items-start justify-between mb-4">
                                    <div className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 ${test.access_type === 'public'
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/90'
                                        : 'bg-[#F8FAFC] text-[#475569] border border-slate-200/90'
                                        }`}>
                                        {test.access_type === 'public' ? <Globe size={12} /> : <Lock size={12} />}
                                        <span className="capitalize">{test.access_type}</span>
                                    </div>

                                    {isAdminOrTeacher && (
                                        <div className="relative">
                                            {/* Actions */}
                                            <div className="flex items-center gap-1">
                                                <button
                                                    onClick={() => navigate(`/admin/tests/${test.id}/edit`)}
                                                    className="p-2 text-slate-400 hover:text-[#2572AB] hover:bg-[#EFF6FF] rounded-lg transition-colors cursor-pointer"
                                                    title="Edit Test"
                                                >
                                                    <Pencil size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(test.id)}
                                                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                                    title="Delete Test"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <h3 className="text-lg font-semibold text-[#0F172A] line-clamp-2 mb-2 group-hover:text-[#2572AB] transition-colors">
                                    {test.title}
                                </h3>

                                <p className="text-[#475569] text-sm line-clamp-2 mb-4 h-10">
                                    {test.description || 'No description provided.'}
                                </p>

                                <div className="grid grid-cols-2 gap-4 text-xs font-medium text-[#475569] border-t border-slate-100 pt-4">
                                    <div className="flex items-center gap-2 tabular-nums">
                                        <Clock size={16} className="text-[#2572AB]" />
                                        {test.duration_minutes} mins
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <BarChart3 size={16} className={`
                                            ${test.difficulty === 'easy' ? 'text-emerald-600' : ''}
                                            ${test.difficulty === 'medium' ? 'text-amber-600' : ''}
                                            ${test.difficulty === 'hard' ? 'text-red-600' : ''}
                                        `} />
                                        <span className="capitalize">{test.difficulty}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="px-6 py-3.5 bg-[#F8FAFC] border-t border-slate-100 flex items-center justify-between">
                                <span className="text-xs text-slate-500 font-medium tabular-nums">
                                    Created {new Date(test.created_at).toLocaleDateString()}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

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
    )
}
