import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import dayGridPlugin from '@fullcalendar/daygrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import esLocale from '@fullcalendar/core/locales/es';
import enGbLocale from '@fullcalendar/core/locales/en-gb';
import frLocale from '@fullcalendar/core/locales/fr';
import deLocale from '@fullcalendar/core/locales/de';
import itLocale from '@fullcalendar/core/locales/it';
import type { DatesSetArg, EventClickArg, EventContentArg, EventInput, EventMountArg } from '@fullcalendar/core';
import { addDays, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { CalendarX2, ChevronLeft, ChevronRight, EyeOff } from 'lucide-react';
import clsx from 'clsx';
import { useStore } from '../store/useStore';
import { expandAll, weekStart } from '../lib/time';
import { eventTitle } from '../lib/format';
import { SERVICE_AREA } from '../data/catalog';
import type { AppointmentRequest, PlannerEvent } from '../types';
import { useMediaQuery } from '../lib/useMediaQuery';
import { EmptyState, IconButton, Segmented, Button } from './ui';
import { AreaFilter } from './AreaFilter';
import { MonthOverview } from './MonthOverview';
import { CalendarExport } from './CalendarExport';

type ViewName = 'timeGridDay' | 'timeGridWeek' | 'dayGridMonth' | 'listWeek';

export interface CalendarClick {
  event: PlannerEvent;
  start: Date;
  end: Date;
  /** Alumno de cuyo calendario sale el clic */
  studentId?: string;
}

export default function PlannerCalendar({
  studentId,
  onEventClick,
  onRequestClick,
  focusDate,
  showRequests = true,
}: {
  studentId: string;
  onEventClick: (c: CalendarClick) => void;
  onRequestClick?: (r: AppointmentRequest) => void;
  focusDate?: Date | null;
  showRequests?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const events = useStore((s) => s.events);
  const requests = useStore((s) => s.requests);
  const changeRequests = useStore((s) => s.changeRequests);
  const areas = useStore((s) => s.areas);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const ref = useRef<FullCalendar>(null);
  const [view, setView] = useState<ViewName>(isDesktop ? 'timeGridWeek' : 'timeGridDay');
  const [title, setTitle] = useState('');
  const [monthStart, setMonthStart] = useState(() => new Date());
  const [range, setRange] = useState(() => ({ start: addDays(weekStart(new Date()), -7), end: addDays(weekStart(new Date()), 14) }));

  const viewOptions: { value: ViewName; label: string }[] = isDesktop
    ? [
        { value: 'timeGridDay', label: t('calendar.day') },
        { value: 'timeGridWeek', label: t('calendar.week') },
        { value: 'dayGridMonth', label: t('calendar.month') },
        { value: 'listWeek', label: t('calendar.list') },
      ]
    : [
        { value: 'timeGridDay', label: t('calendar.day') },
        { value: 'listWeek', label: t('calendar.list') },
        { value: 'dayGridMonth', label: t('calendar.month') },
      ];

  // Al pasar de ordenador a móvil (o al revés), usar la vista por defecto de cada tamaño
  useEffect(() => {
    const next: ViewName = isDesktop ? 'timeGridWeek' : 'timeGridDay';
    setView(next);
    ref.current?.getApi().changeView(next);
  }, [isDesktop]);

  useEffect(() => {
    if (focusDate) ref.current?.getApi().gotoDate(focusDate);
  }, [focusDate]);

  // Si el calendario se monta en una pestaña oculta (móvil), recalcular su tamaño al mostrarse
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => ref.current?.getApi().updateSize());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const instances = useMemo(() => expandAll(events, range.start, range.end, studentId), [events, range, studentId]);
  const now = new Date();

  const fcEvents: EventInput[] = useMemo(() => {
    // Apariciones con una petición de cambio o cancelación pendiente: se marcan con rayas
    const pendingChange = new Set(
      changeRequests.filter((c) => c.status === 'pending' && c.studentId === studentId).map((c) => `${c.eventId}@${parseISO(c.instanceStart).getTime()}`),
    );
    const list: EventInput[] = instances
      .filter((i) => areas[i.event.area])
      .map((i) => ({
        id: i.key,
        title: eventTitle(t, i.event),
        start: i.start,
        end: i.end,
        classNames: [
          `ev-${i.event.area}`,
          i.event.status ? `ev-${i.event.status}` : '',
          i.end < now ? 'ev-past' : '',
          pendingChange.has(`${i.event.id}@${i.start.getTime()}`) ? 'ev-changePending' : '',
        ].filter(Boolean),
        extendedProps: { eventId: i.event.id, area: i.event.area, status: i.event.status, kind: i.event.kind, locationId: i.event.locationId },
      }));
    if (showRequests) {
      for (const r of requests) {
        if (r.studentId !== studentId) continue;
        const area = SERVICE_AREA[r.service];
        if (!areas[area]) continue;
        const slots = r.status === 'pending' ? r.slots : r.status === 'choosing' ? r.options ?? [] : r.status === 'chosen' && r.chosenSlot ? [r.chosenSlot] : [];
        slots.forEach((s, idx) =>
          list.push({
            id: `ghost:${r.id}:${idx}`,
            title: `${t('calendar.requested')} · ${t(`services.${r.service}`)}`,
            start: parseISO(s.start),
            end: parseISO(s.end),
            classNames: ['ev-ghost', `ev-${area}`],
            extendedProps: { requestId: r.id, area, ghost: true },
          }),
        );
      }
    }
    return list;
  }, [instances, areas, requests, changeRequests, studentId, showRequests, i18n.language]);

  // Referencias estables: FullCalendar vuelve a dibujar si cambian las funciones u objetos que recibe.
  const latest = useRef({ instances, requests, onEventClick, onRequestClick, t, studentId });
  latest.current = { instances, requests, onEventClick, onRequestClick, t, studentId };

  const handleClick = useCallback((id: string, props: Record<string, unknown>) => {
    const l = latest.current;
    if (props.ghost) {
      const r = l.requests.find((x) => x.id === props.requestId);
      if (r && l.onRequestClick) l.onRequestClick(r);
      return;
    }
    const inst = l.instances.find((i) => i.key === id);
    if (inst) l.onEventClick({ event: inst.event, start: inst.start, end: inst.end, studentId: l.studentId });
  }, []);

  const opts = useMemo(
    () => ({
      plugins: [timeGridPlugin, dayGridPlugin, listPlugin, interactionPlugin],
      locales: [esLocale, enGbLocale, frLocale, deLocale, itLocale],
      slotLabelFormat: { hour: '2-digit', minute: '2-digit', hour12: false } as const,
      eventTimeFormat: { hour: '2-digit', minute: '2-digit', hour12: false } as const,
      dayHeaderDay: { weekday: 'long', day: 'numeric', month: 'long' } as const,
      dayHeaderWeek: { weekday: 'short', day: 'numeric' } as const,
      listDayFormat: { weekday: 'long', day: 'numeric', month: 'long' } as const,
    }),
    [],
  );

  const eventContent = useCallback((arg: EventContentArg) => <EventChip arg={arg} />, []);
  const noEventsContent = useCallback(
    () => <EmptyState icon={CalendarX2} title={latest.current.t('calendar.noEvents')} hint={latest.current.t('calendar.noEventsHint')} />,
    [],
  );
  const eventClick = useCallback((info: EventClickArg) => {
    info.jsEvent.preventDefault();
    handleClick(info.event.id, info.event.extendedProps);
  }, [handleClick]);
  const eventDidMount = useCallback((info: EventMountArg) => {
    const el = info.el;
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', latest.current.t('a11y.eventDetails', { title: info.event.title }));
    el.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleClick(info.event.id, info.event.extendedProps);
      }
    };
  }, [handleClick]);
  const datesSet = useCallback((arg: DatesSetArg) => {
    const title = arg.view.title.charAt(0).toUpperCase() + arg.view.title.slice(1);
    setTitle((prev) => (prev === title ? prev : title));
    setMonthStart((prev) => (prev.getTime() === arg.view.currentStart.getTime() ? prev : arg.view.currentStart));
    setRange((prev) => (prev.start.getTime() === arg.start.getTime() && prev.end.getTime() === arg.end.getTime() ? prev : { start: arg.start, end: arg.end }));
  }, []);

  const allHidden = !areas.sport && !areas.education && !areas.residence;
  const api = () => ref.current?.getApi();

  return (
    <div className="planner-cal" ref={box}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <IconButton label={t('calendar.prev')} icon={ChevronLeft} onClick={() => api()?.prev()} />
          <IconButton label={t('calendar.next')} icon={ChevronRight} onClick={() => api()?.next()} />
          <Button variant="outline" size="sm" className="ml-1 !border" onClick={() => api()?.today()}>
            {t('calendar.today')}
          </Button>
          <h3 aria-live="polite" className="ml-3 font-titular text-titular-s font-extrabold tracking-ajustado text-grafito-900 sm:text-titular-m">
            {title}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        <CalendarExport studentId={studentId} />
        <Segmented
          label={t('calendar.views')}
          options={viewOptions}
          value={view}
          onChange={(v) => {
            setView(v);
            api()?.changeView(v);
          }}
        />
        </div>
      </div>
      <AreaFilter className="mb-4" />

      {allHidden ? (
        <div className="rounded-panel border border-linea">
          <EmptyState icon={EyeOff} title={t('calendar.allHidden')} />
        </div>
      ) : null}
      {view === 'dayGridMonth' && !allHidden && (
        <MonthOverview
          monthStart={monthStart}
          instances={instances.filter((i) => areas[i.event.area])}
          changeRequests={changeRequests}
          studentId={studentId}
          onPickDay={(d) => {
            setView('timeGridDay');
            api()?.changeView('timeGridDay', d);
          }}
        />
      )}
      <div className={clsx((allHidden || view === 'dayGridMonth') && 'hidden')}>
        <FullCalendar
          ref={ref}
          plugins={opts.plugins}
          initialView={view}
          locales={opts.locales}
          locale={i18n.language === 'en' ? 'en-gb' : i18n.language}
          firstDay={1}
          headerToolbar={false}
          allDaySlot={false}
          nowIndicator
          slotMinTime="07:00:00"
          slotMaxTime="24:00:00"
          scrollTime="07:30:00"
          slotDuration="00:30:00"
          slotLabelFormat={opts.slotLabelFormat}
          eventTimeFormat={opts.eventTimeFormat}
          dayHeaderFormat={view === 'timeGridDay' ? opts.dayHeaderDay : opts.dayHeaderWeek}
          listDayFormat={opts.listDayFormat}
          listDaySideFormat={false}
          height={view === 'listWeek' || view === 'dayGridMonth' || isDesktop ? 'auto' : 620}
          dayMaxEvents={3}
          events={fcEvents}
          eventContent={eventContent}
          noEventsContent={noEventsContent}
          eventClick={eventClick}
          eventDidMount={eventDidMount}
          datesSet={datesSet}
        />
      </div>
    </div>
  );
}

