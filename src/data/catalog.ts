import type { Area, EventKind, Professional, ServiceKind, Sport, Student, Subject, Tutor } from '../types';

/**
 * Catálogo de la demo. Todos los nombres son inventados.
 * Los textos visibles (países, centros, lugares) están en los archivos de traducción.
 */

/** Tutores de los datos de ejemplo. Los de la app viven en los datos (se pueden dar de alta desde Administración). */
export const SEED_TUTORS: Tutor[] = [
  { id: 'laura', name: 'Laura Méndez' },
  { id: 'marc', name: 'Marc Vidal' },
];

/** Alumnos de los datos de ejemplo */
export const SEED_STUDENTS: Student[] = [
  { id: 'lucia', firstName: 'Lucía', lastName: 'Fernández', age: 16, countryKey: 'es', flag: '🇪🇸', sport: 'tennis', route: 'school', schoolKey: 'britishSchool', residence: true, tutorId: 'laura', familyName: 'Fernández Ruiz' },
  { id: 'noah', firstName: 'Noah', lastName: 'Becker', age: 17, countryKey: 'de', flag: '🇩🇪', sport: 'tennis', route: 'school', schoolKey: 'britishSchool', residence: true, tutorId: 'laura', familyName: 'Becker' },
  { id: 'sofia', firstName: 'Sofia', lastName: 'Martini', age: 19, countryKey: 'it', flag: '🇮🇹', sport: 'padel', route: 'university', schoolKey: 'university', residence: true, tutorId: 'laura', familyName: 'Martini' },
  { id: 'ethan', firstName: 'Ethan', lastName: 'Walker', age: 15, countryKey: 'us', flag: '🇺🇸', sport: 'golf', route: 'school', schoolKey: 'americanSchool', residence: true, tutorId: 'laura', familyName: 'Walker' },
  { id: 'mateo', firstName: 'Mateo', lastName: 'Álvarez', age: 18, countryKey: 'ar', flag: '🇦🇷', sport: 'football', route: 'school', schoolKey: 'spanishSchool', residence: false, tutorId: 'laura', familyName: 'Álvarez' },
  { id: 'amara', firstName: 'Amara', lastName: 'Okafor', age: 20, countryKey: 'gb', flag: '🇬🇧', sport: 'basketball', route: 'university', schoolKey: 'university', residence: true, tutorId: 'laura', familyName: 'Okafor' },
  { id: 'yuki', firstName: 'Yuki', lastName: 'Tanaka', age: 22, countryKey: 'jp', flag: '🇯🇵', sport: 'golf', route: 'university', schoolKey: 'university', residence: true, tutorId: 'marc', familyName: 'Tanaka' },
  { id: 'lars', firstName: 'Lars', lastName: 'Nilsson', age: 14, countryKey: 'se', flag: '🇸🇪', sport: 'football', route: 'school', schoolKey: 'internationalSchool', residence: true, tutorId: 'marc', familyName: 'Nilsson' },
];

const weekdays = (ranges: string[], days = [1, 2, 3, 4, 5]) => Object.fromEntries(days.map((d) => [d, ranges]));

const STATIC_PROFESSIONALS: Professional[] = [
  { id: 'elena', name: 'Elena Ortiz', service: 'psychology', locationId: 'wellbeing', availability: weekdays(['10:00-14:00', '16:00-20:30']) },
  { id: 'javier', name: 'Javier Prieto', service: 'nutrition', locationId: 'wellbeing', availability: weekdays(['09:00-14:00', '16:00-20:00'], [2, 3, 4, 5]) },
  { id: 'carla', name: 'Carla Romero', service: 'physio', locationId: 'physioRoom', availability: { ...weekdays(['09:00-14:00', '16:30-21:00']), 6: ['10:00-13:00'] } },
  { id: 'andres', name: 'Andrés Gil', service: 'reinforcement', subjects: ['math', 'physics', 'chemistry'], locationId: 'studyRoom', availability: weekdays(['16:00-21:30']) },
  { id: 'sarah', name: 'Sarah Collins', service: 'reinforcement', subjects: ['english', 'spanish'], locationId: 'studyRoom', availability: weekdays(['12:00-14:00', '15:00-21:30']) },
  // Los tutores hacen las tutorías académicas
  { id: 'ruben', name: 'Rubén Castillo', service: 'mentor', locationId: 'residence', availability: {} },
];

