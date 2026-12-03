import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { addDays, differenceInCalendarDays, parseISO } from 'date-fns';
import type {
  AppointmentRequest, Area, ChangeRequest, ChatChannel, ChatMessage, ClashState, EventKind, Payment, Permission, StudentDoc, SurveyResponse, Wellbeing, Lang, Notification, PlannerEvent, ServiceKind, Slot, Student, Subject, Suggestion, Tutor, ViewAs,
} from '../types';
import { buildSeed } from '../data/seed';
import { KIND_AREA, SERVICE_AREA, fullName, professionalById, setPeople, studentById, tutorById } from '../data/catalog';
import { uid, weekStart, ymd } from '../lib/time';
import { clearDocBlobs } from '../lib/docs';
import { REAL_MODE } from '../lib/supabase';

export const STORAGE_KEY = 'ess-planner-demo-v1';

export interface DataState {
  students: Student[];
  tutors: Tutor[];
  events: PlannerEvent[];
  requests: AppointmentRequest[];
  notifications: Notification[];
  changeRequests: ChangeRequest[];
  suggestions: Suggestion[];
  permissions: Permission[];
  messages: ChatMessage[];
  wellbeing: Wellbeing[];
  docs: StudentDoc[];
  payments: Payment[];
  surveys: SurveyResponse[];
  /** Quién ha respondido ya la encuesta del trimestre (sin enlazarlo a su respuesta) */
  surveyDone: string[];
  /** Comentario del tutor en el informe trimestral, por alumno y trimestre */
  reportComments: Record<string, { text: string; updatedAt: string; sentAt?: string }>;
  clashes: ClashState[];
  /** Última lectura de cada conversación por persona */
  lastRead: Record<string, string>;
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
  sendOptions: (id: string, options: Slot[], note?: string) => void;
  chooseOption: (id: string, slot: Slot) => void;
  withdrawRequest: (id: string) => void;

  requestChange: (c: { studentId: string; eventId: string; instanceStart: string; instanceEnd: string; type: 'cancel' | 'change'; reason: string; newStart?: string; newEnd?: string }) => void;
  approveChange: (id: string, reply?: string) => void;
  rejectChange: (id: string, reply: string) => void;
  withdrawChange: (id: string) => void;
  sendSuggestion: (s: { studentId: string; eventId: string; instanceStart: string; tone: 'positive' | 'negative'; text: string; anonymous: boolean }) => void;
  markSuggestionsRead: (tutorId: string) => void;

  requestPermission: (p: { studentId: string; type: Permission['type']; place: string; start: string; end: string; notes?: string }) => void;
  decidePermission: (id: string, who: 'family' | 'tutor', decision: 'approved' | 'rejected', note?: string) => void;
  withdrawPermission: (id: string) => void;
  sendMessage: (m: { studentId: string; channel: ChatChannel; from: ChatMessage['from']; text: string }) => void;
  markChannelRead: (reader: string, studentId: string, channel: ChatChannel) => void;
  saveWellbeing: (w: Omit<Wellbeing, 'id'>) => void;
  addDoc: (d: Omit<StudentDoc, 'uploadedAt'>) => void;
  deleteDoc: (id: string) => void;
  markPaid: (id: string) => void;
  submitSurvey: (who: string, r: Omit<SurveyResponse, 'id' | 'createdAt'>) => void;
  saveReportComment: (studentId: string, term: string, text: string) => void;
  sendReport: (studentId: string, term: string) => void;
  setClash: (key: string, status: ClashState['status']) => void;
  approveCancel: (eventId: string) => void;
  keepAppointment: (eventId: string) => void;

  createAppointment: (a: { studentId: string; service: ServiceKind; subject?: Subject; professionalId: string; start: string; end: string; notes?: string; by: 'tutor' | 'coordination' }) => void;
  createFixedEvent: (f: { studentIds: string[]; kind: EventKind; title: string; daysOfWeek: number[]; startTime: string; endTime: string; from: string; until?: string; locationId?: string; notes?: string; by: 'tutor' | 'coordination' }) => void;
  deleteEvent: (eventId: string) => void;
  updateEvent: (eventId: string, patch: Partial<PlannerEvent>) => void;
  addStudent: (s: Student, copyScheduleFrom?: string) => void;
  addTutor: (t: Tutor) => void;
}

