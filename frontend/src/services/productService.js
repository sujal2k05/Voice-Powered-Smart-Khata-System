import { request } from './api';

export const productService = {
  getAll: (activeOnly = false) => request(`/products${activeOnly ? '?activeOnly=true' : ''}`),
  search: (query) => request(`/products/search?query=${encodeURIComponent(query)}`),
  getCategories: () => request('/products/categories'),
  getById: (id) => request(`/products/${id}`),
  create: (productData) => request('/products', {
    method: 'POST',
    body: JSON.stringify(productData)
  }),
  update: (id, productData) => request(`/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(productData)
  }),
  updatePrice: (id, price) => request(`/products/${id}/price`, {
    method: 'PATCH',
    body: JSON.stringify({ price })
  }),
  updateStatus: (id, active) => request(`/products/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ active })
  }),
  addAlias: (id, alias, language = 'en') => request(`/products/${id}/aliases`, {
    method: 'POST',
    body: JSON.stringify({ alias, language })
  }),
  removeAlias: (id, alias) => request(`/products/${id}/aliases?alias=${encodeURIComponent(alias)}`, {
    method: 'DELETE'
  }),
  delete: (id) => request(`/products/${id}`, {
    method: 'DELETE'
  })
};
