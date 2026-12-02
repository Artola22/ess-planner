import { useEffect } from 'react';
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
import { ProfessionalHome } from './views/ProfessionalHome';

export default function App() {
  const { t, i18n } = useTranslation();
  const viewAs = useStore((s) => s.viewAs);
  const lang = useStore((s) => s.lang);

  useEffect(() => {
    if (i18n.language !== lang) i18n.changeLanguage(lang);
    document.documentElement.lang = lang;
    document.title = viewAs ? `${t('app.name')} · ${t(`roles.${viewAs.role}`)}` : `${t('app.name')} · ${t('welcome.title')}`;
  }, [lang, i18n, t, viewAs]);

  // Al cambiar de perfil, volver arriba
  useEffect(() => window.scrollTo({ top: 0 }), [viewAs]);

  if (!viewAs) {
    return (
      <>
        <Login />
        <Toasts />
      </>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar />
      <main id="main" key={viewKey(viewAs)} tabIndex={-1} className="flex-1 animate-fade focus:outline-none">
        {viewAs.role === 'student' && <StudentHome studentId={viewAs.studentId} />}
        {viewAs.role === 'tutor' && <TutorHome tutorId={viewAs.tutorId} />}
        {viewAs.role === 'family' && <FamilyHome studentId={viewAs.studentId} />}
        {viewAs.role === 'coordination' && <CoordinationHome />}
        {viewAs.role === 'professional' && <ProfessionalHome professionalId={viewAs.professionalId} />}
      </main>
      <footer className="border-t border-linea bg-marfil-200">
        <div className="mx-auto flex max-w-contenedor flex-col gap-1 px-4 py-6 text-micro text-grafito-500 sm:flex-row sm:justify-between sm:px-6 lg:px-10">
          <span>{t('app.footer')}</span>
          <span>{t('app.demoNote')}</span>
        </div>
      </footer>
      <Toasts />
    </div>
  );
}
