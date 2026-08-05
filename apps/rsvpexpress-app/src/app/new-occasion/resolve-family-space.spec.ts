import { IUserRecord, IUserSpaceBrief } from '@sneat/auth-models';
import { resolveFamilySpaceID } from './resolve-family-space';

// Task 4 (personal-celebration#ac:creates-in-family-space): the on-ramp must
// deterministically resolve the host's family space, and never dead-end when
// there isn't one.
describe('resolveFamilySpaceID', () => {
  const brief = (type: IUserSpaceBrief['type']): IUserSpaceBrief => ({
    title: `${type} space`,
    type,
    roles: ['creator'],
    userContactID: 'c1',
  });
  const record = (spaces: Record<string, IUserSpaceBrief>): IUserRecord =>
    ({ title: 'Test User', spaces }) as IUserRecord;

  it('returns null when the user has no spaces at all', () => {
    expect(resolveFamilySpaceID(null)).toBeNull();
    expect(resolveFamilySpaceID(undefined)).toBeNull();
    expect(resolveFamilySpaceID(record({}))).toBeNull();
  });

  it('returns null when the user has spaces but none are family', () => {
    expect(
      resolveFamilySpaceID(record({ t1: brief('team'), p1: brief('personal') })),
    ).toBeNull();
  });

  it('returns the single family space id, ignoring non-family spaces', () => {
    expect(
      resolveFamilySpaceID(record({ s1: brief('family'), t1: brief('team') })),
    ).toBe('s1');
  });

  it('returns a deterministic default (lowest id) among multiple family spaces', () => {
    expect(
      resolveFamilySpaceID(record({ sB: brief('family'), sA: brief('family') })),
    ).toBe('sA');
  });
});
