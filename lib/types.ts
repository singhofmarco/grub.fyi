export type MealType = "breakfast" | "lunch" | "dinner" | "snack";
export type Variant = "default" | "vegetarian" | "vegan";

export interface IngredientRow {
  name: string;
  quantity: string;
  unit: string;
}

export interface Recipe {
  title: string;
  description: string;
  image_url: string;
  ingredients_us: IngredientRow[];
  ingredients_metric: IngredientRow[];
  steps: string[];
  portions: number;
}

export interface RecipesByVariant {
  default: Recipe;
  vegetarian: Recipe;
  vegan: Recipe;
}

export interface RecipesPayload {
  date: string;
  recipes: {
    breakfast: RecipesByVariant;
    lunch: RecipesByVariant;
    dinner: RecipesByVariant;
    snack: RecipesByVariant;
  };
}

export const MEAL_TYPES: MealType[] = [
  "breakfast",
  "lunch",
  "dinner",
  "snack",
];

export const VARIANTS: Variant[] = ["default", "vegetarian", "vegan"];
