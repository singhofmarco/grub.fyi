export const DEFAULT_SITE_URL = 'https://grub.singhof.dev'

/**
 * Canonical base URL for the site. Used for metadata, Open Graph, and canonical links.
 * NEXT_PUBLIC_SITE_URL wins, then the Vercel project's production domain. Per-deployment
 * URLs (VERCEL_URL) are not used: Vercel can put them behind authentication, which breaks
 * link previews.
 */
export function getBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  }
  return DEFAULT_SITE_URL
}
