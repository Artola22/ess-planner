import { useTranslation } from 'react-i18next';
import { format, formatDistanceToNowStrict, isToday, isTomorrow } from 'date-fns';
import { de, enGB, es, fr, it } from 'date-fns/locale';
import type { TFunction } from 'i18next';
import type { PlannerEvent } from '../types';

/** Formatos europeos: 24 h y semana que empieza en lunes. */
export function useFmt() {
  const { t, i18n } = useTranslation();
  const locale = ({ es, en: enGB, fr, de, it } as Record<string, typeof es>)[i18n.language] ?? es;
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const f = (d: Date, pattern: string) => cap(format(d, pattern, { locale }));
  return {
    locale,
    time: (d: Date) => f(d, 'HH:mm'),
    range: (a: Date, b: Date) => `${f(a, 'HH:mm')}–${f(b, 'HH:mm')}`,
    dayLong: (d: Date) => f(d, ({ es: "EEEE d 'de' MMMM", de: 'EEEE, d. MMMM' } as Record<string, string>)[i18n.language] ?? 'EEEE d MMMM'),
    dayShort: (d: Date) => f(d, 'EEE d MMM'),
    weekdayShort: (d: Date) => f(d, 'EEE'),
    dayNum: (d: Date) => f(d, 'd'),
    relativeDay: (d: Date) => (isToday(d) ? t('myDay.today') : isTomorrow(d) ? t('myDay.tomorrow') : f(d, 'EEEE d MMM')),
    ago: (d: Date) => {
      const diff = Date.now() - d.getTime();
      if (diff < 60_000) return t('time.justNow');
      return t('time.ago', { value: formatDistanceToNowStrict(d, { locale }) });
    },
    weekdayName: (dow: number) => f(new Date(2024, 0, 7 + dow), 'EEE'),
  };
}

/** Textos de los datos de ejemplo: 'seed:clave' se traduce; lo demás se muestra tal cual. */
export const tx = (t: TFunction, s?: string) => (s?.startsWith('seed:') ? t(`seedText.${s.slice(5)}`) : s ?? '');

export function eventTitle(t: TFunction, ev: PlannerEvent): string {
  if (ev.title) return ev.title;
  if (ev.titleKey) return t(ev.titleKey);
  if (ev.kind === 'reinforcement' && ev.subject) return `${t('kinds.reinforcement')} · ${t(`subjects.${ev.subject}`)}`;
  return t(`kinds.${ev.kind}`);
}

export function eventNotes(t: TFunction, ev: PlannerEvent): string {
  if (ev.notesKey) return t(ev.notesKey);
  return tx(t, ev.notes);
}

/** Parámetros de avisos: los que empiezan por $ son claves de traducción. */
export const notifParams = (t: TFunction, p: Record<string, string> = {}) =>
  Object.fromEntries(
    Object.entries(p).map(([k, v]) => {
      if (!v.startsWith('$')) return [k, v];
      // "$clave|nombre" → t(clave, { name: nombre })
      const [key, name] = v.slice(1).split('|');
      return [k, t(key, { name })];
    }),
  );
