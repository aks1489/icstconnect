import React, { useEffect, useId, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  IconAdjustmentsHorizontal,
  IconChartBar,
  IconCheck,
  IconChevronDown,
  IconCookie,
  IconDatabase,
  IconLock,
  IconShieldCheck,
  IconX,
} from '@tabler/icons-react'
import { useConsent } from '../../contexts/ConsentContext'
import { STORAGE_INVENTORY } from '../../utils/consent'

const SUPPRESSED_BANNER_PATTERNS = [
  /^\/online-test\/.+/,
  /^\/student\/tests\/.+/,
  /^\/force-password-change/,
  /^\/reset-password/,
]

interface CategorySwitchProps {
  id: string
  checked: boolean
  disabled?: boolean
  onChange: () => void
  label: string
}

const CategorySwitch: React.FC<CategorySwitchProps> = ({
  id,
  checked,
  disabled = false,
  onChange,
  label,
}) => (
  <button
    id={id}
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={onChange}
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-[background-color,border-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2572AB] focus-visible:ring-offset-2 ${
      disabled
        ? 'cursor-not-allowed border-[#2572AB]/30 bg-[#2572AB]'
        : checked
          ? 'cursor-pointer border-[#2572AB] bg-[#2572AB]'
          : 'cursor-pointer border-slate-300 bg-slate-200 hover:border-slate-400'
    }`}
  >
    <span
      className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        checked ? 'translate-x-5.5' : 'translate-x-1'
      }`}
    />
  </button>
)

