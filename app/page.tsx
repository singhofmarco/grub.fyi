import { Suspense } from 'react'
import { getRecipesForToday } from '@/lib/blob'
import { RecipePage } from '@/components/recipe-page'

export const revalidate = 86400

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
  const payload = await getRecipesForToday()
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
  return (
    <Suspense fallback={<RecipePageFallback />}>
      <RecipePage payload={payload} />
    </Suspense>
  )
}
