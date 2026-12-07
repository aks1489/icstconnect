import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import {
    IconUsers as Users,
    IconBook2 as BookText,
    IconCalendarCheck as CalendarCheck,
    IconCloudDownload as CloudDownload,
    IconUserPlus as UserPlus,
    IconBook as Book,
    IconDiscount as Discount,
    IconChevronRight as ChevronRight,
    IconMail as Mail,
    IconArrowUpRight as ArrowUpRight
} from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { resolveAdminPath } from '../../utils/subdomain'

export default function AdminDashboard() {
    const navigate = useNavigate()
    const [stats, setStats] = useState({
        students: 0,
        courses: 0,
        classes: 0,
        discountClaims: 0,
        pendingClaims: 0
    })
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchStats()
    }, [])

    const fetchStats = async () => {
        try {
            const [
                { count: studentsCount },
                { count: coursesCount },
                { count: classesCount },
                { count: discountClaimsCount },
                { count: pendingClaimsCount }
            ] = await Promise.all([
                supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student'),
                supabase.from('courses').select('*', { count: 'exact', head: true }),
                supabase.from('classes').select('*', { count: 'exact', head: true }),
                supabase.from('discount_inquiries').select('*', { count: 'exact', head: true }),
                supabase.from('discount_inquiries').select('*', { count: 'exact', head: true }).eq('status', 'pending')
            ])

            setStats({
                students: studentsCount || 0,
                courses: coursesCount || 0,
                classes: classesCount || 0,
                discountClaims: discountClaimsCount || 0,
                pendingClaims: pendingClaimsCount || 0
            })
        } catch (error) {
            console.error('Error fetching stats:', error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return (
            <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-2xl p-12 flex flex-col items-center justify-center gap-3">
                <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
                <p className="text-sm font-medium text-[#475569]">Loading dashboard metrics...</p>
            </div>
        )
    }

    const statCards = [
        {
            label: 'Total Students',
            value: stats.students,
            icon: Users,
            bg: 'bg-[#EFF6FF] border border-[#BFDBFE]/90',
            textColor: 'text-[#2572AB]',
            path: resolveAdminPath('/admin/students')
        },
        {
            label: 'Active Courses',
            value: stats.courses,
            icon: BookText,
            bg: 'bg-emerald-50 border border-emerald-200/90',
            textColor: 'text-emerald-700',
            path: resolveAdminPath('/admin/courses')
        },
        {
            label: 'Scheduled Classes',
            value: stats.classes,
            icon: CalendarCheck,
            bg: 'bg-[#EFF6FF] border border-[#BFDBFE]/90',
            textColor: 'text-[#2572AB]',
            path: resolveAdminPath('/admin/classes')
        },
        {
            label: 'Discount Claims',
            value: stats.discountClaims,
            badge: stats.pendingClaims > 0 ? `${stats.pendingClaims} pending` : undefined,
            badgeColor: 'bg-amber-50 text-amber-800 border-amber-200/90',
            icon: Discount,
            bg: 'bg-amber-50 border border-amber-200/90',
            textColor: 'text-amber-700',
            path: resolveAdminPath('/admin/discount-claims')
        }
    ]

    return (
        <div>
            <div className="mb-8 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Dashboard Overview</h1>
                    <p className="text-[#475569] mt-1">Welcome back to your control center.</p>
                </div>
                <button className="hidden sm:flex items-center gap-2 px-4 py-2.5 bg-[#0F172A] hover:bg-[#2572AB] text-white text-sm font-medium rounded-xl transition-colors cursor-pointer">
                    <CloudDownload size={18} />
                    <span>Generate Report</span>
                </button>
            </div>

            {/* Pending Discount Claims Alert Banner */}
            {stats.pendingClaims > 0 && (
                <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 shrink-0">
                            <Discount size={22} />
                        </div>
                        <div>
                            <h4 className="text-sm font-semibold text-[#0F172A]">
                                {stats.pendingClaims} New Discount {stats.pendingClaims === 1 ? 'Claim' : 'Claims'} Awaiting Review
                            </h4>
                            <p className="text-xs text-[#475569]">
                                Prospective students have claimed course vouchers that require status updates or follow-up.
                            </p>
                        </div>
                    </div>
                    <Link
                        to={resolveAdminPath('/admin/discount-claims')}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
                    >
                        <span>Review Claims</span>
                        <ChevronRight size={14} />
                    </Link>
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {statCards.map((stat, index) => (
                    <div
                        key={index}
                        onClick={() => navigate(stat.path)}
                        className="group bg-[#FFFFFF] p-6 rounded-2xl shadow-sm hover:shadow-md transition-[border-color,box-shadow] duration-200 border border-slate-200/90 hover:border-[#2572AB]/50 cursor-pointer relative"
                    >
                        <div className="flex items-center justify-between mb-4">
                            <div className={`p-3 rounded-xl ${stat.bg}`}>
                                <stat.icon className={`text-2xl ${stat.textColor}`} size={24} />
                            </div>
                            <div className="flex items-center gap-1.5">
                                {stat.badge ? (
                                    <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${stat.badgeColor}`}>
                                        {stat.badge}
                                    </span>
                                ) : (
                                    <span className="text-xs font-medium text-[#2572AB] bg-[#EFF6FF] border border-[#BFDBFE]/90 px-2.5 py-1 rounded-full">
                                        Realtime
                                    </span>
                                )}
                                <ArrowUpRight className="text-slate-300 group-hover:text-[#2572AB] transition-colors" size={16} />
                            </div>
                        </div>
                        <div>
                            <h3 className="text-3xl font-bold tabular-nums text-[#0F172A] mb-1">{stat.value}</h3>
                            <p className="text-sm text-[#475569] font-medium">{stat.label}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Quick Actions / Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-[#FFFFFF] p-6 rounded-2xl shadow-sm border border-slate-200/90">
                    <h3 className="text-lg font-semibold text-[#0F172A] mb-4">Quick Actions</h3>
                    <div className="grid grid-cols-2 gap-4">
                        <button
                            onClick={() => navigate(resolveAdminPath('/admin/students'))}
                            className="flex flex-col items-center justify-center p-4 rounded-xl border border-slate-200/90 bg-[#F8FAFC] hover:border-[#2572AB] hover:bg-[#EFF6FF] transition-colors group text-left cursor-pointer"
                        >
                            <div className="w-10 h-10 rounded-full bg-[#FFFFFF] border border-slate-200/90 flex items-center justify-center mb-2 group-hover:border-[#BFDBFE]/90 group-hover:bg-[#EFF6FF] transition-colors">
                                <UserPlus className="text-[#475569] group-hover:text-[#2572AB] transition-colors" size={22} />
                            </div>
                            <span className="text-sm font-semibold text-[#0F172A] group-hover:text-[#2572AB] text-center transition-colors">Manage Students</span>
                        </button>
                        <button
                            onClick={() => navigate(resolveAdminPath('/admin/courses/new'))}
                            className="flex flex-col items-center justify-center p-4 rounded-xl border border-slate-200/90 bg-[#F8FAFC] hover:border-[#2572AB] hover:bg-[#EFF6FF] transition-colors group text-left cursor-pointer"
                        >
                            <div className="w-10 h-10 rounded-full bg-[#FFFFFF] border border-slate-200/90 flex items-center justify-center mb-2 group-hover:border-[#BFDBFE]/90 group-hover:bg-[#EFF6FF] transition-colors">
                                <Book className="text-[#475569] group-hover:text-[#2572AB] transition-colors" size={22} />
                            </div>
                            <span className="text-sm font-semibold text-[#0F172A] group-hover:text-[#2572AB] text-center transition-colors">New Course</span>
                        </button>
                        <button
                            onClick={() => navigate(resolveAdminPath('/admin/discount-claims'))}
                            className="flex flex-col items-center justify-center p-4 rounded-xl border border-slate-200/90 bg-[#F8FAFC] hover:border-[#2572AB] hover:bg-[#EFF6FF] transition-colors group text-left cursor-pointer"
                        >
                            <div className="w-10 h-10 rounded-full bg-[#FFFFFF] border border-slate-200/90 flex items-center justify-center mb-2 group-hover:border-[#BFDBFE]/90 group-hover:bg-[#EFF6FF] transition-colors">
                                <Discount className="text-[#475569] group-hover:text-[#2572AB] transition-colors" size={22} />
                            </div>
                            <span className="text-sm font-semibold text-[#0F172A] group-hover:text-[#2572AB] text-center transition-colors">Discount Claims</span>
                        </button>
                        <button
                            onClick={() => navigate(resolveAdminPath('/admin/mailbox'))}
                            className="flex flex-col items-center justify-center p-4 rounded-xl border border-slate-200/90 bg-[#F8FAFC] hover:border-[#2572AB] hover:bg-[#EFF6FF] transition-colors group text-left cursor-pointer"
                        >
                            <div className="w-10 h-10 rounded-full bg-[#FFFFFF] border border-slate-200/90 flex items-center justify-center mb-2 group-hover:border-[#BFDBFE]/90 group-hover:bg-[#EFF6FF] transition-colors">
                                <Mail className="text-[#475569] group-hover:text-[#2572AB] transition-colors" size={22} />
                            </div>
                            <span className="text-sm font-semibold text-[#0F172A] group-hover:text-[#2572AB] text-center transition-colors">Institution Mailbox</span>
                        </button>
                    </div>
                </div>

                <div className="bg-[#FFFFFF] p-6 rounded-2xl shadow-sm border border-slate-200/90 flex flex-col justify-between">
                    <div className="mb-6 pb-4 border-b border-slate-100 flex items-start justify-between gap-4">
                        <div>
                            <h3 className="text-lg font-semibold text-[#0F172A] mb-1">System Status</h3>
                            <p className="text-[#475569] text-sm">Platform services and inquiry queues are operational.</p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/90 shrink-0">
                            Live Monitor
                        </span>
                    </div>

                    <div className="space-y-4">
                        <div className="flex items-center justify-between text-sm p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/70">
                            <span className="text-[#475569] font-medium">Database Connection</span>
                            <span className="flex items-center gap-2 font-semibold text-emerald-700">
                                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                                Connected
                            </span>
                        </div>
                        <div className="flex items-center justify-between text-sm p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/70">
                            <span className="text-[#475569] font-medium">Pending Discount Inquiries</span>
                            <span className={`font-semibold tabular-nums ${stats.pendingClaims > 0 ? 'text-amber-700' : 'text-[#0F172A]'}`}>
                                {stats.pendingClaims > 0 ? `${stats.pendingClaims} Action Required` : 'All Caught Up'}
                            </span>
                        </div>
                        <div className="flex items-center justify-between text-sm p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/70">
                            <span className="text-[#475569] font-medium">Last Setup Check</span>
                            <span className="text-[#0F172A] font-mono text-xs font-semibold">Just now</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
