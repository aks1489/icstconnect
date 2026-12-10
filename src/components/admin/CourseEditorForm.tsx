import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
    IconX as X,
    IconPlus as Plus,
    IconCheck as Check,
    IconChevronDown as ChevronDown,
    IconLoader2 as Loader2,
    IconCalculator as Calculator,
    IconUsers as Users,
    IconLayersLinked as Layers
} from '@tabler/icons-react'
import { getIcon } from '../../utils/iconMapper'

export interface CourseFeeInput {
    admission: string
    monthly: string
    total: string
}

export interface CourseFormValues {
    course_name: string
    short_code: string
    category: string
    custom_category: string
    duration_months: number
    description: string
    fees: CourseFeeInput
    tags: string[]
    syllabus: string[]
    icon: string
    color: string
}

export const COURSE_CATEGORIES = [
    'Core Computer Courses',
    'Web Technologies & Web Development',
    'Computer Certificate Courses',
    'Computer Diploma Courses',
    'Computer Advance Diploma Courses',
    'Kids Computer Courses (Class I - X)',
    'Design & Media',
    'Accounting & Office',
    'IT & Software',
    'Development'
] as const

export const DURATION_PRESETS = [3, 6, 12, 18, 24] as const

export const COURSE_COLOR_THEMES = [
    {
        label: 'ICST Blue',
        value: 'text-[#2572AB] bg-[#EFF6FF]',
        swatch: 'bg-[#EFF6FF] border-[#2572AB]/30 text-[#2572AB]',
        badge: 'bg-[#F4F8FD] border-[#2572AB]/20 text-[#2572AB]'
    },
    {
        label: 'Emerald',
        value: 'text-emerald-700 bg-emerald-50',
        swatch: 'bg-emerald-50 border-emerald-300 text-emerald-700',
        badge: 'bg-emerald-50 border-emerald-200/80 text-emerald-700'
    },
    {
        label: 'Teal',
        value: 'text-teal-700 bg-teal-50',
        swatch: 'bg-teal-50 border-teal-300 text-teal-700',
        badge: 'bg-teal-50 border-teal-200/80 text-teal-700'
    },
    {
        label: 'Amber',
        value: 'text-amber-700 bg-amber-50',
        swatch: 'bg-amber-50 border-amber-300 text-amber-700',
        badge: 'bg-amber-50 border-amber-200/80 text-amber-700'
    },
    {
        label: 'Rose',
        value: 'text-rose-700 bg-rose-50',
        swatch: 'bg-rose-50 border-rose-300 text-rose-700',
        badge: 'bg-rose-50 border-rose-200/80 text-rose-700'
    },
    {
        label: 'Slate',
        value: 'text-slate-700 bg-slate-100',
        swatch: 'bg-slate-100 border-slate-300 text-slate-700',
        badge: 'bg-slate-100 border-slate-200 text-slate-700'
    }
] as const

export const COURSE_ICON_OPTIONS = [
    { id: 'bi-code-square', label: 'Code' },
    { id: 'bi-laptop', label: 'Laptop' },
    { id: 'bi-database', label: 'Database' },
    { id: 'bi-globe', label: 'Web' },
    { id: 'bi-palette', label: 'Design' },
    { id: 'bi-camera-video', label: 'Media' },
    { id: 'bi-robot', label: 'AI & Robotics' },
    { id: 'bi-shield-lock', label: 'Security' },
    { id: 'bi-graph-up', label: 'Analytics' },
    { id: 'bi-cpu', label: 'Hardware' },
    { id: 'bi-phone', label: 'Mobile' },
    { id: 'bi-cloud', label: 'Cloud' }
] as const

const TRANSITION_CURVE =
    'transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]'

