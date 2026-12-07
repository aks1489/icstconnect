import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { ThinkingOrb } from 'thinking-orbs'
import SEOHead from '../common/SEOHead'

/**
 * When accessed from the production main domain (icstconnect.in / www.icstconnect.in),
 * redirects navigation attempts for `/admin` or `/admin/*` to `https://admin.icstconnect.in`.
 */
export default function AdminDomainRedirect() {
  const location = useLocation()

  useEffect(() => {
    const rawSubpath = location.pathname.replace(/^\/admin/, '') || '/'
    const targetUrl = `https://admin.icstconnect.in${rawSubpath}${location.search}${location.hash}`
    window.location.replace(targetUrl)
  }, [location])

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#F8FAFC] text-[#0F172A] p-4">
      <SEOHead
        title="Redirecting to Admin Portal - ICST Connect"
        description="Redirecting to the secure ICST Connect Administrative Portal."
        noindex={true}
      />
      <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-2xl shadow-sm text-center space-y-5 p-8 max-w-md w-full">
        <div className="flex justify-center">
          <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" aria-label="Redirecting" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">Redirecting to Admin Portal</h1>
          <p className="text-xs text-[#64748B]">Taking you to admin.icstconnect.in...</p>
        </div>
      </div>
    </div>
  )
}
