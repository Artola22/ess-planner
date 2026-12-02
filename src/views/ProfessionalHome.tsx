import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { addDays, differenceInMinutes, isSameDay, parseISO, startOfDay } from 'date-fns';
import { CalendarDays, Inbox, Send } from 'lucide-react';
import { useStore, useToasts } from '../store/useStore';
import { SERVICE_DURATION, fullName, professionalById, studentById, tutorById } from '../data/catalog';
import { expandAll } from '../lib/time';
import { fmtHours, thisWeek } from '../lib/stats';
import { eventTitle, tx, useFmt } from '../lib/format';
import type { AppointmentRequest, Slot } from '../types';
import { Hero, HeroStat } from '../components/Hero';
import { Button, EmptyState, Rotulo, SectionTitle, StatusBadge, inputClass } from '../components/ui';
import { Avatar } from '../components/common';
import { ProOptionsPicker } from '../components/Coordination';
import { SERVICE_ICON } from '../components/RequestWizard';

/** Petición del tutor: el profesional elige, dentro de las franjas libres del alumno, las horas que puede. */
function ProRequestCard({ r }: { r: AppointmentRequest }) {
  const { t } = useTranslation();
  const store = useStore();
  const toast = useToasts((s) => s.push);
  const pro = professionalById(r.professionalId)!;
  const student = studentById(r.studentId);
  const tutor = tutorById(student.tutorId);
  const Icon = SERVICE_ICON[r.service];
  const [selected, setSelected] = useState<Slot[]>([]);
  const [note, setNote] = useState('');

  return (
    <article className="rounded-panel border border-linea bg-blanco p-4 sm:p-5">
      <header className="flex items-start gap-3">
        <Avatar student={student} />
        <div className="min-w-0 flex-1">
          <h3 className="font-titular text-[16px] font-bold text-grafito-900">{fullName(student)}</h3>
          <p className="flex flex-wrap items-center gap-1.5 text-[14px] text-grafito">
            <Icon aria-hidden className="size-4" />
            {t(`services.${r.service}`)}
            {r.subject && ` · ${t(`subjects.${r.subject}`)}`} · {t('wizard.duration', { min: SERVICE_DURATION[r.service] })}
          </p>
          <p className="mt-1 text-micro text-grafito-500">{t('proView.from', { tutor: tutor.name })}</p>
        </div>
      </header>
      {r.reason && <p className="mt-3 text-[14.5px] text-grafito">“{tx(t, r.reason)}”</p>}
      {r.tutorNote && (
        <p className="mt-3 rounded-panel bg-status-counter-bg px-3 py-2 text-[14px] text-grafito-900">
          <span className="font-titular font-bold">{tutor.name.split(' ')[0]}: </span>
          {tx(t, r.tutorNote)}
        </p>
      )}
      <Rotulo className="mb-2 mt-4 text-grafito-500">{t('proView.pickTitle')}</Rotulo>
      <ProOptionsPicker request={r} pro={pro} durationMin={SERVICE_DURATION[r.service]} selected={selected} onChange={setSelected} />
      <div className="mt-4 flex flex-col gap-1.5">
        <label htmlFor={`pn-${r.id}`} className="font-titular text-[14px] font-bold text-grafito-900">
          {t('proView.noteLabel', { tutor: tutor.name.split(' ')[0] })} <span className="font-cuerpo font-normal text-grafito-500">({t('app.optional')})</span>
        </label>
        <textarea id={`pn-${r.id}`} rows={2} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('proView.notePlaceholder')} />
      </div>
      <div className="mt-3 flex justify-end">
        <Button
          icon={Send}
          disabled={!selected.length}
          onClick={() => {
            store.proReply(r.id, selected, note.trim());
            toast(t('proView.sent', { tutor: tutor.name.split(' ')[0] }));
          }}
        >
          {t('proView.send', { count: selected.length, tutor: tutor.name.split(' ')[0] })}
        </Button>
      </div>
    </article>
  );
}

