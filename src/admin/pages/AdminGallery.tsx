import { useState, useEffect, useRef, useMemo } from 'react'
import { supabase } from '../../lib/supabase'
import { uploadToCloudinary, getOptimizedImageUrl } from '../../lib/cloudinary'
import {
    IconPlus as Plus,
    IconPhoto as ImageIcon,
    IconTrash as Trash2,
    IconFolderPlus as FolderPlus,
    IconCircleCheck as CheckCircle2,
    IconEdit as Edit2,
    IconX as X,
    IconDeviceFloppy as Save,
    IconCopy as Copy,
    IconExternalLink as ExternalLink,
    IconAlertTriangle as AlertTriangle
} from '@tabler/icons-react'
import ImageTagger, { type ImageTag } from '../../components/admin/ImageTagger'
import { ThinkingOrb } from 'thinking-orbs'
import { useToast } from '../../contexts/ToastContext'
import ConfirmDialog from '../../components/ui/ConfirmDialog'

const GALLERY_RLS_FIX_SQL = `-- Run in Supabase SQL Editor (Dashboard > SQL Editor > New Query > Paste & Run)
ALTER TABLE public.gallery_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_images ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow admin write access on gallery_categories" ON public.gallery_categories;
DROP POLICY IF EXISTS "Allow admin write access on gallery_images" ON public.gallery_images;
DROP POLICY IF EXISTS "Allow admin and super_admin write access on gallery_categories" ON public.gallery_categories;
DROP POLICY IF EXISTS "Allow admin and super_admin write access on gallery_images" ON public.gallery_images;

CREATE POLICY "Allow admin and super_admin write access on gallery_categories" 
    ON public.gallery_categories FOR ALL 
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role IN ('admin', 'super_admin')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role IN ('admin', 'super_admin')
        )
    );

CREATE POLICY "Allow admin and super_admin write access on gallery_images" 
    ON public.gallery_images FOR ALL 
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role IN ('admin', 'super_admin')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role IN ('admin', 'super_admin')
        )
    );`;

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
    tags: ImageTag[];
}

