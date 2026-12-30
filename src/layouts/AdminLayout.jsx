import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AdminHeader } from '../components/admin/AdminHeader';
import { AdminSidebar } from '../components/admin/AdminSidebar';

const TITLES = {
  '/admin': 'Dashboard Overview',
  '/admin/products': 'Product Management',
  '/admin/inventory': 'Inventory & Low Stock Alerts',
  '/admin/orders': 'Order Management',
  '/admin/customers': 'Customer Management',
  '/admin/payments': 'Payment Management',
  '/admin/reports': 'Sales Reports & Analytics',
  '/admin/audit': 'Inventory Audit Log',
  '/admin/concurrency': 'PostgreSQL Concurrency Control',
  '/admin/settings': 'Platform & Database Settings',
};

export function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const pageTitle = TITLES[location.pathname] || 'Admin Dashboard';

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AdminSidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeader title={pageTitle} onOpenMobile={() => setMobileOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
