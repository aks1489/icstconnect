import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { IconPlus as Plus, IconBook as Book, IconTrash as Trash2, IconUsers as Users, IconLayersLinked as Layers } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { supabase } from '../../lib/supabase'
import CreateCourseModal from '../../components/admin/CreateCourseModal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { useToast } from '../../contexts/ToastContext'
import { getIcon } from '../../utils/iconMapper'

interface Course {
    id: number
    course_name: string
    description: string
    icon: string
    color: string
    created_at: string
}

export default function AdminCourses() {
    const { showToast } = useToast()
    const [courses, setCourses] = useState<Course[]>([])
    const [loading, setLoading] = useState(true)
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
    const [courseToDelete, setCourseToDelete] = useState<Course | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)

    useEffect(() => {
        fetchCourses()
    }, [])

    const fetchCourses = async () => {
        try {
            const { data, error } = await supabase
                .from('courses')
                .select('*')
                .order('created_at', { ascending: false })

            if (error) throw error
            setCourses(data || [])
        } catch (error) {
            console.error('Error fetching courses:', error)
            showToast('Failed to load courses', 'error')
        } finally {
            setLoading(false)
        }
    }

    const executeDeleteCourse = async () => {
        if (!courseToDelete) return

        try {
            setIsDeleting(true)
            const { error } = await supabase
                .from('courses')
                .delete()
                .eq('id', courseToDelete.id)

            if (error) throw error
            showToast(`Course "${courseToDelete.course_name}" deleted successfully`, 'success')
            setCourseToDelete(null)
            fetchCourses()
        } catch (error) {
            console.error('Error deleting course:', error)
            showToast('Failed to delete course', 'error')
        } finally {
            setIsDeleting(false)
        }
    }

    if (loading) return (
        <div className="p-12 flex flex-col items-center justify-center gap-3 bg-[#FFFFFF] border border-slate-200/90 rounded-2xl">
            <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
            <p className="text-sm font-medium text-[#475569]">Loading courses...</p>
        </div>
    )

    return (
        <div>
            <CreateCourseModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onSuccess={fetchCourses}
            />

            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Courses</h1>
                    <p className="text-[#475569]">Manage your course catalog</p>
                </div>
                <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="px-4 py-2.5 bg-[#0F172A] text-white text-sm rounded-xl font-medium hover:bg-[#2572AB] transition-colors flex items-center gap-2 cursor-pointer"
                >
                    <Plus size={20} />
                    Add Course
                </button>
            </div>

            {courses.length === 0 ? (
                <div className="text-center py-12 bg-[#FFFFFF] rounded-2xl border border-slate-200/90">
                    <div className="w-16 h-16 bg-[#F8FAFC] border border-slate-200/90 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                        <Book className="text-2xl" size={32} />
                    </div>
                    <h3 className="text-lg font-semibold text-[#0F172A] mb-2">No courses yet</h3>
                    <p className="text-[#475569] mb-6">Create your first course to get started.</p>
                    <button
                        onClick={() => setIsCreateModalOpen(true)}
                        className="text-[#2572AB] font-medium hover:text-[#1E5E91] transition-colors cursor-pointer"
                    >
                        Create Course &rarr;
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {courses.map((course) => (
                        <div key={course.id} className="group bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-[#2572AB]/50 transition-[border-color,box-shadow] duration-200 overflow-hidden flex flex-col">
                            <div className={`h-32 ${(course.color || '').split(' ')[1] || 'bg-[#EFF6FF]'} p-6 relative border-b border-slate-200/90`}>
                                <div className="w-14 h-14 rounded-xl bg-[#FFFFFF] shadow-sm border border-slate-200/90 flex items-center justify-center absolute -bottom-7 left-6">
                                    {(() => {
                                        const Icon = getIcon(course.icon)
                                        return <Icon className={`text-2xl ${(course.color || '').split(' ')[0] || 'text-[#2572AB]'}`} size={28} />
                                    })()}
                                </div>
                            </div>
                            <div className="pt-10 p-6 flex-1 flex flex-col">
                                <h3 className="text-xl font-semibold text-[#0F172A] mb-2">{course.course_name}</h3>
                                <p className="text-[#475569] text-sm line-clamp-2 mb-6 flex-1">
                                    {course.description || 'No description provided.'}
                                </p>

                                <div className="border-t border-slate-100 pt-4 flex justify-between items-center">
                                    <div className="text-xs text-slate-500 font-medium tabular-nums">
                                        {new Date(course.created_at).toLocaleDateString()}
                                    </div>
                                    <div className="flex gap-2">
                                        <Link
                                            to={`/admin/courses/${course.id}/classes`}
                                            className="w-8 h-8 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE]/90 flex items-center justify-center text-[#2572AB] hover:bg-[#2572AB] hover:text-white transition-colors"
                                            title="Manage Batches"
                                        >
                                            <Users size={16} />
                                        </Link>
                                        <Link
                                            to={`/admin/courses/${course.id}/structure`}
                                            className="w-8 h-8 rounded-lg bg-[#F8FAFC] border border-slate-200/90 flex items-center justify-center text-[#475569] hover:bg-slate-100 hover:text-[#0F172A] transition-colors"
                                            title="Edit Structure"
                                        >
                                            <Layers size={16} />
                                        </Link>
                                        <button
                                            onClick={() => setCourseToDelete(course)}
                                            className="w-8 h-8 rounded-lg bg-red-50 border border-red-200/90 flex items-center justify-center text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                                            title="Delete Course"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <ConfirmDialog
                open={!!courseToDelete}
                onOpenChange={(open) => !open && setCourseToDelete(null)}
                title="Delete Course"
                description={`Are you sure you want to permanently delete "${courseToDelete?.course_name}"? This action cannot be undone and will affect all related course modules and topics.`}
                confirmLabel="Delete Course"
                cancelLabel="Cancel"
                variant="danger"
                isLoading={isDeleting}
                onConfirm={executeDeleteCourse}
            />
        </div>
    )
}
