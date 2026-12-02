import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppTheme } from '../types';
import {
  DEFAULT_THEME_BACKGROUND_CONFIG,
  loadThemeBackground,
  removeThemeBackground,
  saveThemeBackground,
  ThemeBackgroundConfig,
} from '../utils/backgroundStorage';

export interface ThemeBackgroundRuntime {
  config: ThemeBackgroundConfig;
  blob: Blob | null;
  objectUrl: string | null;
  loadError: boolean;
}

interface BackgroundContextValue {
  backgrounds: Record<AppTheme, ThemeBackgroundRuntime>;
  isBackgroundLoaded: boolean;
  applyThemeBackground: (
    theme: AppTheme,
    config: ThemeBackgroundConfig,
    blobOverride?: Blob | null
  ) => Promise<void>;
  clearThemeBackground: (theme: AppTheme) => Promise<void>;
  copyBackgroundToOtherTheme: (
    sourceTheme: AppTheme,
    sourceConfig: ThemeBackgroundConfig,
    sourceBlob?: Blob | null
  ) => Promise<void>;
  markLoadError: (theme: AppTheme) => void;
}

const emptyEntry = (): ThemeBackgroundRuntime => ({
  config: { ...DEFAULT_THEME_BACKGROUND_CONFIG },
  blob: null,
  objectUrl: null,
  loadError: false,
});

const BackgroundContext = createContext<BackgroundContextValue | undefined>(undefined);

export const BackgroundProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [backgrounds, setBackgrounds] = useState<Record<AppTheme, ThemeBackgroundRuntime>>({
    light: emptyEntry(),
    dark: emptyEntry(),
  });
  const [isBackgroundLoaded, setIsBackgroundLoaded] = useState(false);

  const objectUrlsRef = useRef<Record<AppTheme, string | null>>({
    light: null,
    dark: null,
  });

  const revokeUrlForTheme = (theme: AppTheme) => {
    const existing = objectUrlsRef.current[theme];
    if (existing) {
      URL.revokeObjectURL(existing);
      objectUrlsRef.current[theme] = null;
    }
  };

  useEffect(() => {
    let mounted = true;

    const hydrate = async () => {
      const [lightData, darkData] = await Promise.all([
        loadThemeBackground('light'),
        loadThemeBackground('dark'),
      ]);

      if (!mounted) return;

      const lightUrl =
        lightData.config.hasCustomImage && lightData.blob
          ? URL.createObjectURL(lightData.blob)
          : null;
      const darkUrl =
        darkData.config.hasCustomImage && darkData.blob
          ? URL.createObjectURL(darkData.blob)
          : null;

      objectUrlsRef.current.light = lightUrl;
      objectUrlsRef.current.dark = darkUrl;

      setBackgrounds({
        light: {
          config: lightData.config,
          blob: lightData.blob,
          objectUrl: lightUrl,
          loadError: false,
        },
        dark: {
          config: darkData.config,
          blob: darkData.blob,
          objectUrl: darkUrl,
          loadError: false,
        },
      });
      setIsBackgroundLoaded(true);
    };

    hydrate();

    return () => {
      mounted = false;
      revokeUrlForTheme('light');
      revokeUrlForTheme('dark');
    };
  }, []);

  const applyThemeBackground = useCallback(
    async (theme: AppTheme, config: ThemeBackgroundConfig, blobOverride?: Blob | null) => {
      const nextBlob =
        blobOverride !== undefined ? blobOverride : backgrounds[theme].blob;

      const hasImage = Boolean(config.hasCustomImage && nextBlob);
      const normalizedConfig: ThemeBackgroundConfig = {
        ...DEFAULT_THEME_BACKGROUND_CONFIG,
        ...config,
        hasCustomImage: hasImage,
      };

      await saveThemeBackground(theme, normalizedConfig, hasImage ? nextBlob : null);

      let nextUrl = objectUrlsRef.current[theme];
      if (!hasImage) {
        revokeUrlForTheme(theme);
        nextUrl = null;
      } else if (blobOverride !== undefined || !nextUrl) {
        revokeUrlForTheme(theme);
        nextUrl = nextBlob ? URL.createObjectURL(nextBlob) : null;
        objectUrlsRef.current[theme] = nextUrl;
      }

      setBackgrounds((prev) => ({
        ...prev,
        [theme]: {
          config: normalizedConfig,
          blob: hasImage ? nextBlob : null,
          objectUrl: nextUrl,
          loadError: false,
        },
      }));
    },
    [backgrounds]
  );

  const clearThemeBackground = useCallback(async (theme: AppTheme) => {
    await removeThemeBackground(theme);
    revokeUrlForTheme(theme);

    setBackgrounds((prev) => ({
      ...prev,
      [theme]: emptyEntry(),
    }));
  }, []);

  const copyBackgroundToOtherTheme = useCallback(
    async (
      sourceTheme: AppTheme,
      sourceConfig: ThemeBackgroundConfig,
      sourceBlob?: Blob | null
    ) => {
      const targetTheme: AppTheme = sourceTheme === 'dark' ? 'light' : 'dark';
      const activeBlob =
        sourceBlob !== undefined ? sourceBlob : backgrounds[sourceTheme].blob;

      if (!sourceConfig.hasCustomImage || !activeBlob) {
        return;
      }

      const targetConfig: ThemeBackgroundConfig = {
        ...DEFAULT_THEME_BACKGROUND_CONFIG,
        ...sourceConfig,
        hasCustomImage: true,
      };

      await saveThemeBackground(targetTheme, targetConfig, activeBlob);
      revokeUrlForTheme(targetTheme);
      const targetUrl = URL.createObjectURL(activeBlob);
      objectUrlsRef.current[targetTheme] = targetUrl;

      setBackgrounds((prev) => ({
        ...prev,
        [targetTheme]: {
          config: targetConfig,
          blob: activeBlob,
          objectUrl: targetUrl,
          loadError: false,
        },
      }));
    },
    [backgrounds]
  );

  const markLoadError = useCallback((theme: AppTheme) => {
    setBackgrounds((prev) => ({
      ...prev,
      [theme]: {
        ...prev[theme],
        loadError: true,
      },
    }));
  }, []);

  return (
    <BackgroundContext.Provider
      value={{
        backgrounds,
        isBackgroundLoaded,
        applyThemeBackground,
        clearThemeBackground,
        copyBackgroundToOtherTheme,
        markLoadError,
      }}
    >
      {children}
    </BackgroundContext.Provider>
  );
};

export function useBackground(): BackgroundContextValue {
  const ctx = useContext(BackgroundContext);
  if (!ctx) {
    throw new Error('useBackground must be used within BackgroundProvider');
  }
  return ctx;
}
