import { THEME_PRESETS, type ThemePreset } from './types';

export function getMatchingThemePreset(theme: ThemePreset) {
  return THEME_PRESETS.find(preset => preset.id === theme.id &&
    preset.primaryColor.toLowerCase() === theme.primaryColor.toLowerCase() &&
    preset.secondaryColor.toLowerCase() === theme.secondaryColor.toLowerCase() &&
    preset.backgroundColor.toLowerCase() === theme.backgroundColor.toLowerCase());
}

/** Shared CSS variables for dashboard surfaces and data graphics. */
export function getThemeTokens(theme: ThemePreset) {
  return {
    '--dv-accent': theme.primaryColor,
    '--dv-secondary': theme.secondaryColor,
    '--dv-surface': theme.backgroundColor,
    '--dv-text': '#ECF4F8',
    '--dv-muted': '#9BAAB9',
    '--dv-border': '#2B3945',
  };
}
