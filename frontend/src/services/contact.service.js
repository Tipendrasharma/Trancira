// File: frontend/src/services/contact.service.js

// Ye import wahi rakho jo auth.service.js me hai (axios instance, withCredentials wala).
import apiClient from './apiClient';

export const contactService = {
  send: async ({ name, email, message, website = '' }) => {
    const response = await apiClient.post('/contact', { name, email, message, website });
    return response.data; // { success, message, reference }
  },
};