/**
 * Environment configuration for STOCKWISE frontend.
 * Uses Vite proxy (/api -> http://localhost:5000/api) in development.
 */
export const ENV = {
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL || '/api',
  USE_MOCK_API: import.meta.env.VITE_USE_MOCK_API === 'true',
  APP_NAME: 'STOCKWISE',
  APP_TAGLINE: 'Smart E-Commerce Inventory & Order System',
};
