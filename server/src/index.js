import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { pool } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import concurrencyRoutes from './routes/concurrency.routes.js';
import customersRoutes from './routes/customers.routes.js';
import inventoryRoutes from './routes/inventory.routes.js';
import ordersRoutes from './routes/orders.routes.js';
import paymentsRoutes from './routes/payments.routes.js';
import productsRoutes from './routes/products.routes.js';
import reportsRoutes from './routes/reports.routes.js';
import settingsRoutes from './routes/settings.routes.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.options('*', cors());
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'postgresql-connected' });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api', productsRoutes);
app.use('/api', inventoryRoutes);
app.use('/api', ordersRoutes);
app.use('/api', customersRoutes);
app.use('/api', paymentsRoutes);
app.use('/api', reportsRoutes);
app.use('/api', concurrencyRoutes);
app.use('/api', settingsRoutes);

app.use((err, _req, res, _next) => {
  console.error('API Error:', err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
  });
});

if (!process.env.VERCEL) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`STOCKWISE Backend API running on http://127.0.0.1:${PORT}`);
  });
}

export default app;
