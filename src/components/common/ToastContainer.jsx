import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useStore();

  if (!toasts.length) return null;

  const iconMap = {
    success: { icon: CheckCircle2, style: 'border-emerald-200 bg-white text-emerald-700' },
    warning: { icon: AlertTriangle, style: 'border-amber-200 bg-white text-amber-700' },
    error: { icon: AlertCircle, style: 'border-rose-200 bg-white text-rose-700' },
    info: { icon: Info, style: 'border-sky-200 bg-white text-sky-700' },
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0">
      {toasts.map((toast) => {
        const cfg = iconMap[toast.variant] || iconMap.info;
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-lg transition-all ${cfg.style}`}
          >
            <Icon className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="flex-1 text-slate-800">
              {toast.title && <p className="text-sm font-semibold">{toast.title}</p>}
              {toast.message && <p className="text-xs text-slate-600">{toast.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
