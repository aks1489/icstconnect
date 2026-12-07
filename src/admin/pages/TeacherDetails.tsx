import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { IconArrowLeft as ArrowLeft, IconCheck as Check, IconX as X, IconPencil as Pencil, IconMail as Mail, IconCalendar as Calendar, IconCalendarX as CalendarX, IconUserMinus as UserMinus, IconBan as Ban } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { useToast } from '../../contexts/ToastContext'
import ConfirmDialog from '../../components/ui/ConfirmDialog'

interface TeacherProfile {
    id: string
    full_name: string
    email: string
    created_at: string
    teacher_id?: string
}

export default function TeacherDetails() {
    const { id } = useParams()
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
    const [teacher, setTeacher] = useState<TeacherProfile | null>(null)
    const [loading, setLoading] = useState(true)

    // Edit ID state
    const [isEditingId, setIsEditingId] = useState(false)
    const [newTeacherId, setNewTeacherId] = useState('')

    useEffect(() => {
        if (id) fetchTeacher()
    }, [id])

    const fetchTeacher = async () => {
        const { data } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', id)
            .single()

        if (data) {
            setTeacher(data)
            setNewTeacherId(data.teacher_id || '')
        }
        setLoading(false)
    }

    const handleDemote = () => {
        setConfirmModal({
            isOpen: true,
            title: 'Remove Teacher Privileges',
            description: 'Are you sure you want to remove Teacher privileges? This user will become a regular Student.',
            confirmLabel: 'Demote to Student',
            variant: 'warning',
            action: async () => {
                setIsConfirmLoading(true)
                try {
                    const { error } = await supabase
                        .from('profiles')
                        .update({ role: 'student' })
                        .eq('id', id)

                    if (error) throw error

                    showToast('User role updated to Student.', 'success')
                    navigate('/admin/teachers')
                } catch (error) {
                    console.error('Error:', error)
                    showToast('Failed to update role', 'error')
                } finally {
                    setIsConfirmLoading(false)
                    setConfirmModal(null)
                }
            }
        })
    }

    const handleUpdateId = async () => {
        try {
            const { error } = await supabase
                .from('profiles')
                .update({ teacher_id: newTeacherId || null })
                .eq('id', id)

            if (error) throw error

            setTeacher(prev => prev ? { ...prev, teacher_id: newTeacherId } : null)
            setIsEditingId(false)
            showToast('Teacher ID updated successfully', 'success')
        } catch (error) {
            console.error('Error updating ID:', error)
            showToast('Failed to update Teacher ID', 'error')
        }
    }

    if (loading) return (
        <div className="p-12 flex flex-col items-center justify-center gap-3 bg-[#FFFFFF] border border-slate-200/90 rounded-2xl max-w-4xl mx-auto">
            <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
            <p className="text-sm font-medium text-[#475569]">Loading profile...</p>
        </div>
    )
    if (!teacher) return <div className="p-12 text-center text-[#475569] bg-[#FFFFFF] border border-slate-200/90 rounded-2xl max-w-4xl mx-auto">Teacher not found</div>

    return (
        <div className="max-w-4xl mx-auto">
            <div className="mb-8">
                <Link to="/admin/teachers" className="text-[#475569] hover:text-[#0F172A] flex items-center gap-2 mb-4 transition-colors">
                    <ArrowLeft size={16} />
                    Back to Faculty
                </Link>
            </div>

            <div className="bg-[#FFFFFF] rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden mb-8">
                <div className="h-36 bg-[#EFF6FF] border-b border-[#BFDBFE]/90 relative" />
                <div className="px-8 pb-8">
                    <div className="relative -mt-16 mb-8 flex flex-col md:flex-row items-center md:items-start gap-8">
                        <div className="w-32 h-32 rounded-3xl bg-[#FFFFFF] p-1.5 shadow-sm border border-slate-200/90 shrink-0 z-10">
                            <div className="w-full h-full rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE]/90 flex items-center justify-center text-4xl font-semibold text-[#2572AB]">
                                {teacher.full_name?.charAt(0)}
                            </div>
                        </div>
                        <div className="flex-1 text-center md:text-left min-w-0 w-full md:w-auto relative z-20 md:mt-20">
                            <div className="flex flex-col md:flex-row items-center gap-4">
                                <h1 className="text-3xl font-semibold text-[#0F172A] tracking-tight truncate max-w-full py-1">{teacher.full_name}</h1>
                                {isEditingId ? (
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="text"
                                            value={newTeacherId}
                                            onChange={(e) => setNewTeacherId(e.target.value)}
                                            className="px-3 py-1.5 border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] rounded-lg text-sm w-32 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none"
                                            placeholder="Enter ID..."
                                        />
                                        <button onClick={handleUpdateId} className="text-emerald-600 hover:text-emerald-700 cursor-pointer">
                                            <Check className="text-xl" size={20} />
                                        </button>
                                        <button onClick={() => setIsEditingId(false)} className="text-red-500 hover:text-red-700 cursor-pointer">
                                            <X className="text-xl" size={20} />
                                        </button>
                                    </div>
                                ) : (
                                    <div
                                        onClick={() => setIsEditingId(true)}
                                        className="group cursor-pointer flex items-center gap-2 bg-[#F8FAFC] border border-slate-200/90 hover:bg-[#EFF6FF] hover:border-[#BFDBFE]/90 px-3 py-1 rounded-full transition-colors shrink-0"
                                    >
                                        <span className="text-sm font-mono font-semibold text-[#0F172A]">
                                            {teacher.teacher_id || 'No ID'}
                                        </span>
                                        <Pencil className="text-xs text-slate-400 group-hover:text-[#2572AB]" size={12} />
                                    </div>
                                )}
                                <span className="md:ml-auto px-4 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-sm font-semibold border border-emerald-200/90 whitespace-nowrap">
                                    Active Faculty
                                </span>
                            </div>
                            <div className="flex flex-col md:flex-row items-center gap-4 mt-2 text-[#475569] text-sm font-medium">
                                <span className="flex items-center gap-2"><Mail size={16} /> {teacher.email}</span>
                                <span className="hidden md:inline text-slate-300">|</span>
                                <span className="flex items-center gap-2"><Calendar size={16} /> Joined {new Date(teacher.created_at).toLocaleDateString()}</span>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12">
                        <div className="col-span-2 space-y-8">
                            <div>
                                <h3 className="text-lg font-semibold text-[#0F172A] mb-4">Assigned Schedule</h3>
                                <div className="p-8 border border-dashed border-slate-200/90 bg-[#F8FAFC] rounded-2xl text-center text-[#475569]">
                                    <CalendarX className="text-3xl mb-2 block mx-auto text-slate-400" size={36} />
                                    No specific classes assigned via the new system yet.
                                </div>
                            </div>
                        </div>

                        <div>
                            <div className="bg-[#F8FAFC] rounded-2xl p-6 border border-slate-200/90">
                                <h3 className="font-semibold text-[#0F172A] mb-4">Management Actions</h3>
                                <div className="space-y-3">
                                    <button
                                        onClick={handleDemote}
                                        className="w-full py-3 bg-[#FFFFFF] border border-slate-200/90 text-[#0F172A] hover:border-amber-500 hover:text-amber-700 rounded-xl font-medium transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                                    >
                                        <UserMinus size={18} />
                                        Remove Teacher Role
                                    </button>
                                    <button className="w-full py-3 bg-[#FFFFFF] border border-slate-200/90 text-red-600 hover:bg-red-50 hover:border-red-200 rounded-xl font-medium transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer">
                                        <Ban size={18} />
                                        Deactivate Account
                                    </button>
                                </div>
                                <p className="text-xs text-slate-500 mt-4 text-center leading-relaxed">
                                    Removing the teacher role will revert this user to a standard student account immediately.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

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
