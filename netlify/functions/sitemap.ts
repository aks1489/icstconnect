import type { Handler } from '@netlify/functions'
import { buildSitemapXml } from '../../server/sitemapEngine.js'

const handler: Handler = async (event) => {
    try {
        const result = await buildSitemapXml()

        // Allow client-triggered refresh calls (POST /api/sitemap/refresh)
        if (event.httpMethod === 'POST') {
            let buildHookTriggered = false
            const hookUrl = (process.env.NETLIFY_BUILD_HOOK_URL || '').trim()
            if (hookUrl) {
                try {
                    const hookRes = await fetch(hookUrl, { method: 'POST' })
                    buildHookTriggered = hookRes.ok
                } catch (hookErr) {
                    console.warn('[Sitemap] Build hook trigger failed:', hookErr)
                }
            }

            return {
                statusCode: 200,
                headers: {
                    'Content-Type': 'application/json',
                    'Cache-Control': 'no-store'
                },
                body: JSON.stringify({
                    success: true,
                    urlCount: result.urlCount,
                    courseCount: result.courseCount,
                    fromFallback: result.fromFallback,
                    generatedAt: result.generatedAt,
                    buildHookTriggered
                })
            }
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/xml; charset=utf-8',
                'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600'
            },
            body: result.xml
        }
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to generate sitemap'
        console.error('[sitemap] Error:', message)
        return {
            statusCode: 500,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ success: false, error: message })
        }
    }
}

export { handler }
