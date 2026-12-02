import { useTranslation } from 'react-i18next';
import { parseISO } from 'date-fns';
import clsx from 'clsx';
import { useState } from 'react';
import { CalendarCheck2, CalendarPlus, Hourglass, Inbox, Sparkles } from 'lucide-react';
import { useStore, useToasts } from '../store/useStore';
import { professionalById } from '../data/catalog';
import { tx, useFmt } from '../lib/format';
import type { AppointmentRequest, Slot } from '../types';
import { SlotChoiceList } from './Coordination';
import { Button, EmptyState, StatusBadge } from './ui';
import { ChangeRequestCard } from './ChangeRequests';
import { SERVICE_ICON } from './RequestWizard';

const ORDER: Record<AppointmentRequest['status'], number> = { choosing: 0, pending: 1, askingPro: 2, proReplied: 2, chosen: 3, rejected: 4, approved: 5, withdrawn: 6 };

export function RequestCard({ r, readOnly, onShowDate }: { r: AppointmentRequest; readOnly?: boolean; onShowDate?: (d: Date) => void }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const store = useStore();
  const toast = useToasts((s) => s.push);
  const pro = professionalById(r.professionalId)!;
  const Icon = SERVICE_ICON[r.service];
  const event = r.eventId ? store.events.find((e) => e.id === r.eventId) : undefined;
  const [pick, setPick] = useState<Slot | null>(null);

  return (
    <article className={clsx('rounded-panel border bg-blanco p-4 sm:p-5', r.status === 'choosing' && !readOnly ? 'border-status-counter-fg/40 ring-2 ring-status-counter-bg' : 'border-linea')}>
      <header className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-boton bg-marfil-200 text-grafito-900">
          <Icon aria-hidden className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-titular text-[16px] font-bold leading-titular text-grafito-900">
            {t(`services.${r.service}`)}
            {r.subject && ` · ${t(`subjects.${r.subject}`)}`}
          </h3>
          <p className="text-micro text-grafito-500">
            {t('requests.with', { name: pro.name })} · {t('requests.sentAgo', { ago: fmt.ago(parseISO(r.createdAt)) })}
          </p>
          <div className="mt-2"><StatusBadge status={r.status} /></div>
        </div>
      </header>

      {r.reason && <p className="mt-3 text-[14.5px] text-grafito">“{tx(t, r.reason)}”</p>}

      {r.status === 'pending' && (
        <div className="mt-3">
          <p className="mb-1.5 font-titular text-rotulo font-bold uppercase tracking-rotulo text-grafito-500">{t('requests.proposed')}</p>
          <ul className="flex flex-wrap gap-1.5">
            {r.slots.map((s) => (
              <li key={s.start} className="rounded-pastilla border border-dashed border-grafito-500 px-2.5 py-1 font-titular text-[12.5px] font-bold text-grafito-900">
                {fmt.dayShort(parseISO(s.start))} · {fmt.time(parseISO(s.start))}
              </li>
            ))}
          </ul>
        </div>
      )}

      {(r.status === 'askingPro' || r.status === 'proReplied') && (
        <p className="mt-3 flex items-center gap-2 rounded-panel bg-marfil-200 px-4 py-3 text-[14.5px] text-grafito-900">
          <Hourglass aria-hidden className="size-4 shrink-0" />
          {t('coordFlow.studentCoordinating', { pro: pro.name })}
        </p>
      )}

      {r.status === 'choosing' && r.options && (
        <div className="mt-4 rounded-panel bg-status-counter-bg p-4">
          <p className="mb-3 flex items-center gap-2 font-titular text-[14px] font-bold text-status-counter-fg">
            <Sparkles aria-hidden className="size-4" /> {t('coordFlow.studentPick', { pro: pro.name.split(' ')[0] })}
          </p>
          {readOnly ? (
            <ul className="flex flex-col gap-1">
              {r.options.map((s) => (
                <li key={s.start} className="font-titular text-[14px] font-bold text-grafito-900">{fmt.dayLong(parseISO(s.start))} · {fmt.range(parseISO(s.start), parseISO(s.end))}</li>
              ))}
            </ul>
          ) : (
            <>
              <SlotChoiceList request={r} pro={pro} slots={r.options} selected={pick ? [pick] : []} onToggle={setPick} single />
              <Button size="sm" className="mt-3" disabled={!pick} onClick={() => { store.chooseOption(r.id, pick!); toast(t('coordFlow.studentChosen')); }}>
                {t('coordFlow.studentConfirm')}
              </Button>
            </>
          )}
        </div>
      )}

      {r.status === 'chosen' && r.chosenSlot && (
        <p className="mt-3 flex items-start gap-2 rounded-panel bg-status-pending-bg/40 px-4 py-3 text-[14.5px] text-grafito-900">
          <Hourglass aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            <span className="font-titular font-bold">{fmt.dayLong(parseISO(r.chosenSlot.start))} · {fmt.range(parseISO(r.chosenSlot.start), parseISO(r.chosenSlot.end))}</span>
            <br />
            {t('coordFlow.studentClosing', { pro: pro.name.split(' ')[0] })}
          </span>
        </p>
      )}

      {r.status === 'rejected' && r.rejectionReason && (
        <p className="mt-3 rounded-panel bg-status-rejected-bg px-4 py-3 text-[14.5px] text-grafito-900">
          <span className="font-titular font-bold text-status-rejected-fg">{t('requests.rejectedReason')}: </span>
          {tx(t, r.rejectionReason)}
        </p>
      )}

      {r.status === 'approved' && event?.start && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-[14.5px] text-status-approved-fg">
            <CalendarCheck2 aria-hidden className="size-4" />
            <span className="font-titular font-bold">{t('requests.approvedFor', { date: fmt.dayShort(parseISO(event.start)), time: fmt.time(parseISO(event.start)) })}</span>
          </p>
          {onShowDate && (
            <button type="button" onClick={() => onShowDate(parseISO(event.start!))} className="font-titular text-[13.5px] font-bold text-coral-600 underline underline-offset-4 hover:text-coral-700">
              {t('requests.viewInCalendar')} →
            </button>
          )}
        </div>
      )}

      {r.status === 'pending' && !readOnly && (
        <div className="mt-3 flex justify-end">
          <button type="button" onClick={() => { store.withdrawRequest(r.id); toast(t('requests.withdrawn')); }} className="font-titular text-[13px] font-bold text-grafito-500 underline underline-offset-4 hover:text-grafito-900">
            {t('requests.withdraw')}
          </button>
        </div>
      )}
    </article>
  );
}

