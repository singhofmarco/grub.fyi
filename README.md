# grub.fyi

[![Test](https://github.com/singhofmarco/grub.fyi/actions/workflows/test.yml/badge.svg)](https://github.com/singhofmarco/grub.fyi/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

grub.fyi published a new set of AI-generated recipes every day: breakfast, lunch, dinner and a snack, each in a classic, vegetarian and vegan version. Ingredients switch between US and metric units.

The whole site is one statically rendered page. It has no database and no user accounts, and its running costs came mostly from generating twelve images a day.

Daily generation is now switched off, and the site runs in [demo mode](#demo-mode), showing one saved day. The generation pipeline described below is still in the code and works as before when demo mode is off.

## How it works

```mermaid
flowchart LR
  Cron["Vercel Cron<br/>daily, 05:00 UTC"] --> Route["GET /api/cron/generate-recipes"]
  Route -->|"1 structured-output call"| LLM["GPT-4o<br/>12 recipes, Zod schema"]
  Route -->|"12 calls"| Img["gpt-image-2"]
  Img --> Sharp["Sharp<br/>800×800 WebP"]
  Sharp --> Blob[("Vercel Blob")]
  LLM --> Blob
  Page["app/page.tsx<br/>ISR, revalidate 24h"] -->|"recipes-YYYY-MM-DD.json"| Blob
```

1. **Generate.** A daily Vercel Cron job calls the generation route. It asks GPT-4o for all twelve recipes in one request, using the AI SDK's structured output with a Zod schema ([`lib/ai/recipe-schema.ts`](lib/ai/recipe-schema.ts)), so the response is typed and validated rather than parsed from free text.
2. **Illustrate.** For each recipe, the route generates a photo from its title and ingredients, then uses Sharp to resize it and convert it to WebP before upload ([`lib/ai/generate-recipe-image.ts`](lib/ai/generate-recipe-image.ts)). The page serves these files directly, without Next.js image optimization.
3. **Store.** The recipes go to Vercel Blob as one date-keyed JSON file (`recipes-YYYY-MM-DD.json`), and the images go under `images/YYYY-MM-DD/`. Storage is append-only, so every past day stays available.
4. **Serve.** The home page is rendered statically and revalidated once a day. It reads today's file and falls back to yesterday's until the cron job has run.

## Design decisions

- **No database.** A day's data is written once and read many times, so a JSON file in object storage behind a CDN is enough.
- **Idempotent cron.** The route checks whether today's file already exists before calling any model, so a retried or duplicated cron run costs nothing ([`route.ts`](app/api/cron/generate-recipes/route.ts)).
- **One model call for the text.** Generating all twelve recipes together lets the model vary them across the day and avoid repeats, which separate calls could not.
- **Authenticated endpoint.** The cron route requires `Authorization: Bearer $CRON_SECRET`, checked in constant time ([`lib/cron-auth.ts`](lib/cron-auth.ts)).
- **SEO.** Each recipe is published as schema.org `Recipe` JSON-LD with diet markers for vegetarian and vegan variants ([`lib/recipe-schema.ts`](lib/recipe-schema.ts)).
- **Accessible UI.** Tabs and toggles are built on [React Aria Components](https://react-spectrum.adobe.com/react-aria/). The default tab follows the visitor's local time of day, and the selected meal is kept in the URL (`?meal=dinner`) so links open the right tab.

## Demo mode

With `NEXT_PUBLIC_DEMO_MODE=true`, the site serves one saved day of recipes from [`public/demo`](public/demo) instead of generating new ones ([`lib/demo.ts`](lib/demo.ts)):

- The page reads `public/demo/recipes.json`, and the images are served from `public/demo/images`.
- The hero shows the date the recipes are from in place of the countdown to the next batch.
- The generation route returns `404` without calling any model, so the cron job costs nothing.
- The site is kept out of search results with `noindex, nofollow`, both as a meta tag and as an `X-Robots-Tag` header on every response. It uses `noindex` rather than a `robots.txt` block so link previews on social sites still work.

Demo mode needs no API keys or storage, so it can run on a free hosting plan indefinitely. To save a day into `public/demo`:

```bash
pnpm demo:export 2026-02-22   # copy a day generated earlier, from Vercel Blob
pnpm demo:generate            # or generate a new day with OpenAI
```

Both commands write to a temporary folder first and only replace `public/demo` when they finish, so a failed run leaves the existing demo untouched.

## Tech stack

Next.js 16 (App Router, React Compiler) · React 19 · TypeScript · Tailwind CSS 4 · Vercel AI SDK · OpenAI · Zod · Sharp · Vercel Blob · Vitest · ESLint · Prettier · Husky

## Getting started

Requires Node.js 24 (see `.nvmrc`) and pnpm.

The quickest way to see the site is demo mode, which uses the saved day in `public/demo` and needs no keys:

```bash
pnpm install
NEXT_PUBLIC_DEMO_MODE=true pnpm dev
```

To run the full generation pipeline, set the variables below in `.env.local`:

```bash
cp .env.example .env.local
pnpm dev
```

| Variable                | Used for                                              |
| ----------------------- | ----------------------------------------------------- |
| `OPENAI_API_KEY`        | Generating recipes and images                         |
| `OPENAI_IMAGE_MODEL`    | Optional image model; defaults to `gpt-image-2`       |
| `BLOB_READ_WRITE_TOKEN` | Reading and writing recipes in Vercel Blob            |
| `CRON_SECRET`           | Authorizing calls to the generation route             |
| `NEXT_PUBLIC_DEMO_MODE` | `true` serves the saved demo day instead              |
| `NEXT_PUBLIC_SITE_URL`  | Canonical URL; defaults to `https://grub.singhof.dev` |

Outside demo mode, in development the page reads recipes from a local file, `data/recipes-YYYY-MM-DD.json` (git-ignored), instead of from Blob. To run the site locally, save a day's JSON there in the shape of `RecipesPayload` in [`lib/types.ts`](lib/types.ts).

To trigger generation by hand (this calls OpenAI and writes to Blob):

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/generate-recipes
```

## Scripts

| Command                       | What it does                                 |
| ----------------------------- | -------------------------------------------- |
| `pnpm dev`                    | Start the dev server                         |
| `pnpm build`                  | Production build                             |
| `pnpm test`                   | Run the Vitest suite                         |
| `pnpm lint`                   | ESLint                                       |
| `pnpm format:check`           | Check formatting with Prettier               |
| `pnpm demo:export YYYY-MM-DD` | Save a day from Vercel Blob to `public/demo` |
| `pnpm demo:generate`          | Generate a new day into `public/demo`        |

## Project structure

```
app/
  api/cron/generate-recipes/   Daily generation route (+ tests)
  page.tsx                     The single, statically rendered page
components/                    Recipe page, recipe card, header, countdown
lib/
  ai/                          Recipe and image generation, Zod schemas
  blob.ts                      Vercel Blob read/write helpers
  cron-auth.ts                 Bearer-token check for the cron route
  demo.ts, demo-mode.ts        Demo mode: loading the saved day
  recipe-schema.ts             schema.org JSON-LD
public/demo/                   The saved demo day (recipes.json + images)
scripts/demo-data.ts           Saves a day into public/demo
plans/base.plan.md             Original design plan
```

## License

[MIT](LICENSE) © Marco Singhof
