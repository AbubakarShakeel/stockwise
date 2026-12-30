import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';

export function Alert({ variant = 'info', title, children, className = '' }) {
  const styles = {
    info: {
      box: 'border-sky-200 bg-sky-50 text-sky-900',
      icon: Info,
      iconColor: 'text-sky-600',
    },
    success: {
      box: 'border-emerald-200 bg-emerald-50 text-emerald-900',
      icon: CheckCircle2,
      iconColor: 'text-emerald-600',
    },
    warning: {
      box: 'border-amber-200 bg-amber-50 text-amber-900',
      icon: AlertTriangle,
      iconColor: 'text-amber-600',
    },
    error: {
      box: 'border-rose-200 bg-rose-50 text-rose-900',
      icon: AlertCircle,
      iconColor: 'text-rose-600',
    },
  };

  const config = styles[variant] || styles.info;
  const Icon = config.icon;

  return (
    <div className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${config.box} ${className}`}>
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${config.iconColor}`} />
      <div className="flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? 'mt-0.5 text-xs leading-relaxed opacity-90' : 'text-xs leading-relaxed'}>
          {children}
        </div>
      </div>
    </div>
  );
}
