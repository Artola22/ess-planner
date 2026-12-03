import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { ViewAs } from '../types';

/** Fila de la tabla profiles (una por cuenta registrada) */
export interface Profile {
  id: string;
  email: string;
  full_name: string;
  requested_role: 'student' | 'family' | 'tutor';
  note: string | null;
  status: 'pending' | 'approved' | 'rejected';
  role: 'student' | 'family' | 'tutor' | 'coordination' | null;
  person_id: string | null;
  created_at: string;
  decided_at: string | null;
}

type AuthStatus = 'loading' | 'signedOut' | 'recovery' | 'pending' | 'rejected' | 'approved';

interface AuthState {
  status: AuthStatus;
  session: Session | null;
  profile: Profile | null;
  isAdmin: boolean;
  init: () => void;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

/** Perfil de la app que corresponde a una cuenta aprobada */
export function viewAsFromProfile(p: Profile | null): ViewAs | null {
  if (!p || p.status !== 'approved' || !p.role) return null;
  if (p.role === 'coordination') return { role: 'coordination' };
  if (!p.person_id) return null;
  if (p.role === 'tutor') return { role: 'tutor', tutorId: p.person_id };
  return { role: p.role, studentId: p.person_id };
}

let started = false;
let watching: string | null = null;

export const useAuth = create<AuthState>((set, get) => ({
  status: 'loading',
  session: null,
  profile: null,
  isAdmin: false,

  init: () => {
    if (started || !supabase) return;
    started = true;
    supabase.auth.getSession().then(({ data }) => {
      set({ session: data.session });
      void get().refresh();
    });
    supabase.auth.onAuthStateChange((event, session) => {
      set({ session });
      if (event === 'PASSWORD_RECOVERY') {
        set({ status: 'recovery' });
        return;
      }
      void get().refresh();
    });
  },

  refresh: async () => {
    if (!supabase) return;
    const session = get().session;
    if (!session) {
      set({ status: 'signedOut', profile: null, isAdmin: false });
      return;
    }
    if (get().status === 'recovery') return;
    const [{ data: profile }, { data: isAdmin }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle(),
      supabase.rpc('is_admin'),
    ]);
    const p = (profile as Profile | null) ?? null;
    const admin = !!isAdmin;
    set({ profile: p, isAdmin: admin, status: admin || p?.status === 'approved' ? 'approved' : p?.status === 'rejected' ? 'rejected' : 'pending' });

    // Si la aprueban (o la rechazan) mientras espera, se entera al momento
    if (watching === session.user.id) return;
    watching = session.user.id;
    supabase
      .channel(`profile-${session.user.id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${session.user.id}` }, () => void get().refresh())
      .subscribe();
  },

  signOut: async () => {
    if (!supabase) return;
    await supabase.removeAllChannels();
    watching = null;
    await supabase.auth.signOut();
    set({ status: 'signedOut', session: null, profile: null, isAdmin: false });
  },
}));

/** Dirección a la que vuelven los enlaces de los correos (confirmar cuenta, recuperar contraseña) */
export const returnUrl = () => window.location.href.split('#')[0].split('?')[0];
