import { useState, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { CheckCircle2, Eye, EyeOff, GraduationCap, Hourglass, LogIn, LogOut, MailCheck, UserPlus, UserRound, Users, XCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { returnUrl, useAuth } from '../lib/auth';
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

const ROLES = [
  { role: 'student', icon: GraduationCap },
  { role: 'family', icon: Users },
  { role: 'tutor', icon: UserRound },
] as const;

/** Entrar, crear cuenta o recuperar la contraseña */
export function AuthScreen() {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'signIn' | 'signUp' | 'forgot'>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'student' | 'family' | 'tutor'>('student');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<'signUp' | 'forgot' | null>(null);

  const friendly = (msg: string) => {
    if (/invalid login/i.test(msg)) return t('auth.err.invalid');
    if (/not confirmed/i.test(msg)) return t('auth.err.notConfirmed');
    if (/already registered|already been registered/i.test(msg)) return t('auth.err.exists');
    if (/password/i.test(msg) && /characters/i.test(msg)) return t('auth.err.short');
    if (/rate limit/i.test(msg)) return t('auth.err.rate');
    return t('auth.err.generic');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === 'signIn') {
        const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (err) setError(friendly(err.message));
      } else if (mode === 'signUp') {
        if (password.length < 8) return setError(t('auth.err.short'));
        const { error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: returnUrl(), data: { full_name: name.trim(), requested_role: role, note: note.trim() } },
        });
        if (err) setError(friendly(err.message));
        else setDone('signUp');
      } else {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: returnUrl() });
        if (err) setError(friendly(err.message));
        else setDone('forgot');
      }
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <AuthLayout>
        <div className="flex flex-col items-start gap-4">
          <span className="grid size-14 place-items-center rounded-pastilla bg-status-approved-bg text-status-approved-fg"><MailCheck aria-hidden className="size-7" /></span>
          <h2 className="font-titular text-display-s font-extrabold tracking-titular text-grafito-900">{t('auth.checkEmail')}</h2>
          <p className="text-destacado text-grafito">{t(done === 'signUp' ? 'auth.signUpDone' : 'auth.forgotDone', { email: email.trim() })}</p>
          <Button variant="outline" className="!border" onClick={() => { setDone(null); setMode('signIn'); }}>{t('auth.backToSignIn')}</Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div>
        <h2 className="font-titular text-display-s font-extrabold tracking-titular text-grafito-900">{t(`auth.title.${mode}`)}</h2>
        <p className="mt-1 text-grafito-500">{t(`auth.sub.${mode}`)}</p>
      </div>
      {mode !== 'forgot' && (
        <div role="tablist" aria-label={t('auth.title.signIn')} className="grid grid-cols-2 gap-1 rounded-boton border border-linea bg-blanco p-1">
          {(['signIn', 'signUp'] as const).map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(null); }} className={clsx('rounded-[6px] px-2 py-2 font-titular text-[14px] font-bold transition-colors', mode === m ? 'bg-grafito-900 text-marfil' : 'text-grafito hover:bg-marfil-200')}>
              {t(`auth.tab.${m}`)}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        {mode === 'signUp' && (
          <>
            <Field label={t('auth.name')} htmlFor="au-name">
              <input id="au-name" autoComplete="name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <fieldset>
              <legend className="mb-1.5 font-titular text-[14px] font-bold text-grafito-900">{t('auth.iAm')}</legend>
              <div role="radiogroup" className="grid grid-cols-3 gap-2">
                {ROLES.map(({ role: r, icon: Icon }) => (
                  <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => setRole(r)} className={clsx('flex flex-col items-center gap-1.5 rounded-panel border-2 px-2 py-3 font-titular text-[13.5px] font-bold transition-colors', role === r ? 'border-coral-600 bg-area-sport-soft text-grafito-900' : 'border-linea bg-blanco text-grafito hover:border-grafito-500')}>
                    <Icon aria-hidden className="size-5" />
                    {t(`roles.${r}`)}
                  </button>
                ))}
              </div>
            </fieldset>
            <Field label={t('auth.note')} htmlFor="au-note" hint={t('auth.noteHint')}>
              <input id="au-note" className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t(`auth.notePlaceholder.${role}`)} />
            </Field>
          </>
        )}
        <Field label={t('auth.email')} htmlFor="au-email">
          <input id="au-email" type="email" inputMode="email" autoComplete="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        {mode !== 'forgot' && (
          <Field label={t('auth.password')} htmlFor="au-pass" hint={mode === 'signUp' ? t('auth.passwordHint') : undefined}>
            <PasswordInput id="au-pass" value={password} onChange={setPassword} autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'} />
          </Field>
        )}
        {error && <p role="alert" className="rounded-panel bg-status-rejected-bg px-4 py-3 text-[14.5px] font-semibold text-status-rejected-fg">{error}</p>}
        <Button
          type="submit"
          size="lg"
          className="w-full"
          icon={mode === 'signUp' ? UserPlus : mode === 'signIn' ? LogIn : MailCheck}
          disabled={busy || !email.trim() || (mode !== 'forgot' && !password) || (mode === 'signUp' && !name.trim())}
        >
          {t(`auth.submit.${mode}`)}
        </Button>
        {mode === 'signIn' && (
          <button type="button" onClick={() => { setMode('forgot'); setError(null); }} className="self-start font-titular text-[13.5px] font-bold text-grafito-500 underline underline-offset-4 hover:text-grafito-900">
            {t('auth.forgot')}
          </button>
        )}
        {mode === 'forgot' && (
          <button type="button" onClick={() => { setMode('signIn'); setError(null); }} className="self-start font-titular text-[13.5px] font-bold text-grafito-500 underline underline-offset-4 hover:text-grafito-900">
            {t('auth.backToSignIn')}
          </button>
        )}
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
