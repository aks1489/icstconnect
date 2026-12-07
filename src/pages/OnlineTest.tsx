import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { IconClock as Clock, IconHelpCircle as HelpCircle, IconArrowRight as ArrowRight, IconLock as Lock, IconWorld as Globe, IconBook2 as BookOpen } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import SEOHead from '../components/common/SEOHead'
import type { Test } from '../types'

import { useAuth } from '../contexts/AuthContext'

interface OnlineTestProps {
    isStudentPortal?: boolean
}

const OnlineTest = ({ isStudentPortal = false }: OnlineTestProps) => {
    const { user } = useAuth()
    const [loading, setLoading] = useState(true)
    const [tests, setTests] = useState<Test[]>([])
    const [filter, setFilter] = useState<'all' | 'public' | 'my-courses'>('all')

    const basePath = isStudentPortal ? '/student/tests' : '/online-test'

    useEffect(() => {
        fetchTests()
    }, [user]) // Re-run if user changes (e.g. login/logout)

    const fetchTests = async () => {
        try {
            setLoading(true)

            // Prepare promises for parallel execution
            const promises: PromiseLike<any>[] = [
                supabase
                    .from('tests')
                    .select('*')
                    .eq('is_active', true)
                    .order('created_at', { ascending: false })
            ]

            // If user logged in, fetch enrollments in parallel
            if (user) {
                promises.push(
                    supabase
                        .from('enrollments')
                        .select('course_id')
                        .eq('student_id', user.id)
                )
            }

            // Execute all requests
            const results = await Promise.all(promises)

            // Extract Tests
            const { data: allTests, error: testError } = results[0]
            if (testError) throw testError

            let visibleTests = allTests || []

            // Extract Enrollments & Filter if user exists
            if (user && results[1]) {
                const { data: enrollments } = results[1]
                const enrolledCourseIds = new Set(enrollments?.map((e: any) => String(e.course_id)) || [])

                visibleTests = visibleTests.filter((test: Test) => {
                    if (test.access_type === 'public') return true
                    return test.course_id && enrolledCourseIds.has(String(test.course_id))
                })
            } else {
                // Guest: Show only Public
                visibleTests = visibleTests.filter((t: Test) => t.access_type === 'public')
            }

            setTests(visibleTests)

        } catch (error) {
            console.error('Error fetching tests:', error)
        } finally {
            setLoading(false)
        }
    }

    const filteredTests = tests.filter(test => {
        if (filter === 'all') return true
        if (filter === 'public') return test.access_type === 'public'
        if (filter === 'my-courses') return test.access_type === 'private'
        return true
    })

    return (
        <div className={`min-h-screen ${isStudentPortal ? 'bg-transparent' : 'bg-[#F8FAFC] pt-24 pb-20'} text-[#0F172A]`}>
            <SEOHead
                title={isStudentPortal ? 'Student Assessment Portal | ICST Chowberia' : 'Free Online Computer Practice Tests & Quizzes | ICST Chowberia'}
                description={isStudentPortal ? 'Interactive computer assessments for ICST students.' : 'Test your knowledge with practice tests in computer fundamentals, programming, web design, and office automation at ICST Chowberia.'}
                canonicalPath={isStudentPortal ? undefined : '/online-test'}
                noindex={isStudentPortal}
                breadcrumbs={isStudentPortal ? undefined : [
                    { name: 'Home', path: '/' },
                    { name: 'Practice Tests', path: '/online-test' }
                ]}
                schema={isStudentPortal ? undefined : {
                    '@context': 'https://schema.org',
                    '@type': 'Quiz',
                    name: 'ICST Online Computer Science Assessments',
                    description: 'Interactive quizzes in computer fundamentals and programming.'
                }}
            />

            <div className={`container mx-auto px-4 ${isStudentPortal ? '' : 'max-w-6xl'}`}>
                {!isStudentPortal && (
                    <nav aria-label="Breadcrumb" className="mb-6 flex items-center justify-center gap-2 text-xs text-[#64748B]">
                        <Link to="/" className="hover:text-[#2572AB] no-underline transition-colors">Home</Link>
                        <span>/</span>
                        <span className="text-[#0F172A] font-medium">Practice Tests</span>
                    </nav>
                )}

                {isStudentPortal ? (
                    // --- Student Portal Header ---
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 mt-6">
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-tight">Available Tests</h1>
                            <p className="text-[#475569] text-sm mt-1">Select a test to start your assessment</p>
                        </div>

                        {/* Compact Filter Tabs */}
                        <div className="flex bg-[#FFFFFF] p-1 rounded-xl border border-slate-200/90 shadow-xs w-fit">
                            {['all', 'public', 'my-courses'].map((f) => (
                                <button
                                    key={f}
                                    onClick={() => setFilter(f as any)}
                                    className={`px-4 py-2 rounded-lg text-xs font-semibold transition-[color,background-color] duration-150 cursor-pointer ${filter === f
                                        ? 'bg-[#0F172A] text-white'
                                        : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
                                        } capitalize`}
                                >
                                    {f.replace('-', ' ')}
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    // --- Public Header ---
                    <div className="text-center mb-14">
                        <span className="inline-flex items-center gap-2 py-1 px-3.5 rounded-full bg-[#EFF6FF] text-[#2572AB] text-xs font-medium mb-4 border border-[#BFDBFE]/80">
                            Assessment Zone
                        </span>
                        <h1 className="text-4xl md:text-5xl font-semibold text-[#0F172A] mb-5 tracking-[-0.025em]">
                            Test Your <span className="text-[#2572AB]">Knowledge</span>
                        </h1>
                        <p className="text-[#475569] text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
                            Challenge yourself with our interactive quizzes. Track your progress, identify gaps, and master your subjects.
                        </p>

                        {/* Filter Tabs */}
                        <div className="flex bg-[#FFFFFF] p-1.5 rounded-2xl shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] border border-slate-200/90 w-fit mx-auto mt-8">
                            {['all', 'public', 'my-courses'].map((f) => (
                                <button
                                    key={f}
                                    onClick={() => setFilter(f as any)}
                                    className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition-[color,background-color] duration-150 cursor-pointer ${filter === f
                                        ? 'bg-[#0F172A] text-white shadow-xs'
                                        : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
                                        } capitalize`}
                                >
                                    {f.replace('-', ' ')}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {loading ? (
                    <div className="bg-[#FFFFFF] rounded-3xl border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] p-16 flex flex-col items-center justify-center gap-3">
                        <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" aria-label="Loading tests" />
                        <p className="text-sm font-medium text-[#64748B]">Loading assessments...</p>
                    </div>
                ) : filteredTests.length === 0 ? (
                    <div className="text-center py-20 bg-[#FFFFFF] rounded-3xl border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)]">
                        <div className="w-16 h-16 bg-[#EFF6FF] border border-[#BFDBFE]/80 rounded-2xl flex items-center justify-center mx-auto mb-5">
                            <HelpCircle className="text-[#2572AB]" size={32} aria-hidden="true" />
                        </div>
                        <h2 className="text-xl font-semibold text-[#0F172A]">No tests found</h2>
                        <p className="text-[#64748B] mt-2 text-sm">Try changing filters or come back later.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                        {filteredTests.map((test) => (
                            <div
                                key={test.id}
                                className="bg-[#FFFFFF] rounded-3xl border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] hover:border-[#2572AB]/45 hover:-translate-y-0.5 transition-[border-color,transform,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group flex flex-col h-full"
                            >
                                <div className="p-7 flex flex-col h-full">
                                    <div className="flex items-start justify-between mb-6">
                                        <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-semibold bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80">
                                            {test.title.charAt(0)}
                                        </div>
                                        <div className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 ${test.access_type === 'public'
                                            ? 'bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80'
                                            : 'bg-[#F8FAFC] text-[#475569] border border-slate-200/90'
                                            }`}>
                                            {test.access_type === 'public' ? <Globe size={12} aria-hidden="true" /> : <Lock size={12} aria-hidden="true" />}
                                            <span className="capitalize">{test.access_type}</span>
                                        </div>
                                    </div>

                                    <h2 className="text-xl font-semibold text-[#0F172A] mb-3 group-hover:text-[#2572AB] transition-colors line-clamp-2">
                                        {test.title}
                                    </h2>

                                    <p className="text-[#475569] text-sm mb-6 line-clamp-2 h-10 leading-relaxed">
                                        {test.description || 'Test your knowledge on this topic.'}
                                    </p>

                                    {test.course_name && (
                                        <div className="mb-6 flex items-center gap-2 text-xs font-medium text-[#475569] bg-[#F8FAFC] border border-slate-200/90 px-2.5 py-1.5 rounded-lg w-fit">
                                            <BookOpen size={14} className="text-[#2572AB]" aria-hidden="true" /> {test.course_name}
                                        </div>
                                    )}

                                    <div className="mt-auto grid grid-cols-2 gap-4 text-xs font-semibold text-[#64748B] border-t border-slate-100 pt-5 tabular-nums">
                                        <div className="flex items-center gap-2">
                                            <Clock size={16} className="text-[#2572AB]" aria-hidden="true" />
                                            {test.duration_minutes} Mins
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <HelpCircle size={16} className="text-[#2572AB]" aria-hidden="true" />
                                            Qns
                                        </div>
                                    </div>

                                    <Link
                                        to={`${basePath}/${test.id}`}
                                        rel={isStudentPortal ? undefined : "nofollow"}
                                        className="mt-6 w-full py-3.5 rounded-xl bg-[#0F172A] hover:bg-[#2572AB] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-[background-color,transform,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 no-underline"
                                    >
                                        <span>Start Challenge</span>
                                        <ArrowRight size={16} aria-hidden="true" />
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

export default OnlineTest
