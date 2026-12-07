import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useNavigate, Link } from 'react-router-dom'
import { IconX as X, IconUserCircle as UserCircle, IconUserPlus as UserPlus, IconCheck as Check, IconShieldCheck as ShieldCheck, IconKey as Key, IconMail as Mail, IconLock as Lock, IconAlertCircle as AlertCircle, IconCircleCheck as CheckCircle, IconUser as User } from '@tabler/icons-react'
import { sendEmail } from '../../services/emailService'

interface AuthModalProps {
    isOpen: boolean
    onClose: () => void
}

export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
    const [isLogin, setIsLogin] = useState(true)
    const [isForgotPassword, setIsForgotPassword] = useState(false)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [fullName, setFullName] = useState('')
    const [showOtpInput, setShowOtpInput] = useState(false)
    const [otpCode, setOtpCode] = useState('')
    const [localOtpTracker, setLocalOtpTracker] = useState<string | null>(null)
    const [otpType, setOtpType] = useState<'signup' | 'recovery' | null>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [verificationSuccess, setVerificationSuccess] = useState(false)
    const [resendCooldown, setResendCooldown] = useState(0)
    const navigate = useNavigate()

    // Countdown timer for OTP resend cooldown
    useEffect(() => {
        if (resendCooldown <= 0) return
        const timer = setInterval(() => {
            setResendCooldown(prev => Math.max(0, prev - 1))
        }, 1000)
        return () => clearInterval(timer)
    }, [resendCooldown])

    // Reset state when modal opens/closes or mode changes
    useEffect(() => {
        if (!isOpen) return
        setError(null)
        setIsForgotPassword(false)
        setShowOtpInput(false)
        setVerificationSuccess(false)
        setOtpCode('')
        setOtpType(null)
        setResendCooldown(0)
    }, [isOpen, isLogin])

    if (!isOpen) return null

    const handleOtpVerification = async () => {
        setLoading(true)
        setError(null)
        try {
            if (!otpType) return

            if (otpType === 'signup') {
                if (otpCode !== localOtpTracker) {
                    throw new Error('Invalid code. Please try again.')
                }

                const { data, error } = await supabase.auth.signUp({
                    email,
                    password,
                    options: { data: { full_name: fullName } },
                })
                if (error) throw error

                if (data.session) {
                    const { data: profileCheck } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('id', data.user?.id)
                        .single()

                    const isComplete = profileCheck && profileCheck.full_name && profileCheck.address && profileCheck.pincode && profileCheck.dob

                    if (isComplete) {
                        navigate('/quick-access')
                    } else {
                        navigate('/student/complete-profile')
                    }
                    onClose()
                } else {
                    setVerificationSuccess(true)
                }

            } else {
                const { error } = await supabase.auth.verifyOtp({
                    email,
                    token: otpCode,
                    type: otpType
                })

                if (error) throw error

                // Show success message instead of auto-redirecting
                setVerificationSuccess(true)
            }

        } catch (err: any) {
            console.error('OTP Error:', err)
            setError(err.message || 'Invalid code. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    const handleSuccessNavigation = () => {
        if (otpType === 'recovery') {
            navigate('/reset-password')
        } else {
            navigate('/quick-access')
        }
        onClose()
    }

    const handleResendOtp = async () => {
        if (resendCooldown > 0 || loading) return
        setLoading(true)
        setError(null)
        try {
            if (otpType === 'signup') {
                const newOtp = Math.floor(1000 + Math.random() * 9000).toString()
                setLocalOtpTracker(newOtp)

                const emailResult = await sendEmail({
                    to: email,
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
                                <p style="margin: 0 0 20px 0; color: #475569; font-size: 14px; line-height: 1.5;">Here is your verification code to join ICST Connect:</p>
                                
                                <div style="text-align: center; margin: 24px 0;">
                                    <div style="display: inline-block; font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #2572ab; background: #eff6ff; padding: 14px 28px; border-radius: 12px; border: 1px solid #bfdbfe; font-family: monospace;">
                                        ${newOtp}
                                    </div>
                                </div>
                                <p style="margin: 20px 0 0 0; color: #64748b; font-size: 12px; line-height: 1.5;">
                                    Enter this code in the portal to securely create your account.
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

                setResendCooldown(30)
                setError(`A fresh code has been sent to ${email}!`)
            } else if (otpType === 'recovery') {
                const redirectUrl = typeof window !== 'undefined'
                    ? `${window.location.origin}/reset-password`
                    : 'https://icstconnect.in/reset-password'
                const { error } = await supabase.auth.resetPasswordForEmail(email, {
                    redirectTo: redirectUrl
                })
                if (error) throw error
                setResendCooldown(30)
                setError(`Password reset code resent to ${email}!`)
            }
        } catch (err: any) {
            setError(err.message || 'Failed to resend code')
        } finally {
            setLoading(false)
        }
    }

    const checkUserExists = async (email: string): Promise<boolean> => {
        // Try to fetch public profile info to check existence
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('id')
                .eq('email', email)
                .maybeSingle()

            if (error) {
                return true // Assume exists if we can't check due to RLS
            }
            return !!data
        } catch {
            return true
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (showOtpInput) {
            await handleOtpVerification()
            return
        }

        setLoading(true)
        setError(null)

        try {
            if (isForgotPassword) {
                const redirectUrl = typeof window !== 'undefined'
                    ? `${window.location.origin}/reset-password`
                    : 'https://icstconnect.in/reset-password'
                const { error } = await supabase.auth.resetPasswordForEmail(email, {
                    redirectTo: redirectUrl
                })
                if (error) throw error

                // Switch to OTP mode
                setOtpType('recovery')
                setShowOtpInput(true)
                setError('Verification code sent! Please check your email inbox (and Spam folder) for your 6-digit OTP code.')

            } else if (isLogin) {
                // ... login logic ...
                const { data, error } = await supabase.auth.signInWithPassword({
                    email,
                    password,
                })

                if (error) {
                    if (error.message === 'Invalid login credentials') {
                        // Check if user exists to provide better feedback
                        const exists = await checkUserExists(email)
                        if (!exists) {
                            throw new Error('Email is not registered, sign up now!')
                        }
                    }
                    throw error
                }

                // --- RESTRICT ROLE LOGIN ---
                // Fetch profile to check role
                const { data: profile, error: profileError } = await supabase
                    .from('profiles')
                    .select('role')
                    .eq('id', data.user.id)
                    .single()

                if (!profileError && profile) {
                    if (profile.role === 'admin' || profile.role === 'teacher') {
                        // Prevent login and sign out immediately
                        await supabase.auth.signOut()
                        throw new Error(`Restricted access. Please login through the ${profile.role === 'admin' ? 'Admin' : 'Teacher'} Portal.`)
                    }
                }
                // ---------------------------

                // Explicitly check for email verification
                if (data.user && !data.user.email_confirmed_at) {
                    await supabase.auth.signOut()
                    throw new Error('Please check your email to confirm your account before logging in.')
                }

                navigate('/quick-access')
                onClose()
            } else {
                // ... signup logic ...
                if (password.length < 8) {
                    setError('Password must be at least 8 characters long.')
                    setLoading(false)
                    return
                }

                // Custom OTP Generation instead of instant sign up
                const newOtp = Math.floor(1000 + Math.random() * 9000).toString() // Generate 4 digit code
                setLocalOtpTracker(newOtp)

                const emailResult = await sendEmail({
                    to: email,
                    subject: 'Verify your ICST Connect Account',
                    html: `
                        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
                            <div style="background: linear-gradient(135deg, #0a192f 0%, #2572ab 100%); padding: 28px 24px; text-align: center; color: #ffffff;">
                                <h1 style="margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">ICST Connect</h1>
                                <p style="margin: 6px 0 0 0; font-size: 13px; opacity: 0.9;">Institute of Computer Science & Technology</p>
                            </div>
                            <div style="padding: 28px 24px;">
                                <h2 style="margin: 0 0 12px 0; color: #0f172a; font-size: 18px; font-weight: 700;">Account Verification</h2>
                                <p style="margin: 0 0 16px 0; color: #475569; font-size: 14px; line-height: 1.5;">Hi <strong>${fullName}</strong>,</p>
                                <p style="margin: 0 0 20px 0; color: #475569; font-size: 14px; line-height: 1.5;">Your 4-digit verification code to join ICST Connect is:</p>
                                
                                <div style="text-align: center; margin: 24px 0;">
                                    <div style="display: inline-block; font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #2572ab; background: #eff6ff; padding: 14px 28px; border-radius: 12px; border: 1px solid #bfdbfe; font-family: monospace;">
                                        ${newOtp}
                                    </div>
                                </div>
                                
                                <p style="margin: 20px 0 0 0; color: #64748b; font-size: 12px; line-height: 1.5;">
                                    Enter this code in the portal to securely create your account.
                                </p>
                            </div>
                            <div style="background: #f8fafc; padding: 16px 24px; text-align: center; border-top: 1px solid #e2e8f0;">
                                <p style="margin: 0; font-size: 11px; color: #94a3b8;">ICST Chowberia • Vill & P.O. Chowberia, North 24 Parganas, WB 743273</p>
                            </div>
                        </div>
                    `
                })

                if (!emailResult.success) {
                    throw new Error(`Failed to deliver verification code: ${emailResult.error || 'Please check email address and try again'}`)
                }

                setResendCooldown(30)
                setOtpType('signup')
                setShowOtpInput(true)
                setError('Verification code sent! Please check your email inbox.')
            }

        } catch (err: any) {
            if (!err.message?.includes('Restricted access')) {
                console.error('Auth Error:', err)
            }
            let msg = err.message
            if (msg.includes('User already registered') || msg.includes('unique constraint')) {
                msg = 'User account already exists with this email. Please Login with this email.'
            }
            setError(msg)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 z-[1050] flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-[#0F172A]/45 backdrop-blur-xs transition-opacity duration-300"
                onClick={onClose}
            ></div>

            {/* Modal Card */}
            <div className="relative bg-[#FFFFFF] border border-slate-200/90 rounded-3xl shadow-[0_24px_54px_-16px_rgba(15,23,42,0.22)] w-full max-w-md p-0 overflow-hidden animate-in fade-in zoom-in duration-300 mx-4">

                <AuthHeader isLogin={isLogin} onClose={onClose} />

                {/* Body Section */}
                <div className="p-8 pt-6">
                    <AuthTabs
                        isLogin={isLogin}
                        isForgotPassword={isForgotPassword}
                        onTabChange={(login) => { setIsLogin(login); setIsForgotPassword(false); }}
                    />

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {verificationSuccess ? (
                            <SuccessView
                                otpType={otpType}
                                onNavigate={handleSuccessNavigation}
                            />
                        ) : showOtpInput ? (
                            <OtpInput
                                email={email}
                                otpCode={otpCode}
                                setOtpCode={setOtpCode}
                                onCancel={() => setShowOtpInput(false)}
                                otpType={otpType}
                                onResend={handleResendOtp}
                                resendCooldown={resendCooldown}
                                loading={loading}
                            />
                        ) : isForgotPassword ? (
                            <ForgotPasswordInputs
                                email={email}
                                setEmail={setEmail}
                                onBack={() => setIsForgotPassword(false)}
                            />
                        ) : (
                            <AuthInputs
                                isLogin={isLogin}
                                email={email}
                                setEmail={setEmail}
                                password={password}
                                setPassword={setPassword}
                                fullName={fullName}
                                setFullName={setFullName}
                                onForgotPassword={() => setIsForgotPassword(true)}
                            />
                        )}

                        {error && (
                            <div className={`flex items-start gap-2 p-3 rounded-xl text-sm ${error.includes('sent') ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                                {error.includes('sent') ? <CheckCircle className="mt-0.5 shrink-0" size={16} /> : <AlertCircle className="mt-0.5 shrink-0" size={16} />}
                                <span>{error}</span>
                            </div>
                        )}

                        {!verificationSuccess && (
                            <SubmitButton
                                loading={loading}
                                isLogin={isLogin}
                                isForgotPassword={isForgotPassword}
                                showOtpInput={showOtpInput}
                            />
                        )}
                    </form>
                </div>

                <AuthFooter onClose={onClose} />
            </div>
        </div>
    )
}

// --- Subcomponents ---

const AuthHeader = ({ isLogin, onClose }: { isLogin: boolean, onClose: () => void }) => (
    <div className="bg-[#F8FAFC] border-b border-slate-200/90 p-7 text-center relative">
        <button
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="absolute top-4 right-4 text-[#475569] hover:text-[#0F172A] transition-colors bg-slate-200/70 hover:bg-slate-200 rounded-full p-1 w-8 h-8 flex items-center justify-center cursor-pointer"
        >
            <X size={18} />
        </button>

        <div className="relative z-10">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#2572AB] mb-3.5">
                {isLogin ? <UserCircle size={26} /> : <UserPlus size={26} />}
            </div>
            <h2 className="text-2xl font-semibold text-[#0F172A] tracking-tight">
                {isLogin ? 'Welcome Back' : 'Join ICST Connect'}
            </h2>
            <p className="text-[#475569] text-sm mt-1">
                {isLogin ? 'Sign in to access your portal' : 'Create your ICST student account'}
            </p>
        </div>
    </div>
)

const AuthTabs = ({ isLogin, isForgotPassword, onTabChange }: { isLogin: boolean, isForgotPassword: boolean, onTabChange: (login: boolean) => void }) => (
    <div className="flex p-1 rounded-xl bg-slate-100 border border-slate-200/80 mb-7 relative">
        <div
            className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-lg bg-[#FFFFFF] shadow-xs transition-[left] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${isForgotPassword ? 'hidden' : isLogin ? 'left-1' : 'left-[calc(50%+4px)]'}`}
        ></div>
        <button
            type="button"
            className={`flex-1 relative z-10 py-2.5 text-sm font-semibold rounded-lg transition-colors duration-200 cursor-pointer ${isLogin && !isForgotPassword ? 'text-[#2572AB]' : 'text-[#475569] hover:text-[#0F172A]'}`}
            onClick={() => onTabChange(true)}
        >
            Sign In
        </button>
        <button
            type="button"
            className={`flex-1 relative z-10 py-2.5 text-sm font-semibold rounded-lg transition-colors duration-200 cursor-pointer ${!isLogin && !isForgotPassword ? 'text-[#2572AB]' : 'text-[#475569] hover:text-[#0F172A]'}`}
            onClick={() => onTabChange(false)}
        >
            Sign Up
        </button>
    </div>
)

const AuthFooter = ({ onClose }: { onClose: () => void }) => (
    <div className="px-8 pb-7 text-center space-y-3">
        <div className="flex justify-center gap-4 text-xs font-medium text-[#475569]">
            <Link to="/teacher/login" onClick={onClose} className="hover:text-[#2572AB] transition-colors no-underline">Teacher Login</Link>
            <span className="text-slate-300">|</span>
            <Link to="/admin/login" onClick={onClose} className="hover:text-[#2572AB] transition-colors no-underline">Admin Login</Link>
        </div>
        <p className="text-xs text-[#64748B]">
            By continuing, you agree to our Terms of Service and Privacy Policy.
        </p>
    </div>
)

const SuccessView = ({ otpType, onNavigate }: { otpType: string | null, onNavigate: () => void }) => (
    <div className="space-y-6 text-center animate-in fade-in zoom-in duration-300 py-4">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-emerald-50 border border-emerald-200 mb-2">
            <Check className="text-emerald-600" size={38} />
        </div>
        <div>
            <h3 className="text-2xl font-semibold text-[#0F172A] mb-2">Account Verified</h3>
            <p className="text-[#475569] max-w-[260px] mx-auto text-sm">
                Your email has been verified. You can now proceed to your dashboard.
            </p>
        </div>
        <button
            type="button"
            onClick={onNavigate}
            className="w-full py-3.5 bg-[#0F172A] hover:bg-[#2572AB] text-white font-semibold rounded-xl shadow-[0_12px_24px_-10px_rgba(15,23,42,0.28)] transition-[background-color,box-shadow] duration-200 cursor-pointer"
        >
            Go to {otpType === 'recovery' ? 'Reset Password' : 'Dashboard'}
        </button>
    </div>
)

const OtpInput = ({
    email,
    otpCode,
    setOtpCode,
    onCancel,
    otpType,
    onResend,
    resendCooldown,
    loading
}: {
    email: string
    otpCode: string
    setOtpCode: (c: string) => void
    onCancel: () => void
    otpType: string | null
    onResend: () => void
    resendCooldown: number
    loading: boolean
}) => (
    <div className="space-y-4 animate-in fade-in zoom-in duration-300">
        <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE]/80 mb-3">
                <ShieldCheck className="text-[#2572AB]" size={26} />
            </div>
            <h3 className="text-xl font-semibold text-[#0F172A]">Enter Verification Code</h3>
            <p className="text-sm text-[#475569] mt-1">
                {otpType === 'recovery' ? (
                    <>Enter the 6-digit OTP code sent to <span className="font-semibold text-[#0F172A]">{email}</span>.</>
                ) : (
                    <>We sent a verification code to <span className="font-semibold text-[#0F172A]">{email}</span>.</>
                )}
            </p>
        </div>

        <div>
            <label className="text-xs font-medium text-[#475569] ml-1 mb-2 block">Verification Code</label>
            <input
                type="text"
                required
                maxLength={otpType === 'signup' ? 4 : 6}
                className="w-full text-center text-2xl tracking-[0.5em] py-4 bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#0F172A] placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2572AB]/20 focus:border-[#2572AB] transition-[border-color,box-shadow] font-mono font-semibold"
                placeholder={otpType === 'signup' ? "0000" : "000000"}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').substring(0, otpType === 'signup' ? 4 : 6))}
            />
        </div>

        <div className="flex items-center justify-between text-xs pt-1 px-1">
            <button
                type="button"
                onClick={onCancel}
                className="text-[#2572AB] hover:text-[#1E5E91] font-medium cursor-pointer"
            >
                Wrong email? Go back
            </button>
            <button
                type="button"
                disabled={resendCooldown > 0 || loading}
                onClick={onResend}
                className="text-[#2572AB] hover:text-[#1E5E91] font-semibold disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer"
            >
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
            </button>
        </div>
    </div>
)

const ForgotPasswordInputs = ({ email, setEmail, onBack }: { email: string, setEmail: (e: string) => void, onBack: () => void }) => (
    <div className="space-y-1.5 animate-in fade-in slide-in-from-right-4 duration-300">
        <div className="text-center mb-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE]/80 mb-3">
                <Key className="text-[#2572AB]" size={22} />
            </div>
            <h3 className="text-lg font-semibold text-[#0F172A]">Forgot Password?</h3>
            <p className="text-sm text-[#475569]">
                Enter your email address to receive a verification code.
            </p>
        </div>
        <label className="text-xs font-medium text-[#0F172A] ml-1">Email Address</label>
        <div className="relative group">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#2572AB] transition-colors">
                <Mail size={18} />
            </span>
            <input
                type="email"
                required
                className="w-full pl-10 pr-4 py-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#0F172A] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2572AB]/20 focus:border-[#2572AB] transition-[border-color,box-shadow] font-medium"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
            />
        </div>
        <button
            type="button"
            onClick={onBack}
            className="text-xs text-[#2572AB] hover:text-[#1E5E91] font-medium block text-center mt-2 cursor-pointer"
        >
            Back to Sign In
        </button>
    </div>
)

const AuthInputs = ({ isLogin, email, setEmail, password, setPassword, fullName, setFullName, onForgotPassword }: any) => (
    <>
        {!isLogin && (
            <div className="space-y-1.5 animate-in fade-in slide-in-from-right-4 duration-300">
                <label className="text-xs font-medium text-[#0F172A] ml-1">Full Name</label>
                <div className="relative group">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#2572AB] transition-colors">
                        <User size={18} />
                    </span>
                    <input
                        type="text"
                        required
                        className="w-full pl-10 pr-4 py-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#0F172A] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2572AB]/20 focus:border-[#2572AB] transition-[border-color,box-shadow] font-medium"
                        placeholder="John Doe"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                    />
                </div>
            </div>
        )}

        <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#0F172A] ml-1">Email Address</label>
            <div className="relative group">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#2572AB] transition-colors">
                    <Mail size={18} />
                </span>
                <input
                    type="email"
                    required
                    className="w-full pl-10 pr-4 py-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#0F172A] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2572AB]/20 focus:border-[#2572AB] transition-[border-color,box-shadow] font-medium"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
            </div>
        </div>

        <div className="space-y-1.5">
            <div className="flex justify-between items-center px-1">
                <label className="text-xs font-medium text-[#0F172A]">Password</label>
                {isLogin && (
                    <button
                        type="button"
                        onClick={onForgotPassword}
                        className="text-xs text-[#2572AB] hover:text-[#1E5E91] font-medium cursor-pointer"
                    >
                        Forgot Password?
                    </button>
                )}
            </div>
            <div className="relative group">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#2572AB] transition-colors">
                    <Lock size={18} />
                </span>
                <input
                    type="password"
                    required
                    className="w-full pl-10 pr-4 py-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#0F172A] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2572AB]/20 focus:border-[#2572AB] transition-[border-color,box-shadow] font-medium"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
            </div>
        </div>
    </>
)

const SubmitButton = ({ loading, isLogin, isForgotPassword, showOtpInput }: any) => (
    <button
        type="submit"
        disabled={loading}
        className="w-full py-3.5 bg-[#0F172A] hover:bg-[#2572AB] text-white font-semibold rounded-xl shadow-[0_12px_24px_-10px_rgba(15,23,42,0.28)] transition-[background-color,transform,box-shadow] duration-200 disabled:opacity-70 disabled:cursor-not-allowed mt-2 flex items-center justify-center gap-2 cursor-pointer"
    >
        {loading ? (
            <>
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                <span>Processing...</span>
            </>
        ) : (
            <span>
                {showOtpInput
                    ? 'Verify Code'
                    : isForgotPassword
                        ? 'Send Code'
                        : isLogin
                            ? 'Sign In to Dashboard'
                            : 'Create Account'
                }
            </span>
        )}
    </button>
)
