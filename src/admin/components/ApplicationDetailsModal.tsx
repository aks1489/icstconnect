import { IconX as X, IconUser as User, IconMapPin as MapPin, IconBook2 as BookOpen, IconCircleCheck as CheckCircle2, IconCreditCard as CreditCard } from '@tabler/icons-react'
import type { EnrollmentApplication } from '../../types'

interface Props {
    isOpen: boolean
    onClose: () => void
    application: EnrollmentApplication
    onApprove: (app: EnrollmentApplication) => void
    onReject: (app: EnrollmentApplication) => void
}

export default function ApplicationDetailsModal({ isOpen, onClose, application, onApprove, onReject }: Props) {
    if (!isOpen || !application) return null

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-3xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
                <div className="px-6 py-5 border-b border-slate-200/90 flex items-center justify-between bg-[#FFFFFF] sticky top-0 z-10">
                    <h2 className="text-xl font-semibold text-[#0F172A] flex items-center gap-2">
                        <BookOpen className="text-[#2572AB]" size={24}/> Application Profile
                    </h2>
                    <div className="flex items-center gap-3">
                        <span className="px-3 py-1 bg-slate-100 text-[#475569] font-mono text-sm font-semibold rounded-lg uppercase tracking-wider">
                            Ref: {application.reference_id}
                        </span>
                        <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500 hover:text-[#0F172A] cursor-pointer">
                            <X size={24} />
                        </button>
                    </div>
                </div>

                <div className="p-6 overflow-y-auto flex-1 bg-[#F8FAFC] space-y-6">
                    {/* Header Banner */}
                    <div className="bg-[#2572AB] rounded-2xl p-6 text-white shadow-sm flex items-end justify-between">
                        <div>
                            <p className="text-sky-100 font-medium mb-1">Applicant Name</p>
                            <h3 className="text-3xl font-semibold tracking-tight">{application.full_name}</h3>
                        </div>
                        <div className="text-right">
                            <p className="text-sky-100 font-medium mb-1">Applied On</p>
                            <p className="font-semibold text-lg tabular-nums">{new Date(application.created_at).toLocaleDateString()}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Box 1: Contact & Basic Info */}
                        <div className="bg-[#FFFFFF] p-5 rounded-2xl border border-slate-200/90 shadow-xs">
                            <h3 className="font-semibold text-[#0F172A] border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
                                <User size={18} className="text-[#2572AB]"/> Contact Info
                            </h3>
                            <div className="space-y-4">
                                <div><p className="text-xs text-[#64748B] font-semibold uppercase">Phone Number</p><p className="font-semibold text-[#0F172A] tabular-nums">{application.phone}</p></div>
                                <div><p className="text-xs text-[#64748B] font-semibold uppercase">Email Address</p><p className="font-semibold text-[#0F172A]">{application.email || 'Not Provided'}</p></div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><p className="text-xs text-[#64748B] font-semibold uppercase">Gender</p><p className="font-semibold text-[#0F172A]">{application.gender}</p></div>
                                    <div><p className="text-xs text-[#64748B] font-semibold uppercase">Date of Birth</p><p className="font-semibold text-[#0F172A] tabular-nums">{application.dob ? new Date(application.dob).toLocaleDateString() : 'Not provided'}</p></div>
                                </div>
                            </div>
                        </div>

                        {/* Box 2: Location */}
                        <div className="bg-[#FFFFFF] p-5 rounded-2xl border border-slate-200/90 shadow-xs">
                            <h3 className="font-semibold text-[#0F172A] border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
                                <MapPin size={18} className="text-[#2572AB]"/> Address
                            </h3>
                            <div className="space-y-4">
                                <div><p className="text-xs text-[#64748B] font-semibold uppercase">Street Address</p><p className="font-semibold text-[#0F172A]">{application.address}</p></div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><p className="text-xs text-[#64748B] font-semibold uppercase">Post Office</p><p className="font-semibold text-[#0F172A]">{application.post_office}</p></div>
                                    <div><p className="text-xs text-[#64748B] font-semibold uppercase">Pincode</p><p className="font-semibold text-[#0F172A] tabular-nums">{application.pincode}</p></div>
                                    <div><p className="text-xs text-[#64748B] font-semibold uppercase">District</p><p className="font-semibold text-[#0F172A]">{application.district}</p></div>
                                    <div><p className="text-xs text-[#64748B] font-semibold uppercase">State</p><p className="font-semibold text-[#0F172A]">{application.state}</p></div>
                                </div>
                            </div>
                        </div>

                        {/* Box 3: Course Selection */}
                        <div className="bg-[#FFFFFF] p-5 rounded-2xl border border-slate-200/90 shadow-xs md:col-span-2">
                            <h3 className="font-semibold text-[#0F172A] border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
                                <BookOpen size={18} className="text-[#2572AB]"/> Enrollment Target
                            </h3>
                            <div className="flex flex-col md:flex-row gap-6 items-start">
                                <div className="flex-1">
                                    <p className="text-xs text-[#64748B] font-semibold uppercase mb-1">Target Course</p>
                                    <p className="font-semibold text-xl text-[#0F172A]">{application.course?.course_name || 'Unknown'}</p>
                                    
                                    <div className="mt-4 flex flex-wrap gap-2">
                                        {application.opt_spoken_english && (
                                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg border border-emerald-200">
                                                <CheckCircle2 size={14}/> Spoken English Added
                                            </span>
                                        )}
                                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#EFF6FF] text-[#2572AB] px-3 py-1.5 rounded-lg border border-[#BFDBFE]">
                                            <CheckCircle2 size={14}/> Practice Classes Included
                                        </span>
                                    </div>
                                </div>
                                <div className="bg-[#EFF6FF] p-4 rounded-xl border border-[#BFDBFE] min-w-[200px]">
                                    <div className="flex items-center gap-2 mb-2 text-[#2572AB]"><CreditCard size={18}/> <p className="font-semibold text-sm">Payment Plan</p></div>
                                    <p className="font-semibold text-2xl text-[#0F172A] capitalize">{application.payment_plan.replace('_', ' ')}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="px-6 py-4 bg-[#FFFFFF] border-t border-slate-200/90 flex items-center justify-between">
                    <button 
                        onClick={() => {
                            onClose()
                            onReject(application)
                        }}
                        className="px-6 py-2.5 rounded-xl font-semibold text-red-600 bg-red-50 hover:bg-red-100 hover:text-red-700 border border-red-200 transition-colors cursor-pointer"
                    >
                        Reject Application
                    </button>
                    <button 
                        onClick={() => {
                            onClose()
                            onApprove(application)
                        }}
                        className="px-8 py-2.5 rounded-xl font-semibold text-white bg-emerald-600 hover:bg-emerald-700 flex items-center transition-colors shadow-sm cursor-pointer"
                    >
                        Review & Approve Application
                    </button>
                </div>
            </div>
        </div>
    )
}
