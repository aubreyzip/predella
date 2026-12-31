import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { EmptyState, FadeIn, LoadingView } from '@/components/feedback';
import { BlendCard, blendCardStyle, Screen } from '@/components/layout';
import type { Collection, CollectionType } from '@/domain/catalog';
import { DASHBOARD } from '@/domain/dashboard';
import { toIsoDate } from '@/domain/dates';
import type { Entry } from '@/domain/entries';
import { IconTile } from '@/design-system/icon-tile';
import { Icon } from '@/design-system/icons';
import { radius, spacing, typography } from '@/design-system/tokens';
import { useThemeBlends, useThemeColors } from '@/design-system/use-theme-colors';
import { collectionAccent, collectionIcon } from '@/features/catalog/catalog-display';
import { useCatalogData } from '@/features/catalog/catalog-services';
import { loadLookup } from '@/features/search/search-lookup';
import { collectionTypeName } from '@/localization/catalog-names';
import { useTranslation } from '@/localization/localization-provider';

import { arrangeSections, loadDashboardSection, newestCaptured } from './dashboard-data';
import { DashboardSectionView, HomeSection } from './dashboard-section';
import { PhotoBand } from './photo-band';

type ShelfItem = { collection: Collection; type: CollectionType | undefined; count: number };

/**
 * Home (FR-070, O-067, O-083): the wordmark, the newest entries as a band of framed photos, what
 * is waiting in Quick notes, the dashboard sections (Coming up, Needs attention, Pinned), and a
 * shelf of collections, on a two-color page (O-082). Without photos, Recently added is a plain
 * section after the others (O-084). A section with nothing in it is hidden; when all are empty,
 * one note says what fills them and points to Quick Add (FR-071, FR-076).
 */
export function HomeScreen() {
  const { t } = useTranslation();
  const c = useThemeColors();
  const { data } = useCatalogData(async (services) => {
    const { entries, collections, collectionTypes, dashboard } = services;
    const today = toIsoDate(new Date());
    const [types, active, counts, inbox, lookup, sections] = await Promise.all([
      collectionTypes.listAll(),
      collections.list({ archived: false }),
      dashboard.activeCountsByCollection(),
      entries.listInbox({ archived: false }),
      loadLookup(services),
      Promise.all(
        DASHBOARD.sections.map((section) =>
          loadDashboardSection(services, section, DASHBOARD.previewLimit, today),
        ),
      ),
    ]);
    const covers = await services.photos.covers(
      sections.flatMap((section) => section.items.map(({ entry }) => entry.id)),
    );
    const typeById = new Map(types.map((type) => [type.id, type]));
    const shelf: ShelfItem[] = active.map((collection) => ({
      collection,
      type: typeById.get(collection.typeId),
      count: counts.get(collection.id) ?? 0,
    }));
    return { inbox, shelf, lookup, sections, covers, today };
  });

  if (!data) return <LoadingView />;
  const { band, listed } = arrangeSections(data.sections, (id) => data.covers.has(id));

  return (
    <Screen tab blend>
      <FadeIn>
        <View style={styles.masthead}>
          <Text accessibilityRole="header" style={[typography.display, { color: c.textPrimary }]}>
            Predella
          </Text>
          <Text style={[styles.tagline, { color: c.textSecondary }]}>{t('app.tagline')}</Text>
        </View>
      </FadeIn>

      {band ? (
        <FadeIn delay={30}>
          <PhotoBand data={band} lookup={data.lookup} today={data.today} covers={data.covers} />
        </FadeIn>
      ) : null}

      <FadeIn delay={60}>
        <InboxCard entries={data.inbox} />
      </FadeIn>

      {listed.length > 0 ? (
        <FadeIn delay={90}>
          <View style={styles.sections}>
            {listed.map((section) => (
              <DashboardSectionView
                key={section.section}
                data={section}
                lookup={data.lookup}
                today={data.today}
                covers={data.covers}
              />
            ))}
          </View>
        </FadeIn>
      ) : band ? null : (
        <FadeIn delay={90}>
          <BlendCard>
            <EmptyState
              compact
              onBlend
              icon="sparkles-outline"
              title={t('home.emptyTitle')}
              body={t('home.emptyBody')}
            />
          </BlendCard>
        </FadeIn>
      )}

      <FadeIn delay={120}>
        <HomeSection
          label={t('home.yourCollections')}
          trailing={
            data.shelf.length > 0 ? (
              <Button
                variant="quiet"
                size="small"
                label={t('home.allCollections')}
                onPress={() => router.navigate('/collections')}
              />
            ) : null
          }>
          {data.shelf.length === 0 ? (
            <BlendCard>
              <EmptyState compact onBlend icon="albums-outline" title={t('home.noCollections')}>
                <Button
                  icon="add"
                  label={t('home.createCollection')}
                  onPress={() => router.push('/collection/new')}
                />
              </EmptyState>
            </BlendCard>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.shelfScroll}
              contentContainerStyle={styles.shelf}>
              {data.shelf.map((item) => (
                <CollectionCard key={item.collection.id} item={item} />
              ))}
            </ScrollView>
          )}
        </HomeSection>
      </FadeIn>
    </Screen>
  );
}

