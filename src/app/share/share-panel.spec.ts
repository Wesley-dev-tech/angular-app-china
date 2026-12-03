import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PAGE_LOADER } from '../pwa/app-updates';
import { FACEBOOK_APP_ID } from './share-links';
import { APP_WAIT_MS, SharePanel } from './share-panel';

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';

const pages = { reload: vi.fn(), load: vi.fn() };

function stub(name: 'clipboard' | 'userAgent', value: unknown): void {
  Object.defineProperty(navigator, name, { value, configurable: true });
}

function create(): ComponentFixture<SharePanel> {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: PAGE_LOADER, useValue: pages }],
  });
  const fixture = TestBed.createComponent(SharePanel);
  fixture.componentRef.setInput('profile', {
    name: 'Wesley',
    birthDate: '1987-01-17',
    city: 'Balen',
  });
  fixture.componentRef.setInput('headline', 'Wesley is een Tijger');
  fixture.detectChanges();
  return fixture;
}

function render(): HTMLElement {
  return create().nativeElement as HTMLElement;
}

/** The Messenger button: the last `button` in the row (the networks after it are links). */
function messengerButton(root: HTMLElement): HTMLButtonElement {
  return [...root.querySelectorAll<HTMLButtonElement>('.actions button')].at(-1)!;
}

/** Lets the click handler (async: clipboard) finish, then renders. */
async function settle(fixture: ComponentFixture<SharePanel>): Promise<void> {
  for (let i = 0; i < 5; i++) await Promise.resolve();
  fixture.detectChanges();
}

