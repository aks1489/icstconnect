import { useState } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import {
    IconMail as Mail,
    IconLock as Lock,
    IconAlertCircle as AlertCircle,
    IconArrowRight as ArrowRight
} from '@tabler/icons-react'
import { supabase } from '../lib/supabase'
import SEOHead from '../components/common/SEOHead'
import logo from '../assets/logo.jpg'

export default function StaffLogin() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const navigate = useNavigate()
    const location = useLocation()

    const from = location.state?.from?.pathname

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError(null)

        try {
            const { data, error: authError } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password
            })

            if (authError) throw authError

            // Fetch user profile to determine role
            const { data: profile, error: profileError } = await supabase
                .from('profiles')
                .select('role')
                .eq('id', data.session.user.id)
                .single()

            if (profileError || !profile) {
                throw new Error('User profile record not found.')
            }

            const staffRoles = ['teacher', 'receptionist', 'lab_assistant', 'maintenance', 'admin', 'super_admin']
            if (!staffRoles.includes(profile.role)) {
                throw new Error('This account is registered as a student. Please log in through the student portal.')
            }

            // Dynamic route resolver
            let destination = from
            if (!destination) {
                switch (profile.role) {
                    case 'super_admin':
                    case 'admin':
                        destination = '/admin/dashboard'
                        break
                    case 'teacher':
                        destination = '/teacher/dashboard'
                        break
                    case 'receptionist':
                        destination = '/staff/reception'
                        break
                    case 'lab_assistant':
                        destination = '/staff/lab'
                        break
                    case 'maintenance':
                        destination = '/staff/maintenance'
                        break
                    default:
                        destination = '/student/dashboard'
                }
            }

            navigate(destination, { replace: true })
        } catch (err: any) {
            console.error('Staff Login Error:', err)
            setError(err.message || 'Invalid credentials or unauthorized staff role.')
            await supabase.auth.signOut()
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-[#0F172A] py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
            <SEOHead
                title="Staff Portal Login - ICST Connect"
                description="Staff and Employee login portal for Institute of Computer Science & Technology."
                canonical="/staff/login"
                noindex={true}
            />

            {/* Subtle Drafting Grid Canvas */}
            <div
                className="absolute inset-0 pointer-events-none opacity-[0.45]"
                style={{
                    backgroundImage:
                        'linear-gradient(to right, rgba(15, 23, 42, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.035) 1px, transparent 1px)',
                    backgroundSize: '48px 48px',
                }}
                aria-hidden="true"
            />

            <div className="max-w-md w-full space-y-7 bg-[#FFFFFF] p-8 sm:p-9 rounded-2xl border border-slate-200/90 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.08)] relative z-10">
                {/* Header */}
                <div className="text-center space-y-3">
                    <div className="mx-auto h-16 w-16 rounded-2xl border border-slate-200/90 bg-[#FFFFFF] flex items-center justify-center shadow-sm p-1">
                        <img
                            src={logo}
                            alt="ICST Logo"
                            width={64}
                            height={64}
                            className="w-full h-full object-cover rounded-xl"
                        />
                    </div>
                    <div>
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80">
                            Multi-Role Staff Portal
                        </span>
                        <h1 className="mt-2.5 text-2xl font-semibold tracking-[-0.025em] text-[#0F172A]">
                            Staff & Faculty Login
                        </h1>
                        <p className="mt-1 text-xs text-[#475569]">
                            Teachers · Reception · Lab In-Charge · Maintenance · Administration
                        </p>
                    </div>
                </div>

                {/* Error Banner */}
                {error && (
                    <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 flex items-start gap-2.5">
                        <AlertCircle className="text-red-600 shrink-0 mt-0.5" size={18} />
                        <p className="text-xs text-red-700">{error}</p>
                    </div>
                )}

                {/* Form */}
                <form className="space-y-4" onSubmit={handleLogin}>
                    <div className="group">
                        <label htmlFor="staff-email" className="block text-xs font-medium text-[#475569] mb-1.5">
                            Institutional Email
                        </label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#2572AB] transition-colors duration-200">
                                <Mail size={18} />
                            </div>
                            <input
                                id="staff-email"
                                type="email"
                                required
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                placeholder="name@icstconnect.in"
                                className="block w-full pl-10 pr-4 py-3 bg-[#F8FAFC] border border-slate-200/90 rounded-xl text-[#0F172A] placeholder-slate-400 text-sm focus:outline-none focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#2572AB]/15 focus:border-[#2572AB] transition-[background-color,border-color,box-shadow] duration-200"
                            />
                        </div>
                    </div>

                    <div className="group">
                        <div className="flex items-center justify-between mb-1.5">
                            <label htmlFor="staff-password" className="block text-xs font-medium text-[#475569]">
                                Password
                            </label>
                            <Link
                                to="/reset-password"
                                className="text-xs text-[#2572AB] hover:text-[#1E5E91] transition-colors duration-200 font-medium"
                            >
                                Forgot password?
                            </Link>
                        </div>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#2572AB] transition-colors duration-200">
                                <Lock size={18} />
                            </div>
                            <input
                                id="staff-password"
                                type="password"
                                required
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                placeholder="••••••••"
                                className="block w-full pl-10 pr-4 py-3 bg-[#F8FAFC] border border-slate-200/90 rounded-xl text-[#0F172A] placeholder-slate-400 text-sm focus:outline-none focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#2572AB]/15 focus:border-[#2572AB] transition-[background-color,border-color,box-shadow] duration-200"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full mt-2 flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl text-sm font-semibold text-white bg-[#0F172A] hover:bg-[#2572AB] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#2572AB] transition-[background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] shadow-[0_10px_24px_-10px_rgba(15,23,42,0.28)] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                        {loading ? (
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                            <>
                                <span>Sign In to Staff Workspace</span>
                                <ArrowRight size={17} />
                            </>
                        )}
                    </button>
                </form>

                {/* Footer Switcher */}
                <div className="pt-4 border-t border-slate-200/80 text-center space-y-1.5">
                    <p className="text-xs text-[#475569]">
                        Need student portal?{' '}
                        <Link to="/" className="text-[#2572AB] hover:text-[#1E5E91] font-semibold transition-colors duration-200">
                            Return to Home
                        </Link>
                    </p>
                    <p className="text-[11px] text-slate-500">
                        Admin also an employee on payroll · ICST Institutional ERP
                    </p>
                </div>
            </div>
        </div>
    )
}
