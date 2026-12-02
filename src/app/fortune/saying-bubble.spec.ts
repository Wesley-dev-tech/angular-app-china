import { TestBed } from '@angular/core/testing';
import { ChinaApi, type SayingKind } from '../api/china-api';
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
const ofKind = (kind: SayingKind) => tiger.filter((s) => s.kind === kind).map((s) => s.text);

describe('SayingBubble', () => {
  let sayings: ReturnType<typeof vi.fn<ChinaApi['sayings']>>;

  beforeEach(() => {
    // The real client with its shuffled stacks; only the request for a list is faked.
    sayings = vi
      .fn<ChinaApi['sayings']>()
      .mockImplementation(async (_animal, kind) =>
        tiger.filter((s) => s.kind === kind).map((s) => ({ ...s })),
      );
    vi.spyOn(TestBed.inject(ChinaApi), 'sayings').mockImplementation(sayings);
  });

  async function render(initial = tiger[1]!) {
    const fixture = TestBed.createComponent(SayingBubble);
    fixture.componentRef.setInput('animal', 'tiger');
    fixture.componentRef.setInput('initial', { ...initial });
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const box = (title: string) => {
      const section = Array.from(root.querySelectorAll('app-saying-box section')).find(
        (s) => s.querySelector('h2')?.textContent?.trim() === title,
      )!;
      const live = section.querySelector('[aria-live="polite"]')!;
      const text = () => live.textContent?.trim() ?? '';
      const button = section.querySelector('button')!;
      const more = async () => {
        button.click();
        await fixture.whenStable();
        return text();
      };
      return { section, live, text, button, more };
    };
    return {
      fixture,
      root,
      quote: box('Spreuk voor jou'),
      feature: box('Eigenschap van je dier'),
    };
  }

  it('shows a quote card and a feature card, each with its own live region and button', async () => {
    const { root, quote, feature } = await render();

    expect(root.querySelectorAll('section.card')).toHaveLength(2);
    for (const box of [quote, feature]) {
      expect(box.section.getAttribute('aria-labelledby')).toBe(box.section.querySelector('h2')!.id);
      expect(box.live.getAttribute('aria-atomic')).toBe('true');
    }
    expect(quote.button.textContent).toContain('Nieuwe spreuk');
    expect(feature.button.textContent).toContain('Nieuwe eigenschap');
  });

  it('starts the box of its kind with the saying of the horoscope', async () => {
    const { quote, feature } = await render();

    expect(quote.text()).toBe(tiger[1]!.text);
    expect(ofKind('feature')).toContain(feature.text());
    // Only the feature box had to load its list.
    expect(sayings).toHaveBeenCalledTimes(1);
    expect(sayings).toHaveBeenCalledWith('tiger', 'feature', expect.any(AbortSignal));
  });

  it('shows every quote before any comes back, never a feature', async () => {
    const { quote } = await render();
    const shown = [quote.text()];
    for (let i = 0; i < 4; i++) shown.push(await quote.more());

    expect(new Set(shown.slice(0, 3))).toEqual(new Set(ofKind('quote')));
    for (let i = 1; i < shown.length; i++) expect(shown[i]).not.toBe(shown[i - 1]);
  });

  it('shows every feature before any comes back, never a quote', async () => {
    const { feature } = await render();
    const shown = [feature.text()];
    for (let i = 0; i < 4; i++) shown.push(await feature.more());

    expect(new Set(shown.slice(0, 3))).toEqual(new Set(ofKind('feature')));
    for (let i = 1; i < shown.length; i++) expect(shown[i]).not.toBe(shown[i - 1]);
  });

  it('a new quote leaves the feature alone', async () => {
    const { quote, feature } = await render();
    const before = feature.text();
    await quote.more();

    expect(feature.text()).toBe(before);
  });

  it('starts again from the saying of a new horoscope', async () => {
    const { fixture, quote, feature } = await render();
    await quote.more();
    fixture.componentRef.setInput('initial', { ...tiger[4]! });
    await fixture.whenStable();

    expect(feature.text()).toBe(tiger[4]!.text);
    expect(ofKind('quote')).toContain(quote.text());
  });

  it('keeps the saying on screen and shows an alert when the list cannot be loaded', async () => {
    const { quote } = await render();
    sayings.mockRejectedValueOnce(new Error('weg'));
    await quote.more();

    expect(quote.text()).toBe(tiger[1]!.text);
    expect(quote.section.querySelector('[role="alert"]')?.textContent).toContain(
      'Er ging iets mis',
    );
  });
});
