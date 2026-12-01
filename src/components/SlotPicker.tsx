import { useMemo, useState } from 'react';
import { addDays, isSameDay, parseISO, startOfDay } from 'date-fns';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { CalendarOff, Check, X } from 'lucide-react';
import { useStore } from '../store/useStore';
import { freeSlots } from '../lib/time';
import { useFmt } from '../lib/format';
import type { Professional, Slot } from '../types';

export function SlotPicker({
  studentId, professional, durationMin, selected, onChange, max = 3, days = 14, showSelected = true,
}: {
  studentId: string;
  professional: Professional;
  durationMin: number;
  selected: Slot[];
  onChange: (s: Slot[]) => void;
  max?: number;
  days?: number;
  showSelected?: boolean;
}) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const events = useStore((s) => s.events);
  const requests = useStore((s) => s.requests);
  const now = useMemo(() => new Date(), []);

  // Horas ya reservadas por otras solicitudes pendientes del mismo profesional (para no duplicar)
  const held = useMemo(
    () => requests.filter((r) => r.professionalId === professional.id && r.status === 'counter' && r.counterSlot).map((r) => r.counterSlot!),
    [requests, professional.id],
  );

  const dayList = useMemo(() => {
    const today = startOfDay(now);
    return Array.from({ length: days }, (_, i) => {
      const d = addDays(today, i);
      return { day: d, slots: freeSlots({ events, studentId, professional, durationMin, day: d, now, heldSlots: held }) };
    });
  }, [events, studentId, professional, durationMin, now, days, held]);

  const [active, setActive] = useState(() => Math.max(0, dayList.findIndex((d) => d.slots.length > 0)));
  const current = dayList[active];
  const isSel = (s: Slot) => selected.some((x) => x.start === s.start);
  const full = selected.length >= max;

  const toggle = (s: Slot) => {
    if (isSel(s)) onChange(selected.filter((x) => x.start !== s.start));
    else if (max === 1) onChange([s]);
    else if (!full) onChange([...selected, s].sort((a, b) => a.start.localeCompare(b.start)));
  };

  const label = (s: Slot) => `${fmt.dayShort(parseISO(s.start))} · ${fmt.range(parseISO(s.start), parseISO(s.end))}`;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="mb-2 font-titular text-[14px] font-bold text-grafito-900">{t('wizard.pickDay')}</p>
        <div role="group" aria-label={t('a11y.dayStrip')} className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {dayList.map((d, i) => {
            const empty = d.slots.length === 0;
            const count = selected.filter((s) => isSameDay(parseISO(s.start), d.day)).length;
            return (
              <button
                key={i}
                type="button"
                onClick={() => setActive(i)}
                disabled={empty}
                aria-pressed={i === active}
                aria-label={`${fmt.dayLong(d.day)}${empty ? ` · ${t('wizard.dayFull')}` : ''}`}
                className={clsx(
                  'relative flex w-[58px] shrink-0 flex-col items-center rounded-panel border-2 py-2 transition-colors',
                  i === active ? 'border-grafito-900 bg-grafito-900 text-marfil' : 'border-linea bg-marfil text-grafito-900 hover:border-grafito-500',
                  empty && 'cursor-not-allowed opacity-40 hover:border-linea',
                )}
              >
                <span className="font-titular text-[11px] font-bold uppercase tracking-etiqueta">{fmt.weekdayShort(d.day)}</span>
                <span className="font-titular text-[20px] font-extrabold leading-tight">{fmt.dayNum(d.day)}</span>
                {count > 0 && <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-pastilla bg-coral-600 text-[11px] font-bold text-marfil">{count}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-2 font-titular text-[14px] font-bold text-grafito-900">{current ? fmt.dayLong(current.day) : t('wizard.pickTime')}</p>
        {current && current.slots.length > 0 ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {current.slots.map((s) => {
              const sel = isSel(s);
              return (
                <button
                  key={s.start}
                  type="button"
                  aria-pressed={sel}
                  disabled={!sel && full && max > 1}
                  onClick={() => toggle(s)}
                  className={clsx(
                    'flex items-center justify-center gap-1.5 rounded-boton border-2 px-2 py-2.5 font-titular text-[14px] font-bold transition-colors',
                    sel ? 'border-coral-600 bg-coral-600 text-marfil' : 'border-linea bg-blanco text-grafito-900 hover:border-grafito-900',
                    'disabled:cursor-not-allowed disabled:opacity-40',
                  )}
                >
                  {sel && <Check aria-hidden className="size-4" strokeWidth={3} />}
                  {fmt.time(parseISO(s.start))}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-panel bg-marfil-200 px-4 py-3 text-grafito">
            <CalendarOff aria-hidden className="size-5 shrink-0" />
            {t('wizard.noSlotsDay')}
          </div>
        )}
        {full && max > 1 && <p className="mt-2 text-micro text-grafito-500">{t('wizard.slotsMax')}</p>}
      </div>

      {showSelected && max > 1 && (
        <div className="rounded-panel border border-linea bg-marfil-200/60 p-4">
          <p className="mb-2 font-titular text-[14px] font-bold text-grafito-900">{t('wizard.slotsChosen', { count: selected.length })}</p>
          {selected.length === 0 ? (
            <p className="text-grafito-500">{t('wizard.slotsNone')}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {selected.map((s, i) => (
                <li key={s.start} className="flex items-center gap-3 rounded-boton bg-marfil px-3 py-2">
                  <span className="grid size-7 place-items-center rounded-pastilla bg-grafito-900 font-titular text-[13px] font-extrabold text-marfil">{i + 1}</span>
                  <span className="flex-1 font-titular text-[14px] font-bold text-grafito-900">{label(s)}</span>
                  <button type="button" onClick={() => toggle(s)} aria-label={t('wizard.remove', { slot: label(s) })} className="grid size-8 place-items-center rounded-pastilla text-grafito-500 hover:bg-marfil-200 hover:text-grafito-900">
                    <X aria-hidden className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
