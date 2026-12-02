import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { ArrowRight, Building2, GraduationCap, Info, Stethoscope, Users, UserRound, type LucideIcon } from 'lucide-react';
import type { TFunction } from 'i18next';
import { useStore, useToasts } from '../store/useStore';
import { PROFILES, type Profile } from '../data/accounts';
import { STUDENTS, fullName, professionalById, studentById, tutorById } from '../data/catalog';
import type { Role } from '../types';
import { Rotulo } from '../components/ui';
import { Avatar } from '../components/common';
import { Logo, LangSwitch } from '../components/TopBar';

export function profileName(t: TFunction, p: Profile): string {
  const v = p.viewAs;
  if (v.role === 'student') return fullName(studentById(v.studentId));
  if (v.role === 'family') return t('roles.familyOf', { name: studentById(v.studentId).firstName });
  if (v.role === 'tutor') return tutorById(v.tutorId).name;
  if (v.role === 'professional') return professionalById(v.professionalId)!.name;
  return t('roles.coordinationName');
}

function profileDetail(t: TFunction, p: Profile): string {
  const v = p.viewAs;
  if (v.role === 'student' || v.role === 'family') {
    const s = studentById(v.studentId);
    return `${t(`sports.${s.sport}`)} · ${t(`schools.${s.schoolKey}`)}`;
  }
  if (v.role === 'tutor') return t('coord.tutorStudents', { count: STUDENTS.filter((s) => s.tutorId === v.tutorId).length });
  if (v.role === 'professional') {
    const p = professionalById(v.professionalId)!;
    return `${t(`services.${p.service}`)}${p.subjects ? ` · ${p.subjects.map((s) => t(`subjects.${s}`)).join(', ')}` : ''}`;
  }
  return t('welcome.roleDesc.coordination');
}

export function ProfileAvatar({ p, size = 'sm' }: { p: Profile; size?: 'sm' | 'md' }) {
  const v = p.viewAs;
  if (v.role === 'student' || v.role === 'family') return <Avatar student={studentById(v.studentId)} size={size} />;
  const name = v.role === 'tutor' ? tutorById(v.tutorId).name : v.role === 'professional' ? professionalById(v.professionalId)!.name : '';
  const initials = name ? name.split(' ').map((x) => x[0]).join('').slice(0, 2) : 'ESS';
  return (
    <span className={clsx('inline-grid shrink-0 place-items-center rounded-pastilla font-titular font-extrabold', v.role === 'tutor' ? 'bg-coral-600 text-marfil' : v.role === 'professional' ? 'bg-grafito text-marfil' : 'bg-amarillo text-grafito-900', size === 'sm' ? 'size-9 text-[12px]' : 'size-11 text-[14px]')}>
      {initials}
    </span>
  );
}

const ROLES: { role: Role; icon: LucideIcon }[] = [
  { role: 'student', icon: GraduationCap },
  { role: 'tutor', icon: UserRound },
  { role: 'family', icon: Users },
  { role: 'professional', icon: Stethoscope },
  { role: 'coordination', icon: Building2 },
];

/** Pantalla de entrada: se elige desde qué perfil ver la demo. Sin cuentas ni contraseñas. */
export function Login() {
  const { t } = useTranslation();
  const login = useStore((s) => s.login);
  const toast = useToasts((s) => s.push);
  const [role, setRole] = useState<Role>('student');

  const enter = (p: Profile) => {
    login(p.viewAs);
    toast(t('welcome.toast', { name: profileName(t, p) }));
  };

  const list = PROFILES.filter((p) => p.role === role);

  return (
    <div className="grid min-h-dvh bg-marfil lg:grid-cols-[1.05fr_1fr]">
      <section className="on-dark relative isolate flex min-h-[280px] flex-col justify-between overflow-hidden bg-grafito-900 px-5 pb-8 pt-[max(20px,env(safe-area-inset-top))] text-marfil sm:px-10 lg:min-h-dvh lg:px-14 lg:pb-14 lg:pt-10">
        <img src="img/tennis.jpg" alt="" aria-hidden className="absolute inset-0 -z-20 size-full object-cover" />
        <div aria-hidden className="hero-veil absolute inset-0 -z-10" />
        <div className="flex items-center justify-between gap-3">
          <Logo size="lg" />
          <div className="lg:hidden"><LangSwitch /></div>
        </div>
        <div className="mt-10 max-w-xl animate-rise">
          <Rotulo className="mb-3 text-amarillo">{t('welcome.rotulo')}</Rotulo>
          <h1 className="text-balance font-titular text-display-hero font-extrabold tracking-display text-marfil">
            {t('welcome.heroTitle')} <span className="text-amarillo">{t('welcome.heroAccent')}</span>
          </h1>
          <p className="mt-4 max-w-md text-destacado text-marfil/90">{t('welcome.heroSub')}</p>
        </div>
      </section>

      <section className="flex flex-col px-5 py-8 sm:px-10 lg:px-14 lg:py-10">
        <div className="hidden justify-end lg:flex">
          <div className="on-dark rounded-pastilla bg-grafito-900 p-0.5"><LangSwitch /></div>
        </div>
        <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 lg:py-10">
          <div>
            <h2 className="font-titular text-display-s font-extrabold tracking-titular text-grafito-900">{t('welcome.title')}</h2>
            <p className="mt-1 text-grafito-500">{t('welcome.subtitle')}</p>
          </div>

          <div role="radiogroup" aria-label={t('welcome.title')} className="grid grid-cols-2 gap-3">
            {ROLES.map(({ role: r, icon: Icon }) => {
              const sel = role === r;
              return (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={sel}
                  onClick={() => setRole(r)}
                  className={clsx(
                    'flex flex-col items-start gap-2 rounded-panel border-2 p-4 text-left transition-colors',
                    sel ? 'border-coral-600 bg-area-sport-soft' : 'border-linea bg-blanco hover:border-grafito-500',
                  )}
                >
                  <span className={clsx('grid size-10 place-items-center rounded-boton', sel ? 'bg-coral-600 text-marfil' : 'bg-marfil-200 text-grafito-900')}>
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <span className="font-titular text-[16px] font-extrabold text-grafito-900">{t(`roles.${r}`)}</span>
                  <span className="text-[13px] leading-snug text-grafito">{t(`welcome.roleDesc.${r}`)}</span>
                </button>
              );
            })}
          </div>

          <section aria-labelledby="pick-person">
            <h3 id="pick-person" className="mb-2 font-titular text-rotulo font-bold uppercase tracking-rotulo text-grafito-500">{t('welcome.pickPerson')}</h3>
            <ul key={role} className="flex max-h-[296px] flex-col divide-y divide-linea overflow-y-auto rounded-panel border border-linea bg-blanco animate-fade">
              {list.map((p) => (
                <li key={p.key}>
                  <button type="button" onClick={() => enter(p)} aria-label={t('welcome.enterAs', { name: profileName(t, p) })} className="group flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-marfil-200">
                    <ProfileAvatar p={p} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-titular text-[14.5px] font-bold text-grafito-900">{profileName(t, p)}</span>
                      <span className="block truncate text-micro text-grafito-500">{profileDetail(t, p)}</span>
                    </span>
                    <ArrowRight aria-hidden className="size-4 shrink-0 text-grafito-500 transition-transform group-hover:translate-x-0.5 group-hover:text-coral-600" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </main>
        <p className="mx-auto mt-6 flex w-full max-w-md items-start gap-1.5 text-micro text-grafito-500">
          <Info aria-hidden className="mt-px size-3.5 shrink-0" />
          {t('welcome.demoNotice')}
        </p>
      </section>
    </div>
  );
}
