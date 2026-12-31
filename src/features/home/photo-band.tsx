import { router } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { BLEND_ANGLE, blendStyle } from '@/design-system/blend-style';
import { iconColorOn } from '@/design-system/icon-tile';
import { Icon } from '@/design-system/icons';
import { spacing, typography } from '@/design-system/tokens';
import { useThemeBlends, useThemeColors } from '@/design-system/use-theme-colors';
import type { Attachment } from '@/domain/attachments';
import { usePhoto } from '@/features/photos/photo-section';
import type { SearchLookup, SearchResultRow } from '@/features/search/search-display';
import { useTranslation } from '@/localization/localization-provider';

import {
  dashboardRow,
  rowLabel,
  type DashboardItem,
  type DashboardSectionData,
} from './dashboard-data';

/**
 * Panels alternate between a wide and a narrow frame, like the panels of a painted predella. The
 * second one runs past the edge of a phone screen, which shows that the band scrolls.
 */
const PANEL_WIDTHS = [228, 176] as const;
const PANEL_HEIGHT = 216;

/**
 * "Recently added" as a band of framed photos across the screen (O-083). It holds the same
 * entries as the plain section; one without a photo gets a panel in its collection's color.
 */
export function PhotoBand({
  data,
  lookup,
  today,
  covers,
}: {
  data: DashboardSectionData;
  lookup: SearchLookup;
  today: string;
  covers: ReadonlyMap<string, Attachment>;
}) {
  const blends = useThemeBlends();
  const { t, language } = useTranslation();
  const label = t(`home.section.${data.section}`);

  return (
    <View style={[styles.band, blendStyle(blends.band, BLEND_ANGLE.band)]}>
      <View style={styles.header}>
        <Text
          accessibilityRole="header"
          style={[typography.label, styles.shrink, { color: blends.onBandDetail }]}>
          {label}
        </Text>
        {data.hasMore ? (
          <Button
            variant="quiet"
            size="small"
            color={blends.onBand}
            label={t('home.seeAll')}
            accessibilityLabel={t('home.seeAllLabel', { section: label })}
            onPress={() => router.push(`/home/${data.section}`)}
          />
        ) : null}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.panels}>
        {data.items.map((item, index) => (
          <Panel
            key={item.entry.id}
            row={dashboardRow(item, lookup, today, t, language)}
            place={collectionNameOf(item, lookup)}
            photo={covers.get(item.entry.id)}
            width={PANEL_WIDTHS[index % PANEL_WIDTHS.length]}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function collectionNameOf({ entry }: DashboardItem, lookup: SearchLookup): string | undefined {
  if (entry.placement.kind === 'inbox') return undefined;
  return lookup.collections.get(entry.placement.collectionId)?.name;
}

function Panel({
  row,
  place,
  photo,
  width,
}: {
  row: SearchResultRow;
  place: string | undefined;
  photo: Attachment | undefined;
  width: number;
}) {
  const c = useThemeColors();
  const blends = useThemeBlends();
  const uri = usePhoto(photo, 'thumbnail');
  const accent = row.accent ?? c.highlight;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rowLabel(row)}
      onPress={() => router.push(`/entry/${row.id}`)}
      style={({ pressed }) => [styles.panel, { width }, pressed && styles.pressed]}>
      <View style={[styles.frame, { borderColor: blends.bandFrame }]}>
        {uri ? (
          <Image
            testID="band-photo"
            source={{ uri }}
            style={styles.fill}
            accessibilityIgnoresInvertColors
          />
        ) : photo && uri === undefined ? null : (
          <View style={[styles.fill, styles.iconPanel, { backgroundColor: accent }]}>
            <Icon name={row.icon} size={44} color={iconColorOn(accent)} />
          </View>
        )}
      </View>
      <View style={styles.caption}>
        <Text numberOfLines={2} style={[typography.rowTitle, { color: blends.onBand }]}>
          {row.title}
        </Text>
        {place ? (
          <Text numberOfLines={1} style={[typography.caption, { color: blends.onBandDetail }]}>
            {place}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  band: {
    // Reaches both screen edges, past the content padding of `Screen`.
    marginHorizontal: -spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md + 4,
    gap: spacing.xs,
  },
  header: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
  },
  shrink: {
    flexShrink: 1,
  },
  panels: {
    gap: spacing.sm + 4,
    paddingHorizontal: spacing.md,
  },
  panel: {
    gap: spacing.sm + 2,
  },
  pressed: {
    opacity: 0.7,
  },
  frame: {
    height: PANEL_HEIGHT,
    borderWidth: 1,
    padding: spacing.xs,
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  iconPanel: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  caption: {
    gap: 2,
  },
});
