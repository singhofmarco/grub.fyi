/**
 * Canonical base URL for the site. Used for metadata, Open Graph, and canonical links.
 */
export function getBaseUrl(): string {
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return process.env.NEXT_PUBLIC_SITE_URL ?? 'https://grub.fyi'
}
