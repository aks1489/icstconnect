import React, { useMemo, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
    IconArrowLeft,
    IconExternalLink,
    IconShare,
    IconQrcode,
    IconPhone,
    IconMail,
    IconCopy,
    IconCheck,
    IconSearch,
    IconShieldCheck,
    IconSchool,
    IconKeyboard,
    IconAward,
    IconBook,
    IconX,
    IconMapPin,
    IconBrandWhatsapp,
    IconLock,
    IconBriefcase,
    IconClipboardCheck,
    IconTicket
} from '@tabler/icons-react';

import logo from '../assets/logo.jpg';
import SEOHead from '../components/common/SEOHead';
import DiscountForm from './Connect/DiscountForm';

// Official Multi-Colored Modern Google Maps Pin SVG
const GoogleMapsLogo: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
    <svg className={className} viewBox="0 0 92.3 132.3" width="100%" height="100%" aria-hidden="true">
        <path fill="#1a73e8" d="M60.2 2.2C55.8.8 51 0 46.1 0 32 0 19.3 6.4 10.8 16.5l21.8 18.3L60.2 2.2z" />
        <path fill="#ea4335" d="M10.8 16.5C4.1 24.5 0 34.9 0 46.1c0 8.7 1.7 15.7 4.6 22l28-33.3-21.8-18.3z" />
        <path fill="#4285f4" d="M46.2 28.5c9.8 0 17.7 7.9 17.7 17.7 0 4.3-1.6 8.3-4.2 11.4 0 0 13.9-16.6 27.5-32.7-5.6-10.8-15.3-19-27-22.7L32.6 34.8c3.3-3.8 8.1-6.3 13.6-6.3" />
        <path fill="#fbbc04" d="M46.2 63.8c-9.8 0-17.7-7.9-17.7-17.7 0-4.3 1.5-8.3 4.1-11.3l-28 33.3c4.8 10.6 12.8 19.2 21 29.9l34.1-40.5c-3.3 3.9-8.1 6.3-13.5 6.3" />
        <path fill="#34a853" d="M59.1 109.2c15.4-24.1 33.3-35 33.3-63 0-7.7-1.9-14.9-5.2-21.3L25.6 98c2.6 3.4 5.3 7.3 7.9 11.3 9.4 14.5 6.8 23.1 12.8 23.1s3.4-8.7 12.8-23.2" />
    </svg>
);

// Official Facebook Logo SVG
const FacebookLogo: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
    <svg className={className} viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true">
        <path fill="#1877F2" d="M24 4C12.95 4 4 12.95 4 24c0 9.96 7.34 18.23 16.87 19.72v-13.9h-5.08V24h5.08v-4.4c0-5.01 2.99-7.79 7.57-7.79 2.19 0 4.48.39 4.48.39v4.92h-2.52c-2.48 0-3.26 1.54-3.26 3.12V24h5.54l-.89 5.82h-4.66v13.9C36.66 42.23 44 33.96 44 24 44 12.95 35.05 4 24 4z" />
    </svg>
);

// Official Instagram Gradient Logo SVG
const InstagramLogo: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
    <svg className={className} viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true">
        <defs>
            <radialGradient id="instagram_grad_connect" cx="24" cy="46" r="44" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#f09433" />
                <stop offset="0.25" stopColor="#e6683c" />
                <stop offset="0.5" stopColor="#dc2743" />
                <stop offset="0.75" stopColor="#cc2366" />
                <stop offset="1" stopColor="#bc1888" />
            </radialGradient>
        </defs>
        <rect x="2" y="2" width="44" height="44" rx="12" ry="12" fill="url(#instagram_grad_connect)" />
        <path fill="#fff" d="M24 13c-6.1 0-11 4.9-11 11s4.9 11 11 11 11-4.9 11-11-4.9-11-11-11zm0 18c-3.9 0-7-3.1-7-7s3.1-7 7-7 7 3.1 7 7-3.1 7-7 7z" />
        <circle cx="35" cy="13" r="2.5" fill="#fff" />
        <path fill="none" stroke="#fff" strokeWidth="3.5" d="M34 8H14c-3.3 0-6 2.7-6 6v20c0 3.3 2.7 6 6 6h20c3.3 0 6-2.7 6-6V14c0-3.3-2.7-6-6-6z" />
    </svg>
);

