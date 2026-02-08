---
name: grub.fyi Recipe App
overview: "Plan for building grub.fyi: a single-page, statically generated Next.js app that displays daily AI-generated recipes (breakfast, lunch, dinner, snack) with vegetarian/vegan variants, cookbook-inspired styling with your semantic tokens, and non-intrusive Tastebuds AI funnel elements."
todos: []
isProject: false
---

# grub.fyi — Recipe Funnel App Plan

## Architecture Overview

```mermaid
flowchart LR
  subgraph cron["Vercel Cron"]
    Cron["Cron daily"]
  end

  subgraph api["API"]
    Route["POST /api/cron/generate-recipes"]
    Gen["AI generate recipes + images"]
    Optimize["Sharp compress to 60KB WebP"]
    BlobWrite["Upload to Blob: JSON + images"]
  end

  subgraph page["Static Page"]
    Page["app/page.tsx"]
    Fetch["Fetch recipes-today.json from Blob"]
    BlobURL["Blob Storage URL"]
    Revalidate["Revalidate every 86400s"]
  end

  Cron --> Route
  Route --> Gen
  Gen --> Optimize
  Optimize --> BlobWrite

  Page --> Fetch
  Fetch --> BlobURL

  Revalidate -.-> Page


```

- **Data flow**: Vercel Cron invokes an API route daily; the route uses Vercel AI SDK to generate 12 recipes (4 meal types × 3 variants: default, vegetarian, vegan) and 12 images using GPT-image-1.5. Images are pre-optimized to ~60 KB WebP using Sharp, then uploaded to Vercel Blob storage. A single `recipes-YYYY-MM-DD.json` file is created and uploaded to Blob. The single page is a **static route** that fetches "today's" JSON file from Blob at build/ISR time and uses `revalidate` (e.g. 86400) so the static page refreshes once per day.
- **No auth**: All content is public; no user accounts or API auth for the main page (cron route can be secured with `CRON_SECRET`).
- **Append-only**: Never delete old recipes or images; only add new ones daily.

---

## 1. Storage Strategy

**Storage: Vercel Blob** with date-keyed JSON files and pre-optimized images. No database needed.

**Storage structure**:

- `recipes-YYYY-MM-DD.json` — one file per day containing all 12 recipes
- `images/YYYY-MM-DD/[meal_type]-[variant].webp` — pre-optimized images (e.g. `images/2024-02-08/breakfast-default.webp`)

**JSON schema** (TypeScript):

```typescript
{
  date: string; // 'YYYY-MM-DD'
  recipes: {
    breakfast: {
      default: Recipe;
      vegetarian: Recipe;
      vegan: Recipe;
    };
    lunch: { ... };
    dinner: { ... };
    snack: { ... };
  }
}

type Recipe = {
  title: string;
  description: string;
  image_url: string; // Blob URL to pre-optimized WebP
  ingredients_us: Array<{ name: string; quantity: string; unit: string }>;
  ingredients_metric: Array<{ name: string; quantity: string; unit: string }>;
  steps: string[];
  portions: number;
}
```

**Image strategy**:

- Use **GPT-image-1.5** via Vercel AI SDK to generate images in the cron
- **Pre-optimize on backend**: After generation, compress to ~60 KB WebP using Sharp before uploading to Blob
- Store optimized images in Blob storage at `images/[date]/[meal]-[variant].webp`
- Never delete old images or recipes — append-only storage
- **Do NOT use Vercel Image Optimization** — serve raw optimized WebP files directly from Blob URLs

**Cost implications**:

- Blob storage: Negligible for append-only JSON + images
- Blob transfer: Minimal with edge caching (~72 MB/month for daily refreshes)
- Bandwidth: 0.72 MB × visitors (free tier: ~142k visitors/month)
- Image generation: 12 images × $0.009 = $0.108/day = ~$3.24/month

---

## 2. Daily Recipe Generation (Back-End)

