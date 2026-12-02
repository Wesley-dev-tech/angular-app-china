import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form, FormField, validate } from '@angular/forms/signals';
import axe from 'axe-core';
import { ApiError, ChinaApi } from '../../api/china-api';
import type { Place } from '../../api/china.models';
import { CityField, PLACES_DELAY, uniqueLabels } from './city-field';

const place = (name: string, country: string, countryCode = 'BE'): Place => ({
  label: `${name}, ${country}`,
  name,
  country,
  countryCode,
  latitude: 51,
  longitude: 5,
});

const AKEN = place('Aken', 'Duitsland', 'DE');
const BERGEN_BE = place('Bergen', 'België');
const BERGEN_NO = place('Bergen', 'Noorwegen', 'NO');

@Component({
  imports: [CityField, FormField],
  template: `
    <label for="city">Stad</label>
    <app-city-field
      id="city"
      placeholder="bv. Balen"
      describedBy="city-error"
      [formField]="fields.city"
      (commit)="commits.update((n) => n + 1)"
    />
    <p id="city-error">
      @if (fields.city().touched() && fields.city().invalid()) {
        {{ fields.city().errors()[0]?.message }}
      }
    </p>
    <button type="button" id="outside">Ergens anders</button>
  `,
})
class Host {
  readonly model = signal({ city: '' });
  readonly commits = signal(0);
  readonly fields = form(this.model, (p) => {
    validate(p.city, ({ value }) =>
      value().trim() ? null : { kind: 'required', message: 'Vul je stad in.' },
    );
  });
}

