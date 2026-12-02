import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { addDays, format, parseISO } from 'date-fns';
import { Check, Clock, DoorOpen, Hourglass, Plus, Send, X } from 'lucide-react';
import { useStore, useToasts } from '../store/useStore';
import { fullName, studentById, tutorById } from '../data/catalog';
import { atTime } from '../lib/time';
import { tx, useFmt } from '../lib/format';
import type { Decision, Permission } from '../types';
import { Button, EmptyState, Field, Segmented, inputClass } from './ui';
import { Avatar } from './common';
import { Dialog } from './Dialog';

const TYPES: Permission['type'][] = ['outing', 'weekend', 'late', 'other'];

export const permissionStatus = (p: Permission): Decision =>
  p.family === 'rejected' || p.tutor === 'rejected' ? 'rejected' : p.family === 'approved' && p.tutor === 'approved' ? 'approved' : 'pending';

/** Formulario del alumno para pedir un permiso */
export function PermissionForm({ studentId, onClose }: { studentId: string; onClose: () => void }) {
  const { t } = useTranslation();
  const request = useStore((s) => s.requestPermission);
  const toast = useToasts((s) => s.push);
  const tomorrow = format(addDays(new Date(), 1), 'yyyy-MM-dd');
  const [type, setType] = useState<Permission['type']>('outing');
  const [place, setPlace] = useState('');
  const [d0, setD0] = useState(tomorrow);
  const [h0, setH0] = useState('17:00');
  const [d1, setD1] = useState(tomorrow);
  const [h1, setH1] = useState('21:00');
  const [notes, setNotes] = useState('');
  const start = atTime(parseISO(d0), h0);
  const end = atTime(parseISO(d1), h1);
  const valid = place.trim() && end > start && start > new Date();

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('permissions.formTitle')}
      subtitle={t('permissions.formSub')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('app.cancel')}</Button>
          <Button
            icon={Send}
            disabled={!valid}
            onClick={() => {
              request({ studentId, type, place: place.trim(), start: start.toISOString(), end: end.toISOString(), notes: notes.trim() || undefined });
              toast(t('permissions.sent'));
              onClose();
            }}
          >
            {t('permissions.send')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Segmented label={t('permissions.type')} value={type} onChange={setType} options={TYPES.map((x) => ({ value: x, label: t(`permissions.types.${x}`) }))} />
        <Field label={t('permissions.place')} htmlFor="pm-place">
          <input id="pm-place" data-autofocus className={inputClass} value={place} onChange={(e) => setPlace(e.target.value)} placeholder={t('permissions.placePlaceholder')} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('permissions.from')} htmlFor="pm-d0"><input id="pm-d0" type="date" className={inputClass} value={d0} onChange={(e) => { setD0(e.target.value); if (e.target.value > d1) setD1(e.target.value); }} /></Field>
          <Field label={t('permissions.fromTime')} htmlFor="pm-h0"><input id="pm-h0" type="time" step={900} className={inputClass} value={h0} onChange={(e) => setH0(e.target.value)} /></Field>
          <Field label={t('permissions.to')} htmlFor="pm-d1"><input id="pm-d1" type="date" min={d0} className={inputClass} value={d1} onChange={(e) => setD1(e.target.value)} /></Field>
          <Field label={t('permissions.toTime')} htmlFor="pm-h1"><input id="pm-h1" type="time" step={900} className={inputClass} value={h1} onChange={(e) => setH1(e.target.value)} /></Field>
        </div>
        {end <= start && <p role="alert" className="text-[14px] font-semibold text-coral-700">{t('fixed.invalidTime')}</p>}
        <Field label={t('permissions.notes')} htmlFor="pm-notes" optional>
          <textarea id="pm-notes" rows={2} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('permissions.notesPlaceholder')} />
        </Field>
        <p className="rounded-panel bg-marfil-200 px-4 py-3 text-[14px] text-grafito-900">{t('permissions.bothNeeded')}</p>
      </div>
    </Dialog>
  );
}

function DecisionBadge({ label, d }: { label: string; d: Decision }) {
  const { t } = useTranslation();
  const Icon = d === 'approved' ? Check : d === 'rejected' ? X : Hourglass;
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-pastilla px-2.5 py-1 font-titular text-micro font-bold',
        d === 'approved' ? 'bg-status-approved-bg text-status-approved-fg' : d === 'rejected' ? 'bg-status-rejected-bg text-status-rejected-fg' : 'bg-status-pending-bg text-status-pending-fg',
      )}
    >
      <Icon aria-hidden className="size-3.5" strokeWidth={3} />
      {label}: {t(`permissions.decision.${d}`)}
    </span>
  );
}

