import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { parseISO } from 'date-fns';
import clsx from 'clsx';
import { ArrowRight, CalendarClock, CalendarPlus, CheckCircle2, CircleSlash, Clock, Inbox, MessageSquareHeart, Repeat, Send, XCircle } from 'lucide-react';
import { useStore, useToasts } from '../store/useStore';
import { SPORT_IMAGE, STUDENTS, fullName, professionalById, studentById, tutorById } from '../data/catalog';
import { expandAll, isSlotStillFree } from '../lib/time';
import { appointmentsIn, thisWeek } from '../lib/stats';
import { eventTitle, tx, useFmt } from '../lib/format';
import { useNow } from '../lib/useMediaQuery';
import type { AppointmentRequest, Slot, Student } from '../types';
import { Hero, HeroStat } from '../components/Hero';
import { Button, EmptyState, Rotulo, SectionTitle, Segmented, StatusBadge, Tabs, inputClass } from '../components/ui';
import { ChangeRequestCard, SuggestionCard } from '../components/ChangeRequests';
import { Avatar, Calendar } from '../components/common';
import { Dialog } from '../components/Dialog';
import { SlotPicker } from '../components/SlotPicker';
import { SERVICE_ICON } from '../components/RequestWizard';
import { EventDialog } from '../components/EventDialog';
import { FixedEventDialog, ScheduleDialog } from '../components/StaffDialogs';
import type { CalendarClick } from '../components/PlannerCalendar';
import { SERVICE_DURATION } from '../data/catalog';

type Tab = 'inbox' | 'suggestions' | 'students' | 'calendar';

