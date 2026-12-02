import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { addDays, differenceInMinutes, endOfMonth, endOfWeek, isSameDay, isSameMonth, isWeekend, parseISO, startOfDay, startOfMonth } from 'date-fns';
import { CalendarClock, FileText, MapPin, Stethoscope, Trophy, type LucideIcon } from 'lucide-react';
import type { Instance } from '../lib/time';
import { weekStart, ymd } from '../lib/time';
import { SERVICE_KINDS } from '../data/catalog';
import { eventTitle, useFmt } from '../lib/format';
import { fmtHours } from '../lib/stats';
import type { Area, ChangeRequest } from '../types';
import { AREAS, AREA_ICON } from './ui';

type Mark = 'match' | 'exam' | 'appointment' | 'outing';

const MARKS: { key: Mark; icon: LucideIcon; className: string }[] = [
  { key: 'match', icon: Trophy, className: 'bg-area-sport-solid text-area-sport-onSolid' },
  { key: 'exam', icon: FileText, className: 'bg-area-education-solid text-area-education-onSolid' },
  { key: 'appointment', icon: Stethoscope, className: 'bg-marfil-200 text-grafito-900 ring-1 ring-linea' },
  { key: 'outing', icon: MapPin, className: 'bg-area-residence-solid text-area-residence-onSolid' },
];

const markOf = (i: Instance): Mark | null => {
  const k = i.event.kind;
  if (k === 'match') return 'match';
  if (k === 'exam') return 'exam';
  if (SERVICE_KINDS.includes(k)) return 'appointment';
  if (k === 'outing' || k === 'activity') return 'outing';
  return null;
};

const BAR = { sport: 'bg-area-sport-solid', education: 'bg-area-education-solid', residence: 'bg-area-residence-solid' } as const;
/** Horas que llenan la barra de un día */
const FULL_DAY = 14;

interface DayInfo {
  day: Date;
  hours: Record<Area, number>;
  marks: Record<Mark, Instance[]>;
  pending: number;
}

