import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ChinaApi } from '../api/china-api';
import { ProfileStore } from '../profile/profile.store';
import { StartDraft } from '../start/start-draft';
import { FortunePage } from './fortune-page';

/** Mijn geluk and the start form follow one saved profile (jsdom's own localStorage here). */
describe('FortunePage and the saved profile', () => {
  beforeEach(() => {
    localStorage.clear();
    window.matchMedia = vi.fn().mockReturnValue({ matches: false });
    const pending = () => new Promise(() => undefined);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ChinaApi, useValue: { horoscope: vi.fn(pending), weather: vi.fn(pending) } },
      ],
    });
  });

  afterEach(() => localStorage.clear());

  function render(params: { name?: string; birthDate?: string; city?: string }) {
    const fixture = TestBed.createComponent(FortunePage);
    for (const [key, value] of Object.entries(params)) fixture.componentRef.setInput(key, value);
    fixture.detectChanges();
    TestBed.tick();
    fixture.detectChanges();
    return { fixture, root: fixture.nativeElement as HTMLElement };
  }

  it('"Opnieuw" goes to the start with the signal for an empty form, no details in the URL', () => {
    const { fixture, root } = render({
      name: 'Wesley',
      birthDate: '1987-01-17',
      city: 'Balen',
    });
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const link = [...root.querySelectorAll('a')].find((a) => a.textContent?.trim() === 'Opnieuw')!;

    expect(link.getAttribute('href')).toBe('/');
    link.click();

    expect(navigate).toHaveBeenCalledTimes(1);
    const [url, extras] = navigate.mock.calls[0]!;
    expect(router.serializeUrl(url as ReturnType<Router['parseUrl']>)).toBe('/');
    expect(extras?.state).toEqual({ fresh: true });
    fixture.destroy();
  });

  it('shows its empty state without a profile; "Naar de start" goes straight into the form', () => {
    const { fixture, root } = render({});

    expect(root.querySelector('#empty-title')?.textContent?.trim()).toBe('Nog geen geluksbericht');
    expect(root.querySelector('.lead')?.textContent).toContain('Vul eerst je naam');

    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const link = [...root.querySelectorAll('a')].find(
      (a) => a.textContent?.trim() === 'Naar de start',
    )!;
    link.click();

    const [url, extras] = navigate.mock.calls[0]!;
    expect(router.serializeUrl(url as ReturnType<Router['parseUrl']>)).toBe('/');
    expect(extras?.state).toEqual({ toForm: true });
    fixture.destroy();
  });

  it('a link fills and saves the profile, so the start form has it too; the head shows the name', () => {
    const { fixture, root } = render({
      name: 'Wesley',
      birthDate: '1987-01-17',
      city: 'Bergen, Nederland',
    });

    const saved = { name: 'Wesley', birthDate: '1987-01-17', city: 'Bergen, Nederland' };
    expect(TestBed.inject(ProfileStore).last()).toEqual(saved);
    expect(JSON.parse(localStorage.getItem('jiri.profile')!)).toEqual(saved);
    expect(TestBed.inject(StartDraft).profile()).toEqual(saved);
    expect(root.querySelector('.lead')?.textContent).toContain('uit Bergen');
    expect(root.querySelector('.lead')?.textContent).not.toContain('Nederland');
    fixture.destroy();
  });
});
