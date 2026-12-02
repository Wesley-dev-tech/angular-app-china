import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faCalendarDays,
  faChevronDown,
  faChevronLeft,
  faChevronRight,
} from '@fortawesome/free-solid-svg-icons';

type View = 'days' | 'months' | 'years';

/** A calendar day as numbers: month 0 to 11, like Date. */
interface Ymd {
  y: number;
  m: number;
  d: number;
}

interface DayCell {
  iso: string;
  day: number;
  label: string;
  selected: boolean;
  today: boolean;
  disabled: boolean;
}

interface PickCell {
  /** Month 0 to 11 or a full year. */
  key: number;
  text: string;
  label: string;
  selected: boolean;
  current: boolean;
  disabled: boolean;
}

const MONTHS = [
  'januari',
  'februari',
  'maart',
  'april',
  'mei',
  'juni',
  'juli',
  'augustus',
  'september',
  'oktober',
  'november',
  'december',
] as const;
const MONTHS_SHORT = [
  'jan',
  'feb',
  'mrt',
  'apr',
  'mei',
  'jun',
  'jul',
  'aug',
  'sep',
  'okt',
  'nov',
  'dec',
] as const;
/** Monday first, as in Belgium. */
const WEEKDAYS = [
  { short: 'ma', long: 'maandag' },
  { short: 'di', long: 'dinsdag' },
  { short: 'wo', long: 'woensdag' },
  { short: 'do', long: 'donderdag' },
  { short: 'vr', long: 'vrijdag' },
  { short: 'za', long: 'zaterdag' },
  { short: 'zo', long: 'zondag' },
] as const;
/** Years per page in the year view (a 4 × 3 grid). */
const YEARS_PER_PAGE = 12;
const GRID_COLUMNS = 4;
/** Where an empty picker opens: a birth date is most likely around here. */
const DEFAULT_START = '1990-01-01';

const ISO_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** The day of a YYYY-MM-DD string, or null when it is not a real date. */
function parseIso(value: string | undefined): Ymd | null {
  const match = value ? ISO_PATTERN.exec(value) : null;
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const date = new Date(Date.UTC(y, m, d));
  const real = date.getUTCFullYear() === y && date.getUTCMonth() === m && date.getUTCDate() === d;
  return real ? { y, m, d } : null;
}