export default function AdminGallery() {
    const { showToast } = useToast()
    const [confirmModal, setConfirmModal] = useState<{
        isOpen: boolean
        title: string
        description: string
        confirmLabel: string
        variant: 'danger' | 'warning' | 'primary'
        action: () => Promise<void>
    } | null>(null)
    const [isConfirmLoading, setIsConfirmLoading] = useState(false)
    const [categories, setCategories] = useState<Category[]>([]);
    const [images, setImages] = useState<GalleryImage[]>([]);
    const [loading, setLoading] = useState(true);

    // New Category Form
    const [isCreatingCategory, setIsCreatingCategory] = useState(false);
    const [newCatName, setNewCatName] = useState('');
    const [newCatStyle, setNewCatStyle] = useState('collage');

    // Upload Form State
    const [isUploading, setIsUploading] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [showRlsModal, setShowRlsModal] = useState(false);
    const [copiedSql, setCopiedSql] = useState(false);
    
    // Shared Form Fields (used for Upload & Edit)
    const [uploadCategories, setUploadCategories] = useState<string[]>([]);
    const [eventName, setEventName] = useState('');
    const [isNewEvent, setIsNewEvent] = useState(false);
    const [eventDate, setEventDate] = useState('');
    const [isGroupCover, setIsGroupCover] = useState(false);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [imageTags, setImageTags] = useState<ImageTag[]>([]);
    
    // Edit Modal State
    const [editingImage, setEditingImage] = useState<GalleryImage | null>(null);
    const [isSavingEdit, setIsSavingEdit] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);

    // Unique Event Names from uploaded images
    const existingEvents = useMemo(() => {
        const events = new Set(images.map(img => img.event_name).filter(Boolean));
        return Array.from(events) as string[];
    }, [images]);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [catRes, imgRes] = await Promise.all([
                supabase.from('gallery_categories').select('*').order('name'),
                supabase.from('gallery_images').select('*').order('created_at', { ascending: false })
            ]);

            if (catRes.error) throw catRes.error;
            if (imgRes.error) throw imgRes.error;

            setCategories(catRes.data || []);
            setImages(imgRes.data || []);
        } catch (error: any) {
            console.error('Error fetching gallery data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateCategory = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const { data, error } = await supabase
                .from('gallery_categories')
                .insert([{ name: newCatName, layout_style: newCatStyle }])
                .select()
                .single();

            if (error) throw error;
            setCategories([...categories, data].sort((a, b) => a.name.localeCompare(b.name)));
            setIsCreatingCategory(false);
            setNewCatName('');
            showToast('Category created successfully!', 'success');
        } catch (error: any) {
            const isRls = error?.message?.toLowerCase().includes('row-level security') || error?.message?.toLowerCase().includes('violates');
            if (isRls) {
                setShowRlsModal(true);
            }
            showToast('Failed to create category: ' + error.message, 'error');
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setSelectedFile(file);
        setPreviewUrl(URL.createObjectURL(file));
        // Reset fields for new upload
        resetFormFields();
    };

    const resetFormFields = () => {
        setUploadCategories([]);
        setEventName('');
        setIsNewEvent(false);
        setEventDate('');
        setIsGroupCover(false);
        setTitle('');
        setDescription('');
        setImageTags([]);
    };

    const toggleUploadCategory = (catId: string) => {
        setUploadCategories(prev => 
            prev.includes(catId) ? prev.filter(id => id !== catId) : [...prev, catId]
        );
    };

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedFile) return;

        try {
            setIsUploading(true);

            // 1. Upload to Cloudinary
            const cloudRes = await uploadToCloudinary(selectedFile);

            // 2. Save metadata to Supabase
            const { data, error } = await supabase.from('gallery_images').insert({
                cloudinary_url: cloudRes.url,
                cloudinary_public_id: cloudRes.public_id,
                categories: uploadCategories,
                event_name: eventName || null,
                event_date: eventDate || null,
                group_cover: isGroupCover,
                title: title || null,
                description: description || null,
                tags: imageTags
            }).select('*').single();

            if (error) throw error;

            // Update UI
            setImages([data, ...images]);
            setPreviewUrl(null);
            setSelectedFile(null);
            resetFormFields();
            if (fileInputRef.current) fileInputRef.current.value = '';
            showToast('Image uploaded successfully!', 'success');

        } catch (error: any) {
            const isRls = error?.message?.toLowerCase().includes('row-level security') || error?.message?.toLowerCase().includes('violates');
            if (isRls) {
                setShowRlsModal(true);
            }
            showToast('Upload failed: ' + error.message, 'error');
        } finally {
            setIsUploading(false);
        }
    };

    const handleDelete = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        setConfirmModal({
            isOpen: true,
            title: 'Delete Image',
            description: 'Are you sure you want to delete this image? This action cannot be undone.',
            confirmLabel: 'Delete Image',
            variant: 'danger',
            action: async () => {
                setIsConfirmLoading(true);
                try {
                    const { error } = await supabase.from('gallery_images').delete().eq('id', id);
                    if (error) throw error;
                    setImages(images.filter(img => img.id !== id));
                    showToast('Image deleted successfully', 'info');
                } catch (error: any) {
                    showToast('Failed to delete: ' + error.message, 'error');
                } finally {
                    setIsConfirmLoading(false);
                    setConfirmModal(null);
                }
            }
        });
    };

    const openEditModal = (img: GalleryImage) => {
        setEditingImage(img);
        setUploadCategories(img.categories || []);
        setEventName(img.event_name || '');
        setIsNewEvent(img.event_name && !existingEvents.includes(img.event_name) ? true : false);
        setEventDate(img.event_date || '');
        setIsGroupCover(img.group_cover);
        setTitle(img.title || '');
        setDescription(img.description || '');
        setImageTags(img.tags || []);
    };

    const handleSaveEdit = async () => {
        if (!editingImage) return;
        try {
            setIsSavingEdit(true);
            const { data, error } = await supabase.from('gallery_images').update({
                categories: uploadCategories,
                event_name: eventName || null,
                event_date: eventDate || null,
                group_cover: isGroupCover,
                title: title || null,
                description: description || null,
                tags: imageTags
            }).eq('id', editingImage.id).select('*').single();

            if (error) throw error;

            // Update images list
            setImages(images.map(img => img.id === data.id ? data : img));
            setEditingImage(null);
            resetFormFields();
            showToast('Image metadata updated!', 'success');
        } catch (error: any) {
            const isRls = error?.message?.toLowerCase().includes('row-level security') || error?.message?.toLowerCase().includes('violates');
            if (isRls) {
                setShowRlsModal(true);
            }
            showToast('Save failed: ' + error.message, 'error');
        } finally {
            setIsSavingEdit(false);
        }
    };

    const renderFormFields = () => (
        <div className="space-y-4">
            {/* Categories */}
            <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-2">Sections / Categories (Required)</label>
                <div className="flex flex-wrap gap-2">
                    {categories.map(c => (
                        <button
                            key={c.id} type="button"
                            onClick={() => toggleUploadCategory(c.id)}
                            className={`text-xs px-3 py-1.5 rounded-full border transition-colors flex items-center gap-1 cursor-pointer ${uploadCategories.includes(c.id) ? 'bg-[#EFF6FF] border-[#BFDBFE]/90 text-[#2572AB] font-medium' : 'bg-[#FFFFFF] border-slate-200/90 text-[#475569] hover:bg-[#F8FAFC]'}`}
                        >
                            {uploadCategories.includes(c.id) && <CheckCircle2 size={12} />}
                            {c.name}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-medium text-[#0F172A] mb-1">Title (Optional)</label>
                        <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-full text-sm rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] px-3 py-2 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none" placeholder="Image Title" />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-[#0F172A] mb-1">Image Date (Optional)</label>
                        <input type="date" value={eventDate} onChange={e => setEventDate(e.target.value)} className="w-full text-sm rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] px-3 py-2 focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none" />
                    </div>
                </div>
                <div>
                    <label className="block text-xs font-medium text-[#0F172A] mb-1">Description (Optional)</label>
                    <textarea value={description} onChange={e => setDescription(e.target.value)} className="w-full text-sm rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] px-3 py-2 h-16 resize-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none" placeholder="Brief description..." />
                </div>
            </div>

            {/* Event Grouping Toggle */}
            <div className="flex items-center gap-2 pt-2">
                <input 
                    type="checkbox" 
                    id="isEventToggle"
                    checked={!!eventName || isNewEvent} 
                    onChange={e => {
                        if (e.target.checked) {
                            if (existingEvents.length > 0) {
                                setIsNewEvent(false);
                                setEventName(existingEvents[0]);
                            } else {
                                setIsNewEvent(true);
                            }
                        } else {
                            setIsNewEvent(false);
                            setEventName('');
                            setIsGroupCover(false);
                        }
                    }}
                    className="rounded text-[#2572AB] focus:ring-[#2572AB] cursor-pointer w-4 h-4" 
                />
                <label htmlFor="isEventToggle" className="text-sm font-semibold text-[#0F172A] cursor-pointer">
                    Link image to an Event
                </label>
            </div>

            {/* Event Grouping */}
            {(!!eventName || isNewEvent) && (
                <div className="p-4 bg-[#EFF6FF] border border-[#BFDBFE]/90 rounded-xl space-y-4">
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <h4 className="text-xs font-semibold text-[#2572AB] uppercase tracking-wider">Event Grouping</h4>
                            <button type="button" onClick={() => setIsNewEvent(!isNewEvent)} className="text-[10px] bg-[#FFFFFF] border border-[#BFDBFE]/90 text-[#2572AB] px-2.5 py-1 rounded-lg hover:bg-[#2572AB] hover:text-white transition-colors font-semibold cursor-pointer">
                                {isNewEvent ? 'Select Existing Event' : '+ Create New Event'}
                            </button>
                        </div>
                        <p className="text-[10px] text-[#475569] leading-tight">If part of an event, images sharing the same Event Name will be grouped together.</p>
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                        <div>
                            <label className="block text-xs text-[#0F172A] font-medium mb-1">Event Name (Required)</label>
                            {isNewEvent || existingEvents.length === 0 ? (
                                <input type="text" value={eventName} onChange={e => setEventName(e.target.value)} className="w-full text-sm rounded-lg border border-[#BFDBFE]/90 px-3 py-1.5 focus:ring-2 focus:ring-[#2572AB]/20 focus:border-[#2572AB] bg-[#FFFFFF] text-[#0F172A] outline-none" placeholder="e.g. Annual Fest" />
                            ) : (
                                <select value={eventName} onChange={e => setEventName(e.target.value)} className="w-full text-sm rounded-lg border border-[#BFDBFE]/90 px-3 py-1.5 focus:ring-2 focus:ring-[#2572AB]/20 focus:border-[#2572AB] bg-[#FFFFFF] text-[#0F172A] outline-none">
                                    <option value="">-- Select Event --</option>
                                    {existingEvents.map(evt => (
                                        <option key={evt} value={evt}>{evt}</option>
                                    ))}
                                </select>
                            )}
                        </div>
                    </div>
                    <label className="flex items-center gap-2 mt-2 cursor-pointer group w-max">
                        <input type="checkbox" checked={isGroupCover} onChange={e => setIsGroupCover(e.target.checked)} className="rounded text-[#2572AB] border-[#BFDBFE] focus:ring-[#2572AB]" />
                        <span className="text-xs text-[#0F172A] font-medium group-hover:text-[#2572AB] transition-colors">Set as Event Cover</span>
                    </label>
                </div>
            )}
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Gallery Management</h2>
                    <p className="text-[#475569] text-sm">Upload images, manage categories, and edit gallery contents.</p>
                </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                
                {/* Left Column: Forms */}
                <div className="space-y-6">
                    
                    {/* Categories Manager */}
                    <div className="bg-[#FFFFFF] p-5 rounded-2xl shadow-sm border border-slate-200/90">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-semibold text-[#0F172A] flex items-center gap-2">
                                <FolderPlus size={18} className="text-[#2572AB]" />
                                Categories & Styles
                            </h3>
                            <button 
                                onClick={() => setIsCreatingCategory(!isCreatingCategory)}
                                className="text-xs text-[#2572AB] font-medium hover:underline cursor-pointer"
                            >
                                {isCreatingCategory ? 'Cancel' : '+ New Category'}
                            </button>
                        </div>

                        {isCreatingCategory && (
                            <form onSubmit={handleCreateCategory} className="mb-4 bg-[#F8FAFC] p-3 rounded-xl border border-slate-200/90 text-sm space-y-3">
                                <div>
                                    <label className="block text-xs text-[#475569] mb-1">Category Name</label>
                                    <input 
                                        type="text" required value={newCatName} onChange={e => setNewCatName(e.target.value)}
                                        className="w-full rounded-lg border border-slate-200/90 px-3 py-1.5 bg-[#FFFFFF] text-[#0F172A] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none" placeholder="e.g. Graduation 2026"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs text-[#475569] mb-1">Creative Layout Rule</label>
                                    <select 
                                        value={newCatStyle} onChange={e => setNewCatStyle(e.target.value)}
                                        className="w-full rounded-lg border border-slate-200/90 px-3 py-1.5 bg-[#FFFFFF] text-[#0F172A] focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 outline-none"
                                    >
                                        <option value="collage">Masonry Collage (Dynamic Grid)</option>
                                        <option value="curve_road">Curve Road (Timeline)</option>
                                        <option value="scatter_3d">Scatter 3D (Floating Interactive)</option>
                                        <option value="bento_flow">Bento Flow (Asymmetrical Box Mix)</option>
                                    </select>
                                </div>
                                <button type="submit" className="w-full bg-[#2572AB] hover:bg-[#1E5E91] text-white rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer">Save Category</button>
                            </form>
                        )}

                        <div className="flex flex-wrap gap-2">
                            {categories.map(c => (
                                <div key={c.id} className="text-xs px-2.5 py-1 bg-[#F8FAFC] border border-slate-200/90 rounded-md text-[#0F172A] flex flex-col">
                                    <span className="font-semibold">{c.name}</span>
                                    <span className="text-[10px] text-slate-500 capitalize">{c.layout_style.replace('_', ' ')}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Image Upload Form */}
                    <div className="bg-[#FFFFFF] p-5 rounded-2xl shadow-sm border border-slate-200/90">
                        <h3 className="font-semibold text-[#0F172A] flex items-center gap-2 mb-4">
                            <ImageIcon size={18} className="text-[#2572AB]" />
                            Upload New Image
                        </h3>

                        <form onSubmit={handleUpload} className="space-y-4">
                            
                            {/* File Selection */}
                            {!previewUrl ? (
                                <div 
                                    onClick={() => fileInputRef.current?.click()}
                                    className="border-2 border-dashed border-slate-200/90 bg-[#F8FAFC] rounded-xl p-8 text-center cursor-pointer hover:border-[#2572AB]/50 hover:bg-[#EFF6FF]/40 transition-colors"
                                >
                                    <Plus className="mx-auto text-[#2572AB] mb-2" size={24} />
                                    <p className="text-sm font-medium text-[#0F172A]">Click to select image</p>
                                    <p className="text-xs text-[#475569] mt-1">High-res supported (Cloudinary optimized)</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-medium text-[#475569]">Image Selected</span>
                                        <button type="button" onClick={() => { setPreviewUrl(null); resetFormFields(); }} className="text-xs text-red-600 hover:underline cursor-pointer">Remove</button>
                                    </div>
                                    <ImageTagger 
                                        imageUrl={previewUrl}
                                        initialTags={imageTags}
                                        onChange={setImageTags}
                                    />
                                </div>
                            )}

                            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileSelect} />

                            {previewUrl && (
                                <div className="space-y-4">
                                    {renderFormFields()}

                                    <button 
                                        type="submit" 
                                        disabled={isUploading || uploadCategories.length === 0}
                                        className="w-full bg-[#0F172A] text-white rounded-xl py-3 text-sm font-semibold hover:bg-[#2572AB] disabled:opacity-50 transition-colors flex justify-center items-center gap-2 cursor-pointer"
                                    >
                                        {isUploading ? (
                                            <>
                                                <ThinkingOrb state="working" size={20} theme="light" color="#FFFFFF" />
                                                Uploading to Cloud...
                                            </>
                                        ) : 'Upload & Publish Image'}
                                    </button>
                                    {uploadCategories.length === 0 && <p className="text-center text-red-600 text-[10px]">Please select at least one category.</p>}
                                </div>
                            )}

                        </form>
                    </div>

                </div>

                {/* Right Column: Image Grid */}
                <div className="lg:col-span-2">
                    <div className="bg-[#FFFFFF] p-5 rounded-2xl shadow-sm border border-slate-200/90 h-[calc(100vh-140px)] overflow-y-auto w-full">
                        <div className="flex items-center justify-between mb-4 sticky top-0 bg-[#FFFFFF] z-10 pb-2 border-b border-slate-100">
                            <h3 className="font-semibold text-[#0F172A]">Uploaded Images</h3>
                            <span className="text-xs bg-[#EFF6FF] border border-[#BFDBFE]/90 text-[#2572AB] font-semibold px-2.5 py-1 rounded-full tabular-nums">{images.length} Total</span>
                        </div>

                        {loading ? (
                            <div className="py-16 flex flex-col items-center justify-center gap-3">
                                <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
                                <p className="text-sm font-medium text-[#475569]">Loading gallery images...</p>
                            </div>
                        ) : images.length === 0 ? (
                            <div className="text-center py-20 text-[#475569] flex flex-col items-center">
                                <ImageIcon size={48} className="opacity-20 mb-3" />
                                <p>No images uploaded yet.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                                {images.map(img => (
                                    <div 
                                        key={img.id} 
                                        className="group relative rounded-xl overflow-hidden aspect-square border border-slate-200/90 shadow-sm bg-[#F8FAFC] cursor-pointer"
                                        onClick={() => openEditModal(img)}
                                    >
                                        <img 
                                            src={getOptimizedImageUrl(img.cloudinary_url, 400)} 
                                            alt={img.title || 'Gallery image'}
                                            className="w-full h-full object-cover"
                                            loading="lazy"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent flex flex-col justify-end p-3">
                                            {img.event_name && (
                                                <div className="absolute top-2 left-2 right-2 flex justify-between">
                                                    <span className="text-[9px] bg-[#2572AB] text-white px-1.5 py-0.5 rounded shadow-sm truncate max-w-[70%]">
                                                        Event: {img.event_name}
                                                    </span>
                                                    {img.group_cover && <span className="text-[9px] bg-amber-500 text-white px-1.5 py-0.5 rounded shadow-sm">Cover</span>}
                                                </div>
                                            )}
                                            
                                            {/* Hover Actions */}
                                            <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button 
                                                    onClick={(e) => handleDelete(img.id, e)}
                                                    className="w-8 h-8 bg-red-600 hover:bg-red-700 rounded flex items-center justify-center text-white transition-colors cursor-pointer"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>

                                            <h4 className="text-white text-sm font-semibold truncate mb-1">{img.title || 'Untitled'}</h4>
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                {/* Represent attached categories */}
                                                {img.categories.map(catId => {
                                                    const catName = categories.find(c => c.id === catId)?.name || 'Unknown';
                                                    return (
                                                        <span key={catId} className="text-[9px] bg-[#FFFFFF]/90 border border-white text-[#0F172A] font-medium px-1.5 py-0.5 rounded">
                                                            {catName}
                                                        </span>
                                                    )
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

            </div>

            {/* Edit Image Modal */}
            {editingImage && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setEditingImage(null)}></div>
                    <div className="relative bg-[#FFFFFF] border border-slate-200/90 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                        <div className="p-4 border-b border-slate-200/90 flex justify-between items-center sticky top-0 bg-[#FFFFFF] z-20">
                            <h3 className="font-semibold text-[#0F172A] flex items-center gap-2">
                                <Edit2 size={18} className="text-[#2572AB]" />
                                Edit Image Details
                            </h3>
                            <button onClick={() => setEditingImage(null)} className="p-1 hover:bg-[#F8FAFC] rounded-lg transition-colors cursor-pointer">
                                <X size={20} className="text-[#475569]" />
                            </button>
                        </div>
                        
                        <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
                            {/* Left: Tagger / Preview */}
                            <div className="space-y-4">
                                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Image Content & Tags</h4>
                                <div className="bg-[#F8FAFC] border border-slate-200/90 rounded-xl overflow-hidden p-2">
                                    <ImageTagger 
                                        imageUrl={getOptimizedImageUrl(editingImage.cloudinary_url, 800)}
                                        initialTags={imageTags}
                                        onChange={setImageTags}
                                    />
                                </div>
                            </div>

                            {/* Right: Metadata Form */}
                            <div className="space-y-6">
                                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Metadata</h4>
                                {renderFormFields()}
                            </div>
                        </div>

                        <div className="p-4 border-t border-slate-200/90 bg-[#F8FAFC] flex justify-end gap-3 sticky bottom-0 z-20">
                            <button 
                                onClick={() => setEditingImage(null)}
                                className="px-5 py-2.5 text-sm font-semibold text-[#475569] bg-[#FFFFFF] border border-slate-200/90 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={handleSaveEdit}
                                disabled={isSavingEdit || uploadCategories.length === 0}
                                className="px-6 py-2.5 bg-[#2572AB] text-white rounded-xl text-sm font-semibold hover:bg-[#1E5E91] disabled:opacity-50 flex items-center gap-2 transition-colors cursor-pointer"
                            >
                                {isSavingEdit ? 'Saving...' : (
                                    <>
                                        <Save size={16} />
                                        Save Changes
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {confirmModal && (
                <ConfirmDialog
                    isOpen={confirmModal.isOpen}
                    title={confirmModal.title}
                    description={confirmModal.description}
                    confirmLabel={confirmModal.confirmLabel}
                    variant={confirmModal.variant}
                    isLoading={isConfirmLoading}
                    onConfirm={confirmModal.action}
                    onCancel={() => setConfirmModal(null)}
                />
            )}

            {/* RLS Policy Help Modal */}
            {showRlsModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                    <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-2xl p-6 max-w-xl w-full shadow-2xl relative space-y-4">
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/90 flex items-center justify-center text-amber-700 shrink-0">
                                    <AlertTriangle size={22} />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-[#0F172A]">
                                        Supabase Row-Level Security (RLS) Policy Fix
                                    </h3>
                                    <p className="text-xs text-[#475569]">
                                        Action required in Supabase SQL Editor
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowRlsModal(false)}
                                className="text-slate-400 hover:text-[#0F172A] p-1 cursor-pointer"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="text-xs text-[#475569] space-y-2">
                            <p>
                                The current database security policy on <code className="px-1 py-0.5 rounded bg-[#EFF6FF] text-[#2572AB] font-mono">gallery_images</code> only permits users with <code className="px-1 py-0.5 rounded bg-[#F8FAFC] border border-slate-200/90 font-mono">role = 'admin'</code>. Because your user account has role <code className="px-1 py-0.5 rounded bg-[#F8FAFC] border border-slate-200/90 font-mono">super_admin</code>, Postgres rejected the row insert.
                            </p>
                            <p>
                                Execute the query below in your <strong>Supabase SQL Editor</strong> to enable write permissions for both <code className="font-mono">admin</code> and <code className="font-mono">super_admin</code> roles:
                            </p>
                        </div>

                        <div className="relative">
                            <pre className="p-3 rounded-xl bg-[#F8FAFC] text-[#0F172A] text-[11px] font-mono overflow-x-auto max-h-48 border border-slate-200/90">
                                {GALLERY_RLS_FIX_SQL}
                            </pre>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                            <a
                                href="https://supabase.com/dashboard/project/kuqzarcfinpejnjicudr/sql/new"
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-1.5 text-xs text-[#2572AB] hover:underline font-semibold"
                            >
                                <span>Open Supabase SQL Editor</span>
                                <ExternalLink size={14} />
                            </a>

                            <div className="flex items-center gap-2 w-full sm:w-auto">
                                <button
                                    onClick={() => setShowRlsModal(false)}
                                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#F8FAFC] border border-slate-200/90 text-[#0F172A] hover:bg-slate-100 transition-colors flex-1 sm:flex-none cursor-pointer"
                                >
                                    Dismiss
                                </button>
                                <button
                                    onClick={() => {
                                        navigator.clipboard.writeText(GALLERY_RLS_FIX_SQL);
                                        setCopiedSql(true);
                                        showToast('SQL fix copied to clipboard!', 'success');
                                        setTimeout(() => setCopiedSql(false), 2500);
                                    }}
                                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#2572AB] text-white hover:bg-[#1E5E91] transition-colors flex items-center justify-center gap-1.5 flex-1 sm:flex-none cursor-pointer"
                                >
                                    <Copy size={14} />
                                    <span>{copiedSql ? 'Copied!' : 'Copy SQL Fix'}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
