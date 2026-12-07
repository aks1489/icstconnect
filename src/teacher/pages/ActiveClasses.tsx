import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { IconUsers as Users, IconUserPlus as UserPlus, IconX as X, IconSearch as Search, IconChevronRight as ChevronRight } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { supabase } from '../../lib/supabase'
import { getIcon } from '../../utils/iconMapper'
import { useToast } from '../../contexts/ToastContext'

export interface Student {
    id: string
    full_name: string
    avatar_url: string
    enrollments: {
        course_id: number
        progress: number
        course: {
            id: number
            course_name: string
            icon: string
            color: string
        }
    }[]
}

export default function ActiveClasses() {
    const { showToast } = useToast()
    const [students, setStudents] = useState<any[]>([])
    const [loading, setLoading] = useState(true)

    // Enrollment Modal State
    const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false)
    const [enrollLoading, setEnrollLoading] = useState(false)
    const [availableStudents, setAvailableStudents] = useState<any[]>([])
    const [courses, setCourses] = useState<any[]>([])
    const [classes, setClasses] = useState<any[]>([])

    // Form Selection State
    const [selectedStudentId, setSelectedStudentId] = useState('')
    const [selectedCourseId, setSelectedCourseId] = useState('')
    const [selectedClassId, setSelectedClassId] = useState('')
    const [studentSearch, setStudentSearch] = useState('')

    useEffect(() => {
        fetchActiveClasses()
    }, [])

    const fetchActiveClasses = async () => {
        try {
            // Fetch students who have enrollments
            const { data: enrollments, error } = await supabase
                .from('enrollments')
                .select(`
                    progress,
                    course:courses (
                        id,
                        course_name,
                        icon,
                        color
                    ),
                    student:profiles!enrollments_student_id_fkey (
                        id,
                        full_name,
                        avatar_url
                    )
                `)
                .order('enrolled_at', { ascending: false })

            if (error) throw error

            const activeStudents = enrollments?.map((e: any) => ({
                id: e.student.id,
                full_name: e.student.full_name,
                avatar_url: e.student.avatar_url,
                enrollment: {
                    course_id: e.course.id,
                    progress: e.progress,
                    course: e.course
                }
            })) || []

            setStudents(activeStudents)

        } catch (error) {
            console.error('Error fetching classes:', error)
        } finally {
            setLoading(false)
        }
    }

    // New: Fetch data needed for enrollment modal
    const fetchEnrollmentData = async () => {
        try {
            const [studentsRes, coursesRes] = await Promise.all([
                supabase.from('profiles').select('id, full_name, email, avatar_url').eq('role', 'student'),
                supabase.from('courses').select('id, course_name')
            ])

            if (studentsRes.error) throw studentsRes.error
            if (coursesRes.error) throw coursesRes.error

            setAvailableStudents(studentsRes.data || [])
            setCourses(coursesRes.data || [])
        } catch (error) {
            console.error('Error fetching enrollment options:', error)
        }
    }

    // New: Fetch classes when course is selected
    useEffect(() => {
        if (selectedCourseId) {
            const fetchClasses = async () => {
                const { data } = await supabase
                    .from('classes')
                    .select('id, batch_name, capacity')
                    .eq('course_id', selectedCourseId)

                // TODO: Check fullness if needed, for now just list
                setClasses(data || [])
            }
            fetchClasses()
        } else {
            setClasses([])
        }
    }, [selectedCourseId])

    const handleEnrollStudent = async () => {
        if (!selectedStudentId || !selectedCourseId || !selectedClassId) {
            showToast('Please select a student, course, and class batch.', 'warning')
            return
        }

        try {
            setEnrollLoading(true)
            const { error } = await supabase.from('enrollments').insert({
                student_id: selectedStudentId,
                course_id: parseInt(selectedCourseId),
                class_id: parseInt(selectedClassId),
                progress: 0
            })

            if (error) {
                if (error.code === '23505') showToast('Student is already enrolled in this course.', 'warning')
                else throw error
            } else {
                showToast('Student enrolled successfully', 'success')
                setIsEnrollModalOpen(false)
                // Refresh list
                fetchActiveClasses()
                // Reset form
                setSelectedStudentId('')
                setSelectedCourseId('')
                setSelectedClassId('')
            }
        } catch (error) {
            console.error('Error enrolling student:', error)
            showToast('Failed to enroll student.', 'error')
        } finally {
            setEnrollLoading(false)
        }
    }

    const filteredStudents = availableStudents.filter(s =>
        s.full_name?.toLowerCase().includes(studentSearch.toLowerCase()) ||
        s.email?.toLowerCase().includes(studentSearch.toLowerCase())
    )

    if (loading) {
        return (
            <div className="p-8 flex flex-col items-center justify-center gap-3 bg-[#FFFFFF] border border-slate-200/90 rounded-2xl">
                <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" aria-label="Loading active classes" />
                <span className="text-xs font-medium text-slate-500">Loading active classes...</span>
            </div>
        )
    }

    return (
        <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-semibold text-[#0F172A]">Active Classes</h1>
                    <p className="text-slate-500 text-sm">Manage student progress and track performance</p>
                </div>
                <button
                    onClick={() => {
                        setIsEnrollModalOpen(true)
                        fetchEnrollmentData()
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-[#2572AB] text-white rounded-xl font-semibold hover:bg-[#1E5E91] transition-colors cursor-pointer"
                >
                    <UserPlus size={20} />
                    <span className="hidden sm:inline">Enroll Student</span>
                </button>
            </div>

            {/* Enrollment Modal */}
            {isEnrollModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setIsEnrollModalOpen(false)}></div>
                    <div className="relative w-full max-w-2xl bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="p-4 border-b border-slate-200/90 flex justify-between items-center bg-[#F8FAFC]">
                            <h2 className="font-semibold text-[#0F172A]">Enroll Student in Class</h2>
                            <button onClick={() => setIsEnrollModalOpen(false)} className="p-2 hover:bg-slate-200/80 rounded-full transition-colors cursor-pointer" aria-label="Close modal">
                                <X size={20} className="text-slate-500" />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto space-y-6">
                            {/* Step 1: Select Student */}
                            <div className="space-y-4">
                                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">1. Select Student</h3>
                                <div className="relative">
                                    <Search className="absolute left-3 top-3 text-slate-400" size={18} />
                                    <input
                                        type="text"
                                        placeholder="Search student by name or email..."
                                        className="w-full pl-10 pr-4 py-2 border border-slate-200/90 rounded-xl focus:ring-2 focus:ring-[#2572AB] outline-none bg-[#FFFFFF] text-[#0F172A]"
                                        value={studentSearch}
                                        onChange={e => setStudentSearch(e.target.value)}
                                    />
                                </div>
                                <div className="max-h-40 overflow-y-auto border border-slate-200/90 rounded-xl bg-[#F8FAFC] divide-y divide-slate-200/70">
                                    {filteredStudents.map(student => (
                                        <div
                                            key={student.id}
                                            onClick={() => setSelectedStudentId(student.id)}
                                            className={`p-3 flex items-center gap-3 cursor-pointer transition-colors ${selectedStudentId === student.id ? 'bg-[#EFF6FF] border-l-4 border-[#2572AB]' : 'hover:bg-[#FFFFFF]'}`}
                                        >
                                            <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-semibold text-slate-700 overflow-hidden">
                                                {student.avatar_url ? <img src={student.avatar_url} alt={student.full_name || 'Student'} className="w-full h-full rounded-full object-cover" /> : student.full_name?.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="text-sm font-semibold text-[#0F172A]">{student.full_name}</p>
                                                <p className="text-xs text-slate-500">{student.email}</p>
                                            </div>
                                            {selectedStudentId === student.id && <ChevronRight size={16} className="ml-auto text-[#2572AB]" />}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Step 2: Course & Class */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">2. Select Course</h3>
                                    <select
                                        className="w-full p-2.5 rounded-xl border border-slate-200/90 focus:ring-2 focus:ring-[#2572AB] outline-none bg-[#FFFFFF] font-medium text-[#0F172A]"
                                        value={selectedCourseId}
                                        onChange={e => setSelectedCourseId(e.target.value)}
                                    >
                                        <option value="">-- Choose Course --</option>
                                        {courses.map(c => (
                                            <option key={c.id} value={c.id}>{c.course_name}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">3. Select Batch</h3>
                                    <select
                                        className="w-full p-2.5 rounded-xl border border-slate-200/90 focus:ring-2 focus:ring-[#2572AB] outline-none bg-[#FFFFFF] font-medium text-[#0F172A]"
                                        value={selectedClassId}
                                        onChange={e => setSelectedClassId(e.target.value)}
                                        disabled={!selectedCourseId}
                                    >
                                        <option value="">-- Choose Class Batch --</option>
                                        {classes.map(cls => (
                                            <option key={cls.id} value={cls.id}>{cls.batch_name} (Cap: {cls.capacity})</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 border-t border-slate-200/90 flex justify-end gap-3 bg-[#F8FAFC]">
                            <button
                                onClick={() => setIsEnrollModalOpen(false)}
                                className="px-4 py-2 text-slate-600 font-semibold hover:text-[#0F172A] transition-colors cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleEnrollStudent}
                                disabled={enrollLoading || !selectedStudentId || !selectedClassId}
                                className="px-6 py-2 bg-[#2572AB] text-white rounded-xl font-semibold hover:bg-[#1E5E91] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                                {enrollLoading ? 'Enrolling...' : 'Confirm Enrollment'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {students.length === 0 ? (
                <div className="text-center py-12 bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-xs">
                    <div className="w-16 h-16 bg-[#EFF6FF] border border-[#BFDBFE]/80 rounded-full flex items-center justify-center mx-auto mb-4 text-[#2572AB]">
                        <Users className="text-2xl" size={32} />
                    </div>
                    <h2 className="text-lg font-semibold text-[#0F172A] mb-2">No active classes</h2>
                    <p className="text-slate-500 text-sm">As students enroll in courses, they will appear here.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {students.map((item: any, index) => (
                        <Link
                            to={`/teacher/classes/${item.id}/${item.enrollment.course_id}`}
                            key={`${item.id}-${item.enrollment.course_id}-${index}`}
                            className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-xs hover:border-[#BFDBFE] hover:shadow-md transition-colors overflow-hidden group"
                        >
                            <div className="h-24 bg-[#F8FAFC] border-b border-slate-200/90 relative p-6">
                                <div className="absolute -bottom-6 left-6 flex items-end">
                                    <div className="w-12 h-12 rounded-xl bg-[#FFFFFF] p-1 shadow-xs border border-slate-200/90">
                                        <div className="w-full h-full rounded-lg bg-[#EFF6FF] flex items-center justify-center overflow-hidden">
                                            {item.avatar_url ? (
                                                <img src={item.avatar_url} alt={item.full_name || 'Student'} className="w-full h-full object-cover" />
                                            ) : (
                                                <span className="text-[#2572AB] font-semibold text-sm">{item.full_name?.charAt(0)}</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="absolute top-4 right-4">
                                    <span className="bg-[#EFF6FF] border border-[#BFDBFE]/80 px-2.5 py-1 rounded-lg text-xs font-semibold text-[#2572AB] flex items-center gap-1">
                                        {(() => {
                                            const Icon = getIcon(item.enrollment.course.icon)
                                            return <Icon size={14} />
                                        })()}
                                        {item.enrollment.course.course_name}
                                    </span>
                                </div>
                            </div>

                            <div className="pt-8 px-6 pb-6">
                                <h2 className="font-semibold text-[#0F172A] group-hover:text-[#2572AB] transition-colors mb-1">{item.full_name}</h2>
                                <p className="text-xs text-slate-500 mb-4">Click to manage progress</p>

                                <div className="space-y-2">
                                    <div className="flex justify-between text-xs font-semibold text-slate-600">
                                        <span>Progress</span>
                                        <span>{item.enrollment.progress || 0}%</span>
                                    </div>
                                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-[#2572AB] rounded-full transition-[width] duration-500"
                                            style={{ width: `${item.enrollment.progress || 0}%` }}
                                        ></div>
                                    </div>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    )
}
