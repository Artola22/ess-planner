import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { addDays, addMinutes, endOfMonth, format, isSameDay, parseISO, startOfDay, startOfMonth } from 'date-fns';
import { AlertTriangle, CalendarCheck2, CalendarPlus, Check, CheckCircle2, Clipboard, Clock, FileText, Trophy } from 'lucide-react';
import { useStore, useToasts } from '../store/useStore';
import { SERVICE_DURATION, fullName, professionalById, studentById, tutorById } from '../data/catalog';
import { atTime, expandAll, freeSlots, type Instance } from '../lib/time';
import { eventTitle, useFmt } from '../lib/format';
import type { ClashState, PlannerEvent, Student } from '../types';
import { Button, Field, inputClass } from './ui';
import { Avatar } from './common';
import { Dialog } from './Dialog';

export interface Clash {
  key: string;
  student: Student;
  exam: Instance;
  match: Instance;
  status: ClashState['status'] | 'open';
}

/** Exámenes que caen el mismo día que un partido o torneo del mismo alumno (próximas 6 semanas) */
export function useClashes(studentIds: string[]): Clash[] {
  const events = useStore((s) => s.events);
  const clashes = useStore((s) => s.clashes);
  return useMemo(() => {
    const from = startOfDay(new Date());
    const to = addDays(from, 42);
    const out: Clash[] = [];
    for (const id of studentIds) {
      const inst = expandAll(events.filter((e) => e.status !== 'cancelled'), from, to, id);
      const exams = inst.filter((i) => i.event.kind === 'exam');
      const matches = inst.filter((i) => i.event.kind === 'match');
      for (const ex of exams) {
        const m = matches.find((x) => isSameDay(x.start, ex.start));
        if (!m) continue;
        const key = `${ex.event.id}@${m.event.id}@${id}@${format(ex.start, 'yyyy-MM-dd')}`;
        out.push({ key, student: studentById(id), exam: ex, match: m, status: clashes.find((c) => c.key === key)?.status ?? 'open' });
      }
    }
    return out.sort((a, b) => a.exam.start.getTime() - b.exam.start.getTime());
  }, [events, clashes, studentIds]);
}

/** Tarjeta de choque examen–competición con las acciones del tutor */
export function ClashCard({ c }: { c: Clash }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const store = useStore();
  const toast = useToasts((s) => s.push);
  const [ask, setAsk] = useState(false);
  const [move, setMove] = useState(false);
  const tutor = tutorById(c.student.tutorId);
  const exTitle = eventTitle(t, c.exam.event);
  const mTitle = eventTitle(t, c.match.event);
  const letter = t('clash.letter', {
    school: t(`schools.${c.student.schoolKey}`),
    student: fullName(c.student),
    exam: exTitle,
    date: fmt.dayLong(c.exam.start),
    time: fmt.time(c.exam.start),
    match: mTitle,
    tutor: tutor.name,
  });
  const [day, setDay] = useState(format(addDays(c.exam.start, 3), 'yyyy-MM-dd'));
  const [time, setTime] = useState(format(c.exam.start, 'HH:mm'));
  const minutes = (c.exam.end.getTime() - c.exam.start.getTime()) / 60000;

  return (
    <article className={clsx('rounded-panel border bg-blanco p-4 sm:p-5', c.status === 'open' ? 'border-coral-600 ring-2 ring-area-sport-soft' : 'border-linea')}>
      <header className="flex items-start gap-3">
        <Avatar student={c.student} />
        <div className="min-w-0 flex-1">
          <h3 className="font-titular text-[16px] font-bold text-grafito-900">{fullName(c.student)}</h3>
          <p className="text-[14px] text-grafito">{fmt.dayLong(c.exam.start)}</p>
        </div>
        <span className={clsx('rounded-pastilla px-2.5 py-1 font-titular text-micro font-bold', c.status === 'resolved' ? 'bg-status-approved-bg text-status-approved-fg' : c.status === 'asked' ? 'bg-status-counter-bg text-status-counter-fg' : 'bg-status-rejected-bg text-status-rejected-fg')}>
          {t(`clash.status.${c.status}`)}
        </span>
      </header>
      <ul className="mt-3 flex flex-col gap-1.5 text-[14px] text-grafito-900">
        <li className="flex items-center gap-2"><FileText aria-hidden className="size-4 text-area-education-solid" /><span className="font-titular font-bold">{exTitle}</span> · {fmt.range(c.exam.start, c.exam.end)}</li>
        <li className="flex items-center gap-2"><Trophy aria-hidden className="size-4 text-area-sport-solid" /><span className="font-titular font-bold">{mTitle}</span> · {fmt.range(c.match.start, c.match.end)}</li>
      </ul>
      {c.status !== 'resolved' && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" icon={Clipboard} onClick={() => setAsk(true)}>{t('clash.ask')}</Button>
          <Button size="sm" variant="outline" className="!border" icon={CalendarCheck2} onClick={() => setMove(true)}>{t('clash.newDate')}</Button>
          <Button size="sm" variant="ghost" icon={Check} onClick={() => { store.setClash(c.key, 'resolved'); toast(t('clash.resolvedToast')); }}>{t('clash.markResolved')}</Button>
        </div>
      )}

      {ask && (
        <Dialog
          open
          onClose={() => setAsk(false)}
          title={t('clash.askTitle')}
          subtitle={t('clash.askSub', { school: t(`schools.${c.student.schoolKey}`) })}
          footer={
            <>
              <Button variant="ghost" onClick={() => setAsk(false)}>{t('app.close')}</Button>
              <Button
                icon={Clipboard}
                onClick={async () => {
                  try { await navigator.clipboard.writeText(letter); } catch { /* sin permiso de portapapeles */ }
                  store.setClash(c.key, 'asked');
                  toast(t('clash.copied'));
                  setAsk(false);
                }}
              >
                {t('clash.copyAndMark')}
              </Button>
            </>
          }
        >
          <textarea readOnly rows={12} className={`${inputClass} font-cuerpo text-[14px] leading-relaxed`} value={letter} aria-label={t('clash.askTitle')} />
        </Dialog>
      )}

      {move && (
        <Dialog
          open
          size="sm"
          onClose={() => setMove(false)}
          title={t('clash.newDate')}
          subtitle={t('clash.newDateSub', { exam: exTitle })}
          footer={
            <>
              <Button variant="ghost" onClick={() => setMove(false)}>{t('app.cancel')}</Button>
              <Button
                onClick={() => {
                  const s = atTime(parseISO(day), time);
                  store.updateEvent(c.exam.event.id, { start: s.toISOString(), end: addMinutes(s, minutes).toISOString() });
                  store.setClash(c.key, 'resolved');
                  toast(t('clash.movedToast'));
                  setMove(false);
                }}
              >
                {t('app.save')}
              </Button>
            </>
          }
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('change.newDay')} htmlFor="cl-day"><input id="cl-day" type="date" className={inputClass} value={day} onChange={(e) => setDay(e.target.value)} /></Field>
            <Field label={t('change.newTime')} htmlFor="cl-time"><input id="cl-time" type="time" step={900} className={inputClass} value={time} onChange={(e) => setTime(e.target.value)} /></Field>
          </div>
        </Dialog>
      )}
    </article>
  );
}

