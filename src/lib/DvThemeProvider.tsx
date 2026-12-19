import { createContext, useContext, type ReactNode } from 'react';
import { THEME_PRESETS, type ThemePreset } from './types';

const ThemeContext = createContext<ThemePreset | null>(null);

export interface DvThemeProviderProps {
  /** A preset ID or custom palette. Pass null to use each component's own colors. */
  theme?: string | ThemePreset | null;
  children?: ReactNode;
}

export function DvThemeProvider({ theme, children }: DvThemeProviderProps) {
  const inherited = useDvTheme();
  const selected = typeof theme === 'string' ? THEME_PRESETS.find(preset => preset.id === theme) : theme;
  return <ThemeContext.Provider value={selected === undefined ? inherited : selected}>{children}</ThemeContext.Provider>;
}

export function useDvTheme(): ThemePreset | null {
  return useContext(ThemeContext);
}

type ComponentPalette = Pick<ThemePreset, 'primaryColor' | 'secondaryColor'> & { backgroundColor?: string };

export function resolveThemedConfig<T extends ComponentPalette>(defaults: T, config: Partial<T> | undefined, theme: ThemePreset | null): T {
  return {
    ...defaults,
    ...config,
    primaryColor: config?.primaryColor ?? theme?.primaryColor ?? defaults.primaryColor,
    secondaryColor: config?.secondaryColor ?? theme?.secondaryColor ?? defaults.secondaryColor,
    ...(defaults.backgroundColor !== undefined && {
      backgroundColor: config?.backgroundColor ?? theme?.backgroundColor ?? defaults.backgroundColor,
    }),
  };
}
