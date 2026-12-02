import { success } from '../utils/apiResponse.js';
import { listCategories } from '../services/categoryService.js';

export async function getCategories(req, res) {
  const categories = await listCategories();
  success(res, { categories });
}