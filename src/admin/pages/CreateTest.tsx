import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { IconArrowLeft as ArrowLeft, IconDeviceFloppy as Save, IconLayout as Layout, IconClock as Clock, IconWorld as Globe, IconLock as Lock } from '@tabler/icons-react'
import QuestionEditor from '../../components/admin/QuestionEditor'
import type { Test, TestQuestion } from '../../types'
import { useToast } from '../../contexts/ToastContext'
import CourseSearchSelect from '../../components/admin/CourseSearchSelect'

export default function CreateTest() {
    const navigate = useNavigate()
    const { showToast } = useToast()
    const { id } = useParams() // Get ID for edit mode
    const isEditMode = !!id

    const [loading, setLoading] = useState(false)
    const [courses, setCourses] = useState<any[]>([])

    // Core Test Settings
    const [testData, setTestData] = useState<Partial<Test>>({
        title: '',
        description: '',
        duration_minutes: 30,
        difficulty: 'medium',
        access_type: 'private',
        is_active: true
    })

    const [questions, setQuestions] = useState<TestQuestion[]>([])

    // Fetch Courses for Dropdown
    useEffect(() => {
        const fetchCourses = async () => {
            const { data } = await supabase.from('courses').select('id, course_name')
            if (data) setCourses(data)
        }
        fetchCourses()
    }, [])

    // Fetch Test Data if Edit Mode
    useEffect(() => {
        if (!isEditMode) return

        const fetchTest = async () => {
            setLoading(true)
            try {
                // 1. Fetch Test Details
                const { data: test, error: tError } = await supabase
                    .from('tests')
                    .select('*')
                    .eq('id', id)
                    .single()

                if (tError) throw tError
                setTestData(test)

                // 2. Fetch Questions (Ordered)
                const { data: qs, error: qError } = await supabase
                    .from('questions')
                    .select('*, options(*)')
                    .eq('test_id', id)
                    .order('order_index', { ascending: true })

                if (qError) throw qError

                // 3. Format properly and sort options
                if (qs) {
                    const formattedQuestions: TestQuestion[] = qs.map(q => ({
                        ...q,
                        // Sort options by order_index
                        options: q.options?.sort((a: any, b: any) => a.order_index - b.order_index) || []
                    }))
                    setQuestions(formattedQuestions)
                }

            } catch (error) {
                console.error('Error fetching test:', error)
                showToast('Failed to load test details', 'error')
                navigate('/admin/tests')
            } finally {
                setLoading(false)
            }
        }

        fetchTest()
    }, [id, isEditMode, navigate])

    const handleSave = async () => {
        if (!testData.title) {
            showToast('Please enter a test title', 'warning')
            return
        }
        if (!testData.course_id) {
            showToast('Please select a related course', 'warning')
            return
        }
        if (questions.length === 0) {
            showToast('Please add at least one question', 'warning')
            return
        }

        // Validate Questions
        for (const q of questions) {
            if (!q.text) {
                showToast('All questions must have text', 'warning')
                return
            }
            if (q.options.some(o => !o.text)) {
                showToast('All options must have text', 'warning')
                return
            }
            if (!q.options.some(o => o.is_correct)) {
                showToast('Each question must have one correct answer', 'warning')
                return
            }
        }

        setLoading(true)
        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('Not authenticated')

            let testId = id

            if (isEditMode) {
                // UPDATE Existing Test
                const { error: updateError } = await supabase
                    .from('tests')
                    .update({
                        title: testData.title,
                        description: testData.description,
                        course_id: testData.course_id,
                        course_name: testData.course_name,
                        duration_minutes: testData.duration_minutes,
                        difficulty: testData.difficulty,
                        access_type: testData.access_type,
                        is_active: testData.is_active
                    })
                    .eq('id', id)

                if (updateError) throw updateError

                // Delete existing questions (Cascade will delete options)
                // This is the simplest way to handle full re-ordering/edits
                const { error: deleteError } = await supabase
                    .from('questions')
                    .delete()
                    .eq('test_id', id)

                if (deleteError) throw deleteError

            } else {
                // CREATE New Test
                const { data: test, error: insertError } = await supabase
                    .from('tests')
                    .insert({
                        ...testData,
                        created_by: user.id
                    })
                    .select()
                    .single()

                if (insertError) throw insertError
                testId = test.id
            }

            // 2. Insert Questions (New or Re-insert for Edit)
            if (!testId) throw new Error('Test ID missing')

            const questionsToInsert = questions.map((q, idx) => ({
                test_id: testId,
                text: q.text,
                type: q.type,
                order_index: idx + 1,
                marks: q.marks
            }))

            const { data: insertedQuestions, error: qError } = await supabase
                .from('questions')
                .insert(questionsToInsert)
                .select()

            if (qError) throw qError

            // 3. Insert Options
            const optionsToInsert = []
            // Sort inserted questions to match the original array order logic
            const sortedInsertedQuestions = insertedQuestions.sort((a, b) => a.order_index - b.order_index)

            for (let i = 0; i < questions.length; i++) {
                const qId = sortedInsertedQuestions[i].id
                const originalOptions = questions[i].options

                optionsToInsert.push(...originalOptions.map((opt, optIdx) => ({
                    question_id: qId,
                    text: opt.text,
                    is_correct: opt.is_correct,
                    order_index: optIdx + 1
                })))
            }

            const { error: oError } = await supabase
                .from('options')
                .insert(optionsToInsert)

            if (oError) throw oError

            showToast(isEditMode ? 'Test updated successfully!' : 'Test created successfully!', 'success')
            navigate('/admin/tests')

        } catch (error: any) {
            console.error('Error saving test:', error)
            showToast('Failed to save test: ' + error.message, 'error')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-[#F8FAFC] pb-20">
            {/* Header */}
            <div className="bg-[#FFFFFF] border-b border-slate-200/90 sticky top-0 z-10">
                <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button onClick={() => navigate('/admin/tests')} className="p-2 hover:bg-[#F8FAFC] rounded-full text-[#475569] hover:text-[#0F172A] transition-colors cursor-pointer">
                            <ArrowLeft size={20} />
                        </button>
                        <h1 className="text-xl font-semibold text-[#0F172A] tracking-tight">
                            {isEditMode ? 'Edit Test' : 'Create New Test'}
                        </h1>
                    </div>
                    <button
                        onClick={handleSave}
                        disabled={loading}
                        className="px-6 py-2 bg-[#0F172A] text-white text-sm font-semibold rounded-full hover:bg-[#2572AB] transition-colors flex items-center gap-2 disabled:opacity-70 cursor-pointer"
                    >
                        {loading ? 'Saving...' : <><Save size={18} /> {isEditMode ? 'Update' : 'Publish'} Test</>}
                    </button>
                </div>
            </div>

            <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">

                {/* 1. Test Details Card */}
                <div className="bg-[#FFFFFF] rounded-2xl shadow-sm border border-slate-200/90 p-6 md:p-8">
                    <h2 className="text-lg font-semibold text-[#0F172A] mb-6 flex items-center gap-2">
                        <Layout className="text-[#2572AB]" size={20} /> Test Details
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2 md:col-span-2">
                            <label className="text-sm font-semibold text-[#0F172A]">Test Title</label>
                            <input
                                type="text"
                                value={testData.title}
                                onChange={e => setTestData({ ...testData, title: e.target.value })}
                                placeholder="e.g. React.js Fundamentals - Level 1"
                                className="w-full px-4 py-3 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] placeholder-slate-400 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-colors font-semibold text-lg"
                            />
                        </div>

                        <div className="space-y-2 md:col-span-2">
                            <label className="text-sm font-semibold text-[#0F172A]">Description</label>
                            <textarea
                                value={testData.description || ''}
                                onChange={e => setTestData({ ...testData, description: e.target.value })}
                                rows={3}
                                placeholder="Brief description of what this test covers..."
                                className="w-full px-4 py-3 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] placeholder-slate-400 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none transition-colors resize-none"
                            />
                        </div>

                        <CourseSearchSelect
                            courses={courses}
                            value={testData.course_id || ''}
                            onChange={(id, course) => {
                                setTestData({
                                    ...testData,
                                    course_id: id,
                                    course_name: course?.course_name || ''
                                })
                            }}
                            label="Related Course"
                            placeholder="Select a Course (Required)"
                            required
                        />

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
                                <Clock size={16} /> Duration (Minutes)
                            </label>
                            <input
                                type="number"
                                value={testData.duration_minutes}
                                onChange={e => setTestData({ ...testData, duration_minutes: parseInt(e.target.value) || 0 })}
                                className="w-full px-4 py-3 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] outline-none transition-colors focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 tabular-nums"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-[#0F172A]">Difficulty</label>
                            <div className="flex bg-[#F8FAFC] border border-slate-200/90 p-1 rounded-xl">
                                {['easy', 'medium', 'hard'].map((level) => (
                                    <button
                                        key={level}
                                        onClick={() => setTestData({ ...testData, difficulty: level as any })}
                                        className={`flex-1 py-2 rounded-lg text-sm font-medium capitalize transition-colors cursor-pointer ${testData.difficulty === level
                                            ? 'bg-[#FFFFFF] text-[#2572AB] border border-[#BFDBFE]/90 shadow-sm'
                                            : 'text-[#475569] hover:text-[#0F172A]'
                                            }`}
                                    >
                                        {level}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-[#0F172A]">Access Type</label>
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    onClick={() => setTestData({ ...testData, access_type: 'private' })}
                                    className={`p-3 rounded-xl border flex items-center gap-3 transition-colors cursor-pointer ${testData.access_type === 'private'
                                        ? 'border-[#2572AB] bg-[#EFF6FF] text-[#2572AB]'
                                        : 'border-slate-200/90 hover:border-[#2572AB]/50 text-[#475569] bg-[#FFFFFF]'
                                        }`}
                                >
                                    <Lock size={20} />
                                    <div className="text-left leading-tight">
                                        <div className="font-semibold">Private</div>
                                        <div className="text-xs opacity-75">Students Only</div>
                                    </div>
                                </button>
                                <button
                                    onClick={() => setTestData({ ...testData, access_type: 'public' })}
                                    className={`p-3 rounded-xl border flex items-center gap-3 transition-colors cursor-pointer ${testData.access_type === 'public'
                                        ? 'border-[#2572AB] bg-[#EFF6FF] text-[#2572AB]'
                                        : 'border-slate-200/90 hover:border-[#2572AB]/50 text-[#475569] bg-[#FFFFFF]'
                                        }`}
                                >
                                    <Globe size={20} />
                                    <div className="text-left leading-tight">
                                        <div className="font-semibold">Public</div>
                                        <div className="text-xs opacity-75">Everyone</div>
                                    </div>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. Question Editor */}
                <div>
                    <h2 className="text-lg font-semibold text-[#0F172A] mb-6 flex items-center gap-2 px-1">
                        <span className="bg-[#2572AB] text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold">Q</span>
                        Test Questions ({questions.length})
                    </h2>
                    <QuestionEditor
                        questions={questions}
                        onChange={setQuestions}
                    />
                </div>

            </div>
        </div>
    )
}
