import { useTranslation } from 'react-i18next';
import { addDays, endOfMonth, startOfMonth } from 'date-fns';
import { AlertTriangle, CalendarClock, HeartPulse, MessageSquareHeart, Swords, Wallet } from 'lucide-react';
import { useStore } from '../store/useStore';
import { STUDENTS, fullName, tutorById } from '../data/catalog';
import { expandAll } from '../lib/time';
import type { Student } from '../types';
import { Avatar } from './common';
import { Card } from './ui';
import { wellbeingAlerts } from './Wellbeing';
import { useClashes } from './TutorTools';
import { payStatus } from './Payments';
import { useSatisfaction } from './Survey';

type Reason = 'wellbeing' | 'tutoring' | 'clash' | 'payment' | 'changes';
const ICON = { wellbeing: HeartPulse, tutoring: CalendarClock, clash: Swords, payment: Wallet, changes: AlertTriangle } as const;

/** Alumnos que necesitan atención, a partir de señales que ya tiene la app */
export function useWatchlist(): { s: Student; reasons: Reason[] }[] {
  const wellbeing = useStore((st) => st.wellbeing);
  const events = useStore((st) => st.events);
  const payments = useStore((st) => st.payments);
  const changes = useStore((st) => st.changeRequests);
  const clashes = useClashes(STUDENTS.map((s) => s.id)).filter((c) => c.status === 'open');
  const now = new Date();
  const m0 = startOfMonth(now);
  const m1 = addDays(endOfMonth(now), 1);
  return STUDENTS.map((s) => {
    const reasons: Reason[] = [];
    if (wellbeingAlerts(wellbeing.filter((w) => w.studentId === s.id)).length) reasons.push('wellbeing');
    if (!expandAll(events.filter((e) => e.kind === 'academicTutoring' && e.status !== 'cancelled'), m0, m1, s.id).length) reasons.push('tutoring');
    if (clashes.some((c) => c.student.id === s.id)) reasons.push('clash');
    if (payments.some((p) => p.studentId === s.id && payStatus(p) === 'overdue')) reasons.push('payment');
    if (changes.filter((c) => c.studentId === s.id && c.status === 'pending').length >= 2) reasons.push('changes');
    return { s, reasons };
  })
    .filter((x) => x.reasons.length)
    .sort((a, b) => b.reasons.length - a.reasons.length);
}

export function Watchlist() {
  const { t } = useTranslation();
  const list = useWatchlist();
  return (
    <Card className="bg-blanco p-5">
      <h3 className="font-titular text-titular-s font-extrabold text-grafito-900">{t('watch.title')}</h3>
      <p className="mb-4 text-[14px] text-grafito-500">{t('watch.sub')}</p>
      {list.length === 0 ? (
        <p className="text-grafito-500">{t('watch.none')}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-linea">
          {list.map(({ s, reasons }) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 py-2.5">
              <Avatar student={s} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block font-titular text-[14.5px] font-bold text-grafito-900">{fullName(s)}</span>
                <span className="block text-micro text-grafito-500">{tutorById(s.tutorId).name}</span>
              </span>
              <span className="flex flex-wrap gap-1.5">
                {reasons.map((r) => {
                  const Icon = ICON[r];
                  return (
                    <span key={r} className="inline-flex items-center gap-1 rounded-pastilla bg-status-rejected-bg px-2 py-0.5 font-titular text-[11.5px] font-bold text-status-rejected-fg">
                      <Icon aria-hidden className="size-3.5" />
                      {t(`watch.r.${r}`)}
                    </span>
                  );
                })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function Satisfaction() {
  const { t } = useTranslation();
  const { avg, responses } = useSatisfaction();
  const sugs = useStore((s) => s.suggestions);
  const pos = sugs.filter((x) => x.tone === 'positive').length;
  return (
    <Card className="bg-blanco p-5">
      <h3 className="mb-4 font-titular text-titular-s font-extrabold text-grafito-900">{t('watch.satisfaction')}</h3>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="font-titular text-[34px] font-extrabold leading-none tracking-display text-grafito-900">{avg ? avg.toFixed(1).replace('.', ',') : '—'}<span className="text-[16px] text-grafito-500">/5</span></p>
          <p className="mt-1 text-micro text-grafito-500">{t('watch.surveyAvg', { count: responses })}</p>
        </div>
        <div>
          <p className="flex items-center gap-2 font-titular text-[34px] font-extrabold leading-none tracking-display text-grafito-900">
            <MessageSquareHeart aria-hidden className="size-7 text-status-approved-fg" />
            {sugs.length ? Math.round((pos / sugs.length) * 100) : 0}%
          </p>
          <p className="mt-1 text-micro text-grafito-500">{t('watch.positiveSugs', { pos, total: sugs.length })}</p>
        </div>
      </div>
    </Card>
  );
}
