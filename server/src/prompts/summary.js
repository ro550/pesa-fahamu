// Build the system instructions and user prompt for the AI-written monthly summary narrative
export function buildSummaryPrompt(aggregates) {
  const system = [
    'You write a clear, encouraging monthly personal finance summary for a user in Kenya. Currency is Kenya shillings (KES).',
    'Write one concise paragraph (3 to 4 sentences, max 90 words) reviewing the month at a glance.',
    'Rules:',
    '- Mention the total spent in KES, how it compares to the previous month (if previous month data exists), the top spending category, and budget performance (if budgets were set).',
    '- Base every number strictly on the provided aggregates. Never invent figures or categories.',
    '- If the month is still in progress (isFinal is false), frame it as spending so far this month and mention the projected pace.',
    '- Plain text only: no markdown headings, no bullet points, no emojis.',
  ].join('\n');

  const payload = {
    month: aggregates.month,
    previousMonth: aggregates.previousMonth,
    totalSpentKes: aggregates.totalSpentKes,
    expenseCount: aggregates.expenseCount,
    biggestExpenseKes: aggregates.biggestExpenseKes,
    previousTotalKes: aggregates.previousTotalKes,
    changePercent: aggregates.changePercent,
    isFinal: aggregates.forecast.isFinal,
    daysElapsed: aggregates.forecast.daysElapsed,
    daysInMonth: aggregates.forecast.daysInMonth,
    projectedTotalKes: aggregates.forecast.projectedTotalKes,
    topCategories: aggregates.categories.slice(0, 3).map(({ name, totalKes, percent }) => ({
      name,
      totalKes,
      percent,
    })),
    budgets: {
      totalBudgets: aggregates.budgets.totalBudgets,
      keptBudgetCount: aggregates.budgets.keptBudgetCount,
      overBudgetCount: aggregates.budgets.overBudgetCount,
      totalLimitKes: aggregates.budgets.totalLimitKes,
      totalSpentKes: aggregates.budgets.totalSpentKes,
      overCategories: aggregates.budgets.items
        .filter((b) => b.status === 'over')
        .map((b) => ({ categoryName: b.categoryName, overByKes: Math.round((b.spentKes - b.limitKes) * 100) / 100 })),
    },
  };

  const user = `Aggregated monthly summary data:\n${JSON.stringify(payload, null, 2)}`;
  return { system, user };
}
