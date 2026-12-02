import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { parseISO } from 'date-fns';
import clsx from 'clsx';
import { CalendarCheck2, CheckCircle2, CircleSlash, Hourglass, Send, Star, Users, XCircle } from 'lucide-react';
import { useStore, useToasts } from '../store/useStore';
import { SERVICE_DURATION, fullName, professionalById, studentById } from '../data/catalog';
import { isSlotStillFree } from '../lib/time';
import { tx, useFmt } from '../lib/format';
import type { AppointmentRequest, Slot } from '../types';
import { Button, Rotulo, StatusBadge, inputClass } from './ui';
import { Avatar } from './common';
import { Dialog } from './Dialog';
import { SERVICE_ICON } from './RequestWizard';
import { SlotChoiceList, WindowsPicker, sameSlot } from './Coordination';
import { AREAS, AREA_ICON } from './ui';

function Chips({ slots, dashed }: { slots: Slot[]; dashed?: boolean }) {
  const fmt = useFmt();
  return (
    <ul className="flex flex-wrap gap-1.5">
      {slots.map((s) => (
        <li key={s.start} className={clsx('rounded-pastilla border px-2.5 py-1 font-titular text-[12.5px] font-bold text-grafito-900', dashed ? 'border-dashed border-grafito-500' : 'border-linea bg-marfil')}>
          {fmt.dayShort(parseISO(s.start))} · {fmt.range(parseISO(s.start), parseISO(s.end))}
        </li>
      ))}
    </ul>
  );
}

/** Ventana del tutor para pasar al profesional las franjas libres del alumno, viendo su horario completo. */
function CoordinateDialog({ r, onClose }: { r: AppointmentRequest; onClose: () => void }) {
  const { t } = useTranslation();
  const store = useStore();
  const toast = useToasts((s) => s.push);
  const student = studentById(r.studentId);
  const pro = professionalById(r.professionalId)!;
  const [selected, setSelected] = useState<Slot[]>(r.windows ?? []);
  const [note, setNote] = useState(r.tutorNote && !r.tutorNote.startsWith('seed:') ? r.tutorNote : '');

  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title={t('coordFlow.askTitle', { pro: pro.name })}
      subtitle={t('coordFlow.askSub', { student: student.firstName, pro: pro.name.split(' ')[0] })}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('app.cancel')}</Button>
          <Button
            icon={Send}
            disabled={!selected.length}
            onClick={() => {
              store.askProfessional(r.id, selected, note.trim());
              toast(t('coordFlow.askSent', { pro: pro.name }));
              onClose();
            }}
          >
            {t('coordFlow.askSend', { count: selected.length, pro: pro.name.split(' ')[0] })}
          </Button>
        </>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-micro text-grafito-500">
        {AREAS.map((a) => {
          const Icon = AREA_ICON[a];
          return (
            <span key={a} className="inline-flex items-center gap-1.5">
              <span className={clsx('inline-block h-3 w-5 rounded-[3px]', { sport: 'bg-area-sport-solid', education: 'bg-area-education-solid', residence: 'bg-area-residence-solid' }[a])} />
              <Icon aria-hidden className="size-3.5" />
              {t(`areas.${a}`)}
            </span>
          );
        })}
        <span className="inline-flex items-center gap-1.5"><span className="inline-block h-3 w-5 rounded-[3px] border-2 border-dashed border-trazo bg-blanco" />{t('coordFlow.legendFree')}</span>
        <span className="inline-flex items-center gap-1.5"><Star aria-hidden className="size-3.5 fill-amarillo text-amarillo-600" />{t('coordFlow.studentProposed')}</span>
      </div>
      <WindowsPicker request={r} selected={selected} onChange={setSelected} />
      <div className="mt-4 flex flex-col gap-1.5">
        <label htmlFor={`note-${r.id}`} className="font-titular text-[14px] font-bold text-grafito-900">
          {t('coordFlow.noteLabel', { pro: pro.name.split(' ')[0] })} <span className="font-cuerpo font-normal text-grafito-500">({t('app.optional')})</span>
        </label>
        <textarea id={`note-${r.id}`} rows={2} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('coordFlow.notePlaceholder')} />
      </div>
    </Dialog>
  );
}

