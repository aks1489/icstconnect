import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const rootDir = path.resolve(__dirname, '..')
const distDir = path.join(rootDir, 'dist')

let courseCatalog = {}
try {
  const catalogPath = path.join(__dirname, 'course-seo-catalog.json')
  if (fs.existsSync(catalogPath)) {
    courseCatalog = JSON.parse(fs.readFileSync(catalogPath, 'utf-8'))
  }
} catch (e) {
  console.warn('[Prerender] Could not load course-seo-catalog.json:', e.message)
}

const BASE_URL = process.env.VITE_SITE_URL || 'https://icstconnect.in'
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://kuqzarcfinpejnjicudr.supabase.co'
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_8ztuOu77hriT0hGjwkjn5A_SfGVMV5g'

const defaultOrgSchema = {
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  name: 'Institute of Computer Science and Technology (ICST) Chowberia',
  alternateName: 'ICST Chowberia',
  url: BASE_URL,
  logo: `${BASE_URL}/logo.png`,
  description:
    'Premier institute providing computer education, IT diplomas, coding courses, and government-recognized certifications in Chowberia, West Bengal.',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Chowberia',
    addressLocality: 'Bangaon / Chowberia',
    addressRegion: 'West Bengal',
    postalCode: '743273',
    addressCountry: 'IN'
  },
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+91-8158031706',
    contactType: 'admissions',
    email: 'info@icstconnect.in',
    availableLanguage: ['English', 'Bengali', 'Hindi']
  },
  sameAs: ['https://www.facebook.com/icstconnect', 'https://www.instagram.com/icstconnect/']
}

// Static public route metadata
const routeMetadata = [
  {
    path: '/',
    title: 'ICST Connect - Computer Science & Technology Institute | Chowberia',
    description:
      'Official student and public portal for ICST Chowberia. Explore certified computer courses, programming diplomas, online tests, and academic scholarships.',
    h1: 'Master Computer Science & Technology Skills at ICST Chowberia',
    shortTitle: 'Home',
    schema: defaultOrgSchema
  },
  {
    path: '/about',
    title: 'About Us - Mission, Leadership & Excellence | ICST Chowberia',
    description:
      'Learn about ICST Chowberia mission, leadership, faculty credentials, certified tech courses, and digital education empowerment in West Bengal.',
    h1: 'About ICST Chowberia - Mission, Leadership & Excellence',
    shortTitle: 'About Us',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'AboutPage',
      name: 'About ICST Chowberia',
      description: 'Mission, vision, faculty, and educational impact of ICST Chowberia.',
      mainEntity: defaultOrgSchema
    }
  },
  {
    path: '/courses',
    title: 'Computer Courses & Professional IT Diplomas | ICST Chowberia',
    description:
      'Explore certified computer courses at ICST Chowberia: ADCA, DCA, DITA, Python, Java, Full Stack Web Development, Financial Accounting, and Cyber Security.',
    h1: 'Explore Our Certified Computer Courses & Diplomas',
    shortTitle: 'Courses',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'ICST Chowberia Course Catalog',
      description: 'Certified diploma and certificate programs in computer technology and software development.',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Adv Diploma in Comp App (ADCA)' },
        { '@type': 'ListItem', position: 2, name: 'Diploma in IT Application (DITA)' },
        { '@type': 'ListItem', position: 3, name: 'Full Stack Web Development' },
        { '@type': 'ListItem', position: 4, name: 'Diploma in Cyber Security (DCSEH)' }
      ]
    }
  },
  {
    path: '/scholarships',
    title: 'Merit Scholarships & Talent Search Results | ICST Chowberia',
    description:
      'Discover ICST Chowberia Talent Search scholarships, position holders, merit awards, and academic fee discount programs for deserving students.',
    h1: 'Honoring Academic Excellence & Future Leaders - ICST Scholarships',
    shortTitle: 'Scholarships',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Who is eligible for ICST Talent Search Scholarships?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Students enrolled in secondary or higher education who achieve top percentiles in the annual ICST Talent Search Examination are eligible for tuition fee concessions and merit awards.'
          }
        },
        {
          '@type': 'Question',
          name: 'How can I check ICST scholarship results?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Results and position holder lists are published directly on the ICST Connect Scholarship Portal and notice board annually.'
          }
        }
      ]
    }
  },
  {
    path: '/notifications',
    title: 'Notice Board, Circulars & Academic Updates | ICST Chowberia',
    description:
      'Stay updated with official notices, exam timetables, batch announcements, and institutional circulars from ICST Chowberia.',
    h1: 'Official Notifications & Academic Circulars - ICST Chowberia',
    shortTitle: 'Notice Board',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'ICST Chowberia Notice Board',
      description: 'Official bulletins and academic announcements.'
    }
  },
  {
    path: '/gallery',
    title: 'Campus Moments & Event Gallery | ICST Chowberia',
    description:
      'Browse photos of classroom activities, computer lab sessions, annual celebrations, scholarship distribution, and workshops at ICST Chowberia.',
    h1: 'Campus Life & Event Gallery - ICST Chowberia',
    shortTitle: 'Gallery',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'ImageGallery',
      name: 'ICST Chowberia Campus Life Gallery',
      description: 'Photos and event highlights from ICST Chowberia campus.'
    }
  },
  {
    path: '/online-test',
    title: 'Free Online Computer Practice Tests & Quizzes | ICST Chowberia',
    description:
      'Test your knowledge with practice tests in computer fundamentals, programming, web design, and office automation at ICST Chowberia.',
    h1: 'Online Computer Assessment Zone & Practice Tests',
    shortTitle: 'Online Test',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'Quiz',
      name: 'ICST Online Computer Science Assessments',
      description: 'Interactive quizzes in computer fundamentals and programming.'
    }
  },
  {
    path: '/typing-practice',
    title: 'Typing Speed Test & Accuracy Tutor Online | ICST Chowberia',
    description:
      'Practice touch typing with timed tests (10s to 120s), track words per minute (WPM), accuracy, and unlock higher skill tiers at ICST Chowberia.',
    h1: 'Interactive Typing Speed Test & Practice Tutor',
    shortTitle: 'Typing Tutor',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'ICST Interactive Typing Tutor',
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'All'
    }
  },
  {
    path: '/connect',
    title: 'ICST Ecosystem, Social Hub & Direct Contact | ICST Chowberia',
    description:
      'Connect with ICST Chowberia: quick links, social media channels, discount coupons, companion portals, and direct WhatsApp / phone assistance.',
    h1: 'ICST Connect - Ecosystem & Community Social Hub',
    shortTitle: 'Connect',
    schema: defaultOrgSchema
  },
  {
    path: '/privacy-policy',
    title: 'Privacy Policy, Cookies & Data Preferences | ICST Chowberia',
    description:
      'Read ICST Chowberia privacy, cookies, and browser data policy. Review session cookies, local learning storage, campus map embeds, and consent controls.',
    h1: 'Privacy, Cookies & Browser Data Policy',
    shortTitle: 'Privacy & Data Policy',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Privacy, Cookies & Browser Data Policy - ICST Chowberia',
      description: 'Cookie categories, browser storage inventory, student privacy practices, and interactive consent controls for ICST Connect.'
    }
  }
]

