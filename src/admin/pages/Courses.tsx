import { useEffect, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
    IconPlus as Plus,
    IconBook as Book,
    IconTrash as Trash2,
    IconUsers as Users,
    IconLayersLinked as Layers,
    IconPencil as Pencil,
    IconSearch as Search,
    IconX as X,
    IconChevronDown as ChevronDown
} from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { supabase } from '../../lib/supabase'
import CreateCourseModal from '../../components/admin/CreateCourseModal'
import { resolveCourseBadgeClasses } from '../../components/admin/CourseEditorForm'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { useToast } from '../../contexts/ToastContext'
import { getIcon } from '../../utils/iconMapper'
import { isAdminSubdomain } from '../../utils/subdomain'
import { refreshSitemapAfterCourseChange } from '../../services/sitemapService'

interface Course {
    id: number
    course_name: string
    short_code?: string | null
    description: string
    icon: string
    color: string
    category?: string | null
    duration?: string | null
    duration_months?: number | null
    fees?: {
        admission?: number | null
        monthly?: number | null
        total?: number | null
    } | null
    tags?: string[] | null
    created_at: string
}

type SortOption = 'newest' | 'name' | 'students' | 'batches'

const TRANSITION_CURVE =
    'transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]'

function formatDurationLabel(course: Course): string | null {
    if (course.duration) return course.duration
    if (course.duration_months) return `${course.duration_months} Months`
    return null
}

function buildCountMap(rows: Array<{ course_id?: number | null }> | null | undefined): Record<number, number> {
    const map: Record<number, number> = {}
    if (!rows) return map
    for (const row of rows) {
        if (typeof row.course_id === 'number') {
            map[row.course_id] = (map[row.course_id] || 0) + 1
        }
    }
    return map
}

