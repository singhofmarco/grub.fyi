import type { NextConfig } from 'next'
import { isDemoMode } from './lib/demo-mode'

const nextConfig: NextConfig = {
  reactCompiler: true,
  typedRoutes: true,
  // Demo mode reads this file at render time, so ship it with the server bundle.
  outputFileTracingIncludes: {
    '/': ['./public/demo/recipes.json'],
  },
  // Keep the demo out of search results, including images and other non-HTML files.
  async headers() {
    if (!isDemoMode()) return []
    return [
      {
        source: '/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ]
  },
}

export default nextConfig
