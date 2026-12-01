/**
 * Tema único de ESS Planner.
 * Valores extraídos de la hoja de estilos de ess.school (ver GUIA_DE_ESTILO.md).
 * Tailwind (tailwind.config.ts) y el calendario (index.css) leen de aquí.
 */

const palette = {
  marfil: '#FFFBF3',
  'marfil-200': '#F7F0E4',
  grafito: '#445469',
  'grafito-500': '#5F6D7E',
  'grafito-900': '#2B3644',
  'grafito-950': '#1E2733',
  coral: '#D85A60',
  'coral-300': '#DE7276',
  'coral-600': '#BC4048',
  'coral-700': '#A93840',
  rosa: '#D96075',
  'rosa-300': '#EB92A6',
  'rosa-700': '#BC4D63',
  amarillo: '#FABA65',
  'amarillo-600': '#D9963A',
  'amarillo-hoy': 'rgba(250, 186, 101, 0.12)',
  trazo: '#8190A0',
  linea: 'rgba(68, 84, 105, 0.16)',
  'linea-suave': 'rgba(68, 84, 105, 0.12)',
  'linea-oscura': 'rgba(255, 251, 243, 0.14)',
  velo: 'rgba(20, 26, 34, 0.62)',
  'velo-suave': 'rgba(20, 26, 34, 0.35)',
  'velo-medio': 'rgba(20, 26, 34, 0.55)',
  'velo-fuerte': 'rgba(20, 26, 34, 0.88)',
  franja: 'rgba(255, 251, 243, 0.22)',
  blanco: '#FFFFFF',
} as const;

export type AreaKey = 'sport' | 'education' | 'residence';

const areas: Record<AreaKey, { solid: string; onSolid: string; soft: string; onSoft: string }> = {
  sport: { solid: palette['coral-600'], onSolid: palette.marfil, soft: '#F6E2E3', onSoft: palette['coral-700'] },
  education: { solid: palette.grafito, onSolid: palette.marfil, soft: '#E5E8ED', onSoft: palette['grafito-900'] },
  residence: { solid: palette.amarillo, onSolid: palette['grafito-900'], soft: '#FDEFD9', onSoft: palette['grafito-900'] },
};

const statusColors = {
  pending: { bg: palette.amarillo, fg: palette['grafito-900'] },
  approved: { bg: '#E3EFE8', fg: '#2F6B4F' },
  rejected: { bg: '#F6E2E3', fg: palette['coral-700'] },
  counter: { bg: '#FBE7EC', fg: '#A3404F' },
  cancelled: { bg: palette['marfil-200'], fg: palette['grafito-500'] },
} as const;

const flatten = <T extends Record<string, Record<string, string>>>(obj: T) =>
  Object.fromEntries(
    Object.entries(obj).flatMap(([k, v]) => Object.entries(v).map(([k2, v2]) => [`${k}-${k2}`, v2])),
  );

export const theme = {
  colors: palette,
  areas: { ...areas, colorsForTailwind: flatten(areas) },
  status: { ...statusColors, colorsForTailwind: flatten(statusColors) },
  fonts: {
    titular: ['Montserrat', 'system-ui', 'sans-serif'],
    cuerpo: ['Karla', 'system-ui', 'sans-serif'],
  },
  fontSize: {
    micro: ['12px', { lineHeight: '1.4' }],
    rotulo: ['13px', { lineHeight: '1.2', letterSpacing: '0.08em' }],
    base: ['15px', { lineHeight: '1.5' }],
    boton: ['16px', { lineHeight: '1.2' }],
    destacado: ['19px', { lineHeight: '1.3' }],
    'titular-s': ['18px', { lineHeight: '1.05' }],
    'titular-m': ['20px', { lineHeight: '1.05' }],
    'titular-l': ['26px', { lineHeight: '1.05' }],
    'display-s': ['clamp(23px, 2.6vw, 34px)', { lineHeight: '1.02' }],
    'display-m': ['clamp(25px, 2.9vw, 39px)', { lineHeight: '0.98' }],
    'display-hero': ['clamp(32px, 4.4vw, 60px)', { lineHeight: '0.96' }],
    hora: ['clamp(34px, 5vw, 64px)', { lineHeight: '0.9' }],
  } as Record<string, [string, { lineHeight: string; letterSpacing?: string }]>,
  tracking: {
    display: '-0.035em',
    titular: '-0.02em',
    ajustado: '-0.01em',
    etiqueta: '0.04em',
    rotulo: '0.08em',
  },
  leading: { cuerpo: '1.5', suelto: '1.6', titular: '1.05' },
  radius: {
    campo: '4px',
    boton: '8px',
    panel: '12px',
    foto: '16px',
    pastilla: '999px',
  },
  shadows: {
    flotante: '0 12px 40px rgba(43, 54, 68, 0.16)',
    suave: '0 1px 2px rgba(43, 54, 68, 0.06)',
  },
  easing: { salida: 'cubic-bezier(.16, 1, .3, 1)' },
  layout: { maxWidth: '1320px', headerHeight: '64px' },
} as const;

export const areaColor = (a: AreaKey) => theme.areas[a];