async function fetchSupabaseData() {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

  let courses = []
  let notifications = []

  try {
    const { data: coursesData } = await supabase
      .from('courses')
      .select('id, course_name, description, duration, fees, category, syllabus')
      .order('id', { ascending: true })
    if (coursesData && coursesData.length > 0) courses = coursesData
  } catch (err) {
    console.warn('[Prerender] Supabase courses fetch error, using fallback:', err.message)
  }

  try {
    const { data: notifData } = await supabase
      .from('notifications')
      .select('id, title, date, message, type')
      .order('created_at', { ascending: false })
      .limit(6)
    if (notifData && notifData.length > 0) notifications = notifData
  } catch (err) {
    console.warn('[Prerender] Supabase notifications fetch error:', err.message)
  }

  if (courses.length === 0) {
    courses = [
      { id: 1, course_name: 'Certificate in C Programming', description: 'Master foundational C programming, syntax, control structures, and pointers.', duration: '6 Months', category: 'Core Programming', syllabus: ['Programming Logic & Flowcharts', 'C Syntax & Variables', 'Control Structures & Loops', 'Arrays & Functions', 'Pointers & Memory'] },
      { id: 20, course_name: 'Full Stack Web Development', description: 'Comprehensive modern web development from HTML/CSS to React and Node.js.', duration: '18 Months', category: 'Web Technologies', syllabus: ['HTML5 & CSS3', 'JavaScript ES6+', 'React.js Frontend', 'Node.js & Express', 'PostgreSQL & Databases'] },
      { id: 34, course_name: 'Diploma in IT Application (DITA)', description: 'Diploma course covering office automation, database management, and internet tools.', duration: '12 Months', category: 'Computer Diploma', syllabus: ['Computer Fundamentals', 'MS Word & Excel', 'PowerPoint & Access', 'Internet & Cyber Security'] },
      { id: 48, course_name: 'Adv Diploma in Comp App (ADCA)', description: 'Advanced computer applications with databases, programming, and software projects.', duration: '12 Months', category: 'Advanced Diploma', syllabus: ['Advanced IT Concepts', 'Database Administration', 'Web Design Basics', 'Software Project Lab'] }
    ]
  }

  return { courses, notifications }
}

