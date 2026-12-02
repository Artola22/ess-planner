import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { format, parseISO, subDays } from 'date-fns';
import { AlertTriangle, Battery, HeartPulse, Moon, PencilLine, Smile, type LucideIcon } from 'lucide-react';
import { useStore, useToasts } from '../store/useStore';
import { useFmt } from '../lib/format';
import type { Wellbeing } from '../types';
import { Button, inputClass } from './ui';

export type Metric = 'sleep' | 'energy' | 'mood' | 'pain';
export const METRICS: { key: Metric; icon: LucideIcon }[] = [
  { key: 'sleep', icon: Moon },
  { key: 'energy', icon: Battery },
  { key: 'mood', icon: Smile },
  { key: 'pain', icon: HeartPulse },
];

/** En dolor, más es peor. Se normaliza para que en todas las barras "alto = bien". */
const good = (m: Metric, v: number) => (m === 'pain' ? 6 - v : v);
const tone = (m: Metric, v: number) => {
  const g = good(m, v);
  return g >= 4 ? 'bg-status-approved-fg' : g === 3 ? 'bg-amarillo' : 'bg-coral-600';
};

/** Alertas de bienestar: dolor alto, ánimo bajo o poco sueño en los últimos días */
export function wellbeingAlerts(entries: Wellbeing[]): ('pain' | 'mood' | 'sleep')[] {
  const last = [...entries].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  if (!last.length) return [];
  const avg = (k: Metric) => last.reduce((s, e) => s + e[k], 0) / last.length;
  const out: ('pain' | 'mood' | 'sleep')[] = [];
  if (last[0].pain >= 4 || avg('pain') >= 3.5) out.push('pain');
  if (last[0].mood <= 2 && avg('mood') <= 2.5) out.push('mood');
  if (avg('sleep') <= 2) out.push('sleep');
  return out;
}

