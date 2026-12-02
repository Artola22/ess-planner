import type { Role, ViewAs } from '../types';
import { PROFESSIONALS, STUDENTS, TUTORS } from './catalog';

/**
 * Perfiles de la demo que se pueden elegir en la pantalla de entrada.
 * No hay cuentas ni contraseñas: es una demo y cada uno elige desde qué perfil verla.
 */
export interface Profile {
  key: string;
  role: Role;
  viewAs: ViewAs;
}

export const PROFILES: Profile[] = [
  ...STUDENTS.map((s) => ({ key: `student:${s.id}`, role: 'student' as const, viewAs: { role: 'student' as const, studentId: s.id } })),
  ...TUTORS.map((t) => ({ key: `tutor:${t.id}`, role: 'tutor' as const, viewAs: { role: 'tutor' as const, tutorId: t.id } })),
  ...STUDENTS.map((s) => ({ key: `family:${s.id}`, role: 'family' as const, viewAs: { role: 'family' as const, studentId: s.id } })),
  ...PROFESSIONALS.filter((p) => p.service !== 'mentor' && p.service !== 'academicTutoring').map((p) => ({
    key: `professional:${p.id}`, role: 'professional' as const, viewAs: { role: 'professional' as const, professionalId: p.id },
  })),
  { key: 'coordination', role: 'coordination', viewAs: { role: 'coordination' } },
];

export const profileFor = (v: ViewAs) => PROFILES.find((p) => JSON.stringify(p.viewAs) === JSON.stringify(v));
