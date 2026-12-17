import { computed, Injectable, signal } from '@angular/core';
import { Mode } from '../game/engine';

export interface GameResult {
  /** Fecha ISO de cuando terminó la partida */
  date: string;
  size: number;
  mode: Mode;
  moves: number;
  minMoves: number;
  timeMs: number;
  hints: number;
  stars: number;
  /** YYYY-MM-DD si fue el desafío diario */
  daily?: string;
}

export interface Best {
  moves: number | null;
  timeMs: number | null;
  stars: number;
}

export interface Profile {
  best: Record<string, Best>;
  history: GameResult[];
  daily: Record<string, GameResult>;
}

interface Store {
  lastUser: string | null;
  users: Record<string, Profile>;
}

export interface SaveOutcome {
  newBestMoves: boolean;
  newBestTime: boolean;
}

const STORAGE_KEY = 'lightsout.v2';
const HISTORY_LIMIT = 30;

const emptyProfile = (): Profile => ({ best: {}, history: [], daily: {} });
export const bestKey = (size: number, mode: Mode) => `${size}${mode}`;

@Injectable({
  providedIn: 'root',
})
export class RecordService {
  private store = signal<Store>(this.load());
  readonly userName = signal<string>(this.store().lastUser ?? '');
  readonly profile = computed<Profile>(() => this.store().users[this.userName()] ?? emptyProfile());

  get lastUser(): string | null {
    return this.store().lastUser;
  }

  setUserName(name: string): void {
    this.userName.set(name);
    this.update((s) => {
      s.lastUser = name;
      s.users[name] ??= emptyProfile();
    });
  }

  getBest(size: number, mode: Mode): Best | null {
    return this.profile().best[bestKey(size, mode)] ?? null;
  }

  getDaily(dateKey: string): GameResult | null {
    return this.profile().daily[dateKey] ?? null;
  }

  /** Guarda una partida terminada y dice si mejoró algún récord */
  saveResult(result: GameResult): SaveOutcome {
    const prev = this.getBest(result.size, result.mode);
    const newBestMoves = prev?.moves == null || result.moves < prev.moves;
    const newBestTime = prev?.timeMs == null || result.timeMs < prev.timeMs;

    this.update((s) => {
      const p = (s.users[this.userName()] ??= emptyProfile());
      const key = bestKey(result.size, result.mode);
      p.best[key] = {
        moves: newBestMoves ? result.moves : prev!.moves,
        timeMs: newBestTime ? result.timeMs : prev!.timeMs,
        stars: Math.max(prev?.stars ?? 0, result.stars),
      };
      p.history = [result, ...p.history].slice(0, HISTORY_LIMIT);
      if (result.daily) {
        const prevDaily = p.daily[result.daily];
        if (!prevDaily || result.moves < prevDaily.moves) p.daily[result.daily] = result;
      }
    });
    return { newBestMoves, newBestTime };
  }

  clearHistory(): void {
    this.update((s) => {
      const p = s.users[this.userName()];
      if (p) p.history = [];
    });
  }

  /* ---------- Persistencia ---------- */

  private update(mutator: (s: Store) => void): void {
    const copy: Store = structuredClone(this.store());
    mutator(copy);
    this.store.set(copy);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(copy));
    } catch {
      /* almacenamiento lleno o bloqueado: seguimos en memoria */
    }
  }

  private load(): Store {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw) as Store;
      return this.migrateLegacy();
    } catch {
      return { lastUser: null, users: {} };
    }
  }

  /**
   * La versión anterior guardaba una clave por usuario con la forma
   * { "3": { "C": n, "V": n }, "4": {...}, "5": {...} }. Se importan esos récords.
   */
  private migrateLegacy(): Store {
    const store: Store = { lastUser: null, users: {} };
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || key === STORAGE_KEY) continue;
      try {
        const data = JSON.parse(localStorage.getItem(key) as string);
        if (!data || typeof data !== 'object' || !data['3'] || !('C' in data['3'])) continue;
        const profile = emptyProfile();
        for (const size of ['3', '4', '5']) {
          for (const mode of ['C', 'V'] as Mode[]) {
            const moves = Number(data[size]?.[mode]);
            if (moves > 0) profile.best[bestKey(+size, mode)] = { moves, timeMs: null, stars: 0 };
          }
        }
        store.users[key] = profile;
        store.lastUser ??= key;
      } catch {
        /* no era un registro del juego */
      }
    }
    return store;
  }
}
