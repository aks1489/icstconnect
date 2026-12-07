import { useState, useRef } from 'react'
import {
    IconUpload,
    IconCamera,
    IconCrop,
    IconX,
    IconEye
} from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import ImageCropModal from './ImageCropModal'
import { getCroppedImg, type PixelCrop } from '../../utils/imageCropUtils'
import { scholarshipService } from '../../services/scholarshipService'
import { useToast } from '../../contexts/ToastContext'

export interface ImageCropUploadFieldProps {
    value: string
    onChange: (url: string) => void
    label?: string
    placeholder?: string
    uploadButtonText?: string
    aspectRatio?: number
    cropShape?: 'rect' | 'round'
    instruction?: string
    maxW?: number
    maxH?: number
    required?: boolean
    className?: string
    customUploadHandler?: (file: File) => Promise<string>
}

export default function ImageCropUploadField({
    value,
    onChange,
    label,
    placeholder = 'https://images.unsplash.com/... or upload photo',
    uploadButtonText = 'Upload Photo',
    aspectRatio = 1,
    cropShape = 'rect',
    instruction,
    maxW = 1200,
    maxH = 1200,
    required = false,
    className = '',
    customUploadHandler
}: ImageCropUploadFieldProps) {
    const { showToast } = useToast()
    const fileInputRef = useRef<HTMLInputElement>(null)

    const [isCropModalOpen, setIsCropModalOpen] = useState(false)
    const [rawImageSrc, setRawImageSrc] = useState<string>('')
    const [isProcessing, setIsProcessing] = useState(false)
    const [previewZoomModal, setPreviewZoomModal] = useState(false)

    // Handle user selecting an image of any dimension
    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        if (file.size > 15 * 1024 * 1024) {
            showToast('Selected file exceeds 15 MB limit.', 'error')
            if (fileInputRef.current) fileInputRef.current.value = ''
            return
        }

        const reader = new FileReader()
        reader.onload = () => {
            setRawImageSrc(reader.result as string)
            setIsCropModalOpen(true)
        }
        reader.onerror = () => {
            showToast('Failed to read image file.', 'error')
        }
        reader.readAsDataURL(file)

        // Reset file input so re-selecting same file fires onChange
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }

    // Process crop, compress to WebP in background, and upload
    const handleCropConfirm = async (pixelCrop: PixelCrop) => {
        try {
            setIsProcessing(true)

            // 1. Crop canvas and compress in background to WebP
            const croppedWebpFile = await getCroppedImg(
                rawImageSrc,
                pixelCrop,
                maxW,
                maxH,
                0.85
            )

            // 2. Upload to Cloudinary or Supabase or convert to optimized WebP DataURL
            let finalUrl = ''
            if (customUploadHandler) {
                finalUrl = await customUploadHandler(croppedWebpFile)
            } else {
                finalUrl = await scholarshipService.processAndUploadImage(croppedWebpFile, maxW, maxH)
            }

            onChange(finalUrl)
            setIsCropModalOpen(false)
            showToast('Image cropped, compressed to WebP and saved!', 'success')
        } catch (err: any) {
            console.error('Image crop & upload error:', err)
            showToast(`Upload failed: ${err.message || 'Unknown error'}`, 'error')
        } finally {
            setIsProcessing(false)
        }
    }

    // Default friendly instruction based on aspect ratio
    const computedInstruction =
        instruction ||
        (Math.abs(aspectRatio - 1) < 0.05
            ? 'Square Portrait / DP (1:1). Position face centered.'
            : Math.abs(aspectRatio - 16 / 9) < 0.05
            ? 'Event & Examination (16:9). Frame the stage / students.'
            : Math.abs(aspectRatio - 1920 / 700) < 0.1
            ? 'Hero Panoramic Banner (16:6). Align the headline visual.'
            : 'Frame the image to fit the container cleanly.')

    return (
        <div className={`space-y-1.5 ${className}`}>
            {label && (
                <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-[#0F172A]">
                        {label}
                    </label>
                    <span className="text-[10px] text-[#2572AB] font-medium flex items-center gap-1">
                        Auto WebP Crop
                    </span>
                </div>
            )}

            <div className="flex items-center gap-2.5">
                {/* 1. ROUNDED RECTANGULAR DP PREVIEW ON THE LEFT */}
                <div className="relative group flex-shrink-0">
                    <button
                        type="button"
                        onClick={() => {
                            if (value) {
                                setPreviewZoomModal(true)
                            } else {
                                fileInputRef.current?.click()
                            }
                        }}
                        title={value ? 'Click to preview enlarged photo' : 'Click to select and crop photo'}
                        className="relative w-12 h-12 rounded-2xl bg-[#F8FAFC] border-2 border-[#BFDBFE] hover:border-[#2572AB] overflow-hidden shadow-xs transition-[border-color,box-shadow] flex items-center justify-center cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2572AB]/25"
                    >
                        {value ? (
                            <img
                                src={value}
                                alt="DP Preview"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                onError={(e) => {
                                    // Fallback on broken URL
                                    ;(e.target as HTMLElement).style.display = 'none'
                                }}
                            />
                        ) : (
                            <div className="flex flex-col items-center justify-center text-slate-400">
                                <IconCamera size={18} className="group-hover:text-[#2572AB] transition-colors" />
                                <span className="text-[8px] font-bold tracking-tighter mt-0.5 uppercase">DP</span>
                            </div>
                        )}

                        {/* Processing overlay spinner */}
                        {isProcessing && (
                            <div className="absolute inset-0 bg-[#FFFFFF]/85 backdrop-blur-xs flex items-center justify-center z-10">
                                <ThinkingOrb state="working" size={20} theme="light" color="#2572AB" />
                            </div>
                        )}

                        {/* Hover overlay hint */}
                        {!isProcessing && (
                            <div className="absolute inset-0 bg-[#0F172A]/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white z-10">
                                {value ? <IconEye size={16} /> : <IconCrop size={16} />}
                            </div>
                        )}
                    </button>

                    {/* Quick recrop button badge if image already set */}
                    {value && !isProcessing && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation()
                                fileInputRef.current?.click()
                            }}
                            title="Crop new photo"
                            className="absolute -bottom-1 -right-1 w-5 h-5 bg-[#2572AB] hover:bg-[#1E5E91] text-white rounded-full flex items-center justify-center shadow-sm border-2 border-[#FFFFFF] transition-transform hover:scale-110 cursor-pointer"
                        >
                            <IconCrop size={10} />
                        </button>
                    )}
                </div>

                {/* 2. UPLOAD PHOTO BUTTON */}
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isProcessing}
                    className="flex-shrink-0 px-3.5 py-2.5 bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2572AB] font-semibold text-xs rounded-xl border border-[#BFDBFE] flex items-center gap-2 transition-colors whitespace-nowrap shadow-2xs disabled:opacity-50 cursor-pointer"
                >
                    <IconUpload size={14} />
                    <span>{isProcessing ? 'Optimizing...' : uploadButtonText}</span>
                </button>

                {/* 3. URL INPUT FIELD */}
                <div className="relative flex-1">
                    <input
                        type="text"
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder={placeholder}
                        required={required}
                        className="w-full px-3 py-2.5 text-xs bg-[#FFFFFF] border border-slate-200/90 rounded-xl text-[#0F172A] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2572AB]/20 focus:border-[#2572AB] transition-[border-color,box-shadow] font-mono"
                    />
                    {value && (
                        <button
                            type="button"
                            onClick={() => onChange('')}
                            title="Clear image URL"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                        >
                            <IconX size={14} />
                        </button>
                    )}
                </div>

                {/* Hidden File Input */}
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                />
            </div>

            {/* Subtitle helper */}
            <div className="flex items-center justify-between text-[10px] text-[#475569] px-0.5">
                <span>{computedInstruction}</span>
                <span className="text-[10px] text-[#475569] font-medium">Any dimension accepted</span>
            </div>

            {/* Cropping Modal Dialog */}
            <ImageCropModal
                isOpen={isCropModalOpen}
                imageSrc={rawImageSrc}
                aspectRatio={aspectRatio}
                cropShape={cropShape}
                title={`Crop Image (${computedInstruction.split('(')[0].trim()})`}
                instruction={computedInstruction}
                isProcessing={isProcessing}
                onConfirm={handleCropConfirm}
                onCancel={() => setIsCropModalOpen(false)}
            />

            {/* Modal for Zooming / Previewing DP Fullsize */}
            {previewZoomModal && value && (
                <div
                    className="fixed inset-0 z-[1250] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
                    onClick={() => setPreviewZoomModal(false)}
                >
                    <div
                        className="relative max-w-lg w-full bg-[#FFFFFF] border border-slate-200/90 rounded-3xl p-5 shadow-[0_24px_56px_-16px_rgba(15,23,42,0.22)] overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200/90">
                            <span className="text-xs font-semibold text-[#0F172A]">Image Preview</span>
                            <button
                                type="button"
                                onClick={() => setPreviewZoomModal(false)}
                                className="p-1 text-[#475569] hover:text-[#0F172A] hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            >
                                <IconX size={18} />
                            </button>
                        </div>
                        <div className="w-full h-80 rounded-2xl overflow-hidden bg-[#F8FAFC] border border-slate-200/90 flex items-center justify-center">
                            <img src={value} alt="Preview enlarged" className="max-w-full max-h-full object-contain" />
                        </div>
                        <div className="mt-3 flex items-center justify-between">
                            <button
                                type="button"
                                onClick={() => {
                                    setPreviewZoomModal(false)
                                    fileInputRef.current?.click()
                                }}
                                className="text-xs font-semibold text-[#2572AB] hover:text-[#1E5E91] flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                                <IconCrop size={14} />
                                Change / Crop New Photo
                            </button>
                            <span className="text-[11px] text-[#475569] font-mono truncate max-w-xs">{value}</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
