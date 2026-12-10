import { useEffect, useState, useRef } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import {
    IconX as X,
    IconArrowLeft as ArrowLeft,
    IconPencil as Pencil,
    IconSearch as Search,
    IconChevronDown as ChevronDown,
    IconChevronUp as ChevronUp,
    IconKey as KeyRound,
    IconMail as Mail,
    IconBook as BookOpen,
    IconUserCheck as UserCheck,
    IconTrash as Trash,
    IconPlus as Plus,
    IconChevronRight as ChevronRight,
    IconLoader2 as Loader2,
    IconCheck as Check
} from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { getIcon } from '../../utils/iconMapper'
import { isAdminSubdomain } from '../../utils/subdomain'
import ProfileForm from '../../components/common/ProfileForm'
import FeeStructureModal from '../components/FeeStructureModal'
import { feesService } from '../../services/feesService'
import { requestPasswordResetOtp } from '../../services/emailService'
import type { UserProfile } from '../../types'
import { useToast } from '../../contexts/ToastContext'
import ConfirmDialog from '../../components/ui/ConfirmDialog'

const TRANSITION_CURVE =
    'transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]'

interface Enrollment {
    course_id: number
    progress: number
    enrolled_at: string
    course: {
        course_name: string
        icon: string
        color: string
    }
    class_id?: number | null
}

interface Course {
    id: number
    course_name: string
}

