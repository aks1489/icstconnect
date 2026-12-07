import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  IconTarget as Target,
  IconDeviceLaptop as Laptop,
  IconAward as Award,
  IconMapPin as MapPin,
  IconMail as Mail,
  IconUsers as Users,
  IconChevronDown as ChevronDown,
  IconCertificate as Certificate,
  IconSchool as School,
  IconPhone as Phone
} from '@tabler/icons-react'
import SEOHead from '../components/common/SEOHead'

const faqData = [
  {
    q: 'Are certificates issued by ICST Chowberia government recognized?',
    a: 'Yes, ICST Chowberia provides certified diplomas and certificates recognized for private enterprise employment, competitive application credentials, and technical vocational qualification.'
  },
  {
    q: 'What are the eligibility criteria for enrolling in computer diploma courses?',
    a: 'Courses are structured for diverse levels: basic literacy for certificate courses (Class 8/10+), while advanced programming and cyber security diplomas welcome high school graduates and college students.'
  },
  {
    q: 'Does ICST provide hands-on practical lab facilities?',
    a: 'Absolutely. Every student receives dedicated lab workstation time with modern hardware, high-speed connectivity, and live programming environments under expert faculty mentorship.'
  },
  {
    q: 'How does the scholarship and fee discount program work?',
    a: 'ICST conducts an annual Talent Search Examination. High-performing students receive merit scholarships and tuition concessions. Need-based installment facilities are also supported.'
  }
]

const facultyMembers = [
  {
    name: 'Academic Directorate',
    role: 'Institute Leadership & Curriculum Direction',
    credentials: 'M.Tech / MCA, 15+ Years Industry & Academic Leadership',
    desc: 'Oversees pedagogy, industry curriculum alignment, and technical standards at ICST Chowberia.'
  },
  {
    name: 'Senior Software Faculty',
    role: 'Head of Programming & Web Technologies',
    credentials: 'B.Tech CS, Full Stack Engineer & Corporate Trainer',
    desc: 'Mentors students in Python, Java, React, database design, and modern web application development.'
  },
  {
    name: 'IT Applications & Automation Lead',
    role: 'Senior Instructor, Diploma & Professional Programs',
    credentials: 'Certified Professional Accountant & DTP Specialist',
    desc: 'Guides foundational computer literacy, advanced financial accounting (Tally Prime), and digital documentation.'
  }
]

