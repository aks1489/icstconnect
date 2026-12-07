import React from 'react'
import { IconAlertTriangle, IconRotate } from '@tabler/icons-react'
import Button from './Button'

export interface ErrorStateProps {
    title?: string
    message?: string
    errorCode?: string
    onRetry?: () => void
    onReport?: () => void
    className?: string
}

export const ErrorState: React.FC<ErrorStateProps> = ({
    title = 'Something went wrong',
    message = 'An unexpected error occurred while loading this section.',
    errorCode = 'ICST-UI-ERR-001',
    onRetry,
    onReport,
    className = ''
}) => {
    return (
        <div
            role="alert"
            className={`flex flex-col items-center justify-center p-8 sm:p-10 text-center rounded-2xl border border-rose-200 bg-rose-50/50 ${className}`}
        >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-600 mb-3">
                <IconAlertTriangle size={24} />
            </div>

            <h3 className="text-base font-semibold text-[#0F172A] mb-1">
                {title}
            </h3>

            <p className="max-w-md text-xs sm:text-sm text-[#475569] mb-3">
                {message}
            </p>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FFFFFF] border border-slate-200 text-[11px] font-mono font-medium text-[#475569] mb-5">
                <span>Code:</span>
                <span className="font-bold text-[#2572AB]">{errorCode}</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
                {onRetry && (
                    <Button
                        onClick={onRetry}
                        variant="primary"
                        size="sm"
                        leftIcon={<IconRotate size={16} />}
                    >
                        Try Again
                    </Button>
                )}
                {onReport && (
                    <Button
                        onClick={onReport}
                        variant="outline"
                        size="sm"
                    >
                        Report Issue
                    </Button>
                )}
            </div>
        </div>
    )
}

export default ErrorState
