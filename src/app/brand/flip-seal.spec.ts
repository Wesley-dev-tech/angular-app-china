import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Animal } from '../api/china.models';
import { FlipSeal, FlipTrigger, TOUCH_SHOW_MS } from './flip-seal';

const HORSE = {
  key: 'horse',
  name: 'Paard',
  hanzi: '马',
  pinyin: 'mǎ',
  emoji: '*',
} as Animal;

/** A tile with a seal inside, as on Dierenriem and the start page, and a seal on its own. */
@Component({
  imports: [FlipSeal, FlipTrigger],
  template: `
    <button type="button" class="tile" appFlipTrigger>
      <app-flip-seal [animal]="animal" [size]="40" />
      Paard
    </button>
    <app-flip-seal class="alone" [animal]="animal" [size]="72" [flipped]="turned()" />
  `,
})
class Host {
  readonly animal = HORSE;
  readonly turned = signal(false);
}

/** A pointer event as the browser sends it; the test DOM has no PointerEvent of its own. */
function pointer(type: string, pointerType = 'mouse', x = 0): Event {
  const event = new Event(type);
  Object.defineProperties(event, {
    pointerType: { value: pointerType },
    clientX: { value: x },
    clientY: { value: 0 },
  });
  return event;
}

describe('FlipSeal', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const tile = root.querySelector<HTMLElement>('.tile')!;
    const seal = tile.querySelector<HTMLElement>('app-flip-seal')!;
    return { fixture, root, tile, seal };
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  it('has the seal on the front and the animal on the back, both hidden from screen readers', async () => {
    const { tile, seal } = await render();

    expect(seal.getAttribute('aria-hidden')).toBe('true');
    expect(seal.querySelector('.flip app-animal-picture')).not.toBeNull();
    expect(seal.querySelector('.flip .back')?.textContent?.trim()).toBe('*');
    // The button keeps its own name.
    expect(tile.textContent?.replace('*', '').trim()).toContain('Paard');
    expect(seal.classList).not.toContain('flipped');
  });

  it('keeps its size: the seal is as large as asked', async () => {
    const { root, seal } = await render();

    expect(seal.style.getPropertyValue('--seal')).toBe('40px');
    expect(root.querySelector<HTMLElement>('.alone')!.style.getPropertyValue('--seal')).toBe('72px');
  });

  it('turns over while the mouse is over the trigger and back when it leaves', async () => {
    const { fixture, tile, seal } = await render();

    tile.dispatchEvent(pointer('pointerenter'));
    fixture.detectChanges();
    expect(tile.classList).toContain('flipped');
    expect(seal.classList).toContain('flipped');

    tile.dispatchEvent(pointer('pointerleave'));
    fixture.detectChanges();
    expect(seal.classList).not.toContain('flipped');
  });

  it('turns over for a moment after a tap, then back by itself', async () => {
    const { fixture, tile, seal } = await render();
    vi.useFakeTimers();

    // A finger also sends pointerenter and pointerleave: those do not decide here.
    tile.dispatchEvent(pointer('pointerenter', 'touch'));
    tile.dispatchEvent(pointer('pointerdown', 'touch'));
    tile.dispatchEvent(pointer('pointerup', 'touch'));
    tile.dispatchEvent(pointer('pointerleave', 'touch'));
    fixture.detectChanges();
    expect(seal.classList).toContain('flipped');

    vi.advanceTimersByTime(TOUCH_SHOW_MS - 100);
    fixture.detectChanges();
    expect(seal.classList).toContain('flipped');

    vi.advanceTimersByTime(100);
    fixture.detectChanges();
    expect(seal.classList).not.toContain('flipped');
  });

  it('does not turn over when a finger rests on the tile (a long press)', async () => {
    const { fixture, tile, seal } = await render();
    vi.useFakeTimers();

    tile.dispatchEvent(pointer('pointerdown', 'touch'));
    vi.advanceTimersByTime(800);
    fixture.detectChanges();
    expect(seal.classList).not.toContain('flipped');

    tile.dispatchEvent(pointer('pointerup', 'touch'));
    fixture.detectChanges();
    expect(seal.classList).not.toContain('flipped');
  });

  it('does not turn over when a swipe starts on the tile', async () => {
    const { fixture, tile, seal } = await render();

    tile.dispatchEvent(pointer('pointerdown', 'touch', 0));
    tile.dispatchEvent(pointer('pointerup', 'touch', -90));
    fixture.detectChanges();

    expect(seal.classList).not.toContain('flipped');
  });

  it('a mouse press does not start the touch timer', async () => {
    const { fixture, tile, seal } = await render();
    vi.useFakeTimers();

    tile.dispatchEvent(pointer('pointerenter'));
    tile.dispatchEvent(pointer('pointerdown'));
    vi.advanceTimersByTime(TOUCH_SHOW_MS * 2);
    fixture.detectChanges();

    expect(seal.classList).toContain('flipped');
  });

  it('turns over on keyboard focus (focus-visible), not on the focus of a click', async () => {
    const { fixture, tile, seal } = await render();
    let keyboard = false;
    const matches = tile.matches.bind(tile);
    vi.spyOn(tile, 'matches').mockImplementation((s: string) =>
      s === ':focus-visible' ? keyboard : matches(s),
    );

    tile.focus();
    fixture.detectChanges();
    expect(seal.classList).not.toContain('flipped');
    tile.blur();

    keyboard = true;
    tile.focus();
    fixture.detectChanges();
    expect(seal.classList).toContain('flipped');

    tile.blur();
    fixture.detectChanges();
    expect(seal.classList).not.toContain('flipped');
  });

  it('turns over without a trigger when `flipped` is set', async () => {
    const { fixture, root } = await render();
    const alone = root.querySelector<HTMLElement>('.alone')!;

    fixture.componentInstance.turned.set(true);
    fixture.detectChanges();

    expect(alone.classList).toContain('flipped');
  });

  it('with "reduce motion" it does not turn: the back fades in instead', async () => {
    await render();

    const reduceRules = Array.from(document.styleSheets)
      .flatMap((sheet) => Array.from(sheet.cssRules))
      .filter(
        (rule): rule is CSSMediaRule =>
          rule instanceof CSSMediaRule && rule.conditionText.includes('reduce'),
      )
      .flatMap((media) => Array.from(media.cssRules) as CSSStyleRule[]);
    const turned = reduceRules.find((r) => /\.flipped[^,]*\.flip/.test(r.selectorText));
    expect(turned?.style.transform).toBe('none');
    expect(turned?.style.transition).toBe('none');
    const shown = reduceRules.find((r) => /\.flipped[^,]*\.back/.test(r.selectorText));
    expect(shown?.style.opacity).toBe('1');
  });
});
