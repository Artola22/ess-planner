import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { parseISO } from 'date-fns';
import { ArrowLeft, ArrowRight, Apple, BookOpen, Brain, Check, HeartPulse, MessagesSquare, Send, type LucideIcon } from 'lucide-react';
import { Dialog } from './Dialog';
import { Button, inputClass } from './ui';
import { SlotPicker } from './SlotPicker';
import { useStore } from '../store/useStore';
import { SERVICES, SERVICE_DURATION, SUBJECTS, professionalFor, studentById, tutorById } from '../data/catalog';
import { useFmt } from '../lib/format';
import type { ServiceKind, Slot, Subject } from '../types';

export const SERVICE_ICON: Record<ServiceKind, LucideIcon> = {
  psychology: Brain,
  nutrition: Apple,
  physio: HeartPulse,
  reinforcement: BookOpen,
  academicTutoring: MessagesSquare,
};

const STEPS = ['service', 'reason', 'slots', 'review'] as const;

export function NumberedSteps({ current, steps }: { current: number; steps: string[] }) {
  const { t } = useTranslation();
  return (
    <ol className="grid gap-2" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }} aria-label={t('wizard.step', { n: current + 1, total: steps.length })}>
      {steps.map((s, i) => (
        <li key={s} aria-current={i === current ? 'step' : undefined} className="flex flex-col gap-1.5">
          <span className={clsx('h-1 rounded-pastilla', i <= current ? 'bg-coral-600' : 'bg-linea')} />
          <span className={clsx('flex items-center gap-1.5 font-titular text-[12.5px] font-bold', i === current ? 'text-grafito-900' : 'text-grafito-500')}>
            <span className={clsx('font-extrabold', i < current ? 'text-coral-600' : '')}>{i < current ? <Check aria-hidden className="inline size-3.5" strokeWidth={3} /> : i + 1}</span>
            <span className="truncate">{s}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function RequestWizard({ open, onClose, studentId }: { open: boolean; onClose: () => void; studentId: string }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const createRequest = useStore((s) => s.createRequest);
  const student = studentById(studentId);
  const tutor = tutorById(student.tutorId);

  const [step, setStep] = useState(0);
  const [service, setService] = useState<ServiceKind | null>(null);
  const [subject, setSubject] = useState<Subject | null>(null);
  const [reason, setReason] = useState('');
  const [slots, setSlots] = useState<Slot[]>([]);
  const [sent, setSent] = useState(false);

  const reset = () => {
    setStep(0); setService(null); setSubject(null); setReason(''); setSlots([]); setSent(false);
  };
  const close = () => { onClose(); setTimeout(reset, 250); };

  const professional = service && (service !== 'reinforcement' || subject) ? professionalFor(service, student, subject ?? undefined) : null;
  const canNext = step === 0 ? !!professional : step === 1 ? true : step === 2 ? slots.length > 0 : true;

  const send = () => {
    if (!service || !professional) return;
    createRequest({ studentId, service, subject: subject ?? undefined, professionalId: professional.id, reason: reason.trim() || undefined, slots });
    setSent(true);
  };

  const stepLabels = STEPS.map((s) => t(`wizard.stepsShort.${s}`));

  if (sent) {
    return (
      <Dialog open={open} onClose={close} title={t('wizard.sentTitle')} size="sm" footer={<Button onClick={close} data-autofocus>{t('wizard.done')}</Button>}>
        <div className="flex flex-col items-center gap-4 py-4 text-center">
          <span className="grid size-16 place-items-center rounded-pastilla bg-status-approved-bg text-status-approved-fg animate-rise">
            <Check aria-hidden className="size-8" strokeWidth={3} />
          </span>
          <p className="max-w-sm text-destacado text-grafito-900">{t('wizard.sentBody', { tutor: tutor.name })}</p>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      size="lg"
      title={t('wizard.title')}
      subtitle={
        <div className="flex flex-col gap-4">
          <span>{t('wizard.subtitle')}</span>
          <NumberedSteps current={step} steps={stepLabels} />
        </div>
      }
      footer={
        <>
          {step > 0 && (
            <Button variant="ghost" icon={ArrowLeft} onClick={() => setStep(step - 1)} className="mr-auto">
              {t('app.back')}
            </Button>
          )}
          {step < 3 ? (
            <Button onClick={() => setStep(step + 1)} disabled={!canNext}>
              {t('app.next')} <ArrowRight aria-hidden className="size-[18px]" />
            </Button>
          ) : (
            <Button icon={Send} onClick={send}>{t('wizard.send')}</Button>
          )}
        </>
      }
    >
      <div key={step} className="animate-rise">
        <h3 className="mb-4 flex items-baseline gap-3 font-titular text-titular-m font-extrabold tracking-titular text-grafito-900">
          <span className="text-display-s text-coral-600">{step + 1}</span>
          {t(`wizard.steps.${STEPS[step]}`)}
        </h3>

        {step === 0 && (
          <div className="flex flex-col gap-5">
            <div className="grid gap-3 sm:grid-cols-2">
              {SERVICES.map((s) => {
                const Icon = SERVICE_ICON[s];
                const p = s === 'reinforcement' ? null : professionalFor(s, student);
                const sel = service === s;
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={sel}
                    onClick={() => { setService(s); setSlots([]); if (s !== 'reinforcement') setSubject(null); }}
                    className={clsx(
                      'flex items-start gap-3 rounded-panel border-2 p-4 text-left transition-colors',
                      sel ? 'border-coral-600 bg-area-sport-soft' : 'border-linea bg-blanco hover:border-grafito-500',
                    )}
                  >
                    <span className={clsx('grid size-11 shrink-0 place-items-center rounded-boton', sel ? 'bg-coral-600 text-marfil' : 'bg-marfil-200 text-grafito-900')}>
                      <Icon aria-hidden className="size-5" />
                    </span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="font-titular text-[15.5px] font-bold text-grafito-900">{t(`services.${s}`)}</span>
                      <span className="text-[14px] text-grafito">{t(`serviceDesc.${s}`)}</span>
                      <span className="mt-1 text-micro text-grafito-500">
                        {t('wizard.duration', { min: SERVICE_DURATION[s] })}
                        {p && <> · {t('wizard.with', { name: p.name })}</>}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            {service === 'reinforcement' && (
              <fieldset className="animate-rise" ref={(el) => el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })}>
                <legend className="mb-2 font-titular text-[14px] font-bold text-grafito-900">{t('wizard.subject')}</legend>
                <div className="flex flex-wrap gap-2">
                  {SUBJECTS.map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      aria-pressed={subject === sub}
                      onClick={() => { setSubject(sub); setSlots([]); }}
                      className={clsx(
                        'rounded-pastilla border-2 px-4 py-1.5 font-titular text-[14px] font-bold transition-colors',
                        subject === sub ? 'border-grafito-900 bg-grafito-900 text-marfil' : 'border-linea bg-blanco text-grafito-900 hover:border-grafito-500',
                      )}
                    >
                      {t(`subjects.${sub}`)}
                    </button>
                  ))}
                </div>
                {!subject && <p className="mt-2 text-micro text-grafito-500">{t('wizard.subjectRequired')}</p>}
              </fieldset>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-2">
            <label htmlFor="reason" className="font-titular text-[14px] font-bold text-grafito-900">
              {t('wizard.reasonLabel')} <span className="font-cuerpo font-normal text-grafito-500">({t('app.optional')})</span>
            </label>
            <textarea
              id="reason"
              data-autofocus
              rows={4}
              maxLength={280}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('wizard.reasonPlaceholder')}
              className={inputClass}
            />
            <div className="flex justify-between text-micro text-grafito-500">
              <span>{t('wizard.reasonHint')}</span>
              <span aria-hidden>{reason.length}/280</span>
            </div>
          </div>
        )}

        {step === 2 && professional && service && (
          <div className="flex flex-col gap-4">
            <p className="text-grafito">{t('wizard.slotsHelp', { name: professional.name })}</p>
            <SlotPicker studentId={studentId} professional={professional} durationMin={SERVICE_DURATION[service]} selected={slots} onChange={setSlots} />
          </div>
        )}

        {step === 3 && service && professional && (
          <dl className="grid gap-4 rounded-panel border border-linea bg-blanco p-5">
            <div>
              <dt className="font-titular text-rotulo font-bold uppercase tracking-rotulo text-grafito-500">{t('wizard.summaryService')}</dt>
              <dd className="mt-1 font-titular text-titular-s font-bold text-grafito-900">
                {t(`services.${service}`)}
                {subject && ` · ${t(`subjects.${subject}`)}`}
              </dd>
              <dd className="text-grafito-500">{t('wizard.with', { name: professional.name })} · {t('wizard.duration', { min: SERVICE_DURATION[service] })}</dd>
            </div>
            <div>
              <dt className="font-titular text-rotulo font-bold uppercase tracking-rotulo text-grafito-500">{t('wizard.summaryReason')}</dt>
              <dd className="mt-1 text-grafito-900">{reason.trim() || <span className="text-grafito-500">{t('wizard.noReason')}</span>}</dd>
            </div>
            <div>
              <dt className="font-titular text-rotulo font-bold uppercase tracking-rotulo text-grafito-500">{t('wizard.summarySlots')}</dt>
              <dd>
                <ol className="mt-2 flex flex-col gap-2">
                  {slots.map((s, i) => (
                    <li key={s.start} className="flex items-center gap-3">
                      <span className="grid size-7 place-items-center rounded-pastilla bg-grafito-900 font-titular text-[13px] font-extrabold text-marfil">{i + 1}</span>
                      <span className="font-titular font-bold text-grafito-900">
                        {fmt.dayLong(parseISO(s.start))} · {fmt.range(parseISO(s.start), parseISO(s.end))}
                      </span>
                    </li>
                  ))}
                </ol>
              </dd>
            </div>
          </dl>
        )}
      </div>
    </Dialog>
  );
}
