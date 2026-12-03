import { supabase } from './supabase';
import { useStore, type DataState } from '../store/useStore';

/**
 * Sincronización con el servidor.
 * Los datos de la app viven en la tabla "items": una fila por elemento (kind = colección, id = identificador).
 * - Al entrar: se descargan todas las filas.
 * - Cada cambio local: se compara con lo último sincronizado y se envían solo las filas cambiadas o borradas.
 * - Cambios de otras personas: llegan en tiempo real y se aplican al momento.
 */

const ARRAYS = ['students', 'tutors', 'events', 'requests', 'notifications', 'changeRequests', 'suggestions', 'permissions', 'messages', 'wellbeing', 'docs', 'payments', 'surveys', 'clashes'] as const;
type ArrayKind = (typeof ARRAYS)[number];
const MAPS = ['reportComments', 'lastRead'] as const;

interface Row {
  kind: string;
  id: string;
  data: unknown;
}

const rowKey = (kind: string, id: string) => `${kind}|${id}`;
const itemId = (x: Record<string, unknown>) => String(x.id ?? x.key);

function toRows(d: DataState): Map<string, Row> {
  const out = new Map<string, Row>();
  for (const kind of ARRAYS) for (const x of d[kind] as unknown as Record<string, unknown>[]) out.set(rowKey(kind, itemId(x)), { kind, id: itemId(x), data: x });
  for (const kind of MAPS) for (const [id, v] of Object.entries(d[kind] as Record<string, unknown>)) out.set(rowKey(kind, id), { kind, id, data: v });
  for (const id of d.surveyDone) out.set(rowKey('surveyDone', id), { kind: 'surveyDone', id, data: true });
  return out;
}

function fromRows(rows: Row[]): Partial<DataState> {
  const d: Record<string, unknown> = {};
  for (const k of ARRAYS) d[k] = [];
  for (const k of MAPS) d[k] = {};
  d.surveyDone = [];
  for (const r of rows) {
    if ((ARRAYS as readonly string[]).includes(r.kind)) (d[r.kind] as unknown[]).push(r.data);
    else if ((MAPS as readonly string[]).includes(r.kind)) (d[r.kind] as Record<string, unknown>)[r.id] = r.data;
    else if (r.kind === 'surveyDone') (d.surveyDone as string[]).push(r.id);
  }
  // Orden estable: lo más reciente primero donde importa
  const byDate = (k: ArrayKind, field: string) => (d[k] as Record<string, string>[]).sort((a, b) => String(b[field]).localeCompare(String(a[field])));
  byDate('notifications', 'createdAt');
  byDate('requests', 'createdAt');
  byDate('changeRequests', 'createdAt');
  byDate('suggestions', 'createdAt');
  byDate('permissions', 'createdAt');
  byDate('docs', 'uploadedAt');
  (d.messages as Record<string, string>[]).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return d as Partial<DataState>;
}

const dataOf = (s: DataState): DataState => s;

let synced = new Map<string, string>(); // clave → JSON de lo último que está en el servidor
let started = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let unsubscribeStore: (() => void) | null = null;

async function loadAll(): Promise<Row[]> {
  const out: Row[] = [];
  const page = 1000;
  for (let from = 0; ; from += page) {
    const { data, error } = await supabase!.from('items').select('kind,id,data').range(from, from + page - 1);
    if (error) throw error;
    out.push(...(data as Row[]));
    if (!data || data.length < page) break;
  }
  return out;
}

async function push() {
  timer = null;
  const current = toRows(dataOf(useStore.getState() as unknown as DataState));
  const upserts: Row[] = [];
  const deletes: Row[] = [];
  for (const [k, r] of current) {
    const json = JSON.stringify(r.data);
    if (synced.get(k) !== json) upserts.push(r);
  }
  for (const k of synced.keys()) if (!current.has(k)) {
    const [kind, ...rest] = k.split('|');
    deletes.push({ kind, id: rest.join('|'), data: null });
  }
  if (!upserts.length && !deletes.length) return;
  // Se marca como sincronizado antes de enviar, para no repetir el envío si llegan otros cambios mientras tanto
  for (const r of upserts) synced.set(rowKey(r.kind, r.id), JSON.stringify(r.data));
  for (const r of deletes) synced.delete(rowKey(r.kind, r.id));
  for (let i = 0; i < upserts.length; i += 500) {
    const { error } = await supabase!.from('items').upsert(upserts.slice(i, i + 500).map((r) => ({ ...r, updated_at: new Date().toISOString() })));
    if (error) console.error('No se pudo guardar en el servidor', error);
  }
  const byKind = new Map<string, string[]>();
  for (const r of deletes) byKind.set(r.kind, [...(byKind.get(r.kind) ?? []), r.id]);
  for (const [kind, ids] of byKind) {
    const { error } = await supabase!.from('items').delete().eq('kind', kind).in('id', ids);
    if (error) console.error('No se pudo borrar en el servidor', error);
  }
}

const schedulePush = () => {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void push(), 250);
};

function applyRemote(kind: string, id: string, data: unknown | null) {
  const k = rowKey(kind, id);
  if (data === null) synced.delete(k);
  else synced.set(k, JSON.stringify(data));
  useStore.setState((s) => {
    const st = s as unknown as Record<string, unknown>;
    if ((ARRAYS as readonly string[]).includes(kind)) {
      const list = (st[kind] as Record<string, unknown>[]).filter((x) => itemId(x) !== id);
      if (data !== null) list.unshift(data as Record<string, unknown>);
      if (kind === 'messages') (list as unknown as { createdAt: string }[]).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      return { [kind]: list } as never;
    }
    if ((MAPS as readonly string[]).includes(kind)) {
      const map = { ...(st[kind] as Record<string, unknown>) };
      if (data === null) delete map[id];
      else map[id] = data;
      return { [kind]: map } as never;
    }
    if (kind === 'surveyDone') {
      const list = (st.surveyDone as string[]).filter((x) => x !== id);
      if (data !== null) list.push(id);
      return { surveyDone: list } as never;
    }
    return {} as never;
  });
}

/**
 * Arranca la sincronización. Devuelve cuántas filas había en el servidor.
 * Si el servidor está vacío y quien entra es administrador, se suben los datos de ejemplo.
 */
export async function startSync(opts: { isAdmin: boolean }): Promise<number> {
  if (!supabase || started) return synced.size;
  started = true;
  const rows = await loadAll();
  synced = new Map(rows.map((r) => [rowKey(r.kind, r.id), JSON.stringify(r.data)]));
  if (rows.length) {
    const d = fromRows(rows);
    // Por si el servidor aún no tiene personas guardadas, se conservan las de ejemplo
    if (!d.students?.length) delete d.students;
    if (!d.tutors?.length) delete d.tutors;
    useStore.setState(d as never);
  } else if (opts.isAdmin) {
    // Primera vez: el administrador sube los datos de ejemplo
    useStore.getState().resetDemo();
    schedulePush();
  } else {
    useStore.setState(fromRows([]) as never);
  }
  unsubscribeStore = useStore.subscribe(schedulePush);
  supabase
    .channel('items')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'items' }, (payload) => {
      const row = (payload.eventType === 'DELETE' ? payload.old : payload.new) as Partial<Row>;
      if (!row.kind || !row.id) return;
      applyRemote(row.kind, row.id, payload.eventType === 'DELETE' ? null : (row.data ?? null));
    })
    .subscribe();
  return rows.length;
}

export function stopSync() {
  if (timer) clearTimeout(timer);
  unsubscribeStore?.();
  unsubscribeStore = null;
  started = false;
  synced = new Map();
}
