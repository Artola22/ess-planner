import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { parseISO } from 'date-fns';
import { Download, FileArchive, FileText, FolderOpen, Trash2, Upload } from 'lucide-react';
import { useStore, useToasts } from '../store/useStore';
import { fullName, studentById } from '../data/catalog';
import { deleteBlob, downloadBlob, formatSize, getBlob, makePdf, putBlob } from '../lib/docs';
import { uid } from '../lib/time';
import { useFmt } from '../lib/format';
import type { DocCategory, StudentDoc } from '../types';
import { Button, EmptyState, Segmented } from './ui';

const CATEGORIES: DocCategory[] = ['admin', 'academic', 'medical', 'sport', 'other'];
const MAX = 10 * 1024 * 1024;

/** Contenido del documento: el subido (guardado en el navegador) o uno de ejemplo generado al momento */
export async function docBlob(d: StudentDoc, t: (k: string, o?: Record<string, string>) => string): Promise<Blob> {
  if (!d.sample) {
    const b = await getBlob(d.id);
    if (b) return b;
  }
  const s = studentById(d.studentId);
  return makePdf(d.name.replace(/\.pdf$/i, ''), [
    `# ${fullName(s)}`,
    t('docs.sampleLine1'),
    '',
    t('docs.sampleLine2', { name: d.name }),
  ], 'ESS Planner · Demo');
}

/** Carpeta del alumno: la ven el alumno, su familia y su tutor. Se descarga y se puede subir cualquier archivo. */
export function DocsFolder({ studentId, viewer }: { studentId: string; viewer: StudentDoc['uploadedBy'] }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const docs = useStore((s) => s.docs).filter((d) => d.studentId === studentId);
  const addDoc = useStore((s) => s.addDoc);
  const deleteDoc = useStore((s) => s.deleteDoc);
  const toast = useToasts((s) => s.push);
  const input = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<DocCategory>('other');
  const [busy, setBusy] = useState(false);
  const student = studentById(studentId);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    for (const f of Array.from(files)) {
      if (f.size > MAX) {
        toast(t('docs.tooBig', { name: f.name }));
        continue;
      }
      const id = uid('doc');
      await putBlob(id, f);
      addDoc({ id, studentId, name: f.name, category, size: f.size, mime: f.type || 'application/octet-stream', uploadedBy: viewer });
    }
    toast(t('docs.uploaded'));
    if (input.current) input.current.value = '';
  };

  const downloadAll = async () => {
    setBusy(true);
    try {
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();
      for (const d of docs) zip.folder(t(`docs.cat.${d.category}`))!.file(d.name, await docBlob(d, t));
      downloadBlob(`${fullName(student)} - ESS.zip`, await zip.generateAsync({ type: 'blob' }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="docs-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="docs-title" className="font-titular text-titular-l font-extrabold tracking-titular text-grafito-900">{t('docs.title')}</h2>
          <p className="mt-1 text-grafito-500">{t('docs.sub', { name: student.firstName })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="!border" icon={FileArchive} disabled={!docs.length || busy} onClick={downloadAll}>{t('docs.downloadAll')}</Button>
          <Button icon={Upload} onClick={() => input.current?.click()}>{t('docs.upload')}</Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-panel bg-marfil-200 px-4 py-3">
        <span className="font-titular text-[13px] font-bold text-grafito-900">{t('docs.uploadTo')}</span>
        <Segmented label={t('docs.uploadTo')} value={category} onChange={setCategory} options={CATEGORIES.map((c) => ({ value: c, label: t(`docs.cat.${c}`) }))} />
        <input ref={input} type="file" multiple className="sr-only" aria-label={t('docs.upload')} onChange={(e) => upload(e.target.files)} />
      </div>
      {docs.length === 0 ? (
        <div className="rounded-panel border border-dashed border-trazo"><EmptyState icon={FolderOpen} title={t('docs.empty')} /></div>
      ) : (
        CATEGORIES.filter((c) => docs.some((d) => d.category === c)).map((c) => (
          <div key={c}>
            <h3 className="mb-2 font-titular text-rotulo font-bold uppercase tracking-rotulo text-grafito-500">{t(`docs.cat.${c}`)}</h3>
            <ul className="divide-y divide-linea overflow-hidden rounded-panel border border-linea bg-blanco">
              {docs.filter((d) => d.category === c).map((d) => (
                <li key={d.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-boton bg-marfil-200 text-grafito-900"><FileText aria-hidden className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-titular text-[14.5px] font-bold text-grafito-900">{d.name}</p>
                    <p className="truncate text-micro text-grafito-500">
                      {formatSize(d.size)} · {t('docs.by', { who: t(`docs.who.${d.uploadedBy}`) })} · {fmt.dayShort(parseISO(d.uploadedAt))}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => downloadBlob(d.sample ? (d.name.endsWith('.pdf') ? d.name : `${d.name}.pdf`) : d.name, await docBlob(d, t))}
                    aria-label={t('docs.download', { name: d.name })}
                    className="grid size-10 place-items-center rounded-pastilla text-grafito-900 hover:bg-marfil-200"
                  >
                    <Download aria-hidden className="size-5" />
                  </button>
                  {(d.uploadedBy === viewer || viewer === 'tutor') && (
                    <button
                      type="button"
                      onClick={() => { deleteDoc(d.id); void deleteBlob(d.id); toast(t('docs.deleted')); }}
                      aria-label={t('docs.delete', { name: d.name })}
                      className="grid size-10 place-items-center rounded-pastilla text-grafito-500 hover:bg-marfil-200 hover:text-coral-700"
                    >
                      <Trash2 aria-hidden className="size-5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
      <p className="text-micro text-grafito-500">{t('docs.note')}</p>
    </section>
  );
}
