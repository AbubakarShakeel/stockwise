import { LogOut, Menu, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

export function AdminHeader({ onOpenMobile, title = 'Admin Dashboard' }) {
  const { user, logout } = useAuth();
  const { addToast } = useStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    addToast({
      title: 'Signed Out',
      message: 'You have been logged out of the Admin Dashboard.',
      variant: 'info',
    });
    navigate('/login', { replace: true });
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Open sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-base font-semibold text-slate-900 sm:text-lg">{title}</h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <Badge variant="teal" className="hidden md:inline-flex">
          <ShieldCheck className="h-3.5 w-3.5" />
          {user?.name || 'Administrator'}
        </Badge>
        <Link
          to="/admin/concurrency"
          className="hidden rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 sm:inline-flex"
        >
          Concurrency Control
        </Link>
        <Button
          size="sm"
          variant="outline"
          onClick={handleLogout}
          className="border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Logout</span>
        </Button>
      </div>
    </header>
  );
}
