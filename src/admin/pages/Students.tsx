import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { IconUserPlus as UserPlus, IconUsers as Users, IconArrowRight as ArrowRight, IconMail as Mail, IconKey as KeyRound } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { supabase } from '../../lib/supabase'
import CreateStudentModal from '../../components/admin/CreateStudentModal'

interface StudentProfile {
    id: string
    full_name: string
    email: string
    created_at: string
    avatar_url?: string | null
    temp_password?: string | null
}

export default function ManageStudents() {
    const [students, setStudents] = useState<StudentProfile[]>([])
    const [loading, setLoading] = useState(true)
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

    useEffect(() => {
        fetchStudents()
    }, [])

    const fetchStudents = async () => {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('role', 'student')
                .order('created_at', { ascending: false })

            if (error) throw error

            setStudents(data)
        } catch (error) {
            console.error('Error fetching students:', error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) return (
        <div className="p-12 flex flex-col items-center justify-center gap-3 bg-[#FFFFFF] border border-slate-200/90 rounded-2xl">
            <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
            <p className="text-sm font-medium text-[#475569]">Loading students...</p>
        </div>
    )

    return (
        <div>
            <CreateStudentModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onSuccess={fetchStudents}
            />

            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
                <h2 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Manage Students</h2>
                <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="w-full sm:w-auto bg-[#0F172A] text-white text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-[#2572AB] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                    <UserPlus size={20} />
                    <span>Add Student</span>
                </button>
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block bg-[#FFFFFF] shadow-sm overflow-hidden sm:rounded-2xl border border-slate-200/90">
                <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-[#F8FAFC]">
                        <tr>
                            <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                                Name
                            </th>
                            <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                                Email
                            </th>
                            <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                                Joined
                            </th>
                            <th scope="col" className="relative px-6 py-4">
                                <span className="sr-only">Actions</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-[#FFFFFF] divide-y divide-slate-100">
                        {students.length === 0 ? (
                            <tr>
                                <td colSpan={4} className="px-6 py-12 text-center text-[#475569]">
                                    <div className="flex flex-col items-center justify-center">
                                        <div className="w-12 h-12 bg-[#F8FAFC] border border-slate-200/90 rounded-full flex items-center justify-center mb-3">
                                            <Users className="text-xl text-slate-400" size={24} />
                                        </div>
                                        <p>No students found</p>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            students.map((student) => (
                                <tr key={student.id} className="hover:bg-[#F8FAFC] transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center">
                                            <div className="flex-shrink-0 h-10 w-10">
                                                {student.avatar_url ? (
                                                    <img
                                                        className="h-10 w-10 rounded-full object-cover shadow-sm border border-slate-200/90"
                                                        src={student.avatar_url}
                                                        alt=""
                                                    />
                                                ) : (
                                                    <div className="h-10 w-10 rounded-full bg-[#EFF6FF] border border-[#BFDBFE]/90 flex items-center justify-center text-[#2572AB] font-semibold">
                                                        {student.full_name?.charAt(0).toUpperCase() || 'S'}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="ml-4">
                                                <div className="text-sm font-semibold text-[#0F172A]">{student.full_name || 'Unknown'}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm text-[#475569]">
                                            {student.email}
                                            {student.temp_password && (
                                                <div className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200/90 max-w-fit tracking-wide">
                                                    <KeyRound size={12} /> {student.temp_password}
                                                </div>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm text-slate-500 tabular-nums">{new Date(student.created_at).toLocaleDateString()}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <Link
                                            to={`/admin/students/${student.id}`}
                                            className="text-[#2572AB] hover:text-[#1E5E91] font-medium inline-flex items-center gap-1.5 transition-colors"
                                        >
                                            View
                                            <ArrowRight size={16} />
                                        </Link>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-4">
                {students.length === 0 ? (
                    <div className="bg-[#FFFFFF] p-8 rounded-2xl shadow-sm text-center border border-slate-200/90">
                        <div className="w-12 h-12 bg-[#F8FAFC] border border-slate-200/90 rounded-full flex items-center justify-center mx-auto mb-3">
                            <Users className="text-xl text-slate-400" size={24} />
                        </div>
                        <p className="text-[#475569]">No students found</p>
                    </div>
                ) : (
                    students.map((student) => (
                        <div key={student.id} className="bg-[#FFFFFF] p-4 rounded-2xl shadow-sm border border-slate-200/90">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-3">
                                    {student.avatar_url ? (
                                        <img
                                            src={student.avatar_url}
                                            alt=""
                                            className="h-10 w-10 rounded-full object-cover shadow-sm border border-slate-200/90"
                                        />
                                    ) : (
                                        <div className="h-10 w-10 rounded-full bg-[#EFF6FF] border border-[#BFDBFE]/90 flex items-center justify-center text-[#2572AB] font-semibold">
                                            {student.full_name?.charAt(0).toUpperCase() || 'S'}
                                        </div>
                                    )}
                                    <div>
                                        <h3 className="font-semibold text-[#0F172A]">{student.full_name || 'Unknown'}</h3>
                                        <p className="text-xs text-slate-500 tabular-nums">{new Date(student.created_at).toLocaleDateString()}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="mb-4 flex flex-col gap-2">
                                    <div className="flex items-center gap-2 text-sm text-[#475569] bg-[#F8FAFC] border border-slate-200/70 p-2 rounded-lg">
                                        <Mail className="text-slate-400" size={16} />
                                        <span className="truncate">{student.email}</span>
                                    </div>
                                    {student.temp_password && (
                                        <div className="flex items-center gap-2 text-sm text-amber-800 bg-amber-50 p-2 rounded-lg border border-amber-200/90 font-semibold">
                                            <KeyRound size={16} className="text-amber-600" />
                                            <span className="tracking-wider">{student.temp_password}</span>
                                        </div>
                                    )}
                            </div>

                            <Link
                                to={`/admin/students/${student.id}`}
                                className="w-full flex items-center justify-center gap-2 bg-[#F8FAFC] border border-slate-200/90 text-[#0F172A] py-2.5 rounded-xl hover:bg-[#EFF6FF] hover:border-[#BFDBFE]/90 hover:text-[#2572AB] transition-colors font-medium text-sm"
                            >
                                View Profile
                            </Link>
                        </div>
                    ))
                )}
            </div>
        </div>
    )
}