export type Store = DataState & UiState & Actions;

const freshData = (): DataState => ({ ...buildSeed(), seedWeek: ymd(weekStart(new Date())) });

const nowIso = () => new Date().toISOString();

const note = (to: string, key: string, params: Record<string, string> = {}): Notification => ({
  id: uid('n'), to, key, params, createdAt: nowIso(), read: false,
});

const serviceParam = (s: ServiceKind) => `$services.${s}`;
/** Nombre del evento para los avisos: texto libre o clave de traducción (empieza por $) */
const eventParam = (e: PlannerEvent) =>
  e.title ?? (e.titleKey ? `$${e.titleKey}` : e.kind === 'reinforcement' && e.subject ? `$subjects.${e.subject}` : `$kinds.${e.kind}`);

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
    students: d.students,
    tutors: d.tutors,
    events: d.events.map((e) => ({
      ...e,
      start: sh(e.start),
      end: sh(e.end),
      recurrence: e.recurrence && { ...e.recurrence, from: ymd(addDays(parseISO(e.recurrence.from), diff)) },
      excludedFor: e.excludedFor?.map((x) => ({ ...x, date: ymd(addDays(parseISO(x.date), diff)) })),
    })),
    requests: d.requests.map((r) => ({ ...r, slots: r.slots.map((s) => shSlot(s)!), options: r.options?.map((s) => shSlot(s)!), chosenSlot: shSlot(r.chosenSlot), createdAt: sh(r.createdAt)!, updatedAt: sh(r.updatedAt)! })),
    notifications: d.notifications.map((n) => ({ ...n, createdAt: sh(n.createdAt)! })),
    changeRequests: (d.changeRequests ?? []).map((c) => ({ ...c, instanceStart: sh(c.instanceStart)!, instanceEnd: sh(c.instanceEnd)!, newStart: sh(c.newStart), newEnd: sh(c.newEnd), createdAt: sh(c.createdAt)!, updatedAt: sh(c.updatedAt)! })),
    suggestions: (d.suggestions ?? []).map((x) => ({ ...x, instanceStart: sh(x.instanceStart)!, createdAt: sh(x.createdAt)! })),
    permissions: (d.permissions ?? []).map((x) => ({ ...x, start: sh(x.start)!, end: sh(x.end)!, createdAt: sh(x.createdAt)!, updatedAt: sh(x.updatedAt)! })),
    messages: (d.messages ?? []).map((x) => ({ ...x, createdAt: sh(x.createdAt)! })),
    wellbeing: (d.wellbeing ?? []).map((x) => ({ ...x, date: ymd(addDays(parseISO(x.date), diff)) })),
    docs: (d.docs ?? []).map((x) => ({ ...x, uploadedAt: sh(x.uploadedAt)! })),
    payments: (d.payments ?? []).map((x) => ({ ...x, due: ymd(addDays(parseISO(x.due), diff)), paidAt: sh(x.paidAt) })),
    surveys: d.surveys ?? [],
    surveyDone: d.surveyDone ?? [],
    reportComments: d.reportComments ?? {},
    clashes: d.clashes ?? [],
    lastRead: Object.fromEntries(Object.entries(d.lastRead ?? {}).map(([k, v]) => [k, sh(v)!])),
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
        resetDemo: () => {
          void clearDocBlobs();
          set({ ...freshData(), areas: defaultUi.areas });
        },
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
          updateReq(id, { status: 'approved', eventId: ev.id, chosenSlot: slot });
          const st = studentById(r.studentId);
          notify(...audience(r.studentId, ['student', 'family']).map((to) => note(to, 'notif.approved', { service: serviceParam(r.service), student: st.firstName })));
        },

        rejectRequest: (id, reason) => {
          const r = req(id);
          updateReq(id, { status: 'rejected', rejectionReason: reason });
          notify(note(`student:${r.studentId}`, 'notif.rejected', { service: serviceParam(r.service) }));
        },

        sendOptions: (id, options, tutorNote) => {
          const r = req(id);
          updateReq(id, { status: 'choosing', options, tutorNote: tutorNote || undefined, chosenSlot: undefined });
          const st = studentById(r.studentId);
          notify(note(`student:${r.studentId}`, 'notif.optionsSent', { tutor: tutorById(st.tutorId).name, service: serviceParam(r.service), count: String(options.length) }));
        },

        chooseOption: (id, slot) => {
          const r = req(id);
          updateReq(id, { status: 'chosen', chosenSlot: slot });
          const st = studentById(r.studentId);
          notify(note(`tutor:${st.tutorId}`, 'notif.studentChose', { student: fullName(st), service: serviceParam(r.service), pro: professionalById(r.professionalId)!.name }));
        },

        withdrawRequest: (id) => updateReq(id, { status: 'withdrawn' }),

        requestChange: (c) => {
          const now = nowIso();
          const cr: ChangeRequest = { id: uid('cr'), status: 'pending', createdAt: now, updatedAt: now, ...c };
          set((s) => ({ changeRequests: [cr, ...s.changeRequests] }));
          const st = studentById(c.studentId);
          const ev = get().events.find((e) => e.id === c.eventId)!;
          notify(note(`tutor:${st.tutorId}`, c.type === 'cancel' ? 'notif.changeCancelRequested' : 'notif.changeRequested', { student: fullName(st), event: eventParam(ev) }));
        },

        approveChange: (id, reply) => {
          const cr = get().changeRequests.find((x) => x.id === id)!;
          const ev = get().events.find((e) => e.id === cr.eventId);
          if (!ev) return;
          const date = ymd(parseISO(cr.instanceStart));
          const onlyThisStudentSingle = !ev.recurrence && ev.studentIds.length === 1;
          const exclude = (e: PlannerEvent): PlannerEvent => ({ ...e, excludedFor: [...(e.excludedFor ?? []), { studentId: cr.studentId, date }] });
          set((s) => {
            let events = s.events;
            if (cr.type === 'cancel') {
              events = events.map((e) => (e.id !== ev.id ? e : onlyThisStudentSingle ? { ...e, status: 'cancelled' as const } : exclude(e)));
            } else if (cr.newStart && cr.newEnd) {
              if (onlyThisStudentSingle) {
                events = events.map((e) => (e.id === ev.id ? { ...e, start: cr.newStart, end: cr.newEnd } : e));
              } else {
                // Se quita ese día solo para este alumno y se crea su evento a la nueva hora
                const copy: PlannerEvent = { ...ev, id: uid('ev'), studentIds: [cr.studentId], recurrence: undefined, excludedFor: undefined, start: cr.newStart, end: cr.newEnd, createdBy: 'tutor' };
                events = [...events.map((e) => (e.id === ev.id ? exclude(e) : e)), copy];
              }
            }
            return { events, changeRequests: s.changeRequests.map((x) => (x.id === id ? { ...x, status: 'approved' as const, reply: reply || undefined, updatedAt: nowIso() } : x)) };
          });
          notify(...audience(cr.studentId, ['student', 'family']).map((to) => note(to, cr.type === 'cancel' ? 'notif.changeCancelApproved' : 'notif.changeApproved', { event: eventParam(ev), student: studentById(cr.studentId).firstName })));
        },

        rejectChange: (id, reply) => {
          const cr = get().changeRequests.find((x) => x.id === id)!;
          const ev = get().events.find((e) => e.id === cr.eventId);
          set((s) => ({ changeRequests: s.changeRequests.map((x) => (x.id === id ? { ...x, status: 'rejected' as const, reply, updatedAt: nowIso() } : x)) }));
          if (ev) notify(note(`student:${cr.studentId}`, 'notif.changeRejected', { event: eventParam(ev) }));
        },

        withdrawChange: (id) => set((s) => ({ changeRequests: s.changeRequests.filter((x) => x.id !== id) })),

        sendSuggestion: (x) => {
          const st = studentById(x.studentId);
          const ev = get().events.find((e) => e.id === x.eventId)!;
          // Si es anónima, no se guarda quién la envía: solo a qué tutor le llega
          const sug: Suggestion = {
            id: uid('sg'), tutorId: st.tutorId, studentId: x.anonymous ? undefined : x.studentId, eventId: x.eventId,
            instanceStart: x.instanceStart, tone: x.tone, text: x.text, anonymous: x.anonymous, createdAt: nowIso(), read: false,
          };
          set((s) => ({ suggestions: [sug, ...s.suggestions] }));
          notify(note(`tutor:${st.tutorId}`, x.anonymous ? 'notif.suggestionAnon' : 'notif.suggestion', { student: fullName(st), event: eventParam(ev) }));
        },

        markSuggestionsRead: (tutorId) => set((s) => ({ suggestions: s.suggestions.map((x) => (x.tutorId === tutorId ? { ...x, read: true } : x)) })),

        requestPermission: (x) => {
          const now = nowIso();
          const perm: Permission = { id: uid('pm'), family: 'pending', tutor: 'pending', createdAt: now, updatedAt: now, ...x };
          set((s) => ({ permissions: [perm, ...s.permissions] }));
          const st = studentById(x.studentId);
          notify(...audience(x.studentId, ['family', 'tutor']).map((to) => note(to, 'notif.permissionRequested', { student: st.firstName, place: x.place })));
        },

        decidePermission: (id, who, decision, decisionNote) => {
          const cur = get().permissions.find((x) => x.id === id)!;
          const next: Permission = { ...cur, [who]: decision, [`${who}Note`]: decisionNote || undefined, updatedAt: nowIso() };
          const st = studentById(cur.studentId);
          // Solo se desbloquea cuando aceptan los dos
          if (next.family === 'approved' && next.tutor === 'approved') {
            const ev: PlannerEvent = {
              id: uid('ev'), studentIds: [cur.studentId], kind: 'outing', area: 'residence', title: next.place,
              start: next.start, end: next.end, notes: next.notes, createdBy: 'tutor',
            };
            next.eventId = ev.id;
            set((s) => ({ events: [...s.events, ev] }));
            notify(...audience(cur.studentId, ['student', 'family', 'tutor']).map((to) => note(to, 'notif.permissionApproved', { student: st.firstName, place: next.place })));
          } else if (decision === 'rejected') {
            notify(note(`student:${cur.studentId}`, 'notif.permissionRejected', { place: next.place, who: who === 'family' ? '$permissions.byFamily' : '$permissions.byTutor' }));
          } else {
            const other = who === 'family' ? `tutor:${st.tutorId}` : `family:${st.id}`;
            if (next[who === 'family' ? 'tutor' : 'family'] === 'pending') notify(note(other, 'notif.permissionHalf', { student: st.firstName, place: next.place, who: who === 'family' ? '$permissions.byFamily' : '$permissions.byTutor' }));
          }
          set((s) => ({ permissions: s.permissions.map((x) => (x.id === id ? next : x)) }));
        },

        withdrawPermission: (id) => set((s) => ({ permissions: s.permissions.filter((x) => x.id !== id) })),

        sendMessage: (m) => {
          const msg: ChatMessage = { id: uid('msg'), createdAt: nowIso(), ...m };
          set((s) => ({ messages: [...s.messages, msg] }));
          const st = studentById(m.studentId);
          const who: ('student' | 'family' | 'tutor')[] = m.channel === 'group' ? ['student', 'family', 'tutor'] : ['student', 'tutor'];
          const fromName = m.from === 'student' ? st.firstName : m.from === 'family' ? `$roles.familyOf|${st.firstName}` : tutorById(st.tutorId).name;
          notify(...audience(m.studentId, who.filter((w) => w !== m.from)).map((to) => note(to, m.channel === 'group' ? 'notif.messageGroup' : 'notif.messagePrivate', { from: fromName, student: st.firstName })));
        },

        markChannelRead: (reader, studentId, channel) => set((s) => ({ lastRead: { ...s.lastRead, [`${reader}|${studentId}|${channel}`]: nowIso() } })),

        saveWellbeing: (w) => {
          set((s) => ({ wellbeing: [...s.wellbeing.filter((x) => !(x.studentId === w.studentId && x.date === w.date)), { ...w, id: uid('wb') }] }));
          const st = studentById(w.studentId);
          if (w.pain >= 4 || w.mood <= 2 || w.sleep <= 1) notify(note(`tutor:${st.tutorId}`, 'notif.wellbeingAlert', { student: fullName(st) }));
        },

        addDoc: (d) => {
          set((s) => ({ docs: [{ ...d, uploadedAt: nowIso() }, ...s.docs] }));
          const st = studentById(d.studentId);
          const who = (['student', 'family', 'tutor'] as const).filter((w) => w !== d.uploadedBy);
          notify(...audience(d.studentId, [...who]).map((to) => note(to, 'notif.docAdded', { student: st.firstName, name: d.name })));
        },

        deleteDoc: (id) => set((s) => ({ docs: s.docs.filter((x) => x.id !== id) })),

        markPaid: (id) => set((s) => ({ payments: s.payments.map((x) => (x.id === id ? { ...x, paidAt: nowIso() } : x)) })),

        submitSurvey: (who, r) => set((s) => ({ surveys: [...s.surveys, { ...r, id: uid('sv'), createdAt: nowIso() }], surveyDone: [...s.surveyDone, `${who}@${r.term}`] })),

        saveReportComment: (studentId, term, text) =>
          set((s) => ({ reportComments: { ...s.reportComments, [`${studentId}@${term}`]: { ...s.reportComments[`${studentId}@${term}`], text, updatedAt: nowIso() } } })),

        sendReport: (studentId, term) => {
          set((s) => ({ reportComments: { ...s.reportComments, [`${studentId}@${term}`]: { text: s.reportComments[`${studentId}@${term}`]?.text ?? '', updatedAt: nowIso(), sentAt: nowIso() } } }));
          notify(note(`family:${studentId}`, 'notif.reportSent', { student: studentById(studentId).firstName }));
        },

        setClash: (key, status) => set((s) => ({ clashes: [...s.clashes.filter((c) => c.key !== key), { key, status, updatedAt: nowIso() }] })),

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
        updateEvent: (eventId, patch) => set((s) => ({ events: s.events.map((e) => (e.id === eventId ? { ...e, ...patch } : e)) })),

        addStudent: (st, copyFrom) =>
          set((s) => {
            const now = new Date();
            // Copiar el horario de otro alumno: los fijos semanales y los eventos de grupo que aún no han pasado
            const shared = (e: PlannerEvent) =>
              !!copyFrom && e.studentIds.includes(copyFrom) &&
              (!!e.recurrence || (['match', 'outing', 'activity', 'mentor'].includes(e.kind) && !!e.end && new Date(e.end) > now));
            return {
              students: [...s.students, st],
              events: copyFrom ? s.events.map((e) => (shared(e) ? { ...e, studentIds: [...e.studentIds, st.id] } : e)) : s.events,
            };
          }),

        addTutor: (tu) => set((s) => ({ tutors: [...s.tutors, tu] })),
      };
    },
    {
      // En la versión real, en el navegador solo se guardan preferencias; los datos vienen del servidor
      name: REAL_MODE ? 'ess-planner-real-v1' : STORAGE_KEY,
      version: 6,
      // Versión 2: llega el inicio de sesión. Quien venía de la versión anterior empieza en la pantalla de acceso.
      // Versión 5: el tutor coordina solo con el profesional; nuevas funciones. Los datos de la demo se regeneran.
      migrate: (state) => ({ ...(state as object), ...freshData(), viewAs: null }) as unknown as Store,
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
      partialize: (s) => REAL_MODE ? ({ lang: s.lang, areas: s.areas }) as never : ({ students: s.students, tutors: s.tutors, events: s.events, requests: s.requests, notifications: s.notifications, changeRequests: s.changeRequests, suggestions: s.suggestions, permissions: s.permissions, messages: s.messages, wellbeing: s.wellbeing, docs: s.docs, payments: s.payments, surveys: s.surveys, surveyDone: s.surveyDone, reportComments: s.reportComments, clashes: s.clashes, lastRead: s.lastRead, seedWeek: s.seedWeek, viewAs: s.viewAs, lang: s.lang, areas: s.areas }),
      merge: (persisted, current) => {
        const p = persisted as Partial<DataState & UiState> | undefined;
        if (REAL_MODE) return { ...current, lang: p?.lang ?? current.lang, areas: p?.areas ?? current.areas };
        if (!p?.events || !p.seedWeek) return current;
        return { ...current, ...p, ...shiftData(p as DataState) };
      },
    },
  ),
);

// Las listas de personas del catálogo siguen a los datos (altas nuevas, datos del servidor)
setPeople(useStore.getState().students, useStore.getState().tutors);
useStore.subscribe((s, prev) => {
  if (s.students !== prev.students || s.tutors !== prev.tutors) setPeople(s.students, s.tutors);
});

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
