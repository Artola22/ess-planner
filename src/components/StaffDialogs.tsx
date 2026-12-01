import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { addDays, addWeeks } from 'date-fns';
import { AlertTriangle, CalendarPlus, Repeat } from 'lucide-react';
import { Dialog } from './Dialog';
import { Button, Field, inputClass } from './ui';
import { SlotPicker } from './SlotPicker';
import { useStore, useToasts } from '../store/useStore';
import { KINDS_BY_AREA, LOCATIONS, SERVICES, SERVICE_DURATION, SPORTS, SUBJECTS, fullName, professionalFor, studentById } from '../data/catalog';
import { atTime, studentConflicts, ymd } from '../lib/time';
import { useFmt } from '../lib/format';
import type { Area, EventKind, ServiceKind, Slot, Student, Subject } from '../types';
import { AREAS } from './ui';

export function ScheduleDialog({ open, onClose, students, initialStudentId, by }: { open: boolean; onClose: () => void; students: Student[]; initialStudentId?: string; by: 'tutor' | 'coordination' }) {
  const { t } = useTranslation();
  const create = useStore((s) => s.createAppointment);
  const toast = useToasts((s) => s.push);
  const [studentId, setStudentId] = useState(initialStudentId ?? students[0].id);
  const [service, setService] = useState<ServiceKind>('psychology');
  const [subject, setSubject] = useState<Subject>('math');
  const [slot, setSlot] = useState<Slot[]>([]);
  const [notes, setNotes] = useState('');
  const student = studentById(studentId);
  const pro = professionalFor(service, student, service === 'reinforcement' ? subject : undefined);

  const submit = () => {
    create({ studentId, service, subject: service === 'reinforcement' ? subject : undefined, professionalId: pro.id, start: slot[0].start, end: slot[0].end, notes, by });
    toast(t('schedule.done', { name: student.firstName }));
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={t('schedule.title')}
      subtitle={t('schedule.subtitle')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('app.cancel')}</Button>
          <Button icon={CalendarPlus} disabled={!slot.length} onClick={submit}>{t('schedule.submit')}</Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('schedule.student')} htmlFor="sch-student">
            <select id="sch-student" className={inputClass} value={studentId} onChange={(e) => { setStudentId(e.target.value); setSlot([]); }}>
              {students.map((s) => <option key={s.id} value={s.id}>{fullName(s)}</option>)}
            </select>
          </Field>
          <Field label={t('schedule.service')} htmlFor="sch-service">
            <select id="sch-service" className={inputClass} value={service} onChange={(e) => { setService(e.target.value as ServiceKind); setSlot([]); }}>
              {SERVICES.map((s) => <option key={s} value={s}>{t(`services.${s}`)}</option>)}
            </select>
          </Field>
          {service === 'reinforcement' && (
            <Field label={t('schedule.subject')} htmlFor="sch-subject">
              <select id="sch-subject" className={inputClass} value={subject} onChange={(e) => { setSubject(e.target.value as Subject); setSlot([]); }}>
                {SUBJECTS.map((s) => <option key={s} value={s}>{t(`subjects.${s}`)}</option>)}
              </select>
            </Field>
          )}
          <Field label={t('schedule.professional')}>
            <p className="rounded-campo border border-linea bg-marfil-200 px-3 py-2.5 font-titular font-bold text-grafito-900">
              {pro.name} · {t('wizard.duration', { min: SERVICE_DURATION[service] })}
            </p>
          </Field>
        </div>
        <p className="text-grafito">{t('wizard.slotsHelp', { name: pro.name })}</p>
        <SlotPicker key={`${studentId}-${pro.id}`} studentId={studentId} professional={pro} durationMin={SERVICE_DURATION[service]} selected={slot} onChange={setSlot} max={1} days={21} />
        <Field label={t('schedule.notes')} htmlFor="sch-notes" optional>
          <textarea id="sch-notes" rows={2} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  );
}

const DOW = [1, 2, 3, 4, 5, 6, 0];

