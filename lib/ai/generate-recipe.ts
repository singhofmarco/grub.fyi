import { generateText, Output } from 'ai'
import { openai } from '@ai-sdk/openai'
import {
  getBulkRecipesPrompt,
  bulkRecipesOutputSchema,
  type BulkRecipesOutput,
} from './recipe-schema'

export async function generateAllRecipes(): Promise<BulkRecipesOutput> {
  const { output } = await generateText({
    model: openai('gpt-4o'),
    prompt: getBulkRecipesPrompt(),
    output: Output.object({
      schema: bulkRecipesOutputSchema,
      name: 'DailyRecipes',
      description: 'A complete day of recipes with variety and dietary options',
    }),
  })
  return output as BulkRecipesOutput
}
