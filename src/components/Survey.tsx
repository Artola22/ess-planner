import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { ClipboardList, EyeOff, Star } from 'lucide-react';
import { useStore, useToasts } from '../store/useStore';
import { STUDENTS } from '../data/catalog';
import { currentTerm } from '../lib/term';
import { tx } from '../lib/format';
import { Button, Card, inputClass } from './ui';
import { Dialog } from './Dialog';

export const QUESTIONS = {
  student: ['sport', 'studies', 'residence', 'tutor', 'balance'],
  family: ['communication', 'tutor', 'progress', 'residence', 'overall'],
} as const;

/** Aviso de la encuesta del trimestre para alumno o familia (desaparece al responder) */
export function SurveyBanner({ who, audience }: { who: string; audience: 'student' | 'family' }) {
  const { t } = useTranslation();
  const term = currentTerm();
  const done = useStore((s) => s.surveyDone.includes(`${who}@${term.key}`));
  const submit = useStore((s) => s.submitSurvey);
  const toast = useToasts((s) => s.push);
  const [open, setOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [comment, setComment] = useState('');
  if (done) return null;
  const qs = QUESTIONS[audience];
  const complete = qs.every((q) => answers[q]);

  return (
    <>
      <section className="flex flex-wrap items-center gap-4 rounded-panel bg-grafito-900 px-4 py-3 text-marfil on-dark">
        <span className="grid size-10 shrink-0 place-items-center rounded-boton bg-amarillo text-grafito-900"><ClipboardList aria-hidden className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="font-titular text-[15px] font-extrabold">{t('survey.bannerTitle', { n: term.n })}</p>
          <p className="text-[13.5px] text-marfil/80">{t('survey.bannerSub')}</p>
        </div>
        <Button size="sm" variant="light" onClick={() => setOpen(true)}>{t('survey.answer')}</Button>
      </section>
      {open && (
        <Dialog
          open
          onClose={() => setOpen(false)}
          title={t('survey.title', { n: term.n })}
          subtitle={<span className="inline-flex items-center gap-1.5"><EyeOff aria-hidden className="size-4" />{t('survey.anon')}</span>}
          footer={
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>{t('app.cancel')}</Button>
              <Button
                disabled={!complete}
                onClick={() => {
                  submit(who, { audience, term: term.key, answers, comment: comment.trim() || undefined });
                  toast(t('survey.thanks'));
                  setOpen(false);
                }}
              >
                {t('survey.send')}
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-5">
            {qs.map((q) => (
              <fieldset key={q}>
                <legend className="mb-2 font-titular text-[14.5px] font-bold text-grafito-900">{t(`survey.q.${audience}.${q}`)}</legend>
                <div role="radiogroup" className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((v) => (
                    <button
                      key={v}
                      type="button"
                      role="radio"
                      aria-checked={answers[q] === v}
                      aria-label={`${v} / 5`}
                      onClick={() => setAnswers({ ...answers, [q]: v })}
                      className={clsx('grid h-11 flex-1 place-items-center rounded-boton border-2 transition-colors', answers[q] >= v ? 'border-amarillo bg-area-residence-soft' : 'border-linea bg-blanco hover:border-grafito-500')}
                    >
                      <Star aria-hidden className={clsx('size-5', answers[q] >= v ? 'fill-amarillo text-amarillo-600' : 'text-trazo')} />
                    </button>
                  ))}
                </div>
              </fieldset>
            ))}
            <div>
              <label htmlFor="sv-comment" className="mb-1.5 block font-titular text-[14.5px] font-bold text-grafito-900">
                {t('survey.comment')} <span className="font-cuerpo font-normal text-grafito-500">({t('app.optional')})</span>
              </label>
              <textarea id="sv-comment" rows={3} className={inputClass} value={comment} onChange={(e) => setComment(e.target.value)} />
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}

/** Resultados para dirección: participación, media por pregunta y comentarios */
export function SurveyResults() {
  const { t } = useTranslation();
  const term = currentTerm();
  const all = useStore((s) => s.surveys).filter((r) => r.term === term.key);
  const done = useStore((s) => s.surveyDone).filter((d) => d.endsWith(`@${term.key}`));

  return (
    <div className="flex flex-col gap-6">
      <p className="flex items-center gap-2 text-[14px] text-grafito"><EyeOff aria-hidden className="size-4" />{t('survey.resultsNote')}</p>
      <div className="grid gap-6 lg:grid-cols-2">
        {(['student', 'family'] as const).map((aud) => {
          const rs = all.filter((r) => r.audience === aud);
          const answered = done.filter((d) => d.startsWith(`${aud}:`)).length;
          return (
            <Card key={aud} className="bg-blanco p-5">
              <div className="mb-4 flex items-end justify-between gap-2">
                <h3 className="font-titular text-titular-s font-extrabold text-grafito-900">{t(`survey.audience.${aud}`)}</h3>
                <span className="text-micro text-grafito-500">{t('survey.participation', { done: answered, total: STUDENTS.length })}</span>
              </div>
              <ul className="flex flex-col gap-3">
                {QUESTIONS[aud].map((q) => {
                  const vals = rs.map((r) => r.answers[q]).filter(Boolean);
                  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
                  return (
                    <li key={q}>
                      <div className="mb-1 flex justify-between gap-2 text-[14px]">
                        <span className="text-grafito-900">{t(`survey.q.${aud}.${q}`)}</span>
                        <span className="font-titular font-extrabold text-grafito-900">{vals.length ? avg.toFixed(1).replace('.', ',') : '—'}</span>
                      </div>
                      <div aria-hidden className="h-2 overflow-hidden rounded-pastilla bg-marfil-200">
                        <div className={clsx('h-full rounded-pastilla', avg >= 4 ? 'bg-status-approved-fg' : avg >= 3 ? 'bg-amarillo' : 'bg-coral-600')} style={{ width: `${(avg / 5) * 100}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
              {rs.some((r) => r.comment) && (
                <>
                  <h4 className="mb-2 mt-5 font-titular text-rotulo font-bold uppercase tracking-rotulo text-grafito-500">{t('survey.comments')}</h4>
                  <ul className="flex flex-col gap-2">
                    {rs.filter((r) => r.comment).map((r) => <li key={r.id} className="rounded-panel bg-marfil px-3 py-2 text-[14px] text-grafito-900">“{tx(t, r.comment)}”</li>)}
                  </ul>
                </>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/** Media global de satisfacción (para el panel de dirección) */
export function useSatisfaction() {
  const term = currentTerm();
  const all = useStore((s) => s.surveys).filter((r) => r.term === term.key);
  const vals = all.flatMap((r) => Object.values(r.answers));
  return { avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0, responses: all.length };
}
