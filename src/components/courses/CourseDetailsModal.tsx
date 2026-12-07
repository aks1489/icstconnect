import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Course, Module } from '../../types/course'
import { courseService } from '../../services/courseService'
import { IconX as X, IconCheck as Check, IconArrowRight as ArrowRight } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { getIcon } from '../../utils/iconMapper'

interface CourseDetailsModalProps {
    course: Course | null
    isOpen: boolean
    onClose: () => void
}

const CourseIconRenderer: React.FC<{ icon: string; className?: string; size?: number }> = ({ icon, className, size }) => {
    return React.createElement(getIcon(icon), { className, size })
}

const CourseDetailsModal: React.FC<CourseDetailsModalProps> = ({ course, isOpen, onClose }) => {
    const navigate = useNavigate()
    const [modules, setModules] = useState<Module[]>([])
    const [loadingStructure, setLoadingStructure] = useState(false)

    useEffect(() => {
        if (!isOpen) {
            document.body.style.overflow = 'unset'
            return
        }

        document.body.style.overflow = 'hidden'

        let isMounted = true
        if (course?.id) {
            const fetchStructure = async () => {
                try {
                    const data = await courseService.getCourseStructure(course.id)
                    if (isMounted) setModules(data)
                } catch (e) {
                    console.error('Error loading course structure', e)
                    if (isMounted) setModules([])
                } finally {
                    if (isMounted) setLoadingStructure(false)
                }
            }
            fetchStructure()
        }

        return () => {
            isMounted = false
            document.body.style.overflow = 'unset'
        }
    }, [isOpen, course?.id])

    if (!isOpen || !course) return null

    return (
        <div className={`fixed inset-0 z-[1050] flex items-center justify-center p-4 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}>
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            ></div>

            {/* Modal Content */}
            <div className={`relative w-full max-w-lg bg-[#FFFFFF] rounded-[2rem] shadow-[0_24px_56px_-16px_rgba(15,23,42,0.22)] overflow-hidden transform transition-[transform,opacity] duration-300 flex flex-col max-h-[90vh] border border-slate-200/90 ${isOpen ? 'scale-100 translate-y-0' : 'scale-95 translate-y-4'}`}>

                {/* Close Button - Floated */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-full bg-[#FFFFFF] shadow-sm text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] z-50 transition-colors border border-slate-200/90 cursor-pointer"
                >
                    <X size={20} />
                </button>

                {/* Hero Header */}
                <div className="relative pt-12 pb-8 px-6 bg-[#EFF6FF] flex flex-col items-center text-center border-b border-[#BFDBFE]/80 overflow-hidden">
                    {/* Duration Badge */}
                    <div className="relative z-10 mb-4">
                        <span className="inline-block px-4 py-1.5 rounded-full bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold shadow-xs border border-slate-200/90 uppercase tracking-wide">
                            {course.duration || '6 Months'}
                        </span>
                    </div>

                    {/* Title */}
                    <h2 className="relative z-10 text-2xl md:text-3xl font-semibold text-[#0F172A] leading-tight mb-2 max-w-[80%]">
                        {course.title}
                    </h2>

                    {/* Subtitle / Code (Optional) */}
                    {course.course_name.includes('(') && (
                        <p className="relative z-10 text-[#475569] font-medium">
                            {course.course_name.match(/\(([^)]+)\)/)?.[1] || ''}
                        </p>
                    )}

                    {/* Faint Background Icon */}
                    <CourseIconRenderer icon={course.icon} className="absolute right-0 bottom-0 text-[#2572AB]/10 transform translate-x-1/4 translate-y-1/4 rotate-12 pointer-events-none" size={140} />
                </div>

                {/* Content - Scrollable */}
                <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#FFFFFF]">
                    {/* Key Stats Row */}
                    <div className="px-6 py-6 border-b border-slate-200/80">
                        <div className="grid grid-cols-3 gap-4 text-center">
                            <div>
                                <p className="text-[10px] text-[#475569] font-semibold uppercase tracking-wider mb-1">Price</p>
                                <p className="text-xl font-semibold text-[#0F172A]">{course.price}</p>
                            </div>
                            <div className="border-l border-slate-200/80 pl-4">
                                <p className="text-[10px] text-[#475569] font-semibold uppercase tracking-wider mb-1">Duration</p>
                                <p className="text-lg font-semibold text-[#0F172A] leading-tight">
                                    {course.duration?.split(' ')[0]} <br />
                                    <span className="text-xs font-medium text-[#475569]">{course.duration?.split(' ').slice(1).join(' ')}</span>
                                </p>
                            </div>
                            <div className="border-l border-slate-200/80 pl-4">
                                <p className="text-[10px] text-[#475569] font-semibold uppercase tracking-wider mb-1">Level</p>
                                <p className="text-sm font-semibold text-[#0F172A] leading-tight mt-1">Beginner to Pro</p>
                            </div>
                        </div>
                    </div>

                    {/* Course Overview / Enriched SEO Description */}
                    {course.description && (
                        <div className="px-6 py-5 border-b border-slate-200/80 bg-[#F8FAFC]">
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#475569] mb-2">
                                Course Overview
                            </h3>
                            <p className="text-sm text-[#475569] leading-relaxed">
                                {course.description}
                            </p>
                            {course.credential && (
                                <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                                    {course.credential}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Eligibility & Career Opportunities */}
                    {(course.careerPathways || course.prerequisites) && (
                        <div className="px-6 py-4 border-b border-slate-200/80">
                            {course.prerequisites && (
                                <div className="mb-3">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#475569] mb-1">
                                        Eligibility / Prerequisites
                                    </p>
                                    <p className="text-xs text-[#475569]">
                                        {course.prerequisites}
                                    </p>
                                </div>
                            )}
                            {course.careerPathways && course.careerPathways.length > 0 && (
                                <div>
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#475569] mb-1.5">
                                        Career Opportunities
                                    </p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {course.careerPathways.map((role, idx) => (
                                            <span key={idx} className="px-2.5 py-1 rounded-md bg-[#EFF6FF] border border-[#BFDBFE] text-[#2572AB] text-xs font-medium">
                                                {role}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Syllabus Section */}
                    <div className="px-6 py-6">
                        <h3 className="text-lg font-semibold text-[#0F172A] mb-4 flex items-center gap-2">
                            Course Syllabus
                        </h3>

                        {loadingStructure ? (
                            <div className="flex items-center justify-center py-8">
                                <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
                            </div>
                        ) : modules.length > 0 ? (
                            <div className="space-y-4">
                                {modules.map((module) => (
                                    <div key={module.id} className="bg-[#F8FAFC] rounded-2xl p-5 border border-slate-200/90">
                                        <h4 className="font-semibold text-[#0F172A] mb-3 text-base">{module.title}</h4>
                                        {module.topics && module.topics.length > 0 ? (
                                            <ul className="space-y-2">
                                                {module.topics.map((topic) => (
                                                    <li key={topic.id} className="flex items-start gap-3">
                                                        <div className="bg-[#EFF6FF] border border-[#BFDBFE] text-[#2572AB] rounded-full p-0.5 mt-0.5 shrink-0">
                                                            <Check size={12} strokeWidth={3} />
                                                        </div>
                                                        <span className="text-sm text-[#475569] font-medium leading-snug">{topic.title}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <p className="text-xs text-[#475569] italic">No topics listed.</p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="bg-[#F8FAFC] rounded-2xl p-5 border border-slate-200/90">
                                {course.syllabus && course.syllabus.length > 0 ? (
                                    <ul className="space-y-3">
                                        {course.syllabus.map((topic, index) => (
                                            <li key={index} className="flex items-start gap-3">
                                                <div className="bg-[#EFF6FF] border border-[#BFDBFE] text-[#2572AB] rounded-full p-0.5 mt-0.5 shrink-0">
                                                    <Check size={12} strokeWidth={3} />
                                                </div>
                                                <span className="text-sm text-[#475569] font-medium leading-snug">{topic}</span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-[#475569] italic">Detailed syllabus available upon enrollment.</p>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Fees Section (if matches) */}
                    {course.fees && (
                        <div className="px-6 pb-6">
                            <h3 className="text-lg font-semibold text-[#0F172A] mb-4">Fee Breakdown</h3>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="bg-[#F8FAFC] p-3 rounded-xl border border-slate-200/90 text-center">
                                    <p className="text-[10px] text-[#475569] font-semibold uppercase tracking-wider mb-1">Admission</p>
                                    <p className="text-lg font-semibold text-[#0F172A]">{course.fees.admission ? `₹${course.fees.admission}` : '-'}</p>
                                </div>
                                <div className="bg-[#F8FAFC] p-3 rounded-xl border border-slate-200/90 text-center">
                                    <p className="text-[10px] text-[#475569] font-semibold uppercase tracking-wider mb-1">Monthly</p>
                                    <p className="text-lg font-semibold text-[#0F172A]">{course.fees.monthly ? `₹${course.fees.monthly}` : '-'}</p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Action */}
                <div className="p-6 border-t border-slate-200/90 bg-[#FFFFFF] flex items-center justify-between gap-4 flex-shrink-0 z-20">
                    <button
                        onClick={onClose}
                        className="text-sm font-semibold text-[#475569] hover:text-[#0F172A] px-4 py-2 transition-colors cursor-pointer"
                    >
                        Close
                    </button>
                    <button 
                        onClick={() => navigate(`/enroll/${course.id}`)}
                        className="flex-1 bg-[#2572AB] hover:bg-[#1E5E91] text-white text-sm font-semibold py-3.5 px-6 rounded-xl shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                        Enroll Now
                        <ArrowRight size={18} />
                    </button>
                </div>
            </div>
        </div>
    )
}

export default CourseDetailsModal
