import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { writeLocalSitemapFiles } from '../server/sitemapEngine.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const rootDir = path.resolve(__dirname, '..')

export async function generateSitemap() {
    const result = await writeLocalSitemapFiles({ rootDir })
    console.log(
        `[Sitemap] Generated public/sitemap.xml with ${result.urlCount} canonical URLs (${result.courseCount} courses)`
    )
    if (result.wroteDist) {
        console.log('[Sitemap] Copied to dist/sitemap.xml')
    }
    return result
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    generateSitemap().catch(console.error)
}
