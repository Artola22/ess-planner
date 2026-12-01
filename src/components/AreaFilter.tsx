import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { useStore } from '../store/useStore';
import { AREA_ICON, AREAS } from './ui';

/** Leyenda de colores que además sirve de filtro para mostrar u ocultar cada área. */
export function AreaFilter({ className }: { className?: string }) {
  const { t } = useTranslation();
  const areas = useStore((s) => s.areas);
  const toggle = useStore((s) => s.toggleArea);
  return (
    <div role="group" aria-label={t('a11y.areaFilter')} className={clsx('flex flex-wrap items-center gap-2', className)}>
      <span className="mr-1 font-titular text-rotulo font-bold uppercase tracking-rotulo text-grafito-500">{t('areas.legend')}</span>
      {AREAS.map((a) => {
        const on = areas[a];
        const Icon = AREA_ICON[a];
        return (
          <button
            key={a}
            type="button"
            aria-pressed={on}
            title={t(on ? 'areas.hide' : 'areas.show', { area: t(`areas.${a}`) })}
            onClick={() => toggle(a)}
            className={clsx(
              'inline-flex items-center gap-2 rounded-pastilla border-2 py-1 pl-1 pr-3 font-titular text-[13px] font-bold transition-colors duration-150',
              on
                ? {
                    sport: 'border-area-sport-solid bg-area-sport-solid text-area-sport-onSolid',
                    education: 'border-area-education-solid bg-area-education-solid text-area-education-onSolid',
                    residence: 'border-area-residence-solid bg-area-residence-solid text-area-residence-onSolid',
                  }[a]
                : 'border-linea bg-marfil text-grafito-500 line-through decoration-2 hover:text-grafito-900',
            )}
          >
            <span className={clsx('grid size-6 place-items-center rounded-pastilla', on ? 'bg-franja' : 'bg-marfil-200')}>
              {on ? <Check aria-hidden className="size-3.5" strokeWidth={3} /> : <Icon aria-hidden className="size-3.5" />}
            </span>
            <Icon aria-hidden className="size-4" strokeWidth={2.2} />
            {t(`areas.${a}`)}
          </button>
        );
      })}
    </div>
  );
}
