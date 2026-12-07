import { useState, useEffect } from 'react'
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { IconChevronRight as ChevronRight, IconList as List, IconLayoutGrid as Grid, IconLogout as LogOut } from '@tabler/icons-react'
import { useAuth } from '../../contexts/AuthContext'
import { TEACHER_ACTIONS } from '../../config/navigation'
import logo from '../../assets/logo.jpg'
import { SEOHead } from '../../components/common/SEOHead'

export default function TeacherLayout() {
    const { signOut, user, profile, hasPerm } = useAuth()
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

    const handleSignOut = async () => {
        await signOut()
        navigate('/login')
    }

    const isActive = (path: string) => location.pathname === path

    return (
        <div className="flex h-screen bg-[#F8FAFC] text-[#0F172A] overflow-hidden">
            <SEOHead
                title="Teacher Portal - ICST Connect"
                description="ICST Connect Faculty and Teacher Portal for managing classes, attendance, and examinations."
                canonical="/teacher"
                noindex={true}
            />
            {/* Mobile Sidebar Overlay */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden"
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
                    {/* Logo Area */}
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
                                <span className="text-lg font-semibold tracking-tight text-[#0F172A] block">Teacher Portal</span>
                                <p className="text-xs text-slate-500">ICST Connect</p>
                            </div>
                        </div>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
                        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4 px-4">
                            Menu
                        </div>
                        {TEACHER_ACTIONS.filter(item => !item.requiredPermission || hasPerm(item.requiredPermission)).map((item) => (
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
                                <span className={isActive(item.path) ? 'font-semibold' : 'font-medium'}>{item.label}</span>
                                {isActive(item.path) && (
                                    <ChevronRight className="ml-auto text-xs text-[#2572AB]/70" size={16} />
                                )}
                            </Link>
                        ))}
                    </nav>

                    {/* User Profile / Logout */}
                    <div className="p-4 border-t border-slate-200/90 bg-[#F8FAFC] shrink-0">
                        <div className="flex items-center gap-3 mb-4 px-2">
                            <div className="w-8 h-8 rounded-full bg-[#EFF6FF] border border-[#BFDBFE]/80 flex items-center justify-center text-xs font-semibold text-[#2572AB] shrink-0">
                                {profile?.full_name?.charAt(0) || 'T'}
                            </div>
                            <div className="overflow-hidden">
                                <p className="text-sm font-semibold text-[#0F172A] truncate">{profile?.full_name || 'Teacher'}</p>
                                <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                            </div>
                        </div>
                        <Link
                            to="/quick-access"
                            className="flex items-center gap-3 w-full p-3 mb-2 rounded-xl text-slate-600 hover:bg-slate-100/80 hover:text-[#0F172A] transition-colors duration-200 group"
                        >
                            <Grid className="text-lg text-slate-400 group-hover:text-[#0F172A]" size={20} />
                            <span className="font-medium text-sm">Quick Access</span>
                        </Link>
                        <button
                            onClick={handleSignOut}
                            className="flex items-center gap-3 w-full p-3 rounded-xl text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition-colors duration-200 group cursor-pointer"
                        >
                            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center group-hover:bg-rose-100 transition-colors">
                                <LogOut className="text-lg" size={20} />
                            </div>
                            <div className="text-left">
                                <p className="text-sm font-semibold">Sign Out</p>
                                <p className="text-xs text-slate-500 group-hover:text-rose-500">End session</p>
                            </div>
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col h-full overflow-hidden relative">
                {/* Header for Mobile and Desktop */}
                <header className="h-16 bg-[#FFFFFF] border-b border-slate-200/90 flex items-center justify-between px-4 lg:px-8 z-20 shrink-0">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                            className="p-2 -ml-2 rounded-lg hover:bg-slate-100/80 text-slate-600 hover:text-[#0F172A] lg:hidden cursor-pointer transition-colors"
                            aria-label="Toggle navigation menu"
                        >
                            <List className="text-2xl" size={24} />
                        </button>
                        <span className="font-semibold text-[#0F172A] lg:hidden">Teacher Portal</span>
                    </div>

                    <div className="flex items-center gap-3">
                        <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80">
                            Faculty Workspace
                        </span>
                    </div>
                </header>

                {/* Scrollable Page Content */}
                <main className="flex-1 overflow-x-hidden overflow-y-auto bg-[#F8FAFC] p-4 lg:p-8 scroll-smooth">
                    <div className="max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    )
}
