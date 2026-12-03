import { useState, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { CheckCircle2, Eye, EyeOff, Hourglass, LogIn, LogOut, XCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { Button, Field, Rotulo, inputClass } from '../components/ui';
import { Logo, LangSwitch } from '../components/TopBar';

/** Portada con foto a la izquierda (arriba en móvil) y contenido a la derecha, como la pantalla de entrada */
export function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="grid min-h-dvh bg-marfil lg:grid-cols-[1.05fr_1fr]">
      <section className="on-dark relative isolate flex min-h-[260px] flex-col justify-between overflow-hidden bg-grafito-900 px-5 pb-8 pt-[max(20px,env(safe-area-inset-top))] text-marfil sm:px-10 lg:min-h-dvh lg:px-14 lg:pb-14 lg:pt-10">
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
        <div className="hidden justify-end lg:flex"><div className="on-dark rounded-pastilla bg-grafito-900"><LangSwitch /></div></div>
        <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 lg:py-10">{children}</main>
        <p className="mx-auto mt-6 w-full max-w-md text-micro text-grafito-500">{t('auth.testNotice')}</p>
      </section>
    </div>
  );
}

function PasswordInput({ id, value, onChange, autoComplete }: { id: string; value: string; onChange: (v: string) => void; autoComplete: string }) {
  const { t } = useTranslation();
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} type={show ? 'text' : 'password'} autoComplete={autoComplete} className={`${inputClass} pr-12`} value={value} onChange={(e) => onChange(e.target.value)} />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? t('auth.hidePassword') : t('auth.showPassword')} aria-pressed={show} className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-boton text-grafito-500 hover:bg-marfil-200 hover:text-grafito-900">
        {show ? <EyeOff aria-hidden className="size-[18px]" /> : <Eye aria-hidden className="size-[18px]" />}
      </button>
    </div>
  );
}

/** Dominio interno de los usuarios que crea el administrador (no se envía ningún correo) */
export const USER_DOMAIN = 'essplanner.example';
export const usernameToEmail = (u: string) => (u.includes('@') ? u.trim() : `${u.trim().toLowerCase()}@${USER_DOMAIN}`);
export const emailToUsername = (e: string) => (e.endsWith(`@${USER_DOMAIN}`) ? e.slice(0, -USER_DOMAIN.length - 1) : e);

/** Entrar con el usuario y la contraseña que da el administrador */
export function AuthScreen() {
  const { t } = useTranslation();
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    try {
      const { error: err } = await supabase.auth.signInWithPassword({ email: usernameToEmail(user), password });
      if (err) setError(/invalid login/i.test(err.message) ? t('auth.err.invalid') : /rate limit/i.test(err.message) ? t('auth.err.rate') : t('auth.err.generic'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <div>
        <h2 className="font-titular text-display-s font-extrabold tracking-titular text-grafito-900">{t('auth.title.signIn')}</h2>
        <p className="mt-1 text-grafito-500">{t('auth.sub.signIn')}</p>
      </div>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label={t('auth.user')} htmlFor="au-user">
          <input id="au-user" autoComplete="username" autoCapitalize="none" spellCheck={false} className={inputClass} value={user} onChange={(e) => setUser(e.target.value)} placeholder={t('auth.userPlaceholder')} />
        </Field>
        <Field label={t('auth.password')} htmlFor="au-pass">
          <PasswordInput id="au-pass" value={password} onChange={setPassword} autoComplete="current-password" />
        </Field>
        {error && <p role="alert" className="rounded-panel bg-status-rejected-bg px-4 py-3 text-[14.5px] font-semibold text-status-rejected-fg">{error}</p>}
        <Button type="submit" size="lg" className="w-full" icon={LogIn} disabled={busy || !user.trim() || !password}>{t('auth.submit.signIn')}</Button>
        <p className="text-[14px] text-grafito-500">{t('auth.forgotHelp')}</p>
      </form>
    </AuthLayout>
  );
}

/** Nueva contraseña (al volver del correo de recuperación) */
export function NewPasswordScreen() {
  const { t } = useTranslation();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  return (
    <AuthLayout>
      <h2 className="font-titular text-display-s font-extrabold tracking-titular text-grafito-900">{t('auth.newPassword')}</h2>
      {ok ? (
        <>
          <p className="flex items-center gap-2 text-destacado text-status-approved-fg"><CheckCircle2 aria-hidden className="size-5" />{t('auth.passwordChanged')}</p>
          <Button onClick={() => { useAuth.setState({ status: 'loading' }); void useAuth.getState().refresh(); }}>{t('auth.continue')}</Button>
        </>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (password.length < 8) return setError(t('auth.err.short'));
            const { error: err } = await supabase!.auth.updateUser({ password });
            if (err) setError(t('auth.err.generic'));
            else setOk(true);
          }}
        >
          <Field label={t('auth.password')} htmlFor="np-pass" hint={t('auth.passwordHint')}>
            <PasswordInput id="np-pass" value={password} onChange={setPassword} autoComplete="new-password" />
          </Field>
          {error && <p role="alert" className="rounded-panel bg-status-rejected-bg px-4 py-3 text-[14.5px] font-semibold text-status-rejected-fg">{error}</p>}
          <Button type="submit" size="lg" disabled={!password}>{t('app.save')}</Button>
        </form>
      )}
    </AuthLayout>
  );
}

/** Cuenta creada, esperando aprobación (o rechazada) */
export function PendingScreen({ rejected }: { rejected?: boolean }) {
  const { t } = useTranslation();
  const profile = useAuth((s) => s.profile);
  const signOut = useAuth((s) => s.signOut);
  return (
    <AuthLayout>
      <div className="flex flex-col items-start gap-4">
        <span className={clsx('grid size-14 place-items-center rounded-pastilla', rejected ? 'bg-status-rejected-bg text-status-rejected-fg' : 'bg-status-pending-bg text-status-pending-fg')}>
          {rejected ? <XCircle aria-hidden className="size-7" /> : <Hourglass aria-hidden className="size-7" />}
        </span>
        <h2 className="font-titular text-display-s font-extrabold tracking-titular text-grafito-900">{t(rejected ? 'auth.rejectedTitle' : 'auth.pendingTitle', { name: profile?.full_name?.split(' ')[0] ?? '' })}</h2>
        <p className="text-destacado text-grafito">{t(rejected ? 'auth.rejectedBody' : 'auth.pendingBody')}</p>
        {profile && <p className="text-micro text-grafito-500">{profile.email} · {t(`roles.${profile.requested_role}`)}</p>}
        <Button variant="outline" className="!border" icon={LogOut} onClick={() => void signOut()}>{t('auth.signOut')}</Button>
      </div>
    </AuthLayout>
  );
}