/** Los tutores también dan las tutorías académicas */
const tutorAsProfessional = (t: Tutor): Professional => ({
  id: t.id, name: t.name, service: 'academicTutoring', locationId: 'essOffice', availability: weekdays(['09:00-14:00', '16:00-20:30']),
});

/**
 * Listas vivas de personas. Se actualizan en el sitio con setPeople() cuando cambian los datos
 * (por ejemplo, al dar de alta un alumno), así el resto del código las sigue usando igual.
 */
export const STUDENTS: Student[] = [...SEED_STUDENTS];
export const TUTORS: Tutor[] = [...SEED_TUTORS];
export const PROFESSIONALS: Professional[] = [...STATIC_PROFESSIONALS, ...SEED_TUTORS.map(tutorAsProfessional)];

export function setPeople(students: Student[], tutors: Tutor[]) {
  STUDENTS.splice(0, STUDENTS.length, ...students);
  TUTORS.splice(0, TUTORS.length, ...tutors);
  PROFESSIONALS.splice(0, PROFESSIONALS.length, ...STATIC_PROFESSIONALS, ...tutors.map(tutorAsProfessional));
}

export const COUNTRY_FLAGS: Record<string, string> = { es: '🇪🇸', de: '🇩🇪', it: '🇮🇹', us: '🇺🇸', ar: '🇦🇷', gb: '🇬🇧', jp: '🇯🇵', se: '🇸🇪', other: '🌍' };
export const SCHOOL_KEYS = ['britishSchool', 'americanSchool', 'spanishSchool', 'internationalSchool', 'university'] as const;

export const SERVICES: ServiceKind[] = ['psychology', 'nutrition', 'physio', 'reinforcement', 'academicTutoring'];
export const SUBJECTS: Subject[] = ['math', 'english', 'physics', 'chemistry', 'spanish'];

export const SERVICE_AREA: Record<ServiceKind, Area> = {
  psychology: 'sport',
  nutrition: 'sport',
  physio: 'sport',
  reinforcement: 'education',
  academicTutoring: 'education',
};

/** Duración de cada cita en minutos */
export const SERVICE_DURATION: Record<ServiceKind, number> = {
  psychology: 60,
  nutrition: 45,
  physio: 45,
  reinforcement: 60,
  academicTutoring: 30,
};

export const KIND_AREA: Record<EventKind, Area> = {
  training: 'sport', physical: 'sport', match: 'sport', physio: 'sport', psychology: 'sport', nutrition: 'sport',
  class: 'education', exam: 'education', reinforcement: 'education', academicTutoring: 'education',
  meal: 'residence', study: 'residence', curfew: 'residence', activity: 'residence', outing: 'residence', mentor: 'residence',
};

export const KINDS_BY_AREA: Record<Area, EventKind[]> = {
  sport: ['training', 'physical', 'match', 'physio', 'psychology', 'nutrition'],
  education: ['class', 'exam', 'reinforcement', 'academicTutoring'],
  residence: ['meal', 'study', 'curfew', 'activity', 'outing', 'mentor'],
};

export const SERVICE_KINDS: EventKind[] = ['psychology', 'nutrition', 'physio', 'reinforcement', 'academicTutoring'];

export const LOCATIONS = [
  'tennisCentre', 'padelClub', 'golfCourse', 'footballGround', 'basketballCourt', 'gym',
  'wellbeing', 'physioRoom', 'studyRoom', 'essOffice', 'residence', 'school', 'university', 'stadium', 'city',
] as const;

export const SPORTS: Sport[] = ['tennis', 'padel', 'golf', 'football', 'basketball'];

export const SPORT_IMAGE: Record<Sport, string> = {
  tennis: 'img/tennis.jpg',
  padel: 'img/padel.jpg',
  golf: 'img/golf.jpg',
  football: 'img/football.jpg',
  basketball: 'img/basketball.jpg',
};

export const studentById = (id: string) => STUDENTS.find((s) => s.id === id)!;
export const tutorById = (id: string) => TUTORS.find((t) => t.id === id)!;
export const professionalById = (id?: string) => PROFESSIONALS.find((p) => p.id === id);
export const fullName = (s: Student) => `${s.firstName} ${s.lastName}`;

export function professionalFor(service: ServiceKind, student: Student, subject?: Subject): Professional {
  if (service === 'academicTutoring') return professionalById(student.tutorId)!;
  if (service === 'reinforcement') {
    return PROFESSIONALS.find((p) => p.service === 'reinforcement' && subject && p.subjects?.includes(subject))!;
  }
  return PROFESSIONALS.find((p) => p.service === service)!;
}
