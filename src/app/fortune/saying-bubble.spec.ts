import { TestBed } from '@angular/core/testing';
import { ChinaApi } from '../api/china-api';
import type { Saying } from '../api/china.models';
import { SayingBubble } from './saying-bubble';

const tiger: Saying[] = [
  { animal: 'tiger', kind: 'quote', text: 'Wie de berg niet op durft, ziet het dal nooit.' },
  { animal: 'tiger', kind: 'quote', text: 'Moed is een stap vooruit.' },
  { animal: 'tiger', kind: 'quote', text: 'Een tijger maakt zelf de weg.' },
  { animal: 'tiger', kind: 'feature', text: 'Tijgers nemen graag de leiding.' },
  { animal: 'tiger', kind: 'feature', text: 'Een Tijger komt op voor wie zwakker staat.' },
  { animal: 'tiger', kind: 'feature', text: 'Tijgers zoeken altijd een nieuwe uitdaging.' },
];

describe('SayingBubble', () => {
  let sayings: ReturnType<typeof vi.fn<ChinaApi['sayings']>>;

  beforeEach(() => {
    // The real client with its shuffled stack; only the request for the list is faked.
    sayings = vi.fn<ChinaApi['sayings']>().mockResolvedValue(tiger.map((s) => ({ ...s })));
    vi.spyOn(TestBed.inject(ChinaApi), 'sayings').mockImplementation(sayings);
  });

  async function render(initial = tiger[4]!) {
    const fixture = TestBed.createComponent(SayingBubble);
    fixture.componentRef.setInput('animal', 'tiger');
    fixture.componentRef.setInput('initial', { ...initial });
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const text = () => root.querySelector('[aria-live="polite"]')?.textContent?.trim() ?? '';
    const button = Array.from(root.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Nieuwe wijsheid'),
    )!;
    const more = async () => {
      button.click();
      await fixture.whenStable();
      return text();
    };
    return { fixture, root, text, more };
  }

  it('starts with the wisdom of the horoscope, in a live region', async () => {
    const { text } = await render();

    expect(text()).toBe(tiger[4]!.text);
    expect(sayings).not.toHaveBeenCalled();
  });

  it('shows every wisdom of the animal before any comes back', async () => {
    const { text, more } = await render();
    const shown = [text()];
    for (let i = 0; i < 7; i++) {
      shown.push(await more());
    }

    expect(new Set(shown.slice(0, 6)).size).toBe(6);
    expect(new Set(shown.slice(0, 6))).toEqual(new Set(tiger.map((s) => s.text)));
    for (let i = 1; i < shown.length; i++) {
      expect(shown[i]).not.toBe(shown[i - 1]);
    }
    // The list is loaded once; every next wisdom comes from the stack.
    expect(sayings).toHaveBeenCalledTimes(1);
    expect(sayings).toHaveBeenCalledWith('tiger', expect.any(AbortSignal));
  });

  it('names a characteristic as such', async () => {
    const { root } = await render(tiger[3]);

    expect(root.querySelector('h2')?.textContent).toContain('Eigenschap van je dier');
  });

  it('starts again from the saying of a new horoscope', async () => {
    const { fixture, text, more } = await render();
    await more();
    fixture.componentRef.setInput('initial', { ...tiger[0]! });
    await fixture.whenStable();

    expect(text()).toBe(tiger[0]!.text);
  });

  it('keeps the wisdom on screen and shows an alert when the list cannot be loaded', async () => {
    sayings.mockRejectedValueOnce(new Error('weg'));
    const { root, text, more } = await render();
    await more();

    expect(text()).toBe(tiger[4]!.text);
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('Er ging iets mis');
  });
});
