import React, { useEffect, useRef } from 'react'
import { IconAlertTriangle, IconX } from '@tabler/icons-react'

export interface ConfirmDialogProps {
    open?: boolean
    isOpen?: boolean
    onOpenChange?: (open: boolean) => void
    title: string
    description: string
    confirmLabel?: string
    cancelLabel?: string
    variant?: 'danger' | 'warning' | 'primary'
    onConfirm: () => void
    onCancel?: () => void
    isLoading?: boolean
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
    open,
    isOpen,
    onOpenChange,
    title,
    description,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    variant = 'danger',
    onConfirm,
    onCancel,
    isLoading = false
}) => {
    const isDialogOpen = open !== undefined ? open : (isOpen ?? false)
    const dialogRef = useRef<HTMLDivElement>(null)

    const handleConfirm = () => {
        onConfirm()
    }

    const handleCancel = () => {
        if (onCancel) onCancel()
        if (onOpenChange) onOpenChange(false)
    }

    // Keyboard support: Escape to dismiss
    useEffect(() => {
        if (!isDialogOpen) return

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isLoading) {
                handleCancel()
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isDialogOpen, isLoading])

    // Body scroll lock
    useEffect(() => {
        if (isDialogOpen) {
            const originalOverflow = document.body.style.overflow
            document.body.style.overflow = 'hidden'
            return () => {
                document.body.style.overflow = originalOverflow
            }
        }
    }, [isDialogOpen])

    if (!isDialogOpen) return null

    const getVariantClasses = () => {
        if (variant === 'danger') {
            return 'bg-red-600 hover:bg-red-700 text-white shadow-sm'
        }
        if (variant === 'warning') {
            return 'bg-amber-600 hover:bg-amber-700 text-white shadow-sm'
        }
        return 'bg-[#2572AB] hover:bg-[#1E5E91] text-white shadow-sm'
    }

    return (
        <div
            className="fixed inset-0 z-[1200] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby="confirm-dialog-description"
        >
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-[#0F172A]/45 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
                onClick={!isLoading ? handleCancel : undefined}
                aria-hidden="true"
            />

            {/* Dialog Panel */}
            <div
                ref={dialogRef}
                className="relative w-full max-w-md p-6 rounded-2xl bg-[#FFFFFF] border border-slate-200/90 shadow-[0_24px_54px_-16px_rgba(15,23,42,0.22)] z-10 animate-in zoom-in-95 duration-200 focus:outline-none"
            >
                <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-xl shrink-0 ${variant === 'danger' ? 'bg-red-50 text-red-600 border border-red-200/70' : variant === 'warning' ? 'bg-amber-50 text-amber-600 border border-amber-200/70' : 'bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80'}`}>
                        <IconAlertTriangle size={24} />
                    </div>
                    <div className="flex-1">
                        <h3
                            id="confirm-dialog-title"
                            className="text-lg font-semibold text-[#0F172A] mb-1"
                        >
                            {title}
                        </h3>
                        <p
                            id="confirm-dialog-description"
                            className="text-sm text-[#475569] leading-relaxed"
                        >
                            {description}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={handleCancel}
                        disabled={isLoading}
                        className="p-1 rounded-lg text-slate-400 hover:text-[#0F172A] transition-colors disabled:opacity-50 cursor-pointer"
                        aria-label="Close dialog"
                    >
                        <IconX size={18} />
                    </button>
                </div>

                <div className="mt-6 flex items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={handleCancel}
                        disabled={isLoading}
                        className="px-4 py-2 rounded-xl text-sm font-medium border border-slate-200 bg-[#FFFFFF] text-[#475569] hover:bg-slate-50 hover:text-[#0F172A] transition-colors disabled:opacity-50 cursor-pointer"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        onClick={handleConfirm}
                        disabled={isLoading}
                        className={`px-4 py-2 rounded-xl text-sm font-semibold shadow-sm transition-[background-color,box-shadow] duration-150 disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer ${getVariantClasses()}`}
                    >
                        {isLoading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                        <span>{confirmLabel}</span>
                    </button>
                </div>
            </div>
        </div>
    )
}

export default ConfirmDialog
