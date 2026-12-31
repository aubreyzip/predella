import type { DashboardSection } from '@/domain/dashboard';
import type { Entry } from '@/domain/entries';

import {
  arrangeSections,
  dayLabel,
  newestCaptured,
  type DashboardSectionData,
} from '../dashboard-data';

const section = (name: DashboardSection, ...ids: string[]) =>
  ({
    section: name,
    items: ids.map((id) => ({ entry: { id } })),
    hasMore: false,
  }) as unknown as DashboardSectionData;

describe('the order of Home (O-083, O-084)', () => {
  const upcoming = section('upcoming', 'a');
  const pinned = section('pinned');
  const recent = section('recent', 'a', 'b');

  it('lifts Recently added into the band when one of its entries has a photo', () => {
    const { band, listed } = arrangeSections([upcoming, pinned, recent], (id) => id === 'b');
    expect(band).toBe(recent);
    expect(listed).toEqual([upcoming]);
  });

  it('keeps Recently added last in the list without photos', () => {
    const { band, listed } = arrangeSections([upcoming, pinned, recent], () => false);
    expect(band).toBeNull();
    expect(listed).toEqual([upcoming, recent]);
  });

  it('ignores photos of entries that are not recent', () => {
    const only = section('recent', 'b');
    expect(arrangeSections([upcoming, only], (id) => id === 'a').band).toBeNull();
  });
});

describe('the note on the Quick notes card (O-083)', () => {
  it('is the one captured last, even when an older one is pinned or edited', () => {
    const note = (id: string, createdAt: string) => ({ id, createdAt }) as Entry;
    const pinnedOld = note('old', '2026-12-01T08:00:00.000Z');
    const newest = note('new', '2026-12-03T08:00:00.000Z');
    const middle = note('mid', '2026-12-02T08:00:00.000Z');

    expect(newestCaptured([pinnedOld, newest, middle])).toBe(newest);
    expect(newestCaptured([])).toBeUndefined();
  });
});

describe('the day of an upcoming entry', () => {
  it('leaves out the year, also just after New Year', () => {
    const t = ((key: string) => key) as Parameters<typeof dayLabel>[2];
    expect(dayLabel('2027-01-04', '2026-12-31', t, 'en')).toBe('Mon, Jan 4');
    expect(dayLabel('2027-01-01', '2026-12-31', t, 'en')).toBe('home.tomorrow');
  });
});
