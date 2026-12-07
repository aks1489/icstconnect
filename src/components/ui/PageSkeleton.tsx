import { ThinkingOrb } from 'thinking-orbs'
import Skeleton from './Skeleton'

const PageSkeleton = () => {
    return (
        <div
            className="min-h-screen bg-[#F8FAFC] pt-24 pb-12"
            role="status"
            aria-label="Loading page content"
        >
            <div className="container mx-auto px-4">
                <div className="flex flex-col items-center justify-center gap-3 mb-10">
                    <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" aria-label="Loading" />
                    <Skeleton className="h-7 w-56 rounded-lg" />
                    <Skeleton className="h-4 w-80 max-w-full rounded-lg" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                        <div key={i} className="bg-[#FFFFFF] rounded-2xl p-6 border border-slate-200/90 shadow-xs h-72 flex flex-col">
                            <Skeleton className="w-12 h-12 rounded-xl mb-5" />
                            <Skeleton className="h-5 w-3/4 mb-3 rounded-md" />
                            <Skeleton className="h-4 w-full mb-2 rounded-md" />
                            <Skeleton className="h-4 w-5/6 mb-6 rounded-md" />
                            <div className="mt-auto">
                                <Skeleton className="h-10 w-full rounded-xl" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

export default PageSkeleton
