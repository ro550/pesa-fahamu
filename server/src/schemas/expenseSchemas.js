import { z } from 'zod';

export const createExpenseSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, 'Description is required')
    .max(200, 'Description must be at most 200 characters'),
  amountKes: z
    .number('Amount must be a number')
    .positive('Amount must be greater than 0')
    .max(10000000, 'Amount is too large')
    .multipleOf(0.01, 'Amount can have at most 2 decimal places'),
  date: z.string().date('Date must be in YYYY-MM-DD format'),
  categoryId: z.number('categoryId must be a number').int().positive().optional(),
});

export const listExpensesSchema = z.object({
  from: z.string().date('from must be YYYY-MM-DD').optional(),
  to: z.string().date('to must be YYYY-MM-DD').optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const updateExpenseSchema = createExpenseSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'Provide at least one field to update');

export const expenseIdSchema = z.object({
  id: z.coerce.number().int().positive('Invalid expense id'),
});
