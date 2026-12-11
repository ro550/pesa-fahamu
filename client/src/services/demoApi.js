import { buildInitialDemoBudgets, buildInitialDemoExpenses, DEMO_USER } from '../data/demoData.js';
import { DEFAULT_CATEGORIES } from '../utils/categoryConfig.js';
import { getCurrentMonthNairobi, getDaysInMonth, getPreviousMonths, getTodayNairobi, shiftMonth } from '../utils/dateHelpers.js';
import { formatKes } from '../utils/formatCurrency.js';

// A tiny stand-in for the backend, used by "Try Live Demo". It answers the same
// requests with the same response shapes, but keeps the data in this browser only.
const STORAGE_KEY = 'pesa-fahamu-demo';

const round2 = (value) => Math.round(value * 100) / 100;
const categoryById = new Map(DEFAULT_CATEGORIES.map((category) => [category.id, category]));
const other = categoryById.get(10);

// Plain keywords stand in for the AI so the demo works offline and costs nothing.
const keywords = [
  [1, ['lunch', 'dinner', 'breakfast', 'coffee', 'java', 'groceries', 'naivas', 'carrefour', 'restaurant', 'nyama']],
  [2, ['uber', 'bolt', 'matatu', 'fuel', 'petrol', 'taxi', 'fare', 'cab']],
  [3, ['rent']],
  [4, ['airtime', 'data', 'bundles', 'safaricom', 'wifi', 'wi-fi', 'internet']],
  [5, ['kplc', 'electricity', 'water', 'tokens', 'bill']],
  [6, ['pharmacy', 'doctor', 'dentist', 'dental', 'hospital', 'clinic', 'consultation']],
  [7, ['movie', 'cinema', 'netflix', 'concert', 'game']],
  [8, ['shoes', 'shirt', 'clothes', 'shopping', 'mall']],
  [9, ['savings', 'sacco', 'm-shwari', 'mmf', 'deposit']],
];

function guessCategory(description) {
  const text = description.toLowerCase();
  const match = keywords.find(([, words]) => words.some((word) => text.includes(word)));
  return match ? categoryById.get(match[0]) : null;
}

function fail(status, message) {
  return Object.assign(new Error(message), { status });
}

// ---- storage ----
let memory = null;

function seed() {
  return {
    nextId: 1000,
    expenses: buildInitialDemoExpenses(),
    budgets: buildInitialDemoBudgets(getCurrentMonthNairobi()),
    summaries: {},
    adviceVariants: {},
  };
}

function load() {
  if (memory) return memory;
  try {
    memory = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    memory = null;
  }
  if (!memory) memory = seed();
  if (!memory.summaries) memory.summaries = {};
  if (!memory.adviceVariants) memory.adviceVariants = {};
  return memory;
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
  } catch {
    // Storage blocked: the demo keeps working until the page is reloaded.
  }
}

export function resetDemoData() {
  memory = seed();
  save();
}

// ---- calculations (the same rules as the backend's analytics and budgets) ----
const inMonth = (expense, month) => expense.date.startsWith(month);

function spentByCategory(expenses, month) {
  const totals = new Map();
  for (const expense of expenses.filter((e) => inMonth(e, month))) {
    totals.set(expense.category.id, (totals.get(expense.category.id) ?? 0) + expense.amountKes);
  }
  return totals;
}