const AboutUs: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  return (
    <>
      <SEOHead
        title="About Us - Mission, Leadership & Excellence | ICST Chowberia"
        description="Learn about ICST Chowberia mission, leadership, faculty credentials, certified tech courses, and digital education empowerment in West Bengal."
        canonicalPath="/about"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'About Us', path: '/about' }
        ]}
        schema={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqData.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.a
            }
          }))
        }}
      />

      <div className="pt-24 pb-16 min-h-screen bg-[#F8FAFC] text-[#0F172A]">
        {/* Breadcrumb Navigation */}
        <div className="container mx-auto px-4 md:px-6 mb-6">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#64748B]">
            <Link to="/" className="hover:text-[#2572AB] no-underline transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-[#0F172A] font-medium">About Us</span>
          </nav>
        </div>

        {/* Header Section */}
        <div className="container mx-auto px-4 md:px-6 mb-16">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EFF6FF] text-[#2572AB] text-xs font-medium mb-4 border border-[#BFDBFE]/80">
              <School size={16} aria-hidden="true" />
              <span>Institutional Excellence Since Inception</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-semibold text-[#0F172A] mb-6 tracking-[-0.025em]">
              About ICST Chowberia
            </h1>
            <p className="text-lg md:text-xl text-[#475569] leading-relaxed max-w-3xl mx-auto">
              Institute of Computer Science and Technology (ICST) - Chowberia is committed to empowering students with premier computer education, modern engineering tools, and career-defining technical skills.
            </p>
          </div>
        </div>

        {/* Mission & Vision Section */}
        <div className="container mx-auto px-4 md:px-6 mb-20">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="order-2 md:order-1">
              <div className="bg-[#FFFFFF] p-8 md:p-10 rounded-3xl shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] border border-slate-200/90 space-y-6">
                <div>
                  <div className="w-12 h-12 bg-[#EFF6FF] border border-[#BFDBFE]/80 rounded-2xl flex items-center justify-center text-[#2572AB] mb-4">
                    <Target size={24} aria-hidden="true" />
                  </div>
                  <h2 className="text-2xl font-semibold text-[#0F172A] mb-2 tracking-tight">Our Mission</h2>
                  <p className="text-[#475569] leading-relaxed text-sm md:text-base">
                    To make quality, industry-aligned computer education universally accessible to every aspiring student in Chowberia and neighboring districts. We eliminate digital skill gaps through hands-on practice, personalized mentoring, and ethical professional guidance.
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-200/80">
                  <div className="w-12 h-12 bg-[#EFF6FF] border border-[#BFDBFE]/80 rounded-2xl flex items-center justify-center text-[#2572AB] mb-4">
                    <Award size={24} aria-hidden="true" />
                  </div>
                  <h2 className="text-2xl font-semibold text-[#0F172A] mb-2 tracking-tight">Our Vision</h2>
                  <p className="text-[#475569] leading-relaxed text-sm md:text-base">
                    To stand as the regional benchmark in technical education, celebrated for producing confident problem solvers, certified software specialists, and digitally literate young innovators ready for global opportunities.
                  </p>
                </div>
              </div>
            </div>

            {/* Curated Lab & Campus Imagery (Zero CLS & Explicit Dimensions) */}
            <div className="order-1 md:order-2 grid grid-cols-2 gap-4">
              <div className="space-y-4 translate-y-6">
                <div className="overflow-hidden rounded-2xl shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] border border-slate-200/90 bg-[#FFFFFF] aspect-[4/3]">
                  <img
                    src="https://images.unsplash.com/photo-1524178232363-1fb2b075b655?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
                    alt="ICST Chowberia classroom seminar and student computer training"
                    width={400}
                    height={300}
                    loading="lazy"
                    className="w-full h-full object-cover transform hover:scale-[1.02] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                </div>
                <div className="overflow-hidden rounded-2xl shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] border border-slate-200/90 bg-[#FFFFFF] aspect-[4/3]">
                  <img
                    src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
                    alt="Interactive laboratory coding discussion and software development"
                    width={400}
                    height={300}
                    loading="lazy"
                    className="w-full h-full object-cover transform hover:scale-[1.02] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                </div>
              </div>
              <div className="space-y-4">
                <div className="overflow-hidden rounded-2xl shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] border border-slate-200/90 bg-[#FFFFFF] aspect-[4/3]">
                  <img
                    src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
                    alt="Students collaborating on programming projects and technical assignments"
                    width={400}
                    height={300}
                    loading="lazy"
                    className="w-full h-full object-cover transform hover:scale-[1.02] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                </div>
                <div className="overflow-hidden rounded-2xl shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] border border-slate-200/90 bg-[#FFFFFF] aspect-[4/3]">
                  <img
                    src="https://images.unsplash.com/photo-1531545514256-b1400bc00f31?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
                    alt="Instructor assisting students during hands-on IT practical session"
                    width={400}
                    height={300}
                    loading="lazy"
                    className="w-full h-full object-cover transform hover:scale-[1.02] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* E-E-A-T: Faculty & Institutional Credibility */}
        <div className="container mx-auto px-4 md:px-6 mb-20">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-3xl md:text-4xl font-semibold text-[#0F172A] mb-3 tracking-[-0.025em]">
              Institutional Leadership &amp; Faculty
            </h2>
            <p className="text-[#475569]">
              Our instructional programs are directed by experienced educators dedicated to student progress and career outcomes.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {facultyMembers.map((fac, idx) => (
              <div
                key={idx}
                className="p-8 rounded-3xl bg-[#FFFFFF] border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] hover:border-[#2572AB]/40 transition-[border-color,box-shadow] duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 bg-[#EFF6FF] border border-[#BFDBFE]/80 rounded-2xl flex items-center justify-center text-[#2572AB] mb-4">
                    <Certificate size={24} aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-semibold text-[#0F172A] mb-1">{fac.name}</h3>
                  <div className="text-xs font-semibold text-[#2572AB] mb-3">{fac.role}</div>
                  <div className="text-xs font-medium text-[#64748B] mb-3 italic">
                    {fac.credentials}
                  </div>
                  <p className="text-[#475569] text-sm leading-relaxed">{fac.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Why Choose ICST */}
        <div className="bg-[#FFFFFF] py-20 mb-20 border-y border-slate-200/90">
          <div className="container mx-auto px-4 md:px-6">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-3xl md:text-4xl font-semibold text-[#0F172A] mb-4 tracking-[-0.025em]">
                Why Students Trust ICST
              </h2>
              <p className="text-[#475569]">
                A structured, outcome-driven learning framework designed for modern technological proficiency.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  Icon: Laptop,
                  title: 'State-of-the-Art Labs',
                  description:
                    'Dedicated computer terminals, modern operating systems, high-speed fiber internet, and industry software.'
                },
                {
                  Icon: Users,
                  title: 'Personalized Mentorship',
                  description:
                    'Small batch sizes ensure every student receives one-on-one code reviews and customized doubt clearing.'
                },
                {
                  Icon: Award,
                  title: 'Verified Certifications',
                  description:
                    'Recognized diploma certificates with verifiable credentials for employment and competitive admissions.'
                }
              ].map((feature, index) => (
                <div
                  key={index}
                  className="p-8 rounded-3xl bg-[#F8FAFC] border border-slate-200/90 shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] hover:bg-[#FFFFFF] hover:border-[#2572AB]/40 transition-[background-color,border-color,box-shadow] duration-200"
                >
                  <div className="w-12 h-12 bg-[#EFF6FF] border border-[#BFDBFE]/80 rounded-2xl flex items-center justify-center text-[#2572AB] mb-6">
                    <feature.Icon size={24} aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-semibold text-[#0F172A] mb-3">{feature.title}</h3>
                  <p className="text-[#475569] text-sm leading-relaxed">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* FAQ Section with JSON-LD Sync */}
        <div className="container mx-auto px-4 md:px-6 mb-20 max-w-4xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-semibold text-[#0F172A] mb-3 tracking-[-0.025em]">
              Frequently Asked Questions
            </h2>
            <p className="text-[#475569] text-sm md:text-base">
              Common questions from prospective students and parents about admissions, courses, and certifications.
            </p>
          </div>

          <div className="space-y-4">
            {faqData.map((item, index) => (
              <div
                key={index}
                className="rounded-2xl border border-slate-200/90 bg-[#FFFFFF] shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                  className="w-full p-5 text-left font-semibold text-[#0F172A] flex items-center justify-between gap-4 cursor-pointer hover:bg-[#F8FAFC] transition-colors"
                >
                  <span className="text-base">{item.q}</span>
                  <ChevronDown
                    size={20}
                    aria-hidden="true"
                    className={`shrink-0 transition-transform duration-200 ${openFaq === index ? 'rotate-180 text-[#2572AB]' : 'text-slate-400'}`}
                  />
                </button>
                {openFaq === index && (
                  <div className="px-5 pb-5 pt-2 text-sm text-[#475569] leading-relaxed border-t border-slate-100">
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Contact & Admission CTA */}
        <div className="container mx-auto px-4 md:px-6">
          <div className="bg-[#FFFFFF] border border-slate-200/90 rounded-3xl p-8 md:p-14 text-center text-[#0F172A] shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)]">
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE]/80 text-xs font-medium">
                <span>Admissions Open</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-semibold tracking-[-0.025em] text-[#0F172A]">
                Start Your Tech Career at ICST
              </h2>
              <p className="text-[#475569] text-base md:text-lg leading-relaxed">
                Admissions are open for new academic batches. Visit our campus in Chowberia or apply online to reserve your seat today.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-[#475569] pt-2">
                <div className="flex items-center gap-2">
                  <MapPin size={18} className="text-[#2572AB]" aria-hidden="true" />
                  <span>Chowberia, West Bengal, 743290</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone size={18} className="text-[#2572AB]" aria-hidden="true" />
                  <a href="tel:+918158031706" className="text-[#475569] hover:text-[#2572AB] transition-colors no-underline tabular-nums">
                    +91 8158031706
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <Mail size={18} className="text-[#2572AB]" aria-hidden="true" />
                  <a href="mailto:info@icstconnect.in" className="text-[#475569] hover:text-[#2572AB] transition-colors no-underline">
                    info@icstconnect.in
                  </a>
                </div>
              </div>
              <div className="pt-4 flex flex-wrap justify-center gap-4">
                <Link
                  to="/courses"
                  className="px-8 py-3.5 rounded-xl bg-[#0F172A] hover:bg-[#2572AB] text-white font-semibold shadow-[0_12px_24px_-10px_rgba(15,23,42,0.28)] transition-[background-color,transform,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 no-underline"
                >
                  Explore Course Catalog
                </Link>
                <Link
                  to="/connect"
                  className="px-8 py-3.5 rounded-xl bg-[#F4F8FD] hover:bg-[#EFF6FF] text-[#0F172A] hover:text-[#2572AB] border border-slate-200/90 hover:border-[#BFDBFE]/80 font-semibold transition-[color,background-color,border-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 no-underline"
                >
                  Connect With Admissions
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default AboutUs
