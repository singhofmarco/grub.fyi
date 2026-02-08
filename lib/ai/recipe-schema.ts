import { z } from 'zod'
import type { MealType, Variant } from '../types'

const ingredientSchema = z.object({
  name: z.string().describe('Ingredient name'),
  quantity: z.string().describe("Amount as string, e.g. '2' or '1/2' or 'to taste'"),
  unit: z.string().describe('Unit: cups, tbsp, tsp, g, ml, pieces, pinch, etc.'),
})

export const recipeOutputSchema = z.object({
  title: z.string().describe('Recipe title'),
  description: z.string().describe('Short appetizing description, 1-2 sentences'),
  ingredients_us: z
    .array(ingredientSchema)
    .describe('Ingredients in US units (cups, tbsp, tsp, oz)'),
  ingredients_metric: z.array(ingredientSchema).describe('Ingredients in metric (g, ml)'),
  steps: z.array(z.string()).describe('Step-by-step cooking instructions, clear and concise'),
  portions: z.number().int().min(1).describe('Number of servings'),
})

export type RecipeOutput = z.infer<typeof recipeOutputSchema>

// Schema for bulk recipe generation (all 12 recipes at once)
export const bulkRecipesOutputSchema = z.object({
  breakfast_default: recipeOutputSchema,
  breakfast_vegetarian: recipeOutputSchema,
  breakfast_vegan: recipeOutputSchema,
  lunch_default: recipeOutputSchema,
  lunch_vegetarian: recipeOutputSchema,
  lunch_vegan: recipeOutputSchema,
  dinner_default: recipeOutputSchema,
  dinner_vegetarian: recipeOutputSchema,
  dinner_vegan: recipeOutputSchema,
  snack_default: recipeOutputSchema,
  snack_vegetarian: recipeOutputSchema,
  snack_vegan: recipeOutputSchema,
})

export type BulkRecipesOutput = z.infer<typeof bulkRecipesOutputSchema>

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'breakfast',
  lunch: 'lunch',
  dinner: 'dinner',
  snack: 'snack',
}

const VARIANT_INSTRUCTIONS: Record<Variant, string> = {
  default: 'The recipe can include any ingredients (meat, fish, dairy, etc.).',
  vegetarian:
    'The recipe must be vegetarian: no meat, poultry, or fish. Eggs and dairy are allowed.',
  vegan: 'The recipe must be vegan: no meat, poultry, fish, eggs, dairy, or honey.',
}

export function getRecipePrompt(mealType: MealType, variant: Variant): string {
  const meal = MEAL_LABELS[mealType]
  const variantInstruction = VARIANT_INSTRUCTIONS[variant]
  return `Generate a single ${meal} recipe. ${variantInstruction}

Requirements:
- Provide both US measurements (cups, tbsp, tsp, oz) and metric (g, ml) for all ingredients.
- Keep the recipe practical and easy to follow.
- Write 4-8 clear steps.
- Use a catchy, appetizing title and a short description (1-2 sentences).`
}

export function getBulkRecipesPrompt(): string {
  return `Generate a complete day's worth of recipes: breakfast, lunch, dinner, and snack, each with three variants (default, vegetarian, vegan).

CRITICAL VARIETY REQUIREMENTS:
- Ensure maximum diversity across all meals throughout the day
- Do NOT repeat the same main ingredients or cuisines across different meals
- Example of BAD variety: spinach salad for lunch and spinach pasta for dinner
- Example of GOOD variety: Mediterranean breakfast, Asian lunch, Italian dinner, Mexican snack
- Vary cooking methods: if breakfast is baked, make lunch grilled or sautéed
- Vary flavor profiles: balance rich, light, spicy, mild, sweet, and savory throughout the day
- For vegetarian/vegan variants, don't just remove meat - create distinct, flavorful alternatives

DIETARY REQUIREMENTS:
- Default: Can include any ingredients (meat, fish, dairy, eggs, etc.)
- Vegetarian: No meat, poultry, or fish. Eggs and dairy are allowed.
- Vegan: No meat, poultry, fish, eggs, dairy, or honey.

PORTION REQUIREMENTS:
- ALL recipes must be designed for exactly 4 portions (4 servings)
- Set portions to 4 for every recipe

GENERAL REQUIREMENTS:
- Provide both US measurements (cups, tbsp, tsp, oz) and metric (g, ml) for all ingredients
- Keep recipes practical and easy to follow
- Write 4-8 clear steps for each recipe
- Use catchy, appetizing titles and short descriptions (1-2 sentences)
- Ensure each recipe is complete and can stand alone`
}
