import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Copy, KeyRound, Plus, RefreshCw, RotateCcw, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Profile } from '../lib/auth';
import { COUNTRY_FLAGS, SCHOOL_KEYS, SPORTS, STUDENTS, TUTORS, fullName, studentById, tutorById } from '../data/catalog';
import { useStore, useToasts } from '../store/useStore';
import type { Sport, Student } from '../types';
import { Avatar } from '../components/common';
import { Button, Card, EmptyState, Field, PillNav, SectionTitle, inputClass } from '../components/ui';
import { Dialog } from '../components/Dialog';
import { emailToUsername } from './Auth';

type Role = 'student' | 'family' | 'tutor' | 'coordination';

const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');

/** Contraseña fácil de leer y dictar: Kamo-Teli-58 */
function newPassword() {
  const c = 'bcdfghjklmnprstvz', v = 'aeiou';
  const r = (s: string) => s[Math.floor(Math.random() * s.length)];
  const syl = () => r(c) + r(v) + r(c) + r(v);
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
  return `${cap(syl())}-${cap(syl())}-${10 + Math.floor(Math.random() * 90)}`;
}

function personName(t: TFunction, role: Role, person: string | null) {
  if (role === 'coordination') return t('roles.coordinationName');
  if (!person) return '—';
  if (role === 'tutor') return tutorById(person)?.name ?? person;
  const s = studentById(person);
  if (!s) return person;
  return role === 'family' ? t('roles.familyOf', { name: fullName(s) }) : fullName(s);
}

function suggestUsername(role: Role, person: string | null) {
  if (role === 'coordination') return 'coordinacion';
  if (!person) return '';
  if (role === 'tutor') return slug(tutorById(person)?.name ?? person);
  const s = studentById(person);
  if (!s) return person;
  return role === 'family' ? `familia.${slug(s.lastName)}` : slug(`${s.firstName} ${s.lastName}`);
}

/** Mensaje listo para enviar con los datos de acceso */
function CredentialsCard({ name, username, password, onClose }: { name: string; username: string; password: string; onClose: () => void }) {
  const { t } = useTranslation();
  const toast = useToasts((s) => s.push);
  const url = window.location.href.split('#')[0].split('?')[0];
  const message = t('admin.message', { name: name.split(' ')[0], url, username, password });
  return (
    <Dialog
      open
      onClose={onClose}
      title={t('admin.credentialsTitle')}
      subtitle={t('admin.credentialsSub')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('app.close')}</Button>
          <Button
            icon={Copy}
            onClick={async () => {
              try { await navigator.clipboard.writeText(message); toast(t('admin.copied')); } catch { /* sin permiso */ }
            }}
          >
            {t('admin.copyMessage')}
          </Button>
        </>
      }
    >
      <dl className="mb-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-panel bg-marfil-200 px-4 py-3">
        <dt className="font-titular text-[14px] font-bold text-grafito-500">{t('auth.user')}</dt>
        <dd className="font-mono text-[15px] font-bold text-grafito-900">{username}</dd>
        <dt className="font-titular text-[14px] font-bold text-grafito-500">{t('auth.password')}</dt>
        <dd className="font-mono text-[15px] font-bold text-grafito-900">{password}</dd>
      </dl>
      <textarea readOnly rows={7} className={`${inputClass} text-[14px]`} value={message} aria-label={t('admin.copyMessage')} />
      <p className="mt-2 text-micro text-grafito-500">{t('admin.passwordOnce')}</p>
    </Dialog>
  );
}

