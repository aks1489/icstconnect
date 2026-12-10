import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { IconArrowLeft as ArrowLeft, IconPlus as Plus, IconUsers as Users, IconTrash as Trash2 } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { supabase } from '../../lib/supabase'
import { isAdminSubdomain } from '../../utils/subdomain'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { useToast } from '../../contexts/ToastContext'

interface ClassBatch {
    id: number
    batch_name: string
    batch_number: number
    capacity: number
    enrolled_count: number
}

interface Course {
    id: number
    course_name: string
    short_code: string | null
}

export default function ClassManager() {
    const { id } = useParams()
    const { showToast } = useToast()
    const [course, setCourse] = useState<Course | null>(null)
    const [classes, setClasses] = useState<ClassBatch[]>([])
    const [loading, setLoading] = useState(true)
    const [createLoading, setCreateLoading] = useState(false)
    const [batchToDelete, setBatchToDelete] = useState<{ id: number; name: string } | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)
    const [capacity, setCapacity] = useState(30)
    const [showCreateModal, setShowCreateModal] = useState(false)

    useEffect(() => {
        if (id) {
            fetchData()
        }
    }, [id])

    const fetchData = async () => {
        try {
            setLoading(true)
            // Fetch Course Details
            const { data: courseData, error: courseError } = await supabase
                .from('courses')
                .select('id, course_name, short_code')
                .eq('id', id)
                .single()

            if (courseError) throw courseError
            setCourse(courseData)

            // Fetch Classes
            // Note: enrolled_count is not a real column, we'd need a subquery or separate count.
            // For now, let's fetch classes and we can implement count later or via a view.
            // Simplified: won't show count yet or will do a separate count query if critical.
            const { data: classesData, error: classesError } = await supabase
                .from('classes')
                .select('*')
                .eq('course_id', id)
                .order('batch_number', { ascending: true })

            if (classesError) throw classesError

            // Fetch counts for each class
            const classesWithCounts = await Promise.all(classesData.map(async (cls) => {
                const { count } = await supabase
                    .from('enrollments')
                    .select('*', { count: 'exact', head: true })
                    .eq('class_id', cls.id)

                return {
                    ...cls,
                    enrolled_count: count || 0
                }
            }))

            setClasses(classesWithCounts)

        } catch (error) {
            console.error('Error loading data:', error)
            showToast('Failed to load class data', 'error')
        } finally {
            setLoading(false)
        }
    }

    const handleCreateBatch = async () => {
        if (!course) return
        setCreateLoading(true)

        try {
            // Find highest batch number
            const nextBatchNum = classes.length > 0
                ? Math.max(...classes.map(c => c.batch_number)) + 1
                : 1

            const batchName = `${course.short_code || course.course_name} Batch ${nextBatchNum}`

            const { error } = await supabase
                .from('classes')
                .insert({
                    course_id: course.id,
                    batch_name: batchName,
                    batch_number: nextBatchNum,
                    capacity: Number(capacity)
                })

            if (error) throw error

            showToast('Batch created successfully!', 'success')
            setShowCreateModal(false)
            fetchData()
        } catch (error) {
            console.error('Error creating batch:', error)
            showToast('Failed to create batch', 'error')
        } finally {
            setCreateLoading(false)
        }
    }

    const initiateDeleteBatch = (batch: ClassBatch) => {
        if (batch.enrolled_count > 0) {
            showToast('Cannot delete a batch with enrolled students.', 'warning')
            return
        }
        setBatchToDelete({ id: batch.id, name: batch.batch_name })
    }

    const executeDeleteBatch = async () => {
        if (!batchToDelete) return

        try {
            setIsDeleting(true)
            const { data: deletedRows, error } = await supabase
                .from('classes')
                .delete()
                .eq('id', batchToDelete.id)
                .select('id')

            if (error) throw error
            if (!deletedRows || deletedRows.length === 0) {
                throw new Error('Could not delete batch (0 rows affected by database policy).')
            }
            showToast(`Batch "${batchToDelete.name}" deleted successfully`, 'success')
            setBatchToDelete(null)
            fetchData()
        } catch (error: any) {
            console.error('Error deleting batch:', error)
            showToast(error?.message || 'Failed to delete batch', 'error')
        } finally {
            setIsDeleting(false)
        }
    }

    if (loading) return (
        <div className="max-w-5xl mx-auto p-12 flex flex-col items-center justify-center gap-3 bg-[#FFFFFF] border border-slate-200/90 rounded-2xl">
            <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
            <p className="text-sm font-medium text-[#475569]">Loading batches...</p>
        </div>
    )
    if (!course) return <div className="p-8 text-center text-red-600 bg-[#FFFFFF] border border-slate-200/90 rounded-2xl max-w-5xl mx-auto">Course not found</div>

    return (
        <div className="max-w-5xl mx-auto pb-20">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <Link to={isAdminSubdomain() ? '/courses' : '/admin/courses'} className="text-[#475569] hover:text-[#0F172A] flex items-center gap-2 mb-2 transition-colors">
                        <ArrowLeft size={16} />
                        Back to Courses
                    </Link>
                    <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">
                        {course.course_name} <span className="text-[#475569] font-normal">Batches</span>
                    </h1>
                    <p className="text-[#475569] text-sm mt-1">Manage student batches and capacity</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="flex items-center gap-2 px-4 py-2.5 bg-[#0F172A] text-white text-sm font-medium rounded-xl hover:bg-[#2572AB] transition-colors cursor-pointer"
                    >
                        <Plus size={20} />
                        Create New Batch
                    </button>
                </div>
            </div>

            {/* Batches Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {classes.map((cls) => {
                    const isFull = cls.enrolled_count >= cls.capacity
                    const percentage = cls.capacity > 0 ? Math.min(100, Math.round((cls.enrolled_count / cls.capacity) * 100)) : 0

                    return (
                        <div key={cls.id} className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-sm p-6 hover:shadow-md hover:border-[#2572AB]/50 transition-[border-color,box-shadow] duration-200">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h3 className="font-semibold text-lg text-[#0F172A]">{cls.batch_name}</h3>
                                    <p className="text-xs text-[#475569] tabular-nums">Batch #{cls.batch_number}</p>
                                </div>
                                <div className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${isFull ? 'bg-red-50 text-red-700 border-red-200/90' : 'bg-emerald-50 text-emerald-700 border-emerald-200/90'}`}>
                                    {isFull ? 'FULL' : 'OPEN'}
                                </div>
                            </div>

                            <div className="mb-6">
                                <div className="flex justify-between text-xs font-medium text-[#475569] mb-1.5 tabular-nums">
                                    <span>Capacity</span>
                                    <span>{cls.enrolled_count} / {cls.capacity}</span>
                                </div>
                                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full rounded-full ${isFull ? 'bg-red-500' : 'bg-[#2572AB]'}`}
                                        style={{ width: `${percentage}%` }}
                                    ></div>
                                </div>
                            </div>

                            <div className="flex justify-end pt-4 border-t border-slate-100">
                                <button
                                    onClick={() => initiateDeleteBatch(cls)}
                                    className="text-slate-400 hover:text-red-600 text-sm flex items-center gap-1 transition-colors disabled:opacity-30 disabled:hover:text-slate-400 cursor-pointer"
                                    disabled={cls.enrolled_count > 0}
                                    title={cls.enrolled_count > 0 ? "Cannot delete non-empty batch" : "Delete Batch"}
                                >
                                    <Trash2 size={14} />
                                    Delete
                                </button>
                            </div>
                        </div>
                    )
                })}

                {classes.length === 0 && (
                    <div className="col-span-full py-12 text-center text-[#475569] bg-[#FFFFFF] rounded-2xl border border-dashed border-slate-200/90">
                        <Users className="text-3xl mb-3 block mx-auto text-slate-400" size={32} />
                        <p>No batches created yet.</p>
                        <button onClick={() => setShowCreateModal(true)} className="text-[#2572AB] font-semibold hover:text-[#1E5E91] hover:underline mt-2 cursor-pointer">Create First Batch</button>
                    </div>
                )}
            </div>

            {/* Create Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setShowCreateModal(false)}></div>
                    <div className="relative w-full max-w-sm bg-[#FFFFFF] border border-slate-200/90 rounded-2xl shadow-xl p-6">
                        <h3 className="font-semibold text-lg text-[#0F172A] mb-4">Create New Batch</h3>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-[#0F172A] mb-1">Batch Capacity</label>
                            <input
                                type="number"
                                min="1"
                                value={capacity}
                                onChange={(e) => setCapacity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                                className="w-full px-4 py-2 border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] rounded-xl focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none"
                            />
                            <p className="text-xs text-[#475569] mt-2">
                                New Batch Name: <span className="font-mono font-semibold text-[#2572AB]">
                                    {course.short_code || course.course_name} Batch {(classes.length > 0 ? Math.max(...classes.map(c => c.batch_number)) + 1 : 1)}
                                </span>
                            </p>
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowCreateModal(false)}
                                className="flex-1 py-2 text-[#475569] hover:bg-[#F8FAFC] border border-slate-200/90 rounded-xl transition-colors cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCreateBatch}
                                disabled={createLoading}
                                className="flex-1 py-2 bg-[#2572AB] text-white rounded-xl hover:bg-[#1E5E91] transition-colors disabled:opacity-50 font-medium cursor-pointer"
                            >
                                {createLoading ? 'Creating...' : 'Create'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <ConfirmDialog
                open={!!batchToDelete}
                onOpenChange={(open) => !open && setBatchToDelete(null)}
                title="Delete Class Batch"
                description={`Are you sure you want to permanently delete "${batchToDelete?.name}"? This action cannot be undone.`}
                confirmLabel="Delete Batch"
                cancelLabel="Cancel"
                variant="danger"
                isLoading={isDeleting}
                onConfirm={executeDeleteBatch}
            />
        </div>
    )
}
