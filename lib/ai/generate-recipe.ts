import { generateText, Output } from "ai";
import { openai } from "@ai-sdk/openai";
import {
  getRecipePrompt,
  recipeOutputSchema,
  type RecipeOutput,
} from "./recipe-schema";
import type { MealType, Variant } from "../types";

export async function generateRecipe(
  mealType: MealType,
  variant: Variant
): Promise<RecipeOutput> {
  const { output } = await generateText({
    model: openai("gpt-4o-mini"),
    prompt: getRecipePrompt(mealType, variant),
    output: Output.object({
      schema: recipeOutputSchema,
      name: "Recipe",
      description: "A single recipe with US and metric ingredients",
    }),
  });
  return output as RecipeOutput;
}