export function resolveCourseBadgeClasses(rawColor?: string | null): string {
    const value = (rawColor || '').toLowerCase()
    if (value.includes('emerald') || value.includes('green')) {
        return COURSE_COLOR_THEMES[1].badge
    }
    if (value.includes('teal') || value.includes('cyan')) {
        return COURSE_COLOR_THEMES[2].badge
    }
    if (value.includes('amber') || value.includes('orange')) {
        return COURSE_COLOR_THEMES[3].badge
    }
    if (value.includes('rose') || value.includes('red')) {
        return COURSE_COLOR_THEMES[4].badge
    }
    if (value.includes('slate')) {
        return COURSE_COLOR_THEMES[5].badge
    }
    return COURSE_COLOR_THEMES[0].badge
}

export function createEmptyCourseValues(): CourseFormValues {
    return {
        course_name: '',
        short_code: '',
        category: 'Core Computer Courses',
        custom_category: '',
        duration_months: 6,
        description: '',
        fees: {
            admission: '',
            monthly: '',
            total: ''
        },
        tags: [],
        syllabus: [],
        icon: 'bi-code-square',
        color: COURSE_COLOR_THEMES[0].value
    }
}

export function parseDurationMonths(duration?: string | null, durationMonths?: number | null): number {
    if (typeof durationMonths === 'number' && durationMonths > 0) {
        return durationMonths
    }
    if (typeof duration === 'string') {
        const match = duration.match(/\d+/)
        if (match) {
            const parsed = parseInt(match[0], 10)
            if (parsed > 0) return parsed
        }
    }
    return 6
}

export function courseRowToFormValues(row: any): CourseFormValues {
    const rawCategory = typeof row?.category === 'string' ? row.category.trim() : ''
    const isKnownCategory = (COURSE_CATEGORIES as readonly string[]).includes(rawCategory)
    const months = parseDurationMonths(row?.duration, row?.duration_months)
    const rawFees = row?.fees && typeof row.fees === 'object' ? row.fees : null

    const normalizeFeeValue = (val: unknown) => {
        if (typeof val === 'number' && !Number.isNaN(val)) return String(val)
        if (typeof val === 'string' && val.trim() !== '') return val.trim()
        return ''
    }

    const matchedColor =
        COURSE_COLOR_THEMES.find((t) => t.value === row?.color)?.value ||
        (() => {
            const raw = (row?.color || '').toLowerCase()
            if (raw.includes('emerald')) return COURSE_COLOR_THEMES[1].value
            if (raw.includes('teal') || raw.includes('cyan')) return COURSE_COLOR_THEMES[2].value
            if (raw.includes('amber')) return COURSE_COLOR_THEMES[3].value
            if (raw.includes('rose') || raw.includes('red')) return COURSE_COLOR_THEMES[4].value
            if (raw.includes('slate')) return COURSE_COLOR_THEMES[5].value
            return COURSE_COLOR_THEMES[0].value
        })()

    // Normalize legacy PascalCase modal icon keys to canonical keys if needed
    const iconAliasMap: Record<string, string> = {
        Code: 'bi-code-square',
        Laptop: 'bi-laptop',
        Database: 'bi-database',
        Globe: 'bi-globe',
        Palette: 'bi-palette',
        Video: 'bi-camera-video',
        Bot: 'bi-robot',
        ShieldCheck: 'bi-shield-lock'
    }
    const rawIcon = typeof row?.icon === 'string' && row.icon.trim() ? row.icon.trim() : 'bi-code-square'

    return {
        course_name: row?.course_name || '',
        short_code: row?.short_code || '',
        category: !rawCategory ? 'Core Computer Courses' : isKnownCategory ? rawCategory : '__custom__',
        custom_category: !rawCategory || isKnownCategory ? '' : rawCategory,
        duration_months: months,
        description: row?.description || '',
        fees: {
            admission: normalizeFeeValue(rawFees?.admission),
            monthly: normalizeFeeValue(rawFees?.monthly),
            total: normalizeFeeValue(rawFees?.total)
        },
        tags: Array.isArray(row?.tags) ? row.tags.filter(Boolean) : [],
        syllabus: Array.isArray(row?.syllabus) ? row.syllabus.filter(Boolean) : [],
        icon: iconAliasMap[rawIcon] || rawIcon,
        color: matchedColor
    }
}