export function RequestList({ studentId, readOnly, onNew, onShowDate, title }: { studentId: string; readOnly?: boolean; onNew?: () => void; onShowDate?: (d: Date) => void; title?: string }) {
  const { t } = useTranslation();
  const requests = useStore((s) => s.requests)
    .filter((r) => r.studentId === studentId && r.status !== 'withdrawn')
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.updatedAt.localeCompare(a.updatedAt));
  const changes = useStore((s) => s.changeRequests)
    .filter((c) => c.studentId === studentId)
    .sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending') || b.updatedAt.localeCompare(a.updatedAt));

  return (
    <section aria-labelledby="req-title">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="req-title" className="font-titular text-titular-m font-extrabold tracking-titular text-grafito-900">{title ?? t('requests.title')}</h2>
        {onNew && <Button size="sm" icon={CalendarPlus} onClick={onNew}>{t('student.requestCta')}</Button>}
      </div>
      {requests.length === 0 ? (
        <div className="rounded-panel border border-dashed border-trazo">
          <EmptyState icon={Inbox} title={readOnly ? t('requests.emptyFamily') : t('requests.empty')} hint={readOnly ? undefined : t('requests.emptyHint')} action={onNew && <Button onClick={onNew}>{t('student.requestCta')}</Button>} />
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {requests.map((r) => (
            <li key={r.id}><RequestCard r={r} readOnly={readOnly} onShowDate={onShowDate} /></li>
          ))}
        </ul>
      )}
      {changes.length > 0 && (
        <>
          <h3 className="mb-3 mt-8 font-titular text-titular-s font-extrabold tracking-titular text-grafito-900">{t('change.listTitle')}</h3>
          <ul className="flex flex-col gap-3">
            {changes.map((c) => (
              <li key={c.id}><ChangeRequestCard cr={c} mode={readOnly ? 'family' : 'student'} /></li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
