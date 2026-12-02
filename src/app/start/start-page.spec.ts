import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ChinaApi } from '../api/china-api';
import { CITY_DELAY, StartPage } from './start-page';

describe('StartPage, weather in the preview', () => {
  let api: {
    animals: ReturnType<typeof vi.fn>;
    weather: ReturnType<typeof vi.fn>;
    horoscope: ReturnType<typeof vi.fn>;
  };
  let fixture: ComponentFixture<StartPage>;
  let city: HTMLInputElement;

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    api = {
      animals: vi.fn().mockResolvedValue([]),
      // Never answers: the test is about when the weather is asked, not what it shows.
      weather: vi.fn().mockReturnValue(new Promise(() => undefined)),
      horoscope: vi.fn().mockReturnValue(new Promise(() => undefined)),
    };
    TestBed.configureTestingModule({
      imports: [StartPage],
      providers: [provideRouter([]), { provide: ChinaApi, useValue: api }],
    });
    fixture = TestBed.createComponent(StartPage);
    fixture.detectChanges();
    city = fixture.nativeElement.querySelector('#city') as HTMLInputElement;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function type(value: string): void {
    city.value = value;
    city.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  /** Let time pass, then let the effects and the resource of the preview run. */
  async function wait(ms: number): Promise<void> {
    await vi.advanceTimersByTimeAsync(ms);
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
  }

  it('asks the weather while you type, once you stop typing, without Tab or a click', async () => {
    for (const value of ['Ba', 'Bal', 'Bale', 'Balen']) {
      type(value);
      await wait(CITY_DELAY / 5);
    }
    expect(api.weather).not.toHaveBeenCalled();

    await wait(CITY_DELAY);

    expect(api.weather).toHaveBeenCalledTimes(1);
    expect(api.weather).toHaveBeenCalledWith('Balen', expect.anything());
  });

  it('does not wait when you leave the field', async () => {
    type('Gent');
    city.dispatchEvent(new Event('change'));
    await wait(0);

    expect(api.weather).toHaveBeenCalledWith('Gent', expect.anything());
  });

  it('asks nothing for a city that is not valid yet', async () => {
    type('B');
    await wait(CITY_DELAY * 2);

    expect(api.weather).not.toHaveBeenCalled();
  });
});