export function buildCourseDbPayload(values: CourseFormValues) {
    const resolvedCategory =
        values.category === '__custom__' ? values.custom_category.trim() : values.category.trim()

    if (!values.course_name.trim()) {
        throw new Error('Course title is required')
    }
    if (!resolvedCategory) {
        throw new Error('Course category is required')
    }

    const months = Math.max(1, Math.min(60, Math.round(Number(values.duration_months) || 6)))
    const durationText = months === 1 ? '1 Month' : `${months} Months`

    const toOptionalNumber = (raw: string): number | null => {
        const trimmed = raw.trim()
        if (!trimmed) return null
        const n = Number(trimmed)
        return Number.isFinite(n) && n >= 0 ? Math.round(n) : null
    }

    const admission = toOptionalNumber(values.fees.admission)
    const monthly = toOptionalNumber(values.fees.monthly)
    const total = toOptionalNumber(values.fees.total)

    const fees =
        admission !== null || monthly !== null || total !== null
            ? { admission, monthly, total }
            : null

    const cleanShortCode = values.short_code.trim().toUpperCase()

    return {
        course_name: values.course_name.trim(),
        short_code: cleanShortCode || null,
        category: resolvedCategory,
        duration: durationText,
        duration_months: months,
        description: values.description.trim(),
        fees,
        tags: values.tags.map((t) => t.trim()).filter(Boolean),
        syllabus: values.syllabus.map((s) => s.trim()).filter(Boolean),
        icon: values.icon.trim() || 'bi-code-square',
        color: values.color || COURSE_COLOR_THEMES[0].value
    }
}

interface CourseEditorFormProps {
    values: CourseFormValues
    onChange: (next: CourseFormValues) => void
    onSubmit: (e: React.FormEvent) => void
    onCancel?: () => void
    cancelHref?: string
    submitting: boolean
    submitLabel: string
    variant?: 'page' | 'modal'
    courseId?: string
    coursesBase?: string
}

