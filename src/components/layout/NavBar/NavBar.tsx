import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { 
    IconHome as Home, 
    IconBook as Book, 
    IconAward as Award, 
    IconBell as Bell, 
    IconPhoto as ImageIcon, 
    IconFileCheck as FileCheck, 
    IconKeyboard as Keyboard, 
    IconMessageDots as MessageDots, 
    IconInfoCircle as Info, 
    IconLayoutDashboard as LayoutDashboard, 
    IconUser as User, 
    IconMenu2 as Menu, 
    IconX as X 
} from '@tabler/icons-react'
import ThemeToggle from '../../ui/ThemeToggle'
import logo from '../../../assets/logo.jpg'

interface NavigationProps {
    onLoginClick: () => void
    user?: any
}

export const NavigationHeader: React.FC<NavigationProps> = ({ onLoginClick, user }) => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const location = useLocation();

    // Check if we are on admin or teacher login pages
    const isRestrictedAuthPage = ['/admin/login', '/teacher/login'].includes(location.pathname);

    const navLinks = [
        { name: 'Home', href: '/', icon: Home },
        { name: 'Courses', href: '/courses', icon: Book },
        { name: 'Scholarships', href: '/scholarships', icon: Award },
        { name: 'Notifications', href: '/notifications', icon: Bell },
        { name: 'Gallery', href: '/gallery', icon: ImageIcon },
        { name: 'Online Test', href: '/online-test', icon: FileCheck },
        { name: 'Typing', href: '/typing-practice', icon: Keyboard },
        { name: 'Connect', href: '/connect', icon: MessageDots },
        { name: 'About Us', href: '/about', icon: Info },
    ];

    const getLinkClasses = (isActive: boolean) =>
        isActive
            ? 'text-[#2572AB] bg-[#EFF6FF] font-semibold'
            : 'text-slate-600 hover:text-[#0F172A] hover:bg-slate-100/75';

    return (
        <>
            <nav
                className="fixed top-0 left-0 right-0 z-[1040] bg-white/88 backdrop-blur-xl border-b border-slate-200/80 shadow-[0_1px_0_rgba(15,23,42,0.04)] py-3 transition-[background-color,border-color,box-shadow] duration-200"
            >
                <div className="container mx-auto px-4 md:px-6">
                    <div className="flex items-center justify-between">
                        {/* Logo */}
                        <Link to="/" className="flex items-center gap-3 group no-underline">
                            <img
                                src={logo}
                                alt="ICST Chowberia Official Institute Logo"
                                width={40}
                                height={40}
                                className="w-10 h-10 rounded-xl object-cover shadow-xs border border-slate-200/80"
                            />
                            <div className="flex flex-col">
                                <span className="font-bold text-lg leading-none tracking-tight text-[#0F172A]">ICST</span>
                                <span className="text-[0.65rem] font-medium tracking-wider uppercase text-slate-500">Chowberia</span>
                            </div>
                        </Link>

                        {/* Desktop Navigation */}
                        <div className="hidden lg:flex items-center gap-5">
                            <ul className="flex items-center gap-1.5 mb-0 list-none">
                                {navLinks.map((link) => (
                                    <li key={link.name}>
                                        <Link
                                            to={link.href}
                                            className={`text-sm font-medium transition-colors duration-150 relative group no-underline whitespace-nowrap px-3 py-1.5 rounded-lg ${getLinkClasses(location.pathname === link.href)}`}
                                        >
                                            {link.name}
                                        </Link>
                                    </li>
                                ))}
                            </ul>

                            <div className="h-6 w-px mx-2 bg-slate-200"></div>

                            {user ? (
                                <Link
                                    to={user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'}
                                    className="px-5 py-2 rounded-xl bg-[#0F172A] hover:bg-[#2572AB] text-white text-sm font-semibold shadow-sm hover:shadow-md transition-[background-color,transform,box-shadow] duration-200 flex items-center gap-2 hover:-translate-y-0.5 flex-shrink-0 whitespace-nowrap no-underline"
                                >
                                    <LayoutDashboard size={18} />
                                    <span>Dashboard</span>
                                </Link>
                            ) : (
                                !isRestrictedAuthPage && (
                                    <button
                                        onClick={onLoginClick}
                                        className="px-5 py-2 rounded-xl bg-[#0F172A] hover:bg-[#2572AB] text-white text-sm font-semibold transition-[background-color,transform,box-shadow] duration-200 flex items-center gap-2 hover:-translate-y-0.5 flex-shrink-0 whitespace-nowrap shadow-sm hover:shadow-md cursor-pointer"
                                    >
                                        <User size={18} />
                                        <span>Login</span>
                                    </button>
                                )
                            )}

                            <ThemeToggle />
                        </div>

                        {/* Mobile Menu Button */}
                        <button
                            className="lg:hidden text-2xl focus:outline-none transition-colors duration-200 text-[#0F172A] cursor-pointer"
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            aria-label="Toggle Navigation Menu"
                        >
                            {isMobileMenuOpen ? <X /> : <Menu />}
                        </button>
                    </div>
                </div>

                {/* Mobile Menu Backdrop */}
                {isMobileMenuOpen && (
                    <div 
                        className="fixed inset-0 top-[57px] bg-[#0F172A]/40 backdrop-blur-xs z-[-1] lg:hidden animate-in fade-in duration-200"
                        onClick={() => setIsMobileMenuOpen(false)}
                    />
                )}

                {/* Mobile Menu Dropdown */}
                <div 
                    className={`lg:hidden absolute top-full left-0 right-0 bg-[#FFFFFF]/96 backdrop-blur-xl border-b border-slate-200/80 shadow-xl transition-[max-height,opacity,transform] duration-250 overflow-hidden ${
                        isMobileMenuOpen 
                            ? 'max-h-[460px] opacity-100 translate-y-0 pointer-events-auto' 
                            : 'max-h-0 opacity-0 -translate-y-2 pointer-events-none'
                    }`}
                >
                    <div className="container mx-auto px-3.5 py-3 flex flex-col gap-2.5">
                        {/* 3x3 Grid of Navigation Items */}
                        <div className="grid grid-cols-3 gap-2">
                            {navLinks.map((link) => {
                                const Icon = link.icon;
                                const isActive = location.pathname === link.href;
                                return (
                                    <Link
                                        key={link.name}
                                        to={link.href}
                                        className={`flex flex-col items-center justify-center p-2 rounded-xl transition-[background-color,color,transform] duration-150 no-underline group active:scale-95 ${
                                            isActive
                                                ? 'bg-[#2572AB] text-white shadow-sm'
                                                : 'bg-[#F8FAFC] text-[#475569] hover:bg-slate-100 hover:text-[#0F172A] border border-slate-200/70'
                                        }`}
                                        onClick={() => setIsMobileMenuOpen(false)}
                                    >
                                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center mb-1 ${
                                            isActive
                                                ? 'bg-white/20 text-white'
                                                : 'bg-[#FFFFFF] text-[#475569] shadow-xs'
                                        }`}>
                                            <Icon size={16} />
                                        </div>
                                        <span className={`text-[10px] sm:text-[11px] font-semibold tracking-tight text-center leading-tight truncate max-w-full px-0.5 ${
                                            isActive ? 'text-white' : 'text-[#0F172A]'
                                        }`}>
                                            {link.name}
                                        </span>
                                    </Link>
                                );
                            })}
                        </div>

                        {/* Bottom Actions Row: Dashboard/Login + Theme Toggle */}
                        <div className="pt-2 border-t border-slate-200/70 flex items-center gap-2">
                            {user ? (
                                <Link
                                    to={user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'}
                                    className="flex-1 py-2 px-3 rounded-xl bg-[#0F172A] hover:bg-[#2572AB] text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 no-underline shadow-xs"
                                    onClick={() => setIsMobileMenuOpen(false)}
                                >
                                    <LayoutDashboard size={16} />
                                    <span>Dashboard</span>
                                </Link>
                            ) : (
                                !isRestrictedAuthPage && (
                                    <button
                                        onClick={() => {
                                             onLoginClick();
                                            setIsMobileMenuOpen(false);
                                        }}
                                        className="flex-1 py-2 px-3 rounded-xl bg-[#0F172A] hover:bg-[#2572AB] text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                                    >
                                        <User size={16} />
                                        <span>Login / Sign Up</span>
                                    </button>
                                )
                            )}

                            <div className="shrink-0 flex items-center">
                                <ThemeToggle />
                            </div>
                        </div>
                    </div>
                </div>
            </nav>
        </>
    )
}

export const NavigationFooter: React.FC<NavigationProps> = ({ onLoginClick, user }) => {
    const location = useLocation();
    const isRestrictedAuthPage = ['/admin/login', '/teacher/login'].includes(location.pathname);

    return (
        <div className="lg:hidden">
            <nav className="bg-[#FFFFFF]/95 backdrop-blur-md border-t border-slate-200/80 shadow-[0_-4px_20px_-5px_rgba(15,23,42,0.08)] fixed bottom-0 left-0 right-0 w-full z-[1030] pb-[env(safe-area-inset-bottom)]">
                <div className="w-full h-full">
                    <div className="flex justify-evenly items-center w-full h-full py-3">
                        <Link to="/" className="no-underline text-slate-500 hover:text-[#2572AB] active:text-[#2572AB] flex flex-col items-center gap-1 transition-colors group">
                            <div className="active:scale-90 transition-transform duration-150">
                                <Home size={24} />
                            </div>
                            <span className="text-[10px] font-medium">Home</span>
                        </Link>
                        <Link to="/courses" className="no-underline text-slate-500 hover:text-[#2572AB] active:text-[#2572AB] flex flex-col items-center gap-1 transition-colors group">
                            <div className="active:scale-90 transition-transform duration-150">
                                <Book size={24} />
                            </div>
                            <span className="text-[10px] font-medium">Courses</span>
                        </Link>
                        <div className="relative -top-5">
                            {user ? (
                                <Link
                                    to={user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'}
                                    className="w-12 h-12 rounded-full bg-[#2572AB] hover:bg-[#1E5E91] text-white flex items-center justify-center shadow-[0_10px_22px_-8px_rgba(37,114,171,0.55)] active:scale-95 transition-[background-color,transform] duration-150"
                                >
                                    <LayoutDashboard size={24} />
                                </Link>
                            ) : (
                                !isRestrictedAuthPage ? (
                                    <button
                                        onClick={onLoginClick}
                                        className="w-12 h-12 rounded-full bg-[#0F172A] hover:bg-[#2572AB] text-white flex items-center justify-center shadow-[0_10px_22px_-8px_rgba(15,23,42,0.45)] active:scale-95 transition-[background-color,transform] duration-150 cursor-pointer"
                                        aria-label="Login"
                                    >
                                        <User size={24} />
                                    </button>
                                ) : (
                                    null
                                )
                            )}
                        </div>
                        <Link to="/gallery" className="no-underline text-slate-500 hover:text-[#2572AB] active:text-[#2572AB] flex flex-col items-center gap-1 transition-colors group">
                            <div className="active:scale-90 transition-transform duration-150">
                                <ImageIcon size={24} />
                            </div>
                            <span className="text-[10px] font-medium">Gallery</span>
                        </Link>
                        <Link to="/about" className="no-underline text-slate-500 hover:text-[#2572AB] active:text-[#2572AB] flex flex-col items-center gap-1 transition-colors group">
                            <div className="active:scale-90 transition-transform duration-150">
                                <Info size={24} />
                            </div>
                            <span className="text-[10px] font-medium">About</span>
                        </Link>
                    </div>
                </div>
            </nav>
        </div>
    )
}
