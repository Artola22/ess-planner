import type { Role, ViewAs } from '../types';
import { STUDENTS, TUTORS } from './catalog';

/**
 * Perfiles de la demo que se pueden elegir en la pantalla de entrada.
 * No hay cuentas ni contraseñas: es una demo y cada uno elige desde qué perfil verla.
 */
export interface Profile {
  key: string;
  role: Role;
  viewAs: ViewAs;
}

/** Perfiles disponibles (se calculan cada vez: puede haber personas nuevas) */
export const getProfiles = (): Profile[] => [
  ...STUDENTS.map((s) => ({ key: `student:${s.id}`, role: 'student' as const, viewAs: { role: 'student' as const, studentId: s.id } })),
  ...TUTORS.map((t) => ({ key: `tutor:${t.id}`, role: 'tutor' as const, viewAs: { role: 'tutor' as const, tutorId: t.id } })),
  ...STUDENTS.map((s) => ({ key: `family:${s.id}`, role: 'family' as const, viewAs: { role: 'family' as const, studentId: s.id } })),
  { key: 'coordination', role: 'coordination', viewAs: { role: 'coordination' } },
];

export const profileFor = (v: ViewAs) => getProfiles().find((p) => JSON.stringify(p.viewAs) === JSON.stringify(v));
