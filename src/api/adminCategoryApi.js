
import { apiClient } from './apiClient';

export const adminCategoryApi = {
  async getCategories() {
    const response = await apiClient.get('/api/categories');
    return response.data.body;
  },

  async createCategory(data) {
    const response = await apiClient.post('/api/admin/categories', data);
    return response.data.body;
  },
};
