import { beaufort, dewPoint } from './weather-card';

describe('dewPoint', () => {
  it('is the temperature itself in saturated air', () => {
    expect(dewPoint(12, 100)).toBeCloseTo(12, 5);
  });

  it('follows the Magnus formula', () => {
    expect(Math.round(dewPoint(8.5, 76))).toBe(5);
    expect(Math.round(dewPoint(25, 50))).toBe(14);
  });

  it('stays a number for 0% humidity', () => {
    expect(Number.isFinite(dewPoint(20, 0))).toBe(true);
  });
});

describe('beaufort', () => {
  it('maps km/h to the Beaufort scale with a Dutch name', () => {
    expect(beaufort(0)).toEqual({ force: 0, name: 'windstil' });
    expect(beaufort(5)).toEqual({ force: 1, name: 'zwak' });
    expect(beaufort(12)).toEqual({ force: 3, name: 'matig' });
    expect(beaufort(19.9)).toEqual({ force: 3, name: 'matig' });
    expect(beaufort(45)).toEqual({ force: 6, name: 'krachtig' });
    expect(beaufort(130)).toEqual({ force: 12, name: 'orkaan' });
  });
});
