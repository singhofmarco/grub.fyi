import { generateImage } from 'ai'
import { openai } from '@ai-sdk/openai'
import sharp from 'sharp'

const IMAGE_SIZE = '1024x1024' as const
const TARGET_WIDTH = 800
const TARGET_HEIGHT = 800
const WEBP_QUALITY = 75

/**
 * Generates a food image for a recipe title using GPT-image-1.5,
 * then compresses to ~60KB WebP with Sharp.
 */
export async function generateAndOptimizeRecipeImage(recipeTitle: string): Promise<Buffer> {
  const prompt = `Professional food photography of ${recipeTitle}, appetizing, natural lighting, shallow depth of field, on a clean plate or bowl.`
  const { image } = await generateImage({
    model: openai.image('gpt-image-1.5'),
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
