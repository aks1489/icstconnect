import React from 'react'

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
    variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'tech' | 'navy'
    size?: 'sm' | 'md'
    dot?: boolean
}

export const Badge: React.FC<BadgeProps> = ({
    children,
    variant = 'neutral',
    size = 'md',
    dot = false,
    className = '',
    ...props
}) => {
    const sizeStyles = {
        sm: 'text-[10px] px-2 py-0.5 gap-1',
        md: 'text-xs px-2.5 py-1 gap-1.5'
    }

    const variantStyles = {
        primary: 'bg-[#EFF6FF] text-[#2572AB] border-[#BFDBFE]/90',
        tech: 'bg-[#F8FAFC] text-[#2572AB] border-slate-200/90',
        navy: 'bg-[#0F172A]/8 text-[#0F172A] border-slate-300/80',
        success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        warning: 'bg-amber-50 text-amber-700 border-amber-200',
        danger: 'bg-rose-50 text-rose-700 border-rose-200',
        info: 'bg-[#EFF6FF] text-[#2572AB] border-[#BFDBFE]/90',
        neutral: 'bg-slate-100 text-slate-700 border-slate-200'
    }

    const dotColors = {
        primary: 'bg-[#2572AB]',
        tech: 'bg-[#2572AB]',
        navy: 'bg-[#0F172A]',
        success: 'bg-emerald-500',
        warning: 'bg-amber-500',
        danger: 'bg-rose-500',
        info: 'bg-[#2572AB]',
        neutral: 'bg-slate-400'
    }

    return (
        <span
            className={`
                inline-flex items-center font-medium rounded-full border
                ${sizeStyles[size]}
                ${variantStyles[variant]}
                ${className}
            `}
            {...props}
        >
            {dot && (
                <span
                    className={`h-1.5 w-1.5 rounded-full shrink-0 ${dotColors[variant]}`}
                    aria-hidden="true"
                />
            )}
            <span>{children}</span>
        </span>
    )
}

export default Badge
