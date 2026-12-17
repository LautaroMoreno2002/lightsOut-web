/**
 * Lógica pura de Lights Out (sin Angular), para poder testearla aislada.
 *
 * El tablero se representa como un arreglo plano de booleanos de largo size*size,
 * donde el índice i corresponde a la fila Math.floor(i / size) y la columna i % size.
 */

/** C = Classic (cruz), V = Variant (fila + columna completas) */
export type Mode = 'C' | 'V';

export const MIN_SIZE = 3;
export const MAX_SIZE = 7;

export interface Puzzle {
  size: number;
  mode: Mode;
  /** Estado inicial: true = luz encendida */
  cells: boolean[];
  /** Cantidad mínima de toques para resolverlo */
  minMoves: number;
  /** Fecha (YYYY-MM-DD) si es el desafío diario */
  daily?: string;
}

/** Índices de las celdas que cambian al tocar `index` (incluida ella misma). */
export function affectedCells(size: number, mode: Mode, index: number): number[] {
  const row = Math.floor(index / size);
  const col = index % size;
  const out = [index];
  if (mode === 'C') {
    if (row > 0) out.push(index - size);
    if (row < size - 1) out.push(index + size);
    if (col > 0) out.push(index - 1);
    if (col < size - 1) out.push(index + 1);
  } else {
    for (let k = 0; k < size; k++) {
      if (k !== col) out.push(row * size + k);
      if (k !== row) out.push(k * size + col);
    }
  }
  return out;
}

/** Devuelve un tablero nuevo con el resultado de tocar `index`. */
export function pressCell(cells: boolean[], size: number, mode: Mode, index: number): boolean[] {
  const next = cells.slice();
  for (const i of affectedCells(size, mode, index)) next[i] = !next[i];
  return next;
}

export function isSolved(cells: boolean[]): boolean {
  return cells.every((on) => !on);
}

export function countOn(cells: boolean[]): number {
  return cells.reduce((acc, on) => acc + (on ? 1 : 0), 0);
}

/**
 * Resuelve el tablero con eliminación gaussiana en GF(2) (aritmética módulo 2).
 * Tocar una celda dos veces es lo mismo que no tocarla, así que una solución es
 * un conjunto de celdas. Si el sistema tiene varias soluciones, se recorren todas
 * (el espacio nulo es chico para estos tamaños) y se devuelve la de menos toques.
 *
 * @returns índices a tocar, o null si el tablero no tiene solución.
 */
export function solve(cells: boolean[], size: number, mode: Mode): number[] | null {
  const n = size * size;
  // Matriz aumentada: fila i = qué toques afectan a la celda i, última columna = estado de i
  const m: number[][] = [];
  for (let i = 0; i < n; i++) {
    m.push(new Array(n + 1).fill(0));
    m[i][n] = cells[i] ? 1 : 0;
  }
  for (let j = 0; j < n; j++) {
    for (const i of affectedCells(size, mode, j)) m[i][j] = 1;
  }

  // Forma escalonada reducida
  const pivotCols: number[] = [];
  let r = 0;
  for (let c = 0; c < n && r < n; c++) {
    let p = r;
    while (p < n && m[p][c] === 0) p++;
    if (p === n) continue;
    [m[r], m[p]] = [m[p], m[r]];
    for (let i = 0; i < n; i++) {
      if (i !== r && m[i][c] === 1) {
        for (let k = c; k <= n; k++) m[i][k] ^= m[r][k];
      }
    }
    pivotCols.push(c);
    r++;
  }
  // Fila 0 = 1 → inconsistente
  for (let i = r; i < n; i++) if (m[i][n] === 1) return null;

  const isPivot = new Array(n).fill(false);
  pivotCols.forEach((c) => (isPivot[c] = true));
  const freeCols = [...Array(n).keys()].filter((c) => !isPivot[c]);

  // Solución particular (variables libres en 0)
  const base = new Array(n).fill(0);
  pivotCols.forEach((c, row) => (base[c] = m[row][n]));

  // Base del espacio nulo: un vector por cada variable libre
  const nullBasis = freeCols.map((f) => {
    const v = new Array(n).fill(0);
    v[f] = 1;
    pivotCols.forEach((c, row) => (v[c] = m[row][f]));
    return v;
  });

  let best = base;
  let bestWeight = weight(base);
  if (nullBasis.length > 0 && nullBasis.length <= 16) {
    const total = 1 << nullBasis.length;
    for (let mask = 1; mask < total; mask++) {
      const cand = base.slice();
      for (let b = 0; b < nullBasis.length; b++) {
        if (mask & (1 << b)) for (let k = 0; k < n; k++) cand[k] ^= nullBasis[b][k];
      }
      const w = weight(cand);
      if (w < bestWeight) {
        best = cand;
        bestWeight = w;
      }
    }
  }
  return best.flatMap((v, i) => (v ? [i] : []));
}

function weight(v: number[]): number {
  return v.reduce((a, b) => a + b, 0);
}

/**
 * Genera un tablero que SIEMPRE tiene solución: parte de todas las luces
 * apagadas y aplica toques al azar (cada toque se deshace a sí mismo).
 */
export function generatePuzzle(size: number, mode: Mode, rng: () => number = Math.random): Puzzle {
  const n = size * size;
  const minRequired = Math.min(3, n);
  let last: Puzzle | null = null;
  for (let attempt = 0; attempt < 50; attempt++) {
    const presses = Math.max(minRequired, Math.round(n * (0.3 + rng() * 0.25)));
    const order = shuffle([...Array(n).keys()], rng).slice(0, presses);
    let cells = new Array(n).fill(false);
    for (const i of order) cells = pressCell(cells, size, mode, i);
    const solution = solve(cells, size, mode) ?? order;
    last = { size, mode, cells, minMoves: solution.length };
    if (solution.length >= minRequired) return last;
  }
  return last!;
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/* ---------- Aleatoriedad con semilla (para el desafío diario) ---------- */

/** Hash FNV-1a de 32 bits */
export function hashString(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** PRNG mulberry32: misma semilla → misma secuencia */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DAILY_SIZE = 5;
export const DAILY_MODE: Mode = 'C';

/** Fecha local en formato YYYY-MM-DD */
export function todayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** El mismo tablero para todos los jugadores en una misma fecha */
export function dailyPuzzle(dateKey: string = todayKey()): Puzzle {
  const rng = seededRandom(hashString(`lights-out-daily-${dateKey}`));
  return { ...generatePuzzle(DAILY_SIZE, DAILY_MODE, rng), daily: dateKey };
}

/* ---------- Puntuación ---------- */

/** 3 estrellas = mínimo exacto; 2 = hasta 50% más; 1 = el resto. Cada pista resta una (mínimo 1). */
export function computeStars(moves: number, minMoves: number, hints: number): number {
  let stars = moves <= minMoves ? 3 : moves <= Math.ceil(minMoves * 1.5) ? 2 : 1;
  return Math.max(1, stars - hints);
}

export function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const min = Math.floor(total / 60);
  const sec = total % 60;
  return `${min}:${String(sec).padStart(2, '0')}`;
}

export const SIZE_LABELS: Record<number, string> = {
  3: 'Easy',
  4: 'Normal',
  5: 'Hard',
  6: 'Expert',
  7: 'Insane',
};

export const MODE_LABELS: Record<Mode, string> = {
  C: 'Classic',
  V: 'Variant',
};
