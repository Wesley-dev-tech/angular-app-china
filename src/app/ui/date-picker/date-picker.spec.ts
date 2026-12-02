import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form, FormField, validate } from '@angular/forms/signals';
import axe from 'axe-core';
import { DatePicker } from './date-picker';

@Component({
  imports: [DatePicker],
  template: `
    <label id="bd-label" for="bd">Geboortedatum</label>
    <app-date-picker
      id="bd"
      labelledBy="bd-label"
      describedBy="bd-error"
      [(value)]="value"
      [minDate]="min()"
      [maxDate]="max()"
      (touch)="touches.update((n) => n + 1)"
    />
    <p id="bd-error"></p>
    <button type="button" id="outside">Ergens anders</button>
  `,
})
class PlainHost {
  readonly value = signal('');
  readonly min = signal<string | undefined>('1900-01-01');
  readonly max = signal<string | undefined>('2026-12-02');
  readonly touches = signal(0);
}

@Component({
  imports: [DatePicker, FormField],
  template: `
    <app-date-picker id="birth" [formField]="fields.birthDate" />
    <button type="button" id="elsewhere">Ergens anders</button>
  `,
})
class FormHost {
  readonly model = signal({ birthDate: '' });
  readonly fields = form(this.model, (p) => {
    validate(p.birthDate, ({ value }) =>
      !value()
        ? { kind: 'required', message: 'Kies je geboortedatum.' }
        : /^\d{4}-\d{2}-\d{2}$/.test(value())
          ? null
          : { kind: 'date', message: 'Dit is geen bestaande datum.' },
    );
  });
}

/** Types text into the field one character at a time, as a keyboard does. */
function typeInto(field: HTMLInputElement, text: string): void {
  for (const ch of text) {
    field.value += ch;
    field.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: ch, bubbles: true }));
  }
}

function key(target: Element | null, k: string, init: KeyboardEventInit = {}): void {
  target?.dispatchEvent(
    new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }),
  );
}

