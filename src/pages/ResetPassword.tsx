import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import {
    IconCheck as Check,
    IconAlertCircle as AlertCircle,
    IconKey as Key,
    IconMail as Mail,
    IconLock as Lock,
    IconEye as Eye,
    IconEyeOff as EyeOff,
    IconShieldCheck as ShieldCheck,
    IconArrowLeft as ArrowLeft,
    IconRefresh as Refresh
} from '@tabler/icons-react'
import { supabase } from '../lib/supabase'
import SEOHead from '../components/common/SEOHead'

export default function ResetPassword() {
    const [searchParams] = useSearchParams()
    const navigate = useNavigate()

    // Flow states
    const [hasActiveSession, setHasActiveSession] = useState<boolean | null>(null)
    const [email, setEmail] = useState('')
    const [otpCode, setOtpCode] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)

    // UI feedback
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [infoMessage, setInfoMessage] = useState<string | null>(null)
    const [success, setSuccess] = useState(false)
    const [resendCooldown, setResendCooldown] = useState(0)

    // Pre-fill email from query params if available
    useEffect(() => {
        const emailParam = searchParams.get('email')
        if (emailParam) {
            setEmail(emailParam)
        }
    }, [searchParams])

    // Resend cooldown timer
    useEffect(() => {
        if (resendCooldown <= 0) return
        const timer = setInterval(() => {
            setResendCooldown(prev => Math.max(0, prev - 1))
        }, 1000)
        return () => clearInterval(timer)
    }, [resendCooldown])

    // Monitor Supabase Auth state (handles direct reset link clicks & OTP logins)
    useEffect(() => {
        // 1. Initial session check
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session) {
                setHasActiveSession(true)
            } else {
                setHasActiveSession(false)
            }
        })

        // 2. Auth state change listener (catches PASSWORD_RECOVERY event or PKCE token exchange)
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (event === 'PASSWORD_RECOVERY' || (session && event === 'SIGNED_IN')) {
                setHasActiveSession(true)
                setError(null)
            }
        })

        return () => subscription.unsubscribe()
    }, [])

    // Request/Resend 6-Digit OTP via email
    const handleRequestOtp = async () => {
        if (!email || !email.includes('@')) {
            setError('Please enter a valid email address first.')
            return
        }

        if (resendCooldown > 0 || loading) return

        setLoading(true)
        setError(null)
        setInfoMessage(null)

        try {
            const redirectUrl = typeof window !== 'undefined'
                ? `${window.location.origin}/reset-password`
                : 'https://icstconnect.in/reset-password'

            const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: redirectUrl
            })

            if (resetError) throw resetError

            setResendCooldown(30)
            setInfoMessage(`A 6-digit verification code has been dispatched to ${email}. Please check your inbox and Spam folder.`)
        } catch (err: any) {
            console.error('[ResetPassword] Request OTP error:', err)
            setError(err.message || 'Failed to send verification code. Please verify the email and try again.')
        } finally {
            setLoading(false)
        }
    }

    // Verify 6-digit OTP code directly on this page
    const handleVerifyOtp = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!email || !email.includes('@')) {
            setError('Please provide your registered email address.')
            return
        }

        const cleanToken = otpCode.trim()
        if (cleanToken.length !== 6) {
            setError('Please enter the full 6-digit verification code.')
            return
        }

        setLoading(true)
        setError(null)
        setInfoMessage(null)

        try {
            const { error: verifyError } = await supabase.auth.verifyOtp({
                email,
                token: cleanToken,
                type: 'recovery'
            })

            if (verifyError) throw verifyError

            setHasActiveSession(true)
            setInfoMessage('Code verified successfully. You may now set your new password.')
        } catch (err: any) {
            console.error('[ResetPassword] Verify OTP error:', err)
            setError(err.message || 'Invalid or expired verification code. Please check or request a fresh code.')
        } finally {
            setLoading(false)
        }
    }

    // Set new password once session is verified
    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault()

        if (password !== confirmPassword) {
            setError('Passwords do not match.')
            return
        }

        if (password.length < 8) {
            setError('Password must be at least 8 characters long.')
            return
        }

        setLoading(true)
        setError(null)
        setInfoMessage(null)

        try {
            const { error: updateError } = await supabase.auth.updateUser({
                password: password
            })

            if (updateError) throw updateError

            setSuccess(true)
            setTimeout(() => {
                navigate('/quick-access')
            }, 3000)
        } catch (err: any) {
            console.error('[ResetPassword] Update password error:', err)
            setError(err.message || 'Failed to update password. Your session may have expired; please re-verify your OTP.')
        } finally {
            setLoading(false)
        }
    }

    // Password strength evaluator
    const getPasswordStrength = (pass: string) => {
        if (!pass) return { score: 0, text: '', color: 'bg-slate-200' }
        let score = 0
        if (pass.length >= 8) score++
        if (/[A-Z]/.test(pass)) score++
        if (/[0-9]/.test(pass)) score++
        if (/[^A-Za-z0-9]/.test(pass)) score++

        if (score <= 1) return { score: 1, text: 'Weak', color: 'bg-red-500' }
        if (score === 2 || score === 3) return { score: 2, text: 'Good', color: 'bg-amber-500' }
        return { score: 3, text: 'Strong', color: 'bg-green-600' }
    }

    const strength = getPasswordStrength(password)

    // Success Screen
    if (success) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-[#0F172A] py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
                <SEOHead title="Password Reset Success | ICST Chowberia" noindex={true} />

                <div
                    className="absolute inset-0 pointer-events-none opacity-[0.45]"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, rgba(15, 23, 42, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.035) 1px, transparent 1px)',
                        backgroundSize: '48px 48px',
                    }}
                    aria-hidden="true"
                />

                <div className="max-w-md w-full space-y-6 text-center bg-[#FFFFFF] p-8 sm:p-10 rounded-2xl shadow-[0_12px_32px_-12px_rgba(15,23,42,0.08)] border border-slate-200/90 relative z-10">
                    <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-2xl bg-green-50 border border-green-200 text-green-600">
                        <Check size={30} />
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-[-0.025em]">
                        Password Updated
                    </h1>
                    <p className="text-sm text-[#475569]">
                        Your password has been securely reset. You will be redirected to the student dashboard in a moment...
                    </p>
                    <div className="pt-2">
                        <Link
                            to="/quick-access"
                            className="inline-flex items-center justify-center px-6 py-2.5 bg-[#0F172A] hover:bg-[#2572AB] text-white rounded-xl text-sm font-semibold transition-[background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] shadow-[0_10px_24px_-10px_rgba(15,23,42,0.28)] no-underline"
                        >
                            Proceed to Dashboard
                        </Link>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-[#0F172A] py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
            <SEOHead title="Reset Your Password | ICST Chowberia" noindex={true} />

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

            <div className="max-w-md w-full space-y-7 bg-[#FFFFFF] p-8 sm:p-10 rounded-2xl shadow-[0_12px_32px_-12px_rgba(15,23,42,0.08)] border border-slate-200/90 relative z-10 overflow-hidden">
                {/* Clean ICST Brand Top Accent Bar */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-[#2572AB]" aria-hidden="true" />

                <div className="text-center">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#EFF6FF] mb-3 border border-[#BFDBFE]/80 text-[#2572AB]">
                        {hasActiveSession ? (
                            <Key size={26} strokeWidth={1.8} />
                        ) : (
                            <ShieldCheck size={26} strokeWidth={1.8} />
                        )}
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-[-0.025em]">
                        {hasActiveSession ? 'Set New Password' : 'Reset Password'}
                    </h1>
                    <p className="mt-2 text-sm text-[#475569]">
                        {hasActiveSession
                            ? 'Please choose a strong password for your ICST Connect account.'
                            : 'Enter your registered email and the 6-digit OTP verification code.'}
                    </p>
                </div>

                {/* Feedback Alerts */}
                {infoMessage && (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-xl text-sm bg-[#EFF6FF] text-[#1E5E91] border border-[#BFDBFE]">
                        <ShieldCheck size={18} className="shrink-0 mt-0.5 text-[#2572AB]" />
                        <span className="leading-snug">{infoMessage}</span>
                    </div>
                )}

                {error && (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-xl text-sm bg-red-50 text-red-700 border border-red-200">
                        <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-600" />
                        <span className="leading-snug">{error}</span>
                    </div>
                )}

                {/* STEP 1: If session is not active yet, let user input Email + 6-digit OTP */}
                {!hasActiveSession ? (
                    <form className="space-y-5" onSubmit={handleVerifyOtp}>
                        <div>
                            <label className="text-xs font-medium text-[#475569] block mb-1.5">
                                Registered Email Address
                            </label>
                            <div className="relative group">
                                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#2572AB] transition-colors duration-200">
                                    <Mail size={18} />
                                </span>
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="student@example.com"
                                    className="w-full pl-10 pr-4 py-3 bg-[#F8FAFC] border border-slate-200/90 rounded-xl text-[#0F172A] placeholder-slate-400 focus:outline-none focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#2572AB]/15 focus:border-[#2572AB] font-medium text-sm transition-[background-color,border-color,box-shadow] duration-200"
                                />
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label className="text-xs font-medium text-[#475569] block">
                                    6-Digit OTP Code
                                </label>
                                <button
                                    type="button"
                                    disabled={resendCooldown > 0 || loading}
                                    onClick={handleRequestOtp}
                                    className="text-xs font-semibold text-[#2572AB] hover:text-[#1E5E91] disabled:text-slate-400 cursor-pointer disabled:cursor-not-allowed flex items-center gap-1 transition-colors duration-200"
                                >
                                    <Refresh size={12} className={loading ? 'animate-spin' : ''} />
                                    {resendCooldown > 0 ? `Resend (${resendCooldown}s)` : 'Send / Resend OTP'}
                                </button>
                            </div>
                            <input
                                type="text"
                                required
                                maxLength={6}
                                value={otpCode}
                                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').substring(0, 6))}
                                placeholder="000000"
                                className="w-full text-center text-2xl tracking-[0.4em] py-3.5 bg-[#F8FAFC] border border-slate-200/90 rounded-xl text-[#0F172A] placeholder-slate-300 focus:outline-none focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#2572AB]/15 focus:border-[#2572AB] font-mono font-semibold transition-[background-color,border-color,box-shadow] duration-200"
                            />
                            <p className="text-xs text-[#475569] mt-1.5">
                                Check your email inbox (or Spam folder) for the 6-digit code.
                            </p>
                        </div>

                        <div>
                            <button
                                type="submit"
                                disabled={loading || otpCode.length !== 6}
                                className="w-full py-3 px-4 border border-transparent text-sm font-semibold rounded-xl text-white bg-[#0F172A] hover:bg-[#2572AB] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#2572AB] disabled:opacity-50 transition-[background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] shadow-[0_10px_24px_-10px_rgba(15,23,42,0.28)] cursor-pointer flex items-center justify-center gap-2"
                            >
                                {loading && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                                {loading ? 'Verifying Code...' : 'Verify Code & Proceed'}
                            </button>
                        </div>

                        <div className="text-center pt-1">
                            <Link
                                to="/"
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#2572AB] transition-colors duration-200 no-underline"
                            >
                                <ArrowLeft size={14} /> Back to Homepage
                            </Link>
                        </div>
                    </form>
                ) : (
                    /* STEP 2: Authenticated / recovery session active -> Set New Password */
                    <form className="space-y-5" onSubmit={handleResetPassword}>
                        <div>
                            <label className="text-xs font-medium text-[#475569] block mb-1.5">
                                New Password
                            </label>
                            <div className="relative group">
                                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#2572AB] transition-colors duration-200">
                                    <Lock size={18} />
                                </span>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Minimum 8 characters"
                                    className="w-full pl-10 pr-10 py-3 bg-[#F8FAFC] border border-slate-200/90 rounded-xl text-[#0F172A] placeholder-slate-400 focus:outline-none focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#2572AB]/15 focus:border-[#2572AB] font-medium text-sm transition-[background-color,border-color,box-shadow] duration-200"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(p => !p)}
                                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-[#0F172A] cursor-pointer transition-colors duration-200"
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>

                            {/* Password Strength Indicator */}
                            {password && (
                                <div className="mt-2">
                                    <div className="flex items-center justify-between text-xs mb-1">
                                        <span className="text-[#475569]">Password strength:</span>
                                        <span className="font-semibold text-[#0F172A]">{strength.text}</span>
                                    </div>
                                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex gap-1">
                                        <div className={`h-full flex-1 rounded-full ${strength.score >= 1 ? strength.color : 'bg-transparent'}`} />
                                        <div className={`h-full flex-1 rounded-full ${strength.score >= 2 ? strength.color : 'bg-transparent'}`} />
                                        <div className={`h-full flex-1 rounded-full ${strength.score >= 3 ? strength.color : 'bg-transparent'}`} />
                                    </div>
                                </div>
                            )}
                        </div>

                        <div>
                            <label className="text-xs font-medium text-[#475569] block mb-1.5">
                                Confirm New Password
                            </label>
                            <div className="relative group">
                                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#2572AB] transition-colors duration-200">
                                    <Lock size={18} />
                                </span>
                                <input
                                    type={showConfirmPassword ? 'text' : 'password'}
                                    required
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Re-enter your password"
                                    className="w-full pl-10 pr-10 py-3 bg-[#F8FAFC] border border-slate-200/90 rounded-xl text-[#0F172A] placeholder-slate-400 focus:outline-none focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#2572AB]/15 focus:border-[#2572AB] font-medium text-sm transition-[background-color,border-color,box-shadow] duration-200"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPassword(p => !p)}
                                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-[#0F172A] cursor-pointer transition-colors duration-200"
                                >
                                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        <div>
                            <button
                                type="submit"
                                disabled={loading || !password || !confirmPassword}
                                className="w-full py-3 px-4 border border-transparent text-sm font-semibold rounded-xl text-white bg-[#0F172A] hover:bg-[#2572AB] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#2572AB] disabled:opacity-50 transition-[background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] shadow-[0_10px_24px_-10px_rgba(15,23,42,0.28)] cursor-pointer flex items-center justify-center gap-2"
                            >
                                {loading && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                                {loading ? 'Saving New Password...' : 'Save & Update Password'}
                            </button>
                        </div>

                        <div className="text-center pt-1">
                            <button
                                type="button"
                                onClick={() => {
                                    supabase.auth.signOut().then(() => setHasActiveSession(false))
                                }}
                                className="text-xs text-[#475569] hover:text-[#2572AB] transition-colors duration-200 cursor-pointer"
                            >
                                Not your account? Re-enter OTP code
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    )
}
