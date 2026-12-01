import type { ReactNode } from 'react';
import { Rotulo } from './ui';

/** Cabecera visual de cada perfil: foto deportiva con velo oscuro, como las de ess.school. */
export function Hero({ image, rotulo, title, accent, sub, actions, children }: { image: string; rotulo: ReactNode; title: ReactNode; accent: ReactNode; sub?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <section className="on-dark relative isolate overflow-hidden bg-grafito-900 text-marfil">
      <img src={image} alt="" aria-hidden className="absolute inset-0 -z-20 size-full object-cover" />
      <div aria-hidden className="hero-veil absolute inset-0 -z-10" />
      <div className="mx-auto flex max-w-contenedor flex-col gap-6 px-4 pb-8 pt-10 sm:px-6 sm:pb-10 sm:pt-16 lg:px-10 lg:pt-20">
        <div className="max-w-3xl animate-rise">
          <Rotulo className="mb-3 text-amarillo">{rotulo}</Rotulo>
          <h1 className="text-balance font-titular text-display-hero font-extrabold tracking-display text-marfil">
            {title} <span className="text-amarillo">{accent}</span>
          </h1>
          {sub && <p className="mt-4 max-w-xl text-destacado text-marfil/90">{sub}</p>}
          {actions && <div className="mt-6 flex flex-wrap gap-3">{actions}</div>}
        </div>
        {children}
      </div>
    </section>
  );
}

/** Cifra destacada sobre la cabecera */
export function HeroStat({ value, label, icon }: { value: ReactNode; label: string; icon?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-panel border border-linea-oscura bg-velo-suave px-3 py-3 backdrop-blur-sm sm:px-4">
      <span className="flex items-center gap-1.5 whitespace-nowrap font-titular text-[22px] font-extrabold leading-none tracking-display text-marfil sm:gap-2 sm:text-[34px]">
        {icon}
        {value}
      </span>
      <span className="text-[13px] font-medium text-marfil/85">{label}</span>
    </div>
  );
}
