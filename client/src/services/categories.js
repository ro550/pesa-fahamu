import { request } from './api.js';

export const listCategories = () => request('/categories');