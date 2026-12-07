
import { prisma } from '../config/database.js';
import { AppError } from '../utils/AppError.js';
import { serializeExpense } from '../utils/serialize.js';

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

// Create an expense record for a specific user
export async function createExpense(userId, { description, amountKes, date, categoryId }) {
  try {
    const expense = await prisma.expense.create({
      data: { userId, description, amountKes, date: new Date(date), categoryId },
      select: expenseSelect,
    });

    // Normalize the expense before returning it to the client
    return serializeExpense(expense);
  } catch (err) {
    // Handle cases where the referenced category does not exist
    if (err.code === 'P2003') {
      throw new AppError(400, 'VALIDATION_ERROR', 'Category does not exist');
    }
    throw err;
  }
}

// Retrieve a user's expenses with optional filters and pagination
export async function listExpenses(userId, { from, to, categoryId, page, pageSize }) {
  // Exclude soft-deleted expenses and restrict results to the requesting user
  const where = { userId, deletedAt: null };

  // Apply category filtering when a category ID is provided
  if (categoryId) where.categoryId = categoryId;

  // Apply optional date range filters
  if (from || to) {
    where.date = {};
    if (from) where.date.gte = new Date(from);
    if (to) where.date.lte = new Date(to);
  }

  // Fetch the requested expense page and total matching count concurrently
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

  // Serialize expense records and return pagination metadata
  return { items: items.map(serializeExpense), page, pageSize, total };
}
