import type { Recipe, RecipesPayload } from './types'

/**
 * Build a single Recipe in Schema.org JSON-LD format.
 * https://schema.org/Recipe
 */
function recipeToSchema(
  recipe: Recipe,
  options: { mealLabel: string; variantLabel: string; variant: string }
): object {
  const ingredients = recipe.ingredients_us.map((ing) =>
    `${ing.quantity} ${ing.unit} ${ing.name}`.trim().replace(/\s+/g, ' ')
  )
  return {
    '@type': 'Recipe',
    name: recipe.title,
    description: recipe.description,
    image: recipe.image_url,
    recipeYield: recipe.portions === 1 ? '1 serving' : `${recipe.portions} servings`,
    recipeIngredient: ingredients,
    recipeInstructions: recipe.steps.map((text, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      text,
    })),
    ...(options.mealLabel && { recipeCategory: options.mealLabel }),
    ...(options.variant === 'vegetarian' && {
      suitableForDiet: 'https://schema.org/VegetarianDiet',
    }),
    ...(options.variant === 'vegan' && { suitableForDiet: 'https://schema.org/VeganDiet' }),
  }
}

const MEAL_LABELS: Record<string, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
}

const VARIANT_LABELS: Record<string, string> = {
  default: 'Classic',
  vegetarian: 'Vegetarian',
  vegan: 'Vegan',
}

/**
 * Build JSON-LD script content for all recipes in a payload.
 * Returns an array of Recipe objects for Google rich results.
 */
export function buildRecipeStructuredData(payload: RecipesPayload): object[] {
  const recipes: object[] = []
  for (const [mealType, byVariant] of Object.entries(payload.recipes)) {
    const mealLabel = MEAL_LABELS[mealType] ?? mealType
    for (const [variant, recipe] of Object.entries(byVariant)) {
      const variantLabel = VARIANT_LABELS[variant] ?? variant
      recipes.push(recipeToSchema(recipe, { mealLabel, variantLabel, variant }))
    }
  }
  return recipes
}

/**
 * Build JSON-LD for the page: only the day's Recipe entities (no ItemList).
 * Use this in a single script tag for optimal SEO.
 */
export function buildRecipePageStructuredData(payload: RecipesPayload): object {
  const recipes = buildRecipeStructuredData(payload)
  return {
    '@context': 'https://schema.org',
    '@graph': recipes,
  }
}
