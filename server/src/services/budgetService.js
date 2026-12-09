import { prisma } from '../config/database.js';
import { AppError } from '../utils/AppError.js';
import { listCategories } from './categoryService.js';
import { monthRange } from '../utils/dates.js';

const round2 = (value) => Math.round(value * 100) / 100;
const WARNING_PERCENT = 80;

function statusFor(spent, limit) {
  if (spent > limit) return 'over';
  if ((spent / limit) * 100 >= WARNING_PERCENT) return 'warning';
  return 'ok';
}

// Every budget for the month, each with how much of it has been spent.
export async function listBudgets(userId, month) {
  const { start, end } = monthRange(month);

  const [budgets, spending, categories] = await Promise.all([
    prisma.budget.findMany({ where: { userId, month } }),
    prisma.expense.groupBy({
      by: ['categoryId'],
      where: { userId, deletedAt: null, date: { gte: start, lt: end } },
      _sum: { amountKes: true },
    }),
    listCategories(),
  ]);

  const names = new Map(categories.map((category) => [category.id, category.name]));
  const spentByCategory = new Map(spending.map((row) => [row.categoryId, Number(row._sum.amountKes)]));

  const items = budgets
    .map((budget) => {
      const limitKes = Number(budget.limitKes);
      const spentKes = spentByCategory.get(budget.categoryId) ?? 0;
      return {
        id: budget.id,
        categoryId: budget.categoryId,
        categoryName: names.get(budget.categoryId),
        limitKes: round2(limitKes),
        spentKes: round2(spentKes),
        remainingKes: round2(limitKes - spentKes),
        percentUsed: Math.round((spentKes / limitKes) * 1000) / 10,
        status: statusFor(spentKes, limitKes),
      };
    })
    .sort((a, b) => b.percentUsed - a.percentUsed);

  return {
    month,
    totalLimitKes: round2(items.reduce((sum, item) => sum + item.limitKes, 0)),
    totalSpentKes: round2(items.reduce((sum, item) => sum + item.spentKes, 0)),
    items,
  };
}

// One budget per user + category + month: setting it again replaces the old limit.
export async function setBudget(userId, { categoryId, month, limitKes }) {
  const categories = await listCategories();
  if (!categories.some((category) => category.id === categoryId)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Unknown category');
  }

  const budget = await prisma.budget.upsert({
    where: { userId_categoryId_month: { userId, categoryId, month } },
    update: { limitKes },
    create: { userId, categoryId, month, limitKes },
  });

  return { id: budget.id, categoryId, month, limitKes: Number(budget.limitKes) };
}

export async function deleteBudget(userId, id) {
  // Searching by id AND userId means someone else's budget looks like "not found".
  const budget = await prisma.budget.findFirst({ where: { id, userId }, select: { id: true } });
  if (!budget) throw new AppError(404, 'NOT_FOUND', 'Budget not found');

  await prisma.budget.delete({ where: { id } });
}