import {
  Component,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  OnDestroy,
  Output,
} from '@angular/core';
import { affectedCells, countOn, formatTime, isSolved, pressCell, Puzzle, solve } from '../../game/engine';

export interface BoardResult {
  moves: number;
  timeMs: number;
  hints: number;
}

@Component({
  selector: 'app-board',
  standalone: true,
  imports: [],
  templateUrl: './board.component.html',
  styleUrl: './board.component.css',
})
export class BoardComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) puzzle!: Puzzle;
  @Output() finish = new EventEmitter<BoardResult>();

  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  cells: boolean[] = [];
  /** Celdas tocadas, en orden: permite deshacer (tocar de nuevo revierte) */
  history: number[] = [];
  hints = 0;
  hintCell: number | null = null;
  won = false;
  focusIndex = 0;

  /** Animación de "onda": clase alternada para reiniciar la animación y retardo por celda */
  animClass: string[] = [];
  animDelay: number[] = [];
  private pressCount = 0;

  private startedAt: number | null = null;
  elapsedMs = 0;
  private timer: ReturnType<typeof setInterval> | null = null;

  get size(): number {
    return this.puzzle.size;
  }
  get moves(): number {
    return this.history.length;
  }
  get lightsOn(): number {
    return countOn(this.cells);
  }
  get time(): string {
    return formatTime(this.elapsedMs);
  }

  ngOnChanges(): void {
    this.reset(true);
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  /** Vuelve al estado inicial del mismo tablero */
  reset(resetHints = false): void {
    this.cells = this.puzzle.cells.slice();
    this.history = [];
    this.hintCell = null;
    this.won = false;
    this.animClass = this.cells.map(() => '');
    this.animDelay = this.cells.map(() => 0);
    if (resetHints) this.hints = 0;
    this.stopTimer();
    this.startedAt = null;
    this.elapsedMs = 0;
  }

  press(index: number): void {
    if (this.won) return;
    this.apply(index);
    this.history.push(index);
    this.vibrate(8);
    if (this.startedAt === null) this.startTimer();
    if (isSolved(this.cells)) this.win();
  }

  undo(): void {
    if (this.won || this.history.length === 0) return;
    const last = this.history.pop()!;
    this.apply(last);
    this.vibrate(5);
  }

  hint(): void {
    if (this.won) return;
    const solution = solve(this.cells, this.size, this.puzzle.mode);
    if (!solution || solution.length === 0) return;
    // Preferimos la celda de la solución más cercana a donde está el foco
    const [fr, fc] = this.rowCol(this.focusIndex);
    this.hintCell = solution.reduce((best, i) => {
      const [r, c] = this.rowCol(i);
      const [br, bc] = this.rowCol(best);
      return Math.abs(r - fr) + Math.abs(c - fc) < Math.abs(br - fr) + Math.abs(bc - fc) ? i : best;
    });
    this.hints++;
  }

  private apply(index: number): void {
    this.cells = pressCell(this.cells, this.size, this.puzzle.mode, index);
    this.pressCount++;
    const cls = this.pressCount % 2 ? 'ripple-a' : 'ripple-b';
    const [r0, c0] = this.rowCol(index);
    // Las celdas no afectadas pierden la clase, así la próxima vez la animación se reinicia
    this.animClass = this.animClass.map(() => '');
    for (const i of affectedCells(this.size, this.puzzle.mode, index)) {
      const [r, c] = this.rowCol(i);
      this.animClass[i] = cls;
      this.animDelay[i] = Math.min(Math.abs(r - r0) + Math.abs(c - c0), 6) * 45;
    }
    if (this.hintCell !== null) this.hintCell = null;
  }

  private win(): void {
    this.won = true;
    this.stopTimer();
    this.elapsedMs = Date.now() - (this.startedAt ?? Date.now());
    this.vibrate([30, 40, 80]);
    this.finish.emit({ moves: this.moves, timeMs: this.elapsedMs, hints: this.hints });
  }

  /* ---------- Teclado: flechas para moverse, Enter/Espacio para tocar ---------- */

  onKeydown(event: KeyboardEvent): void {
    const [r, c] = this.rowCol(this.focusIndex);
    const moves: Record<string, [number, number]> = {
      ArrowUp: [r - 1, c],
      ArrowDown: [r + 1, c],
      ArrowLeft: [r, c - 1],
      ArrowRight: [r, c + 1],
      Home: [r, 0],
      End: [r, this.size - 1],
    };
    if (event.key === 'z' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      this.undo();
      return;
    }
    const target = moves[event.key];
    if (!target) return;
    event.preventDefault();
    const nr = Math.max(0, Math.min(this.size - 1, target[0]));
    const nc = Math.max(0, Math.min(this.size - 1, target[1]));
    this.focusCell(nr * this.size + nc);
  }

  focusCell(index: number): void {
    this.focusIndex = index;
    this.host.nativeElement.querySelector<HTMLButtonElement>(`[data-i="${index}"]`)?.focus();
  }

  /* ---------- Utilidades ---------- */

  rowCol(index: number): [number, number] {
    return [Math.floor(index / this.size), index % this.size];
  }

  private startTimer(): void {
    this.startedAt = Date.now();
    this.timer = setInterval(() => (this.elapsedMs = Date.now() - this.startedAt!), 250);
  }

  private stopTimer(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private vibrate(pattern: number | number[]): void {
    try {
      navigator.vibrate?.(pattern);
    } catch {
      /* no soportado */
    }
  }
}
