import { useMemo, useState } from 'react';
import { addDays, isSameDay, startOfDay } from 'date-fns';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { ChevronLeft, ChevronRight, MapPin, Moon, User } from 'lucide-react';
import { useStore } from '../store/useStore';
import { expandAll } from '../lib/time';
import { eventTitle, useFmt } from '../lib/format';
import { useNow } from '../lib/useMediaQuery';
import { professionalById } from '../data/catalog';
import { AreaPill, EmptyState } from './ui';
import type { CalendarClick } from './PlannerCalendar';

/** Vista "Mi día": estilo del horario "A day at ESS" de su web (hora grande + actividad + área). */
export function MyDay({ studentId, onEventClick, title, compact }: { studentId: string; onEventClick: (c: CalendarClick) => void; title?: string; compact?: boolean }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const now = useNow();
  const events = useStore((s) => s.events);
  const areas = useStore((s) => s.areas);
  const [day, setDay] = useState(() => startOfDay(new Date()));

  const items = useMemo(
    () => expandAll(events, day, addDays(day, 1), studentId).filter((i) => areas[i.event.area] && i.event.status !== 'cancelled'),
    [events, day, studentId, areas],
  );
  const isToday = isSameDay(day, now);
  const nextIdx = isToday ? items.findIndex((i) => i.end > now) : -1;
  const anyFiltered = !areas.sport || !areas.education || !areas.residence;

  return (
    <section aria-labelledby="myday-title" className="on-dark overflow-hidden rounded-foto bg-grafito-900 text-marfil">
      <header className="flex items-center justify-between gap-3 border-b border-linea-oscura px-5 py-4 sm:px-6">
        <div>
          <h2 id="myday-title" className="font-titular text-titular-l font-extrabold tracking-titular text-marfil">
            {title ?? t('myDay.title')}
          </h2>
          <p className="font-titular text-[14px] font-semibold text-amarillo">{fmt.relativeDay(day)}</p>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" aria-label={t('myDay.prevDay')} onClick={() => setDay(addDays(day, -1))} className="grid size-10 place-items-center rounded-pastilla hover:bg-linea-oscura">
            <ChevronLeft aria-hidden className="size-5" />
          </button>
          {!isToday && (
            <button type="button" onClick={() => setDay(startOfDay(new Date()))} className="rounded-pastilla border border-linea-oscura px-3 py-1.5 font-titular text-[13px] font-bold hover:border-marfil">
              {t('myDay.today')}
            </button>
          )}
          <button type="button" aria-label={t('myDay.nextDay')} onClick={() => setDay(addDays(day, 1))} className="grid size-10 place-items-center rounded-pastilla hover:bg-linea-oscura">
            <ChevronRight aria-hidden className="size-5" />
          </button>
        </div>
      </header>

      {items.length === 0 ? (
        <EmptyState dark icon={Moon} title={anyFiltered ? t('myDay.emptyFiltered') : t('myDay.empty')} />
      ) : (
        <>
          {isToday && nextIdx === -1 && <p className="px-5 pt-4 font-titular font-bold text-amarillo sm:px-6">{t('myDay.dayOver')}</p>}
          <ol className="relative px-5 py-3 sm:px-6">
            {items.map((i, idx) => {
              const past = isToday && i.end <= now;
              const current = isToday && i.start <= now && now < i.end;
              const isNext = idx === nextIdx && !current;
              const pro = professionalById(i.event.professionalId);
              return (
                <li key={i.key} className={clsx('border-b border-linea-oscura last:border-b-0', past && 'opacity-50')}>
                  <button
                    type="button"
                    onClick={() => onEventClick({ event: i.event, start: i.start, end: i.end, studentId })}
                    className="group grid w-full grid-cols-[auto_1fr] items-start gap-x-4 py-4 text-left sm:gap-x-6"
                  >
                    <span className={clsx('font-titular font-extrabold tabular-nums tracking-display', compact ? 'text-[30px] leading-none sm:text-[34px]' : 'text-hora', current || isNext ? 'text-amarillo' : 'text-marfil')}>
                      {fmt.time(i.start)}
                    </span>
                    <span className="flex min-w-0 flex-col gap-1.5 pt-0.5">
                      <span className="flex flex-wrap items-center gap-2">
                        <AreaPill area={i.event.area} size="sm" solid />
                        {current && <span className="rounded-pastilla bg-coral-600 px-2 py-0.5 font-titular text-[10.5px] font-bold uppercase tracking-etiqueta text-marfil">{t('myDay.now')}</span>}
                        {isNext && <span className="rounded-pastilla border border-amarillo px-2 py-0.5 font-titular text-[10.5px] font-bold uppercase tracking-etiqueta text-amarillo">{t('myDay.next')}</span>}
                        {past && <span className="font-titular text-[10.5px] font-bold uppercase tracking-etiqueta text-marfil/70">{t('myDay.done')}</span>}
                      </span>
                      <span className="font-titular text-titular-s font-bold leading-titular text-marfil group-hover:underline group-hover:decoration-amarillo group-hover:underline-offset-4">
                        {eventTitle(t, i.event)}
                      </span>
                      <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-[14px] text-marfil/80">
                        <span>{fmt.range(i.start, i.end)}</span>
                        {i.event.locationId && (
                          <span className="inline-flex items-center gap-1"><MapPin aria-hidden className="size-3.5" />{t(`locations.${i.event.locationId}`)}</span>
                        )}
                        {pro && <span className="inline-flex items-center gap-1"><User aria-hidden className="size-3.5" />{pro.name}</span>}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
}
