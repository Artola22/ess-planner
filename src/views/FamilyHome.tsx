import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarDays, DoorOpen, Eye, FileBarChart, FolderOpen, MessageCircle, MessagesSquare, Trophy, Wallet } from 'lucide-react';
import { useStore } from '../store/useStore';
import { SPORT_IMAGE, studentById, tutorById } from '../data/catalog';
import { expandAll } from '../lib/time';
import { appointmentsIn, fmtHours, hoursByArea, thisWeek } from '../lib/stats';
import { eventTitle, useFmt } from '../lib/format';
import { Hero, HeroStat } from '../components/Hero';
import { AREAS, AREA_ICON, AreaPill, Button, Card, EmptyState, PillNav, Rotulo, Tabs } from '../components/ui';
import { ChatView, useUnread } from '../components/Chat';
import { PermissionList, permissionStatus } from '../components/Permissions';
import { DocsFolder } from '../components/Documents';
import { FamilyPayments, payStatus } from '../components/Payments';
import { TermReport } from '../components/Report';
import { SurveyBanner } from '../components/Survey';
import { Calendar } from '../components/common';
import { MyDay } from '../components/MyDay';
import { RequestList } from '../components/RequestList';
import { EventDialog } from '../components/EventDialog';
import type { CalendarClick } from '../components/PlannerCalendar';

type Tab = 'week' | 'calendar' | 'requests';
type Section = 'summary' | 'permissions' | 'messages' | 'documents' | 'payments' | 'report';

