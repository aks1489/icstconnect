import { useEffect, useState } from 'react'
import { IconCalendar as Calendar } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'

interface ClassSession {
    id: number
    title: string
    date: string
    content: string
    status: string
    course: {
        title: string
        icon: string
        color: string
    }
}

export default function OfflineClasses() {
    const { user } = useAuth()
    const [classes, setClasses] = useState<ClassSession[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (user) {
            fetchClasses()
        }
    }, [user])

    const fetchClasses = async () => {
        try {
            // 1. Get enrolled course IDs
            const { data: enrollments, error: enrollmentError } = await supabase
                .from('enrollments')
                .select('course_id')
                .eq('student_id', user!.id)

            if (enrollmentError) throw enrollmentError

            const courseIds = enrollments.map(e => e.course_id)

            if (courseIds.length === 0) {
                setLoading(false)
                return
            }

            // 2. Get classes for those courses
            const { data: classesData, error: classesError } = await supabase
                .from('classes')
                .select(`
                    *,
                    course:courses (
                        title,
                        icon,
                        color
                    )
                `)
                .in('course_id', courseIds)
                .order('date', { ascending: false })

            if (classesError) throw classesError

            setClasses(classesData)
        } catch (error) {
            console.error('Error fetching classes:', error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="flex items-center gap-3">
                    <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" aria-label="Loading offline classes" />
                    <div className="h-7 w-44 bg-slate-100 rounded-lg border border-slate-200/70" />
                </div>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="h-48 bg-[#FFFFFF] rounded-2xl border border-slate-200/90 p-6 flex flex-col justify-between">
                            <div className="space-y-3">
                                <div className="h-5 w-24 bg-slate-100 rounded" />
                                <div className="h-6 w-3/4 bg-slate-100 rounded" />
                            </div>
                            <div className="h-4 w-1/2 bg-slate-100 rounded" />
                        </div>
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div>
            <h1 className="text-2xl font-semibold text-[#0F172A] mb-6">Offline Classes</h1>

            {classes.length === 0 ? (
                <div className="bg-[#FFFFFF] p-8 rounded-2xl border border-slate-200/90 shadow-xs text-center text-slate-500 text-sm">
                    No classes scheduled yet.
                </div>
            ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {classes.map((session) => (
                        <div key={session.id} className="bg-[#FFFFFF] rounded-2xl shadow-xs overflow-hidden border border-slate-200/90 hover:border-[#BFDBFE] transition-colors">
                            <div className="p-4 bg-[#F8FAFC] border-b border-slate-200/90">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80">
                                        {session.course.title}
                                    </span>
                                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${session.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                        session.status === 'cancelled' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                                            'bg-[#EFF6FF] text-[#2572AB] border-[#BFDBFE]/80'
                                        }`}>
                                        {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
                                    </span>
                                </div>
                                <h2 className="mt-2.5 text-lg font-semibold text-[#0F172A]">{session.title}</h2>
                                <div className="mt-1 flex items-center text-sm text-slate-600">
                                    <Calendar className="mr-2 text-[#2572AB]" size={16} />
                                    {new Date(session.date).toLocaleDateString()}
                                </div>
                            </div>
                            <div className="p-4">
                                <p className="text-slate-600 text-sm line-clamp-3">
                                    {session.content || 'No content description available.'}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