describe('DatePicker', () => {
  let fixture: ComponentFixture<PlainHost>;
  let root: HTMLElement;

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const trigger = () => root.querySelector<HTMLButtonElement>('button.trigger')!;
  const field = () => root.querySelector<HTMLInputElement>('input.text')!;
  const dialog = () => root.querySelector<HTMLElement>('[role="dialog"]');
  const focused = () => document.activeElement as HTMLElement | null;

  async function open(): Promise<void> {
    trigger().click();
    await settle();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(PlainHost);
    root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    await settle();
  });

  afterEach(() => root.remove());

  it('renders a labelled text field with a format hint and a calendar button', () => {
    // The id sits on the text field only (so <label for> works), not on the host as well.
    expect(document.getElementById('bd')).toBe(field());
    expect(root.querySelectorAll('#bd').length).toBe(1);
    expect(field().labels?.[0]?.textContent).toBe('Geboortedatum');
    expect(field().placeholder).toBe('dd-mm-jjjj');
    expect(field().getAttribute('inputmode')).toBe('numeric');
    const [hint, error] = field().getAttribute('aria-describedby')!.split(' ');
    expect(document.getElementById(hint!)?.textContent).toBe(
      'Typ dd-mm-jjjj of kies in de kalender',
    );
    expect(error).toBe('bd-error');
    expect(trigger().getAttribute('aria-label')).toBe('Kalender openen');
    expect(trigger().getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('shows the value as dd-mm-jjjj', async () => {
    fixture.componentInstance.value.set('1990-05-12');
    await settle();
    expect(field().value).toBe('12-05-1990');
  });

  it('puts the dashes in while typing digits: 17011987 becomes 17-01-1987', async () => {
    typeInto(field(), '170');
    expect(field().value).toBe('17-0');
    typeInto(field(), '11987');
    await settle();
    expect(field().value).toBe('17-01-1987');
    expect(fixture.componentInstance.value()).toBe('1987-01-17');
  });

  it('accepts / . and spaces and writes the date as 17-01-1987 when the field is left', async () => {
    for (const typed of ['17/01/1987', '17.01.1987', '17 1 1987', '17/1/1987']) {
      field().value = '';
      field().dispatchEvent(new InputEvent('input', { inputType: 'deleteContent' }));
      field().focus();
      typeInto(field(), typed);
      root.querySelector<HTMLButtonElement>('#outside')!.focus();
      await settle();
      expect(field().value).toBe('17-01-1987');
      expect(fixture.componentInstance.value()).toBe('1987-01-17');
    }
  });

  it('keeps a date that does not exist as typed, so the form can report it', async () => {
    field().focus();
    typeInto(field(), '31021990');
    root.querySelector<HTMLButtonElement>('#outside')!.focus();
    await settle();
    expect(field().value).toBe('31-02-1990');
    expect(fixture.componentInstance.value()).toBe('31-02-1990');
    expect(fixture.componentInstance.touches()).toBeGreaterThan(0);
  });

  it('opens on the years around 1990 when empty and focuses a year', async () => {
    await open();
    expect(dialog()).not.toBeNull();
    expect(dialog()!.getAttribute('aria-label')).toBe('Kies je geboortedatum');
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(focused()?.textContent?.trim()).toBe('1990');
    expect(root.querySelectorAll('.pick').length).toBe(12);
  });

  it('drills down from year to month to day with the keyboard and emits the ISO value', async () => {
    await open();
    key(focused(), 'ArrowRight'); // 1991
    await settle();
    expect(focused()?.textContent?.trim()).toBe('1991');
    key(focused(), 'Enter'); // months of 1991
    await settle();
    expect(focused()?.textContent?.trim()).toBe('jan');
    key(focused(), 'ArrowDown'); // jan + 4 = mei
    await settle();
    expect(focused()?.textContent?.trim()).toBe('mei');
    key(focused(), 'Enter'); // days of mei 1991
    await settle();
    expect(root.querySelector('[aria-live="polite"]')?.textContent?.trim()).toBe('mei 1991');
    expect(focused()?.getAttribute('aria-label')).toBe('woensdag 1 mei 1991');
    key(focused(), 'ArrowDown'); // 8 mei
    await settle();
    key(focused(), 'ArrowRight'); // 9 mei
    await settle();
    key(focused(), 'Enter');
    await settle();
    expect(fixture.componentInstance.value()).toBe('1991-05-09');
    expect(fixture.componentInstance.touches()).toBeGreaterThan(0);
    expect(dialog()).toBeNull();
    expect(focused()).toBe(trigger());
    // The pick fills the text field.
    expect(field().value).toBe('09-05-1991');
  });

  it('opens on the month of the value with that day selected and focused', async () => {
    fixture.componentInstance.value.set('1990-05-12');
    await settle();
    await open();
    expect(focused()?.textContent?.trim()).toBe('12');
    expect(focused()?.closest('td')?.getAttribute('aria-selected')).toBe('true');
    expect(root.querySelectorAll('thead abbr[title="maandag"]').length).toBe(1);
  });

  it('moves by week, week edges, month and year', async () => {
    fixture.componentInstance.value.set('1990-05-12'); // a Saturday
    await settle();
    await open();
    key(focused(), 'Home');
    await settle();
    expect(focused()?.getAttribute('aria-label')).toBe('maandag 7 mei 1990');
    key(focused(), 'End');
    await settle();
    expect(focused()?.getAttribute('aria-label')).toBe('zondag 13 mei 1990');
    key(focused(), 'PageDown');
    await settle();
    expect(focused()?.getAttribute('aria-label')).toBe('woensdag 13 juni 1990');
    key(focused(), 'PageUp', { shiftKey: true });
    await settle();
    expect(focused()?.getAttribute('aria-label')).toBe('dinsdag 13 juni 1989');
    key(focused(), 'ArrowUp');
    await settle();
    expect(focused()?.getAttribute('aria-label')).toBe('dinsdag 6 juni 1989');
  });

  it('closes on Escape and puts the focus back on the trigger', async () => {
    await open();
    key(focused(), 'Escape');
    await settle();
    expect(dialog()).toBeNull();
    expect(focused()).toBe(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('closes on a click outside', async () => {
    await open();
    root.querySelector('#outside')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await settle();
    expect(dialog()).toBeNull();
  });

  it('respects min and max', async () => {
    fixture.componentInstance.min.set('1990-05-10');
    fixture.componentInstance.max.set('1990-05-20');
    fixture.componentInstance.value.set('1990-05-12');
    await settle();
    await open();
    const day = (d: number) =>
      Array.from(root.querySelectorAll<HTMLButtonElement>('.day')).find(
        (b) => b.textContent?.trim() === String(d),
      )!;
    expect(day(9).disabled).toBe(true);
    expect(day(10).disabled).toBe(false);
    expect(day(20).disabled).toBe(false);
    expect(day(21).disabled).toBe(true);
    expect(root.querySelector<HTMLButtonElement>('[aria-label="Vorige maand"]')!.disabled).toBe(
      true,
    );
    expect(root.querySelector<HTMLButtonElement>('[aria-label="Volgende maand"]')!.disabled).toBe(
      true,
    );
    // Moving past max stops at max.
    key(focused(), 'PageDown');
    await settle();
    expect(focused()?.textContent?.trim()).toBe('20');
    // A click on a disabled day changes nothing.
    day(21).click();
    await settle();
    expect(fixture.componentInstance.value()).toBe('1990-05-12');
  });

  it('has no AXE violations, closed and open (years and days)', async () => {
    // jsdom has no layout, so AXE cannot measure colour contrast here.
    const check = async () => {
      const result = await axe.run(root, { rules: { 'color-contrast': { enabled: false } } });
      return result.violations.map((v) => `${v.id}: ${v.nodes.length}`);
    };
    expect(await check()).toEqual([]);
    await open();
    expect(await check()).toEqual([]);
    key(focused(), 'Escape');
    fixture.componentInstance.value.set('1990-05-12');
    await settle();
    await open();
    expect(await check()).toEqual([]);
  });

  it('switches views with the heading button', async () => {
    fixture.componentInstance.value.set('1990-05-12');
    await settle();
    await open();
    root.querySelector<HTMLButtonElement>('.switch-btn')!.click();
    await settle();
    expect(focused()?.textContent?.trim()).toBe('mei');
    root.querySelector<HTMLButtonElement>('.switch-btn')!.click();
    await settle();
    expect(focused()?.textContent?.trim()).toBe('1990');
  });
});

describe('DatePicker with Signal Forms', () => {
  let fixture: ComponentFixture<FormHost>;
  let root: HTMLElement;
  let field: HTMLInputElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(FormHost);
    root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    await fixture.whenStable();
    field = root.querySelector<HTMLInputElement>('input.text')!;
  });

  afterEach(() => root.remove());

  it('writes the field, mirrors invalid + touched and focuses the text field', async () => {
    const host = fixture.componentInstance;

    expect(field.hasAttribute('aria-invalid')).toBe(false);
    host.fields.birthDate().markAsTouched();
    await fixture.whenStable();
    expect(field.getAttribute('aria-invalid')).toBe('true');

    host.fields.birthDate().focusBoundControl();
    expect(document.activeElement).toBe(field);

    host.model.set({ birthDate: '1984-02-29' });
    await fixture.whenStable();
    expect(field.value).toBe('29-02-1984');
    expect(field.hasAttribute('aria-invalid')).toBe(false);
  });

  it('reports a date that does not exist only after the field is left', async () => {
    field.focus();
    typeInto(field, '31021990');
    await fixture.whenStable();
    expect(field.hasAttribute('aria-invalid')).toBe(false);

    root.querySelector<HTMLButtonElement>('#elsewhere')!.focus();
    await fixture.whenStable();
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(fixture.componentInstance.fields.birthDate().errors()[0]?.message).toBe(
      'Dit is geen bestaande datum.',
    );
  });

  it('gives the form the ISO date once a real date is typed', async () => {
    field.focus();
    typeInto(field, '29021984');
    await fixture.whenStable();
    expect(fixture.componentInstance.model().birthDate).toBe('1984-02-29');
  });
});
