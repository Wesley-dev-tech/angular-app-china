import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ChinaApi } from '../api/china-api';
import { ProfileStore } from '../profile/profile.store';
import { FortunePage } from './fortune-page';

function stub(name: 'share' | 'clipboard', value: unknown): void {
  Object.defineProperty(navigator, name, { value, configurable: true });
}

/** Lets the click handler (async: share sheet, clipboard) finish, then renders. */
async function settle(fixture: ComponentFixture<FortunePage>): Promise<void> {
  for (let i = 0; i < 5; i++) await Promise.resolve();
  fixture.detectChanges();
}

describe('FortunePage, "Delen" in the page head', () => {
  let fixture: ComponentFixture<FortunePage>;
  let button: HTMLButtonElement;
  let live: HTMLElement;
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    // Not in jsdom: the share card scrolls into view and asks about reduced motion.
    Element.prototype.scrollIntoView = scrollIntoView;
    scrollIntoView.mockClear();
    window.matchMedia = vi.fn().mockReturnValue({ matches: false });
    const pending = () => new Promise(() => undefined);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ChinaApi, useValue: { horoscope: vi.fn(pending), weather: vi.fn(pending) } },
        { provide: ProfileStore, useValue: { remember: vi.fn(), last: signal(null) } },
      ],
    });
    fixture = TestBed.createComponent(FortunePage);
    fixture.componentRef.setInput('name', 'Wesley');
    fixture.componentRef.setInput('birthDate', '1987-01-17');
    fixture.componentRef.setInput('city', 'Balen');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    button = root.querySelector<HTMLButtonElement>('.head .btn-primary')!;
    live = root.querySelector<HTMLElement>('.head [aria-live="polite"]')!;
  });

  afterEach(() => {
    fixture.destroy();
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('opens the share sheet with the same message as the share card', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    stub('share', share);

    button.click();
    await settle(fixture);

    expect(share).toHaveBeenCalledTimes(1);
    const data = share.mock.calls[0]![0] as ShareData;
    expect(data.title).toBe('JiRi');
    expect(data.text).toContain('Ontdek jouw dier en je weer op JiRi');
    expect(`${data.title} ${data.text}`).not.toMatch(/\p{Script=Han}/u);
    expect(decodeURIComponent(data.url!)).toContain(
      '/horoscoop?name=Wesley&birthDate=1987-01-17&city=Balen',
    );
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('copies the link without a share sheet and says so', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stub('clipboard', { writeText });

    button.click();
    await settle(fixture);

    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('/horoscoop?name=Wesley'));
    expect(button.textContent?.trim()).toBe('Gekopieerd');
    expect(live.textContent).toContain('Link gekopieerd');
  });

  it('shows no error and copies nothing when the share sheet is closed (AbortError)', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stub('share', vi.fn().mockRejectedValue(new DOMException('closed', 'AbortError')));
    stub('clipboard', { writeText });

    button.click();
    await settle(fixture);

    expect(writeText).not.toHaveBeenCalled();
    expect(button.textContent?.trim()).toBe('Delen');
    expect(live.textContent?.trim()).toBe('');
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('brings the share card into view when copying fails too', async () => {
    stub('clipboard', { writeText: vi.fn().mockRejectedValue(new Error('denied')) });

    button.click();
    await settle(fixture);

    expect(scrollIntoView).toHaveBeenCalled();
    expect(button.textContent?.trim()).toBe('Delen');
  });
});
