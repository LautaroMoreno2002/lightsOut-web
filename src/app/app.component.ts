import { Component, inject } from '@angular/core';
import { ConfigFormComponent } from './components/config-form/config-form.component';
import { BoardComponent } from './components/board/board.component';
import { RecordService } from './services/record-service.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ConfigFormComponent, BoardComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  private _recordService = inject(RecordService);
  start: boolean = false;
  finished: boolean = false;
  userName: string = 'Pepito';
  level: number = 3;
  mod: string = 'C';
  score: number = 0;
  record: number = 0;
  newRecord: boolean = false;
  /** Cambia en cada partida nueva para forzar que el tablero se vuelva a crear */
  gameId: number = 0;

  startGame() {
    this.start = true;
    this._recordService.setUserName(this.userName);
    this.record = this._recordService.getRecord(this.level, this.mod);
    this.newGame();
    // En pantallas angostas el tablero queda debajo del formulario: lo llevamos a la vista
    if (typeof window !== 'undefined' && window.innerWidth < 860) {
      setTimeout(() => document.querySelector('.game')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }
  newGame() {
    this.finished = false;
    this.newRecord = false;
    this.score = 0;
    this.gameId++;
  }
  catchScore($event: number) {
    this.score = $event;
  }
  stateBoard($event: boolean) {
    this.finished = $event;
    if (this.finished) {
      this.newRecord = this.record === 0 || this.score < this.record;
      this._recordService.addRecord(this.score, this.level, this.mod);
      this.record = this._recordService.getRecord(this.level, this.mod);
    }
  }
  catchName($event1: string) {
    this.userName = $event1?.trim() || 'Pepito';
  }
  catchLevel($event2: number) {
    this.level = Number($event2) || 3;
  }
  catchType($event3: string) {
    this.mod = $event3 || 'C';
  }
  get levelLabel(): string {
    return { 3: 'Easy', 4: 'Normal', 5: 'Hard' }[this.level] ?? '';
  }
  get modeLabel(): string {
    return this.mod === 'V' ? 'Variant' : 'Classic';
  }
}
