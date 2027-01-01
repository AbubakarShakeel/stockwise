import { ENV } from '../../config/env';
import { storage } from '../../utils/storage';

export const AUTH_TOKEN_KEY = 'stockwise_auth_token';

/**
 * HTTP Adapter for Node.js + Express + PostgreSQL backend.
 */
async function request(path, options = {}) {
  const token = storage.get(AUTH_TOKEN_KEY);
  let response;

  try {
    response = await fetch(`${ENV.API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    throw new Error(
      `Cannot connect to backend server (${ENV.API_BASE_URL}${path}). Make sure the backend is running ("cd server && npm run dev") and restart the frontend ("npm run dev").`
    );
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.message || `API request failed (${response.status})`);
  }

  return response.json();
}

export const httpAdapter = {
  // Authentication & Account
  signup: (payload) =>
    request('/auth/signup', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  getMe: () => request('/auth/me'),
  updateProfile: (payload) =>
    request('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),

  // Products & Categories
  getProducts: (filters = {}) => {
    const clean = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== undefined && v !== '')
    );
    const params = new URLSearchParams(clean).toString();
    return request(`/products${params ? `?${params}` : ''}`);
  },
  getProductById: (id) => request(`/products/${id}`),
  createProduct: (payload) =>
    request('/products', { method: 'POST', body: JSON.stringify(payload) }),
  updateProduct: (id, payload) =>
    request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteProduct: (id) => request(`/products/${id}`, { method: 'DELETE' }),
  getCategories: () => request('/categories'),

  // Customers, Orders, Payments
  getCustomers: () => request('/customers'),
  getOrders: (filters = {}) => {
    const clean = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== undefined && v !== '')
    );
    const params = new URLSearchParams(clean).toString();
    return request(`/orders${params ? `?${params}` : ''}`);
  },
  createOrder: (payload) =>
    request('/orders', { method: 'POST', body: JSON.stringify(payload) }),
  updateOrderStatus: (id, status) =>
    request(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  getPayments: () => request('/payments'),

  // Inventory & Audit
  getInventory: () => request('/inventory'),
  updateInventory: (payload) =>
    request(`/inventory/${payload.productId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  getInventoryAudit: () => request('/inventory-audit'),

  // Reports, Concurrency & Settings
  getSalesReports: () => request('/reports/sales'),
  simulateConcurrentCheckout: (payload) =>
    request('/concurrency/simulate', { method: 'POST', body: JSON.stringify(payload) }),
  runConcurrencyBenchmark: (payload) =>
    request('/concurrency/benchmark', { method: 'POST', body: JSON.stringify(payload) }),
  getSettings: () => request('/settings'),
  updateSettings: (payload) =>
    request('/settings', { method: 'PUT', body: JSON.stringify(payload) }),
};
