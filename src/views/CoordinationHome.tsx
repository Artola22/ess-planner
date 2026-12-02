import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PROFESSIONALS, STUDENTS, TUTORS, fullName, tutorById } from '../data/catalog';
import { useStore } from '../store/useStore';
import { isOpenRequest, appointmentsIn, fmtHours, hoursByArea, professionalLoad, thisWeek } from '../lib/stats';
import { Hero, HeroStat } from '../components/Hero';
import { AREAS, AREA_ICON, Card, SectionTitle, Tabs } from '../components/ui';
import { Avatar } from '../components/common';
import { SuggestionCard } from '../components/ChangeRequests';
import { Satisfaction, Watchlist } from '../components/Watchlist';
import { CoordPayments } from '../components/Payments';
import { SurveyResults } from '../components/Survey';
import { currentTerm } from '../lib/term';
import { StaffCalendar } from './TutorHome';

type Tab = 'overview' | 'calendar' | 'payments' | 'surveys';

export function CoordinationHome() {
  const { t, i18n } = useTranslation();
  const events = useStore((s) => s.events);
  const requests = useStore((s) => s.requests);
  const suggestions = useStore((s) => s.suggestions);
  const [tab, setTab] = useState<Tab>('overview');
  const { from, to } = thisWeek();

  const open = requests.filter(isOpenRequest);
  const appts = appointmentsIn(events, from, to).length;
  const pros = PROFESSIONALS.filter((p) => p.service !== 'mentor' && p.service !== 'academicTutoring').map((p) => ({ p, ...professionalLoad(events, p, from, to) }));
  const bookedTotal = pros.reduce((a, x) => a + x.booked, 0);
  const maxBooked = Math.max(...pros.map((x) => x.booked), 1);
  const rows = STUDENTS.map((s) => ({ s, h: hoursByArea(events, s.id, from, to) }));
  const maxTotal = Math.max(...rows.map((r) => r.h.sport + r.h.education + r.h.residence), 1);
  const h = (n: number) => fmtHours(n, i18n.language);

  return (
    <>
      <Hero image="img/clay.jpg" rotulo={t('coord.heroRotulo')} title={t('coord.heroTitle')} accent={t('coord.heroAccent')} sub={t('coord.heroSub')}>
        <div className="grid max-w-3xl grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          <HeroStat value={STUDENTS.length} label={t('coord.kpiStudents')} />
          <HeroStat value={open.length} label={t('coord.kpiPending')} />
          <HeroStat value={appts} label={t('coord.kpiAppointments')} />
          <HeroStat value={t('student.hours', { value: h(bookedTotal) })} label={t('coord.kpiOccupancy')} />
        </div>
      </Hero>

      <div className="mx-auto max-w-contenedor px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <Tabs
          className="mb-8"
          label={t('roles.coordination')}
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'overview', label: t('coord.tabs.overview') },
            { value: 'calendar', label: t('coord.tabs.calendar') },
            { value: 'payments', label: t('nav.payments') },
            { value: 'surveys', label: t('nav.surveys') },
          ]}
        />

        {tab === 'overview' && (
          <div id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" className="grid gap-10 lg:grid-cols-12">
            <div className="grid gap-4 lg:col-span-12 lg:grid-cols-12">
              <div className="lg:col-span-8"><Watchlist /></div>
              <div className="lg:col-span-4"><Satisfaction /></div>
            </div>
            <section className="lg:col-span-8">
              <SectionTitle title={t('coord.balanceTitle')} sub={t('coord.balanceSub')} />
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-[14px]">
                    <thead className="bg-marfil-200">
                      <tr className="font-titular text-[12px] font-bold uppercase tracking-etiqueta text-grafito-500">
                        <th scope="col" className="px-4 py-3">{t('coord.colStudent')}</th>
                        {AREAS.map((a) => {
                          const Icon = AREA_ICON[a];
                          return (
                            <th key={a} scope="col" className="px-3 py-3 text-right">
                              <span className="inline-flex items-center gap-1"><Icon aria-hidden className="size-3.5" />{t(`areas.${a}`)}</span>
                            </th>
                          );
                        })}
                        <th scope="col" className="w-[30%] px-4 py-3">{t('coord.colTotal')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-linea">
                      {rows.map(({ s, h: hh }) => {
                        const total = hh.sport + hh.education + hh.residence;
                        return (
                          <tr key={s.id} className="bg-blanco">
                            <th scope="row" className="px-4 py-3 font-normal">
                              <span className="flex items-center gap-3">
                                <Avatar student={s} size="sm" />
                                <span>
                                  <span className="block font-titular font-bold text-grafito-900">{fullName(s)}</span>
                                  <span className="block text-micro text-grafito-500">{t(`sports.${s.sport}`)} · {tutorById(s.tutorId).name}</span>
                                </span>
                              </span>
                            </th>
                            {AREAS.map((a) => (
                              <td key={a} className="px-3 py-3 text-right font-titular font-bold tabular-nums text-grafito-900">{h(hh[a])}</td>
                            ))}
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <div aria-hidden className="flex h-2.5 flex-1 overflow-hidden rounded-pastilla bg-marfil-200">
                                  <div className="flex h-full" style={{ width: `${(total / maxTotal) * 100}%` }}>
                                    {AREAS.map((a) => (
                                      <span key={a} style={{ width: `${(hh[a] / (total || 1)) * 100}%` }} className={{ sport: 'bg-area-sport-solid', education: 'bg-area-education-solid', residence: 'bg-area-residence-solid' }[a]} />
                                    ))}
                                  </div>
                                </div>
                                <span className="w-14 text-right font-titular text-[13px] font-bold tabular-nums text-grafito-900">{t('student.hours', { value: h(total) })}</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            </section>

            <aside className="flex flex-col gap-10 lg:col-span-4">
              <section>
                <SectionTitle title={t('coord.proTitle')} sub={t('coord.proSub')} />
                <ul className="flex flex-col gap-4">
                  {pros.map(({ p, booked, count }) => (
                    <li key={p.id}>
                      <div className="mb-1 flex items-baseline justify-between gap-2">
                        <span className="font-titular text-[14px] font-bold text-grafito-900">{p.name}</span>
                        <span className="text-micro text-grafito-500">{t('coord.proBooked', { booked: h(booked), count })}</span>
                      </div>
                      <p className="mb-1.5 text-micro text-grafito-500">
                        {t(`services.${p.service}`)}
                        {p.subjects && ` · ${p.subjects.map((s) => t(`subjects.${s}`)).join(', ')}`}
                      </p>
                      <div
                        role="meter"
                        aria-valuemin={0}
                        aria-valuemax={maxBooked}
                        aria-valuenow={booked}
                        aria-label={p.name}
                        className="h-2 overflow-hidden rounded-pastilla bg-marfil-200"
                      >
                        <div className="h-full rounded-pastilla bg-grafito-900" style={{ width: `${(booked / maxBooked) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
              <section>
                <SectionTitle title={t('coord.tutorsTitle')} />
                <ul className="flex flex-col gap-3">
                  {TUTORS.map((tu) => {
                    const ids = STUDENTS.filter((s) => s.tutorId === tu.id).map((s) => s.id);
                    const pend = open.filter((r) => ids.includes(r.studentId)).length;
                    return (
                      <li key={tu.id}>
                        <Card as="div" className="flex items-center justify-between gap-3 bg-blanco p-4">
                          <div>
                            <p className="font-titular font-bold text-grafito-900">{tu.name}</p>
                            <p className="text-micro text-grafito-500">{t('coord.tutorStudents', { count: ids.length })}</p>
                          </div>
                          <span className="rounded-pastilla bg-status-pending-bg px-2.5 py-1 font-titular text-micro font-bold text-status-pending-fg">
                            {t('coord.tutorPending', { count: pend })}
                          </span>
                        </Card>
                      </li>
                    );
                  })}
                </ul>
              </section>
              <section>
                <SectionTitle
                  title={t('sug.coordTitle')}
                  sub={t('sug.coordSub', { pos: suggestions.filter((x) => x.tone === 'positive').length, neg: suggestions.filter((x) => x.tone === 'negative').length })}
                />
                <ul className="flex flex-col gap-3">
                  {suggestions.slice(0, 4).map((x) => <li key={x.id}><SuggestionCard s={x} /></li>)}
                </ul>
              </section>
            </aside>
          </div>
        )}

        {tab === 'payments' && (
          <div id="panel-payments" role="tabpanel" aria-labelledby="tab-payments">
            <SectionTitle title={t('payments.coordTitle')} sub={t('payments.coordSub')} />
            <CoordPayments />
          </div>
        )}

        {tab === 'surveys' && (
          <div id="panel-surveys" role="tabpanel" aria-labelledby="tab-surveys">
            <SectionTitle title={t('survey.resultsTitle', { n: currentTerm().n })} />
            <SurveyResults />
          </div>
        )}

        {tab === 'calendar' && (
          <div id="panel-calendar" role="tabpanel" aria-labelledby="tab-calendar">
            <StaffCalendar students={STUDENTS} by="coordination" />
          </div>
        )}
      </div>
    </>
  );
}
