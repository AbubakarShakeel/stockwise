import { httpAdapter } from '../adapters/httpAdapter';

/**
 * Centralized STOCKWISE API Service Interface.
 * All UI pages and components communicate exclusively with the PostgreSQL-backed Express API.
 */
export const stockwiseService = {
  signup: (payload) => httpAdapter.signup(payload),
  login: (payload) => httpAdapter.login(payload),
  logout: () => httpAdapter.logout(),
  getMe: () => httpAdapter.getMe(),
  updateProfile: (payload) => httpAdapter.updateProfile(payload),

  getProducts: (filters) => httpAdapter.getProducts(filters),
  getProductById: (productId) => httpAdapter.getProductById(productId),
  createProduct: (payload) => httpAdapter.createProduct(payload),
  updateProduct: (productId, payload) => httpAdapter.updateProduct(productId, payload),
  deleteProduct: (productId) => httpAdapter.deleteProduct(productId),
  getCategories: () => httpAdapter.getCategories(),
  getCustomers: () => httpAdapter.getCustomers(),
  getOrders: (filters) => httpAdapter.getOrders(filters),
  createOrder: (orderPayload) => httpAdapter.createOrder(orderPayload),
  updateOrderStatus: (orderId, nextStatus) => httpAdapter.updateOrderStatus(orderId, nextStatus),
  getInventory: () => httpAdapter.getInventory(),
  updateInventory: (payload) => httpAdapter.updateInventory(payload),
  getPayments: () => httpAdapter.getPayments(),
  getInventoryAudit: () => httpAdapter.getInventoryAudit(),
  getSalesReports: () => httpAdapter.getSalesReports(),
  simulateConcurrentCheckout: (payload) => httpAdapter.simulateConcurrentCheckout(payload),
  runConcurrencyBenchmark: (payload) => httpAdapter.runConcurrencyBenchmark(payload),
  getSettings: () => httpAdapter.getSettings(),
  updateSettings: (patch) => httpAdapter.updateSettings(patch),
};
