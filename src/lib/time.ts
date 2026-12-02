import { addDays, addMinutes, format, isBefore, parseISO, startOfDay, startOfWeek } from 'date-fns';
import type { AppointmentRequest, PlannerEvent, Professional, Slot } from '../types';

export interface Instance {
  key: string;
  event: PlannerEvent;
  start: Date;
  end: Date;
}

export const ymd = (d: Date) => format(d, 'yyyy-MM-dd');
export const weekStart = (d: Date) => startOfWeek(d, { weekStartsOn: 1 });

export function atTime(day: Date, hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number);
  const d = startOfDay(day);
  d.setHours(h, m, 0, 0);
  return d;
}

/** Convierte un evento (único o semanal) en las apariciones concretas dentro de [from, to). */
export function expandEvent(ev: PlannerEvent, from: Date, to: Date): Instance[] {
  if (ev.recurrence) {
    const r = ev.recurrence;
    const out: Instance[] = [];
    const first = parseISO(r.from);
    const last = r.until ? parseISO(r.until) : null;
    for (let d = startOfDay(from); isBefore(d, to); d = addDays(d, 1)) {
      if (!r.daysOfWeek.includes(d.getDay())) continue;
      if (isBefore(d, startOfDay(first))) continue;
      if (last && isBefore(startOfDay(last), d)) continue;
      const start = atTime(d, r.startTime);
      let end = atTime(d, r.endTime);
      if (!isBefore(start, end)) end = addMinutes(start, 15);
      out.push({ key: `${ev.id}@${ymd(d)}`, event: ev, start, end });
    }
    return out;
  }
  if (!ev.start || !ev.end) return [];
  const start = parseISO(ev.start);
  const end = parseISO(ev.end);
  if (end <= from || start >= to) return [];
  return [{ key: ev.id, event: ev, start, end }];
}

export function expandAll(events: PlannerEvent[], from: Date, to: Date, studentId?: string | null): Instance[] {
  return events
    .filter((e) => !studentId || e.studentIds.includes(studentId))
    .flatMap((e) => expandEvent(e, from, to))
    .filter((i) => !studentId || !i.event.excludedFor?.some((x) => x.studentId === studentId && x.date === ymd(i.start)))
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}

const overlaps = (a0: Date, a1: Date, b0: Date, b1: Date) => a0 < b1 && b0 < a1;

/** Eventos que bloquean el tiempo (las citas canceladas y las horas de llegada no ocupan). */
export const blocks = (e: PlannerEvent) => e.status !== 'cancelled' && e.kind !== 'curfew';

export function studentConflicts(events: PlannerEvent[], studentId: string, start: Date, end: Date, ignoreId?: string): Instance[] {
  const dayFrom = startOfDay(start);
  const dayTo = addDays(startOfDay(end), 1);
  return expandAll(events.filter((e) => blocks(e) && e.id !== ignoreId), dayFrom, dayTo, studentId).filter((i) =>
    overlaps(i.start, i.end, start, end),
  );
}

export function withinAvailability(p: Professional, start: Date, end: Date): boolean {
  const ranges = p.availability[start.getDay()] ?? [];
  return ranges.some((r) => {
    const [a, b] = r.split('-');
    return atTime(start, a) <= start && end <= atTime(start, b);
  });
}

export function professionalBusy(events: PlannerEvent[], professionalId: string, start: Date, end: Date, ignoreId?: string): boolean {
  return events.some(
    (e) =>
      e.professionalId === professionalId &&
      e.id !== ignoreId &&
      blocks(e) &&
      expandEvent(e, startOfDay(start), addDays(startOfDay(end), 1)).some((i) => overlaps(i.start, i.end, start, end)),
  );
}

/** Franjas en las que el alumno no tiene nada y el profesional está disponible. */
export function freeSlots(opts: {
  events: PlannerEvent[];
  studentId: string;
  professional: Professional;
  durationMin: number;
  day: Date;
  now: Date;
  /** Franjas ya ocupadas por otras solicitudes pendientes del mismo profesional */
  heldSlots?: Slot[];
}): Slot[] {
  const { events, studentId, professional, durationMin, day, now, heldSlots = [] } = opts;
  const ranges = professional.availability[day.getDay()] ?? [];
  const earliest = addMinutes(now, 120);
  const out: Slot[] = [];
  for (const r of ranges) {
    const [a, b] = r.split('-');
    const rangeEnd = atTime(day, b);
    for (let s = atTime(day, a); addMinutes(s, durationMin) <= rangeEnd; s = addMinutes(s, 30)) {
      const e = addMinutes(s, durationMin);
      if (s < earliest) continue;
      if (studentConflicts(events, studentId, s, e).length) continue;
      if (professionalBusy(events, professional.id, s, e)) continue;
      if (heldSlots.some((h) => overlaps(parseISO(h.start), parseISO(h.end), s, e))) continue;
      out.push({ start: s.toISOString(), end: e.toISOString() });
    }
  }
  return out;
}

export function isSlotStillFree(events: PlannerEvent[], req: AppointmentRequest, slot: Slot, professional: Professional) {
  const s = parseISO(slot.start);
  const e = parseISO(slot.end);
  return studentConflicts(events, req.studentId, s, e).length === 0 && !professionalBusy(events, professional.id, s, e) && withinAvailability(professional, s, e);
}

/** Franjas libres del alumno en un día (huecos entre sus eventos), de al menos minMinutes. */
export function freeWindows(events: PlannerEvent[], studentId: string, day: Date, now: Date, minMinutes: number, from = '08:00', to = '21:30'): Slot[] {
  const dayStart = atTime(day, from);
  const dayEnd = atTime(day, to);
  const earliest = addMinutes(now, 120);
  // Redondear al siguiente cuarto de hora
  const rounded = new Date(Math.ceil(earliest.getTime() / 900_000) * 900_000);
  let cursor = rounded > dayStart ? rounded : dayStart;
  const busy = expandAll(events.filter(blocks), startOfDay(day), addDays(startOfDay(day), 1), studentId);
  const out: Slot[] = [];
  const push = (a: Date, b: Date) => {
    if ((b.getTime() - a.getTime()) / 60_000 >= minMinutes) out.push({ start: a.toISOString(), end: b.toISOString() });
  };
  for (const b of busy) {
    if (b.end <= cursor) continue;
    if (b.start > cursor) push(cursor, b.start < dayEnd ? b.start : dayEnd);
    if (b.end > cursor) cursor = b.end;
    if (cursor >= dayEnd) break;
  }
  if (cursor < dayEnd) push(cursor, dayEnd);
  return out;
}

/** Tramos del día en que el profesional trabaja y no tiene otra cita. */
export function proFreeWindows(events: PlannerEvent[], p: Professional, day: Date): Slot[] {
  const out: Slot[] = [];
  const busy = expandAll(events.filter((e) => e.professionalId === p.id && blocks(e)), startOfDay(day), addDays(startOfDay(day), 1));
  for (const r of p.availability[day.getDay()] ?? []) {
    const [a, b] = r.split('-');
    let cursor = atTime(day, a);
    const end = atTime(day, b);
    for (const i of busy) {
      if (i.end <= cursor || i.start >= end) continue;
      if (i.start > cursor) out.push({ start: cursor.toISOString(), end: i.start.toISOString() });
      if (i.end > cursor) cursor = i.end;
    }
    if (cursor < end) out.push({ start: cursor.toISOString(), end: end.toISOString() });
  }
  return out;
}

export const uid = (prefix = 'id') => `${prefix}-${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
