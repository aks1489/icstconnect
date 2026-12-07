import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { IconArrowLeft as ArrowLeft, IconCheck as Check, IconBookOff as BookX } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { supabase } from '../../lib/supabase'
import { getIcon } from '../../utils/iconMapper'
import { useToast } from '../../contexts/ToastContext'

interface Topic {
    id: number
    title: string
    description: string
    order_index: number
    is_cleared: boolean // Derived state
}

interface Course {
    id: number
    course_name: string
    color: string
    icon: string
}

export default function ManageClass() {
    const { courseId } = useParams()
    const { showToast } = useToast()
    const [course, setCourse] = useState<Course | null>(null)
    const [topics, setTopics] = useState<Topic[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (courseId) {
            fetchCourseDetails()
        }
    }, [courseId])

    const fetchCourseDetails = async () => {
        try {
            // 1. Fetch Course Info
            const { data: courseData, error: courseError } = await supabase
                .from('courses')
                .select('id, course_name, color, icon')
                .eq('id', courseId)
                .single()

            if (courseError) throw courseError
            setCourse(courseData)

            // 2. Fetch Topics
            const { data: topicsData, error: topicsError } = await supabase
                .from('topics')
                .select('*')
                .eq('course_id', courseId)
                .order('order_index')

            if (topicsError) throw topicsError

            // 3. Fetch Cleared Status (This would check the offline_course_progress table)
            const { data: progressData, error: progressError } = await supabase
                .from('offline_course_progress')
                .select('topic_id, is_completed')
                .eq('course_id', courseId)

            if (progressError && progressError.code !== 'PGRST116') {
                console.error('Error fetching progress', progressError) // Suppress single not found
            }

            const completedTopicIds = new Set(progressData?.filter(p => p.is_completed).map(p => p.topic_id) || [])

            const mergedTopics = topicsData.map(topic => ({
                ...topic,
                is_cleared: completedTopicIds.has(topic.id)
            }))

            setTopics(mergedTopics)
        } catch (error) {
            console.error('Error loading class details:', error)
        } finally {
            setLoading(false)
        }
    }

    const toggleTopicCompletion = async (topicId: number, currentStatus: boolean) => {
        try {
            const newStatus = !currentStatus

            // Optimistic Update
            setTopics(topics.map(t => t.id === topicId ? { ...t, is_cleared: newStatus } : t))

            // Update DB
            const { error } = await supabase
                .from('offline_course_progress')
                .upsert({
                    course_id: parseInt(courseId!),
                    topic_id: topicId,
                    is_completed: newStatus,
                    completed_at: newStatus ? new Date().toISOString() : null,
                    updated_by: (await supabase.auth.getUser()).data.user?.id
                }, { onConflict: 'course_id, topic_id' })

            if (error) throw error

            // TODO: Trigger a function to update all student enrollments? 
            // For now, we assume the student dashboard calculates progress simply by COUNTing cleared topics in this table vs total topics

        } catch (error) {
            console.error('Error updating topic:', error)
            showToast('Failed to update topic status', 'error')
            // Revert
            setTopics(topics.map(t => t.id === topicId ? { ...t, is_cleared: currentStatus } : t))
        }
    }

    if (loading) {
        return (
            <div className="p-8 flex flex-col items-center justify-center gap-3 text-slate-500">
                <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" aria-label="Loading class details" />
                <span className="text-xs font-medium">Loading class details...</span>
            </div>
        )
    }
    if (!course) return <div className="p-8 text-center text-slate-500">Course not found</div>

    return (
        <div className="max-w-4xl mx-auto">
            <div className="mb-8">
                <Link to="/teacher/active-classes" className="text-slate-500 hover:text-[#0F172A] flex items-center gap-2 mb-4 transition-colors text-sm font-medium">
                    <ArrowLeft size={16} />
                    Back to Classes
                </Link>
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#2572AB]">
                        {(() => {
                            const Icon = getIcon(course.icon)
                            return <Icon size={24} />
                        })()}
                    </div>
                    <div>
                        <h1 className="text-2xl font-semibold text-[#0F172A]">{course.course_name}</h1>
                        <p className="text-slate-500 text-sm">Manage Syllabus &amp; Progress</p>
                    </div>
                </div>
            </div>

            <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="p-6 border-b border-slate-200/90 bg-[#F8FAFC] flex items-center justify-between">
                    <h2 className="font-semibold text-[#0F172A]">Course Syllabus</h2>
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        {topics.filter(t => t.is_cleared).length} / {topics.length} Cleared
                    </span>
                </div>

                <div className="divide-y divide-slate-100">
                    {topics.length === 0 ? (
                        <div className="p-8 text-center text-slate-400">
                            <BookX className="mx-auto text-4xl mb-2 opacity-50" size={40} />
                            <p>No topics found for this course.</p>
                        </div>
                    ) : (
                        topics.map((topic, index) => (
                            <div key={topic.id} className={`p-4 flex items-start gap-4 hover:bg-[#F8FAFC] transition-colors ${topic.is_cleared ? 'bg-emerald-50/40' : ''}`}>
                                <div className="pt-1">
                                    <button
                                        onClick={() => toggleTopicCompletion(topic.id, topic.is_cleared)}
                                        className={`
                                            w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors cursor-pointer
                                            ${topic.is_cleared
                                                ? 'bg-emerald-500 border-emerald-500 text-white'
                                                : 'border-slate-300 text-transparent hover:border-emerald-400'
                                            }
                                        `}
                                        aria-label={`Toggle ${topic.title}`}
                                    >
                                        <Check className="text-sm font-semibold" size={14} />
                                    </button>
                                </div>
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xs font-semibold text-slate-400 uppercase">Topic {index + 1}</span>
                                        {topic.is_cleared && (
                                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 uppercase">Cleared</span>
                                        )}
                                    </div>
                                    <h3 className={`font-semibold ${topic.is_cleared ? 'text-slate-600' : 'text-[#0F172A]'}`}>
                                        {topic.title}
                                    </h3>
                                    {topic.description && (
                                        <p className="text-sm text-slate-500 mt-1">{topic.description}</p>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    )
}
