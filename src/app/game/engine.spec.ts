import {
  affectedCells,
  computeStars,
  dailyPuzzle,
  formatTime,
  generatePuzzle,
  hashString,
  isSolved,
  MAX_SIZE,
  MIN_SIZE,
  Mode,
  pressCell,
  seededRandom,
  solve,
  todayKey,
} from './engine';

const MODES: Mode[] = ['C', 'V'];
const SIZES = Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => MIN_SIZE + i);

function applyAll(cells: boolean[], size: number, mode: Mode, presses: number[]): boolean[] {
  return presses.reduce((acc, i) => pressCell(acc, size, mode, i), cells);
}

describe('engine', () => {
  describe('affectedCells', () => {
    it('Classic: centro de 3x3 afecta la cruz completa', () => {
      expect(affectedCells(3, 'C', 4).sort()).toEqual([1, 3, 4, 5, 7]);
    });

    it('Classic: una esquina afecta solo 3 celdas', () => {
      expect(affectedCells(3, 'C', 0).sort()).toEqual([0, 1, 3]);
      expect(affectedCells(4, 'C', 15).sort((a, b) => a - b)).toEqual([11, 14, 15]);
    });

    it('Classic: un borde no "salta" de fila', () => {
      // índice 3 en 4x4 es fin de la fila 0; no debe tocar el 4 (inicio de la fila 1)
      expect(affectedCells(4, 'C', 3)).not.toContain(4);
    });

    it('Variant: afecta toda la fila y la columna', () => {
      expect(affectedCells(3, 'V', 0).sort()).toEqual([0, 1, 2, 3, 6]);
      expect(affectedCells(5, 'V', 12).length).toBe(9);
    });
  });

  describe('pressCell', () => {
    it('no modifica el arreglo original', () => {
      const cells = new Array(9).fill(false);
      pressCell(cells, 3, 'C', 4);
      expect(cells.every((c) => !c)).toBeTrue();
    });

    it('tocar dos veces la misma celda vuelve al estado inicial', () => {
      for (const mode of MODES) {
        const cells = [true, false, true, false, false, true, true, false, true];
        expect(applyAll(cells, 3, mode, [4, 4])).toEqual(cells);
      }
    });
  });

  describe('solve', () => {
    it('un tablero apagado no necesita toques', () => {
      expect(solve(new Array(16).fill(false), 4, 'C')).toEqual([]);
    });

    it('encuentra la solución de un solo toque', () => {
      const cells = pressCell(new Array(25).fill(false), 5, 'C', 12);
      expect(solve(cells, 5, 'C')).toEqual([12]);
    });

    it('detecta tableros sin solución (Classic 4x4 con una sola luz)', () => {
      const cells = new Array(16).fill(false);
      cells[0] = true;
      expect(solve(cells, 4, 'C')).toBeNull();
    });

    it('la solución devuelta realmente apaga todo', () => {
      const rng = seededRandom(42);
      for (const mode of MODES) {
        for (const size of SIZES) {
          const p = generatePuzzle(size, mode, rng);
          const sol = solve(p.cells, size, mode)!;
          expect(isSolved(applyAll(p.cells, size, mode, sol)))
            .withContext(`${size}${mode}`)
            .toBeTrue();
        }
      }
    });

    it('devuelve la solución mínima cuando hay varias (Classic 5x5)', () => {
      // En 5x5 Classic el espacio nulo tiene dimensión 2: hay 4 soluciones por tablero resoluble
      const cells = pressCell(new Array(25).fill(false), 5, 'C', 0);
      expect(solve(cells, 5, 'C')!.length).toBe(1);
    });
  });

  describe('generatePuzzle', () => {
    it('siempre genera tableros resolubles y no resueltos, en todos los tamaños y modos', () => {
      for (const mode of MODES) {
        for (const size of SIZES) {
          for (let k = 0; k < 15; k++) {
            const p = generatePuzzle(size, mode);
            expect(p.cells.length).toBe(size * size);
            expect(isSolved(p.cells)).withContext(`${size}${mode} ya resuelto`).toBeFalse();
            const sol = solve(p.cells, size, mode);
            expect(sol).withContext(`${size}${mode} sin solución`).not.toBeNull();
            expect(sol!.length).toBe(p.minMoves);
          }
        }
      }
    });

    it('con la misma semilla genera el mismo tablero', () => {
      const a = generatePuzzle(5, 'C', seededRandom(123));
      const b = generatePuzzle(5, 'C', seededRandom(123));
      expect(a).toEqual(b);
    });
  });

  describe('desafío diario', () => {
    it('es igual para la misma fecha y distinto para otra', () => {
      expect(dailyPuzzle('2026-12-17').cells).toEqual(dailyPuzzle('2026-12-17').cells);
      expect(dailyPuzzle('2026-12-17').cells).not.toEqual(dailyPuzzle('2026-12-18').cells);
    });

    it('todayKey usa el formato YYYY-MM-DD', () => {
      expect(todayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    });

    it('hashString es determinístico', () => {
      expect(hashString('abc')).toBe(hashString('abc'));
      expect(hashString('abc')).not.toBe(hashString('abd'));
    });
  });

  describe('computeStars', () => {
    it('3 estrellas al llegar al mínimo', () => expect(computeStars(7, 7, 0)).toBe(3));
    it('2 estrellas hasta un 50% más', () => expect(computeStars(10, 7, 0)).toBe(2));
    it('2 estrellas en el límite (ceil 10.5 = 11) y 1 si se pasa', () => {
      expect(computeStars(11, 7, 0)).toBe(2);
      expect(computeStars(12, 7, 0)).toBe(1);
    });
    it('cada pista resta una, nunca menos de 1', () => {
      expect(computeStars(7, 7, 1)).toBe(2);
      expect(computeStars(7, 7, 5)).toBe(1);
    });
  });

  it('formatTime', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(65_400)).toBe('1:05');
  });
});
