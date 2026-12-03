import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { ArrowLeftRight, Bell, CalendarDays, ChevronDown, Globe, LogOut, RotateCcw, ShieldCheck } from 'lucide-react';
import { REAL_MODE } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { stopSync } from '../lib/sync';
import { useAdminView } from '../views/adminView';
import { parseISO } from 'date-fns';
import { useStore, useToasts } from '../store/useStore';
import { profileFor } from '../data/accounts';
import { ProfileAvatar, profileName } from '../views/Login';
import { brand } from '../config/brand';
import { notifParams, useFmt } from '../lib/format';
import type { Lang, ViewAs } from '../types';
import { LANGUAGES } from '../i18n/languages';
import { Dialog } from './Dialog';
import { Button } from './ui';

export const viewKey = (v: ViewAs) =>
  v.role === 'student' ? `student:${v.studentId}` : v.role === 'tutor' ? `tutor:${v.tutorId}` : v.role === 'family' ? `family:${v.studentId}` : 'coordination';

export function Logo({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  const { t } = useTranslation();
  if (brand.logoUrl) {
    // Logo de ESS + nombre del producto
    return (
      <span className="flex items-center gap-3">
        <img src={brand.logoUrl} alt={t('app.logoAlt')} className={size === 'lg' ? 'h-14 w-auto sm:h-16' : 'h-10 w-auto'} />
        <span aria-hidden className={clsx('w-px self-stretch bg-linea-oscura', size === 'lg' ? 'my-1' : 'my-1.5')} />
        <span className={clsx('font-titular font-extrabold tracking-titular text-marfil', size === 'lg' ? 'text-[22px] sm:text-[24px]' : 'text-[17px] sm:text-[19px]')}>{brand.productName}</span>
      </span>
    );
  }
  return (
    <span className="flex items-center gap-2.5">
      {/* Sin logo configurado: monograma neutro (ver src/config/brand.ts) */}
      <span aria-hidden className="grid size-9 place-items-center rounded-boton bg-coral-600 text-marfil">
        <CalendarDays className="size-5" strokeWidth={2.4} />
      </span>
      <span className="font-titular text-[17px] font-extrabold tracking-titular text-marfil sm:text-[19px]">{brand.appName}</span>
    </span>
  );
}

function Notifications() {
  const { t } = useTranslation();
  const fmt = useFmt();
  const viewAs = useStore((s) => s.viewAs);
  const all = useStore((s) => s.notifications);
  const markRead = useStore((s) => s.markRead);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const to = viewAs ? viewKey(viewAs) : '';
  const mine = all.filter((n) => n.to === to).slice(0, 12);
  const unread = mine.filter((n) => !n.read).length;

  const close = () => {
    setOpen(false);
    markRead(to);
  };

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && close();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  });

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={t('a11y.openNotifications', { count: unread })}
        onClick={() => (open ? close() : setOpen(true))}
        className="relative grid size-10 place-items-center rounded-pastilla text-marfil hover:bg-linea-oscura"
      >
        <Bell aria-hidden className="size-5" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 grid min-w-[18px] place-items-center rounded-pastilla bg-coral-600 px-1 text-[11px] font-bold leading-[18px] text-marfil ring-2 ring-grafito-900">{unread}</span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-40 w-[min(92vw,380px)] overflow-hidden rounded-panel border border-linea bg-marfil text-grafito-900 shadow-flotante animate-rise">
          <div className="flex items-center justify-between border-b border-linea px-4 py-3">
            <p className="font-titular text-[15px] font-extrabold">{t('app.notifications')}</p>
            {unread > 0 && (
              <button type="button" onClick={() => markRead(to)} className="font-titular text-[12.5px] font-bold text-coral-600 hover:underline">{t('app.markAllRead')}</button>
            )}
          </div>
          {mine.length === 0 ? (
            <p className="px-4 py-8 text-center text-grafito-500">{t('app.noNotifications')}</p>
          ) : (
            <ul className="max-h-[60vh] overflow-y-auto">
              {mine.map((n) => (
                <li key={n.id} className={clsx('flex gap-3 border-b border-linea-suave px-4 py-3 last:border-0', !n.read && 'bg-area-residence-soft')}>
                  <span aria-hidden className={clsx('mt-1.5 size-2 shrink-0 rounded-pastilla', n.read ? 'bg-transparent' : 'bg-coral-600')} />
                  <div>
                    <p className="text-[14.5px] leading-snug">{t(n.key, notifParams(t, n.params))}</p>
                    <p className="mt-0.5 text-micro text-grafito-500">{fmt.ago(parseISO(n.createdAt))}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function LangSwitch() {
  const { t, i18n } = useTranslation();
  const lang = useStore((s) => s.lang);
  const setLang = useStore((s) => s.setLang);
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">{t('a11y.selectLanguage')}</span>
      <Globe aria-hidden className="pointer-events-none absolute left-2.5 size-4 text-marfil/80" />
      <select
        value={lang}
        onChange={(e) => {
          const l = e.target.value as Lang;
          setLang(l);
          i18n.changeLanguage(l);
        }}
        className="rounded-pastilla border border-linea-oscura bg-grafito-950 py-1.5 pl-8 font-titular text-[13px] font-bold text-marfil hover:border-marfil/50"
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code} lang={l.code}>{l.code.toUpperCase()} · {l.name}</option>
        ))}
      </select>
    </label>
  );
}

