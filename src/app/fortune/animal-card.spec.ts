import { TestBed } from '@angular/core/testing';
import type { Horoscope } from '../api/china.models';
import { AnimalCard, chineseYearOf, nextAnimalYear } from './animal-card';

const fire = { key: 'fire', name: 'Vuur', hanzi: '火', pinyin: 'huǒ', description: '' } as const;
const metal = { key: 'metal', name: 'Metaal', hanzi: '金', pinyin: 'jīn', description: '' } as const;
const yang = { key: 'yang', name: 'Yang', hanzi: '阳', pinyin: 'yáng', description: '' } as const;

const horse: Horoscope = {
  birthDate: '1990-05-12',
  birthYear: 1990,
  chineseYear: 1990,
  beforeChineseNewYear: false,
  animal: {
    key: 'horse',
    order: 7,
    name: 'Paard',
    hanzi: '马',
    pinyin: 'mǎ',
    emoji: '🐎',
    element: fire,
    force: yang,
    traits: ['energiek', 'vrij'],
    luckyNumbers: [2, 3, 7],
    years: [2026, 2014, 2002, 1990, 1978],
  },
  element: metal,
  force: yang,
  yearName: '金马年',
  saying: { animal: 'horse', kind: 'quote', text: 'Verre reizen.' },
};

describe('chineseYearOf', () => {
  it('counts January and early February before Chinese New Year to the year before', () => {
    expect(chineseYearOf('1987-01-17')).toBe(1986);
    expect(chineseYearOf('1977-02-17')).toBe(1976);
    expect(chineseYearOf('1977-02-18')).toBe(1977);
    expect(chineseYearOf('2026-12-02')).toBe(2026);
  });
});

describe('nextAnimalYear', () => {
  it('is this year when this year is a year of the animal', () => {
    expect(nextAnimalYear(1990, 2026)).toBe(2026);
  });

  it('is the next year of the 12-year cycle otherwise', () => {
    expect(nextAnimalYear(1986, 2026)).toBe(2034);
    expect(nextAnimalYear(1991, 2026)).toBe(2027);
  });
});

