import { addDays, addMinutes, startOfDay, subDays, subHours } from 'date-fns';
import type { AppointmentRequest, ChangeRequest, ChatMessage, ClashState, EventKind, Notification, Payment, Permission, PlannerEvent, Recurrence, ServiceKind, StudentDoc, Subject, Suggestion, SurveyResponse, Wellbeing } from '../types';
import { currentTerm } from '../lib/term';
import { KIND_AREA, SEED_STUDENTS as STUDENTS, SEED_TUTORS, professionalFor, studentById } from './catalog';
import type { Student, Tutor } from '../types';
import { atTime, weekStart, ymd } from '../lib/time';

/**
 * Datos iniciales de la demo. Todo se calcula a partir del lunes de la semana actual,
 * para que al abrir la demo cualquier día haya actividad en "esta semana" y "la próxima".
 */

export interface SeedState {
  students: Student[];
  tutors: Tutor[];
  events: PlannerEvent[];
  requests: AppointmentRequest[];
  changeRequests: ChangeRequest[];
  suggestions: Suggestion[];
  notifications: Notification[];
  permissions: Permission[];
  messages: ChatMessage[];
  wellbeing: Wellbeing[];
  docs: StudentDoc[];
  payments: Payment[];
  surveys: SurveyResponse[];
  surveyDone: string[];
  reportComments: Record<string, { text: string; updatedAt: string; sentAt?: string }>;
  clashes: ClashState[];
  lastRead: Record<string, string>;
}

const MON = 1, TUE = 2, WED = 3, THU = 4, FRI = 5, SAT = 6, SUN = 0;
const WEEKDAYS = [MON, TUE, WED, THU, FRI];
const MON_THU = [MON, TUE, WED, THU];

