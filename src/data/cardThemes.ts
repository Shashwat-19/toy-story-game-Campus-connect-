export const THEME_IDS = ['classic', 'galactic', 'golden'] as const;
export type ThemeId = (typeof THEME_IDS)[number];
export const DEFAULT_THEME: ThemeId = 'classic';

export function isThemeId(v: unknown): v is ThemeId {
  return typeof v === 'string' && (THEME_IDS as readonly string[]).includes(v);
}

export interface Theme {
  id: ThemeId;
  label: string;
  /** Background gradient stops, top to bottom. */
  background: string[];
  /** Outer frame gradient stops (diagonal). */
  frame: string[];
  frameInner: string;
  pattern: 'stripes' | 'stars' | 'foil';
  patternColour: string;
  /** Soft glow behind the toy. */
  glow: string;
  /** Text drawn straight on the background (event line, footer). */
  onBackground: string;
  /** Swatch shown on the theme chip in the customiser. */
  swatch: string;
}

export const CARD_THEMES: Record<ThemeId, Theme> = {
  classic: {
    id: 'classic',
    label: 'Classic Toy Box',
    background: ['#fff6e5', '#ffe7b0'],
    frame: ['#f47a6b', '#e8483b', '#c9362b'],
    frameInner: '#ffd24a',
    pattern: 'stripes',
    patternColour: '#e8483b',
    glow: '#ffd24a',
    onBackground: '#5b3a29',
    swatch: 'linear-gradient(135deg,#e8483b 0 50%,#ffd24a 50% 100%)',
  },
  galactic: {
    id: 'galactic',
    label: 'Galactic Edition',
    background: ['#2f56c4', '#4f86e6', '#8fd0f7'],
    frame: ['#9bd8fb', '#4a9fd8', '#2f56c4'],
    frameInner: '#fff6e5',
    pattern: 'stars',
    patternColour: '#fff6e5',
    glow: '#bfe9ff',
    onBackground: '#ffffff',
    swatch: 'radial-gradient(circle at 30% 30%,#fff 0 6%,transparent 7%),linear-gradient(160deg,#2f56c4,#8fd0f7)',
  },
  golden: {
    id: 'golden',
    label: 'Golden Collector Edition',
    background: ['#fffaf0', '#f6e6c3'],
    frame: ['#f9e7a1', '#d4a531', '#fff1b8', '#b8861f', '#f2d27a'],
    frameInner: '#fff6e5',
    pattern: 'foil',
    patternColour: '#ffffff',
    glow: '#ffe38a',
    onBackground: '#7a5a1a',
    swatch: 'linear-gradient(135deg,#f9e7a1,#d4a531 45%,#fff1b8 60%,#b8861f)',
  },
};
