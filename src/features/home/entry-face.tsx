import { Image, StyleSheet, View } from 'react-native';

import { IconTile } from '@/design-system/icon-tile';
import type { IconName } from '@/design-system/icons';
import { radius } from '@/design-system/tokens';
import { useThemeColors } from '@/design-system/use-theme-colors';
import type { Attachment } from '@/domain/attachments';
import { usePhoto } from '@/features/photos/photo-section';

export const FACE_SIZE = 56;

/**
 * What stands for an entry in a Home row (O-083): its first photo, or its collection's icon tile
 * when it has none or the photo cannot be opened. Decorative; the row's text names the entry.
 */
export function EntryFace({
  photo,
  icon,
  accent,
}: {
  photo: Attachment | undefined;
  icon: IconName;
  accent?: string | null;
}) {
  const c = useThemeColors();
  const uri = usePhoto(photo, 'thumbnail');
  if (!photo || uri === null) return <IconTile icon={icon} accent={accent} size={FACE_SIZE} />;
  return (
    <View style={[styles.photo, { backgroundColor: c.surface }]}>
      {uri ? (
        <Image
          testID="entry-photo"
          source={{ uri }}
          style={styles.fill}
          accessibilityIgnoresInvertColors
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  photo: {
    width: FACE_SIZE,
    height: FACE_SIZE,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  fill: {
    width: '100%',
    height: '100%',
  },
});
