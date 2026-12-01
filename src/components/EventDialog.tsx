import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { CalendarClock, Lock, MapPin, Repeat, StickyNote, Trash2, User, Users, XCircle } from 'lucide-react';
import { Dialog } from './Dialog';
import { AreaPill, Button, StatusBadge, inputClass } from './ui';
import type { CalendarClick } from './PlannerCalendar';
import { useStore, useToasts } from '../store/useStore';
import { SERVICE_KINDS, fullName, professionalById, studentById } from '../data/catalog';
import { eventNotes, eventTitle, tx, useFmt } from '../lib/format';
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
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('');

  if (!click) return null;
  // Leer siempre la versión más reciente del evento (puede cambiar mientras la ficha está abierta)
  const ev = store.events.find((e) => e.id === click.event.id) ?? click.event;
  const isAppt = SERVICE_KINDS.includes(ev.kind);
  const isPast = click.end < new Date();
  const pro = professionalById(ev.professionalId);
  const confidential = role === 'family' && ev.kind === 'psychology';
  const notes = eventNotes(t, ev);
  const students = ev.studentIds.map(studentById);

  const close = () => {
    setCancelOpen(false);
    setReason('');
    onClose();
  };

  const accent = (
    <div aria-hidden className={clsx('h-2 w-full', { sport: 'bg-area-sport-solid', education: 'bg-area-education-solid', residence: 'bg-area-residence-solid' }[ev.area])} />
  );

  let actions: ReactNode = null;
  if (isAppt && !isPast && ev.status !== 'cancelled') {
    if (role === 'student' && ev.status === 'confirmed' && !cancelOpen) {
      actions = <Button variant="outline" icon={XCircle} onClick={() => setCancelOpen(true)}>{t('event.requestCancel')}</Button>;
    }
    if ((role === 'tutor' || role === 'coordination') && ev.status === 'cancelRequested') {
      actions = (
        <>
          <Button variant="ghost" onClick={() => { store.keepAppointment(ev.id); toast(t('tutor.kept')); close(); }}>{t('event.keep')}</Button>
          <Button onClick={() => { store.approveCancel(ev.id); toast(t('tutor.cancelApproved')); close(); }}>{t('event.approveCancel')}</Button>
        </>
      );
    }
    if ((role === 'tutor' || role === 'coordination') && ev.status === 'confirmed') {
      actions = <Button variant="outline" icon={XCircle} onClick={() => { store.approveCancel(ev.id); toast(t('tutor.cancelApproved')); close(); }}>{t('event.cancelAppointment')}</Button>;
    }
  }
  if (!isAppt && (role === 'tutor' || role === 'coordination')) {
    actions = <Button variant="ghost" icon={Trash2} onClick={() => { store.deleteEvent(ev.id); toast(t('event.deleted')); close(); }}>{t('event.delete')}</Button>;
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
          {ev.status && <StatusBadge status={ev.status} />}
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
        {role !== 'student' && role !== 'family' && students.length > 0 && (
          <Row icon={Users} label={t('event.students')}>{students.map(fullName).join(', ')}</Row>
        )}
        {(notes || confidential) && (
          <Row icon={confidential ? Lock : StickyNote} label={t('event.notes')}>
            {confidential ? <span className="text-grafito-500">{t('event.confidential')}</span> : notes}
          </Row>
        )}
      </dl>

      {ev.status === 'cancelRequested' && (
        <div className="mt-5 rounded-panel bg-status-pending-bg/40 p-4 text-grafito-900">
          <p className="font-titular font-bold">{role === 'student' ? t('event.cancelPending') : t('event.cancelPendingTutor', { name: students[0]?.firstName })}</p>
          {ev.cancelReason && <p className="mt-1">“{tx(t, ev.cancelReason)}”</p>}
        </div>
      )}
      {ev.status === 'cancelled' && <p className="mt-5 rounded-panel bg-marfil-200 p-4 text-grafito">{t('event.cancelledNote')}</p>}
      {isAppt && isPast && ev.status !== 'cancelled' && <p className="mt-5 text-micro text-grafito-500">{t('event.pastNote')}</p>}

      {cancelOpen && (
        <div className="mt-5 flex flex-col gap-2 rounded-panel border border-linea bg-blanco p-4 animate-rise">
          <label htmlFor="cancel-reason" className="font-titular text-[14px] font-bold text-grafito-900">{t('event.cancelReason')}</label>
          <textarea id="cancel-reason" data-autofocus rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('event.cancelReasonPlaceholder')} className={inputClass} />
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setCancelOpen(false)}>{t('app.cancel')}</Button>
            <Button
              disabled={!reason.trim()}
              onClick={() => {
                store.requestCancel(ev.id, reason.trim());
                toast(t('event.cancelSent'));
                close();
              }}
            >
              {t('event.sendCancel')}
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