/** Tutoría mensual: quién la tiene hecha, agendada o pendiente este mes, y agendarlas solas */
export function MonthlyTutoring({ students }: { students: Student[] }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const events = useStore((s) => s.events);
  const createAppointment = useStore((s) => s.createAppointment);
  const toast = useToasts((s) => s.push);
  const now = new Date();
  const m0 = startOfMonth(now);
  const m1 = addDays(endOfMonth(now), 1);

  const rows = students.map((s) => {
    const inst = expandAll(events.filter((e) => e.kind === 'academicTutoring' && e.status !== 'cancelled'), m0, m1, s.id);
    const done = inst.find((i) => i.end <= now);
    const next = inst.find((i) => i.start > now);
    return { s, status: done ? 'done' : next ? 'scheduled' : 'missing', when: done?.start ?? next?.start } as const;
  });
  const missing = rows.filter((r) => r.status === 'missing');

  const scheduleMissing = () => {
    let n = 0;
    // Para cada alumno: primer hueco libre para él y su tutor, de aquí a final de mes (o en los próximos 14 días)
    const taken: PlannerEvent[] = [...events];
    for (const r of missing) {
      const pro = professionalById(r.s.tutorId)!;
      const last = m1 > addDays(now, 7) ? m1 : addDays(now, 14);
      for (let d = startOfDay(now); d < last; d = addDays(d, 1)) {
        const slots = freeSlots({ events: taken, studentId: r.s.id, professional: pro, durationMin: SERVICE_DURATION.academicTutoring, day: d, now });
        if (slots.length) {
          createAppointment({ studentId: r.s.id, service: 'academicTutoring', professionalId: pro.id, start: slots[0].start, end: slots[0].end, by: 'tutor' });
          taken.push({ id: `tmp-${n}`, studentIds: [r.s.id], kind: 'academicTutoring', area: 'education', professionalId: pro.id, start: slots[0].start, end: slots[0].end, createdBy: 'tutor' });
          n++;
          break;
        }
      }
    }
    toast(t('monthly.scheduledToast', { count: n }));
  };

  return (
    <section aria-labelledby="monthly-title">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="monthly-title" className="font-titular text-titular-s font-extrabold text-grafito-900">{t('monthly.title', { month: format(now, 'MMMM', { locale: fmt.locale }) })}</h2>
          <p className="text-micro text-grafito-500">{t('monthly.sub', { done: rows.length - missing.length, total: rows.length })}</p>
        </div>
      </div>
      <ul className="flex flex-col divide-y divide-linea rounded-panel border border-linea bg-blanco">
        {rows.map((r) => (
          <li key={r.s.id} className="flex items-center gap-3 px-4 py-2.5">
            <Avatar student={r.s} size="sm" />
            <span className="min-w-0 flex-1 truncate font-titular text-[14px] font-bold text-grafito-900">{fullName(r.s)}</span>
            <span
              className={clsx(
                'inline-flex items-center gap-1 rounded-pastilla px-2 py-0.5 font-titular text-[11.5px] font-bold',
                r.status === 'done' ? 'bg-status-approved-bg text-status-approved-fg' : r.status === 'scheduled' ? 'bg-area-education-soft text-area-education-onSoft' : 'bg-status-rejected-bg text-status-rejected-fg',
              )}
            >
              {r.status === 'done' ? <CheckCircle2 aria-hidden className="size-3.5" /> : r.status === 'scheduled' ? <Clock aria-hidden className="size-3.5" /> : <AlertTriangle aria-hidden className="size-3.5" />}
              {t(`monthly.${r.status}`)}{r.when ? ` · ${fmt.dayShort(r.when)}` : ''}
            </span>
          </li>
        ))}
      </ul>
      {missing.length > 0 && (
        <Button size="sm" icon={CalendarPlus} className="mt-3 w-full" onClick={scheduleMissing}>
          {t('monthly.scheduleMissing', { count: missing.length })}
        </Button>
      )}
    </section>
  );
}
