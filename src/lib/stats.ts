import { intlLocale } from '../i18n/languages';
import { addDays, differenceInMinutes } from 'date-fns';
import type { AppointmentRequest, Area, PlannerEvent, Professional } from '../types';
import { SERVICE_KINDS } from '../data/catalog';
import { atTime, expandAll, weekStart } from './time';

export const thisWeek = (now = new Date()) => {
  const from = weekStart(now);
  return { from, to: addDays(from, 7) };
};

const counts = (e: PlannerEvent) => e.status !== 'cancelled' && e.kind !== 'curfew';

export function hoursByArea(events: PlannerEvent[], studentId: string, from: Date, to: Date): Record<Area, number> {
  const out: Record<Area, number> = { sport: 0, education: 0, residence: 0 };
  for (const i of expandAll(events.filter(counts), from, to, studentId)) out[i.event.area] += differenceInMinutes(i.end, i.start) / 60;
  for (const k of Object.keys(out) as Area[]) out[k] = Math.round(out[k] * 2) / 2;
  return out;
}

/** Solicitudes de cita que siguen abiertas (en cualquier paso del recorrido) */
export const OPEN_REQUEST: AppointmentRequest['status'][] = ['pending', 'choosing', 'chosen'];
export const isOpenRequest = (r: AppointmentRequest) => OPEN_REQUEST.includes(r.status);

export const isAppointment = (e: PlannerEvent) => SERVICE_KINDS.includes(e.kind);

export function appointmentsIn(events: PlannerEvent[], from: Date, to: Date, studentIds?: string[]) {
  return expandAll(events.filter((e) => isAppointment(e) && e.status !== 'cancelled'), from, to).filter(
    (i) => !studentIds || i.event.studentIds.some((s) => studentIds.includes(s)),
  );
}

/** Horas con cita y horas disponibles de un profesional en la semana */
export function professionalLoad(events: PlannerEvent[], p: Professional, from: Date, to: Date) {
  let available = 0;
  for (let d = from; d < to; d = addDays(d, 1)) {
    for (const r of p.availability[d.getDay()] ?? []) {
      const [a, b] = r.split('-');
      available += differenceInMinutes(atTime(d, b), atTime(d, a)) / 60;
    }
  }
  const inst = expandAll(events.filter((e) => e.professionalId === p.id && e.status !== 'cancelled'), from, to);
  const booked = inst.reduce(
    (acc, i) => acc + differenceInMinutes(i.end, i.start) / 60,
    0,
  );
  return { booked: Math.round(booked * 10) / 10, available: Math.round(available), count: inst.length };
}

export const fmtHours = (h: number, lang: string) => new Intl.NumberFormat(intlLocale(lang), { maximumFractionDigits: 1 }).format(h);
