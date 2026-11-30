const BASE_URL = '/api';

export const request = async (endpoint, options = {}) => {
  const headers = {
    'Content-Type': 'application/json',
    'X-Shop-Id': '1',
    ...(options.headers || {})
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers
  });

  const contentType = response.headers.get('content-type');
  const isJson = contentType && contentType.includes('application/json');
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const errorMsg = (typeof data === 'object' && (data.message || data.error)) 
      ? (data.message || data.error) 
      : `HTTP Error ${response.status}`;
    const error = new Error(errorMsg);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
};
