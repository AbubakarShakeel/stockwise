import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { AdminLayout } from '../layouts/AdminLayout';
import { CustomerLayout } from '../layouts/CustomerLayout';
import { AdminConcurrencyPage } from '../pages/admin/AdminConcurrencyPage';
import { AdminCustomersPage } from '../pages/admin/AdminCustomersPage';
import { AdminInventoryAuditPage } from '../pages/admin/AdminInventoryAuditPage';
import { AdminInventoryPage } from '../pages/admin/AdminInventoryPage';
import { AdminOrdersPage } from '../pages/admin/AdminOrdersPage';
import { AdminOverviewPage } from '../pages/admin/AdminOverviewPage';
import { AdminPaymentsPage } from '../pages/admin/AdminPaymentsPage';
import { AdminProductsPage } from '../pages/admin/AdminProductsPage';
import { AdminSalesReportsPage } from '../pages/admin/AdminSalesReportsPage';
import { AdminSettingsPage } from '../pages/admin/AdminSettingsPage';
import { AboutPage } from '../pages/customer/AboutPage';
import { AccountPage } from '../pages/customer/AccountPage';
import { CartPage } from '../pages/customer/CartPage';
import { CataloguePage } from '../pages/customer/CataloguePage';
import { CategoriesPage } from '../pages/customer/CategoriesPage';
import { CheckoutPage } from '../pages/customer/CheckoutPage';
import { HomePage } from '../pages/customer/HomePage';
import { LoginPage } from '../pages/customer/LoginPage';
import { OrderHistoryPage } from '../pages/customer/OrderHistoryPage';
import { ProductDetailsPage } from '../pages/customer/ProductDetailsPage';
import { SignupPage } from '../pages/customer/SignupPage';

function RequireAuth({ children }) {
  const { isAuthenticated, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) return <LoadingSpinner label="Checking session..." />;
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return children;
}

function RequireAdmin({ children }) {
  const { isAuthenticated, isAdmin, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) return <LoadingSpinner label="Verifying administrator access..." />;
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20">
        <EmptyState
          title="Administrator Access Required"
          description="Please sign in with an Administrator account to access the Admin Dashboard."
          action={
            <div className="flex gap-3">
              <Link to="/">
                <Button variant="outline">Return to Store</Button>
              </Link>
              <Link to="/login">
                <Button>Switch Account</Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }
  return children;
}

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20">
      <EmptyState
        title="404 — Page Not Found"
        description="The requested route does not exist in STOCKWISE."
        action={
          <Link to="/">
            <Button>Return Home</Button>
          </Link>
        }
      />
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Customer Storefront Routes */}
        <Route element={<CustomerLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<CataloguePage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/product/:id" element={<ProductDetailsPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route
            path="/checkout"
            element={
              <RequireAuth>
                <CheckoutPage />
              </RequireAuth>
            }
          />
          <Route
            path="/orders"
            element={
              <RequireAuth>
                <OrderHistoryPage />
              </RequireAuth>
            }
          />
          <Route
            path="/account"
            element={
              <RequireAuth>
                <AccountPage />
              </RequireAuth>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Admin Dashboard Routes */}
        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <AdminLayout />
            </RequireAdmin>
          }
        >
          <Route index element={<AdminOverviewPage />} />
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="inventory" element={<AdminInventoryPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="customers" element={<AdminCustomersPage />} />
          <Route path="payments" element={<AdminPaymentsPage />} />
          <Route path="reports" element={<AdminSalesReportsPage />} />
          <Route path="audit" element={<AdminInventoryAuditPage />} />
          <Route path="concurrency" element={<AdminConcurrencyPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