// Official WhatsApp Logo SVG
const WhatsAppLogo: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
    <svg className={className} viewBox="0 0 100 101" width="100%" height="100%" aria-hidden="true">
        <path fill="#25D366" d="M50.1 5.3c-24.6 0-44.6 20-44.6 44.6 0 7.9 2.1 15.6 6.1 22.4L5.3 95.8l24-6.3c6.6 3.6 14 5.5 21.6 5.5 24.6 0 44.6-20 44.6-44.6C94.7 25.3 74.7 5.3 50.1 5.3z" />
        <path fill="#FFF" d="M75.2 65.5c-1-.5-6.1-3-7.1-3.4-.9-.4-1.6-.6-2.3.4-.7 1-2.7 3.4-3.3 4.1-.6.7-1.2.8-2.2.3-1-0.5-4.2-1.5-8-4.9-3-2.6-5-5.9-5.6-6.9-.6-1 0-1.5.5-1.9.4-.4.9-1.1 1.4-1.6.5-.5.6-.9.9-1.5.3-.6.1-1.1-.1-1.6-.2-.5-2-4.9-2.8-6.7-.7-1.7-1.5-1.5-2.1-1.5h-1.8c-.6 0-1.6.2-2.4 1.1-0.8.9-3.2 3.2-3.2 7.7s3.3 8.9 3.8 9.5c.5.6 6.5 9.9 15.7 13.9 6.2 2.7 8.5 2.2 11.6 2 3-0.2 5.8-2.4 6.6-4.7 0.8-2.3 0.8-4.3 0.6-4.7-.2-.5-.8-.7-1.8-1.2h0z" />
    </svg>
);

// Global Tech Globe SVG
const WebsiteGlobeLogo: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
    <svg className={className} viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true">
        <circle fill="#2572AB" cx="24" cy="24" r="24" />
        <circle cx="24" cy="24" r="16" stroke="#FFF" strokeWidth="2.5" fill="none" />
        <path d="M7.9 24h32.2M24 7.9C20 12 18 18 18 24s2 12 6 16.1M24 7.9C28 12 30 18 30 24s-2 12-6 16.1" stroke="#FFF" strokeWidth="2.5" fill="none" />
    </svg>
);

type LinkCategory = 'all' | 'ecosystem' | 'social' | 'portals';

interface EcosystemLink {
    id: string;
    label: string;
    subLabel: string;
    category: 'ecosystem' | 'social' | 'portals';
    badge?: string;
    isExternal: boolean;
    url: string;
    iconComponent?: React.FC<{ className?: string }>;
    tablerIcon?: React.ElementType;
}

