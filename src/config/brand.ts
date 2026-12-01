/**
 * Hueco de logotipo configurable.
 * Cuando ESS autorice usar su logo:
 *   1. Copia el archivo (SVG o PNG) en la carpeta public/, por ejemplo public/logo-ess.svg
 *   2. Cambia logoUrl a 'logo-ess.svg'
 * Mientras sea null, se muestra un monograma neutro de ESS Planner.
 */
export const brand = {
  appName: 'ESS Planner',
  logoUrl: null as string | null,
};
