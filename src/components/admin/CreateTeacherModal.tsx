import { useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { IconX as X, IconAlertTriangle as AlertTriangle, IconCheck as Check } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { useToast } from '../../contexts/ToastContext'

interface CreateTeacherModalProps {
    isOpen: boolean
    onClose: () => void
    onSuccess: () => void
}

export default function CreateTeacherModal({ isOpen, onClose, onSuccess }: CreateTeacherModalProps) {
    const { showToast } = useToast()
    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        password: ''
    })
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    if (!isOpen) return null

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError(null)

        const generatedTeacherId = `T-${Math.floor(100000 + Math.random() * 900000)}`

        try {
            // 1. Create a secondary Supabase client
            // This prevents the current Admin from being logged out when we create the new user.
            const tempClient = createClient(
                import.meta.env.VITE_SUPABASE_URL,
                import.meta.env.VITE_SUPABASE_ANON_KEY,
                {
                    auth: {
                        persistSession: false,
                        autoRefreshToken: false,
                        detectSessionInUrl: false
                    }
                }
            )

            // 2. Sign up the user (Trigger handles the Profile creation)
            const { data, error: authError } = await tempClient.auth.signUp({
                email: formData.email.trim(),
                password: formData.password,
                options: {
                    data: {
                        full_name: formData.fullName.trim(),
                        role: 'teacher',          // <--- Trigger reads this
                        teacher_id: generatedTeacherId // <--- Trigger reads this
                    }
                }
            })

            if (authError) {
                if (authError.message.includes('already registered')) {
                    throw new Error('This email is already registered.')
                }
                throw authError
            }

            if (!data.user) throw new Error('Failed to create user')

            // Success! We don't need to do anything else. The Database Trigger does the rest.
            showToast('Teacher account created successfully!', 'success')
            onSuccess()
            onClose()
            setFormData({ fullName: '', email: '', password: '' })

        } catch (err: any) {
            console.error('Error creating teacher:', err)
            const message = err.message || 'Failed to create teacher'
            setError(message)
            showToast(message, 'error')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-[#FFFFFF] rounded-2xl w-full max-w-md shadow-xl overflow-hidden border border-slate-200/90 animate-in zoom-in-95 duration-200">
                <div className="p-6 border-b border-slate-200/90 flex justify-between items-center bg-[#F8FAFC]">
                    <h3 className="text-lg font-semibold text-[#0F172A]">Add New Teacher</h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-[#0F172A] transition-colors cursor-pointer">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {error && (
                        <div className="p-3 bg-red-50 text-red-700 text-sm rounded-xl border border-red-200 flex items-center gap-2">
                            <AlertTriangle size={16} className="shrink-0" />
                            {error}
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-semibold text-[#0F172A] mb-1">Full Name</label>
                        <input
                            type="text"
                            required
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-[#FFFFFF] text-[#0F172A] placeholder-slate-400 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-[border-color,box-shadow]"
                            placeholder="e.g. John Doe"
                            value={formData.fullName}
                            onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-[#0F172A] mb-1">Email Address</label>
                        <input
                            type="email"
                            required
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-[#FFFFFF] text-[#0F172A] placeholder-slate-400 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-[border-color,box-shadow]"
                            placeholder="e.g. john@school.com"
                            value={formData.email}
                            onChange={e => setFormData({ ...formData, email: e.target.value })}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-[#0F172A] mb-1">Password</label>
                        <input
                            type="password"
                            required
                            minLength={6}
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-[#FFFFFF] text-[#0F172A] placeholder-slate-400 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-[border-color,box-shadow]"
                            placeholder="Min 6 chars"
                            value={formData.password}
                            onChange={e => setFormData({ ...formData, password: e.target.value })}
                        />
                    </div>

                    <div className="pt-4 flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-2.5 border border-slate-200 bg-[#FFFFFF] text-[#475569] font-semibold rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 py-2.5 bg-[#2572AB] text-white font-semibold rounded-xl hover:bg-[#1E5E91] transition-colors shadow-xs disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                        >
                            {loading ? (
                                <ThinkingOrb state="working" size={20} theme="dark" color="#FFFFFF" aria-label="Creating teacher" />
                            ) : (
                                <>
                                    <Check size={18} />
                                    Create Teacher
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
