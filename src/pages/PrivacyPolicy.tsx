import React from 'react'
import { Link } from 'react-router-dom'
import {
  IconAdjustmentsHorizontal,
  IconCheck,
  IconCookie,
  IconDatabase,
  IconLock,
  IconMail,
  IconMapPin,
  IconPhone,
  IconShieldCheck,
} from '@tabler/icons-react'
import SEOHead from '../components/common/SEOHead'
import { useConsent } from '../contexts/ConsentContext'
import { STORAGE_INVENTORY } from '../utils/consent'

const PrivacyPolicy: React.FC = () => {
  const {
    preferences,
    consentRecord,
    hasAnswered,
    openPreferences,
    acceptAll,
    rejectNonEssential,
  } = useConsent()

  const formattedUpdatedDate = consentRecord?.updatedAt
    ? new Date(consentRecord.updatedAt).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Not recorded yet (non-essential data paused by default)'

  return (
    <>
      <SEOHead
        title="Privacy Policy, Cookies & Data Preferences | ICST Chowberia"
        description="Read ICST Chowberia privacy, cookies, and browser data policy. Review session cookies, local learning storage, campus map embeds, and consent controls."
        canonicalPath="/privacy-policy"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Privacy & Data Policy', path: '/privacy-policy' },
        ]}
        schema={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: 'Privacy, Cookies & Browser Data Policy - ICST Chowberia',
          description:
            'Cookie categories, browser storage inventory, student privacy practices, and interactive consent controls for ICST Connect.',
        }}
      />

      <div className="pt-24 pb-16 min-h-screen bg-[#F8FAFC] text-[#0F172A]">
        {/* Breadcrumb Navigation */}
        <div className="container mx-auto px-4 max-w-5xl mb-6">
          <nav aria-label="Breadcrumb" className="text-xs font-medium text-[#64748B] flex items-center gap-2">
            <Link to="/" className="hover:text-[#2572AB] transition-colors no-underline">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#0F172A] font-semibold">Privacy &amp; Data Policy</span>
          </nav>
        </div>

        <div className="container mx-auto px-4 max-w-5xl space-y-8">
          {/* Hero Header */}
          <section className="rounded-3xl bg-[#FFFFFF] border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] p-7 md:p-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#2572AB] text-xs font-semibold mb-4">
              <IconShieldCheck size={15} aria-hidden="true" />
              ICST Data Governance &amp; Transparency
            </div>
            <h1 className="text-3xl md:text-4xl font-semibold text-[#0F172A] tracking-tight">
              Privacy, Cookies &amp; Browser Data Policy
            </h1>
            <p className="mt-3 text-base text-[#475569] leading-relaxed max-w-3xl">
              Institute of Computer Science and Technology (ICST) Chowberia handles student, applicant, faculty, and public visitor data with strict restraint. This page explains every cookie, browser storage key, and external embed used across ICST Connect and gives you live control over optional categories.
            </p>
          </section>

          {/* Interactive Consent Status Card */}
          <section
            aria-labelledby="consent-status-heading"
            className="rounded-3xl bg-[#FFFFFF] border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] p-6 md:p-8"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-6 border-b border-slate-200/80">
              <div>
                <h2 id="consent-status-heading" className="text-xl font-semibold text-[#0F172A]">
                  Your Active Consent Settings
                </h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Last saved: <span className="font-medium text-[#0F172A]">{formattedUpdatedDate}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={openPreferences}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-slate-200/90 hover:border-[#2572AB]/40 text-sm font-semibold text-[#0F172A] hover:text-[#2572AB] transition-colors cursor-pointer"
                >
                  <IconAdjustmentsHorizontal size={16} aria-hidden="true" />
                  Customize Preferences
                </button>
                <button
                  type="button"
                  onClick={rejectNonEssential}
                  className="px-4 py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-slate-100 border border-slate-200/90 text-sm font-semibold text-[#475569] transition-colors cursor-pointer"
                >
                  Necessary Only
                </button>
                <button
                  type="button"
                  onClick={acceptAll}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2572AB] hover:bg-[#1E5E91] text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  <IconCheck size={16} aria-hidden="true" />
                  Accept All
                </button>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/90 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0F172A]">Strictly Necessary</span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Always Active
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#475569] leading-relaxed">
                  Portal authentication sessions, role permissions, client error diagnostics, and consent storage.
                </p>
              </div>

              <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/90 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0F172A]">Functional &amp; Learning</span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                      preferences.functional
                        ? 'bg-[#EFF6FF] text-[#1E5E91] border-[#BFDBFE]/80'
                        : 'bg-[#FFFFFF] text-[#64748B] border-slate-200/90'
                    }`}
                  >
                    {preferences.functional ? 'Allowed' : hasAnswered ? 'Declined' : 'Paused'}
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#475569] leading-relaxed">
                  Typing Tutor level unlocks, scroll restoration, and interactive Google Maps campus embed.
                </p>
              </div>

              <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/90 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0F172A]">Analytics &amp; Telemetry</span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                      preferences.analytics
                        ? 'bg-[#EFF6FF] text-[#1E5E91] border-[#BFDBFE]/80'
                        : 'bg-[#FFFFFF] text-[#64748B] border-slate-200/90'
                    }`}
                  >
                    {preferences.analytics ? 'Allowed' : hasAnswered ? 'Declined' : 'Paused'}
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#475569] leading-relaxed">
                  Aggregated page responsiveness insights for optimizing course and test delivery.
                </p>
              </div>
            </div>
          </section>

          {/* Cookies & Storage Inventory Table */}
          <section
            aria-labelledby="storage-inventory-heading"
            className="rounded-3xl bg-[#FFFFFF] border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] p-6 md:p-8"
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#2572AB] flex items-center justify-center shrink-0">
                <IconCookie size={20} aria-hidden="true" />
              </div>
              <div>
                <h2 id="storage-inventory-heading" className="text-xl font-semibold text-[#0F172A]">
                  Cookies &amp; Local Storage Inventory
                </h2>
                <p className="text-sm text-[#64748B]">
                  Complete inventory of keys and embeds governed by ICST Connect.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200/90">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-slate-200/90 text-xs font-semibold text-[#475569]">
                    <th className="py-3.5 px-4">Key / Service</th>
                    <th className="py-3.5 px-4">Type</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Retention</th>
                    <th className="py-3.5 px-4">Purpose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 bg-[#FFFFFF]">
                  {STORAGE_INVENTORY.map((item) => (
                    <tr key={item.name} className="align-top hover:bg-[#F8FAFC]/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#0F172A]">
                        {item.name}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#475569] whitespace-nowrap">
                        {item.storageType}
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#1E5E91] font-medium capitalize">
                          {item.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#64748B] whitespace-nowrap">
                        {item.retention}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#475569] leading-relaxed min-w-[220px]">
                        {item.purpose}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Institutional Data Practices */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="rounded-3xl bg-[#FFFFFF] border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] p-6 md:p-7 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#2572AB] flex items-center justify-center">
                <IconDatabase size={20} aria-hidden="true" />
              </div>
              <h2 className="text-lg font-semibold text-[#0F172A]">
                Admissions, Enrollment &amp; Student Portal Data
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                When you submit an enrollment application, scholarship inquiry, or online assessment inside Student, Teacher, or Staff portals, your academic information is transmitted securely to our Supabase database solely for institute administration, attendance tracking, fee records, and academic certification.
              </p>
            </section>

            <section className="rounded-3xl bg-[#FFFFFF] border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] p-6 md:p-7 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]/80 text-[#2572AB] flex items-center justify-center">
                <IconLock size={20} aria-hidden="true" />
              </div>
              <h2 className="text-lg font-semibold text-[#0F172A]">
                Third-Party Services &amp; Your Choices
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                ICST Connect loads Google Fonts for typography and gates interactive Google Maps embeds inside the footer until you allow Functional Data. We never embed third-party ad networks or sell student data. You can withdraw or update consent at any time using the Cookie Settings link in our footer.
              </p>
            </section>
          </div>

          {/* Contact & Data Requests */}
          <section className="rounded-3xl bg-[#FFFFFF] border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h2 className="text-lg font-semibold text-[#0F172A]">
                Questions or Data Correction Requests
              </h2>
              <p className="mt-1 text-sm text-[#475569]">
                Students and parents may request updates or removal of enrollment records directly through the ICST Chowberia office.
              </p>
            </div>
            <div className="flex flex-wrap gap-4 text-sm text-[#475569] shrink-0">
              <a
                href="mailto:info@icstconnect.in"
                className="inline-flex items-center gap-2 font-medium text-[#2572AB] hover:text-[#1E5E91] no-underline"
              >
                <IconMail size={17} aria-hidden="true" />
                info@icstconnect.in
              </a>
              <a
                href="tel:+918158031706"
                className="inline-flex items-center gap-2 font-medium text-[#0F172A] hover:text-[#2572AB] no-underline"
              >
                <IconPhone size={17} aria-hidden="true" />
                +91 8158031706
              </a>
              <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                <IconMapPin size={17} aria-hidden="true" />
                Chowberia, West Bengal 743290
              </span>
            </div>
          </section>
        </div>
      </div>
    </>
  )
}

export default PrivacyPolicy
