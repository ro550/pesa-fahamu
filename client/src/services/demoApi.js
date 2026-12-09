import { buildInitialDemoBudgets, buildInitialDemoExpenses, DEMO_USER } from '../data/demoData.js';
import { DEFAULT_CATEGORIES } from '../utils/categoryConfig.js';
import { getCurrentMonthNairobi, getDaysInMonth, getPreviousMonths, getTodayNairobi } from '../utils/dateHelpers.js';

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