function EventChip({ arg }: { arg: EventContentArg }) {
  const { t } = useTranslation();
  const { event, timeText, view } = arg;
  const loc = event.extendedProps.locationId as string | undefined;
  if (view.type === 'listWeek') {
    return (
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="ev-title font-titular font-bold text-grafito-900">{event.title}</span>
        {event.extendedProps.status && event.extendedProps.status !== 'confirmed' && (
          <span className="text-micro font-semibold text-grafito-500">· {t(`status.${event.extendedProps.status}`)}</span>
        )}
        {loc && <span className="w-full text-micro text-grafito-500">{t(`locations.${loc}`)}</span>}
      </span>
    );
  }
  if (view.type === 'dayGridMonth') {
    return (
      <span className="flex min-w-0 items-center gap-1 overflow-hidden px-1 text-[11.5px] leading-5">
        <span className="font-titular font-bold">{timeText}</span>
        <span className="ev-title truncate">{event.title}</span>
      </span>
    );
  }
  return (
    <span className="flex h-full flex-col overflow-hidden px-1 py-0.5 leading-tight">
      <span className="font-titular text-[11px] font-semibold opacity-90">{timeText}</span>
      <span className="ev-title font-titular text-[12.5px] font-bold">{event.title}</span>
      {loc && <span className="mt-0.5 truncate text-[11px] opacity-85">{t(`locations.${loc}`)}</span>}
    </span>
  );
}
