import { TestBed } from '@angular/core/testing';
import type { Horoscope } from '../api/china.models';
import { ElementForce, elementCycle } from './element-force';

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
    emoji: '',
    element: fire,
    force: yang,
    traits: [],
    luckyNumbers: [],
    years: [],
  },
  element: metal,
  force: yang,
  yearName: '金马年',
  saying: { animal: 'horse', kind: 'quote', text: '' },
};

describe('elementCycle', () => {
  it('names the element that feeds it and the element it feeds', () => {
    expect(elementCycle('wood')).toEqual({ from: 'Water', to: 'Vuur' });
    expect(elementCycle('metal')).toEqual({ from: 'Aarde', to: 'Water' });
    expect(elementCycle('water')).toEqual({ from: 'Metaal', to: 'Hout' });
  });
});

describe('ElementForce', () => {
  async function render(kind: 'element' | 'force', horoscope = horse): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(ElementForce);
    fixture.componentRef.setInput('horoscope', horoscope);
    fixture.componentRef.setInput('kind', kind);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const text = (root: HTMLElement) => root.querySelector('.link')?.textContent?.replace(/\s+/g, ' ');

  it('shows where the element of the year sits in the cycle', async () => {
    expect(text(await render('element'))).toContain('Gevoed door Aarde, voedt Water.');
  });

  it('says that an animal always comes with the force of its years', async () => {
    expect(text(await render('force'))).toContain(
      'Elk Paard-jaar is Yang: dier en kracht horen altijd samen.',
    );
  });

  it('explains the rule that gives the element and the force', async () => {
    const rule = (root: HTMLElement) =>
      root.querySelector('.rule')?.textContent?.replace(/\s+/g, ' ').trim();

    expect(rule(await render('element'))).toBe('Het Chinese jaar 1990 eindigt op 0: dat geeft Metaal.');
    expect(rule(await render('force'))).toBe(
      '1990 is een even jaar: even jaren zijn yang, oneven jaren yin.',
    );
  });

  it('has no decorative icons', async () => {
    expect((await render('element')).querySelector('fa-icon')).toBeNull();
    expect((await render('force')).querySelector('fa-icon')).toBeNull();
  });
});
