import { useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams, useLocation, Link } from 'react-router-dom'
import {
    IconCheck as Check,
    IconAlertCircle as AlertCircle,
    IconMail as Mail,
    IconLock as Lock,
    IconEye as Eye,
    IconEyeOff as EyeOff,
    IconArrowLeft as ArrowLeft,
    IconRefresh as Refresh,
    IconLoader2 as Loader2,
    IconInfoCircle as InfoCircle
} from '@tabler/icons-react'
import { supabase } from '../lib/supabase'
import { isAdminSubdomain } from '../utils/subdomain'
import {
    requestPasswordResetOtp,
    verifyPasswordResetOtp,
    completePasswordResetWithOtp
} from '../services/emailService'
import SEOHead from '../components/common/SEOHead'

const TRANSITION_CURVE =
    'transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]'

export default function ResetPassword() {
    const [searchParams] = useSearchParams()
    const location = useLocation()
    const navigate = useNavigate()

    const navState = (location.state as { email?: string; resetToken?: string } | null) || null

    // Flow states
    const [hasActiveSession, setHasActiveSession] = useState<boolean | null>(null)
    const [resetToken, setResetToken] = useState<string | null>(() => navState?.resetToken || null)
    const [email, setEmail] = useState(() => navState?.email || '')
    const [otpCode, setOtpCode] = useState('')
    const [otpRequested, setOtpRequested] = useState(() => Boolean(navState?.email))
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)

    // UI feedback
    const [requestingOtp, setRequestingOtp] = useState(false)
    const [loading, setLoading] = useState(false)
    const [otpStatus, setOtpStatus] = useState<'idle' | 'checking' | 'valid' | 'invalid'>('idle')
    const [verifiedToken, setVerifiedToken] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [infoMessage, setInfoMessage] = useState<string | null>(null)
    const [success, setSuccess] = useState(false)
    const [resendCooldown, setResendCooldown] = useState(0)

    const otpRefs = useRef<Array<HTMLInputElement | null>>([])
    const verifySeqRef = useRef(0)
    const checkedWrongCodesRef = useRef<Set<string>>(new Set())
    const advanceTimerRef = useRef<number | null>(null)

    useEffect(() => {
        return () => {
            if (advanceTimerRef.current !== null) {
                window.clearTimeout(advanceTimerRef.current)
            }
        }
    }, [])

    // Pre-fill email from query params if available
    useEffect(() => {
        const emailParam = searchParams.get('email')
        if (emailParam && !email) {
            setEmail(emailParam)
            setOtpRequested(true)
        }
    }, [searchParams, email])

    // Resend cooldown timer
    useEffect(() => {
        if (resendCooldown <= 0) return
        const timer = setInterval(() => {
            setResendCooldown((prev) => Math.max(0, prev - 1))
        }, 1000)
        return () => clearInterval(timer)
    }, [resendCooldown])

    // Monitor Supabase Auth state (handles direct reset link clicks & OTP logins)
    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setHasActiveSession(Boolean(session))
        })

        const {
            data: { subscription }
        } = supabase.auth.onAuthStateChange((event, session) => {
            if (event === 'PASSWORD_RECOVERY' || (session && event === 'SIGNED_IN')) {
                setHasActiveSession(true)
                setError(null)
            }
        })

        return () => subscription.unsubscribe()
    }, [])

    const onAdminSubdomain = isAdminSubdomain()
    const isStepTwo = Boolean(hasActiveSession || resetToken)

    const postResetDestination = onAdminSubdomain ? '/login' : hasActiveSession ? '/quick-access' : '/'
    const postResetLabel = onAdminSubdomain
        ? 'Continue to Admin Login'
        : hasActiveSession
          ? 'Open Dashboard'
          : 'Return to Sign In'
    const backDestination = onAdminSubdomain ? '/login' : '/'
    const backLabel = onAdminSubdomain ? 'Back to Admin Login' : 'Back to Homepage'

    // Request or resend 4-digit OTP via email
    const handleRequestOtp = async () => {
        if (!email || !email.includes('@')) {
            setError('Enter a valid email address before requesting a code')
            return
        }

        if (resendCooldown > 0 || requestingOtp || loading) return

        verifySeqRef.current += 1
        if (advanceTimerRef.current !== null) {
            window.clearTimeout(advanceTimerRef.current)
            advanceTimerRef.current = null
        }

        setRequestingOtp(true)
        setError(null)
        setInfoMessage(null)

        try {
            const res = await requestPasswordResetOtp(email.trim())
            if (!res.success) {
                throw new Error(res.error || 'Could not send the 4-digit verification code')
            }

            checkedWrongCodesRef.current.clear()
            setOtpCode('')
            setOtpStatus('idle')
            setVerifiedToken(null)
            setOtpRequested(true)
            setResendCooldown(30)
            setInfoMessage(
                res.message ||
                    `A 4-digit code was sent to ${email.trim()}. Check your inbox or spam folder`
            )
            setTimeout(() => otpRefs.current[0]?.focus(), 50)
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Failed to send verification code'
            console.error('[ResetPassword] Request OTP error:', err)
            setError(message)
        } finally {
            setRequestingOtp(false)
        }
    }

    // Real-time secure server-side verification for 4-digit OTP
    const runOtpVerification = async (targetEmail: string, candidateCode: string) => {
        const trimmedEmail = targetEmail.trim()
        const normalizedEmail = trimmedEmail.toLowerCase()
        const cleanToken = candidateCode.trim()

        if (!/^\d{4}$/.test(cleanToken)) return

        if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            setError('Enter your registered email address above to verify this code')
            return
        }

        if (resetToken || verifiedToken || loading) return

        const checkKey = `${normalizedEmail}:${cleanToken}`
        if (checkedWrongCodesRef.current.has(checkKey)) {
            setOtpStatus('invalid')
            setError('That 4-digit code did not match. Enter a different code or request a new one')
            return
        }

        const seq = ++verifySeqRef.current
        setOtpStatus('checking')
        setError(null)

        try {
            const res = await verifyPasswordResetOtp(trimmedEmail, cleanToken)
            if (seq !== verifySeqRef.current) return

            if (!res.success || !res.resetToken) {
                throw new Error(res.error || 'Invalid or expired 4-digit verification code')
            }

            setOtpStatus('valid')
            setVerifiedToken(res.resetToken)
            setError(null)
            setInfoMessage('4-digit code verified')

            if (advanceTimerRef.current !== null) {
                window.clearTimeout(advanceTimerRef.current)
            }
            advanceTimerRef.current = window.setTimeout(() => {
                setResetToken(res.resetToken!)
                setInfoMessage('Code verified. Choose a new password below')
                advanceTimerRef.current = null
            }, 700)
        } catch (err: unknown) {
            if (seq !== verifySeqRef.current) return
            const message =
                err instanceof Error ? err.message : 'Invalid or expired verification code'
            checkedWrongCodesRef.current.add(checkKey)
            setOtpStatus('invalid')
            setVerifiedToken(null)
            console.error('[ResetPassword] Verify OTP error:', err)
            setError(message)
        }
    }

    // 4-digit segmented OTP input handlers
    const otpDigits = [0, 1, 2, 3].map((idx) => otpCode[idx] || '')

    const resetPendingCheckState = () => {
        verifySeqRef.current += 1
        if (advanceTimerRef.current !== null) {
            window.clearTimeout(advanceTimerRef.current)
            advanceTimerRef.current = null
        }
        if (otpStatus !== 'idle') setOtpStatus('idle')
        if (verifiedToken) setVerifiedToken(null)
        if (error) setError(null)
    }

    const updateOtpAt = (index: number, rawValue: string) => {
        if (otpStatus === 'valid') return
        const cleaned = rawValue.replace(/\D/g, '')

        if (!cleaned) {
            const nextDigits = [...otpDigits]
            nextDigits[index] = ''
            setOtpCode(nextDigits.join(''))
            resetPendingCheckState()
            return
        }

        // Handle multi-digit paste or mobile OTP autofill
        if (cleaned.length > 1) {
            const nextCode = cleaned.slice(0, 4)
            resetPendingCheckState()
            setOtpCode(nextCode)
            const focusIdx = Math.min(nextCode.length, 3)
            otpRefs.current[focusIdx]?.focus()
            if (nextCode.length === 4) {
                void runOtpVerification(email, nextCode)
            }
            return
        }

        const nextDigits = [...otpDigits]
        nextDigits[index] = cleaned
        const nextCode = nextDigits.join('')
        resetPendingCheckState()
        setOtpCode(nextCode)
        if (index < 3) {
            otpRefs.current[index + 1]?.focus()
        }
        if (nextCode.length === 4) {
            void runOtpVerification(email, nextCode)
        }
    }

    const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (otpStatus === 'valid') return
        if (e.key === 'Backspace') {
            if (!otpDigits[index] && index > 0) {
                e.preventDefault()
                const nextDigits = [...otpDigits]
                nextDigits[index - 1] = ''
                resetPendingCheckState()
                setOtpCode(nextDigits.join(''))
                otpRefs.current[index - 1]?.focus()
            }
        } else if (e.key === 'ArrowLeft' && index > 0) {
            e.preventDefault()
            otpRefs.current[index - 1]?.focus()
        } else if (e.key === 'ArrowRight' && index < 3) {
            e.preventDefault()
            otpRefs.current[index + 1]?.focus()
        }
    }

    const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
        if (otpStatus === 'valid') return
        const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4)
        if (!pasted) return
        e.preventDefault()
        resetPendingCheckState()
        setOtpCode(pasted)
        otpRefs.current[Math.min(pasted.length - 1, 3)]?.focus()
        if (pasted.length === 4) {
            void runOtpVerification(email, pasted)
        }
    }

    // Fallback manual submit handler (or skip 700ms preview when already valid)
    const handleVerifyOtp = async (e: React.FormEvent) => {
        e.preventDefault()

        if (otpStatus === 'valid' && verifiedToken) {
            if (advanceTimerRef.current !== null) {
                window.clearTimeout(advanceTimerRef.current)
                advanceTimerRef.current = null
            }
            setResetToken(verifiedToken)
            setInfoMessage('Code verified. Choose a new password below')
            return
        }

        if (!email || !email.includes('@')) {
            setError('Enter your registered email address')
            return
        }

        const cleanToken = otpCode.trim()
        if (!/^\d{4}$/.test(cleanToken)) {
            setError('Enter all 4 digits of your verification code')
            return
        }

        await runOtpVerification(email, cleanToken)
    }

    // Set new password once 4-digit OTP or recovery session is verified
    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault()

        if (password !== confirmPassword) {
            setError('Passwords do not match')
            return
        }

        if (password.length < 8) {
            setError('Password must be at least 8 characters')
            return
        }

        setLoading(true)
        setError(null)
        setInfoMessage(null)

        try {
            if (resetToken) {
                const res = await completePasswordResetWithOtp(email.trim(), resetToken, password)
                if (!res.success) {
                    throw new Error(
                        res.error || 'Could not update password. Request a fresh code and try again'
                    )
                }
            } else {
                const { error: updateError } = await supabase.auth.updateUser({
                    password
                })
                if (updateError) throw updateError
            }

            setSuccess(true)
            setTimeout(() => {
                navigate(postResetDestination)
            }, 3000)
        } catch (err: unknown) {
            const message =
                err instanceof Error
                    ? err.message
                    : 'Could not update password. Your session may have expired'
            console.error('[ResetPassword] Update password error:', err)
            setError(message)
        } finally {
            setLoading(false)
        }
    }

    // Password strength evaluator
    const getPasswordStrength = (pass: string) => {
        if (!pass) return { score: 0, text: '', barColor: 'bg-slate-200', textColor: 'text-[#64748B]' }
        let score = 0
        if (pass.length >= 8) score++
        if (/[A-Z]/.test(pass)) score++
        if (/[0-9]/.test(pass)) score++
        if (/[^A-Za-z0-9]/.test(pass)) score++

        if (score <= 1) return { score: 1, text: 'Weak', barColor: 'bg-[#DC2626]', textColor: 'text-[#DC2626]' }
        if (score === 2) return { score: 2, text: 'Fair', barColor: 'bg-[#D97706]', textColor: 'text-[#D97706]' }
        if (score === 3) return { score: 3, text: 'Good', barColor: 'bg-[#2572AB]', textColor: 'text-[#2572AB]' }
        return { score: 4, text: 'Strong', barColor: 'bg-[#16A34A]', textColor: 'text-[#16A34A]' }
    }

    const strength = getPasswordStrength(password)
    const passwordsMatch = Boolean(confirmPassword && password === confirmPassword)

    if (success) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] text-[#0F172A] px-4 py-12 relative overflow-hidden">
                <SEOHead title="Password Reset Success | ICST Chowberia" noindex={true} />

                <div
                    className="absolute inset-0 pointer-events-none opacity-45"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, rgba(15, 23, 42, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.035) 1px, transparent 1px)',
                        backgroundSize: '48px 48px'
                    }}
                    aria-hidden="true"
                />

                <div className="w-full max-w-[440px] relative z-10">
                    <div className="flex items-center justify-between mb-4 px-1">
                        <span className="text-sm font-semibold text-[#0F172A] tracking-tight">
                            ICST Connect
                        </span>
                        <span className="text-xs text-[#64748B]">
                            {onAdminSubdomain ? 'Admin Portal' : 'Account Security'}
                        </span>
                    </div>

                    <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-12px_rgba(15,23,42,0.08)]">
                        <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-[#16A34A] flex items-center justify-center mb-5">
                            <Check size={20} strokeWidth={2} />
                        </div>

                        <h1 className="text-2xl font-semibold text-[#0F172A] tracking-[-0.02em] leading-tight">
                            Password updated
                        </h1>
                        <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                            Your new password is active. You will be redirected automatically in a moment.
                        </p>

                        <div className="mt-6 pt-5 border-t border-slate-100">
                            <Link
                                to={postResetDestination}
                                className={`w-full h-11 px-4 rounded-xl bg-[#0F172A] hover:bg-[#2572AB] active:scale-[0.985] text-white text-sm font-medium inline-flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.08)] no-underline ${TRANSITION_CURVE}`}
                            >
                                {postResetLabel}
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] text-[#0F172A] px-4 py-10 sm:py-12 relative overflow-hidden">
            <SEOHead title="Reset Your Password | ICST Chowberia" noindex={true} />

            {/* Drafting Grid Canvas */}
            <div
                className="absolute inset-0 pointer-events-none opacity-45"
                style={{
                    backgroundImage:
                        'linear-gradient(to right, rgba(15, 23, 42, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.035) 1px, transparent 1px)',
                    backgroundSize: '48px 48px'
                }}
                aria-hidden="true"
            />

            <div className="w-full max-w-[440px] relative z-10">
                {/* Quiet Navigation & Context Header */}
                <div className="flex items-center justify-between mb-4 px-1">
                    <Link
                        to={backDestination}
                        className={`inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#0F172A] no-underline ${TRANSITION_CURVE}`}
                    >
                        <ArrowLeft size={15} strokeWidth={1.75} />
                        <span>{backLabel}</span>
                    </Link>

                    <span className="text-xs font-medium text-[#64748B]">
                        {onAdminSubdomain ? 'ICST Admin Recovery' : 'ICST Connect'}
                    </span>
                </div>

                {/* Main Card Surface */}
                <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-12px_rgba(15,23,42,0.08)]">
                    {/* Two-step progress track */}
                    <div className="grid grid-cols-2 gap-3 mb-6" aria-label="Reset progress">
                        <div>
                            <div
                                className={`h-1 rounded-full mb-2 ${
                                    isStepTwo ? 'bg-[#16A34A]' : 'bg-[#2572AB]'
                                }`}
                            />
                            <div className="flex items-center gap-1.5 text-xs">
                                <span
                                    className={`font-medium tabular-nums ${
                                        isStepTwo ? 'text-[#16A34A]' : 'text-[#0F172A]'
                                    }`}
                                >
                                    01
                                </span>
                                <span className={isStepTwo ? 'text-[#475569]' : 'font-medium text-[#0F172A]'}>
                                    Verify email
                                </span>
                            </div>
                        </div>

                        <div>
                            <div
                                className={`h-1 rounded-full mb-2 ${
                                    isStepTwo ? 'bg-[#2572AB]' : 'bg-slate-200'
                                }`}
                            />
                            <div className="flex items-center gap-1.5 text-xs">
                                <span
                                    className={`font-medium tabular-nums ${
                                        isStepTwo ? 'text-[#0F172A]' : 'text-[#64748B]'
                                    }`}
                                >
                                    02
                                </span>
                                <span className={isStepTwo ? 'font-medium text-[#0F172A]' : 'text-[#64748B]'}>
                                    New password
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Left-aligned Header */}
                    <div className="mb-6">
                        <h1 className="text-2xl font-semibold text-[#0F172A] tracking-[-0.02em] leading-tight">
                            {isStepTwo ? 'Choose a new password' : 'Reset password'}
                        </h1>
                        <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
                            {isStepTwo
                                ? 'Set a new password with at least 8 characters for your account'
                                : 'Enter your registered email address and the 4-digit verification code'}
                        </p>
                    </div>

                    {/* Inline Feedback Banners */}
                    {infoMessage && (
                        <div
                            role="status"
                            className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl text-sm bg-[#F4F8FD] text-[#1E5E91] border border-[#2572AB]/20"
                        >
                            <InfoCircle size={18} strokeWidth={1.75} className="shrink-0 mt-0.5 text-[#2572AB]" />
                            <span className="leading-snug">{infoMessage}</span>
                        </div>
                    )}

                    {error && (
                        <div
                            role="alert"
                            className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl text-sm bg-red-50/90 text-[#DC2626] border border-red-200"
                        >
                            <AlertCircle size={18} strokeWidth={1.75} className="shrink-0 mt-0.5 text-[#DC2626]" />
                            <span className="leading-snug">{error}</span>
                        </div>
                    )}

                    {!isStepTwo ? (
                        <form className="space-y-5" onSubmit={handleVerifyOtp}>
                            {/* Email + Send/Resend Code */}
                            <div>
                                <label
                                    htmlFor="reset-email"
                                    className="block text-[13px] font-medium text-[#0F172A] mb-2"
                                >
                                    Email address
                                </label>
                                <div className="flex items-stretch gap-2">
                                    <div className="relative flex-1 group">
                                        <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#64748B] group-focus-within:text-[#2572AB] transition-colors duration-150">
                                            <Mail size={18} strokeWidth={1.75} />
                                        </span>
                                        <input
                                            id="reset-email"
                                            type="email"
                                            autoComplete="email"
                                            required
                                            value={email}
                                            onChange={(e) => {
                                                setEmail(e.target.value)
                                                if (!isStepTwo) resetPendingCheckState()
                                            }}
                                            placeholder={onAdminSubdomain ? 'admin@icstconnect.in' : 'you@example.com'}
                                            className={`w-full h-11 pl-10 pr-3.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm font-medium text-[#0F172A] placeholder:text-[#64748B]/70 focus:outline-none focus:bg-[#FFFFFF] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                                        />
                                    </div>

                                    <button
                                        type="button"
                                        disabled={resendCooldown > 0 || requestingOtp || loading || !email.includes('@')}
                                        onClick={handleRequestOtp}
                                        className={`shrink-0 h-11 px-3.5 rounded-xl border text-xs sm:text-[13px] font-medium inline-flex items-center justify-center gap-1.5 tabular-nums cursor-pointer disabled:cursor-not-allowed ${
                                            resendCooldown > 0
                                                ? 'bg-[#F8FAFC] border-slate-200 text-[#64748B]'
                                                : !otpRequested && email.includes('@')
                                                  ? 'bg-[#F4F8FD] border-[#2572AB]/40 text-[#1E5E91] hover:bg-[#E8F1FB]'
                                                  : 'bg-[#FFFFFF] border-slate-200 text-[#0F172A] hover:bg-[#F8FAFC] hover:border-slate-300 disabled:bg-[#F8FAFC] disabled:text-slate-400 disabled:border-slate-200'
                                        } ${TRANSITION_CURVE}`}
                                    >
                                        {requestingOtp ? (
                                            <Loader2 size={15} strokeWidth={1.75} className="animate-spin" />
                                        ) : (
                                            <Refresh size={15} strokeWidth={1.75} />
                                        )}
                                        <span>
                                            {requestingOtp
                                                ? 'Sending'
                                                : resendCooldown > 0
                                                  ? `${resendCooldown}s`
                                                  : otpRequested
                                                    ? 'Resend'
                                                    : 'Send code'}
                                        </span>
                                    </button>
                                </div>
                            </div>

                            {/* 4-Digit Segmented OTP Input */}
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label
                                        htmlFor="otp-digit-0"
                                        className="block text-[13px] font-medium text-[#0F172A]"
                                    >
                                        4-digit verification code
                                    </label>
                                    <div className="flex items-center gap-3">
                                        {otpStatus === 'checking' && (
                                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2572AB]">
                                                <Loader2 size={13} strokeWidth={2} className="animate-spin" />
                                                Checking
                                            </span>
                                        )}
                                        {otpStatus === 'valid' && (
                                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#16A34A]">
                                                <Check size={14} strokeWidth={2} />
                                                Verified
                                            </span>
                                        )}
                                        {otpStatus === 'invalid' && (
                                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#DC2626]">
                                                <AlertCircle size={13} strokeWidth={2} />
                                                Incorrect code
                                            </span>
                                        )}
                                        {otpCode.length > 0 && otpStatus !== 'valid' && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    resetPendingCheckState()
                                                    setOtpCode('')
                                                    otpRefs.current[0]?.focus()
                                                }}
                                                className={`text-xs font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer ${TRANSITION_CURVE}`}
                                            >
                                                Clear
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-4 gap-3" role="group" aria-label="4-digit verification code">
                                    {otpDigits.map((digit, index) => {
                                        const stateClasses =
                                            otpStatus === 'valid'
                                                ? 'bg-emerald-50/80 border-[#16A34A] text-[#15803D] ring-2 ring-[#16A34A]/15'
                                                : otpStatus === 'invalid'
                                                  ? 'bg-red-50/80 border-[#DC2626] text-[#DC2626] ring-2 ring-[#DC2626]/15 focus:border-[#DC2626] focus:ring-[#DC2626]/20'
                                                  : otpStatus === 'checking'
                                                    ? 'bg-[#F4F8FD] border-[#2572AB]/50 text-[#0F172A]'
                                                    : digit
                                                      ? 'bg-[#FFFFFF] border-slate-300 text-[#0F172A] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15'
                                                      : 'bg-[#F8FAFC] border-slate-200 text-[#0F172A] placeholder:text-slate-300 focus:bg-[#FFFFFF] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15'

                                        return (
                                            <input
                                                key={index}
                                                id={`otp-digit-${index}`}
                                                ref={(el) => {
                                                    otpRefs.current[index] = el
                                                }}
                                                type="text"
                                                inputMode="numeric"
                                                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                                                aria-label={`Verification digit ${index + 1} of 4`}
                                                aria-invalid={otpStatus === 'invalid'}
                                                readOnly={otpStatus === 'checking' || otpStatus === 'valid'}
                                                maxLength={4}
                                                value={digit}
                                                onChange={(e) => updateOtpAt(index, e.target.value)}
                                                onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                                onPaste={handleOtpPaste}
                                                placeholder="·"
                                                className={`h-14 w-full rounded-xl border text-center text-xl font-semibold tabular-nums focus:outline-none ${stateClasses} ${TRANSITION_CURVE}`}
                                            />
                                        )
                                    })}
                                </div>

                                <p className="mt-2 text-xs text-[#64748B] leading-relaxed">
                                    Check your inbox or spam folder if the code does not arrive within a minute
                                </p>
                            </div>

                            {/* Submit Verify */}
                            <div className="pt-1">
                                <button
                                    type="submit"
                                    disabled={
                                        loading ||
                                        otpStatus === 'checking' ||
                                        otpStatus === 'invalid' ||
                                        otpCode.length !== 4
                                    }
                                    className={`w-full h-11 px-4 rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed border ${
                                        otpStatus === 'valid'
                                            ? 'bg-[#16A34A] hover:bg-[#15803D] text-white border-transparent shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_1px_2px_rgba(22,163,74,0.2)]'
                                            : otpCode.length === 4 &&
                                                otpStatus !== 'checking' &&
                                                otpStatus !== 'invalid' &&
                                                !loading
                                              ? 'bg-[#0F172A] hover:bg-[#2572AB] active:scale-[0.985] text-white border-transparent shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.08)]'
                                              : 'bg-slate-100 text-slate-400 border-slate-200 shadow-none'
                                    } ${TRANSITION_CURVE}`}
                                >
                                    {(loading || otpStatus === 'checking') && (
                                        <Loader2 size={16} strokeWidth={1.75} className="animate-spin" />
                                    )}
                                    {otpStatus === 'valid' && <Check size={16} strokeWidth={2} />}
                                    <span>
                                        {otpStatus === 'checking'
                                            ? 'Checking code'
                                            : otpStatus === 'valid'
                                              ? 'Code verified'
                                              : 'Verify and continue'}
                                    </span>
                                </button>
                            </div>
                        </form>
                    ) : (
                        <form className="space-y-5" onSubmit={handleResetPassword}>
                            {email && (
                                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs">
                                    <div className="min-w-0">
                                        <span className="text-[#64748B]">Account </span>
                                        <span className="font-medium text-[#0F172A] truncate">{email}</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            resetPendingCheckState()
                                            setResetToken(null)
                                            setOtpCode('')
                                            setInfoMessage(null)
                                            setError(null)
                                            supabase.auth.signOut().then(() => setHasActiveSession(false))
                                        }}
                                        className={`shrink-0 font-medium text-[#2572AB] hover:text-[#1E5E91] cursor-pointer ${TRANSITION_CURVE}`}
                                    >
                                        Change
                                    </button>
                                </div>
                            )}

                            {/* New Password */}
                            <div>
                                <label
                                    htmlFor="new-password"
                                    className="block text-[13px] font-medium text-[#0F172A] mb-2"
                                >
                                    New password
                                </label>
                                <div className="relative group">
                                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#64748B] group-focus-within:text-[#2572AB] transition-colors duration-150">
                                        <Lock size={18} strokeWidth={1.75} />
                                    </span>
                                    <input
                                        id="new-password"
                                        type={showPassword ? 'text' : 'password'}
                                        autoComplete="new-password"
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Minimum 8 characters"
                                        className={`w-full h-11 pl-10 pr-11 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm font-medium text-[#0F172A] placeholder:text-[#64748B]/70 focus:outline-none focus:bg-[#FFFFFF] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                                    />
                                    <button
                                        type="button"
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                        onClick={() => setShowPassword((p) => !p)}
                                        className={`absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#64748B] hover:text-[#0F172A] cursor-pointer ${TRANSITION_CURVE}`}
                                    >
                                        {showPassword ? (
                                            <EyeOff size={18} strokeWidth={1.75} />
                                        ) : (
                                            <Eye size={18} strokeWidth={1.75} />
                                        )}
                                    </button>
                                </div>

                                {password && (
                                    <div className="mt-2.5">
                                        <div className="flex items-center justify-between text-xs mb-1.5">
                                            <span className="text-[#64748B]">Strength</span>
                                            <span className={`font-medium ${strength.textColor}`}>{strength.text}</span>
                                        </div>
                                        <div className="grid grid-cols-4 gap-1.5">
                                            {[1, 2, 3, 4].map((level) => (
                                                <div
                                                    key={level}
                                                    className={`h-1 rounded-full ${
                                                        strength.score >= level ? strength.barColor : 'bg-slate-200'
                                                    }`}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Confirm New Password */}
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label
                                        htmlFor="confirm-password"
                                        className="block text-[13px] font-medium text-[#0F172A]"
                                    >
                                        Confirm new password
                                    </label>
                                    {confirmPassword && (
                                        <span
                                            className={`text-xs font-medium ${
                                                passwordsMatch ? 'text-[#16A34A]' : 'text-[#DC2626]'
                                            }`}
                                        >
                                            {passwordsMatch ? 'Matches' : 'Does not match'}
                                        </span>
                                    )}
                                </div>
                                <div className="relative group">
                                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#64748B] group-focus-within:text-[#2572AB] transition-colors duration-150">
                                        <Lock size={18} strokeWidth={1.75} />
                                    </span>
                                    <input
                                        id="confirm-password"
                                        type={showConfirmPassword ? 'text' : 'password'}
                                        autoComplete="new-password"
                                        required
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        placeholder="Re-enter new password"
                                        className={`w-full h-11 pl-10 pr-11 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm font-medium text-[#0F172A] placeholder:text-[#64748B]/70 focus:outline-none focus:bg-[#FFFFFF] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                                    />
                                    <button
                                        type="button"
                                        aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                                        onClick={() => setShowConfirmPassword((p) => !p)}
                                        className={`absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#64748B] hover:text-[#0F172A] cursor-pointer ${TRANSITION_CURVE}`}
                                    >
                                        {showConfirmPassword ? (
                                            <EyeOff size={18} strokeWidth={1.75} />
                                        ) : (
                                            <Eye size={18} strokeWidth={1.75} />
                                        )}
                                    </button>
                                </div>
                            </div>

                            <div className="pt-1">
                                <button
                                    type="submit"
                                    disabled={loading || !password || !confirmPassword}
                                    className={`w-full h-11 px-4 rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed border ${
                                        password && confirmPassword && !loading
                                            ? 'bg-[#0F172A] hover:bg-[#2572AB] active:scale-[0.985] text-white border-transparent shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.08)]'
                                            : 'bg-slate-100 text-slate-400 border-slate-200 shadow-none'
                                    } ${TRANSITION_CURVE}`}
                                >
                                    {loading && <Loader2 size={16} strokeWidth={1.75} className="animate-spin" />}
                                    <span>{loading ? 'Updating password' : 'Update password'}</span>
                                </button>
                            </div>

                            {!email && (
                                <div className="text-center pt-1">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            resetPendingCheckState()
                                            setResetToken(null)
                                            setOtpCode('')
                                            supabase.auth.signOut().then(() => setHasActiveSession(false))
                                        }}
                                        className={`text-xs font-medium text-[#64748B] hover:text-[#2572AB] cursor-pointer ${TRANSITION_CURVE}`}
                                    >
                                        Use a different account
                                    </button>
                                </div>
                            )}
                        </form>
                    )}
                </div>
            </div>
        </div>
    )
}