export default function StudentDetails() {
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
    const [student, setStudent] = useState<UserProfile | null>(null)
    const [enrollments, setEnrollments] = useState<Enrollment[]>([])
    const [allCourses, setAllCourses] = useState<Course[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedCourseId, setSelectedCourseId] = useState<string>('')
    const [availableClasses, setAvailableClasses] = useState<any[]>([])
    const [selectedClassId, setSelectedClassId] = useState<string>('')

    const [isEditOpen, setIsEditOpen] = useState(false)

    // Batch Transfer State
    const [isChangeBatchOpen, setIsChangeBatchOpen] = useState(false)
    const [classToTransfer, setClassToTransfer] = useState<{ courseId: number, currentClassId: number } | null>(null)
    const [transferAvailableClasses, setTransferAvailableClasses] = useState<any[]>([])
    const [selectedTransferClassId, setSelectedTransferClassId] = useState('')

    // Fee Modal State
    const [isFeeModalOpen, setIsFeeModalOpen] = useState(false)
    const [pendingEnrollment, setPendingEnrollment] = useState<{ courseId: number, classId: number } | null>(null)

    // Course & Batch Search/Dropdown State
    const [loadingClasses, setLoadingClasses] = useState(false)
    const [isCourseDropdownOpen, setIsCourseDropdownOpen] = useState(false)
    const [isBatchDropdownOpen, setIsBatchDropdownOpen] = useState(false)
    const [courseSearchTerm, setCourseSearchTerm] = useState('')
    const [highlightedIndex, setHighlightedIndex] = useState(0)
    const dropdownRef = useRef<HTMLDivElement>(null)
    const batchDropdownRef = useRef<HTMLDivElement>(null)
    const dropdownListRef = (element: HTMLDivElement | null) => {
        if (element && highlightedIndex >= 0) {
            const children = element.children;
            if (children[highlightedIndex]) {
                children[highlightedIndex].scrollIntoView({ block: 'nearest' });
            }
        }
    };

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsCourseDropdownOpen(false)
            }
            if (batchDropdownRef.current && !batchDropdownRef.current.contains(event.target as Node)) {
                setIsBatchDropdownOpen(false)
            }
        }
        document.addEventListener("mousedown", handleClickOutside)
        return () => {
            document.removeEventListener("mousedown", handleClickOutside)
        }
    }, [])

    useEffect(() => {
        if (id) {
            fetchData()
        }
    }, [id])

    // Fetch classes when a course is selected
    useEffect(() => {
        setSelectedClassId('')
        setIsBatchDropdownOpen(false)
        if (selectedCourseId) {
            fetchClassesForCourse(selectedCourseId)
        } else {
            setAvailableClasses([])
        }
    }, [selectedCourseId])

    const fetchClassesForCourse = async (courseId: string) => {
        setLoadingClasses(true)
        try {
            const { data: classesData, error } = await supabase
                .from('classes')
                .select('*')
                .eq('course_id', courseId)
                .order('batch_number', { ascending: false })

            if (error) throw error

            // Get enrollment counts for each class to check capacity
            const classesWithCounts = await Promise.all((classesData || []).map(async (cls) => {
                const { count } = await supabase
                    .from('enrollments')
                    .select('*', { count: 'exact', head: true })
                    .eq('class_id', cls.id)
                return { ...cls, enrolled_count: count || 0 }
            }))

            setAvailableClasses(classesWithCounts)
        } catch (error) {
            console.error('Error fetching classes:', error)
        } finally {
            setLoadingClasses(false)
        }
    }

    const fetchData = async (isBackground = false) => {
        try {
            if (!isBackground) setLoading(true)
            // 1. Fetch Student Profile
            const { data: studentData, error: studentError } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', id)
                .single()

            if (studentError) {
                console.error('Error fetching student:', studentError)
                throw new Error(`Failed to load student: ${studentError.message}`)
            }
            setStudent(studentData)

            // 2. Fetch Enrollments
            const { data: enrollmentData, error: enrollmentError } = await supabase
                .from('enrollments')
                .select(`
                    course_id,
                    progress,
                    enrolled_at,
                    class_id,
                    course:courses (
                        course_name,
                        icon,
                        color
                    )
                `)
                .eq('student_id', id)

            if (enrollmentError) {
                console.error('Error fetching enrollments:', enrollmentError)
                throw new Error(`Failed to load enrollments: ${enrollmentError.message}`)
            }

            // Cast data to match interface
            setEnrollments(enrollmentData as unknown as Enrollment[])

            // 3. Fetch All Courses (for assignment)
            const { data: coursesData, error: coursesError } = await supabase
                .from('courses')
                .select('id, course_name')
                .order('course_name')

            if (coursesError) {
                // Fallback logic for migration
                if (coursesError.message?.includes('column "course_name" does not exist')) {
                    const { data: fallbackData } = await supabase.from('courses').select('id, title').order('title')
                    setAllCourses(fallbackData?.map((c: any) => ({ ...c, course_name: c.title })) || [])
                }
            } else {
                setAllCourses(coursesData || [])
            }

        } catch (error: any) {
            console.error('Error fetching data:', error)
            showToast(error.message || 'Error loading student details', 'error')
        } finally {
            setLoading(false)
        }
    }


    const openTransferModal = async (courseId: number, currentClassId: number) => {
        setClassToTransfer({ courseId, currentClassId })
        setIsChangeBatchOpen(true)
        setSelectedTransferClassId('')

        // Fetch other classes for this course
        const { data } = await supabase
            .from('classes')
            .select('*')
            .eq('course_id', courseId)
            .neq('id', currentClassId) // Exclude current
            .order('batch_number')

        setTransferAvailableClasses(data || [])
    }

    const handleBatchTransfer = async () => {
        if (!classToTransfer || !selectedTransferClassId) return

        try {
            const { error } = await supabase
                .from('enrollments')
                .update({ class_id: parseInt(selectedTransferClassId) })
                .match({ student_id: id, course_id: classToTransfer.courseId })

            if (error) throw error

            showToast('Batch switched successfully!', 'success')
            setIsChangeBatchOpen(false)
            fetchData(true)
        } catch (error) {
            console.error('Error switching batch:', error)
            showToast('Failed to switch batch', 'error')
        }
    }


    const onEnrollClick = () => {
        if (!selectedCourseId || !selectedClassId) {
            showToast('Please select both a course and a batch class.', 'warning')
            return
        }
        setPendingEnrollment({
            courseId: parseInt(selectedCourseId),
            classId: parseInt(selectedClassId)
        })
        setIsFeeModalOpen(true)
    }

    const handleConfirmEnrollment = async (feeData: any) => {
        if (!pendingEnrollment || !id) return

        // 1. Enroll Student
        const enrollSuccess = await handleAssignCourse(pendingEnrollment.courseId, pendingEnrollment.classId)
        if (!enrollSuccess) return

        // 2. Assign Fee Structure
        try {
            await feesService.assignFeeStructure({
                student_id: id,
                course_id: pendingEnrollment.courseId,
                ...feeData
            })

            fetchData(true)
            setSelectedCourseId('')
            setSelectedClassId('')
            setPendingEnrollment(null)
            showToast('Student enrolled and fee structure assigned successfully!', 'success')
        } catch (error) {
            console.error('Error assigning fees:', error)
            showToast('Enrollment successful but failed to assign fees. Please check logs.', 'error')
        }
    }

    const handleAssignCourse = async (courseId: number, classId: number) => {
        if (!id) return false

        try {
            const { error } = await supabase
                .from('enrollments')
                .insert({
                    student_id: id,
                    course_id: courseId,
                    class_id: classId,
                    progress: 0
                })

            if (error) {
                if (error.code === '23505') {
                    showToast('Student is already enrolled in this course', 'warning')
                } else {
                    throw error
                }
                return false
            }
            return true
        } catch (error) {
            console.error('Error assigning course:', error)
            return false
        }
    }

    const handleUpdateProgress = async (courseId: number, newProgress: number) => {
        try {
            const { error } = await supabase
                .from('enrollments')
                .update({ progress: newProgress })
                .match({ student_id: id, course_id: courseId })

            if (error) throw error

            setEnrollments(prev => prev.map(e =>
                e.course_id === courseId ? { ...e, progress: newProgress } : e
            ))
            showToast('Progress updated successfully', 'success')
        } catch (error) {
            console.error('Error updating progress:', error)
            showToast('Failed to update progress', 'error')
        }
    }

    const handleUnenroll = (courseId: number) => {
        setConfirmModal({
            isOpen: true,
            title: 'Unenroll Student',
            description: 'Are you sure you want to unenroll this student? Course progress will be lost.',
            confirmLabel: 'Unenroll',
            variant: 'danger',
            action: async () => {
                setIsConfirmLoading(true)
                try {
                    const { error } = await supabase
                        .from('enrollments')
                        .delete()
                        .match({ student_id: id, course_id: courseId })

                    if (error) throw error
                    showToast('Student unenrolled successfully', 'success')
                    fetchData(true)
                } catch (error) {
                    console.error('Error unenrolling:', error)
                    showToast('Failed to unenroll student', 'error')
                } finally {
                    setIsConfirmLoading(false)
                    setConfirmModal(null)
                }
            }
        })
    }

    const handleMakeTeacher = () => {
        setConfirmModal({
            isOpen: true,
            title: 'Promote to Teacher',
            description: 'Are you sure you want to promote this user to a Teacher? They will gain teacher permissions.',
            confirmLabel: 'Promote',
            variant: 'primary',
            action: async () => {
                setIsConfirmLoading(true)
                try {
                    const { error } = await supabase
                        .from('profiles')
                        .update({ role: 'teacher' })
                        .eq('id', id)

                    if (error) throw error

                    showToast('User promoted to Teacher successfully!', 'success')
                    navigate(`${adminBase}/students`)
                } catch (error) {
                    console.error('Error promoting user:', error)
                    showToast('Failed to promote user', 'error')
                } finally {
                    setIsConfirmLoading(false)
                    setConfirmModal(null)
                }
            }
        })
    }

    const handleDeleteUser = () => {
        setConfirmModal({
            isOpen: true,
            title: 'Delete User Account',
            description: 'Are you sure you want to delete this account? This action cannot be undone and will permanently remove their records.',
            confirmLabel: 'Delete Account',
            variant: 'danger',
            action: async () => {
                setIsConfirmLoading(true)
                try {
                    const { error } = await supabase.rpc('delete_user_by_id', { user_id: id })

                    if (error) throw error

                    showToast('User deleted successfully.', 'success')
                    navigate(`${adminBase}/students`)
                } catch (error: any) {
                    console.error('Error deleting user:', error)
                    showToast('Failed to delete user: ' + error.message, 'error')
                } finally {
                    setIsConfirmLoading(false)
                    setConfirmModal(null)
                }
            }
        })
    }

    const handleUpdateProfile = async (data: Partial<UserProfile>) => {
        try {
            // Remove email from updates as it shouldn't be changed here (or handled separately if needed)
            const { email, ...updates } = data

            console.log('Updating profile with payload:', updates)

            const { data: updatedData, error } = await supabase
                .from('profiles')
                .update(updates)
                .eq('id', id)
                .select()

            if (error) {
                console.error('Supabase update error:', error)
                throw error
            }

            console.log('Update success, returned:', updatedData)

            if (!updatedData || updatedData.length === 0) {
                throw new Error('No changes saved. You might not have permission to update this profile.')
            }

            setStudent(prev => prev ? ({ ...prev, ...updates } as UserProfile) : null)
            setIsEditOpen(false)
            showToast('Profile updated successfully', 'success')
        } catch (error: any) {
            console.error('Error updating profile:', error)
            showToast(error.message || 'Failed to update profile', 'error')
            throw error
        }
    }

    const handleResetPassword = () => {
        if (!student?.email) {
            showToast('No email address found for this account', 'warning')
            return
        }

        setConfirmModal({
            isOpen: true,
            title: 'Send Password Reset Code',
            description: `Send a 4-digit password reset verification code to ${student.email}?`,
            confirmLabel: 'Send Reset Code',
            variant: 'primary',
            action: async () => {
                setIsConfirmLoading(true)
                try {
                    const res = await requestPasswordResetOtp(student.email)
                    if (!res.success) {
                        throw new Error(res.error || 'Failed to send reset verification code')
                    }
                    showToast(`4-digit password reset code sent to ${student.email}`, 'success')
                } catch (error: any) {
                    console.error('Error sending reset OTP:', error)
                    showToast(error.message || 'Failed to send reset verification code', 'error')
                } finally {
                    setIsConfirmLoading(false)
                    setConfirmModal(null)
                }
            }
        })
    }

    const adminBase = isAdminSubdomain() ? '' : '/admin'

    if (loading) return (
        <div className="max-w-6xl mx-auto p-12 flex flex-col items-center justify-center gap-3 bg-[#FFFFFF] border border-slate-200/90 rounded-2xl">
            <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
            <p className="text-sm font-medium text-[#475569]">Loading student details</p>
        </div>
    )
    if (!student) return (
        <div className="max-w-6xl mx-auto p-10 text-center bg-[#FFFFFF] border border-slate-200/90 rounded-2xl space-y-3">
            <p className="text-base font-medium text-[#0F172A]">Student record not found</p>
            <Link
                to={`${adminBase}/students`}
                className={`inline-flex items-center gap-1.5 text-sm font-medium text-[#2572AB] hover:text-[#1E5E91] no-underline ${TRANSITION_CURVE}`}
            >
                <ArrowLeft size={16} strokeWidth={1.75} />
                Back to Students
            </Link>
        </div>
    )

    const availableCourses = allCourses.filter(c => !enrollments.some(e => e.course_id === c.id))
    const roleLabel = student.role ? student.role.replace(/_/g, ' ') : 'student'
    const formattedJoinedDate = student.created_at
        ? new Date(student.created_at).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric'
          })
        : null

    return (
        <div className="max-w-6xl mx-auto pb-12 space-y-6">
            {/* Edit Modal */}
            {isEditOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-[#0F172A]/45 backdrop-blur-xs" onClick={() => setIsEditOpen(false)} />
                    <div className="relative w-full max-w-2xl bg-[#FFFFFF] border border-slate-200/90 rounded-2xl shadow-[0_24px_54px_-16px_rgba(15,23,42,0.22)] max-h-[90vh] overflow-y-auto">
                        <div className="px-6 py-4 border-b border-slate-200/90 flex justify-between items-center sticky top-0 bg-[#FFFFFF] z-10">
                            <h2 className="text-lg font-semibold text-[#0F172A] tracking-[-0.015em]">Edit student profile</h2>
                            <button
                                type="button"
                                aria-label="Close edit profile dialog"
                                onClick={() => setIsEditOpen(false)}
                                className={`w-8 h-8 rounded-lg bg-[#F8FAFC] border border-slate-200/90 text-[#475569] flex items-center justify-center hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer ${TRANSITION_CURVE}`}
                            >
                                <X size={16} strokeWidth={1.75} />
                            </button>
                        </div>
                        <div className="p-6">
                            <ProfileForm
                                initialData={student}
                                onSubmit={handleUpdateProfile}
                                isEditing={true}
                                onCancel={() => setIsEditOpen(false)}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Fee Structure Modal */}
            <FeeStructureModal
                isOpen={isFeeModalOpen}
                onClose={() => setIsFeeModalOpen(false)}
                onConfirm={handleConfirmEnrollment}
                studentName={student?.full_name || 'Student'}
                courseName={allCourses.find(c => c.id === pendingEnrollment?.courseId)?.course_name || ''}
                defaultBaseFee={0}
            />

            {/* Batch Transfer Modal */}
            {isChangeBatchOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-[#0F172A]/45 backdrop-blur-xs" onClick={() => setIsChangeBatchOpen(false)} />
                    <div className="relative w-full max-w-md bg-[#FFFFFF] border border-slate-200/90 rounded-2xl shadow-[0_24px_54px_-16px_rgba(15,23,42,0.22)] p-6">
                        <h3 className="font-semibold text-lg mb-1.5 text-[#0F172A] tracking-[-0.015em]">Switch class batch</h3>
                        <p className="text-sm text-[#475569] mb-4">Select a new batch for this course. Existing progress is preserved.</p>

                        <div className="relative mb-5">
                            <select
                                className={`w-full h-11 pl-3.5 pr-10 appearance-none border border-slate-200 rounded-xl bg-[#F8FAFC] focus:bg-[#FFFFFF] text-sm font-medium text-[#0F172A] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 outline-none cursor-pointer ${TRANSITION_CURVE}`}
                                value={selectedTransferClassId}
                                onChange={e => setSelectedTransferClassId(e.target.value)}
                            >
                                <option value="">Select new batch</option>
                                {transferAvailableClasses.map(cls => (
                                    <option key={cls.id} value={cls.id}>{cls.batch_name}</option>
                                ))}
                            </select>
                            <ChevronDown
                                size={16}
                                strokeWidth={1.75}
                                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64748B]"
                            />
                        </div>

                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setIsChangeBatchOpen(false)}
                                className={`h-10 px-4 text-sm text-[#475569] border border-slate-200 font-medium hover:bg-[#F8FAFC] hover:text-[#0F172A] rounded-xl cursor-pointer ${TRANSITION_CURVE}`}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleBatchTransfer}
                                disabled={!selectedTransferClassId}
                                className={`h-10 px-4 text-sm font-medium rounded-xl cursor-pointer disabled:cursor-not-allowed border ${
                                    selectedTransferClassId
                                        ? 'bg-[#0F172A] hover:bg-[#2572AB] text-white border-transparent'
                                        : 'bg-slate-100 text-slate-400 border-slate-200'
                                } ${TRANSITION_CURVE}`}
                            >
                                Confirm switch
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Breadcrumb Navigation */}
            <div>
                <Link
                    to={`${adminBase}/students`}
                    className={`inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#0F172A] no-underline ${TRANSITION_CURVE}`}
                >
                    <ArrowLeft size={16} strokeWidth={1.75} />
                    <span>Back to Students</span>
                </Link>
            </div>

            {/* Identity Header Card */}
            <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-start sm:items-center gap-4 min-w-0">
                        <div className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-2xl bg-[#F4F8FD] border border-[#2572AB]/20 flex items-center justify-center text-[#2572AB] text-xl font-semibold overflow-hidden">
                            {student.avatar_url ? (
                                <img src={student.avatar_url} alt={student.full_name || 'Student'} className="w-full h-full object-cover" />
                            ) : (
                                student.full_name?.charAt(0).toUpperCase() || 'S'
                            )}
                        </div>

                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <h1 className="text-xl sm:text-2xl font-semibold text-[#0F172A] tracking-[-0.02em] truncate">
                                    {student.full_name || 'Unnamed student'}
                                </h1>
                                <span
                                    className={`text-xs font-medium px-2.5 py-0.5 rounded-md border capitalize ${
                                        student.role === 'teacher'
                                            ? 'bg-emerald-50 text-[#15803D] border-emerald-200'
                                            : 'bg-[#F8FAFC] text-[#475569] border-slate-200'
                                    }`}
                                >
                                    {roleLabel}
                                </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#475569]">
                                <span className="truncate">{student.email}</span>
                                {formattedJoinedDate && (
                                    <span className="text-xs text-[#64748B] tabular-nums">
                                        Joined {formattedJoinedDate}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                        <button
                            type="button"
                            onClick={() => setIsEditOpen(true)}
                            className={`h-10 px-4 bg-[#FFFFFF] border border-slate-200 text-[#0F172A] rounded-xl text-sm font-medium hover:bg-[#F8FAFC] hover:border-slate-300 active:scale-[0.985] inline-flex items-center gap-2 cursor-pointer shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${TRANSITION_CURVE}`}
                        >
                            <Pencil size={16} strokeWidth={1.75} className="text-[#475569]" />
                            <span>Edit profile</span>
                        </button>
                    </div>
                </div>

                {student.temp_password && (
                    <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                        <div className="inline-flex items-center gap-2 text-xs font-medium text-[#B45309]">
                            <KeyRound size={15} strokeWidth={1.75} />
                            <span>Temporary password active</span>
                        </div>
                        <code className="text-sm font-mono font-semibold text-[#0F172A] bg-[#F8FAFC] px-3 py-1 rounded-lg border border-slate-200 select-all">
                            {student.temp_password}
                        </code>
                    </div>
                )}
            </div>

            {/* Main 2-Column Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Enrollments & Personal Details */}
                <div className="lg:col-span-8 space-y-6">
                    {/* Enrolled Classes Card */}
                    <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
                        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                            <h2 className="text-base font-semibold text-[#0F172A]">Enrolled classes</h2>
                            <span className="bg-[#F4F8FD] border border-[#2572AB]/20 text-[#1E5E91] px-2.5 py-0.5 rounded-md text-xs font-medium tabular-nums">
                                {enrollments.length} active
                            </span>
                        </div>

                        <div className="p-5 sm:p-6">
                            {enrollments.length === 0 ? (
                                <div className="py-8 px-4 text-center flex flex-col items-center">
                                    <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-slate-200 text-[#64748B] flex items-center justify-center mb-3">
                                        <BookOpen size={18} strokeWidth={1.75} />
                                    </div>
                                    <p className="text-sm font-medium text-[#0F172A]">No active enrollments</p>
                                    <p className="mt-1 text-xs sm:text-sm text-[#64748B] max-w-sm">
                                        Select a course and batch from the panel on the right to enroll this student.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {enrollments.map((enrollment) => (
                                        <div
                                            key={enrollment.course_id}
                                            className="bg-[#F8FAFC] rounded-xl p-4 border border-slate-200/80"
                                        >
                                            <div className="flex items-start justify-between gap-3 mb-3">
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center bg-[#FFFFFF] border border-slate-200">
                                                        {(() => {
                                                            const Icon = getIcon(enrollment.course.icon)
                                                            return <Icon className="text-[#2572AB]" size={18} />
                                                        })()}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h3 className="text-sm sm:text-base font-semibold text-[#0F172A] truncate">
                                                            {enrollment.course.course_name}
                                                        </h3>
                                                        <p className="text-xs text-[#64748B] tabular-nums">
                                                            Enrolled {new Date(enrollment.enrolled_at).toLocaleDateString()}
                                                        </p>
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => handleUnenroll(enrollment.course_id)}
                                                    aria-label={`Unenroll from ${enrollment.course.course_name}`}
                                                    title="Unenroll"
                                                    className={`w-8 h-8 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-red-50 flex items-center justify-center cursor-pointer ${TRANSITION_CURVE}`}
                                                >
                                                    <X size={16} strokeWidth={1.75} />
                                                </button>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2.5 mb-3">
                                                <span className="text-xs font-medium text-[#475569] bg-[#FFFFFF] border border-slate-200 px-2.5 py-1 rounded-lg tabular-nums">
                                                    Batch {enrollment.class_id ? `#${enrollment.class_id}` : 'N/A'}
                                                </span>
                                                {enrollment.class_id && (
                                                    <button
                                                        type="button"
                                                        onClick={() => openTransferModal(enrollment.course_id, enrollment.class_id!)}
                                                        className={`text-xs font-medium text-[#2572AB] hover:text-[#1E5E91] hover:underline cursor-pointer ${TRANSITION_CURVE}`}
                                                    >
                                                        Switch batch
                                                    </button>
                                                )}
                                            </div>

                                            <div>
                                                <div className="flex justify-between text-xs font-medium text-[#475569] mb-1.5 tabular-nums">
                                                    <span>Course progress</span>
                                                    <span className="text-[#0F172A]">{enrollment.progress || 0}%</span>
                                                </div>
                                                <input
                                                    type="range"
                                                    min="0"
                                                    max="100"
                                                    value={enrollment.progress || 0}
                                                    onChange={(e) => handleUpdateProgress(enrollment.course_id, parseInt(e.target.value))}
                                                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#2572AB]"
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Personal Details Card */}
                    <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
                        <div className="px-5 sm:px-6 py-4 border-b border-slate-100">
                            <h2 className="text-base font-semibold text-[#0F172A]">Personal details</h2>
                        </div>

                        <dl className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:gap-px bg-slate-100">
                            <div className="bg-[#FFFFFF] px-5 sm:px-6 py-4">
                                <dt className="text-xs font-medium text-[#64748B]">Guardian name</dt>
                                <dd className="mt-1 text-sm font-medium text-[#0F172A]">
                                    {student.guardian_name || '—'}
                                </dd>
                            </div>
                            <div className="bg-[#FFFFFF] px-5 sm:px-6 py-4">
                                <dt className="text-xs font-medium text-[#64748B]">Date of birth</dt>
                                <dd className="mt-1 text-sm font-medium text-[#0F172A] tabular-nums">
                                    {student.dob || '—'}
                                </dd>
                            </div>
                            <div className="bg-[#FFFFFF] px-5 sm:px-6 py-4">
                                <dt className="text-xs font-medium text-[#64748B]">Phone number</dt>
                                <dd className="mt-1 text-sm font-medium text-[#0F172A] tabular-nums">
                                    {student.phone || '—'}
                                </dd>
                            </div>
                            <div className="bg-[#FFFFFF] px-5 sm:px-6 py-4">
                                <dt className="text-xs font-medium text-[#64748B]">Pincode</dt>
                                <dd className="mt-1 text-sm font-medium text-[#0F172A] tabular-nums">
                                    {student.pincode || '—'}
                                </dd>
                            </div>
                            <div className="bg-[#FFFFFF] px-5 sm:px-6 py-4 sm:col-span-2">
                                <dt className="text-xs font-medium text-[#64748B]">Address</dt>
                                <dd className="mt-1 text-sm font-medium text-[#0F172A]">
                                    {student.address || '—'}
                                </dd>
                            </div>
                            {student.enrollment_center && (
                                <div className="bg-[#FFFFFF] px-5 sm:px-6 py-4 sm:col-span-2">
                                    <dt className="text-xs font-medium text-[#64748B]">Enrollment center</dt>
                                    <dd className="mt-1.5">
                                        <span className="inline-block text-xs font-medium text-[#1E5E91] bg-[#F4F8FD] border border-[#2572AB]/20 px-2.5 py-1 rounded-lg">
                                            {student.enrollment_center}
                                        </span>
                                    </dd>
                                </div>
                            )}
                        </dl>
                    </div>
                </div>

                {/* Right Column: Enrollment & Account Actions */}
                <div className="lg:col-span-4 space-y-6">
                    {/* Enroll in Class Card */}
                    <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-visible">
                        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 rounded-t-2xl">
                            <h2 className="text-base font-semibold text-[#0F172A]">Enroll in class</h2>
                        </div>

                        <div className="p-5 sm:p-6 space-y-4">
                            <div>
                                <label className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
                                    Select course
                                </label>
                                <div className="relative" ref={dropdownRef}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsBatchDropdownOpen(false)
                                            setIsCourseDropdownOpen(!isCourseDropdownOpen)
                                        }}
                                        className={`w-full h-11 px-3.5 rounded-xl border bg-[#F8FAFC] hover:bg-[#FFFFFF] flex items-center justify-between gap-2 text-left text-sm cursor-pointer ${
                                            isCourseDropdownOpen
                                                ? 'border-[#2572AB] bg-[#FFFFFF] ring-2 ring-[#2572AB]/15'
                                                : 'border-slate-200'
                                        } ${TRANSITION_CURVE}`}
                                    >
                                        <span className={`truncate ${!selectedCourseId ? 'text-[#64748B]' : 'font-medium text-[#0F172A]'}`}>
                                            {selectedCourseId
                                                ? allCourses.find(c => c.id === Number(selectedCourseId))?.course_name
                                                : 'Choose a course'}
                                        </span>
                                        {isCourseDropdownOpen ? (
                                            <ChevronUp size={16} strokeWidth={1.75} className="shrink-0 text-[#64748B]" />
                                        ) : (
                                            <ChevronDown size={16} strokeWidth={1.75} className="shrink-0 text-[#64748B]" />
                                        )}
                                    </button>

                                    {isCourseDropdownOpen && (
                                        <div className="absolute z-30 mt-2 w-full bg-[#FFFFFF] rounded-xl shadow-[0_12px_32px_-8px_rgba(15,23,42,0.16)] border border-slate-200 overflow-hidden">
                                            <div className="p-2 border-b border-slate-100">
                                                <div className="flex items-center gap-2 px-3 py-2 bg-[#F8FAFC] rounded-lg border border-slate-200/80">
                                                    <Search size={14} strokeWidth={1.75} className="text-[#64748B]" />
                                                    <input
                                                        type="text"
                                                        placeholder="Search course"
                                                        className="bg-transparent border-none outline-none text-sm w-full text-[#0F172A] placeholder:text-[#64748B]"
                                                        value={courseSearchTerm}
                                                        onChange={(e) => {
                                                            setCourseSearchTerm(e.target.value)
                                                            setHighlightedIndex(0)
                                                        }}
                                                        onKeyDown={(e) => {
                                                            const filtered = availableCourses.filter(c =>
                                                                c.course_name.toLowerCase().includes(courseSearchTerm.toLowerCase())
                                                            )
                                                            if (e.key === 'ArrowDown') {
                                                                e.preventDefault()
                                                                setHighlightedIndex(prev => Math.min(prev + 1, filtered.length - 1))
                                                            } else if (e.key === 'ArrowUp') {
                                                                e.preventDefault()
                                                                setHighlightedIndex(prev => Math.max(prev - 1, 0))
                                                            } else if (e.key === 'Enter') {
                                                                e.preventDefault()
                                                                if (filtered[highlightedIndex]) {
                                                                    setSelectedCourseId(filtered[highlightedIndex].id.toString())
                                                                    setIsCourseDropdownOpen(false)
                                                                    setCourseSearchTerm('')
                                                                }
                                                            } else if (e.key === 'Escape') {
                                                                setIsCourseDropdownOpen(false)
                                                            }
                                                        }}
                                                        autoFocus
                                                        onClick={(e) => e.stopPropagation()}
                                                    />
                                                </div>
                                            </div>
                                            <div ref={dropdownListRef} className="max-h-60 overflow-y-auto scroll-smooth">
                                                {availableCourses.filter(c =>
                                                    c.course_name.toLowerCase().includes(courseSearchTerm.toLowerCase())
                                                ).length === 0 ? (
                                                    <div className="p-4 text-center text-sm text-[#64748B]">No courses found</div>
                                                ) : (
                                                    availableCourses
                                                        .filter(c => c.course_name.toLowerCase().includes(courseSearchTerm.toLowerCase()))
                                                        .map((course, index) => (
                                                            <div
                                                                key={course.id}
                                                                onClick={() => {
                                                                    setSelectedCourseId(course.id.toString())
                                                                    setIsCourseDropdownOpen(false)
                                                                    setCourseSearchTerm('')
                                                                }}
                                                                className={`px-3.5 py-2.5 cursor-pointer text-sm flex items-center justify-between gap-2 ${
                                                                    index === highlightedIndex
                                                                        ? 'bg-[#F4F8FD] text-[#1E5E91] font-medium'
                                                                        : 'hover:bg-[#F8FAFC] text-[#0F172A]'
                                                                } ${TRANSITION_CURVE}`}
                                                            >
                                                                <span className="truncate">{course.course_name}</span>
                                                                {Number(selectedCourseId) === course.id && (
                                                                    <Check size={15} strokeWidth={2} className="shrink-0 text-[#2572AB]" />
                                                                )}
                                                            </div>
                                                        ))
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {selectedCourseId && (
                                <div>
                                    <label className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
                                        Select batch
                                    </label>

                                    {loadingClasses ? (
                                        <div className="h-11 px-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] flex items-center gap-2 text-sm text-[#64748B]">
                                            <Loader2 size={15} strokeWidth={1.75} className="animate-spin text-[#2572AB]" />
                                            <span>Loading batches</span>
                                        </div>
                                    ) : availableClasses.length === 0 ? (
                                        <div className="rounded-xl border border-slate-200/90 bg-[#F8FAFC] p-3.5 space-y-2.5">
                                            <div>
                                                <p className="text-xs font-medium text-[#0F172A]">
                                                    No batches available for this course
                                                </p>
                                                <p className="text-xs text-[#64748B] mt-0.5">
                                                    Create a batch first before assigning fees
                                                </p>
                                            </div>
                                            <Link
                                                to={`${adminBase}/courses/${selectedCourseId}/classes`}
                                                className={`h-9 px-3 rounded-lg bg-[#FFFFFF] border border-slate-200 hover:border-[#2572AB]/50 text-xs font-medium text-[#0F172A] hover:text-[#1E5E91] inline-flex items-center gap-1.5 no-underline ${TRANSITION_CURVE}`}
                                            >
                                                <Plus size={14} strokeWidth={1.75} />
                                                <span>Create batch</span>
                                            </Link>
                                        </div>
                                    ) : (
                                        <div className="relative" ref={batchDropdownRef}>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setIsCourseDropdownOpen(false)
                                                    setIsBatchDropdownOpen(!isBatchDropdownOpen)
                                                }}
                                                className={`w-full h-11 px-3.5 rounded-xl border bg-[#F8FAFC] hover:bg-[#FFFFFF] flex items-center justify-between gap-2 text-left text-sm cursor-pointer ${
                                                    isBatchDropdownOpen
                                                        ? 'border-[#2572AB] bg-[#FFFFFF] ring-2 ring-[#2572AB]/15'
                                                        : 'border-slate-200'
                                                } ${TRANSITION_CURVE}`}
                                            >
                                                <span className={`truncate ${!selectedClassId ? 'text-[#64748B]' : 'font-medium text-[#0F172A]'}`}>
                                                    {selectedClassId
                                                        ? availableClasses.find(c => String(c.id) === selectedClassId)?.batch_name
                                                        : 'Choose a batch'}
                                                </span>
                                                {isBatchDropdownOpen ? (
                                                    <ChevronUp size={16} strokeWidth={1.75} className="shrink-0 text-[#64748B]" />
                                                ) : (
                                                    <ChevronDown size={16} strokeWidth={1.75} className="shrink-0 text-[#64748B]" />
                                                )}
                                            </button>

                                            {isBatchDropdownOpen && (
                                                <div className="absolute z-30 mt-2 w-full bg-[#FFFFFF] rounded-xl shadow-[0_12px_32px_-8px_rgba(15,23,42,0.16)] border border-slate-200 overflow-hidden max-h-60 overflow-y-auto">
                                                    {availableClasses.map((cls) => {
                                                        const isFull = cls.enrolled_count >= cls.capacity
                                                        const isSelected = String(cls.id) === selectedClassId
                                                        return (
                                                            <button
                                                                key={cls.id}
                                                                type="button"
                                                                disabled={isFull}
                                                                onClick={() => {
                                                                    setSelectedClassId(String(cls.id))
                                                                    setIsBatchDropdownOpen(false)
                                                                }}
                                                                className={`w-full px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                                                                    isSelected
                                                                        ? 'bg-[#F4F8FD] text-[#1E5E91] font-medium'
                                                                        : 'hover:bg-[#F8FAFC] text-[#0F172A]'
                                                                } ${TRANSITION_CURVE}`}
                                                            >
                                                                <span className="truncate">{cls.batch_name}</span>
                                                                <span
                                                                    className={`text-xs font-medium tabular-nums shrink-0 px-2 py-0.5 rounded ${
                                                                        isFull
                                                                            ? 'bg-red-50 text-[#DC2626]'
                                                                            : 'bg-slate-100 text-[#475569]'
                                                                    }`}
                                                                >
                                                                    {isFull ? 'Full' : `${cls.enrolled_count}/${cls.capacity}`}
                                                                </span>
                                                            </button>
                                                        )
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={onEnrollClick}
                                disabled={!selectedCourseId || !selectedClassId}
                                className={`w-full h-11 px-4 rounded-xl text-sm font-medium border inline-flex items-center justify-center cursor-pointer disabled:cursor-not-allowed ${
                                    selectedCourseId && selectedClassId
                                        ? 'bg-[#0F172A] hover:bg-[#2572AB] active:scale-[0.985] text-white border-transparent shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.08)]'
                                        : 'bg-slate-100 text-slate-400 border-slate-200 shadow-none'
                                } ${TRANSITION_CURVE}`}
                            >
                                Enroll & set fees
                            </button>
                        </div>
                    </div>

                    {/* Account Actions Card */}
                    <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
                        <div className="px-5 sm:px-6 py-4 border-b border-slate-100">
                            <h2 className="text-base font-semibold text-[#0F172A]">Account actions</h2>
                        </div>

                        <div className="p-3 sm:p-4 space-y-1.5">
                            <button
                                type="button"
                                onClick={handleResetPassword}
                                disabled={!student.email}
                                className={`w-full p-3 rounded-xl hover:bg-[#F8FAFC] text-left flex items-center justify-between gap-3 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group ${TRANSITION_CURVE}`}
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-9 h-9 shrink-0 rounded-lg bg-[#F8FAFC] border border-slate-200/90 flex items-center justify-center text-[#475569] group-hover:border-slate-300">
                                        <Mail size={16} strokeWidth={1.75} />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-[#0F172A]">Send reset code</p>
                                        <p className="text-xs text-[#64748B] truncate">Email 4-digit OTP to student</p>
                                    </div>
                                </div>
                                <ChevronRight size={16} strokeWidth={1.75} className="shrink-0 text-[#64748B] group-hover:text-[#0F172A]" />
                            </button>

                            {student.role !== 'teacher' && (
                                <button
                                    type="button"
                                    onClick={handleMakeTeacher}
                                    className={`w-full p-3 rounded-xl hover:bg-[#F4F8FD] text-left flex items-center justify-between gap-3 cursor-pointer group ${TRANSITION_CURVE}`}
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-9 h-9 shrink-0 rounded-lg bg-[#F4F8FD] border border-[#2572AB]/20 flex items-center justify-center text-[#2572AB]">
                                            <UserCheck size={16} strokeWidth={1.75} />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium text-[#0F172A]">Promote to teacher</p>
                                            <p className="text-xs text-[#64748B] truncate">Grant faculty portal access</p>
                                        </div>
                                    </div>
                                    <ChevronRight size={16} strokeWidth={1.75} className="shrink-0 text-[#64748B] group-hover:text-[#2572AB]" />
                                </button>
                            )}

                            <div className="pt-2 mt-2 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={handleDeleteUser}
                                    className={`w-full p-3 rounded-xl hover:bg-red-50/80 text-left flex items-center justify-between gap-3 cursor-pointer group ${TRANSITION_CURVE}`}
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-9 h-9 shrink-0 rounded-lg bg-red-50 border border-red-200/80 flex items-center justify-center text-[#DC2626]">
                                            <Trash size={16} strokeWidth={1.75} />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium text-[#DC2626]">Delete account</p>
                                            <p className="text-xs text-[#64748B] truncate">Permanently remove user & data</p>
                                        </div>
                                    </div>
                                    <ChevronRight size={16} strokeWidth={1.75} className="shrink-0 text-red-400 group-hover:text-[#DC2626]" />
                                </button>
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
