"use client";

import { Button } from "react-aria-components";
import type { Recipe } from "@/lib/types";

interface RecipeCardProps {
  recipe: Recipe;
  units: "us" | "metric";
  onUnitsChange: (units: "us" | "metric") => void;
  onShare: () => void;
  shareFeedback: boolean;
}

export function RecipeCard({
  recipe,
  units,
  onUnitsChange,
  onShare,
  shareFeedback,
}: RecipeCardProps) {
  const ingredients =
    units === "us" ? recipe.ingredients_us : recipe.ingredients_metric;
  return (
    <article className="mx-auto max-w-3xl border-l-4 border-[var(--color-cookbook-spice)] pl-6">
      <h1 className="font-serif text-3xl font-medium text-foreground sm:text-4xl">
        {recipe.title}
      </h1>
      {recipe.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element -- Plan: serve pre-optimized WebP from Blob, no next/image
        <img
          src={recipe.image_url}
          alt={recipe.title}
          className="mt-4 w-full aspect-[4/3] object-cover rounded-lg border border-border"
          loading="lazy"
        />
      ) : (
        <div
          className="mt-4 w-full aspect-[4/3] rounded-lg border border-border bg-muted"
          aria-hidden
        />
      )}
      <p className="mt-4 text-muted-foreground">{recipe.description}</p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted-foreground">
          Serves {recipe.portions}
        </span>
        <div
          className="flex rounded-md border border-border p-0.5"
          role="group"
          aria-label="Measurement units"
        >
          <button
            type="button"
            onClick={() => onUnitsChange("us")}
            className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
              units === "us"
                ? "bg-primary text-primary-foreground"
                : "text-foreground hover:bg-btn-quiet-hover"
            }`}
          >
            US
          </button>
          <button
            type="button"
            onClick={() => onUnitsChange("metric")}
            className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
              units === "metric"
                ? "bg-primary text-primary-foreground"
                : "text-foreground hover:bg-btn-quiet-hover"
            }`}
          >
            Metric
          </button>
        </div>
        <Button
          onPress={onShare}
          className="rounded-md border border-border bg-btn-secondary-bg px-3 py-1.5 text-sm font-medium text-btn-secondary-foreground hover:bg-btn-secondary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {shareFeedback ? "Copied!" : "Share"}
        </Button>
      </div>
      <section className="mt-8" aria-labelledby="ingredients-heading">
        <h2 id="ingredients-heading" className="text-lg font-medium text-foreground">
          Ingredients
        </h2>
        <ul className="mt-2 list-none space-y-1 text-foreground">
          {ingredients.map((ing, i) => (
            <li key={i}>
              {ing.quantity} {ing.unit} {ing.name}
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-8" aria-labelledby="steps-heading">
        <h2 id="steps-heading" className="text-lg font-medium text-foreground">
          Steps
        </h2>
        <ol
          role="list"
          className="mt-2 list-decimal space-y-2 pl-5 text-foreground"
        >
          {recipe.steps.map((step, i) => (
            <li key={i} className="pl-1">
              {step}
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
