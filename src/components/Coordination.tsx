import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { addDays, isSameDay, parseISO, startOfDay } from 'date-fns';
import { Check, Star } from 'lucide-react';
import { useStore } from '../store/useStore';
import { SERVICE_DURATION } from '../data/catalog';
import { blocks, expandAll, freeSlots, freeWindows, isSlotStillFree, proFreeWindows, type Instance } from '../lib/time';
import { eventTitle, useFmt } from '../lib/format';
import type { AppointmentRequest, Professional, Slot } from '../types';

const T0 = 7 * 60; // 07:00
const SPAN = 16 * 60; // hasta las 23:00
const pct = (d: Date) => Math.max(0, Math.min(100, ((d.getHours() * 60 + d.getMinutes() - T0) / SPAN) * 100));
const BLOCK = { sport: 'bg-area-sport-solid', education: 'bg-area-education-solid', residence: 'bg-area-residence-solid' } as const;
export const sameSlot = (a: Slot, b: Slot) => a.start === b.start && a.end === b.end;

/**
 * Un día en dos barras: arriba el horario del alumno (eventos por área y huecos libres),
 * abajo los tramos en que el profesional está disponible. Las horas elegidas se marcan encima.
 */
export function DayTimeline({ instances, windows = [], proFree, selected = [], proName }: { instances: Instance[]; windows?: Slot[]; proFree?: Slot[]; selected?: Slot[]; proName?: string }) {
  const { t } = useTranslation();
  const seg = (s: Slot) => ({ left: `${pct(parseISO(s.start))}%`, width: `${pct(parseISO(s.end)) - pct(parseISO(s.start))}%` });
  return (
    <div aria-hidden className="relative">
      <div className="relative h-7 overflow-hidden rounded-[6px] bg-linea-suave">
        {windows.map((w) => <span key={w.start} className="absolute inset-y-0 border-2 border-dashed border-trazo bg-blanco" style={seg(w)} />)}
        {instances.map((i) => (
          <span
            key={i.key}
            title={eventTitle(t, i.event)}
            className={clsx('absolute inset-y-1 rounded-[3px]', BLOCK[i.event.area])}
            style={{ left: `${pct(i.start)}%`, width: `${Math.max(0.6, pct(i.end) - pct(i.start))}%` }}
          />
        ))}
        {selected.map((s) => <span key={s.start} className="absolute inset-y-0 rounded-[3px] bg-coral-600/25 ring-2 ring-inset ring-coral-600" style={seg(s)} />)}
      </div>
      {proFree && (
        <div className="relative mt-1 h-2.5 overflow-hidden rounded-pastilla bg-linea-suave" title={proName}>
          {proFree.map((w) => <span key={w.start} className="absolute inset-y-0 rounded-pastilla bg-grafito-500" style={seg(w)} />)}
        </div>
      )}
      <div className="relative mt-0.5 h-3.5 font-titular text-[10px] font-semibold text-grafito-500">
        {[8, 12, 16, 20].map((h) => (
          <span key={h} className="absolute -translate-x-1/2" style={{ left: `${((h * 60 - T0) / SPAN) * 100}%` }}>{String(h).padStart(2, '0')}:00</span>
        ))}
      </div>
    </div>
  );
}

/**
 * El tutor ve el horario del alumno y la disponibilidad del profesional en los próximos días,
 * y elige qué horas (libres para los dos) le ofrece al alumno.
 */
