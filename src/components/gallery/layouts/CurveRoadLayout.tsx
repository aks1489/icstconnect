import { useState, useMemo, useEffect, useRef } from 'react'
import { animate } from 'animejs'
import InteractiveImageMarker from '../InteractiveImageMarker'
import { getOptimizedImageUrl } from '../../../lib/cloudinary'

export default function CurveRoadLayout({ images }: { images: any[] }) {
    const [viewMode, setViewMode] = useState<'events' | 'story'>('events');
    const [selectedEvent, setSelectedEvent] = useState<string | null>(null);
    const [expandedImage, setExpandedImage] = useState<any | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // EVENTS VIEW: Group by event name
    const events = useMemo(() => {
        const groups: Record<string, any[]> = {};
        const noEvent: any[] = [];

        images.forEach(img => {
            if (img.event_name) {
                if (!groups[img.event_name]) groups[img.event_name] = [];
                groups[img.event_name].push(img);
            } else {
                noEvent.push(img);
            }
        });

        const sortedEvents = Object.keys(groups).map(name => {
            const groupImages = groups[name];
            let cover = groupImages.find(img => img.group_cover);
            if (!cover) cover = groupImages[0];
            const others = groupImages.filter(img => img.id !== cover.id);

            return {
                name,
                date: cover.event_date ? new Date(cover.event_date) : new Date(cover.created_at || 0),
                cover,
                others
            }
        }).sort((a, b) => b.date.getTime() - a.date.getTime()); 

        return { grouped: sortedEvents, standalone: noEvent };
    }, [images]);

    // STORY VIEW: Flat list sorted by date globally
    const storyImages = useMemo(() => {
        return [...images].sort((a, b) => {
            const dateA = a.event_date ? new Date(a.event_date).getTime() : new Date(a.created_at || 0).getTime();
            const dateB = b.event_date ? new Date(b.event_date).getTime() : new Date(b.created_at || 0).getTime();
            return dateB - dateA;
        });
    }, [images]);

    const getAspectClass = (id: string, index: number) => {
        const num = (id.charCodeAt(0) + index) % 5;
        switch (num) {
            case 0: return 'row-span-2 col-span-1 flex flex-col h-full';
            case 1: return 'col-span-2 row-span-1 flex flex-col h-full';
            case 2: return 'col-span-1 row-span-1 flex flex-col h-full';
            case 3: return 'col-span-1 row-span-1 flex flex-col h-full';
            case 4: return 'row-span-2 col-span-1 flex flex-col h-full';
            default: return 'flex flex-col h-full';
        }
    };

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        if (typeof IntersectionObserver === 'undefined') {
            const items = container.querySelectorAll<HTMLElement>('.curve-reveal');
            items.forEach(el => { el.style.opacity = '1'; el.style.transform = 'none'; });
            return;
        }

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const el = entry.target as HTMLElement;
                    const direction = el.dataset.direction;
                    const isScale = el.dataset.scale === 'true';

                    if (isScale) {
                        animate(el, {
                            opacity: [0, 1],
                            scale: [0.9, 1],
                            duration: 600,
                            ease: 'outCubic'
                        });
                    } else if (direction) {
                        const xOffset = direction === 'left' ? -40 : 40;
                        animate(el, {
                            opacity: [0, 1],
                            translateX: [xOffset, 0],
                            duration: 650,
                            ease: 'outCubic'
                        });
                    } else {
                        animate(el, {
                            opacity: [0, 1],
                            duration: 500,
                            ease: 'outCubic'
                        });
                    }
                    observer.unobserve(el);
                }
            });
        }, { rootMargin: '-40px' });

        const items = container.querySelectorAll('.curve-reveal');
        items.forEach(item => observer.observe(item));

        return () => observer.disconnect();
    }, [viewMode, selectedEvent, events, storyImages]);

    return (
        <div ref={containerRef} className="relative min-h-[60vh] pt-12 pb-20 px-4 max-w-6xl mx-auto overflow-hidden">
            
            {/* View Mode Toggle */}
            <div className="flex justify-center mb-20 relative z-20">
                <div className="bg-[#FFFFFF] p-1.5 rounded-full shadow-sm border border-slate-200/90 flex items-center gap-1">
                    <button 
                        onClick={() => { setViewMode('events'); setSelectedEvent(null); }}
                        className={`px-6 py-2 rounded-full text-sm font-semibold transition-colors duration-300 cursor-pointer ${viewMode === 'events' ? 'bg-[#2572AB] text-white shadow-xs' : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'}`}
                    >
                        Event Stacks
                    </button>
                    <button 
                        onClick={() => { setViewMode('story'); setSelectedEvent(null); }}
                        className={`px-6 py-2 rounded-full text-sm font-semibold transition-colors duration-300 cursor-pointer ${viewMode === 'story' ? 'bg-[#2572AB] text-white shadow-xs' : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'}`}
                    >
                        Story Timeline
                    </button>
                </div>
            </div>

            {/* The SVG Road Curve (Aesthetic Background) */}
            <div className="absolute inset-0 pointer-events-none opacity-25 mt-20">
                <svg viewBox="0 0 1000 2000" preserveAspectRatio="xMidYMin slice" className="w-full h-[200%] stroke-[#2572AB]/30 fill-transparent stroke-[3] stroke-dasharray-[10,10]">
                    <path d="M 500 0 C 800 200, 200 400, 500 600 C 800 800, 200 1000, 500 1200 C 800 1400, 200 1600, 500 1800 C 800 2000, 200 2200, 500 2400" />
                </svg>
            </div>

            <div className="relative z-10 flex flex-col gap-32">

                {/* ===================== VIEW MODE: EVENTS ===================== */}
                {viewMode === 'events' && events.grouped.map((event, index) => {
                    const isLeft = index % 2 === 0;
                    const isSelected = selectedEvent === event.name;

                    return (
                        <div key={event.name} className="relative w-full scroll-mt-24" id={`event-${event.name.replace(/\s+/g, '-')}`}>
                            {!isSelected ? (
                                <div 
                                    key="collapsed"
                                    className={`flex flex-col md:flex-row items-center gap-8 ${isLeft ? 'md:flex-row' : 'md:flex-row-reverse'} animate-in fade-in duration-300`}
                                >
                                    <div 
                                        data-direction={isLeft ? 'left' : 'right'}
                                        style={{ opacity: 0, transform: `translateX(${isLeft ? -40 : 40}px)` }}
                                        className={`curve-reveal w-full md:w-1/2 flex flex-col ${isLeft ? 'md:items-end md:text-right' : 'md:items-start md:text-left'} text-center`}
                                    >
                                        <h3 className="text-3xl font-semibold text-[#0F172A] mb-2">{event.name}</h3>
                                        {event.cover.event_date && (
                                            <p className="text-[#2572AB] font-medium font-mono text-sm mb-4">
                                                {new Date(event.cover.event_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                                            </p>
                                        )}
                                        <p className="text-[#475569] max-w-sm">
                                            {event.cover.description || 'Explore the moments captured during this amazing event.'}
                                        </p>
                                        <button 
                                            onClick={() => {
                                                setSelectedEvent(event.name);
                                                setTimeout(() => {
                                                    const el = document.getElementById(`event-${event.name.replace(/\s+/g, '-')}`);
                                                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                                }, 100);
                                            }}
                                            className="mt-6 px-6 py-2.5 bg-[#2572AB] hover:bg-[#1E5E91] text-white rounded-full text-sm font-semibold transition-colors shadow-sm cursor-pointer"
                                        >
                                            View Gallery ({event.others.length + 1} photos)
                                        </button>
                                    </div>

                                    <div className="w-full md:w-1/2 flex justify-center perspective-1000 mt-8 md:mt-0 px-4 md:px-0">
                                        <div 
                                            className="relative w-[90%] sm:w-full max-w-md aspect-[4/3] mx-auto cursor-pointer group"
                                            onClick={() => {
                                                setSelectedEvent(event.name);
                                                setTimeout(() => {
                                                    const el = document.getElementById(`event-${event.name.replace(/\s+/g, '-')}`);
                                                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                                }, 100);
                                            }}
                                        >
                                            {event.others.slice(0, 3).map((_, i) => (
                                                <div 
                                                    key={i}
                                                    className="absolute inset-0 bg-[#FFFFFF] rounded-2xl shadow-lg border border-slate-200/90 transition-transform duration-500 group-hover:-translate-y-2"
                                                    style={{
                                                        transform: `rotate(${(i + 1) * 4 * (isLeft ? 1 : -1)}deg) translateX(${(i + 1) * 10}px)`,
                                                        zIndex: 10 - i
                                                    }}
                                                ></div>
                                            ))}
                                            <div className="absolute inset-0 z-20 rounded-2xl overflow-hidden shadow-xl border-4 border-[#FFFFFF] ring-1 ring-slate-200/90 transition-transform duration-500 group-hover:scale-[1.02] group-hover:-translate-y-2">
                                                <img src={getOptimizedImageUrl(event.cover.cloudinary_url, 800)} alt={event.name} className="w-full h-full object-cover" />
                                                <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/70 to-transparent flex items-end p-6">
                                                    <span className="text-white font-semibold text-lg drop-shadow-sm">{event.cover.title || 'Cover Photo'}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div 
                                    key="expanded"
                                    className="w-full bg-[#FFFFFF] rounded-3xl shadow-xl border border-slate-200/90 max-h-[75vh] overflow-y-auto custom-scrollbar relative animate-in fade-in slide-in-from-bottom-4 duration-300"
                                >
                                    <div className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-md px-6 md:px-10 pt-6 md:pt-10 pb-4 border-b border-slate-200/90 flex flex-col md:flex-row justify-between md:items-center gap-4">
                                        <div>
                                            <h4 className="text-3xl font-semibold text-[#0F172A] mb-2">{event.name}</h4>
                                            <p className="text-sm text-[#475569]">{event.others.length + 1} photos • Click any thumbnail to view full details</p>
                                        </div>
                                        <button 
                                            onClick={() => {
                                                setSelectedEvent(null);
                                                setTimeout(() => {
                                                    const el = document.getElementById(`event-${event.name.replace(/\s+/g, '-')}`);
                                                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                                }, 100);
                                            }} 
                                            className="self-start md:self-auto text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] font-semibold bg-[#FFFFFF] border border-slate-200/90 px-5 py-2 rounded-full text-sm shadow-xs transition-colors cursor-pointer"
                                        >
                                            Collapse Gallery
                                        </button>
                                    </div>
                                    
                                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4 auto-rows-[120px] md:auto-rows-[160px] grid-flow-dense mt-4 px-6 md:px-10 pb-10">
                                        {[event.cover, ...event.others].map((img, idx) => (
                                            <div 
                                                key={img.id} 
                                                className={`rounded-xl overflow-hidden shadow-xs cursor-pointer hover:shadow-lg hover:scale-[1.02] transition-[transform,box-shadow] bg-[#F8FAFC] border border-slate-200/90 ${getAspectClass(img.id, idx)}`}
                                                onClick={() => setExpandedImage(img)}
                                            >
                                                <img src={getOptimizedImageUrl(img.cloudinary_url, 600)} alt="Thumbnail" className="w-full h-full object-cover" />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
                {viewMode === 'events' && events.standalone.length > 0 && (
                    <div className="mt-20 border-t border-slate-200/90 pt-20">
                        <h3 className="text-2xl font-semibold text-center mb-12 text-[#475569]">Other Moments</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {events.standalone.map(img => (
                                <div 
                                    key={img.id}
                                    data-scale="true"
                                    style={{ opacity: 0, transform: 'scale(0.9)' }}
                                    className="curve-reveal rounded-xl overflow-hidden aspect-[4/3] md:aspect-square shadow-sm hover:shadow-lg transition-shadow duration-300 cursor-pointer bg-[#F8FAFC] border border-slate-200/90"
                                    onClick={() => setExpandedImage(img)}
                                >
                                    <img src={getOptimizedImageUrl(img.cloudinary_url, 400)} alt="Thumbnail" className="w-full h-full object-cover" />
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* ===================== VIEW MODE: STORY (Chronological Flat View) ===================== */}
                {viewMode === 'story' && storyImages.map((img, index) => {
                    const isLeft = index % 2 === 0;

                    return (
                        <div 
                            key={img.id} 
                            className={`flex flex-col md:flex-row items-center gap-8 ${isLeft ? 'md:flex-row' : 'md:flex-row-reverse'} relative z-20`}
                        >
                            {/* Text Info */}
                            <div 
                                data-direction={isLeft ? 'left' : 'right'}
                                style={{ opacity: 0, transform: `translateX(${isLeft ? -40 : 40}px)` }}
                                className={`curve-reveal w-full md:w-1/2 flex flex-col ${isLeft ? 'md:items-end md:text-right' : 'md:items-start md:text-left'} text-center`}
                            >
                                {img.event_name && (
                                    <div className={`flex w-full mb-3 ${isLeft ? 'md:justify-end justify-center' : 'md:justify-start justify-center'}`}>
                                        <span className="text-[10px] uppercase font-semibold tracking-widest text-[#2572AB] bg-[#EFF6FF] border border-[#BFDBFE] px-3 py-1 rounded-full shadow-2xs">
                                            {img.event_name}
                                        </span>
                                    </div>
                                )}
                                <h3 className="text-3xl font-semibold text-[#0F172A] mb-2">
                                    {img.title || 'Captured Moment'}
                                </h3>
                                {(img.event_date || img.created_at) && (
                                    <p className="text-[#475569] font-medium font-mono text-sm mb-4">
                                        {new Date(img.event_date || img.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                                    </p>
                                )}
                                {img.description && (
                                    <p className="text-[#475569] max-w-sm text-sm">
                                        {img.description}
                                    </p>
                                )}
                            </div>

                            {/* Single Image Frame */}
                            <div className="w-full md:w-1/2 flex justify-center perspective-1000 mt-6 md:mt-0 px-4 md:px-0">
                                <div 
                                    className="relative w-[90%] sm:w-[80%] md:w-[90%] max-w-md aspect-[4/3] mx-auto cursor-pointer group"
                                    onClick={() => setExpandedImage(img)}
                                >
                                    <div className={`absolute inset-0 bg-[#FFFFFF] border border-slate-200/90 rounded-2xl shadow-lg -z-10 transition-transform duration-500 ${isLeft ? 'rotate-2 group-hover:rotate-6' : '-rotate-2 group-hover:-rotate-6'}`}></div>
                                    <div className="absolute inset-0 z-20 rounded-2xl overflow-hidden shadow-xl border-4 border-[#FFFFFF] ring-1 ring-slate-200/90 transition-transform duration-500 group-hover:scale-[1.02] group-hover:-translate-y-2">
                                        <img src={getOptimizedImageUrl(img.cloudinary_url, 800)} alt={img.title || 'Story Moment'} className="w-full h-full object-cover" />
                                        <div className="absolute inset-0 bg-[#0F172A]/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center backdrop-blur-[2px]">
                                            <span className="text-white text-sm font-semibold uppercase tracking-widest border-2 border-white/60 px-6 py-2 rounded-full">Explore Picture</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}

            </div>

            {/* Lightbox Overlay for Expanded Image Details */}
            {expandedImage && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setExpandedImage(null)}></div>
                    <div className="relative w-full max-w-6xl bg-[#FFFFFF] rounded-3xl shadow-[0_24px_56px_-16px_rgba(15,23,42,0.28)] overflow-hidden flex flex-col md:flex-row max-h-[90vh] border border-slate-200/90 animate-in zoom-in-95 duration-200">
                        <button 
                            onClick={() => setExpandedImage(null)} 
                            className="absolute top-4 right-4 z-50 p-2 bg-[#FFFFFF] border border-slate-200/90 text-[#0F172A] rounded-full hover:bg-[#F8FAFC] transition-colors shadow-sm cursor-pointer"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                        </button>
                        
                        <div className="w-full md:w-3/5 h-[40vh] sm:h-[50vh] md:h-auto bg-[#F8FAFC] flex items-center justify-center relative p-2 md:p-8">
                            <InteractiveImageMarker 
                                src={getOptimizedImageUrl(expandedImage.cloudinary_url, 1200)} 
                                alt={expandedImage.title || ''} 
                                tags={expandedImage.tags || []} 
                            />
                        </div>
                        
                        <div className="w-full md:w-2/5 p-6 md:p-8 flex flex-col overflow-y-auto bg-[#FFFFFF] min-h-[30vh]">
                            <div className="mb-4">
                                {(expandedImage.event_name || expandedImage.event_date || expandedImage.created_at) && (
                                    <span className="text-xs font-semibold uppercase tracking-wider text-[#2572AB] block mb-3 bg-[#EFF6FF] w-max px-3 py-1.5 rounded-full border border-[#BFDBFE]">
                                        {expandedImage.event_name ? `${expandedImage.event_name}` : 'Moment'}
                                        {' • '}
                                        {new Date(expandedImage.event_date || expandedImage.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                    </span>
                                )}
                                <h3 className="text-3xl font-semibold text-[#0F172A] leading-tight">
                                    {expandedImage.title || 'Untitled Moment'}
                                </h3>
                            </div>
                            
                            <p className="text-[#475569] leading-relaxed whitespace-pre-wrap flex-grow mt-4">
                                {expandedImage.description || 'Explore the interactive tags in the photo to look at specific details!'}
                            </p>
                            
                            {expandedImage.categories && expandedImage.categories.length > 0 && (
                                <div className="mt-8 pt-6 border-t border-slate-200/90 flex gap-2 flex-wrap">
                                    <span className="text-[10px] text-[#475569] uppercase tracking-widest block w-full mb-1">Tags</span>
                                    {expandedImage.categories.slice(0,3).map((_: string, i: number) => (
                                        <span key={i} className="text-xs bg-[#F8FAFC] text-[#475569] border border-slate-200/90 px-3 py-1 rounded">Category Info</span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
