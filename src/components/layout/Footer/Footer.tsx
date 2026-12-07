import React from 'react'
import { Link } from 'react-router-dom'
import {
    IconArrowUpRight,
    IconBrandFacebook,
    IconBrandInstagram,
    IconClock,
    IconCookie,
    IconMail,
    IconMapPin,
    IconPhone,
    IconShieldCheck,
} from '@tabler/icons-react'
import logo from '../../../assets/logo.jpg'
import { useConsent } from '../../../contexts/ConsentContext'

const QUICK_LINKS = [
    { label: 'Home', to: '/' },
    { label: 'Our Courses', to: '/courses' },
    { label: 'Scholarships', to: '/scholarships' },
    { label: 'Notifications', to: '/notifications' },
    { label: 'Gallery', to: '/gallery' },
    { label: 'Practice Tests', to: '/online-test' },
    { label: 'Typing Tutor', to: '/typing-practice' },
    { label: 'Ecosystem Hub', to: '/connect' },
    { label: 'About Us', to: '/about' },
]

const POPULAR_PROGRAMS = [
    { label: 'Adv Diploma in Comp App (ADCA)', to: '/courses/48' },
    { label: 'Diploma in IT App (DITA)', to: '/courses/34' },
    { label: 'Full Stack Web Development', to: '/courses/20' },
    { label: 'Diploma in Cyber Security', to: '/courses/46' },
    { label: 'Diploma in Comp App (DCA)', to: '/courses/36' },
]

