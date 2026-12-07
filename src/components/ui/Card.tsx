import React from 'react'

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
    elevated?: boolean
    interactive?: boolean
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(({
    children,
    elevated = false,
    interactive = false,
    className = '',
    ...props
}, ref) => {
    return (
        <div
            ref={ref}
            className={`
                rounded-2xl border border-slate-200/90 bg-[#FFFFFF] p-6 text-[#0F172A] transition-[border-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]
                ${elevated ? 'shadow-[0_14px_32px_-16px_rgba(15,23,42,0.14)]' : 'shadow-xs'}
                ${interactive ? 'hover:border-[#2572AB]/45 hover:shadow-[0_18px_36px_-16px_rgba(15,23,42,0.14)] cursor-pointer' : ''}
                ${className}
            `}
            {...props}
        >
            {children}
        </div>
    )
})

Card.displayName = 'Card'

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', ...props }) => (
    <div className={`mb-4 flex flex-col space-y-1.5 ${className}`} {...props} />
)

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({ className = '', ...props }) => (
    <h3 className={`text-lg font-semibold leading-none tracking-tight text-[#0F172A] ${className}`} {...props} />
)

export const CardDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({ className = '', ...props }) => (
    <p className={`text-sm text-[#475569] ${className}`} {...props} />
)

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', ...props }) => (
    <div className={`pt-0 ${className}`} {...props} />
)

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', ...props }) => (
    <div className={`mt-6 flex items-center pt-0 ${className}`} {...props} />
)

export default Card