- **Cron**: Add `vercel.json` with a cron that calls a single route once per day (e.g. `0 6 * * *` for 06:00 UTC).
- **Route**: e.g. `app/api/cron/generate-recipes/route.ts`.
  - Verify `Authorization: Bearer <CRON_SECRET>` (or Vercel's `CRON_SECRET` header) so only the cron can call it.
  - For **today's date** (using UTC or fixed timezone), check if `recipes-YYYY-MM-DD.json` already exists in Blob. If it exists, skip (idempotent — prevents duplicate charges if cron runs twice).
  - Use **Vercel AI SDK** with **GPT-image-1.5** to generate 12 images (one per meal/variant combination). Use the experimental `@ai-sdk/openai` image generation API.
  - Use **Vercel AI SDK** `generateText` with `output: Output.object({ schema })` (Zod) to produce one recipe per call. Loop (or parallelize with a cap) for:
    - 4 meal types × 3 variants = **12 recipes**.
  - **Recipe schema** (Zod): `title`, `description`, `ingredients_us` (array of `{ name, quantity, unit }`), `ingredients_metric`, `steps`, `portions`. In the prompt, require both US and metric ingredients and short, clear steps.
  - **Image generation workflow**:
    1. Generate image using GPT-image-1.5 via Vercel AI SDK
    2. Download generated image to memory
    3. Use **Sharp** to compress to ~60 KB WebP: `sharp(buffer).webp({ quality: 75 }).resize(800, 600, { fit: 'cover' })`
    4. Upload optimized WebP to Blob at `images/YYYY-MM-DD/[meal_type]-[variant].webp`
    5. Store Blob URL in recipe object as `image_url`
  - Construct the full `recipes-YYYY-MM-DD.json` object with all 12 recipes and their image URLs.
  - Upload JSON to Blob using `@vercel/blob` `put()` method.
  - Return 200 with success message; on failure log and return 500 so Vercel can alert.

**Dependencies**: `ai`, `@ai-sdk/openai`, `zod`, `@vercel/blob`, `sharp`.

**Example image generation** (conceptual):

```typescript
import { openai } from "@ai-sdk/openai";
import { experimental_generateImage as generateImage } from "ai";
import { put } from "@vercel/blob";
import sharp from "sharp";

// Generate image
const { image } = await generateImage({
  model: openai.image("gpt-image-1.5"), // or whatever the model string is
  prompt: `Professional food photography of ${recipe.title}, appetizing, natural lighting`,
  size: "1024x1024",
});

// Download image
const imageBuffer = await fetch(image.url).then((r) => r.arrayBuffer());

// Optimize with Sharp
const optimizedBuffer = await sharp(Buffer.from(imageBuffer))
  .resize(800, 600, { fit: "cover" })
  .webp({ quality: 75 })
  .toBuffer();

// Upload to Blob
const { url } = await put(
  `images/${date}/${mealType}-${variant}.webp`,
  optimizedBuffer,
  { access: "public", addRandomSuffix: false },
);

recipe.image_url = url;
```

---

## 3. Static Home Page and Data Fetching

- **Single page**: Keep `app/page.tsx` as the only page. It should:
  - **Fetch data in the server component**: Call a `getRecipesForToday()` helper that fetches `recipes-YYYY-MM-DD.json` from Blob for today's date using `@vercel/blob` or direct `fetch()` to the Blob URL.
  - Use **ISR**: `export const revalidate = 86400` (24 hours) so the page is static but refreshes daily.
  - **Handle missing data**: If today's JSON doesn't exist yet (cron hasn't run), show a friendly "Recipes coming soon" state with yesterday's recipes as fallback (optional), or a placeholder.
  - **Edge caching**: Blob responses are cached at Vercel's edge, so repeated fetches of the same JSON file won't hit Blob transfer limits.

**Example data fetching**:

```typescript
import { list } from "@vercel/blob";

async function getRecipesForToday() {
  const today = new Date().toISOString().split("T")[0]; // 'YYYY-MM-DD'
  const blobUrl = `https://[your-blob-store].public.blob.vercel-storage.com/recipes-${today}.json`;

  try {
    const response = await fetch(blobUrl, {
      next: { revalidate: 86400 }, // Cache for 24 hours
    });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}
```

---

## 4. UI Structure (Cookbook-Inspired, Single Page)

- **Layout**: One scrollable page: header (logo "grub.fyi", optional theme toggle), main content (tabs + recipe), footer (Tastebuds AI CTA — see below).
- **Meal tabs**: Use **React Aria** `Tabs` (`Tabs`, `TabList`, `Tab`, `TabPanel`) for Breakfast | Lunch | Dinner | Snack. Tab IDs match meal types (e.g. `breakfast`, `lunch`, `dinner`, `snack`).
- **Default tab by local time**: In a **client component** that wraps the tabs, compute default from `new Date().getHours()` (e.g. 5–11 → breakfast, 11–15 → lunch, 15–21 → dinner, else snack). Pass this as `defaultSelectedKey` to `Tabs` so the first visit shows the relevant meal without overriding user choice. Sync with URL (e.g. `?meal=breakfast` or hash `#breakfast`) so the share button and direct links open the right tab.
- **Variant switch**: A single control for **Default / Vegetarian / Vegan**. Prefer **React Aria** `ToggleButtonGroup` (single selection) or a small set of **RadioGroup** options styled as pills; avoid multiple independent switches so the state is clearly one of three. Store in client state and optionally in URL (`?variant=vegan`). Each tab panel shows the recipe for the selected meal type and selected variant.
- **Recipe block** (per tab panel): Title (serif, cookbook-like), image (standard `<img>` tag with pre-optimized WebP from Blob — no `next/image`), short description, **ingredients** with **US / Metric** toggle (client state or URL), **steps** list, portions, and a **Share** button.

**Important**: Do NOT use `next/image` or Vercel Image Optimization. Serve images directly from Blob URLs using standard `<img>` tags with the pre-optimized WebP files.

---

## 5. Recipe UI Details

- **Title**: One clear `h1` per recipe; use semantic token for heading (e.g. `--color-foreground` / cookbook-ink).
- **Image**: Standard `<img>` tag with `src={recipe.image_url}` pointing to the pre-optimized WebP in Blob; fallback to a placeholder if `image_url` is null. Use cookbook-appropriate aspect ratio (e.g. 16/10 or 4/3) with CSS.
  ```tsx
  <img
    src={recipe.image_url}
    alt={recipe.title}
    className="w-full aspect-[4/3] object-cover rounded-lg"
    loading="lazy"
  />
  ```
- **Description**: Short paragraph; use muted text token.
- **Ingredients**: Two columns or two lists (US vs metric). Toggle via a **Switch** or **Segmented control** ("US" | "Metric") built with React Aria; list items use semantic list styling.
- **Steps**: Ordered list; optional subtle numbering or left border to match a cookbook style.
- **Share button**: Button that copies the **current page URL** (including `?meal=...&variant=...` if you use query params) to the clipboard. Use `navigator.clipboard.writeText` and show a short "Copied!" feedback (React Aria `Button`; optional tooltip or toast). No need for a separate share modal.

---

## 6. Tastebuds AI Funnel (Non-Intrusive)

Goals: make visitors aware of Tastebuds AI and the Feb 16 launch without blocking the recipe experience.

- **Footer CTA**: Persistent footer line: e.g. "From the makers of **Tastebuds AI** — full recipe generation, launching Feb 16. [Coming soon]([https://tastebuds.ai](https://tastebuds.ai) or placeholder)." Use secondary/muted styling (e.g. `--color-muted-foreground`, small type) so it doesn't compete with the recipe.
- **Optional banner**: Thin top bar (dismissible, preference in `localStorage`): "Love these recipes? **Tastebuds AI** lets you generate any recipe — launching Feb 16." One dismiss = hide for the session or for N days. Use `--color-accent` or `--color-primary-muted` so it's visible but not aggressive.
- **Optional micro-copy**: After the steps or in the footer: "Want a custom recipe? **Tastebuds AI** is coming Feb 16." Single line, link to coming-soon URL.
- No popovers or modals that block reading the recipe; keep all CTA in the scroll flow or a fixed footer/banner.

---

## 7. Styling (Tailwind + Semantic Tokens)

- **Theme**: Integrate the full **Tastebuds AI** semantic color tokens into `app/globals.css`: the `@theme { ... }` block you provided (cookbook-paper, cookbook-ink, primary, card, border, buttons, etc.) and the `.dark { ... }` overrides. Use Tailwind v4 `@theme` and CSS variables so classes like `bg-background`, `text-foreground`, `bg-card`, `border-border`, `bg-primary`, `text-primary-foreground` work. Add only the tokens you need for grub.fyi (no need for every Tastebuds token).
- **Fonts**: Map `--font-sans` (Inter), `--font-mono` (Roboto Mono), `--font-serif` (Lora) in theme and load them in `app/layout.tsx` via `next/font/google`; use `font-sans` for UI and `font-serif` for headings/recipe title to reinforce the cookbook look.
- **Light/dark**: Support system preference and optional toggle. Use `class` strategy: add `.dark` on `<html>` when dark mode is active; toggle can live in the header and persist preference in `localStorage`. Ensure all recipe and CTA surfaces use semantic tokens so they adapt (no hardcoded light colors).
- **Cookbook feel**: Serif for titles and optional section headers; paper/cream backgrounds; subtle borders and shadows; optional decorative rule or "spine" accent (e.g. `--color-cookbook-spice`) on the left of the main column or in the header.

---

## 8. URL and Share Behavior

- **Query or hash**: Prefer **search params** for tab and variant (e.g. `?meal=lunch&variant=vegan`) so the share button copies a URL that opens directly to that recipe. On load, a client component reads `searchParams`, sets tab and variant, and keeps them in sync when the user changes tabs/variant (e.g. `router.replace` or `window.history.replaceState`). If the page is fully static and you don't want to depend on client routing for the initial tab, you can still default the tab from local time and then sync to URL after hydration; share will then copy the current URL including params.
- **Share**: "Share" = copy `window.location.href` (or the canonical base URL + current `meal` and `variant` params) to clipboard and show "Copied!".

---

## 9. File and Dependency Summary

**New/updated files**

- `vercel.json` — cron schedule and target route.
- `app/api/cron/generate-recipes/route.ts` — cron handler: AI generation (recipes + images with GPT-image-1.5), Sharp optimization to 60KB WebP, Blob upload.
- `lib/blob.ts` — Blob helpers: `getRecipesForToday()`, `uploadRecipes()`, `uploadImage()`.
- `lib/ai/recipe-schema.ts` — Zod schema and prompt for one recipe (with US + metric ingredients).
- `app/page.tsx` — server component: fetch recipes from Blob, pass to client layout; `revalidate = 86400`.
- `components/recipe-page.tsx` (client) — Tabs (React Aria), variant control, default tab from time, URL sync.
- `components/recipe-card.tsx` — Recipe display: standard `<img>` tag (no next/image), title, description, ingredients (US/metric toggle), steps, portions, share button.
- `components/tastebuds-cta.tsx` — Footer CTA (+ optional banner) for Tastebuds AI.
- `app/globals.css` — Full semantic theme (light/dark) and Tailwind theme mapping.
- `app/layout.tsx` — Fonts (Inter, Lora, Roboto Mono), metadata ("grub.fyi — Daily recipes"), theme script or provider if needed.

**Dependencies to add**

- `ai`, `@ai-sdk/openai`, `zod`
- `@vercel/blob`
- `sharp` (for image optimization)
- `react-aria-components` (primitives for Tabs, Switch/RadioGroup or ToggleButtonGroup, Button)

---

## 10. Implementation Order

1. **Theme and layout** — Semantic tokens in `globals.css`, fonts in `layout.tsx`, basic shell (header/footer).
2. **Blob helpers** — Client for reading/writing JSON and images to Blob; `getRecipesForToday()`, `uploadRecipes()`.
3. **AI** — Zod schema + single-recipe generation in a test route or script; test GPT-image-1.5 image generation + Sharp optimization workflow.
4. **Cron** — `vercel.json` + `app/api/cron/generate-recipes/route.ts`; secure with `CRON_SECRET`; generate 12 recipes + 12 images, optimize images with Sharp, upload to Blob.
5. **Page data** — `page.tsx` fetches `recipes-YYYY-MM-DD.json` from Blob, `revalidate = 86400`, handle missing JSON gracefully.
6. **Recipe UI** — Tabs (meal type), variant control, recipe card (standard `<img>` tag with pre-optimized WebP, ingredients US/metric, steps, share). Use React Aria throughout. No `next/image` or Vercel Image Optimization.
7. **URL sync** — `?meal=&variant=` and share button copying full URL.
8. **Tastebuds CTA** — Footer + optional dismissible banner; copy and link to Tastebuds AI / Feb 16.
9. **Polish** — Default tab from local time, accessibility (labels, focus), and a quick pass for cookbook aesthetics.

---

## 11. Cost Summary

**Monthly costs** (estimated):

- **Image generation**: 12 images × $0.009 × 30 days = **$3.24/month**
- **Blob storage**: Negligible (append-only, ~365 JSON files + 4,380 images per year)
- **Blob transfer**: ~72 MB/month (daily cache refreshes) — well within 10 GB free tier
- **Bandwidth**: 0.72 MB per visitor — free tier supports ~142k visitors/month
- **Total**: **~$3.24/month** (assuming free tier for everything except image generation)

**Optimization notes**:

- Pre-optimizing images to 60 KB with Sharp keeps bandwidth costs low
- Edge caching minimizes Blob transfer usage
- Append-only storage avoids deletion complexity
- No database costs (using Blob for storage)

---

## Open Choices (for you to decide)

- **GPT-image-1.5 model string**: Verify the exact model identifier for the Vercel AI SDK (e.g. `openai.image('gpt-image-1.5')` or similar).
- **Sharp optimization settings**: Quality level (75 suggested) and target file size (~60 KB).
- **Tastebuds AI URL**: Final domain or "coming soon" landing (e.g. tastebuds.ai) for the footer and banner links.
- **Fallback for missing recipes**: Show yesterday's recipes, a placeholder, or "Coming soon" message if today's JSON doesn't exist yet.