export const CookieConsent: React.FC = () => {
  const {
    preferences,
    hasAnswered,
    gpcEnabled,
    isPreferencesOpen,
    openPreferences,
    closePreferences,
    acceptAll,
    rejectNonEssential,
    savePreferences,
  } = useConsent()

  const location = useLocation()
  const modalTitleId = useId()
  const [draftFunctional, setDraftFunctional] = useState(preferences.functional)
  const [draftAnalytics, setDraftAnalytics] = useState(preferences.analytics)
  const [showInventory, setShowInventory] = useState(false)

  useEffect(() => {
    if (isPreferencesOpen) {
      setDraftFunctional(preferences.functional)
      setDraftAnalytics(preferences.analytics)
    }
  }, [isPreferencesOpen, preferences.functional, preferences.analytics])

  useEffect(() => {
    if (!isPreferencesOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closePreferences()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [isPreferencesOpen, closePreferences])

  const isBannerSuppressed = SUPPRESSED_BANNER_PATTERNS.some((pattern) =>
    pattern.test(location.pathname)
  )
  const showBanner = !hasAnswered && !isPreferencesOpen && !isBannerSuppressed

  if (!showBanner && !isPreferencesOpen) {
    return null
  }

  return (
    <>
      {showBanner && (
        <aside
          role="region"
          aria-label="Cookie and browser data notice"
          className="fixed bottom-[76px] lg:bottom-6 left-4 right-4 sm:left-6 sm:right-auto sm:w-[436px] z-[1050] rounded-2xl bg-[#FFFFFF] border border-slate-200/90 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.16)] p-5 text-[#0F172A]"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#2572AB] flex items-center justify-center shrink-0">
              <IconCookie size={20} stroke={1.75} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-[#0F172A] leading-snug">
                  Cookies &amp; Browser Data
                </h2>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F8FAFC] border border-slate-200/90 text-[#64748B]">
                  Privacy Control
                </span>
              </div>
              <p className="mt-1.5 text-[13px] text-[#475569] leading-relaxed">
                ICST Connect uses essential cookies for portal security alongside optional storage for typing progress, scroll memory, and campus map embeds.
              </p>
              {gpcEnabled && (
                <p className="mt-2 text-[12px] text-[#1E5E91] bg-[#EFF6FF] border border-[#BFDBFE]/80 rounded-lg px-2.5 py-1.5 leading-snug">
                  Global Privacy Control signal detected. Non-essential data remains paused until allowed.
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={acceptAll}
              className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#2572AB] hover:bg-[#1E5E91] text-white text-[13px] font-semibold shadow-sm transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2572AB] focus-visible:ring-offset-2"
            >
              <IconCheck size={15} stroke={2} aria-hidden="true" />
              Accept All
            </button>
            <button
              type="button"
              onClick={rejectNonEssential}
              className="flex-1 min-w-[120px] inline-flex items-center justify-center px-3.5 py-2 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200/90 text-[#0F172A] text-[13px] font-semibold transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2572AB] focus-visible:ring-offset-2"
            >
              Necessary Only
            </button>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[12px]">
            <button
              type="button"
              onClick={openPreferences}
              className="inline-flex items-center gap-1.5 font-semibold text-[#2572AB] hover:text-[#1E5E91] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2572AB] rounded-md px-1 py-0.5"
            >
              <IconAdjustmentsHorizontal size={14} stroke={1.85} aria-hidden="true" />
              Customize Preferences
            </button>
            <Link
              to="/privacy-policy"
              className="font-medium text-[#64748B] hover:text-[#0F172A] transition-colors no-underline"
            >
              Privacy &amp; Data Policy
            </Link>
          </div>
        </aside>
      )}

      {isPreferencesOpen && (
        <div
          className="fixed inset-0 z-[1150] flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
          onClick={closePreferences}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={modalTitleId}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl bg-[#FFFFFF] border border-slate-200/90 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.22)] overflow-hidden text-[#0F172A]"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-200/90 flex items-start justify-between gap-4 bg-[#F8FAFC]">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#2572AB] flex items-center justify-center shrink-0">
                  <IconShieldCheck size={20} stroke={1.75} aria-hidden="true" />
                </div>
                <div>
                  <h2 id={modalTitleId} className="text-lg font-semibold text-[#0F172A]">
                    Cookie &amp; Browser Data Preferences
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[#475569]">
                    Choose which optional data categories ICST Connect may store in your browser.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closePreferences}
                aria-label="Close cookie preferences dialog"
                className="w-8 h-8 rounded-lg border border-slate-200/90 bg-[#FFFFFF] text-[#475569] hover:text-[#0F172A] hover:border-slate-300 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2572AB]"
              >
                <IconX size={16} stroke={2} aria-hidden="true" />
              </button>
            </div>

            {/* Body */}
            <div className="px-6 py-5 overflow-y-auto space-y-4">
              {gpcEnabled && (
                <div className="rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]/80 px-4 py-3 text-[13px] text-[#1E5E91]">
                  Your browser is broadcasting a Global Privacy Control (GPC) signal. Non-essential options start disabled unless you explicitly enable them below.
                </div>
              )}

              {/* Category 1: Strictly Necessary */}
              <div className="rounded-2xl border border-slate-200/90 bg-[#F8FAFC] p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#FFFFFF] border border-slate-200/90 text-[#2572AB] flex items-center justify-center shrink-0 mt-0.5">
                      <IconLock size={17} stroke={1.75} aria-hidden="true" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[15px] font-semibold text-[#0F172A]">
                          Strictly Necessary
                        </h3>
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Always Active
                        </span>
                      </div>
                      <p className="mt-1 text-[13px] text-[#475569] leading-relaxed">
                        Required for Student, Teacher, Staff, and Admin authentication sessions, permission enforcement, client error recovery, and remembering your consent choice.
                      </p>
                    </div>
                  </div>
                  <CategorySwitch
                    id="consent-essential-switch"
                    checked={true}
                    disabled={true}
                    onChange={() => {}}
                    label="Strictly necessary cookies are always enabled"
                  />
                </div>
              </div>

              {/* Category 2: Functional & Learning Experience */}
              <div className="rounded-2xl border border-slate-200/90 bg-[#FFFFFF] p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#2572AB] flex items-center justify-center shrink-0 mt-0.5">
                      <IconDatabase size={17} stroke={1.75} aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-[15px] font-semibold text-[#0F172A]">
                        Functional &amp; Learning Data
                      </h3>
                      <p className="mt-1 text-[13px] text-[#475569] leading-relaxed">
                        Stores Typing Tutor unlocked levels locally, preserves scroll position between catalog routes, and enables embedded third-party Google Maps campus directions.
                      </p>
                    </div>
                  </div>
                  <CategorySwitch
                    id="consent-functional-switch"
                    checked={draftFunctional}
                    onChange={() => setDraftFunctional((prev) => !prev)}
                    label="Toggle functional and learning browser data"
                  />
                </div>
              </div>

              {/* Category 3: Usage Analytics & Diagnostics */}
              <div className="rounded-2xl border border-slate-200/90 bg-[#FFFFFF] p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#2572AB] flex items-center justify-center shrink-0 mt-0.5">
                      <IconChartBar size={17} stroke={1.75} aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-[15px] font-semibold text-[#0F172A]">
                        Usage Analytics &amp; Diagnostics
                      </h3>
                      <p className="mt-1 text-[13px] text-[#475569] leading-relaxed">
                        Helps ICST Chowberia understand aggregate course catalog demand and interface loading speed. Personal academic records are never sold or shared with advertisers.
                      </p>
                    </div>
                  </div>
                  <CategorySwitch
                    id="consent-analytics-switch"
                    checked={draftAnalytics}
                    onChange={() => setDraftAnalytics((prev) => !prev)}
                    label="Toggle usage analytics and diagnostics"
                  />
                </div>
              </div>

              {/* Expandable Cookie & Storage Inventory */}
              <div className="rounded-2xl border border-slate-200/90 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowInventory((prev) => !prev)}
                  aria-expanded={showInventory}
                  className="w-full px-4 py-3 bg-[#F8FAFC] hover:bg-[#EFF6FF]/60 flex items-center justify-between text-[13px] font-semibold text-[#0F172A] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2572AB]"
                >
                  <span>Inspect Active Cookies &amp; Storage Keys ({STORAGE_INVENTORY.length})</span>
                  <IconChevronDown
                    size={16}
                    className={`text-[#64748B] transition-transform duration-200 ${
                      showInventory ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {showInventory && (
                  <div className="divide-y divide-slate-200/80 bg-[#FFFFFF]">
                    {STORAGE_INVENTORY.map((item) => (
                      <div key={item.name} className="px-4 py-3 text-[12px]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-[#0F172A] font-mono">
                            {item.name}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-slate-200/90 text-[#475569]">
                              {item.storageType}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#1E5E91] capitalize">
                              {item.category}
                            </span>
                          </div>
                        </div>
                        <p className="mt-1 text-[#475569] leading-relaxed">{item.purpose}</p>
                        <p className="mt-0.5 text-[#64748B]">Retention: {item.retention}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-slate-200/90 bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <Link
                to="/privacy-policy"
                onClick={closePreferences}
                className="text-[13px] font-medium text-[#2572AB] hover:text-[#1E5E91] no-underline"
              >
                Read Full Privacy &amp; Data Policy
              </Link>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={rejectNonEssential}
                  className="px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-slate-100 border border-slate-200/90 text-[#0F172A] text-[13px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2572AB]"
                >
                  Necessary Only
                </button>
                <button
                  type="button"
                  onClick={() =>
                    savePreferences({
                      functional: draftFunctional,
                      analytics: draftAnalytics,
                    })
                  }
                  className="px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-[13px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2572AB]"
                >
                  Save Preferences
                </button>
                <button
                  type="button"
                  onClick={acceptAll}
                  className="px-4 py-2 rounded-xl bg-[#2572AB] hover:bg-[#1E5E91] text-white text-[13px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2572AB]"
                >
                  Accept All
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default CookieConsent
