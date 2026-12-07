import { useState, useEffect } from 'react'
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { IconChevronRight as ChevronRight, IconList as List, IconLayoutGrid as Grid, IconLogout as LogOut } from '@tabler/icons-react'
import { useAuth } from '../../contexts/AuthContext'
import { ADMIN_ACTIONS } from '../../config/navigation'
import logo from '../../assets/logo.jpg'
import ThemeToggle from '../../components/ui/ThemeToggle'
import { SEOHead } from '../../components/common/SEOHead'
import { isAdminSubdomain, resolveAdminPath } from '../../utils/subdomain'

export default function AdminLayout() {
    const { signOut, isSuperAdmin, hasPerm } = useAuth()
    const navigate = useNavigate()
    const location = useLocation()

    // Initialize based on screen width - default closed on mobile, open on desktop
    const [isSidebarOpen, setIsSidebarOpen] = useState(() => window.innerWidth >= 1024)

    // Handle screen resize to auto-open/close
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

    const onAdminSubdomain = isAdminSubdomain()

    const handleSignOut = async () => {
        await signOut()
        navigate(onAdminSubdomain ? '/login' : '/admin/login')
    }

    const isActive = (path: string) => {
        return location.pathname === path
    }

    return (
        <div className="flex h-screen bg-[#F8FAFC] text-[#0F172A] overflow-hidden">
            <SEOHead
                title="Admin Portal - ICST Connect"
                description="ICST Connect Administrative Management Dashboard."
                canonical={onAdminSubdomain ? (location.pathname || '/') : '/admin'}
                noindex={true}
            />
            {/* Mobile Sidebar Overlay */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-30 lg:hidden"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`
                    fixed lg:static inset-y-0 left-0 z-40
                    bg-[#FFFFFF] text-[#0F172A] border-r border-slate-200/90 transition-[width,transform] duration-300 ease-in-out
                    ${isSidebarOpen ? 'w-72 translate-x-0' : '-translate-x-full lg:translate-x-0 lg:w-0 lg:overflow-hidden w-72'}
                    flex flex-col shadow-sm lg:shadow-none
                `}
            >
                <div className="w-72 flex flex-col h-full">
                    {/* Logo Area */}
                    <div className="h-20 flex items-center px-8 border-b border-slate-200/90 bg-[#FFFFFF] shrink-0">
                        <Link to={onAdminSubdomain ? '/dashboard' : '/admin/dashboard'} className="flex items-center gap-3">
                            <img
                                src={logo}
                                alt="ICST Logo"
                                width={40}
                                height={40}
                                className="w-10 h-10 rounded-xl object-cover border border-slate-200/90 shadow-xs"
                            />
                            <div>
                                <span className="text-lg font-semibold tracking-tight block text-[#0F172A]">Admin Portal</span>
                                <p className="text-xs text-[#64748B]">ICST Connect</p>
                            </div>
                        </Link>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
                        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 px-4">
                            Main Menu
                        </div>
                        {ADMIN_ACTIONS
                            .filter(item => (!item.superAdminOnly || isSuperAdmin) && (!item.requiredPermission || hasPerm(item.requiredPermission)))
                            .map((item) => {
                                const targetPath = resolveAdminPath(item.path)
                                const isItemActive = isActive(targetPath)
                                return (
                                    <Link
                                        key={item.path}
                                        to={targetPath}
                                        className={`
                                            flex items-center gap-3 px-4 py-2.5 rounded-xl transition-colors duration-200 group
                                            ${isItemActive
                                                ? 'bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80 font-semibold'
                                                : 'text-[#475569] border border-transparent hover:bg-slate-50 hover:text-[#0F172A] font-medium'
                                            }
                                        `}
                                    >
                                        <item.icon className={`text-lg ${isItemActive ? 'text-[#2572AB]' : 'text-slate-400 group-hover:text-[#0F172A]'}`} size={20} />
                                        <span className="flex-1 truncate text-sm">{item.label}</span>
                                        {item.superAdminOnly && (
                                            <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]">
                                                Root
                                            </span>
                                        )}
                                        {isItemActive && (
                                            <ChevronRight className="ml-auto text-xs text-[#2572AB]/70 shrink-0" size={16} />
                                        )}
                                    </Link>
                                )
                            })}
                    </nav>

                    {/* User Profile / Logout */}
                    <div className="p-4 border-t border-slate-200/90 bg-[#FFFFFF] shrink-0">
                        <Link
                            to="/quick-access"
                            className="flex items-center gap-3 w-full p-3 mb-1.5 rounded-xl text-[#475569] hover:bg-slate-50 hover:text-[#0F172A] transition-colors duration-200 group"
                        >
                            <Grid className="text-lg text-slate-400 group-hover:text-[#0F172A]" size={20} />
                            <span className="font-medium text-sm">Quick Access</span>
                        </Link>
                        <button
                            onClick={handleSignOut}
                            className="flex items-center gap-3 w-full p-3 rounded-xl text-[#475569] hover:bg-red-50 hover:text-red-600 transition-colors duration-200 group cursor-pointer"
                        >
                            <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center group-hover:bg-red-100 group-hover:text-red-600 transition-colors">
                                <LogOut className="text-lg" size={20} />
                            </div>
                            <div className="text-left">
                                <p className="text-sm font-medium">Sign Out</p>
                                <p className="text-xs text-[#64748B] group-hover:text-red-500">End session</p>
                            </div>
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col h-full overflow-hidden relative">
                {/* Header for Mobile and Desktop Toggle */}
                <header className="h-16 bg-[#FFFFFF]/92 backdrop-blur-md border-b border-slate-200/90 flex items-center justify-between px-4 lg:px-8 z-20 transition-colors">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                            className="p-2 -ml-2 rounded-lg hover:bg-slate-100 text-slate-600 lg:hidden cursor-pointer"
                        >
                            <List className="text-2xl" size={24} />
                        </button>
                        <span className="font-semibold text-[#0F172A] lg:hidden">Admin Panel</span>
                    </div>

                    <div className="flex items-center gap-3">
                        <ThemeToggle />
                    </div>
                </header>

                {/* Scrollable Page Content */}
                {location.pathname.endsWith('/mailbox') || location.pathname.includes('/mailbox') ? (
                    <main className="flex-1 overflow-hidden bg-[#F8FAFC] h-full w-full">
                        <Outlet />
                    </main>
                ) : (
                    <main className="flex-1 overflow-x-hidden overflow-y-auto bg-[#F8FAFC] p-4 lg:p-8 scroll-smooth transition-colors">
                        <div className="max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <Outlet />
                        </div>
                    </main>
                )}
            </div>
        </div>
    )
}
