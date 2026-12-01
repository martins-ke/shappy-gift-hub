
import { apiClient } from './apiClient';

export const productApi = {
  async getProducts({
    categoryId,
    q,
    page = 0,
    size = 20,
    sortBy = 'id',
    sortDir = 'desc',
    signal,
  } = {}) {
    const response = await apiClient.get('/api/products', {
      params: {
        categoryId,
        q: q?.trim() || undefined,
        page,
        size,
        sortBy,
        sortDir,
      },
      signal,
    });

    return response.data.body;
  },

  async getProduct(id) {
    const response = await apiClient.get(`/api/products/${id}`);
    return response.data.body;
  },
};
