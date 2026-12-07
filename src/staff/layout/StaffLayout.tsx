import { useState, useEffect } from 'react'
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import {
    IconLogout as LogOut,
    IconReceipt as Receipt,
    IconBuildingCommunity as Building2,
    IconMenu2 as Menu2
} from '@tabler/icons-react'
import { useAuth } from '../../contexts/AuthContext'
import logo from '../../assets/logo.jpg'
import { SEOHead } from '../../components/common/SEOHead'

export default function StaffLayout() {
    const { profile, signOut, hasPerm } = useAuth()
    const navigate = useNavigate()
    const location = useLocation()
    const [isSidebarOpen, setIsSidebarOpen] = useState(() => window.innerWidth >= 1024)

    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth >= 1024) {
                setIsSidebarOpen(true)
            } else {
                setIsSidebarOpen(false)
            }
        }
        window.addEventListener('resize', handleResize)
        return () => window.removeEventListener('resize', handleResize)
    }, [])

    const handleSignOut = async () => {
        await signOut()
        navigate('/staff/login')
    }

    const role = profile?.role || 'staff'

    const getRoleDetails = () => {
        switch (role) {
            case 'receptionist':
                return {
                    title: 'Reception Portal',
                    badge: 'Front Desk In-Charge',
                    homePath: '/staff/reception'
                }
            case 'lab_assistant':
                return {
                    title: 'Lab Assistant Portal',
                    badge: 'Computer Lab Infrastructure',
                    homePath: '/staff/lab'
                }
            case 'maintenance':
                return {
                    title: 'Maintenance Portal',
                    badge: 'Campus Facilities & Hygiene',
                    homePath: '/staff/maintenance'
                }
            default:
                return {
                    title: 'Staff Portal',
                    badge: 'Institutional Staff',
                    homePath: '/staff/reception'
                }
        }
    }

    const roleDetails = getRoleDetails()

    const navItems = [
        {
            label: 'Dashboard Hub',
            path: roleDetails.homePath,
            icon: Building2,
            requiredPermission: 'dashboard.view'
        },
        {
            label: 'My Payslips & Salary',
            path: `${roleDetails.homePath}/payslips`,
            icon: Receipt,
            requiredPermission: 'payroll.view'
        }
    ]

    const isActive = (path: string) => location.pathname === path

    return (
        <div className="flex h-screen bg-[#F8FAFC] text-[#0F172A] overflow-hidden">
            <SEOHead
                title={`${roleDetails.title} - ICST Connect`}
                description="Staff Operational Portal at Institute of Computer Science & Technology."
                canonical="/staff"
                noindex={true}
            />

            {/* Mobile Sidebar Overlay */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden backdrop-blur-xs"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`
                    fixed lg:static inset-y-0 left-0 z-40
                    bg-[#FFFFFF] text-[#0F172A] border-r border-slate-200/90 transition-[width,transform] duration-300 ease-in-out
                    ${isSidebarOpen ? 'w-72 translate-x-0' : '-translate-x-full lg:translate-x-0 lg:w-0 lg:overflow-hidden w-72'}
                    flex flex-col shadow-xl lg:shadow-none
                `}
            >
                <div className="w-72 flex flex-col h-full">
                    {/* Header Logo */}
                    <div className="h-20 flex items-center px-6 border-b border-slate-200/90 bg-[#FFFFFF] shrink-0">
                        <div className="flex items-center gap-3">
                            <img
                                src={logo}
                                alt="ICST Logo"
                                width={40}
                                height={40}
                                className="w-10 h-10 rounded-xl object-cover shadow-2xs border border-slate-200/90"
                            />
                            <div>
                                <span className="text-base font-semibold tracking-tight text-[#0F172A] block">
                                    {roleDetails.title}
                                </span>
                                <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-500">
                                    {roleDetails.badge}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
                        <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-4 px-3">
                            Operational Hub
                        </div>
                        {navItems.filter(item => !item.requiredPermission || hasPerm(item.requiredPermission)).map(item => (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`
                                    flex items-center gap-3 px-4 py-3 rounded-xl border transition-colors duration-200 group
                                    ${isActive(item.path)
                                        ? 'bg-[#EFF6FF] text-[#2572AB] border-[#BFDBFE]/80 font-semibold'
                                        : 'border-transparent text-slate-600 hover:bg-slate-100/80 hover:text-[#0F172A]'
                                    }
                                `}
                            >
                                <item.icon className={`text-lg ${isActive(item.path) ? 'text-[#2572AB]' : 'text-slate-400 group-hover:text-[#0F172A]'}`} size={20} />
                                <span className={`text-sm ${isActive(item.path) ? 'font-semibold' : 'font-medium'}`}>{item.label}</span>
                            </Link>
                        ))}
                    </nav>

                    {/* User Profile Info & Sign Out */}
                    <div className="p-4 border-t border-slate-200/90 bg-[#F8FAFC] shrink-0">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#2572AB] flex items-center justify-center font-semibold text-sm shrink-0 border border-[#BFDBFE]/80">
                                    {profile?.full_name?.charAt(0) || 'S'}
                                </div>
                                <div className="min-w-0">
                                    <div className="text-sm font-semibold truncate text-[#0F172A]">
                                        {profile?.full_name || 'Staff Member'}
                                    </div>
                                    <div className="text-[10px] text-slate-500 capitalize">
                                        {role.replace('_', ' ')}
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                                <button
                                    onClick={handleSignOut}
                                    title="Sign Out"
                                    aria-label="Sign Out"
                                    className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                >
                                    <LogOut size={18} />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                {/* Top Navbar */}
                <header className="h-16 bg-[#FFFFFF] border-b border-slate-200/90 flex items-center justify-between px-4 lg:px-8 shrink-0">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                            className="p-2 -ml-2 text-slate-600 hover:bg-slate-100/80 hover:text-[#0F172A] rounded-lg lg:hidden cursor-pointer transition-colors"
                            aria-label="Toggle navigation menu"
                        >
                            <Menu2 size={24} />
                        </button>
                        <div className="flex items-center gap-2 lg:hidden">
                            <img src={logo} alt="ICST Logo" width={32} height={32} className="w-8 h-8 rounded-lg object-cover border border-slate-200/90" />
                            <span className="font-semibold text-sm text-[#0F172A]">{roleDetails.title}</span>
                        </div>
                    </div>
                    <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80">
                        {roleDetails.badge}
                    </span>
                </header>

                {/* Outlet */}
                <main className="flex-1 overflow-y-auto bg-[#F8FAFC] p-4 sm:p-6 lg:p-8">
                    <div className="max-w-6xl mx-auto">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    )
}
