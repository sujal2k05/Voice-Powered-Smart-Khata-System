import { request } from './api';

export const customerService = {
  getAll: (duesOnly = false) => request(`/customers${duesOnly ? '?duesOnly=true' : ''}`),
  search: (query) => request(`/customers?query=${encodeURIComponent(query)}`),
  getById: (id) => request(`/customers/${id}`),
  create: (customerData) => request('/customers', {
    method: 'POST',
    body: JSON.stringify(customerData)
  }),
  update: (id, customerData) => request(`/customers/${id}`, {
    method: 'PUT',
    body: JSON.stringify(customerData)
  }),
  delete: (id) => request(`/customers/${id}`, {
    method: 'DELETE'
  })
};