const Footer: React.FC = () => {
    const { preferences, hasAnswered, openPreferences, enableFunctionalFromEmbed } = useConsent()

    return (
        <footer className="relative bg-[#0A192F] text-slate-300 border-t border-white/10 overflow-hidden">
            {/* Subtle architectural grid matching ICST institutional surfaces */}
            <div
                className="absolute inset-0 pointer-events-none opacity-20"
                aria-hidden="true"
                style={{
                    backgroundImage:
                        'linear-gradient(to right, rgba(255, 255, 255, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.06) 1px, transparent 1px)',
                    backgroundSize: '56px 56px',
                    maskImage: 'radial-gradient(ellipse 85% 75% at 50% 20%, black 20%, transparent 100%)',
                }}
            />

            <div className="container mx-auto px-4 md:px-6 relative z-10 py-14 lg:py-16">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-start">
                    {/* Brand & Direct Campus Contact (Left Column) */}
                    <div className="lg:col-span-4 space-y-6">
                        <Link to="/" className="inline-flex items-center gap-3.5 group no-underline">
                            <img
                                src={logo}
                                alt="ICST Chowberia Official Institute Logo"
                                width={48}
                                height={48}
                                loading="lazy"
                                decoding="async"
                                className="w-12 h-12 rounded-xl object-cover bg-white border border-white/20 shadow-sm shrink-0"
                            />
                            <div className="flex flex-col">
                                <span className="font-semibold text-white text-lg leading-tight tracking-tight">
                                    ICST Chowberia
                                </span>
                                <span className="text-xs font-medium text-sky-300/90">
                                    Institute of Computer Science &amp; Technology
                                </span>
                            </div>
                        </Link>

                        <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
                            Practical computer science education, government-recognized IT diplomas, and scholarship initiatives serving students across Chowberia and North 24 Parganas.
                        </p>

                        <ul className="space-y-3 text-sm text-slate-300 mb-0">
                            <li className="flex items-start gap-2.5">
                                <IconMapPin size={17} stroke={1.75} className="mt-0.5 text-sky-400 shrink-0" aria-hidden="true" />
                                <a
                                    href="https://maps.app.goo.gl/5AE3yZ6ry1mntPsM7"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:text-white transition-colors no-underline"
                                >
                                    Chowberia, West Bengal 743290, India
                                </a>
                            </li>
                            <li className="flex items-center gap-2.5">
                                <IconMail size={17} stroke={1.75} className="text-sky-400 shrink-0" aria-hidden="true" />
                                <a
                                    href="mailto:info@icstconnect.in"
                                    className="hover:text-white transition-colors no-underline"
                                >
                                    info@icstconnect.in
                                </a>
                            </li>
                            <li className="flex items-center gap-2.5">
                                <IconPhone size={17} stroke={1.75} className="text-sky-400 shrink-0" aria-hidden="true" />
                                <a
                                    href="tel:+918158031706"
                                    className="hover:text-white transition-colors no-underline tabular-nums"
                                >
                                    +91 8158031706
                                </a>
                            </li>
                            <li className="flex items-center gap-2.5 text-slate-400">
                                <IconClock size={17} stroke={1.75} className="text-sky-400 shrink-0" aria-hidden="true" />
                                <span>Mon – Sat · 9:00 AM – 6:00 PM</span>
                            </li>
                        </ul>

                        <div className="flex items-center gap-2.5 pt-1">
                            <a
                                href="https://www.facebook.com/icstconnect"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="ICST Chowberia on Facebook"
                                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/6 hover:bg-[#2572AB] border border-white/10 text-xs font-medium text-slate-200 hover:text-white transition-colors duration-150 no-underline"
                            >
                                <IconBrandFacebook size={15} stroke={1.75} aria-hidden="true" />
                                <span>Facebook</span>
                            </a>
                            <a
                                href="https://www.instagram.com/icstconnect/"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="ICST Chowberia on Instagram"
                                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/6 hover:bg-[#2572AB] border border-white/10 text-xs font-medium text-slate-200 hover:text-white transition-colors duration-150 no-underline"
                            >
                                <IconBrandInstagram size={15} stroke={1.75} aria-hidden="true" />
                                <span>Instagram</span>
                            </a>
                        </div>
                    </div>

                    {/* Balanced Navigation Columns (Center 4 cols -> 2 sub-columns) */}
                    <div className="lg:col-span-4 grid grid-cols-2 gap-8">
                        <div>
                            <h3 className="text-sm font-semibold text-white mb-4">Quick Links</h3>
                            <ul className="space-y-2.5 text-sm mb-0">
                                {QUICK_LINKS.map((item) => (
                                    <li key={item.to}>
                                        <Link
                                            to={item.to}
                                            className="text-slate-300 hover:text-white transition-colors no-underline"
                                        >
                                            {item.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div>
                            <h3 className="text-sm font-semibold text-white mb-4">Popular Programs</h3>
                            <ul className="space-y-2.5 text-sm mb-0">
                                {POPULAR_PROGRAMS.map((item) => (
                                    <li key={item.to}>
                                        <Link
                                            to={item.to}
                                            className="text-slate-300 hover:text-white transition-colors no-underline leading-snug block"
                                        >
                                            {item.label}
                                        </Link>
                                    </li>
                                ))}
                                <li className="pt-1">
                                    <Link
                                        to="/courses"
                                        className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300 font-semibold transition-colors no-underline"
                                    >
                                        <span>Full Catalog</span>
                                        <IconArrowUpRight size={15} stroke={2} aria-hidden="true" />
                                    </Link>
                                </li>
                            </ul>
                        </div>
                    </div>

                    {/* Campus Map Card (Right 4 cols) */}
                    <div className="lg:col-span-4">
                        <div className="rounded-2xl bg-[#0F2440] border border-white/10 p-3.5 shadow-lg">
                            <div className="flex items-center justify-between gap-3 mb-3 px-1">
                                <div>
                                    <h3 className="text-sm font-semibold text-white leading-tight">
                                        Campus Location
                                    </h3>
                                    <p className="text-xs text-slate-400">
                                        Chowberia, Bongaon, WB
                                    </p>
                                </div>
                                <a
                                    href="https://maps.app.goo.gl/5AE3yZ6ry1mntPsM7"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/8 hover:bg-[#2572AB] border border-white/10 text-xs font-medium text-slate-200 hover:text-white transition-colors no-underline shrink-0"
                                >
                                    <span>Directions</span>
                                    <IconArrowUpRight size={14} stroke={2} aria-hidden="true" />
                                </a>
                            </div>

                            <div className="w-full h-52 rounded-xl overflow-hidden border border-white/10 bg-[#0A192F]">
                                {preferences.functional ? (
                                    <iframe
                                        src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d4357.177095850362!2d88.6659443753125!3d22.97858537920462!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39f8b70842278311%3A0x18740b054ed687a7!2sINSTITUTE%20OF%20COMPUTER%20SCIENCE%20AND%20TECHNOLOGY%20CHOWBERIA%20(ICST%20Chowberia)!5e1!3m2!1sen!2sin!4v1791739994660!5m2!1sen!2sin"
                                        width="100%"
                                        height="100%"
                                        style={{ border: 0 }}
                                        allowFullScreen
                                        loading="lazy"
                                        referrerPolicy="strict-origin-when-cross-origin"
                                        title="INSTITUTE OF COMPUTER SCIENCE AND TECHNOLOGY CHOWBERIA (ICST Chowberia) Location Map"
                                        className="w-full h-full block"
                                    />
                                ) : (
                                    <div className="w-full h-full p-5 flex flex-col items-start justify-between text-left bg-[#0A192F]">
                                        <div className="space-y-1.5">
                                            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                                                <IconShieldCheck size={15} stroke={1.85} aria-hidden="true" />
                                                <span>Interactive Map Paused</span>
                                            </div>
                                            <p className="text-xs text-slate-300 leading-relaxed">
                                                Third-party Google Maps embeds remain paused until Functional browser data consent is enabled.
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2.5">
                                            <button
                                                type="button"
                                                onClick={enableFunctionalFromEmbed}
                                                className="px-3.5 py-2 rounded-lg bg-[#2572AB] hover:bg-[#1E5E91] text-white text-xs font-semibold transition-colors cursor-pointer"
                                            >
                                                Allow &amp; Load Map
                                            </button>
                                            <a
                                                href="https://maps.app.goo.gl/5AE3yZ6ry1mntPsM7"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-xs font-medium text-slate-200 hover:text-white transition-colors no-underline"
                                            >
                                                <span>Open External Map</span>
                                                <IconArrowUpRight size={13} stroke={2} aria-hidden="true" />
                                            </a>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Bottom Utility Bar */}
                <div className="border-t border-white/10 mt-12 pt-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
                    <p className="text-center sm:text-left">
                        &copy; {new Date().getFullYear()} Institute of Computer Science and Technology (ICST) Chowberia. All rights reserved.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-5">
                        <Link to="/privacy-policy" className="hover:text-white transition-colors no-underline">
                            Privacy &amp; Data Policy
                        </Link>
                        <button
                            type="button"
                            onClick={openPreferences}
                            className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
                        >
                            <IconCookie size={14} stroke={1.75} aria-hidden="true" />
                            <span>
                                Cookie Settings
                                {hasAnswered ? (preferences.functional ? ' (Allowed)' : ' (Essential Only)') : ''}
                            </span>
                        </button>
                    </div>
                </div>
            </div>
        </footer>
    )
}

export default Footer
