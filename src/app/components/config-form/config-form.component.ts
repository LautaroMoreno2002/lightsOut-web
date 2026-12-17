import { Component, EventEmitter, inject, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAX_SIZE, MIN_SIZE, Mode, MODE_LABELS, SIZE_LABELS } from '../../game/engine';
import { GameResult } from '../../services/record-service.service';

export interface GameConfig {
  userName: string;
  size: number;
  mode: Mode;
  daily: boolean;
}

@Component({
  selector: 'app-config-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './config-form.component.html',
  styleUrl: './config-form.component.css',
})
export class ConfigFormComponent implements OnChanges {
  @Input() initialName: string = '';
  /** Resultado del desafío diario de hoy, si ya se jugó */
  @Input() dailyResult: GameResult | null = null;
  @Output() start = new EventEmitter<GameConfig>();

  private formBuilder = inject(FormBuilder);

  readonly sizes = Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => MIN_SIZE + i);
  readonly sizeLabels = SIZE_LABELS;
  readonly modes: Mode[] = ['C', 'V'];
  readonly modeLabels = MODE_LABELS;
  readonly modeHints: Record<Mode, string> = { C: 'Cross', V: 'Row + column' };

  formConfig = this.formBuilder.nonNullable.group({
    userName: ['', [Validators.maxLength(20)]],
    size: [3, Validators.required],
    mode: ['C' as Mode, Validators.required],
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['initialName'] && this.initialName && !this.formConfig.controls.userName.value) {
      this.formConfig.controls.userName.setValue(this.initialName);
    }
  }

  private name(): string {
    return this.formConfig.controls.userName.value.trim() || 'Player';
  }

  startGame(): void {
    const { size, mode } = this.formConfig.getRawValue();
    this.start.emit({ userName: this.name(), size: Number(size), mode, daily: false });
  }

  startDaily(): void {
    this.start.emit({ userName: this.name(), size: 5, mode: 'C', daily: true });
  }
}
