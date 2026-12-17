import { Component, computed, inject, signal } from '@angular/core';
import { ConfigFormComponent, GameConfig } from './components/config-form/config-form.component';
import { BoardComponent, BoardResult } from './components/board/board.component';
import { RecordsPanelComponent } from './components/records-panel/records-panel.component';
import { RecordService, SaveOutcome } from './services/record-service.service';
import {
  computeStars,
  dailyPuzzle,
  formatTime,
  generatePuzzle,
  MODE_LABELS,
  Puzzle,
  SIZE_LABELS,
  todayKey,
} from './game/engine';

interface FinishedGame extends BoardResult, SaveOutcome {
  stars: number;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ConfigFormComponent, BoardComponent, RecordsPanelComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  private records = inject(RecordService);

  readonly lastUser = this.records.lastUser ?? '';
  readonly userName = this.records.userName;
  readonly today = todayKey();
  readonly dailyResult = computed(() => this.records.profile().daily[this.today] ?? null);

  config: GameConfig | null = null;
  puzzle: Puzzle | null = null;
  result = signal<FinishedGame | null>(null);
  shareStatus = signal<'idle' | 'copied' | 'error'>('idle');

  readonly modeLabels = MODE_LABELS;
  readonly sizeLabels = SIZE_LABELS;

  get best() {
    return this.puzzle ? this.records.getBest(this.puzzle.size, this.puzzle.mode) : null;
  }

  startGame(config: GameConfig): void {
    this.config = config;
    this.records.setUserName(config.userName);
    this.newGame();
    // En pantallas angostas el tablero queda debajo del formulario: lo llevamos a la vista
    if (typeof window !== 'undefined' && window.innerWidth < 860) {
      setTimeout(() => document.querySelector('.game')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }

  newGame(): void {
    if (!this.config) return;
    this.result.set(null);
    this.shareStatus.set('idle');
    // Un objeto nuevo siempre, así el tablero se reinicia aunque sea el mismo desafío diario
    this.puzzle = this.config.daily
      ? { ...dailyPuzzle(this.today) }
      : generatePuzzle(this.config.size, this.config.mode);
  }

  onFinish(r: BoardResult): void {
    const p = this.puzzle!;
    const stars = computeStars(r.moves, p.minMoves, r.hints);
    const outcome = this.records.saveResult({
      date: new Date().toISOString(),
      size: p.size,
      mode: p.mode,
      moves: r.moves,
      minMoves: p.minMoves,
      timeMs: r.timeMs,
      hints: r.hints,
      stars,
      daily: p.daily,
    });
    this.result.set({ ...r, ...outcome, stars });
  }

  time(ms: number | null | undefined): string {
    return ms == null ? '—' : formatTime(ms);
  }

  starsArray(n: number): boolean[] {
    return [0, 1, 2].map((i) => i < n);
  }

  /** Texto estilo Wordle con el tablero inicial en emojis */
  shareText(): string {
    const p = this.puzzle!;
    const r = this.result()!;
    const title = p.daily ? `Lights Out · Daily ${p.daily}` : `Lights Out · ${p.size}×${p.size} ${MODE_LABELS[p.mode]}`;
    const grid = Array.from({ length: p.size }, (_, row) =>
      p.cells
        .slice(row * p.size, (row + 1) * p.size)
        .map((on) => (on ? '🟩' : '⬛'))
        .join(''),
    ).join('\n');
    const hints = r.hints ? ` · ${r.hints} hint${r.hints > 1 ? 's' : ''}` : '';
    const url = typeof location !== 'undefined' ? `\n${location.origin}${location.pathname}` : '';
    return `${title}\n${'⭐'.repeat(r.stars)} ${r.moves} moves (min ${p.minMoves}) · ${formatTime(r.timeMs)}${hints}\n${grid}${url}`;
  }

  async share(): Promise<void> {
    const text = this.shareText();
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      this.shareStatus.set('copied');
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') this.shareStatus.set('error');
    }
    setTimeout(() => this.shareStatus.set('idle'), 2500);
  }
}
