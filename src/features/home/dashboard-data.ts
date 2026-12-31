import { selectUpcoming, type DashboardSection } from '@/domain/dashboard';
import { addDays, localDate } from '@/domain/dates';
import type { Entry } from '@/domain/entries';
import type { SupportedLanguage } from '@/domain/settings';
import type { CatalogServices } from '@/features/catalog/catalog-services';
import { formatTime } from '@/features/entries/entry-format';
import {
  searchResultRow,
  type SearchLookup,
  type SearchResultRow,
} from '@/features/search/search-display';
import type { Translate } from '@/localization/i18n';

/** One dashboard entry; `day` is the local day an Upcoming entry falls on. */
export type DashboardItem = { entry: Entry; day?: string };

export type DashboardSectionData = {
  section: DashboardSection;
  items: DashboardItem[];
  /** More entries qualify than `items` holds; Home offers "See all". */
  hasMore: boolean;
};

/** Up to `limit` entries of one section (O-067). `today` is the device's `YYYY-MM-DD`. */
export async function loadDashboardSection(
  { dashboard }: CatalogServices,
  section: DashboardSection,
  limit: number,
  today: string,
): Promise<DashboardSectionData> {
  if (section === 'upcoming') {
    const upcoming = selectUpcoming(await dashboard.upcomingCandidates(today), today);
    return { section, items: upcoming.slice(0, limit), hasMore: upcoming.length > limit };
  }
  const list =
    section === 'pending'
      ? await dashboard.pending(limit, today)
      : section === 'pinned'
        ? await dashboard.pinned(limit)
        : await dashboard.recent(limit);
  return { section, items: list.entries.map((entry) => ({ entry })), hasMore: list.hasMore };
}

/**
 * Which section Home shows as the photo band, and the ones it lists below (O-083). The band is
 * "Recently added", and only when one of its entries has a photo (O-084); otherwise that
 * section keeps its O-067 place in the list. Empty sections are left out.
 */
export function arrangeSections(
  sections: readonly DashboardSectionData[],
  hasPhoto: (entryId: string) => boolean,
): { band: DashboardSectionData | null; listed: DashboardSectionData[] } {
  const filled = sections.filter((section) => section.items.length > 0);
  const band =
    filled.find(
      ({ section, items }) => section === 'recent' && items.some(({ entry }) => hasPhoto(entry.id)),
    ) ?? null;
  return { band, listed: filled.filter((section) => section !== band) };
}

/**
 * The Quick note captured last. The list itself puts pinned notes first and then the ones edited
 * last, so its first item is not always the newest.
 */
export const newestCaptured = (entries: readonly Entry[]): Entry | undefined =>
  entries.reduce<Entry | undefined>(
    (newest, entry) => (newest && newest.createdAt >= entry.createdAt ? newest : entry),
    undefined,
  );

/** What a screen reader hears for an entry: title, where it lives, detail, then its badges. */
export const rowLabel = (row: SearchResultRow) =>
  [row.title, row.subtitle, row.meta, ...row.badges].filter(Boolean).join(', ');

/**
 * "Today", "Tomorrow", or a short weekday and date such as "Fri, Dec 18". Never the year: an
 * upcoming day is at most two weeks away.
 */
export function dayLabel(
  day: string,
  today: string,
  t: Translate,
  language: SupportedLanguage,
): string {
  if (day === today) return t('home.today');
  if (day === addDays(today, 1)) return t('home.tomorrow');
  return new Intl.DateTimeFormat(language, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(localDate(day));
}

/**
 * How a dashboard entry is shown: like a search result (where it lives, its badges), except that
 * an Upcoming entry's detail is the day it falls on, with its time when it has one.
 */
export function dashboardRow(
  item: DashboardItem,
  lookup: SearchLookup,
  today: string,
  t: Translate,
  language: SupportedLanguage,
): SearchResultRow {
  const row = searchResultRow(item.entry, lookup, t, language);
  if (item.day === undefined) return row;
  const day = dayLabel(item.day, today, t, language);
  const time = item.entry.startsAtUtc ? formatTime(item.entry.startsAtUtc, language) : null;
  return { ...row, meta: time ? `${day}, ${time}` : day };
}
