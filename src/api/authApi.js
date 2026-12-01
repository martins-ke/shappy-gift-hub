
import { apiClient } from './apiClient';

export const authApi = {
  async login(credentials) {
    const response = await apiClient.post('/api/auth/login', credentials);
    return response.data.body;
  },

  async register(registrationData, setupKey) {
    const response = await apiClient.post(
      '/api/auth/register',
      registrationData,
      setupKey
        ? { headers: { 'X-Owner-Setup-Key': setupKey } }
        : undefined
    );

    return response.data.body;
  },
};
