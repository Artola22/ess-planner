import type { Config } from 'tailwindcss';
import { theme } from './src/theme/theme';

// Tailwind lee TODO de src/theme/theme.ts. No hay colores sueltos en los componentes.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      ...theme.colors,
      area: theme.areas.colorsForTailwind,
      status: theme.status.colorsForTailwind,
    },
    fontFamily: { titular: [...theme.fonts.titular], cuerpo: [...theme.fonts.cuerpo] },
    borderRadius: { none: '0', ...theme.radius },
    boxShadow: { none: 'none', ...theme.shadows },
    extend: {
      fontSize: theme.fontSize,
      letterSpacing: theme.tracking,
      lineHeight: theme.leading,
      transitionTimingFunction: theme.easing,
      maxWidth: { contenedor: theme.layout.maxWidth },
      height: { cabecera: theme.layout.headerHeight },
    },
  },
  plugins: [],
} satisfies Config;
