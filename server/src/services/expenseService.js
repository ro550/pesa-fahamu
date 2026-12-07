import { prisma } from '../config/database.js';
import { AppError } from '../utils/AppError.js';
import { serializeExpense } from '../utils/serialize.js';
import { listCategories } from './categoryService.js';
import { categorizeExpense } from './aiService.js';

// Define the expense fields and related category data returned by Prisma
const expenseSelect = {
  id: true,
  description: true,
  amountKes: true,
  date: true,
  aiCategorized: true,
  createdAt: true,
  category: { select: { id: true, name: true } },
};

// Convert known database errors into application-level errors
function rethrowKnownErrors(err) {
  if (err.code === 'P2003') {
    throw new AppError(400, 'VALIDATION_ERROR', 'Category does not exist');
  }
  throw err;
}

// Ask the AI for a category, falling back to "Other" if it fails or gives an unusable answer
async function pickCategory(expense) {
  const categories = await listCategories();
  const names = categories.map((category) => category.name);

  const chosen = await categorizeExpense(expense, names);
  const match = categories.find((category) => category.name === chosen);

  if (match) {
    return { categoryId: match.id, aiCategorized: true };
  }

  const other = categories.find((category) => category.name === 'Other');
  return { categoryId: other.id, aiCategorized: false };
}

// Find an active expense belonging to the specified user
async function findOwnedExpense(userId, id) {
  const expense = await prisma.expense.findFirst({
    where: { id, userId, deletedAt: null },
    select: expenseSelect,
  });

  // Return the same error for missing, deleted or unauthorized expenses
  if (!expense) {
    throw new AppError(404, 'NOT_FOUND', 'Expense not found');
  }
  return expense;
}

// Create a new expense and return its serialized representation
export async function createExpense(userId, { description, amountKes, date, categoryId }) {
  let finalCategoryId = categoryId;
  let aiCategorized = false;

  // No category supplied by the user, so let the AI choose one
  if (!finalCategoryId) {
    const pick = await pickCategory({ description, amountKes });
    finalCategoryId = pick.categoryId;
    aiCategorized = pick.aiCategorized;
  }

  try {
    const expense = await prisma.expense.create({
      data: {
        userId,
        description,
        amountKes,
        date: new Date(date),
        categoryId: finalCategoryId,
        aiCategorized,
      },
      select: expenseSelect,
    });
    return serializeExpense(expense);
  } catch (err) {
    rethrowKnownErrors(err);
  }
}

// Retrieve a user's expenses with optional filters and pagination
export async function listExpenses(userId, { from, to, categoryId, page, pageSize }) {
  // Restrict results to the user's active expenses
  const where = { userId, deletedAt: null };

  // Apply the optional category filter
  if (categoryId) where.categoryId = categoryId;

  // Apply the optional date range
  if (from || to) {
    where.date = {};
    if (from) where.date.gte = new Date(from);
    if (to) where.date.lte = new Date(to);
  }

  // Retrieve the requested page and total count concurrently
  const [items, total] = await Promise.all([
    prisma.expense.findMany({
      where,
      select: expenseSelect,
      orderBy: [{ date: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.expense.count({ where }),
  ]);

  // Serialize the results and return pagination metadata
  return { items: items.map(serializeExpense), page, pageSize, total };
}

// Retrieve a single expense after verifying user ownership
export async function getExpense(userId, id) {
  const expense = await findOwnedExpense(userId, id);
  return serializeExpense(expense);
}

// Update an existing expense after verifying ownership
export async function updateExpense(userId, id, changes) {
  await findOwnedExpense(userId, id);

  const data = { ...changes };
  if (changes.date) data.date = new Date(changes.date);

  // Mark the category as manually selected when the user changes it
  if (changes.categoryId !== undefined) data.aiCategorized = false;

  try {
    const expense = await prisma.expense.update({
      where: { id },
      data,
      select: expenseSelect,
    });
    return serializeExpense(expense);
  } catch (err) {
    rethrowKnownErrors(err);
  }
}

// Soft-delete an expense by recording its deletion timestamp
export async function deleteExpense(userId, id) {
  await findOwnedExpense(userId, id);
  await prisma.expense.update({ where: { id }, data: { deletedAt: new Date() } });
}