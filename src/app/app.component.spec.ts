import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AppComponent],
    }).compileComponents();
  });
  afterAll(() => localStorage.clear());

  it('se crea y muestra el título', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Out');
  });

  it('al empezar genera un tablero del tamaño elegido', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    app.startGame({ userName: 'Test', size: 4, mode: 'V', daily: false });
    fixture.detectChanges();
    expect(app.puzzle?.size).toBe(4);
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('.cell').length).toBe(16);
  });

  it('al terminar calcula estrellas y guarda el récord', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    app.startGame({ userName: 'Test', size: 3, mode: 'C', daily: false });
    const min = app.puzzle!.minMoves;
    app.onFinish({ moves: min, timeMs: 5000, hints: 0 });
    expect(app.result()?.stars).toBe(3);
    expect(app.result()?.newBestMoves).toBeTrue();
    expect(app.best?.moves).toBe(min);
    expect(app.shareText()).toContain(`${min} moves (min ${min})`);
  });

  it('el desafío diario usa siempre el mismo tablero', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    app.startGame({ userName: 'Test', size: 5, mode: 'C', daily: true });
    const first = app.puzzle!.cells;
    app.newGame();
    expect(app.puzzle!.cells).toEqual(first);
    expect(app.puzzle!.daily).toBe(app.today);
  });
});
