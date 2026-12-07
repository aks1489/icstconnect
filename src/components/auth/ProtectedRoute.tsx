import { Navigate, useLocation, Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { IconShieldLock, IconArrowLeft } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import SEOHead from '../common/SEOHead'
import { isAdminSubdomain } from '../../utils/subdomain'

interface ProtectedRouteProps {
    children: React.ReactNode
    requireAdmin?: boolean
    requireSuperAdmin?: boolean
    requireTeacher?: boolean
    requireStudent?: boolean
    requireStaff?: boolean
    allowedRoles?: string[]
    requiredPermission?: string
}

export default function ProtectedRoute({
    children,
    requireAdmin = false,
    requireSuperAdmin = false,
    requireTeacher = false,
    requireStudent = false,
    requireStaff = false,
    allowedRoles,
    requiredPermission
}: ProtectedRouteProps) {
    const { user, profile, isAdmin, isSuperAdmin, isTeacher, isStaff, hasPerm, loading } = useAuth()
    const location = useLocation()

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-[#F8FAFC]">
                <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" aria-label="Verifying session" />
            </div>
        )
    }

    if (!user) {
        // Redirect to login but save the attempted location
        if (requireSuperAdmin || requireAdmin) {
            const loginPath = isAdminSubdomain() ? '/login' : '/admin/login'
            return <Navigate to={loginPath} state={{ from: location }} replace />
        }
        if (requireTeacher) {
            return <Navigate to="/teacher/login" state={{ from: location }} replace />
        }
        if (requireStaff) {
            return <Navigate to="/staff/login" state={{ from: location }} replace />
        }
        return <Navigate to="/login" state={{ from: location }} replace />
    }

    if (profile?.requires_password_change && location.pathname !== '/force-password-change') {
        return <Navigate to="/force-password-change" replace />
    }

    // Role-based destination resolver for unauthorized attempts
    const getRoleHome = () => {
        const role = profile?.role
        if (role === 'admin' || role === 'super_admin') {
            return isAdminSubdomain() ? '/dashboard' : '/admin/dashboard'
        }
        if (role === 'teacher') return '/teacher/dashboard'
        if (role === 'receptionist') return '/staff/reception'
        if (role === 'lab_assistant') return '/staff/lab'
        if (role === 'maintenance') return '/staff/maintenance'
        return '/student/dashboard'
    }

    if (requireSuperAdmin && !isSuperAdmin) {
        return <Navigate to={isAdminSubdomain() ? '/dashboard' : '/admin/dashboard'} replace />
    }

    if (requireAdmin && !isAdmin) {
        return <Navigate to={getRoleHome()} replace />
    }

    if (requireTeacher && !isTeacher) {
        return <Navigate to={getRoleHome()} replace />
    }

    if (requireStaff && !isStaff) {
        return <Navigate to="/student/dashboard" replace />
    }

    if (allowedRoles && profile?.role && !allowedRoles.includes(profile.role)) {
        return <Navigate to={getRoleHome()} replace />
    }

    if (requireStudent && (isAdmin || isStaff)) {
        return <Navigate to={getRoleHome()} replace />
    }

    // Capability matrix permission gate
    if (requiredPermission && !isSuperAdmin && !hasPerm(requiredPermission)) {
        return (
            <div className="min-h-[75vh] flex items-center justify-center p-4">
                <SEOHead
                    title="Access Restricted - ICST Connect"
                    canonical={location.pathname}
                    noindex={true}
                />
                <div className="max-w-md w-full p-8 rounded-3xl bg-[#FFFFFF] border border-slate-200/90 shadow-[0_24px_54px_-16px_rgba(15,23,42,0.16)] text-center space-y-4">
                    <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-600 mx-auto flex items-center justify-center">
                        <IconShieldLock size={34} />
                    </div>
                    <div className="space-y-1">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-xs font-medium text-amber-700">
                            Capability Restricted
                        </span>
                        <h1 className="text-xl font-semibold text-[#0F172A]">
                            Permission Required
                        </h1>
                    </div>
                    <p className="text-xs text-[#475569] leading-relaxed">
                        Access to this section requires the capability <code className="px-1.5 py-0.5 rounded bg-[#EFF6FF] border border-[#BFDBFE]/80 font-mono text-[11px] text-[#2572AB]">{requiredPermission}</code>, which is currently revoked or not assigned to your account in the Super Admin Permission Matrix.
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                        Active role: <span className="font-semibold text-[#0F172A] capitalize">{profile?.role || 'Guest'}</span>
                    </p>
                    <div className="pt-2">
                        <Link
                            to={getRoleHome() === location.pathname ? '/quick-access' : getRoleHome()}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#2572AB] text-white font-semibold text-xs transition-colors shadow-sm no-underline"
                        >
                            <IconArrowLeft size={16} />
                            {getRoleHome() === location.pathname ? 'Return to Safe Hub' : 'Return to Safe Dashboard'}
                        </Link>
                    </div>
                </div>
            </div>
        )
    }

    return <>{children}</>
}

