import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { addDays, differenceInCalendarDays, parseISO } from 'date-fns';
import type {
  AppointmentRequest, Area, EventKind, Lang, Notification, PlannerEvent, ServiceKind, Slot, Subject, ViewAs,
} from '../types';
import { buildSeed } from '../data/seed';
import { KIND_AREA, SERVICE_AREA, fullName, professionalById, studentById } from '../data/catalog';
import { uid, weekStart, ymd } from '../lib/time';

export const STORAGE_KEY = 'ess-planner-demo-v1';

interface DataState {
  events: PlannerEvent[];
  requests: AppointmentRequest[];
  notifications: Notification[];
  /** Lunes de la semana en que se generaron los datos (para moverlos si se abre otra semana) */
  seedWeek: string;
}

interface UiState {
  /** Sesión iniciada (null = pantalla de inicio de sesión) */
  viewAs: ViewAs | null;
  lang: Lang;
  areas: Record<Area, boolean>;
}

interface Actions {
  login: (v: ViewAs) => void;
  logout: () => void;
  setLang: (l: Lang) => void;
  toggleArea: (a: Area) => void;
  resetDemo: () => void;
  markRead: (to: string) => void;

  createRequest: (r: { studentId: string; service: ServiceKind; subject?: Subject; professionalId: string; reason?: string; slots: Slot[] }) => AppointmentRequest;
  approveRequest: (id: string, slot: Slot) => void;
  rejectRequest: (id: string, reason: string) => void;
  counterRequest: (id: string, slot: Slot) => void;
  acceptCounter: (id: string) => void;
  declineCounter: (id: string) => void;
  withdrawRequest: (id: string) => void;

  requestCancel: (eventId: string, reason: string) => void;
  approveCancel: (eventId: string) => void;
  keepAppointment: (eventId: string) => void;

  createAppointment: (a: { studentId: string; service: ServiceKind; subject?: Subject; professionalId: string; start: string; end: string; notes?: string; by: 'tutor' | 'coordination' }) => void;
  createFixedEvent: (f: { studentIds: string[]; kind: EventKind; title: string; daysOfWeek: number[]; startTime: string; endTime: string; from: string; until?: string; locationId?: string; notes?: string; by: 'tutor' | 'coordination' }) => void;
  deleteEvent: (eventId: string) => void;
}

export type Store = DataState & UiState & Actions;

const freshData = (): DataState => ({ ...buildSeed(), seedWeek: ymd(weekStart(new Date())) });

const nowIso = () => new Date().toISOString();

const note = (to: string, key: string, params: Record<string, string> = {}): Notification => ({
  id: uid('n'), to, key, params, createdAt: nowIso(), read: false,
});

const serviceParam = (s: ServiceKind) => `$services.${s}`;

/** Avisos para alumno, familia y tutor de un alumno */
function audience(studentId: string, who: ('student' | 'family' | 'tutor')[]) {
  const s = studentById(studentId);
  return who.map((w) => (w === 'tutor' ? `tutor:${s.tutorId}` : `${w}:${studentId}`));
}

function eventFromSlot(req: AppointmentRequest, slot: Slot): PlannerEvent {
  const p = professionalById(req.professionalId)!;
  return {
    id: uid('ev'),
    studentIds: [req.studentId],
    kind: req.service,
    area: SERVICE_AREA[req.service],
    subject: req.subject,
    professionalId: p.id,
    locationId: p.locationId,
    start: slot.start,
    end: slot.end,
    status: 'confirmed',
    notes: req.reason || undefined,
    createdBy: 'tutor',
  };
}

/** Si la demo se abre otra semana, desplaza todas las fechas para que sigan siendo "esta semana". */
function shiftData(d: DataState): DataState {
  const current = weekStart(new Date());
  const diff = differenceInCalendarDays(current, parseISO(d.seedWeek));
  if (diff === 0) return d;
  const sh = (iso?: string) => (iso ? addDays(parseISO(iso), diff).toISOString() : iso);
  const shSlot = (s?: Slot) => (s ? { start: sh(s.start)!, end: sh(s.end)! } : s);
  return {
    seedWeek: ymd(current),
    events: d.events.map((e) => ({ ...e, start: sh(e.start), end: sh(e.end), recurrence: e.recurrence && { ...e.recurrence, from: ymd(addDays(parseISO(e.recurrence.from), diff)) } })),
    requests: d.requests.map((r) => ({ ...r, slots: r.slots.map((s) => shSlot(s)!), counterSlot: shSlot(r.counterSlot), createdAt: sh(r.createdAt)!, updatedAt: sh(r.updatedAt)! })),
    notifications: d.notifications.map((n) => ({ ...n, createdAt: sh(n.createdAt)! })),
  };
}