export function FixedEventDialog({ open, onClose, students, initialStudentIds, by }: { open: boolean; onClose: () => void; students: Student[]; initialStudentIds?: string[]; by: 'tutor' | 'coordination' }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const create = useStore((s) => s.createFixedEvent);
  const events = useStore((s) => s.events);
  const toast = useToasts((s) => s.push);
  const [selected, setSelected] = useState<string[]>(initialStudentIds ?? []);
  const [area, setArea] = useState<Area>('sport');
  const [kind, setKind] = useState<EventKind>('training');
  const [title, setTitle] = useState('');
  const [days, setDays] = useState<number[]>([1, 3]);
  const [startTime, setStart] = useState('17:00');
  const [endTime, setEnd] = useState('18:00');
  const [from, setFrom] = useState(ymd(new Date()));
  const [until, setUntil] = useState(ymd(addWeeks(new Date(), 12)));
  const [locationId, setLocation] = useState<string>('');
  const [notes, setNotes] = useState('');

  const validTime = startTime < endTime;
  const conflicts = useMemo(() => {
    if (!validTime) return 0;
    let n = 0;
    const base = new Date(from);
    for (const id of selected) {
      for (const d of days) {
        // Primera aparición de ese día de la semana a partir de "Desde"
        const offset = (d - base.getDay() + 7) % 7;
        const day = addDays(base, offset);
        n += studentConflicts(events, id, atTime(day, startTime), atTime(day, endTime)).length;
      }
    }
    return n;
  }, [selected, days, startTime, endTime, from, events, validTime]);

  const ok = selected.length > 0 && days.length > 0 && validTime;
  const toggleStudent = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const submit = () => {
    create({ studentIds: selected, kind, title: title.trim(), daysOfWeek: days, startTime, endTime, from, until: until || undefined, locationId: locationId || undefined, notes, by });
    toast(t('fixed.done'));
    onClose();
  };

  const chip = (on: boolean) =>
    clsx('rounded-pastilla border-2 px-3 py-1.5 font-titular text-[13.5px] font-bold transition-colors', on ? 'border-grafito-900 bg-grafito-900 text-marfil' : 'border-linea bg-blanco text-grafito-900 hover:border-grafito-500');

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={t('fixed.title')}
      subtitle={t('fixed.subtitle')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('app.cancel')}</Button>
          <Button icon={Repeat} disabled={!ok} onClick={submit}>{t('fixed.submit')}</Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <fieldset>
          <legend className="mb-2 font-titular text-[14px] font-bold text-grafito-900">{t('fixed.students')}</legend>
          <div className="mb-2 flex flex-wrap gap-2">
            <button type="button" className={chip(selected.length === students.length)} onClick={() => setSelected(selected.length === students.length ? [] : students.map((s) => s.id))}>
              {t('fixed.selectAll')}
            </button>
            {SPORTS.filter((sp) => students.some((s) => s.sport === sp)).map((sp) => {
              const ids = students.filter((s) => s.sport === sp).map((s) => s.id);
              const on = ids.every((id) => selected.includes(id));
              return (
                <button key={sp} type="button" className={chip(on)} onClick={() => setSelected(on ? selected.filter((x) => !ids.includes(x)) : [...new Set([...selected, ...ids])])}>
                  {t(`sports.${sp}`)}
                </button>
              );
            })}
          </div>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {students.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-2.5 rounded-boton border border-linea bg-blanco px-3 py-2 hover:border-grafito-500">
                <input type="checkbox" checked={selected.includes(s.id)} onChange={() => toggleStudent(s.id)} className="size-4 accent-coral-600" />
                <span className="font-titular text-[14px] font-bold text-grafito-900">{fullName(s)}</span>
                <span className="ml-auto text-micro text-grafito-500">{t(`sports.${s.sport}`)}</span>
              </label>
            ))}
          </div>
          {selected.length === 0 && <p className="mt-1.5 text-micro text-grafito-500">{t('fixed.needStudents')}</p>}
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('fixed.area')} htmlFor="fx-area">
            <select id="fx-area" className={inputClass} value={area} onChange={(e) => { const a = e.target.value as Area; setArea(a); setKind(KINDS_BY_AREA[a][0]); }}>
              {AREAS.map((a) => <option key={a} value={a}>{t(`areas.${a}`)}</option>)}
            </select>
          </Field>
          <Field label={t('fixed.kind')} htmlFor="fx-kind">
            <select id="fx-kind" className={inputClass} value={kind} onChange={(e) => setKind(e.target.value as EventKind)}>
              {KINDS_BY_AREA[area].map((k) => <option key={k} value={k}>{t(`kinds.${k}`)}</option>)}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label={t('fixed.name')} htmlFor="fx-name" optional>
              <input id="fx-name" className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('fixed.namePlaceholder')} />
            </Field>
          </div>
        </div>

        <fieldset>
          <legend className="mb-2 font-titular text-[14px] font-bold text-grafito-900">{t('fixed.days')}</legend>
          <div className="flex flex-wrap gap-2">
            {DOW.map((d) => (
              <button key={d} type="button" aria-pressed={days.includes(d)} className={clsx(chip(days.includes(d)), 'min-w-12')} onClick={() => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])}>
                {fmt.weekdayName(d)}
              </button>
            ))}
          </div>
          {days.length === 0 && <p className="mt-1.5 text-micro text-grafito-500">{t('fixed.needDays')}</p>}
        </fieldset>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Field label={t('fixed.start')} htmlFor="fx-start">
            <input id="fx-start" type="time" step={900} className={inputClass} value={startTime} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Field label={t('fixed.end')} htmlFor="fx-end">
            <input id="fx-end" type="time" step={900} className={inputClass} value={endTime} onChange={(e) => setEnd(e.target.value)} />
          </Field>
          <Field label={t('fixed.from')} htmlFor="fx-from">
            <input id="fx-from" type="date" className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label={t('fixed.until')} htmlFor="fx-until" optional>
            <input id="fx-until" type="date" className={inputClass} value={until} min={from} onChange={(e) => setUntil(e.target.value)} />
          </Field>
        </div>
        {!validTime && <p role="alert" className="text-[14px] font-semibold text-coral-700">{t('fixed.invalidTime')}</p>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('fixed.location')} htmlFor="fx-loc" optional>
            <select id="fx-loc" className={inputClass} value={locationId} onChange={(e) => setLocation(e.target.value)}>
              <option value="">{t('fixed.noLocation')}</option>
              {LOCATIONS.map((l) => <option key={l} value={l}>{t(`locations.${l}`)}</option>)}
            </select>
          </Field>
          <Field label={t('fixed.notes')} htmlFor="fx-notes" optional>
            <input id="fx-notes" className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>

        {conflicts > 0 && (
          <div role="status" className="flex gap-3 rounded-panel bg-status-pending-bg/40 p-4 text-grafito-900">
            <AlertTriangle aria-hidden className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-titular font-bold">{t('fixed.conflicts', { count: conflicts })}</p>
              <p className="text-[14px]">{t('fixed.conflictsHint')}</p>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
