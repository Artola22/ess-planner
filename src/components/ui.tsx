import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import { GraduationCap, Home, Trophy, type LucideIcon } from 'lucide-react';
import type { Area, AppointmentStatus, RequestStatus } from '../types';

export const AREA_ICON: Record<Area, LucideIcon> = { sport: Trophy, education: GraduationCap, residence: Home };
export const AREAS: Area[] = ['sport', 'education', 'residence'];

type Variant = 'primary' | 'dark' | 'outline' | 'outlineLight' | 'ghost' | 'light';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary: 'bg-coral-600 text-marfil border-coral-600 hover:bg-coral-700 hover:border-coral-700',
  dark: 'bg-grafito-900 text-marfil border-grafito-900 hover:bg-grafito-950 hover:border-grafito-950',
  outline: 'bg-transparent text-grafito-900 border-grafito-900/80 hover:bg-grafito-900 hover:text-marfil',
  outlineLight: 'bg-transparent text-marfil border-marfil/50 hover:border-marfil',
  ghost: 'bg-transparent text-grafito-900 border-transparent hover:bg-marfil-200',
  light: 'bg-marfil text-grafito-900 border-marfil hover:bg-marfil-200 hover:border-marfil-200',
};
const sizes: Record<Size, string> = {
  sm: 'text-[14px] px-3.5 py-2 gap-1.5',
  md: 'text-boton px-5 py-[11px] gap-2',
  lg: 'text-boton px-7 py-[15px] gap-2.5',
};

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; icon?: LucideIcon }>(
  ({ variant = 'primary', size = 'md', icon: Icon, className, children, type = 'button', ...rest }, ref) => (
    <button
      ref={ref}
      type={type}
      className={clsx(
        'inline-flex items-center justify-center whitespace-nowrap rounded-boton border-2 font-titular font-bold transition-[background-color,border-color,color,opacity] duration-200 ease-salida disabled:cursor-not-allowed disabled:opacity-45',
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {Icon && <Icon aria-hidden className={size === 'sm' ? 'size-4' : 'size-[18px]'} strokeWidth={2.2} />}
      {children}
    </button>
  ),
);
Button.displayName = 'Button';

export const IconButton = ({ label, icon: Icon, className, dark, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; icon: LucideIcon; dark?: boolean }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    className={clsx(
      'inline-grid size-10 shrink-0 place-items-center rounded-pastilla transition-colors duration-150',
      dark ? 'text-marfil hover:bg-linea-oscura' : 'text-grafito-900 hover:bg-marfil-200',
      className,
    )}
    {...rest}
  >
    <Icon aria-hidden className="size-5" strokeWidth={2} />
  </button>
);

export const Rotulo = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={clsx('font-titular text-rotulo font-bold uppercase tracking-rotulo', className)}>{children}</p>
);

export function AreaPill({ area, size = 'md', solid }: { area: Area; size?: 'sm' | 'md'; solid?: boolean }) {
  const { t } = useTranslation();
  const Icon = AREA_ICON[area];
  return (
    <span
      className={clsx(
        'inline-flex shrink-0 items-center gap-1 rounded-pastilla font-titular font-bold uppercase tracking-etiqueta',
        size === 'sm' ? 'px-2 py-0.5 text-[10.5px]' : 'px-2.5 py-1 text-micro',
        solid
          ? { sport: 'bg-area-sport-solid text-area-sport-onSolid', education: 'bg-area-education-solid text-area-education-onSolid', residence: 'bg-area-residence-solid text-area-residence-onSolid' }[area]
          : { sport: 'bg-area-sport-soft text-area-sport-onSoft', education: 'bg-area-education-soft text-area-education-onSoft', residence: 'bg-area-residence-soft text-area-residence-onSoft' }[area],
      )}
    >
      <Icon aria-hidden className={size === 'sm' ? 'size-3' : 'size-3.5'} strokeWidth={2.4} />
      {t(`areas.${area}`)}
    </span>
  );
}

const statusClass: Record<RequestStatus | AppointmentStatus, string> = {
  pending: 'bg-status-pending-bg text-status-pending-fg',
  approved: 'bg-status-approved-bg text-status-approved-fg',
  confirmed: 'bg-status-approved-bg text-status-approved-fg',
  rejected: 'bg-status-rejected-bg text-status-rejected-fg',
  choosing: 'bg-status-counter-bg text-status-counter-fg',
  chosen: 'bg-status-pending-bg text-status-pending-fg',
  withdrawn: 'bg-status-cancelled-bg text-status-cancelled-fg',
  cancelRequested: 'bg-status-pending-bg text-status-pending-fg',
  cancelled: 'bg-status-cancelled-bg text-status-cancelled-fg',
};

export function StatusBadge({ status }: { status: RequestStatus | AppointmentStatus }) {
  const { t } = useTranslation();
  return (
    <span className={clsx('inline-flex items-center gap-1.5 rounded-pastilla px-2.5 py-1 font-titular text-micro font-bold', statusClass[status])}>
      <span aria-hidden className="size-1.5 rounded-pastilla bg-current" />
      {t(`status.${status}`)}
    </span>
  );
}

export const Card = ({ children, className, as: As = 'section' }: { children: ReactNode; className?: string; as?: 'section' | 'div' | 'article' | 'li' }) => (
  <As className={clsx('rounded-panel border border-linea bg-marfil', className)}>{children}</As>
);

export function SectionTitle({ title, sub, action, id }: { title: ReactNode; sub?: ReactNode; action?: ReactNode; id?: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 id={id} className="font-titular text-titular-l font-extrabold tracking-titular text-grafito-900">{title}</h2>
        {sub && <p className="mt-1 text-grafito-500">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, hint, action, dark }: { icon: LucideIcon; title: string; hint?: string; action?: ReactNode; dark?: boolean }) {
  return (
    <div className={clsx('flex flex-col items-center justify-center gap-3 px-6 py-10 text-center', dark ? 'text-marfil' : 'text-grafito-900')}>
      <span className={clsx('grid size-14 place-items-center rounded-pastilla', dark ? 'bg-linea-oscura text-amarillo' : 'bg-marfil-200 text-coral-600')}>
        <Icon aria-hidden className="size-6" strokeWidth={2} />
      </span>
      <p className="font-titular text-titular-s font-bold tracking-ajustado">{title}</p>
      {hint && <p className={clsx('max-w-sm', dark ? 'text-marfil/80' : 'text-grafito-500')}>{hint}</p>}
      {action}
    </div>
  );
}

export function Field({ label, hint, children, htmlFor, optional }: { label: string; hint?: string; children: ReactNode; htmlFor?: string; optional?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="font-titular text-[14px] font-bold text-grafito-900">
        {label} {optional && <span className="font-cuerpo font-normal text-grafito-500">({t('app.optional')})</span>}
      </label>
      {children}
      {hint && <p className="text-micro text-grafito-500">{hint}</p>}
    </div>
  );
}

export const inputClass =
  'w-full rounded-campo border border-trazo bg-blanco px-3 py-2.5 text-base text-grafito-900 placeholder:text-grafito-500 focus:border-grafito-900 disabled:opacity-60';

export function Segmented<T extends string>({ options, value, onChange, label, dark }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string; dark?: boolean }) {
  return (
    <div role="group" aria-label={label} className={clsx('inline-flex rounded-boton border p-1', dark ? 'border-linea-oscura' : 'border-linea bg-marfil')}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={clsx(
            'rounded-[6px] px-3 py-1.5 font-titular text-[13.5px] font-bold transition-colors duration-150',
            value === o.value ? 'bg-grafito-900 text-marfil' : dark ? 'text-marfil/80 hover:text-marfil' : 'text-grafito hover:bg-marfil-200 hover:text-grafito-900',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Pestañas accesibles (solo móvil/tableta cuando se usan con lg:hidden). */
export function Tabs<T extends string>({ tabs, value, onChange, label, className }: { tabs: { value: T; label: string; badge?: number }[]; value: T; onChange: (v: T) => void; label: string; className?: string }) {
  return (
    <div role="tablist" aria-label={label} className={clsx('flex gap-1 overflow-x-auto border-b border-linea', className)}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          role="tab"
          id={`tab-${tab.value}`}
          aria-selected={value === tab.value}
          aria-controls={`panel-${tab.value}`}
          onClick={() => onChange(tab.value)}
          className={clsx(
            '-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-[3px] px-3 pb-3 pt-2 font-titular text-[15px] font-bold transition-colors',
            value === tab.value ? 'border-coral-600 text-grafito-900' : 'border-transparent text-grafito-500 hover:text-grafito-900',
          )}
        >
          {tab.label}
          {!!tab.badge && <span className="grid min-w-5 place-items-center rounded-pastilla bg-coral-600 px-1.5 text-[11px] leading-5 text-marfil">{tab.badge}</span>}
        </button>
      ))}
    </div>
  );
}

/** Navegación entre secciones de un perfil (pastillas). En móvil se desplaza en horizontal. */
export function PillNav<T extends string>({ items, value, onChange, label }: { items: { value: T; label: string; icon?: LucideIcon; badge?: number }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <nav aria-label={label} className="scrollbar-none -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-2">
        {items.map((it) => {
          const on = it.value === value;
          return (
            <li key={it.value}>
              <button
                type="button"
                aria-current={on ? 'page' : undefined}
                onClick={() => onChange(it.value)}
                className={clsx(
                  'inline-flex items-center gap-2 whitespace-nowrap rounded-pastilla border-2 px-4 py-2 font-titular text-[14px] font-bold transition-colors',
                  on ? 'border-grafito-900 bg-grafito-900 text-marfil' : 'border-linea bg-blanco text-grafito-900 hover:border-grafito-500',
                )}
              >
                {it.icon && <it.icon aria-hidden className="size-4" />}
                {it.label}
                {!!it.badge && <span className={clsx('grid min-w-5 place-items-center rounded-pastilla px-1.5 text-[11px] leading-5', on ? 'bg-amarillo text-grafito-900' : 'bg-coral-600 text-marfil')}>{it.badge}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
