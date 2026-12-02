import {
  ageOn,
  birthDateProblem,
  cityProblem,
  isRealDate,
  nameProblem,
  profileFromParams,
} from './profile';

describe('profile', () => {
  const today = '2026-12-02';

  it('computes the age in whole years', () => {
    expect(ageOn('1990-05-12', today)).toBe(36);
    expect(ageOn('1990-12-02', today)).toBe(36); // birthday today
    expect(ageOn('1990-12-03', today)).toBe(35); // birthday tomorrow
    expect(ageOn('2026-01-01', today)).toBe(0);
  });

  it('knows real dates', () => {
    expect(isRealDate('2024-02-29')).toBe(true);
    expect(isRealDate('2023-02-29')).toBe(false);
    expect(isRealDate('1990-5-12')).toBe(false);
  });

  it('checks the three fields like the API does', () => {
    expect(nameProblem('  ')).toBe('Vul je naam in.');
    expect(nameProblem('Wesley')).toBeNull();
    expect(birthDateProblem('1899-12-31', today)).toContain('1900');
    expect(birthDateProblem('2026-12-03', today)).toContain('toekomst');
    expect(birthDateProblem('1990-05-12', today)).toBeNull();
    expect(cityProblem('B')).toContain('minstens 2');
    expect(cityProblem('Balen3')).toContain('alleen letters');
    expect(cityProblem("'s-Hertogenbosch")).toContain('alleen letters');
    expect(cityProblem('Sint-Niklaas')).toBeNull();
    expect(cityProblem('北京')).toBeNull();
  });

  it('reads a shared link, or nothing when it is incomplete', () => {
    expect(
      profileFromParams({ name: ' Wesley ', birthDate: '1990-05-12', city: 'Balen' }, today),
    ).toEqual({ name: 'Wesley', birthDate: '1990-05-12', city: 'Balen' });
    expect(profileFromParams({ name: 'Wesley', birthDate: '1990-05-12' }, today)).toBeNull();
    expect(
      profileFromParams({ name: 'Wesley', birthDate: 'gisteren', city: 'Balen' }, today),
    ).toBeNull();
  });
});
