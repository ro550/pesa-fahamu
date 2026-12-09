// Convert an expense record into a consistent API response format
export function serializeExpense(expense) {
  return {
    ...expense,
    amountKes: Number(expense.amountKes),
    date: expense.date.toISOString().slice(0, 10),
  };
}

// Convert a cached monthly summary record into a consistent API response format
export function serializeSummary(summary, currentTotalKes) {
  const totalSpentKes = Number(summary.totalSpentKes);
  return {
    id: summary.id,
    month: summary.month,
    totalSpentKes,
    aiSummary: summary.aiSummary,
    createdAt: summary.createdAt.toISOString(),
    isStale: currentTotalKes !== undefined ? Math.abs(currentTotalKes - totalSpentKes) > 0.01 : false,
  };
}