function toIso({ y, m, d }: Ymd): string {
  return `${String(y).padStart(4, '0')}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Day, month and year as typed (not checked yet): "17011987", "17-01-1987", "17/1/1987",
 * "17.01.1987" or "17 1 1987". Null when the text has another shape. */
function parseTyped(text: string): Ymd | null {
  const s = text.trim();
  const iso = parseIso(s);
  if (iso) return iso;
  const match =
    /^(\d{2})(\d{2})(\d{4})$/.exec(s) ?? /^(\d{1,2})[\s./-]+(\d{1,2})[\s./-]+(\d{4})$/.exec(s);
  return match ? { d: Number(match[1]), m: Number(match[2]) - 1, y: Number(match[3]) } : null;
}

/** The text as dd-mm-jjjj once it has the shape of a date, else as typed (trimmed). */
function normalizeTyped(text: string): string {
  const day = parseTyped(text);
  if (!day) return text.trim();
  return `${String(day.d).padStart(2, '0')}-${String(day.m + 1).padStart(2, '0')}-${String(day.y).padStart(4, '0')}`;
}

/**
 * The value for the form: YYYY-MM-DD for a real date, '' for an empty field, else the text as
 * typed (spaces kept, so "17 1 1987" can be typed), so the form's own check reports it ("Dit
 * is geen bestaande datum").
 */
function typedToValue(text: string): string {
  if (!text.trim()) return '';
  const day = parseTyped(text);
  if (day) {
    const iso = toIso(day);
    if (parseIso(iso)) return iso;
  }
  return text;
}

/** What the field shows for a value: dd-mm-jjjj for a date, anything else as it is. */
function valueToText(value: string): string {
  const day = parseIso(value);
  return day ? normalizeTyped(`${day.d}-${day.m + 1}-${day.y}`) : value;
}

/**
 * While typing digits at the end, the dashes come by themselves: "170" becomes "17-0" and
 * "17011987" becomes "17-01-1987". Null when the text is typed in another way (with / . or
 * spaces, or dashes elsewhere): then it stays as it is until the field is left.
 */
function autoDash(text: string): string | null {
  if (!/^(\d{2}-\d{2}-\d*|\d{2}-\d*|\d*)$/.test(text)) return null;
  const digits = text.replace(/-/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('-');
}

function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
}

/** Month `m` may run outside 0 to 11; the day is clamped to the length of the new month. */
function setMonth(day: Ymd, y: number, m: number): Ymd {
  const date = new Date(Date.UTC(y, m, 1));
  const ny = date.getUTCFullYear();
  const nm = date.getUTCMonth();
  return { y: ny, m: nm, d: Math.min(day.d, daysInMonth(ny, nm)) };
}

function addDays(day: Ymd, n: number): Ymd {
  const date = new Date(Date.UTC(day.y, day.m, day.d + n));
  return { y: date.getUTCFullYear(), m: date.getUTCMonth(), d: date.getUTCDate() };
}

/** 0 = Monday up to 6 = Sunday. */
function weekday(day: Ymd): number {
  return (new Date(Date.UTC(day.y, day.m, day.d)).getUTCDay() + 6) % 7;
}

function localToday(): string {
  const now = new Date();
  return toIso({ y: now.getFullYear(), m: now.getMonth(), d: now.getDate() });
}

/** "12 mei 1990". */
function longDate({ y, m, d }: Ymd): string {
  return `${d} ${MONTHS[m]} ${y}`;
}

function chunk<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) rows.push(items.slice(i, i + size));
  return rows;
}

/**
 * Enter or Space on a calendar cell. The grid handles it itself (and stops the button's own
 * click), so the keyboard and the mouse each have one clear path.
 */
function isActivation(event: KeyboardEvent): boolean {
  if (event.key !== 'Enter' && event.key !== ' ') return false;
  event.preventDefault();
  return true;
}

let nextId = 0;

/**
 * A date field for birth dates: type the date as dd-mm-jjjj (the dashes come by themselves;
 * 17/01/1987, 17.01.1987 and 17 1 1987 work too and become 17-01-1987 when the field is left),
 * or pick it in a small calendar (non-modal dialog, day, month and year view) behind the button
 * in the field. The calendar follows the WAI-ARIA APG "Date Picker Dialog" keyboard pattern. It
 * is a Signal Forms control:
 * `<app-date-picker id="birthDate" [minDate]="..." [maxDate]="..." [formField]="fields.birthDate" />`.
 * The value is YYYY-MM-DD for a real date, '' when empty, and the typed text otherwise (so the
 * form's check reports it).
 */
@Component({
  selector: 'app-date-picker',
  imports: [FaIconComponent],
  templateUrl: './date-picker.html',
  styleUrl: './date-picker.css',
  host: {
    // The id belongs on the text field (so <label for> works), not twice in the page.
    '[attr.id]': 'null',
    '(document:pointerdown)': 'onDocumentPointerDown($event)',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class DatePicker implements FormValueControl<string> {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  // Signal Forms contract
  /** YYYY-MM-DD or ''. */
  readonly value = model('');
  readonly touched = input(false);
  readonly invalid = input(false);
  readonly disabled = input(false);
  /** Min/max limits from the field schema (Signal Forms fills these; YYYY-MM-DD). */
  readonly min = input<string | undefined>(undefined);
  readonly max = input<string | undefined>(undefined);
  /** Emitted when the user is done with the control: Signal Forms marks the field as touched. */
  readonly touch = output<void>();

  // Extra inputs
  /**
   * Earliest and latest day that can be chosen (YYYY-MM-DD). Separate from min/max, because a
   * template may not bind [min]/[max] next to [formField]: those belong to Signal Forms.
   */
  readonly minDate = input<string | undefined>(undefined);
  readonly maxDate = input<string | undefined>(undefined);
  /** Id for the text field, so a `<label for>` points at it. */
  readonly id = input<string | undefined>(undefined);
  /** Id(s) of the element(s) that describe the field, such as the error message. */
  readonly describedBy = input<string | undefined>(undefined);
  /** Id of the visible label, which then names the text field. */
  readonly labelledBy = input<string | undefined>(undefined);
  readonly placeholder = input('dd-mm-jjjj');
  readonly dialogLabel = input('Kies je geboortedatum');

  protected readonly faCalendarDays = faCalendarDays;
  protected readonly faChevronDown = faChevronDown;
  protected readonly faChevronLeft = faChevronLeft;
  protected readonly faChevronRight = faChevronRight;
  protected readonly weekdays = WEEKDAYS;

  private readonly uid = `date-picker-${nextId++}`;
  protected readonly panelId = `${this.uid}-panel`;
  protected readonly headingId = `${this.uid}-heading`;
  protected readonly hintId = `${this.uid}-hint`;

  /** The calendar button. */
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  /** The text field. */
  private readonly field = viewChild<ElementRef<HTMLInputElement>>('field');

  /** What the text field shows: the value as dd-mm-jjjj, or the text as it is being typed. */
  protected readonly text = linkedSignal(() => valueToText(this.value()));

  /** The format hint first, then the error message of the form (if any). */
  protected readonly describedIds = computed(() =>
    [this.hintId, this.describedBy()].filter(Boolean).join(' '),
  );

  protected readonly open = signal(false);
  protected readonly view = signal<View>('days');
  /** The day that has keyboard focus in the calendar (also decides the month and year shown). */
  protected readonly active = signal<Ymd>(parseIso(DEFAULT_START)!);

  private readonly today = localToday();
  private readonly selected = computed(() => parseIso(this.value()));
  private readonly minIso = computed(() => {
    const min = this.minDate() ?? this.min();
    return parseIso(min) ? min! : '0001-01-01';
  });
  private readonly maxIso = computed(() => {
    const max = this.maxDate() ?? this.max();
    return parseIso(max) ? max! : '9999-12-31';
  });

  protected readonly showInvalid = computed(() => this.invalid() && this.touched());

  protected readonly heading = computed(() => {
    const { y, m } = this.active();
    switch (this.view()) {
      case 'days':
        return `${MONTHS[m]} ${y}`;
      case 'months':
        return String(y);
      case 'years': {
        const start = this.pageStart();
        return `${start}-${start + YEARS_PER_PAGE - 1}`;
      }
    }
  });

  protected readonly prevLabel = computed(
    () => ({ days: 'Vorige maand', months: 'Vorig jaar', years: 'Vorige 12 jaar' })[this.view()],
  );
  protected readonly nextLabel = computed(
    () =>
      ({ days: 'Volgende maand', months: 'Volgend jaar', years: 'Volgende 12 jaar' })[this.view()],
  );
  protected readonly switchLabel = computed(() =>
    this.view() === 'days'
      ? 'kies een maand'
      : this.view() === 'months'
        ? 'kies een jaar'
        : 'kies een dag',
  );

  private readonly pageStart = computed(
    () => Math.floor(this.active().y / YEARS_PER_PAGE) * YEARS_PER_PAGE,
  );

  /** Is there anything to choose before / after the current page? */
  protected readonly canPrev = computed(() => this.pageBounds().start > this.minIso());
  protected readonly canNext = computed(() => this.pageBounds().end < this.maxIso());

  private readonly pageBounds = computed(() => {
    const { y, m } = this.active();
    switch (this.view()) {
      case 'days':
        return { start: toIso({ y, m, d: 1 }), end: toIso({ y, m, d: daysInMonth(y, m) }) };
      case 'months':
        return {
          start: `${String(y).padStart(4, '0')}-01-01`,
          end: `${String(y).padStart(4, '0')}-12-31`,
        };
      case 'years': {
        const s = this.pageStart();
        return {
          start: `${String(s).padStart(4, '0')}-01-01`,
          end: `${String(s + YEARS_PER_PAGE - 1).padStart(4, '0')}-12-31`,
        };
      }
    }
  });

  /** The weeks of the active month; null for the days of the neighbouring months. */
  protected readonly weeks = computed<(DayCell | null)[][]>(() => {
    const { y, m } = this.active();
    const selected = this.value();
    const cells: (DayCell | null)[] = Array.from({ length: weekday({ y, m, d: 1 }) }, () => null);
    for (let d = 1; d <= daysInMonth(y, m); d++) {
      const day = { y, m, d };
      const iso = toIso(day);
      cells.push({
        iso,
        day: d,
        label: `${WEEKDAYS[weekday(day)]!.long} ${longDate(day)}`,
        selected: iso === selected,
        today: iso === this.today,
        disabled: !this.inRange(iso),
      });
    }
    while (cells.length % 7) cells.push(null);
    return chunk(cells, 7);
  });

  protected readonly monthRows = computed<PickCell[][]>(() => {
    const { y } = this.active();
    const sel = this.selected();
    const cells = MONTHS_SHORT.map((text, m) => ({
      key: m,
      text,
      // The visible text must stay part of the accessible name (WCAG 2.5.3): "mrt" is no prefix
      // of "maart", so it is put in front.
      label: MONTHS[m].startsWith(text) ? `${MONTHS[m]} ${y}` : `${text}, ${MONTHS[m]} ${y}`,
      selected: !!sel && sel.y === y && sel.m === m,
      current: this.today.startsWith(toIso({ y, m, d: 1 }).slice(0, 8)),
      disabled: !this.overlaps(toIso({ y, m, d: 1 }), toIso({ y, m, d: daysInMonth(y, m) })),
    }));
    return chunk(cells, GRID_COLUMNS);
  });

  protected readonly yearRows = computed<PickCell[][]>(() => {
    const start = this.pageStart();
    const sel = this.selected();
    const cells = Array.from({ length: YEARS_PER_PAGE }, (_, i) => {
      const y = start + i;
      const yy = String(y).padStart(4, '0');
      return {
        key: y,
        text: String(y),
        label: String(y),
        selected: sel?.y === y,
        current: this.today.startsWith(`${yy}-`),
        disabled: !this.overlaps(`${yy}-01-01`, `${yy}-12-31`),
      };
    });
    return chunk(cells, GRID_COLUMNS);
  });

  /** Focus the text field (Signal Forms calls this from focusBoundControl()). */
  focus(options?: FocusOptions): void {
    this.field()?.nativeElement.focus(options);
  }

  protected toggle(): void {
    if (this.open()) this.close(true);
    else this.openPanel();
  }

  // Typing
  protected onInput(event: Event): void {
    const el = event.target as HTMLInputElement;
    const inserting = (event as InputEvent).inputType?.startsWith('insert') ?? false;
    const atEnd = el.selectionStart === el.value.length;
    const dashed = inserting && atEnd ? autoDash(el.value) : null;
    if (dashed !== null && dashed !== el.value) el.value = dashed;
    this.setText(el.value);
  }

  /** Leaving the text field: "17/1/1987" becomes "17-01-1987". */
  protected onTextBlur(): void {
    const normal = normalizeTyped(this.text());
    if (normal !== this.text()) this.setText(normal);
  }

  /** Alt + ArrowDown in the text field opens the calendar (as in a combo box). */
  protected onTextKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' && event.altKey && !this.open()) {
      event.preventDefault();
      this.openPanel();
    }
  }

  private setText(text: string): void {
    this.text.set(text);
    this.value.set(typedToValue(text));
    // The value may turn the text into dd-mm-jjjj (a full date): show that at once.
    const el = this.field()?.nativeElement;
    if (el && el.value !== this.text()) el.value = this.text();
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' && !this.open()) {
      event.preventDefault();
      this.openPanel();
    }
  }

  private openPanel(): void {
    if (this.disabled()) return;
    const selected = this.selected();
    if (selected) {
      this.active.set(this.clamp(selected));
      this.view.set('days');
    } else {
      this.active.set(this.clamp(parseIso(DEFAULT_START)!));
      this.view.set('years');
    }
    this.open.set(true);
    this.focusActiveLater();
  }

  private close(returnFocus: boolean): void {
    if (!this.open()) return;
    this.open.set(false);
    // Back to the calendar button that opened it.
    if (returnFocus) this.trigger().nativeElement.focus();
  }

  // Header
  protected step(direction: -1 | 1): void {
    const day = this.active();
    switch (this.view()) {
      case 'days':
        this.moveTo(setMonth(day, day.y, day.m + direction));
        break;
      case 'months':
        this.moveTo(setMonth(day, day.y + direction, day.m));
        break;
      case 'years':
        this.moveTo(setMonth(day, day.y + direction * YEARS_PER_PAGE, day.m));
        break;
    }
  }

  protected switchView(): void {
    this.view.update((v) => (v === 'days' ? 'months' : v === 'months' ? 'years' : 'days'));
    this.focusActiveLater();
  }

  // Picking
  protected pickDay(cell: DayCell): void {
    if (cell.disabled) return;
    this.value.set(cell.iso);
    this.touch.emit();
    this.close(true);
  }

  protected pickMonth(cell: PickCell): void {
    if (cell.disabled) return;
    const day = this.active();
    this.active.set(this.clamp(setMonth(day, day.y, cell.key)));
    this.view.set('days');
    this.focusActiveLater();
  }

  protected pickYear(cell: PickCell): void {
    if (cell.disabled) return;
    const day = this.active();
    this.active.set(this.clamp(setMonth(day, cell.key, day.m)));
    this.view.set('months');
    this.focusActiveLater();
  }

  // Keyboard (WAI-ARIA APG date picker dialog)
  protected onPanelKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.close(true);
    }
  }

  protected onDaysKeydown(event: KeyboardEvent): void {
    const day = this.active();
    let next: Ymd | null = null;
    switch (event.key) {
      case 'ArrowLeft':
        next = addDays(day, -1);
        break;
      case 'ArrowRight':
        next = addDays(day, 1);
        break;
      case 'ArrowUp':
        next = addDays(day, -7);
        break;
      case 'ArrowDown':
        next = addDays(day, 7);
        break;
      case 'Home':
        next = addDays(day, -weekday(day));
        break;
      case 'End':
        next = addDays(day, 6 - weekday(day));
        break;
      case 'PageUp':
        next = event.shiftKey ? setMonth(day, day.y - 1, day.m) : setMonth(day, day.y, day.m - 1);
        break;
      case 'PageDown':
        next = event.shiftKey ? setMonth(day, day.y + 1, day.m) : setMonth(day, day.y, day.m + 1);
        break;
      case 'Enter':
      case ' ': {
        event.preventDefault();
        const iso = toIso(day);
        const cell = this.weeks()
          .flat()
          .find((c) => c?.iso === iso);
        if (cell) this.pickDay(cell);
        return;
      }
    }
    this.handleMove(event, next);
  }

  protected onMonthsKeydown(event: KeyboardEvent): void {
    const day = this.active();
    const offsets: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -GRID_COLUMNS,
      ArrowDown: GRID_COLUMNS,
      Home: -day.m,
      End: 11 - day.m,
      PageUp: -12,
      PageDown: 12,
    };
    if (isActivation(event)) {
      const cell = this.monthRows()
        .flat()
        .find((c) => c.key === day.m);
      if (cell) this.pickMonth(cell);
      return;
    }
    const offset = offsets[event.key];
    this.handleMove(event, offset === undefined ? null : setMonth(day, day.y, day.m + offset));
  }

  protected onYearsKeydown(event: KeyboardEvent): void {
    const day = this.active();
    const inPage = day.y - this.pageStart();
    const offsets: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -GRID_COLUMNS,
      ArrowDown: GRID_COLUMNS,
      Home: -inPage,
      End: YEARS_PER_PAGE - 1 - inPage,
      PageUp: -YEARS_PER_PAGE,
      PageDown: YEARS_PER_PAGE,
    };
    if (isActivation(event)) {
      const cell = this.yearRows()
        .flat()
        .find((c) => c.key === day.y);
      if (cell) this.pickYear(cell);
      return;
    }
    const offset = offsets[event.key];
    this.handleMove(event, offset === undefined ? null : setMonth(day, day.y + offset, day.m));
  }

  private handleMove(event: KeyboardEvent, next: Ymd | null): void {
    if (!next) return;
    event.preventDefault();
    this.moveTo(next);
    this.focusActiveLater();
  }

  private moveTo(day: Ymd): void {
    this.active.set(this.clamp(day));
  }

  // Closing from outside
  protected onDocumentPointerDown(event: Event): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node | null)) {
      this.close(false);
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    const to = event.relatedTarget as Node | null;
    if (to && this.host.nativeElement.contains(to)) return;
    // relatedTarget is also null when a focused calendar button disappears (new month or view);
    // that is not "leaving", so only a real move elsewhere closes the calendar.
    if (this.open()) {
      if (to) {
        this.close(false);
        this.touch.emit();
      }
      return;
    }
    this.touch.emit();
  }

  // Helpers
  protected isActiveDay(cell: DayCell): boolean {
    return cell.iso === toIso(this.active());
  }

  protected isActiveMonth(cell: PickCell): boolean {
    return cell.key === this.active().m;
  }

  protected isActiveYear(cell: PickCell): boolean {
    return cell.key === this.active().y;
  }

  private inRange(iso: string): boolean {
    return iso >= this.minIso() && iso <= this.maxIso();
  }

  private overlaps(start: string, end: string): boolean {
    return end >= this.minIso() && start <= this.maxIso();
  }

  private clamp(day: Ymd): Ymd {
    const iso = toIso(day);
    if (iso < this.minIso()) return parseIso(this.minIso())!;
    if (iso > this.maxIso()) return parseIso(this.maxIso())!;
    return day;
  }

  /** After the next render, put the focus on the active cell of the calendar. */
  private focusActiveLater(): void {
    afterNextRender(
      () => {
        this.host.nativeElement.querySelector<HTMLButtonElement>('.panel [data-active]')?.focus();
      },
      { injector: this.injector },
    );
  }
}