/** Quick notes: how many are waiting and the newest one, or a calm "all sorted" line. */
function InboxCard({ entries }: { entries: Entry[] }) {
  const c = useThemeColors();
  const blends = useThemeBlends();
  const { t } = useTranslation();
  const newest = newestCaptured(entries)?.title ?? t('home.inboxClear');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('inbox.open', { count: entries.length })}
      accessibilityValue={{ text: newest }}
      onPress={() => router.push('/inbox')}
      style={({ pressed }) => [styles.inbox, blendCardStyle(blends), pressed && styles.pressed]}>
      <View style={styles.inboxText}>
        <Text style={[typography.rowTitle, { color: blends.onCard }]}>{t('inbox.title')}</Text>
        <Text
          numberOfLines={entries.length > 0 ? 1 : undefined}
          style={[typography.bodySmall, { color: blends.onCard }]}>
          {newest}
        </Text>
      </View>
      {/* The count only appears when something is waiting; "0" in a filled badge is noise. */}
      {entries.length > 0 ? (
        <View style={[styles.count, { backgroundColor: c.primary }]}>
          <Text style={[styles.countText, { color: c.onPrimary }]}>{entries.length}</Text>
        </View>
      ) : null}
      <Icon name="chevron-forward" size={18} color={blends.onCard} />
    </Pressable>
  );
}

/** A collection on the Home shelf: its face, name, type, and how many active entries it holds. */
function CollectionCard({ item }: { item: ShelfItem }) {
  const blends = useThemeBlends();
  const { t } = useTranslation();
  const { collection, type, count } = item;
  const typeName = type ? collectionTypeName(type, t) : undefined;
  const countText = t('collections.entryCount', { count });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[collection.name, typeName, countText].filter(Boolean).join(', ')}
      onPress={() => router.push(`/collection/${collection.id}`)}
      style={({ pressed }) => [styles.card, blendCardStyle(blends), pressed && styles.pressed]}>
      <IconTile
        icon={collectionIcon(collection, type)}
        accent={collectionAccent(collection, type)}
        size={48}
      />
      <Text numberOfLines={2} style={[typography.rowTitle, { color: blends.onCard }]}>
        {collection.name}
      </Text>
      <Text numberOfLines={1} style={[typography.caption, { color: blends.onCard }]}>
        {[typeName, countText].filter(Boolean).join(' · ')}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  masthead: {
    gap: spacing.xs,
    paddingTop: spacing.sm,
  },
  tagline: {
    ...typography.body,
  },
  pressed: {
    opacity: 0.6,
  },
  inbox: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  inboxText: {
    flex: 1,
    gap: 2,
  },
  count: {
    minWidth: 28,
    height: 28,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    ...typography.caption,
    fontWeight: '700',
  },
  sections: {
    gap: spacing.lg,
  },
  shelfScroll: {
    marginHorizontal: -spacing.md,
  },
  shelf: {
    gap: spacing.sm + 4,
    paddingHorizontal: spacing.md,
  },
  card: {
    width: 152,
    minHeight: 148,
    padding: spacing.md,
    gap: spacing.sm,
  },
});
