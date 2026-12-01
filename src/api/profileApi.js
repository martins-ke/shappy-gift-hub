
import { apiClient } from './apiClient';

export const profileApi = {
  async getProfile() {
    const response = await apiClient.get('/api/admin/profile');
    return response.data.body;
  },

  async updateProfile(profileData) {
    const response = await apiClient.put(
      '/api/admin/profile',
      profileData
    );

    return response.data.body;
  },

  async changePassword(passwordData) {
    const response = await apiClient.patch(
      '/api/admin/profile/password',
      passwordData
    );

    return response.data.body;
  },
};
