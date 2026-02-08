import { z } from "zod";
import type { MealType, Variant } from "../types";

const ingredientSchema = z.object({
  name: z.string().describe("Ingredient name"),
  quantity: z.string().describe("Amount as string, e.g. '2' or '1/2' or 'to taste'"),
  unit: z.string().describe("Unit: cups, tbsp, tsp, g, ml, pieces, pinch, etc."),
});

export const recipeOutputSchema = z.object({
  title: z.string().describe("Recipe title"),
  description: z
    .string()
    .describe("Short appetizing description, 1-2 sentences"),
  ingredients_us: z
    .array(ingredientSchema)
    .describe("Ingredients in US units (cups, tbsp, tsp, oz)"),
  ingredients_metric: z
    .array(ingredientSchema)
    .describe("Ingredients in metric (g, ml)"),
  steps: z
    .array(z.string())
    .describe("Step-by-step cooking instructions, clear and concise"),
  portions: z.number().int().min(1).describe("Number of servings"),
});

export type RecipeOutput = z.infer<typeof recipeOutputSchema>;

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: "breakfast",
  lunch: "lunch",
  dinner: "dinner",
  snack: "snack",
};

const VARIANT_INSTRUCTIONS: Record<Variant, string> = {
  default: "The recipe can include any ingredients (meat, fish, dairy, etc.).",
  vegetarian:
    "The recipe must be vegetarian: no meat, poultry, or fish. Eggs and dairy are allowed.",
  vegan:
    "The recipe must be vegan: no meat, poultry, fish, eggs, dairy, or honey.",
};

export function getRecipePrompt(mealType: MealType, variant: Variant): string {
  const meal = MEAL_LABELS[mealType];
  const variantInstruction = VARIANT_INSTRUCTIONS[variant];
  return `Generate a single ${meal} recipe. ${variantInstruction}

Requirements:
- Provide both US measurements (cups, tbsp, tsp, oz) and metric (g, ml) for all ingredients.
- Keep the recipe practical and easy to follow.
- Write 4-8 clear steps.
- Use a catchy, appetizing title and a short description (1-2 sentences).`;
}
