import { useState, useEffect, useMemo } from 'react'
import { IconSearch as Search, IconHash as Hash, IconX as X } from '@tabler/icons-react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ThinkingOrb } from 'thinking-orbs'
import { getIcon } from '../utils/iconMapper'
import CourseDetailsModal from '../components/courses/CourseDetailsModal'
import SEOHead from '../components/common/SEOHead'
import { courseService } from '../services/courseService'
import type { Course } from '../types/course'

type Duration = '3 Months' | '6 Months' | '12 Months' | '18 Months' | 'All'

const CoursesPage = () => {
    const { courseId } = useParams()
    const navigate = useNavigate()
    const [activeFilter, setActiveFilter] = useState<Duration>('All')
    const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
    const [loading, setLoading] = useState(true)
    const [courses, setCourses] = useState<Course[]>([])
    const [searchQuery, setSearchQuery] = useState('')

    // Fetch Courses
    useEffect(() => {
        const fetchCourses = async () => {
            try {
                const data = await courseService.getCourses()
                setCourses(data)
            } catch (error) {
                console.error('Error fetching courses:', error)
            } finally {
                setLoading(false)
            }
        }

        fetchCourses()
    }, [])

    // Deep Linking Effect: Sync URL param with Modal State
    useEffect(() => {
        if (!courses.length) return

        if (courseId) {
            const course = courses.find(c => c.id.toString() === courseId)
            if (course) {
                setSelectedCourse(course)
            }
        } else {
            setSelectedCourse(null)
        }
    }, [courseId, courses])

    // SEO Data computations
    const pageTitle = selectedCourse
        ? `${selectedCourse.title || selectedCourse.course_name} Syllabus & Details | ICST Chowberia`
        : 'Computer Courses & Professional IT Diplomas | ICST Chowberia'

    const pageDescription = selectedCourse
        ? `Enroll in ${selectedCourse.title || selectedCourse.course_name} (${selectedCourse.duration || 'Certified'}) at ICST Chowberia. ${selectedCourse.description ? selectedCourse.description.substring(0, 130) : 'Practical hands-on computer training.'}`
        : 'Explore certified computer courses at ICST Chowberia: ADCA, DCA, DITA, Python, Java, Full Stack Web Development, Financial Accounting, and Cyber Security.'

    const canonicalPath = selectedCourse ? `/courses/${selectedCourse.id}` : '/courses'

    const breadcrumbs = selectedCourse
        ? [
            { name: 'Home', path: '/' },
            { name: 'Courses', path: '/courses' },
            { name: selectedCourse.title || selectedCourse.course_name, path: `/courses/${selectedCourse.id}` }
        ]
        : [
            { name: 'Home', path: '/' },
            { name: 'Courses', path: '/courses' }
        ]

    const courseSchema = selectedCourse
        ? {
            '@context': 'https://schema.org',
            '@type': 'Course',
            name: selectedCourse.title || selectedCourse.course_name,
            description: selectedCourse.description,
            provider: {
                '@type': 'EducationalOrganization',
                name: 'ICST Chowberia',
                url: 'https://icstconnect.in'
            },
            timeRequired: selectedCourse.duration ? `P${selectedCourse.duration.replace(/\D/g, '')}M` : undefined
        }
        : {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: 'ICST Chowberia Course Catalog',
            description: 'Certified diploma and certificate programs in computer technology and software development.'
        }

    // Real-time keyboard search activation
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Focus search on any key press if not already focused on an input
            if (e.key && e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
                const searchInput = document.getElementById('course-search')
                if (searchInput) {
                    searchInput.focus()
                }
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [])

    const filteredCourses = useMemo(() => {
        const query = searchQuery.toLowerCase().trim()

        return courses.filter(course => {
            // Duration Filter
            const matchesDuration = activeFilter === 'All' || course.duration === activeFilter

            // Search Filter
            if (!query) return matchesDuration

            const matchesTitle = course.title.toLowerCase().includes(query)
            const matchesDesc = course.description.toLowerCase().includes(query)
            const matchesCategory = course.category?.toLowerCase().includes(query)
            const matchesTags = course.tags?.some(tag => tag.toLowerCase().includes(query))
            const matchesSyllabus = course.syllabus?.some(s => s.toLowerCase().includes(query))
            const matchesQueries = course.searchQueries?.some(q => q.toLowerCase().includes(query))

            return matchesDuration && (matchesTitle || matchesDesc || matchesCategory || matchesTags || matchesSyllabus || matchesQueries)
        })
    }, [activeFilter, courses, searchQuery])

    const handleCloseModal = () => {
        navigate('/courses')
    }

    return (
        <div className="pt-24 pb-20 min-h-screen bg-[#F8FAFC] text-[#0F172A]">
            <SEOHead
                title={pageTitle}
                description={pageDescription}
                canonicalPath={canonicalPath}
                breadcrumbs={breadcrumbs}
                schema={courseSchema}
            />

            <div className="container mx-auto px-4 md:px-6">
                {/* Visual Breadcrumb Navigation */}
                <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-[#64748B]">
                    <Link to="/" className="hover:text-[#2572AB] no-underline transition-colors">
                        Home
                    </Link>
                    <span>/</span>
                    {selectedCourse ? (
                        <>
                            <Link to="/courses" className="hover:text-[#2572AB] no-underline transition-colors">
                                Courses
                            </Link>
                            <span>/</span>
                            <span className="text-[#0F172A] font-medium truncate max-w-xs">
                                {selectedCourse.title || selectedCourse.course_name}
                            </span>
                        </>
                    ) : (
                        <span className="text-[#0F172A] font-medium">Courses</span>
                    )}
                </nav>

                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-4xl md:text-5xl font-semibold text-[#0F172A] mb-4 tracking-[-0.025em]">
                        Explore Our <span className="text-[#2572AB]">Courses</span>
                    </h1>
                    <p className="text-[#475569] max-w-2xl mx-auto text-base md:text-lg leading-relaxed">
                        Choose from a wide range of industry-relevant courses designed to boost your career.
                    </p>
                </div>

                {/* Search Bar */}
                <div className="max-w-2xl mx-auto mb-10 relative">
                    <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <Search className="h-5 w-5 text-slate-400 group-focus-within:text-[#2572AB] transition-colors" aria-hidden="true" />
                        </div>
                        <input
                            id="course-search"
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="block w-full pl-12 pr-12 py-4 bg-[#FFFFFF] border border-slate-200/90 rounded-2xl leading-5 text-[#0F172A] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2572AB]/20 focus:border-[#2572AB] transition-[border-color,box-shadow] duration-200 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] text-base md:text-lg"
                            placeholder="Search courses, skills, or keywords..."
                        />
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery('')}
                                aria-label="Clear search"
                                className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-[#0F172A] transition-colors cursor-pointer"
                            >
                                <X size={20} aria-hidden="true" />
                            </button>
                        )}
                    </div>
                    <div className="mt-2 text-center text-xs text-[#64748B]">
                        Press any key to start searching
                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex flex-wrap justify-center gap-2.5 mb-12">
                    {['All', '3 Months', '6 Months', '12 Months', '18 Months'].map((filter) => (
                        <button
                            key={filter}
                            onClick={() => setActiveFilter(filter as Duration)}
                            className={`px-5 py-2.5 rounded-full text-sm font-semibold transition-[color,background-color,border-color,box-shadow] duration-200 cursor-pointer ${activeFilter === filter
                                ? 'bg-[#0F172A] text-white shadow-[0_12px_24px_-10px_rgba(15,23,42,0.28)]'
                                : 'bg-[#FFFFFF] text-[#475569] hover:bg-[#EFF6FF] hover:text-[#2572AB] border border-slate-200/90 hover:border-[#BFDBFE]/80'
                                }`}
                        >
                            {filter}
                        </button>
                    ))}
                </div>

                {/* Course Grid */}
                {loading ? (
                    <div className="bg-[#FFFFFF] rounded-3xl border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] p-16 flex flex-col items-center justify-center gap-3">
                        <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" aria-label="Loading courses" />
                        <p className="text-sm font-medium text-[#64748B]">Loading course catalog...</p>
                    </div>
                ) : filteredCourses.length === 0 ? (
                    <div className="bg-[#FFFFFF] rounded-3xl border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] flex flex-col items-center justify-center py-20 px-4 text-center">
                        <div className="w-16 h-16 bg-[#EFF6FF] border border-[#BFDBFE]/80 rounded-2xl flex items-center justify-center mb-5">
                            <Search className="text-[#2572AB]" size={30} aria-hidden="true" />
                        </div>
                        <h2 className="text-2xl font-semibold text-[#0F172A] mb-2">No courses found</h2>
                        <p className="text-[#475569] max-w-md text-sm md:text-base">
                            We couldn't find any courses matching "{searchQuery}" with the selected filter. Try correcting the spelling or use different keywords.
                        </p>
                        <button
                            onClick={() => { setSearchQuery(''); setActiveFilter('All'); }}
                            className="mt-6 px-6 py-2.5 bg-[#0F172A] hover:bg-[#2572AB] text-white rounded-xl transition-[background-color] duration-200 font-semibold text-sm cursor-pointer"
                        >
                            Clear all filters
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-7">
                        {filteredCourses.map((course) => (
                            <Link
                                key={course.id}
                                to={`/courses/${course.id}`}
                                className="bg-[#FFFFFF] rounded-2xl overflow-hidden shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] hover:border-[#2572AB]/45 hover:-translate-y-0.5 transition-[border-color,transform,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group border border-slate-200/90 flex flex-col h-full cursor-pointer no-underline text-inherit"
                            >
                                <div className={`h-32 ${course.color} border-b border-slate-200/70 flex items-center justify-center relative overflow-hidden`}>
                                    <div className="absolute inset-0 opacity-10 pattern-dots"></div>
                                    {(() => {
                                        const Icon = getIcon(course.icon)
                                        return (
                                            <Icon
                                                size={56}
                                                aria-hidden="true"
                                                className="relative z-10 transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                                            />
                                        )
                                    })()}
                                    <div className="absolute top-3 right-3 bg-[#FFFFFF]/95 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-semibold text-[#0F172A] border border-slate-200/90 shadow-xs tabular-nums">
                                        {course.duration}
                                    </div>
                                </div>
                                <div className="p-6 flex flex-col flex-grow">
                                    <div className="mb-3 flex flex-wrap gap-1.5">
                                        {course.tags?.slice(0, 3).map((tag, idx) => (
                                            <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F8FAFC] border border-slate-200/90 text-[#475569] text-[11px] font-medium">
                                                <Hash size={10} aria-hidden="true" className="text-[#2572AB]" /> {tag}
                                            </span>
                                        ))}
                                    </div>
                                    <h2 className="text-lg font-semibold text-[#0F172A] mb-2 line-clamp-2 group-hover:text-[#2572AB] transition-colors">
                                        {course.title}
                                    </h2>
                                    <p className="text-[#475569] text-sm mb-4 line-clamp-3 flex-grow leading-relaxed">
                                        {course.description}
                                    </p>
                                    <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-100">
                                        <span className="text-[#0F172A] font-semibold tabular-nums">{course.price}</span>
                                        <span className="text-[#2572AB] font-semibold text-sm group-hover:underline inline-flex items-center gap-1">
                                            View Details →
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>

            {/* Course Details Modal */}
            <CourseDetailsModal
                course={selectedCourse}
                isOpen={!!selectedCourse}
                onClose={handleCloseModal}
            />
        </div>
    )
}

export default CoursesPage
