import { useEffect } from 'react'
import { IconX as X, IconCalendar as Calendar, IconClock as Clock, IconBook2 as BookOpen, IconInfoCircle as Info } from '@tabler/icons-react'

interface CalendarEvent {
    id: string
    title: string
    start_time?: string
    duration_minutes: number
    type: 'class' | 'extra_class' | 'holiday' | 'event'
    date?: string
    color?: string
    description?: string
    course_id?: number
}

interface EventDetailsModalProps {
    isOpen: boolean
    onClose: () => void
    event: CalendarEvent | null
    onDelete?: () => void
}

export default function EventDetailsModal({ isOpen, onClose, event, onDelete }: EventDetailsModalProps) {
    useEffect(() => {
        if (!isOpen) return
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose()
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isOpen, onClose])

    if (!isOpen || !event) return null

    // Helper to format duration
    const getDurationString = (mins: number) => {
        const hours = Math.floor(mins / 60)
        const m = mins % 60
        if (hours > 0 && m > 0) return `${hours}h ${m}m`
        if (hours > 0) return `${hours}h`
        return `${m}m`
    }

    // Helper to get formatted date safely
    const formatDate = (dateStr?: string) => {
        if (!dateStr) return ''
        return new Date(dateStr).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
    }

    const isClass = event.type === 'class' || event.type === 'extra_class'
    const isHoliday = event.type === 'holiday'

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
                className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200"
                onClick={onClose}
                aria-hidden="true"
            />
            <div
                className="relative w-full max-w-md bg-[#FFFFFF] border border-slate-200/90 rounded-2xl shadow-[0_24px_56px_-16px_rgba(15,23,42,0.22)] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 z-10"
            >
                {/* Header with Dynamic Color */}
                <div className={`p-6 border-b border-slate-200/90 flex justify-between items-start 
                    ${isHoliday ? 'bg-rose-50' : event.type === 'extra_class' ? 'bg-amber-50' : 'bg-[#EFF6FF]'}
                `}>
                    <div>
                        <span className={`
                            inline-block px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide mb-2
                            ${isHoliday ? 'bg-rose-100 text-rose-700' : event.type === 'extra_class' ? 'bg-amber-100 text-amber-700' : 'bg-[#FFFFFF] text-[#2572AB] border border-[#BFDBFE]'}
                        `}>
                            {event.type.replace('_', ' ')}
                        </span>
                        <h2 className="text-xl font-semibold text-[#0F172A] leading-snug">{event.title}</h2>
                    </div>
                    <button onClick={onClose} className="p-2 bg-[#FFFFFF] hover:bg-[#F8FAFC] border border-slate-200/90 rounded-full transition-colors text-[#475569] hover:text-[#0F172A] cursor-pointer">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    <div className="space-y-4">
                        <div className="flex items-start gap-4">
                            <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-slate-200/90 flex items-center justify-center text-[#2572AB]">
                                <Calendar size={20} />
                            </div>
                            <div>
                                <h3 className="text-sm font-semibold text-[#0F172A]">Date</h3>
                                <p className="text-sm text-[#475569] font-medium">{formatDate(event.date)}</p>
                            </div>
                        </div>

                        {!isHoliday && (
                            <div className="flex items-start gap-4">
                                <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-slate-200/90 flex items-center justify-center text-[#2572AB]">
                                    <Clock size={20} />
                                </div>
                                <div>
                                    <h3 className="text-sm font-semibold text-[#0F172A]">Time & Duration</h3>
                                    <p className="text-sm text-[#475569] font-medium">
                                        {event.start_time?.slice(0, 5)} • {getDurationString(event.duration_minutes)}
                                    </p>
                                </div>
                            </div>
                        )}

                        {isClass && (
                            <div className="flex items-start gap-4">
                                <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-slate-200/90 flex items-center justify-center text-[#2572AB]">
                                    <BookOpen size={20} />
                                </div>
                                <div>
                                    <h3 className="text-sm font-semibold text-[#0F172A]">Course / Batch</h3>
                                    <p className="text-sm text-[#475569] font-medium">Batch ID: {event.course_id ? `#${event.course_id}` : 'N/A'}</p>
                                </div>
                            </div>
                        )}

                        {event.description && (
                            <div className="flex items-start gap-4">
                                <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-slate-200/90 flex items-center justify-center text-[#2572AB]">
                                    <Info size={20} />
                                </div>
                                <div>
                                    <h3 className="text-sm font-semibold text-[#0F172A]">Description</h3>
                                    <p className="text-sm text-[#475569] leading-relaxed mt-1">
                                        {event.description}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="p-4 bg-[#F8FAFC] border-t border-slate-200/90 flex justify-between items-center">
                    {onDelete && (
                        <button
                            onClick={onDelete}
                            className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 font-semibold rounded-xl text-sm hover:bg-red-100 transition-colors border border-red-200 cursor-pointer"
                        >
                            <span className="w-4 h-4 rounded-full border-2 border-current flex items-center justify-center text-[10px] font-bold">!</span>
                            Delete
                        </button>
                    )}
                    <button
                        onClick={onClose}
                        className="ml-auto px-6 py-2 bg-[#2572AB] hover:bg-[#1E5E91] text-white font-semibold rounded-xl text-sm transition-colors shadow-xs cursor-pointer"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    )
}
