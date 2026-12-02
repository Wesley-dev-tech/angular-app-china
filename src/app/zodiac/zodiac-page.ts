import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  resource,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ChinaApi, errorMessage } from '../api/china-api';
import type { AnimalKey } from '../api/china.models';
import { AnimalPicture } from '../brand/animal-picture';
import { isYearOf, recentYear } from './zodiac';
import { ZodiacDetail } from './zodiac-detail';

/** Screen 3: the twelve animals of the Chinese zodiac, and the details of one of them. */
@Component({
  selector: 'app-zodiac-page',
  imports: [AnimalPicture, ZodiacDetail],
  templateUrl: './zodiac-page.html',
  styleUrl: './zodiac-page.css',
})
export class ZodiacPage {
  private readonly api = inject(ChinaApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** `?dier=<key>`: the chosen animal lives in the link, so it can be shared. */
  readonly dier = input<string>();

  /** "Now", once: the animal of this year gets a mark. */
  protected readonly year = new Date().getFullYear();
  protected readonly placeholders = Array.from({ length: 12 }, (_, i) => i);
  protected readonly errorMessage = errorMessage;
  protected readonly recentYear = recentYear;

  protected readonly animals = resource({
    loader: ({ abortSignal }) => this.api.animals(abortSignal),
  });

  /** The animals in the order of the cycle, rat first; empty while loading or on error. */
  protected readonly list = computed(() =>
    this.animals.hasValue() ? [...this.animals.value()].sort((a, b) => a.order - b.order) : [],
  );

  protected readonly selected = computed(() => this.list().find((a) => a.key === this.dier()));

  protected readonly current = computed(() => this.list().find((a) => isYearOf(a, this.year)));

  private readonly detail = viewChild(ZodiacDetail);

  protected async select(key: AnimalKey): Promise<void> {
    await this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { dier: key },
      replaceUrl: true,
    });
    afterNextRender(() => this.detail()?.focusHeading(), { injector: this.injector });
  }

  /** "Ander dier kiezen": back to the button of the chosen animal. */
  protected focusChosen(): void {
    this.host.nativeElement.querySelector<HTMLElement>('.animal[aria-pressed="true"]')?.focus();
  }
}
