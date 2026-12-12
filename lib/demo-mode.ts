/**
 * Demo mode serves one saved day of recipes from public/demo instead of generating
 * a new set every day. It needs no API keys or storage, so the site can stay online
 * without running costs. Safe to import from client components.
 */
export function isDemoMode(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === 'true'
}

/** Formats a date key (YYYY-MM-DD) with the year, e.g. "February 22, 2026". */
export function formatDemoDate(dateKey: string): string {
  return new Date(`${dateKey}T00:00:00`).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

/**
 * Robots directives for the current mode. The demo is kept out of search results with
 * noindex rather than a robots.txt block, so link previews (which some sites fetch with
 * crawlers that obey robots.txt) still work.
 */
export function getRobots(): { index: boolean; follow: boolean } {
  const indexable = !isDemoMode()
  return { index: indexable, follow: indexable }
}
