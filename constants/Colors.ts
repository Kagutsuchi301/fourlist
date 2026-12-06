// Palette: dark-elegant minimal base (user-selected direction).
// Accent is a warm off-white used sparingly for primary actions/progress to keep contrast and restraint.
const accent = '#E7E5E4';

export default {
  light: {
    text: '#18181B',
    textSecondary: '#52525B',
    background: '#FAFAFA',
    surface: '#FFFFFF',
    surfaceElevated: '#F4F4F5',
    border: '#E4E4E7',
    tint: '#18181B',
    tabIconDefault: '#A1A1AA',
    tabIconSelected: '#18181B',
    accent,
  },
  dark: {
    text: '#F4F4F5',
    textSecondary: '#A1A1AA',
    background: '#0A0A0C',
    surface: '#141418',
    surfaceElevated: '#1C1C22',
    border: '#26262E',
    tint: accent,
    tabIconDefault: '#71717A',
    tabIconSelected: accent,
    accent,
  },
};