function breakdown(month) {
  const totals = spentByCategory(load().expenses, month);
  const total = [...totals.values()].reduce((sum, value) => sum + value, 0);

  const categories = [...totals]
    .map(([categoryId, totalKes]) => ({
      categoryId,
      name: categoryById.get(categoryId).name,
      totalKes: round2(totalKes),
      percent: total > 0 ? Math.round((totalKes / total) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.totalKes - a.totalKes);

  return { month, totalKes: round2(total), categories };
}

function trend(count) {
  const { expenses } = load();
  const months = getPreviousMonths(getCurrentMonthNairobi(), count).map((month) => ({
    month,
    totalKes: round2(expenses.filter((e) => inMonth(e, month)).reduce((sum, e) => sum + e.amountKes, 0)),
  }));
  return { months };
}

function forecast(month) {
  const current = getCurrentMonthNairobi();
  if (month > current) throw fail(400, 'Cannot forecast a future month');

  const days = getDaysInMonth(month);
  const isFinal = month < current;
  const daysElapsed = isFinal ? days : Number(getTodayNairobi().slice(8, 10));

  const spent = round2(
    load()
      .expenses.filter((e) => inMonth(e, month))
      .reduce((sum, e) => sum + e.amountKes, 0),
  );

  return {
    month,
    spentSoFarKes: spent,
    daysElapsed,
    daysInMonth: days,
    projectedTotalKes: isFinal ? spent : round2((spent / daysElapsed) * days),
    isFinal,
  };
}

function listBudgets(month) {
  const spending = spentByCategory(load().expenses, month);

  const items = load()
    .budgets.filter((budget) => budget.month === month)
    .map((budget) => {
      const spentKes = spending.get(budget.categoryId) ?? 0;
      const status = spentKes > budget.limitKes ? 'over' : (spentKes / budget.limitKes) * 100 >= 80 ? 'warning' : 'ok';
      return {
        id: budget.id,
        categoryId: budget.categoryId,
        categoryName: budget.categoryName,
        limitKes: budget.limitKes,
        spentKes: round2(spentKes),
        remainingKes: round2(budget.limitKes - spentKes),
        percentUsed: Math.round((spentKes / budget.limitKes) * 1000) / 10,
        status,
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

function demoAggregates(month) {
  const current = getCurrentMonthNairobi();
  if (month > current) throw fail(400, 'Cannot analyze a future month');

  const prevMonth = shiftMonth(month, -1);
  const currentBreakdown = breakdown(month);
  const prevBreakdown = breakdown(prevMonth);
  const budgets = listBudgets(month);
  const monthForecast = forecast(month);
  const monthExpenses = load().expenses.filter((e) => inMonth(e, month));

  let weekdayTotal = 0;
  let weekendTotal = 0;
  for (const e of monthExpenses) {
    const dow = new Date(`${e.date}T00:00:00Z`).getUTCDay();
    if (dow === 0 || dow === 6) weekendTotal += e.amountKes;
    else weekdayTotal += e.amountKes;
  }

  const [year, mon] = month.split('-').map(Number);
  let weekdayDays = 0;
  let weekendDays = 0;
  for (let d = 1; d <= monthForecast.daysElapsed; d++) {
    const dow = new Date(Date.UTC(year, mon - 1, d)).getUTCDay();
    if (dow === 0 || dow === 6) weekendDays++;
    else weekdayDays++;
  }

  const changePercent =
    prevBreakdown.totalKes > 0
      ? Math.round(((currentBreakdown.totalKes - prevBreakdown.totalKes) / prevBreakdown.totalKes) * 1000) / 10
      : null;

  const overBudgets = budgets.items.filter((b) => b.status === 'over');
  const warningBudgets = budgets.items.filter((b) => b.status === 'warning');

  return {
    month,
    prevMonth,
    totalSpentKes: currentBreakdown.totalKes,
    expenseCount: monthExpenses.length,
    previousTotalKes: prevBreakdown.totalKes,
    changePercent,
    categories: currentBreakdown.categories,
    budgets,
    overBudgets,
    warningBudgets,
    forecast: monthForecast,
    weekdayAvgPerDayKes: weekdayDays > 0 ? round2(weekdayTotal / weekdayDays) : 0,
    weekendAvgPerDayKes: weekendDays > 0 ? round2(weekendTotal / weekendDays) : 0,
    weekdayTotalKes: round2(weekdayTotal),
    weekendTotalKes: round2(weekendTotal),
  };
}

function demoAdvice(month, variant = 0) {
  const agg = demoAggregates(month);
  const metrics = {
    totalSpentKes: agg.totalSpentKes,
    expenseCount: agg.expenseCount,
    previousTotalKes: agg.previousTotalKes,
    changePercent: agg.changePercent,
    topCategory: agg.categories[0] ?? null,
    weekdayTotalKes: agg.weekdayTotalKes,
    weekendTotalKes: agg.weekendTotalKes,
    weekdayAvgPerDayKes: agg.weekdayAvgPerDayKes,
    weekendAvgPerDayKes: agg.weekendAvgPerDayKes,
    overBudgetCount: agg.overBudgets.length,
    totalBudgets: agg.budgets.items.length,
  };

  if (agg.expenseCount === 0) {
    return { month, hasData: false, patterns: [], tips: [], metrics, generatedAt: new Date().toISOString() };
  }

  const top = agg.categories[0];
  const second = agg.categories[1];
  const secondCategory = second ? `, followed by ${second.name} at ${formatKes(second.totalKes)}` : '';
  const patterns = [
    variant === 1
      ? `Your biggest spending area is ${top.name} at ${formatKes(top.totalKes)}, or ${top.percent}% of your total${secondCategory}.`
      : variant === 2
        ? `${top.name} accounts for ${top.percent}% of your spending (${formatKes(top.totalKes)}) and ranks first${secondCategory}.`
        : `${top.name} leads your spending at ${formatKes(top.totalKes)} (${top.percent}% of total spend)${secondCategory}.`,
    variant === 1
      ? `Your daily average is ${formatKes(agg.weekdayAvgPerDayKes)} on weekdays and ${formatKes(agg.weekendAvgPerDayKes)} on weekends.`
      : variant === 2
        ? agg.weekendAvgPerDayKes === agg.weekdayAvgPerDayKes
          ? `Weekday and weekend spending are level at ${formatKes(agg.weekdayAvgPerDayKes)} per day.`
          : agg.weekendAvgPerDayKes > agg.weekdayAvgPerDayKes
            ? `A weekend day averages ${formatKes(agg.weekendAvgPerDayKes)}, higher than the weekday average of ${formatKes(agg.weekdayAvgPerDayKes)}.`
            : `A weekday averages ${formatKes(agg.weekdayAvgPerDayKes)}, higher than the weekend average of ${formatKes(agg.weekendAvgPerDayKes)}.`
        : agg.weekendAvgPerDayKes > agg.weekdayAvgPerDayKes
          ? `Weekend spending averages ${formatKes(agg.weekendAvgPerDayKes)} per day compared to ${formatKes(agg.weekdayAvgPerDayKes)} on weekdays.`
          : `Weekday spending averages ${formatKes(agg.weekdayAvgPerDayKes)} per day compared to ${formatKes(agg.weekendAvgPerDayKes)} on weekends.`,
  ];

  if (agg.changePercent !== null) {
    patterns.push(
      variant === 1
        ? `Compared with ${agg.prevMonth}, spending is ${Math.abs(agg.changePercent)}% ${agg.changePercent > 0 ? 'higher' : 'lower'} (${formatKes(agg.previousTotalKes)} then).`
        : variant === 2
          ? agg.changePercent === 0
            ? `Your total matches ${agg.prevMonth} at ${formatKes(agg.previousTotalKes)}.`
            : `You spent ${Math.abs(agg.changePercent)}% ${agg.changePercent > 0 ? 'more' : 'less'} than in ${agg.prevMonth}, when the total was ${formatKes(agg.previousTotalKes)}.`
          : `Total spend is ${Math.abs(agg.changePercent)}% ${agg.changePercent > 0 ? 'higher' : 'lower'} than ${agg.prevMonth} (${formatKes(agg.previousTotalKes)}).`,
    );
  }

  const tips = [];
  if (agg.overBudgets.length > 0) {
    const worst = agg.overBudgets[0];
    tips.push(
      variant === 1
        ? `Prioritize bringing ${worst.categoryName} spending back under its limit; it is currently over by ${formatKes(worst.spentKes - worst.limitKes)}.`
        : variant === 2
          ? `Avoid extra ${worst.categoryName.toLowerCase()} purchases this month: that budget is ${formatKes(worst.spentKes - worst.limitKes)} over its limit.`
          : `Your ${worst.categoryName} budget is over by ${formatKes(worst.spentKes - worst.limitKes)} — pause non-essential ${worst.categoryName.toLowerCase()} purchases for the rest of the month.`,
    );
  } else if (agg.warningBudgets.length > 0) {
    const tight = agg.warningBudgets[0];
    tips.push(
      variant === 1
        ? `You have ${formatKes(tight.remainingKes)} left in your ${tight.categoryName} budget (${tight.percentUsed}% used); consider a weekly spending cap.`
        : variant === 2
          ? `Keep optional ${tight.categoryName.toLowerCase()} spending in check: only ${formatKes(tight.remainingKes)} remains in that budget.`
          : `${tight.categoryName} is at ${tight.percentUsed}% of its limit with ${formatKes(tight.remainingKes)} left; set a weekly cap for the remaining days.`,
    );
  } else {
    tips.push(
      variant === 1
        ? 'Your active category budgets are on track. Keep recording cash and M-Pesa expenses to maintain an accurate picture.'
        : variant === 2
          ? 'No category budget is over its limit right now; check your spending regularly so you can stay on course.'
          : 'You are currently within all active category budgets — keep logging daily M-Pesa and cash spends to stay on track.',
    );
  }

  if (agg.weekendAvgPerDayKes > agg.weekdayAvgPerDayKes) {
    tips.push(
      variant === 1
        ? `Plan a weekend allowance ahead of time; weekend spending averages ${formatKes(agg.weekendAvgPerDayKes)} per day.`
        : variant === 2
          ? 'Decide on a dining and transport limit before the weekend starts to keep higher weekend spending predictable.'
          : 'Set a fixed weekend allowance before Friday evening so dining and rides stay predictable.',
    );
  } else {
    tips.push(
      variant === 1
        ? `Review weekday costs: they average ${formatKes(agg.weekdayAvgPerDayKes)} per day, so small reductions can add up.`
        : variant === 2
          ? 'Set a daily target for weekday lunch and transport, then compare your actual spending against it.'
          : 'Review recurring weekday expenses like lunch and commutes — small daily savings add up over 20 workdays.',
    );
  }

  tips.push(
    variant === 1
      ? 'Move a planned amount into savings or your SACCO soon after payday, before discretionary spending.'
      : variant === 2
        ? 'Treat your Savings or SACCO contribution as a fixed bill and transfer it at the start of each pay cycle.'
        : 'Automate your Savings or SACCO transfer right after payday before discretionary spending begins.',
  );

  return { month, hasData: true, patterns, tips, metrics, generatedAt: new Date().toISOString() };
}

function demoSummaryText(agg, variant = 0) {
  const top = agg.categories[0];
  const second = agg.categories[1];
  const kept = agg.budgets.items.length - agg.overBudgets.length;

  const comparison =
    agg.changePercent !== null
      ? agg.changePercent === 0
        ? `Spending is right in line with ${agg.prevMonth} (${formatKes(agg.previousTotalKes)}).`
        : `That is ${Math.abs(agg.changePercent)}% ${agg.changePercent > 0 ? 'more' : 'less'} than ${agg.prevMonth}'s ${formatKes(agg.previousTotalKes)}.`
      : '';

  const budgetLine =
    agg.budgets.items.length > 0
      ? agg.overBudgets.length === 0
        ? `All ${kept} budgeted categories stayed within their limits.`
        : `${kept} of ${agg.budgets.items.length} budgets stayed on track, while ${agg.overBudgets.map((b) => b.categoryName).join(', ')} went over limit.`
      : 'No category budgets were set for this month.';

  if (variant % 3 === 1) {
    const lead = top
      ? `${top.name} led your ${agg.month} spending at ${formatKes(top.totalKes)} (${top.percent}% of your ${formatKes(agg.totalSpentKes)} total)${second ? `, with ${second.name} next at ${formatKes(second.totalKes)}` : ''}.`
      : `You recorded ${formatKes(agg.totalSpentKes)} across ${agg.expenseCount} expenses in ${agg.month}.`;
    const pace = agg.forecast.isFinal
      ? `Across ${agg.expenseCount} expenses, your final monthly total settled at ${formatKes(agg.totalSpentKes)}.`
      : `At day ${agg.forecast.daysElapsed} of ${agg.forecast.daysInMonth}, your current pace projects to ${formatKes(agg.forecast.projectedTotalKes)} by month-end.`;
    return [lead, comparison, pace, budgetLine].filter(Boolean).join(' ');
  }

  if (variant % 3 === 2) {
    const opener =
      agg.changePercent !== null
        ? agg.changePercent > 0
          ? `Your ${agg.month} spending is up ${agg.changePercent}% from ${agg.prevMonth}, reaching ${formatKes(agg.totalSpentKes)} across ${agg.expenseCount} entries.`
          : agg.changePercent < 0
            ? `You trimmed ${agg.month} spending by ${Math.abs(agg.changePercent)}% compared to ${agg.prevMonth}, totaling ${formatKes(agg.totalSpentKes)} across ${agg.expenseCount} entries.`
            : `Your ${agg.month} spending matched ${agg.prevMonth} at ${formatKes(agg.totalSpentKes)} across ${agg.expenseCount} entries.`
        : `You have logged ${agg.expenseCount} expenses totaling ${formatKes(agg.totalSpentKes)} in ${agg.month}.`;
    const categoryNote = top
      ? `${top.name} makes up the largest share at ${formatKes(top.totalKes)} (${top.percent}%).`
      : '';
    const paceNote = agg.forecast.isFinal ? '' : `Projected month-end total stands at ${formatKes(agg.forecast.projectedTotalKes)}.`;
    return [opener, categoryNote, budgetLine, paceNote].filter(Boolean).join(' ');
  }

  const parts = [];
  if (agg.forecast.isFinal) {
    parts.push(`In ${agg.month}, you spent ${formatKes(agg.totalSpentKes)} across ${agg.expenseCount} recorded expenses.`);
  } else {
    parts.push(
      `So far in ${agg.month} (day ${agg.forecast.daysElapsed} of ${agg.forecast.daysInMonth}), you have spent ${formatKes(agg.totalSpentKes)} and are on pace for ${formatKes(agg.forecast.projectedTotalKes)}.`,
    );
  }
  if (comparison) parts.push(comparison);
  if (top) parts.push(`${top.name} was your largest category at ${formatKes(top.totalKes)} (${top.percent}% of total spend).`);
  if (agg.budgets.items.length > 0) parts.push(budgetLine);

  return parts.join(' ');
}

// ---- the request handler ----
export async function handleDemoRequest(path, { method = 'GET', body } = {}) {
  const url = new URL(path, 'http://demo.local');
  const query = url.searchParams;
  const route = url.pathname;
  const data = load();

  if (route === '/auth/me') return { user: DEMO_USER };

  if (route === '/categories') return { categories: DEFAULT_CATEGORIES };

  if (route === '/analytics/breakdown') return breakdown(query.get('month'));
  if (route === '/analytics/trend') return trend(Number(query.get('months') || 6));
  if (route === '/analytics/forecast') return forecast(query.get('month'));

  if (route === '/ai/advice' && method === 'POST') {
    const month = body?.month || getCurrentMonthNairobi();
    const variant = data.adviceVariants[month] ?? 0;
    data.adviceVariants[month] = (variant + 1) % 3;
    save();
    await new Promise((resolve) => setTimeout(resolve, 450));
    return demoAdvice(month, variant);
  }

  const summaryMatch = route.match(/^\/ai\/summary\/(\d{4}-\d{2})$/);
  if (summaryMatch && method === 'GET') {
    const month = summaryMatch[1];
    if (month > getCurrentMonthNairobi()) throw fail(400, 'Cannot view summary for a future month');
    const existing = data.summaries[month];
    if (!existing) throw fail(404, 'No AI summary generated for this month yet');
    const currentTotal = breakdown(month).totalKes;
    return {
      summary: {
        ...existing,
        isStale: Math.abs(currentTotal - existing.totalSpentKes) > 0.01,
      },
    };
  }

  if (route === '/ai/summary' && method === 'POST') {
    const month = body?.month || getCurrentMonthNairobi();
    const force = Boolean(body?.force);
    const agg = demoAggregates(month);
    if (agg.expenseCount === 0) {
      throw fail(400, 'Add at least one expense for this month before generating a summary');
    }

    const existing = data.summaries[month];
    if (!force && existing && Math.abs(existing.totalSpentKes - agg.totalSpentKes) <= 0.01) {
      return { summary: { ...existing, isStale: false }, cached: true };
    }

    const nextVariant = existing ? ((existing.variant ?? 0) + 1) % 3 : 0;

    const saved = {
      id: existing?.id ?? data.nextId++,
      month,
      totalSpentKes: agg.totalSpentKes,
      aiSummary: demoSummaryText(agg, nextVariant),
      variant: nextVariant,
      createdAt: new Date().toISOString(),
      isStale: false,
    };
    data.summaries[month] = saved;
    save();
    return { summary: saved, cached: false };
  }

  if (route === '/expenses' && method === 'GET') {
    const categoryId = Number(query.get('categoryId')) || null;
    const from = query.get('from');
    const to = query.get('to');
    const page = Number(query.get('page')) || 1;
    const pageSize = Number(query.get('pageSize')) || 20;

    const matches = data.expenses.filter(
      (e) => (!categoryId || e.category.id === categoryId) && (!from || e.date >= from) && (!to || e.date <= to),
    );
    return { items: matches.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: matches.length };
  }

  if (route === '/expenses' && method === 'POST') {
    const chosen = categoryById.get(body.categoryId);
    const guessed = chosen ? null : guessCategory(body.description);
    const category = chosen || guessed || other;

    const expense = {
      id: data.nextId++,
      description: body.description,
      amountKes: body.amountKes,
      date: body.date,
      aiCategorized: Boolean(guessed),
      category: { id: category.id, name: category.name },
      createdAt: new Date().toISOString(),
    };
    data.expenses = [expense, ...data.expenses].sort((a, b) =>
      b.date === a.date ? b.id - a.id : b.date.localeCompare(a.date),
    );
    save();
    return { expense };
  }

  const expenseMatch = route.match(/^\/expenses\/(\d+)$/);
  if (expenseMatch) {
    const id = Number(expenseMatch[1]);
    const expense = data.expenses.find((e) => e.id === id);
    if (!expense) throw fail(404, 'Expense not found');

    if (method === 'PATCH') {
      const category = categoryById.get(body.categoryId);
      if (category) expense.category = { id: category.id, name: category.name };
      expense.aiCategorized = false;
      save();
      return { expense };
    }
    if (method === 'DELETE') {
      data.expenses = data.expenses.filter((e) => e.id !== id);
      save();
      return { deleted: true };
    }
  }

  if (route === '/budgets' && method === 'GET') return listBudgets(query.get('month'));

  if (route === '/budgets' && method === 'PUT') {
    const category = categoryById.get(body.categoryId);
    if (!category) throw fail(400, 'Unknown category');

    let budget = data.budgets.find((b) => b.categoryId === category.id && b.month === body.month);
    if (budget) {
      budget.limitKes = body.limitKes;
    } else {
      budget = { id: data.nextId++, categoryId: category.id, categoryName: category.name, month: body.month, limitKes: body.limitKes };
      data.budgets.push(budget);
    }
    save();
    return { budget };
  }

  const budgetMatch = route.match(/^\/budgets\/(\d+)$/);
  if (budgetMatch && method === 'DELETE') {
    const id = Number(budgetMatch[1]);
    if (!data.budgets.some((b) => b.id === id)) throw fail(404, 'Budget not found');
    data.budgets = data.budgets.filter((b) => b.id !== id);
    save();
    return { deleted: true };
  }

  throw fail(404, 'Not found');
}