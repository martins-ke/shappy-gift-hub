import { apiClient } from './apiClient';

export const adminProductApi = {
  async getProducts({
    categoryId,
    q,
    page = 0,
    size = 20,
    sortBy = 'id',
    sortDir = 'desc',
  } = {}) {
    const response = await apiClient.get('/api/admin/products', {
      params: {
        categoryId: categoryId || undefined,
        q: q?.trim() || undefined,
        page,
        size,
        sortBy,
        sortDir,
      },
    });

    return response.data.body;
  },

  async getProduct(id) {
    const response = await apiClient.get(`/api/admin/products/${id}`);
    return response.data.body;
  },

  async uploadProductImage(file) {
    const formData = new FormData();
    formData.append('file', file);

    const response = await apiClient.post(
      '/api/admin/product-images',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );

    return response.data.body;
  },

  async createProduct(data) {
    const response = await apiClient.post('/api/admin/products', data);
    return response.data.body;
  },

  async updateProduct(id, data) {
    const response = await apiClient.put(`/api/admin/products/${id}`, data);
    return response.data.body;
  },

  async toggleArchive(id) {
    const response = await apiClient.patch(
      `/api/admin/products/${id}/archive`
    );
    return response.data.body;
  },
};