/** Crear un acceso (usuario y contraseña) para una persona */
function NewAccountDialog({ onClose, onCreated, preset }: { onClose: () => void; onCreated: (c: { name: string; username: string; password: string }) => void; preset?: { role: Role; person: string } }) {
  const { t } = useTranslation();
  const [role, setRole] = useState<Role>(preset?.role ?? 'student');
  const [person, setPerson] = useState<string>(preset?.person ?? STUDENTS[0]?.id ?? '');
  const [username, setUsername] = useState(suggestUsername(preset?.role ?? 'student', preset?.person ?? STUDENTS[0]?.id ?? null));
  const [touched, setTouched] = useState(false);
  const [password, setPassword] = useState(newPassword());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const options = role === 'tutor' ? TUTORS.map((x) => ({ id: x.id, label: x.name })) : STUDENTS.map((s) => ({ id: s.id, label: role === 'family' ? t('roles.familyOf', { name: fullName(s) }) : fullName(s) }));

  const pick = (r: Role, p: string) => {
    setRole(r);
    setPerson(p);
    if (!touched) setUsername(suggestUsername(r, p));
  };

  const create = async () => {
    setBusy(true);
    setError(null);
    const name = personName(t, role, role === 'coordination' ? null : person);
    const { error: err } = await supabase!.rpc('admin_create_account', { p_username: username.trim().toLowerCase(), p_password: password, p_full_name: name, p_role: role, p_person: role === 'coordination' ? '' : person });
    setBusy(false);
    if (err) {
      const m = err.message;
      setError(m.includes('username_taken') ? t('admin.errTaken') : m.includes('bad_username') ? t('admin.errUsername') : m.includes('short_password') ? t('auth.err.short') : t('admin.error'));
      return;
    }
    onCreated({ name, username: username.trim().toLowerCase(), password });
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('admin.newAccount')}
      subtitle={t('admin.newAccountSub')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('app.cancel')}</Button>
          <Button icon={UserPlus} disabled={busy || !username.trim() || password.length < 8 || (role !== 'coordination' && !person)} onClick={() => void create()}>{t('admin.create')}</Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('admin.role')} htmlFor="na-role">
            <select id="na-role" className={inputClass} value={role} onChange={(e) => { const r = e.target.value as Role; pick(r, r === 'tutor' ? TUTORS[0]?.id ?? '' : STUDENTS[0]?.id ?? ''); }}>
              {(['student', 'family', 'tutor', 'coordination'] as const).map((r) => <option key={r} value={r}>{t(`roles.${r}`)}</option>)}
            </select>
          </Field>
          <Field label={t('admin.person')} htmlFor="na-person">
            <select id="na-person" className={inputClass} value={role === 'coordination' ? '' : person} disabled={role === 'coordination'} onChange={(e) => pick(role, e.target.value)}>
              {role === 'coordination' ? <option value="">{t('roles.coordinationName')}</option> : options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </Field>
        </div>
        <Field label={t('auth.user')} htmlFor="na-user" hint={t('admin.usernameHint')}>
          <input id="na-user" className={`${inputClass} font-mono`} value={username} onChange={(e) => { setTouched(true); setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, '')); }} />
        </Field>
        <Field label={t('auth.password')} htmlFor="na-pass">
          <div className="flex gap-2">
            <input id="na-pass" className={`${inputClass} font-mono`} value={password} onChange={(e) => setPassword(e.target.value)} />
            <Button variant="outline" className="!border" icon={RefreshCw} onClick={() => setPassword(newPassword())} aria-label={t('admin.regenerate')}>{''}</Button>
          </div>
        </Field>
        {error && <p role="alert" className="rounded-panel bg-status-rejected-bg px-4 py-3 text-[14.5px] font-semibold text-status-rejected-fg">{error}</p>}
      </div>
    </Dialog>
  );
}

