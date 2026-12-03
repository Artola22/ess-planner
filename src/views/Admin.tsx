import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { parseISO } from 'date-fns';
import { Check, RotateCcw, ShieldCheck, UserCheck, UserX, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Profile } from '../lib/auth';
import { useFmt } from '../lib/format';
import { STUDENTS, TUTORS, fullName, studentById, tutorById } from '../data/catalog';
import { useStore, useToasts } from '../store/useStore';
import { Button, Card, EmptyState, SectionTitle, inputClass } from '../components/ui';
import { Dialog } from '../components/Dialog';

type Role = NonNullable<Profile['role']>;

function personLabel(t: (k: string, o?: Record<string, string>) => string, role: Role | null, person: string | null) {
  if (role === 'coordination') return t('roles.coordinationName');
  if (!person) return '—';
  if (role === 'tutor') return tutorById(person)?.name ?? person;
  const s = studentById(person);
  if (!s) return person;
  return role === 'family' ? t('roles.familyOf', { name: s.firstName }) : fullName(s);
}

/** Aprobar o cambiar una cuenta: perfil de la app y persona a la que corresponde */
function AssignRow({ p, onDone }: { p: Profile; onDone: () => void }) {
  const { t } = useTranslation();
  const toast = useToasts((s) => s.push);
  const [role, setRole] = useState<Role>(p.role ?? p.requested_role);
  const [person, setPerson] = useState<string>(p.person_id ?? (p.requested_role === 'tutor' ? TUTORS[0].id : STUDENTS[0].id));
  const needsPerson = role !== 'coordination';
  const options = role === 'tutor' ? TUTORS.map((x) => ({ id: x.id, label: x.name })) : STUDENTS.map((s) => ({ id: s.id, label: role === 'family' ? t('roles.familyOf', { name: fullName(s) }) : fullName(s) }));

  const save = async (status: 'approved' | 'rejected') => {
    const { error } = await supabase!
      .from('profiles')
      .update(status === 'approved' ? { status, role, person_id: needsPerson ? person : null, decided_at: new Date().toISOString() } : { status, decided_at: new Date().toISOString() })
      .eq('id', p.id);
    if (error) toast(t('admin.error'));
    else {
      toast(t(status === 'approved' ? 'admin.approved' : 'admin.rejected', { name: p.full_name || p.email }));
      onDone();
    }
  };

  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1.4fr_auto]">
      <label className="flex flex-col gap-1 text-micro font-semibold text-grafito-500">
        {t('admin.role')}
        <select
          className={inputClass}
          value={role}
          onChange={(e) => {
            const r = e.target.value as Role;
            setRole(r);
            setPerson(r === 'tutor' ? TUTORS[0].id : STUDENTS[0].id);
          }}
        >
          {(['student', 'family', 'tutor', 'coordination'] as const).map((r) => <option key={r} value={r}>{t(`roles.${r}`)}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-micro font-semibold text-grafito-500">
        {t('admin.person')}
        <select className={inputClass} value={needsPerson ? person : ''} disabled={!needsPerson} onChange={(e) => setPerson(e.target.value)}>
          {needsPerson ? options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>) : <option value="">{t('roles.coordinationName')}</option>}
        </select>
      </label>
      <div className="flex items-end gap-2">
        <Button size="sm" icon={Check} onClick={() => void save('approved')}>{p.status === 'approved' ? t('app.save') : t('admin.approve')}</Button>
        <Button size="sm" variant="ghost" icon={X} onClick={() => void save('rejected')}>{p.status === 'approved' ? t('admin.revoke') : t('admin.reject')}</Button>
      </div>
    </div>
  );
}

