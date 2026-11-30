import { request } from './api';

export const shopService = {
  getProfile: () => request('/shop'),
  updateProfile: (profile) => request('/shop', {
    method: 'PUT',
    body: JSON.stringify(profile)
  })
};
