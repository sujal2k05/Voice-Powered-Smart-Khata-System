import { request } from './api';

export const transactionService = {
  getAll: (customerId = null, type = null) => {
    let url = '/transactions?';
    if (customerId) url += `customerId=${customerId}&`;
    if (type) url += `type=${type}&`;
    return request(url);
  },
  getById: (id) => request(`/transactions/${id}`),
  getReceipt: (id) => request(`/transactions/${id}/receipt`),
  previewCredit: (data) => request('/transactions/preview/credit', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  previewPayment: (data) => request('/transactions/preview/payment', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  recordCredit: (data) => request('/transactions/credit', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  recordPayment: (data) => request('/transactions/payment', {
    method: 'POST',
    body: JSON.stringify(data)
  })
};
