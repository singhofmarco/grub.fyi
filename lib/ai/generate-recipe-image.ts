import { generateImage } from 'ai'
import { openai } from '@ai-sdk/openai'
import sharp from 'sharp'

const IMAGE_SIZE = '1024x1024' as const
const TARGET_WIDTH = 800
const TARGET_HEIGHT = 800
const WEBP_QUALITY = 75

/** OpenAI image model; override with OPENAI_IMAGE_MODEL when OpenAI retires or renames it. */
export const DEFAULT_IMAGE_MODEL = 'gpt-image-2'

export function getImageModelId(): string {
  return process.env.OPENAI_IMAGE_MODEL || DEFAULT_IMAGE_MODEL
}

/** Input for image prompt: title + ingredient names. */
export type RecipeImageInput = {
  title: string
  ingredients: readonly { name: string }[]
}

/**
 * Generates a food image for a recipe with an OpenAI image model (title + ingredients in prompt),
 * then compresses to ~60KB WebP with Sharp.
 */
export async function generateAndOptimizeRecipeImage(input: RecipeImageInput): Promise<Buffer> {
  const { title, ingredients } = input
  const ingredientList = ingredients.length > 0 ? ingredients.map((i) => i.name).join(', ') : ''
  const prompt = ingredientList
    ? `Professional food photography of ${title}, featuring ${ingredientList}. Appetizing, natural lighting, shallow depth of field, on a clean plate or bowl.`
    : `Professional food photography of ${title}, appetizing, natural lighting, shallow depth of field, on a clean plate or bowl.`
  const { image } = await generateImage({
    model: openai.image(getImageModelId()),
    prompt,
    size: IMAGE_SIZE,
    providerOptions: {
      openai: {
        quality: 'low',
      },
    },
  })
  const uint8 = image.uint8Array
  const buffer = Buffer.from(uint8)
  const optimized = await sharp(buffer)
    .resize(TARGET_WIDTH, TARGET_HEIGHT, { fit: 'cover' })
    .webp({ quality: WEBP_QUALITY })
    .toBuffer()
  return optimized
}
