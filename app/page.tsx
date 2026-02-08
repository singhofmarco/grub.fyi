import { Suspense } from "react";
import { getRecipesForToday } from "@/lib/blob";
import { RecipePage } from "@/components/recipe-page";

export const revalidate = 86400;

export default async function Home() {
  const payload = await getRecipesForToday();
  if (!payload) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-serif text-2xl font-medium text-foreground">
          Recipes coming soon
        </h1>
        <p className="mt-3 text-muted-foreground">
          Today&apos;s recipes are being prepared. Check back soon.
        </p>
      </div>
    );
  }
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl px-4 py-8 sm:px-6" />}>
      <RecipePage payload={payload} />
    </Suspense>
  );
}
