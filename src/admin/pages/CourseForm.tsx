import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { IconArrowLeft as ArrowLeft } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { supabase } from '../../lib/supabase'
import { isAdminSubdomain } from '../../utils/subdomain'
import { useToast } from '../../contexts/ToastContext'
import { refreshSitemapAfterCourseChange } from '../../services/sitemapService'
import CourseEditorForm, {
    type CourseFormValues,
    createEmptyCourseValues,
    courseRowToFormValues,
    buildCourseDbPayload
} from '../../components/admin/CourseEditorForm'

export default function CourseForm() {
    const { id } = useParams()
    const navigate = useNavigate()
    const { showToast } = useToast()
    const coursesBase = isAdminSubdomain() ? '/courses' : '/admin/courses'
    const isEditing = Boolean(id)

    const [loading, setLoading] = useState(false)
    const [fetching, setFetching] = useState(isEditing)
    const [values, setValues] = useState<CourseFormValues>(() => createEmptyCourseValues())

    useEffect(() => {
        if (isEditing && id) {
            fetchCourse(id)
        }
    }, [id, isEditing])

    const fetchCourse = async (courseId: string) => {
        setFetching(true)
        try {
            const { data, error } = await supabase
                .from('courses')
                .select('*')
                .eq('id', courseId)
                .single()

            if (error) throw error
            if (data) {
                setValues(courseRowToFormValues(data))
            }
        } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : 'Failed to load course details'
            console.error('Error fetching course:', error)
            showToast(msg, 'error')
            navigate(coursesBase)
        } finally {
            setFetching(false)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const payload = buildCourseDbPayload(values)

            if (isEditing && id) {
                const { data: updatedRows, error } = await supabase
                    .from('courses')
                    .update(payload)
                    .eq('id', id)
                    .select('id')

                if (error) throw error
                if (!updatedRows || updatedRows.length === 0) {
                    throw new Error(
                        'Update affected 0 rows. Run database/fix_courses_super_admin_rls.sql in Supabase SQL Editor to grant super_admin update permissions.'
                    )
                }
            } else {
                const { error } = await supabase
                    .from('courses')
                    .insert(payload)

                if (error) throw error
            }

            showToast(isEditing ? 'Course updated' : 'Course created', 'success')
            void refreshSitemapAfterCourseChange()
            navigate(coursesBase)
        } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : 'Failed to save course'
            console.error('Error saving course:', error)
            showToast(msg, 'error')
        } finally {
            setLoading(false)
        }
    }

    if (fetching) {
        return (
            <div className="max-w-6xl mx-auto p-12 flex flex-col items-center justify-center gap-3 bg-[#FFFFFF] border border-slate-200/90 rounded-2xl">
                <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
                <p className="text-sm font-medium text-[#475569]">Loading course</p>
            </div>
        )
    }

    return (
        <div className="max-w-6xl mx-auto pb-12 space-y-6">
            <div>
                <Link
                    to={coursesBase}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#0F172A] mb-3 transition-colors no-underline"
                >
                    <ArrowLeft size={16} strokeWidth={1.75} />
                    <span>Back to Courses</span>
                </Link>
                <h1 className="text-2xl font-semibold text-[#0F172A] tracking-[-0.02em]">
                    {isEditing ? 'Edit course' : 'Create course'}
                </h1>
                <p className="text-sm text-[#475569] mt-1">
                    {isEditing
                        ? 'Update course information, fee structure, syllabus topics, and catalog styling'
                        : 'Configure required catalog details, fee structure, and visual badge for the new course'}
                </p>
            </div>

            <CourseEditorForm
                values={values}
                onChange={setValues}
                onSubmit={handleSubmit}
                cancelHref={coursesBase}
                submitting={loading}
                submitLabel={isEditing ? 'Save changes' : 'Create course'}
                variant="page"
                courseId={id}
                coursesBase={coursesBase}
            />
        </div>
    )
}