/** Tarjeta de solicitud de cita para el tutor. Cambia según el paso del recorrido. */
export function TutorRequestCard({ r }: { r: AppointmentRequest }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const store = useStore();
  const toast = useToasts((s) => s.push);
  const student = studentById(r.studentId);
  const pro = professionalById(r.professionalId)!;
  const Icon = SERVICE_ICON[r.service];
  const [coordinate, setCoordinate] = useState(false);
  const [reject, setReject] = useState(false);
  const [reason, setReason] = useState('');
  const [forward, setForward] = useState<Slot[]>(() => (r.proOptions ?? []).filter((s) => isSlotStillFree(store.events, r, s, pro)));
  const proFirst = pro.name.split(' ')[0];

  const step = (n: number, text: string) => (
    <p className="mb-2 mt-4 flex items-center gap-2 font-titular text-[13px] font-bold text-grafito-900">
      <span className="grid size-6 place-items-center rounded-pastilla bg-grafito-900 text-[12px] font-extrabold text-marfil">{n}</span>
      {text}
    </p>
  );

  return (
    <article className="rounded-panel border border-linea bg-blanco p-4 sm:p-5">
      <header className="flex items-start gap-3">
        <Avatar student={student} />
        <div className="min-w-0 flex-1">
          <h3 className="font-titular text-[16px] font-bold text-grafito-900">{fullName(student)}</h3>
          <p className="flex flex-wrap items-center gap-1.5 text-[14px] text-grafito">
            <Icon aria-hidden className="size-4" />
            {t(`services.${r.service}`)}
            {r.subject && ` · ${t(`subjects.${r.subject}`)}`} · {pro.name} · {t('wizard.duration', { min: SERVICE_DURATION[r.service] })}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={r.status} />
            <span className="text-micro text-grafito-500">{fmt.ago(parseISO(r.updatedAt))}</span>
          </div>
        </div>
      </header>
      {r.reason && <p className="mt-3 text-[14.5px] text-grafito">“{tx(t, r.reason)}”</p>}

      {r.status === 'pending' && (
        <>
          {step(1, t('coordFlow.step1', { pro: proFirst }))}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon={Users} onClick={() => setCoordinate(true)}>{t('coordFlow.coordinate', { pro: proFirst })}</Button>
            <Button size="sm" variant="ghost" icon={XCircle} onClick={() => setReject(true)}>{t('tutor.reject')}</Button>
          </div>
          <details className="mt-4 rounded-boton bg-marfil px-3 py-2">
            <summary className="cursor-pointer font-titular text-[13px] font-bold text-grafito-500">{t('coordFlow.quickApprove')}</summary>
            <ul className="mt-2 flex flex-col gap-2">
              {r.slots.map((s) => {
                const free = isSlotStillFree(store.events, r, s, pro);
                return (
                  <li key={s.start} className="flex flex-wrap items-center gap-3">
                    <span className="font-titular text-[14px] font-bold text-grafito-900">{fmt.dayShort(parseISO(s.start))} · {fmt.range(parseISO(s.start), parseISO(s.end))}</span>
                    <span className={clsx('inline-flex items-center gap-1 text-micro font-semibold', free ? 'text-status-approved-fg' : 'text-status-rejected-fg')}>
                      {free ? <CheckCircle2 aria-hidden className="size-3.5" /> : <CircleSlash aria-hidden className="size-3.5" />}
                      {free ? t('tutor.slotFree') : t('tutor.slotBusy')}
                    </span>
                    <Button size="sm" variant="outline" className="ml-auto !border" disabled={!free} onClick={() => { store.approveRequest(r.id, s); toast(t('tutor.approved', { name: student.firstName })); }}>
                      {t('tutor.approveSlot')}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </details>
        </>
      )}

      {r.status === 'askingPro' && (
        <div className="mt-4 rounded-panel bg-marfil px-4 py-3">
          <p className="flex items-center gap-2 font-titular text-[14px] font-bold text-grafito-900"><Hourglass aria-hidden className="size-4" />{t('coordFlow.waitingPro', { pro: pro.name })}</p>
          <Rotulo className="mb-1.5 mt-3 text-grafito-500">{t('coordFlow.windowsSent')}</Rotulo>
          <Chips slots={r.windows ?? []} dashed />
          {r.tutorNote && <p className="mt-2 text-[14px] text-grafito">“{tx(t, r.tutorNote)}”</p>}
        </div>
      )}

      {r.status === 'proReplied' && (
        <>
          {step(2, t('coordFlow.step3', { pro: proFirst, student: student.firstName }))}
          {r.proNote && <p className="mb-3 rounded-panel bg-status-counter-bg px-3 py-2 text-[14px] text-grafito-900"><span className="font-titular font-bold">{proFirst}: </span>{tx(t, r.proNote)}</p>}
          <SlotChoiceList request={r} pro={pro} slots={r.proOptions ?? []} selected={forward} onToggle={(s) => setForward((f) => (f.some((x) => sameSlot(x, s)) ? f.filter((x) => !sameSlot(x, s)) : [...f, s]))} />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" icon={Send} disabled={!forward.length} onClick={() => { store.sendOptions(r.id, forward); toast(t('coordFlow.optionsSent', { name: student.firstName })); }}>
              {t('coordFlow.sendOptions', { count: forward.length, name: student.firstName })}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setCoordinate(true)}>{t('coordFlow.askAgain', { pro: proFirst })}</Button>
          </div>
        </>
      )}

      {r.status === 'choosing' && (
        <div className="mt-4 rounded-panel bg-marfil px-4 py-3">
          <p className="flex items-center gap-2 font-titular text-[14px] font-bold text-grafito-900"><Hourglass aria-hidden className="size-4" />{t('coordFlow.waitingStudent', { name: student.firstName })}</p>
          <div className="mt-2"><Chips slots={r.options ?? []} /></div>
        </div>
      )}

      {r.status === 'chosen' && r.chosenSlot && (() => {
        const free = isSlotStillFree(store.events, r, r.chosenSlot, pro);
        return (
          <>
            {step(3, t('coordFlow.step5', { name: student.firstName, pro: proFirst }))}
            <div className="rounded-panel border-2 border-coral-600 bg-area-sport-soft px-4 py-3">
              <p className="font-titular text-titular-s font-extrabold text-grafito-900">
                {fmt.dayLong(parseISO(r.chosenSlot.start))} · {fmt.range(parseISO(r.chosenSlot.start), parseISO(r.chosenSlot.end))}
              </p>
              <p className={clsx('mt-1 inline-flex items-center gap-1 text-micro font-semibold', free ? 'text-status-approved-fg' : 'text-status-rejected-fg')}>
                {free ? <CheckCircle2 aria-hidden className="size-3.5" /> : <CircleSlash aria-hidden className="size-3.5" />}
                {free ? t('tutor.slotFree') : t('tutor.slotBusy')}
              </p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" icon={CalendarCheck2} disabled={!free} onClick={() => { store.approveRequest(r.id, r.chosenSlot!); toast(t('coordFlow.confirmed', { name: student.firstName, pro: proFirst })); }}>
                {t('coordFlow.confirm', { pro: proFirst })}
              </Button>
              {!free && <Button size="sm" variant="ghost" onClick={() => setCoordinate(true)}>{t('coordFlow.askAgain', { pro: proFirst })}</Button>}
            </div>
          </>
        );
      })()}

      {coordinate && <CoordinateDialog r={r} onClose={() => setCoordinate(false)} />}

      {reject && (
        <Dialog
          open
          onClose={() => setReject(false)}
          size="sm"
          title={t('tutor.reject')}
          subtitle={`${fullName(student)} · ${t(`services.${r.service}`)}`}
          footer={
            <>
              <Button variant="ghost" onClick={() => setReject(false)}>{t('app.cancel')}</Button>
              <Button disabled={!reason.trim()} onClick={() => { store.rejectRequest(r.id, reason.trim()); toast(t('tutor.rejected', { name: student.firstName })); setReject(false); }}>
                {t('tutor.rejectSend')}
              </Button>
            </>
          }
        >
          <label htmlFor={`rej-${r.id}`} className="mb-1.5 block font-titular text-[14px] font-bold text-grafito-900">{t('tutor.rejectReason')}</label>
          <textarea id={`rej-${r.id}`} data-autofocus rows={4} className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('tutor.rejectPlaceholder')} />
        </Dialog>
      )}
    </article>
  );
}