function cleanBaseTemplate(rawHtml) {
  return rawHtml
    .replace(/<title>[\s\S]*?<\/title>/gi, '')
    .replace(/<meta\s+name=["']description["'][\s\S]*?>/gi, '')
    .replace(/<meta\s+name=["']robots["'][\s\S]*?>/gi, '')
    .replace(/<link\s+rel=["']canonical["'][\s\S]*?>/gi, '')
    .replace(/<meta\s+property=["']og:[\s\S]*?>/gi, '')
    .replace(/<meta\s+name=["']twitter:[\s\S]*?>/gi, '')
    .replace(/<script\s+type=["']application\/ld\+json["'][\s\S]*?<\/script>/gi, '')
    .replace(/<div\s+id=["']root["']>[\s\S]*?<\/div>/gi, '<div id="root"></div>')
}

function resolveLogoAssetPath() {
  try {
    const assetsDir = path.join(distDir, 'assets')
    if (fs.existsSync(assetsDir)) {
      const logoFile = fs.readdirSync(assetsDir).find((f) => /^logo-.*\.(jpg|jpeg|png|webp)$/i.test(f))
      if (logoFile) return `/assets/${logoFile}`
    }
  } catch {
    // Fallback to static icon
  }
  return '/ICST.png'
}

function renderHeader(activePath, logoUrl) {
  const navItems = [
    { label: 'Home', href: '/' },
    { label: 'Courses', href: '/courses' },
    { label: 'Scholarships', href: '/scholarships' },
    { label: 'Notifications', href: '/notifications' },
    { label: 'Gallery', href: '/gallery' },
    { label: 'Online Test', href: '/online-test' },
    { label: 'Typing', href: '/typing-practice' },
    { label: 'Connect', href: '/connect' },
    { label: 'About Us', href: '/about' }
  ]

  return `
  <header style="position: fixed; top: 0; left: 0; right: 0; z-index: 1040; background: rgba(255, 255, 255, 0.92); backdrop-filter: blur(16px); border-bottom: 1px solid rgba(226, 232, 240, 0.85); color: #0F172A; font-family: 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
    <div style="max-width: 1280px; margin: 0 auto; padding: 12px 24px; display: flex; align-items: center; justify-content: space-between; gap: 16px;">
      <a href="/" style="text-decoration: none; display: inline-flex; align-items: center; gap: 12px; color: #0F172A;">
        <img src="${logoUrl}" alt="ICST Chowberia Official Institute Logo" width="40" height="40" style="width: 40px; height: 40px; border-radius: 12px; object-fit: cover; border: 1px solid rgba(226, 232, 240, 0.8);" />
        <span style="display: flex; flex-direction: column;">
          <span style="font-weight: 700; font-size: 18px; line-height: 1; letter-spacing: -0.02em; color: #0F172A;">ICST</span>
          <span style="font-size: 10px; font-weight: 500; letter-spacing: 0.08em; text-transform: uppercase; color: #64748B;">Chowberia</span>
        </span>
      </a>
      <nav aria-label="Main Navigation" style="display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 14px; font-weight: 500;">
        ${navItems
          .map((item) => {
            const isActive = item.href === activePath
            const style = isActive
              ? 'color: #2572AB; background: #EFF6FF; font-weight: 600;'
              : 'color: #475569; background: transparent;'
            return `<a href="${item.href}" style="text-decoration: none; padding: 6px 12px; border-radius: 8px; ${style}">${item.label}</a>`
          })
          .join('')}
        <a href="/connect" style="margin-left: 8px; padding: 8px 18px; border-radius: 12px; background: #0F172A; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600;">Portal Login</a>
      </nav>
    </div>
  </header>`
}

function renderBreadcrumbs(route, parent) {
  if (route.path === '/') return ''
  return `
  <nav aria-label="Breadcrumb" style="max-width: 1200px; margin: 24px auto 0 auto; padding: 0 16px; font-size: 13px; color: #64748B; font-family: 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
    <a href="/" style="color: #2572AB; text-decoration: none;">Home</a>
    ${parent ? ` / <a href="${parent.url}" style="color: #2572AB; text-decoration: none;">${parent.name}</a>` : ''}
    / <span style="color: #0F172A; font-weight: 600;">${route.shortTitle || route.h1}</span>
  </nav>`
}

function renderFooter(logoUrl) {
  return `
  <footer style="background: #0A192F; color: #CBD5E1; padding: 56px 16px 28px 16px; margin-top: 60px; border-top: 1px solid rgba(255, 255, 255, 0.1); font-size: 14px; font-family: 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
    <div style="max-width: 1200px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 32px;">
      <div>
        <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 14px;">
          <img src="${logoUrl}" alt="ICST Chowberia Official Institute Logo" width="44" height="44" style="width: 44px; height: 44px; border-radius: 12px; object-fit: cover; background: #FFFFFF;" />
          <div>
            <div style="color: #FFFFFF; font-size: 17px; font-weight: 600;">ICST Chowberia</div>
            <div style="color: #7DD3FC; font-size: 12px;">Institute of Computer Science &amp; Technology</div>
          </div>
        </div>
        <p style="line-height: 1.6; margin: 0 0 12px 0; color: #94A3B8;">Practical computer science education, recognized IT diplomas, and scholarship initiatives serving students across Chowberia and North 24 Parganas.</p>
      </div>
      <div>
        <h3 style="color: #FFFFFF; font-size: 15px; margin: 0 0 14px 0; font-weight: 600;">Campus Contact</h3>
        <p style="margin: 0 0 8px 0; line-height: 1.5;">Chowberia, West Bengal 743290, India</p>
        <p style="margin: 0 0 8px 0;">Phone: <a href="tel:+918158031706" style="color: #7DD3FC; text-decoration: none;">+91 8158031706</a></p>
        <p style="margin: 0;">Email: <a href="mailto:info@icstconnect.in" style="color: #7DD3FC; text-decoration: none;">info@icstconnect.in</a></p>
      </div>
      <div>
        <h3 style="color: #FFFFFF; font-size: 15px; margin: 0 0 14px 0; font-weight: 600;">Quick Navigation</h3>
        <ul style="list-style: none; padding: 0; margin: 0; line-height: 2;">
          <li><a href="/courses" style="color: #CBD5E1; text-decoration: none;">All Courses &amp; Diplomas</a></li>
          <li><a href="/online-test" style="color: #CBD5E1; text-decoration: none;">Online Practice Tests</a></li>
          <li><a href="/typing-practice" style="color: #CBD5E1; text-decoration: none;">Typing Speed Tutor</a></li>
          <li><a href="/scholarships" style="color: #CBD5E1; text-decoration: none;">Scholarship Talent Search</a></li>
          <li><a href="/notifications" style="color: #CBD5E1; text-decoration: none;">Academic Notice Board</a></li>
          <li><a href="/gallery" style="color: #CBD5E1; text-decoration: none;">Campus Gallery</a></li>
          <li><a href="/privacy-policy" style="color: #CBD5E1; text-decoration: none;">Privacy &amp; Data Policy</a></li>
        </ul>
      </div>
    </div>
    <div style="max-width: 1200px; margin: 36px auto 0 auto; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.1); text-align: center; font-size: 12px; color: #94A3B8;">
      <p style="margin: 0;">&copy; ${new Date().getFullYear()} Institute of Computer Science and Technology (ICST) Chowberia. All rights reserved.</p>
    </div>
  </footer>`
}

function renderSemanticArticle(route, context) {
  const { path } = route

  if (path === '/') {
    return `
    <article style="background: #FFFFFF; color: #0F172A; font-family: 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
      <section style="max-width: 1280px; margin: 0 auto; padding: 56px 24px 64px 24px;">
        <header style="max-width: 720px;">
          <div style="display: inline-flex; align-items: center; gap: 8px; background: #F8FAFC; color: #475569; border: 1px solid rgba(226, 232, 240, 0.9); padding: 5px 14px; border-radius: 9999px; font-size: 12px; font-weight: 500; margin-bottom: 24px;">
            <span style="width: 6px; height: 6px; border-radius: 9999px; background: #2572AB;"></span>
            <span>ICST Chowberia · Career IT Institute</span>
          </div>
          <h1 style="font-size: clamp(2.25rem, 4.5vw, 3.85rem); font-weight: 600; color: #0F172A; line-height: 1.08; letter-spacing: -0.03em; margin: 0 0 20px 0;">${route.h1}</h1>
          <p style="font-size: 18px; color: #475569; line-height: 1.6; max-width: 600px; margin: 0 0 32px 0;">Join ICST Chowberia to master recognized IT diplomas, modern programming frameworks, and hands-on practical computing skills.</p>
          <div style="display: flex; flex-wrap: wrap; gap: 14px; margin-bottom: 36px;">
            <a href="/courses" style="display: inline-flex; align-items: center; gap: 8px; padding: 14px 28px; border-radius: 12px; background: #0F172A; color: #FFFFFF; font-weight: 600; font-size: 15px; text-decoration: none;">Explore Courses &rarr;</a>
          </div>
          <div style="padding-top: 20px; border-top: 1px solid rgba(226, 232, 240, 0.8); display: flex; flex-wrap: wrap; gap: 24px; font-size: 13px; color: #475569; font-weight: 500;">
            <span>Certified Courses</span>
            <span>Hands-on Training</span>
            <span>Expert Mentors</span>
          </div>
        </header>
      </section>

      <section style="background: #F4F8FD; border-top: 1px solid rgba(226, 232, 240, 0.8); padding: 48px 24px;">
        <div style="max-width: 1280px; margin: 0 auto;">
          <h2 style="font-size: 24px; font-weight: 600; color: #0F172A; margin: 0 0 20px 0;">Flagship Computer Courses &amp; Diplomas</h2>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px;">
            <div style="background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.9); border-radius: 16px; padding: 24px;">
              <h3 style="font-size: 18px; font-weight: 600; color: #0F172A; margin: 0 0 8px 0;">Adv Diploma in Comp App (ADCA)</h3>
              <p style="font-size: 14px; color: #475569; line-height: 1.6; margin: 0 0 14px 0;">12-Month advanced program covering software fundamentals, databases, programming, web design, and office productivity.</p>
              <a href="/courses/48" style="color: #2572AB; font-weight: 600; font-size: 14px; text-decoration: none;">View Course Details &rarr;</a>
            </div>
            <div style="background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.9); border-radius: 16px; padding: 24px;">
              <h3 style="font-size: 18px; font-weight: 600; color: #0F172A; margin: 0 0 8px 0;">Diploma in IT Application (DITA)</h3>
              <p style="font-size: 14px; color: #475569; line-height: 1.6; margin: 0 0 14px 0;">Comprehensive 12-month foundational IT diploma with intensive practical labs in office automation and database tools.</p>
              <a href="/courses/34" style="color: #2572AB; font-weight: 600; font-size: 14px; text-decoration: none;">View Course Details &rarr;</a>
            </div>
            <div style="background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.9); border-radius: 16px; padding: 24px;">
              <h3 style="font-size: 18px; font-weight: 600; color: #0F172A; margin: 0 0 8px 0;">Full Stack Web Development</h3>
              <p style="font-size: 14px; color: #475569; line-height: 1.6; margin: 0 0 14px 0;">Build modern web apps from ground up using React, JavaScript ES6+, Node.js, and relational database systems.</p>
              <a href="/courses/20" style="color: #2572AB; font-weight: 600; font-size: 14px; text-decoration: none;">View Course Details &rarr;</a>
            </div>
          </div>
        </div>
      </section>
    </article>`
  }

  if (path === '/courses') {
    return `
    <article style="max-width: 1200px; margin: 24px auto; padding: 0 16px; font-family: system-ui, -apple-system, sans-serif;">
      <header style="margin-bottom: 32px;">
        <h1 style="font-size: 34px; font-weight: 800; color: #0f172a; line-height: 1.25; margin: 0 0 16px 0;">${route.h1}</h1>
        <p style="font-size: 18px; color: #475569; line-height: 1.6; max-width: 900px; margin: 0;">Browse our complete catalog of certified computer courses, programming diplomas, financial accounting software, and professional IT certifications at ICST Chowberia.</p>
      </header>

      <section style="margin: 36px 0;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">All Course Offerings &amp; Specializations</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px;">
          ${context.courses.filter(c => c.id !== 69).map(c => `
            <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px;">
              <span style="font-size: 12px; font-weight: 700; color: #2563eb; text-transform: uppercase;">${c.category || 'Diploma Course'}</span>
              <h3 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 8px 0;">${c.course_name}</h3>
              <p style="font-size: 14px; color: #64748b; line-height: 1.5; margin: 0 0 12px 0;">${c.description || 'Comprehensive computer training program with certified curriculum.'}</p>
              <div style="display: flex; justify-content: space-between; align-items: center; font-size: 13px; font-weight: 600; color: #475569;">
                <span>Duration: ${c.duration || 'Flexible'}</span>
                <a href="/courses/${c.id}" style="color: #2563eb; text-decoration: none;">Syllabus &rarr;</a>
              </div>
            </div>
          `).join('\n')}
        </div>
      </section>

      <section style="margin: 36px 0; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 24px;">
        <h2 style="font-size: 20px; font-weight: 700; color: #1e40af; margin-top: 0; margin-bottom: 12px;">Admission Consultation &amp; Seat Booking</h2>
        <p style="font-size: 15px; color: #1e3a8a; line-height: 1.6; margin: 0 0 16px 0;">Have questions about which diploma fits your career aspiration? Contact our academic counseling desk at Chowberia for personalized course guidance.</p>
        <a href="tel:+918158031706" style="display: inline-block; background: #2563eb; color: #ffffff; padding: 10px 20px; border-radius: 8px; font-weight: 600; text-decoration: none;">Call Helpline: +91 8158031706</a>
      </section>
    </article>`
  }

  if (path.startsWith('/courses/')) {
    const course = context.course
    const syllabusList = (course.syllabus && course.syllabus.length > 0)
      ? course.syllabus
      : [
          'Module 1: Computing Fundamentals & Hardware Overview',
          'Module 2: Core Programming Logic & Flowcharts',
          'Module 3: Hands-on Practical Lab Implementation',
          'Module 4: Real-world Software Project Development',
          'Module 5: Final Examination, Viva & Government Certification'
        ]

    const careerPathways = (course.careerPathways && course.careerPathways.length > 0)
      ? course.careerPathways
      : [
          'Software Assistant & Developer roles',
          'Information Technology & Systems Support Specialist',
          'Computer Operator & Office Automation Executive',
          'Independent Technology Consultant & Freelancer'
        ]

    return `
    <article style="max-width: 1200px; margin: 24px auto; padding: 0 16px; font-family: system-ui, -apple-system, sans-serif;">
      <header style="margin-bottom: 24px;">
        <span style="display: inline-block; background: #eff6ff; color: #1d4ed8; padding: 4px 12px; border-radius: 9999px; font-size: 13px; font-weight: 600; margin-bottom: 10px;">${course.category || 'Professional IT Course'}</span>
        <h1 style="font-size: 32px; font-weight: 800; color: #0f172a; margin: 0 0 12px 0;">${course.course_name} - Course Syllabus, Fees &amp; Certification</h1>
        <p style="font-size: 18px; color: #475569; line-height: 1.6; margin: 0;">${course.description || `Certified training program in ${course.course_name} with practical laboratory projects and personal mentorship at ICST Chowberia near Bongaon.`}</p>
      </header>

      <section style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin: 24px 0; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px;">
        <div>
          <strong style="color: #64748b; font-size: 12px; text-transform: uppercase;">Duration</strong>
          <p style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 4px 0 0 0;">${course.duration || 'Flexible'}</p>
        </div>
        <div>
          <strong style="color: #64748b; font-size: 12px; text-transform: uppercase;">Training Mode</strong>
          <p style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 4px 0 0 0;">100% In-Person Practical Labs</p>
        </div>
        <div>
          <strong style="color: #64748b; font-size: 12px; text-transform: uppercase;">Certification</strong>
          <p style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 4px 0 0 0;">${course.credential || 'Government Recognized Diploma'}</p>
        </div>
        <div>
          <strong style="color: #64748b; font-size: 12px; text-transform: uppercase;">Course Fee</strong>
          <p style="font-size: 18px; font-weight: 700; color: #16a34a; margin: 4px 0 0 0;">${course.fees?.total ? `₹${course.fees.total.toLocaleString()}` : 'Affordable Monthly Plan'}</p>
        </div>
      </section>

      ${course.prerequisites ? `
      <section style="margin: 28px 0; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px;">
        <h2 style="font-size: 20px; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 8px;">Eligibility &amp; Course Prerequisites</h2>
        <p style="font-size: 15px; color: #475569; line-height: 1.6; margin: 0 0 10px 0;"><strong>Prerequisites:</strong> ${course.prerequisites}</p>
        ${course.competencies ? `<p style="font-size: 15px; color: #475569; line-height: 1.6; margin: 0;"><strong>Key Competencies Covered:</strong> ${course.competencies}</p>` : ''}
      </section>` : ''}

      <section style="margin: 32px 0;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">Curriculum &amp; Detailed Syllabus Modules</h2>
        <p style="font-size: 15px; color: #475569; line-height: 1.6;">The curriculum for ${course.course_name} at ICST Chowberia is structured to balance conceptual clarity with hands-on computer lab assignments. Over 70% of class time is dedicated to individual workstation practicals and project development.</p>
        <ul style="margin: 16px 0 0 0; padding-left: 20px; line-height: 1.8; color: #334155; font-size: 15px;">
          ${syllabusList.map(item => `<li><strong>${item}</strong></li>`).join('\n')}
        </ul>
      </section>

      <section style="margin: 32px 0;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">Career Pathways &amp; Employment Opportunities</h2>
        <p style="font-size: 15px; color: #475569; line-height: 1.6;">Completing ${course.course_name} validates your technical proficiency and prepares you for employment opportunities in private enterprise, government exams, and remote freelance markets:</p>
        <ul style="margin: 12px 0 0 0; padding-left: 20px; line-height: 1.8; color: #334155; font-size: 15px;">
          ${careerPathways.map(role => `<li><strong>${role}</strong></li>`).join('\n')}
        </ul>
      </section>

      <section style="margin: 32px 0; background: #f1f5f9; border-radius: 12px; padding: 22px;">
        <h2 style="font-size: 20px; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 12px;">Why Study at ICST Chowberia, Bongaon?</h2>
        <ul style="padding-left: 20px; line-height: 1.8; color: #334155; font-size: 15px; margin: 0;">
          <li><strong>100% Practical Lab Training:</strong> Individual dedicated computer workstation for every student during every class.</li>
          <li><strong>Free Extra Practice Lab:</strong> Daily lab practice available Monday to Friday from 10:00 AM to 1:00 PM at zero extra charge.</li>
          <li><strong>Government Recognized Certification:</strong> ISO 9001:2015 certified diplomas valid for employment registration and corporate jobs.</li>
          <li><strong>Expert Faculty Mentorship:</strong> Direct 1-on-1 problem-solving and software project guidance.</li>
          <li><strong>Local Access:</strong> Located centrally at Chowberia, easily accessible from Bongaon, Gaighata, Gopalnagar, and North 24 Parganas.</li>
        </ul>
      </section>

      <section style="margin: 32px 0; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 24px;">
        <h2 style="font-size: 20px; font-weight: 700; color: #1e40af; margin-top: 0; margin-bottom: 12px;">Admission Guidance &amp; Course Enrollment</h2>
        <p style="font-size: 15px; color: #1e3a8a; line-height: 1.6; margin: 0 0 16px 0;">Admissions are conducted on a first-come, first-served basis at our Chowberia campus. Every enrolled student receives access to free extra practice classes (Monday to Friday, 10:00 AM - 1:00 PM), course study materials, and personal instructor mentorship.</p>
        <div style="display: flex; flex-wrap: gap; gap: 12px;">
          <a href="tel:+918158031706" style="display: inline-block; background: #2563eb; color: #ffffff; padding: 10px 20px; border-radius: 8px; font-weight: 600; text-decoration: none;">Call Admissions: +91 8158031706</a>
          <a href="/courses" style="display: inline-block; background: #ffffff; color: #1e40af; border: 1px solid #93c5fd; padding: 10px 20px; border-radius: 8px; font-weight: 600; text-decoration: none;">View All Courses</a>
        </div>
      </section>
    </article>`
  }

  if (path === '/notifications') {
    const notifs = context.notifications && context.notifications.length > 0
      ? context.notifications
      : [
          { title: 'Academic Admissions Open for 2026 Batch', date: 'March 2026', message: 'Enrollment is open for ADCA, DITA, and Web Development diplomas at Chowberia campus.' },
          { title: 'Semester Practical Examination Timetable', date: 'February 2026', message: 'Practical lab exam schedules and hall tickets released for enrolled students.' },
          { title: 'ICST Talent Search Merit Results Announced', date: 'January 2026', message: 'Merit scholarship rank list published. Felicitations to award-winning school participants.' }
        ]

    return `
    <article style="max-width: 1200px; margin: 24px auto; padding: 0 16px; font-family: system-ui, -apple-system, sans-serif;">
      <header style="margin-bottom: 32px;">
        <h1 style="font-size: 34px; font-weight: 800; color: #0f172a; line-height: 1.25; margin: 0 0 16px 0;">${route.h1}</h1>
        <p style="font-size: 18px; color: #475569; line-height: 1.6; max-width: 900px; margin: 0;">Stay informed with verified institutional circulars, examination schedules, batch timetables, scholarship results, and administrative bulletins from the Institute of Computer Science and Technology (ICST) Chowberia.</p>
      </header>

      <section style="margin: 36px 0;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">Latest Notice Board Bulletins</h2>
        <div style="display: grid; gap: 16px;">
          ${notifs.map(n => `
            <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <span style="font-size: 12px; font-weight: 700; color: #2563eb; text-transform: uppercase;">Official Notice</span>
                <span style="font-size: 13px; color: #64748b;">${n.date || 'Recent'}</span>
              </div>
              <h3 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 8px 0;">${n.title}</h3>
              <p style="font-size: 14px; color: #475569; line-height: 1.6; margin: 0;">${n.message}</p>
            </div>
          `).join('\n')}
        </div>
      </section>

      <section style="margin: 36px 0;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">Notice Verification &amp; Office Support</h2>
        <p style="font-size: 15px; color: #475569; line-height: 1.6;">For queries regarding circulars, duplicate mark sheet issuance, or roll number verification, please visit the ICST administrative desk at Chowberia campus or reach our staff at +91 8158031706.</p>
      </section>
    </article>`
  }

  if (path === '/gallery') {
    return `
    <article style="max-width: 1200px; margin: 24px auto; padding: 0 16px; font-family: system-ui, -apple-system, sans-serif;">
      <header style="margin-bottom: 32px;">
        <h1 style="font-size: 34px; font-weight: 800; color: #0f172a; line-height: 1.25; margin: 0 0 16px 0;">${route.h1}</h1>
        <p style="font-size: 18px; color: #475569; line-height: 1.6; max-width: 900px; margin: 0;">Explore visual highlights from the Institute of Computer Science and Technology (ICST) Chowberia. From hands-on coding sessions in modern computer laboratories to annual scholarship felicitations and workshops.</p>
      </header>

      <section style="margin: 36px 0;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">Campus Facilities &amp; Event Categories</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px;">
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 22px;">
            <h3 style="font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 0;">High-Speed Computer Labs</h3>
            <p style="font-size: 14px; color: #64748b; line-height: 1.6;">Dedicated computer workstations, fiber internet connection, modern software stacks, and individual lab terminal access.</p>
          </div>
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 22px;">
            <h3 style="font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 0;">Talent Search Felicitations</h3>
            <p style="font-size: 14px; color: #64748b; line-height: 1.6;">Annual merit award ceremonies celebrating meritorious students from participating schools across North 24 Parganas.</p>
          </div>
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 22px;">
            <h3 style="font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 0;">Workshops &amp; Seminars</h3>
            <p style="font-size: 14px; color: #64748b; line-height: 1.6;">Technical seminars on cybersecurity hygiene, modern web development frameworks, and digital accounting with Tally.</p>
          </div>
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 22px;">
            <h3 style="font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 0;">Campus Life &amp; Celebrations</h3>
            <p style="font-size: 14px; color: #64748b; line-height: 1.6;">Collaborative project showcases, friendly mentorship atmosphere, Saraswati Puja celebrations, and educational seminars.</p>
          </div>
        </div>
      </section>

      <section style="margin: 36px 0;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">Schedule an In-Person Campus Tour</h2>
        <p style="font-size: 15px; color: #475569; line-height: 1.6;">Students and parents are welcome to visit our computer labs and inspect course curriculum in person. Our Chowberia campus is open Monday to Saturday from 9:00 AM to 6:00 PM.</p>
      </section>
    </article>`
  }

  if (path === '/online-test') {
    return `
    <article style="max-width: 1200px; margin: 24px auto; padding: 0 16px; font-family: system-ui, -apple-system, sans-serif;">
      <header style="margin-bottom: 32px;">
        <h1 style="font-size: 34px; font-weight: 800; color: #0f172a; line-height: 1.25; margin: 0 0 16px 0;">${route.h1}</h1>
        <p style="font-size: 18px; color: #475569; line-height: 1.6; max-width: 900px; margin: 0;">Assess and strengthen your digital computing skills with free interactive practice quizzes engineered by ICST faculty. Test your proficiency in computer fundamentals, programming, web design, and office productivity tools.</p>
      </header>

      <section style="margin: 36px 0;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">Practice Assessment Quizzes &amp; Categories</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px;">
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 22px;">
            <h3 style="font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 0;">Computer Fundamentals &amp; OS</h3>
            <p style="font-size: 14px; color: #64748b; line-height: 1.6;">Hardware architecture, memory hierarchies, input/output peripherals, Windows utilities, and file system management.</p>
          </div>
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 22px;">
            <h3 style="font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 0;">Office Automation &amp; Spreadsheets</h3>
            <p style="font-size: 14px; color: #64748b; line-height: 1.6;">MS Word formatting, Excel formulas (VLOOKUP, SUMIFS), pivot tables, and PowerPoint presentation creation.</p>
          </div>
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 22px;">
            <h3 style="font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 0;">Programming Languages</h3>
            <p style="font-size: 14px; color: #64748b; line-height: 1.6;">Syntax, loops, conditionals, object-oriented concepts, and functions across C, C++, and Python languages.</p>
          </div>
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 22px;">
            <h3 style="font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 0;">Web Technologies &amp; Cyber Safety</h3>
            <p style="font-size: 14px; color: #64748b; line-height: 1.6;">HTML5 structure, CSS styling, responsive layout principles, browser security, and malware protection.</p>
          </div>
        </div>
      </section>

      <section style="margin: 36px 0;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">Assessment Rules &amp; Learning Benchmarks</h2>
        <ul style="padding-left: 20px; line-height: 1.8; color: #334155; font-size: 15px;">
          <li><strong>Instant Result &amp; Analytics:</strong> Automatic score calculation upon submission with comprehensive feedback.</li>
          <li><strong>Timed Quiz Sessions:</strong> Real-time countdown timer to help you train under actual exam conditions.</li>
          <li><strong>Zero Negative Penalties:</strong> Designed for self-paced evaluation and continuous skill improvement.</li>
          <li><strong>Keyboard Typing Practice:</strong> Pair your quiz preparation with our online <a href="/typing-practice" style="color: #2563eb; font-weight: 600;">Interactive Typing Tutor</a>.</li>
        </ul>
      </section>
    </article>`
  }

  if (path === '/connect') {
    return `
    <article style="max-width: 1200px; margin: 24px auto; padding: 0 16px; font-family: system-ui, -apple-system, sans-serif;">
      <header style="margin-bottom: 32px;">
        <h1 style="font-size: 34px; font-weight: 800; color: #0f172a; line-height: 1.25; margin: 0 0 16px 0;">${route.h1}</h1>
        <p style="font-size: 18px; color: #475569; line-height: 1.6; max-width: 900px; margin: 0;">Welcome to ICST Connect, the institutional hub for the Institute of Computer Science and Technology (ICST) Chowberia. Access direct contacts, social channels, companion tools, and location directions.</p>
      </header>

      <section style="margin: 36px 0;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">Campus Location &amp; Contact Information</h2>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
          <p style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 8px 0;">Institute of Computer Science and Technology (ICST) Chowberia</p>
          <p style="color: #475569; line-height: 1.6; margin: 0 0 16px 0;">
            Vill- Chowberia, P.O- Chowberia, P.S- Bongaon<br />
            Dist- North 24 Parganas, West Bengal, PIN - 743273
          </p>
          <div style="display: flex; flex-wrap: wrap; gap: 20px; font-size: 15px;">
            <p style="margin: 0;"><strong>Direct Helpline:</strong> <a href="tel:+918158031706" style="color: #2563eb; text-decoration: none;">+91 8158031706</a></p>
            <p style="margin: 0;"><strong>Email Inquiries:</strong> <a href="mailto:info@icstconnect.in" style="color: #2563eb; text-decoration: none;">info@icstconnect.in</a></p>
            <p style="margin: 0;"><strong>Office Hours:</strong> Mon – Sat: 9:00 AM – 6:00 PM</p>
          </div>
        </div>
      </section>

      <section style="margin: 36px 0;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">Digital Portals &amp; Student Tools</h2>
        <ul style="padding-left: 20px; line-height: 1.8; color: #334155; font-size: 15px;">
          <li><a href="/courses" style="color: #2563eb; font-weight: 600;">Course Catalog:</a> Complete diploma syllabus and career outcomes.</li>
          <li><a href="/online-test" style="color: #2563eb; font-weight: 600;">Online Assessments:</a> Practice computer quizzes and tests.</li>
          <li><a href="/typing-practice" style="color: #2563eb; font-weight: 600;">Typing Speed Tutor:</a> Measure your typing WPM and accuracy metrics.</li>
          <li><a href="/scholarships" style="color: #2563eb; font-weight: 600;">Scholarship Portal:</a> Talent search results and merit concessions.</li>
        </ul>
      </section>

      <section style="margin: 36px 0;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">Directions &amp; Campus Transit Guide</h2>
        <p style="font-size: 15px; color: #475569; line-height: 1.6;">Our campus is situated in Chowberia, easily reached by bus or shared auto from Bangaon Railway Station (25 minutes) and Gaighata. Ample parking and friendly assistance available on arrival.</p>
      </section>
    </article>`
  }

  if (path === '/about') {
    return `
    <article style="max-width: 1200px; margin: 24px auto; padding: 0 16px; font-family: system-ui, -apple-system, sans-serif;">
      <header style="margin-bottom: 32px;">
        <h1 style="font-size: 34px; font-weight: 800; color: #0f172a; line-height: 1.25; margin: 0 0 16px 0;">${route.h1}</h1>
        <p style="font-size: 18px; color: #475569; line-height: 1.6; max-width: 900px; margin: 0;">Established to bridge academic computer knowledge with real-world engineering skills, ICST Chowberia delivers industry-aligned technical education in North 24 Parganas.</p>
      </header>

      <section style="margin: 36px 0;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">Our Educational Mission &amp; Vision</h2>
        <p style="font-size: 15px; color: #475569; line-height: 1.6;">Our mission is to democratize high-quality computer education and modern software engineering skills for students across Chowberia, Bangaon, Gaighata, and surrounding districts. We ensure that every student gains confidence with modern computer hardware, operating systems, coding paradigms, and productivity software.</p>
      </section>

      <section style="margin: 36px 0;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">Faculty Mentorship &amp; Practical Training Pedagogy</h2>
        <p style="font-size: 15px; color: #475569; line-height: 1.6;">Our instructors are seasoned software practitioners and certified computer educators who provide personalized 1-on-1 guidance during lab hours. With free daily practice sessions, students get unmatched hands-on laboratory time.</p>
      </section>
    </article>`
  }

  if (path === '/scholarships') {
    return `
    <article style="max-width: 1200px; margin: 24px auto; padding: 0 16px; font-family: system-ui, -apple-system, sans-serif;">
      <header style="margin-bottom: 32px;">
        <h1 style="font-size: 34px; font-weight: 800; color: #0f172a; line-height: 1.25; margin: 0 0 16px 0;">${route.h1}</h1>
        <p style="font-size: 18px; color: #475569; line-height: 1.6; max-width: 900px; margin: 0;">Recognizing and supporting academic talent through the annual ICST Talent Search Examination, merit awards, and substantial tuition fee concessions for meritorious candidates.</p>
      </header>

      <section style="margin: 36px 0;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">ICST Talent Search Examination Overview</h2>
        <p style="font-size: 15px; color: #475569; line-height: 1.6;">Every year, ICST Chowberia conducts regional talent search examinations in collaboration with local schools to identify exceptional aptitude in mathematics, general science, and digital literacy. Top rankers receive merit certificates, trophies, and full or partial scholarships on professional IT courses.</p>
      </section>

      <section style="margin: 36px 0;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">Scholarship Concessions &amp; Benefits</h2>
        <ul style="padding-left: 20px; line-height: 1.8; color: #334155; font-size: 15px;">
          <li><strong>Rank 1 – 3:</strong> Up to 100% tuition fee waiver on selected computer diploma programs.</li>
          <li><strong>Rank 4 – 10:</strong> 50% tuition fee waiver plus complimentary study materials.</li>
          <li><strong>Merit Certificates:</strong> Official certificates awarded to all qualifying school participants.</li>
        </ul>
      </section>
    </article>`
  }

  if (path === '/typing-practice') {
    return `
    <article style="max-width: 1200px; margin: 24px auto; padding: 0 16px; font-family: system-ui, -apple-system, sans-serif;">
      <header style="margin-bottom: 32px;">
        <h1 style="font-size: 34px; font-weight: 800; color: #0f172a; line-height: 1.25; margin: 0 0 16px 0;">${route.h1}</h1>
        <p style="font-size: 18px; color: #475569; line-height: 1.6; max-width: 900px; margin: 0;">Improve your touch typing speed and accuracy with our interactive typing tutor. Features timed tests (10s, 30s, 60s, 120s), live words per minute (WPM) tracking, and progressive challenge tiers.</p>
      </header>

      <section style="margin: 36px 0;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">Typing Speed Benchmarks &amp; Tiers</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px;">
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px;">
            <strong style="color: #64748b; font-size: 12px; text-transform: uppercase;">Beginner</strong>
            <p style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 4px 0 0 0;">0 - 25 WPM</p>
          </div>
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px;">
            <strong style="color: #64748b; font-size: 12px; text-transform: uppercase;">Intermediate</strong>
            <p style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 4px 0 0 0;">26 - 45 WPM</p>
          </div>
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px;">
            <strong style="color: #64748b; font-size: 12px; text-transform: uppercase;">Professional</strong>
            <p style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 4px 0 0 0;">46 - 70 WPM</p>
          </div>
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px;">
            <strong style="color: #64748b; font-size: 12px; text-transform: uppercase;">Master</strong>
            <p style="font-size: 18px; font-weight: 700; color: #16a34a; margin: 4px 0 0 0;">70+ WPM</p>
          </div>
        </div>
      </section>

      <section style="margin: 36px 0;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">Why Master Touch Typing?</h2>
        <p style="font-size: 15px; color: #475569; line-height: 1.6;">Touch typing is an indispensable core skill for software developers, data entry specialists, copywriters, and office executives. Practicing daily for just 15 minutes increases productivity and reduces keyboard strain.</p>
      </section>
    </article>`
  }

  return `
  <article style="max-width: 1200px; margin: 24px auto; padding: 0 16px; font-family: system-ui, -apple-system, sans-serif;">
    <header style="margin-bottom: 24px;">
      <h1 style="font-size: 32px; font-weight: 800; color: #0f172a; margin: 0 0 12px 0;">${route.h1}</h1>
      <p style="font-size: 16px; color: #475569; line-height: 1.6; margin: 0;">${route.description}</p>
    </header>
  </article>`
}

export async function prerender() {
  if (!fs.existsSync(distDir)) {
    console.error('[Prerender] dist directory not found. Please run vite build first.')
    return
  }

  const rawTemplate = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8')
  const cleanTemplate = cleanBaseTemplate(rawTemplate)
  const { courses, notifications } = await fetchSupabaseData()

  const logoUrl = resolveLogoAssetPath()
  const allRoutes = [...routeMetadata]

  for (const course of courses) {
    if (!course.id || course.id === 69) continue // exclude dummy test courses
    const meta = courseCatalog[course.id] || {}

    const enrichedDesc = (course.description && course.description.length > 120)
      ? course.description
      : (meta.description || course.description || `Certified computer training in ${course.course_name} at ICST Chowberia, Bongaon. Practical laboratory sessions, expert faculty mentorship, and government recognized certification.`)

    const enrichedSyllabus = (course.syllabus && course.syllabus.length > 0)
      ? course.syllabus
      : (meta.syllabus || [
          'Module 1: Computing Fundamentals & Hardware Overview',
          'Module 2: Core Programming Logic & Flowcharts',
          'Module 3: Hands-on Practical Lab Implementation',
          'Module 4: Real-world Software Project Development',
          'Module 5: Final Examination, Viva & Government Certification'
        ])

    const credential = meta.credential || 'Government Recognized Diploma / Certificate (ICST Certified)'
    const prerequisites = meta.prerequisites || 'Secondary School (10th pass) or basic computer literacy'
    const competencies = meta.competencies || 'Hands-on practical computing, software tools, and digital problem solving'
    const careerPathways = meta.careerPathways || [
      'Junior Technical Specialist',
      'Computer Operator and Office Automation Executive',
      'Information Technology Assistant',
      'Independent Technology Consultant & Freelancer'
    ]

    const fullCourse = {
      ...course,
      description: enrichedDesc,
      syllabus: enrichedSyllabus,
      credential,
      prerequisites,
      competencies,
      careerPathways
    }

    const courseUrl = `/courses/${course.id}`

    // Meta description between 120 and 160 characters
    let metaDesc = enrichedDesc
    if (metaDesc.length > 158) {
      metaDesc = `${metaDesc.substring(0, 155)}...`
    }

    allRoutes.push({
      path: courseUrl,
      title: `${course.course_name} Course Details & Syllabus | ICST Chowberia`,
      description: metaDesc,
      h1: `${course.course_name} - Course Syllabus, Fees & Certification`,
      shortTitle: course.course_name,
      parent: { url: '/courses', name: 'Courses' },
      course: fullCourse,
      schema: {
        '@context': 'https://schema.org',
        '@type': 'Course',
        name: course.course_name,
        courseCode: course.short_code || undefined,
        description: enrichedDesc,
        inLanguage: 'en-IN',
        provider: defaultOrgSchema,
        educationalCredentialAwarded: credential,
        occupationalCredentialAwarded: credential,
        coursePrerequisites: prerequisites,
        competencyRequired: competencies,
        timeRequired: course.duration ? `P${course.duration.replace(/\D/g, '')}M` : undefined,
        hasCourseInstance: {
          '@type': 'CourseInstance',
          courseMode: 'In-Person Classroom & Practical Lab',
          courseWorkload: `${course.duration || '6 Months'} hands-on laboratory training`,
          location: {
            '@type': 'Place',
            name: 'ICST Chowberia Campus',
            address: defaultOrgSchema.address
          }
        }
      }
    })
  }

  console.log(`[Prerender] Generating rich static HTML for ${allRoutes.length} canonical public views (pruned thin enroll forms)...`)

  for (const route of allRoutes) {
    const canonicalUrl = `${BASE_URL}${route.path}`
    const ogImage = `${BASE_URL}/logo.png`

    // Build breadcrumb schema
    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${BASE_URL}/`
        },
        ...(route.parent
          ? [
              {
                '@type': 'ListItem',
                position: 2,
                name: route.parent.name,
                item: `${BASE_URL}${route.parent.url}`
              },
              {
                '@type': 'ListItem',
                position: 3,
                name: route.shortTitle || route.title.split(' - ')[0].split(' | ')[0],
                item: canonicalUrl
              }
            ]
          : route.path !== '/'
          ? [
              {
                '@type': 'ListItem',
                position: 2,
                name: route.shortTitle || route.title.split(' - ')[0].split(' | ')[0],
                item: canonicalUrl
              }
            ]
          : [])
      ]
    }

    const schemasHtml = `
  <script type="application/ld+json" id="seo-schema-main">
${JSON.stringify(route.schema, null, 2)}
  </script>
  <script type="application/ld+json" id="seo-schema-breadcrumbs">
${JSON.stringify(breadcrumbSchema, null, 2)}
  </script>`

    let html = cleanTemplate

    // 1. Insert title, meta description, canonical, OpenGraph, Twitter, and schemas into <head>
    const headAdditions = `
  <title>${route.title}</title>
  <meta name="description" content="${route.description}" />
  <link rel="canonical" href="${canonicalUrl}" />
  <meta name="robots" content="index, follow" />
  <meta property="og:title" content="${route.title}" />
  <meta property="og:description" content="${route.description}" />
  <meta property="og:url" content="${canonicalUrl}" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${ogImage}" />
  <meta property="og:site_name" content="ICST Connect" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${route.title}" />
  <meta name="twitter:description" content="${route.description}" />
  <meta name="twitter:image" content="${ogImage}" />
${schemasHtml}
`
    html = html.replace('</head>', `${headAdditions}\n</head>`)

    // 2. Inject rich semantic HTML into <div id="root">
    // This gives crawlers instant rich text and high content-to-code ratio.
    // React's createRoot cleanly takes over the root container upon JS execution.
    const richCrawlableBody = `
  <div class="prerendered-content" style="min-height: 100vh; padding-top: 64px; display: flex; flex-direction: column; background: ${route.path === '/' ? '#FFFFFF' : '#F8FAFC'}; color: #0F172A; font-family: 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
    ${renderHeader(route.path, logoUrl)}
    ${renderBreadcrumbs(route, route.parent)}
    <main style="flex: 1;">
      ${renderSemanticArticle(route, { courses, notifications, course: route.course })}
    </main>
    ${renderFooter(logoUrl)}
  </div>`

    html = html.replace('<div id="root"></div>', `<div id="root">${richCrawlableBody}</div>`)

    // 3. Write to target directory
    if (route.path === '/') {
      fs.writeFileSync(path.join(distDir, 'index.html'), html, 'utf-8')
    } else {
      const targetDir = path.join(distDir, ...route.path.split('/').filter(Boolean))
      if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true })
      fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf-8')
    }
  }

  console.log(`[Prerender] Successfully generated rich pre-rendered static HTML for all ${allRoutes.length} public routes!`)
}

// Run if called directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  prerender().catch(console.error)
}
