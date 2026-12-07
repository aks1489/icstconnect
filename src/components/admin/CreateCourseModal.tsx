import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { IconX as X, IconCode as Code, IconDeviceLaptop as Laptop, IconDatabase as Database, IconWorld as Globe, IconPalette as Palette, IconVideo as Video, IconRobot as Bot, IconShieldCheck as ShieldCheck } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { useToast } from '../../contexts/ToastContext'

interface CreateCourseModalProps {
    isOpen: boolean
    onClose: () => void
    onSuccess: () => void
}

export default function CreateCourseModal({ isOpen, onClose, onSuccess }: CreateCourseModalProps) {
    const { showToast } = useToast()
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        course_name: '',
        short_code: '',
        description: '',
        icon: 'Code',
        color: 'text-[#2572AB] bg-[#EFF6FF]',
        duration: '6 Months',
        category: 'Development',
        tags: [] as string[]
    })

    const colorThemes = [
        { label: 'ICST Blue', value: 'text-[#2572AB] bg-[#EFF6FF]', preview: 'bg-[#EFF6FF] border-[#BFDBFE]' },
        { label: 'Sky', value: 'text-sky-600 bg-sky-50', preview: 'bg-sky-50 border-sky-200' },
        { label: 'Emerald', value: 'text-emerald-600 bg-emerald-50', preview: 'bg-emerald-50 border-emerald-200' },
        { label: 'Teal', value: 'text-teal-600 bg-teal-50', preview: 'bg-teal-50 border-teal-200' },
        { label: 'Amber', value: 'text-amber-600 bg-amber-50', preview: 'bg-amber-50 border-amber-200' },
        { label: 'Slate', value: 'text-slate-700 bg-slate-100', preview: 'bg-slate-100 border-slate-300' },
    ]

    const commonIcons = [
        { id: 'Code', Icon: Code },
        { id: 'Laptop', Icon: Laptop },
        { id: 'Database', Icon: Database },
        { id: 'Globe', Icon: Globe },
        { id: 'Palette', Icon: Palette },
        { id: 'Video', Icon: Video },
        { id: 'Bot', Icon: Bot },
        { id: 'ShieldCheck', Icon: ShieldCheck }
    ]

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const { error } = await supabase
                .from('courses')
                .insert(formData)

            if (error) throw error

            setFormData({
                course_name: '',
                short_code: '',
                description: '',
                icon: 'Code',
                color: 'text-[#2572AB] bg-[#EFF6FF]',
                duration: '6 Months',
                category: 'Development',
                tags: []
            })
            showToast('Course created successfully!', 'success')
            onSuccess()
            onClose()
        } catch (error) {
            console.error('Error saving course:', error)
            showToast('Failed to save course', 'error')
        } finally {
            setLoading(false)
        }
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm" onClick={onClose}></div>
            <div className="relative w-full max-w-2xl bg-[#FFFFFF] border border-slate-200/90 rounded-2xl shadow-xl max-h-[90vh] overflow-y-auto">
                <div className="p-6 border-b border-slate-200/90 flex justify-between items-center sticky top-0 bg-[#FFFFFF] z-10">
                    <h2 className="text-xl font-semibold text-[#0F172A]">Create New Course</h2>
                    <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center hover:bg-slate-200 hover:text-[#0F172A] transition-colors cursor-pointer">
                        <X size={16} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-[#0F172A] mb-2">Course Title</label>
                            <input
                                type="text"
                                required
                                value={formData.course_name}
                                onChange={(e) => setFormData({ ...formData, course_name: e.target.value })}
                                className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#FFFFFF] text-[#0F172A] placeholder-slate-400 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-[border-color,box-shadow] font-medium"
                                placeholder="e.g. Advanced Web Development"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[#0F172A] mb-2">Short Code</label>
                            <input
                                type="text"
                                required
                                maxLength={6}
                                value={formData.short_code}
                                onChange={(e) => setFormData({ ...formData, short_code: e.target.value.toUpperCase() })}
                                className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#FFFFFF] text-[#0F172A] placeholder-slate-400 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-[border-color,box-shadow] font-semibold uppercase tracking-wide"
                                placeholder="e.g. AWD"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-[#0F172A] mb-2">Description</label>
                        <textarea
                            rows={3}
                            required
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#FFFFFF] text-[#0F172A] placeholder-slate-400 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-[border-color,box-shadow]"
                            placeholder="Brief description of the course..."
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-[#0F172A] mb-2">Category</label>
                            <select
                                required
                                value={formData.category}
                                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#FFFFFF] text-[#0F172A] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-[border-color,box-shadow] font-medium"
                            >
                                <option value="Development">Development</option>
                                <option value="Design">Design</option>
                                <option value="Marketing">Marketing</option>
                                <option value="Business">Business</option>
                                <option value="IT & Software">IT & Software</option>
                                <option value="Office Productivity">Office Productivity</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-[#0F172A] mb-2">Duration</label>
                            <select
                                value={formData.duration}
                                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                                className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#FFFFFF] text-[#0F172A] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-[border-color,box-shadow] font-medium"
                            >
                                {['3 Months', '6 Months', '12 Months', '18 Months', '24 Months'].map(d => (
                                    <option key={d} value={d}>{d}</option>
                                ))}
                            </select>
                        </div>
                    </div>


                    {/* Tag Input */}
                    <div>
                        <label className="block text-sm font-medium text-[#0F172A] mb-2">
                            Tags <span className="text-[#64748B] font-normal text-xs">(Enter to add)</span>
                        </label>
                        <div className="w-full px-4 py-3 rounded-xl border border-slate-200 focus-within:border-[#2572AB] focus-within:ring-2 focus-within:ring-[#2572AB]/20 transition-[border-color,box-shadow] bg-[#FFFFFF] min-h-[50px] flex flex-wrap gap-2 items-center">
                            {(formData.tags || []).map((tag, index) => (
                                <span key={index} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 text-[#475569] rounded-md text-sm font-medium">
                                    {tag}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const newTags = [...formData.tags]
                                            newTags.splice(index, 1)
                                            setFormData({ ...formData, tags: newTags })
                                        }}
                                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                                    >
                                        <X size={12} />
                                    </button>
                                </span>
                            ))}
                            <input
                                type="text"
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ',') {
                                        e.preventDefault()
                                        const val = e.currentTarget.value.trim()
                                        if (val && !formData.tags.includes(val)) {
                                            setFormData({
                                                ...formData,
                                                tags: [...formData.tags, val]
                                            })
                                            e.currentTarget.value = ''
                                        }
                                    } else if (e.key === 'Backspace' && !e.currentTarget.value && formData.tags.length > 0) {
                                        const newTags = [...formData.tags]
                                        newTags.pop()
                                        setFormData({ ...formData, tags: newTags })
                                    }
                                }}
                                className="flex-1 min-w-[80px] bg-transparent outline-none text-[#0F172A] placeholder-slate-400 text-sm"
                                placeholder={formData.tags.length ? "" : "Add tags..."}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-[#0F172A] mb-2">Icon</label>
                        <div className="grid grid-cols-4 gap-2">
                            {commonIcons.map(({ id, Icon }) => (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => setFormData({ ...formData, icon: id })}
                                    className={`
                                                h-10 rounded-lg border transition-colors flex items-center justify-center cursor-pointer
                                                ${formData.icon === id
                                            ? 'bg-[#2572AB] text-white border-[#2572AB]'
                                            : 'bg-[#FFFFFF] border-slate-200 text-[#64748B] hover:border-slate-300 hover:text-[#0F172A]'
                                        }
                                            `}
                                >
                                    <Icon size={20} />
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-[#0F172A] mb-3">Theme Color</label>
                        <div className="flex gap-3 overflow-x-auto pb-2 pt-1 pl-1">
                            {colorThemes.map((theme) => (
                                <button
                                    key={theme.label}
                                    type="button"
                                    onClick={() => setFormData({ ...formData, color: theme.value })}
                                    className={`
                                            w-12 h-12 flex-shrink-0 rounded-xl border-2 transition-[border-color,box-shadow] cursor-pointer
                                            ${theme.preview}
                                            ${formData.color === theme.value ? 'border-[#2572AB] ring-2 ring-[#2572AB]/30 ring-offset-2 shadow-xs' : 'hover:border-slate-300'}
                                        `}
                                    title={theme.label}
                                />
                            ))}
                        </div>
                    </div>

                    <div className="pt-4 flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-3 rounded-xl border border-slate-200 text-[#475569] font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 px-4 py-3 rounded-xl bg-[#2572AB] text-white font-semibold hover:bg-[#1E5E91] transition-colors disabled:opacity-50 shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                        >
                            {loading ? (
                                <><ThinkingOrb state="working" size={20} theme="dark" color="#FFFFFF" aria-label="Creating" /> Creating...</>
                            ) : 'Create Course'}
                        </button>
                    </div>
                </form >
            </div >
        </div >
    )
}
