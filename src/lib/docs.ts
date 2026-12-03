/**
 * Documentos de la carpeta del alumno.
 * - Los archivos que sube alguien se guardan en el navegador (IndexedDB), no en un servidor.
 * - Los documentos de ejemplo se generan como PDF al descargarlos.
 */

import { supabase } from './supabase';

const DB = 'ess-planner-docs';
const STORE = 'blobs';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const r = fn(db.transaction(STORE, mode).objectStore(STORE));
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

// Con servidor, los archivos van al almacenamiento de Supabase (carpeta "docs"); sin él, al navegador.
export const putBlob = async (id: string, blob: Blob) => {
  if (supabase) {
    const { error } = await supabase.storage.from('docs').upload(id, blob, { upsert: true, contentType: blob.type || undefined });
    if (error) console.error('No se pudo subir el archivo', error);
    return;
  }
  return tx('readwrite', (s) => s.put(blob, id)).catch(() => undefined);
};
export const getBlob = async (id: string): Promise<Blob | undefined> => {
  if (supabase) {
    const { data } = await supabase.storage.from('docs').download(id);
    return data ?? undefined;
  }
  return tx<Blob | undefined>('readonly', (s) => s.get(id)).catch(() => undefined);
};
export const deleteBlob = async (id: string) => {
  if (supabase) {
    await supabase.storage.from('docs').remove([id]);
    return;
  }
  return tx('readwrite', (s) => s.delete(id)).catch(() => undefined);
};
export const clearDocBlobs = () => (supabase ? Promise.resolve() : tx('readwrite', (s) => s.clear()).catch(() => undefined));

export function downloadBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Texto para PDF (Helvetica, codificación WinAnsi): acentos y € incluidos. */
function pdfText(s: string): string {
  let out = '';
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (ch === '(' || ch === ')' || ch === '\\') out += '\\' + ch;
    else if (c >= 32 && c < 127) out += ch;
    else if (c >= 160 && c <= 255) out += '\\' + c.toString(8).padStart(3, '0');
    else if (ch === '€') out += '\\200';
    else if (ch === '–') out += '\\226';
    else if (ch === '—') out += '\\227';
    else if (ch === '“' || ch === '”') out += '"';
    else if (ch === '‘' || ch === '’') out += "'";
    else out += '?';
  }
  return out;
}

function wrap(line: string, max = 88): string[] {
  const words = line.split(' ');
  const out: string[] = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > max) {
      out.push(cur.trim());
      cur = w;
    } else cur += ' ' + w;
  }
  out.push(cur.trim());
  return out;
}

/**
 * PDF sencillo de una página, con una banda de color de ESS arriba.
 * lines: texto normal; las que empiezan por "# " van en negrita.
 */
export function makePdf(title: string, lines: string[], footer?: string): Blob {
  const ops: string[] = [];
  ops.push('0.737 0.251 0.282 rg 0 782 595 60 re f'); // coral-600
  ops.push(`BT /F2 18 Tf 1 0.984 0.953 rg 50 805 Td (${pdfText(title)}) Tj ET`);
  let y = 750;
  for (const raw of lines) {
    const bold = raw.startsWith('# ');
    const text = bold ? raw.slice(2) : raw;
    for (const l of text === '' ? [''] : wrap(text)) {
      if (y < 60) break;
      ops.push(`BT /${bold ? 'F2' : 'F1'} ${bold ? 12 : 10.5} Tf 0.169 0.212 0.267 rg 50 ${y} Td (${pdfText(l)}) Tj ET`);
      y -= bold ? 20 : 15;
    }
    if (bold) y -= 2;
  }
  if (footer) ops.push(`BT /F1 8.5 Tf 0.373 0.427 0.494 rg 50 30 Td (${pdfText(footer)}) Tj ET`);
  const content = ops.join('\n');
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((o) => (pdf += `${String(o).padStart(10, '0')} 00000 n \n`));
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
  return new Blob([bytes], { type: 'application/pdf' });
}

export const formatSize = (b: number) => (b < 1024 ? `${b} B` : b < 1024 * 1024 ? `${Math.round(b / 1024)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);