/** Tarjeta diaria del alumno: cómo está hoy (unos segundos) */
export function WellbeingCheckin({ studentId }: { studentId: string }) {
  const { t } = useTranslation();
  const save = useStore((s) => s.saveWellbeing);
  const toast = useToasts((s) => s.push);
  const today = format(new Date(), 'yyyy-MM-dd');
  const entry = useStore((s) => s.wellbeing.find((w) => w.studentId === studentId && w.date === today));
  const [editing, setEditing] = useState(false);
  const [vals, setVals] = useState<Record<Metric, number>>(entry ? { sleep: entry.sleep, energy: entry.energy, mood: entry.mood, pain: entry.pain } : { sleep: 0, energy: 0, mood: 0, pain: 0 });
  const [note, setNote] = useState(entry?.note ?? '');
  const complete = METRICS.every((m) => vals[m.key] > 0);

  if (entry && !editing) {
    return (
      <section aria-labelledby="wb-title" className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-panel border border-linea bg-blanco px-4 py-3">
        <h2 id="wb-title" className="font-titular text-[15px] font-extrabold text-grafito-900">{t('wellbeing.todayDone')}</h2>
        <ul className="flex flex-wrap gap-3">
          {METRICS.map((m) => (
            <li key={m.key} className="inline-flex items-center gap-1.5 text-[14px] text-grafito-900">
              <m.icon aria-hidden className="size-4 text-grafito-500" />
              <span className="sr-only">{t(`wellbeing.m.${m.key}`)}</span>
              <span className={clsx('inline-block size-2.5 rounded-pastilla', tone(m.key, entry[m.key]))} aria-hidden />
              <span className="font-titular font-bold">{entry[m.key]}/5</span>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setEditing(true)} className="ml-auto inline-flex items-center gap-1.5 font-titular text-[13px] font-bold text-grafito-500 underline underline-offset-4 hover:text-grafito-900">
          <PencilLine aria-hidden className="size-4" />{t('wellbeing.edit')}
        </button>
      </section>
    );
  }

  return (
    <section aria-labelledby="wb-title" className="rounded-panel border-2 border-amarillo bg-area-residence-soft p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="wb-title" className="font-titular text-titular-s font-extrabold text-grafito-900">{t('wellbeing.question')}</h2>
        <p className="text-micro text-grafito">{t('wellbeing.privacy')}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {METRICS.map((m) => (
          <fieldset key={m.key}>
            <legend className="mb-1.5 flex items-center gap-1.5 font-titular text-[13.5px] font-bold text-grafito-900">
              <m.icon aria-hidden className="size-4" />
              {t(`wellbeing.m.${m.key}`)} <span className="font-cuerpo font-normal text-grafito-500">· {t(`wellbeing.scale.${m.key}`)}</span>
            </legend>
            <div className="flex gap-1.5" role="radiogroup">
              {[1, 2, 3, 4, 5].map((v) => {
                const sel = vals[m.key] === v;
                return (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={sel}
                    aria-label={`${t(`wellbeing.m.${m.key}`)} ${v}`}
                    onClick={() => setVals({ ...vals, [m.key]: v })}
                    className={clsx(
                      'grid h-10 flex-1 place-items-center rounded-boton border-2 font-titular text-[15px] font-extrabold transition-colors',
                      sel ? 'border-grafito-900 bg-grafito-900 text-marfil' : 'border-linea bg-blanco text-grafito-900 hover:border-grafito-500',
                    )}
                  >
                    {v}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>
      <label htmlFor="wb-note" className="mt-3 block font-titular text-[13.5px] font-bold text-grafito-900">
        {t('wellbeing.note')} <span className="font-cuerpo font-normal text-grafito-500">({t('app.optional')})</span>
      </label>
      <input id="wb-note" className={`${inputClass} mt-1.5`} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('wellbeing.notePlaceholder')} />
      <div className="mt-3 flex justify-end gap-2">
        {entry && <Button variant="ghost" onClick={() => setEditing(false)}>{t('app.cancel')}</Button>}
        <Button
          disabled={!complete}
          onClick={() => {
            save({ studentId, date: today, ...vals, note: note.trim() || undefined });
            setEditing(false);
            toast(t('wellbeing.saved'));
          }}
        >
          {t('wellbeing.save')}
        </Button>
      </div>
    </section>
  );
}

/** Evolución de los últimos 14 días, para el tutor (y en el informe) */
export function WellbeingTrend({ studentId, days = 14 }: { studentId: string; days?: number }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const all = useStore((s) => s.wellbeing).filter((w) => w.studentId === studentId);
  const dates = Array.from({ length: days }, (_, i) => format(subDays(new Date(), days - 1 - i), 'yyyy-MM-dd'));
  const byDate = new Map(all.map((w) => [w.date, w]));
  const alerts = wellbeingAlerts(all);
  const notes = all.filter((w) => w.note).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);

  return (
    <div className="flex flex-col gap-4">
      {alerts.length > 0 && (
        <p role="status" className="flex items-start gap-2 rounded-panel bg-status-rejected-bg px-4 py-3 text-[14px] text-grafito-900">
          <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-coral-700" />
          {alerts.map((a) => t(`wellbeing.alert.${a}`)).join(' · ')}
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-separate border-spacing-y-1.5 text-left">
          <thead>
            <tr>
              <th scope="col" className="w-28" />
              {dates.map((d) => (
                <th key={d} scope="col" className="text-center font-titular text-[10.5px] font-bold uppercase text-grafito-500">
                  {fmt.weekdayShort(parseISO(d)).slice(0, 2)}
                  <span className="block text-[11px] text-grafito-900">{fmt.dayNum(parseISO(d))}</span>
                </th>
              ))}
              <th scope="col" className="pl-2 text-right font-titular text-[11px] font-bold uppercase text-grafito-500">{t('wellbeing.avg')}</th>
            </tr>
          </thead>
          <tbody>
            {METRICS.map((m) => {
              const vals = dates.map((d) => byDate.get(d)?.[m.key]);
              const nums = vals.filter((v): v is number => v !== undefined);
              const avg = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
              return (
                <tr key={m.key}>
                  <th scope="row" className="pr-2 font-titular text-[13px] font-bold text-grafito-900">
                    <span className="inline-flex items-center gap-1.5"><m.icon aria-hidden className="size-4 text-grafito-500" />{t(`wellbeing.m.${m.key}`)}</span>
                  </th>
                  {vals.map((v, i) => (
                    <td key={i} className="px-0.5 text-center">
                      {v === undefined ? (
                        <span className="mx-auto block h-7 w-full rounded-[4px] bg-linea-suave" aria-label="—" />
                      ) : (
                        <span className="relative mx-auto flex h-7 w-full items-end overflow-hidden rounded-[4px] bg-linea-suave" title={`${v}/5`}>
                          <span className={clsx('w-full', tone(m.key, v))} style={{ height: `${(good(m.key, v) / 5) * 100}%` }} />
                          <span className="sr-only">{v}</span>
                        </span>
                      )}
                    </td>
                  ))}
                  <td className="pl-2 text-right font-titular text-[13px] font-extrabold text-grafito-900">{nums.length ? avg.toFixed(1).replace('.', ',') : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-micro text-grafito-500">{t('wellbeing.legend')}</p>
      {notes.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {notes.map((n) => (
            <li key={n.id} className="text-[14px] text-grafito-900">
              <span className="font-titular font-bold">{fmt.dayShort(parseISO(n.date))}: </span>“{n.note?.startsWith('seed:') ? t(`seedText.${n.note.slice(5)}`) : n.note}”
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
