import { useState, useEffect } from 'react'
import { IconX as X, IconCheck as Check } from '@tabler/icons-react'
import { supabase } from '../../lib/supabase'
import { useToast } from '../../contexts/ToastContext'
import CourseSearchSelect from '../admin/CourseSearchSelect'

interface AddEventModalProps {
    isOpen: boolean
    onClose: () => void
    onSuccess: () => void
}

export default function AddEventModal({ isOpen, onClose, onSuccess }: AddEventModalProps) {
    const { showToast } = useToast()
    const [eventType, setEventType] = useState<'holiday' | 'extra_class'>('extra_class')
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [date, setDate] = useState('')
    const [startTime, setStartTime] = useState('10:00')

    // Selection for Extra Class
    const [courses, setCourses] = useState<any[]>([])
    const [selectedCourseId, setSelectedCourseId] = useState('')
    const [classes, setClasses] = useState<any[]>([])
    const [selectedClassId, setSelectedClassId] = useState('')

    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (!isOpen) return
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose()
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isOpen, onClose])

    useEffect(() => {
        if (isOpen && eventType === 'extra_class') {
            fetchCourses()
        }
    }, [isOpen, eventType])

    useEffect(() => {
        if (selectedCourseId) {
            fetchClasses(selectedCourseId)
        } else {
            setClasses([])
        }
    }, [selectedCourseId])

    const fetchCourses = async () => {
        const { data } = await supabase.from('courses').select('id, course_name').order('course_name')
        setCourses(data || [])
    }

    const fetchClasses = async (courseId: string) => {
        const { data } = await supabase.from('classes').select('*').eq('course_id', courseId).order('batch_number')
        setClasses(data || [])
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const eventData: any = {
                title,
                description,
                start_datetime: `${date}T${startTime}:00`,
                end_datetime: `${date}T${startTime}:00`, // Ideally calc end time
                event_type: eventType,
                // created_by removed as strictly not in schema
            }

            if (eventType === 'extra_class') {
                if (!selectedClassId) throw new Error('Please select a batch')
                eventData.class_id = parseInt(selectedClassId)
                eventData.course_id = parseInt(selectedCourseId)
            } else {
                // Holiday is global, but let's just null out class_id
                eventData.class_id = null
                eventData.course_id = null
            }

            const { error } = await supabase.from('calendar_events').insert(eventData)
            if (error) throw error

            showToast('Event added successfully!', 'success')
            onSuccess()
            onClose()
            // Reset form
            setTitle('')
            setDescription('')
            setEventType('extra_class')
        } catch (error: any) {
            console.error('Error adding event:', error)
            showToast(error.message || 'Failed to add event', 'error')
        } finally {
            setLoading(false)
        }
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
                className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200"
                onClick={onClose}
                aria-hidden="true"
            />
            <div
                className="relative w-full max-w-lg bg-[#FFFFFF] border border-slate-200/90 rounded-2xl shadow-[0_24px_56px_-16px_rgba(15,23,42,0.22)] flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200 z-10"
            >
                <div className="p-6 border-b border-slate-200/90 flex justify-between items-center bg-[#F8FAFC] rounded-t-2xl">
                    <h2 className="text-xl font-semibold text-[#0F172A]">Add Calendar Event</h2>
                    <button onClick={onClose} className="p-2 hover:bg-slate-200/70 rounded-full transition-colors cursor-pointer">
                        <X size={20} className="text-[#475569]" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto">
                    {/* Type Selection */}
                    <div className="grid grid-cols-2 gap-4">
                        <button
                            type="button"
                            onClick={() => setEventType('extra_class')}
                            className={`p-4 rounded-xl border-2 font-semibold text-sm transition-colors cursor-pointer ${eventType === 'extra_class'
                                ? 'border-[#2572AB] bg-[#EFF6FF] text-[#2572AB]'
                                : 'border-slate-200/90 bg-[#FFFFFF] text-[#475569] hover:border-[#BFDBFE]'
                                }`}
                        >
                            Extra Class
                        </button>
                        <button
                            type="button"
                            onClick={() => setEventType('holiday')}
                            className={`p-4 rounded-xl border-2 font-semibold text-sm transition-colors cursor-pointer ${eventType === 'holiday'
                                ? 'border-rose-600 bg-rose-50 text-rose-700'
                                : 'border-slate-200/90 bg-[#FFFFFF] text-[#475569] hover:border-rose-200'
                                }`}
                        >
                            Holiday / Event
                        </button>
                    </div>

                    {/* Common Fields */}
                    <div>
                        <label className="block text-sm font-semibold text-[#0F172A] mb-2">Title</label>
                        <input
                            type="text"
                            required
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            placeholder={eventType === 'extra_class' ? "e.g. Extra Doubt Session" : "e.g. Independence Day"}
                            className="w-full p-3 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] placeholder-slate-400 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none font-medium transition-[border-color,box-shadow]"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-[#0F172A] mb-2">Date</label>
                            <input
                                type="date"
                                required
                                value={date}
                                onChange={e => setDate(e.target.value)}
                                className="w-full p-3 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-[border-color,box-shadow]"
                            />
                        </div>
                        {eventType === 'extra_class' && (
                            <div>
                                <label className="block text-sm font-semibold text-[#0F172A] mb-2">Start Time</label>
                                <input
                                    type="time"
                                    required
                                    value={startTime}
                                    onChange={e => setStartTime(e.target.value)}
                                    className="w-full p-3 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-[border-color,box-shadow]"
                                />
                            </div>
                        )}
                    </div>

                    {/* Extra Class Specifics */}
                    {eventType === 'extra_class' && (
                        <div className="space-y-4 pt-4 border-t border-slate-200/90">
                            <h3 className="text-xs font-semibold text-[#475569] uppercase tracking-widest">Target Batch</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <CourseSearchSelect
                                        courses={courses}
                                        value={selectedCourseId}
                                        onChange={(id) => setSelectedCourseId(id)}
                                        label="Course"
                                        placeholder="Select Course"
                                        compact
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[#475569] mb-1">Class Batch</label>
                                    <select
                                        required
                                        value={selectedClassId}
                                        onChange={e => setSelectedClassId(e.target.value)}
                                        disabled={!selectedCourseId}
                                        className="w-full p-2.5 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] focus:border-[#2572AB] outline-none text-sm disabled:opacity-50"
                                    >
                                        <option value="">Select Batch</option>
                                        {classes.map(c => (
                                            <option key={c.id} value={c.id}>{c.batch_name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-semibold text-[#0F172A] mb-2">Description (Optional)</label>
                        <textarea
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                            rows={3}
                            className="w-full p-3 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] placeholder-slate-400 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none text-sm transition-[border-color,box-shadow]"
                        ></textarea>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-4 bg-[#2572AB] hover:bg-[#1E5E91] text-white rounded-xl font-semibold transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                    >
                        {loading ? 'Saving...' : (
                            <>
                                <Check size={20} />
                                Create Event
                            </>
                        )}
                    </button>
                </form>
            </div>
        </div>
    )
}
