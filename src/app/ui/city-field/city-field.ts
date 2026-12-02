import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { ChinaApi } from '../../api/china-api';
import type { Place } from '../../api/china.models';
import { cityName } from '../../profile/profile';

/** How long the field must be quiet before suggestions are asked (ms). */
export const PLACES_DELAY = 250;
/** Suggestions start from this many characters. */
export const PLACES_MIN = 2;

let nextId = 0;

/**
 * The same label twice says nothing new, so it shows once (the first, most relevant, stays).
 * Two cities with the same name in different countries both stay.
 */
export function uniqueLabels(places: readonly Place[]): Place[] {
  const seen = new Set<string>();
  return places.filter((place) => {
    const key = place.label.trim().toLocaleLowerCase('nl');
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * A city field with suggestions while you type, following the WAI-ARIA 1.2 combobox pattern
 * with a listbox popup. From 2 characters and 250 ms of quiet it asks GET /api/places (a call
 * still running is aborted) and shows at most 5 cities with their country. Arrow keys move,
 * Enter or a click chooses, Escape and Tab close. After a choice the field shows only the city
 * name, while its value is the label ("Bergen, Nederland"), so the weather is that exact place;
 * typing again makes the value the typed text. Typing any other city stays allowed. When the
 * API fails there are simply no suggestions.
 * A Signal Forms control: `<app-city-field id="city" [formField]="fields.city" />`.
 */
@Component({
  selector: 'app-city-field',
  templateUrl: './city-field.html',
  styleUrl: './city-field.css',
  host: {
    // The id belongs on the input (so <label for> works), not twice in the page.
    '[attr.id]': 'null',
    '[class.is-loading]': 'loading()',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class CityField implements FormValueControl<string> {
  private readonly api = inject(ChinaApi);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  // Signal Forms contract
  readonly value = model('');
  readonly touched = input(false);
  readonly invalid = input(false);
  readonly disabled = input(false);
  /** From maxLength() in the field schema: also the maxlength of the input. */
  readonly maxLength = input<number | undefined>(undefined);
  /** Emitted when the user leaves the field: Signal Forms marks it as touched. */
  readonly touch = output<void>();

  // Extra inputs and outputs
  /** Id for the input, so a `<label for>` points at it. */
  readonly id = input<string | undefined>(undefined);
  /** Id(s) of the element(s) that describe the field, such as the error message. */
  readonly describedBy = input<string | undefined>(undefined);
  readonly placeholder = input('');
  readonly autocomplete = input('address-level2');
  /** The user is done: a suggestion was chosen, or the changed field was left (native change). */
  readonly commit = output<void>();

  private readonly uid = `city-field-${nextId++}`;
  protected readonly listId = `${this.uid}-list`;

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');

  protected readonly places = signal<Place[]>([]);
  protected readonly open = signal(false);
  /** The option that is active for the keyboard (aria-activedescendant), -1 for none. */
  protected readonly active = signal(-1);
  protected readonly loading = signal(false);
  /** Read out politely: "3 suggesties" or "Geen steden gevonden". */
  protected readonly status = signal('');

  protected readonly activeId = computed(() =>
    this.open() && this.active() >= 0 ? this.optionId(this.active()) : null,
  );
  protected readonly showInvalid = computed(() => this.invalid() && this.touched());

  private timer: ReturnType<typeof setTimeout> | undefined;
  private controller: AbortController | undefined;

  /** What the input shows: the typed text, or the name of the place in the value. */
  protected readonly text = signal('');
  /** The last value this field set itself (typed or chosen). */
  private own = '';

  constructor() {
    inject(DestroyRef).onDestroy(() => this.cancel());
    // A value from outside (the form is cleared, a saved profile, a link): the input shows its
    // name ("Bergen, Nederland" reads "Bergen"), with no suggestions for it, and a search that is
    // still waiting or running stops.
    effect(() => {
      const value = this.value();
      untracked(() => {
        if (value === this.own) return;
        this.own = value;
        this.text.set(cityName(value));
        this.cancel();
        this.places.set([]);
        this.status.set('');
        this.close();
      });
    });
  }

  /** Signal Forms calls this to focus the field, e.g. the first field with an error on submit. */
  focus(options?: FocusOptions): void {
    this.field().nativeElement.focus(options);
  }

  protected optionId(index: number): string {
    return `${this.uid}-option-${index}`;
  }

  protected onInput(event: Event): void {
    // Typing replaces a chosen label: the value is the text again.
    const text = (event.target as HTMLInputElement).value;
    this.own = text;
    this.text.set(text);
    this.value.set(text);
    this.search(text);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const count = this.places().length;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        if (!count) return;
        event.preventDefault();
        const down = event.key === 'ArrowDown';
        if (!this.open()) {
          this.show();
          this.active.set(down ? 0 : count - 1);
        } else {
          const now = this.active();
          this.active.set(down ? (now + 1) % count : now <= 0 ? count - 1 : now - 1);
        }
        return;
      }
      case 'Enter':
        if (this.open() && this.active() >= 0) {
          // Choose, and do not send the form.
          event.preventDefault();
          this.choose(this.places()[this.active()]);
        } else {
          this.close();
        }
        return;
      case 'Escape':
        // The first Escape closes the list; the text always stays.
        if (this.open()) {
          event.preventDefault();
          this.close();
        }
        return;
      case 'Tab':
        this.close();
        return;
    }
  }

  protected choose(place: Place): void {
    this.cancel();
    // The field shows the name, the value is the label: the weather is then that exact place.
    this.own = place.label;
    this.text.set(place.name);
    this.field().nativeElement.value = place.name;
    this.value.set(place.label);
    this.places.set([]);
    this.status.set('');
    this.close();
    this.commit.emit();
  }

  protected onFocusOut(event: FocusEvent): void {
    const to = event.relatedTarget as Node | null;
    if (to && this.host.nativeElement.contains(to)) return;
    this.close();
    this.touch.emit();
  }

  private search(text: string): void {
    this.cancel();
    const q = text.trim();
    if (q.length < PLACES_MIN) {
      this.places.set([]);
      this.status.set('');
      this.close();
      return;
    }
    this.timer = setTimeout(() => void this.load(q), PLACES_DELAY);
  }

  private async load(q: string): Promise<void> {
    const controller = new AbortController();
    this.controller = controller;
    this.loading.set(true);
    try {
      const places = uniqueLabels(await this.api.places(q, controller.signal));
      if (controller.signal.aborted) return;
      this.places.set(places);
      this.active.set(-1);
      this.status.set(
        places.length === 0
          ? 'Geen steden gevonden'
          : places.length === 1
            ? '1 suggestie'
            : `${places.length} suggesties`,
      );
      if (places.length && this.hasFocus()) this.show();
      else this.close();
    } catch {
      // No suggestions, no message: the field works as a plain text field.
      if (controller.signal.aborted) return;
      this.places.set([]);
      this.status.set('');
      this.close();
    } finally {
      if (this.controller === controller) {
        this.controller = undefined;
        this.loading.set(false);
      }
    }
  }

  private show(): void {
    this.open.set(true);
    afterNextRender(() => this.keepInView(), { injector: this.injector });
  }

  private close(): void {
    this.open.set(false);
    this.active.set(-1);
  }

  private cancel(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.controller?.abort();
    this.controller = undefined;
    this.loading.set(false);
  }

  private hasFocus(): boolean {
    return this.host.nativeElement.ownerDocument.activeElement === this.field().nativeElement;
  }

  /**
   * Phones: scroll just enough that the open list is above the on-screen keyboard and the tab
   * bar, but never so far that the field goes under the sticky header.
   */
  private keepInView(): void {
    const doc = this.host.nativeElement.ownerDocument;
    const win = doc.defaultView;
    const list = this.list().nativeElement;
    if (!win || !this.open() || typeof list.getBoundingClientRect !== 'function') return;
    const root = win.getComputedStyle(doc.documentElement);
    const padTop = parseFloat(root.scrollPaddingTop) || 0;
    const padBottom = parseFloat(root.scrollPaddingBottom) || 0;
    const visible = win.visualViewport?.height ?? win.innerHeight;
    const below = list.getBoundingClientRect().bottom - (visible - padBottom);
    const room = this.field().nativeElement.getBoundingClientRect().top - padTop;
    const by = Math.min(below, room);
    if (by > 0) win.scrollBy({ top: by });
  }
}
