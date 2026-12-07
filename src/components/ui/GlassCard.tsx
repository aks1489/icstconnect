import React from 'react'

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
    hoverEffect?: boolean
}

export const GlassCard = React.forwardRef<HTMLDivElement, GlassCardProps>(({
    children,
    hoverEffect = true,
    className = '',
    ...props
}, ref) => {
    return (
        <div
            ref={ref}
            className={`
                relative overflow-hidden rounded-2xl p-6 transition-[border-color,box-shadow,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]
                bg-[#FFFFFF]/95 border border-slate-200/90 shadow-xs
                supports-[backdrop-filter]:bg-[#FFFFFF]/88 supports-[backdrop-filter]:backdrop-blur-md
                ${hoverEffect ? 'motion-safe:hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-16px_rgba(15,23,42,0.12)] hover:border-[#2572AB]/40' : ''}
                ${className}
            `}
            {...props}
        >
            {children}
        </div>
    )
})

GlassCard.displayName = 'GlassCard'

export default GlassCard
