import { request } from './api';

export const dashboardService = {
  getStats: () => request('/dashboard'),
  getTodaySummary: () => request('/dashboard/today'),
  getDues: () => request('/dashboard/dues'),
  getReminder: (customerId) => request(`/dashboard/reminder/${customerId}`)
};
