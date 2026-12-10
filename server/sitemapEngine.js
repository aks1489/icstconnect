import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const DEFAULT_BASE_URL = 'https://icstconnect.in'
const DEFAULT_SUPABASE_URL = 'https://kuqzarcfinpejnjicudr.supabase.co'
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_8ztuOu77hriT0hGjwkjn5A_SfGVMV5g'

export const STATIC_SITEMAP_ROUTES = [
    { url: '/', priority: '1.0', changefreq: 'daily' },
    { url: '/courses', priority: '0.9', changefreq: 'weekly' },
    { url: '/about', priority: '0.8', changefreq: 'monthly' },
    { url: '/scholarships', priority: '0.8', changefreq: 'weekly' },
    { url: '/notifications', priority: '0.8', changefreq: 'daily' },
    { url: '/gallery', priority: '0.8', changefreq: 'weekly' },
    { url: '/online-test', priority: '0.8', changefreq: 'weekly' },
    { url: '/typing-practice', priority: '0.7', changefreq: 'monthly' },
    { url: '/connect', priority: '0.7', changefreq: 'monthly' },
    { url: '/privacy-policy', priority: '0.5', changefreq: 'monthly' }
]

const FALLBACK_COURSES = [
    { id: 1, course_name: 'Core Programming' },
    { id: 20, course_name: 'Full Stack Web Development' },
    { id: 34, course_name: 'Diploma in IT Application (DITA)' },
    { id: 36, course_name: 'Diploma in Comp Application (DCA)' },
    { id: 38, course_name: 'Diploma in Web Designing (DWD)' },
    { id: 46, course_name: 'Diploma in Cyber Security (DCSEH)' },
    { id: 48, course_name: 'Adv Diploma in Comp App (ADCA)' }
]

function escapeXml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;')
}

function toIsoDate(value, fallbackDate) {
    if (!value) return fallbackDate
    const parsed = new Date(value)
    if (Number.isNaN(parsed.getTime())) return fallbackDate
    return parsed.toISOString().split('T')[0]
}

function isIndexableCourse(course) {
    return Boolean(course && course.id)
}

export async function fetchSitemapCourses(options = {}) {
    const supabaseUrl = (
        options.supabaseUrl ||
        process.env.VITE_SUPABASE_URL ||
        process.env.SUPABASE_URL ||
        DEFAULT_SUPABASE_URL
    ).trim()
    const supabaseKey = (
        options.supabaseKey ||
        process.env.VITE_SUPABASE_ANON_KEY ||
        process.env.SUPABASE_ANON_KEY ||
        DEFAULT_SUPABASE_ANON_KEY
    ).trim()

    try {
        const supabase = createClient(supabaseUrl, supabaseKey, {
            auth: { autoRefreshToken: false, persistSession: false }
        })
        const { data, error } = await supabase
            .from('courses')
            .select('id, course_name, created_at')
            .order('id', { ascending: true })

        if (error) throw error
        if (Array.isArray(data) && data.length > 0) {
            return { courses: data, fromFallback: false }
        }
    } catch (err) {
        console.warn('[Sitemap] Supabase courses fetch error, using fallback course list:', err.message)
    }

    return { courses: FALLBACK_COURSES, fromFallback: true }
}

export async function buildSitemapXml(options = {}) {
    const baseUrl = (
        options.baseUrl ||
        process.env.VITE_SITE_URL ||
        DEFAULT_BASE_URL
    ).replace(/\/+$/, '')

    const today = new Date().toISOString().split('T')[0]
    const { courses, fromFallback } = await fetchSitemapCourses(options)
    const validCourses = courses.filter(isIndexableCourse)

    // Latest course activity timestamp refreshes the /courses index page lastmod
    let latestCourseDate = today
    if (validCourses.length > 0) {
        const dated = validCourses
            .map((c) => toIsoDate(c.updated_at || c.created_at, ''))
            .filter(Boolean)
            .sort()
        if (dated.length > 0) {
            latestCourseDate = dated[dated.length - 1]
        }
    }

    const staticUrlsXml = STATIC_SITEMAP_ROUTES.map((route) => {
        const lastmod = route.url === '/courses' ? latestCourseDate : today
        return `  <url>\n    <loc>${escapeXml(`${baseUrl}${route.url}`)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${route.changefreq}</changefreq>\n    <priority>${route.priority}</priority>\n  </url>`
    }).join('\n')

    const dynamicCourseUrlsXml = validCourses
        .map((course) => {
            const lastmod = toIsoDate(course.updated_at || course.created_at, today)
            return `  <url>\n    <loc>${escapeXml(`${baseUrl}/courses/${course.id}`)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`
        })
        .join('\n')

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${staticUrlsXml}\n${dynamicCourseUrlsXml}\n</urlset>\n`

    return {
        xml,
        urlCount: STATIC_SITEMAP_ROUTES.length + validCourses.length,
        courseCount: validCourses.length,
        fromFallback,
        generatedAt: new Date().toISOString()
    }
}

export async function writeLocalSitemapFiles(options = {}) {
    const currentFile = fileURLToPath(import.meta.url)
    const rootDir = options.rootDir || path.resolve(path.dirname(currentFile), '..')
    const result = await buildSitemapXml(options)

    const publicDir = path.join(rootDir, 'public')
    if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true })
    fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), result.xml, 'utf-8')

    const distDir = path.join(rootDir, 'dist')
    let wroteDist = false
    if (fs.existsSync(distDir)) {
        fs.writeFileSync(path.join(distDir, 'sitemap.xml'), result.xml, 'utf-8')
        wroteDist = true
    }

    return {
        ...result,
        wrotePublic: true,
        wroteDist
    }
}