export default function AdminCourses() {
    const { showToast } = useToast()
    const coursesBase = isAdminSubdomain() ? '/courses' : '/admin/courses'

    const [courses, setCourses] = useState<Course[]>([])
    const [batchCounts, setBatchCounts] = useState<Record<number, number>>({})
    const [studentCounts, setStudentCounts] = useState<Record<number, number>>({})
    const [moduleCounts, setModuleCounts] = useState<Record<number, number>>({})
    const [loading, setLoading] = useState(true)

    const [searchQuery, setSearchQuery] = useState('')
    const [selectedCategory, setSelectedCategory] = useState<string>('all')
    const [sortBy, setSortBy] = useState<SortOption>('newest')

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
    const [courseToDelete, setCourseToDelete] = useState<Course | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)
    const [actionError, setActionError] = useState<string | null>(null)

    useEffect(() => {
        fetchCourses()
    }, [])

    const fetchCourses = async () => {
        try {
            const [coursesRes, classesRes, enrollmentsRes, modulesRes] = await Promise.all([
                supabase.from('courses').select('*').order('created_at', { ascending: false }),
                supabase.from('classes').select('course_id'),
                supabase.from('enrollments').select('course_id'),
                supabase.from('course_modules').select('course_id')
            ])

            if (coursesRes.error) throw coursesRes.error

            setCourses((coursesRes.data as Course[]) || [])
            setBatchCounts(classesRes.error ? {} : buildCountMap(classesRes.data))
            setStudentCounts(enrollmentsRes.error ? {} : buildCountMap(enrollmentsRes.data))
            setModuleCounts(modulesRes.error ? {} : buildCountMap(modulesRes.data))
        } catch (error) {
            console.error('Error fetching courses:', error)
            showToast('Failed to load courses', 'error')
        } finally {
            setLoading(false)
        }
    }

    const categories = useMemo(() => {
        const set = new Set<string>()
        courses.forEach((course) => {
            if (course.category && course.category.trim()) {
                set.add(course.category.trim())
            }
        })
        return Array.from(set).sort((a, b) => a.localeCompare(b))
    }, [courses])

    const filteredCourses = useMemo(() => {
        const q = searchQuery.trim().toLowerCase()

        const matches = courses.filter((course) => {
            if (selectedCategory !== 'all' && (course.category || '').trim() !== selectedCategory) {
                return false
            }
            if (!q) return true

            const haystack = [
                course.course_name,
                course.short_code,
                course.category,
                course.description,
                ...(course.tags || [])
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()

            return haystack.includes(q)
        })

        return [...matches].sort((a, b) => {
            if (sortBy === 'name') {
                return (a.course_name || '').localeCompare(b.course_name || '')
            }
            if (sortBy === 'students') {
                return (studentCounts[b.id] || 0) - (studentCounts[a.id] || 0)
            }
            if (sortBy === 'batches') {
                return (batchCounts[b.id] || 0) - (batchCounts[a.id] || 0)
            }
            return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        })
    }, [courses, searchQuery, selectedCategory, sortBy, studentCounts, batchCounts])

    const executeDeleteCourse = async () => {
        if (!courseToDelete) return

        try {
            setIsDeleting(true)
            setActionError(null)
            const { data: deletedRows, error } = await supabase
                .from('courses')
                .delete()
                .eq('id', courseToDelete.id)
                .select('id')

            if (error) {
                if (error.code === '23503') {
                    throw new Error(
                        'Cannot delete this course while batches, syllabus modules, or student enrollments exist. Remove those linked items first.'
                    )
                }
                throw error
            }

            if (!deletedRows || deletedRows.length === 0) {
                throw new Error(
                    'Delete did not remove any row. Run database/fix_courses_super_admin_rls.sql in Supabase SQL Editor to grant super_admin delete permissions.'
                )
            }

            setCourses((prev) => prev.filter((c) => c.id !== courseToDelete.id))
            showToast(`Course "${courseToDelete.course_name}" deleted`, 'success')
            void refreshSitemapAfterCourseChange()
            setCourseToDelete(null)
            fetchCourses()
        } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : 'Failed to delete course'
            console.error('Error deleting course:', error)
            setActionError(msg)
            setCourseToDelete(null)
            showToast(msg, 'error')
        } finally {
            setIsDeleting(false)
        }
    }

    const hasActiveFilters = searchQuery.trim().length > 0 || selectedCategory !== 'all' || sortBy !== 'newest'

    const resetFilters = () => {
        setSearchQuery('')
        setSelectedCategory('all')
        setSortBy('newest')
    }

    if (loading) {
        return (
            <div className="max-w-7xl mx-auto p-12 flex flex-col items-center justify-center gap-3 bg-[#FFFFFF] border border-slate-200/90 rounded-2xl">
                <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
                <p className="text-sm font-medium text-[#475569]">Loading courses</p>
            </div>
        )
    }

    const deleteCourseBatches = courseToDelete ? batchCounts[courseToDelete.id] || 0 : 0
    const deleteCourseStudents = courseToDelete ? studentCounts[courseToDelete.id] || 0 : 0
    const deleteCourseModules = courseToDelete ? moduleCounts[courseToDelete.id] || 0 : 0
    const hasLinkedData = deleteCourseBatches > 0 || deleteCourseStudents > 0 || deleteCourseModules > 0

    return (
        <div className="max-w-7xl mx-auto pb-12 space-y-6">
            <CreateCourseModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onSuccess={fetchCourses}
            />

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h1 className="text-2xl font-semibold text-[#0F172A] tracking-[-0.02em]">Courses</h1>
                        <span className="px-2.5 py-0.5 rounded-md bg-[#F8FAFC] border border-slate-200 text-xs font-medium text-[#475569] tabular-nums">
                            {courses.length}
                        </span>
                    </div>
                    <p className="text-sm text-[#475569] mt-1">
                        Manage courses, batches, and syllabus structure
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(true)}
                    className={`h-10 px-4 bg-[#0F172A] hover:bg-[#2572AB] active:scale-[0.985] text-white text-sm font-medium rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.08)] shrink-0 ${TRANSITION_CURVE}`}
                >
                    <Plus size={18} strokeWidth={1.75} />
                    <span>Add course</span>
                </button>
            </div>

            {/* Inline Action Error Banner */}
            {actionError && (
                <div
                    role="alert"
                    className="flex items-start justify-between gap-3 p-4 rounded-xl bg-red-50/90 border border-red-200 text-sm text-[#DC2626]"
                >
                    <span>{actionError}</span>
                    <button
                        type="button"
                        aria-label="Dismiss error"
                        onClick={() => setActionError(null)}
                        className="text-red-500 hover:text-[#DC2626] shrink-0 cursor-pointer"
                    >
                        <X size={16} strokeWidth={1.75} />
                    </button>
                </div>
            )}

            {/* Search & Filter Toolbar */}
            {courses.length > 0 && (
                <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-2xl p-3 sm:p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
                    <div className="relative flex-1 min-w-0 group">
                        <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#64748B] group-focus-within:text-[#2572AB]">
                            <Search size={16} strokeWidth={1.75} />
                        </span>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search by course name, code, or topic"
                            aria-label="Search courses"
                            className={`w-full h-10 pl-10 pr-9 bg-[#F8FAFC] focus:bg-[#FFFFFF] border border-slate-200 rounded-xl text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                aria-label="Clear search"
                                onClick={() => setSearchQuery('')}
                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                            >
                                <X size={15} strokeWidth={1.75} />
                            </button>
                        )}
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
                        {categories.length > 0 && (
                            <div className="relative flex-1 sm:flex-none min-w-[160px]">
                                <select
                                    value={selectedCategory}
                                    onChange={(e) => setSelectedCategory(e.target.value)}
                                    aria-label="Filter by category"
                                    className={`w-full h-10 pl-3.5 pr-9 appearance-none bg-[#F8FAFC] hover:bg-[#FFFFFF] border border-slate-200 rounded-xl text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 cursor-pointer ${TRANSITION_CURVE}`}
                                >
                                    <option value="all">All categories</option>
                                    {categories.map((cat) => (
                                        <option key={cat} value={cat}>
                                            {cat}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown
                                    size={15}
                                    strokeWidth={1.75}
                                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]"
                                />
                            </div>
                        )}

                        <div className="relative flex-1 sm:flex-none min-w-[156px]">
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value as SortOption)}
                                aria-label="Sort courses"
                                className={`w-full h-10 pl-3.5 pr-9 appearance-none bg-[#F8FAFC] hover:bg-[#FFFFFF] border border-slate-200 rounded-xl text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 cursor-pointer ${TRANSITION_CURVE}`}
                            >
                                <option value="newest">Sort: Newest</option>
                                <option value="name">Sort: Name A–Z</option>
                                <option value="students">Sort: Most enrolled</option>
                                <option value="batches">Sort: Most batches</option>
                            </select>
                            <ChevronDown
                                size={15}
                                strokeWidth={1.75}
                                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]"
                            />
                        </div>

                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className={`h-10 px-3 rounded-xl border border-slate-200 bg-[#FFFFFF] hover:bg-[#F8FAFC] text-xs font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer ${TRANSITION_CURVE}`}
                            >
                                Reset
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* Catalog Content */}
            {courses.length === 0 ? (
                <div className="text-center py-14 px-6 bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                    <div className="w-12 h-12 bg-[#F8FAFC] border border-slate-200 rounded-xl flex items-center justify-center mx-auto mb-4 text-[#64748B]">
                        <Book size={22} strokeWidth={1.75} />
                    </div>
                    <h2 className="text-base font-semibold text-[#0F172A]">No courses yet</h2>
                    <p className="text-sm text-[#475569] mt-1 mb-5">
                        Create your first course to set up batches and syllabus modules
                    </p>
                    <button
                        type="button"
                        onClick={() => setIsCreateModalOpen(true)}
                        className={`h-10 px-4 rounded-xl bg-[#0F172A] hover:bg-[#2572AB] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer ${TRANSITION_CURVE}`}
                    >
                        <Plus size={16} strokeWidth={1.75} />
                        <span>Create course</span>
                    </button>
                </div>
            ) : filteredCourses.length === 0 ? (
                <div className="text-center py-14 px-6 bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                    <p className="text-base font-semibold text-[#0F172A]">No matching courses</p>
                    <p className="text-sm text-[#475569] mt-1 mb-5">
                        Try a different search term or clear your category filter
                    </p>
                    <button
                        type="button"
                        onClick={resetFilters}
                        className={`h-10 px-4 rounded-xl border border-slate-200 bg-[#FFFFFF] hover:bg-[#F8FAFC] text-sm font-medium text-[#0F172A] cursor-pointer ${TRANSITION_CURVE}`}
                    >
                        Reset filters
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {filteredCourses.map((course) => {
                        const Icon = getIcon(course.icon)
                        const iconBadgeClasses = resolveCourseBadgeClasses(course.color)
                        const durationLabel = formatDurationLabel(course)
                        const totalFee =
                            course.fees && typeof course.fees.total === 'number' && course.fees.total > 0
                                ? `₹${course.fees.total.toLocaleString('en-IN')}`
                                : null
                        const batches = batchCounts[course.id] || 0
                        const students = studentCounts[course.id] || 0
                        const modules = moduleCounts[course.id] || 0

                        return (
                            <div
                                key={course.id}
                                className={`bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300 flex flex-col p-5 ${TRANSITION_CURVE}`}
                            >
                                {/* Top Header: Icon + Metadata */}
                                <div className="flex items-start justify-between gap-3 mb-3">
                                    <div
                                        className={`w-10 h-10 shrink-0 rounded-xl border flex items-center justify-center ${iconBadgeClasses}`}
                                    >
                                        <Icon size={20} strokeWidth={1.75} />
                                    </div>

                                    <div className="flex flex-wrap items-center justify-end gap-1.5 text-xs text-[#64748B]">
                                        {course.short_code && (
                                            <span className="px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-slate-200 font-medium text-[#0F172A]">
                                                {course.short_code}
                                            </span>
                                        )}
                                        {durationLabel && (
                                            <span className="tabular-nums">{durationLabel}</span>
                                        )}
                                        {totalFee && (
                                            <span className="font-medium text-[#0F172A] tabular-nums">
                                                {totalFee}
                                            </span>
                                        )}
                                        <span className="tabular-nums">
                                            {new Date(course.created_at).toLocaleDateString('en-IN', {
                                                day: 'numeric',
                                                month: 'short',
                                                year: 'numeric'
                                            })}
                                        </span>
                                    </div>
                                </div>

                                {/* Title, Category & Description */}
                                <div className="flex-1">
                                    <h2 className="text-base font-semibold text-[#0F172A] leading-snug line-clamp-2">
                                        {course.course_name}
                                    </h2>
                                    {course.category && (
                                        <div className="mt-1.5">
                                            <span className="inline-block px-2 py-0.5 rounded-md bg-[#F4F8FD] border border-[#2572AB]/15 text-xs font-medium text-[#1E5E91]">
                                                {course.category}
                                            </span>
                                        </div>
                                    )}
                                    <p className="mt-2 text-sm text-[#475569] leading-relaxed line-clamp-2">
                                        {course.description || 'No description added yet'}
                                    </p>
                                </div>

                                {/* Live Course Metrics */}
                                <div className="mt-4 pt-3.5 border-t border-slate-100 grid grid-cols-3 gap-2 text-xs">
                                    <div>
                                        <span className="text-[#64748B] block">Batches</span>
                                        <span className="font-semibold text-[#0F172A] tabular-nums mt-0.5 block">
                                            {batches}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-[#64748B] block">Enrolled</span>
                                        <span className="font-semibold text-[#0F172A] tabular-nums mt-0.5 block">
                                            {students}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-[#64748B] block">Modules</span>
                                        <span className="font-semibold text-[#0F172A] tabular-nums mt-0.5 block">
                                            {modules}
                                        </span>
                                    </div>
                                </div>

                                {/* Action Row */}
                                <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <Link
                                            to={`${coursesBase}/${course.id}/classes`}
                                            className={`h-8 px-2.5 rounded-lg border border-slate-200 bg-[#FFFFFF] hover:bg-[#F4F8FD] hover:border-[#2572AB]/40 text-xs font-medium text-[#0F172A] hover:text-[#1E5E91] inline-flex items-center gap-1.5 no-underline ${TRANSITION_CURVE}`}
                                        >
                                            <Users size={14} strokeWidth={1.75} />
                                            <span>Batches</span>
                                        </Link>
                                        <Link
                                            to={`${coursesBase}/${course.id}/structure`}
                                            className={`h-8 px-2.5 rounded-lg border border-slate-200 bg-[#FFFFFF] hover:bg-[#F8FAFC] hover:border-slate-300 text-xs font-medium text-[#475569] hover:text-[#0F172A] inline-flex items-center gap-1.5 no-underline ${TRANSITION_CURVE}`}
                                        >
                                            <Layers size={14} strokeWidth={1.75} />
                                            <span>Syllabus</span>
                                        </Link>
                                        <Link
                                            to={`${coursesBase}/${course.id}/edit`}
                                            className={`h-8 px-2.5 rounded-lg border border-slate-200 bg-[#FFFFFF] hover:bg-[#F8FAFC] hover:border-slate-300 text-xs font-medium text-[#475569] hover:text-[#0F172A] inline-flex items-center gap-1.5 no-underline ${TRANSITION_CURVE}`}
                                        >
                                            <Pencil size={14} strokeWidth={1.75} />
                                            <span>Edit</span>
                                        </Link>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setCourseToDelete(course)}
                                        aria-label={`Delete ${course.course_name}`}
                                        title="Delete course"
                                        className={`w-8 h-8 shrink-0 rounded-lg border border-slate-200 bg-[#FFFFFF] hover:bg-red-50 hover:border-red-200 text-[#64748B] hover:text-[#DC2626] inline-flex items-center justify-center cursor-pointer ${TRANSITION_CURVE}`}
                                    >
                                        <Trash2 size={15} strokeWidth={1.75} />
                                    </button>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            <ConfirmDialog
                open={!!courseToDelete}
                onOpenChange={(open) => !open && setCourseToDelete(null)}
                title="Delete Course"
                description={
                    hasLinkedData
                        ? `"${courseToDelete?.course_name}" currently has ${deleteCourseBatches} batch(es), ${deleteCourseStudents} enrollment(s), and ${deleteCourseModules} syllabus module(s). Delete or reassign those first if deletion is blocked.`
                        : `Are you sure you want to permanently delete "${courseToDelete?.course_name}"? This action cannot be undone.`
                }
                confirmLabel="Delete Course"
                cancelLabel="Cancel"
                variant="danger"
                isLoading={isDeleting}
                onConfirm={executeDeleteCourse}
            />
        </div>
    )
}
