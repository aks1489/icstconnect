/**
 * Refreshes the dynamic sitemap after course creation, update, or deletion.
 * Non-blocking so admin UI operations never fail if the refresh endpoint is offline.
 */
export const refreshSitemapAfterCourseChange = async (): Promise<void> => {
    try {
        await fetch('/api/sitemap/refresh', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        })
    } catch {
        // Sitemap endpoint also dynamically fetches courses on GET /sitemap.xml
    }
}