/** Alta de un alumno nuevo (con la opción de copiar el horario de otro) */
function NewStudentDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (s: Student) => void }) {
  const { t } = useTranslation();
  const addStudent = useStore((s) => s.addStudent);
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [age, setAge] = useState(16);
  const [country, setCountry] = useState('es');
  const [sport, setSport] = useState<Sport>('tennis');
  const [route, setRoute] = useState<'school' | 'university'>('school');
  const [school, setSchool] = useState<string>('spanishSchool');
  const [residence, setResidence] = useState(true);
  const [tutor, setTutor] = useState(TUTORS[0]?.id ?? '');
  const [copyFrom, setCopyFrom] = useState<string>(STUDENTS.find((s) => s.sport === 'tennis')?.id ?? '');
  const sameSport = STUDENTS.filter((s) => s.sport === sport);

  const save = () => {
    const st: Student = {
      id: `${slug(`${first} ${last}`)}-${Math.random().toString(36).slice(2, 6)}`,
      firstName: first.trim(), lastName: last.trim(), age, countryKey: country, flag: COUNTRY_FLAGS[country] ?? '🌍',
      sport, route, schoolKey: route === 'university' ? 'university' : school, residence, tutorId: tutor, familyName: last.trim(),
    };
    addStudent(st, copyFrom || undefined);
    onCreated(st);
  };

  return (
    <Dialog
      open
      size="lg"
      onClose={onClose}
      title={t('admin.newStudent')}
      subtitle={t('admin.newStudentSub')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('app.cancel')}</Button>
          <Button icon={Plus} disabled={!first.trim() || !last.trim() || !tutor} onClick={save}>{t('admin.addStudent')}</Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('admin.firstName')} htmlFor="ns-first"><input id="ns-first" data-autofocus className={inputClass} value={first} onChange={(e) => setFirst(e.target.value)} /></Field>
        <Field label={t('admin.lastName')} htmlFor="ns-last"><input id="ns-last" className={inputClass} value={last} onChange={(e) => setLast(e.target.value)} /></Field>
        <Field label={t('admin.age')} htmlFor="ns-age"><input id="ns-age" type="number" min={12} max={30} className={inputClass} value={age} onChange={(e) => setAge(Number(e.target.value))} /></Field>
        <Field label={t('admin.country')} htmlFor="ns-country">
          <select id="ns-country" className={inputClass} value={country} onChange={(e) => setCountry(e.target.value)}>
            {Object.keys(COUNTRY_FLAGS).map((c) => <option key={c} value={c}>{COUNTRY_FLAGS[c]} {t(`countries.${c}`)}</option>)}
          </select>
        </Field>
        <Field label={t('admin.sport')} htmlFor="ns-sport">
          <select id="ns-sport" className={inputClass} value={sport} onChange={(e) => { const sp = e.target.value as Sport; setSport(sp); setCopyFrom(STUDENTS.find((s) => s.sport === sp)?.id ?? ''); }}>
            {SPORTS.map((sp) => <option key={sp} value={sp}>{t(`sports.${sp}`)}</option>)}
          </select>
        </Field>
        <Field label={t('admin.tutor')} htmlFor="ns-tutor">
          <select id="ns-tutor" className={inputClass} value={tutor} onChange={(e) => setTutor(e.target.value)}>
            {TUTORS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>
        <Field label={t('admin.studies')} htmlFor="ns-route">
          <select id="ns-route" className={inputClass} value={route === 'university' ? 'university' : school} onChange={(e) => { const v = e.target.value; setRoute(v === 'university' ? 'university' : 'school'); setSchool(v); }}>
            {SCHOOL_KEYS.map((k) => <option key={k} value={k}>{t(`schools.${k}`)}</option>)}
          </select>
        </Field>
        <label className="flex items-center gap-3 self-end rounded-boton border border-linea bg-blanco px-3 py-2.5">
          <input type="checkbox" checked={residence} onChange={(e) => setResidence(e.target.checked)} className="size-4 accent-coral-600" />
          <span className="font-titular text-[14px] font-bold text-grafito-900">{t('tutor.residenceYes')}</span>
        </label>
        <div className="sm:col-span-2">
          <Field label={t('admin.copySchedule')} htmlFor="ns-copy" hint={t('admin.copyScheduleHint')}>
            <select id="ns-copy" className={inputClass} value={copyFrom} onChange={(e) => setCopyFrom(e.target.value)}>
              <option value="">{t('admin.copyNone')}</option>
              {sameSport.map((s) => <option key={s.id} value={s.id}>{fullName(s)}</option>)}
              {STUDENTS.filter((s) => s.sport !== sport).map((s) => <option key={s.id} value={s.id}>{fullName(s)} · {t(`sports.${s.sport}`)}</option>)}
            </select>
          </Field>
        </div>
      </div>
    </Dialog>
  );
}

