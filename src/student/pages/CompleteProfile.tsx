import { useNavigate, useOutletContext } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import type { UserProfile } from '../../types'
import ProfileForm from '../../components/common/ProfileForm'
import logo from '../../assets/logo.jpg'

export default function CompleteProfile() {
    const { user, profile, refreshProfile } = useAuth()
    const navigate = useNavigate()
    const { dismissAlert } = useOutletContext<any>() || {}

    const handleSubmit = async (data: Partial<UserProfile>) => {
        if (!user) return

        try {
            const { error } = await supabase
                .from('profiles')
                .update({
                    full_name: data.full_name,
                    guardian_name: data.guardian_name,
                    dob: data.dob,
                    address: data.address,
                    pincode: data.pincode,
                    district: data.district,
                    state: data.state,
                    avatar_url: data.avatar_url,
                    phone: data.phone,
                    post_office: data.post_office,
                    enrollment_center: data.enrollment_center,
                    // Helper logic could be added here to mark "is_complete" if you add a boolean flag col
                })
                .eq('id', user.id)

            if (error) throw error

            // Refresh context to acknowledge changes
            await refreshProfile()

            // Go to dashboard
            navigate('/student/dashboard')

        } catch (error) {
            console.error('Error updating profile:', error)
            throw error
        }
    }

    if (!user) return null

    return (
        <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-3xl bg-[#FFFFFF] rounded-3xl shadow-xs border border-slate-200/90 overflow-hidden animate-in fade-in zoom-in duration-500">
                <div className="bg-[#FFFFFF] border-b border-slate-200/90 p-8 text-center">
                    <div className="flex flex-col items-center">
                        <img
                            src={logo}
                            alt="ICST Logo"
                            width={64}
                            height={64}
                            className="w-16 h-16 rounded-2xl shadow-xs border border-slate-200/90 mb-4 object-cover"
                        />
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80 mb-3">
                            Student Onboarding
                        </span>
                        <h1 className="text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-tight mb-2">Complete Your Profile</h1>
                        <p className="text-slate-600 text-sm max-w-md mx-auto">
                            Welcome to ICST Connect. Please provide your details to finish setting up your student account.
                        </p>
                    </div>
                </div>

                <div className="p-8">
                    <ProfileForm
                        initialData={{
                            ...(profile || {}),
                            full_name: profile?.full_name || '',
                            email: user.email || profile?.email || '',
                            id: user.id
                        }}
                        onSubmit={handleSubmit}
                        onInteraction={dismissAlert}
                    />
                </div>
            </div>

            <p className="text-slate-500 text-xs mt-6 text-center">
                © {new Date().getFullYear()} ICST Connect. All rights reserved.
            </p>
        </div>
    )
}
