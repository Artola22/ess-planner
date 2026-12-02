import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { addMinutes, differenceInMinutes, format, parseISO } from 'date-fns';
import { AlertTriangle, ArrowRight, CalendarClock, CheckCircle2, CircleSlash, EyeOff, Send, ThumbsDown, ThumbsUp, XCircle } from 'lucide-react';
import { useStore, useToasts } from '../store/useStore';
import { fullName, professionalById, studentById } from '../data/catalog';
import { atTime, professionalBusy, studentConflicts, withinAvailability } from '../lib/time';
import { eventTitle, tx, useFmt } from '../lib/format';
import type { ChangeRequest, PlannerEvent, Suggestion } from '../types';
import { Button, Field, Segmented, StatusBadge, inputClass } from './ui';
import { Avatar } from './common';

/** Formulario del alumno: cancelar o cambiar de hora una aparición concreta de un evento */
export function ChangeRequestForm({ studentId, ev, start, end, onDone, onCancel }: { studentId: string; ev: PlannerEvent; start: Date; end: Date; onDone: () => void; onCancel: () => void }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const events = useStore((s) => s.events);
  const requestChange = useStore((s) => s.requestChange);
  const toast = useToasts((s) => s.push);
  const minutes = differenceInMinutes(end, start);
  const [type, setType] = useState<'cancel' | 'change'>('cancel');
  const [reason, setReason] = useState('');
  const [day, setDay] = useState(format(start, 'yyyy-MM-dd'));
  const [time, setTime] = useState(format(start, 'HH:mm'));

  const newStart = useMemo(() => (day && time ? atTime(parseISO(day), time) : null), [day, time]);
  const newEnd = newStart ? addMinutes(newStart, minutes) : null;
  const conflicts = useMemo(
    () => (type === 'change' && newStart && newEnd ? studentConflicts(events, studentId, newStart, newEnd, ev.id) : []),
    [type, newStart, newEnd, events, studentId, ev.id],
  );
  const sameAsBefore = newStart?.getTime() === start.getTime();
  const ok = reason.trim() && (type === 'cancel' || (newStart && newStart > new Date() && !sameAsBefore));

  const send = () => {
    requestChange({
      studentId, eventId: ev.id, instanceStart: start.toISOString(), instanceEnd: end.toISOString(), type, reason: reason.trim(),
      newStart: type === 'change' ? newStart!.toISOString() : undefined,
      newEnd: type === 'change' ? newEnd!.toISOString() : undefined,
    });
    toast(t('change.sent'));
    onDone();
  };

  return (
    <div className="mt-5 flex flex-col gap-4 rounded-panel border border-linea bg-blanco p-4 animate-rise">
      <p className="font-titular text-[15px] font-extrabold text-grafito-900">{t('change.title')}</p>
      <Segmented
        label={t('change.title')}
        value={type}
        onChange={setType}
        options={[{ value: 'cancel', label: t('change.typeCancel') }, { value: 'change', label: t('change.typeChange') }]}
      />
      {type === 'change' && (
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('change.newDay')} htmlFor="ch-day">
            <input id="ch-day" type="date" className={inputClass} value={day} min={format(new Date(), 'yyyy-MM-dd')} onChange={(e) => setDay(e.target.value)} />
          </Field>
          <Field label={t('change.newTime')} htmlFor="ch-time" hint={t('change.duration', { min: minutes })}>
            <input id="ch-time" type="time" step={900} className={inputClass} value={time} onChange={(e) => setTime(e.target.value)} />
          </Field>
          {newStart && !sameAsBefore && (
            <p role="status" className={clsx('col-span-2 flex items-start gap-2 rounded-boton px-3 py-2 text-[14px]', conflicts.length ? 'bg-status-pending-bg/40 text-grafito-900' : 'bg-status-approved-bg text-status-approved-fg')}>
              {conflicts.length ? <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" /> : <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0" />}
              {conflicts.length ? t('change.conflict', { list: conflicts.map((c) => `${eventTitle(t, c.event)} (${fmt.time(c.start)})`).join(', ') }) : t('change.free')}
            </p>
          )}
        </div>
      )}
      <Field label={t('change.reason')} htmlFor="ch-reason">
        <textarea id="ch-reason" data-autofocus rows={3} className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('change.reasonPlaceholder')} />
      </Field>
      {ev.recurrence && <p className="text-micro text-grafito-500">{t('change.onlyThisDay')}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>{t('app.cancel')}</Button>
        <Button icon={Send} disabled={!ok} onClick={send}>{t('change.send')}</Button>
      </div>
    </div>
  );
}