const Connect: React.FC = () => {
    const [isDiscountFormOpen, setIsDiscountFormOpen] = useState(false);
    const [isQrModalOpen, setIsQrModalOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<LinkCategory>('all');
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    // Toast Notification helper
    const showToast = useCallback((msg: string) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(null), 2500);
    }, []);

    // Share link handler
    const handleShare = useCallback(async () => {
        const shareData = {
            title: 'ICST Connect • Official Link & Ecosystem Hub',
            text: 'Connect with Institute of Computer Science and Technology (ICST) Chowberia: direct contact, admissions, courses, portals & social links.',
            url: window.location.href
        };

        if (navigator.share) {
            try {
                await navigator.share(shareData);
            } catch {
                navigator.clipboard.writeText(window.location.href);
                showToast('Link copied to clipboard');
            }
        } else {
            navigator.clipboard.writeText(window.location.href);
            showToast('Link copied to clipboard');
        }
    }, [showToast]);

    // Copy to clipboard helper
    const handleCopyText = useCallback((text: string, label: string) => {
        navigator.clipboard.writeText(text);
        showToast(`${label} copied to clipboard`);
    }, [showToast]);

    // Curated link catalog across Academic Ecosystem, Social, and Portals
    const ecosystemLinks: EcosystemLink[] = useMemo(() => [
        // --- 1. Academic & Tech Ecosystem ---
        {
            id: 'job-simulator',
            label: 'Job Portal Simulator',
            subLabel: 'Tech Hiring, Mock Interviews & Assessments',
            category: 'ecosystem',
            badge: 'Interactive',
            isExternal: true,
            url: 'https://icst-job-portal-simulator.netlify.app/',
            iconComponent: WebsiteGlobeLogo
        },
        {
            id: 'typing-practice',
            label: 'Typing Speed Lab',
            subLabel: 'Real-time WPM, Accuracy & Speed Benchmarks',
            category: 'ecosystem',
            badge: 'Live Test',
            isExternal: false,
            url: '/typing-practice',
            tablerIcon: IconKeyboard
        },
        {
            id: 'scholarships',
            label: 'Scholarship Entrance Exam',
            subLabel: 'Merit-Based Financial Aid & Talent Rewards',
            category: 'ecosystem',
            badge: 'Aid Program',
            isExternal: false,
            url: '/scholarships',
            tablerIcon: IconAward
        },
        {
            id: 'courses',
            label: 'Course Catalog & Syllabus',
            subLabel: 'DCA, ADCA, Web Dev, Python & Accounting',
            category: 'ecosystem',
            badge: 'Curriculum',
            isExternal: false,
            url: '/courses',
            tablerIcon: IconBook
        },
        {
            id: 'online-test',
            label: 'Online Exam Center',
            subLabel: 'Module Assessments & Student Certification Tests',
            category: 'ecosystem',
            badge: 'Exams',
            isExternal: false,
            url: '/online-test',
            tablerIcon: IconClipboardCheck
        },

        // --- 2. Social & Community Channels ---
        {
            id: 'website',
            label: 'Official Website',
            subLabel: 'icstconnect.in • Programs, News & Noticeboard',
            category: 'social',
            badge: 'Main Portal',
            isExternal: true,
            url: 'https://icstconnect.in',
            iconComponent: WebsiteGlobeLogo
        },
        {
            id: 'maps',
            label: 'Campus Navigation (Google Maps)',
            subLabel: 'Chowberia Bazar, Near High School • 4.9 ★',
            category: 'social',
            badge: 'Directions',
            isExternal: true,
            url: 'https://maps.app.goo.gl/5AE3yZ6ry1mntPsM7',
            iconComponent: GoogleMapsLogo
        },
        {
            id: 'whatsapp-chat',
            label: 'WhatsApp Direct Desk',
            subLabel: '+91 81580 31706 • Instant Admissions Guidance',
            category: 'social',
            badge: 'Instant Chat',
            isExternal: true,
            url: 'https://wa.me/918158031706?text=Hello%20ICST%20Chowberia,%20I%20would%20like%20to%20know%20more%20about%20your%20courses%20and%20admission',
            iconComponent: WhatsAppLogo
        },
        {
            id: 'facebook',
            label: 'Facebook Community',
            subLabel: '@icstconnect • Events, Galleries & Graduations',
            category: 'social',
            badge: 'Community',
            isExternal: true,
            url: 'https://www.facebook.com/icstconnect',
            iconComponent: FacebookLogo
        },
        {
            id: 'instagram',
            label: 'Instagram Campus Reels',
            subLabel: '@icstconnect • Student Tech Life & Projects',
            category: 'social',
            badge: 'Follow Us',
            isExternal: true,
            url: 'https://www.instagram.com/icstconnect/',
            iconComponent: InstagramLogo
        },

        // --- 3. Institutional Portals & Gateways ---
        {
            id: 'portal-student',
            label: 'Student Learning Hub',
            subLabel: 'Class Schedules, Fees, Grades & Resources',
            category: 'portals',
            badge: 'Student Login',
            isExternal: false,
            url: '/login',
            tablerIcon: IconSchool
        },
        {
            id: 'portal-teacher',
            label: 'Teacher & Faculty Portal',
            subLabel: 'Attendance, Batch Management & Assessments',
            category: 'portals',
            badge: 'Faculty Login',
            isExternal: false,
            url: '/teacher/login',
            tablerIcon: IconBriefcase
        },
        {
            id: 'portal-staff',
            label: 'Staff & Reception Desk',
            subLabel: 'Lab Supervision, Visitors & Daily Operations',
            category: 'portals',
            badge: 'Staff Login',
            isExternal: false,
            url: '/staff/login',
            tablerIcon: IconLock
        },
        {
            id: 'portal-admin',
            label: 'Campus Administration',
            subLabel: 'SuperAdmin & System Governance Gateway',
            category: 'portals',
            badge: 'Admin Login',
            isExternal: false,
            url: '/admin/login',
            tablerIcon: IconShieldCheck
        }
    ], []);

    // Filtered links based on category and search query
    const filteredLinks = useMemo(() => {
        return ecosystemLinks.filter(item => {
            const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
            const query = searchQuery.trim().toLowerCase();
            const matchesSearch = !query ||
                item.label.toLowerCase().includes(query) ||
                item.subLabel.toLowerCase().includes(query) ||
                (item.badge && item.badge.toLowerCase().includes(query));
            return matchesCategory && matchesSearch;
        });
    }, [ecosystemLinks, selectedCategory, searchQuery]);

    const qrCodeUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=https://icstconnect.in/connect&color=0F172A&bgcolor=FFFFFF';

    return (
        <div className="min-h-screen w-full bg-[#F8FAFC] text-[#0F172A] relative overflow-x-hidden selection:bg-[#2572AB] selection:text-white flex flex-col items-center">
            {/* Mandatory SEO Head */}
            <SEOHead
                title="ICST Connect • Official Institute Ecosystem & Quick Access Hub"
                description="Connect with ICST Chowberia: quick links, social media channels, discount coupons, companion portals, and direct WhatsApp / phone assistance."
                canonicalPath="/connect"
                breadcrumbs={[
                    { name: 'Home', path: '/' },
                    { name: 'Connect & Social Hub', path: '/connect' }
                ]}
                schema={{
                    '@context': 'https://schema.org',
                    '@type': 'EducationalOrganization',
                    name: 'Institute of Computer Science and Technology (ICST) Chowberia',
                    url: 'https://icstconnect.in',
                    sameAs: ['https://www.facebook.com/icstconnect', 'https://www.instagram.com/icstconnect/'],
                    address: {
                        '@type': 'PostalAddress',
                        streetAddress: 'Chowberia Bazar, Near High School',
                        addressLocality: 'Bongaon Sub-Division',
                        addressRegion: 'West Bengal',
                        postalCode: '743249',
                        addressCountry: 'IN'
                    },
                    telephone: '+918158031706',
                    email: 'info@icstconnect.in'
                }}
            />

            {/* Subtle Drafting Grid Canvas */}
            <div
                className="fixed inset-0 pointer-events-none opacity-[0.45]"
                style={{
                    backgroundImage:
                        'linear-gradient(to right, rgba(15, 23, 42, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.035) 1px, transparent 1px)',
                    backgroundSize: '48px 48px',
                }}
                aria-hidden="true"
            />

            {/* Toast Notification */}
            {toastMessage && (
                <div className="fixed top-5 z-50 px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold shadow-[0_12px_28px_-8px_rgba(15,23,42,0.3)] border border-slate-800 flex items-center gap-2">
                    <IconCheck size={15} className="text-[#EFF6FF]" />
                    <span>{toastMessage}</span>
                </div>
            )}

            {/* Main Wrapper: Responsive container */}
            <main className="w-full max-w-xl px-4 py-6 sm:py-8 z-10 flex flex-col items-center">

                {/* Top Navigation & Status Bar */}
                <header className="w-full flex items-center justify-between mb-5 pb-3 border-b border-slate-200/90">
                    <Link
                        to="/"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-[#475569] hover:text-[#0F172A] bg-[#FFFFFF] border border-slate-200/90 hover:border-[#2572AB]/40 transition-colors duration-200 no-underline"
                    >
                        <IconArrowLeft size={15} />
                        <span>Home</span>
                    </Link>

                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#2572AB]" aria-hidden="true" />
                        <span>Chowberia Hub</span>
                    </div>
                </header>

                {/* Institute Profile & Header Card */}
                <section className="w-full flex flex-col items-center text-center mb-5">
                    <div className="mb-3 p-1 bg-[#FFFFFF] rounded-full border border-slate-200/90 shadow-[0_8px_24px_-10px_rgba(15,23,42,0.12)]">
                        <img
                            src={logo}
                            alt="Institute of Computer Science and Technology (ICST) Chowberia Official Institute Crest"
                            width={96}
                            height={96}
                            loading="eager"
                            className="w-24 h-24 rounded-full object-cover"
                        />
                    </div>

                    {/* Single Semantic H1 */}
                    <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#0F172A] mb-1">
                        ICST Connect
                    </h1>

                    <p className="text-xs sm:text-sm font-medium text-[#2572AB] mb-2.5">
                        Institute of Computer Science and Technology · Chowberia
                    </p>

                    <div className="inline-flex flex-wrap items-center justify-center gap-2 text-xs text-[#475569]">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80 font-medium">
                            <IconShieldCheck size={13} />
                            <span>Govt. Regd. Academy</span>
                        </span>
                        <span className="hidden sm:inline text-slate-300">·</span>
                        <span>Estd. Chowberia</span>
                        <span className="hidden sm:inline text-slate-300">·</span>
                        <span>Admissions 2026-27 Open</span>
                    </div>

                    {/* Quick Utility Action Bar: Call, WhatsApp, Share, QR */}
                    <div className="grid grid-cols-4 gap-2 w-full max-w-sm mt-5">
                        {/* Call Button */}
                        <a
                            href="tel:+918158031706"
                            className="flex flex-col items-center justify-center py-2.5 px-1 rounded-xl bg-[#FFFFFF] border border-slate-200/90 hover:border-[#2572AB]/50 shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_20px_-10px_rgba(15,23,42,0.12)] transition-[border-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 group no-underline"
                            title="Call Institute Desk"
                        >
                            <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2572AB] flex items-center justify-center mb-1">
                                <IconPhone size={17} />
                            </div>
                            <span className="text-[11px] font-semibold text-[#0F172A]">Call Us</span>
                        </a>

                        {/* WhatsApp Button */}
                        <a
                            href="https://wa.me/918158031706?text=Hello%20ICST%20Chowberia,%20I%20would%20like%20to%20know%20more%20about%20your%20courses%20and%20admission"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex flex-col items-center justify-center py-2.5 px-1 rounded-xl bg-[#FFFFFF] border border-slate-200/90 hover:border-[#2572AB]/50 shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_20px_-10px_rgba(15,23,42,0.12)] transition-[border-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 group no-underline"
                            title="Direct WhatsApp Chat"
                        >
                            <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2572AB] flex items-center justify-center mb-1">
                                <IconBrandWhatsapp size={17} />
                            </div>
                            <span className="text-[11px] font-semibold text-[#0F172A]">WhatsApp</span>
                        </a>

                        {/* Share Button */}
                        <button
                            type="button"
                            onClick={handleShare}
                            className="flex flex-col items-center justify-center py-2.5 px-1 rounded-xl bg-[#FFFFFF] border border-slate-200/90 hover:border-[#2572AB]/50 shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_20px_-10px_rgba(15,23,42,0.12)] transition-[border-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 group cursor-pointer"
                            title="Share Connect Link"
                        >
                            <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2572AB] flex items-center justify-center mb-1">
                                <IconShare size={17} />
                            </div>
                            <span className="text-[11px] font-semibold text-[#0F172A]">Share Hub</span>
                        </button>

                        {/* QR Code Button */}
                        <button
                            type="button"
                            onClick={() => setIsQrModalOpen(true)}
                            className="flex flex-col items-center justify-center py-2.5 px-1 rounded-xl bg-[#FFFFFF] border border-slate-200/90 hover:border-[#2572AB]/50 shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_20px_-10px_rgba(15,23,42,0.12)] transition-[border-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 group cursor-pointer"
                            title="Show Hub QR Code"
                        >
                            <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2572AB] flex items-center justify-center mb-1">
                                <IconQrcode size={17} />
                            </div>
                            <span className="text-[11px] font-semibold text-[#0F172A]">Scan QR</span>
                        </button>
                    </div>
                </section>

                {/* Hero Admission Coupon / Discount Card */}
                <section className="w-full mb-5">
                    <button
                        type="button"
                        onClick={() => setIsDiscountFormOpen(true)}
                        className="w-full group bg-[#FFFFFF] rounded-2xl p-4 flex items-center justify-between gap-3 border border-[#BFDBFE] hover:border-[#2572AB] shadow-[0_8px_24px_-12px_rgba(37,114,171,0.16)] hover:shadow-[0_14px_30px_-12px_rgba(37,114,171,0.24)] transition-[border-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                    >
                        <div className="flex items-center gap-3 text-left">
                            <div className="w-11 h-11 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]/80 flex items-center justify-center text-[#2572AB] shrink-0">
                                <IconTicket size={22} />
                            </div>
                            <div>
                                <div className="flex items-center gap-1.5">
                                    <span className="text-[11px] font-medium text-[#2572AB] bg-[#EFF6FF] px-2.5 py-0.5 rounded-full border border-[#BFDBFE]/80">
                                        Limited Seats Available
                                    </span>
                                </div>
                                <h2 className="text-sm sm:text-base font-semibold text-[#0F172A] mt-1 tracking-[-0.01em]">
                                    Claim Admission Discount
                                </h2>
                                <p className="text-xs text-[#475569]">
                                    Save <strong className="text-[#2572AB] font-semibold">10% to 30%</strong> on IT diploma course fees
                                </p>
                            </div>
                        </div>

                        <div className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F172A] group-hover:bg-[#2572AB] text-white font-semibold text-xs transition-colors duration-200">
                            <span>Apply</span>
                            <IconExternalLink size={14} />
                        </div>
                    </button>
                </section>

                {/* Search & Category Filter Pills */}
                <section className="w-full mb-3.5 space-y-2.5">
                    {/* Live Search Input */}
                    <div className="relative w-full">
                        <IconSearch size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search links, tools, courses, portals..."
                            className="w-full pl-10 pr-9 py-2.5 rounded-xl text-xs sm:text-sm font-medium bg-[#FFFFFF] text-[#0F172A] border border-slate-200/90 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 outline-none transition-[border-color,box-shadow] duration-200 shadow-[0_2px_6px_rgba(15,23,42,0.02)] placeholder:text-slate-400"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0F172A] p-0.5 cursor-pointer transition-colors duration-200"
                                title="Clear search"
                            >
                                <IconX size={15} />
                            </button>
                        )}
                    </div>

                    {/* Filter Category Tabs */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar scrollbar-none">
                        {(
                            [
                                { key: 'all', label: 'All Links', count: ecosystemLinks.length },
                                { key: 'ecosystem', label: 'Academic & Tech', count: ecosystemLinks.filter(l => l.category === 'ecosystem').length },
                                { key: 'social', label: 'Social & Campus', count: ecosystemLinks.filter(l => l.category === 'social').length },
                                { key: 'portals', label: 'Portals & Logins', count: ecosystemLinks.filter(l => l.category === 'portals').length },
                            ] as const
                        ).map((tab) => {
                            const isSelected = selectedCategory === tab.key;
                            return (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setSelectedCategory(tab.key)}
                                    className={`
                                        whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-semibold transition-[background-color,border-color,color] duration-200 cursor-pointer flex items-center gap-1.5
                                        ${isSelected
                                            ? 'bg-[#0F172A] text-white border border-[#0F172A]'
                                            : 'bg-[#FFFFFF] text-[#475569] border border-slate-200/90 hover:border-[#2572AB]/40 hover:text-[#0F172A]'
                                        }
                                    `}
                                >
                                    <span>{tab.label}</span>
                                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-medium ${isSelected ? 'bg-white/20 text-white' : 'bg-[#F8FAFC] text-[#475569] border border-slate-200/80'}`}>
                                        {tab.count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* Link Cards Stack */}
                <section className="w-full flex flex-col gap-2.5 mb-6" aria-label="Ecosystem Direct Links">
                    {filteredLinks.length === 0 ? (
                        <div className="text-center py-8 bg-[#FFFFFF] rounded-2xl border border-slate-200/90 p-6 space-y-2 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
                            <p className="text-sm font-semibold text-[#0F172A]">No links found</p>
                            <p className="text-xs text-[#475569]">
                                Try searching for another keyword or switch category.
                            </p>
                            <button
                                type="button"
                                onClick={() => { setSearchQuery(''); setSelectedCategory('all'); }}
                                className="mt-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#2572AB] bg-[#EFF6FF] border border-[#BFDBFE]/80 hover:bg-[#DBEAFE]/70 transition-colors duration-200 cursor-pointer"
                            >
                                Reset Filters
                            </button>
                        </div>
                    ) : (
                        filteredLinks.map((link) => {
                            const isExternal = link.isExternal;
                            const IconComponent = link.iconComponent;
                            const TablerIcon = link.tablerIcon;

                            const content = (
                                <>
                                    {/* Icon Container */}
                                    <div className="w-11 h-11 sm:w-12 sm:h-12 flex-shrink-0 flex items-center justify-center rounded-xl bg-[#F8FAFC] border border-slate-200/90 p-1.5">
                                        {IconComponent ? (
                                            <IconComponent className="w-full h-full" />
                                        ) : TablerIcon ? (
                                            <TablerIcon size={22} className="text-[#2572AB]" />
                                        ) : null}
                                    </div>

                                    {/* Text Content */}
                                    <div className="ml-3 sm:ml-3.5 flex flex-col min-w-0 flex-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs sm:text-sm font-semibold text-[#0F172A] group-hover:text-[#2572AB] transition-colors duration-200 truncate">
                                                {link.label}
                                            </span>
                                            {link.badge && (
                                                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80 shrink-0">
                                                    {link.badge}
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-xs text-[#475569] truncate mt-0.5">
                                            {link.subLabel}
                                        </span>
                                    </div>

                                    {/* Action Arrow / Navigation Icon */}
                                    <div className="ml-2 text-slate-400 group-hover:text-[#2572AB] group-hover:translate-x-0.5 transition-[color,transform] duration-200 shrink-0">
                                        <IconExternalLink size={16} />
                                    </div>
                                </>
                            );

                            const cardClasses = `
                                group relative flex items-center p-3 sm:p-3.5 rounded-2xl
                                bg-[#FFFFFF] border border-slate-200/90 hover:border-[#2572AB]/50
                                shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:shadow-[0_12px_28px_-12px_rgba(15,23,42,0.10)]
                                transition-[border-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0
                                no-underline cursor-pointer
                            `;

                            if (isExternal) {
                                return (
                                    <a
                                        key={link.id}
                                        href={link.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={cardClasses}
                                    >
                                        {content}
                                    </a>
                                );
                            }

                            return (
                                <Link
                                    key={link.id}
                                    to={link.url}
                                    className={cardClasses}
                                >
                                    {content}
                                </Link>
                            );
                        })
                    )}
                </section>

                {/* Campus Information & Direct Helpline Footer Card */}
                <footer className="w-full bg-[#FFFFFF] rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-[0_2px_8px_rgba(15,23,42,0.03)] space-y-3.5">
                    <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#2572AB] flex items-center justify-center shrink-0 mt-0.5">
                            <IconMapPin size={18} />
                        </div>
                        <div className="text-left flex-1 min-w-0">
                            <h3 className="text-xs font-semibold text-[#0F172A]">
                                ICST Chowberia Campus
                            </h3>
                            <p className="text-xs text-[#475569] leading-relaxed mt-0.5">
                                Chowberia Bazar, Near High School, Bongaon Sub-Division, North 24 Parganas, WB - 743249
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2.5 border-t border-slate-200/80 text-xs">
                        <button
                            type="button"
                            onClick={() => handleCopyText('+91 81580 31706', 'Helpline')}
                            className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#0F172A] border border-slate-200/90 hover:border-[#BFDBFE] transition-colors duration-200 cursor-pointer text-left"
                            title="Click to copy helpline"
                        >
                            <span className="flex items-center gap-1.5 truncate">
                                <IconPhone size={14} className="text-[#2572AB] shrink-0" />
                                <span className="font-medium">+91 81580 31706</span>
                            </span>
                            <IconCopy size={13} className="text-slate-400 shrink-0" />
                        </button>

                        <button
                            type="button"
                            onClick={() => handleCopyText('info@icstconnect.in', 'Email')}
                            className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#0F172A] border border-slate-200/90 hover:border-[#BFDBFE] transition-colors duration-200 cursor-pointer text-left"
                            title="Click to copy email address"
                        >
                            <span className="flex items-center gap-1.5 truncate">
                                <IconMail size={14} className="text-[#2572AB] shrink-0" />
                                <span className="font-medium truncate">info@icstconnect.in</span>
                            </span>
                            <IconCopy size={13} className="text-slate-400 shrink-0" />
                        </button>
                    </div>

                    <div className="pt-2.5 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-1 text-center sm:text-left">
                        <span>© {new Date().getFullYear()} ICST Connect · All rights reserved</span>
                        <div className="flex items-center gap-3">
                            <Link to="/courses" className="hover:text-[#2572AB] transition-colors duration-200 no-underline">Courses</Link>
                            <span>·</span>
                            <Link to="/scholarships" className="hover:text-[#2572AB] transition-colors duration-200 no-underline">Scholarships</Link>
                            <span>·</span>
                            <Link to="/about" className="hover:text-[#2572AB] transition-colors duration-200 no-underline">About Us</Link>
                        </div>
                    </div>
                </footer>
            </main>

            {/* Discount Form Modal */}
            <DiscountForm isOpen={isDiscountFormOpen} onClose={() => setIsDiscountFormOpen(false)} />

            {/* Interactive QR Code Modal */}
            {isQrModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="qr-modal-title"
                >
                    <div
                        className="absolute inset-0"
                        onClick={() => setIsQrModalOpen(false)}
                    />
                    <div className="relative w-full max-w-sm bg-[#FFFFFF] border border-slate-200/90 rounded-2xl shadow-[0_24px_48px_-12px_rgba(15,23,42,0.18)] p-6 text-center space-y-4">
                        <button
                            type="button"
                            onClick={() => setIsQrModalOpen(false)}
                            className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors duration-200 cursor-pointer"
                            aria-label="Close QR dialog"
                        >
                            <IconX size={20} />
                        </button>

                        <div className="space-y-1 pt-2">
                            <div className="w-10 h-10 mx-auto rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#2572AB] flex items-center justify-center mb-2">
                                <IconQrcode size={22} />
                            </div>
                            <h3 id="qr-modal-title" className="text-lg font-semibold text-[#0F172A]">
                                Scan to Connect
                            </h3>
                            <p className="text-xs text-[#475569]">
                                Open camera on your smartphone to instantly access all ICST links & portals.
                            </p>
                        </div>

                        {/* High-Resolution QR Display */}
                        <div className="p-3 bg-[#FFFFFF] rounded-2xl border border-slate-200/90 inline-block">
                            <img
                                src={qrCodeUrl}
                                alt="QR Code linking directly to ICST Connect hub at icstconnect.in/connect"
                                width={240}
                                height={240}
                                className="w-56 h-56 rounded-lg object-contain"
                            />
                        </div>

                        <div className="space-y-2">
                            <button
                                type="button"
                                onClick={() => {
                                    navigator.clipboard.writeText('https://icstconnect.in/connect');
                                    showToast('Hub URL copied to clipboard');
                                }}
                                className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-[#2572AB] hover:bg-[#1E5E91] text-white transition-colors duration-200 flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                                <IconCopy size={15} />
                                <span>Copy Link (icstconnect.in/connect)</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setIsQrModalOpen(false)}
                                className="w-full py-2 px-4 rounded-xl text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] transition-colors duration-200 cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Connect;
