import React, { useState, useEffect, useRef } from 'react'
import type { FormEvent } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
    IconCircleCheck as CheckCircle2,
    IconArrowRight as ArrowRight,
    IconBook2 as BookOpen,
    IconMapPin as MapPin,
    IconPhone as Phone,
    IconMessage as MessageSquare,
    IconInfoCircle as Info,
    IconCreditCard as CreditCard,
    IconChevronDown as ChevronDown,
    IconCircleCheck as CheckCircle,
    IconX as X
} from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import SEOHead from '../components/common/SEOHead'
import { courseService } from '../services/courseService'
import { enrollmentService } from '../services/enrollmentService'
import { sendEmail } from '../services/emailService'
import type { Course } from '../types/course'

// Whatsapp Phone number for ICST Chowberia
const CONTACT_PHONE = '+918158031706'

export default function EnrollmentForm() {
    const { courseId } = useParams()
    const navigate = useNavigate()
    const { profile } = useAuth()
    const { showToast } = useToast()

    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [course, setCourse] = useState<Course | null>(null)
    const [successData, setSuccessData] = useState<any>(null)

    // Confirmation Modal
    const [showConfirmModal, setShowConfirmModal] = useState(false)
    const [declarationAccepted, setDeclarationAccepted] = useState(false)
    const [highlightDeclaration, setHighlightDeclaration] = useState(false)

    // Track if profile data has been seeded to prevent overwrites
    const profileInitialized = useRef(false)
    const declarationRef = useRef<HTMLLabelElement>(null)

    useEffect(() => {
        if (showConfirmModal) {
            document.body.style.overflow = 'hidden'
        } else {
            document.body.style.overflow = 'unset'
        }
        return () => { document.body.style.overflow = 'unset' }
    }, [showConfirmModal])

    // Form Data
    const [formData, setFormData] = useState({
        full_name: '',
        guardian_name: '',
        phone: '',
        email: '',
        gender: '',
        dob: '',
        address: '',
        pincode: '',
        state: '',
        district: '',
        post_office: '',
        payment_plan: 'monthly',
        opt_spoken_english: false
    })

    // Postal Code states
    const [fetchingPincode, setFetchingPincode] = useState(false)
    const [postOffices, setPostOffices] = useState<string[]>([])

    // Info Popups state
    const [showPracticeInfo, setShowPracticeInfo] = useState(false)
    const [showSpokenEngInfo, setShowSpokenEngInfo] = useState(false)

    // Load Course and User Data
    useEffect(() => {
        const init = async () => {
            try {
                if (courseId) {
                    const c = await courseService.getCourseById(courseId)
                    setCourse(c)
                }

                // Pre-fill from auth profile if available
                if (profile && !profileInitialized.current) {
                    profileInitialized.current = true
                    setFormData(prev => ({
                        ...prev,
                        full_name: profile.full_name || '',
                        phone: profile.phone || '',
                        email: profile.email || '',
                        address: profile.address || '',
                        pincode: profile.pincode || '',
                        state: profile.state || '',
                        district: profile.district || '',
                        post_office: profile.post_office || '',
                        dob: profile.dob || ''
                    }))
                }
            } catch (err) {
                console.error(err)
                showToast('Failed to load details. Please refresh.', 'error')
            } finally {
                setLoading(false)
            }
        }
        init()
    }, [courseId, profile, showToast])

    // Handle Pincode Auto-fetch
    useEffect(() => {
        if (formData.pincode.length === 6) {
            const fetchPincode = async () => {
                setFetchingPincode(true)
                try {
                    const res = await fetch(`https://api.postalpincode.in/pincode/${formData.pincode}`)
                    const data = await res.json()
                    if (data[0].Status === 'Success') {
                        const postOfficesList = data[0].PostOffice
                        const firstPO = postOfficesList[0]
                        setFormData(prev => ({
                            ...prev,
                            state: firstPO.State,
                            district: firstPO.District,
                            post_office: prev.post_office || postOfficesList[0].Name
                        }))
                        setPostOffices(postOfficesList.map((po: any) => po.Name))
                    } else {
                        showToast('Invalid Pincode', 'warning')
                    }
                } catch (error) {
                    console.error('Pincode API error', error)
                } finally {
                    setFetchingPincode(false)
                }
            }
            fetchPincode()
        }
    }, [formData.pincode, showToast])

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target
        const val = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
        setFormData(prev => ({ ...prev, [name]: val }))
    }

    const calculateProgress = () => {
        const requiredFields = ['full_name', 'guardian_name', 'phone', 'gender', 'address', 'pincode', 'state', 'district', 'post_office', 'dob', 'email']
        const filled = requiredFields.filter(field => !!formData[field as keyof typeof formData]).length
        return Math.floor((filled / requiredFields.length) * 100)
    }

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault()

        if (!course) {
            showToast('Course information is missing.', 'error')
            return
        }

        const progress = calculateProgress()
        if (progress < 100) {
            showToast('Please fill all mandatory fields.', 'warning')
            return
        }

        setShowConfirmModal(true)
    }

    const calculateFees = () => {
        if (!course || !course.fees || !course.fees.total) return null

        const baseTotal = course.fees.total
        let discount = 0

        if (formData.payment_plan === 'one_time') {
            discount = baseTotal * 0.10
        }

        return {
            baseTotal,
            discount,
            finalTotal: baseTotal - discount
        }
    }

    const handleConfirmSubmit = async () => {
        if (!declarationAccepted) {
            showToast('Please accept the declaration to proceed.', 'warning')
            setHighlightDeclaration(true)
            declarationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
            setTimeout(() => setHighlightDeclaration(false), 2000)
            return
        }

        setSubmitting(true)
        try {
            const app = await enrollmentService.submitApplication({
                student_id: profile?.id,
                full_name: formData.full_name,
                guardian_name: formData.guardian_name,
                phone: formData.phone,
                email: formData.email,
                gender: formData.gender,
                dob: formData.dob || undefined,
                pincode: formData.pincode,
                state: formData.state,
                district: formData.district,
                post_office: formData.post_office,
                address: formData.address,
                course_id: course!.id,
                payment_plan: formData.payment_plan as any,
                opt_spoken_english: formData.opt_spoken_english
            })

            // Dispatch confirmation email and report delivery status accurately
            let emailDelivered = false
            if (formData.email) {
                const emailRes = await sendEmail({
                    to: formData.email,
                    subject: `Enrollment Application Submitted - ${course?.title}`,
                    html: `
                        <div style="font-family: Arial, sans-serif; padding: 20px; color: #0f172a; background: #ffffff;">
                            <h2>Application Received</h2>
                            <p>Dear ${formData.full_name},</p>
                            <p>Your application for <strong>${course?.title}</strong> is safely submitted.</p>
                            <hr />
                            <h3>Reference ID: <span style="color: #2572AB; font-family: monospace;">${app.reference_id}</span></h3>
                            <br />
                            <h4>ICST Chowberia Contact Info</h4>
                            <p>Phone: +91 8158031706</p>
                            <p>Address: Vill- Chowberia, P.O- Chowberia, P.S- Bongaon, Dist- North 24 Parganas, Pin- 743273</p>
                        </div>
                    `
                })
                emailDelivered = emailRes.success
                if (!emailRes.success) {
                    console.warn('[EnrollmentForm] Confirmation email failed:', emailRes.error)
                }
            }

            setSuccessData(app)
            setShowConfirmModal(false)
            if (formData.email) {
                if (emailDelivered) {
                    showToast('An email with reference details has been sent to you.', 'success')
                } else {
                    showToast('Application submitted! Confirmation email could not be delivered—please save your Reference ID.', 'warning')
                }
            }
            window.scrollTo(0, 0)
        } catch (error: any) {
            showToast(error.message || 'Failed to submit application', 'error')
        } finally {
            setSubmitting(false)
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] text-[#0F172A] relative overflow-hidden">
                <SEOHead title="Enrollment - ICST Connect" canonicalPath="/enroll" noindex={true} />
                <div
                    className="fixed inset-0 pointer-events-none opacity-[0.45]"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, rgba(15, 23, 42, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.035) 1px, transparent 1px)',
                        backgroundSize: '48px 48px',
                    }}
                    aria-hidden="true"
                />
                <div className="relative z-10 flex flex-col items-center gap-3">
                    <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" aria-label="Loading enrollment form" />
                    <span className="text-xs font-medium text-[#475569]">Loading enrollment details...</span>
                </div>
            </div>
        )
    }

    if (successData) {
        const whatsappMsg = encodeURIComponent(`Hi, I just submitted an enrollment application for ${course?.title}. My Reference ID is ${successData.reference_id}. Can you provide more details?`)

        return (
            <div className="min-h-screen pt-24 pb-12 bg-[#F8FAFC] text-[#0F172A] flex flex-col items-center justify-center p-4 relative overflow-hidden">
                <SEOHead title="Enrollment - ICST Connect" canonicalPath="/enroll" noindex={true} />
                <div
                    className="fixed inset-0 pointer-events-none opacity-[0.45]"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, rgba(15, 23, 42, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.035) 1px, transparent 1px)',
                        backgroundSize: '48px 48px',
                    }}
                    aria-hidden="true"
                />

                <div className="bg-[#FFFFFF] max-w-lg w-full rounded-2xl shadow-[0_12px_32px_-12px_rgba(15,23,42,0.08)] border border-slate-200/90 p-8 text-center relative z-10">
                    <div className="w-16 h-16 bg-green-50 border border-green-200 rounded-2xl flex items-center justify-center mx-auto mb-6">
                        <CheckCircle className="text-green-600" size={32} />
                    </div>

                    <h1 className="text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-[-0.025em] mb-2">
                        Application Submitted
                    </h1>
                    <p className="text-sm text-[#475569] mb-6 leading-relaxed">
                        Your application for enrollment is taken successfully. ICST Chowberia officials will contact you soon.
                    </p>

                    <div className="bg-[#F8FAFC] border border-slate-200/90 rounded-2xl p-5 mb-7 text-left">
                        <p className="text-xs text-[#475569] font-medium mb-1">Reference ID</p>
                        <p className="text-2xl font-semibold text-[#2572AB] tracking-wide font-mono">{successData.reference_id}</p>
                    </div>

                    <div className="space-y-3 mb-7">
                        <p className="text-xs text-[#475569] font-medium">For any information, reach out directly:</p>
                        <div className="flex gap-3 justify-center">
                            <a
                                href={`tel:${CONTACT_PHONE}`}
                                className="flex-1 flex flex-col items-center justify-center gap-2 bg-[#EFF6FF] hover:bg-[#DBEAFE]/70 text-[#2572AB] border border-[#BFDBFE]/80 py-3.5 px-4 rounded-xl transition-colors duration-200 no-underline"
                            >
                                <Phone size={22} />
                                <span className="font-semibold text-sm">Call Us</span>
                            </a>
                            <a
                                href={`https://wa.me/${CONTACT_PHONE.replace('+', '')}?text=${whatsappMsg}`}
                                target="_blank"
                                rel="noreferrer"
                                className="flex-1 flex flex-col items-center justify-center gap-2 bg-green-50 hover:bg-green-100/80 text-green-700 border border-green-200 py-3.5 px-4 rounded-xl transition-colors duration-200 no-underline"
                            >
                                <MessageSquare size={22} />
                                <span className="font-semibold text-sm">WhatsApp</span>
                            </a>
                        </div>
                    </div>

                    {/* Footer Address */}
                    <div className="text-left mt-7 pt-6 border-t border-slate-200/80">
                        <h2 className="font-semibold text-sm text-[#0F172A] flex items-center gap-2 mb-2">
                            <MapPin size={17} className="text-[#2572AB]" />
                            ICST Chowberia
                        </h2>
                        <p className="text-sm text-[#475569] mb-3 leading-relaxed">
                            Vill- Chowberia, P.O- Chowberia,<br />
                            P.S- Bongaon, Dist- North 24 Parganas,<br />
                            Pin- 743273
                        </p>
                        <a
                            href="https://maps.google.com/?q=ICST+Chowberia"
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#2572AB] hover:text-[#1E5E91] font-semibold text-sm hover:underline transition-colors duration-200"
                        >
                            View on Google Maps →
                        </a>
                    </div>

                    <button
                        onClick={() => navigate('/courses')}
                        className="mt-7 w-full py-3 rounded-xl text-sm font-semibold text-[#475569] hover:text-[#0F172A] bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200/90 transition-colors duration-200 cursor-pointer"
                    >
                        Return to Courses
                    </button>
                </div>
            </div>
        )
    }

    const progress = calculateProgress()
    const feeInfo = calculateFees()

    const inputClasses = 'w-full bg-[#F8FAFC] border border-slate-200/90 text-[#0F172A] rounded-xl px-4 py-3 text-sm focus:outline-none focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#2572AB]/15 focus:border-[#2572AB] transition-[background-color,border-color,box-shadow] duration-200 placeholder:text-slate-400'

    return (
        <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] pt-20 pb-20 relative overflow-x-hidden">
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

            {/* Full-Screen Confirmation Modal */}
            {showConfirmModal && (
                <div className="fixed inset-0 z-[9999] bg-[#F8FAFC] flex flex-col">

                    {/* Header */}
                    <div className="shrink-0 px-6 md:px-12 py-4 border-b border-slate-200/90 flex items-center justify-between bg-[#FFFFFF] text-[#0F172A] shadow-sm z-10 w-full">
                        <h2 className="text-lg sm:text-xl font-semibold flex items-center gap-2.5 tracking-[-0.015em]">
                            <span className="w-9 h-9 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#2572AB] flex items-center justify-center">
                                <BookOpen size={20} />
                            </span>
                            <span>Review & Confirm Enrollment</span>
                        </h2>
                        <button
                            onClick={() => setShowConfirmModal(false)}
                            className="p-2 bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200/90 text-[#475569] hover:text-[#0F172A] rounded-xl transition-colors duration-200 font-medium flex items-center gap-2 cursor-pointer text-sm"
                        >
                            <X size={18} />
                            <span className="hidden md:inline">Cancel</span>
                        </button>
                    </div>

                    {/* Scrollable Body */}
                    <div className="flex-1 overflow-y-auto w-full flex justify-center p-4 md:p-8">
                        <div className="w-full max-w-4xl space-y-6">
                            <div className="bg-[#FFFFFF] p-5 rounded-2xl border border-slate-200/90 shadow-[0_2px_8px_rgba(15,23,42,0.03)] grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="col-span-1 sm:col-span-2 border-b border-slate-200/80 pb-3 mb-1">
                                    <h3 className="font-semibold text-[#0F172A]">Student Info</h3>
                                </div>
                                <div><p className="text-xs text-[#475569]">Name</p><p className="font-semibold text-[#0F172A]">{formData.full_name}</p></div>
                                <div><p className="text-xs text-[#475569]">Guardian</p><p className="font-semibold text-[#0F172A]">{formData.guardian_name}</p></div>
                                <div><p className="text-xs text-[#475569]">Phone</p><p className="font-semibold text-[#0F172A]">{formData.phone}</p></div>
                                <div><p className="text-xs text-[#475569]">Email</p><p className="font-medium text-[#0F172A]">{formData.email || 'N/A'}</p></div>
                                <div><p className="text-xs text-[#475569]">Gender</p><p className="font-medium text-[#0F172A]">{formData.gender}</p></div>
                                <div className="col-span-1 sm:col-span-2"><p className="text-xs text-[#475569]">Address</p><p className="font-medium text-[#0F172A]">{formData.address}, P.O: {formData.post_office}, {formData.district}, {formData.state} - {formData.pincode}</p></div>
                            </div>

                            <div className="bg-[#FFFFFF] p-5 rounded-2xl border border-slate-200/90 shadow-[0_2px_8px_rgba(15,23,42,0.03)] grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="col-span-1 sm:col-span-2 border-b border-slate-200/80 pb-3 mb-1">
                                    <h3 className="font-semibold text-[#0F172A]">Course & Perks</h3>
                                </div>
                                <div className="col-span-1 sm:col-span-2 flex items-center gap-3">
                                    <div className="w-10 h-10 bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#2572AB] rounded-xl flex items-center justify-center shrink-0">
                                        <BookOpen size={20} />
                                    </div>
                                    <div>
                                        <p className="font-semibold text-[#0F172A]">{course?.title}</p>
                                        <p className="text-xs text-[#475569]">{course?.duration}</p>
                                    </div>
                                </div>
                                <div className="col-span-1 sm:col-span-2 mt-1 flex flex-wrap gap-2">
                                    {formData.opt_spoken_english && (
                                        <span className="inline-flex items-center gap-1 text-xs font-medium bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80 px-3 py-1 rounded-full">
                                            <CheckCircle2 size={12} /> Free Spoken English
                                        </span>
                                    )}
                                    <span className="inline-flex items-center gap-1 text-xs font-medium bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80 px-3 py-1 rounded-full">
                                        <CheckCircle2 size={12} /> Free Practice Classes
                                    </span>
                                </div>
                            </div>

                            <div className="bg-[#EFF6FF]/70 p-6 rounded-2xl border border-[#BFDBFE]/80 relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-4 opacity-10 text-[#2572AB]"><CreditCard size={96} /></div>
                                <h3 className="font-semibold text-[#0F172A] mb-4 relative z-10">Payment Plan Overview</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 sm:gap-y-3 relative z-10">
                                    <div>
                                        <p className="text-xs font-medium text-[#2572AB]">Selected Plan</p>
                                        <p className="font-semibold text-[#0F172A] capitalize text-lg">{formData.payment_plan.replace('_', ' ')}</p>
                                    </div>

                                    {feeInfo ? (
                                        <div className="sm:text-right">
                                            {feeInfo.discount > 0 && formData.payment_plan === 'one_time' ? (
                                                <>
                                                    <p className="text-xs text-green-700 font-semibold mb-1">10% Instant Discount Applied</p>
                                                    <p className="text-sm text-[#475569] line-through">Original: ₹{feeInfo.baseTotal.toLocaleString()}</p>
                                                    <p className="font-semibold text-[#0F172A] text-3xl">Total: ₹{feeInfo.finalTotal.toLocaleString()}</p>
                                                </>
                                            ) : (
                                                <>
                                                    <p className="text-xs sm:justify-end text-[#2572AB] mb-1 flex items-center gap-1.5 font-medium">
                                                        Total Course Fee
                                                    </p>
                                                    <p className="font-semibold text-[#0F172A] text-3xl mb-2">₹{feeInfo.baseTotal.toLocaleString()}</p>
                                                    {formData.payment_plan !== 'one_time' && (
                                                        <div className="inline-flex text-left items-start gap-2 bg-[#FFFFFF] rounded-xl p-3 border border-[#BFDBFE] max-w-[260px]">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-[#2572AB] mt-1.5 shrink-0" aria-hidden="true" />
                                                            <p className="text-xs text-[#475569] leading-snug">
                                                                Switch to <strong className="text-[#0F172A]">One Time</strong> payment plan to unlock a 10% discount (-₹{(feeInfo.baseTotal * 0.10).toLocaleString()}).
                                                            </p>
                                                        </div>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="sm:text-right flex items-center sm:justify-end">
                                            <p className="text-sm font-semibold text-[#2572AB] bg-[#FFFFFF] border border-[#BFDBFE]/80 px-3.5 py-1.5 rounded-full">{course?.price}</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Declaration Box in Scrollable Content */}
                            <label
                                ref={declarationRef}
                                className={`flex items-start gap-4 p-5 md:p-6 bg-[#FFFFFF] border-2 rounded-2xl cursor-pointer hover:bg-[#F8FAFC] transition-[background-color,border-color,box-shadow] duration-200 ${highlightDeclaration ? 'border-red-500 bg-red-50/60 ring-4 ring-red-500/15' : 'border-slate-200/90'}`}
                            >
                                <div className="mt-0.5">
                                    <input
                                        type="checkbox"
                                        checked={declarationAccepted}
                                        onChange={(e) => setDeclarationAccepted(e.target.checked)}
                                        className="w-5 h-5 rounded text-[#2572AB] border-slate-300 focus:ring-[#2572AB] accent-[#2572AB] bg-[#FFFFFF]"
                                    />
                                </div>
                                <p className="text-sm sm:text-base font-medium text-[#0F172A] leading-snug">
                                    I hereby declare that all the details provided above are true and correct to the best of my knowledge. I accept the institution&apos;s terms for enrollment.
                                </p>
                            </label>
                        </div>
                    </div>

                    {/* Footer / Action Bar */}
                    <div className="shrink-0 bg-[#FFFFFF] border-t border-slate-200/90 shadow-[0_-10px_30px_-15px_rgba(15,23,42,0.08)] flex justify-center p-4 md:p-6 w-full z-10">
                        <div className="w-full max-w-4xl">
                            <div className="flex flex-col md:flex-row gap-3">
                                <button
                                    onClick={() => setShowConfirmModal(false)}
                                    disabled={submitting}
                                    className="px-7 py-3.5 rounded-xl font-semibold text-sm text-[#475569] bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200/90 transition-colors duration-200 cursor-pointer"
                                >
                                    Go Back & Edit
                                </button>
                                <button
                                    onClick={handleConfirmSubmit}
                                    disabled={submitting}
                                    className="flex-1 py-3.5 rounded-xl font-semibold text-base bg-[#0F172A] text-white hover:bg-[#2572AB] disabled:opacity-50 transition-[background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] flex items-center justify-center gap-2.5 shadow-[0_10px_24px_-10px_rgba(15,23,42,0.28)] hover:-translate-y-0.5 cursor-pointer"
                                >
                                    {submitting ? (
                                        <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> Submitting securely...</>
                                    ) : (
                                        <><CheckCircle2 size={20} /> Confirm & Submit Application</>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Sticky Progress Bar */}
            <div className="fixed top-16 left-0 right-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-slate-200/90 py-3 px-4 md:px-8 flex items-center justify-between">
                <span className="font-semibold text-xs sm:text-sm text-[#475569]">Application Progress</span>
                <div className="flex-1 max-w-sm mx-4 bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200/70">
                    <div
                        className="bg-[#2572AB] h-full transition-[width] duration-300 ease-out"
                        style={{ width: `${progress}%` }}
                    ></div>
                </div>
                <span className="font-semibold text-xs sm:text-sm text-[#2572AB]">{progress}%</span>
            </div>

            <SEOHead
                title={`Enroll in ${course?.title || 'Computer Course'} | ICST Chowberia Admission`}
                description={`Online admission application for ${course?.title || 'technical courses'} at ICST Chowberia. Reserve your seat and receive enrollment confirmation.`}
                canonicalPath={`/enroll/${courseId}`}
                robots="noindex, follow"
                breadcrumbs={[
                    { name: 'Home', path: '/' },
                    { name: 'Courses', path: '/courses' },
                    ...(course ? [{ name: course.title, path: `/courses/${course.id}` }] : []),
                    { name: 'Enroll', path: `/enroll/${courseId}` }
                ]}
            />

            <div className="max-w-3xl mx-auto mt-8 px-4 relative z-10">
                {/* Breadcrumbs */}
                <nav aria-label="Breadcrumb" className="mb-6 flex items-center justify-center gap-2 text-xs text-[#475569]">
                    <Link to="/" className="hover:text-[#2572AB] no-underline transition-colors duration-200">Home</Link>
                    <span>/</span>
                    <Link to="/courses" className="hover:text-[#2572AB] no-underline transition-colors duration-200">Courses</Link>
                    {course && (
                        <>
                            <span>/</span>
                            <Link to={`/courses/${course.id}`} className="hover:text-[#2572AB] no-underline transition-colors duration-200 truncate max-w-[150px]">{course.title}</Link>
                        </>
                    )}
                    <span>/</span>
                    <span className="text-[#0F172A] font-medium">Enrollment</span>
                </nav>

                <div className="text-center mb-8">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80 mb-3">
                        Online Admission
                    </span>
                    <h1 className="text-3xl md:text-4xl font-semibold text-[#0F172A] tracking-[-0.025em] mb-2">Course Enrollment</h1>
                    <p className="text-sm sm:text-base text-[#475569]">Fill out this quick application to reserve your seat.</p>
                </div>

                <form onSubmit={handleSubmit} className="bg-[#FFFFFF] rounded-2xl shadow-[0_12px_32px_-12px_rgba(15,23,42,0.08)] border border-slate-200/90 overflow-hidden">

                    {/* Course Summary Section (Auto-filled) */}
                    <div className="bg-[#EFF6FF]/60 p-6 sm:p-8 border-b border-slate-200/80">
                        <h2 className="text-xs font-semibold text-[#2572AB] mb-4 flex items-center gap-2">
                            <BookOpen size={16} /> Selected Course
                        </h2>
                        {course ? (
                            <div className="flex flex-col sm:flex-row gap-5">
                                <div className="w-16 h-16 rounded-2xl bg-[#FFFFFF] border border-[#BFDBFE]/80 text-[#2572AB] flex items-center justify-center shrink-0 shadow-sm">
                                    <BookOpen size={28} />
                                </div>
                                <div>
                                    <h3 className="text-xl font-semibold text-[#0F172A] mb-1">{course.title}</h3>
                                    <p className="text-sm text-[#475569] line-clamp-2 max-w-md">{course.description}</p>
                                    <div className="flex flex-wrap gap-2.5 mt-3 text-xs font-medium text-[#0F172A]">
                                        <span className="bg-[#FFFFFF] px-3 py-1 rounded-full border border-slate-200/90">{course.duration}</span>
                                        <span className="bg-[#FFFFFF] px-3 py-1 rounded-full border border-[#BFDBFE]/80 text-[#2572AB] font-semibold">Fee: {course.price}</span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <p className="text-[#475569] italic text-sm">No course selected. Please go back.</p>
                        )}
                    </div>

                    <div className="p-6 sm:p-8 space-y-8">
                        {/* Section 1: Basic Details */}
                        <section>
                            <h2 className="text-lg font-semibold text-[#0F172A] mb-4 pb-2 border-b border-slate-200/80">Personal Details</h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                <div className="space-y-1.5 sm:col-span-2">
                                    <label className="text-xs font-medium text-[#475569]">Full Name *</label>
                                    <input
                                        required
                                        type="text"
                                        name="full_name"
                                        value={formData.full_name}
                                        onChange={handleInputChange}
                                        className={inputClasses}
                                        placeholder="E.g. John Doe"
                                    />
                                </div>
                                <div className="space-y-1.5 sm:col-span-2">
                                    <label className="text-xs font-medium text-[#475569]">Guardian&apos;s Name *</label>
                                    <input
                                        required
                                        type="text"
                                        name="guardian_name"
                                        value={formData.guardian_name}
                                        onChange={handleInputChange}
                                        className={inputClasses}
                                        placeholder="Guardian's Full Name"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-medium text-[#475569]">Phone Number *</label>
                                    <input
                                        required
                                        type="tel"
                                        name="phone"
                                        value={formData.phone}
                                        onChange={handleInputChange}
                                        className={inputClasses}
                                        placeholder="10-digit mobile number"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-medium text-[#475569]">Email Address *</label>
                                    <input
                                        required
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleInputChange}
                                        className={inputClasses}
                                        placeholder="your@email.com"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-medium text-[#475569]">Gender *</label>
                                    <select
                                        required
                                        name="gender"
                                        value={formData.gender}
                                        onChange={handleInputChange}
                                        className={`${inputClasses} appearance-none`}
                                    >
                                        <option value="">Select Gender</option>
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-medium text-[#475569]">Date of Birth *</label>
                                    <input
                                        required
                                        type="date"
                                        name="dob"
                                        value={formData.dob}
                                        onChange={handleInputChange}
                                        className={inputClasses}
                                    />
                                </div>
                            </div>
                        </section>

                        {/* Section 2: Address */}
                        <section>
                            <h2 className="text-lg font-semibold text-[#0F172A] mb-4 pb-2 border-b border-slate-200/80">Address Details</h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                <div className="space-y-1.5 relative sm:col-span-2">
                                    <label className="text-xs font-medium text-[#475569]">Pincode *</label>
                                    <div className="relative">
                                        <input
                                            required
                                            type="text"
                                            name="pincode"
                                            maxLength={6}
                                            value={formData.pincode}
                                            onChange={handleInputChange}
                                            className="w-full bg-[#F8FAFC] border border-slate-200/90 text-[#0F172A] rounded-xl pl-4 pr-10 py-3 text-sm focus:outline-none focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#2572AB]/15 focus:border-[#2572AB] transition-[background-color,border-color,box-shadow] duration-200 placeholder:text-slate-400"
                                            placeholder="E.g. 743273"
                                        />
                                        {fetchingPincode && (
                                            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                                <div className="w-5 h-5 border-2 border-[#2572AB] border-t-transparent rounded-full animate-spin"></div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-medium text-[#475569]">State</label>
                                    <input
                                        readOnly
                                        type="text"
                                        value={formData.state}
                                        className="w-full bg-slate-100 border border-slate-200/90 text-[#475569] text-sm rounded-xl px-4 py-3 cursor-not-allowed"
                                        placeholder="Auto-filled via Pincode"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-medium text-[#475569]">District</label>
                                    <input
                                        readOnly
                                        type="text"
                                        value={formData.district}
                                        className="w-full bg-slate-100 border border-slate-200/90 text-[#475569] text-sm rounded-xl px-4 py-3 cursor-not-allowed"
                                        placeholder="Auto-filled via Pincode"
                                    />
                                </div>
                                <div className="space-y-1.5 sm:col-span-2">
                                    <label className="text-xs font-medium text-[#475569]">Post Office *</label>
                                    <div className="relative">
                                        <select
                                            required
                                            name="post_office"
                                            value={formData.post_office}
                                            onChange={handleInputChange}
                                            className={`${inputClasses} appearance-none`}
                                            disabled={postOffices.length === 0 && !formData.post_office}
                                        >
                                            <option value="">Select Post Office</option>
                                            {postOffices.map((po, idx) => (
                                                <option key={idx} value={po}>{po}</option>
                                            ))}
                                            {formData.post_office && !postOffices.includes(formData.post_office) && (
                                                <option value={formData.post_office}>{formData.post_office}</option>
                                            )}
                                        </select>
                                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={20} />
                                    </div>
                                </div>
                                <div className="space-y-1.5 sm:col-span-2">
                                    <label className="text-xs font-medium text-[#475569]">Address Line *</label>
                                    <textarea
                                        required
                                        name="address"
                                        value={formData.address}
                                        onChange={handleInputChange}
                                        rows={2}
                                        className={`${inputClasses} resize-none`}
                                        placeholder="Village, Street, House number..."
                                    />
                                </div>
                            </div>
                        </section>

                        {/* Section 3: Extra Features & Payment */}
                        <section className="bg-[#F8FAFC] -mx-6 sm:-mx-8 px-6 sm:px-8 py-8 border-y border-slate-200/80 mt-8 mb-4 relative">
                            <h2 className="text-lg font-semibold text-[#0F172A] mb-6 flex items-center gap-2">
                                <CreditCard size={20} className="text-[#2572AB]" /> Payment & Perks
                            </h2>

                            <div className="space-y-5">
                                {/* Opt In Logic */}
                                <div className="bg-[#FFFFFF] p-5 rounded-2xl border border-slate-200/90 shadow-[0_2px_8px_rgba(15,23,42,0.02)]">
                                    <div className="flex items-start gap-4">
                                        <div className="mt-1">
                                            <label className="flex items-center justify-center w-6 h-6 border-2 border-[#2572AB] rounded cursor-pointer relative">
                                                <input
                                                    type="checkbox"
                                                    name="opt_spoken_english"
                                                    checked={formData.opt_spoken_english}
                                                    onChange={handleInputChange}
                                                    className="sr-only"
                                                />
                                                {formData.opt_spoken_english && <CheckCircle2 size={16} className="text-[#2572AB]" />}
                                            </label>
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-semibold text-sm sm:text-base text-[#0F172A] leading-tight">Enroll Free Spoken English Class</h3>
                                                <button type="button" onClick={() => setShowSpokenEngInfo(!showSpokenEngInfo)} className="text-[#2572AB] hover:text-[#1E5E91] cursor-pointer transition-colors duration-200">
                                                    <Info size={16} />
                                                </button>
                                            </div>
                                            <p className="text-sm text-[#475569] mt-1">Boost your communication skills along with your course.</p>

                                            {showSpokenEngInfo && (
                                                <div className="mt-3 p-3 bg-[#EFF6FF] text-[#0F172A] text-sm rounded-xl border border-[#BFDBFE]">
                                                    Free spoken english classes will be provided from the ICST Chowberia once in a week and students will take that class during same computer course duration.
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Free Practice Classes Info */}
                                <div className="bg-[#EFF6FF]/60 p-5 rounded-2xl border border-[#BFDBFE]/80 relative">
                                    <div className="flex items-start gap-3">
                                        <div className="mt-0.5 shrink-0 text-[#2572AB]"><CheckCircle size={20} /></div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-semibold text-sm sm:text-base text-[#0F172A]">Includes Free Practice Classes</h3>
                                                <button type="button" onClick={() => setShowPracticeInfo(!showPracticeInfo)} className="text-[#2572AB] hover:text-[#1E5E91] cursor-pointer transition-colors duration-200">
                                                    <Info size={16} />
                                                </button>
                                            </div>
                                            {showPracticeInfo && (
                                                <div className="mt-3 p-3 bg-[#FFFFFF] text-[#475569] text-sm rounded-xl border border-[#BFDBFE]/80 shadow-sm">
                                                    Student enrolled in any course will be able to join extra practice sessions Monday to Friday in between 10:00 AM to 01:00 PM by contacting the ICST Chowberia office.
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Payment Installment Form */}
                                <div>
                                    <label className="text-xs font-medium text-[#475569] block mb-3">Preferred Payment Plan *</label>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                        {['monthly', 'quarterly', 'yearly', 'one_time'].map((plan) => (
                                            <label
                                                key={plan}
                                                className={`
                                                    cursor-pointer p-4 rounded-xl text-center border-2 transition-[background-color,border-color,color] duration-200 shadow-sm
                                                    ${formData.payment_plan === plan
                                                        ? 'border-[#2572AB] bg-[#EFF6FF] text-[#2572AB]'
                                                        : 'border-slate-200/90 bg-[#FFFFFF] text-[#475569] hover:border-[#2572AB]/40 hover:text-[#0F172A]'
                                                    }
                                                `}
                                            >
                                                <input
                                                    type="radio"
                                                    name="payment_plan"
                                                    value={plan}
                                                    checked={formData.payment_plan === plan}
                                                    onChange={handleInputChange}
                                                    className="sr-only"
                                                />
                                                <span className="block font-semibold capitalize text-sm">{plan.replace('_', ' ')}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>

                            </div>
                        </section>

                        <div className="pt-2">
                            <button
                                type="submit"
                                disabled={submitting || progress < 100}
                                className={`
                                    w-full py-3.5 rounded-xl font-semibold text-base flex items-center justify-center gap-2 transition-[background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]
                                    ${submitting || progress < 100
                                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                        : 'bg-[#0F172A] text-white hover:bg-[#2572AB] shadow-[0_10px_24px_-10px_rgba(15,23,42,0.28)] hover:-translate-y-0.5 active:translate-y-0 cursor-pointer'
                                    }
                                `}
                            >
                                {submitting ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        Submitting...
                                    </>
                                ) : (
                                    <>
                                        Submit Application <ArrowRight size={19} />
                                    </>
                                )}
                            </button>
                            <p className="text-center text-xs text-[#475569] mt-4 font-medium">
                                By submitting this application, you agree to the institution&apos;s enrollment policies.
                            </p>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    )
}
