// Comprueba la coherencia de los datos de ejemplo. Uso: npm run check
import { parseISO } from 'date-fns';
import { buildSeed } from '../src/data/seed';
import { PROFESSIONALS, SERVICE_KINDS, professionalById } from '../src/data/catalog';
import { isSlotStillFree, professionalBusy, studentConflicts, withinAvailability } from '../src/lib/time';
import es from '../src/i18n/es.json';
import en from '../src/i18n/en.json';
import fr from '../src/i18n/fr.json';
import de from '../src/i18n/de.json';
import it from '../src/i18n/it.json';

let errors = 0;
const fail = (m: string) => { errors++; console.log('✗', m); };

for (const offset of [0, 1, 2, 3, 4, 5, 6]) {
  // Probar la demo abierta cualquier día de la semana a las 9:00
  const now = new Date(2026, 11, 7 + offset, 9, 0);
  const { events, requests } = buildSeed(now);
  for (const e of events.filter((x) => SERVICE_KINDS.includes(x.kind) && x.start)) {
    const s = parseISO(e.start!), en2 = parseISO(e.end!);
    const others = studentConflicts(events, e.studentIds[0], s, en2, e.id);
    if (others.length) fail(`[día ${offset}] cita ${e.id} (${e.kind}, ${e.studentIds[0]}) choca con ${others.map((o) => o.event.titleKey ?? o.event.kind).join(', ')}`);
    const p = professionalById(e.professionalId)!;
    if (!withinAvailability(p, s, en2)) fail(`[día ${offset}] cita ${e.id} fuera del horario de ${p.name}`);
    if (professionalBusy(events, p.id, s, en2, e.id)) fail(`[día ${offset}] ${p.name} tiene dos citas a la vez (${e.id})`);
  }
  for (const r of requests) {
    const p = professionalById(r.professionalId)!;
    if (r.status === 'pending') r.slots.forEach((sl, i) => { if (!isSlotStillFree(events, r, sl, p)) fail(`[día ${offset}] ${r.id} franja ${i + 1} no está libre`); });
    const check = (label: string, list?: { start: string; end: string }[]) =>
      (list ?? []).forEach((sl, i) => { if (!isSlotStillFree(events, r, sl, p)) fail(`[día ${offset}] ${r.id} ${label} ${i + 1} no está libre`); });
    if (r.status === 'choosing') check('alternativa', r.options);
    if (r.status === 'chosen') check('hora elegida', r.chosenSlot ? [r.chosenSlot] : []);
  }
}

// Mismas claves en todos los idiomas (el español es la referencia; los plurales _one/_other cuentan como uno)
const keys = (o: Record<string, unknown>, p = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' && v ? keys(v as Record<string, unknown>, `${p}${k}.`) : [`${p}${k}`.replace(/_(one|other)$/, '')]));
const ref = new Set(keys(es));
for (const [name, dict] of Object.entries({ en, fr, de, it })) {
  const k = new Set(keys(dict as Record<string, unknown>));
  for (const x of ref) if (!k.has(x)) fail(`Falta en ${name}: ${x}`);
  for (const x of k) if (!ref.has(x)) fail(`Sobra en ${name}: ${x}`);
}
console.log(PROFESSIONALS.length, 'profesionales revisados.');
console.log(errors ? `${errors} problemas` : '✓ Datos de ejemplo coherentes y traducciones completas');
process.exit(errors ? 1 : 0);
