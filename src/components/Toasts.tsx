import { CheckCircle2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useToasts } from '../store/useStore';

export function Toasts() {
  const { toasts, dismiss } = useToasts();
  const { t } = useTranslation();
  return (
    <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4">
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-panel bg-grafito-900 px-4 py-3 text-marfil shadow-flotante animate-rise">
          <CheckCircle2 aria-hidden className="size-5 shrink-0 text-amarillo" />
          <p className="flex-1 text-[15px]">{toast.message}</p>
          <button type="button" onClick={() => dismiss(toast.id)} aria-label={t('app.close')} className="grid size-8 place-items-center rounded-pastilla hover:bg-linea-oscura">
            <X aria-hidden className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
