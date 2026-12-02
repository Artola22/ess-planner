import type { Lang } from '../types';

/** Idiomas de la app. Para añadir uno: su archivo JSON en esta carpeta y una línea aquí. */
export const LANGUAGES: { code: Lang; name: string; intl: string }[] = [
  { code: 'es', name: 'Español', intl: 'es-ES' },
  { code: 'en', name: 'English', intl: 'en-GB' },
  { code: 'fr', name: 'Français', intl: 'fr-FR' },
  { code: 'de', name: 'Deutsch', intl: 'de-DE' },
  { code: 'it', name: 'Italiano', intl: 'it-IT' },
];

export const intlLocale = (lang: string) => LANGUAGES.find((l) => l.code === lang)?.intl ?? 'es-ES';
