import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconShieldCheck as ShieldCheck, IconAlertCircle as AlertCircle } from '@tabler/icons-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { SEOHead } from '../components/common/SEOHead'

export default function ForcePasswordChange() {
    const { user, profile, refreshProfile } = useAuth()
    const { showToast } = useToast()
    const navigate = useNavigate()

    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')

        if (newPassword.length < 6) {
            setError('Password must be at least 6 characters long')
            return
        }

        if (newPassword !== confirmPassword) {
            setError('Passwords do not match')
            return
        }

        setLoading(true)

        try {
            // 1. Update Auth Password
            const { error: updateError } = await supabase.auth.updateUser({
                password: newPassword
            })

            if (updateError) throw updateError

            // 2. Remove the requires_password_change flag
            if (user) {
                const { error: profileError } = await supabase
                    .from('profiles')
                    .update({
                        requires_password_change: false,
                        temp_password: null
                    })
                    .eq('id', user.id)

                if (profileError) throw profileError
            }

            // 3. Refresh context and redirect
            await refreshProfile()
            showToast('Password updated successfully. Welcome securely to your portal.', 'success')

            if (profile?.role === 'admin') navigate('/admin/dashboard')
            else if (profile?.role === 'teacher') navigate('/teacher/dashboard')
            else navigate('/student/dashboard')

        } catch (err: any) {
            console.error('Password reset error:', err)
            setError(err.message || 'An error occurred while updating your password')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-[#0F172A] p-4 relative overflow-hidden">
            <SEOHead
                title="Update Password - ICST Connect Security"
                description="Secure password update portal for ICST Connect accounts."
                canonical="/force-password-change"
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

            <div className="w-full max-w-md bg-[#FFFFFF] rounded-2xl shadow-[0_12px_32px_-12px_rgba(15,23,42,0.08)] overflow-hidden border border-slate-200/90 relative z-10">
                <div className="bg-[#EFF6FF]/60 p-8 text-center border-b border-slate-200/80">
                    <div className="w-14 h-14 bg-[#EFF6FF] border border-[#BFDBFE]/80 rounded-2xl flex items-center justify-center mx-auto mb-4 text-[#2572AB]">
                        <ShieldCheck size={28} strokeWidth={1.8} />
                    </div>
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[#FFFFFF] text-[#2572AB] border border-[#BFDBFE]/80 mb-3">
                        Account Security
                    </span>
                    <h1 className="text-2xl font-semibold text-[#0F172A] tracking-[-0.025em]">
                        Security Action Required
                    </h1>
                    <p className="text-[#475569] mt-2 text-sm leading-relaxed">
                        For your security, you must change your temporary password before accessing your account.
                    </p>
                </div>

                <div className="p-8">
                    {error && (
                        <div className="mb-5 bg-red-50 text-red-700 p-3.5 rounded-xl flex items-start gap-2.5 border border-red-200">
                            <AlertCircle className="shrink-0 mt-0.5 text-red-600" size={18} />
                            <p className="text-sm font-medium">{error}</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="block text-xs font-medium text-[#475569] mb-1.5">New Password</label>
                            <input
                                type="password"
                                required
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                className="w-full px-4 py-3 rounded-xl border border-slate-200/90 bg-[#F8FAFC] text-[#0F172A] text-sm focus:outline-none focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#2572AB]/15 focus:border-[#2572AB] transition-[background-color,border-color,box-shadow] duration-200 placeholder:text-slate-400"
                                placeholder="Enter a strong new password"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-[#475569] mb-1.5">Confirm New Password</label>
                            <input
                                type="password"
                                required
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="w-full px-4 py-3 rounded-xl border border-slate-200/90 bg-[#F8FAFC] text-[#0F172A] text-sm focus:outline-none focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#2572AB]/15 focus:border-[#2572AB] transition-[background-color,border-color,box-shadow] duration-200 placeholder:text-slate-400"
                                placeholder="Re-type your new password"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-[#0F172A] hover:bg-[#2572AB] text-white font-semibold py-3.5 rounded-xl transition-[background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] shadow-[0_10px_24px_-10px_rgba(15,23,42,0.28)] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed flex justify-center items-center gap-2 mt-2 cursor-pointer text-sm"
                        >
                            {loading ? (
                                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/> Updating Security...</>
                            ) : (
                                'Update Password & Continue'
                            )}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    )
}
