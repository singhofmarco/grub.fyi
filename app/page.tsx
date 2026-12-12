import { Suspense } from 'react'
import type { Metadata } from 'next'
import { getRecipesForToday } from '@/lib/blob'
import { getDemoRecipes } from '@/lib/demo'
import { formatDemoDate, getRobots, isDemoMode } from '@/lib/demo-mode'
import { buildRecipePageStructuredData } from '@/lib/recipe-schema'
import { getBaseUrl } from '@/lib/site'
import { RecipePage } from '@/components/recipe-page'

export const revalidate = 86400

const SITE_NAME = 'grub.fyi'
const DEFAULT_DESCRIPTION =
  'AI-generated daily recipes for breakfast, lunch, dinner, and snack. Vegetarian and vegan options.'

function loadRecipes() {
  return isDemoMode() ? getDemoRecipes() : getRecipesForToday()
}

export async function generateMetadata(): Promise<Metadata> {
  const payload = await loadRecipes()
  const baseUrl = getBaseUrl()
  const title = `${SITE_NAME} — Daily recipes`
  const description = !payload
    ? DEFAULT_DESCRIPTION
    : isDemoMode()
      ? `Archived demo: recipes from ${formatDemoDate(payload.date)}. Breakfast, lunch, dinner & snack in classic, vegetarian & vegan versions.`
      : `Today's recipes (${payload.date}): breakfast, lunch, dinner & snack. Classic, vegetarian & vegan. ${DEFAULT_DESCRIPTION}`
  const ogImage = payload?.recipes?.breakfast?.default?.image_url ?? `${baseUrl}/opengraph.png`

  return {
    title,
    description,
    metadataBase: new URL(baseUrl),
    alternates: { canonical: baseUrl },
    openGraph: {
      type: 'website',
      locale: 'en',
      url: baseUrl,
      siteName: SITE_NAME,
      title,
      description,
      images: [{ url: ogImage, width: 1200, height: 630, alt: 'grub.fyi daily recipes' }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
    robots: getRobots(),
  }
}

function RecipePageFallback() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6 h-9 animate-pulse rounded-md bg-muted/50" />
      <div className="border-b border-border py-3">
        <div className="flex gap-1">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-9 w-20 animate-pulse rounded bg-muted/50" />
          ))}
        </div>
      </div>
      <div className="pt-6">
        <div className="h-64 animate-pulse rounded-lg bg-muted/50" />
      </div>
    </div>
  )
}

export default async function Home() {
  const payload = await loadRecipes()
  if (!payload && isDemoMode()) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-serif text-2xl font-medium text-foreground">Demo data missing</h1>
        <p className="mt-3 text-muted-foreground">
          Add a day of recipes to <code>public/demo</code> with <code>pnpm demo:export</code> or{' '}
          <code>pnpm demo:generate</code>.
        </p>
      </div>
    )
  }
  if (!payload) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-serif text-2xl font-medium text-foreground">Recipes coming soon</h1>
        <p className="mt-3 text-muted-foreground">
          Today&apos;s recipes are being prepared. Check back soon.
        </p>
      </div>
    )
  }
  const structuredData = buildRecipePageStructuredData(payload)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <Suspense fallback={<RecipePageFallback />}>
        <RecipePage payload={payload} />
      </Suspense>
    </>
  )
}
