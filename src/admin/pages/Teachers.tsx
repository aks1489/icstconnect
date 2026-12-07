import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { IconLayoutGrid as Grid, IconList as List, IconUserPlus as UserPlus, IconUsers as Users, IconChevronRight as ChevronRight, IconSearch as Search } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { supabase } from '../../lib/supabase'
import CreateTeacherModal from '../../components/admin/CreateTeacherModal'

interface TeacherProfile {
    id: string
    full_name: string
    email: string
    created_at: string
    teacher_id?: string
    avatar_url?: string
}

export default function Teachers() {
    const [teachers, setTeachers] = useState<TeacherProfile[]>([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

    useEffect(() => {
        fetchTeachers()
    }, [])

    const fetchTeachers = async () => {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('role', 'teacher')
                .order('full_name')

            if (error) throw error
            setTeachers(data)
        } catch (error) {
            console.error('Error fetching teachers:', error)
        } finally {
            setLoading(false)
        }
    }

    const filteredTeachers = teachers.filter(teacher =>
        teacher.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        teacher.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        teacher.teacher_id?.toLowerCase().includes(searchTerm.toLowerCase())
    )

    if (loading) return (
        <div className="flex flex-col items-center justify-center gap-3 p-12 bg-[#FFFFFF] border border-slate-200/90 rounded-2xl">
            <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
            <p className="text-sm font-medium text-[#475569]">Loading faculty directory...</p>
        </div>
    )

    return (
        <div className="space-y-8">
            {/* Header & Actions */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Faculty Management</h1>
                    <p className="text-[#475569] mt-1">Manage your teaching staff and their permissions.</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="bg-[#FFFFFF] rounded-xl border border-slate-200/90 shadow-sm flex items-center p-1">
                        <button
                            onClick={() => setViewMode('grid')}
                            className={`p-2 rounded-lg transition-colors cursor-pointer ${viewMode === 'grid' ? 'bg-[#EFF6FF] text-[#2572AB]' : 'text-slate-400 hover:text-[#0F172A]'}`}
                        >
                            <Grid size={20} />
                        </button>
                        <button
                            onClick={() => setViewMode('list')}
                            className={`p-2 rounded-lg transition-colors cursor-pointer ${viewMode === 'list' ? 'bg-[#EFF6FF] text-[#2572AB]' : 'text-slate-400 hover:text-[#0F172A]'}`}
                        >
                            <List size={20} />
                        </button>
                    </div>

                    <button
                        onClick={() => setIsCreateModalOpen(true)}
                        className="bg-[#0F172A] text-white text-sm px-5 py-2.5 rounded-xl font-medium hover:bg-[#2572AB] transition-colors flex items-center gap-2 cursor-pointer"
                    >
                        <UserPlus size={20} />
                        <span>Add Teacher</span>
                    </button>
                </div>
            </div>

            {/* Search Bar */}
            <div className="relative max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input
                    type="text"
                    placeholder="Search by name, email, or ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-[#FFFFFF] border border-slate-200/90 rounded-xl text-[#0F172A] placeholder-slate-400 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-colors shadow-sm text-sm"
                />
            </div>

            {/* Content Grid/List */}
            {filteredTeachers.length === 0 ? (
                <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 p-12 text-center">
                    <div className="w-20 h-20 bg-[#EFF6FF] border border-[#BFDBFE]/90 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Users className="text-3xl text-[#2572AB]" size={40} />
                    </div>
                    <h3 className="text-lg font-semibold text-[#0F172A]">No Teachers Found</h3>
                    <p className="text-[#475569] mt-1 max-w-xs mx-auto">
                        {searchTerm ? 'No matches for your search' : 'Add your first teacher to get started.'}
                    </p>
                </div>
            ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {filteredTeachers.map(teacher => (
                        <div key={teacher.id} className="group bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-[#2572AB]/50 transition-[border-color,box-shadow] duration-200 overflow-hidden">
                            <div className="h-24 bg-[#EFF6FF] border-b border-[#BFDBFE]/90 relative">
                                <div className="absolute top-4 right-4">
                                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-white"></div>
                                </div>
                                {teacher.teacher_id && (
                                    <div className="absolute top-4 left-4 bg-[#FFFFFF] px-2.5 py-1 rounded-lg text-xs font-mono font-semibold text-[#0F172A] border border-slate-200/90 shadow-sm">
                                        {teacher.teacher_id}
                                    </div>
                                )}
                            </div>
                            <div className="px-6 pb-6 relative">
                                <Link to={`/admin/teachers/${teacher.id}`} className="block -mt-12 mb-4">
                                    <div className="w-24 h-24 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 p-1 shadow-sm mx-auto">
                                        <div className="w-full h-full rounded-xl bg-[#F8FAFC] flex items-center justify-center text-3xl font-semibold text-[#2572AB] overflow-hidden">
                                            {teacher.avatar_url ? (
                                                <img src={teacher.avatar_url} alt={teacher.full_name} className="w-full h-full object-cover" />
                                            ) : (
                                                <span className="bg-[#EFF6FF] text-[#2572AB] w-full h-full flex items-center justify-center">
                                                    {teacher.full_name?.charAt(0) || 'T'}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </Link>

                                <div className="text-center mb-6">
                                    <h3 className="text-lg font-semibold text-[#0F172A] mb-1">{teacher.full_name}</h3>
                                    <p className="text-sm text-[#475569] font-medium truncate">{teacher.email}</p>
                                </div>

                                <div className="grid grid-cols-2 gap-4 mb-6">
                                    <div className="text-center p-3 bg-[#F8FAFC] border border-slate-200/70 rounded-xl">
                                        <div className="text-lg font-bold tabular-nums text-[#2572AB]">0</div>
                                        <div className="text-[10px] uppercase font-semibold text-slate-500 tracking-wider">Classes</div>
                                    </div>
                                    <div className="text-center p-3 bg-[#F8FAFC] border border-slate-200/70 rounded-xl">
                                        <div className="text-lg font-bold tabular-nums text-[#0F172A]">0</div>
                                        <div className="text-[10px] uppercase font-semibold text-slate-500 tracking-wider">Students</div>
                                    </div>
                                </div>

                                <Link
                                    to={`/admin/teachers/${teacher.id}`}
                                    className="block w-full py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200/90 text-[#0F172A] text-sm font-semibold text-center hover:border-[#2572AB] hover:bg-[#EFF6FF] hover:text-[#2572AB] transition-colors"
                                >
                                    View Profile
                                </Link>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                    <table className="w-full">
                        <thead className="bg-[#F8FAFC] border-b border-slate-200/90">
                            <tr>
                                <th className="text-left px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Teacher</th>
                                <th className="hidden md:table-cell text-left px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">ID</th>
                                <th className="hidden lg:table-cell text-left px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Email</th>
                                <th className="hidden xl:table-cell text-left px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Joined</th>
                                <th className="text-right px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredTeachers.map(teacher => (
                                <tr key={teacher.id} className="hover:bg-[#F8FAFC] transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE]/90 flex items-center justify-center text-[#2572AB] font-semibold shrink-0">
                                                {teacher.full_name?.charAt(0) || 'T'}
                                            </div>
                                            <div className="overflow-hidden">
                                                <div className="font-semibold text-[#0F172A] truncate">{teacher.full_name}</div>
                                                <div className="text-xs text-[#475569] md:hidden truncate">{teacher.email}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="hidden md:table-cell px-6 py-4 text-sm font-mono text-[#475569]">
                                        {teacher.teacher_id ? (
                                            <span className="bg-[#F8FAFC] border border-slate-200/90 px-2 py-1 rounded text-xs font-semibold text-[#0F172A]">{teacher.teacher_id}</span>
                                        ) : (
                                            <span className="text-slate-400">--</span>
                                        )}
                                    </td>
                                    <td className="hidden lg:table-cell px-6 py-4 text-sm text-[#475569]">{teacher.email}</td>
                                    <td className="hidden xl:table-cell px-6 py-4 text-sm text-slate-500 tabular-nums">{new Date(teacher.created_at).toLocaleDateString()}</td>
                                    <td className="px-6 py-4 text-right">
                                        <Link
                                            to={`/admin/teachers/${teacher.id}`}
                                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:bg-[#EFF6FF] hover:text-[#2572AB] transition-colors"
                                        >
                                            <ChevronRight size={18} />
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <CreateTeacherModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onSuccess={fetchTeachers}
            />
        </div>
    )
}
