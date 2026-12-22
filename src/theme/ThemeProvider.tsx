import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DARK_COLORS,
  FONT_SIZES,
  FontScaleMode,
  FontSizes,
  LIGHT_COLORS,
  ThemeColors,
  ThemeMode,
} from './tokens';

const THEME_STORAGE_KEY = '@pockettrim/theme_mode';
const FONT_SCALE_STORAGE_KEY = '@pockettrim/font_scale';

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  fontScale: FontScaleMode;
  fontSizes: FontSizes;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
  setFontScale: (scale: FontScaleMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('light');
  const [fontScale, setFontScaleState] = useState<FontScaleMode>('normal');

  useEffect(() => {
    (async () => {
      try {
        const [savedMode, savedScale] = await Promise.all([
          AsyncStorage.getItem(THEME_STORAGE_KEY),
          AsyncStorage.getItem(FONT_SCALE_STORAGE_KEY),
        ]);
        if (savedMode === 'light' || savedMode === 'dark') {
          setMode(savedMode);
        }
        if (savedScale === 'normal' || savedScale === 'large') {
          setFontScaleState(savedScale);
        }
      } catch {
        // Fallback to defaults
      }
    })();
  }, []);

  const setThemeMode = (newMode: ThemeMode) => {
    setMode(newMode);
    AsyncStorage.setItem(THEME_STORAGE_KEY, newMode).catch(() => {});
  };

  const toggleTheme = () => {
    setThemeMode(mode === 'light' ? 'dark' : 'light');
  };

  const setFontScale = (scale: FontScaleMode) => {
    setFontScaleState(scale);
    AsyncStorage.setItem(FONT_SCALE_STORAGE_KEY, scale).catch(() => {});
  };

  const isDark = mode === 'dark';
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;
  const fontSizes = FONT_SIZES[fontScale];

  return (
    <ThemeContext.Provider
      value={{
        mode,
        isDark,
        colors,
        fontScale,
        fontSizes,
        toggleTheme,
        setThemeMode,
        setFontScale,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
