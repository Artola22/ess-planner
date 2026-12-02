import { addDays, startOfDay } from 'date-fns';
import type { PlannerEvent } from '../types';
import { expandAll } from './time';

/** Calendario en formato .ics (lo abren Google Calendar, Apple Calendar y Outlook). */
export function buildIcs(opts: { events: PlannerEvent[]; studentId: string; weeks?: number; title: (e: PlannerEvent) => string; place: (e: PlannerEvent) => string; calName: string }): string {
  const { events, studentId, weeks = 8, title, place, calName } = opts;
  const from = startOfDay(new Date());
  const inst = expandAll(events.filter((e) => e.status !== 'cancelled' && e.kind !== 'curfew'), from, addDays(from, weeks * 7), studentId);
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const now = stamp(new Date());
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ESS Planner//Demo//ES', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${esc(calName)}`];
  for (const i of inst) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${i.key.replace(/[^a-zA-Z0-9@-]/g, '')}@ess-planner`,
      `DTSTAMP:${now}`,
      `DTSTART:${stamp(i.start)}`,
      `DTEND:${stamp(i.end)}`,
      `SUMMARY:${esc(title(i.event))}`,
      ...(i.event.locationId ? [`LOCATION:${esc(place(i.event))}`] : []),
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  // Las líneas de un .ics se separan con CRLF
  return lines.join('\r\n');
}
