import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useStore } from './store/useStore';
import { TopBar } from './components/TopBar';
import { Toasts } from './components/Toasts';
import { StudentHome } from './views/StudentHome';
import { TutorHome } from './views/TutorHome';
import { FamilyHome } from './views/FamilyHome';
import { CoordinationHome } from './views/CoordinationHome';
import { viewKey } from './components/TopBar';
import { Login } from './views/Login';
import { REAL_MODE } from './lib/supabase';
import { useAuth, viewAsFromProfile } from './lib/auth';
import { startSync } from './lib/sync';
import { AuthScreen, NewPasswordScreen, PendingScreen } from './views/Auth';
import { AdminPanel } from './views/Admin';
import { useAdminView } from './views/adminView';

export default function App() {
  const { t, i18n } = useTranslation();
  const viewAs = useStore((s) => s.viewAs);
  const lang = useStore((s) => s.lang);

  useEffect(() => {
    if (i18n.language !== lang) i18n.changeLanguage(lang);
    document.documentElement.lang = lang;
    document.title = viewAs ? `${t('app.name')} · ${t(`roles.${viewAs.role}`)}` : t('app.name');
  }, [lang, i18n, t, viewAs]);

  // Al cambiar de perfil, volver arriba
  useEffect(() => window.scrollTo({ top: 0 }), [viewAs]);

  return (
    <>
      {REAL_MODE ? <RealGate /> : <Shell />}
      <Toasts />
    </>
  );
}

/** Pantalla de carga */
function Splash() {
  const { t } = useTranslation();
  return (
    <div role="status" className="grid min-h-dvh place-items-center bg-grafito-900 text-marfil">
      <div className="flex flex-col items-center gap-4">
        <span aria-hidden className="size-10 animate-spin rounded-pastilla border-4 border-linea-oscura border-t-amarillo" />
        <p className="font-titular font-bold">{t('app.loading')}</p>
      </div>
    </div>
  );
}

/**
 * Versión real: según la cuenta, pantalla de entrada, espera de aprobación o la app
 * (con los datos del servidor, sincronizados en tiempo real).
 */
function RealGate() {
  const auth = useAuth();
  const login = useStore((s) => s.login);
  const adminOpen = useAdminView((s) => s.open);
  const [ready, setReady] = useState(false);
  // Perfil asignado a la cuenta (solo si la persona sigue existiendo en los datos)
  const students = useStore((s) => s.students);
  const tutors = useStore((s) => s.tutors);
  const candidate = viewAsFromProfile(auth.profile);
  const mapped =
    candidate &&
    (candidate.role === 'coordination' ||
      (candidate.role === 'tutor' ? tutors.some((x) => x.id === candidate.tutorId) : students.some((x) => x.id === candidate.studentId)))
      ? candidate
      : null;

  useEffect(() => auth.init(), []);

  useEffect(() => {
    if (auth.status !== 'approved') {
      setReady(false);
      return;
    }
    let alive = true;
    startSync({ isAdmin: auth.isAdmin })
      .then(() => {
        if (!alive) return;
        setReady(true);
      })
      .catch((e) => console.error('No se pudieron cargar los datos', e));
    return () => {
      alive = false;
    };
  }, [auth.status, auth.isAdmin]);

  // Cada cuenta entra directamente en su perfil; el administrador puede elegir desde cuál verla
  const mappedKey = mapped ? JSON.stringify(mapped) : '';
  useEffect(() => {
    if (!ready || !mapped) return;
    if (!auth.isAdmin || !useStore.getState().viewAs) login(mapped);
  }, [ready, mappedKey]);

  if (auth.status === 'loading') return <Splash />;
  if (auth.status === 'recovery') return <NewPasswordScreen />;
  if (auth.status === 'signedOut') return <AuthScreen />;
  if (auth.status === 'rejected') return <PendingScreen rejected />;
  if (auth.status === 'pending') return <PendingScreen />;
  if (!ready) return <Splash />;
  if (!auth.isAdmin && !mapped) return <PendingScreen />;
  if (auth.isAdmin && adminOpen) {
    return (
      <div className="flex min-h-dvh flex-col">
        <TopBarOrAdmin />
        <main id="main" className="flex-1"><AdminPanel /></main>
      </div>
    );
  }
  return <Shell />;
}

/** La cabecera necesita un perfil activo; en el panel de administración se usa el del administrador o coordinación */
function TopBarOrAdmin() {
  const viewAs = useStore((s) => s.viewAs);
  const login = useStore((s) => s.login);
  useEffect(() => {
    if (!viewAs) login({ role: 'coordination' });
  }, [viewAs, login]);
  return viewAs ? <TopBar /> : null;
}

/** La app (igual en la demo y en la versión real) */
function Shell() {
  const { t } = useTranslation();
  const viewAs = useStore((s) => s.viewAs);
  // Si cambian las personas (altas nuevas), se vuelve a pintar la vista
  const people = useStore((s) => `${s.students.length}-${s.tutors.length}`);
  if (!viewAs) return <Login />;
  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar />
      <main id="main" key={`${viewKey(viewAs)}-${people}`} tabIndex={-1} className="flex-1 animate-fade focus:outline-none">
        {viewAs.role === 'student' && <StudentHome studentId={viewAs.studentId} />}
        {viewAs.role === 'tutor' && <TutorHome tutorId={viewAs.tutorId} />}
        {viewAs.role === 'family' && <FamilyHome studentId={viewAs.studentId} />}
        {viewAs.role === 'coordination' && <CoordinationHome />}
      </main>
      <footer className="border-t border-linea bg-marfil-200">
        <div className="mx-auto flex max-w-contenedor flex-col gap-1 px-4 py-6 text-micro text-grafito-500 sm:flex-row sm:justify-between sm:px-6 lg:px-10">
          <span>{t(REAL_MODE ? 'app.footerReal' : 'app.footer')}</span>
          <span>{t(REAL_MODE ? 'app.realNote' : 'app.demoNote')}</span>
        </div>
      </footer>
    </div>
  );
}