export function FamilyHome({ studentId }: { studentId: string }) {
  const { t, i18n } = useTranslation();
  const fmt = useFmt();
  const student = studentById(studentId);
  const tutor = tutorById(student.tutorId);
  const events = useStore((s) => s.events);
  const [tab, setTab] = useState<Tab>('week');
  const [section, setSection] = useState<Section>('summary');
  const reader = `family:${studentId}`;
  const unread = useUnread(reader, 'family', studentId, ['group']);
  const myPending = useStore((s) => s.permissions.filter((p) => p.studentId === studentId && p.family === 'pending' && permissionStatus(p) === 'pending').length);
  const overdue = useStore((s) => s.payments.filter((p) => p.studentId === studentId && payStatus(p) === 'overdue').length);
  const go = (x: Section) => {
    setSection(x);
    requestAnimationFrame(() => document.getElementById('sections')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const [click, setClick] = useState<CalendarClick | null>(null);

  const { from, to } = thisWeek();
  const hours = hoursByArea(events, studentId, from, to);
  const appts = appointmentsIn(events, from, to, [studentId]);
  const highlights = expandAll(events.filter((e) => ['match', 'exam', 'outing', 'activity'].includes(e.kind)), from, to, studentId);
  const total = hours.sport + hours.education + hours.residence || 1;

  const panel = (name: Tab) => ({ id: `panel-${name}`, role: 'tabpanel' as const, 'aria-labelledby': `tab-${name}`, className: tab === name ? '' : 'hidden lg:block' });

  return (
    <>
      <Hero
        image={SPORT_IMAGE[student.sport]}
        rotulo={t('family.heroRotulo', { name: student.firstName })}
        title={t('family.heroTitle', { name: student.firstName })}
        accent={t('family.heroAccent')}
        sub={t('family.heroSub')}
      >
        <div className="grid max-w-2xl grid-cols-3 gap-2 sm:gap-3">
          {AREAS.map((a) => {
            const Icon = AREA_ICON[a];
            return (
              <HeroStat
                key={a}
                value={t('student.hours', { value: fmtHours(hours[a], i18n.language) })}
                label={t(`areas.${a}`)}
                icon={<Icon aria-hidden className={{ sport: 'size-5 text-coral-300', education: 'size-5 text-marfil/80', residence: 'size-5 text-amarillo' }[a]} />}
              />
            );
          })}
        </div>
      </Hero>

      <div id="sections" className="mx-auto max-w-contenedor scroll-mt-24 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <PillNav
          label={t('nav.sections')}
          value={section}
          onChange={setSection}
          items={[
            { value: 'summary', label: t('nav.summary'), icon: CalendarDays },
            { value: 'permissions', label: t('nav.permissions'), icon: DoorOpen, badge: myPending },
            { value: 'messages', label: t('nav.messages'), icon: MessagesSquare, badge: unread },
            { value: 'documents', label: t('nav.documents'), icon: FolderOpen },
            { value: 'payments', label: t('nav.payments'), icon: Wallet, badge: overdue },
            { value: 'report', label: t('nav.report'), icon: FileBarChart },
          ]}
        />
        <div className="mt-6">
        {section === 'permissions' && <PermissionList studentId={studentId} viewer="family" />}
        {section === 'messages' && <ChatView studentId={studentId} me="family" reader={reader} />}
        {section === 'documents' && <DocsFolder studentId={studentId} viewer="family" />}
        {section === 'payments' && <FamilyPayments studentId={studentId} />}
        {section === 'report' && <TermReport studentId={studentId} />}
        {section === 'summary' && (
        <>
        <div className="mb-5 flex flex-col gap-3">
          <SurveyBanner who={reader} audience="family" />
          <p className="inline-flex items-center gap-2 self-start rounded-pastilla bg-marfil-200 px-3 py-1.5 font-titular text-[13px] font-bold text-grafito">
            <Eye aria-hidden className="size-4" /> {t('family.readOnly')}
          </p>
        </div>
        <Tabs
          className="mb-6 lg:hidden"
          label={t('roles.family')}
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'week', label: t('family.tabs.week') },
            { value: 'calendar', label: t('family.tabs.calendar') },
            { value: 'requests', label: t('family.tabs.requests') },
          ]}
        />
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="flex flex-col gap-8 lg:col-span-8">
            <div {...panel('week')}>
              <div className="grid gap-4 md:grid-cols-2">
                <Card className="p-5">
                  <h2 className="mb-3 font-titular text-titular-s font-extrabold text-grafito-900">{t('family.highlights')}</h2>
                  {highlights.length === 0 ? (
                    <EmptyState icon={Trophy} title={t('family.noHighlights')} />
                  ) : (
                    <ul className="flex flex-col gap-3">
                      {highlights.map((i) => (
                        <li key={i.key}>
                          <button type="button" onClick={() => setClick({ event: i.event, start: i.start, end: i.end, studentId })} className="flex w-full items-start gap-3 rounded-boton p-1 text-left hover:bg-marfil-200">
                            <span className="w-14 shrink-0 text-center">
                              <span className="block font-titular text-[11px] font-bold uppercase tracking-etiqueta text-grafito-500">{fmt.weekdayShort(i.start)}</span>
                              <span className="block font-titular text-[24px] font-extrabold leading-none text-grafito-900">{fmt.dayNum(i.start)}</span>
                            </span>
                            <span className="min-w-0">
                              <span className="block font-titular text-[14.5px] font-bold text-grafito-900">{eventTitle(t, i.event)}</span>
                              <span className="mt-0.5 flex items-center gap-2 text-micro text-grafito-500">
                                {fmt.range(i.start, i.end)} <AreaPill area={i.event.area} size="sm" />
                              </span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
                <Card className="flex flex-col gap-4 p-5">
                  <div>
                    <h2 className="font-titular text-titular-s font-extrabold text-grafito-900">{t('family.appointmentsWeek')}</h2>
                    <p className="mt-1 font-titular text-[44px] font-extrabold leading-none tracking-display text-coral-600">{appts.length}</p>
                  </div>
                  <ul className="flex flex-col gap-1.5 text-[14px]">
                    {appts.slice(0, 4).map((i) => (
                      <li key={i.key} className="flex justify-between gap-2">
                        <span className="truncate text-grafito-900">{eventTitle(t, i.event)}</span>
                        <span className="shrink-0 text-grafito-500">{fmt.dayShort(i.start)}</span>
                      </li>
                    ))}
                  </ul>
                  <div aria-hidden className="mt-auto flex h-3 overflow-hidden rounded-pastilla">
                    {AREAS.map((a) => (
                      <span key={a} style={{ width: `${(hours[a] / total) * 100}%` }} className={{ sport: 'bg-area-sport-solid', education: 'bg-area-education-solid', residence: 'bg-area-residence-solid' }[a]} />
                    ))}
                  </div>
                </Card>
              </div>
            </div>
            <div {...panel('calendar')}>
              <Calendar studentId={studentId} onEventClick={setClick} showRequests={false} />
            </div>
          </div>
          <aside className="flex flex-col gap-8 lg:col-span-4">
            <div className={tab === 'week' ? '' : 'hidden lg:block'}>
              <div className="flex flex-col gap-6">
                <Card className="p-5">
                  <Rotulo className="text-grafito-500">{t('family.tutorCard')}</Rotulo>
                  <p className="mt-1 font-titular text-titular-m font-extrabold text-grafito-900">{tutor.name}</p>
                  <p className="mt-2 text-[14.5px] text-grafito">{t('family.tutorCardBody')}</p>
                  <Button variant="dark" size="sm" icon={MessageCircle} className="mt-4" onClick={() => go('messages')}>{t('family.writeTutor')}</Button>
                </Card>
                <MyDay studentId={studentId} onEventClick={setClick} title={t('myDay.titleOf', { name: student.firstName })} compact />
              </div>
            </div>
            <div {...panel('requests')}>
              <RequestList studentId={studentId} readOnly title={t('requests.titleOf', { name: student.firstName })} />
            </div>
          </aside>
        </div>
        </>
        )}
        </div>
      </div>
      <EventDialog click={click} onClose={() => setClick(null)} role="family" />
    </>
  );
}
