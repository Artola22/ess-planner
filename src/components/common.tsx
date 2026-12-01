import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import type { Student } from '../types';
import type { CalendarClick } from './PlannerCalendar';
import type { AppointmentRequest } from '../types';

// El calendario se carga aparte (es la parte más pesada): mientras tanto se ve un esqueleto.
const PlannerCalendarLazy = lazy(() => import('./PlannerCalendar'));

export function CalendarSkeleton() {
  const { t } = useTranslation();
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-4">
      <span className="sr-only">{t('app.loading')}</span>
      <div className="flex items-center justify-between">
        <div className="h-9 w-56 animate-pulse rounded-boton bg-marfil-200" />
        <div className="h-9 w-64 animate-pulse rounded-boton bg-marfil-200" />
      </div>
      <div className="h-8 w-80 animate-pulse rounded-pastilla bg-marfil-200" />
      <div className="grid h-[560px] grid-cols-7 gap-px overflow-hidden rounded-panel border border-linea bg-linea">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="flex flex-col gap-3 bg-marfil p-2">
            <div className="h-4 w-3/4 animate-pulse rounded bg-marfil-200" />
            <div className="h-20 animate-pulse rounded-[6px] bg-area-residence-soft" style={{ marginTop: `${(i % 3) * 18}px` }} />
            <div className="h-28 animate-pulse rounded-[6px] bg-area-sport-soft" />
            <div className="h-24 animate-pulse rounded-[6px] bg-area-education-soft" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Calendar(props: { studentId: string; onEventClick: (c: CalendarClick) => void; onRequestClick?: (r: AppointmentRequest) => void; focusDate?: Date | null; showRequests?: boolean }) {
  return (
    <Suspense fallback={<CalendarSkeleton />}>
      <PlannerCalendarLazy key={props.studentId} {...props} />
    </Suspense>
  );
}

export function Avatar({ student, size = 'md', className }: { student: Student; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  return (
    <span className={clsx('relative inline-grid shrink-0 place-items-center rounded-pastilla bg-grafito-900 font-titular font-extrabold text-marfil', { sm: 'size-9 text-[13px]', md: 'size-11 text-[15px]', lg: 'size-14 text-[18px]' }[size], className)}>
      {student.firstName[0]}
      {student.lastName[0]}
      <span aria-hidden className="absolute -bottom-1 -right-1 text-[15px] leading-none">{student.flag}</span>
    </span>
  );
}