/** Tarjeta de solicitud para el tutor: aprobar una franja, proponer otra o rechazar. */
export function TutorRequestCard({ r }: { r: AppointmentRequest }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const store = useStore();
  const toast = useToasts((s) => s.push);
  const student = studentById(r.studentId);
  const pro = professionalById(r.professionalId)!;
  const Icon = SERVICE_ICON[r.service];
  const [counter, setCounter] = useState(false);
  const [reject, setReject] = useState(false);
  const [counterSlot, setCounterSlot] = useState<Slot[]>([]);
  const [reason, setReason] = useState('');

  return (
    <article className="rounded-panel border border-linea bg-blanco p-4 sm:p-5">
      <header className="flex items-start gap-3">
        <Avatar student={student} />
        <div className="min-w-0 flex-1">
          <h3 className="font-titular text-[16px] font-bold text-grafito-900">{fullName(student)}</h3>
          <p className="flex items-center gap-1.5 text-[14px] text-grafito">
            <Icon aria-hidden className="size-4" />
            {t(`services.${r.service}`)}
            {r.subject && ` · ${t(`subjects.${r.subject}`)}`} · {pro.name}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={r.status} />
            <span className="text-micro text-grafito-500">{fmt.ago(parseISO(r.createdAt))}</span>
          </div>
        </div>
      </header>
      {r.reason && <p className="mt-3 text-[14.5px] text-grafito">“{tx(t, r.reason)}”</p>}
      {r.counterDeclined && <p className="mt-3 rounded-panel bg-status-counter-bg px-3 py-2 text-[14px] text-status-counter-fg">{t('requests.counterDeclinedNote')}</p>}

      {r.status === 'pending' && (
        <>
          <Rotulo className="mb-2 mt-4 text-grafito-500">{t('requests.proposed')}</Rotulo>
          <ul className="flex flex-col gap-2">
            {r.slots.map((s) => {
              const free = isSlotStillFree(store.events, r, s, pro);
              return (
                <li key={s.start} className="flex flex-wrap items-center gap-3 rounded-boton border border-linea bg-marfil px-3 py-2">
                  <span className="font-titular text-[14.5px] font-bold text-grafito-900">
                    {fmt.dayShort(parseISO(s.start))} · {fmt.range(parseISO(s.start), parseISO(s.end))}
                  </span>
                  <span className={clsx('inline-flex items-center gap-1 text-micro font-semibold', free ? 'text-status-approved-fg' : 'text-status-rejected-fg')}>
                    {free ? <CheckCircle2 aria-hidden className="size-3.5" /> : <CircleSlash aria-hidden className="size-3.5" />}
                    {free ? t('tutor.slotFree') : t('tutor.slotBusy')}
                  </span>
                  <Button
                    size="sm"
                    className="ml-auto"
                    disabled={!free}
                    onClick={() => {
                      store.approveRequest(r.id, s);
                      toast(t('tutor.approved', { name: student.firstName }));
                    }}
                  >
                    {t('tutor.approveSlot')}
                  </Button>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" className="!border" icon={CalendarClock} onClick={() => setCounter(true)}>{t('tutor.proposeOther')}</Button>
            <Button size="sm" variant="ghost" icon={XCircle} onClick={() => setReject(true)}>{t('tutor.reject')}</Button>
          </div>
        </>
      )}

      {r.status === 'counter' && r.counterSlot && (
        <p className="mt-3 flex items-center gap-2 text-[14px] text-grafito">
          <Clock aria-hidden className="size-4" />
          <span className="capitalize">{fmt.dayShort(parseISO(r.counterSlot.start))} · {fmt.range(parseISO(r.counterSlot.start), parseISO(r.counterSlot.end))}</span>
        </p>
      )}

      {counter && (
        <Dialog
          open
          onClose={() => setCounter(false)}
          size="lg"
          title={t('tutor.pickOther', { name: student.firstName })}
          subtitle={t('wizard.slotsHelp', { name: pro.name })}
          footer={
            <>
              <Button variant="ghost" onClick={() => setCounter(false)}>{t('app.cancel')}</Button>
              <Button
                icon={Send}
                disabled={!counterSlot.length}
                onClick={() => {
                  store.counterRequest(r.id, counterSlot[0]);
                  toast(t('tutor.countered', { name: student.firstName }));
                  setCounter(false);
                }}
              >
                {t('tutor.sendProposal')}
              </Button>
            </>
          }
        >
          <SlotPicker studentId={r.studentId} professional={pro} durationMin={SERVICE_DURATION[r.service]} selected={counterSlot} onChange={setCounterSlot} max={1} days={21} />
        </Dialog>
      )}

      {reject && (
        <Dialog
          open
          onClose={() => setReject(false)}
          size="sm"
          title={t('tutor.reject')}
          subtitle={`${fullName(student)} · ${t(`services.${r.service}`)}`}
          footer={
            <>
              <Button variant="ghost" onClick={() => setReject(false)}>{t('app.cancel')}</Button>
              <Button
                disabled={!reason.trim()}
                onClick={() => {
                  store.rejectRequest(r.id, reason.trim());
                  toast(t('tutor.rejected', { name: student.firstName }));
                  setReject(false);
                }}
              >
                {t('tutor.rejectSend')}
              </Button>
            </>
          }
        >
          <label htmlFor={`rej-${r.id}`} className="mb-1.5 block font-titular text-[14px] font-bold text-grafito-900">{t('tutor.rejectReason')}</label>
          <textarea id={`rej-${r.id}`} data-autofocus rows={4} className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('tutor.rejectPlaceholder')} />
        </Dialog>
      )}
    </article>
  );
}

/** Tarjeta de alumno al estilo de las tarjetas por deporte de ess.school */
function StudentCard({ s, onOpen }: { s: Student; onOpen: () => void }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const now = useNow();
  const events = useStore((st) => st.events);
  const pending = useStore((st) => st.requests.filter((r) => r.studentId === s.id && r.status === 'pending').length);
  const next = expandAll(events.filter((e) => e.status !== 'cancelled' && e.kind !== 'curfew'), now, thisWeek(now).to, s.id).find((i) => i.end > now);
  return (
    <article className="group flex flex-col overflow-hidden rounded-foto border border-linea bg-blanco">
      <div className="on-dark relative h-32 overflow-hidden bg-grafito-900">
        <img src={SPORT_IMAGE[s.sport]} alt="" aria-hidden className="size-full object-cover transition-transform duration-500 ease-salida group-hover:scale-105" loading="lazy" />
        <div aria-hidden className="hero-veil absolute inset-0" />
        <span className="absolute left-4 top-3 font-titular text-rotulo font-bold uppercase tracking-rotulo text-amarillo">{t(`sports.${s.sport}`)}</span>
        {pending > 0 && (
          <span className="absolute right-3 top-3 rounded-pastilla bg-coral-600 px-2.5 py-1 font-titular text-micro font-bold text-marfil">{t('tutor.pendingBadge', { count: pending })}</span>
        )}
        <div className="absolute bottom-3 left-4 flex items-center gap-3">
          <Avatar student={s} className="ring-2 ring-marfil" />
          <h3 className="font-titular text-titular-s font-extrabold text-marfil">{fullName(s)}</h3>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <p className="text-[14px] text-grafito">
          {t('tutor.age', { age: s.age })} · {t(`countries.${s.countryKey}`)} · {t(`schools.${s.schoolKey}`)} · {s.residence ? t('tutor.residenceYes') : t('tutor.residenceNo')}
        </p>
        <div className="rounded-boton bg-marfil-200 px-3 py-2">
          <Rotulo className="text-grafito-500">{t('tutor.nextUp')}</Rotulo>
          {next ? (
            <p className="mt-0.5 text-[14px] text-grafito-900">
              <span className="font-titular font-bold">{fmt.relativeDay(next.start)} {fmt.time(next.start)}</span> · {eventTitle(t, next.event)}
            </p>
          ) : (
            <p className="mt-0.5 text-[14px] text-grafito-500">{t('tutor.nothingNext')}</p>
          )}
        </div>
        <button type="button" onClick={onOpen} className="mt-auto inline-flex items-center gap-1.5 self-start font-titular text-[14px] font-bold text-coral-600 underline underline-offset-4 hover:text-coral-700">
          {t('tutor.openCalendar')} <ArrowRight aria-hidden className="size-4" />
        </button>
      </div>
    </article>
  );
}

export function StaffCalendar({ students, by, initialStudent }: { students: Student[]; by: 'tutor' | 'coordination'; initialStudent?: string }) {
  const { t } = useTranslation();
  const [studentId, setStudentId] = useState(initialStudent ?? students[0].id);
  const [click, setClick] = useState<CalendarClick | null>(null);
  const [schedule, setSchedule] = useState(false);
  const [fixed, setFixed] = useState(false);
  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor="cal-student" className="font-titular text-rotulo font-bold uppercase tracking-rotulo text-grafito-500">{t('calendar.studentPicker')}</label>
          <select id="cal-student" className={`${inputClass} !w-auto min-w-64 font-titular font-bold`} value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            {students.map((s) => <option key={s.id} value={s.id}>{fullName(s)} · {t(`sports.${s.sport}`)}</option>)}
          </select>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="outline" className="!border" icon={Repeat} onClick={() => setFixed(true)}>{t('tutor.newFixed')}</Button>
          <Button icon={CalendarPlus} onClick={() => setSchedule(true)}>{t('tutor.schedule')}</Button>
        </div>
      </div>
      <Calendar studentId={studentId} onEventClick={setClick} />
      <EventDialog click={click} onClose={() => setClick(null)} role={by} />
      {schedule && <ScheduleDialog open onClose={() => setSchedule(false)} students={students} initialStudentId={studentId} by={by} />}
      {fixed && <FixedEventDialog open onClose={() => setFixed(false)} students={students} initialStudentIds={[studentId]} by={by} />}
    </section>
  );
}

export function TutorHome({ tutorId }: { tutorId: string }) {
  const { t } = useTranslation();
  const tutor = tutorById(tutorId);
  const students = STUDENTS.filter((s) => s.tutorId === tutorId);
  const ids = students.map((s) => s.id);
  const events = useStore((s) => s.events);
  const requests = useStore((s) => s.requests);
  const changeRequests = useStore((s) => s.changeRequests);
  const allSuggestions = useStore((s) => s.suggestions);
  const markSuggestionsRead = useStore((s) => s.markSuggestionsRead);
  const [tab, setTab] = useState<Tab>('inbox');
  const [tone, setTone] = useState<'all' | 'positive' | 'negative'>('all');
  const [calStudent, setCalStudent] = useState<string | undefined>();

  const mine = requests.filter((r) => ids.includes(r.studentId));
  const pending = mine.filter((r) => r.status === 'pending').sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const waiting = mine.filter((r) => r.status === 'counter');
  const cancels = changeRequests.filter((c) => c.status === 'pending' && ids.includes(c.studentId)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const suggestions = allSuggestions.filter((x) => x.tutorId === tutorId);
  const unreadSuggestions = suggestions.filter((x) => !x.read).length;
  const shownSuggestions = suggestions.filter((x) => tone === 'all' || x.tone === tone);

  // Las sugerencias se marcan como leídas al salir de la pestaña (así se ve cuáles eran nuevas)
  useEffect(() => {
    if (tab !== 'suggestions') return;
    return () => markSuggestionsRead(tutorId);
  }, [tab, tutorId, markSuggestionsRead]);
  const recent = mine.filter((r) => r.status === 'approved' || r.status === 'rejected').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4);
  const { from, to } = thisWeek();
  const weekAppts = appointmentsIn(events, from, to, ids).length;
  const fmt = useFmt();

  return (
    <>
      <Hero
        image="img/together.jpg"
        rotulo={`${t('tutor.hello', { name: tutor.name.split(' ')[0] })} · ${t('roles.tutor')}`}
        title={t('tutor.heroTitle')}
        accent={t('tutor.heroAccent')}
        sub={t('tutor.heroSub')}
      >
        <div className="grid max-w-3xl grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          <HeroStat value={pending.length} label={t('tutor.kpiPending')} />
          <HeroStat value={cancels.length} label={t('tutor.kpiCancel')} />
          <HeroStat value={weekAppts} label={t('tutor.kpiWeek')} />
          <HeroStat value={students.length} label={t('tutor.kpiStudents')} />
        </div>
      </Hero>

      <div className="mx-auto max-w-contenedor px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <Tabs
          className="mb-8"
          label={t('roles.tutor')}
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'inbox', label: t('tutor.tabs.inbox'), badge: pending.length + cancels.length },
            { value: 'suggestions', label: t('tutor.tabs.suggestions'), badge: unreadSuggestions },
            { value: 'students', label: t('tutor.tabs.students') },
            { value: 'calendar', label: t('tutor.tabs.calendar') },
          ]}
        />

        {tab === 'inbox' && (
          <div id="panel-inbox" role="tabpanel" aria-labelledby="tab-inbox" className="grid gap-10 lg:grid-cols-12">
            <div className="flex flex-col gap-8 lg:col-span-8">
              <section>
                <SectionTitle title={t('tutor.inboxTitle')} />
                {pending.length === 0 && cancels.length === 0 ? (
                  <div className="rounded-panel border border-dashed border-trazo">
                    <EmptyState icon={Inbox} title={t('tutor.inboxEmpty')} hint={t('tutor.inboxEmptyHint')} />
                  </div>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {pending.map((r) => <li key={r.id}><TutorRequestCard r={r} /></li>)}
                  </ul>
                )}
              </section>
              {cancels.length > 0 && (
                <section>
                  <SectionTitle title={t('change.listTitle')} />
                  <ul className="flex flex-col gap-3">
                    {cancels.map((c) => <li key={c.id}><ChangeRequestCard cr={c} mode="tutor" /></li>)}
                  </ul>
                </section>
              )}
            </div>
            <aside className="flex flex-col gap-8 lg:col-span-4">
              {waiting.length > 0 && (
                <section>
                  <h2 className="mb-3 font-titular text-titular-s font-extrabold text-grafito-900">{t('status.counter')}</h2>
                  <ul className="flex flex-col gap-3">{waiting.map((r) => <li key={r.id}><TutorRequestCard r={r} /></li>)}</ul>
                </section>
              )}
              <section>
                <h2 className="mb-3 font-titular text-titular-s font-extrabold text-grafito-900">{t('tutor.recent')}</h2>
                <ul className="flex flex-col divide-y divide-linea rounded-panel border border-linea bg-blanco">
                  {recent.map((r) => {
                    const s = studentById(r.studentId);
                    return (
                      <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                        <Avatar student={s} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-titular text-[14px] font-bold text-grafito-900">{fullName(s)}</p>
                          <p className="truncate text-micro text-grafito-500">{t(`services.${r.service}`)} · {fmt.ago(parseISO(r.updatedAt))}</p>
                        </div>
                        <StatusBadge status={r.status} />
                      </li>
                    );
                  })}
                </ul>
              </section>
            </aside>
          </div>
        )}

        {tab === 'suggestions' && (
          <section id="panel-suggestions" role="tabpanel" aria-labelledby="tab-suggestions" className="max-w-3xl">
            <SectionTitle
              title={t('sug.listTitle')}
              sub={t('sug.listSub')}
              action={
                <Segmented
                  label={t('sug.listTitle')}
                  value={tone}
                  onChange={setTone}
                  options={[
                    { value: 'all', label: t('sug.filterAll') },
                    { value: 'positive', label: t('sug.positive') },
                    { value: 'negative', label: t('sug.negative') },
                  ]}
                />
              }
            />
            {shownSuggestions.length === 0 ? (
              <div className="rounded-panel border border-dashed border-trazo">
                <EmptyState icon={MessageSquareHeart} title={t('sug.empty')} hint={t('sug.emptyHint')} />
              </div>
            ) : (
              <ul className="flex flex-col gap-3">
                {shownSuggestions.map((x) => <li key={x.id}><SuggestionCard s={x} /></li>)}
              </ul>
            )}
          </section>
        )}

        {tab === 'students' && (
          <section id="panel-students" role="tabpanel" aria-labelledby="tab-students">
            <SectionTitle title={t('tutor.myStudents')} />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {students.map((s) => (
                <StudentCard key={s.id} s={s} onOpen={() => { setCalStudent(s.id); setTab('calendar'); }} />
              ))}
            </div>
          </section>
        )}

        {tab === 'calendar' && (
          <div id="panel-calendar" role="tabpanel" aria-labelledby="tab-calendar">
            <StaffCalendar key={calStudent} students={students} by="tutor" initialStudent={calStudent} />
          </div>
        )}
      </div>
    </>
  );
}