function key(target: Element, k: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

describe('CityField', () => {
  let places: ReturnType<typeof vi.fn>;
  let fixture: ComponentFixture<Host>;
  let root: HTMLElement;

  const input = () => root.querySelector<HTMLInputElement>('input[role="combobox"]')!;
  const list = () => root.querySelector<HTMLElement>('[role="listbox"]')!;
  const options = () => [...root.querySelectorAll<HTMLElement>('[role="option"]')];
  const status = () => root.querySelector('[aria-live="polite"].sr-only')!.textContent!.trim();

  beforeEach(() => {
    vi.useFakeTimers();
    places = vi.fn().mockResolvedValue([AKEN, BERGEN_BE, BERGEN_NO]);
    TestBed.configureTestingModule({
      imports: [Host],
      providers: [{ provide: ChinaApi, useValue: { places } }],
    });
    fixture = TestBed.createComponent(Host);
    root = fixture.nativeElement as HTMLElement;
    document.body.append(root);
    fixture.detectChanges();
  });

  afterEach(() => {
    root.remove();
    vi.useRealTimers();
  });

  async function wait(ms: number): Promise<void> {
    await vi.advanceTimersByTimeAsync(ms);
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
  }

  function type(value: string): void {
    input().focus();
    input().value = value;
    input().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  async function openWith(value = 'Be'): Promise<void> {
    type(value);
    await wait(PLACES_DELAY);
  }

  it('has the combobox attributes, closed at first', () => {
    const el = input();
    expect(el.id).toBe('city');
    expect(el.getAttribute('aria-autocomplete')).toBe('list');
    expect(el.getAttribute('aria-expanded')).toBe('false');
    expect(el.getAttribute('aria-controls')).toBe(list().id);
    expect(el.hasAttribute('aria-activedescendant')).toBe(false);
    expect(el.getAttribute('aria-describedby')).toBe('city-error');
    expect(list().hidden).toBe(true);
    // The host does not carry the id a second time.
    expect(root.querySelectorAll('#city')).toHaveLength(1);
  });

  it('asks nothing for 1 character', async () => {
    type('B');
    await wait(PLACES_DELAY * 2);
    expect(places).not.toHaveBeenCalled();
    expect(list().hidden).toBe(true);
  });

  it('opens after 2 characters and 250 ms of quiet, and aborts the call before it', async () => {
    type('Be');
    await wait(PLACES_DELAY / 2);
    expect(places).not.toHaveBeenCalled();

    type('Ber');
    await wait(PLACES_DELAY - 1);
    expect(places).not.toHaveBeenCalled();
    await wait(1);

    expect(places).toHaveBeenCalledTimes(1);
    expect(places).toHaveBeenCalledWith('Ber', expect.any(AbortSignal));
    expect(input().getAttribute('aria-expanded')).toBe('true');
    expect(list().hidden).toBe(false);
    expect(options()).toHaveLength(3);
    expect(status()).toBe('3 suggesties');

    // A running call is aborted when you type on.
    const first = places.mock.calls[0][1] as AbortSignal;
    places.mockReturnValueOnce(new Promise(() => undefined));
    type('Berg');
    await wait(PLACES_DELAY);
    const second = places.mock.calls[1][1] as AbortSignal;
    type('Berge');
    expect(second.aborted).toBe(true);
    expect(first.aborted).toBe(false);
  });

  it('shows the city in bold and the country next to it, also two cities with one name', async () => {
    await openWith();
    const [aken, bergenBe, bergenNo] = options();
    expect(aken.querySelector('.option-name')!.textContent!.trim()).toBe('Aken');
    expect(aken.querySelector('.option-country')!.textContent!.trim()).toBe('Duitsland');
    expect(bergenBe.querySelector('.option-country')!.textContent!.trim()).toBe('België');
    expect(bergenNo.querySelector('.option-country')!.textContent!.trim()).toBe('Noorwegen');
  });

  it('moves with the arrows and chooses with Enter: the field shows the name, the form gets the label', async () => {
    await openWith();
    const el = input();

    expect(key(el, 'ArrowDown').defaultPrevented).toBe(true);
    fixture.detectChanges();
    expect(el.getAttribute('aria-activedescendant')).toBe(options()[0].id);
    expect(options()[0].getAttribute('aria-selected')).toBe('true');

    key(el, 'ArrowDown');
    key(el, 'ArrowDown');
    fixture.detectChanges();
    expect(el.getAttribute('aria-activedescendant')).toBe(options()[2].id);

    key(el, 'ArrowDown');
    fixture.detectChanges();
    expect(el.getAttribute('aria-activedescendant')).toBe(options()[0].id);

    key(el, 'ArrowUp');
    fixture.detectChanges();
    expect(el.getAttribute('aria-activedescendant')).toBe(options()[2].id);

    const enter = key(el, 'Enter');
    fixture.detectChanges();
    expect(enter.defaultPrevented).toBe(true);
    expect(el.value).toBe('Bergen');
    expect(fixture.componentInstance.model().city).toBe('Bergen, Noorwegen');
    expect(fixture.componentInstance.commits()).toBe(1);
    expect(el.getAttribute('aria-expanded')).toBe('false');
    expect(el.hasAttribute('aria-activedescendant')).toBe(false);
  });

  it('chooses with a click, and a press does not take the focus away', async () => {
    await openWith('Ak');
    const down = new Event('pointerdown', { bubbles: true, cancelable: true });
    options()[0].dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);

    options()[0].click();
    fixture.detectChanges();
    expect(input().value).toBe('Aken');
    expect(fixture.componentInstance.model().city).toBe('Aken, Duitsland');
    expect(list().hidden).toBe(true);
  });

  it('drops the chosen label as soon as you type again', async () => {
    await openWith('Ak');
    options()[0].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.model().city).toBe('Aken, Duitsland');

    type('Akens');
    expect(input().value).toBe('Akens');
    expect(fixture.componentInstance.model().city).toBe('Akens');
  });

  it('closes on Escape, and a second Escape keeps the text', async () => {
    await openWith('Ber');
    const el = input();

    expect(key(el, 'Escape').defaultPrevented).toBe(true);
    fixture.detectChanges();
    expect(el.getAttribute('aria-expanded')).toBe('false');
    expect(el.value).toBe('Ber');

    expect(key(el, 'Escape').defaultPrevented).toBe(false);
    fixture.detectChanges();
    expect(el.value).toBe('Ber');
    expect(fixture.componentInstance.model().city).toBe('Ber');
  });

  it('closes on Tab without choosing, and Enter on a closed list is left to the form', async () => {
    await openWith('Ber');
    const el = input();
    key(el, 'ArrowDown');
    key(el, 'Tab');
    fixture.detectChanges();
    expect(el.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.componentInstance.model().city).toBe('Ber');

    expect(key(el, 'Enter').defaultPrevented).toBe(false);
  });

  it('keeps free typing: a city that is not suggested stays in the form', async () => {
    places.mockResolvedValue([]);
    await openWith('Zzyzx');
    expect(status()).toBe('Geen steden gevonden');
    expect(list().hidden).toBe(true);
    expect(fixture.componentInstance.model().city).toBe('Zzyzx');
  });

  it('shows no suggestions and does not break when the API fails', async () => {
    places.mockRejectedValue(new ApiError('Niet gevonden', 404, 'NOT_FOUND'));
    await openWith('Ber');
    expect(list().hidden).toBe(true);
    expect(options()).toHaveLength(0);
    expect(status()).toBe('');
    expect(fixture.componentInstance.model().city).toBe('Ber');

    // The next try works again.
    places.mockResolvedValue([AKEN]);
    await openWith('Ak');
    expect(options()).toHaveLength(1);
    expect(status()).toBe('1 suggestie');
  });

  it('marks the field as touched when you leave it, so the error shows', async () => {
    input().focus();
    input().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    fixture.detectChanges();
    expect(input().getAttribute('aria-invalid')).toBe('true');
    expect(root.querySelector('#city-error')!.textContent!.trim()).toBe('Vul je stad in.');
  });

  it('shows a value set from outside, e.g. a saved profile, with only the name of a label', () => {
    fixture.componentInstance.model.set({ city: 'Gent' });
    fixture.detectChanges();
    expect(input().value).toBe('Gent');

    fixture.componentInstance.model.set({ city: 'Bergen, Nederland' });
    fixture.detectChanges();
    expect(input().value).toBe('Bergen');
    expect(fixture.componentInstance.model().city).toBe('Bergen, Nederland');
  });

  it('closes the list and stops a waiting search when the form is cleared', async () => {
    await openWith('Ber');
    expect(list().hidden).toBe(false);
    type('Berg');
    fixture.componentInstance.model.set({ city: '' });
    fixture.detectChanges();
    await wait(PLACES_DELAY * 2);

    expect(list().hidden).toBe(true);
    expect(input().value).toBe('');
    expect(places).toHaveBeenCalledTimes(1);
    expect(status()).toBe('');
  });

  it('passes axe with the list open', async () => {
    vi.useRealTimers();
    type('Be');
    await new Promise((r) => setTimeout(r, PLACES_DELAY + 50));
    fixture.detectChanges();
    key(input(), 'ArrowDown');
    fixture.detectChanges();
    expect(list().hidden).toBe(false);
    const result = await axe.run(root);
    expect(result.violations.map((v) => v.id)).toEqual([]);
  });
});

describe('uniqueLabels', () => {
  it('drops only the same label twice, the first one stays', () => {
    const again = { ...AKEN, latitude: 1 };
    expect(uniqueLabels([AKEN, BERGEN_BE, again, BERGEN_NO])).toEqual([
      AKEN,
      BERGEN_BE,
      BERGEN_NO,
    ]);
  });
});
