import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { IconX as X, IconCheck as Check, IconAlertTriangle as AlertTriangle } from '@tabler/icons-react'

interface ChangePasswordModalProps {
    isOpen: boolean
    onClose: () => void
}

export default function ChangePasswordModal({ isOpen, onClose }: ChangePasswordModalProps) {
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState(false)

    if (!isOpen) return null

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError(null)
        setSuccess(false)

        if (password.length < 8) {
            setError('Password must be at least 8 characters long.')
            setLoading(false)
            return
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match.')
            setLoading(false)
            return
        }

        try {
            const { error } = await supabase.auth.updateUser({
                password: password
            })

            if (error) throw error

            setSuccess(true)
            setPassword('')
            setConfirmPassword('')

            // Close after 2 seconds
            setTimeout(() => {
                onClose()
                setSuccess(false)
            }, 2000)

        } catch (err: any) {
            console.error('Error changing password:', err)
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
                className="absolute inset-0 bg-[#0F172A]/45 backdrop-blur-xs"
                onClick={onClose}
            ></div>

            <div className="relative w-full max-w-md bg-[#FFFFFF] rounded-3xl shadow-[0_24px_54px_-16px_rgba(15,23,42,0.22)] border border-slate-200/90 overflow-hidden animate-in fade-in zoom-in duration-250">
                <div className="p-6 border-b border-slate-200/80 flex justify-between items-center bg-[#F8FAFC]">
                    <h2 className="text-xl font-semibold text-[#0F172A]">Change Password</h2>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 rounded-full bg-slate-200/75 flex items-center justify-center text-[#475569] hover:bg-slate-200 hover:text-[#0F172A] transition-colors cursor-pointer"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div className="p-6">
                    {success ? (
                        <div className="text-center py-8">
                            <div className="w-16 h-16 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-center mx-auto mb-4 text-emerald-600">
                                <Check size={32} />
                            </div>
                            <h3 className="text-xl font-semibold text-[#0F172A] mb-2">Password Updated</h3>
                            <p className="text-[#475569]">Your password has been changed successfully.</p>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-[#0F172A]">New Password</label>
                                <input
                                    type="password"
                                    required
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-[#FFFFFF] text-[#0F172A] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-[border-color,box-shadow] placeholder:text-slate-400"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-[#0F172A]">Confirm Password</label>
                                <input
                                    type="password"
                                    required
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-[#FFFFFF] text-[#0F172A] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-[border-color,box-shadow] placeholder:text-slate-400"
                                    placeholder="••••••••"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                />
                            </div>

                            {error && (
                                <div className="p-3 rounded-xl bg-red-50 text-red-700 border border-red-200 flex items-center gap-2 text-sm">
                                    <AlertTriangle size={16} className="shrink-0" />
                                    {error}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3 bg-[#0F172A] hover:bg-[#2572AB] text-white font-semibold rounded-xl shadow-[0_12px_24px_-10px_rgba(15,23,42,0.28)] transition-[background-color,box-shadow] disabled:opacity-70 flex justify-center items-center gap-2 cursor-pointer"
                            >
                                {loading ? (
                                    <>
                                        <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                                        <span>Updating...</span>
                                    </>
                                ) : (
                                    <span>Update Password</span>
                                )}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    )
}
