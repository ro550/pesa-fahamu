import { prisma } from '../config/database.js';
import { AppError } from '../utils/AppError.js';
import { listCategories } from './categoryService.js';
import { listBudgets } from './budgetService.js';
import { addMonths, currentMonth, daysInMonth, monthRange, todayInNairobi } from '../utils/dates.js';

const round2 = (value) => Math.round(value * 100) / 100;

// Total spent per category in one month, biggest first, with each share of the total.
export async function getBreakdown(userId, month) {
  const { start, end } = monthRange(month);

  // Fetch expense totals per category and the available category names.
  const [groups, categories] = await Promise.all([
    prisma.expense.groupBy({
      by: ['categoryId'],
      where: { userId, deletedAt: null, date: { gte: start, lt: end } },
      _sum: { amountKes: true },
    }),
    listCategories(),
  ]);

  // Match category IDs with their names and calculate total spending.
  const names = new Map(categories.map((category) => [category.id, category.name]));
  const total = groups.reduce((sum, group) => sum + Number(group._sum.amountKes), 0);

  const items = groups
    .map((group) => {
      const totalKes = Number(group._sum.amountKes);
      return {
        categoryId: group.categoryId,
        name: names.get(group.categoryId),
        totalKes: round2(totalKes),
        percent: total > 0 ? Math.round((totalKes / total) * 1000) / 10 : 0,
      };
    })
    .sort((a, b) => b.totalKes - a.totalKes);

  return { month, totalKes: round2(total), categories: items };
}

// Total spent in each of the last N months (months with no spending show 0).
export async function getTrend(userId, months) {
  const last = currentMonth();
  const first = addMonths(last, -(months - 1));

  // Fetch all expenses within the requested month range.
  const rows = await prisma.expense.findMany({
    where: {
      userId,
      deletedAt: null,
      date: { gte: monthRange(first).start, lt: monthRange(last).end },
    },
    select: { date: true, amountKes: true },
  });

  // Initialize every month with zero, then add the recorded expenses.
  const totals = new Map();
  for (let i = 0; i < months; i++) {
    totals.set(addMonths(first, i), 0);
  }
  for (const row of rows) {
    const key = row.date.toISOString().slice(0, 7);
    totals.set(key, totals.get(key) + Number(row.amountKes));
  }

  return {
    months: [...totals].map(([month, totalKes]) => ({ month, totalKes: round2(totalKes) })),
  };
}

// Projects the month's total: average spent per day so far x days in the month.
// A finished month just returns what was actually spent.
export async function getForecast(userId, month) {
  const current = currentMonth();
  if (month > current) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Cannot forecast a future month');
  }

  const { start, end } = monthRange(month);
  const days = daysInMonth(month);
  const isFinal = month < current;

  const today = todayInNairobi();
  const daysElapsed = isFinal ? days : Number(today.slice(8, 10));

  // For the current month only count expenses up to the end of today.
  const upTo = isFinal ? end : new Date(Date.parse(`${today}T00:00:00Z`) + 86_400_000);

  // Calculate the total amount spent within the selected period.
  const result = await prisma.expense.aggregate({
    where: { userId, deletedAt: null, date: { gte: start, lt: upTo } },
    _sum: { amountKes: true },
  });

  // Calculate the projected monthly spending using the daily average.
  const spent = round2(Number(result._sum.amountKes ?? 0));
  const projected = isFinal ? spent : round2((spent / daysElapsed) * days);

  return {
    month,
    spentSoFarKes: spent,
    daysElapsed,
    daysInMonth: days,
    projectedTotalKes: projected,
    isFinal,
  };
}

// Count how many weekdays and weekend days occurred in the elapsed portion of a month.
function countElapsedDayTypes(month, daysElapsed) {
  const [year, mon] = month.split('-').map(Number);
  let weekdayDays = 0;
  let weekendDays = 0;

  for (let day = 1; day <= daysElapsed; day++) {
    const dow = new Date(Date.UTC(year, mon - 1, day)).getUTCDay();
    if (dow === 0 || dow === 6) weekendDays++;
    else weekdayDays++;
  }

  return { weekdayDays, weekendDays };
}

// Compute aggregated financial metrics for a month (no raw expense descriptions).
export async function getMonthlyAggregates(userId, month) {
  const current = currentMonth();
  if (month > current) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Cannot analyze a future month');
  }

  const prevMonth = addMonths(month, -1);
  const { start, end } = monthRange(month);
  const { start: prevStart, end: prevEnd } = monthRange(prevMonth);

  const [breakdown, budgets, forecast, monthExpenses, prevAggregate] = await Promise.all([
    getBreakdown(userId, month),
    listBudgets(userId, month),
    getForecast(userId, month),
    prisma.expense.findMany({
      where: { userId, deletedAt: null, date: { gte: start, lt: end } },
      select: { amountKes: true, date: true },
    }),
    prisma.expense.aggregate({
      where: { userId, deletedAt: null, date: { gte: prevStart, lt: prevEnd } },
      _sum: { amountKes: true },
      _count: { _all: true },
    }),
  ]);

  let weekdayTotal = 0;
  let weekdayCount = 0;
  let weekendTotal = 0;
  let weekendCount = 0;
  let biggestExpenseKes = 0;

  for (const row of monthExpenses) {
    const amount = Number(row.amountKes);
    if (amount > biggestExpenseKes) biggestExpenseKes = amount;

    const dow = row.date.getUTCDay();
    if (dow === 0 || dow === 6) {
      weekendTotal += amount;
      weekendCount++;
    } else {
      weekdayTotal += amount;
      weekdayCount++;
    }
  }

  const { weekdayDays, weekendDays } = countElapsedDayTypes(month, forecast.daysElapsed);
  const previousTotalKes = round2(Number(prevAggregate._sum.amountKes ?? 0));
  const changePercent =
    previousTotalKes > 0
      ? Math.round(((breakdown.totalKes - previousTotalKes) / previousTotalKes) * 1000) / 10
      : null;

  const overBudgetCount = budgets.items.filter((item) => item.status === 'over').length;
  const warningBudgetCount = budgets.items.filter((item) => item.status === 'warning').length;

  return {
    month,
    previousMonth: prevMonth,
    totalSpentKes: breakdown.totalKes,
    expenseCount: monthExpenses.length,
    biggestExpenseKes: round2(biggestExpenseKes),
    previousTotalKes,
    previousExpenseCount: prevAggregate._count._all,
    changePercent,
    categories: breakdown.categories,
    budgets: {
      totalLimitKes: budgets.totalLimitKes,
      totalSpentKes: budgets.totalSpentKes,
      totalBudgets: budgets.items.length,
      overBudgetCount,
      warningBudgetCount,
      keptBudgetCount: budgets.items.length - overBudgetCount,
      items: budgets.items,
    },
    forecast,
    pace: {
      weekdayTotalKes: round2(weekdayTotal),
      weekdayCount,
      weekdayDays,
      weekdayAvgPerDayKes: weekdayDays > 0 ? round2(weekdayTotal / weekdayDays) : 0,
      weekendTotalKes: round2(weekendTotal),
      weekendCount,
      weekendDays,
      weekendAvgPerDayKes: weekendDays > 0 ? round2(weekendTotal / weekendDays) : 0,
    },
  };
}