import { useAppearance } from './appearance-provider';
import { blends, type BlendColors, type SemanticColors } from './tokens';

/** Semantic colors for the resolved appearance (user preference, or the OS when set to System). */
export function useThemeColors(): SemanticColors {
  return useAppearance().colors;
}

/** The two-color blends for the resolved appearance (O-082). */
export function useThemeBlends(): BlendColors {
  return blends[useAppearance().scheme];
}
