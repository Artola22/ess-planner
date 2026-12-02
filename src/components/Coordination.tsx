import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { addDays, isSameDay, parseISO, startOfDay } from 'date-fns';
import { Check, Star } from 'lucide-react';
import { useStore } from '../store/useStore';
import { SERVICE_DURATION } from '../data/catalog';
import { blocks, expandAll, freeWindows, isSlotStillFree, proSlotsInWindow, type Instance } from '../lib/time';
import { eventTitle, useFmt } from '../lib/format';
import type { AppointmentRequest, Professional, Slot } from '../types';

const T0 = 7 * 60; // 07:00
const SPAN = 16 * 60; // hasta las 23:00
const pct = (d: Date) => Math.max(0, Math.min(100, ((d.getHours() * 60 + d.getMinutes() - T0) / SPAN) * 100));
const BLOCK = { sport: 'bg-area-sport-solid', education: 'bg-area-education-solid', residence: 'bg-area-residence-solid' } as const;
export const sameSlot = (a: Slot, b: Slot) => a.start === b.start && a.end === b.end;

/** Horario de un día en una barra: eventos del alumno por área y franjas libres marcadas. */
export function DayTimeline({ instances, windows = [], selected = [], options = [] }: { instances: Instance[]; windows?: Slot[]; selected?: Slot[]; options?: Slot[] }) {
  const { t } = useTranslation();
  return (
    <div aria-hidden className="relative">
      <div className="relative h-8 overflow-hidden rounded-[6px] bg-linea-suave">
        {windows.map((w) => {
          const s = parseISO(w.start), e = parseISO(w.end);
          const on = selected.some((x) => sameSlot(x, w));
          return (
            <span
              key={w.start}
              className={clsx('absolute inset-y-0 border-2 border-dashed', on ? 'border-coral-600 bg-area-sport-soft' : 'border-trazo bg-blanco')}
              style={{ left: `${pct(s)}%`, width: `${pct(e) - pct(s)}%` }}
            />
          );
        })}
        {instances.map((i) => (
          <span
            key={i.key}
            title={eventTitle(t, i.event)}
            className={clsx('absolute inset-y-1 rounded-[3px]', BLOCK[i.event.area])}
            style={{ left: `${pct(i.start)}%`, width: `${Math.max(0.6, pct(i.end) - pct(i.start))}%` }}
          />
        ))}
        {options.map((o) => {
          const s = parseISO(o.start), e = parseISO(o.end);
          return <span key={o.start} className="absolute inset-y-0 rounded-[3px] bg-grafito-900/85 ring-2 ring-amarillo" style={{ left: `${pct(s)}%`, width: `${pct(e) - pct(s)}%` }} />;
        })}
      </div>
      <div className="relative mt-0.5 h-3.5 font-titular text-[10px] font-semibold text-grafito-500">
        {[8, 12, 16, 20].map((h) => (
          <span key={h} className="absolute -translate-x-1/2" style={{ left: `${((h * 60 - T0) / SPAN) * 100}%` }}>{String(h).padStart(2, '0')}:00</span>
        ))}
      </div>
    </div>
  );
}

/**
 * Paso del tutor: ve el horario completo del alumno en los próximos días
 * y marca qué franjas libres le pasa al profesional.
 */
