import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ShareService } from './share.service';

const wesley = { name: 'Wesley', birthDate: '1987-01-17', city: 'Balen' };

function stub(name: 'share' | 'clipboard', value: unknown): void {
  Object.defineProperty(navigator, name, { value, configurable: true });
}

describe('ShareService', () => {
  let sharer: ShareService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    sharer = TestBed.inject(ShareService);
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('builds one message: the name of the app, the headline and the link to this result', () => {
    const message = sharer.message(wesley, 'Wesley is een Tijger (虎)');

    expect(message.title).toBe('吉日 JiRi');
    expect(message.text).toBe('Wesley is een Tijger (虎). Ontdek jouw dier en je weer op 吉日 JiRi:');
    expect(new URL(message.url).pathname).toBe('/horoscoop');
    expect(new URL(message.url).searchParams.get('birthDate')).toBe('1987-01-17');
  });

  it('opens the share sheet with that message', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    stub('share', share);
    const message = sharer.message(wesley);

    expect(await sharer.shareOrCopy(message)).toBe('shared');
    expect(share).toHaveBeenCalledWith(message);
  });

  it('treats a closed share sheet (AbortError) as a choice, not an error', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stub('share', vi.fn().mockRejectedValue(new DOMException('closed', 'AbortError')));
    stub('clipboard', { writeText });

    expect(await sharer.shareOrCopy(sharer.message(wesley))).toBe('cancelled');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('copies the link without a share sheet, or when the sheet is not allowed', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stub('clipboard', { writeText });
    const message = sharer.message(wesley);

    expect(await sharer.shareOrCopy(message)).toBe('copied');
    stub('share', vi.fn().mockRejectedValue(new DOMException('no', 'NotAllowedError')));
    expect(await sharer.shareOrCopy(message)).toBe('copied');
    expect(writeText).toHaveBeenCalledWith(message.url);
  });

  it('fails only when copying fails too', async () => {
    stub('clipboard', { writeText: vi.fn().mockRejectedValue(new Error('denied')) });

    expect(await sharer.shareOrCopy(sharer.message(wesley))).toBe('failed');
  });
});
