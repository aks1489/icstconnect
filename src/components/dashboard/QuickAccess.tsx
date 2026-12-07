import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconUser as User, IconHome as Home, IconLogout as LogOut, IconX as X } from '@tabler/icons-react'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { supabase } from '../../lib/supabase'
import { STUDENT_ACTIONS, TEACHER_ACTIONS, ADMIN_ACTIONS } from '../../config/navigation'
import type { NavItem } from '../../config/navigation'
import type { UserProfile } from '../../types'
import { isAdminSubdomain } from '../../utils/subdomain'
import { SEOHead } from '../common/SEOHead'
import ProfileForm from '../common/ProfileForm'

export default function QuickAccess() {
    const { user, profile, signOut, isSuperAdmin, hasPerm, refreshProfile } = useAuth()
    const { showToast } = useToast()
    const navigate = useNavigate()
    const [isEditProfileOpen, setIsEditProfileOpen] = useState(false)

    // Determine actions based on role
    const role = profile?.role || 'student'

    let actions: NavItem[] = []
    if (role === 'admin' || role === 'super_admin') actions = ADMIN_ACTIONS
    else if (role === 'teacher') actions = TEACHER_ACTIONS
    else actions = STUDENT_ACTIONS

    const allowedActions = actions.filter(
        action => (!action.superAdminOnly || isSuperAdmin) && (!action.requiredPermission || hasPerm(action.requiredPermission))
    )

    const getDashboardRoute = () => {
        if (role === 'admin' || role === 'super_admin') {
            return isAdminSubdomain() ? '/dashboard' : '/admin/dashboard'
        }
        if (role === 'teacher') return '/teacher/dashboard'
        if (role === 'receptionist') return '/staff/reception'
        if (role === 'lab_assistant') return '/staff/lab'
        if (role === 'maintenance') return '/staff/maintenance'
        return '/student/dashboard'
    }

    const handleProfileCardClick = () => {
        if (role === 'student') {
            if (user && profile) {
                setIsEditProfileOpen(true)
            } else {
                navigate('/student/complete-profile')
            }
            return
        }
        navigate(getDashboardRoute())
    }

    const handleProfileSave = async (data: Partial<UserProfile>) => {
        if (!user) return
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
                enrollment_center: data.enrollment_center
            })
            .eq('id', user.id)

        if (error) throw error

        await refreshProfile()
        setIsEditProfileOpen(false)
        showToast('Profile updated successfully!', 'success')
    }

    const handleLogout = async () => {
        await signOut()
        navigate('/')
    }

    const getTimeGreeting = () => {
        const hour = new Date().getHours()
        if (hour < 12) return 'Good Morning'
        if (hour < 18) return 'Good Afternoon'
        return 'Good Evening'
    }

    return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
            <SEOHead
                title="Quick Access Hub - ICST Connect"
                description="Authenticated portal quick access dashboard for ICST students, teachers, and staff."
                canonical="/quick-access"
                noindex={true}
            />
            <div className="max-w-4xl w-full">

                {/* Header Section */}
                <div className="text-center mb-10 animate-in fade-in slide-in-from-top-4 duration-500">
                    <div className="inline-block p-2 px-4 rounded-full bg-[#FFFFFF] border border-slate-200/90 shadow-2xs mb-4">
                        <span className="text-xs font-semibold tracking-wider text-[#475569] uppercase">
                            {role} Portal
                        </span>
                    </div>
                    <h1 className="text-4xl md:text-5xl font-semibold text-[#0F172A] tracking-tight mb-2">
                        {getTimeGreeting()}, <span className="text-[#2572AB]">{profile?.full_name?.split(' ')[0] || 'User'}</span>
                    </h1>
                    <p className="text-[#475569] text-lg">What would you like to do today?</p>
                </div>

                {/* Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-in fade-in zoom-in duration-500 delay-100">

                    {/* Dynamic Actions */}
                    {allowedActions.map((action, index) => (
                        <button
                            key={index}
                            onClick={() => navigate(action.path)}
                            className="bg-[#FFFFFF] p-6 rounded-2xl shadow-2xs hover:shadow-md border border-slate-200/90 hover:border-[#BFDBFE] transition-[transform,box-shadow,border-color] duration-300 group text-left hover:-translate-y-0.5 cursor-pointer"
                        >
                            <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]/60 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform duration-300">
                                <action.icon className={`text-2xl ${action.color}`} size={28} />
                            </div>
                            <h3 className="text-lg font-semibold text-[#0F172A] mb-1 group-hover:text-[#2572AB] transition-colors">
                                {action.label}
                            </h3>
                            <p className="text-sm text-[#475569] font-medium">
                                {action.description}
                            </p>
                        </button>
                    ))}

                    {/* Profile / Workspace Action (Always present) */}
                    <button
                        onClick={handleProfileCardClick}
                        className="bg-[#EFF6FF] hover:bg-[#E0EFFE] p-6 rounded-2xl shadow-2xs hover:shadow-md border border-[#BFDBFE] transition-[transform,box-shadow,background-color] duration-300 group text-left hover:-translate-y-0.5 md:col-span-2 lg:col-span-1 cursor-pointer"
                    >
                        <div className="w-12 h-12 rounded-xl bg-[#FFFFFF] border border-[#BFDBFE] flex items-center justify-center mb-4 group-hover:scale-105 transition-transform duration-300">
                            <User className="text-2xl text-[#2572AB]" size={28} />
                        </div>
                        <h3 className="text-lg font-semibold text-[#0F172A] mb-1 group-hover:text-[#2572AB] transition-colors">
                            {role === 'student' ? 'Edit Profile' : 'Open Dashboard'}
                        </h3>
                        <p className="text-sm text-[#475569] font-medium">
                            {role === 'student' ? 'Update your personal details and settings' : 'Go directly to your main portal workspace'}
                        </p>
                    </button>

                </div>

                {/* Footer Controls */}
                <div className="mt-12 flex justify-center gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-200">
                    <button
                        onClick={() => navigate('/')}
                        className="text-[#475569] hover:text-[#0F172A] text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer"
                    >
                        <Home size={16} /> Home
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                        onClick={handleLogout}
                        className="text-[#475569] hover:text-red-600 text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer"
                    >
                        <LogOut size={16} /> Sign Out
                    </button>
                </div>

            </div>

            {/* Inline Edit Profile Modal for Students */}
            {isEditProfileOpen && user && profile && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
                        onClick={() => setIsEditProfileOpen(false)}
                    />
                    <div className="relative w-full max-w-2xl bg-[#FFFFFF] rounded-3xl shadow-[0_24px_56px_-16px_rgba(15,23,42,0.22)] border border-slate-200/90 overflow-hidden animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b border-slate-200/90 flex justify-between items-center bg-[#F8FAFC] sticky top-0 z-10">
                            <h2 className="text-xl font-semibold text-[#0F172A]">Edit Profile</h2>
                            <button
                                onClick={() => setIsEditProfileOpen(false)}
                                className="w-8 h-8 rounded-full bg-[#FFFFFF] border border-slate-200/90 flex items-center justify-center text-[#475569] hover:text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>
                        <div className="p-6">
                            <ProfileForm
                                initialData={{
                                    ...profile,
                                    id: user.id,
                                    email: user.email || ''
                                }}
                                onSubmit={handleProfileSave}
                                isEditing={true}
                                onCancel={() => setIsEditProfileOpen(false)}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
