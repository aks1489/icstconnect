import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../lib/supabase'
import { useNavigate, Link } from 'react-router-dom'
import {
    IconX as X,
    IconCheck as Check,
    IconMail as Mail,
    IconLock as Lock,
    IconAlertCircle as AlertCircle,
    IconInfoCircle as InfoCircle,
    IconUser as User,
    IconEye as Eye,
    IconEyeOff as EyeOff,
    IconArrowLeft as ArrowLeft,
    IconRefresh as Refresh,
    IconLoader2 as Loader2
} from '@tabler/icons-react'
import {
    sendEmail,
    requestPasswordResetOtp,
    verifyPasswordResetOtp,
    completePasswordResetWithOtp
} from '../../services/emailService'

interface AuthModalProps {
    isOpen: boolean
    onClose: () => void
}

const TRANSITION_CURVE =
    'transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]'

export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
    const [isLogin, setIsLogin] = useState(true)
    const [isForgotPassword, setIsForgotPassword] = useState(false)
    const [showOtpInput, setShowOtpInput] = useState(false)
    const [isSettingNewPassword, setIsSettingNewPassword] = useState(false)
    const [verificationSuccess, setVerificationSuccess] = useState(false)

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [fullName, setFullName] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmNewPassword, setConfirmNewPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [showNewPassword, setShowNewPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)

    const [otpCode, setOtpCode] = useState('')
    const [otpStatus, setOtpStatus] = useState<'idle' | 'checking' | 'valid' | 'invalid'>('idle')
    const [localOtpTracker, setLocalOtpTracker] = useState<string | null>(null)
    const [recoveryResetToken, setRecoveryResetToken] = useState<string | null>(null)
    const [otpType, setOtpType] = useState<'signup' | 'recovery' | null>(null)

    const [loading, setLoading] = useState(false)
    const [resending, setResending] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [infoMessage, setInfoMessage] = useState<string | null>(null)
    const [resendCooldown, setResendCooldown] = useState(0)

    const navigate = useNavigate()
    const otpRefs = useRef<Array<HTMLInputElement | null>>([])
    const verifySeqRef = useRef(0)
    const checkedWrongCodesRef = useRef<Set<string>>(new Set())
    const advanceTimerRef = useRef<number | null>(null)

    const clearAdvanceTimer = () => {
        if (advanceTimerRef.current !== null) {
            window.clearTimeout(advanceTimerRef.current)
            advanceTimerRef.current = null
        }
    }

    useEffect(() => {
        return () => clearAdvanceTimer()
    }, [])

    // Escape key closes dialog
    useEffect(() => {
        if (!isOpen) return
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose()
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isOpen, onClose])

    // Countdown timer for OTP resend cooldown
    useEffect(() => {
        if (resendCooldown <= 0) return
        const timer = setInterval(() => {
            setResendCooldown((prev) => Math.max(0, prev - 1))
        }, 1000)
        return () => clearInterval(timer)
    }, [resendCooldown])

    // Reset transient flow states when modal opens
    useEffect(() => {
        if (!isOpen) return
        clearAdvanceTimer()
        verifySeqRef.current += 1
        checkedWrongCodesRef.current.clear()
        setError(null)
        setInfoMessage(null)
        setIsForgotPassword(false)
        setShowOtpInput(false)
        setIsSettingNewPassword(false)
        setVerificationSuccess(false)
        setOtpCode('')
        setOtpStatus('idle')
        setOtpType(null)
        setRecoveryResetToken(null)
        setNewPassword('')
        setConfirmNewPassword('')
        setResendCooldown(0)
    }, [isOpen])

    // Auto-focus first OTP box when entering OTP view
    useEffect(() => {
        if (isOpen && showOtpInput && !verificationSuccess) {
            const t = window.setTimeout(() => otpRefs.current[0]?.focus(), 60)
            return () => window.clearTimeout(t)
        }
    }, [isOpen, showOtpInput, verificationSuccess])

    if (!isOpen) return null

    const resetPendingOtpCheck = () => {
        verifySeqRef.current += 1
        clearAdvanceTimer()
        if (otpStatus !== 'idle') setOtpStatus('idle')
        if (error) setError(null)
    }

    const completeStudentSignup = async () => {
        setLoading(true)
        setError(null)
        try {
            const { data, error: signUpError } = await supabase.auth.signUp({
                email: email.trim(),
                password,
                options: { data: { full_name: fullName.trim() } }
            })
            if (signUpError) throw signUpError

            if (data.session) {
                const { data: profileCheck } = await supabase
                    .from('profiles')
                    .select('full_name, address, pincode, dob')
                    .eq('id', data.user?.id)
                    .maybeSingle()

                const isComplete = Boolean(
                    profileCheck &&
                        profileCheck.full_name &&
                        profileCheck.address &&
                        profileCheck.pincode &&
                        profileCheck.dob
                )

                navigate(isComplete ? '/quick-access' : '/student/complete-profile')
                onClose()
            } else {
                setShowOtpInput(false)
                setVerificationSuccess(true)
            }
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Unable to complete registration'
            setOtpStatus('invalid')
            setError(msg)
        } finally {
            setLoading(false)
        }
    }

    // Real-time 4-digit OTP check (secure server check for recovery; instant check for signup)
    const runOtpVerification = async (candidateCode: string) => {
        const cleanOtp = candidateCode.trim()
        const cleanEmail = email.trim().toLowerCase()

        if (!/^\d{4}$/.test(cleanOtp) || !otpType) return
        if (otpStatus === 'checking' || otpStatus === 'valid' || loading) return

        const checkKey = `${otpType}:${cleanEmail}:${cleanOtp}`
        if (checkedWrongCodesRef.current.has(checkKey)) {
            setOtpStatus('invalid')
            setError('That 4-digit code did not match. Enter a new code or resend')
            return
        }

        const seq = ++verifySeqRef.current
        setOtpStatus('checking')
        setError(null)

        try {
            if (otpType === 'signup') {
                if (cleanOtp !== localOtpTracker) {
                    throw new Error('Invalid 4-digit verification code')
                }

                setOtpStatus('valid')
                setInfoMessage('Code verified. Creating your student account')
                clearAdvanceTimer()
                advanceTimerRef.current = window.setTimeout(() => {
                    void completeStudentSignup()
                    advanceTimerRef.current = null
                }, 600)
                return
            }

            // Student-scoped server-side HMAC verification
            const res = await verifyPasswordResetOtp(email.trim(), cleanOtp, 'student')
            if (seq !== verifySeqRef.current) return

            if (!res.success || !res.resetToken) {
                throw new Error(res.error || 'Invalid or expired 4-digit code')
            }

            setOtpStatus('valid')
            setRecoveryResetToken(res.resetToken)
            setError(null)
            setInfoMessage('4-digit code verified')

            clearAdvanceTimer()
            advanceTimerRef.current = window.setTimeout(() => {
                setShowOtpInput(false)
                setIsSettingNewPassword(true)
                setInfoMessage('Choose a new password for your student account')
                advanceTimerRef.current = null
            }, 650)
        } catch (err: unknown) {
            if (seq !== verifySeqRef.current) return
            const message = err instanceof Error ? err.message : 'Invalid verification code'
            checkedWrongCodesRef.current.add(checkKey)
            setOtpStatus('invalid')
            setError(message)
        }
    }

    // 4-digit segmented OTP handlers
    const otpDigits = [0, 1, 2, 3].map((idx) => otpCode[idx] || '')

    const updateOtpAt = (index: number, rawValue: string) => {
        if (otpStatus === 'valid' || otpStatus === 'checking') return
        const cleaned = rawValue.replace(/\D/g, '')

        if (!cleaned) {
            const next = [...otpDigits]
            next[index] = ''
            resetPendingOtpCheck()
            setOtpCode(next.join(''))
            return
        }

        if (cleaned.length > 1) {
            const nextCode = cleaned.slice(0, 4)
            resetPendingOtpCheck()
            setOtpCode(nextCode)
            otpRefs.current[Math.min(nextCode.length, 3)]?.focus()
            if (nextCode.length === 4) {
                void runOtpVerification(nextCode)
            }
            return
        }

        const next = [...otpDigits]
        next[index] = cleaned
        const nextCode = next.join('')
        resetPendingOtpCheck()
        setOtpCode(nextCode)
        if (index < 3) {
            otpRefs.current[index + 1]?.focus()
        }
        if (nextCode.length === 4) {
            void runOtpVerification(nextCode)
        }
    }

    const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (otpStatus === 'valid' || otpStatus === 'checking') return
        if (e.key === 'Backspace') {
            if (!otpDigits[index] && index > 0) {
                e.preventDefault()
                const next = [...otpDigits]
                next[index - 1] = ''
                resetPendingOtpCheck()
                setOtpCode(next.join(''))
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
        if (otpStatus === 'valid' || otpStatus === 'checking') return
        const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4)
        if (!pasted) return
        e.preventDefault()
        resetPendingOtpCheck()
        setOtpCode(pasted)
        otpRefs.current[Math.min(pasted.length - 1, 3)]?.focus()
        if (pasted.length === 4) {
            void runOtpVerification(pasted)
        }
    }

    const handleResendOtp = async () => {
        if (resendCooldown > 0 || resending || loading) return
        setResending(true)
        setError(null)
        setInfoMessage(null)
        verifySeqRef.current += 1
        clearAdvanceTimer()

        try {
            if (otpType === 'signup') {
                const newOtp = Math.floor(1000 + Math.random() * 9000).toString()
                const emailResult = await sendEmail({
                    to: email.trim(),
                    subject: 'Verify your ICST Connect Account',
                    html: `
                        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
                            <div style="background: linear-gradient(135deg, #0a192f 0%, #2572ab 100%); padding: 28px 24px; text-align: center; color: #ffffff;">
                                <h1 style="margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">ICST Connect</h1>
                                <p style="margin: 6px 0 0 0; font-size: 13px; opacity: 0.9;">Institute of Computer Science & Technology</p>
                            </div>
                            <div style="padding: 28px 24px;">
                                <h2 style="margin: 0 0 12px 0; color: #0f172a; font-size: 18px; font-weight: 700;">Account Verification Code</h2>
                                <p style="margin: 0 0 16px 0; color: #475569; font-size: 14px; line-height: 1.5;">Hi <strong>${fullName || 'Student'}</strong>,</p>
                                <p style="margin: 0 0 20px 0; color: #475569; font-size: 14px; line-height: 1.5;">Your new 4-digit verification code to join ICST Connect is:</p>
                                <div style="text-align: center; margin: 24px 0;">
                                    <div style="display: inline-block; font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #2572ab; background: #eff6ff; padding: 14px 28px; border-radius: 12px; border: 1px solid #bfdbfe; font-family: monospace;">
                                        ${newOtp}
                                    </div>
                                </div>
                                <p style="margin: 20px 0 0 0; color: #64748b; font-size: 12px; line-height: 1.5;">
                                    Enter this code in the portal to create your student account.
                                </p>
                            </div>
                            <div style="background: #f8fafc; padding: 16px 24px; text-align: center; border-top: 1px solid #e2e8f0;">
                                <p style="margin: 0; font-size: 11px; color: #94a3b8;">ICST Chowberia • Vill & P.O. Chowberia, North 24 Parganas, WB 743273</p>
                            </div>
                        </div>
                    `
                })

                if (!emailResult.success) {
                    throw new Error(emailResult.error || 'Failed to resend verification code')
                }

                setLocalOtpTracker(newOtp)
            } else if (otpType === 'recovery') {
                const res = await requestPasswordResetOtp(email.trim(), 'student')
                if (!res.success) {
                    throw new Error(res.error || 'Failed to resend 4-digit verification code')
                }
            }

            checkedWrongCodesRef.current.clear()
            setOtpCode('')
            setOtpStatus('idle')
            setResendCooldown(30)
            setInfoMessage(`A fresh 4-digit code was sent to ${email.trim()}`)
            setTimeout(() => otpRefs.current[0]?.focus(), 50)
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Failed to resend code'
            setError(msg)
        } finally {
            setResending(false)
        }
    }

    const checkUserExists = async (targetEmail: string): Promise<boolean> => {
        try {
            const { data, error: queryErr } = await supabase
                .from('profiles')
                .select('id')
                .eq('email', targetEmail.trim())
                .maybeSingle()

            if (queryErr) return true
            return Boolean(data)
        } catch {
            return true
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (showOtpInput) {
            if (otpStatus === 'valid') {
                clearAdvanceTimer()
                if (otpType === 'recovery' && recoveryResetToken) {
                    setShowOtpInput(false)
                    setIsSettingNewPassword(true)
                    setInfoMessage('Choose a new password for your student account')
                } else if (otpType === 'signup') {
                    await completeStudentSignup()
                }
                return
            }
            await runOtpVerification(otpCode)
            return
        }

        if (isSettingNewPassword) {
            if (newPassword !== confirmNewPassword) {
                setError('Passwords do not match')
                return
            }
            if (newPassword.length < 8) {
                setError('Password must be at least 8 characters')
                return
            }
            if (!recoveryResetToken) {
                setError('Verification session expired. Request a new 4-digit code')
                return
            }

            setLoading(true)
            setError(null)
            try {
                const res = await completePasswordResetWithOtp(
                    email.trim(),
                    recoveryResetToken,
                    newPassword,
                    'student'
                )
                if (!res.success) {
                    throw new Error(res.error || 'Could not update password')
                }
                setIsSettingNewPassword(false)
                setVerificationSuccess(true)
                setInfoMessage(null)
            } catch (err: unknown) {
                const msg = err instanceof Error ? err.message : 'Could not update password'
                setError(msg)
            } finally {
                setLoading(false)
            }
            return
        }

        setLoading(true)
        setError(null)
        setInfoMessage(null)

        try {
            if (isForgotPassword) {
                // Strictly student-only on backend via scope: 'student'
                const res = await requestPasswordResetOtp(email.trim(), 'student')
                if (!res.success) {
                    throw new Error(res.error || 'Failed to send 4-digit verification code')
                }

                checkedWrongCodesRef.current.clear()
                setOtpCode('')
                setOtpStatus('idle')
                setOtpType('recovery')
                setShowOtpInput(true)
                setResendCooldown(30)
                setInfoMessage(
                    res.message ||
                        `A 4-digit code was sent to ${email.trim()}. Check your inbox or spam folder`
                )
            } else if (isLogin) {
                const { data, error: signInErr } = await supabase.auth.signInWithPassword({
                    email: email.trim(),
                    password
                })

                if (signInErr) {
                    if (signInErr.message === 'Invalid login credentials') {
                        const exists = await checkUserExists(email)
                        if (!exists) {
                            throw new Error('No student account found for this email. Sign up to register')
                        }
                    }
                    throw signInErr
                }

                // Strict Student-Only Login Enforcement (blocks admin, super_admin, teacher, staff)
                const { data: profile, error: profileError } = await supabase
                    .from('profiles')
                    .select('role')
                    .eq('id', data.user.id)
                    .maybeSingle()

                if (profileError) {
                    await supabase.auth.signOut()
                    throw new Error('Unable to verify account access. Please try again')
                }

                const normalizedRole =
                    typeof profile?.role === 'string' ? profile.role.trim().toLowerCase() : ''

                if (normalizedRole && normalizedRole !== 'student') {
                    await supabase.auth.signOut()
                    throw new Error(
                        'Student login only. Staff and administrator accounts cannot sign in from this dialog'
                    )
                }

                if (data.user && !data.user.email_confirmed_at) {
                    await supabase.auth.signOut()
                    throw new Error('Confirm your email address before signing in')
                }

                navigate('/quick-access')
                onClose()
            } else {
                if (password.length < 8) {
                    setError('Password must be at least 8 characters')
                    setLoading(false)
                    return
                }

                const newOtp = Math.floor(1000 + Math.random() * 9000).toString()
                const emailResult = await sendEmail({
                    to: email.trim(),
                    subject: 'Verify your ICST Connect Account',
                    html: `
                        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
                            <div style="background: linear-gradient(135deg, #0a192f 0%, #2572ab 100%); padding: 28px 24px; text-align: center; color: #ffffff;">
                                <h1 style="margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">ICST Connect</h1>
                                <p style="margin: 6px 0 0 0; font-size: 13px; opacity: 0.9;">Institute of Computer Science & Technology</p>
                            </div>
                            <div style="padding: 28px 24px;">
                                <h2 style="margin: 0 0 12px 0; color: #0f172a; font-size: 18px; font-weight: 700;">Account Verification</h2>
                                <p style="margin: 0 0 16px 0; color: #475569; font-size: 14px; line-height: 1.5;">Hi <strong>${fullName.trim()}</strong>,</p>
                                <p style="margin: 0 0 20px 0; color: #475569; font-size: 14px; line-height: 1.5;">Your 4-digit verification code to join ICST Connect is:</p>
                                <div style="text-align: center; margin: 24px 0;">
                                    <div style="display: inline-block; font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #2572ab; background: #eff6ff; padding: 14px 28px; border-radius: 12px; border: 1px solid #bfdbfe; font-family: monospace;">
                                        ${newOtp}
                                    </div>
                                </div>
                                <p style="margin: 20px 0 0 0; color: #64748b; font-size: 12px; line-height: 1.5;">
                                    Enter this code in the portal to create your student account.
                                </p>
                            </div>
                            <div style="background: #f8fafc; padding: 16px 24px; text-align: center; border-top: 1px solid #e2e8f0;">
                                <p style="margin: 0; font-size: 11px; color: #94a3b8;">ICST Chowberia • Vill & P.O. Chowberia, North 24 Parganas, WB 743273</p>
                            </div>
                        </div>
                    `
                })

                if (!emailResult.success) {
                    throw new Error(
                        `Failed to deliver verification code: ${emailResult.error || 'Check email address and try again'}`
                    )
                }

                checkedWrongCodesRef.current.clear()
                setLocalOtpTracker(newOtp)
                setOtpCode('')
                setOtpStatus('idle')
                setResendCooldown(30)
                setOtpType('signup')
                setShowOtpInput(true)
                setInfoMessage(`4-digit code sent to ${email.trim()}. Check your inbox or spam folder`)
            }
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Something went wrong'
            if (!msg.includes('Student login only') && !msg.includes('student accounts only')) {
                console.error('Auth Error:', err)
            }
            const friendly =
                msg.includes('User already registered') || msg.includes('unique constraint')
                    ? 'An account already exists with this email. Sign in instead'
                    : msg
            setError(friendly)
        } finally {
            setLoading(false)
        }
    }

    const handleTabChange = (nextLogin: boolean) => {
        setIsLogin(nextLogin)
        setIsForgotPassword(false)
        setShowOtpInput(false)
        setIsSettingNewPassword(false)
        setVerificationSuccess(false)
        setError(null)
        setInfoMessage(null)
    }

    const handleReturnToSignIn = () => {
        clearAdvanceTimer()
        verifySeqRef.current += 1
        setVerificationSuccess(false)
        setIsSettingNewPassword(false)
        setShowOtpInput(false)
        setIsForgotPassword(false)
        setIsLogin(true)
        setPassword('')
        setNewPassword('')
        setConfirmNewPassword('')
        setOtpCode('')
        setOtpStatus('idle')
        setRecoveryResetToken(null)
        setError(null)
        setInfoMessage(null)
    }

    const headerTitle = verificationSuccess
        ? otpType === 'recovery'
            ? 'Password updated'
            : 'Account verified'
        : isSettingNewPassword
          ? 'Choose a new password'
          : showOtpInput
            ? 'Verify your email'
            : isForgotPassword
              ? 'Reset student password'
              : isLogin
                ? 'Student sign in'
                : 'Create student account'

    const headerSubtitle = verificationSuccess
        ? otpType === 'recovery'
            ? 'Your student account password has been saved'
            : 'Your student account is ready'
        : isSettingNewPassword
          ? 'Enter a new password of at least 8 characters'
          : showOtpInput
            ? `Enter the 4-digit code sent to ${email.trim()}`
            : isForgotPassword
              ? 'Enter your student email to receive a 4-digit code'
              : isLogin
                ? 'Sign in to access classes, tests, and student records'
                : 'Register with your email to join ICST Connect'

    const showTabs =
        !verificationSuccess && !showOtpInput && !isForgotPassword && !isSettingNewPassword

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

    const strength = getPasswordStrength(newPassword)
    const passwordsMatch = Boolean(confirmNewPassword && newPassword === confirmNewPassword)

    return (
        <div
            className="fixed inset-0 z-[1050] flex items-center justify-center p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
        >
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-[#0F172A]/45 backdrop-blur-xs transition-opacity duration-200"
                onClick={onClose}
            />

            {/* Fixed-Size Responsive Modal Card */}
            <div className="relative w-full max-w-[440px] h-[560px] max-h-[calc(100dvh-24px)] bg-[#FFFFFF] border border-slate-200/90 rounded-2xl shadow-[0_24px_54px_-16px_rgba(15,23,42,0.22)] flex flex-col overflow-hidden">
                {/* Pinned Header */}
                <div className="shrink-0 px-5 sm:px-6 pt-5 pb-4 border-b border-slate-100 bg-[#FFFFFF]">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-medium text-[#64748B]">
                            ICST Student Portal
                        </span>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close student sign in dialog"
                            className={`w-8 h-8 -mr-1 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100 flex items-center justify-center cursor-pointer ${TRANSITION_CURVE}`}
                        >
                            <X size={18} strokeWidth={1.75} />
                        </button>
                    </div>

                    <h2
                        id="auth-modal-title"
                        className="text-xl font-semibold text-[#0F172A] tracking-[-0.02em] leading-snug"
                    >
                        {headerTitle}
                    </h2>
                    <p className="mt-1 text-xs sm:text-[13px] text-[#475569] leading-snug truncate">
                        {headerSubtitle}
                    </p>
                </div>

                {/* Fixed-Height Internal Body (scrolls cleanly only on tight screens) */}
                <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4 flex flex-col">
                    {showTabs && (
                        <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 border border-slate-200/70 mb-4 shrink-0">
                            <button
                                type="button"
                                className={`h-9 text-xs sm:text-[13px] font-medium rounded-lg cursor-pointer ${
                                    isLogin
                                        ? 'bg-[#FFFFFF] text-[#0F172A] shadow-xs'
                                        : 'text-[#64748B] hover:text-[#0F172A]'
                                } ${TRANSITION_CURVE}`}
                                onClick={() => handleTabChange(true)}
                            >
                                Sign In
                            </button>
                            <button
                                type="button"
                                className={`h-9 text-xs sm:text-[13px] font-medium rounded-lg cursor-pointer ${
                                    !isLogin
                                        ? 'bg-[#FFFFFF] text-[#0F172A] shadow-xs'
                                        : 'text-[#64748B] hover:text-[#0F172A]'
                                } ${TRANSITION_CURVE}`}
                                onClick={() => handleTabChange(false)}
                            >
                                Sign Up
                            </button>
                        </div>
                    )}

                    {/* Feedback Banners */}
                    {infoMessage && (
                        <div
                            role="status"
                            className="mb-4 flex items-start gap-2 p-3 rounded-xl text-xs sm:text-[13px] bg-[#F4F8FD] text-[#1E5E91] border border-[#2572AB]/20 shrink-0"
                        >
                            <InfoCircle size={16} strokeWidth={1.75} className="shrink-0 mt-0.5 text-[#2572AB]" />
                            <span className="leading-snug">{infoMessage}</span>
                        </div>
                    )}

                    {error && (
                        <div
                            role="alert"
                            className="mb-4 flex items-start gap-2 p-3 rounded-xl text-xs sm:text-[13px] bg-red-50/90 text-[#DC2626] border border-red-200 shrink-0"
                        >
                            <AlertCircle size={16} strokeWidth={1.75} className="shrink-0 mt-0.5 text-[#DC2626]" />
                            <span className="leading-snug">{error}</span>
                        </div>
                    )}

                    {verificationSuccess ? (
                        <div className="flex-1 flex flex-col justify-between py-2">
                            <div className="space-y-4">
                                <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-[#16A34A] flex items-center justify-center">
                                    <Check size={20} strokeWidth={2} />
                                </div>
                                <div className="space-y-1.5">
                                    <p className="text-sm font-medium text-[#0F172A]">
                                        {otpType === 'recovery'
                                            ? 'You can now sign in with your new password'
                                            : 'Check your email or continue to your dashboard'}
                                    </p>
                                    <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed">
                                        {otpType === 'recovery'
                                            ? `Password updated for ${email.trim()}.`
                                            : `Verification completed for ${email.trim()}.`}
                                    </p>
                                </div>
                            </div>

                            <div className="pt-4 mt-auto">
                                {otpType === 'recovery' ? (
                                    <button
                                        type="button"
                                        onClick={handleReturnToSignIn}
                                        className={`w-full h-11 px-4 rounded-xl bg-[#0F172A] hover:bg-[#2572AB] active:scale-[0.985] text-white text-sm font-medium flex items-center justify-center cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.08)] ${TRANSITION_CURVE}`}
                                    >
                                        Sign In Now
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            navigate('/quick-access')
                                            onClose()
                                        }}
                                        className={`w-full h-11 px-4 rounded-xl bg-[#0F172A] hover:bg-[#2572AB] active:scale-[0.985] text-white text-sm font-medium flex items-center justify-center cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.08)] ${TRANSITION_CURVE}`}
                                    >
                                        Go to Dashboard
                                    </button>
                                )}
                            </div>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between gap-4">
                            <div className="space-y-3.5">
                                {showOtpInput ? (
                                    <>
                                        <div>
                                            <div className="flex items-center justify-between mb-2">
                                                <label
                                                    htmlFor="modal-otp-0"
                                                    className="block text-[13px] font-medium text-[#0F172A]"
                                                >
                                                    4-digit code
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
                                                            Incorrect
                                                        </span>
                                                    )}
                                                    {otpCode.length > 0 && otpStatus !== 'valid' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                resetPendingOtpCheck()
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

                                            <div
                                                className="grid grid-cols-4 gap-2.5 sm:gap-3"
                                                role="group"
                                                aria-label="4-digit verification code"
                                            >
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
                                                            id={`modal-otp-${index}`}
                                                            ref={(el) => {
                                                                otpRefs.current[index] = el
                                                            }}
                                                            type="text"
                                                            inputMode="numeric"
                                                            autoComplete={index === 0 ? 'one-time-code' : 'off'}
                                                            aria-label={`Digit ${index + 1} of 4`}
                                                            aria-invalid={otpStatus === 'invalid'}
                                                            readOnly={otpStatus === 'checking' || otpStatus === 'valid'}
                                                            maxLength={4}
                                                            value={digit}
                                                            onChange={(e) => updateOtpAt(index, e.target.value)}
                                                            onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                                            onPaste={handleOtpPaste}
                                                            placeholder="·"
                                                            className={`h-12 sm:h-14 w-full rounded-xl border text-center text-xl font-semibold tabular-nums focus:outline-none ${stateClasses} ${TRANSITION_CURVE}`}
                                                        />
                                                    )
                                                })}
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between text-xs pt-1">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    resetPendingOtpCheck()
                                                    setShowOtpInput(false)
                                                    setOtpCode('')
                                                    setInfoMessage(null)
                                                }}
                                                className={`inline-flex items-center gap-1 font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer ${TRANSITION_CURVE}`}
                                            >
                                                <ArrowLeft size={14} strokeWidth={1.75} />
                                                Change email
                                            </button>

                                            <button
                                                type="button"
                                                disabled={resendCooldown > 0 || resending || loading}
                                                onClick={handleResendOtp}
                                                className={`inline-flex items-center gap-1 font-medium tabular-nums cursor-pointer disabled:cursor-not-allowed ${
                                                    resendCooldown > 0
                                                        ? 'text-[#64748B]'
                                                        : 'text-[#2572AB] hover:text-[#1E5E91]'
                                                } ${TRANSITION_CURVE}`}
                                            >
                                                <Refresh
                                                    size={13}
                                                    strokeWidth={1.75}
                                                    className={resending ? 'animate-spin' : ''}
                                                />
                                                {resending
                                                    ? 'Sending'
                                                    : resendCooldown > 0
                                                      ? `Resend in ${resendCooldown}s`
                                                      : 'Resend code'}
                                            </button>
                                        </div>
                                    </>
                                ) : isSettingNewPassword ? (
                                    <>
                                        <div>
                                            <label
                                                htmlFor="modal-new-password"
                                                className="block text-[13px] font-medium text-[#0F172A] mb-1.5"
                                            >
                                                New password
                                            </label>
                                            <div className="relative group">
                                                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#64748B] group-focus-within:text-[#2572AB]">
                                                    <Lock size={17} strokeWidth={1.75} />
                                                </span>
                                                <input
                                                    id="modal-new-password"
                                                    type={showNewPassword ? 'text' : 'password'}
                                                    autoComplete="new-password"
                                                    required
                                                    value={newPassword}
                                                    onChange={(e) => setNewPassword(e.target.value)}
                                                    placeholder="Minimum 8 characters"
                                                    className={`w-full h-11 pl-10 pr-10 bg-[#F8FAFC] border border-slate-200 rounded-xl text-base sm:text-sm font-medium text-[#0F172A] placeholder:text-[#64748B]/70 focus:outline-none focus:bg-[#FFFFFF] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                                                />
                                                <button
                                                    type="button"
                                                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                                                    onClick={() => setShowNewPassword((p) => !p)}
                                                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                                                >
                                                    {showNewPassword ? (
                                                        <EyeOff size={17} strokeWidth={1.75} />
                                                    ) : (
                                                        <Eye size={17} strokeWidth={1.75} />
                                                    )}
                                                </button>
                                            </div>

                                            {newPassword && (
                                                <div className="mt-2">
                                                    <div className="flex items-center justify-between text-xs mb-1">
                                                        <span className="text-[#64748B]">Strength</span>
                                                        <span className={`font-medium ${strength.textColor}`}>
                                                            {strength.text}
                                                        </span>
                                                    </div>
                                                    <div className="grid grid-cols-4 gap-1.5">
                                                        {[1, 2, 3, 4].map((level) => (
                                                            <div
                                                                key={level}
                                                                className={`h-1 rounded-full ${
                                                                    strength.score >= level
                                                                        ? strength.barColor
                                                                        : 'bg-slate-200'
                                                                }`}
                                                            />
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <div>
                                            <div className="flex items-center justify-between mb-1.5">
                                                <label
                                                    htmlFor="modal-confirm-password"
                                                    className="block text-[13px] font-medium text-[#0F172A]"
                                                >
                                                    Confirm password
                                                </label>
                                                {confirmNewPassword && (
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
                                                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#64748B] group-focus-within:text-[#2572AB]">
                                                    <Lock size={17} strokeWidth={1.75} />
                                                </span>
                                                <input
                                                    id="modal-confirm-password"
                                                    type={showConfirmPassword ? 'text' : 'password'}
                                                    autoComplete="new-password"
                                                    required
                                                    value={confirmNewPassword}
                                                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                                                    placeholder="Re-enter new password"
                                                    className={`w-full h-11 pl-10 pr-10 bg-[#F8FAFC] border border-slate-200 rounded-xl text-base sm:text-sm font-medium text-[#0F172A] placeholder:text-[#64748B]/70 focus:outline-none focus:bg-[#FFFFFF] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                                                />
                                                <button
                                                    type="button"
                                                    aria-label={
                                                        showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                                                    }
                                                    onClick={() => setShowConfirmPassword((p) => !p)}
                                                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                                                >
                                                    {showConfirmPassword ? (
                                                        <EyeOff size={17} strokeWidth={1.75} />
                                                    ) : (
                                                        <Eye size={17} strokeWidth={1.75} />
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    </>
                                ) : isForgotPassword ? (
                                    <>
                                        <div>
                                            <label
                                                htmlFor="modal-reset-email"
                                                className="block text-[13px] font-medium text-[#0F172A] mb-1.5"
                                            >
                                                Registered student email
                                            </label>
                                            <div className="relative group">
                                                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#64748B] group-focus-within:text-[#2572AB]">
                                                    <Mail size={17} strokeWidth={1.75} />
                                                </span>
                                                <input
                                                    id="modal-reset-email"
                                                    type="email"
                                                    autoComplete="email"
                                                    required
                                                    value={email}
                                                    onChange={(e) => setEmail(e.target.value)}
                                                    placeholder="student@example.com"
                                                    className={`w-full h-11 pl-10 pr-3.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-base sm:text-sm font-medium text-[#0F172A] placeholder:text-[#64748B]/70 focus:outline-none focus:bg-[#FFFFFF] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                                                />
                                            </div>
                                            <p className="mt-2 text-xs text-[#64748B] leading-relaxed">
                                                Only student accounts can reset here. Staff and administrators are restricted
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsForgotPassword(false)
                                                setError(null)
                                                setInfoMessage(null)
                                            }}
                                            className={`inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer ${TRANSITION_CURVE}`}
                                        >
                                            <ArrowLeft size={14} strokeWidth={1.75} />
                                            Back to sign in
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        {!isLogin && (
                                            <div>
                                                <label
                                                    htmlFor="modal-full-name"
                                                    className="block text-[13px] font-medium text-[#0F172A] mb-1.5"
                                                >
                                                    Full name
                                                </label>
                                                <div className="relative group">
                                                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#64748B] group-focus-within:text-[#2572AB]">
                                                        <User size={17} strokeWidth={1.75} />
                                                    </span>
                                                    <input
                                                        id="modal-full-name"
                                                        type="text"
                                                        autoComplete="name"
                                                        required
                                                        value={fullName}
                                                        onChange={(e) => setFullName(e.target.value)}
                                                        placeholder="Student full name"
                                                        className={`w-full h-11 pl-10 pr-3.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-base sm:text-sm font-medium text-[#0F172A] placeholder:text-[#64748B]/70 focus:outline-none focus:bg-[#FFFFFF] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        <div>
                                            <label
                                                htmlFor="modal-auth-email"
                                                className="block text-[13px] font-medium text-[#0F172A] mb-1.5"
                                            >
                                                Email address
                                            </label>
                                            <div className="relative group">
                                                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#64748B] group-focus-within:text-[#2572AB]">
                                                    <Mail size={17} strokeWidth={1.75} />
                                                </span>
                                                <input
                                                    id="modal-auth-email"
                                                    type="email"
                                                    autoComplete="email"
                                                    required
                                                    value={email}
                                                    onChange={(e) => setEmail(e.target.value)}
                                                    placeholder="you@example.com"
                                                    className={`w-full h-11 pl-10 pr-3.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-base sm:text-sm font-medium text-[#0F172A] placeholder:text-[#64748B]/70 focus:outline-none focus:bg-[#FFFFFF] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <div className="flex items-center justify-between mb-1.5">
                                                <label
                                                    htmlFor="modal-auth-password"
                                                    className="block text-[13px] font-medium text-[#0F172A]"
                                                >
                                                    Password
                                                </label>
                                                {isLogin && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setIsForgotPassword(true)
                                                            setError(null)
                                                            setInfoMessage(null)
                                                        }}
                                                        className={`text-xs font-medium text-[#2572AB] hover:text-[#1E5E91] cursor-pointer ${TRANSITION_CURVE}`}
                                                    >
                                                        Forgot password
                                                    </button>
                                                )}
                                            </div>
                                            <div className="relative group">
                                                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#64748B] group-focus-within:text-[#2572AB]">
                                                    <Lock size={17} strokeWidth={1.75} />
                                                </span>
                                                <input
                                                    id="modal-auth-password"
                                                    type={showPassword ? 'text' : 'password'}
                                                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                                                    required
                                                    value={password}
                                                    onChange={(e) => setPassword(e.target.value)}
                                                    placeholder={isLogin ? 'Enter password' : 'Minimum 8 characters'}
                                                    className={`w-full h-11 pl-10 pr-10 bg-[#F8FAFC] border border-slate-200 rounded-xl text-base sm:text-sm font-medium text-[#0F172A] placeholder:text-[#64748B]/70 focus:outline-none focus:bg-[#FFFFFF] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                                                />
                                                <button
                                                    type="button"
                                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                                    onClick={() => setShowPassword((p) => !p)}
                                                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                                                >
                                                    {showPassword ? (
                                                        <EyeOff size={17} strokeWidth={1.75} />
                                                    ) : (
                                                        <Eye size={17} strokeWidth={1.75} />
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>

                            {/* Pinned Primary Submit Action */}
                            <div className="pt-2 mt-auto shrink-0">
                                {showOtpInput ? (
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
                                                  : 'Verify code'}
                                        </span>
                                    </button>
                                ) : (
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className={`w-full h-11 px-4 rounded-xl bg-[#0F172A] hover:bg-[#2572AB] active:scale-[0.985] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.08)] ${TRANSITION_CURVE}`}
                                    >
                                        {loading && <Loader2 size={16} strokeWidth={1.75} className="animate-spin" />}
                                        <span>
                                            {loading
                                                ? 'Please wait'
                                                : isSettingNewPassword
                                                  ? 'Update password'
                                                  : isForgotPassword
                                                    ? 'Send 4-digit code'
                                                    : isLogin
                                                      ? 'Sign in'
                                                      : 'Create account'}
                                        </span>
                                    </button>
                                )}
                            </div>
                        </form>
                    )}
                </div>

                {/* Pinned Footer */}
                <div className="shrink-0 px-5 sm:px-6 py-3 border-t border-slate-100 bg-[#F8FAFC]/80 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                    <span>Student access only</span>
                    <Link
                        to="/teacher/login"
                        onClick={onClose}
                        className={`font-medium text-[#475569] hover:text-[#2572AB] no-underline ${TRANSITION_CURVE}`}
                    >
                        Teacher login
                    </Link>
                </div>
            </div>
        </div>
    )
}
