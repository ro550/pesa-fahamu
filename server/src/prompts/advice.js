// Build the system instructions and user prompt for AI pattern analysis and budgeting tips
export function buildAdvicePrompt(aggregates) {
  const system = [
    'You are a practical personal finance coach for users in Kenya. All currency figures are in Kenya shillings (KES).',
    'Analyze the aggregated spending metrics provided and identify clear patterns and actionable budgeting tips.',
    'Rules:',
    '- Base every observation and tip strictly on the provided numbers. Never invent categories, merchants, or figures.',
    '- Keep each pattern and tip concise (1 to 2 sentences), specific with KES amounts or percentages where helpful.',
    '- Provide 2 to 4 patterns (covering top categories, month-over-month change, weekday vs. weekend pace, or budget status).',
    '- Provide 3 to 5 practical budgeting tips tailored to the user’s actual numbers and Kenyan context.',
    '- Return valid JSON only (no markdown code fences, no extra prose) matching:',
    '  {"patterns": ["..."], "tips": ["..."]}',
  ].join('\n');

  const payload = {
    month: aggregates.month,
    previousMonth: aggregates.previousMonth,
    totalSpentKes: aggregates.totalSpentKes,
    expenseCount: aggregates.expenseCount,
    previousTotalKes: aggregates.previousTotalKes,
    changePercent: aggregates.changePercent,
    forecast: {
      daysElapsed: aggregates.forecast.daysElapsed,
      daysInMonth: aggregates.forecast.daysInMonth,
      projectedTotalKes: aggregates.forecast.projectedTotalKes,
      isFinal: aggregates.forecast.isFinal,
    },
    weekdayVsWeekend: aggregates.pace,
    categories: aggregates.categories.map(({ name, totalKes, percent }) => ({
      name,
      totalKes,
      percent,
    })),
    budgets: aggregates.budgets.items.map(
      ({ categoryName, limitKes, spentKes, remainingKes, percentUsed, status }) => ({
        categoryName,
        limitKes,
        spentKes,
        remainingKes,
        percentUsed,
        status,
      }),
    ),
  };

  const user = `Aggregated monthly spending data:\n${JSON.stringify(payload, null, 2)}`;
  return { system, user };
}
