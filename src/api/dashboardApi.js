import { apiClient } from './apiClient';

export const dashboardApi = {
  async getSummary() {
    const response = await apiClient.get('/api/admin/dashboard');

    const summary = response.data?.body;

    if (!summary) {
      throw new Error('Dashboard information was not returned by the server.');
    }

    return summary;
  },
};