export function buildSeed(now = new Date()): SeedState {
  const W = weekStart(now);
  const recurFrom = ymd(subDays(W, 56));
  const day = (weekOffset: number, weekday: number) => addDays(W, weekOffset * 7 + ((weekday + 6) % 7));
  const iso = (d: Date, hhmm: string) => atTime(d, hhmm).toISOString();

  let n = 0;
  const events: PlannerEvent[] = [];

  const fixed = (studentIds: string[], kind: EventKind, days: number[], startTime: string, endTime: string, extra: Partial<PlannerEvent> = {}) => {
    const recurrence: Recurrence = { daysOfWeek: days, startTime, endTime, from: recurFrom };
    const ev: PlannerEvent = { id: `seed-${++n}`, studentIds, kind, area: KIND_AREA[kind], recurrence, createdBy: 'coordination', ...extra };
    events.push(ev);
    return ev;
  };
  const once = (studentIds: string[], kind: EventKind, d: Date, startTime: string, endTime: string, extra: Partial<PlannerEvent> = {}) => {
    const ev: PlannerEvent = { id: `seed-${++n}`, studentIds, kind, area: KIND_AREA[kind], start: iso(d, startTime), end: iso(d, endTime), createdBy: 'tutor', ...extra };
    events.push(ev);
    return ev;
  };
  const appt = (studentId: string, service: ServiceKind, d: Date, startTime: string, endTime: string, extra: Partial<PlannerEvent> & { subject?: Subject } = {}) => {
    const s = studentById(studentId);
    const p = professionalFor(service, s, extra.subject);
    return once([studentId], service, d, startTime, endTime, { professionalId: p.id, locationId: p.locationId, status: 'confirmed', ...extra });
  };

  // ── Residencia (alumnos con residencia) ──────────────────────────────
  const residents = STUDENTS.filter((s) => s.residence).map((s) => s.id);
  fixed(residents, 'meal', WEEKDAYS, '07:30', '08:15', { titleKey: 'seed.breakfast', locationId: 'residence' });
  fixed(residents, 'meal', [SAT, SUN], '09:00', '10:00', { titleKey: 'seed.breakfast', locationId: 'residence' });
  fixed(residents, 'meal', [SUN, MON, TUE, WED, THU, FRI, SAT], '20:30', '21:15', { titleKey: 'seed.dinner', locationId: 'residence' });
  const studyHours = fixed(residents, 'study', MON_THU, '21:15', '22:15', { titleKey: 'seed.studyHours', locationId: 'residence', notesKey: 'seed.studyHoursNote' });
  fixed(residents, 'curfew', [SUN, MON, TUE, WED, THU], '22:45', '23:00', { titleKey: 'seed.curfewWeek', locationId: 'residence' });
  fixed(residents, 'curfew', [FRI, SAT], '23:30', '23:45', { titleKey: 'seed.curfewWeekend', locationId: 'residence' });

  for (const w of [0, 1]) {
    once(residents, 'mentor', day(w, THU), '19:30', '20:00', { titleKey: 'seed.mentorMeeting', professionalId: 'ruben', locationId: 'residence', notesKey: 'seed.mentorNote', createdBy: 'coordination' });
  }
  const cinema = once(residents, 'activity', day(0, SAT), '17:00', '19:00', { titleKey: 'seed.activityCinema', locationId: 'residence', createdBy: 'coordination' });
  once(residents, 'outing', day(0, SUN), '10:00', '17:00', { titleKey: 'seed.outingToledo', locationId: 'city', notesKey: 'seed.outingToledoNote', createdBy: 'coordination' });
  once(residents, 'activity', day(1, SAT), '13:30', '16:00', { titleKey: 'seed.activityPaella', locationId: 'residence', createdBy: 'coordination' });
  once(residents, 'outing', day(1, SUN), '11:00', '14:00', { titleKey: 'seed.outingRetiro', locationId: 'city', createdBy: 'coordination' });

  // ── Tenis: Lucía, Noah (como el horario "A day at ESS") ─────────────
  const tennis = ['lucia', 'noah'];
  const tennisTraining = fixed(tennis, 'training', WEEKDAYS, '09:00', '12:00', { titleKey: 'seed.trainingCourt', locationId: 'tennisCentre', notesKey: 'seed.trainingTennisNote' });
  const tennisPhysical = fixed(tennis, 'physical', [MON, WED, FRI], '12:00', '12:45', { locationId: 'gym' });
  fixed(tennis, 'meal', WEEKDAYS, '13:00', '14:00', { titleKey: 'seed.lunchSchool', locationId: 'school' });
  fixed(tennis, 'class', MON_THU, '14:30', '18:30', { titleKey: 'seed.classSchool', locationId: 'school' });
  fixed(tennis, 'class', [FRI], '14:30', '16:30', { titleKey: 'seed.classSchool', locationId: 'school' });
  once(tennis, 'match', day(0, SAT), '09:30', '12:30', { titleKey: 'seed.tournamentTennis', locationId: 'tennisCentre', notesKey: 'seed.tournamentNote', createdBy: 'coordination' });
  once(tennis, 'match', day(1, SAT), '09:30', '12:30', { titleKey: 'seed.tournamentTennis', locationId: 'tennisCentre', createdBy: 'coordination' });

  // ── Pádel: Sofia (universidad) ───────────────────────────────────────
  fixed(['sofia'], 'training', WEEKDAYS, '09:30', '12:00', { titleKey: 'seed.trainingCourt', locationId: 'padelClub' });
  fixed(['sofia'], 'physical', [TUE, THU], '12:00', '13:00', { locationId: 'gym' });
  fixed(['sofia'], 'meal', WEEKDAYS, '13:00', '14:00', { titleKey: 'seed.lunch', locationId: 'residence' });
  fixed(['sofia'], 'class', MON_THU, '15:30', '19:30', { titleKey: 'seed.classUniversity', locationId: 'university' });
  once(['sofia'], 'match', day(1, SAT), '10:00', '13:00', { titleKey: 'seed.padelLeague', locationId: 'padelClub', createdBy: 'coordination' });

  // ── Golf: Ethan (colegio americano) ─────────────────────────────────
  fixed(['ethan'], 'training', WEEKDAYS, '08:30', '12:30', { titleKey: 'seed.trainingGolf', locationId: 'golfCourse' });
  fixed(['ethan'], 'physical', [WED], '12:30', '13:15', { locationId: 'gym' });
  fixed(['ethan'], 'meal', WEEKDAYS, '13:30', '14:15', { titleKey: 'seed.lunchSchool', locationId: 'school' });
  fixed(['ethan'], 'class', MON_THU, '14:30', '18:30', { titleKey: 'seed.classSchool', locationId: 'school' });
  fixed(['ethan'], 'class', [FRI], '14:30', '16:30', { titleKey: 'seed.classSchool', locationId: 'school' });
  once(['ethan'], 'exam', day(1, THU), '15:00', '16:30', { titleKey: 'seed.examMath', locationId: 'school', notesKey: 'seed.examMathNote' });

  // ── Golf: Yuki (universidad) ────────────────────────────────────────
  fixed(['yuki'], 'class', MON_THU, '09:00', '13:00', { titleKey: 'seed.classUniversity', locationId: 'university' });
  fixed(['yuki'], 'meal', WEEKDAYS, '13:30', '14:30', { titleKey: 'seed.lunch', locationId: 'residence' });
  fixed(['yuki'], 'training', WEEKDAYS, '15:00', '18:30', { titleKey: 'seed.trainingGolf', locationId: 'golfCourse' });
  fixed(['yuki'], 'physical', [FRI], '10:00', '11:00', { locationId: 'gym' });
  once(['yuki'], 'exam', day(1, TUE), '09:00', '11:00', { titleKey: 'seed.examUniversity', locationId: 'university' });

  // ── Fútbol: Mateo (sin residencia), Lars ────────────────────────────
  const football = ['mateo', 'lars'];
  fixed(football, 'class', WEEKDAYS, '08:30', '14:00', { titleKey: 'seed.classSchoolMorning', locationId: 'school' });
  fixed(['lars'], 'meal', WEEKDAYS, '14:15', '15:00', { titleKey: 'seed.lunch', locationId: 'residence' });
  fixed(football, 'physical', [TUE], '15:45', '16:45', { locationId: 'gym' });
  fixed(football, 'training', MON_THU, '17:00', '19:00', { titleKey: 'seed.trainingField', locationId: 'footballGround' });
  once(football, 'match', day(0, SAT), '11:00', '12:45', { titleKey: 'seed.leagueMatch', locationId: 'stadium', notesKey: 'seed.leagueMatchNote', createdBy: 'coordination' });
  once(football, 'match', day(1, SAT), '11:00', '12:45', { titleKey: 'seed.leagueMatch', locationId: 'stadium', createdBy: 'coordination' });

  // ── Baloncesto: Amara (universidad) ─────────────────────────────────
  fixed(['amara'], 'class', MON_THU, '09:00', '13:00', { titleKey: 'seed.classUniversity', locationId: 'university' });
  const amaraLunch = fixed(['amara'], 'meal', WEEKDAYS, '13:30', '14:30', { titleKey: 'seed.lunch', locationId: 'residence' });
  fixed(['amara'], 'physical', [WED], '15:00', '16:00', { locationId: 'gym' });
  fixed(['amara'], 'physical', [FRI], '11:00', '12:00', { locationId: 'gym' });
  fixed(['amara'], 'training', WEEKDAYS, '17:00', '19:30', { titleKey: 'seed.trainingCourt', locationId: 'basketballCourt' });

  // ── Citas con servicio ya confirmadas ───────────────────────────────
  appt('lucia', 'psychology', day(0, FRI), '17:00', '18:00', { notesKey: 'seed.psychNote' });
  appt('lucia', 'reinforcement', day(0, TUE), '19:00', '20:00', { subject: 'math' });
  appt('lucia', 'reinforcement', day(1, TUE), '19:00', '20:00', { subject: 'math' });
  appt('noah', 'physio', day(0, THU), '12:00', '12:45', { notesKey: 'seed.physioNote' });
  const noahEnglish = appt('noah', 'reinforcement', day(0, MON), '19:00', '20:00', { subject: 'english' });
  appt('noah', 'reinforcement', day(1, MON), '19:00', '20:00', { subject: 'english' });
  appt('sofia', 'nutrition', day(0, FRI), '12:00', '12:45');
  appt('sofia', 'academicTutoring', day(0, MON), '12:00', '12:30');
  appt('ethan', 'academicTutoring', day(0, TUE), '19:00', '19:30', { notesKey: 'seed.tutoringNote' });
  appt('mateo', 'psychology', day(0, MON), '16:00', '17:00');
  const mateoPhysio = appt('mateo', 'physio', day(0, FRI), '17:00', '17:45', { notesKey: 'seed.physioNote' });
  appt('amara', 'psychology', day(0, TUE), '16:00', '17:00');
  appt('amara', 'reinforcement', day(0, FRI), '19:30', '20:30', { subject: 'spanish' });
  appt('yuki', 'reinforcement', day(0, WED), '19:00', '20:00', { subject: 'spanish' });
  appt('yuki', 'psychology', day(0, FRI), '11:30', '12:30');
  const yukiNutrition = appt('yuki', 'nutrition', day(1, FRI), '12:00', '12:45');
  appt('lars', 'academicTutoring', day(0, WED), '16:00', '16:30');
  appt('lars', 'reinforcement', day(0, MON), '19:15', '20:15', { subject: 'math' });

  // ── Resto del mes: partidos, exámenes, salidas y citas (para la vista mensual) ──
  const allStudents = STUDENTS.map((s) => s.id);
  for (const w of [2, 3]) {
    once(tennis, 'match', day(w, SAT), '09:30', '13:00', { titleKey: 'seed.tournamentTennis', locationId: 'tennisCentre', createdBy: 'coordination' });
    once(football, 'match', day(w, SAT), '11:00', '12:45', { titleKey: 'seed.leagueMatch', locationId: 'stadium', createdBy: 'coordination' });
  }
  once(['sofia'], 'match', day(3, SAT), '10:00', '13:00', { titleKey: 'seed.padelLeague', locationId: 'padelClub', createdBy: 'coordination' });
  once(['ethan', 'yuki'], 'match', day(2, SUN), '08:30', '14:00', { titleKey: 'seed.golfTournament', locationId: 'golfCourse', createdBy: 'coordination' });
  once(['amara'], 'match', day(2, SAT), '18:00', '20:00', { titleKey: 'seed.basketballGame', locationId: 'basketballCourt', createdBy: 'coordination' });
  once(['lucia'], 'exam', day(2, WED), '15:00', '16:30', { titleKey: 'seed.examPhysics', locationId: 'school' });
  once(['noah'], 'exam', day(2, THU), '15:00', '16:30', { titleKey: 'seed.examMath', locationId: 'school' });
  once(['sofia'], 'exam', day(2, TUE), '16:00', '18:00', { titleKey: 'seed.examUniversity', locationId: 'university' });
  once(['mateo', 'lars'], 'exam', day(2, FRI), '10:00', '11:30', { titleKey: 'seed.examMath', locationId: 'school' });
  once(['amara', 'yuki'], 'exam', day(3, TUE), '09:00', '11:00', { titleKey: 'seed.examUniversity', locationId: 'university' });
  once(residents, 'outing', day(2, SUN), '09:30', '18:00', { titleKey: 'seed.outingSegovia', locationId: 'city', createdBy: 'coordination' });
  once(allStudents, 'activity', day(2, WED), '19:30', '20:30', { titleKey: 'seed.activityTalk', locationId: 'essOffice', createdBy: 'coordination' });
  once(residents, 'activity', day(3, SAT), '17:00', '19:00', { titleKey: 'seed.activityCinema', locationId: 'residence', createdBy: 'coordination' });
  appt('lucia', 'psychology', day(2, FRI), '17:00', '18:00');
  appt('lucia', 'psychology', day(3, MON), '19:00', '20:00');
  appt('noah', 'physio', day(2, TUE), '12:00', '12:45');
  appt('mateo', 'psychology', day(2, MON), '16:00', '17:00');

  // ── Solicitudes ──────────────────────────────────────────────────────
  const slot = (d: Date, s: string, mins: number) => ({ start: iso(d, s), end: addMinutes(atTime(d, s), mins).toISOString() });
  const ago = (h: number) => subHours(now, h).toISOString();

  const requests: AppointmentRequest[] = [
    {
      id: 'req-1', studentId: 'lucia', service: 'nutrition', professionalId: 'javier',
      reason: 'seed:req.lucia.nutrition',
      slots: [slot(day(1, TUE), '12:00', 45), slot(day(1, THU), '12:00', 45), slot(day(1, FRI), '16:45', 45)],
      status: 'pending', createdAt: ago(5), updatedAt: ago(5),
    },
    {
      id: 'req-2', studentId: 'lucia', service: 'reinforcement', subject: 'physics', professionalId: 'andres',
      reason: 'seed:req.lucia.physics',
      slots: [slot(day(1, WED), '19:00', 60), slot(day(1, MON), '19:00', 60)],
      // La tutora ya le ha ofrecido alternativas (cuadradas con Andrés) y Lucía tiene que elegir
      status: 'choosing',
      tutorNote: 'seed:tutorNote.lucia',
      options: [slot(day(1, WED), '19:00', 60), slot(day(1, FRI), '18:00', 60), slot(day(2, MON), '19:00', 60)],
      createdAt: ago(30), updatedAt: ago(3),
    },
    {
      id: 'req-3', studentId: 'noah', service: 'reinforcement', subject: 'english', professionalId: 'sarah',
      slots: [slot(day(0, MON), '19:00', 60)], status: 'approved', eventId: noahEnglish.id, createdAt: ago(120), updatedAt: ago(100),
    },
    {
      id: 'req-4', studentId: 'sofia', service: 'psychology', professionalId: 'elena',
      reason: 'seed:req.sofia.psychology',
      slots: [slot(day(0, WED), '13:00', 60)], status: 'rejected', rejectionReason: 'seed:req.sofia.rejection', createdAt: ago(60), updatedAt: ago(40),
    },
    {
      id: 'req-5', studentId: 'ethan', service: 'reinforcement', subject: 'math', professionalId: 'andres',
      reason: 'seed:req.ethan.math',
      slots: [slot(day(1, MON), '19:00', 60), slot(day(1, WED), '19:00', 60), slot(day(1, FRI), '17:00', 60)],
      status: 'pending', createdAt: ago(20), updatedAt: ago(20),
    },
    {
      id: 'req-6', studentId: 'amara', service: 'physio', professionalId: 'carla',
      reason: 'seed:req.amara.physio',
      slots: [slot(day(1, FRI), '12:00', 45), slot(day(1, MON), '19:45', 45)],
      status: 'pending', createdAt: ago(2), updatedAt: ago(2),
    },
    {
      id: 'req-7', studentId: 'yuki', service: 'nutrition', professionalId: 'javier',
      slots: [slot(day(1, FRI), '12:00', 45)], status: 'approved', eventId: yukiNutrition.id, createdAt: ago(80), updatedAt: ago(70),
    },
    {
      id: 'req-8', studentId: 'noah', service: 'physio', professionalId: 'carla',
      reason: 'seed:req.noah.physio',
      slots: [slot(day(1, THU), '12:00', 45)],
      // Noah ya ha elegido; la tutora tiene que cerrarla con Carla
      status: 'chosen',
      options: [slot(day(1, TUE), '12:00', 45), slot(day(1, THU), '12:00', 45)],
      chosenSlot: slot(day(1, THU), '12:00', 45),
      createdAt: ago(50), updatedAt: ago(1),
    },
  ];

  // ── Avisos ───────────────────────────────────────────────────────────
  let k = 0;
  const notif = (to: string, key: string, params: Record<string, string>, hoursAgo: number, read = false): Notification => ({
    id: `n-${++k}`, to, key, params, createdAt: ago(hoursAgo), read,
  });
  const notifications: Notification[] = [
    notif('student:lucia', 'notif.optionsSent', { tutor: 'Laura Méndez', service: '$services.reinforcement', count: '3' }, 3),
    notif('tutor:laura', 'notif.studentChose', { student: 'Noah Becker', service: '$services.physio', pro: 'Carla Romero' }, 1),
    notif('student:lucia', 'notif.reminderTournament', {}, 20, true),
    notif('student:noah', 'notif.approved', { service: '$services.reinforcement' }, 100, true),
    notif('student:sofia', 'notif.rejected', { service: '$services.psychology' }, 40),
    notif('tutor:laura', 'notif.newRequest', { student: 'Amara Okafor', service: '$services.physio' }, 2),
    notif('tutor:laura', 'notif.newRequest', { student: 'Lucía Fernández', service: '$services.nutrition' }, 5),
    notif('tutor:laura', 'notif.changeCancelRequested', { student: 'Mateo Álvarez', event: '$kinds.physio' }, 8),
    notif('tutor:laura', 'notif.changeRequested', { student: 'Noah Becker', event: '$kinds.physical' }, 4),
    notif('tutor:laura', 'notif.suggestionAnon', { event: '$seed.studyHours' }, 10),
    notif('tutor:laura', 'notif.newRequest', { student: 'Ethan Walker', service: '$services.reinforcement' }, 20, true),
    notif('family:lucia', 'notif.familyTournament', { student: 'Lucía' }, 20),
    notif('family:lucia', 'notif.familyWeekly', { student: 'Lucía' }, 50, true),
    notif('coordination', 'notif.coordWeekly', {}, 6),
    notif('tutor:laura', 'notif.permissionRequested', { student: 'Lucía', place: 'Fin de semana con mis padres en Segovia' }, 6),
    notif('tutor:laura', 'notif.wellbeingAlert', { student: 'Amara Okafor' }, 9),
    notif('tutor:laura', 'notif.messageGroup', { from: '$roles.familyOf|Amara', student: 'Amara' }, 3),
    notif('family:noah', 'notif.permissionRequested', { student: 'Noah', place: 'Concierto en el WiZink Center' }, 6),
    notif('family:lucia', 'notif.messageGroup', { from: 'Lucía', student: 'Lucía' }, 27, true),
  ];

  // La cita de Mateo tiene una cancelación pendiente con motivo
  // ── Peticiones de cambio o cancelación ─────────────────────────────
  const at = (d: Date, hhmm: string) => iso(d, hhmm);
  const changeRequests: ChangeRequest[] = [
    {
      id: 'cr-1', studentId: 'mateo', eventId: mateoPhysio.id, instanceStart: mateoPhysio.start!, instanceEnd: mateoPhysio.end!,
      type: 'cancel', reason: 'seed:cancel.mateo', status: 'pending', createdAt: ago(8), updatedAt: ago(8),
    },
    {
      id: 'cr-2', studentId: 'noah', eventId: tennisPhysical.id, instanceStart: at(day(1, MON), '12:00'), instanceEnd: at(day(1, MON), '12:45'),
      type: 'change', reason: 'seed:change.noah', newStart: at(day(1, TUE), '12:00'), newEnd: at(day(1, TUE), '12:45'),
      status: 'pending', createdAt: ago(4), updatedAt: ago(4),
    },
  ];

  // ── Sugerencias (una anónima: no guarda quién la envía) ────────────
  const suggestions: Suggestion[] = [
    { id: 'sg-1', tutorId: 'laura', studentId: 'lucia', eventId: tennisTraining.id, instanceStart: at(day(0, MON), '09:00'), tone: 'positive', text: 'seed:sug.lucia', anonymous: false, createdAt: ago(26), read: true },
    { id: 'sg-2', tutorId: 'laura', eventId: studyHours.id, instanceStart: at(day(0, MON), '21:15'), tone: 'negative', text: 'seed:sug.anonStudy', anonymous: true, createdAt: ago(10), read: false },
    { id: 'sg-3', tutorId: 'laura', studentId: 'amara', eventId: amaraLunch.id, instanceStart: at(day(0, WED), '13:30'), tone: 'negative', text: 'seed:sug.amara', anonymous: false, createdAt: ago(30), read: false },
    { id: 'sg-4', tutorId: 'marc', eventId: cinema.id, instanceStart: cinema.start!, tone: 'positive', text: 'seed:sug.anonCinema', anonymous: true, createdAt: ago(14), read: false },
  ];


  // ── Choques examen–competición: torneo en Valencia (miércoles y jueves de la semana 3),
  //    que coincide con el examen de Física de Lucía y el de Matemáticas de Noah ──
  for (const d of [WED, THU]) {
    once(tennis, 'match', day(2, d), '09:00', '19:00', { titleKey: 'seed.itfValencia', locationId: 'city', notesKey: 'seed.itfValenciaNote', createdBy: 'coordination' });
  }
  once(football, 'match', day(2, FRI), '17:00', '19:00', { titleKey: 'seed.cupMatch', locationId: 'stadium', createdBy: 'coordination' });

  // ── Permisos de salida (los tienen que aceptar familia y tutor) ─────
  const pm = (id: string, studentId: string, type: Permission['type'], place: string, s0: Date, h0: string, s1: Date, h1: string, family: Permission['family'], tutor: Permission['tutor'], extra: Partial<Permission> = {}): Permission => ({
    id, studentId, type, place, start: iso(s0, h0), end: iso(s1, h1), family, tutor, createdAt: ago(20), updatedAt: ago(6), ...extra,
  });
  const ethanCinema = once(['ethan'], 'outing', day(0, FRI), '18:00', '21:00', { title: 'Cine con compañeros del colegio', createdBy: 'tutor' });
  const permissions: Permission[] = [
    pm('pm-1', 'lucia', 'weekend', 'Fin de semana con mis padres en Segovia', day(1, FRI), '17:00', day(1, SUN), '20:00', 'approved', 'pending', { notes: 'seed:perm.lucia' }),
    pm('pm-2', 'noah', 'late', 'Concierto en el WiZink Center', day(0, SAT), '20:00', day(0, SUN), '01:00', 'pending', 'approved', { notes: 'seed:perm.noah' }),
    pm('pm-3', 'ethan', 'outing', 'Cine con compañeros del colegio', day(0, FRI), '18:00', day(0, FRI), '21:00', 'approved', 'approved', { eventId: ethanCinema.id }),
    pm('pm-4', 'sofia', 'weekend', 'Viaje a Barcelona', day(2, SAT), '08:00', day(2, SUN), '22:00', 'approved', 'rejected', { tutorNote: 'seed:perm.sofiaNo' }),
    pm('pm-5', 'lars', 'outing', 'Cumpleaños de un compañero', day(1, SAT), '16:00', day(1, SAT), '20:00', 'pending', 'pending'),
  ];

  // ── Mensajes ─────────────────────────────────────────────────────────
  let mi = 0;
  const msg = (studentId: string, channel: ChatMessage['channel'], from: ChatMessage['from'], key: string, hoursAgo: number): ChatMessage => ({
    id: `msg-${++mi}`, studentId, channel, from, text: `seed:msg.${key}`, createdAt: ago(hoursAgo),
  });
  const messages: ChatMessage[] = [
    msg('lucia', 'group', 'family', 'lucia1', 30),
    msg('lucia', 'group', 'tutor', 'lucia2', 28),
    msg('lucia', 'group', 'student', 'lucia3', 27),
    msg('lucia', 'tutor', 'student', 'lucia4', 50),
    msg('lucia', 'tutor', 'tutor', 'lucia5', 49),
    msg('noah', 'tutor', 'student', 'noah1', 26),
    msg('noah', 'tutor', 'tutor', 'noah2', 25),
    msg('amara', 'group', 'family', 'amara1', 3),
    msg('mateo', 'group', 'tutor', 'mateo1', 70),
    msg('mateo', 'group', 'family', 'mateo2', 66),
  ];
  // Lo que ya habían leído (para que solo salgan como nuevos los recientes)
  const lastRead: Record<string, string> = {
    'tutor:laura|lucia|group': ago(27), 'tutor:laura|lucia|tutor': ago(49), 'tutor:laura|noah|tutor': ago(25), 'tutor:laura|mateo|group': ago(60),
    'student:lucia|lucia|group': ago(27), 'student:lucia|lucia|tutor': ago(40), 'family:lucia|lucia|group': ago(26),
    'student:mateo|mateo|group': ago(60), 'family:mateo|mateo|group': ago(60), 'student:noah|noah|tutor': ago(20),
  };

  // ── Bienestar: últimos 14 días (sin hoy, para que el alumno lo rellene) ──
  const wellbeing: Wellbeing[] = [];
  const wave = (i: number, k: number) => Math.round(Math.sin(i * 1.7 + k) * 0.8);
  STUDENTS.forEach((st, si) => {
    for (let i = 14; i >= 1; i--) {
      const d = subDays(startOfDay(now), i);
      const clamp = (n: number) => Math.max(1, Math.min(5, n));
      let sleep = clamp(4 + wave(i, si)), energy = clamp(4 + wave(i, si + 2)), mood = clamp(4 + wave(i, si + 4)), pain = clamp(1 + Math.max(0, wave(i, si + 1)));
      if (st.id === 'amara' && i <= 3) { pain = [5, 4, 4][i - 1]; energy = 2; }
      if (st.id === 'sofia' && i <= 3) { mood = [1, 2, 2][i - 1]; sleep = 2; }
      wellbeing.push({ id: `wb-${st.id}-${i}`, studentId: st.id, date: ymd(d), sleep, energy, mood, pain, note: st.id === 'amara' && i === 1 ? 'seed:wb.amara' : st.id === 'sofia' && i === 1 ? 'seed:wb.sofia' : undefined });
    }
  });

  // ── Carpeta de documentos (de ejemplo) ──────────────────────────────
  const docs: StudentDoc[] = [];
  const nonEU = ['us', 'ar', 'jp', 'gb'];
  STUDENTS.forEach((st) => {
    const add = (name: string, category: StudentDoc['category'], by: StudentDoc['uploadedBy'], daysAgo: number, size: number) =>
      docs.push({ id: `doc-${st.id}-${docs.length}`, studentId: st.id, name, category, size, mime: 'application/pdf', uploadedBy: by, uploadedAt: subDays(now, daysAgo).toISOString(), sample: true });
    add('Seguro médico deportivo.pdf', 'medical', 'coordination', 80, 182_000);
    add('Reconocimiento médico 2026.pdf', 'medical', 'family', 76, 410_000);
    add(`Horario ${st.route === 'school' ? 'del colegio' : 'de la universidad'} 1.er trimestre.pdf`, 'academic', 'tutor', 70, 96_000);
    add('Plan de entrenamiento diciembre.pdf', 'sport', 'tutor', 3, 240_000);
    if (nonEU.includes(st.countryKey)) add('Visado de estudiante.pdf', 'admin', 'family', 90, 530_000);
    if (st.age < 18 && st.countryKey !== 'es') add('Autorización de tutela legal.pdf', 'admin', 'family', 88, 150_000);
  });

  // ── Pagos (importes de ejemplo) ─────────────────────────────────────
  const payments: Payment[] = [];
  const due = (days: number) => ymd(addDays(startOfDay(now), days));
  STUDENTS.forEach((st) => {
    const plazo = st.residence ? 6000 : 3000;
    const add = (conceptKey: string, amount: number, d: number, paid: boolean) =>
      payments.push({ id: `pay-${st.id}-${payments.length}`, studentId: st.id, conceptKey, amount, due: due(d), paidAt: paid ? subDays(now, -d + 2).toISOString() : undefined });
    add('payments.c.plazo1', plazo, -75, true);
    add('payments.c.kit', 350, -60, st.id !== 'mateo');
    if (nonEU.includes(st.countryKey)) add('payments.c.visa', 450, -20, st.id !== 'yuki');
    if (st.age < 18 && st.countryKey !== 'es') add('payments.c.guardian', 1200, -70, true);
    add('payments.c.plazo2', plazo, 13, false);
    add('payments.c.plazo3', plazo, 103, false);
    add('payments.c.plazo4', plazo, 190, false);
  });

  // ── Encuesta trimestral: respuestas anónimas ya recibidas ───────────
  const term = currentTerm(now).key;
  const sv = (audience: SurveyResponse['audience'], answers: Record<string, number>, comment?: string): SurveyResponse => ({ id: `sv-${Math.random().toString(36).slice(2, 8)}`, audience, term, answers, comment, createdAt: ago(48) });
  const surveys: SurveyResponse[] = [
    sv('student', { sport: 5, studies: 4, residence: 4, tutor: 5, balance: 4 }, 'seed:sv.s1'),
    sv('student', { sport: 4, studies: 3, residence: 3, tutor: 5, balance: 3 }, 'seed:sv.s2'),
    sv('student', { sport: 5, studies: 4, residence: 5, tutor: 4, balance: 4 }),
    sv('student', { sport: 4, studies: 4, residence: 2, tutor: 4, balance: 4 }, 'seed:sv.s3'),
    sv('student', { sport: 5, studies: 3, residence: 4, tutor: 5, balance: 3 }),
    sv('family', { communication: 5, tutor: 5, progress: 4, residence: 4, overall: 5 }, 'seed:sv.f1'),
    sv('family', { communication: 4, tutor: 5, progress: 4, residence: 4, overall: 4 }),
    sv('family', { communication: 3, tutor: 4, progress: 4, residence: 3, overall: 4 }, 'seed:sv.f2'),
    sv('family', { communication: 5, tutor: 5, progress: 5, residence: 5, overall: 5 }),
  ];
  const surveyDone = ['student:noah', 'student:sofia', 'student:ethan', 'student:yuki', 'student:lars', 'family:noah', 'family:ethan', 'family:amara', 'family:mateo'].map((w) => `${w}@${term}`);

  return { students: [...STUDENTS], tutors: [...SEED_TUTORS], events, requests, notifications, changeRequests, suggestions, permissions, messages, wellbeing, docs, payments, surveys, surveyDone, reportComments: {}, clashes: [], lastRead };
}