export function WindowsPicker({ request, selected, onChange, days = 10 }: { request: AppointmentRequest; selected: Slot[]; onChange: (w: Slot[]) => void; days?: number }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const events = useStore((s) => s.events);
  const minutes = SERVICE_DURATION[request.service];
  const now = useMemo(() => new Date(), []);
  const rows = useMemo(() => {
    const out: { day: Date; instances: Instance[]; windows: Slot[] }[] = [];
    for (let i = 0; i < days; i++) {
      const day = addDays(startOfDay(now), i);
      out.push({
        day,
        instances: expandAll(events.filter(blocks), day, addDays(day, 1), request.studentId),
        windows: freeWindows(events, request.studentId, day, now, minutes),
      });
    }
    return out;
  }, [events, request.studentId, now, minutes, days]);

  const isOn = (w: Slot) => selected.some((x) => sameSlot(x, w));
  const toggle = (w: Slot) => onChange(isOn(w) ? selected.filter((x) => !sameSlot(x, w)) : [...selected, w].sort((a, b) => a.start.localeCompare(b.start)));
  const proposedIn = (w: Slot) => request.slots.some((s) => parseISO(s.start) >= parseISO(w.start) && parseISO(s.end) <= parseISO(w.end));

  // Al abrir por primera vez, se marcan las franjas que contienen las horas que propuso el alumno
  useEffect(() => {
    if (selected.length) return;
    const pre = rows.flatMap((r) => r.windows).filter(proposedIn);
    if (pre.length) onChange(pre);
  }, []);

  return (
    <div className="flex flex-col gap-1">
      {rows.map((r) => (
        <div key={r.day.toISOString()} className="grid grid-cols-[64px_1fr] items-start gap-3 border-b border-linea-suave py-2.5 last:border-0 sm:grid-cols-[88px_1fr]">
          <div className="pt-1.5">
            <p className="font-titular text-[13.5px] font-extrabold leading-tight text-grafito-900">{fmt.weekdayShort(r.day)} {fmt.dayNum(r.day)}</p>
            {isSameDay(r.day, now) && <p className="text-[11px] text-grafito-500">{t('myDay.today')}</p>}
          </div>
          <div className="min-w-0">
            <DayTimeline instances={r.instances} windows={r.windows} selected={selected} />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {r.windows.length === 0 ? (
                <span className="text-micro text-grafito-500">{t('coordFlow.noWindows')}</span>
              ) : (
                r.windows.map((w) => {
                  const on = isOn(w);
                  return (
                    <button
                      key={w.start}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(w)}
                      className={clsx(
                        'inline-flex items-center gap-1 rounded-pastilla border-2 px-2.5 py-1 font-titular text-[12.5px] font-bold transition-colors',
                        on ? 'border-coral-600 bg-coral-600 text-marfil' : 'border-linea bg-blanco text-grafito-900 hover:border-grafito-500',
                      )}
                    >
                      {on && <Check aria-hidden className="size-3.5" strokeWidth={3} />}
                      {fmt.range(parseISO(w.start), parseISO(w.end))}
                      {proposedIn(w) && <Star aria-label={t('coordFlow.studentProposed')} className={clsx('size-3.5', on ? 'fill-amarillo text-amarillo' : 'fill-amarillo text-amarillo-600')} />}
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

/** Paso del profesional: dentro de cada franja del alumno, elige las horas que puede. */
export function ProOptionsPicker({ request, pro, durationMin, selected, onChange }: { request: AppointmentRequest; pro: Professional; durationMin: number; selected: Slot[]; onChange: (s: Slot[]) => void }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const events = useStore((s) => s.events);
  const requests = useStore((s) => s.requests);
  // Horas ya comprometidas en otras solicitudes de este profesional
  const held = useMemo(
    () => requests.filter((r) => r.id !== request.id && r.professionalId === pro.id && r.status === 'chosen' && r.chosenSlot).map((r) => r.chosenSlot!),
    [requests, request.id, pro.id],
  );
  const isOn = (s: Slot) => selected.some((x) => sameSlot(x, s));
  const toggle = (s: Slot) => onChange(isOn(s) ? selected.filter((x) => !sameSlot(x, s)) : [...selected, s].sort((a, b) => a.start.localeCompare(b.start)));

  return (
    <ul className="flex flex-col gap-3">
      {(request.windows ?? []).map((w) => {
        const slots = proSlotsInWindow(events, pro, w, durationMin, held);
        const ws = parseISO(w.start);
        return (
          <li key={w.start} className="rounded-panel border border-linea bg-marfil px-3 py-2.5">
            <p className="font-titular text-[14px] font-bold text-grafito-900">
              {fmt.dayLong(ws)} · <span className="text-grafito">{t('coordFlow.studentFree', { range: fmt.range(ws, parseISO(w.end)) })}</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {slots.length === 0 ? (
                <span className="text-micro text-grafito-500">{t('coordFlow.proNoSlots')}</span>
              ) : (
                slots.map((s) => {
                  const on = isOn(s);
                  return (
                    <button
                      key={s.start}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(s)}
                      className={clsx(
                        'inline-flex items-center gap-1 rounded-boton border-2 px-3 py-1.5 font-titular text-[13.5px] font-bold transition-colors',
                        on ? 'border-coral-600 bg-coral-600 text-marfil' : 'border-linea bg-blanco text-grafito-900 hover:border-grafito-900',
                      )}
                    >
                      {on && <Check aria-hidden className="size-3.5" strokeWidth={3} />}
                      {fmt.time(parseISO(s.start))}
                    </button>
                  );
                })
              )}
            </div>
          </li>
        );
      })}
    </ul>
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