/** Tarjeta de permiso. Según quién la mira, puede aceptarlo o rechazarlo. */
export function PermissionCard({ p, viewer, showStudent }: { p: Permission; viewer: 'student' | 'family' | 'tutor' | 'coordination'; showStudent?: boolean }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const store = useStore();
  const toast = useToasts((s) => s.push);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');
  const student = studentById(p.studentId);
  const status = permissionStatus(p);
  const s0 = parseISO(p.start), s1 = parseISO(p.end);
  const canDecide = (viewer === 'family' || viewer === 'tutor') && p[viewer] === 'pending' && status !== 'rejected';

  return (
    <article className={clsx('rounded-panel border bg-blanco p-4 sm:p-5', canDecide ? 'border-amarillo ring-2 ring-area-residence-soft' : 'border-linea')}>
      <header className="flex items-start gap-3">
        {showStudent ? <Avatar student={student} /> : <span className="grid size-10 shrink-0 place-items-center rounded-boton bg-area-residence-soft text-grafito-900"><DoorOpen aria-hidden className="size-5" /></span>}
        <div className="min-w-0 flex-1">
          <h3 className="font-titular text-[16px] font-bold text-grafito-900">{showStudent ? fullName(student) : p.place}</h3>
          <p className="text-[14px] text-grafito">{showStudent && <>{p.place} · </>}{t(`permissions.types.${p.type}`)}</p>
          <p className="mt-1 flex items-center gap-1.5 font-titular text-[13.5px] font-bold text-grafito-900">
            <Clock aria-hidden className="size-4 text-grafito-500" />
            {fmt.dayShort(s0)} {fmt.time(s0)} → {fmt.dayShort(s1)} {fmt.time(s1)}
          </p>
        </div>
      </header>
      {p.notes && <p className="mt-3 text-[14.5px] text-grafito">“{tx(t, p.notes)}”</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <DecisionBadge label={t('roles.family')} d={p.family} />
        <DecisionBadge label={t('roles.tutor')} d={p.tutor} />
      </div>
      {status === 'approved' && <p className="mt-3 text-[14px] font-semibold text-status-approved-fg">{t('permissions.unlocked')}</p>}
      {(p.familyNote || p.tutorNote) && (
        <div className="mt-3 flex flex-col gap-1 text-[14px] text-grafito-900">
          {p.familyNote && <p><span className="font-titular font-bold">{t('roles.family')}: </span>{tx(t, p.familyNote)}</p>}
          {p.tutorNote && <p><span className="font-titular font-bold">{tutorById(student.tutorId).name.split(' ')[0]}: </span>{tx(t, p.tutorNote)}</p>}
        </div>
      )}

      {canDecide && !rejecting && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" icon={Check} onClick={() => { store.decidePermission(p.id, viewer as 'family' | 'tutor', 'approved'); toast(t('permissions.approvedToast')); }}>{t('permissions.approve')}</Button>
          <Button size="sm" variant="ghost" icon={X} onClick={() => setRejecting(true)}>{t('permissions.reject')}</Button>
        </div>
      )}
      {rejecting && (
        <div className="mt-4 flex flex-col gap-2 animate-rise">
          <label htmlFor={`pr-${p.id}`} className="font-titular text-[14px] font-bold text-grafito-900">{t('permissions.rejectReason')}</label>
          <textarea id={`pr-${p.id}`} rows={2} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setRejecting(false)}>{t('app.cancel')}</Button>
            <Button size="sm" disabled={!note.trim()} onClick={() => { store.decidePermission(p.id, viewer as 'family' | 'tutor', 'rejected', note.trim()); toast(t('permissions.rejectedToast')); }}>{t('permissions.reject')}</Button>
          </div>
        </div>
      )}
      {viewer === 'student' && status === 'pending' && (
        <div className="mt-3 flex justify-end">
          <button type="button" onClick={() => { store.withdrawPermission(p.id); toast(t('permissions.withdrawn')); }} className="font-titular text-[13px] font-bold text-grafito-500 underline underline-offset-4 hover:text-grafito-900">
            {t('permissions.withdraw')}
          </button>
        </div>
      )}
    </article>
  );
}

/** Lista de permisos de un alumno (alumno, familia o tutor en la ficha) */
export function PermissionList({ studentId, viewer }: { studentId: string; viewer: 'student' | 'family' | 'tutor' }) {
  const { t } = useTranslation();
  const all = useStore((s) => s.permissions).filter((p) => p.studentId === studentId);
  const [form, setForm] = useState(false);
  const order = { pending: 0, approved: 1, rejected: 2 } as const;
  const list = [...all].sort((a, b) => order[permissionStatus(a)] - order[permissionStatus(b)] || b.start.localeCompare(a.start));
  return (
    <section aria-labelledby="perm-title">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="perm-title" className="font-titular text-titular-l font-extrabold tracking-titular text-grafito-900">{t('permissions.title')}</h2>
          <p className="mt-1 text-grafito-500">{t(viewer === 'student' ? 'permissions.subStudent' : 'permissions.subOthers')}</p>
        </div>
        {viewer === 'student' && <Button icon={Plus} onClick={() => setForm(true)}>{t('permissions.new')}</Button>}
      </div>
      {list.length === 0 ? (
        <div className="rounded-panel border border-dashed border-trazo">
          <EmptyState icon={DoorOpen} title={t('permissions.empty')} />
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">{list.map((p) => <li key={p.id}><PermissionCard p={p} viewer={viewer} /></li>)}</ul>
      )}
      {form && <PermissionForm studentId={studentId} onClose={() => setForm(false)} />}
    </section>
  );
}