describe('SharePanel', () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'clipboard');
    Reflect.deleteProperty(navigator, 'userAgent');
    delete (document as { visibilityState?: unknown }).visibilityState;
    pages.load.mockClear();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('puts all buttons in one row, the networks last', () => {
    const row = render().querySelector('.actions')!;
    const buttons = [...row.children];

    expect(buttons.every((b) => b.classList.contains('btn'))).toBe(true);
    expect(buttons.slice(-4).map((b) => b.getAttribute('title'))).toEqual([
      'Delen via Messenger',
      'Delen via WhatsApp',
      'Delen via Facebook',
      'Delen via LinkedIn',
    ]);
    expect(buttons.filter((b) => b.classList.contains('btn-primary'))).toHaveLength(1);
  });

  it('gives every button an icon and a text label', () => {
    const labels = [...render().querySelectorAll('.actions .btn')].map((b) => {
      expect(b.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
      return b.querySelector('.label')?.textContent?.trim();
    });

    expect(labels.slice(-4)).toEqual(['Messenger', 'WhatsApp', 'Facebook', 'LinkedIn']);
  });

  it('has no button to copy the link any more', () => {
    const row = render().querySelector('.actions')!;

    expect(row.textContent).not.toContain('Link kopiëren');
    expect(row.querySelector('[title="Link kopiëren"]')).toBeNull();
  });

  it('names the networks with their visible text in it (label in name)', () => {
    const links = [...render().querySelectorAll<HTMLAnchorElement>('.actions a')];

    expect(links).toHaveLength(3);
    for (const a of links) {
      const text = a.querySelector('.label')!.textContent!.trim();
      expect(a.getAttribute('aria-label')).toBe(`Delen via ${text} (opent in een nieuw venster)`);
      expect(a.title).toBe(`Delen via ${text}`);
      expect(a.target).toBe('_blank');
      expect(a.rel).toContain('noopener');
    }
  });

  it('names the Messenger button like the networks: a new window on a computer, the app on a phone', () => {
    const onComputer = messengerButton(render());

    expect(onComputer.querySelector('.label')?.textContent?.trim()).toBe('Messenger');
    expect(onComputer.title).toBe('Delen via Messenger');
    expect(onComputer.getAttribute('aria-label')).toBe(
      'Delen via Messenger (opent in een nieuw venster)',
    );

    TestBed.resetTestingModule();
    stub('userAgent', IPHONE);
    const onPhone = messengerButton(render());

    expect(onPhone.title).toBe('Delen via Messenger');
    expect(onPhone.getAttribute('aria-label')).toBe('Delen via Messenger');
  });

  it('links each network to its own share address with this result', () => {
    const hrefs = [...render().querySelectorAll<HTMLAnchorElement>('.actions a')].map(
      (a) => a.href,
    );

    expect(hrefs[0]).toMatch(/^https:\/\/wa\.me\//);
    expect(hrefs[1]).toMatch(/^https:\/\/www\.facebook\.com\//);
    expect(hrefs[2]).toMatch(/^https:\/\/www\.linkedin\.com\/sharing\/share-offsite\/\?url=/);
    for (const href of hrefs) {
      expect(decodeURIComponent(href)).toContain('/horoscoop?name=Wesley');
    }
  });

  it("Messenger on a computer: opens Facebook's send dialog with the link, nothing to paste", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    stub('clipboard', { writeText });
    const fixture = create();
    const root = fixture.nativeElement as HTMLElement;

    messengerButton(root).click();
    await settle(fixture);

    expect(open).toHaveBeenCalledTimes(1);
    const dialog = new URL(open.mock.calls[0]![0] as string);
    expect(dialog.origin + dialog.pathname).toBe('https://www.facebook.com/dialog/send');
    expect(dialog.searchParams.get('app_id')).toBe(FACEBOOK_APP_ID);
    expect(dialog.searchParams.get('link')).toContain('/horoscoop?name=Wesley');
    expect(writeText).not.toHaveBeenCalled();
    expect(root.querySelector('.status')?.textContent?.trim()).toBe('');
    expect(root.querySelector('.manual')).toBeNull();
  });

  /** The page goes to the background, as it does when another app opens over it. */
  function toBackground(): void {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }

  it('Messenger on a phone: opens the app with the link and says nothing when it opens', async () => {
    vi.useFakeTimers();
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    stub('userAgent', IPHONE);
    stub('clipboard', { writeText: vi.fn().mockResolvedValue(undefined) });
    const fixture = create();
    const root = fixture.nativeElement as HTMLElement;

    messengerButton(root).click();
    await settle(fixture);

    expect(pages.load).toHaveBeenCalledTimes(1);
    const address = pages.load.mock.calls[0]![0] as string;
    expect(address).toMatch(/^fb-messenger:\/\/share\/\?link=/);
    expect(decodeURIComponent(address)).toContain('/horoscoop?name=Wesley');
    expect(open).not.toHaveBeenCalled();
    expect(root.querySelector('.status')?.textContent?.trim()).toBe('');

    // Messenger takes over: this page goes to the background, and stays silent afterwards.
    toBackground();
    vi.advanceTimersByTime(APP_WAIT_MS * 2);
    fixture.detectChanges();

    expect(root.querySelector('.status')?.textContent?.trim()).toBe('');
    expect(root.querySelector('.manual')).toBeNull();
  });

  it('Messenger on a phone: tells where the link is when the app does not open', async () => {
    vi.useFakeTimers();
    stub('userAgent', IPHONE);
    stub('clipboard', { writeText: vi.fn().mockResolvedValue(undefined) });
    const fixture = create();
    const root = fixture.nativeElement as HTMLElement;

    messengerButton(root).click();
    await settle(fixture);
    vi.advanceTimersByTime(APP_WAIT_MS - 1);
    fixture.detectChanges();
    expect(root.querySelector('.status')?.textContent?.trim()).toBe('');

    vi.advanceTimersByTime(1);
    fixture.detectChanges();

    expect(root.querySelector('.status')?.textContent).toContain('Opent Messenger niet?');
    expect(root.querySelector('.status')?.textContent).toContain('De link is gekopieerd');
    expect(root.querySelector('.status')?.classList.contains('failed')).toBe(false);
    expect(root.querySelector('.manual')).toBeNull();
  });

  it('Messenger on a phone: takes the message away when the app opens after all', async () => {
    vi.useFakeTimers();
    stub('userAgent', IPHONE);
    stub('clipboard', { writeText: vi.fn().mockResolvedValue(undefined) });
    const fixture = create();
    const root = fixture.nativeElement as HTMLElement;

    messengerButton(root).click();
    await settle(fixture);
    vi.advanceTimersByTime(APP_WAIT_MS);
    fixture.detectChanges();
    expect(root.querySelector('.status')?.textContent).toContain('Opent Messenger niet?');

    // E.g. the browser asked "Open in Messenger?" and the answer took a while.
    toBackground();
    fixture.detectChanges();

    expect(root.querySelector('.status')?.textContent?.trim()).toBe('');
  });

  it('Messenger on a phone: shows the link to copy by hand when the app does not open and copying is not allowed', async () => {
    vi.useFakeTimers();
    stub('userAgent', IPHONE);
    stub('clipboard', { writeText: vi.fn().mockRejectedValue(new Error('denied')) });
    const fixture = create();
    const root = fixture.nativeElement as HTMLElement;

    messengerButton(root).click();
    await settle(fixture);
    expect(pages.load).toHaveBeenCalledTimes(1);
    expect(root.querySelector('.manual')).toBeNull();

    vi.advanceTimersByTime(APP_WAIT_MS);
    fixture.detectChanges();

    expect(root.querySelector('.status')?.textContent).toContain('Opent Messenger niet?');
    expect(root.querySelector('.status')?.classList.contains('failed')).toBe(false);
    expect(root.querySelector<HTMLInputElement>('.manual')?.value).toContain(
      '/horoscoop?name=Wesley',
    );
  });
});
