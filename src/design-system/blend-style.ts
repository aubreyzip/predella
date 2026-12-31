import type { ViewStyle } from 'react-native';

import type { Blend } from './tokens';

/** The direction a blend runs in, as a CSS angle: 180deg is top to bottom. */
export const BLEND_ANGLE = { background: 180, card: 150, band: 120 } as const;

/**
 * A smooth two-color background (O-082). React Native draws it itself, so it needs no library.
 * The plain color underneath is what shows if a gradient cannot be drawn.
 */
export function blendStyle(blend: Blend, angle: number): ViewStyle {
  return {
    backgroundColor: blend.from,
    backgroundImage: `linear-gradient(${angle}deg, ${blend.from}, ${blend.to})`,
  };
}
