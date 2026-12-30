import { ShieldCheck, ShoppingBag, ArrowLeftRight } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthDemo } from '../../context/AuthDemoContext';

/**
 * Top utility bar for switching between the Customer Storefront and Admin Panel.
 */
export function DemoRoleBanner() {
  const { role, switchRole } = useAuthDemo();
  const navigate = useNavigate();
  const location = useLocation();
  const inAdmin = location.pathname.startsWith('/admin');

  const handleSwitch = (targetRole) => {
    switchRole(targetRole);
    if (targetRole === 'admin' && !inAdmin) {
      navigate('/admin');
    } else if (targetRole === 'customer' && inAdmin) {
      navigate('/');
    }
  };

  return (
    <div className="border-b border-slate-800 bg-slate-900 px-4 py-1.5 text-xs text-slate-300">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded bg-teal-500/20 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-teal-300">
            STOCKWISE
          </span>
          <span className="hidden sm:inline text-slate-400">
            Smart E-Commerce Inventory &amp; Order System · Sector I-8, Islamabad
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="mr-1 text-slate-400">Workspace:</span>
          <button
            type="button"
            onClick={() => handleSwitch('customer')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition ${
              !inAdmin && role === 'customer'
                ? 'bg-teal-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Storefront
          </button>
          <button
            type="button"
            onClick={() => handleSwitch('admin')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition ${
              inAdmin || role === 'admin'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Panel
          </button>
          <ArrowLeftRight className="ml-1 hidden h-3.5 w-3.5 text-slate-500 md:block" />
        </div>
      </div>
    </div>
  );
}
