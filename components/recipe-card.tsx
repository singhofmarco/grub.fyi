'use client'

import { Button } from 'react-aria-components'
import type { Recipe } from '@/lib/types'

interface RecipeCardProps {
  recipe: Recipe
  units: 'us' | 'metric'
  onUnitsChange: (units: 'us' | 'metric') => void
  onShare: () => void
  shareFeedback: boolean
}

export function RecipeCard({
  recipe,
  units,
  onUnitsChange,
  onShare,
  shareFeedback,
}: RecipeCardProps) {
  const ingredients = units === 'us' ? recipe.ingredients_us : recipe.ingredients_metric
  const portions = recipe.portions

  return (
    <article className="rounded-[var(--radius-lg)] border border-border-subtle bg-card shadow-sm overflow-hidden">
      <div className="grid grid-cols-1 gap-8 p-6 lg:grid-cols-[1fr_1.1fr] lg:gap-10">
        {/* Left column: image + ingredients */}
        <div className="flex flex-col gap-6">
          <div className="relative aspect-square w-full overflow-hidden rounded-[var(--radius-md)] border border-border-subtle">
            {recipe.image_url ? (
              <img
                src={recipe.image_url}
                alt={recipe.title}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            ) : (
              <div className="h-full w-full bg-muted" aria-hidden />
            )}
          </div>

          <section className="flex flex-col gap-3" aria-labelledby="ingredients-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="ingredients-heading"
                className="font-serif text-xl font-semibold text-foreground"
              >
                Ingredients
              </h2>
              {/* TODO: Add portions yield */}
              <span className="text-sm text-muted-foreground">Yields {portions} portions</span>
            </div>
            <ul className="list-none p-4 space-y-3  divide-border-subtle rounded-[var(--radius-sm)] border border-border-subtle bg-background">
              {ingredients.map((ingredient, index) => (
                <li
                  key={ingredient?.name ? `${ingredient.name}-${index}` : index}
                  className="flex items-baseline justify-between gap-4 text-sm"
                >
                  <span className="min-w-0 flex-1 truncate text-foreground">
                    {ingredient?.name ?? ''}
                  </span>
                  <span className="shrink-0 text-sm font-medium tabular-nums text-primary">
                    {ingredient.quantity + ' ' + ingredient.unit}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Right column: title, meta, description, steps */}
        <div className="flex flex-col gap-4">
          <h1 className="font-serif text-2xl font-semibold text-foreground sm:text-3xl">
            {recipe.title}
          </h1>

          <p className="text-sm leading-relaxed text-muted-foreground">{recipe.description}</p>

          <div className="flex flex-wrap gap-2">
            <Button
              onPress={onShare}
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-border-subtle bg-[var(--color-btn-secondary-bg)] px-3 py-1.5 text-sm font-medium text-[var(--color-btn-secondary-foreground)] outline-none transition-colors hover:bg-[var(--color-btn-secondary-hover)] focus-visible:ring-2 focus-visible:ring-primary"
            >
              {shareFeedback ? 'Copied!' : 'Share'}
            </Button>
          </div>

          <section className="mt-2 flex flex-col gap-3" aria-labelledby="steps-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="steps-heading" className="font-serif text-xl font-semibold text-foreground">
                Steps
              </h2>
              <Button className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-border-subtle bg-[var(--color-btn-secondary-bg)] px-3 py-1.5 text-sm font-medium text-[var(--color-btn-secondary-foreground)] outline-none transition-colors hover:bg-[var(--color-btn-secondary-hover)] focus-visible:ring-2 focus-visible:ring-primary">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden
                >
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
                Keep screen on
              </Button>
            </div>
            <ol role="list" className="space-y-5 py-4">
              {recipe.steps.map((step, index) => (
                <li
                  key={`step-${index}`}
                  className="flex gap-4 text-sm leading-relaxed text-foreground"
                >
                  <span className="step-number shrink-0" aria-hidden>
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1 pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      {/* Units toggle - subtle, below card or in header */}
      <div className="border-t border-border-subtle px-6 py-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>Units:</span>
          <div
            className="flex rounded-[var(--radius-md)] border border-border-subtle p-0.5"
            role="group"
            aria-label="Measurement units"
          >
            <button
              type="button"
              onClick={() => onUnitsChange('us')}
              className={`rounded px-2.5 py-1 text-sm font-medium transition-colors ${
                units === 'us'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-foreground hover:bg-[var(--color-btn-quiet-hover)]'
              }`}
            >
              US
            </button>
            <button
              type="button"
              onClick={() => onUnitsChange('metric')}
              className={`rounded px-2.5 py-1 text-sm font-medium transition-colors ${
                units === 'metric'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-foreground hover:bg-[var(--color-btn-quiet-hover)]'
              }`}
            >
              Metric
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
