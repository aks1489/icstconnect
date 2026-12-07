import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { IconArrowLeft as ArrowLeft } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { getIcon } from '../../utils/iconMapper'
import { useToast } from '../../contexts/ToastContext'

export default function CourseForm() {
    const { id } = useParams()
    const navigate = useNavigate()
    const { showToast } = useToast()
    const isEditing = !!id

    const [loading, setLoading] = useState(false)
    const [fetching, setFetching] = useState(isEditing)
    const [formData, setFormData] = useState({
        course_name: '',
        description: '',
        icon: 'bi-code-square',
        color: 'text-[#2572AB] bg-[#EFF6FF]',
        duration_months: 6,
        tags: [] as string[]
    })

    const colorThemes = [
        { label: 'ICST Blue', value: 'text-[#2572AB] bg-[#EFF6FF]', preview: 'bg-[#EFF6FF] border-[#BFDBFE]' },
        { label: 'Emerald', value: 'text-emerald-700 bg-emerald-50', preview: 'bg-emerald-50 border-emerald-200' },
        { label: 'Rose', value: 'text-rose-700 bg-rose-50', preview: 'bg-rose-50 border-rose-200' },
        { label: 'Amber', value: 'text-amber-700 bg-amber-50', preview: 'bg-amber-50 border-amber-200' },
        { label: 'Sky', value: 'text-sky-700 bg-sky-50', preview: 'bg-sky-50 border-sky-200' },
        { label: 'Teal', value: 'text-teal-700 bg-teal-50', preview: 'bg-teal-50 border-teal-200' },
        { label: 'Cyan', value: 'text-cyan-700 bg-cyan-50', preview: 'bg-cyan-50 border-cyan-200' },
        { label: 'Slate', value: 'text-slate-700 bg-slate-100', preview: 'bg-slate-100 border-slate-300' },
    ]

    const commonIcons = [
        'bi-code-square', 'bi-laptop', 'bi-database', 'bi-globe',
        'bi-palette', 'bi-camera-video', 'bi-robot', 'bi-shield-lock',
        'bi-graph-up', 'bi-cpu', 'bi-phone', 'bi-cloud'
    ]

    useEffect(() => {
        if (isEditing) {
            fetchCourse()
        }
    }, [id])

    const fetchCourse = async () => {
        try {
            const { data, error } = await supabase
                .from('courses')
                .select('*')
                .eq('id', id)
                .single()

            if (error) throw error
            if (data) {
                setFormData({
                    course_name: data.course_name || '',
                    description: data.description || '',
                    icon: data.icon || 'bi-code-square',
                    color: data.color || 'text-[#2572AB] bg-[#EFF6FF]',
                    duration_months: data.duration_months || 6,
                    tags: data.tags || []
                })
            }
        } catch (error) {
            console.error('Error fetching course:', error)
            showToast('Failed to load course details', 'error')
            navigate('/admin/courses')
        } finally {
            setFetching(false)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            if (isEditing) {
                const { error } = await supabase
                    .from('courses')
                    .update(formData)
                    .eq('id', id)

                if (error) throw error
            } else {
                const { error } = await supabase
                    .from('courses')
                    .insert(formData)

                if (error) throw error
            }

            showToast(isEditing ? 'Course updated successfully!' : 'Course created successfully!', 'success')
            navigate('/admin/courses')
        } catch (error) {
            console.error('Error saving course:', error)
            showToast('Failed to save course', 'error')
        } finally {
            setLoading(false)
        }
    }

    if (fetching) return (
        <div className="max-w-3xl mx-auto p-12 flex flex-col items-center justify-center gap-3 bg-[#FFFFFF] border border-slate-200/90 rounded-2xl">
            <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
            <p className="text-sm font-medium text-[#475569]">Loading course...</p>
        </div>
    )

    return (
        <div className="max-w-3xl mx-auto">
            <div className="mb-8">
                <Link to="/admin/courses" className="text-[#475569] hover:text-[#0F172A] flex items-center gap-2 mb-4 transition-colors">
                    <ArrowLeft size={16} />
                    Back to Courses
                </Link>
                <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">
                    {isEditing ? 'Edit Course' : 'Create New Course'}
                </h1>
                <p className="text-[#475569] mt-1">
                    {isEditing ? 'Update your course details below.' : 'Fill in the details to publish a new course.'}
                </p>
            </div>

            <form onSubmit={handleSubmit} className="bg-[#FFFFFF] rounded-2xl shadow-sm border border-slate-200/90 overflow-hidden">
                <div className="p-8 space-y-8">
                    {/* Basic Info */}
                    <div className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-[#0F172A] mb-2">Course Title</label>
                            <input
                                type="text"
                                required
                                value={formData.course_name}
                                onChange={(e) => setFormData({ ...formData, course_name: e.target.value })}
                                className="w-full px-4 py-3 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] placeholder-slate-400 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-colors font-medium"
                                placeholder="e.g. Advanced React Patterns"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-[#0F172A] mb-2">Description</label>
                            <textarea
                                rows={4}
                                required
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                className="w-full px-4 py-3 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] placeholder-slate-400 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-colors"
                                placeholder="What will students learn in this course?"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-[#0F172A] mb-2">Duration (Months)</label>
                        <select
                            value={formData.duration_months}
                            onChange={(e) => setFormData({ ...formData, duration_months: parseInt(e.target.value) })}
                            className="w-full px-4 py-3 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-colors font-medium"
                        >
                            {[3, 6, 12, 18, 24].map(months => (
                                <option key={months} value={months}>{months} Months</option>
                            ))}
                        </select>
                    </div>

                    <div className="h-px bg-slate-100"></div>

                    {/* Tag Management */}
                    <div>
                        <label className="block text-sm font-medium text-[#0F172A] mb-2">
                            Tags <span className="text-slate-500 font-normal">(Press Enter or Comma to add)</span>
                        </label>
                        <div className="w-full px-4 py-3 rounded-xl border border-slate-200/90 focus-within:border-[#2572AB] focus-within:ring-2 focus-within:ring-[#2572AB]/20 transition-colors bg-[#FFFFFF] min-h-[56px] flex flex-wrap gap-2 items-center">
                            {(formData.tags || []).map((tag, index) => (
                                <span key={index} className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#EFF6FF] border border-[#BFDBFE]/90 text-[#2572AB] rounded-lg text-sm font-medium group">
                                    {tag}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const newTags = [...(formData.tags || [])]
                                            newTags.splice(index, 1)
                                            setFormData({ ...formData, tags: newTags })
                                        }}
                                        className="text-[#2572AB]/70 hover:text-red-600 transition-colors cursor-pointer"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                                    </button>
                                </span>
                            ))}
                            <input
                                type="text"
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ',') {
                                        e.preventDefault()
                                        const val = e.currentTarget.value.trim()
                                        if (val && !formData.tags?.includes(val)) {
                                            setFormData({
                                                ...formData,
                                                tags: [...(formData.tags || []), val]
                                            })
                                            e.currentTarget.value = ''
                                        }
                                    } else if (e.key === 'Backspace' && !e.currentTarget.value && formData.tags?.length > 0) {
                                        const newTags = [...(formData.tags || [])]
                                        newTags.pop()
                                        setFormData({ ...formData, tags: newTags })
                                    }
                                }}
                                className="flex-1 min-w-[120px] bg-transparent outline-none text-[#0F172A] placeholder-slate-400"
                                placeholder={formData.tags?.length ? "" : "Add tags e.g. React, Coding, Design..."}
                            />
                        </div>
                    </div>

                    <div className="h-px bg-slate-100"></div>

                    {/* Visuals */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div>
                            <label className="block text-sm font-medium text-[#0F172A] mb-3">Theme Color</label>
                            <div className="grid grid-cols-4 gap-3">
                                {colorThemes.map((theme) => (
                                    <button
                                        key={theme.label}
                                        type="button"
                                        onClick={() => setFormData({ ...formData, color: theme.value })}
                                        className={`
                                            h-12 rounded-xl border-2 transition-[border-color,box-shadow] cursor-pointer
                                            ${theme.preview}
                                            ${formData.color === theme.value ? 'border-[#0F172A] ring-2 ring-[#2572AB]/30 shadow-sm' : 'border-transparent hover:border-slate-300'}
                                        `}
                                        title={theme.label}
                                    />
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-[#0F172A] mb-3">Icon</label>
                            <div className="grid grid-cols-6 gap-2">
                                {commonIcons.map((icon) => {
                                    const Icon = getIcon(icon)
                                    return (
                                        <button
                                            key={icon}
                                            type="button"
                                            onClick={() => setFormData({ ...formData, icon })}
                                            className={`
                                                h-10 rounded-lg border transition-colors flex items-center justify-center cursor-pointer
                                                ${formData.icon === icon
                                                    ? 'bg-[#2572AB] text-white border-[#2572AB]'
                                                    : 'bg-[#FFFFFF] border-slate-200/90 text-[#475569] hover:border-[#2572AB]/50 hover:text-[#2572AB]'
                                                }
                                            `}
                                        >
                                            <Icon size={18} />
                                        </button>
                                    )
                                })}
                            </div>
                            <div className="mt-3">
                                <label className="text-xs font-semibold text-slate-500 uppercase">Or Custom Icon Class</label>
                                <input
                                    type="text"
                                    value={formData.icon}
                                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                                    className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] placeholder-slate-400 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none"
                                    placeholder="bi-..."
                                />
                            </div>
                        </div>
                    </div>

                    {/* Preview */}
                    <div className="bg-[#F8FAFC] rounded-xl p-6 border border-slate-200/90">
                        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Live Preview</label>
                        <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-sm w-full max-w-sm mx-auto overflow-hidden">
                            <div className={`h-24 ${(formData.color || '').split(' ')[1] || 'bg-[#EFF6FF]'} p-4 relative border-b border-slate-200/90`}>
                                <div className="w-12 h-12 rounded-xl bg-[#FFFFFF] border border-slate-200/90 shadow-sm flex items-center justify-center absolute -bottom-6 left-6">
                                    {(() => {
                                        const Icon = getIcon(formData.icon)
                                        return <Icon className={`text-xl ${(formData.color || '').split(' ')[0] || 'text-[#2572AB]'}`} size={24} />
                                    })()}
                                </div>
                            </div>
                            <div className="pt-8 p-6">
                                <div className="mb-2 flex flex-wrap gap-1">
                                    {(formData.tags || []).slice(0, 3).map((tag, i) => (
                                        <span key={i} className="inline-block px-2 py-0.5 bg-[#F8FAFC] border border-slate-200/90 text-[#475569] text-xs rounded font-medium">{tag}</span>
                                    ))}
                                </div>
                                <h3 className="text-lg font-semibold text-[#0F172A] mb-2">
                                    {formData.course_name || 'Course Title'}
                                </h3>
                                <p className="text-[#475569] text-sm line-clamp-2">
                                    {formData.description || 'Course description will appear here...'}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="p-6 bg-[#F8FAFC] border-t border-slate-200/90 flex items-center justify-end gap-3">
                    <Link
                        to="/admin/courses"
                        className="px-6 py-2.5 rounded-xl text-[#475569] border border-slate-200/90 bg-[#FFFFFF] font-medium hover:bg-slate-100 transition-colors"
                    >
                        Cancel
                    </Link>
                    <button
                        type="submit"
                        disabled={loading}
                        className="px-6 py-2.5 rounded-xl bg-[#0F172A] text-white font-medium hover:bg-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                        {loading ? 'Saving...' : (isEditing ? 'Update Course' : 'Publish Course')}
                    </button>
                </div>
            </form>
        </div>
    )
}
