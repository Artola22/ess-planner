import type { AreaKey } from './theme/theme';

export type Area = AreaKey;
export type Sport = 'tennis' | 'padel' | 'golf' | 'football' | 'basketball';
export type Lang = 'es' | 'en' | 'fr' | 'de' | 'it';

/** Tipos de evento. Cada uno pertenece a un área. */
export type EventKind =
  // Deporte
  | 'training' | 'physical' | 'match' | 'physio' | 'psychology' | 'nutrition'
  // Educación
  | 'class' | 'exam' | 'reinforcement' | 'academicTutoring'
  // Residencia
  | 'meal' | 'study' | 'curfew' | 'activity' | 'outing' | 'mentor';

/** Servicios que se pueden pedir como cita. */
export type ServiceKind = 'psychology' | 'nutrition' | 'physio' | 'reinforcement' | 'academicTutoring';
export type Subject = 'math' | 'english' | 'physics' | 'spanish' | 'chemistry';

export interface Recurrence {
  /** 0 = domingo … 6 = sábado (igual que JavaScript) */
  daysOfWeek: number[];
  startTime: string; // 'HH:mm'
  endTime: string;
  /** Desde qué fecha (yyyy-MM-dd) */
  from: string;
  until?: string;
}

export type AppointmentStatus = 'confirmed' | 'cancelRequested' | 'cancelled';

export interface PlannerEvent {
  id: string;
  studentIds: string[];
  area: Area;
  kind: EventKind;
  /** Texto libre escrito por un usuario de la demo */
  title?: string;
  /** Clave de traducción para los títulos de los datos de ejemplo */
  titleKey?: string;
  subject?: Subject;
  locationId?: string;
  professionalId?: string;
  notes?: string;
  notesKey?: string;
  /** Eventos únicos */
  start?: string;
  end?: string;
  /** Eventos fijos que se repiten */
  recurrence?: Recurrence;
  /** Solo en citas con servicio */
  status?: AppointmentStatus;
  cancelReason?: string;
  /** Días concretos que se han quitado del horario de un alumno (cancelaciones o cambios aprobados) */
  excludedFor?: { studentId: string; date: string }[];
  createdBy: Role;
}

/** Petición del alumno para cancelar o cambiar de hora un evento concreto de su horario */
export interface ChangeRequest {
  id: string;
  studentId: string;
  eventId: string;
  /** Aparición concreta del evento (importa en los eventos que se repiten) */
  instanceStart: string;
  instanceEnd: string;
  type: 'cancel' | 'change';
  reason: string;
  /** Solo en cambios: la nueva hora que propone el alumno */
  newStart?: string;
  newEnd?: string;
  status: 'pending' | 'approved' | 'rejected';
  reply?: string;
  createdAt: string;
  updatedAt: string;
}

/** Sugerencia del alumno sobre un evento. Si es anónima, no se guarda quién la envía. */
export interface Suggestion {
  id: string;
  tutorId: string;
  studentId?: string;
  eventId: string;
  instanceStart: string;
  tone: 'positive' | 'negative';
  text: string;
  anonymous: boolean;
  createdAt: string;
  read: boolean;
}

/**
 * Recorrido de una solicitud de cita:
 * pending (la pide el alumno) → choosing (el tutor mira el horario del alumno y la disponibilidad
 * del profesional, y le ofrece alternativas) → chosen (el alumno elige) → approved (el tutor la cierra con el profesional).
 */
export type RequestStatus = 'pending' | 'choosing' | 'chosen' | 'approved' | 'rejected' | 'withdrawn';

export interface Slot {
  start: string;
  end: string;
}

