/** @type {const} */
const themeColors = {
  // Yugo brand — purple + gold, shared with yugo-ops-mobile. The app follows
  // the system scheme, so dark variants matter.
  primary: { light: '#5B21B6', dark: '#8B5CF6' },
  primaryLight: { light: '#7C3AED', dark: '#A78BFA' },
  background: { light: '#FFFFFF', dark: '#111114' },
  surface: { light: '#F9FAFB', dark: '#1C1C21' },
  foreground: { light: '#111827', dark: '#ECEDEE' },
  muted: { light: '#6B7280', dark: '#9BA1A6' },
  border: { light: '#E5E7EB', dark: '#33363D' },
  accent: { light: '#F5C518', dark: '#F5C518' },
  success: { light: '#10B981', dark: '#34D399' },
  warning: { light: '#F59E0B', dark: '#FBBF24' },
  error: { light: '#EF4444', dark: '#F87171' },
};

module.exports = { themeColors };
