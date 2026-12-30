import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAuth, revokeToken, signToken } from '../middleware/auth.js';
import { mapUser } from '../utils/mappers.js';

const router = Router();

router.post('/signup', async (req, res, next) => {
  try {
    const { name, email, password, phone = '', address = '', role = 'customer' } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const safeRole = role === 'admin' ? 'admin' : 'customer';

    const existing = await pool.query('SELECT id FROM users WHERE LOWER(email) = $1', [
      normalizedEmail,
    ]);
    if (existing.rowCount > 0) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const maxRes = await pool.query('SELECT COALESCE(MAX(id), 0)::int AS max_id FROM users');
    const nextNum = (maxRes.rows[0]?.max_id || 0) + 1;
    const prefix = safeRole === 'admin' ? 'ADM' : 'CUST';
    const userCode = `${prefix}-${String(nextNum).padStart(3, '0')}`;

    const insertRes = await pool.query(
      `INSERT INTO users (user_code, name, email, password_hash, phone, address, role)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [userCode, name.trim(), normalizedEmail, passwordHash, phone.trim(), address.trim(), safeRole]
    );

    const user = insertRes.rows[0];
    const token = signToken(user);

    return res.status(201).json({
      token,
      user: mapUser(user),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email?.trim() || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const result = await pool.query('SELECT * FROM users WHERE LOWER(email) = $1', [
      normalizedEmail,
    ]);

    if (result.rowCount === 0) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: mapUser(user),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', requireAuth, (req, res) => {
  revokeToken(req.token);
  return res.json({ success: true, message: 'Logged out successfully.' });
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM users WHERE id = $1', [req.user.id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'User account not found.' });
    }
    return res.json({ user: mapUser(result.rows[0]) });
  } catch (err) {
    return next(err);
  }
});

router.put('/profile', requireAuth, async (req, res, next) => {
  try {
    const { name, email, phone = '', address = '' } = req.body;
    if (!name?.trim() || !email?.trim()) {
      return res.status(400).json({ message: 'Name and email are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const dup = await pool.query(
      'SELECT id FROM users WHERE LOWER(email) = $1 AND id <> $2',
      [normalizedEmail, req.user.id]
    );
    if (dup.rowCount > 0) {
      return res.status(409).json({ message: 'Another account already uses this email.' });
    }

    const updated = await pool.query(
      `UPDATE users
       SET name = $1, email = $2, phone = $3, address = $4
       WHERE id = $5
       RETURNING *`,
      [name.trim(), normalizedEmail, phone.trim(), address.trim(), req.user.id]
    );

    return res.json({ user: mapUser(updated.rows[0]) });
  } catch (err) {
    return next(err);
  }
});

export default router;