export function AdminPanel() {
  const { t } = useTranslation();
  const fmt = useFmt();
  const resetDemo = useStore((s) => s.resetDemo);
  const toast = useToasts((s) => s.push);
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const load = async () => {
    const { data } = await supabase!.from('profiles').select('*').order('created_at', { ascending: false });
    setProfiles((data as Profile[]) ?? []);
  };

  useEffect(() => {
    void load();
    // Nuevos registros y cambios, al momento
    const ch = supabase!.channel('admin-profiles').on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => void load()).subscribe();
    return () => void supabase!.removeChannel(ch);
  }, []);

  const pending = profiles?.filter((p) => p.status === 'pending') ?? [];
  const approved = profiles?.filter((p) => p.status === 'approved') ?? [];
  const rejected = profiles?.filter((p) => p.status === 'rejected') ?? [];

  const card = (p: Profile, showAssign: boolean) => (
    <Card as="article" className="bg-blanco p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-titular text-[16px] font-bold text-grafito-900">{p.full_name || '—'}</h3>
          <p className="truncate text-[14px] text-grafito">{p.email}</p>
          <p className="mt-1 text-micro text-grafito-500">
            {t('admin.asked', { role: t(`roles.${p.requested_role}`) })} · {fmt.ago(parseISO(p.created_at))}
          </p>
        </div>
        {p.status === 'approved' && (
          <span className="rounded-pastilla bg-status-approved-bg px-2.5 py-1 font-titular text-micro font-bold text-status-approved-fg">
            {t(`roles.${p.role}`)} · {personLabel(t, p.role, p.person_id)}
          </span>
        )}
      </div>
      {p.note && <p className="mt-2 text-[14.5px] text-grafito-900">“{p.note}”</p>}
      {showAssign ? (
        <AssignRow p={p} onDone={() => { setEditing(null); void load(); }} />
      ) : (
        <button type="button" onClick={() => setEditing(p.id)} className="mt-2 font-titular text-[13px] font-bold text-grafito-500 underline underline-offset-4 hover:text-grafito-900">{t('admin.edit')}</button>
      )}
    </Card>
  );

  return (
    <div className="mx-auto flex max-w-contenedor flex-col gap-10 px-4 py-8 sm:px-6 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-titular text-display-s font-extrabold tracking-titular text-grafito-900"><ShieldCheck aria-hidden className="size-7 text-coral-600" />{t('admin.title')}</h1>
          <p className="mt-1 text-grafito-500">{t('admin.sub')}</p>
        </div>
        <Button variant="outline" className="!border" icon={RotateCcw} onClick={() => setConfirmReset(true)}>{t('admin.resetData')}</Button>
      </div>

      <section>
        <SectionTitle title={t('admin.pending', { count: pending.length })} sub={t('admin.pendingSub')} />
        {profiles === null ? (
          <p className="text-grafito-500">{t('app.loading')}</p>
        ) : pending.length === 0 ? (
          <div className="rounded-panel border border-dashed border-trazo"><EmptyState icon={UserCheck} title={t('admin.noPending')} /></div>
        ) : (
          <ul className="flex flex-col gap-3">{pending.map((p) => <li key={p.id}>{card(p, true)}</li>)}</ul>
        )}
      </section>

      <section>
        <SectionTitle title={t('admin.approvedTitle', { count: approved.length })} />
        <ul className="grid gap-3 md:grid-cols-2">{approved.map((p) => <li key={p.id}>{card(p, editing === p.id)}</li>)}</ul>
      </section>

      {rejected.length > 0 && (
        <section>
          <SectionTitle title={t('admin.rejectedTitle', { count: rejected.length })} />
          <ul className="grid gap-3 md:grid-cols-2">
            {rejected.map((p) => (
              <li key={p.id}>
                <Card as="article" className="bg-blanco p-4">
                  <p className="flex items-center gap-2 font-titular font-bold text-grafito-900"><UserX aria-hidden className="size-4 text-coral-700" />{p.full_name || p.email}</p>
                  <p className="text-micro text-grafito-500">{p.email}</p>
                  {editing === p.id ? <AssignRow p={p} onDone={() => { setEditing(null); void load(); }} /> : (
                    <button type="button" onClick={() => setEditing(p.id)} className="mt-2 font-titular text-[13px] font-bold text-grafito-500 underline underline-offset-4 hover:text-grafito-900">{t('admin.reconsider')}</button>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="rounded-panel bg-marfil-200 px-4 py-3 text-[14px] text-grafito-900">{t('admin.securityNote')}</p>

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
