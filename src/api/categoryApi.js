
import { apiClient } from './apiClient';

export const categoryApi = {
  async getCategories() {
    const response = await apiClient.get('/api/categories');
    return response.data.body;
  },
};
