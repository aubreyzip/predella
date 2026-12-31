import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { BlendCard, Group } from '@/components/layout';
import { spacing, typography } from '@/design-system/tokens';
import { useThemeBlends, useThemeColors } from '@/design-system/use-theme-colors';
import type { Attachment } from '@/domain/attachments';
import { ListRow } from '@/features/catalog/list-row';
import type { SearchLookup } from '@/features/search/search-display';
import { useTranslation } from '@/localization/localization-provider';

import {
  dashboardRow,
  rowLabel,
  type DashboardItem,
  type DashboardSectionData,
} from './dashboard-data';
import { EntryFace, FACE_SIZE } from './entry-face';

/** The rows of a section's full list ("See all"), each opening its entry. */
export function DashboardRows({
  items,
  lookup,
  today,
}: {
  items: readonly DashboardItem[];
  lookup: SearchLookup;
  today: string;
}) {
  const { t, language } = useTranslation();
  return (
    <Group>
      {items.map((item) => {
        const row = dashboardRow(item, lookup, today, t, language);
        return (
          <ListRow
            key={row.id}
            icon={row.icon}
            accent={row.accent}
            title={row.title}
            subtitle={row.subtitle}
            meta={row.meta}
            badges={row.badges}
            onPress={() => router.push(`/entry/${row.id}`)}
          />
        );
      })}
    </Group>
  );
}

/** A titled part of Home, in the display serif, with an optional action beside the title. */
export function HomeSection({
  label,
  trailing,
  children,
}: {
  label: string;
  trailing?: ReactNode;
  children: ReactNode;
}) {
  const c = useThemeColors();
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text
          accessibilityRole="header"
          style={[typography.sectionTitle, styles.shrink, { color: c.textPrimary }]}>
          {label}
        </Text>
        {trailing}
      </View>
      {children}
    </View>
  );
}

/**
 * A Home section: its title, "See all" when more qualify, and its first entries (O-067) on a
 * blended card, each with its photo when it has one (O-083).
 */
export function DashboardSectionView({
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
  const { t } = useTranslation();
  const label = t(`home.section.${data.section}`);
  return (
    <HomeSection
      label={label}
      trailing={
        data.hasMore ? (
          <Button
            variant="quiet"
            size="small"
            label={t('home.seeAll')}
            accessibilityLabel={t('home.seeAllLabel', { section: label })}
            onPress={() => router.push(`/home/${data.section}`)}
          />
        ) : null
      }>
      <BlendCard dividerInset={spacing.md + FACE_SIZE + spacing.md}>
        {data.items.map((item) => (
          <HomeRow
            key={item.entry.id}
            item={item}
            lookup={lookup}
            today={today}
            photo={covers.get(item.entry.id)}
          />
        ))}
      </BlendCard>
    </HomeSection>
  );
}

/**
 * One entry on a Home card. The day of an upcoming entry, or a single badge, stands at the end
 * of the row; several badges go under the text, where they have room.
 */
function HomeRow({
  item,
  lookup,
  today,
  photo,
}: {
  item: DashboardItem;
  lookup: SearchLookup;
  today: string;
  photo: Attachment | undefined;
}) {
  const blends = useThemeBlends();
  const { t, language } = useTranslation();
  const row = dashboardRow(item, lookup, today, t, language);
  const day = item.day === undefined ? undefined : row.meta;
  const detail = [row.subtitle, day === undefined ? row.meta : undefined]
    .filter(Boolean)
    .join(' · ');
  const badgeAtEnd = day === undefined && row.badges.length === 1;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rowLabel(row)}
      onPress={() => router.push(`/entry/${row.id}`)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <EntryFace photo={photo} icon={row.icon} accent={row.accent} />
      <View style={styles.text}>
        <Text numberOfLines={2} style={[typography.rowTitle, { color: blends.onCard }]}>
          {row.title}
        </Text>
        {detail ? (
          <Text numberOfLines={1} style={[typography.caption, { color: blends.onCard }]}>
            {detail}
          </Text>
        ) : null}
        {row.badges.length > 0 && !badgeAtEnd ? (
          <View style={styles.badges}>
            {row.badges.map((badge) => (
              <Chip key={badge} label={badge} />
            ))}
          </View>
        ) : null}
      </View>
      {day ? <Text style={[styles.day, { color: blends.onCard }]}>{day}</Text> : null}
      {badgeAtEnd ? (
        <View style={styles.end}>
          <Chip label={row.badges[0]} />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.xs,
  },
  sectionHeader: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    // With large text the action goes under the title instead of breaking a long word.
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  shrink: {
    flexShrink: 1,
  },
  row: {
    minHeight: 80,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  pressed: {
    opacity: 0.6,
  },
  text: {
    flex: 1,
    gap: 3,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: 2,
  },
  day: {
    ...typography.rowTitle,
    fontFamily: typography.sectionTitle.fontFamily,
    fontWeight: '700',
    // A date with a time wraps instead of squeezing the title.
    maxWidth: '36%',
    textAlign: 'right',
  },
  end: {
    maxWidth: '40%',
  },
});