export default function CourseEditorForm({
    values,
    onChange,
    onSubmit,
    onCancel,
    cancelHref,
    submitting,
    submitLabel,
    variant = 'page',
    courseId,
    coursesBase = '/admin/courses'
}: CourseEditorFormProps) {
    const [tagDraft, setTagDraft] = useState('')
    const [topicDraft, setTopicDraft] = useState('')

    const update = <K extends keyof CourseFormValues>(key: K, val: CourseFormValues[K]) => {
        onChange({ ...values, [key]: val })
    }

    const addTag = (raw: string) => {
        const clean = raw.trim()
        if (!clean || values.tags.includes(clean)) return
        update('tags', [...values.tags, clean])
        setTagDraft('')
    }

    const removeTag = (index: number) => {
        const next = [...values.tags]
        next.splice(index, 1)
        update('tags', next)
    }

    const addSyllabusTopic = () => {
        const clean = topicDraft.trim()
        if (!clean) return
        update('syllabus', [...values.syllabus, clean])
        setTopicDraft('')
    }

    const removeSyllabusTopic = (index: number) => {
        const next = [...values.syllabus]
        next.splice(index, 1)
        update('syllabus', next)
    }

    const handleCalculateTotalFee = () => {
        const admission = Number(values.fees.admission) || 0
        const monthly = Number(values.fees.monthly) || 0
        const months = Math.max(1, Number(values.duration_months) || 6)
        const computed = admission + monthly * months
        update('fees', {
            ...values.fees,
            total: String(computed)
        })
    }

    const resolvedCategoryLabel =
        values.category === '__custom__'
            ? values.custom_category.trim() || 'Custom category'
            : values.category

    const PreviewIcon = getIcon(values.icon)
    const previewBadgeClasses = resolveCourseBadgeClasses(values.color)
    const totalFeeNumber = Number(values.fees.total)
    const formattedTotalFee =
        values.fees.total.trim() && Number.isFinite(totalFeeNumber) && totalFeeNumber > 0
            ? `₹${totalFeeNumber.toLocaleString('en-IN')}`
            : 'Contact for price'

    const fieldsContent = (
        <div className="space-y-6">
            {/* Section 1: Core Details */}
            <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-slate-100">
                    <h2 className="text-base font-semibold text-[#0F172A]">Course details</h2>
                </div>

                <div className="p-5 sm:p-6 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                        <div className="sm:col-span-8">
                            <label
                                htmlFor="course-title-input"
                                className="block text-[13px] font-medium text-[#0F172A] mb-1.5"
                            >
                                Course title <span className="text-[#DC2626]">*</span>
                            </label>
                            <input
                                id="course-title-input"
                                type="text"
                                required
                                value={values.course_name}
                                onChange={(e) => update('course_name', e.target.value)}
                                placeholder="e.g. Diploma in Information Technology & AI"
                                className={`w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-[#FFFFFF] text-sm font-medium text-[#0F172A] placeholder:text-[#64748B]/70 focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                            />
                        </div>

                        <div className="sm:col-span-4">
                            <label
                                htmlFor="course-short-code"
                                className="block text-[13px] font-medium text-[#0F172A] mb-1.5"
                            >
                                Short code
                            </label>
                            <input
                                id="course-short-code"
                                type="text"
                                maxLength={10}
                                value={values.short_code}
                                onChange={(e) => update('short_code', e.target.value.toUpperCase())}
                                placeholder="e.g. DITA"
                                className={`w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-[#FFFFFF] text-sm font-semibold uppercase text-[#0F172A] placeholder:normal-case placeholder:font-normal placeholder:text-[#64748B]/70 focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label
                                htmlFor="course-category-select"
                                className="block text-[13px] font-medium text-[#0F172A] mb-1.5"
                            >
                                Category <span className="text-[#DC2626]">*</span>
                            </label>
                            <div className="relative">
                                <select
                                    id="course-category-select"
                                    required
                                    value={values.category}
                                    onChange={(e) => update('category', e.target.value)}
                                    className={`w-full h-11 pl-3.5 pr-9 appearance-none rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-[#FFFFFF] text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 cursor-pointer ${TRANSITION_CURVE}`}
                                >
                                    {COURSE_CATEGORIES.map((cat) => (
                                        <option key={cat} value={cat}>
                                            {cat}
                                        </option>
                                    ))}
                                    <option value="__custom__">Other (custom category)</option>
                                </select>
                                <ChevronDown
                                    size={15}
                                    strokeWidth={1.75}
                                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]"
                                />
                            </div>
                        </div>

                        <div>
                            <label
                                htmlFor="course-duration-months"
                                className="block text-[13px] font-medium text-[#0F172A] mb-1.5"
                            >
                                Duration (months) <span className="text-[#DC2626]">*</span>
                            </label>
                            <div className="flex items-center gap-2">
                                <div className="flex flex-wrap gap-1.5 flex-1">
                                    {DURATION_PRESETS.map((months) => {
                                        const active = values.duration_months === months
                                        return (
                                            <button
                                                key={months}
                                                type="button"
                                                onClick={() => update('duration_months', months)}
                                                className={`h-11 px-2.5 rounded-xl border text-xs font-medium tabular-nums cursor-pointer ${
                                                    active
                                                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                                                        : 'bg-[#F8FAFC] text-[#475569] border-slate-200 hover:border-slate-300 hover:text-[#0F172A]'
                                                } ${TRANSITION_CURVE}`}
                                            >
                                                {months}m
                                            </button>
                                        )
                                    })}
                                </div>

                                <div className="w-20 shrink-0">
                                    <input
                                        id="course-duration-months"
                                        type="number"
                                        min={1}
                                        max={60}
                                        required
                                        aria-label="Duration in months"
                                        value={values.duration_months}
                                        onChange={(e) =>
                                            update(
                                                'duration_months',
                                                Math.max(1, Math.min(60, parseInt(e.target.value, 10) || 1))
                                            )
                                        }
                                        className={`w-full h-11 px-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-[#FFFFFF] text-sm font-medium text-[#0F172A] tabular-nums text-center focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {values.category === '__custom__' && (
                        <div>
                            <label
                                htmlFor="course-custom-category"
                                className="block text-[13px] font-medium text-[#0F172A] mb-1.5"
                            >
                                Custom category name <span className="text-[#DC2626]">*</span>
                            </label>
                            <input
                                id="course-custom-category"
                                type="text"
                                required
                                value={values.custom_category}
                                onChange={(e) => update('custom_category', e.target.value)}
                                placeholder="e.g. Robotics & IoT"
                                className={`w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-[#FFFFFF] text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                            />
                        </div>
                    )}

                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <label
                                htmlFor="course-description-input"
                                className="block text-[13px] font-medium text-[#0F172A]"
                            >
                                Description <span className="text-[#DC2626]">*</span>
                            </label>
                            <span className="text-xs text-[#64748B] tabular-nums">
                                {values.description.length} chars
                            </span>
                        </div>
                        <textarea
                            id="course-description-input"
                            rows={3}
                            required
                            value={values.description}
                            onChange={(e) => update('description', e.target.value)}
                            placeholder="Summarize what students will learn, lab work, and career outcomes"
                            className={`w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-[#FFFFFF] text-sm text-[#0F172A] placeholder:text-[#64748B]/70 focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                        />
                    </div>
                </div>
            </div>

            {/* Section 2: Fee Structure */}
            <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 className="text-base font-semibold text-[#0F172A]">Fee structure</h2>
                        <p className="text-xs text-[#64748B] mt-0.5">
                            Leave blank if fee depends on student scholarship or custom plan
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={handleCalculateTotalFee}
                        className={`h-8 px-3 rounded-lg border border-slate-200 bg-[#F8FAFC] hover:bg-[#F4F8FD] hover:border-[#2572AB]/40 text-xs font-medium text-[#0F172A] hover:text-[#1E5E91] inline-flex items-center gap-1.5 cursor-pointer ${TRANSITION_CURVE}`}
                    >
                        <Calculator size={14} strokeWidth={1.75} />
                        <span>Calculate total</span>
                    </button>
                </div>

                <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                        <label
                            htmlFor="fee-admission"
                            className="block text-[13px] font-medium text-[#0F172A] mb-1.5"
                        >
                            Admission fee (₹)
                        </label>
                        <input
                            id="fee-admission"
                            type="number"
                            min={0}
                            value={values.fees.admission}
                            onChange={(e) =>
                                update('fees', { ...values.fees, admission: e.target.value })
                            }
                            placeholder="1200"
                            className={`w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-[#FFFFFF] text-sm font-medium text-[#0F172A] tabular-nums placeholder:text-[#64748B]/70 focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="fee-monthly"
                            className="block text-[13px] font-medium text-[#0F172A] mb-1.5"
                        >
                            Monthly fee (₹)
                        </label>
                        <input
                            id="fee-monthly"
                            type="number"
                            min={0}
                            value={values.fees.monthly}
                            onChange={(e) =>
                                update('fees', { ...values.fees, monthly: e.target.value })
                            }
                            placeholder="800"
                            className={`w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-[#FFFFFF] text-sm font-medium text-[#0F172A] tabular-nums placeholder:text-[#64748B]/70 focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="fee-total"
                            className="block text-[13px] font-medium text-[#0F172A] mb-1.5"
                        >
                            Total course fee (₹)
                        </label>
                        <input
                            id="fee-total"
                            type="number"
                            min={0}
                            value={values.fees.total}
                            onChange={(e) =>
                                update('fees', { ...values.fees, total: e.target.value })
                            }
                            placeholder="6000"
                            className={`w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-[#FFFFFF] text-sm font-medium text-[#0F172A] tabular-nums placeholder:text-[#64748B]/70 focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                        />
                    </div>
                </div>
            </div>

            {/* Section 3: Syllabus Highlights & Tags */}
            <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-slate-100">
                    <h2 className="text-base font-semibold text-[#0F172A]">Syllabus highlights & tags</h2>
                </div>

                <div className="p-5 sm:p-6 space-y-5">
                    {/* Quick Syllabus Topics */}
                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <label
                                htmlFor="course-syllabus-input"
                                className="block text-[13px] font-medium text-[#0F172A]"
                            >
                                Syllabus topics
                            </label>
                            <span className="text-xs text-[#64748B] tabular-nums">
                                {values.syllabus.length} items
                            </span>
                        </div>

                        <div className="flex gap-2 mb-2.5">
                            <input
                                id="course-syllabus-input"
                                type="text"
                                value={topicDraft}
                                onChange={(e) => setTopicDraft(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault()
                                        addSyllabusTopic()
                                    }
                                }}
                                placeholder="Add a topic and press Enter (e.g. Arrays & Pointers)"
                                className={`flex-1 h-10 px-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-[#FFFFFF] text-sm text-[#0F172A] placeholder:text-[#64748B]/70 focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/15 ${TRANSITION_CURVE}`}
                            />
                            <button
                                type="button"
                                onClick={addSyllabusTopic}
                                disabled={!topicDraft.trim()}
                                className={`h-10 px-3.5 rounded-xl border border-slate-200 bg-[#FFFFFF] hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed ${TRANSITION_CURVE}`}
                            >
                                <Plus size={14} strokeWidth={1.75} />
                                <span>Add</span>
                            </button>
                        </div>

                        {values.syllabus.length > 0 && (
                            <ul className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                                {values.syllabus.map((topic, index) => (
                                    <li
                                        key={`${topic}-${index}`}
                                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200/80 text-sm text-[#0F172A]"
                                    >
                                        <span className="truncate">
                                            <span className="text-xs text-[#64748B] tabular-nums mr-2">
                                                {String(index + 1).padStart(2, '0')}
                                            </span>
                                            {topic}
                                        </span>
                                        <button
                                            type="button"
                                            aria-label={`Remove topic ${topic}`}
                                            onClick={() => removeSyllabusTopic(index)}
                                            className="text-[#64748B] hover:text-[#DC2626] p-1 cursor-pointer shrink-0"
                                        >
                                            <X size={14} strokeWidth={1.75} />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    {/* Tags */}
                    <div>
                        <label
                            htmlFor="course-tags-input"
                            className="block text-[13px] font-medium text-[#0F172A] mb-1.5"
                        >
                            Search tags{' '}
                            <span className="text-xs font-normal text-[#64748B]">
                                (press Enter or comma to add)
                            </span>
                        </label>
                        <div className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] focus-within:bg-[#FFFFFF] focus-within:border-[#2572AB] focus-within:ring-2 focus-within:ring-[#2572AB]/15 min-h-[44px] flex flex-wrap gap-1.5 items-center">
                            {values.tags.map((tag, index) => (
                                <span
                                    key={`${tag}-${index}`}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#F4F8FD] border border-[#2572AB]/20 text-[#1E5E91] rounded-lg text-xs font-medium"
                                >
                                    <span>{tag}</span>
                                    <button
                                        type="button"
                                        aria-label={`Remove tag ${tag}`}
                                        onClick={() => removeTag(index)}
                                        className="text-[#2572AB] hover:text-[#DC2626] cursor-pointer"
                                    >
                                        <X size={12} strokeWidth={2} />
                                    </button>
                                </span>
                            ))}
                            <input
                                id="course-tags-input"
                                type="text"
                                value={tagDraft}
                                onChange={(e) => setTagDraft(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ',') {
                                        e.preventDefault()
                                        addTag(tagDraft)
                                    } else if (e.key === 'Backspace' && !tagDraft && values.tags.length > 0) {
                                        removeTag(values.tags.length - 1)
                                    }
                                }}
                                onBlur={() => {
                                    if (tagDraft.trim()) addTag(tagDraft)
                                }}
                                placeholder={values.tags.length ? '' : 'e.g. Python, Bongaon, Certification'}
                                className="flex-1 min-w-[140px] bg-transparent outline-none text-sm text-[#0F172A] placeholder:text-[#64748B]/70 py-1"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Section 4: Appearance */}
            <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-slate-100">
                    <h2 className="text-base font-semibold text-[#0F172A]">Icon & color</h2>
                </div>

                <div className="p-5 sm:p-6 space-y-5">
                    <div>
                        <span className="block text-[13px] font-medium text-[#0F172A] mb-2.5">
                            Badge theme
                        </span>
                        <div className="flex flex-wrap gap-2.5">
                            {COURSE_COLOR_THEMES.map((theme) => {
                                const selected = values.color === theme.value
                                return (
                                    <button
                                        key={theme.label}
                                        type="button"
                                        onClick={() => update('color', theme.value)}
                                        className={`h-9 px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-2 cursor-pointer ${
                                            selected
                                                ? 'border-[#0F172A] bg-[#FFFFFF] text-[#0F172A] ring-2 ring-[#2572AB]/20'
                                                : 'border-slate-200 bg-[#F8FAFC] text-[#475569] hover:border-slate-300'
                                        } ${TRANSITION_CURVE}`}
                                    >
                                        <span className={`w-3.5 h-3.5 rounded border ${theme.swatch}`} />
                                        <span>{theme.label}</span>
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    <div>
                        <span className="block text-[13px] font-medium text-[#0F172A] mb-2.5">
                            Course icon
                        </span>
                        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                            {COURSE_ICON_OPTIONS.map((item) => {
                                const IconComp = getIcon(item.id)
                                const active = values.icon === item.id
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => update('icon', item.id)}
                                        title={item.label}
                                        aria-label={item.label}
                                        className={`h-11 rounded-xl border flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                                            active
                                                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                                                : 'bg-[#F8FAFC] border-slate-200 text-[#475569] hover:bg-[#FFFFFF] hover:border-slate-300 hover:text-[#0F172A]'
                                        } ${TRANSITION_CURVE}`}
                                    >
                                        <IconComp size={18} strokeWidth={1.75} />
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )

    if (variant === 'modal') {
        return (
            <form onSubmit={onSubmit} className="flex flex-col min-h-0 flex-1">
                <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5 bg-[#F8FAFC]">
                    {fieldsContent}
                </div>

                <div className="shrink-0 px-5 sm:px-6 py-4 bg-[#FFFFFF] border-t border-slate-200/90 flex items-center justify-end gap-2.5">
                    {onCancel && (
                        <button
                            type="button"
                            onClick={onCancel}
                            disabled={submitting}
                            className={`h-10 px-4 rounded-xl border border-slate-200 bg-[#FFFFFF] hover:bg-[#F8FAFC] text-sm font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer disabled:opacity-50 ${TRANSITION_CURVE}`}
                        >
                            Cancel
                        </button>
                    )}
                    <button
                        type="submit"
                        disabled={submitting}
                        className={`h-10 px-5 rounded-xl bg-[#0F172A] hover:bg-[#2572AB] active:scale-[0.985] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.08)] ${TRANSITION_CURVE}`}
                    >
                        {submitting && <Loader2 size={16} strokeWidth={1.75} className="animate-spin" />}
                        <span>{submitting ? 'Saving' : submitLabel}</span>
                    </button>
                </div>
            </form>
        )
    }

    return (
        <form onSubmit={onSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8">{fieldsContent}</div>

            {/* Right Sticky Sidebar: Live Catalog Preview & Quick Actions */}
            <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-6">
                <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-100">
                        <h2 className="text-base font-semibold text-[#0F172A]">Catalog preview</h2>
                    </div>

                    <div className="p-5 space-y-4">
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                                <div
                                    className={`w-10 h-10 shrink-0 rounded-xl border flex items-center justify-center ${previewBadgeClasses}`}
                                >
                                    <PreviewIcon size={20} strokeWidth={1.75} />
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                                    {values.short_code.trim() && (
                                        <span className="px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-slate-200 text-xs font-medium text-[#0F172A]">
                                            {values.short_code.trim().toUpperCase()}
                                        </span>
                                    )}
                                    <span className="px-2 py-0.5 rounded-md bg-[#F4F8FD] border border-[#2572AB]/15 text-xs font-medium text-[#1E5E91] truncate max-w-[160px]">
                                        {resolvedCategoryLabel}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-base font-semibold text-[#0F172A] leading-snug">
                                {values.course_name.trim() || 'Untitled course'}
                            </h3>
                            <p className="mt-1.5 text-sm text-[#475569] leading-relaxed line-clamp-3">
                                {values.description.trim() || 'Add a course summary to display here'}
                            </p>
                        </div>

                        <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
                            <div>
                                <span className="text-[#64748B] block">Duration</span>
                                <span className="font-semibold text-[#0F172A] tabular-nums mt-0.5 block">
                                    {values.duration_months} {values.duration_months === 1 ? 'Month' : 'Months'}
                                </span>
                            </div>
                            <div>
                                <span className="text-[#64748B] block">Total fee</span>
                                <span className="font-semibold text-[#0F172A] tabular-nums mt-0.5 block">
                                    {formattedTotalFee}
                                </span>
                            </div>
                        </div>

                        {values.tags.length > 0 && (
                            <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
                                {values.tags.slice(0, 4).map((tag, i) => (
                                    <span
                                        key={`${tag}-${i}`}
                                        className="px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-slate-200 text-xs text-[#475569]"
                                    >
                                        {tag}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {courseId && (
                    <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-100">
                            <h2 className="text-base font-semibold text-[#0F172A]">Course tools</h2>
                        </div>
                        <div className="p-3 space-y-1.5">
                            <Link
                                to={`${coursesBase}/${courseId}/classes`}
                                className={`w-full p-2.5 rounded-xl hover:bg-[#F8FAFC] text-sm font-medium text-[#0F172A] flex items-center gap-2.5 no-underline ${TRANSITION_CURVE}`}
                            >
                                <Users size={16} strokeWidth={1.75} className="text-[#2572AB]" />
                                <span>Manage batches</span>
                            </Link>
                            <Link
                                to={`${coursesBase}/${courseId}/structure`}
                                className={`w-full p-2.5 rounded-xl hover:bg-[#F8FAFC] text-sm font-medium text-[#0F172A] flex items-center gap-2.5 no-underline ${TRANSITION_CURVE}`}
                            >
                                <Layers size={16} strokeWidth={1.75} className="text-[#475569]" />
                                <span>Manage syllabus modules</span>
                            </Link>
                        </div>
                    </div>
                )}

                <div className="bg-[#FFFFFF] rounded-2xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 flex flex-col gap-2.5">
                    <button
                        type="submit"
                        disabled={submitting}
                        className={`w-full h-11 px-4 rounded-xl bg-[#0F172A] hover:bg-[#2572AB] active:scale-[0.985] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.08)] ${TRANSITION_CURVE}`}
                    >
                        {submitting ? (
                            <Loader2 size={16} strokeWidth={1.75} className="animate-spin" />
                        ) : (
                            <Check size={16} strokeWidth={2} />
                        )}
                        <span>{submitting ? 'Saving' : submitLabel}</span>
                    </button>

                    {cancelHref && (
                        <Link
                            to={cancelHref}
                            className={`w-full h-10 px-4 rounded-xl border border-slate-200 bg-[#FFFFFF] hover:bg-[#F8FAFC] text-sm font-medium text-[#475569] hover:text-[#0F172A] inline-flex items-center justify-center no-underline ${TRANSITION_CURVE}`}
                        >
                            Cancel
                        </Link>
                    )}
                </div>
            </div>
        </form>
    )
}