/** Formulario del alumno: sugerencia positiva o a mejorar, opcionalmente anónima */
export function SuggestionForm({ studentId, ev, start, onDone, onCancel }: { studentId: string; ev: PlannerEvent; start: Date; onDone: () => void; onCancel: () => void }) {
  const { t } = useTranslation();
  const send = useStore((s) => s.sendSuggestion);
  const toast = useToasts((s) => s.push);
  const [tone, setTone] = useState<'positive' | 'negative' | null>(null);
  const [text, setText] = useState('');
  const [anonymous, setAnonymous] = useState(false);

  return (
    <div className="mt-5 flex flex-col gap-4 rounded-panel border border-linea bg-blanco p-4 animate-rise">
      <div>
        <p className="font-titular text-[15px] font-extrabold text-grafito-900">{t('sug.title')}</p>
        <p className="text-[14px] text-grafito-500">{t('sug.intro')}</p>
      </div>
      <div role="radiogroup" aria-label={t('sug.title')} className="grid grid-cols-2 gap-2">
        {(['positive', 'negative'] as const).map((k) => {
          const Icon = k === 'positive' ? ThumbsUp : ThumbsDown;
          const sel = tone === k;
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={sel}
              onClick={() => setTone(k)}
              className={clsx(
                'flex items-center justify-center gap-2 rounded-boton border-2 px-3 py-2.5 font-titular text-[14px] font-bold transition-colors',
                sel
                  ? k === 'positive' ? 'border-status-approved-fg bg-status-approved-bg text-status-approved-fg' : 'border-coral-600 bg-status-rejected-bg text-status-rejected-fg'
                  : 'border-linea bg-blanco text-grafito-900 hover:border-grafito-500',
              )}
            >
              <Icon aria-hidden className="size-4" />
              {t(`sug.${k}`)}
            </button>
          );
        })}
      </div>
      <Field label={t('sug.text')} htmlFor="sug-text">
        <textarea id="sug-text" rows={3} maxLength={400} className={inputClass} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('sug.placeholder')} />
      </Field>
      <label className="flex cursor-pointer items-start gap-3 rounded-boton border border-linea bg-marfil px-3 py-2.5">
        <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="mt-1 size-4 accent-coral-600" />
        <span>
          <span className="flex items-center gap-1.5 font-titular text-[14px] font-bold text-grafito-900"><EyeOff aria-hidden className="size-4" />{t('sug.anonymous')}</span>
          <span className="block text-micro text-grafito-500">{t('sug.anonymousHint')}</span>
        </span>
      </label>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>{t('app.cancel')}</Button>
        <Button
          icon={Send}
          disabled={!tone || !text.trim()}
          onClick={() => {
            send({ studentId, eventId: ev.id, instanceStart: start.toISOString(), tone: tone!, text: text.trim(), anonymous });
            toast(t(anonymous ? 'sug.sentAnon' : 'sug.sent'));
            onDone();
          }}
        >
          {t('sug.send')}
        </Button>
      </div>
    </div>
  );
}

