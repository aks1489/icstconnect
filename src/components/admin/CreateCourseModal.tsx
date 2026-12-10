import { useState, useEffect } from 'react'
import { IconX as X } from '@tabler/icons-react'
import { supabase } from '../../lib/supabase'
import { useToast } from '../../contexts/ToastContext'
import { refreshSitemapAfterCourseChange } from '../../services/sitemapService'
import CourseEditorForm, {
    type CourseFormValues,
    createEmptyCourseValues,
    buildCourseDbPayload
} from './CourseEditorForm'

interface CreateCourseModalProps {
    isOpen: boolean
    onClose: () => void
    onSuccess: () => void
}

export default function CreateCourseModal({ isOpen, onClose, onSuccess }: CreateCourseModalProps) {
    const { showToast } = useToast()
    const [loading, setLoading] = useState(false)
    const [values, setValues] = useState<CourseFormValues>(() => createEmptyCourseValues())

    useEffect(() => {
        if (!isOpen) return

        const originalOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !loading) {
                onClose()
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        return () => {
            document.body.style.overflow = originalOverflow
            window.removeEventListener('keydown', handleKeyDown)
        }
    }, [isOpen, loading, onClose])

    if (!isOpen) return null

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const payload = buildCourseDbPayload(values)
            const { error } = await supabase.from('courses').insert(payload)

            if (error) throw error

            setValues(createEmptyCourseValues())
            showToast('Course created', 'success')
            void refreshSitemapAfterCourseChange()
            onSuccess()
            onClose()
        } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : 'Failed to save course'
            console.error('Error saving course:', error)
            showToast(msg, 'error')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-course-modal-title"
        >
            <div
                className="absolute inset-0 bg-[#0F172A]/45 backdrop-blur-xs"
                onClick={() => {
                    if (!loading) onClose()
                }}
            />

            <div className="relative w-full max-w-3xl h-[min(780px,calc(100dvh-24px))] bg-[#FFFFFF] border border-slate-200/90 rounded-2xl shadow-[0_24px_54px_-16px_rgba(15,23,42,0.22)] flex flex-col overflow-hidden">
                <div className="shrink-0 px-5 sm:px-6 py-4 border-b border-slate-200/90 flex items-center justify-between bg-[#FFFFFF]">
                    <div>
                        <h2
                            id="create-course-modal-title"
                            className="text-lg font-semibold text-[#0F172A] tracking-[-0.015em]"
                        >
                            Create course
                        </h2>
                        <p className="text-xs text-[#64748B] mt-0.5">
                            Add catalog metadata, fees, syllabus highlights, and badge theme
                        </p>
                    </div>
                    <button
                        type="button"
                        aria-label="Close create course dialog"
                        disabled={loading}
                        onClick={onClose}
                        className="w-8 h-8 rounded-lg bg-[#F8FAFC] border border-slate-200 text-[#64748B] flex items-center justify-center hover:bg-slate-100 hover:text-[#0F172A] transition-colors cursor-pointer disabled:opacity-50"
                    >
                        <X size={16} strokeWidth={1.75} />
                    </button>
                </div>

                <CourseEditorForm
                    values={values}
                    onChange={setValues}
                    onSubmit={handleSubmit}
                    onCancel={onClose}
                    submitting={loading}
                    submitLabel="Create course"
                    variant="modal"
                />
            </div>
        </div>
    )
}
