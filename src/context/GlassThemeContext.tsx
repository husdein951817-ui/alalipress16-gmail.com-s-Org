import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppTheme } from '../types';
import { useApp } from './AppContext';
import {
  buildAllGlassCssVars,
  createDefaultCustomizerData,
  createDefaultThemeGlassConfig,
  LiquidGlassCustomizerData,
  loadGlassCustomizerData,
  saveGlassCustomizerData,
  ThemeGlassConfig,
} from '../utils/glassThemeStorage';

interface GlassThemeContextValue {
  customizerData: LiquidGlassCustomizerData;
  applyThemeGlassConfig: (theme: AppTheme, config: ThemeGlassConfig) => void;
  resetThemeGlassConfig: (theme: AppTheme) => void;
  resetAllGlassConfigs: () => void;
  copyGlassConfigToOtherTheme: (sourceTheme: AppTheme, config: ThemeGlassConfig) => void;
  addFavoriteColor: (hex: string) => void;
  removeFavoriteColor: (hex: string) => void;
}

const GlassThemeContext = createContext<GlassThemeContextValue | undefined>(undefined);

export const GlassThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings } = useApp();
  const [customizerData, setCustomizerData] = useState<LiquidGlassCustomizerData>(() =>
    loadGlassCustomizerData()
  );

  // Sync CSS variables cleanly to documentElement whenever active theme or saved config changes
  useEffect(() => {
    const activeTheme = settings.theme;
    const activeConfig = customizerData[activeTheme];
    const cssVars = buildAllGlassCssVars(activeConfig, activeTheme);
    const rootStyle = document.documentElement.style;

    for (const [prop, val] of Object.entries(cssVars)) {
      rootStyle.setProperty(prop, val);
    }
  }, [settings.theme, customizerData]);

  const applyThemeGlassConfig = useCallback((theme: AppTheme, config: ThemeGlassConfig) => {
    setCustomizerData((prev) => {
      const next: LiquidGlassCustomizerData = {
        ...prev,
        [theme]: config,
      };
      saveGlassCustomizerData(next);
      return next;
    });
  }, []);

  const resetThemeGlassConfig = useCallback((theme: AppTheme) => {
    setCustomizerData((prev) => {
      const next: LiquidGlassCustomizerData = {
        ...prev,
        [theme]: createDefaultThemeGlassConfig(theme),
      };
      saveGlassCustomizerData(next);
      return next;
    });
  }, []);

  const resetAllGlassConfigs = useCallback(() => {
    const defaults = createDefaultCustomizerData();
    setCustomizerData((prev) => {
      const next: LiquidGlassCustomizerData = {
        ...defaults,
        favorites: prev.favorites,
      };
      saveGlassCustomizerData(next);
      return next;
    });
  }, []);

  const copyGlassConfigToOtherTheme = useCallback(
    (sourceTheme: AppTheme, config: ThemeGlassConfig) => {
      const targetTheme: AppTheme = sourceTheme === 'dark' ? 'light' : 'dark';
      setCustomizerData((prev) => {
        const cloned: ThemeGlassConfig = JSON.parse(JSON.stringify(config));
        const next: LiquidGlassCustomizerData = {
          ...prev,
          [sourceTheme]: JSON.parse(JSON.stringify(config)),
          [targetTheme]: cloned,
        };
        saveGlassCustomizerData(next);
        return next;
      });
    },
    []
  );

  const addFavoriteColor = useCallback((hex: string) => {
    const normalized = hex.toLowerCase();
    setCustomizerData((prev) => {
      if (prev.favorites.includes(normalized)) return prev;
      const next: LiquidGlassCustomizerData = {
        ...prev,
        favorites: [normalized, ...prev.favorites].slice(0, 18),
      };
      saveGlassCustomizerData(next);
      return next;
    });
  }, []);

  const removeFavoriteColor = useCallback((hex: string) => {
    const normalized = hex.toLowerCase();
    setCustomizerData((prev) => {
      const next: LiquidGlassCustomizerData = {
        ...prev,
        favorites: prev.favorites.filter((c) => c.toLowerCase() !== normalized),
      };
      saveGlassCustomizerData(next);
      return next;
    });
  }, []);

  return (
    <GlassThemeContext.Provider
      value={{
        customizerData,
        applyThemeGlassConfig,
        resetThemeGlassConfig,
        resetAllGlassConfigs,
        copyGlassConfigToOtherTheme,
        addFavoriteColor,
        removeFavoriteColor,
      }}
    >
      {children}
    </GlassThemeContext.Provider>
  );
};

export function useGlassTheme(): GlassThemeContextValue {
  const ctx = useContext(GlassThemeContext);
  if (!ctx) {
    throw new Error('useGlassTheme must be used within GlassThemeProvider');
  }
  return ctx;
}
