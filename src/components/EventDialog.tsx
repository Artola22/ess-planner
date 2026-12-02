import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { CalendarClock, Lock, MapPin, MessageSquarePlus, Repeat, StickyNote, Trash2, User, Users, XCircle } from 'lucide-react';
import { parseISO } from 'date-fns';
import { Dialog } from './Dialog';
import { AreaPill, Button, StatusBadge } from './ui';
import { ChangeRequestCard, ChangeRequestForm, SuggestionForm } from './ChangeRequests';
import type { CalendarClick } from './PlannerCalendar';
import { useStore, useToasts } from '../store/useStore';
import { SERVICE_KINDS, fullName, professionalById, studentById } from '../data/catalog';
import { eventNotes, eventTitle, useFmt } from '../lib/format';
import type { Role } from '../types';

function Row({ icon: Icon, label, children }: { icon: typeof MapPin; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-grafito-500" />
      <div className="min-w-0">
        <dt className="font-titular text-rotulo font-bold uppercase tracking-rotulo text-grafito-500">{label}</dt>
        <dd className="mt-0.5 text-grafito-900">{children}</dd>
      </div>
    </div>
  );
}

export function EventDialog({ click, onClose, role }: { click: CalendarClick | null; onClose: () => void; role: Role }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const store = useStore();
  const toast = useToasts((s) => s.push);
  const viewAs = useStore((s) => s.viewAs);
  const [panel, setPanel] = useState<'none' | 'change' | 'suggest'>('none');

  if (!click) return null;
  // Leer siempre la versión más reciente del evento (puede cambiar mientras la ficha está abierta)
  const ev = store.events.find((e) => e.id === click.event.id) ?? click.event;
  const isAppt = SERVICE_KINDS.includes(ev.kind);
  const isPast = click.end < new Date();
  const pro = professionalById(ev.professionalId);
  const confidential = role === 'family' && ev.kind === 'psychology';
  const notes = eventNotes(t, ev);
  const students = ev.studentIds.map(studentById);
  // De qué alumno es este calendario
  const studentId = viewAs?.role === 'student' ? viewAs.studentId : click.studentId ?? (ev.studentIds.length === 1 ? ev.studentIds[0] : undefined);
  const pendingChange = store.changeRequests.find(
    (c) => c.status === 'pending' && c.eventId === ev.id && c.studentId === studentId && parseISO(c.instanceStart).getTime() === click.start.getTime(),
  );
  const isStaff = role === 'tutor' || role === 'coordination';

  const close = () => {
    setPanel('none');
    onClose();
  };

  const accent = (
    <div aria-hidden className={clsx('h-2 w-full', { sport: 'bg-area-sport-solid', education: 'bg-area-education-solid', residence: 'bg-area-residence-solid' }[ev.area])} />
  );

  let actions: ReactNode = null;
  if (role === 'student' && studentId && panel === 'none' && ev.status !== 'cancelled') {
    actions = (
      <>
        <Button variant="ghost" icon={MessageSquarePlus} onClick={() => setPanel('suggest')}>{t('sug.button')}</Button>
        {!isPast && !pendingChange && (
          <Button variant="outline" className="!border" icon={CalendarClock} onClick={() => setPanel('change')}>{t('change.button')}</Button>
        )}
      </>
    );
  }
  if (isStaff && !pendingChange) {
    if (isAppt && !isPast && ev.status === 'confirmed') {
      actions = <Button variant="outline" icon={XCircle} onClick={() => { store.approveCancel(ev.id); toast(t('tutor.cancelApproved')); close(); }}>{t('event.cancelAppointment')}</Button>;
    }
    if (!isAppt) {
      actions = <Button variant="ghost" icon={Trash2} onClick={() => { store.deleteEvent(ev.id); toast(t('event.deleted')); close(); }}>{t('event.delete')}</Button>;
    }
  }

  return (
    <Dialog
      open
      onClose={close}
      accent={accent}
      title={eventTitle(t, ev)}
      subtitle={
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <AreaPill area={ev.area} />
          <span className="text-micro font-semibold text-grafito-500">{isAppt ? t('event.appointment') : t('event.fixed')}</span>
          {ev.status && ev.status !== 'confirmed' && <StatusBadge status={ev.status} />}
        </div>
      }
      footer={actions ?? <Button variant="dark" onClick={close}>{t('app.close')}</Button>}
    >
      <dl className="flex flex-col gap-4">
        <Row icon={CalendarClock} label={t('event.when')}>
          <span className="font-titular font-bold">{fmt.dayLong(click.start)}</span> · {fmt.range(click.start, click.end)}
        </Row>
        {ev.recurrence && (
          <Row icon={Repeat} label={t('event.repeats')}>
            {t('event.everyWeek', { days: [1, 2, 3, 4, 5, 6, 0].filter((d) => ev.recurrence!.daysOfWeek.includes(d)).map(fmt.weekdayName).join(', ') })}
          </Row>
        )}
        {ev.locationId && <Row icon={MapPin} label={t('event.where')}>{t(`locations.${ev.locationId}`)}</Row>}
        {pro && <Row icon={User} label={t('event.with')}>{pro.name} · {t(pro.service === 'mentor' ? 'kinds.mentor' : `services.${pro.service}`)}</Row>}
        {isStaff && students.length > 0 && (
          <Row icon={Users} label={t('event.students')}>{students.map(fullName).join(', ')}</Row>
        )}
        {(notes || confidential) && (
          <Row icon={confidential ? Lock : StickyNote} label={t('event.notes')}>
            {confidential ? <span className="text-grafito-500">{t('event.confidential')}</span> : notes}
          </Row>
        )}
      </dl>

      {pendingChange && role === 'student' && (
        <p className="mt-5 rounded-panel bg-status-pending-bg/40 p-4 font-titular font-bold text-grafito-900">{t(`change.pending_${pendingChange.type}`)}</p>
      )}
      {pendingChange && role !== 'student' && (
        <div className="mt-5">
          <ChangeRequestCard cr={pendingChange} mode={isStaff ? 'tutor' : 'family'} />
        </div>
      )}
      {ev.status === 'cancelled' && <p className="mt-5 rounded-panel bg-marfil-200 p-4 text-grafito">{t('event.cancelledNote')}</p>}
      {isAppt && isPast && ev.status !== 'cancelled' && <p className="mt-5 text-micro text-grafito-500">{t('event.pastNote')}</p>}

      {panel === 'change' && studentId && (
        <ChangeRequestForm studentId={studentId} ev={ev} start={click.start} end={click.end} onDone={close} onCancel={() => setPanel('none')} />
      )}
      {panel === 'suggest' && studentId && (
        <SuggestionForm studentId={studentId} ev={ev} start={click.start} onDone={close} onCancel={() => setPanel('none')} />
      )}
    </Dialog>
  );
}