export function AdminPanel() {
  const { t } = useTranslation();
  const resetDemo = useStore((s) => s.resetDemo);
  const addTutor = useStore((s) => s.addTutor);
  const students = useStore((s) => s.students);
  const tutors = useStore((s) => s.tutors);
  const toast = useToasts((s) => s.push);
  const [tab, setTab] = useState<'people' | 'accounts' | 'data'>('people');
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  const [newAccount, setNewAccount] = useState<{ role: Role; person: string } | null | 'blank'>(null);
  const [creds, setCreds] = useState<{ name: string; username: string; password: string } | null>(null);
  const [newStudent, setNewStudent] = useState(false);
  const [newTutor, setNewTutor] = useState('');
  const [tutorOpen, setTutorOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Profile | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const load = async () => {
    const { data } = await supabase!.from('profiles').select('*').order('created_at', { ascending: false });
    setProfiles((data as Profile[]) ?? []);
  };
  useEffect(() => {
    void load();
    const ch = supabase!.channel('admin-profiles').on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => void load()).subscribe();
    return () => void supabase!.removeChannel(ch);
  }, []);

  const accounts = (profiles ?? []).filter((p) => p.status === 'approved');
  const hasAccount = useMemo(() => {
    const set = new Set(accounts.map((p) => `${p.role}:${p.person_id ?? ''}`));
    return (role: Role, person: string) => set.has(`${role}:${person}`);
  }, [accounts]);

  const resetPassword = async (p: Profile) => {
    const pass = newPassword();
    const { error } = await supabase!.rpc('admin_set_password', { p_user: p.id, p_password: pass });
    if (error) return toast(t('admin.error'));
    setCreds({ name: p.full_name, username: emailToUsername(p.email), password: pass });
  };

  const accessButton = (role: Role, person: string) =>
    hasAccount(role, person) ? (
      <span className="rounded-pastilla bg-status-approved-bg px-2.5 py-1 font-titular text-micro font-bold text-status-approved-fg">{t('admin.hasAccess')}</span>
    ) : (
      <button type="button" onClick={() => setNewAccount({ role, person })} className="inline-flex items-center gap-1 rounded-pastilla border border-linea px-2.5 py-1 font-titular text-micro font-bold text-grafito-900 hover:border-grafito-500">
        <KeyRound aria-hidden className="size-3.5" />{t('admin.giveAccess')}
      </button>
    );

  return (
    <div className="mx-auto flex max-w-contenedor flex-col gap-8 px-4 py-8 sm:px-6 lg:px-10">
      <div>
        <h1 className="flex items-center gap-2 font-titular text-display-s font-extrabold tracking-titular text-grafito-900"><ShieldCheck aria-hidden className="size-7 text-coral-600" />{t('admin.title')}</h1>
        <p className="mt-1 text-grafito-500">{t('admin.sub')}</p>
      </div>
      <ol className="grid gap-3 md:grid-cols-3">
        {(['step1', 'step2', 'step3'] as const).map((k, i) => (
          <li key={k} className="flex gap-3 rounded-panel border border-linea bg-blanco p-4">
            <span className="font-titular text-display-s font-extrabold leading-none text-coral-600">{i + 1}</span>
            <span className="text-[14px] text-grafito-900">{t(`admin.${k}`)}</span>
          </li>
        ))}
      </ol>
      <PillNav label={t('admin.title')} value={tab} onChange={setTab} items={[{ value: 'people', label: t('admin.tabPeople') }, { value: 'accounts', label: t('admin.tabAccounts', { count: accounts.length }) }, { value: 'data', label: t('admin.tabData') }]} />

      {tab === 'people' && (
        <div className="grid gap-8 lg:grid-cols-12">
          <section className="lg:col-span-8">
            <SectionTitle title={t('admin.students', { count: students.length })} action={<Button icon={Plus} onClick={() => setNewStudent(true)}>{t('admin.newStudent')}</Button>} />
            <ul className="divide-y divide-linea overflow-hidden rounded-panel border border-linea bg-blanco">
              {students.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <Avatar student={s} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="font-titular text-[14.5px] font-bold text-grafito-900">{fullName(s)}</p>
                    <p className="text-micro text-grafito-500">{t(`sports.${s.sport}`)} · {t(`schools.${s.schoolKey}`)} · {tutorById(s.tutorId)?.name}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-micro text-grafito-500">{t('roles.student')}:</span>{accessButton('student', s.id)}
                    <span className="ml-2 text-micro text-grafito-500">{t('roles.family')}:</span>{accessButton('family', s.id)}
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-micro text-grafito-500">{t('admin.scheduleHint')}</p>
          </section>
          <section className="lg:col-span-4">
            <SectionTitle title={t('admin.tutors', { count: tutors.length })} action={<Button size="sm" variant="outline" className="!border" icon={Plus} onClick={() => setTutorOpen(true)}>{t('admin.newTutor')}</Button>} />
            <ul className="divide-y divide-linea overflow-hidden rounded-panel border border-linea bg-blanco">
              {tutors.map((x) => (
                <li key={x.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="min-w-0 flex-1 font-titular text-[14.5px] font-bold text-grafito-900">{x.name}</span>
                  {accessButton('tutor', x.id)}
                </li>
              ))}
              <li className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1 font-titular text-[14.5px] font-bold text-grafito-900">{t('roles.coordinationName')}</span>
                <button type="button" onClick={() => setNewAccount({ role: 'coordination', person: '' })} className="inline-flex items-center gap-1 rounded-pastilla border border-linea px-2.5 py-1 font-titular text-micro font-bold text-grafito-900 hover:border-grafito-500">
                  <KeyRound aria-hidden className="size-3.5" />{t('admin.giveAccess')}
                </button>
              </li>
            </ul>
          </section>
        </div>
      )}

      {tab === 'accounts' && (
        <section>
          <SectionTitle title={t('admin.accountsTitle')} sub={t('admin.accountsSub')} action={<Button icon={UserPlus} onClick={() => setNewAccount('blank')}>{t('admin.newAccount')}</Button>} />
          {profiles === null ? (
            <p className="text-grafito-500">{t('app.loading')}</p>
          ) : accounts.length === 0 ? (
            <div className="rounded-panel border border-dashed border-trazo"><EmptyState icon={KeyRound} title={t('admin.noAccounts')} /></div>
          ) : (
            <ul className="divide-y divide-linea overflow-hidden rounded-panel border border-linea bg-blanco">
              {accounts.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-titular text-[14.5px] font-bold text-grafito-900">{p.role ? personName(t, p.role, p.person_id) : p.full_name}</p>
                    <p className="font-mono text-[13px] text-grafito-500">{emailToUsername(p.email)}{p.role ? ` · ${t(`roles.${p.role}`)}` : ''}</p>
                  </div>
                  <Button size="sm" variant="outline" className="!border" icon={KeyRound} onClick={() => void resetPassword(p)}>{t('admin.newPassword')}</Button>
                  <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setConfirmDelete(p)}>{t('admin.removeAccess')}</Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === 'data' && (
        <Card className="bg-blanco p-5">
          <h2 className="font-titular text-titular-s font-extrabold text-grafito-900">{t('admin.resetTitle')}</h2>
          <p className="mt-1 text-[14.5px] text-grafito">{t('admin.resetBody')}</p>
          <Button className="mt-4" variant="outline" icon={RotateCcw} onClick={() => setConfirmReset(true)}>{t('admin.resetData')}</Button>
          <p className="mt-6 rounded-panel bg-marfil-200 px-4 py-3 text-[14px] text-grafito-900">{t('admin.securityNote')}</p>
        </Card>
      )}

      {newStudent && (
        <NewStudentDialog
          onClose={() => setNewStudent(false)}
          onCreated={(s) => { setNewStudent(false); toast(t('admin.studentAdded', { name: fullName(s) })); }}
        />
      )}
      {tutorOpen && (
        <Dialog
          open
          size="sm"
          onClose={() => setTutorOpen(false)}
          title={t('admin.newTutor')}
          footer={
            <>
              <Button variant="ghost" onClick={() => setTutorOpen(false)}>{t('app.cancel')}</Button>
              <Button icon={Plus} disabled={!newTutor.trim()} onClick={() => { addTutor({ id: `${slug(newTutor)}-${Math.random().toString(36).slice(2, 6)}`, name: newTutor.trim() }); toast(t('admin.tutorAdded', { name: newTutor.trim() })); setNewTutor(''); setTutorOpen(false); }}>{t('admin.addTutor')}</Button>
            </>
          }
        >
          <Field label={t('auth.name')} htmlFor="nt-name"><input id="nt-name" data-autofocus className={inputClass} value={newTutor} onChange={(e) => setNewTutor(e.target.value)} /></Field>
        </Dialog>
      )}
      {newAccount && (
        <NewAccountDialog
          preset={newAccount === 'blank' ? undefined : newAccount}
          onClose={() => setNewAccount(null)}
          onCreated={(c) => { setNewAccount(null); setCreds(c); void load(); }}
        />
      )}
      {creds && <CredentialsCard {...creds} onClose={() => setCreds(null)} />}
      {confirmDelete && (
        <Dialog
          open
          size="sm"
          onClose={() => setConfirmDelete(null)}
          title={t('admin.removeTitle', { user: emailToUsername(confirmDelete.email) })}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirmDelete(null)}>{t('app.cancel')}</Button>
              <Button
                icon={Trash2}
                onClick={async () => {
                  const { error } = await supabase!.rpc('admin_delete_account', { p_user: confirmDelete.id });
                  toast(error ? t('admin.error') : t('admin.removed'));
                  setConfirmDelete(null);
                  void load();
                }}
              >
                {t('admin.removeAccess')}
              </Button>
            </>
          }
        >
          <p className="text-grafito">{t('admin.removeBody')}</p>
        </Dialog>
      )}
      {confirmReset && (
        <Dialog
          open
          size="sm"
          onClose={() => setConfirmReset(false)}
          title={t('admin.resetTitle')}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirmReset(false)}>{t('app.cancel')}</Button>
              <Button icon={RotateCcw} onClick={() => { resetDemo(); setConfirmReset(false); toast(t('admin.resetDone')); }}>{t('admin.resetData')}</Button>
            </>
          }
        >
          <p className="text-grafito">{t('admin.resetBody')}</p>
        </Dialog>
      )}
    </div>
  );
}
