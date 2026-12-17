import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BoardComponent, BoardResult } from './board.component';
import { pressCell, Puzzle } from '../../game/engine';

/** Tablero 3x3 que se resuelve tocando el centro */
const centerPuzzle = (): Puzzle => ({
  size: 3,
  mode: 'C',
  cells: pressCell(new Array(9).fill(false), 3, 'C', 4),
  minMoves: 1,
});

describe('BoardComponent', () => {
  let component: BoardComponent;
  let fixture: ComponentFixture<BoardComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BoardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(BoardComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('puzzle', centerPuzzle());
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  afterEach(() => fixture.destroy());

  const cellButtons = () => Array.from(el.querySelectorAll<HTMLButtonElement>('.cell'));

  it('dibuja una celda por casilla con su estado', () => {
    expect(cellButtons().length).toBe(9);
    expect(cellButtons().filter((b) => b.classList.contains('on')).length).toBe(5);
  });

  it('al resolver emite el resultado y bloquea el tablero', () => {
    let emitted: BoardResult | undefined;
    component.finish.subscribe((r) => (emitted = r));
    cellButtons()[4].click();
    fixture.detectChanges();
    expect(component.won).toBeTrue();
    expect(emitted?.moves).toBe(1);
    expect(emitted?.hints).toBe(0);
    expect(cellButtons().every((b) => b.disabled)).toBeTrue();
  });

  it('deshacer revierte el último toque', () => {
    component.press(0);
    const afterPress = component.cells.slice();
    component.undo();
    expect(component.cells).toEqual(centerPuzzle().cells);
    expect(component.moves).toBe(0);
    expect(afterPress).not.toEqual(centerPuzzle().cells);
  });

  it('la pista marca una celda de la solución y se cuenta', () => {
    component.hint();
    expect(component.hintCell).toBe(4);
    expect(component.hints).toBe(1);
    fixture.detectChanges();
    expect(cellButtons()[4].classList).toContain('hint');
  });

  it('reiniciar vuelve al tablero inicial pero conserva las pistas usadas', () => {
    component.hint();
    component.press(0);
    component.press(8);
    component.reset();
    expect(component.cells).toEqual(centerPuzzle().cells);
    expect(component.moves).toBe(0);
    expect(component.hints).toBe(1);
  });

  it('se mueve con las flechas', () => {
    component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    expect(component.focusIndex).toBe(4);
    component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    expect(component.focusIndex).toBe(1);
  });
});
