import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ThinkingOrb } from 'thinking-orbs'
import SEOHead from '../components/common/SEOHead'
import { api, type Notification } from '../services/api'
import { getIcon } from '../utils/iconMapper'
import { IconBell as Bell, IconCalendar as Calendar, IconChevronRight as ChevronRight } from '@tabler/icons-react'

const Notifications = () => {
    const [loading, setLoading] = useState(true)
    const [notifications, setNotifications] = useState<Notification[]>([])

    useEffect(() => {
        const fetchNotifications = async () => {
            try {
                const data = await api.getNotifications()
                setNotifications(data)
            } catch (error) {
                console.error('Error fetching notifications:', error)
            } finally {
                setLoading(false)
            }
        }

        fetchNotifications()
    }, [])

    return (
        <div className="min-h-screen bg-[#F8FAFC] pt-24 pb-16 text-[#0F172A]">
            <SEOHead
                title="Notice Board, Circulars & Academic Updates | ICST Chowberia"
                description="Stay updated with official notices, exam timetables, batch announcements, and institutional circulars from ICST Chowberia."
                canonicalPath="/notifications"
                breadcrumbs={[
                    { name: 'Home', path: '/' },
                    { name: 'Notifications', path: '/notifications' }
                ]}
                schema={{
                    '@context': 'https://schema.org',
                    '@type': 'CollectionPage',
                    name: 'ICST Chowberia Notice Board',
                    description: 'Official bulletins and academic announcements.'
                }}
            />

            <div className="container mx-auto px-4 max-w-4xl">
                {/* Visual Breadcrumb Navigation */}
                <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-[#64748B]">
                    <Link to="/" className="hover:text-[#2572AB] no-underline transition-colors">Home</Link>
                    <span>/</span>
                    <span className="text-[#0F172A] font-medium">Notifications</span>
                </nav>

                <div className="text-center mb-12">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80 text-xs font-medium mb-4">
                        <Bell size={14} aria-hidden="true" />
                        <span>Official Notice Board</span>
                    </div>
                    <h1 className="text-3xl md:text-4xl font-semibold text-[#0F172A] mb-3 tracking-[-0.025em]">
                        Notifications &amp; Updates
                    </h1>
                    <p className="text-[#475569] text-base md:text-lg">
                        Stay informed about the latest news, announcements, and events.
                    </p>
                </div>

                <div className="space-y-4">
                    {loading ? (
                        <div className="bg-[#FFFFFF] rounded-3xl p-14 border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] flex flex-col items-center justify-center gap-3">
                            <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" aria-label="Loading notifications" />
                            <p className="text-sm font-medium text-[#64748B]">Loading announcements...</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {notifications.map((notification) => {
                                const Icon = getIcon(notification.icon)
                                return (
                                    <div
                                        key={notification.id}
                                        className="bg-[#FFFFFF] rounded-2xl p-6 border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] hover:border-[#2572AB]/40 hover:-translate-y-0.5 transition-[border-color,transform,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] relative overflow-hidden group cursor-pointer"
                                    >
                                        <div className="flex flex-col sm:flex-row gap-5 relative z-10">
                                            <div className="w-12 h-12 rounded-2xl flex-shrink-0 flex items-center justify-center bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80">
                                                <Icon size={22} aria-hidden="true" />
                                            </div>

                                            <div className="flex-grow">
                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                                                    <h2 className="text-lg md:text-xl font-semibold text-[#0F172A] group-hover:text-[#2572AB] transition-colors">
                                                        {notification.title}
                                                    </h2>
                                                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#475569] bg-[#F8FAFC] border border-slate-200/90 px-3 py-1 rounded-full whitespace-nowrap w-fit tabular-nums">
                                                        <Calendar size={12} aria-hidden="true" className="text-[#2572AB]" />
                                                        {notification.date}
                                                    </div>
                                                </div>
                                                <p className="text-[#475569] leading-relaxed text-sm md:text-base">
                                                    {notification.message}
                                                </p>

                                                <div className="mt-3 flex justify-end opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                                    <span className="text-[#2572AB] text-sm font-semibold inline-flex items-center gap-1">
                                                        Read more <ChevronRight size={16} aria-hidden="true" />
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>

                <div className="mt-10 text-center">
                    <p className="text-[#64748B] text-sm tabular-nums">
                        Showing {notifications.length} recent notifications
                    </p>
                </div>
            </div>
        </div>
    )
}

export default Notifications
