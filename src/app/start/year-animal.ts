import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faArrowRight, faDragon } from '@fortawesome/free-solid-svg-icons';
import type { Animal } from '../api/china.models';
import { AnimalPicture } from '../brand/animal-picture';
import { chineseYear, yearElement, yearsUpTo } from '../zodiac/zodiac';

/**
 * "Dier van dit jaar" on the start page: the animal of the current Chinese year with its facts
 * and the meaning of its element, next year's animal, and its years (oldest first) as tiles with
 * the element of each year. The tiles take the spare height, so the panel has no empty band.
 */
@Component({
  selector: 'app-year-animal',
  imports: [AnimalPicture, FaIconComponent, RouterLink],
  templateUrl: './year-animal.html',
  styleUrl: './year-animal.css',
})
export class YearAnimal {
  /** The twelve animals from the API; undefined while loading or after an error. */
  readonly animals = input<readonly Animal[]>();
  readonly loading = input(false);

  protected readonly faArrowRight = faArrowRight;
  protected readonly faDragon = faDragon;

  /** The animal of the current Chinese year (from the API data, not this device's clock). */
  protected readonly yearAnimal = computed(() => {
    const list = this.animals();
    if (!list?.length) return undefined;
    const year = chineseYear(list);
    const animal = list.find((a) => a.years[0] === year);
    if (!animal) return undefined;
    // Next year's animal last came round twelve years before next year.
    const next = list.find((a) => a.years[0] === year - 11);
    const years = yearsUpTo(animal, year).map((y) => ({ year: y, element: yearElement(y) }));
    return { year, animal, next, years };
  });
}
