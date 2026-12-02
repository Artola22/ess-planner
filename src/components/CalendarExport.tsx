import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarArrowDown, Download } from 'lucide-react';
import { useStore } from '../store/useStore';
import { fullName, studentById } from '../data/catalog';
import { buildIcs } from '../lib/ics';
import { downloadBlob } from '../lib/docs';
import { eventTitle } from '../lib/format';
import { Button } from './ui';
import { Dialog } from './Dialog';

/** Botón "Añadir a mi calendario": descarga un .ics y explica la sincronización automática de la versión final */
export function CalendarExport({ studentId }: { studentId: string }) {
  const { t } = useTranslation();
  const events = useStore((s) => s.events);
  const [open, setOpen] = useState(false);
  const student = studentById(studentId);

  const download = () => {
    const ics = buildIcs({
      events,
      studentId,
      title: (e) => eventTitle(t, e),
      place: (e) => (e.locationId ? t(`locations.${e.locationId}`) : ''),
      calName: `ESS · ${fullName(student)}`,
    });
    downloadBlob(`ESS - ${fullName(student)}.ics`, new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  };

  return (
    <>
      <Button size="sm" variant="ghost" icon={CalendarArrowDown} onClick={() => setOpen(true)}>{t('ics.button')}</Button>
      {open && (
        <Dialog
          open
          onClose={() => setOpen(false)}
          title={t('ics.title')}
          subtitle={t('ics.sub', { name: student.firstName })}
          footer={
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>{t('app.close')}</Button>
              <Button icon={Download} onClick={download}>{t('ics.download')}</Button>
            </>
          }
        >
          <ol className="flex flex-col gap-3 text-[14.5px] text-grafito-900">
            <li><span className="font-titular font-bold">Google Calendar: </span>{t('ics.google')}</li>
            <li><span className="font-titular font-bold">iPhone / Mac: </span>{t('ics.apple')}</li>
            <li><span className="font-titular font-bold">Outlook: </span>{t('ics.outlook')}</li>
          </ol>
          <p className="mt-4 rounded-panel bg-marfil-200 px-4 py-3 text-[14px] text-grafito-900">{t('ics.final')}</p>
        </Dialog>
      )}
    </>
  );
}