export interface AppointmentRequest {
  id: string;
  studentId: string;
  service: ServiceKind;
  subject?: Subject;
  professionalId: string;
  reason?: string;
  slots: Slot[];
  status: RequestStatus;
  rejectionReason?: string;
  /** Nota del tutor al alumno junto a las alternativas */
  tutorNote?: string;
  /** Alternativas que el tutor ofrece al alumno */
  options?: Slot[];
  /** Hora que elige el alumno */
  chosenSlot?: Slot;
  eventId?: string;
  createdAt: string;
  updatedAt: string;
}

export type Role = 'student' | 'tutor' | 'family' | 'coordination';

export type ViewAs =
  | { role: 'student'; studentId: string }
  | { role: 'tutor'; tutorId: string }
  | { role: 'family'; studentId: string }
  | { role: 'coordination' };

export interface Notification {
  id: string;
  /** Destinatario: 'student:ID', 'tutor:ID', 'family:ID' o 'coordination' */
  to: string;
  key: string;
  params?: Record<string, string>;
  createdAt: string;
  read: boolean;
}

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  age: number;
  countryKey: string;
  flag: string;
  sport: Sport;
  route: 'school' | 'university';
  schoolKey: string;
  residence: boolean;
  tutorId: string;
  familyName: string;
}

export interface Tutor {
  id: string;
  name: string;
}

export interface Professional {
  id: string;
  name: string;
  service: ServiceKind | 'mentor';
  subjects?: Subject[];
  locationId: string;
  /** Disponibilidad semanal: día (0-6) → franjas 'HH:mm-HH:mm' */
  availability: Record<number, string[]>;
}

/** Permiso de salida: lo pide el alumno y tienen que aceptarlo la familia y el tutor */
export type Decision = 'pending' | 'approved' | 'rejected';
export interface Permission {
  id: string;
  studentId: string;
  type: 'outing' | 'weekend' | 'late' | 'other';
  /** A dónde va o qué es */
  place: string;
  start: string;
  end: string;
  notes?: string;
  family: Decision;
  tutor: Decision;
  familyNote?: string;
  tutorNote?: string;
  /** Evento que se crea en el calendario cuando lo aceptan los dos */
  eventId?: string;
  createdAt: string;
  updatedAt: string;
}

/** Mensajes: grupo (alumno, familia y tutor) o privado alumno–tutor */
export type ChatChannel = 'group' | 'tutor';
export interface ChatMessage {
  id: string;
  studentId: string;
  channel: ChatChannel;
  from: 'student' | 'family' | 'tutor';
  text: string;
  createdAt: string;
}

/** Bienestar diario del alumno (1 = mal, 5 = muy bien; en dolor, 1 = nada, 5 = mucho) */
export interface Wellbeing {
  id: string;
  studentId: string;
  date: string; // yyyy-MM-dd
  sleep: number;
  energy: number;
  mood: number;
  pain: number;
  note?: string;
}

export type DocCategory = 'admin' | 'academic' | 'medical' | 'sport' | 'other';
/** Documento de la carpeta del alumno. El contenido de los subidos se guarda en el navegador (IndexedDB). */
export interface StudentDoc {
  id: string;
  studentId: string;
  name: string;
  category: DocCategory;
  size: number;
  mime: string;
  uploadedBy: 'student' | 'family' | 'tutor' | 'coordination';
  uploadedAt: string;
  /** Documento de ejemplo: su contenido se genera al descargarlo */
  sample?: boolean;
}

export interface Payment {
  id: string;
  studentId: string;
  /** Clave de traducción del concepto */
  conceptKey: string;
  amount: number;
  due: string; // yyyy-MM-dd
  paidAt?: string;
}

/** Respuesta anónima a la encuesta trimestral: no guarda quién responde */
export interface SurveyResponse {
  id: string;
  audience: 'student' | 'family';
  term: string;
  answers: Record<string, number>;
  comment?: string;
  createdAt: string;
}

/** Choque entre un examen y una competición del mismo alumno, y su seguimiento */
export interface ClashState {
  /** examId@matchId@studentId@fecha */
  key: string;
  status: 'asked' | 'resolved';
  updatedAt: string;
}
