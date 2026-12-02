import { TestBed } from '@angular/core/testing';
import { ProfileStore } from './profile.store';

/** jsdom's own localStorage, cleared around every test. */
describe('ProfileStore', () => {
  const profile = { name: 'Wesley', birthDate: '1987-01-17', city: 'Bergen, Nederland' };

  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('has no profile on a first visit', () => {
    expect(TestBed.inject(ProfileStore).last()).toBeNull();
  });

  it('keeps a sent profile in localStorage, so a reload or the next visit has it', () => {
    TestBed.inject(ProfileStore).remember(profile);
    expect(JSON.parse(localStorage.getItem('jiri.profile')!)).toEqual(profile);

    TestBed.resetTestingModule();
    expect(TestBed.inject(ProfileStore).last()).toEqual(profile);
  });

  it('forgets the profile, also in localStorage (the old key too)', () => {
    localStorage.setItem('fuxin.profile', JSON.stringify(profile));
    const store = TestBed.inject(ProfileStore);
    store.remember(profile);

    store.clear();

    expect(store.last()).toBeNull();
    expect(localStorage.getItem('jiri.profile')).toBeNull();
    expect(localStorage.getItem('fuxin.profile')).toBeNull();
  });
});
