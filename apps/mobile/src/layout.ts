import { useWindowDimensions } from 'react-native';

/**
 * Desktop layout. Windows at least this wide get a sidebar instead of the tab
 * bar, a centred content column, card grids and two-column detail pages.
 * Anything narrower (phones, tablets in portrait) keeps the phone layout as is.
 */
export const WIDE = 1024;
export const SIDEBAR_WIDTH = 248;
export const CONTENT_MAX = 1120;
export const CONTENT_PADDING = 36;
export const GRID_GAP = 12;

export const useWide = (): boolean => useWindowDimensions().width >= WIDE;

/** How many cards of at least `minWidth` fit side by side: always 1 on phones. */
export function useColumns(minWidth = 320): number {
  const { width } = useWindowDimensions();
  if (width < WIDE) return 1;
  const content = Math.min(width - SIDEBAR_WIDTH, CONTENT_MAX) - CONTENT_PADDING * 2;
  return Math.max(1, Math.floor((content + GRID_GAP) / (minWidth + GRID_GAP)));
}
