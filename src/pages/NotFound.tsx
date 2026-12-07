import React from 'react'
import { Link } from 'react-router-dom'
import { IconHome as Home, IconBook as Book, IconInfoCircle as Info, IconAward as Award, IconAlertTriangle as AlertTriangle } from '@tabler/icons-react'
import SEOHead from '../components/common/SEOHead'

const NotFound: React.FC = () => {
  return (
    <>
      <SEOHead
        title="404 - Page Not Found | ICST Chowberia"
        description="The page you are looking for does not exist or has been moved. Explore courses, certifications, and student resources at ICST Chowberia."
        canonicalPath="/404"
        noindex={true}
      />

      <div className="min-h-[80vh] flex items-center justify-center pt-28 pb-20 px-4 bg-[#F8FAFC] text-[#0F172A]">
        <div className="max-w-2xl w-full text-center space-y-8">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80 text-xs font-medium">
            <AlertTriangle size={15} aria-hidden="true" />
            <span>404 Error · Resource Not Found</span>
          </div>

          {/* Heading */}
          <div className="space-y-4">
            <h1 className="text-4xl md:text-5xl font-semibold tracking-[-0.025em] text-[#0F172A]">
              Page Not Found
            </h1>
            <p className="text-[#475569] text-base md:text-lg max-w-lg mx-auto leading-relaxed">
              The page you are trying to reach may have been moved, renamed, or is temporarily unavailable. Let us help you get back on track.
            </p>
          </div>

          {/* Direct Helpful Action Links */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#0F172A] hover:bg-[#2572AB] text-white font-semibold shadow-[0_12px_24px_-10px_rgba(15,23,42,0.28)] transition-[background-color,transform,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 no-underline"
            >
              <Home size={18} aria-hidden="true" />
              <span>Return to Home</span>
            </Link>

            <Link
              to="/courses"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#FFFFFF] text-[#0F172A] border border-slate-200/90 font-semibold hover:bg-[#EFF6FF] hover:text-[#2572AB] hover:border-[#BFDBFE]/80 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] transition-[color,background-color,border-color,transform,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 no-underline"
            >
              <Book size={18} aria-hidden="true" />
              <span>Browse Courses</span>
            </Link>
          </div>

          {/* Quick Hub Links */}
          <div className="pt-8 border-t border-slate-200/90">
            <h2 className="text-xs font-semibold text-[#64748B] mb-4">
              Explore Popular Portals
            </h2>
            <div className="flex flex-wrap justify-center gap-3 text-sm">
              <Link
                to="/scholarships"
                className="px-4 py-2 rounded-xl bg-[#FFFFFF] border border-slate-200/90 text-[#475569] hover:text-[#2572AB] hover:bg-[#EFF6FF] hover:border-[#BFDBFE]/80 no-underline transition-[color,background-color,border-color] duration-200 flex items-center gap-1.5"
              >
                <Award size={15} aria-hidden="true" /> Scholarships
              </Link>
              <Link
                to="/about"
                className="px-4 py-2 rounded-xl bg-[#FFFFFF] border border-slate-200/90 text-[#475569] hover:text-[#2572AB] hover:bg-[#EFF6FF] hover:border-[#BFDBFE]/80 no-underline transition-[color,background-color,border-color] duration-200 flex items-center gap-1.5"
              >
                <Info size={15} aria-hidden="true" /> About ICST
              </Link>
              <Link
                to="/connect"
                className="px-4 py-2 rounded-xl bg-[#FFFFFF] border border-slate-200/90 text-[#475569] hover:text-[#2572AB] hover:bg-[#EFF6FF] hover:border-[#BFDBFE]/80 no-underline transition-[color,background-color,border-color] duration-200"
              >
                Contact &amp; Hub
              </Link>
              <Link
                to="/online-test"
                className="px-4 py-2 rounded-xl bg-[#FFFFFF] border border-slate-200/90 text-[#475569] hover:text-[#2572AB] hover:bg-[#EFF6FF] hover:border-[#BFDBFE]/80 no-underline transition-[color,background-color,border-color] duration-200"
              >
                Practice Tests
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default NotFound
