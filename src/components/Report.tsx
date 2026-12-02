import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { differenceInCalendarWeeks, differenceInMinutes, format, parseISO } from 'date-fns';
import { Printer, Send } from 'lucide-react';
import { useStore, useToasts } from '../store/useStore';
import { SERVICES, fullName, studentById, tutorById } from '../data/catalog';
import { expandAll } from '../lib/time';
import { currentTerm } from '../lib/term';
import { eventTitle, useFmt } from '../lib/format';
import { fmtHours } from '../lib/stats';
import type { Area } from '../types';
import { AREAS, AREA_ICON, Button, inputClass } from './ui';
import { METRICS } from './Wellbeing';
import { permissionStatus } from './Permissions';

const BAR = { sport: 'bg-area-sport-solid', education: 'bg-area-education-solid', residence: 'bg-area-residence-solid' } as const;

/** Informe trimestral del alumno (familia y tutor). El tutor añade su comentario y lo envía. */
export function TermReport({ studentId, editable }: { studentId: string; editable?: boolean }) {
  const { t, i18n } = useTranslation();
  const fmt = useFmt();
  const store = useStore();
  const toast = useToasts((s) => s.push);
  const student = studentById(studentId);
  const tutor = tutorById(student.tutorId);
  const term = currentTerm();
  const now = new Date();
  const to = now < term.end ? now : term.end;
  // Desde el inicio del trimestre (o desde que hay datos en la demo)
  const dataStart = store.events.reduce((min, e) => (e.recurrence && parseISO(e.recurrence.from) < min ? parseISO(e.recurrence.from) : min), now);
  const from = dataStart > term.start ? dataStart : term.start;
  const inst = expandAll(store.events.filter((e) => e.status !== 'cancelled' && e.kind !== 'curfew'), from, to, studentId);
  const hours = AREAS.reduce((acc, a) => ({ ...acc, [a]: inst.filter((i) => i.event.area === a).reduce((s, i) => s + differenceInMinutes(i.end, i.start) / 60, 0) }), {} as Record<Area, number>);
  const total = hours.sport + hours.education + hours.residence || 1;
  const weeks = Math.max(1, differenceInCalendarWeeks(to, from, { weekStartsOn: 1 }));
  const appts = SERVICES.map((sv) => ({ sv, n: inst.filter((i) => i.event.kind === sv).length })).filter((x) => x.n);
  const matches = inst.filter((i) => i.event.kind === 'match');
  const exams = inst.filter((i) => i.event.kind === 'exam');
  const wb = store.wellbeing.filter((w) => w.studentId === studentId && parseISO(w.date) >= from);
  const perms = store.permissions.filter((p) => p.studentId === studentId);
  const changes = store.changeRequests.filter((c) => c.studentId === studentId);
  const key = `${studentId}@${term.key}`;
  const saved = store.reportComments[key];
  const [comment, setComment] = useState(saved?.text ?? (studentId === 'lucia' ? t('report.sampleComment') : ''));
  const h = (n: number) => fmtHours(Math.round(n), i18n.language);

  return (
    <article id="term-report" className="flex flex-col gap-6 rounded-foto border border-linea bg-blanco p-5 sm:p-8 print:border-0 print:p-0">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-linea pb-5">
        <div>
          <p className="font-titular text-rotulo font-bold uppercase tracking-rotulo text-coral-600">{t('report.rotulo', { n: term.n, year: term.year })}</p>
          <h2 className="mt-1 font-titular text-display-s font-extrabold tracking-titular text-grafito-900">{fullName(student)}</h2>
          <p className="mt-1 text-grafito">
            {t(`sports.${student.sport}`)} · {t(`schools.${student.schoolKey}`)} · {t('student.tutorLabel', { name: tutor.name })}
          </p>
          <p className="text-micro text-grafito-500">{t('report.period', { from: fmt.dayShort(from), to: fmt.dayShort(to) })}</p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button variant="outline" className="!border" icon={Printer} onClick={() => window.print()}>{t('report.print')}</Button>
          {editable && (
            <Button
              icon={Send}
              onClick={() => {
                store.saveReportComment(studentId, term.key, comment.trim());
                store.sendReport(studentId, term.key);
                toast(t('report.sent', { name: student.firstName }));
              }}
            >
              {t('report.send')}
            </Button>
          )}
        </div>
      </header>

      <section>
        <h3 className="mb-3 font-titular text-titular-s font-extrabold text-grafito-900">{t('report.balance')}</h3>
        <div aria-hidden className="flex h-4 overflow-hidden rounded-pastilla">
          {AREAS.map((a) => <span key={a} className={BAR[a]} style={{ width: `${(hours[a] / total) * 100}%` }} />)}
        </div>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {AREAS.map((a) => {
            const Icon = AREA_ICON[a];
            return (
              <li key={a} className="flex items-center gap-3 rounded-panel bg-marfil px-3 py-2">
                <Icon aria-hidden className="size-5 text-grafito-500" />
                <span>
                  <span className="block font-titular text-[18px] font-extrabold text-grafito-900">{t('student.hours', { value: h(hours[a]) })}</span>
                  <span className="block text-micro text-grafito-500">{t(`areas.${a}`)} · {t('report.perWeek', { value: h(hours[a] / weeks) })}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section>
          <h3 className="mb-2 font-titular text-titular-s font-extrabold text-grafito-900">{t('report.appointments')}</h3>
          {appts.length ? (
            <ul className="flex flex-col gap-1 text-[14.5px] text-grafito-900">
              {appts.map((a) => <li key={a.sv} className="flex justify-between gap-2"><span>{t(`services.${a.sv}`)}</span><span className="font-titular font-bold">{a.n}</span></li>)}
            </ul>
          ) : <p className="text-grafito-500">{t('report.none')}</p>}
        </section>
        <section>
          <h3 className="mb-2 font-titular text-titular-s font-extrabold text-grafito-900">{t('report.competition')}</h3>
          {matches.length ? (
            <ul className="flex flex-col gap-1 text-[14.5px] text-grafito-900">
              {matches.map((m) => <li key={m.key} className="flex justify-between gap-2"><span className="truncate">{eventTitle(t, m.event)}</span><span className="shrink-0 text-grafito-500">{format(m.start, 'dd/MM')}</span></li>)}
            </ul>
          ) : <p className="text-grafito-500">{t('report.none')}</p>}
        </section>
        <section>
          <h3 className="mb-2 font-titular text-titular-s font-extrabold text-grafito-900">{t('report.exams')}</h3>
          {exams.length ? (
            <ul className="flex flex-col gap-1 text-[14.5px] text-grafito-900">
              {exams.map((m) => <li key={m.key} className="flex justify-between gap-2"><span className="truncate">{eventTitle(t, m.event)}</span><span className="shrink-0 text-grafito-500">{format(m.start, 'dd/MM')}</span></li>)}
            </ul>
          ) : <p className="text-grafito-500">{t('report.none')}</p>}
        </section>
        <section>
          <h3 className="mb-2 font-titular text-titular-s font-extrabold text-grafito-900">{t('report.wellbeing')}</h3>
          {wb.length ? (
            <ul className="flex flex-col gap-1.5 text-[14.5px] text-grafito-900">
              {METRICS.map((m) => {
                const avg = wb.reduce((s, w) => s + w[m.key], 0) / wb.length;
                return (
                  <li key={m.key} className="flex items-center gap-2">
                    <m.icon aria-hidden className="size-4 text-grafito-500" />
                    <span className="flex-1">{t(`wellbeing.m.${m.key}`)}</span>
                    <span className="font-titular font-bold">{avg.toFixed(1).replace('.', ',')}/5</span>
                  </li>
                );
              })}
              <li className="text-micro text-grafito-500">{t('report.wellbeingNote', { days: wb.length })}</li>
            </ul>
          ) : <p className="text-grafito-500">{t('report.none')}</p>}
        </section>
      </div>

      <section className="grid gap-3 sm:grid-cols-2">
        <p className="rounded-panel bg-marfil px-4 py-3 text-[14.5px] text-grafito-900">
          <span className="font-titular font-bold">{t('report.permissions')}: </span>
          {t('report.permissionsValue', { total: perms.length, approved: perms.filter((p) => permissionStatus(p) === 'approved').length })}
        </p>
        <p className="rounded-panel bg-marfil px-4 py-3 text-[14.5px] text-grafito-900">
          <span className="font-titular font-bold">{t('report.changes')}: </span>
          {t('report.changesValue', { total: changes.length, approved: changes.filter((c) => c.status === 'approved').length })}
        </p>
      </section>

      <section>
        <h3 className="mb-2 font-titular text-titular-s font-extrabold text-grafito-900">{t('report.tutorComment', { tutor: tutor.name })}</h3>
        {editable ? (
          <>
            <textarea rows={5} className={clsx(inputClass, 'print:hidden')} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t('report.commentPlaceholder')} aria-label={t('report.tutorComment', { tutor: tutor.name })} />
            <p className="hidden whitespace-pre-wrap text-[15px] text-grafito-900 print:block">{comment}</p>
            <div className="mt-2 flex items-center justify-between gap-2 print:hidden">
              <span className="text-micro text-grafito-500">{saved?.sentAt ? t('report.sentOn', { date: fmt.dayShort(parseISO(saved.sentAt)) }) : t('report.notSent')}</span>
              <Button size="sm" variant="ghost" onClick={() => { store.saveReportComment(studentId, term.key, comment.trim()); toast(t('report.saved')); }}>{t('app.save')}</Button>
            </div>
          </>
        ) : saved?.sentAt && saved.text ? (
          <p className="whitespace-pre-wrap rounded-panel bg-marfil px-4 py-3 text-[15px] text-grafito-900">{saved.text}</p>
        ) : (
          <p className="text-grafito-500">{t('report.commentPending')}</p>
        )}
      </section>
      <p className="text-micro text-grafito-500">{t('report.footer')}</p>
    </article>
  );
}
