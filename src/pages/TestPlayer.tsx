import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { IconClock as Clock, IconArrowLeft as ArrowLeft, IconArrowRight as ArrowRight } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import SEOHead from '../components/common/SEOHead'
import { useToast } from '../contexts/ToastContext'
import type { Test, TestQuestion } from '../types'

const TestPlayer = () => {
    const { testId } = useParams()
    const navigate = useNavigate()
    const location = useLocation()
    const { showToast } = useToast()
    const isStudentPortal = location.pathname.includes('/student')
    const backPath = isStudentPortal ? '/student/tests' : '/online-test'

    const [loading, setLoading] = useState(true)
    const [test, setTest] = useState<Test | null>(null)
    const [questions, setQuestions] = useState<TestQuestion[]>([])

    // Test State
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
    const [selectedAnswers, setSelectedAnswers] = useState<{ [key: string]: number }>({})

    // Result State
    const [isSubmitted, setIsSubmitted] = useState(false)
    const [score, setScore] = useState(0)

    // Timer State
    const [timeLeft, setTimeLeft] = useState(0)

    useEffect(() => {
        if (test && !isSubmitted && timeLeft > 0) {
            const timer = setInterval(() => {
                setTimeLeft((prev) => {
                    if (prev <= 1) {
                        clearInterval(timer)
                        handleSubmit()
                        return 0
                    }
                    return prev - 1
                })
            }, 1000)
            return () => clearInterval(timer)
        }
    }, [test, isSubmitted, timeLeft])

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60)
        const secs = seconds % 60
        return `${mins}:${secs.toString().padStart(2, '0')}`
    }

    useEffect(() => {
        fetchTestDetails()
    }, [testId])

    const fetchTestDetails = async () => {
        if (!testId) return

        try {
            setLoading(true)
            const { data: { user } } = await supabase.auth.getUser()

            // 1. Fetch Test Metadata
            const { data: testData, error: tError } = await supabase
                .from('tests')
                .select('*')
                .eq('id', testId)
                .single()

            if (tError || !testData) throw new Error('Test not found')

            // 2. Access Control Check
            if (testData.access_type === 'private') {
                if (!user) {
                    showToast('You must be logged in to access this private test.', 'warning')
                    return navigate('/login')
                }

                // Check Enrollment
                const { data: enrollment } = await supabase
                    .from('enrollments')
                    .select('id')
                    .eq('student_id', user.id)
                    .eq('course_id', testData.course_id)
                    .single()

                if (!enrollment) {
                    showToast('You are not enrolled in the course for this test.', 'warning')
                    return navigate(backPath)
                }
            }

            setTest(testData)
            setTimeLeft(testData.duration_minutes * 60)

            // 3. Fetch Questions & Options
            const { data: qs, error: qError } = await supabase
                .from('questions')
                .select(`
                    id,
                    text,
                    type,
                    order_index,
                    marks,
                    options (
                        id,
                        text,
                        is_correct,
                        order_index
                    )
                `)
                .eq('test_id', testId)
                .order('order_index', { ascending: true })

            if (qError) throw qError

            // Format specific data if needed (e.g. sorting options)
            const formattedQuestions = qs?.map(q => ({
                ...q,
                test_id: testId as string, // Ensure test_id is present
                options: q.options?.sort((a: any, b: any) => a.order_index - b.order_index) || []
            })) as TestQuestion[] || []

            setQuestions(formattedQuestions)

        } catch (error) {
            console.error('Error loading test:', error)
            navigate(backPath)
        } finally {
            setLoading(false)
        }
    }

    const currentQuestion = questions[currentQuestionIndex]
    const totalQuestions = questions.length
    const progress = totalQuestions > 0 ? ((currentQuestionIndex + 1) / totalQuestions) * 100 : 0

    const handleOptionSelect = (optionIndex: number) => {
        if (isSubmitted || !currentQuestion) return
        setSelectedAnswers(prev => ({
            ...prev,
            [currentQuestion.id]: optionIndex
        }))
    }

    const handleNext = () => {
        if (currentQuestionIndex < totalQuestions - 1) {
            setCurrentQuestionIndex(prev => prev + 1)
        }
    }

    const handlePrev = () => {
        if (currentQuestionIndex > 0) {
            setCurrentQuestionIndex(prev => prev - 1)
        }
    }

    const handleSubmit = () => {
        let calculatedScore = 0
        questions.forEach(q => {
            const selectedIdx = selectedAnswers[q.id]
            if (selectedIdx !== undefined && q.options[selectedIdx]?.is_correct) {
                calculatedScore += (q.marks || 1) // Default to 1 if no marks or simple count
            }
        })
        setScore(calculatedScore)
        setIsSubmitted(true)
        // Ideally save result to DB here
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-3 pt-20">
                <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" aria-label="Loading assessment" />
                <p className="text-sm font-medium text-[#64748B]">Loading assessment...</p>
            </div>
        )
    }

    if (!test || questions.length === 0) return null

    // --- RESULTS VIEW ---
    if (isSubmitted) {
        const totalMarks = questions.reduce((sum, q) => sum + (q.marks || 1), 0)
        const percentage = Math.round((score / totalMarks) * 100)
        let message = ''
        let color = ''

        if (percentage >= 80) {
            message = 'Excellent work. You have mastered this topic.'
            color = 'text-emerald-700'
        } else if (percentage >= 50) {
            message = 'Good job. There is room for improvement.'
            color = 'text-[#2572AB]'
        } else {
            message = 'Keep practicing to improve your score.'
            color = 'text-rose-600'
        }

        return (
            <div className="min-h-screen bg-[#F8FAFC] pt-24 pb-12 flex items-center justify-center p-4 text-[#0F172A]">
                <SEOHead
                    title="Assessment Result | ICST Chowberia"
                    noindex={true}
                />
                <div className="bg-[#FFFFFF] rounded-3xl p-8 max-w-md w-full text-center border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)]">
                    <div className="w-24 h-24 rounded-full bg-[#F8FAFC] border border-slate-200/90 mx-auto mb-6 flex items-center justify-center">
                        <span className={`text-3xl font-semibold tabular-nums ${color}`}>{percentage}%</span>
                    </div>
                    <h1 className="text-2xl font-semibold text-[#0F172A] mb-2 tracking-tight">Test Completed</h1>
                    <p className="text-[#475569] mb-8 text-sm md:text-base">{message}</p>

                    <div className="grid grid-cols-2 gap-4 mb-8">
                        <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200/90">
                            <p className="text-xs text-[#64748B] font-medium mb-1">Score</p>
                            <p className="text-xl font-semibold text-[#0F172A] tabular-nums">{score} / {totalMarks}</p>
                        </div>
                        <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200/90">
                            <p className="text-xs text-[#64748B] font-medium mb-1">Status</p>
                            <p className={`text-xl font-semibold ${percentage >= 50 ? 'text-emerald-700' : 'text-rose-600'}`}>
                                {percentage >= 50 ? 'Passed' : 'Failed'}
                            </p>
                        </div>
                    </div>

                    <Link
                        to={backPath}
                        className="block w-full py-3.5 rounded-2xl bg-[#0F172A] hover:bg-[#2572AB] text-white font-semibold transition-[background-color] duration-200 no-underline"
                    >
                        Back to Tests
                    </Link>
                </div>
            </div>
        )
    }

    // --- TEST PLAYER VIEW ---
    return (
        <div className="min-h-screen bg-[#F8FAFC] pt-24 pb-12 text-[#0F172A]">
            <SEOHead
                title={`${test.title} | Assessment Session`}
                noindex={true}
            />
            <div className="container mx-auto px-4 max-w-3xl">
                {/* Header */}
                <div className="flex items-center justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-semibold text-[#0F172A] tracking-tight">{test.title}</h1>
                        <p className="text-sm text-[#475569] font-medium mt-1 tabular-nums">
                            Question {currentQuestionIndex + 1} <span className="text-slate-300">/</span> {totalQuestions}
                        </p>
                    </div>
                    <div className="shrink-0">
                        <div className="text-sm font-semibold text-[#0F172A] bg-[#FFFFFF] px-4 py-2 rounded-xl border border-slate-200/90 shadow-xs flex items-center gap-2 tabular-nums">
                            <Clock className="text-[#2572AB]" size={18} aria-hidden="true" />
                            <span>{formatTime(timeLeft)}</span>
                        </div>
                    </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-2.5 bg-slate-200 rounded-full mb-8 overflow-hidden">
                    <div
                        className="h-full bg-[#2572AB] transition-[width] duration-300 ease-out"
                        style={{ width: `${progress}%` }}
                    />
                </div>

                {/* Question Card */}
                <div
                    key={currentQuestion.id}
                    className="bg-[#FFFFFF] rounded-3xl shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] p-6 md:p-10 mb-8 border border-slate-200/90"
                >
                    <h2 className="text-xl md:text-2xl font-semibold text-[#0F172A] mb-8 leading-snug">
                        {currentQuestion.text}
                    </h2>

                    <div className="space-y-3">
                        {currentQuestion.options.map((option, index) => {
                            const isSelected = selectedAnswers[currentQuestion.id] === index
                            return (
                                <button
                                    key={option.id || index}
                                    onClick={() => handleOptionSelect(index)}
                                    className={`w-full text-left p-4 rounded-xl border-2 transition-[color,background-color,border-color] duration-150 flex items-center gap-4 group cursor-pointer ${isSelected
                                        ? 'border-[#2572AB] bg-[#EFF6FF] text-[#0F172A]'
                                        : 'border-slate-200/90 hover:border-slate-300 text-[#475569] hover:bg-[#F8FAFC]'
                                        }`}
                                >
                                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${isSelected
                                        ? 'border-[#2572AB] bg-[#2572AB]'
                                        : 'border-slate-300 group-hover:border-slate-400'
                                        }`}>
                                        {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                                    </div>
                                    <span className="font-medium text-[#0F172A]">{option.text}</span>
                                </button>
                            )
                        })}
                    </div>
                </div>

                {/* Navigation */}
                <div className="flex items-center justify-between">
                    <button
                        onClick={handlePrev}
                        disabled={currentQuestionIndex === 0}
                        className={`px-5 py-3 rounded-xl font-semibold flex items-center gap-2 transition-[color,background-color,border-color] duration-150 cursor-pointer ${currentQuestionIndex === 0
                            ? 'hidden'
                            : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#FFFFFF] border border-transparent hover:border-slate-200/90'
                            }`}
                    >
                        <ArrowLeft size={18} aria-hidden="true" /> Previous
                    </button>

                    {currentQuestionIndex === totalQuestions - 1 ? (
                        <button
                            onClick={handleSubmit}
                            className="ml-auto px-8 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-[background-color,transform] duration-200 hover:-translate-y-0.5 cursor-pointer"
                        >
                            Submit Test
                        </button>
                    ) : (
                        <button
                            onClick={handleNext}
                            className="ml-auto px-8 py-3 rounded-xl bg-[#0F172A] hover:bg-[#2572AB] text-white font-semibold transition-[background-color,transform] duration-200 hover:-translate-y-0.5 flex items-center gap-2 cursor-pointer"
                        >
                            Next <ArrowRight size={18} aria-hidden="true" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}

export default TestPlayer
