/** Trimestres del curso escolar (septiembre a junio). */
export interface Term {
  key: string;
  n: 1 | 2 | 3;
  year: string; // "2026-27"
  start: Date;
  end: Date;
}

export function currentTerm(now = new Date()): Term {
  const y = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  const year = `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
  const terms: Term[] = [
    { key: `${year}-1`, n: 1, year, start: new Date(y, 8, 1), end: new Date(y, 11, 22) },
    { key: `${year}-2`, n: 2, year, start: new Date(y, 11, 23), end: new Date(y + 1, 2, 31) },
    { key: `${year}-3`, n: 3, year, start: new Date(y + 1, 3, 1), end: new Date(y + 1, 7, 31) },
  ];
  return terms.find((t) => now >= t.start && now <= t.end) ?? terms[0];
}
