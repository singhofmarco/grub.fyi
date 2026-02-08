export interface Ingredient {
  name: string;
  unit: string;
  quantity: number | null;
}

export default function Home() {
  const recipe = {
    title: "Spaghetti Bolognese",
    description:
      "Spaghetti Bolognese is a classic Italian dish that features a rich and hearty meat sauce served over spaghetti. It's a comforting meal that's perfect for family dinners or gatherings.",
    ingredients: [
      {
        name: "spaghetti",
        unit: "g",
        quantity: 400,
      },
      {
        name: "olive oil",
        unit: "tbsp",
        quantity: 2,
      },
      {
        name: "onion",
        unit: "pieces",
        quantity: 1,
      },
      {
        name: "garlic cloves",
        unit: "pieces",
        quantity: 2,
      },
      {
        name: "carrot",
        unit: "pieces",
        quantity: 2,
      },
      {
        name: "celery sticks",
        unit: "pieces",
        quantity: 2,
      },
      {
        name: "ground beef",
        unit: "g",
        quantity: 500,
      },
      {
        name: "tomato paste",
        unit: "tbsp",
        quantity: 2,
      },
      {
        name: "canned chopped tomatoes",
        unit: "g",
        quantity: 400,
      },
      {
        name: "red wine",
        unit: "ml",
        quantity: 150,
      },
      {
        name: "beef stock",
        unit: "ml",
        quantity: 250,
      },
      {
        name: "dried oregano",
        unit: "tsp",
        quantity: 1,
      },
      {
        name: "dried basil",
        unit: "tsp",
        quantity: 1,
      },
      {
        name: "bay leaf",
        unit: "pieces",
        quantity: 1,
      },
      {
        name: "salt",
        unit: "to taste",
        quantity: null,
      },
      {
        name: "black pepper",
        unit: "to taste",
        quantity: null,
      },
      {
        name: "fresh basil",
        unit: "for garnish",
        quantity: null,
      },
      {
        name: "parmesan cheese",
        unit: "for serving",
        quantity: null,
      },
    ],
    steps: [
      "Cook the spaghetti in salted boiling water according to package instructions. Drain and set aside.",
      "Heat olive oil in a large pan over medium heat.",
      "Add the chopped onion, garlic, carrot, and celery. Cook until softened, about 5–7 minutes.",
      "Add the ground beef and cook until browned, breaking it up with a spoon as it cooks.",
      "Stir in tomato paste and cook for 2 minutes to deepen the flavor.",
      "Pour in the red wine (if using) and simmer until mostly reduced.",
      "Add canned chopped tomatoes, beef stock, oregano, basil, bay leaf, salt, and pepper. Stir well.",
      "Bring to a boil, then reduce heat and simmer uncovered for 30–40 minutes, stirring occasionally.",
      "Remove the bay leaf and adjust seasoning with more salt and pepper if needed.",
      "Serve the sauce over the cooked spaghetti.",
      "Garnish with fresh basil and grated Parmesan cheese before serving.",
    ],
    portions: 4,
  };

  return (
    <div className="font-sans grid items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20">
      <main className="flex flex-col gap-[32px] row-start-2 items-center sm:items-start min-xl:max-w-4xl">
        <h1 className="font-(family-name:--font-lavishly) text-7xl">
          {recipe.title}
        </h1>
        <div className="mt-6">
          <h3 className="sr-only">Description</h3>

          <div className="">{recipe.description}</div>
        </div>

        <section aria-labelledby="details-heading" className="mt-4">
          <h2 id="details-heading" className="sr-only">
            Additional details
          </h2>

          <div className="grid grid-cols-5 space-x-8">
            INGREDIENTS PLACEHOLDER
            <div className="mb-12 col-span-3">
              <h2 className="text-lg font-medium">Steps</h2>

              <div className="mt-4 space-y-6">
                <ul
                  role="list"
                  className="list-decimal space-y-2 pl-4 text-base"
                >
                  {recipe.steps?.map((step: string) => (
                    <li key={step} className="text-zinc-500">
                      <div className="text-foreground">{step}</div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="row-start-3 flex gap-[24px] flex-wrap items-center justify-center">
        <a
          className="font-mono font-medium flex tracking-wide items-center gap-2 hover:underline hover:underline-offset-4"
          href="https://singhof.dev/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Made with &#10084; by MS
        </a>
      </footer>
    </div>
  );
}
