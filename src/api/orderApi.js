import { apiClient } from './apiClient';

export const orderApi = {
  // GUEST OPERATIONS

  async checkout(checkoutData) {
    const response = await apiClient.post(
      '/api/orders/checkout',
      checkoutData
    );
    return response.data.body;
  },

  async trackOrder(orderNumber, phone) {
    const response = await apiClient.get('/api/orders/track', {
      params: { orderNumber, phone },
    });
    return response.data.body;
  },

  // ADMIN OPERATIONS

  async getAdminOrders(params = {}) {
    const response = await apiClient.get('/api/admin/orders', {
      params,
    });
    return response.data.body;
  },

  async getAdminOrder(id) {
    const response = await apiClient.get(`/api/admin/orders/${id}`);
    return response.data.body;
  },

  async updateOrderStatus(id, orderStatus) {
    const response = await apiClient.patch(
      `/api/admin/orders/${id}/status`,
      { orderStatus }
    );
    return response.data.body;
  },

  async markOrderPaid(id) {
    const response = await apiClient.post(
      `/api/admin/orders/${id}/mark-paid`
    );
    return response.data.body;
  },

  async rollbackOrder(id) {
    const response = await apiClient.post(
      `/api/admin/orders/${id}/rollback`
    );
    return response.data.body;
  },
};