/** Vista de mes propia: carga de cada día por áreas y lo importante, de un vistazo. */
export function MonthOverview({
  monthStart, instances, changeRequests, studentId, onPickDay,
}: {
  monthStart: Date;
  instances: Instance[];
  changeRequests: ChangeRequest[];
  studentId: string;
  onPickDay: (d: Date) => void;
}) {
  const { t, i18n } = useTranslation();
  const fmt = useFmt();
  const today = startOfDay(new Date());

  const days: DayInfo[] = useMemo(() => {
    const first = weekStart(startOfMonth(monthStart));
    const last = endOfWeek(endOfMonth(monthStart), { weekStartsOn: 1 });
    const out: DayInfo[] = [];
    for (let d = first; d <= last; d = addDays(d, 1)) {
      const hours: Record<Area, number> = { sport: 0, education: 0, residence: 0 };
      const marks: Record<Mark, Instance[]> = { match: [], exam: [], appointment: [], outing: [] };
      for (const i of instances) {
        if (!isSameDay(i.start, d) || i.event.status === 'cancelled' || i.event.kind === 'curfew') continue;
        hours[i.event.area] += differenceInMinutes(i.end, i.start) / 60;
        const m = markOf(i);
        if (m) marks[m].push(i);
      }
      const pending = changeRequests.filter((c) => c.status === 'pending' && c.studentId === studentId && isSameDay(parseISO(c.instanceStart), d)).length;
      out.push({ day: d, hours, marks, pending });
    }
    return out;
  }, [monthStart, instances, changeRequests, studentId]);

  const inMonth = days.filter((d) => isSameMonth(d.day, monthStart));
  const totals = AREAS.reduce((acc, a) => ({ ...acc, [a]: inMonth.reduce((s, d) => s + d.hours[a], 0) }), {} as Record<Area, number>);
  const counts = MARKS.reduce((acc, m) => ({ ...acc, [m.key]: inMonth.reduce((s, d) => s + d.marks[m.key].length, 0) }), {} as Record<Mark, number>);
  const h = (n: number) => fmtHours(Math.round(n * 2) / 2, i18n.language);
  const weekdays = Array.from({ length: 7 }, (_, i) => fmt.weekdayShort(addDays(weekStart(today), i)));

  return (
    <div className="flex flex-col gap-4">
      {/* Resumen del mes */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 2xl:grid-cols-7">
        {AREAS.map((a) => {
          const Icon = AREA_ICON[a];
          return (
            <div key={a} className="flex items-center gap-3 rounded-panel border border-linea bg-blanco px-3 py-2.5">
              <span className={clsx('grid size-9 shrink-0 place-items-center rounded-boton', BAR[a], a === 'residence' ? 'text-grafito-900' : 'text-marfil')}>
                <Icon aria-hidden className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block font-titular text-[20px] font-extrabold leading-none tracking-display text-grafito-900">{t('student.hours', { value: h(totals[a]) })}</span>
                <span className="block truncate text-micro text-grafito-500">{t(`areas.${a}`)}</span>
              </span>
            </div>
          );
        })}
        {MARKS.map((m) => (
          <div key={m.key} className="flex items-center gap-3 rounded-panel border border-linea bg-blanco px-3 py-2.5">
            <span className={clsx('grid size-9 shrink-0 place-items-center rounded-boton', m.className)}>
              <m.icon aria-hidden className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block font-titular text-[20px] font-extrabold leading-none tracking-display text-grafito-900">{counts[m.key]}</span>
              <span className="block truncate text-micro text-grafito-500">{t(`month.${m.key}`, { count: counts[m.key] })}</span>
            </span>
          </div>
        ))}
      </div>

      {/* Cuadrícula */}
      <div className="overflow-hidden rounded-panel border border-linea bg-linea">
        <div className="grid grid-cols-7 gap-px">
          {weekdays.map((w, i) => (
            <div key={w} className={clsx('bg-marfil py-2 text-center font-titular text-[12px] font-bold uppercase tracking-etiqueta text-grafito-500', i >= 5 && 'bg-marfil-200')}>{w}</div>
          ))}
          {days.map((d) => {
            const other = !isSameMonth(d.day, monthStart);
            const isToday = isSameDay(d.day, today);
            const past = d.day < today;
            const total = d.hours.sport + d.hours.education + d.hours.residence;
            const top = d.marks.match[0] ?? d.marks.exam[0] ?? d.marks.outing[0] ?? d.marks.appointment[0];
            const label = [
              fmt.dayLong(d.day),
              ...AREAS.filter((a) => d.hours[a]).map((a) => `${t(`areas.${a}`)} ${h(d.hours[a])} h`),
              ...MARKS.filter((m) => d.marks[m.key].length).map((m) => d.marks[m.key].map((i) => eventTitle(t, i.event)).join(', ')),
            ].join('. ');
            return (
              <button
                key={ymd(d.day)}
                type="button"
                onClick={() => onPickDay(d.day)}
                aria-label={label}
                className={clsx(
                  'group relative flex min-h-[86px] flex-col gap-1.5 p-1.5 text-left transition-colors hover:bg-marfil-200 sm:min-h-[116px] sm:p-2',
                  isWeekend(d.day) ? 'bg-marfil-200/60' : 'bg-marfil',
                  other && 'opacity-40',
                  past && !other && 'opacity-70',
                )}
              >
                <span className="flex items-center justify-between gap-1">
                  <span
                    className={clsx(
                      'grid size-7 place-items-center rounded-pastilla font-titular text-[14px] font-extrabold',
                      isToday ? 'bg-coral-600 text-marfil' : 'text-grafito-900',
                    )}
                  >
                    {fmt.dayNum(d.day)}
                  </span>
                  {total > 0 && <span className="hidden font-titular text-[11px] font-bold text-grafito-500 sm:inline">{t('student.hours', { value: h(total) })}</span>}
                </span>

                {/* Carga del día por áreas */}
                <span aria-hidden className="flex h-2 w-full overflow-hidden rounded-pastilla bg-linea-suave">
                  {AREAS.map((a) => (
                    <span key={a} className={BAR[a]} style={{ width: `${Math.min(100, (d.hours[a] / FULL_DAY) * 100)}%` }} />
                  ))}
                </span>

                {/* Lo importante */}
                <span className="flex flex-wrap gap-1">
                  {MARKS.filter((m) => d.marks[m.key].length).map((m) => (
                    <span key={m.key} aria-hidden className={clsx('inline-flex h-5 items-center gap-0.5 rounded-pastilla px-1', m.className)}>
                      <m.icon className="size-3" strokeWidth={2.4} />
                      {d.marks[m.key].length > 1 && <span className="text-[10px] font-bold">{d.marks[m.key].length}</span>}
                    </span>
                  ))}
                  {d.pending > 0 && (
                    <span aria-hidden className="inline-flex h-5 items-center rounded-pastilla border border-dashed border-grafito-500 px-1 text-grafito-900">
                      <CalendarClock className="size-3" strokeWidth={2.4} />
                    </span>
                  )}
                </span>
                {top && <span className="mt-auto hidden truncate text-[11.5px] font-semibold leading-tight text-grafito-900 md:block">{eventTitle(t, top.event)}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Leyenda */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-micro text-grafito-500">
        {MARKS.map((m) => (
          <span key={m.key} className="inline-flex items-center gap-1.5">
            <span className={clsx('inline-flex h-5 items-center rounded-pastilla px-1', m.className)}><m.icon aria-hidden className="size-3" /></span>
            {t(`month.legend.${m.key}`)}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-flex h-5 items-center rounded-pastilla border border-dashed border-grafito-500 px-1 text-grafito-900"><CalendarClock aria-hidden className="size-3" /></span>
          {t('month.legend.pending')}
        </span>
        <span>{t('month.legend.bar', { hours: FULL_DAY })}</span>
      </div>
    </div>
  );
}
