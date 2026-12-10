import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { IconShield as Shield, IconMail as Mail, IconLock as Lock, IconAlertCircle as AlertCircle } from '@tabler/icons-react'
import { supabase } from '../lib/supabase'
import SEOHead from '../components/common/SEOHead'
import { useAuth } from '../contexts/AuthContext'
import { isAdminSubdomain } from '../utils/subdomain'

export default function AdminLogin() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const navigate = useNavigate()
    const location = useLocation()
    const { user, isAdmin, isSuperAdmin } = useAuth()

    const defaultFrom = isAdminSubdomain() ? '/dashboard' : '/admin/dashboard'
    const from = location.state?.from?.pathname || defaultFrom

    // If already authenticated as admin, proceed directly to destination
    useEffect(() => {
        if (user && (isAdmin || isSuperAdmin)) {
            navigate(from, { replace: true })
        }
    }, [user, isAdmin, isSuperAdmin, from, navigate])

    // Check for error in URL params
    useEffect(() => {
        try {
            const params = new URLSearchParams(location.search)
            const errorMsg = params.get('error')
            if (errorMsg) {
                setError(errorMsg)
                window.history.replaceState(null, '', window.location.pathname)
            }
        } catch {
            // ignore
        }
    }, [location.search])

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError(null)

        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password,
            })

            if (error) throw error

            // Check role and redirect
            const { data: profile } = await supabase
                .from('profiles')
                .select('role')
                .eq('id', data.session.user.id)
                .single()

            if (profile?.role !== 'admin' && profile?.role !== 'super_admin') {
                throw new Error('Unauthorized access. Admin only.')
            }

            navigate(from, { replace: true })
        } catch (err: any) {
            setError(err.message)
            await supabase.auth.signOut()
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] text-[#0F172A] py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
            <SEOHead
                title="Admin Portal Sign In"
                description="Secure administrative management portal sign in for ICST Connect."
                canonical={isAdminSubdomain() ? '/login' : '/admin/login'}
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

            <div className="max-w-md w-full space-y-7 bg-[#FFFFFF] p-8 sm:p-10 rounded-2xl shadow-[0_12px_32px_-12px_rgba(15,23,42,0.08)] border border-slate-200/90 relative z-10">
                <div className="text-center">
                    <div className="mx-auto h-14 w-14 bg-[#EFF6FF] border border-[#BFDBFE]/80 rounded-2xl flex items-center justify-center mb-4 text-[#2572AB]">
                        <Shield size={28} strokeWidth={1.8} />
                    </div>
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80 mb-3">
                        System Governance
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-[-0.025em]">
                        Admin Portal
                    </h1>
                    <p className="mt-1.5 text-sm text-[#475569]">
                        Secure Access Only
                    </p>
                </div>

                <form className="space-y-5" onSubmit={handleLogin}>
                    <div className="space-y-4">
                        <div className="group">
                            <label htmlFor="email-address" className="block text-xs font-medium text-[#475569] mb-1.5">
                                Email address
                            </label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#2572AB] transition-colors duration-200">
                                    <Mail size={18} />
                                </span>
                                <input
                                    id="email-address"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    className="block w-full pl-10 pr-3.5 py-3 border border-slate-200/90 rounded-xl bg-[#F8FAFC] text-[#0F172A] placeholder-slate-400 focus:outline-none focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#2572AB]/15 focus:border-[#2572AB] transition-[background-color,border-color,box-shadow] duration-200 sm:text-sm"
                                    placeholder="admin@icst.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="group">
                            <div className="flex items-center justify-between mb-1.5">
                                <label htmlFor="password" className="block text-xs font-medium text-[#475569]">
                                    Password
                                </label>
                                <Link
                                    to={email.trim() ? `/reset-password?email=${encodeURIComponent(email.trim())}` : '/reset-password'}
                                    className="text-xs font-medium text-[#2572AB] hover:text-[#1E5E91] transition-colors no-underline"
                                >
                                    Forgot Password?
                                </Link>
                            </div>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#2572AB] transition-colors duration-200">
                                    <Lock size={18} />
                                </span>
                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    className="block w-full pl-10 pr-3.5 py-3 border border-slate-200/90 rounded-xl bg-[#F8FAFC] text-[#0F172A] placeholder-slate-400 focus:outline-none focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#2572AB]/15 focus:border-[#2572AB] transition-[background-color,border-color,box-shadow] duration-200 sm:text-sm"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    {error && (
                        <div className="flex items-start gap-2.5 text-red-700 text-sm bg-red-50 p-3.5 rounded-xl border border-red-200">
                            <AlertCircle size={17} className="shrink-0 mt-0.5 text-red-600" />
                            <span>{error}</span>
                        </div>
                    )}

                    <div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full flex items-center justify-center py-3 px-4 border border-transparent text-sm font-semibold rounded-xl text-white bg-[#0F172A] hover:bg-[#2572AB] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#2572AB] transition-[background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] shadow-[0_10px_24px_-10px_rgba(15,23,42,0.28)] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        >
                            {loading && (
                                <svg className="animate-spin -ml-1 mr-2.5 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            )}
                            {loading ? 'Verifying Credentials...' : 'Access Portal'}
                        </button>
                    </div>
                </form>
            </div>

            <div className="mt-8 text-center text-slate-500 text-xs relative z-10">
                &copy; {new Date().getFullYear()} ICST Chowberia. All rights reserved.
            </div>
        </div>
    )
}
