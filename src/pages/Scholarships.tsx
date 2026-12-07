import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
    IconTrophy as Trophy,
    IconAward as Award,
    IconExternalLink as ExternalLink,
    IconCamera as Camera,
    IconX as X,
    IconClock as Clock,
    IconBuildingBank as SchoolIcon,
    IconCircleCheck as CheckCircle2,
    IconSearch as Search,
    IconMapPin as MapPin,
    IconHistory as History,
    IconArrowLeft as ArrowLeft
} from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import PageSkeleton from '../components/ui/PageSkeleton'
import SEOHead from '../components/common/SEOHead'
import { scholarshipService } from '../services/scholarshipService'
import type {
    ScholarshipSettings,
    ScholarshipCampaign,
    ScholarshipSchool,
    ScholarshipSchoolParticipation,
    ScholarshipWinner,
    ScholarshipExamImage
} from '../types/scholarship'

export default function ScholarshipsPage() {
    const [loading, setLoading] = useState(true)
    const [currentTime, setCurrentTime] = useState(Date.now())
    const [settings, setSettings] = useState<ScholarshipSettings | null>(null)
    const [campaigns, setCampaigns] = useState<ScholarshipCampaign[]>([])
    const [selectedCampaignId, setSelectedCampaignId] = useState<string>('')
    const [schools, setSchools] = useState<ScholarshipSchool[]>([])
    const [participations, setParticipations] = useState<ScholarshipSchoolParticipation[]>([])
    const [winners, setWinners] = useState<ScholarshipWinner[]>([])
    const [examImages, setExamImages] = useState<ScholarshipExamImage[]>([])
    const [selectedExamImage, setSelectedExamImage] = useState<ScholarshipExamImage | null>(null)

    // Lazy load cache for previous scholarship campaigns
    const [campaignCache, setCampaignCache] = useState<Record<string, { participations: ScholarshipSchoolParticipation[]; winners: ScholarshipWinner[] }>>({})
    const [isSwitchingCampaign, setIsSwitchingCampaign] = useState(false)

    // User filters
    const [searchQuery, setSearchQuery] = useState<string>('')
    const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'upcoming'>('all')

    // Live clock update every 1s for accurate scheduled releases & countdowns
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(Date.now())
        }, 1000)
        return () => clearInterval(timer)
    }, [])

    useEffect(() => {
        loadData()
        const unsubSettings = scholarshipService.onSettingsChange(updated => {
            setSettings(updated)
        })
        const unsubRealtime = scholarshipService.subscribeToChanges(() => {
            loadData(false)
        })
        return () => {
            unsubSettings()
            unsubRealtime()
        }
    }, [])

    const loadData = async (showSpinner = true) => {
        if (showSpinner) setLoading(true)
        try {
            const [s, c, sc, e] = await Promise.all([
                scholarshipService.getSettings(),
                scholarshipService.getCampaigns(),
                scholarshipService.getSchools(),
                scholarshipService.getExamImages()
            ])
            setSettings(s)
            setSchools(sc)
            setExamImages(e.filter(item => item.published))

            // Sort campaigns: Latest first (descending by year)
            const sortedCampaigns = [...c].sort((a, b) => b.year - a.year)
            setCampaigns(sortedCampaigns)

            // Select latest campaign by default
            const latest = sortedCampaigns[0]
            if (latest) {
                const targetId = selectedCampaignId || latest.id
                setSelectedCampaignId(targetId)

                // Lazy load only the selected/latest campaign's participations & winners
                const targetCamp = sortedCampaigns.find(camp => camp.id === targetId) || latest
                const [p, w] = await Promise.all([
                    scholarshipService.getParticipations(targetId),
                    scholarshipService.getWinners(targetId, undefined, targetCamp.year)
                ])
                const publishedWinners = w.filter(item => item.published)

                setParticipations(p)
                setWinners(publishedWinners)
                setCampaignCache(prev => ({
                    ...prev,
                    [targetId]: { participations: p, winners: publishedWinners }
                }))
            }
        } catch (err) {
            console.error('Failed to load scholarship data', err)
        } finally {
            if (showSpinner) setLoading(false)
        }
    }

    // Lazy load previous or selected scholarship campaign on demand
    const handleSelectCampaign = async (campaignId: string) => {
        if (campaignId === selectedCampaignId) return
        setSelectedCampaignId(campaignId)

        // Check cache first
        if (campaignCache[campaignId]) {
            setParticipations(campaignCache[campaignId].participations)
            setWinners(campaignCache[campaignId].winners)
            return
        }

        // Lazy load on selection via API call
        try {
            setIsSwitchingCampaign(true)
            const targetCamp = campaigns.find(c => c.id === campaignId)
            const [lazyParts, lazyWins] = await Promise.all([
                scholarshipService.getParticipations(campaignId),
                scholarshipService.getWinners(campaignId, undefined, targetCamp?.year)
            ])
            const publishedWinners = lazyWins.filter(item => item.published)

            setCampaignCache(prev => ({
                ...prev,
                [campaignId]: {
                    participations: lazyParts,
                    winners: publishedWinners
                }
            }))
            setParticipations(lazyParts)
            setWinners(publishedWinners)
        } catch (err) {
            console.error('Failed to lazy load previous scholarship campaign data:', err)
        } finally {
            setIsSwitchingCampaign(false)
        }
    }

    if (loading) {
        return <PageSkeleton />
    }

    const latestCampaign = campaigns[0]
    const activeCampaign = campaigns.find(c => c.id === selectedCampaignId) || campaigns[0] || {
        id: 'default-2026',
        title: 'ICST Merit Scholarship Examination 2026',
        year: 2026,
        session: '2026-2027 Session',
        status: 'active' as const
    }
    const isViewingPrevious = Boolean(latestCampaign && activeCampaign.id !== latestCampaign.id)

    // Participating schools for current campaign
    const campaignParticipations = participations.filter(p => p.scholarshipId === activeCampaign.id)
    const participatingSchoolIds = campaignParticipations.map(p => p.schoolId)
    const activeSchools = schools.filter(s => participatingSchoolIds.includes(s.id))

    // Helper: calculate countdown
    const getCountdown = (targetDate?: string | null) => {
        if (!targetDate) return null
        const diff = new Date(targetDate).getTime() - currentTime
        if (diff <= 0) return null
        const days = Math.floor(diff / (1000 * 60 * 60 * 24))
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24)
        const minutes = Math.floor((diff / (1000 * 60)) % 60)
        const seconds = Math.floor((diff / 1000) % 60)
        return { days, hours, minutes, seconds }
    }

    // Quick stats
    const liveCount = activeSchools.filter(s => {
        const p = campaignParticipations.find(cp => cp.schoolId === s.id)
        return scholarshipService.evaluatePublicationStatus(activeCampaign.title, s.name, p).isAnnounced
    }).length
    const upcomingCount = activeSchools.length - liveCount

    // Filtered schools based on search & status
    const filteredSchools = activeSchools.filter(school => {
        const part = campaignParticipations.find(p => p.schoolId === school.id)
        const status = scholarshipService.evaluatePublicationStatus(activeCampaign.title, school.name, part)

        const matchesSearch = searchQuery.trim() === '' ||
            school.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            school.district.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (school.address && school.address.toLowerCase().includes(searchQuery.toLowerCase()))

        const matchesStatus =
            statusFilter === 'all' ||
            (statusFilter === 'live' && status.isAnnounced) ||
            (statusFilter === 'upcoming' && !status.isAnnounced)

        return matchesSearch && matchesStatus
    })

    return (
        <div className="min-h-screen bg-[#F8FAFC] pt-20 pb-20 text-[#0F172A]">
            <SEOHead
                title="Merit Scholarships & Talent Search Results | ICST Chowberia"
                description="Discover ICST Chowberia Talent Search scholarships, participating schools, scheduled winner releases, and academic awards."
                canonicalPath="/scholarships"
                breadcrumbs={[
                    { name: 'Home', path: '/' },
                    { name: 'Scholarships', path: '/scholarships' }
                ]}
                schema={{
                    '@context': 'https://schema.org',
                    '@type': 'FAQPage',
                    mainEntity: [
                        {
                            '@type': 'Question',
                            name: 'Who is eligible for ICST Talent Search Scholarships?',
                            acceptedAnswer: {
                                '@type': 'Answer',
                                text: 'Students enrolled in school or secondary education who achieve top percentiles in the ICST Talent Search Examination are eligible for tuition fee concessions and merit awards.'
                            }
                        },
                        {
                            '@type': 'Question',
                            name: 'How can I check ICST scholarship results?',
                            acceptedAnswer: {
                                '@type': 'Answer',
                                text: 'Results and position holder lists are published directly on the ICST Connect Scholarship Portal by participating school according to their announcement schedule.'
                            }
                        }
                    ]
                }}
            />

            {/* Visual Breadcrumb Navigation */}
            <div className="max-w-7xl mx-auto px-4 md:px-6 mb-4 pt-2">
                <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#64748B]">
                    <Link to="/" className="hover:text-[#2572AB] no-underline transition-colors">Home</Link>
                    <span>/</span>
                    <span className="text-[#0F172A] font-medium">Scholarships</span>
                </nav>
            </div>

            {/* HERO BANNER SECTION */}
            <div className="bg-[#FFFFFF] py-14 px-4 md:px-6 border-y border-slate-200/90">
                <div className="max-w-5xl mx-auto text-center space-y-5">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80 text-xs font-medium">
                        <Award size={14} aria-hidden="true" />
                        <span>ICST Talent Search &amp; Merit Scholarships</span>
                    </div>

                    <h1 className="text-3xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.025em] text-[#0F172A] leading-tight">
                        Honoring Academic Excellence &amp; <span className="text-[#2572AB]">Future Leaders</span>
                    </h1>

                    <p className="text-[#475569] text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
                        Official scholarship announcements and position holders from participating secondary schools across Nadia and North 24 Parganas.
                    </p>

                    {settings?.resultEnabled && settings?.resultUrl && (
                        <div className="pt-2">
                            <a
                                href={settings.resultUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-7 py-3 bg-[#0F172A] hover:bg-[#2572AB] text-white font-semibold text-sm rounded-xl shadow-[0_12px_24px_-10px_rgba(15,23,42,0.28)] transition-[background-color,transform,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 no-underline"
                            >
                                <span>{settings?.resultButtonText || 'View Scholarship Result'}</span>
                                <ExternalLink size={16} aria-hidden="true" />
                            </a>
                        </div>
                    )}

                    {/* Quick Stats Metrics Bar */}
                    <div className="grid grid-cols-3 gap-3 max-w-xl mx-auto pt-4">
                        <div className="bg-[#F8FAFC] p-3.5 rounded-2xl border border-slate-200/90 text-center shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)]">
                            <span className="block text-2xl font-semibold tabular-nums text-[#0F172A]">{activeSchools.length}</span>
                            <span className="text-xs font-medium text-[#64748B]">Schools</span>
                        </div>
                        <div className="bg-[#F8FAFC] p-3.5 rounded-2xl border border-slate-200/90 text-center shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)]">
                            <span className="block text-2xl font-semibold tabular-nums text-emerald-700">{liveCount}</span>
                            <span className="text-xs font-medium text-[#64748B]">Results Live</span>
                        </div>
                        <div className="bg-[#F8FAFC] p-3.5 rounded-2xl border border-slate-200/90 text-center shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)]">
                            <span className="block text-2xl font-semibold tabular-nums text-[#2572AB]">{upcomingCount}</span>
                            <span className="text-xs font-medium text-[#64748B]">Releasing Soon</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* MAIN CONTENT AREA */}
            <div className="max-w-7xl mx-auto px-4 md:px-6 mt-8 space-y-8">

                {/* ACADEMIC CAMPAIGN / YEAR SELECTOR (Always Latest by default + Lazy loaded previous editions) */}
                {campaigns.length > 0 && (
                    <div className="bg-[#FFFFFF] p-4 rounded-2xl border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80 flex items-center justify-center">
                                <History size={16} aria-hidden="true" />
                            </div>
                            <div>
                                <span className="text-xs font-semibold text-[#0F172A] block">
                                    Scholarship Academic Edition
                                </span>
                                <span className="text-xs text-[#64748B]">
                                    {isViewingPrevious ? 'Viewing previous archive edition' : 'Showing latest active scholarship campaign'}
                                </span>
                            </div>
                        </div>

                        {/* Session Switcher Pills */}
                        <div className="flex flex-wrap items-center gap-2">
                            {campaigns.map((camp, idx) => {
                                const isLatest = idx === 0
                                const isSelected = camp.id === selectedCampaignId
                                return (
                                    <button
                                        key={camp.id}
                                        type="button"
                                        onClick={() => handleSelectCampaign(camp.id)}
                                        disabled={isSwitchingCampaign && isSelected}
                                        className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-[color,background-color,border-color] duration-150 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                                            isSelected
                                                ? 'bg-[#0F172A] text-white shadow-xs'
                                                : 'bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#475569] hover:text-[#2572AB] border border-slate-200/90 hover:border-[#BFDBFE]/80'
                                        }`}
                                    >
                                        <span className="tabular-nums">{camp.session || camp.year}</span>
                                        {isLatest ? (
                                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                                                isSelected ? 'bg-white/15 text-white' : 'bg-[#EFF6FF] text-[#2572AB]'
                                            }`}>
                                                Latest
                                            </span>
                                        ) : (
                                            <span className="text-[10px] opacity-75">
                                                Archive
                                            </span>
                                        )}
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                )}

                {/* ARCHIVE NOTICE BANNER (WHEN VIEWING PREVIOUS CAMPAIGN) */}
                {isViewingPrevious && (
                    <div className="p-4 bg-amber-50 border border-amber-200/90 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2.5 text-amber-900">
                            <History size={18} className="text-amber-700 flex-shrink-0" aria-hidden="true" />
                            <div>
                                <span className="font-semibold">Archival Edition Active: </span>
                                <span>You are viewing historical results and participating schools from <strong>{activeCampaign.title}</strong> ({activeCampaign.session}).</span>
                            </div>
                        </div>
                        {latestCampaign && (
                            <button
                                type="button"
                                onClick={() => handleSelectCampaign(latestCampaign.id)}
                                className="px-3.5 py-1.5 bg-[#0F172A] hover:bg-[#2572AB] text-white rounded-xl font-semibold flex items-center gap-1.5 transition-[background-color] duration-200 text-xs whitespace-nowrap cursor-pointer flex-shrink-0"
                            >
                                <ArrowLeft size={14} aria-hidden="true" />
                                Return to Latest ({latestCampaign.session || latestCampaign.year})
                            </button>
                        )}
                    </div>
                )}

                {/* CAMPAIGN SWITCHER & SEARCH CONTROLS */}
                <div className="bg-[#FFFFFF] p-5 rounded-2xl shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] border border-slate-200/90 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Active Campaign Info / Pills */}
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-[#EFF6FF] text-[#2572AB] rounded-xl border border-[#BFDBFE]/80">
                            <Trophy size={22} aria-hidden="true" />
                        </div>
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-base sm:text-lg font-semibold text-[#0F172A]">
                                    {activeCampaign.title}
                                </h2>
                                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80 tabular-nums">
                                    {activeCampaign.session}
                                </span>
                            </div>
                            <p className="text-xs text-[#64748B] mt-0.5">
                                Select or search participating schools below to view official scores and releases.
                            </p>
                        </div>
                    </div>

                    {/* Filter & Search Bar */}
                    <div className="flex flex-wrap items-center gap-3">
                        {/* Search Input */}
                        <div className="relative flex-1 sm:w-64">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search school or district..."
                                className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8FAFC] text-[#0F172A] placeholder-slate-400 border border-slate-200/90 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2572AB]/20 focus:border-[#2572AB]"
                            />
                        </div>

                        {/* Status Filter Buttons */}
                        <div className="flex items-center gap-1 p-1 bg-[#F8FAFC] rounded-xl border border-slate-200/90 text-xs">
                            <button
                                onClick={() => setStatusFilter('all')}
                                className={`px-3 py-1.5 rounded-lg font-semibold transition-[color,background-color,box-shadow] duration-150 cursor-pointer tabular-nums ${
                                    statusFilter === 'all'
                                        ? 'bg-[#FFFFFF] text-[#0F172A] shadow-xs'
                                        : 'text-[#64748B] hover:text-[#0F172A]'
                                }`}
                            >
                                All ({activeSchools.length})
                            </button>
                            <button
                                onClick={() => setStatusFilter('live')}
                                className={`px-3 py-1.5 rounded-lg font-semibold transition-[color,background-color,box-shadow] duration-150 cursor-pointer tabular-nums ${
                                    statusFilter === 'live'
                                        ? 'bg-[#FFFFFF] text-emerald-700 shadow-xs'
                                        : 'text-[#64748B] hover:text-[#0F172A]'
                                }`}
                            >
                                Live ({liveCount})
                            </button>
                            <button
                                onClick={() => setStatusFilter('upcoming')}
                                className={`px-3 py-1.5 rounded-lg font-semibold transition-[color,background-color,box-shadow] duration-150 cursor-pointer tabular-nums ${
                                    statusFilter === 'upcoming'
                                        ? 'bg-[#FFFFFF] text-amber-700 shadow-xs'
                                        : 'text-[#64748B] hover:text-[#0F172A]'
                                }`}
                            >
                                Upcoming ({upcomingCount})
                            </button>
                        </div>
                    </div>
                </div>

                {/* SCHOOLS SHOWCASE GRID (BALANCED 2-COLUMN MODERN CARDS) */}
                {isSwitchingCampaign ? (
                    <div className="bg-[#FFFFFF] p-16 rounded-3xl border border-slate-200/90 text-center space-y-4 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] flex flex-col items-center justify-center">
                        <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" aria-label={`Loading ${activeCampaign.title}`} />
                        <div className="space-y-1">
                            <h3 className="text-base font-semibold text-[#0F172A]">
                                Loading {activeCampaign.title}...
                            </h3>
                            <p className="text-xs text-[#64748B]">
                                Retrieving participating schools and verified results for {activeCampaign.session}.
                            </p>
                        </div>
                    </div>
                ) : activeSchools.length > 0 ? (
                    filteredSchools.length === 0 ? (
                        <div className="bg-[#FFFFFF] p-12 rounded-3xl border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] text-center space-y-3">
                            <SchoolIcon size={40} className="mx-auto text-slate-400" aria-hidden="true" />
                            <h3 className="text-base font-semibold text-[#0F172A]">No Schools Matching Search</h3>
                            <p className="text-xs text-[#64748B]">Try adjusting your school name or district search filter.</p>
                            <button
                                onClick={() => { setSearchQuery(''); setStatusFilter('all') }}
                                className="px-4 py-2 bg-[#0F172A] hover:bg-[#2572AB] text-white font-semibold text-xs rounded-xl transition-[background-color] duration-200 cursor-pointer"
                            >
                                Clear Filters
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {filteredSchools.map(school => {
                                const part = campaignParticipations.find(p => p.schoolId === school.id)
                                const status = scholarshipService.evaluatePublicationStatus(activeCampaign.title, school.name, part)
                                const countdown = getCountdown(part?.announcementDate)

                                const schoolWinners = winners.filter(w => {
                                    const matchCamp = w.scholarshipId ? w.scholarshipId === activeCampaign.id : w.year === activeCampaign.year
                                    const matchSchool = w.schoolId ? w.schoolId === school.id : w.schoolName === school.name
                                    return matchCamp && matchSchool
                                }).sort((a, b) => a.rank - b.rank)

                                const firstRank = schoolWinners.find(w => w.rank === 1)
                                const otherRanks = schoolWinners.filter(w => w.rank > 1)

                                return (
                                    <div
                                        key={school.id}
                                        className="bg-[#FFFFFF] rounded-3xl border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] hover:border-[#2572AB]/40 transition-[border-color,box-shadow] duration-200 flex flex-col justify-between overflow-hidden"
                                    >
                                        {/* Card Header */}
                                        <div className="p-6 border-b border-slate-200/80 bg-[#F8FAFC] flex items-start justify-between gap-3">
                                            <div className="flex items-start gap-3.5">
                                                <div className="w-11 h-11 rounded-2xl bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80 flex items-center justify-center shrink-0 mt-0.5">
                                                    <SchoolIcon size={22} aria-hidden="true" />
                                                </div>
                                                <div>
                                                    <h3 className="font-semibold text-base sm:text-lg text-[#0F172A] leading-snug">
                                                        {school.name}
                                                    </h3>
                                                    <div className="flex flex-wrap items-center gap-2 mt-1">
                                                        <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-200/80 text-[#0F172A]">
                                                            {school.district}
                                                        </span>
                                                        {school.address && (
                                                            <span className="text-xs text-[#475569] flex items-center gap-1 line-clamp-1">
                                                                <MapPin size={12} className="shrink-0 text-slate-400" aria-hidden="true" />
                                                                <span>{school.address}</span>
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Status Badge */}
                                            {status.isAnnounced ? (
                                                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/90 shrink-0 flex items-center gap-1">
                                                    <CheckCircle2 size={13} aria-hidden="true" />
                                                    <span>Results Live</span>
                                                </span>
                                            ) : status.badgeType === 'scheduled' ? (
                                                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/90 shrink-0 flex items-center gap-1">
                                                    <Clock size={13} aria-hidden="true" />
                                                    <span>Scheduled</span>
                                                </span>
                                            ) : (
                                                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-[#475569] border border-slate-200/90 shrink-0 flex items-center gap-1">
                                                    <Clock size={13} aria-hidden="true" />
                                                    <span>Coming Soon</span>
                                                </span>
                                            )}
                                        </div>

                                        {/* Card Body */}
                                        <div className="p-6 flex-1 flex flex-col justify-center">
                                            {!status.isAnnounced ? (
                                                /* Notice & Countdown */
                                                <div className="space-y-5 text-center my-auto py-2">
                                                    <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200/90 space-y-2">
                                                        <div className="w-10 h-10 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#2572AB] flex items-center justify-center mx-auto">
                                                            <Clock size={20} aria-hidden="true" />
                                                        </div>

                                                        <p className="font-semibold text-sm sm:text-base text-[#0F172A] leading-snug">
                                                            {status.badgeType === 'scheduled'
                                                                ? `${activeCampaign.title} — Official results for ${school.name} will be announced on ${status.dateText}.`
                                                                : `${activeCampaign.title} — Official results for ${school.name} will be announced soon.`
                                                            }
                                                        </p>
                                                        <p className="text-xs text-[#64748B]">
                                                            The academic evaluation committee is completing rank verifications. Scores will unlock automatically.
                                                        </p>
                                                    </div>

                                                    {/* Digital Countdown Timer */}
                                                    {countdown && (
                                                        <div className="inline-flex items-center gap-2 p-3 rounded-2xl bg-[#F8FAFC] border border-slate-200/90">
                                                            <div className="text-center px-2.5 py-1.5 bg-[#FFFFFF] border border-slate-200/80 rounded-xl min-w-[52px]">
                                                                <span className="block text-xl font-semibold tabular-nums text-[#2572AB]">{countdown.days}</span>
                                                                <span className="text-[10px] font-medium text-[#64748B]">Days</span>
                                                            </div>
                                                            <span className="font-semibold text-slate-300">:</span>
                                                            <div className="text-center px-2.5 py-1.5 bg-[#FFFFFF] border border-slate-200/80 rounded-xl min-w-[52px]">
                                                                <span className="block text-xl font-semibold tabular-nums text-[#2572AB]">{countdown.hours}</span>
                                                                <span className="text-[10px] font-medium text-[#64748B]">Hours</span>
                                                            </div>
                                                            <span className="font-semibold text-slate-300">:</span>
                                                            <div className="text-center px-2.5 py-1.5 bg-[#FFFFFF] border border-slate-200/80 rounded-xl min-w-[52px]">
                                                                <span className="block text-xl font-semibold tabular-nums text-[#2572AB]">{countdown.minutes}</span>
                                                                <span className="text-[10px] font-medium text-[#64748B]">Mins</span>
                                                            </div>
                                                            <span className="font-semibold text-slate-300">:</span>
                                                            <div className="text-center px-2.5 py-1.5 bg-[#FFFFFF] border border-slate-200/80 rounded-xl min-w-[52px]">
                                                                <span className="block text-xl font-semibold tabular-nums text-[#0F172A]">{countdown.seconds}</span>
                                                                <span className="text-[10px] font-medium text-[#64748B]">Secs</span>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                /* Results LIVE: Position Holders List */
                                                <div className="space-y-4">
                                                    {schoolWinners.length === 0 ? (
                                                        <div className="p-6 text-center bg-[#F8FAFC] rounded-2xl border border-dashed border-slate-200/90 text-[#64748B] text-xs">
                                                            Position holders for {school.name} will be published shortly.
                                                        </div>
                                                    ) : (
                                                        <>
                                                            {/* First Rank Card */}
                                                            {firstRank && (
                                                                <div className="p-4 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE]/90 text-[#0F172A] flex items-center gap-4">
                                                                    <img
                                                                        src={firstRank.photo}
                                                                        alt={firstRank.studentName}
                                                                        width={64}
                                                                        height={64}
                                                                        className="w-16 h-16 rounded-xl object-cover border border-[#BFDBFE] shrink-0"
                                                                        loading="lazy"
                                                                    />
                                                                    <div className="space-y-1 flex-1 min-w-0">
                                                                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#2572AB] text-white inline-flex items-center gap-1">
                                                                            <Award size={12} aria-hidden="true" />
                                                                            1st Rank Champion
                                                                        </span>
                                                                        <p className="font-semibold text-base text-[#0F172A] truncate">{firstRank.studentName}</p>
                                                                        <p className="text-xs text-[#2572AB] font-semibold tabular-nums">Score: {firstRank.marks}</p>
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Other Position Holders */}
                                                            {otherRanks.length > 0 && (
                                                                <div className="grid grid-cols-2 gap-2.5 pt-1">
                                                                    {otherRanks.map(w => (
                                                                        <div
                                                                            key={w.id}
                                                                            className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/90 flex items-center gap-2.5"
                                                                        >
                                                                            <img
                                                                                src={w.photo}
                                                                                alt={w.studentName}
                                                                                width={40}
                                                                                height={40}
                                                                                className="w-10 h-10 rounded-lg object-cover border border-slate-200/90 shrink-0"
                                                                                loading="lazy"
                                                                            />
                                                                            <div className="min-w-0">
                                                                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#FFFFFF] border border-slate-200/90 text-[#0F172A] tabular-nums">
                                                                                    Rank #{w.rank}
                                                                                </span>
                                                                                <p className="font-semibold text-xs text-[#0F172A] truncate mt-1">{w.studentName}</p>
                                                                                <p className="text-[11px] font-semibold text-[#2572AB] tabular-nums">{w.marks}</p>
                                                                            </div>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )
                ) : (
                    /* Fallback when no participating schools configured */
                    <div className="bg-[#FFFFFF] p-12 rounded-3xl border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] text-center space-y-4">
                        <Award size={44} className="mx-auto text-[#2572AB]" aria-hidden="true" />
                        <h3 className="text-lg font-semibold text-[#0F172A]">
                            Participating Schools &amp; Announcements Coming Soon
                        </h3>
                        <p className="text-[#64748B] text-xs max-w-md mx-auto">
                            The list of participating schools and scholarship publication dates for {activeCampaign.year} will be announced shortly.
                        </p>
                    </div>
                )}

                {/* EXAMINATION HALL MOMENTS GALLERY */}
                {examImages.length > 0 && (
                    <div className="space-y-6 pt-6 border-t border-slate-200/90">
                        <div className="flex items-center gap-3">
                            <div className="p-3 bg-[#EFF6FF] text-[#2572AB] rounded-2xl border border-[#BFDBFE]/80">
                                <Camera size={22} aria-hidden="true" />
                            </div>
                            <div>
                                <h2 className="text-xl font-semibold text-[#0F172A]">Examination Moments &amp; Gallery</h2>
                                <p className="text-xs text-[#64748B]">Glimpses of students appearing in the scholarship talent search examination.</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {examImages.map(img => (
                                <div
                                    key={img.id}
                                    onClick={() => setSelectedExamImage(img)}
                                    className="bg-[#FFFFFF] rounded-3xl border border-slate-200/90 overflow-hidden shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] hover:border-[#2572AB]/40 transition-[border-color,box-shadow] duration-200 cursor-pointer group"
                                >
                                    <div className="aspect-video relative overflow-hidden bg-[#F8FAFC]">
                                        <img
                                            src={img.image}
                                            alt={img.title}
                                            width={640}
                                            height={360}
                                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                                            loading="lazy"
                                        />
                                    </div>
                                    <div className="p-4 space-y-1">
                                        <h3 className="font-semibold text-sm text-[#0F172A] line-clamp-1">{img.title}</h3>
                                        <p className="text-xs text-[#64748B] tabular-nums">{img.schoolName} · Year {img.year}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* LIGHTBOX MODAL FOR EXAM MOMENTS */}
            {selectedExamImage && (
                <div
                    onClick={() => setSelectedExamImage(null)}
                    className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[1200] flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-[#FFFFFF] rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200/90"
                    >
                        <div className="relative aspect-video bg-[#F8FAFC]">
                            <img src={selectedExamImage.image} alt={selectedExamImage.title} className="w-full h-full object-contain" />
                            <button
                                onClick={() => setSelectedExamImage(null)}
                                aria-label="Close image preview"
                                className="absolute top-4 right-4 p-2 bg-[#FFFFFF]/95 hover:bg-[#FFFFFF] text-[#0F172A] border border-slate-200/90 shadow-sm rounded-full transition-colors cursor-pointer"
                            >
                                <X size={20} aria-hidden="true" />
                            </button>
                        </div>
                        <div className="p-6 space-y-2">
                            <h3 className="text-lg font-semibold text-[#0F172A]">{selectedExamImage.title}</h3>
                            <p className="text-xs text-[#64748B] tabular-nums">{selectedExamImage.schoolName} · Session {selectedExamImage.session}</p>
                            {selectedExamImage.description && (
                                <p className="text-sm text-[#475569] pt-2">{selectedExamImage.description}</p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
