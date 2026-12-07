import { anthropic } from '../config/ai.js';
import { env } from '../config/env.js';
import { buildCategorizePrompt } from '../prompts/categorize.js';

// Use AI to suggest an expense category from the available categories
export async function categorizeExpense(expense, categoryNames) {
  try {
    // Build the system instructions and user prompt for categorization
    const { system, user } = buildCategorizePrompt(expense, categoryNames);

    // Send the categorization request to the Anthropic API
    const message = await anthropic.messages.create({
      model: env.aiModelFast,
      max_tokens: 20,
      system,
      messages: [{ role: 'user', content: user }],
    });

    // Log token usage for monitoring AI API consumption
    console.log(
      `AI categorize tokens: in=${message.usage.input_tokens} out=${message.usage.output_tokens}`,
    );

    // Extract and normalize the AI's text response
    const block = message.content[0];
    const answer = block && block.type === 'text' ? block.text.trim().toLowerCase() : '';

    // Accept only an exact match from the provided category list
    return categoryNames.find((name) => name.toLowerCase() === answer) ?? null;
  } catch (err) {
    // Log failures and return null without interrupting the expense workflow
    console.error('AI categorization failed:', err.message);
    return null;
  }
}
