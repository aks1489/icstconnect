import { useState, useCallback } from 'react'
import Cropper, { type Area, type Point } from 'react-easy-crop'
import 'react-easy-crop/react-easy-crop.css'
import {
    IconCrop,
    IconZoomIn,
    IconZoomOut,
    IconRotateClockwise,
    IconCheck,
    IconX,
    IconInfoCircle
} from '@tabler/icons-react'
import type { PixelCrop } from '../../utils/imageCropUtils'

export interface ImageCropModalProps {
    isOpen: boolean
    imageSrc: string
    aspectRatio?: number
    cropShape?: 'rect' | 'round'
    title?: string
    instruction?: string
    isProcessing?: boolean
    onConfirm: (croppedAreaPixels: PixelCrop) => void
    onCancel: () => void
}

export default function ImageCropModal({
    isOpen,
    imageSrc,
    aspectRatio = 1,
    cropShape = 'rect',
    title = 'Crop & Frame Image',
    instruction = 'Drag and pinch/zoom to frame your image to the required dimensions.',
    isProcessing = false,
    onConfirm,
    onCancel
}: ImageCropModalProps) {
    const [crop, setCrop] = useState<Point>({ x: 0, y: 0 })
    const [zoom, setZoom] = useState(1)
    const [rotation, setRotation] = useState(0)
    const [croppedAreaPixels, setCroppedAreaPixels] = useState<PixelCrop | null>(null)

    const onCropComplete = useCallback((_croppedArea: Area, croppedAreaPixels: Area) => {
        setCroppedAreaPixels(croppedAreaPixels)
    }, [])

    const handleApply = () => {
        if (!croppedAreaPixels) return
        onConfirm(croppedAreaPixels)
    }

    if (!isOpen) return null

    // Determine readable aspect label
    const aspectLabel =
        Math.abs(aspectRatio - 1) < 0.05
            ? '1:1 Square (DP / Portrait)'
            : Math.abs(aspectRatio - 16 / 9) < 0.05
            ? '16:9 Widescreen (Hall & Event)'
            : Math.abs(aspectRatio - 1920 / 700) < 0.1
            ? '16:6 Panoramic (Hero Banner)'
            : `${aspectRatio.toFixed(2)}:1 Ratio`

    return (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-3xl max-w-xl w-full shadow-[0_24px_56px_-16px_rgba(15,23,42,0.22)] overflow-hidden flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="p-5 border-b border-slate-200/90 flex items-center justify-between bg-[#F8FAFC]">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center text-[#2572AB]">
                            <IconCrop size={20} />
                        </div>
                        <div>
                            <h3 className="text-base font-semibold text-[#0F172A] flex items-center gap-2">
                                {title}
                            </h3>
                            <div className="flex items-center gap-2 mt-0.5">
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2572AB] bg-[#EFF6FF] px-2 py-0.5 rounded-full border border-[#BFDBFE]">
                                    Target: {aspectLabel}
                                </span>
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={isProcessing}
                        className="p-2 text-[#475569] hover:text-[#0F172A] rounded-xl hover:bg-slate-200/70 transition-colors cursor-pointer"
                        title="Close"
                    >
                        <IconX size={20} />
                    </button>
                </div>

                {/* Instruction banner */}
                <div className="px-5 py-2.5 bg-[#EFF6FF] border-b border-[#BFDBFE] flex items-start gap-2.5 text-xs text-[#0F172A]">
                    <IconInfoCircle size={16} className="text-[#2572AB] flex-shrink-0 mt-0.5" />
                    <span>
                        <strong className="font-semibold">Required Framing:</strong> {instruction} User can upload any dimensions; pan or zoom to align cleanly before uploading.
                    </span>
                </div>

                {/* Cropper Viewport */}
                <div className="relative w-full h-80 sm:h-96 bg-[#F8FAFC] overflow-hidden select-none">
                    <Cropper
                        image={imageSrc}
                        crop={crop}
                        zoom={zoom}
                        rotation={rotation}
                        aspect={aspectRatio}
                        cropShape={cropShape}
                        showGrid={true}
                        onCropChange={setCrop}
                        onZoomChange={setZoom}
                        onRotationChange={setRotation}
                        onCropComplete={onCropComplete}
                    />
                </div>

                {/* Toolbar Controls */}
                <div className="p-4 bg-[#F8FAFC] border-t border-slate-200/90 space-y-3">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setZoom(prev => Math.max(1, prev - 0.2))}
                            className="p-1.5 rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-slate-200/70 transition-colors cursor-pointer"
                            title="Zoom Out"
                        >
                            <IconZoomOut size={18} />
                        </button>
                        <input
                            type="range"
                            min={1}
                            max={3}
                            step={0.05}
                            value={zoom}
                            onChange={(e) => setZoom(Number(e.target.value))}
                            className="flex-1 accent-[#2572AB] h-1.5 bg-slate-200 rounded-lg cursor-pointer"
                        />
                        <button
                            type="button"
                            onClick={() => setZoom(prev => Math.min(3, prev + 0.2))}
                            className="p-1.5 rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-slate-200/70 transition-colors cursor-pointer"
                            title="Zoom In"
                        >
                            <IconZoomIn size={18} />
                        </button>

                        <span className="text-xs font-mono font-medium text-[#475569] min-w-[42px] text-right">
                            {Math.round(zoom * 100)}%
                        </span>

                        <div className="h-4 w-[1px] bg-slate-200 mx-1" />

                        <button
                            type="button"
                            onClick={() => setRotation(prev => (prev + 90) % 360)}
                            className="p-1.5 rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-slate-200/70 transition-colors flex items-center gap-1 text-xs cursor-pointer"
                            title="Rotate 90°"
                        >
                            <IconRotateClockwise size={16} />
                            <span className="text-[11px] font-medium hidden sm:inline">Rotate</span>
                        </button>
                    </div>
                </div>

                {/* Footer Actions */}
                <div className="p-4 border-t border-slate-200/90 flex items-center justify-between gap-3 bg-[#FFFFFF]">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={isProcessing}
                        className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[#475569] hover:text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={handleApply}
                        disabled={isProcessing || !croppedAreaPixels}
                        className="px-6 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#2572AB] hover:bg-[#1E5E91] disabled:opacity-50 transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
                    >
                        {isProcessing ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                <span>Compressing to WebP & Uploading...</span>
                            </>
                        ) : (
                            <>
                                <IconCheck size={16} />
                                <span>Crop, Compress & Save</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}
