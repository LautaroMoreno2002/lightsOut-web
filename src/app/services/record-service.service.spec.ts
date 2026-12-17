import { TestBed } from '@angular/core/testing';
import { GameResult, RecordService } from './record-service.service';

const result = (over: Partial<GameResult> = {}): GameResult => ({
  date: new Date().toISOString(),
  size: 3,
  mode: 'C',
  moves: 5,
  minMoves: 4,
  timeMs: 20_000,
  hints: 0,
  stars: 2,
  ...over,
});

describe('RecordService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });
  afterAll(() => localStorage.clear());

  function create(): RecordService {
    return TestBed.inject(RecordService);
  }

  it('guarda el primer resultado como récord de movimientos y tiempo', () => {
    const s = create();
    s.setUserName('Lauti');
    const out = s.saveResult(result());
    expect(out).toEqual({ newBestMoves: true, newBestTime: true });
    expect(s.getBest(3, 'C')).toEqual({ moves: 5, timeMs: 20_000, stars: 2 });
  });

  it('los récords de movimientos y tiempo son independientes', () => {
    const s = create();
    s.setUserName('Lauti');
    s.saveResult(result({ moves: 5, timeMs: 20_000 }));
    const out = s.saveResult(result({ moves: 7, timeMs: 10_000, stars: 1 }));
    expect(out).toEqual({ newBestMoves: false, newBestTime: true });
    expect(s.getBest(3, 'C')).toEqual({ moves: 5, timeMs: 10_000, stars: 2 });
  });

  it('separa los récords por usuario y los persiste', () => {
    const s = create();
    s.setUserName('A');
    s.saveResult(result({ moves: 4 }));
    s.setUserName('B');
    expect(s.getBest(3, 'C')).toBeNull();

    TestBed.resetTestingModule();
    const again = create();
    expect(again.lastUser).toBe('B');
    again.setUserName('A');
    expect(again.getBest(3, 'C')?.moves).toBe(4);
  });

  it('guarda el historial (más reciente primero) y el diario', () => {
    const s = create();
    s.setUserName('Lauti');
    s.saveResult(result({ moves: 9 }));
    s.saveResult(result({ moves: 6, size: 5, daily: '2026-12-17' }));
    expect(s.profile().history.map((g) => g.moves)).toEqual([6, 9]);
    expect(s.getDaily('2026-12-17')?.moves).toBe(6);
    s.clearHistory();
    expect(s.profile().history).toEqual([]);
    expect(s.getBest(5, 'C')?.moves).toBe(6);
  });

  it('migra los récords del formato anterior', () => {
    localStorage.setItem('Viejo', JSON.stringify({ 3: { C: 6, V: 0 }, 4: { C: 0, V: 11 }, 5: { C: 0, V: 0 } }));
    const s = create();
    s.setUserName('Viejo');
    expect(s.getBest(3, 'C')?.moves).toBe(6);
    expect(s.getBest(4, 'V')?.moves).toBe(11);
    expect(s.getBest(3, 'V')).toBeNull();
  });
});
