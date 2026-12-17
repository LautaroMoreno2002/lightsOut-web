import { Component, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { formatTime, MAX_SIZE, MIN_SIZE, Mode, MODE_LABELS } from '../../game/engine';
import { bestKey, RecordService } from '../../services/record-service.service';

@Component({
  selector: 'app-records-panel',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './records-panel.component.html',
  styleUrl: './records-panel.component.css',
})
export class RecordsPanelComponent {
  private records = inject(RecordService);

  readonly modes: Mode[] = ['C', 'V'];
  readonly modeLabels = MODE_LABELS;
  readonly sizes = Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => MIN_SIZE + i);

  readonly userName = this.records.userName;
  readonly profile = this.records.profile;
  readonly history = computed(() => this.profile().history.slice(0, 10));
  readonly totalGames = computed(() => this.profile().history.length);
  readonly hasAnyBest = computed(() => Object.keys(this.profile().best).length > 0);

  best(size: number, mode: Mode) {
    return this.profile().best[bestKey(size, mode)] ?? null;
  }

  time(ms: number | null): string {
    return ms == null ? '—' : formatTime(ms);
  }

  stars(n: number): string {
    return '★'.repeat(n) + '☆'.repeat(3 - n);
  }

  clear(): void {
    if (confirm('Clear your game history? Your records are kept.')) this.records.clearHistory();
  }
}
