import type { ReactNode } from 'react';

interface TestLayoutProps {
    children: ReactNode;
    title?: string;
}

export default function TestLayout({ children }: TestLayoutProps) {
    return (
        <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] relative overflow-x-hidden selection:bg-[#EFF6FF] selection:text-[#2572AB]">
            {/* Content - Centered and Focused */}
            <div className="relative z-10 w-full h-full">
                {children}
            </div>
        </div>
    );
}