/** Menú de la cuenta con la que se ha iniciado sesión */
function UserMenu() {
  const { t } = useTranslation();
  const viewAs = useStore((s) => s.viewAs)!;
  const logout = useStore((s) => s.logout);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const account = profileFor(viewAs);
  const auth = useAuth();
  const setAdminOpen = useAdminView((s) => s.setOpen);
  const item = 'flex w-full items-center gap-3 px-4 py-3 text-left font-titular text-[14px] font-bold hover:bg-marfil-200';

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!account) return null;
  const name = profileName(t, account);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`${t('welcome.current')}: ${name}`}
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-pastilla py-1 pl-1 pr-2 hover:bg-linea-oscura"
      >
        <span className="inline-flex rounded-pastilla ring-2 ring-marfil/40"><ProfileAvatar p={account} /></span>
        <span className="hidden min-w-0 text-left md:block">
          <span className="block max-w-[180px] truncate font-titular text-[13.5px] font-bold leading-tight text-marfil">{name}</span>
          <span className="block font-titular text-[11px] font-semibold uppercase tracking-etiqueta text-amarillo">{t(`roles.${viewAs.role}`)}</span>
        </span>
        <ChevronDown aria-hidden className="size-4 text-marfil/80" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-12 z-40 w-[min(92vw,300px)] overflow-hidden rounded-panel border border-linea bg-marfil text-grafito-900 shadow-flotante animate-rise">
          <div className="flex items-center gap-3 border-b border-linea px-4 py-4">
            <ProfileAvatar p={account} size="md" />
            <div className="min-w-0">
              <p className="truncate font-titular text-[15px] font-extrabold">{name}</p>
              <p className="font-titular text-[11px] font-bold uppercase tracking-etiqueta text-coral-600">{t(`roles.${viewAs.role}`)}</p>
              {REAL_MODE && auth.session && <p className="truncate text-micro text-grafito-500">{auth.session.user.email}</p>}
            </div>
          </div>
          {REAL_MODE && auth.isAdmin && (
            <button type="button" role="menuitem" onClick={() => { setOpen(false); setAdminOpen(true); }} className={item}>
              <ShieldCheck aria-hidden className="size-4" />
              {t('admin.title')}
            </button>
          )}
          {(!REAL_MODE || auth.isAdmin) && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                setAdminOpen(false);
                logout();
              }}
              className={item}
            >
              <ArrowLeftRight aria-hidden className="size-4" />
              {t('welcome.switch')}
            </button>
          )}
          {REAL_MODE && (
            <button
              type="button"
              role="menuitem"
              onClick={async () => {
                setOpen(false);
                setAdminOpen(false);
                stopSync();
                logout();
                await auth.signOut();
              }}
              className={item}
            >
              <LogOut aria-hidden className="size-4" />
              {t('auth.signOut')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function TopBar() {
  const { t } = useTranslation();
  const resetDemo = useStore((s) => s.resetDemo);
  const toast = useToasts((s) => s.push);
  const [confirm, setConfirm] = useState(false);

  return (
    <header className="on-dark sticky top-0 z-30 border-b border-linea-oscura bg-grafito-900 pt-[env(safe-area-inset-top)] text-marfil">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-boton focus:bg-amarillo focus:px-4 focus:py-2 focus:font-titular focus:font-bold focus:text-grafito-900">
        {t('app.skipToContent')}
      </a>
      <div className="mx-auto flex h-cabecera max-w-contenedor items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-10">
        <Logo />
        <span className="hidden rounded-pastilla border border-amarillo/60 px-2 py-0.5 font-titular text-[10.5px] font-bold uppercase tracking-rotulo text-amarillo sm:inline" title={t('app.demoNote')}>
          {REAL_MODE ? t('app.testBadge') : t('app.demoBadge')}
        </span>
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <div className="hidden sm:block"><LangSwitch /></div>
          {!REAL_MODE && <button
            type="button"
            onClick={() => setConfirm(true)}
            aria-label={t('app.reset')}
            title={t('app.reset')}
            className="inline-flex items-center gap-2 rounded-pastilla px-2.5 py-2 font-titular text-[13px] font-bold text-marfil/85 hover:bg-linea-oscura hover:text-marfil"
          >
            <RotateCcw aria-hidden className="size-4" />
            <span className="hidden xl:inline">{t('app.reset')}</span>
          </button>}
          <Notifications />
          <UserMenu />
        </div>
      </div>
      {/* En móvil, el idioma va en una segunda fila discreta */}
      <div className="flex items-center justify-end border-t border-linea-oscura px-4 py-1.5 sm:hidden">
        <LangSwitch />
      </div>

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        size="sm"
        title={t('app.resetConfirmTitle')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>{t('app.cancel')}</Button>
            <Button
              icon={RotateCcw}
              onClick={() => {
                resetDemo();
                setConfirm(false);
                toast(t('app.resetDone'));
              }}
            >
              {t('app.reset')}
            </Button>
          </>
        }
      >
        <p className="text-grafito">{t('app.resetConfirmBody')}</p>
      </Dialog>
    </header>
  );
}