export function ProfessionalHome({ professionalId }: { professionalId: string }) {
  const { t, i18n } = useTranslation();
  const fmt = useFmt();
  const pro = professionalById(professionalId)!;
  const events = useStore((s) => s.events);
  const requests = useStore((s) => s.requests);
  const mine = requests.filter((r) => r.professionalId === professionalId);
  const toAnswer = mine.filter((r) => r.status === 'askingPro');
  const inProgress = mine.filter((r) => ['proReplied', 'choosing', 'chosen'].includes(r.status));

  const now = useMemo(() => new Date(), []);
  const agenda = useMemo(
    () => expandAll(events.filter((e) => e.professionalId === professionalId && e.status !== 'cancelled'), startOfDay(now), addDays(startOfDay(now), 14)),
    [events, professionalId, now],
  );
  const { from, to } = thisWeek();
  const week = expandAll(events.filter((e) => e.professionalId === professionalId && e.status !== 'cancelled'), from, to);
  const weekHours = week.reduce((a, i) => a + differenceInMinutes(i.end, i.start) / 60, 0);
  const days = Array.from(new Set(agenda.map((i) => startOfDay(i.start).getTime()))).map((d) => new Date(d));
  const serviceLabel = pro.service === 'mentor' ? t('kinds.mentor') : t(`services.${pro.service}`);

  return (
    <>
      <Hero
        image="img/study.jpg"
        rotulo={`${t('tutor.hello', { name: pro.name.split(' ')[0] })} · ${serviceLabel}`}
        title={t('proView.heroTitle')}
        accent={t('proView.heroAccent')}
        sub={t('proView.heroSub')}
      >
        <div className="grid max-w-2xl grid-cols-3 gap-2 sm:gap-3">
          <HeroStat value={toAnswer.length} label={t('proView.kpiToAnswer')} />
          <HeroStat value={week.length} label={t('tutor.kpiWeek')} />
          <HeroStat value={t('student.hours', { value: fmtHours(weekHours, i18n.language) })} label={t('proView.kpiHours')} />
        </div>
      </Hero>

      <div className="mx-auto grid max-w-contenedor gap-10 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:px-10 lg:py-10">
        <div className="flex flex-col gap-8 lg:col-span-7">
          <section>
            <SectionTitle title={t('proView.toAnswer')} sub={t('proView.toAnswerSub')} />
            {toAnswer.length === 0 ? (
              <div className="rounded-panel border border-dashed border-trazo">
                <EmptyState icon={Inbox} title={t('proView.empty')} hint={t('proView.emptyHint')} />
              </div>
            ) : (
              <ul className="flex flex-col gap-3">{toAnswer.map((r) => <li key={r.id}><ProRequestCard r={r} /></li>)}</ul>
            )}
          </section>
          {inProgress.length > 0 && (
            <section>
              <h2 className="mb-3 font-titular text-titular-s font-extrabold text-grafito-900">{t('coordFlow.inProgress')}</h2>
              <ul className="flex flex-col divide-y divide-linea rounded-panel border border-linea bg-blanco">
                {inProgress.map((r) => {
                  const s = studentById(r.studentId);
                  const slot = r.chosenSlot ?? r.options?.[0] ?? r.proOptions?.[0];
                  return (
                    <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                      <Avatar student={s} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-titular text-[14px] font-bold text-grafito-900">{fullName(s)}</p>
                        {slot && <p className="truncate text-micro text-grafito-500">{r.status === 'chosen' ? fmt.dayShort(parseISO(slot.start)) + ' · ' + fmt.time(parseISO(slot.start)) : t('proView.optionsCount', { count: (r.options ?? r.proOptions ?? []).length })}</p>}
                      </div>
                      <StatusBadge status={r.status} />
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        <aside className="lg:col-span-5">
          <section aria-labelledby="pro-agenda" className="on-dark overflow-hidden rounded-foto bg-grafito-900 text-marfil">
            <header className="border-b border-linea-oscura px-5 py-4">
              <h2 id="pro-agenda" className="font-titular text-titular-l font-extrabold tracking-titular text-marfil">{t('proView.agenda')}</h2>
              <p className="font-titular text-[14px] font-semibold text-amarillo">{t('proView.agendaSub')}</p>
            </header>
            {agenda.length === 0 ? (
              <EmptyState dark icon={CalendarDays} title={t('proView.agendaEmpty')} />
            ) : (
              <div className="px-5 py-3">
                {days.map((d) => (
                  <div key={d.getTime()} className="border-b border-linea-oscura py-3 last:border-0">
                    <p className="mb-2 font-titular text-[13px] font-bold uppercase tracking-etiqueta text-amarillo">{fmt.relativeDay(d)}</p>
                    <ul className="flex flex-col gap-2">
                      {agenda.filter((i) => isSameDay(i.start, d)).map((i) => (
                        <li key={i.key} className="grid grid-cols-[auto_1fr] gap-x-4">
                          <span className="font-titular text-[22px] font-extrabold leading-none tracking-display text-marfil">{fmt.time(i.start)}</span>
                          <span className="min-w-0">
                            <span className="block truncate font-titular text-[14.5px] font-bold text-marfil">{fullName(studentById(i.event.studentIds[0]))}</span>
                            <span className="block truncate text-[13px] text-marfil/80">{eventTitle(t, i.event)} · {fmt.range(i.start, i.end)}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