export function BothFreePicker({ request, pro, selected, onChange, days = 10 }: { request: AppointmentRequest; pro: Professional; selected: Slot[]; onChange: (s: Slot[]) => void; days?: number }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const events = useStore((s) => s.events);
  const requests = useStore((s) => s.requests);
  const minutes = SERVICE_DURATION[request.service];
  const now = useMemo(() => new Date(), []);
  // Horas ya ofrecidas o elegidas en otras solicitudes de este profesional
  const held = useMemo(
    () =>
      requests
        .filter((r) => r.id !== request.id && r.professionalId === pro.id && (r.status === 'chosen' || r.status === 'choosing'))
        .flatMap((r) => (r.status === 'chosen' && r.chosenSlot ? [r.chosenSlot] : r.options ?? [])),
    [requests, request.id, pro.id],
  );
  const rows = useMemo(() => {
    const out: { day: Date; instances: Instance[]; windows: Slot[]; proFree: Slot[]; slots: Slot[] }[] = [];
    for (let i = 0; i < days; i++) {
      const day = addDays(startOfDay(now), i);
      out.push({
        day,
        instances: expandAll(events.filter(blocks), day, addDays(day, 1), request.studentId),
        windows: freeWindows(events, request.studentId, day, now, minutes),
        proFree: proFreeWindows(events, pro, day),
        slots: freeSlots({ events, studentId: request.studentId, professional: pro, durationMin: minutes, day, now, heldSlots: held }),
      });
    }
    return out;
  }, [events, request.studentId, pro, now, minutes, days, held]);

  const isOn = (s: Slot) => selected.some((x) => sameSlot(x, s));
  const toggle = (s: Slot) => onChange(isOn(s) ? selected.filter((x) => !sameSlot(x, s)) : [...selected, s].sort((a, b) => a.start.localeCompare(b.start)));
  const proposed = (s: Slot) => request.slots.some((x) => sameSlot(x, s));

  return (
    <div className="flex flex-col">
      {rows.map((r) => (
        <div key={r.day.toISOString()} className="grid grid-cols-[64px_1fr] items-start gap-3 border-b border-linea-suave py-2.5 last:border-0 sm:grid-cols-[88px_1fr]">
          <div className="pt-1">
            <p className="font-titular text-[13.5px] font-extrabold leading-tight text-grafito-900">{fmt.weekdayShort(r.day)} {fmt.dayNum(r.day)}</p>
            {isSameDay(r.day, now) && <p className="text-[11px] text-grafito-500">{t('myDay.today')}</p>}
          </div>
          <div className="min-w-0">
            <DayTimeline instances={r.instances} windows={r.windows} proFree={r.proFree} selected={selected.filter((s) => isSameDay(parseISO(s.start), r.day))} proName={pro.name} />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {r.slots.length === 0 ? (
                <span className="text-micro text-grafito-500">{t('coordFlow.noBothFree')}</span>
              ) : (
                r.slots.map((s) => {
                  const on = isOn(s);
                  return (
                    <button
                      key={s.start}
                      type="button"
                      aria-pressed={on}
                      aria-label={`${fmt.dayLong(parseISO(s.start))} ${fmt.range(parseISO(s.start), parseISO(s.end))}${proposed(s) ? ` · ${t('coordFlow.studentProposed')}` : ''}`}
                      onClick={() => toggle(s)}
                      className={clsx(
                        'inline-flex items-center gap-1 rounded-boton border-2 px-2.5 py-1 font-titular text-[13px] font-bold transition-colors',
                        on ? 'border-coral-600 bg-coral-600 text-marfil' : 'border-linea bg-blanco text-grafito-900 hover:border-grafito-500',
                      )}
                    >
                      {on && <Check aria-hidden className="size-3.5" strokeWidth={3} />}
                      {fmt.time(parseISO(s.start))}
                      {proposed(s) && <Star aria-hidden className="size-3.5 fill-amarillo text-amarillo-600" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Lista de horas con su comprobación (¿sigue libre para alumno y profesional?) y selección. */
export function SlotChoiceList({ request, pro, slots, selected, onToggle, single }: { request: AppointmentRequest; pro: Professional; slots: Slot[]; selected: Slot[]; onToggle: (s: Slot) => void; single?: boolean }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const events = useStore((s) => s.events);
  return (
    <ul role={single ? 'radiogroup' : undefined} className="flex flex-col gap-2">
      {slots.map((s) => {
        const free = isSlotStillFree(events, request, s, pro);
        const on = selected.some((x) => sameSlot(x, s));
        return (
          <li key={s.start}>
            <button
              type="button"
              role={single ? 'radio' : undefined}
              aria-checked={single ? on : undefined}
              aria-pressed={single ? undefined : on}
              disabled={!free}
              onClick={() => onToggle(s)}
              className={clsx(
                'flex w-full items-center gap-3 rounded-boton border-2 px-3 py-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                on ? 'border-coral-600 bg-area-sport-soft' : 'border-linea bg-blanco hover:border-grafito-500',
              )}
            >
              <span className={clsx('grid size-5 shrink-0 place-items-center border-2', single ? 'rounded-pastilla' : 'rounded-[4px]', on ? 'border-coral-600 bg-coral-600 text-marfil' : 'border-trazo bg-blanco')}>
                {on && <Check aria-hidden className="size-3" strokeWidth={3.5} />}
              </span>
              <span className="flex-1 font-titular text-[14.5px] font-bold text-grafito-900">
                {fmt.dayLong(parseISO(s.start))} · {fmt.range(parseISO(s.start), parseISO(s.end))}
              </span>
              {!free && <span className="text-micro font-semibold text-status-rejected-fg">{t('tutor.slotBusy')}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
