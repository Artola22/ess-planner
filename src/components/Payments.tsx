import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { format, parseISO, startOfDay } from 'date-fns';
import { CheckCircle2, Download, Receipt } from 'lucide-react';
import { useStore, useToasts } from '../store/useStore';
import { STUDENTS, fullName, studentById } from '../data/catalog';
import { downloadBlob, makePdf } from '../lib/docs';
import { useFmt } from '../lib/format';
import { intlLocale } from '../i18n/languages';
import type { Payment } from '../types';
import { Avatar } from './common';
import { Card } from './ui';

export type PayStatus = 'paid' | 'pending' | 'overdue';
export const payStatus = (p: Payment): PayStatus => (p.paidAt ? 'paid' : parseISO(p.due) < startOfDay(new Date()) ? 'overdue' : 'pending');

export function useMoney() {
  const { i18n } = useTranslation();
  const f = new Intl.NumberFormat(intlLocale(i18n.language), { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  return (n: number) => f.format(n);
}

const BADGE: Record<PayStatus, string> = {
  paid: 'bg-status-approved-bg text-status-approved-fg',
  pending: 'bg-status-pending-bg text-status-pending-fg',
  overdue: 'bg-status-rejected-bg text-status-rejected-fg',
};

export function PayBadge({ s }: { s: PayStatus }) {
  const { t } = useTranslation();
  return <span className={clsx('inline-flex rounded-pastilla px-2.5 py-1 font-titular text-micro font-bold', BADGE[s])}>{t(`payments.status.${s}`)}</span>;
}

/** Pagos de un alumno, para su familia */
export function FamilyPayments({ studentId }: { studentId: string }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const money = useMoney();
  const list = useStore((s) => s.payments).filter((p) => p.studentId === studentId).sort((a, b) => a.due.localeCompare(b.due));
  const student = studentById(studentId);
  const total = list.reduce((a, p) => a + p.amount, 0);
  const paid = list.filter((p) => p.paidAt).reduce((a, p) => a + p.amount, 0);
  const next = list.find((p) => !p.paidAt);
  const overdue = list.filter((p) => payStatus(p) === 'overdue');

  const receipt = (p: Payment) =>
    downloadBlob(
      `${t('payments.receipt')} - ${t(p.conceptKey)}.pdf`,
      makePdf(t('payments.receipt'), [
        `# ${fullName(student)}`,
        `${t('payments.concept')}: ${t(p.conceptKey)}`,
        `${t('payments.amount')}: ${money(p.amount)}`,
        `${t('payments.paidOn')}: ${p.paidAt ? fmt.dayLong(parseISO(p.paidAt)) : '—'}`,
        '',
        t('payments.exampleNote'),
      ], 'European School of Sports · ESS Planner · Demo'),
    );

  return (
    <section aria-labelledby="pay-title" className="flex flex-col gap-5">
      <div>
        <h2 id="pay-title" className="font-titular text-titular-l font-extrabold tracking-titular text-grafito-900">{t('payments.title')}</h2>
        <p className="mt-1 text-grafito-500">{t('payments.sub', { name: student.firstName })}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="bg-blanco p-4">
          <p className="text-micro text-grafito-500">{t('payments.totalYear')}</p>
          <p className="font-titular text-[26px] font-extrabold tracking-display text-grafito-900">{money(total)}</p>
          <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-pastilla bg-marfil-200"><div className="h-full bg-status-approved-fg" style={{ width: `${(paid / Math.max(1, total)) * 100}%` }} /></div>
          <p className="mt-1 text-micro text-grafito-500">{t('payments.paidSoFar', { amount: money(paid) })}</p>
        </Card>
        <Card className="bg-blanco p-4">
          <p className="text-micro text-grafito-500">{t('payments.next')}</p>
          {next ? (
            <>
              <p className="font-titular text-[26px] font-extrabold tracking-display text-grafito-900">{money(next.amount)}</p>
              <p className="text-[14px] text-grafito-900">{t(next.conceptKey)} · {fmt.dayShort(parseISO(next.due))}</p>
            </>
          ) : (
            <p className="mt-1 flex items-center gap-2 font-titular font-bold text-status-approved-fg"><CheckCircle2 aria-hidden className="size-5" />{t('payments.allPaid')}</p>
          )}
        </Card>
        <Card className={clsx('p-4', overdue.length ? 'border-coral-600 bg-status-rejected-bg' : 'bg-blanco')}>
          <p className="text-micro text-grafito-500">{t('payments.overdue')}</p>
          <p className="font-titular text-[26px] font-extrabold tracking-display text-grafito-900">{money(overdue.reduce((a, p) => a + p.amount, 0))}</p>
          <p className="text-[14px] text-grafito-900">{overdue.length ? t('payments.overdueHint') : t('payments.noneOverdue')}</p>
        </Card>
      </div>
      <ul className="divide-y divide-linea overflow-hidden rounded-panel border border-linea bg-blanco">
        {list.map((p) => {
          const st = payStatus(p);
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-boton bg-marfil-200 text-grafito-900"><Receipt aria-hidden className="size-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="font-titular text-[14.5px] font-bold text-grafito-900">{t(p.conceptKey)}</p>
                <p className="text-micro text-grafito-500">{st === 'paid' ? t('payments.paidOnShort', { date: fmt.dayShort(parseISO(p.paidAt!)) }) : t('payments.dueOn', { date: fmt.dayShort(parseISO(p.due)) })}</p>
              </div>
              <span className="font-titular text-[15px] font-extrabold text-grafito-900">{money(p.amount)}</span>
              <PayBadge s={st} />
              {st === 'paid' && (
                <button type="button" onClick={() => receipt(p)} aria-label={t('payments.downloadReceipt', { concept: t(p.conceptKey) })} className="grid size-10 place-items-center rounded-pastilla text-grafito-900 hover:bg-marfil-200">
                  <Download aria-hidden className="size-5" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-micro text-grafito-500">{t('payments.exampleNote')}</p>
    </section>
  );
}

/** Vista de coordinación: todos los alumnos */
export function CoordPayments() {
  const { t } = useTranslation();
  const fmt = useFmt();
  const money = useMoney();
  const payments = useStore((s) => s.payments);
  const markPaid = useStore((s) => s.markPaid);
  const toast = useToasts((s) => s.push);
  const overdueAll = payments.filter((p) => payStatus(p) === 'overdue');
  const in30 = payments.filter((p) => !p.paidAt && payStatus(p) === 'pending' && parseISO(p.due) <= new Date(Date.now() + 30 * 864e5));
  const totalPaid = payments.filter((p) => p.paidAt).reduce((a, p) => a + p.amount, 0);
  const totalAll = payments.reduce((a, p) => a + p.amount, 0);

  return (
    <section className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="bg-blanco p-4"><p className="text-micro text-grafito-500">{t('payments.collected')}</p><p className="font-titular text-[26px] font-extrabold tracking-display text-grafito-900">{money(totalPaid)}</p><p className="text-micro text-grafito-500">{t('payments.ofTotal', { amount: money(totalAll) })}</p></Card>
        <Card className="bg-blanco p-4"><p className="text-micro text-grafito-500">{t('payments.due30')}</p><p className="font-titular text-[26px] font-extrabold tracking-display text-grafito-900">{money(in30.reduce((a, p) => a + p.amount, 0))}</p><p className="text-micro text-grafito-500">{t('payments.count', { count: in30.length })}</p></Card>
        <Card className={clsx('p-4', overdueAll.length ? 'border-coral-600 bg-status-rejected-bg' : 'bg-blanco')}><p className="text-micro text-grafito-500">{t('payments.overdue')}</p><p className="font-titular text-[26px] font-extrabold tracking-display text-grafito-900">{money(overdueAll.reduce((a, p) => a + p.amount, 0))}</p><p className="text-micro text-grafito-500">{t('payments.count', { count: overdueAll.length })}</p></Card>
      </div>

      {overdueAll.length > 0 && (
        <div>
          <h3 className="mb-2 font-titular text-titular-s font-extrabold text-grafito-900">{t('payments.overdueList')}</h3>
          <ul className="divide-y divide-linea overflow-hidden rounded-panel border border-linea bg-blanco">
            {overdueAll.map((p) => {
              const s = studentById(p.studentId);
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <Avatar student={s} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="font-titular text-[14.5px] font-bold text-grafito-900">{fullName(s)}</p>
                    <p className="text-micro text-grafito-500">{t(p.conceptKey)} · {t('payments.dueOn', { date: fmt.dayShort(parseISO(p.due)) })}</p>
                  </div>
                  <span className="font-titular font-extrabold text-grafito-900">{money(p.amount)}</span>
                  <button type="button" onClick={() => { markPaid(p.id); toast(t('payments.marked')); }} className="rounded-boton border-2 border-grafito-900 px-3 py-1.5 font-titular text-[13px] font-bold text-grafito-900 hover:bg-grafito-900 hover:text-marfil">
                    {t('payments.markPaid')}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-[14px]">
            <thead className="bg-marfil-200">
              <tr className="font-titular text-[12px] font-bold uppercase tracking-etiqueta text-grafito-500">
                <th scope="col" className="px-4 py-3">{t('coord.colStudent')}</th>
                <th scope="col" className="px-3 py-3 text-right">{t('payments.totalYear')}</th>
                <th scope="col" className="px-3 py-3 text-right">{t('payments.status.paid')}</th>
                <th scope="col" className="px-3 py-3">{t('payments.next')}</th>
                <th scope="col" className="px-4 py-3">{t('payments.state')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linea bg-blanco">
              {STUDENTS.map((s) => {
                const list = payments.filter((p) => p.studentId === s.id).sort((a, b) => a.due.localeCompare(b.due));
                const total = list.reduce((a, p) => a + p.amount, 0);
                const paid = list.filter((p) => p.paidAt).reduce((a, p) => a + p.amount, 0);
                const next = list.find((p) => !p.paidAt);
                const worst: PayStatus = list.some((p) => payStatus(p) === 'overdue') ? 'overdue' : next ? 'pending' : 'paid';
                return (
                  <tr key={s.id}>
                    <th scope="row" className="px-4 py-3 font-normal"><span className="flex items-center gap-3"><Avatar student={s} size="sm" /><span className="font-titular font-bold text-grafito-900">{fullName(s)}</span></span></th>
                    <td className="px-3 py-3 text-right font-titular font-bold tabular-nums">{money(total)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{money(paid)}</td>
                    <td className="px-3 py-3">{next ? `${money(next.amount)} · ${format(parseISO(next.due), 'dd/MM')}` : '—'}</td>
                    <td className="px-4 py-3"><PayBadge s={worst} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <p className="text-micro text-grafito-500">{t('payments.exampleNote')}</p>
    </section>
  );
}
