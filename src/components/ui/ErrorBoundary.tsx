import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
    children?: ReactNode
}

interface State {
    hasError: boolean
    error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
        error: null
    }

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error }
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('Uncaught error:', error, errorInfo)
    }

    public render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-4">
                    <div className="max-w-md w-full bg-[#FFFFFF] border border-slate-200/90 rounded-2xl shadow-[0_18px_40px_-16px_rgba(15,23,42,0.14)] p-6">
                        <h2 className="text-2xl font-semibold text-red-600 mb-3">Something went wrong</h2>
                        <p className="text-[#475569] mb-4 text-sm">The application encountered an error and could not load.</p>
                        <div className="bg-slate-100 border border-slate-200 p-4 rounded-xl overflow-auto max-h-64 mb-4">
                            <code className="text-xs text-red-700">
                                {this.state.error?.toString()}
                            </code>
                        </div>
                        <button
                            onClick={() => window.location.reload()}
                            className="w-full bg-[#0F172A] hover:bg-[#2572AB] text-white py-2.5 px-4 rounded-xl transition-colors font-semibold text-sm cursor-pointer"
                        >
                            Reload Page
                        </button>
                    </div>
                </div>
            )
        }

        return this.props.children
    }
}
