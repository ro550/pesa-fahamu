import { prisma } from '../config/database.js';

export function listCategories() {
  return prisma.category.findMany({ orderBy: { id: 'asc' } });
}