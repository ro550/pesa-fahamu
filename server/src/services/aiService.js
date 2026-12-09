import { z } from 'zod';
import { anthropic } from '../config/ai.js';
import { prisma } from '../config/database.js';
import { env } from '../config/env.js';
import { buildCategorizePrompt } from '../prompts/categorize.js';
import { buildAdvicePrompt } from '../prompts/advice.js';
import { buildSummaryPrompt } from '../prompts/summary.js';
import { AppError } from '../utils/AppError.js';
import { currentMonth, monthRange } from '../utils/dates.js';
import { serializeSummary } from '../utils/serialize.js';
import { getMonthlyAggregates } from './analyticsService.js';

const adviceResponseSchema = z.object({
  patterns: z.array(z.string().trim().min(1)).min(1).max(6),
  tips: z.array(z.string().trim().min(1)).min(1).max(6),
});

async function callClaude({ label, maxTokens, system, user, temperature }) {
  const params = {
    model: env.aiModelFast,
    max_tokens: maxTokens,
    system,
    messages: [{ role: 'user', content: user }],
  };
  if (temperature !== undefined) params.temperature = temperature;

  const message = await anthropic.messages.create(params);

  console.log(
    `AI ${label} tokens: in=${message.usage.input_tokens} out=${message.usage.output_tokens}`,
  );

  const block = message.content[0];
  return block && block.type === 'text' ? block.text.trim() : '';
}

function parseAdviceJson(rawText) {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  try {
    return adviceResponseSchema.parse(JSON.parse(cleaned));
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return adviceResponseSchema.parse(JSON.parse(cleaned.slice(start, end + 1)));
    }
    throw new Error('AI response did not contain valid advice JSON');
  }
}

function buildAdviceMetrics(aggregates) {
  return {
    totalSpentKes: aggregates.totalSpentKes,
    expenseCount: aggregates.expenseCount,
    previousTotalKes: aggregates.previousTotalKes,
    changePercent: aggregates.changePercent,
    topCategory: aggregates.categories[0] ?? null,
    weekdayTotalKes: aggregates.pace.weekdayTotalKes,
    weekendTotalKes: aggregates.pace.weekendTotalKes,
    weekdayAvgPerDayKes: aggregates.pace.weekdayAvgPerDayKes,
    weekendAvgPerDayKes: aggregates.pace.weekendAvgPerDayKes,
    overBudgetCount: aggregates.budgets.overBudgetCount,
    totalBudgets: aggregates.budgets.totalBudgets,
  };
}

// Use AI to suggest an expense category from the available categories
export async function categorizeExpense(expense, categoryNames) {
  try {
    const { system, user } = buildCategorizePrompt(expense, categoryNames);
    const answer = (
      await callClaude({
        label: 'categorize',
        maxTokens: 20,
        system,
        user,
      })
    ).toLowerCase();

    return categoryNames.find((name) => name.toLowerCase() === answer) ?? null;
  } catch (err) {
    console.error('AI categorization failed:', err.status ?? '', err.message);
    return null;
  }
}

// Generate spending patterns and actionable budgeting tips from monthly aggregates
export async function getAdvice(userId, month) {
  const aggregates = await getMonthlyAggregates(userId, month);
  const metrics = buildAdviceMetrics(aggregates);

  if (aggregates.expenseCount === 0) {
    return {
      month,
      hasData: false,
      patterns: [],
      tips: [],
      metrics,
      generatedAt: new Date().toISOString(),
    };
  }

  try {
    const { system, user } = buildAdvicePrompt(aggregates);
    const raw = await callClaude({
      label: 'advice',
      maxTokens: 550,
      system,
      user,
    });
    const { patterns, tips } = parseAdviceJson(raw);

    return {
      month,
      hasData: true,
      patterns,
      tips,
      metrics,
      generatedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.error('AI advice failed:', err.status ?? '', err.message);
    throw new AppError(
      503,
      'AI_UNAVAILABLE',
      'Could not generate AI advice right now. Please try again shortly.',
    );
  }
}

// Fetch the cached AI-written summary for a month
export async function getSummary(userId, month) {
  if (month > currentMonth()) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Cannot view summary for a future month');
  }

  const { start, end } = monthRange(month);

  const [record, spentResult] = await Promise.all([
    prisma.monthlySummary.findUnique({
      where: { userId_month: { userId, month } },
    }),
    prisma.expense.aggregate({
      where: { userId, deletedAt: null, date: { gte: start, lt: end } },
      _sum: { amountKes: true },
    }),
  ]);

  if (!record) {
    throw new AppError(404, 'NOT_FOUND', 'No AI summary generated for this month yet');
  }

  const currentTotalKes = Math.round(Number(spentResult._sum.amountKes ?? 0) * 100) / 100;
  return { summary: serializeSummary(record, currentTotalKes) };
}

// Generate (or return cached) AI-written monthly summary stored in MonthlySummary
export async function generateSummary(userId, month, force = false) {
  const aggregates = await getMonthlyAggregates(userId, month);

  if (aggregates.expenseCount === 0) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Add at least one expense for this month before generating a summary',
    );
  }

  const existing = await prisma.monthlySummary.findUnique({
    where: { userId_month: { userId, month } },
  });

  if (
    !force &&
    existing &&
    Math.abs(Number(existing.totalSpentKes) - aggregates.totalSpentKes) <= 0.01
  ) {
    return {
      summary: serializeSummary(existing, aggregates.totalSpentKes),
      cached: true,
    };
  }

  const previousSummary = force && existing ? existing.aiSummary : undefined;

  let aiSummary;
  try {
    const { system, user } = buildSummaryPrompt(aggregates, { previousSummary });
    aiSummary = await callClaude({
      label: 'summary',
      maxTokens: 300,
      system,
      user,
      temperature: previousSummary ? 0.7 : undefined,
    });
  } catch (err) {
    console.error('AI summary failed:', err.status ?? '', err.message);
    throw new AppError(
      503,
      'AI_UNAVAILABLE',
      'Could not generate monthly summary right now. Please try again shortly.',
    );
  }

  if (!aiSummary) {
    throw new AppError(
      503,
      'AI_UNAVAILABLE',
      'Could not generate monthly summary right now. Please try again shortly.',
    );
  }

  const saved = await prisma.monthlySummary.upsert({
    where: { userId_month: { userId, month } },
    update: {
      totalSpentKes: aggregates.totalSpentKes,
      aiSummary,
      createdAt: new Date(),
    },
    create: {
      userId,
      month,
      totalSpentKes: aggregates.totalSpentKes,
      aiSummary,
    },
  });

  return {
    summary: serializeSummary(saved, aggregates.totalSpentKes),
    cached: false,
  };
}