/** Comprobación para el tutor: ¿la nueva hora es posible? */
function useChangeCheck(cr: ChangeRequest) {
  const events = useStore((s) => s.events);
  const ev = events.find((e) => e.id === cr.eventId);
  if (cr.type !== 'change' || !cr.newStart || !cr.newEnd || !ev) return null;
  const s = parseISO(cr.newStart), e = parseISO(cr.newEnd);
  const studentBusy = studentConflicts(events, cr.studentId, s, e, ev.id).length > 0;
  const pro = professionalById(ev.professionalId);
  const proBusy = pro && pro.service !== 'mentor' ? professionalBusy(events, pro.id, s, e, ev.id) || !withinAvailability(pro, s, e) : false;
  return { studentBusy, proBusy, pro };
}

/** Tarjeta de una petición de cambio o cancelación (alumno, familia o tutor) */
export function ChangeRequestCard({ cr, mode }: { cr: ChangeRequest; mode: 'student' | 'family' | 'tutor' }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const store = useStore();
  const toast = useToasts((s) => s.push);
  const [rejecting, setRejecting] = useState(false);
  const [reply, setReply] = useState('');
  const ev = store.events.find((e) => e.id === cr.eventId);
  const student = studentById(cr.studentId);
  const check = useChangeCheck(cr);
  const s0 = parseISO(cr.instanceStart), s1 = parseISO(cr.instanceEnd);
  const Icon = cr.type === 'cancel' ? XCircle : CalendarClock;

  return (
    <article className="rounded-panel border border-linea bg-blanco p-4 sm:p-5">
      <header className="flex items-start gap-3">
        {mode === 'tutor' ? (
          <Avatar student={student} />
        ) : (
          <span className="grid size-10 shrink-0 place-items-center rounded-boton bg-marfil-200 text-grafito-900"><Icon aria-hidden className="size-5" /></span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="font-titular text-[16px] font-bold leading-titular text-grafito-900">
            {mode === 'tutor' ? fullName(student) : ev ? eventTitle(t, ev) : t('sug.deletedEvent')}
          </h3>
          <p className="text-[14px] text-grafito">
            {mode === 'tutor' && ev && <>{eventTitle(t, ev)} · </>}
            {t(`change.type_${cr.type}`)}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={cr.status} />
            <span className="text-micro text-grafito-500">{fmt.ago(parseISO(cr.createdAt))}</span>
          </div>
        </div>
      </header>

      <div className="mt-3 flex flex-wrap items-center gap-2 font-titular text-[14px] font-bold text-grafito-900">
        <span className={clsx('rounded-pastilla border px-2.5 py-1', cr.type === 'cancel' || cr.status === 'approved' ? 'border-linea text-grafito-500 line-through decoration-2' : 'border-linea')}>
          {fmt.dayShort(s0)} · {fmt.range(s0, s1)}
        </span>
        {cr.type === 'change' && cr.newStart && cr.newEnd && (
          <>
            <ArrowRight aria-hidden className="size-4 text-grafito-500" />
            <span className="rounded-pastilla border-2 border-dashed border-grafito-500 px-2.5 py-1">
              {fmt.dayShort(parseISO(cr.newStart))} · {fmt.range(parseISO(cr.newStart), parseISO(cr.newEnd))}
            </span>
          </>
        )}
      </div>

      <p className="mt-3 text-[14.5px] text-grafito">“{tx(t, cr.reason)}”</p>

      {cr.reply && (
        <p className={clsx('mt-3 rounded-panel px-4 py-3 text-[14.5px] text-grafito-900', cr.status === 'rejected' ? 'bg-status-rejected-bg' : 'bg-status-approved-bg')}>
          <span className="font-titular font-bold">{t('change.reply')}: </span>
          {tx(t, cr.reply)}
        </p>
      )}

      {mode === 'tutor' && cr.status === 'pending' && (
        <>
          {check && (
            <ul className="mt-3 flex flex-col gap-1 text-micro font-semibold">
              <li className={clsx('flex items-center gap-1.5', check.studentBusy ? 'text-status-rejected-fg' : 'text-status-approved-fg')}>
                {check.studentBusy ? <CircleSlash aria-hidden className="size-3.5" /> : <CheckCircle2 aria-hidden className="size-3.5" />}
                {check.studentBusy ? t('tutorChange.studentBusy') : t('tutorChange.studentFree')}
              </li>
              {check.proBusy && check.pro && (
                <li className="flex items-center gap-1.5 text-status-rejected-fg"><CircleSlash aria-hidden className="size-3.5" />{t('tutorChange.proBusy', { name: check.pro.name })}</li>
              )}
            </ul>
          )}
          {rejecting ? (
            <div className="mt-4 flex flex-col gap-2 animate-rise">
              <label htmlFor={`rep-${cr.id}`} className="font-titular text-[14px] font-bold text-grafito-900">{t('tutorChange.replyLabel')}</label>
              <textarea id={`rep-${cr.id}`} rows={3} className={inputClass} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={t('tutorChange.replyPlaceholder')} />
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setRejecting(false)}>{t('app.cancel')}</Button>
                <Button size="sm" disabled={!reply.trim()} onClick={() => { store.rejectChange(cr.id, reply.trim()); toast(t('tutorChange.rejected', { name: student.firstName })); }}>
                  {t('tutorChange.reject')}
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => { store.approveChange(cr.id); toast(t('tutorChange.approved', { name: student.firstName })); }}>{t('tutorChange.approve')}</Button>
              <Button size="sm" variant="ghost" icon={XCircle} onClick={() => setRejecting(true)}>{t('tutorChange.reject')}</Button>
            </div>
          )}
        </>
      )}

      {mode === 'student' && cr.status === 'pending' && (
        <div className="mt-3 flex justify-end">
          <button type="button" onClick={() => { store.withdrawChange(cr.id); toast(t('change.withdrawn')); }} className="font-titular text-[13px] font-bold text-grafito-500 underline underline-offset-4 hover:text-grafito-900">
            {t('change.withdraw')}
          </button>
        </div>
      )}
    </article>
  );
}

