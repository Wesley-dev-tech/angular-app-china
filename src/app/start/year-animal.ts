import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faArrowRight, faCalendarDays, faDragon } from '@fortawesome/free-solid-svg-icons';
import type { Animal } from '../api/china.models';
import { AnimalPicture } from '../brand/animal-picture';
import {
  chineseYear,
  yearElement,
  yearForce,
  yearName,
  yearPeriod,
  yearsUpTo,
} from '../zodiac/zodiac';

const dutchDate = new Intl.DateTimeFormat('nl-BE', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "17 feb 2026" for YYYY-MM-DD (short month, so a period fits on one line). */
const formatDay = (iso: string) => dutchDate.format(new Date(`${iso}T12:00:00Z`));

/** Everything about one Chinese year: its name, element, force and the days it runs. */
function aboutYear(year: number) {
  const period = yearPeriod(year);
  return {
    year,
    name: yearName(year),
    element: yearElement(year),
    force: yearForce(year),
    from: period ? formatDay(period.from) : undefined,
    to: period ? formatDay(period.to) : undefined,
  };
}

/**
 * "Dier van dit jaar" on the start page. Only facts of the year itself, all from one rule
 * (the sixty-year cycle of heavenly stems and earthly branches, the same as the API):
 *   - the animal, the name of the year (丙午年), its element and force, and the days it runs;
 *   - next year's animal with the same facts;
 *   - the years of the animal, oldest first, each with its own element: the same element and
 *     animal only come back after sixty years.
 * The year tiles take the spare height, so the panel has no empty band.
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
  protected readonly faCalendarDays = faCalendarDays;
  protected readonly faDragon = faDragon;

  /** The animal of the current Chinese year (from the API data, not this device's clock). */
  protected readonly yearAnimal = computed(() => {
    const list = this.animals();
    if (!list?.length) return undefined;
    const year = chineseYear(list);
    const animal = list.find((a) => a.years[0] === year);
    if (!animal) return undefined;
    // Next year's animal last came round twelve years before next year.
    const nextAnimal = list.find((a) => a.years[0] === year - 11);
    const years = yearsUpTo(animal, year).map((y) => ({ year: y, element: yearElement(y) }));
    return {
      ...aboutYear(year),
      animal,
      next: nextAnimal ? { ...aboutYear(year + 1), animal: nextAnimal } : undefined,
      years,
      /** The same element and animal sixty years earlier, if it is in the list. */
      sameBefore: years.find((y) => y.year === year - 60)?.year,
    };
  });
}
