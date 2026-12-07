import { useState, useEffect } from 'react'
import {
    format,
    startOfWeek,
    endOfWeek,
    addWeeks,
    subWeeks,
    parseISO,
    eachDayOfInterval,
    isToday,
    addDays
} from 'date-fns'
import { IconChevronLeft as ChevronLeft, IconChevronRight as ChevronRight, IconPlus as Plus, IconClock as Clock } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import AddEventModal from './AddEventModal'
import EventDetailsModal from './EventDetailsModal'
import ConfirmDialog from '../ui/ConfirmDialog'

interface CalendarEvent {
    id: string
    title: string // Course Name or Event Title
    start_time?: string // HH:mm:ss for recurring
    duration_minutes: number
    type: 'class' | 'extra_class' | 'holiday' | 'event'
    date?: string // ISO date for one-off events
    color?: string
    description?: string
    course_id?: number
    teacher_name?: string
}

interface ClassSchedule {
    id: number
    day_of_week: string
    start_time: string
    duration_minutes: number
    course: {
        id: number
        course_name: string
        color?: string
    }
}

export default function GlobalCalendar() {
    const { user, isAdmin, isTeacher } = useAuth()
    const { showToast } = useToast()
    const [currentWeekStart, setCurrentWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 })) // Start Monday
    const [events, setEvents] = useState<CalendarEvent[]>([])
    const [loading, setLoading] = useState(true)
    const [isAddEventOpen, setIsAddEventOpen] = useState(false)
    const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)
    const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false)

    // Role helpers
    const role = isAdmin ? 'admin' : isTeacher ? 'teacher' : 'student'

    useEffect(() => {
        if (user) fetchCalendarData()
    }, [user, currentWeekStart, role])

    const fetchCalendarData = async () => {
        setLoading(true)
        try {
            const weekStart = currentWeekStart
            const weekEnd = endOfWeek(currentWeekStart, { weekStartsOn: 1 }) // Monday start
            const weekStartISO = weekStart.toISOString()
            const weekEndISO = weekEnd.toISOString()

            // 1. Fetch One-off Events (Holidays, Extras)
            let eventQuery = supabase
                .from('calendar_events')
                .select(`
                    *,
                    course:courses(course_name, color)
                `)
                .gte('start_datetime', weekStartISO)
                .lte('end_datetime', weekEndISO)

            // 2. Fetch Recurring Schedules
            // Logic differs by role
            let scheduleQuery = supabase
                .from('class_schedules')
                .select(`
                    *,
                    course:courses(id, course_name)
                `)
                .not('class_id', 'is', null) // Hide orphan schedules

            // Role Filtering
            if (role === 'student' && user) {
                // Students: Only enrolled Batches (Classes)
                const { data: enrollments } = await supabase
                    .from('enrollments')
                    .select('class_id') // Fetch Class IDs (Batches)
                    .eq('student_id', user.id)
                    .eq('status', 'active')

                const classIds = enrollments?.map(e => e.class_id).filter(id => id !== null) || []

                // Filter the queries
                if (classIds.length > 0) {
                    // Match events for ANY of the enrolled classes OR Global Holidays (class_id is null)
                    eventQuery = eventQuery.or(`class_id.in.(${classIds.join(',')}),class_id.is.null`)

                    // Match schedules specifically for these batches
                    scheduleQuery = scheduleQuery.in('class_id', classIds)
                } else {
                    // No enrollments: Show only Global events
                    eventQuery = eventQuery.is('class_id', null)
                    scheduleQuery = scheduleQuery.eq('id', -1) // Empty
                }
            } else if (role === 'teacher') {
                // Teachers: Show everything for now, or refine later
            }

            const [eventsRes, schedulesRes] = await Promise.all([
                eventQuery,
                scheduleQuery
            ])

            if (eventsRes.error) throw eventsRes.error
            if (schedulesRes.error) throw schedulesRes.error

            const rawEvents = eventsRes.data || []
            const rawSchedules = schedulesRes.data as ClassSchedule[] || []

            // Merge Logic
            // We need to map 'rawSchedules' to the specific days of the current week
            const mergedEvents: CalendarEvent[] = []

            // Helper to get date for a day name in current week
            const daysMap: { [key: string]: number } = { 'Monday': 1, 'Tuesday': 2, 'Wednesday': 3, 'Thursday': 4, 'Friday': 5, 'Saturday': 6, 'Sunday': 0 }

            rawSchedules.forEach(sched => {
                const targetDayIndex = daysMap[sched.day_of_week]
                if (targetDayIndex !== undefined) {
                    // Find the date in current week that matches this index
                    const targetDate = addDays(weekStart, (targetDayIndex - 1 + 7) % 7) // Adjust for Mon start

                    mergedEvents.push({
                        id: `sched-${sched.id}-${format(targetDate, 'yyyy-MM-dd')}`,
                        title: sched.course.course_name,
                        start_time: sched.start_time,
                        duration_minutes: sched.duration_minutes,
                        type: 'class',
                        date: format(targetDate, 'yyyy-MM-dd'),
                        color: sched.course.color || 'icst',
                        course_id: sched.course.id
                    })
                }
            })

            // Add One-off Events
            rawEvents.forEach((evt: any) => {
                mergedEvents.push({
                    id: `evt-${evt.id}`,
                    title: evt.title,
                    type: evt.event_type,
                    date: format(parseISO(evt.start_datetime), 'yyyy-MM-dd'),
                    start_time: format(parseISO(evt.start_datetime), 'HH:mm:ss'),
                    duration_minutes: 60, // Calc from end_time ideally
                    color: evt.event_type === 'holiday' ? 'rose' : 'amber',
                    description: evt.description
                })
            })

            setEvents(mergedEvents)

        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const nextWeek = () => setCurrentWeekStart(addWeeks(currentWeekStart, 1))
    const prevWeek = () => setCurrentWeekStart(subWeeks(currentWeekStart, 1))
    const resetToday = () => setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }))

    const handleDeleteEvent = () => {
        if (!selectedEvent || !isAdmin) return
        setIsConfirmDeleteOpen(true)
    }

    const executeDeleteEvent = async () => {
        if (!selectedEvent || !isAdmin) return

        const isRecurring = selectedEvent.id.startsWith('sched-')
        const isOneOff = selectedEvent.id.startsWith('evt-')

        setLoading(true)
        setIsConfirmDeleteOpen(false)
        try {
            if (isOneOff) {
                const id = selectedEvent.id.replace('evt-', '')
                const { error } = await supabase
                    .from('calendar_events')
                    .delete()
                    .eq('id', id)

                if (error) throw error
            } else if (isRecurring) {
                const id = selectedEvent.id.split('-')[1] // sched-123-date -> 123
                const { error } = await supabase
                    .from('class_schedules')
                    .delete()
                    .eq('id', id)

                if (error) throw error
            }

            // Close modal and refresh
            setSelectedEvent(null)
            fetchCalendarData()
            showToast('Event deleted successfully', 'success')

        } catch (err) {
            console.error("Error deleting event:", err)
            showToast("Failed to delete event. Please try again.", "error")
        } finally {
            setLoading(false)
        }
    }

    const weekDays = eachDayOfInterval({
        start: currentWeekStart,
        end: endOfWeek(currentWeekStart, { weekStartsOn: 1 })
    })

    return (
        <div className="bg-[#FFFFFF] rounded-3xl shadow-xs border border-slate-200/90 overflow-hidden flex flex-col">
            {/* Header */}
            <div className="p-6 border-b border-slate-200/90 flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-semibold text-[#0F172A]">
                        {format(currentWeekStart, 'MMMM yyyy')}
                    </h2>
                    <p className="text-[#475569] text-sm font-medium">Week of {format(currentWeekStart, 'd')} - {format(endOfWeek(currentWeekStart, { weekStartsOn: 1 }), 'd')}</p>
                </div>

                <div className="flex items-center gap-2">
                    <button onClick={prevWeek} className="p-2 hover:bg-[#F8FAFC] rounded-xl transition-colors text-[#475569] hover:text-[#0F172A] cursor-pointer">
                        <ChevronLeft size={20} />
                    </button>
                    <button onClick={resetToday} className="px-4 py-2 bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE] rounded-xl font-semibold text-sm hover:bg-[#DBEAFE] transition-colors cursor-pointer">
                        Today
                    </button>
                    <button onClick={nextWeek} className="p-2 hover:bg-[#F8FAFC] rounded-xl transition-colors text-[#475569] hover:text-[#0F172A] cursor-pointer">
                        <ChevronRight size={20} />
                    </button>

                    {isAdmin && (
                        <div className="ml-4 pl-4 border-l border-slate-200/90">
                            <button
                                onClick={() => setIsAddEventOpen(true)}
                                className="flex items-center gap-2 px-4 py-2 bg-[#2572AB] hover:bg-[#1E5E91] text-white rounded-xl font-semibold text-sm transition-colors shadow-sm cursor-pointer"
                            >
                                <Plus size={16} />
                                <span className="hidden md:inline">Add Event</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Week Grid */}
            <div className="grid grid-cols-7 min-h-[500px] divide-x divide-slate-200/80 relative">
                {loading && (
                    <div className="absolute inset-0 bg-[#FFFFFF]/80 z-10 flex items-center justify-center backdrop-blur-xs">
                        <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
                    </div>
                )}

                {weekDays.map((day) => {
                    const dateKey = format(day, 'yyyy-MM-dd')
                    const dayEvents = events.filter(e => e.date === dateKey)
                        .sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''))

                    const isTodayDate = isToday(day)

                    return (
                        <div key={dateKey} className="flex flex-col bg-[#F8FAFC]/50">
                            {/* Day Header */}
                            <div className={`p-4 text-center border-b border-slate-200/80 ${isTodayDate ? 'bg-[#EFF6FF]/70' : ''}`}>
                                <span className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-1">
                                    {format(day, 'EEE')}
                                </span>
                                <div className={`
                                    w-10 h-10 rounded-full flex items-center justify-center mx-auto text-lg font-semibold transition-colors
                                    ${isTodayDate
                                        ? 'bg-[#2572AB] text-white shadow-xs'
                                        : 'text-[#0F172A] bg-[#FFFFFF] shadow-2xs border border-slate-200/90'}
                                `}>
                                    {format(day, 'd')}
                                </div>
                            </div>

                            {/* Events Container */}
                            <div className="flex-1 p-2 space-y-2 overflow-y-auto">
                                {dayEvents.map((event) => (
                                    <div
                                        key={event.id}
                                        onClick={() => setSelectedEvent(event)}
                                        className={`
                                            p-3 rounded-2xl border mb-2 cursor-pointer transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md animate-in fade-in duration-150
                                            ${event.type === 'holiday'
                                                ? 'bg-rose-50 border-rose-200'
                                                : event.type === 'extra_class'
                                                    ? 'bg-amber-50 border-amber-200'
                                                    : 'bg-[#FFFFFF] border-slate-200/90 hover:border-[#BFDBFE]'
                                            }
                                        `}
                                    >
                                        {/* Status Dot */}
                                        <div className="flex items-start justify-between mb-2">
                                            <span className={`
                                                px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide
                                                ${event.type === 'holiday' ? 'bg-rose-100 text-rose-700'
                                                    : event.type === 'extra_class' ? 'bg-amber-100 text-amber-700'
                                                        : 'bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]'}
                                            `}>
                                                {event.type.replace('_', ' ')}
                                            </span>
                                        </div>

                                        <h4 className="font-semibold text-[#0F172A] text-sm leading-tight mb-1">
                                            {event.title}
                                        </h4>

                                        {event.type !== 'holiday' && (
                                            <div className="flex items-center gap-1.5 text-xs text-[#475569] font-medium">
                                                <Clock size={12} className="text-[#2572AB]" />
                                                {event.start_time?.slice(0, 5)}
                                            </div>
                                        )}
                                    </div>
                                ))}

                                {!loading && dayEvents.length === 0 && (
                                    <div className="h-full flex flex-col items-center justify-center text-slate-300 py-8 opacity-60">
                                        <div className="w-1 h-1 bg-slate-300 rounded-full mb-2" />
                                        <div className="w-1 h-1 bg-slate-300 rounded-full mb-2" />
                                        <div className="w-1 h-1 bg-slate-300 rounded-full" />
                                    </div>
                                )}
                            </div>
                        </div>
                    )
                })}
            </div>

            {/* Add Event Modal */}
            <AddEventModal
                isOpen={isAddEventOpen}
                onClose={() => setIsAddEventOpen(false)}
                onSuccess={() => {
                    setIsAddEventOpen(false)
                    fetchCalendarData()
                }}
            />

            {/* Event Details Modal */}
            <EventDetailsModal
                isOpen={!!selectedEvent}
                onClose={() => setSelectedEvent(null)}
                event={selectedEvent}
                onDelete={isAdmin ? handleDeleteEvent : undefined}
            />

            {/* Deletion Confirmation Dialog */}
            <ConfirmDialog
                open={isConfirmDeleteOpen}
                onOpenChange={setIsConfirmDeleteOpen}
                title="Delete Calendar Schedule"
                description={
                    selectedEvent?.id.startsWith('sched-')
                        ? "WARNING: This is a recurring class schedule. Deleting this will permanently remove this class slot for all future weeks. Are you sure you want to proceed?"
                        : "Are you sure you want to delete this event from the calendar? This action cannot be undone."
                }
                confirmLabel="Delete Schedule"
                cancelLabel="Cancel"
                variant="danger"
                onConfirm={executeDeleteEvent}
            />
        </div>
    )
}
