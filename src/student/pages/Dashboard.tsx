import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import {
    IconBook as Book,
    IconTrophy as Trophy,
    IconStar as Star,
    IconBookUpload as BookPlus,
    IconChevronRight as ChevronRight,
    IconRefresh as Refresh,
    IconPencil as Pencil,
    IconSchool as GraduationCap
} from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { getIcon } from '../../utils/iconMapper'
import { STUDENT_ACTIONS } from '../../config/navigation'
import UserAvatar from '../../components/common/UserAvatar'
import AvatarPickerModal from '../../components/common/AvatarPickerModal'

interface EnrolledCourse {
    course: {
        id: number
        course_name: string
        icon: string
        color: string
        description: string
    }
    enrolled_at: string
    class?: {
        batch_name: string
        batch_number: number
    }
}

export default function StudentDashboard() {
    const { user, profile } = useAuth()
    const navigate = useNavigate()
    const [courses, setCourses] = useState<EnrolledCourse[]>([])
    const [loading, setLoading] = useState(true)
    const [isAvatarPickerOpen, setIsAvatarPickerOpen] = useState(false)

    useEffect(() => {
        if (user) {
            fetchEnrolledCourses()
        }
    }, [user])

    const fetchEnrolledCourses = async () => {
        try {
            const { data, error } = await supabase
                .from('enrollments')
                .select(`
                    enrolled_at,
                    course:courses (
                        id,
                        course_name,
                        icon,
                        color,
                        description
                    ),
                    class:classes (
                        batch_name,
                        batch_number
                    )
                `)
                .eq('student_id', user!.id)

            if (error) throw error

            setCourses(data as unknown as EnrolledCourse[])
        } catch (error) {
            console.error('Error fetching courses:', error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
                <ThinkingOrb state="connecting" size={32} theme="light" color="#2572AB" aria-label="Loading student dashboard" />
                <p className="text-xs font-medium text-slate-500">Loading your learning workspace</p>
            </div>
        )
    }

    const firstName = profile?.full_name?.split(' ')[0] || 'Student'

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Header / Student Profile Card */}
            <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 shadow-xs border border-slate-200/90">
                <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                    {/* Left: Avatar + Info */}
                    <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-5">
                        {/* Interactive Avatar Spotlight */}
                        <div
                            className="relative group cursor-pointer"
                            onClick={() => setIsAvatarPickerOpen(true)}
                            title="Click to choose or roll a new avatar"
                        >
                            <div className="p-1 rounded-2xl bg-[#F8FAFC] border border-slate-200/90 transition-colors group-hover:border-[#BFDBFE]">
                                <UserAvatar
                                    src={profile?.avatar_url}
                                    name={profile?.full_name}
                                    size="xl"
                                    showStatus
                                    statusColor="bg-emerald-500"
                                    shape="rounded-rect"
                                    editable
                                />
                            </div>
                            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#FFFFFF] text-[#0F172A] text-[10px] font-semibold tracking-tight shadow-xs border border-slate-200/90 whitespace-nowrap flex items-center gap-1">
                                <Refresh size={10} className="text-[#2572AB]" />
                                Roll Avatar
                            </span>
                        </div>

                        {/* Title & Badges */}
                        <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80">
                                    <GraduationCap size={13} />
                                    ICST Student
                                </span>
                                {profile?.enrollment_center && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F8FAFC] text-slate-700 border border-slate-200/90">
                                        Center: {profile.enrollment_center}
                                    </span>
                                )}
                            </div>

                            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
                                Welcome Back, {firstName}
                            </h1>
                            <p className="text-slate-600 text-xs sm:text-sm max-w-xl leading-relaxed">
                                You have {courses.length} active {courses.length === 1 ? 'course' : 'courses'}. Track your classes, practice for online assessments, and download your certifications.
                            </p>

                            {/* Quick Avatar Actions */}
                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setIsAvatarPickerOpen(true)}
                                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#2572AB] hover:bg-[#1E5E91] text-white font-semibold text-xs transition-colors cursor-pointer min-h-[40px]"
                                >
                                    <Refresh size={14} />
                                    Change Avatar
                                </button>
                                <button
                                    type="button"
                                    onClick={() => navigate('/student/complete-profile')}
                                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 text-[#0F172A] font-semibold text-xs border border-slate-200/90 transition-colors cursor-pointer min-h-[40px]"
                                >
                                    <Pencil size={13} className="text-slate-600" />
                                    Edit Profile
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Right: Quick ID Card Widget */}
                    <div className="hidden lg:flex flex-col items-end justify-center p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200/90 min-w-[210px]">
                        <span className="text-[10px] uppercase font-semibold text-slate-500 tracking-wider">Student Status</span>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            <span className="text-sm font-semibold text-[#0F172A]">Active Enrollment</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">
                            {profile?.email || user?.email}
                        </p>
                    </div>
                </div>
            </div>

            {/* Quick Stats / Overview (3-Column compact on Mobile) */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4 md:gap-6">
                <div className="bg-[#FFFFFF] p-3 sm:p-5 md:p-6 rounded-2xl shadow-xs border border-slate-200/90 flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-left gap-2 sm:gap-4">
                    <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]/80 flex items-center justify-center flex-shrink-0">
                        <Book className="text-[#2572AB]" size={20} />
                    </div>
                    <div>
                        <h2 className="text-lg sm:text-2xl font-semibold text-[#0F172A] leading-tight">{courses.length}</h2>
                        <p className="text-[10px] sm:text-xs font-semibold text-slate-500 mt-0.5">Enrolled</p>
                    </div>
                </div>

                <div className="bg-[#FFFFFF] p-3 sm:p-5 md:p-6 rounded-2xl shadow-xs border border-slate-200/90 flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-left gap-2 sm:gap-4">
                    <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]/80 flex items-center justify-center flex-shrink-0">
                        <Trophy className="text-[#2572AB]" size={20} />
                    </div>
                    <div>
                        <h2 className="text-lg sm:text-2xl font-semibold text-[#0F172A] leading-tight">0</h2>
                        <p className="text-[10px] sm:text-xs font-semibold text-slate-500 mt-0.5">Tests</p>
                    </div>
                </div>

                <div className="bg-[#FFFFFF] p-3 sm:p-5 md:p-6 rounded-2xl shadow-xs border border-slate-200/90 flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-left gap-2 sm:gap-4">
                    <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]/80 flex items-center justify-center flex-shrink-0">
                        <Star className="text-[#2572AB]" size={20} />
                    </div>
                    <div>
                        <h2 className="text-lg sm:text-2xl font-semibold text-[#0F172A] leading-tight">0%</h2>
                        <p className="text-[10px] sm:text-xs font-semibold text-slate-500 mt-0.5">Avg Score</p>
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Courses Section (Left 2/3) */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-[#0F172A]">Your Courses</h2>
                        <button
                            onClick={() => navigate('/courses')}
                            className="text-xs font-semibold text-[#2572AB] hover:text-[#1E5E91] transition-colors cursor-pointer"
                        >
                            Browse All Courses →
                        </button>
                    </div>

                    <div className="grid gap-4">
                        {courses.length === 0 ? (
                            <div className="bg-[#FFFFFF] p-8 rounded-2xl border-2 border-dashed border-slate-200 text-center">
                                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#EFF6FF] border border-[#BFDBFE]/80 mb-4 text-[#2572AB]">
                                    <BookPlus size={32} />
                                </div>
                                <h3 className="text-base font-semibold text-[#0F172A]">No courses yet</h3>
                                <p className="text-slate-500 text-xs mt-1 mb-4">Start your learning journey today by browsing our accredited syllabus.</p>
                                <button
                                    onClick={() => navigate('/courses')}
                                    className="px-6 py-2.5 bg-[#2572AB] hover:bg-[#1E5E91] text-white rounded-xl font-semibold text-xs transition-colors cursor-pointer"
                                >
                                    Explore Courses
                                </button>
                            </div>
                        ) : (
                            courses.map((item) => {
                                const IconComponent = getIcon(item.course.icon)
                                return (
                                    <div
                                        key={item.course.id}
                                        className="bg-[#FFFFFF] p-5 rounded-2xl shadow-xs border border-slate-200/90 hover:border-[#BFDBFE] transition-colors group flex gap-5 items-center"
                                    >
                                        <div className="w-14 h-14 rounded-xl flex-shrink-0 flex items-center justify-center bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#2572AB]">
                                            <IconComponent size={28} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <h3 className="text-base font-semibold text-[#0F172A] truncate group-hover:text-[#2572AB] transition-colors">
                                                    {item.course.course_name}
                                                </h3>
                                                {item.class && (
                                                    <span className="bg-[#EFF6FF] text-[#2572AB] text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wide border border-[#BFDBFE]/80">
                                                        {item.class.batch_name}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-slate-500 line-clamp-1 mb-2">
                                                {item.course.description}
                                            </p>
                                            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                                <div className="bg-[#2572AB] h-full rounded-full" style={{ width: '0%' }}></div>
                                            </div>
                                        </div>
                                        <button
                                            className="flex-shrink-0 w-9 h-9 rounded-full border border-slate-200/90 flex items-center justify-center hover:bg-[#EFF6FF] text-slate-400 hover:text-[#2572AB] transition-colors cursor-pointer"
                                            aria-label={`View ${item.course.course_name}`}
                                        >
                                            <ChevronRight size={18} />
                                        </button>
                                    </div>
                                )
                            })
                        )}
                    </div>
                </div>

                {/* Sidebar Widget (Right 1/3) */}
                <div className="space-y-6">
                    {/* Quick Navigation Widget */}
                    <div className="bg-[#FFFFFF] p-6 rounded-2xl shadow-xs border border-slate-200/90">
                        <h2 className="text-base font-semibold text-[#0F172A] mb-4">Quick Actions</h2>
                        <div className="space-y-2">
                            {STUDENT_ACTIONS.filter(a => a.path !== '/student/dashboard').map((action, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => navigate(action.path)}
                                    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-[#F8FAFC] transition-colors group text-left cursor-pointer"
                                >
                                    <div className="w-9 h-9 rounded-full bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#2572AB] flex items-center justify-center flex-shrink-0">
                                        <action.icon size={18} />
                                    </div>
                                    <span className="font-semibold text-xs text-[#0F172A] group-hover:text-[#2572AB] transition-colors">
                                        {action.label}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Avatar Studio Modal */}
            <AvatarPickerModal
                isOpen={isAvatarPickerOpen}
                onClose={() => setIsAvatarPickerOpen(false)}
                currentAvatarUrl={profile?.avatar_url}
                userName={profile?.full_name}
            />
        </div>
    )
}