describe('AnimalCard', () => {
  async function render(thisYear: number, horoscope = horse): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(AnimalCard);
    fixture.componentRef.setInput('horoscope', horoscope);
    fixture.componentRef.setInput('thisYear', thisYear);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it("shows the place in the cycle, the next year and the animal's own element and force", async () => {
    const root = await render(2030);
    const facts = Array.from(root.querySelectorAll('.fact')).map((f) =>
      f.textContent?.replace(/\s+/g, ' ').trim(),
    );

    expect(facts[0]).toContain('7 van 12');
    expect(facts[1]).toContain('2038 over 8 jaar');
    expect(facts[2]).toContain('Vast element van je dier Vuur');
    expect(facts[3]).toContain('Vaste kracht van je dier Yang');
  });

  it('shows no Chinese characters behind the Dutch words in the facts', async () => {
    const root = await render(2030);
    const facts = Array.from(root.querySelectorAll('.fact .value')).map((v) =>
      v.textContent?.replace(/\s+/g, ' ').trim(),
    );

    expect(facts[2]).toBe('Vuur');
    expect(facts[3]).toBe('Yang');
    expect(root.querySelector('.facts [lang]')).toBeNull();
  });

  it('shows the character of the animal before its pinyin under the name', async () => {
    const tiger = await render(2026, {
      ...horse,
      animal: { ...horse.animal, key: 'tiger', name: 'Tijger', hanzi: '虎', pinyin: 'hǔ' },
    });
    const line = (root: HTMLElement) => root.querySelector('.names .pinyin');
    const text = (root: HTMLElement) => line(root)?.textContent?.replace(/\s+/g, ' ').trim();

    expect(text(tiger)).toBe('虎 hǔ');
    expect(line(tiger)?.getAttribute('lang')).toBe('zh-Latn-pinyin');
    expect(line(tiger)?.getAttribute('aria-hidden')).toBe('true');
    expect(line(tiger)?.querySelector('.char')?.textContent).toBe('虎');
    expect(line(tiger)?.querySelector('.char')?.getAttribute('lang')).toBe('zh-Hans');

    const pig = await render(2026, {
      ...horse,
      animal: { ...horse.animal, key: 'pig', name: 'Varken', hanzi: '猪', pinyin: 'zhū' },
    });
    expect(text(pig)).toBe('猪 zhū');
    expect(line(pig)?.querySelector('.char')?.textContent).toBe('猪');
  });

  it('gives every list a heading with an icon, the list below it', async () => {
    const root = await render(2026);
    const groups = Array.from(root.querySelectorAll('.lists .group'));

    expect(groups.map((g) => g.querySelector('h3')?.textContent?.trim())).toEqual([
      'Jaren van je dier',
      'Eigenschappen',
      'Geluksgetallen',
    ]);
    for (const group of groups) {
      const [heading, list] = Array.from(group.children);
      expect(heading.tagName).toBe('H3');
      expect(heading.querySelector('.group-icon fa-icon')).not.toBeNull();
      expect(list.tagName).toBe('UL');
      expect(list.getAttribute('aria-labelledby')).toBe(heading.id);
    }
    expect(
      Array.from(root.querySelectorAll('.numbers .number')).map((li) => li.textContent?.trim()),
    ).toEqual(['2', '3', '7']);
  });

  it('names the year in Dutch only, with the article of the animal', async () => {
    const root = await render(2026);
    const year = root.querySelector('.year')?.textContent?.replace(/\s+/g, ' ').trim();

    expect(year).toBe('Geboren in het jaar van het Metaal-Paard (Chinees jaar 1990).');
    expect(root.querySelector('.year [lang]')).toBeNull();
    expect(getComputedStyle(root.querySelector('.year .kind')!).whiteSpace).toBe('nowrap');
  });

  it('uses "de" for animals that take it', async () => {
    const root = await render(2026, {
      ...horse,
      animal: { ...horse.animal, key: 'tiger', name: 'Tijger' },
      element: fire,
    });
    const year = root.querySelector('.year')?.textContent?.replace(/\s+/g, ' ').trim();

    expect(year).toContain('het jaar van de Vuur-Tijger');
  });

  it('names the seal with the article of the animal', async () => {
    const root = await render(2026);

    expect(root.querySelector('app-animal-picture')?.getAttribute('aria-label')).toBe(
      'Zegel van het Paard (马, mǎ)',
    );
  });

  it('has no coloured dots', async () => {
    const root = await render(2026);

    expect(root.querySelector('.swatch, .dot, .cycle')).toBeNull();
  });

  it('says "dit jaar" when this is a year of the animal', async () => {
    const root = await render(2026);

    expect(root.querySelectorAll('.fact')[1]?.textContent).toContain('dit jaar');
  });

  it('lists the years oldest first and marks the birth year, not by colour alone', async () => {
    const root = await render(2026);
    const pills = Array.from(root.querySelectorAll('[aria-labelledby="years-title"] li'));

    expect(pills.map((li) => li.textContent?.match(/\d{4}/)?.[0])).toEqual([
      '1978',
      '1990',
      '2002',
      '2014',
      '2026',
    ]);
    const mine = root.querySelector('.year-pill.mine');
    expect(mine?.textContent).toContain('1990');
    expect(mine?.querySelector('.sr-only')?.textContent).toContain('jouw jaar');
    expect(mine?.querySelector('fa-icon')).not.toBeNull();
    expect(root.querySelector('.year-pill.now')?.textContent).toContain('nu');
  });

  it('always explains the Chinese year, before or after Chinese New Year', async () => {
    const after = await render(2026);
    expect(after.querySelector('.note')?.textContent).toContain('op of na Chinees Nieuwjaar');

    const before = await render(2026, {
      ...horse,
      birthDate: '1991-01-20',
      birthYear: 1991,
      beforeChineseNewYear: true,
    });
    expect(before.querySelector('.note')?.textContent).toContain('vóór Chinees Nieuwjaar');
  });

  it('has no decorative watermark', async () => {
    const root = await render(2026);

    expect(root.querySelector('.watermark')).toBeNull();
  });
});