const defaultUi: UiState = {
  viewAs: null,
  lang: 'es',
  areas: { sport: true, education: true, residence: true },
};

export const useStore = create<Store>()(
  persist(
    (set, get) => {
      const updateReq = (id: string, patch: Partial<AppointmentRequest>) =>
        set((s) => ({ requests: s.requests.map((r) => (r.id === id ? { ...r, ...patch, updatedAt: nowIso() } : r)) }));
      const notify = (...ns: Notification[]) => set((s) => ({ notifications: [...ns, ...s.notifications] }));
      const req = (id: string) => get().requests.find((r) => r.id === id)!;

      return {
        ...freshData(),
        ...defaultUi,

        login: (viewAs) => set({ viewAs }),
        logout: () => set({ viewAs: null, areas: defaultUi.areas }),
        setLang: (lang) => set({ lang }),
        toggleArea: (a) => set((s) => ({ areas: { ...s.areas, [a]: !s.areas[a] } })),
        resetDemo: () => set({ ...freshData(), areas: defaultUi.areas }),
        markRead: (to) => set((s) => ({ notifications: s.notifications.map((n) => (n.to === to ? { ...n, read: true } : n)) })),

        createRequest: (r) => {
          const request: AppointmentRequest = { id: uid('req'), status: 'pending', createdAt: nowIso(), updatedAt: nowIso(), ...r };
          set((s) => ({ requests: [request, ...s.requests] }));
          const st = studentById(r.studentId);
          notify(note(`tutor:${st.tutorId}`, 'notif.newRequest', { student: fullName(st), service: serviceParam(r.service) }));
          return request;
        },

        approveRequest: (id, slot) => {
          const r = req(id);
          const ev = eventFromSlot(r, slot);
          set((s) => ({ events: [...s.events, ev] }));
          updateReq(id, { status: 'approved', eventId: ev.id, counterSlot: undefined });
          notify(...audience(r.studentId, ['student', 'family']).map((to) => note(to, 'notif.approved', { service: serviceParam(r.service), student: studentById(r.studentId).firstName })));
        },

        rejectRequest: (id, reason) => {
          const r = req(id);
          updateReq(id, { status: 'rejected', rejectionReason: reason });
          notify(note(`student:${r.studentId}`, 'notif.rejected', { service: serviceParam(r.service) }));
        },

        counterRequest: (id, slot) => {
          const r = req(id);
          updateReq(id, { status: 'counter', counterSlot: slot, counterDeclined: false });
          const tutor = professionalById(studentById(r.studentId).tutorId)!;
          notify(note(`student:${r.studentId}`, 'notif.counterProposed', { tutor: tutor.name, service: serviceParam(r.service) }));
        },

        acceptCounter: (id) => {
          const r = req(id);
          if (!r.counterSlot) return;
          const ev = eventFromSlot(r, r.counterSlot);
          set((s) => ({ events: [...s.events, ev] }));
          updateReq(id, { status: 'approved', eventId: ev.id });
          const st = studentById(r.studentId);
          notify(
            note(`tutor:${st.tutorId}`, 'notif.counterAccepted', { student: fullName(st), service: serviceParam(r.service) }),
            note(`family:${st.id}`, 'notif.approved', { service: serviceParam(r.service), student: st.firstName }),
          );
        },

        declineCounter: (id) => {
          const r = req(id);
          updateReq(id, { status: 'pending', counterDeclined: true, counterSlot: undefined });
          const st = studentById(r.studentId);
          notify(note(`tutor:${st.tutorId}`, 'notif.counterDeclined', { student: fullName(st), service: serviceParam(r.service) }));
        },

        withdrawRequest: (id) => updateReq(id, { status: 'withdrawn' }),

        requestCancel: (eventId, reason) => {
          const ev = get().events.find((e) => e.id === eventId)!;
          set((s) => ({ events: s.events.map((e) => (e.id === eventId ? { ...e, status: 'cancelRequested', cancelReason: reason } : e)) }));
          const st = studentById(ev.studentIds[0]);
          notify(note(`tutor:${st.tutorId}`, 'notif.cancelRequested', { student: fullName(st), service: serviceParam(ev.kind as ServiceKind) }));
        },

        approveCancel: (eventId) => {
          const ev = get().events.find((e) => e.id === eventId)!;
          set((s) => ({ events: s.events.map((e) => (e.id === eventId ? { ...e, status: 'cancelled' } : e)) }));
          notify(...audience(ev.studentIds[0], ['student', 'family']).map((to) => note(to, 'notif.cancelApproved', { service: serviceParam(ev.kind as ServiceKind), student: studentById(ev.studentIds[0]).firstName })));
        },

        keepAppointment: (eventId) => {
          const ev = get().events.find((e) => e.id === eventId)!;
          set((s) => ({ events: s.events.map((e) => (e.id === eventId ? { ...e, status: 'confirmed', cancelReason: undefined } : e)) }));
          notify(note(`student:${ev.studentIds[0]}`, 'notif.cancelDeclined', { service: serviceParam(ev.kind as ServiceKind) }));
        },

        createAppointment: (a) => {
          const p = professionalById(a.professionalId)!;
          const ev: PlannerEvent = {
            id: uid('ev'), studentIds: [a.studentId], kind: a.service, area: SERVICE_AREA[a.service], subject: a.subject,
            professionalId: p.id, locationId: p.locationId, start: a.start, end: a.end, status: 'confirmed', notes: a.notes || undefined, createdBy: a.by,
          };
          set((s) => ({ events: [...s.events, ev] }));
          notify(...audience(a.studentId, ['student', 'family']).map((to) => note(to, 'notif.scheduled', { service: serviceParam(a.service), student: studentById(a.studentId).firstName })));
        },

        createFixedEvent: (f) => {
          const ev: PlannerEvent = {
            id: uid('ev'), studentIds: f.studentIds, kind: f.kind, area: KIND_AREA[f.kind], title: f.title || undefined,
            locationId: f.locationId, notes: f.notes || undefined, createdBy: f.by,
            recurrence: { daysOfWeek: f.daysOfWeek, startTime: f.startTime, endTime: f.endTime, from: f.from, until: f.until },
          };
          set((s) => ({ events: [...s.events, ev] }));
          notify(...f.studentIds.map((id) => note(`student:${id}`, 'notif.fixedAdded', { kind: `$kinds.${f.kind}` })));
        },

        deleteEvent: (eventId) => set((s) => ({ events: s.events.filter((e) => e.id !== eventId) })),
      };
    },
    {
      name: STORAGE_KEY,
      version: 2,
      // Versión 2: llega el inicio de sesión. Quien venía de la versión anterior empieza en la pantalla de acceso.
      migrate: (state) => ({ ...(state as object), viewAs: null }) as unknown as Store,
      storage: createJSONStorage(() => {
        try {
          localStorage.setItem('__ess_test', '1');
          localStorage.removeItem('__ess_test');
          return localStorage;
        } catch {
          // Navegación privada o almacenamiento bloqueado: la demo funciona igual, sin guardar.
          const mem = new Map<string, string>();
          return { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v), removeItem: (k) => void mem.delete(k) };
        }
      }),
      partialize: (s) => ({ events: s.events, requests: s.requests, notifications: s.notifications, seedWeek: s.seedWeek, viewAs: s.viewAs, lang: s.lang, areas: s.areas }),
      merge: (persisted, current) => {
        const p = persisted as Partial<DataState & UiState> | undefined;
        if (!p?.events || !p.seedWeek) return current;
        return { ...current, ...p, ...shiftData(p as DataState) };
      },
    },
  ),
);

/** Avisos temporales en pantalla (no se guardan) */
interface ToastState {
  toasts: { id: string; message: string }[];
  push: (message: string) => void;
  dismiss: (id: string) => void;
}
export const useToasts = create<ToastState>((set) => ({
  toasts: [],
  push: (message) => {
    const id = uid('t');
    set((s) => ({ toasts: [...s.toasts, { id, message }].slice(-3) }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 4200);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
