import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarDays, CalendarPlus, DoorOpen, FolderOpen, MessageCircle, MessagesSquare } from 'lucide-react';
import { useStore } from '../store/useStore';
import { SPORT_IMAGE, studentById, tutorById } from '../data/catalog';
import { fmtHours, hoursByArea, isOpenRequest, thisWeek } from '../lib/stats';
import { Hero, HeroStat } from '../components/Hero';
import { AREAS, AREA_ICON, Button, PillNav, Tabs } from '../components/ui';
import { ChatView, useUnread } from '../components/Chat';
import { PermissionForm, PermissionList, permissionStatus } from '../components/Permissions';
import { DocsFolder } from '../components/Documents';
import { WellbeingCheckin } from '../components/Wellbeing';
import { SurveyBanner } from '../components/Survey';
import type { ChatChannel } from '../types';
import { Calendar } from '../components/common';
import { MyDay } from '../components/MyDay';
import { RequestList } from '../components/RequestList';
import { RequestWizard } from '../components/RequestWizard';
import { EventDialog } from '../components/EventDialog';
import type { CalendarClick } from '../components/PlannerCalendar';

type Tab = 'myDay' | 'calendar' | 'requests';
type Section = 'week' | 'messages' | 'permissions' | 'documents';

export function StudentHome({ studentId }: { studentId: string }) {
  const { t, i18n } = useTranslation();
  const student = studentById(studentId);
  const tutor = tutorById(student.tutorId);
  const events = useStore((s) => s.events);
  const requests = useStore((s) => s.requests);
  const [tab, setTab] = useState<Tab>('myDay');
  const [section, setSection] = useState<Section>('week');
  const [channel, setChannel] = useState<ChatChannel>('group');
  const [permForm, setPermForm] = useState(false);
  const reader = `student:${studentId}`;
  const unread = useUnread(reader, 'student', studentId, ['group', 'tutor']);
  const pendingPerms = useStore((s) => s.permissions.filter((p) => p.studentId === studentId && permissionStatus(p) === 'pending').length);
  const [wizard, setWizard] = useState(false);
  const [click, setClick] = useState<CalendarClick | null>(null);
  const [focus, setFocus] = useState<Date | null>(null);

  const { from, to } = thisWeek();
  const hours = hoursByArea(events, studentId, from, to);
  const changeRequests = useStore((s) => s.changeRequests);
  const openCount =
    requests.filter((r) => r.studentId === studentId && isOpenRequest(r)).length +
    changeRequests.filter((c) => c.studentId === studentId && c.status === 'pending').length;

  const go = (s: Section) => {
    setSection(s);
    requestAnimationFrame(() => document.getElementById('sections')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const writeTutor = () => {
    setChannel('tutor');
    go('messages');
  };

  const showRequests = () => {
    setSection('week');
    setTab('requests');
    requestAnimationFrame(() => document.getElementById('requests')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const panel = (name: Tab) => ({
    id: `panel-${name}`,
    role: 'tabpanel' as const,
    'aria-labelledby': `tab-${name}`,
    className: tab === name ? '' : 'hidden lg:block',
  });

  return (
    <>
      <Hero
        image={SPORT_IMAGE[student.sport]}
        rotulo={`${t('student.hello', { name: student.firstName })} · ${t(`sports.${student.sport}`)} · ${t(`schools.${student.schoolKey}`)}`}
        title={t('student.heroTitle')}
        accent={t('student.heroAccent')}
        sub={t('student.heroSub')}
        actions={
          <>
            <Button size="lg" icon={CalendarPlus} onClick={() => setWizard(true)}>{t('student.requestCta')}</Button>
            <Button size="lg" variant="outlineLight" icon={MessageCircle} onClick={writeTutor}>{t('student.writeTutor')}</Button>
            <Button size="lg" variant="outlineLight" icon={DoorOpen} onClick={() => setPermForm(true)}>{t('permissions.new')}</Button>
          </>
        }
      >
        <div>
          <p className="mb-2 font-titular text-rotulo font-bold uppercase tracking-rotulo text-marfil/80">
            {t('student.weekHours')} · {t('student.tutorLabel', { name: tutor.name })}
          </p>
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
        </div>
      </Hero>

      <div id="sections" className="mx-auto max-w-contenedor scroll-mt-24 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <PillNav
          label={t('nav.sections')}
          value={section}
          onChange={setSection}
          items={[
            { value: 'week', label: t('nav.week'), icon: CalendarDays, badge: openCount },
            { value: 'messages', label: t('nav.messages'), icon: MessagesSquare, badge: unread },
            { value: 'permissions', label: t('nav.permissions'), icon: DoorOpen, badge: pendingPerms },
            { value: 'documents', label: t('nav.documents'), icon: FolderOpen },
          ]}
        />
        <div className="mt-6">
        {section === 'messages' && <ChatView studentId={studentId} me="student" reader={reader} initialChannel={channel} />}
        {section === 'permissions' && <PermissionList studentId={studentId} viewer="student" />}
        {section === 'documents' && <DocsFolder studentId={studentId} viewer="student" />}
        {section === 'week' && (
        <>
        <div className="mb-6 flex flex-col gap-3">
          <WellbeingCheckin studentId={studentId} />
          <SurveyBanner who={reader} audience="student" />
        </div>
        <Tabs
          className="mb-6 lg:hidden"
          label={t('student.tabs.calendar')}
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'myDay', label: t('student.tabs.myDay') },
            { value: 'calendar', label: t('student.tabs.calendar') },
            { value: 'requests', label: t('student.tabs.requests'), badge: openCount },
          ]}
        />
        <div className="grid gap-8 lg:grid-cols-12">
          <div {...panel('calendar')} className={`${panel('calendar').className} lg:col-span-8`}>
            <Calendar studentId={studentId} onEventClick={setClick} onRequestClick={showRequests} focusDate={focus} />
          </div>
          <aside className="flex flex-col gap-8 lg:col-span-4">
            <div {...panel('myDay')}>
              <MyDay studentId={studentId} onEventClick={setClick} compact />
            </div>
            <div {...panel('requests')}>
              <div id="requests" className="scroll-mt-28" />
              <RequestList studentId={studentId} onNew={() => setWizard(true)} onShowDate={(d) => { setFocus(d); setTab('calendar'); }} />
            </div>
          </aside>
        </div>
        </>
        )}
        </div>
      </div>

      <RequestWizard open={wizard} onClose={() => setWizard(false)} studentId={studentId} />
      <EventDialog click={click} onClose={() => setClick(null)} role="student" />
      {permForm && <PermissionForm studentId={studentId} onClose={() => setPermForm(false)} />}
    </>
  );
}
