import { useState, useEffect, useRef, useMemo } from 'react'
import {
    IconPhoto,
    IconCrop,
    IconUpload,
    IconRotate2,
    IconSearch,
    IconCheck,
    IconEdit,
    IconX,
    IconDeviceFloppy,
    IconDatabase,
    IconLayersLinked,
    IconSchool,
    IconRocket,
    IconDeviceGamepad2,
    IconAward,
    IconCertificate,
    IconFolderHeart
} from '@tabler/icons-react'
import {
    mediaService,
    GROUP_CONFIGS,
    type SiteMediaItem,
    type MediaGroupName
} from '../../services/mediaService'
import ImageCropModal from '../../components/common/ImageCropModal'
import { ThinkingOrb } from 'thinking-orbs'
import { getCroppedImg, type PixelCrop } from '../../utils/imageCropUtils'
import { useToast } from '../../contexts/ToastContext'
import ConfirmDialog from '../../components/ui/ConfirmDialog'

export default function AdminHomeMedia() {
    const { showToast } = useToast()
    const [mediaItems, setMediaItems] = useState<Record<string, SiteMediaItem>>(() =>
        mediaService.getLocalCache()
    )
    const [loading, setLoading] = useState(false)
    const [selectedGroup, setSelectedGroup] = useState<string>('All Groups')
    const [searchQuery, setSearchQuery] = useState('')

    // Cropper State
    const [croppingItem, setCroppingItem] = useState<SiteMediaItem | null>(null)
    const [cropperImageSrc, setCropperImageSrc] = useState<string>('')
    const [isCropModalOpen, setIsCropModalOpen] = useState(false)
    const [isProcessingCrop, setIsProcessingCrop] = useState(false)

    // Direct Edit Modal State
    const [editingItem, setEditingItem] = useState<SiteMediaItem | null>(null)
    const [editForm, setEditForm] = useState<{
        title: string
        alt_text: string
        cloudinary_url: string
        description: string
    }>({ title: '', alt_text: '', cloudinary_url: '', description: '' })
    const [isSavingEdit, setIsSavingEdit] = useState(false)

    // Pick from Database Gallery Modal State
    const [isGalleryPickerOpen, setIsGalleryPickerOpen] = useState(false)
    const [targetPickerKey, setTargetPickerKey] = useState<string | null>(null)
    const [dbGalleryImages, setDbGalleryImages] = useState<
        Array<{ id: string; url: string; title: string | null }>
    >([])
    const [loadingDbGallery, setLoadingDbGallery] = useState(false)

    // Reset Confirmation Modal State
    const [resetTargetKey, setResetTargetKey] = useState<string | null>(null)
    const [isResetting, setIsResetting] = useState(false)

    // Hidden file input for "Upload & Crop"
    const fileInputRef = useRef<HTMLInputElement>(null)
    const pendingUploadKeyRef = useRef<string | null>(null)

    // Initial Load & Realtime Sync
    useEffect(() => {
        let isMounted = true
        setLoading(true)
        mediaService
            .getAllMedia()
            .then((data) => {
                if (isMounted) {
                    setMediaItems(data)
                    setLoading(false)
                }
            })
            .catch(() => {
                if (isMounted) setLoading(false)
            })

        const unsubscribe = mediaService.onMediaChange((updated) => {
            if (isMounted) {
                setMediaItems(updated)
            }
        })

        return () => {
            isMounted = false
            unsubscribe()
        }
    }, [])

    // Open Gallery Picker and fetch pictures from Supabase
    const handleOpenGalleryPicker = async (key: string) => {
        setTargetPickerKey(key)
        setIsGalleryPickerOpen(true)
        setLoadingDbGallery(true)
        try {
            const photos = await mediaService.getDatabaseGalleryImages()
            setDbGalleryImages(photos)
        } catch (err) {
            console.error('Error fetching gallery images from DB:', err)
        } finally {
            setLoadingDbGallery(false)
        }
    }

    // Pick an existing photo from the database gallery
    const handleSelectDbGalleryPhoto = async (photoUrl: string) => {
        if (!targetPickerKey) return
        const item = mediaItems[targetPickerKey]
        if (!item) return

        // Open cropper with the chosen DB photo URL
        setCropperImageSrc(photoUrl)
        setCroppingItem(item)
        setIsGalleryPickerOpen(false)
        setTargetPickerKey(null)
        setIsCropModalOpen(true)
    }

    // Trigger file selection for Upload & Crop
    const handleTriggerUpload = (key: string) => {
        pendingUploadKeyRef.current = key
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
            fileInputRef.current.click()
        }
    }

    // Handle user selected file
    const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        const key = pendingUploadKeyRef.current
        if (!file || !key) return

        if (file.size > 15 * 1024 * 1024) {
            showToast('Selected file exceeds 15 MB limit. Please select an optimized image.', 'error')
            return
        }

        const item = mediaItems[key]
        if (!item) return

        const reader = new FileReader()
        reader.onload = () => {
            setCropperImageSrc(reader.result as string)
            setCroppingItem(item)
            setIsCropModalOpen(true)
        }
        reader.onerror = () => {
            showToast('Failed to load image file.', 'error')
        }
        reader.readAsDataURL(file)
    }

    // Trigger crop on existing image
    const handleCropExisting = (item: SiteMediaItem) => {
        setCropperImageSrc(item.cloudinary_url)
        setCroppingItem(item)
        setIsCropModalOpen(true)
    }

    // Process & Apply Crop
    const handleCropConfirm = async (pixelCrop: PixelCrop) => {
        if (!croppingItem) return

        try {
            setIsProcessingCrop(true)
            const targetW = croppingItem.recommended_width || 1200
            const targetH = croppingItem.recommended_height || 800

            // 1. Crop in browser & compress to WebP
            const croppedWebpFile = await getCroppedImg(
                cropperImageSrc,
                pixelCrop,
                targetW,
                targetH,
                0.85
            )

            // 2. Upload with Cloudinary or fallback WebP DataURL
            const uploadedUrl = await mediaService.processAndUploadImage(
                croppedWebpFile,
                targetW,
                targetH
            )

            // 3. Save into mediaService (syncs to Supabase database)
            await mediaService.saveMedia({
                key: croppingItem.key,
                cloudinary_url: uploadedUrl,
                is_custom: true
            })

            showToast(`Saved to database and live site for "${croppingItem.title}"!`, 'success')
            setIsCropModalOpen(false)
            setCroppingItem(null)
            setCropperImageSrc('')
        } catch (err: any) {
            console.error('Failed to crop and save image:', err)
            showToast(err.message || 'Failed to crop and upload image.', 'error')
        } finally {
            setIsProcessingCrop(false)
        }
    }

    // Open Edit Details Modal
    const handleOpenEdit = (item: SiteMediaItem) => {
        setEditingItem(item)
        setEditForm({
            title: item.title,
            alt_text: item.alt_text,
            cloudinary_url: item.cloudinary_url,
            description: item.description || ''
        })
    }

    // Save Edit Details Modal
    const handleSaveEdit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!editingItem) return

        try {
            setIsSavingEdit(true)
            await mediaService.saveMedia({
                key: editingItem.key,
                title: editForm.title.trim(),
                alt_text: editForm.alt_text.trim(),
                cloudinary_url: editForm.cloudinary_url.trim(),
                description: editForm.description.trim(),
                is_custom: true
            })
            showToast(`Updated and synced to database for "${editForm.title}"!`, 'success')
            setEditingItem(null)
        } catch (err: any) {
            showToast(err.message || 'Failed to update media details.', 'error')
        } finally {
            setIsSavingEdit(false)
        }
    }

    // Execute Reset to Default
    const handleConfirmReset = async () => {
        if (!resetTargetKey) return
        try {
            setIsResetting(true)
            const restored = await mediaService.resetMedia(resetTargetKey)
            showToast(`Restored "${restored.title}" to original default!`, 'success')
            setResetTargetKey(null)
        } catch (err: any) {
            showToast(err.message || 'Failed to reset image.', 'error')
        } finally {
            setIsResetting(false)
        }
    }

    // Metrics summary
    const metrics = useMemo(() => {
        const all = Object.values(mediaItems)
        const total = all.length
        const customCount = all.filter((i) => i.is_custom).length
        const defaultCount = total - customCount
        return { total, customCount, defaultCount }
    }, [mediaItems])

    // Get group icon
    const getGroupIcon = (grpName: MediaGroupName) => {
        switch (grpName) {
            case 'About Section':
                return <IconSchool size={20} className="text-[#2572AB]" />
            case 'Campus Gallery':
                return <IconPhoto size={20} className="text-[#2572AB]" />
            case 'Hero Section':
                return <IconRocket size={20} className="text-[#2572AB]" />
            case 'Learning Hub':
                return <IconDeviceGamepad2 size={20} className="text-[#2572AB]" />
            case 'Scholarship Banner':
                return <IconAward size={20} className="text-[#2572AB]" />
            case 'Online Assessment':
                return <IconCertificate size={20} className="text-[#2572AB]" />
            default:
                return <IconLayersLinked size={20} className="text-[#2572AB]" />
        }
    }

    // Filtered groups based on search & tab selection
    const visibleGroups = useMemo(() => {
        return GROUP_CONFIGS.filter((config) => {
            if (selectedGroup !== 'All Groups' && config.name !== selectedGroup) {
                return false
            }

            // Check if any item in this group matches the search query
            if (!searchQuery) return true

            const q = searchQuery.toLowerCase()
            const matchesGroupMeta =
                config.title.toLowerCase().includes(q) ||
                config.description.toLowerCase().includes(q)

            const matchesAnyItem = config.keys.some((key) => {
                const item = mediaItems[key]
                if (!item) return false
                return (
                    item.title.toLowerCase().includes(q) ||
                    item.alt_text.toLowerCase().includes(q) ||
                    item.key.toLowerCase().includes(q)
                )
            })

            return matchesGroupMeta || matchesAnyItem
        })
    }, [selectedGroup, searchQuery, mediaItems])

    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
            {/* Hidden Input for Upload & Crop */}
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelected}
                accept="image/png, image/jpeg, image/webp, image/jpg"
                className="hidden"
            />

            {/* Header Banner */}
            <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-start sm:items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE]/90 flex items-center justify-center text-[#2572AB] shrink-0">
                        <IconPhoto size={28} />
                    </div>
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-tight">
                                Home Page Images
                            </h1>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/90">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                Database Connected
                            </span>
                        </div>
                        <p className="text-sm text-[#475569] mt-1 max-w-2xl leading-relaxed">
                            Structured management suite organized by homepage groups. Crop and synchronize section imagery directly with the live database and Cloudinary storage.
                        </p>
                    </div>
                </div>

                {/* Metrics Stats */}
                <div className="flex items-center gap-3 bg-[#F8FAFC] p-2 sm:p-3 rounded-2xl border border-slate-200/90 shrink-0">
                    <div className="px-3 py-1.5 text-center border-r border-slate-200/90">
                        <span className="block text-lg font-bold tabular-nums text-[#0F172A] leading-none">
                            6
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Groups
                        </span>
                    </div>
                    <div className="px-3 py-1.5 text-center border-r border-slate-200/90">
                        <span className="block text-lg font-bold tabular-nums text-[#0F172A] leading-none">
                            {metrics.total}
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Slots
                        </span>
                    </div>
                    <div className="px-3 py-1.5 text-center border-r border-slate-200/90">
                        <span className="block text-lg font-bold tabular-nums text-emerald-700 leading-none">
                            {metrics.customCount}
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Custom
                        </span>
                    </div>
                    <div className="px-3 py-1.5 text-center">
                        <span className="block text-lg font-bold tabular-nums text-[#475569] leading-none">
                            {metrics.defaultCount}
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Default
                        </span>
                    </div>
                </div>
            </div>

            {/* Quick Filter Bar */}
            <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-3xl p-4 sm:p-5 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    {/* Search Input */}
                    <div className="relative w-full sm:w-80">
                        <IconSearch
                            size={18}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                        />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search by title, key, or alt text..."
                            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-200/90 rounded-xl focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 focus:bg-[#FFFFFF] text-[#0F172A] transition-colors"
                        />
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0F172A] cursor-pointer"
                            >
                                <IconX size={14} />
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-[#475569] self-end sm:self-auto">
                        <IconDatabase size={14} className="text-emerald-600" />
                        <span>Connected to Supabase live ledger & real-time sync</span>
                    </div>
                </div>

                {/* Section Group Tabs */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                    <button
                        onClick={() => setSelectedGroup('All Groups')}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            selectedGroup === 'All Groups'
                                ? 'bg-[#2572AB] text-white'
                                : 'bg-[#F8FAFC] border border-slate-200/90 text-[#475569] hover:bg-[#EFF6FF] hover:text-[#2572AB]'
                        }`}
                    >
                        All Groups (6)
                    </button>
                    {GROUP_CONFIGS.map((config) => {
                        const isSelected = selectedGroup === config.name
                        return (
                            <button
                                key={config.name}
                                onClick={() => setSelectedGroup(config.name)}
                                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                                    isSelected
                                        ? 'bg-[#2572AB] text-white'
                                        : 'bg-[#F8FAFC] border border-slate-200/90 text-[#475569] hover:bg-[#EFF6FF] hover:text-[#2572AB]'
                                }`}
                            >
                                <span>{config.title}</span>
                                <span className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums ${isSelected ? 'bg-[#1E5E91] text-white' : 'bg-slate-200/80 text-[#475569]'}`}>
                                    {config.keys.length}
                                </span>
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* Loading State */}
            {loading && Object.keys(mediaItems).length === 0 ? (
                <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-3xl p-16 text-center flex flex-col items-center justify-center gap-3">
                    <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
                    <div>
                        <p className="text-base font-semibold text-[#0F172A]">
                            Synchronizing with database...
                        </p>
                        <p className="text-xs text-[#475569] mt-1">
                            Fetching image registry from Supabase and Cloudinary CDN
                        </p>
                    </div>
                </div>
            ) : visibleGroups.length === 0 ? (
                <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-3xl p-16 text-center">
                    <IconPhoto size={48} className="mx-auto text-slate-400 mb-3" />
                    <h3 className="text-lg font-semibold text-[#0F172A]">
                        No groups or images matched your search
                    </h3>
                    <p className="text-xs text-[#475569] mt-1">
                        Try clearing search terms or selecting 'All Groups'.
                    </p>
                </div>
            ) : (
                /* Properly Grouped Sections */
                <div className="space-y-10">
                    {visibleGroups.map((config) => {
                        const groupItems = config.keys
                            .map((k) => mediaItems[k] || mediaService.getCachedMediaByKey(k))
                            .filter(Boolean)

                        return (
                            <section
                                key={config.name}
                                className="bg-[#FFFFFF] border border-slate-200/90 rounded-3xl p-5 sm:p-7 space-y-6 shadow-sm"
                            >
                                {/* Group Section Header */}
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200/90">
                                    <div className="flex items-start gap-3.5">
                                        <div className="w-11 h-11 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE]/90 flex items-center justify-center shrink-0 mt-0.5">
                                            {getGroupIcon(config.name)}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h2 className="text-xl font-semibold text-[#0F172A] tracking-tight">
                                                    {config.title}
                                                </h2>
                                                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                                                    ({config.keys.length} {config.keys.length === 1 ? 'Slot' : 'Slots'})
                                                </span>
                                            </div>
                                            <p className="text-xs sm:text-sm text-[#475569] mt-0.5 max-w-3xl leading-relaxed">
                                                {config.description}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Aspect Ratio Badge & Requirements */}
                                    <div className="flex items-center gap-2 shrink-0 self-start md:self-auto">
                                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]/90 text-xs font-semibold text-[#2572AB]">
                                            <IconCrop size={14} />
                                            <span>Target: {config.aspect_label}</span>
                                        </div>
                                        <span className="text-[11px] font-mono text-slate-500 hidden sm:inline">
                                            ({config.recommended_dims})
                                        </span>
                                    </div>
                                </div>

                                {/* Items Grid inside this Group */}
                                <div
                                    className={`grid gap-6 ${
                                        config.name === 'Campus Gallery'
                                            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                                            : config.keys.length === 1
                                            ? 'grid-cols-1 max-w-3xl'
                                            : 'grid-cols-1 md:grid-cols-2'
                                    }`}
                                >
                                    {groupItems.map((item, index) => {
                                        return (
                                            <div
                                                key={item.key}
                                                className="bg-[#F8FAFC] border border-slate-200/90 rounded-3xl overflow-hidden shadow-sm hover:shadow-md hover:border-[#2572AB]/50 transition-[border-color,box-shadow] duration-200 flex flex-col group/card"
                                            >
                                                {/* Image Preview with exact aspect ratio container */}
                                                <div
                                                    className="relative w-full overflow-hidden bg-slate-100 flex items-center justify-center select-none"
                                                    style={{
                                                        aspectRatio: item.aspect_ratio ? `${item.aspect_ratio}` : '16/9'
                                                    }}
                                                >
                                                    <img
                                                        src={item.cloudinary_url}
                                                        alt={item.alt_text}
                                                        loading="lazy"
                                                        className="w-full h-full object-cover"
                                                        onError={(e) => {
                                                            const fallback = mediaService.getCachedMediaByKey(item.key)
                                                            if (e.currentTarget.src !== fallback.cloudinary_url) {
                                                                e.currentTarget.src = fallback.cloudinary_url
                                                            }
                                                        }}
                                                    />

                                                    {/* Slot Index Tag Top Left */}
                                                    <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFFFFF]/95 backdrop-blur-md text-[11px] font-semibold text-[#0F172A] shadow-sm border border-slate-200/90">
                                                        <span>
                                                            {config.name === 'Campus Gallery'
                                                                ? `Highlight #${index + 1}`
                                                                : item.aspect_label}
                                                        </span>
                                                    </div>

                                                    {/* Status Badge Top Right */}
                                                    <div className="absolute top-3 right-3">
                                                        {item.is_custom ? (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-[11px] font-semibold text-white shadow-sm">
                                                                <IconCheck size={12} />
                                                                Custom Live
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFFFF]/95 backdrop-blur-md text-[11px] font-medium text-[#475569] border border-slate-200/90">
                                                                Default
                                                            </span>
                                                        )}
                                                    </div>

                                                    {/* Action Buttons Overlay on Hover */}
                                                    <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover/card:opacity-100 transition-opacity flex flex-wrap items-center justify-center gap-2 p-4 backdrop-blur-[2px]">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCropExisting(item)}
                                                            className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:bg-[#EFF6FF] hover:text-[#2572AB] transition-colors shadow-lg flex items-center gap-1.5 cursor-pointer border border-slate-200/90"
                                                            title="Frame and crop current photo"
                                                        >
                                                            <IconCrop size={14} className="text-[#2572AB]" />
                                                            <span>Crop Existing</span>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleTriggerUpload(item.key)}
                                                            className="px-3 py-2 rounded-xl bg-[#2572AB] text-white text-xs font-semibold hover:bg-[#1E5E91] transition-colors shadow-lg flex items-center gap-1.5 cursor-pointer"
                                                            title="Upload new image and crop"
                                                        >
                                                            <IconUpload size={14} />
                                                            <span>Upload & Crop</span>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleOpenGalleryPicker(item.key)}
                                                            className="px-3 py-2 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#2572AB] transition-colors shadow-lg flex items-center gap-1.5 cursor-pointer"
                                                            title="Choose an existing photo from the database gallery"
                                                        >
                                                            <IconFolderHeart size={14} />
                                                            <span>Choose from DB</span>
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* Content Details */}
                                                <div className="p-5 flex-1 flex flex-col justify-between space-y-4 bg-[#FFFFFF]">
                                                    <div>
                                                        <div className="flex items-center justify-between gap-2 mb-1.5">
                                                            <span className="text-[10px] font-mono text-slate-500">
                                                                {item.key}
                                                            </span>
                                                        </div>

                                                        <h3 className="text-base font-semibold text-[#0F172A] leading-snug">
                                                            {item.title}
                                                        </h3>

                                                        {item.description && (
                                                            <p className="text-xs text-[#475569] mt-1 line-clamp-2 leading-relaxed">
                                                                {item.description}
                                                            </p>
                                                        )}

                                                        {/* SEO Alt Text Callout */}
                                                        <div className="mt-3 p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200/70 text-[11px] text-[#475569]">
                                                            <strong className="text-[#0F172A] block text-[10px] uppercase tracking-wider mb-0.5">
                                                                SEO Alt Text:
                                                            </strong>
                                                            <span className="line-clamp-2">
                                                                "{item.alt_text}"
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {/* Card Actions Footer */}
                                                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                                                        <div className="flex items-center gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleOpenEdit(item)}
                                                                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors flex items-center gap-1 cursor-pointer"
                                                                title="Edit image URL and metadata"
                                                            >
                                                                <IconEdit size={14} />
                                                                <span>Edit</span>
                                                            </button>

                                                            {item.is_custom && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setResetTargetKey(item.key)}
                                                                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-amber-700 hover:bg-amber-50 transition-colors flex items-center gap-1 cursor-pointer"
                                                                    title="Reset to default original asset"
                                                                >
                                                                    <IconRotate2 size={14} />
                                                                    <span>Reset</span>
                                                                </button>
                                                            )}
                                                        </div>

                                                        <div className="flex items-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleOpenGalleryPicker(item.key)}
                                                                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[#2572AB] bg-[#EFF6FF] border border-[#BFDBFE]/90 hover:bg-[#2572AB] hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
                                                                title="Select an image from existing database gallery"
                                                            >
                                                                <IconFolderHeart size={14} />
                                                                <span>From DB</span>
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => handleTriggerUpload(item.key)}
                                                                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#2572AB] transition-colors flex items-center gap-1.5 cursor-pointer"
                                                            >
                                                                <IconCrop size={14} />
                                                                <span>Crop / Upload</span>
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </section>
                        )
                    })}
                </div>
            )}

            {/* Choose from Database Gallery Modal */}
            {isGalleryPickerOpen && (
                <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                    <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-3xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
                        <div className="p-5 border-b border-slate-200/90 flex items-center justify-between bg-[#F8FAFC]">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE]/90 flex items-center justify-center text-[#2572AB]">
                                    <IconFolderHeart size={20} />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-[#0F172A]">
                                        Choose from Database Gallery
                                    </h3>
                                    <p className="text-xs text-[#475569]">
                                        Select an existing photograph from Supabase gallery_images to crop and frame
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsGalleryPickerOpen(false)}
                                className="p-2 text-slate-400 hover:text-[#0F172A] rounded-xl hover:bg-slate-200/60 transition-colors cursor-pointer"
                            >
                                <IconX size={18} />
                            </button>
                        </div>

                        <div className="p-5 overflow-y-auto flex-1">
                            {loadingDbGallery ? (
                                <div className="p-12 flex flex-col items-center justify-center gap-3">
                                    <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
                                    <p className="text-xs font-semibold text-[#475569]">
                                        Loading photos from Supabase gallery...
                                    </p>
                                </div>
                            ) : dbGalleryImages.length === 0 ? (
                                <div className="p-12 text-center text-[#475569]">
                                    <IconPhoto size={36} className="mx-auto mb-2 opacity-50" />
                                    <p className="text-sm font-semibold text-[#0F172A]">No pictures found in database gallery</p>
                                    <p className="text-xs text-slate-500 mt-1">
                                        You can upload directly using the "Upload & Crop" option.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                                    {dbGalleryImages.map((photo) => (
                                        <button
                                            key={photo.id}
                                            type="button"
                                            onClick={() => handleSelectDbGalleryPhoto(photo.url)}
                                            className="group relative rounded-2xl overflow-hidden aspect-[4/3] border border-slate-200/90 hover:border-[#2572AB] focus:outline-none transition-colors shadow-sm cursor-pointer"
                                        >
                                            <img
                                                src={photo.url}
                                                alt={photo.title || 'Gallery item'}
                                                className="w-full h-full object-cover"
                                            />
                                            <div className="absolute inset-0 bg-slate-900/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                                <span className="px-3 py-1.5 rounded-xl bg-[#2572AB] text-white text-xs font-semibold shadow-md">
                                                    Select & Crop
                                                </span>
                                            </div>
                                            {photo.title && (
                                                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-900/80 to-transparent p-2 text-left">
                                                    <p className="text-[10px] text-white font-medium line-clamp-1">
                                                        {photo.title}
                                                    </p>
                                                </div>
                                            )}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="p-4 border-t border-slate-200/90 bg-[#F8FAFC] flex justify-end">
                            <button
                                type="button"
                                onClick={() => setIsGalleryPickerOpen(false)}
                                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#475569] bg-[#FFFFFF] border border-slate-200/90 hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Interactive Image Cropper Modal */}
            {croppingItem && (
                <ImageCropModal
                    isOpen={isCropModalOpen}
                    imageSrc={cropperImageSrc}
                    aspectRatio={croppingItem.aspect_ratio || 16 / 9}
                    title={`Frame & Crop: ${croppingItem.title}`}
                    instruction={`Target Aspect Ratio is ${croppingItem.aspect_label}. Drag or zoom to compose your image precisely for zero layout shifts.`}
                    isProcessing={isProcessingCrop}
                    onConfirm={handleCropConfirm}
                    onCancel={() => {
                        setIsCropModalOpen(false)
                        setCroppingItem(null)
                        setCropperImageSrc('')
                    }}
                />
            )}

            {/* Direct Edit Metadata / URL Modal */}
            {editingItem && (
                <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                    <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden flex flex-col">
                        <div className="p-5 border-b border-slate-200/90 flex items-center justify-between bg-[#F8FAFC]">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE]/90 flex items-center justify-center text-[#2572AB]">
                                    <IconEdit size={20} />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-[#0F172A]">
                                        Edit Image Slot Details
                                    </h3>
                                    <span className="text-[11px] font-mono text-slate-500">
                                        {editingItem.key}
                                    </span>
                                </div>
                            </div>
                            <button
                                onClick={() => setEditingItem(null)}
                                className="p-2 text-slate-400 hover:text-[#0F172A] rounded-xl hover:bg-slate-200/60 transition-colors cursor-pointer"
                            >
                                <IconX size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                                    Slot Title
                                </label>
                                <input
                                    type="text"
                                    value={editForm.title}
                                    onChange={(e) =>
                                        setEditForm({ ...editForm, title: e.target.value })
                                    }
                                    required
                                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-200/90 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 focus:bg-[#FFFFFF]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                                    Image URL (Cloudinary, Unsplash, or CDN)
                                </label>
                                <input
                                    type="url"
                                    value={editForm.cloudinary_url}
                                    onChange={(e) =>
                                        setEditForm({ ...editForm, cloudinary_url: e.target.value })
                                    }
                                    required
                                    className="w-full px-3.5 py-2 bg-[#F8FAFC] border border-slate-200/90 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 focus:bg-[#FFFFFF] font-mono text-xs"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                                    SEO & Accessible Alt Text
                                </label>
                                <input
                                    type="text"
                                    value={editForm.alt_text}
                                    onChange={(e) =>
                                        setEditForm({ ...editForm, alt_text: e.target.value })
                                    }
                                    required
                                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-200/90 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 focus:bg-[#FFFFFF]"
                                />
                                <span className="text-[10px] text-slate-500 mt-1 block">
                                    Mandatory for WCAG compliance and Technical SEO audits.
                                </span>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                                    Description / Usage Notes
                                </label>
                                <textarea
                                    rows={2}
                                    value={editForm.description}
                                    onChange={(e) =>
                                        setEditForm({ ...editForm, description: e.target.value })
                                    }
                                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-200/90 rounded-xl text-[#0F172A] focus:outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 focus:bg-[#FFFFFF]"
                                />
                            </div>

                            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setEditingItem(null)}
                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-[#475569] border border-slate-200/90 hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSavingEdit}
                                    className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-[#2572AB] hover:bg-[#1E5E91] disabled:opacity-50 transition-colors flex items-center gap-1.5 cursor-pointer"
                                >
                                    {isSavingEdit ? (
                                        <ThinkingOrb state="working" size={20} theme="light" color="#FFFFFF" />
                                    ) : (
                                        <IconDeviceFloppy size={16} />
                                    )}
                                    <span>Save & Sync to Database</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Confirm Dialog for Reset */}
            <ConfirmDialog
                isOpen={!!resetTargetKey}
                title="Reset Image to Default?"
                description="This will restore the slot back to the original default institutional asset. Your custom cropped image URL will be replaced in the database."
                confirmLabel="Reset to Default"
                variant="warning"
                isLoading={isResetting}
                onConfirm={handleConfirmReset}
                onCancel={() => setResetTargetKey(null)}
            />
        </div>
    )
}
