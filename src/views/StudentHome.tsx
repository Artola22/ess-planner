import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarPlus } from 'lucide-react';
import { useStore } from '../store/useStore';
import { SPORT_IMAGE, studentById, tutorById } from '../data/catalog';
import { fmtHours, hoursByArea, thisWeek } from '../lib/stats';
import { Hero, HeroStat } from '../components/Hero';
import { AREAS, AREA_ICON, Button, Tabs } from '../components/ui';
import { Calendar } from '../components/common';
import { MyDay } from '../components/MyDay';
import { RequestList } from '../components/RequestList';
import { RequestWizard } from '../components/RequestWizard';
import { EventDialog } from '../components/EventDialog';
import type { CalendarClick } from '../components/PlannerCalendar';

type Tab = 'myDay' | 'calendar' | 'requests';

export function StudentHome({ studentId }: { studentId: string }) {
  const { t, i18n } = useTranslation();
  const student = studentById(studentId);
  const tutor = tutorById(student.tutorId);
  const events = useStore((s) => s.events);
  const requests = useStore((s) => s.requests);
  const [tab, setTab] = useState<Tab>('myDay');
  const [wizard, setWizard] = useState(false);
  const [click, setClick] = useState<CalendarClick | null>(null);
  const [focus, setFocus] = useState<Date | null>(null);

  const { from, to } = thisWeek();
  const hours = hoursByArea(events, studentId, from, to);
  const changeRequests = useStore((s) => s.changeRequests);
  const openCount =
    requests.filter((r) => r.studentId === studentId && (r.status === 'counter' || r.status === 'pending')).length +
    changeRequests.filter((c) => c.studentId === studentId && c.status === 'pending').length;

  const showRequests = () => {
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
            <Button size="lg" variant="outlineLight" onClick={showRequests}>
              {t('student.tabs.requests')}
              {openCount > 0 && <span className="grid min-w-6 place-items-center rounded-pastilla bg-amarillo px-1.5 text-[13px] leading-6 text-grafito-900">{openCount}</span>}
            </Button>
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

      <div className="mx-auto max-w-contenedor px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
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
      </div>

      <RequestWizard open={wizard} onClose={() => setWizard(false)} studentId={studentId} />
      <EventDialog click={click} onClose={() => setClick(null)} role="student" />
    </>
  );
}
