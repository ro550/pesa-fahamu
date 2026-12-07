// Convert an expense record into a consistent API response format
export function serializeExpense(expense) {
  return {
    ...expense,
    amountKes: Number(expense.amountKes),
    date: expense.date.toISOString().slice(0, 10),
  };
}
