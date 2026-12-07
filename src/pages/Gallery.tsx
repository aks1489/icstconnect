import { useState, useEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { animate } from 'animejs'
import { ThinkingOrb } from 'thinking-orbs'
import { supabase } from '../lib/supabase'
import SEOHead from '../components/common/SEOHead'

// Layouts
import CurveRoadLayout from '../components/gallery/layouts/CurveRoadLayout'
import CollageLayout from '../components/gallery/layouts/CollageLayout'
import Scatter3DLayout from '../components/gallery/layouts/Scatter3DLayout'
import BentoFlowLayout from '../components/gallery/layouts/BentoFlowLayout'

interface Category {
    id: string;
    name: string;
    layout_style: string;
}

interface GalleryImage {
    id: string;
    cloudinary_url: string;
    title: string | null;
    description: string | null;
    event_name: string | null;
    event_date: string | null;
    group_cover: boolean;
    categories: string[];
    tags: any[];
}

export default function Gallery() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [images, setImages] = useState<GalleryImage[]>([]);
    const [activeCategoryId, setActiveCategoryId] = useState<string>('all');
    const [loading, setLoading] = useState(true);

    const heroBgRef = useRef<HTMLDivElement>(null);
    const heroContentRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (heroContentRef.current) {
            animate(heroContentRef.current, {
                opacity: [0, 1],
                translateY: [30, 0],
                duration: 800,
                delay: 200,
                ease: 'outCubic'
            });
        }
    }, []);

    useEffect(() => {
        let ticking = false;
        const handleScroll = () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    if (heroBgRef.current) {
                        const scrollY = window.scrollY;
                        const progress = Math.min(1, Math.max(0, scrollY / 400));
                        const y = progress * 200;
                        const opacity = Math.max(0, 1 - progress / 0.6);
                        heroBgRef.current.style.transform = `translate3d(0, ${y}px, 0)`;
                        heroBgRef.current.style.opacity = `${opacity}`;
                    }
                    ticking = false;
                });
                ticking = true;
            }
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [catRes, imgRes] = await Promise.all([
                    supabase.from('gallery_categories').select('*').order('name'),
                    supabase.from('gallery_images').select('*').order('created_at', { ascending: false })
                ]);
                
                if (catRes.error) throw catRes.error;
                if (imgRes.error) throw imgRes.error;

                const dbCategories = catRes.data || [];
                setCategories([{id: 'all', name: 'All Categories', layout_style: 'master'}, ...dbCategories]);
                setImages(imgRes.data || []);
            } catch (error) {
                console.error('Error loading gallery:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const activeCategory = useMemo(() => {
        return categories.find(c => c.id === activeCategoryId) || categories[0];
    }, [categories, activeCategoryId]);

    const filteredImages = useMemo(() => {
        if (activeCategoryId === 'all') return images;
        return images.filter(img => img.categories?.includes(activeCategoryId));
    }, [images, activeCategoryId]);

    return (
        <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] overflow-hidden">
            <SEOHead
                title="Campus Moments & Event Gallery | ICST Chowberia"
                description="Browse photos of classroom activities, computer lab sessions, annual celebrations, scholarship distribution, and workshops at ICST Chowberia."
                canonicalPath="/gallery"
                breadcrumbs={[
                    { name: 'Home', path: '/' },
                    { name: 'Gallery', path: '/gallery' }
                ]}
                schema={{
                    '@context': 'https://schema.org',
                    '@type': 'ImageGallery',
                    name: 'ICST Chowberia Campus Life Gallery',
                    description: 'Photos and event highlights from ICST Chowberia campus.'
                }}
            />
            
            {/* Light Editorial Hero Section */}
            <div className="relative pt-28 pb-14 md:pt-32 md:pb-16 flex items-center justify-center overflow-hidden bg-[#FFFFFF] border-b border-slate-200/90">
                {/* Subtle Architectural Grid Backdrop */}
                <div
                    ref={heroBgRef}
                    className="absolute inset-0 pointer-events-none will-change-transform"
                    aria-hidden="true"
                >
                    <div
                        className="absolute inset-0 opacity-[0.42]"
                        style={{
                            backgroundImage:
                                'linear-gradient(to right, rgba(15, 23, 42, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.035) 1px, transparent 1px)',
                            backgroundSize: '48px 48px',
                            maskImage: 'radial-gradient(ellipse 85% 75% at 50% 35%, black 30%, transparent 100%)'
                        }}
                    />
                </div>

                {/* Content */}
                <div className="relative z-10 text-center px-4 max-w-4xl mx-auto">
                    {/* Visual Breadcrumb Navigation */}
                    <nav aria-label="Breadcrumb" className="mb-5 flex items-center justify-center gap-2 text-xs text-[#64748B]">
                        <Link to="/" className="hover:text-[#2572AB] no-underline transition-colors">Home</Link>
                        <span>/</span>
                        <span className="text-[#0F172A] font-medium">Gallery</span>
                    </nav>

                    <div ref={heroContentRef} style={{ opacity: 0 }}>
                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#EFF6FF] text-[#2572AB] rounded-full text-xs font-medium mb-5 border border-[#BFDBFE]/80">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#2572AB]" aria-hidden="true" />
                            <span>ICST Chowberia · Campus Stories</span>
                        </div>
                        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#0F172A] tracking-[-0.025em] leading-[1.08] mb-5">
                            Campus Life &amp; <span className="text-[#2572AB]">Event Gallery</span>
                        </h1>
                        <p className="text-[#475569] text-base md:text-lg mb-9 max-w-2xl mx-auto leading-relaxed">
                            Immerse yourself in the moments that define our vibrant community. Explore interactive stories, events, and campus life.
                        </p>
                    </div>

                    {/* Filter Pills */}
                    <div className="flex flex-wrap justify-center gap-2.5">
                        {loading ? (
                            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#F8FAFC] border border-slate-200/90">
                                <ThinkingOrb state="working" size={20} theme="light" color="#2572AB" aria-label="Loading gallery categories" />
                                <span className="text-xs font-medium text-[#64748B]">Loading categories...</span>
                            </div>
                        ) : (
                            categories.map(category => (
                                <button
                                    key={category.id}
                                    onClick={() => setActiveCategoryId(category.id)}
                                    className={`px-5 py-2.5 rounded-full text-sm font-semibold transition-[color,background-color,border-color,box-shadow] duration-200 cursor-pointer ${
                                        activeCategoryId === category.id
                                        ? 'bg-[#0F172A] text-white shadow-[0_12px_24px_-10px_rgba(15,23,42,0.28)]'
                                        : 'bg-[#F8FAFC] text-[#475569] hover:bg-[#EFF6FF] hover:text-[#2572AB] border border-slate-200/90 hover:border-[#BFDBFE]/80'
                                    }`}
                                >
                                    {category.name}
                                </button>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Layout Engine */}
            <main className="relative z-20 pb-20">
                {loading ? (
                    <div className="w-full max-w-7xl mx-auto px-4 py-12">
                        <div className="bg-[#FFFFFF] rounded-3xl border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] p-16 flex flex-col items-center justify-center gap-3">
                            <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" aria-label="Loading gallery photos" />
                            <p className="text-sm font-medium text-[#64748B]">Loading campus moments...</p>
                        </div>
                    </div>
                ) : filteredImages.length === 0 ? (
                    <div className="text-center py-32">
                        <p className="text-[#64748B] font-medium text-lg">No photos found in this category.</p>
                    </div>
                ) : (
                    <div>
                        {/* Render based on layout style */}
                        {(activeCategory?.layout_style === 'curve_road') && <CurveRoadLayout images={filteredImages} />}
                        {(activeCategory?.layout_style === 'collage') && <CollageLayout images={filteredImages} />}
                        {(activeCategory?.layout_style === 'scatter_3d') && <Scatter3DLayout images={filteredImages} />}
                        {(activeCategory?.layout_style === 'bento_flow' || activeCategory?.layout_style === 'master') && <BentoFlowLayout images={filteredImages} />}
                    </div>
                )}
            </main>
        </div>
    )
}