/** Sugerencia vista por el tutor o coordinación */
export function SuggestionCard({ s }: { s: Suggestion }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const ev = useStore((st) => st.events.find((e) => e.id === s.eventId));
  const student = s.studentId ? studentById(s.studentId) : null;
  const positive = s.tone === 'positive';
  const Icon = positive ? ThumbsUp : ThumbsDown;
  return (
    <article className={clsx('rounded-panel border bg-blanco p-4', s.read ? 'border-linea' : 'border-amarillo ring-2 ring-area-residence-soft')}>
      <header className="flex items-start gap-3">
        {student ? (
          <Avatar student={student} size="sm" />
        ) : (
          <span className="grid size-9 shrink-0 place-items-center rounded-pastilla bg-marfil-200 text-grafito-500" aria-hidden><EyeOff className="size-4" /></span>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-titular text-[14.5px] font-bold text-grafito-900">{student ? fullName(student) : t('sug.anon')}</p>
          <p className="truncate text-micro text-grafito-500">
            {t('sug.about', { event: ev ? eventTitle(t, ev) : t('sug.deletedEvent'), date: fmt.dayShort(parseISO(s.instanceStart)) })} · {fmt.ago(parseISO(s.createdAt))}
          </p>
        </div>
        <span className={clsx('inline-flex shrink-0 items-center gap-1 rounded-pastilla px-2.5 py-1 font-titular text-micro font-bold', positive ? 'bg-status-approved-bg text-status-approved-fg' : 'bg-status-rejected-bg text-status-rejected-fg')}>
          <Icon aria-hidden className="size-3.5" />
          {t(`sug.${s.tone}`)}
        </span>
      </header>
      <p className="mt-3 text-[14.5px] text-grafito-900">{tx(t, s.text)}</p>
      {!s.read && <p className="mt-2 font-titular text-[11px] font-bold uppercase tracking-etiqueta text-coral-700">{t('sug.new')}</p>}
    </article>
  );
}
