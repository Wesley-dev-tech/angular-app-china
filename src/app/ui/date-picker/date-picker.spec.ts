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
  template: `<app-date-picker id="birth" [formField]="fields.birthDate" />`,
})
class FormHost {
  readonly model = signal({ birthDate: '' });
  readonly fields = form(this.model, (p) => {
    validate(p.birthDate, ({ value }) =>
      value() ? null : { kind: 'required', message: 'Kies je geboortedatum.' },
    );
  });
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

  it('renders a labelled trigger with the placeholder', () => {
    expect(trigger().textContent).toContain('Kies je geboortedatum');
    expect(trigger().getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(trigger().getAttribute('aria-describedby')).toBe('bd-error');
    // The id sits on the button only (so <label for> works), not on the host as well.
    expect(document.getElementById('bd')).toBe(trigger());
    expect(root.querySelectorAll('#bd').length).toBe(1);
    expect(trigger().getAttribute('aria-labelledby')).toMatch(/^bd-label date-picker-\d+-value$/);
  });

  it('shows the value as a long Dutch date', async () => {
    fixture.componentInstance.value.set('1990-05-12');
    await settle();
    expect(trigger().textContent?.trim()).toBe('12 mei 1990');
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
    expect(trigger().textContent?.trim()).toBe('9 mei 1991');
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
  it('writes the field, mirrors invalid + touched and focuses the trigger', async () => {
    const fixture = TestBed.createComponent(FormHost);
    const root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    await fixture.whenStable();
    const trigger = root.querySelector<HTMLButtonElement>('button.trigger')!;
    const host = fixture.componentInstance;

    expect(trigger.hasAttribute('aria-invalid')).toBe(false);
    host.fields.birthDate().markAsTouched();
    await fixture.whenStable();
    expect(trigger.getAttribute('aria-invalid')).toBe('true');

    host.fields.birthDate().focusBoundControl();
    expect(document.activeElement).toBe(trigger);

    host.model.set({ birthDate: '1984-02-29' });
    await fixture.whenStable();
    expect(trigger.textContent?.trim()).toBe('29 februari 1984');
    expect(trigger.hasAttribute('aria-invalid')).toBe(false);
    root.remove();
  });
});
