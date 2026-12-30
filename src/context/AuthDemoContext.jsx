import { createContext, useContext, useMemo, useState } from 'react';
import { stockwiseService } from '../services/api/stockwiseService';
import { storage } from '../utils/storage';

/**
 * TEMPORARY DEMO AUTHENTICATION CONTEXT
 * ---------------------------------------------------------------------------
 * IMPORTANT: This context provides role switching between Customer and Admin
 * purely for frontend demonstration. It does NOT implement real security.
 * When connecting the Node.js / Express + PostgreSQL backend, replace this
 * with server-verified authentication (JWT / HTTP-only session cookies) and
 * role-based authorization middleware.
 */
const DEMO_AUTH_KEY = 'stockwise_demo_auth_v2';

const DEFAULT_DEMO_USER = {
  id: 'CUST-001',
  name: 'Abubakar',
  email: 'abubakar@gmail.com',
  phone: '+92 300 1234567',
  address: 'Sector I-8, Islamabad',
};

const AuthDemoContext = createContext(null);

export function AuthDemoProvider({ children }) {
  const saved = storage.get(DEMO_AUTH_KEY);
  const [role, setRole] = useState(saved?.role || 'customer');
  const [isAuthenticated, setIsAuthenticated] = useState(
    saved?.isAuthenticated !== undefined ? saved.isAuthenticated : true
  );
  const [demoUser, setDemoUser] = useState(saved?.demoUser || DEFAULT_DEMO_USER);

  const persist = (next) => {
    storage.set(DEMO_AUTH_KEY, next);
  };

  const switchRole = (nextRole) => {
    setRole(nextRole);
    setIsAuthenticated(true);
    persist({ role: nextRole, isAuthenticated: true, demoUser });
  };

  const loginDemo = (targetRole = 'customer') => {
    setRole(targetRole);
    setIsAuthenticated(true);
    persist({ role: targetRole, isAuthenticated: true, demoUser });
  };

  const logoutDemo = () => {
    setIsAuthenticated(false);
    setRole('customer');
    persist({ role: 'customer', isAuthenticated: false, demoUser });
  };

  const updateDemoProfile = async (updates) => {
    const updated = { ...demoUser, ...updates };
    setDemoUser(updated);
    persist({ role, isAuthenticated, demoUser: updated });
    await stockwiseService.upsertCustomer(updated).catch(() => {});
  };

  const value = useMemo(
    () => ({
      role,
      isAuthenticated,
      demoUser,
      isAdmin: role === 'admin' && isAuthenticated,
      switchRole,
      loginDemo,
      logoutDemo,
      updateDemoProfile,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [role, isAuthenticated, demoUser]
  );

  return <AuthDemoContext.Provider value={value}>{children}</AuthDemoContext.Provider>;
}

export function useAuthDemo() {
  const ctx = useContext(AuthDemoContext);
  if (!ctx) throw new Error('useAuthDemo must be used within AuthDemoProvider');
  return ctx;
}
