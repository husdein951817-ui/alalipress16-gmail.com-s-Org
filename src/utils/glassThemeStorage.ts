import { AppTheme } from '../types';

export type GlassElementGroup =
  | 'cards'
  | 'modals'
  | 'sidebar'
  | 'header'
  | 'buttons'
  | 'inputs'
  | 'tabs';

export interface GlassSurfaceStyle {
  tintHex: string;
  tintOpacity: number; // 0 - 65 (%)
  glassTransparency: number; // 15 - 95 (%) -> higher = clearer crystal glass
  blurIntensity: number; // 4 - 40 (px)
  refractionIntensity: number; // 0 - 100 (%)
  edgeGlow: number; // 0 - 100 (%)
  reflectionIntensity: number; // 0 - 100 (%)
  shadowIntensity: number; // 0 - 100 (%)
}

export interface ThemeGlassConfig {
  unifiedMode: boolean;
  elements: Record<GlassElementGroup, GlassSurfaceStyle>;
}

export interface LiquidGlassCustomizerData {
  light: ThemeGlassConfig;
  dark: ThemeGlassConfig;
  favorites: string[];
}

export const GLASS_ELEMENT_GROUPS: { id: GlassElementGroup; label: string }[] = [
  { id: 'cards', label: 'البطاقات' },
  { id: 'modals', label: 'النوافذ المنبثقة' },
  { id: 'sidebar', label: 'القوائم الجانبية' },
  { id: 'header', label: 'الشريط العلوي' },
  { id: 'buttons', label: 'الأزرار' },
  { id: 'inputs', label: 'حقول الإدخال' },
  { id: 'tabs', label: 'التبويبات' },
];

export const GLASS_PRESET_COLORS: { name: string; hex: string }[] = [
  { name: 'سماوي كريستالي', hex: '#0ea5e9' },
  { name: 'أزرق محيطي', hex: '#2563eb' },
  { name: 'زجاج نقي', hex: '#e0f2fe' },
  { name: 'زمردي زجاجي', hex: '#10b981' },
  { name: 'فيروزي بحري', hex: '#14b8a6' },
  { name: 'نيلي ملكي', hex: '#6366f1' },
  { name: 'بنفسجي ياقوتي', hex: '#8b5cf6' },
  { name: 'ليلكي ناعم', hex: '#a855f7' },
  { name: 'وردي مرجاني', hex: '#ec4899' },
  { name: 'كهرماني دافئ', hex: '#f59e0b' },
  { name: 'عنابي عميق', hex: '#e11d48' },
  { name: 'تيتانيوم محايد', hex: '#64748b' },
];

const GLASS_STORAGE_KEY = 'press_liquid_glass_customizer_v1';

export function createDefaultThemeGlassConfig(theme: AppTheme): ThemeGlassConfig {
  const isLight = theme === 'light';
  const baseTint = isLight ? '#bae6fd' : '#0ea5e9';

  return {
    unifiedMode: true,
    elements: {
      cards: {
        tintHex: baseTint,
        tintOpacity: isLight ? 16 : 14,
        glassTransparency: isLight ? 44 : 52,
        blurIntensity: 20,
        refractionIntensity: 70,
        edgeGlow: isLight ? 78 : 58,
        reflectionIntensity: isLight ? 72 : 55,
        shadowIntensity: isLight ? 45 : 62,
      },
      modals: {
        tintHex: baseTint,
        tintOpacity: isLight ? 14 : 16,
        glassTransparency: isLight ? 24 : 28,
        blurIntensity: 32,
        refractionIntensity: 82,
        edgeGlow: isLight ? 82 : 65,
        reflectionIntensity: isLight ? 76 : 60,
        shadowIntensity: isLight ? 60 : 78,
      },
      sidebar: {
        tintHex: baseTint,
        tintOpacity: isLight ? 15 : 14,
        glassTransparency: isLight ? 36 : 42,
        blurIntensity: 24,
        refractionIntensity: 74,
        edgeGlow: isLight ? 74 : 56,
        reflectionIntensity: isLight ? 68 : 50,
        shadowIntensity: isLight ? 45 : 64,
      },
      header: {
        tintHex: baseTint,
        tintOpacity: isLight ? 15 : 14,
        glassTransparency: isLight ? 36 : 42,
        blurIntensity: 24,
        refractionIntensity: 74,
        edgeGlow: isLight ? 74 : 56,
        reflectionIntensity: isLight ? 68 : 50,
        shadowIntensity: isLight ? 40 : 58,
      },
      buttons: {
        tintHex: isLight ? '#0284c7' : '#06b6d4',
        tintOpacity: isLight ? 34 : 30,
        glassTransparency: isLight ? 48 : 56,
        blurIntensity: 14,
        refractionIntensity: 78,
        edgeGlow: isLight ? 80 : 68,
        reflectionIntensity: isLight ? 75 : 64,
        shadowIntensity: isLight ? 48 : 58,
      },
      inputs: {
        tintHex: isLight ? '#e0f2fe' : '#0f172a',
        tintOpacity: isLight ? 18 : 12,
        glassTransparency: isLight ? 34 : 46,
        blurIntensity: 12,
        refractionIntensity: 55,
        edgeGlow: isLight ? 68 : 48,
        reflectionIntensity: isLight ? 52 : 36,
        shadowIntensity: isLight ? 30 : 42,
      },
      tabs: {
        tintHex: isLight ? '#0284c7' : '#22d3ee',
        tintOpacity: isLight ? 24 : 22,
        glassTransparency: isLight ? 50 : 58,
        blurIntensity: 14,
        refractionIntensity: 72,
        edgeGlow: isLight ? 76 : 64,
        reflectionIntensity: isLight ? 68 : 56,
        shadowIntensity: isLight ? 38 : 48,
      },
    },
  };
}

export function createDefaultCustomizerData(): LiquidGlassCustomizerData {
  return {
    light: createDefaultThemeGlassConfig('light'),
    dark: createDefaultThemeGlassConfig('dark'),
    favorites: ['#0ea5e9', '#10b981', '#6366f1', '#ec4899', '#f59e0b'],
  };
}

// ==========================================================================
// COLOR CONVERSION UTILITIES (HEX <-> RGB <-> HSL)
// ==========================================================================

export function normalizeHex(raw: string): string | null {
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('')
      .toLowerCase();
    return `#${expanded}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toLowerCase()}`;
  }
  return null;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex) || '#0ea5e9';
  const num = parseInt(norm.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v: number) => clamp(v).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case rn:
        h = ((gn - bn) / d) % 6;
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
    if (h < 0) h += 360;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let rp = 0;
  let gp = 0;
  let bp = 0;

  if (hn < 60) {
    rp = c; gp = x; bp = 0;
  } else if (hn < 120) {
    rp = x; gp = c; bp = 0;
  } else if (hn < 180) {
    rp = 0; gp = c; bp = x;
  } else if (hn < 240) {
    rp = 0; gp = x; bp = c;
  } else if (hn < 300) {
    rp = x; gp = 0; bp = c;
  } else {
    rp = c; gp = 0; bp = x;
  }

  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

function getRelativeLuminance(r: number, g: number, b: number): number {
  const srgb = [r, g, b].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

// ==========================================================================
// OPTICAL CSS DESIGN TOKEN GENERATOR (MULTI-LAYERED TRUE TRANSPARENCY)
// ==========================================================================

export function computeGlassCssVarsForElement(
  group: GlassElementGroup,
  style: GlassSurfaceStyle,
  theme: AppTheme
): Record<string, string> {
  const isLight = theme === 'light';
  const { r, g, b } = hexToRgb(style.tintHex);

  // Clamp inputs strictly so glass NEVER becomes an opaque solid block
  const transparency = Math.max(15, Math.min(95, style.glassTransparency));
  const tintOp = Math.max(0, Math.min(65, style.tintOpacity));
  const blurPx = Math.max(4, Math.min(40, style.blurIntensity));
  const refraction = Math.max(0, Math.min(100, style.refractionIntensity));
  const edgeGlow = Math.max(0, Math.min(100, style.edgeGlow));
  const reflection = Math.max(0, Math.min(100, style.reflectionIntensity));
  const shadow = Math.max(0, Math.min(100, style.shadowIntensity));

  // 1. Independent Neutral Frost Alpha (100% -> 0.14 crystal, 15% -> 0.72 frosted)
  const rawFrost = 1 - (transparency - 15) / 80; // 0..1
  const baseFrostAlpha = Number((0.14 + rawFrost * (isLight ? 0.56 : 0.58)).toFixed(3));
  const elevatedFrostAlpha = Number(Math.min(0.84, baseFrostAlpha + 0.12).toFixed(3));
  const subtleFrostAlpha = Number(Math.max(0.10, baseFrostAlpha - 0.10).toFixed(3));

  // 2. Independent Transparent Tint Alpha (never exceeds 0.45 on surfaces)
  const tintAlpha = Number(((tintOp / 100) * 0.68).toFixed(3));
  const tintSoftAlpha = Number((tintAlpha * 0.52).toFixed(3));
  const tintBrightAlpha = Number(Math.min(0.54, tintAlpha * 1.15).toFixed(3));

  // 3. Independent Reflection Sheen Alpha
  const reflTopAlpha = Number(
    ((reflection / 100) * (isLight ? 0.58 : 0.22)).toFixed(3)
  );
  const reflSoftAlpha = Number((reflTopAlpha * 0.45).toFixed(3));

  // 4. Independent Refraction & Optical Saturation
  const satPercent = Math.round(120 + refraction * 1.15);
  const refrGlowAlpha = Number(((refraction / 100) * (isLight ? 0.28 : 0.26)).toFixed(3));

  // 5. Independent Edge Glow & Specular Rim
  const borderWhiteAlpha = Number(((edgeGlow / 100) * (isLight ? 0.88 : 0.28)).toFixed(3));
  const borderTintAlpha = Number(
    Math.min(0.65, (edgeGlow / 100) * (0.28 + tintAlpha * 0.7)).toFixed(3)
  );
  const insetHighlightAlpha = Number(((edgeGlow / 100) * (isLight ? 0.96 : 0.34)).toFixed(3));

  // 6. Independent Shadow Depth
  const shadowMainAlpha = Number(((shadow / 100) * (isLight ? 0.22 : 0.68)).toFixed(3));
  const shadowTintAlpha = Number(((shadow / 100) * (isLight ? 0.16 : 0.24)).toFixed(3));

  const neutralRgb = isLight ? '255, 255, 255' : '12, 20, 38';
  const neutralDeepRgb = isLight ? '241, 247, 255' : '8, 15, 32';

  // Multi-layered background: Top diagonal specular reflection + Transparent Color Tint + Frosted Base
  const bgLayer = `linear-gradient(135deg, rgba(255, 255, 255, ${reflTopAlpha}) 0%, rgba(${r}, ${g}, ${b}, ${tintBrightAlpha}) 24%, rgba(${neutralRgb}, ${baseFrostAlpha}) 58%, rgba(${r}, ${g}, ${b}, ${tintSoftAlpha}) 100%)`;
  const bgElevatedLayer = `linear-gradient(135deg, rgba(255, 255, 255, ${Math.min(0.92, reflTopAlpha + 0.14).toFixed(3)}) 0%, rgba(${r}, ${g}, ${b}, ${tintBrightAlpha}) 30%, rgba(${neutralDeepRgb}, ${elevatedFrostAlpha}) 65%, rgba(${r}, ${g}, ${b}, ${tintAlpha}) 100%)`;
  const bgSubtleLayer = `linear-gradient(135deg, rgba(${r}, ${g}, ${b}, ${tintSoftAlpha}) 0%, rgba(${neutralRgb}, ${subtleFrostAlpha}) 100%)`;

  const backdropVal = `blur(${blurPx}px) saturate(${satPercent}%)`;
  const borderColor = `rgba(${r}, ${g}, ${b}, ${borderTintAlpha})`;
  const borderSpecular = isLight
    ? `rgba(255, 255, 255, ${borderWhiteAlpha})`
    : `rgba(${Math.min(255, r + 90)}, ${Math.min(255, g + 90)}, ${Math.min(255, b + 90)}, ${Math.max(borderWhiteAlpha, borderTintAlpha)})`;

  const insetShadow = `inset 0 1.5px 1px 0 rgba(255, 255, 255, ${insetHighlightAlpha}), inset 0 -1px 1px 0 rgba(${r}, ${g}, ${b}, ${refrGlowAlpha})`;
  const outerShadow = `0 14px 36px -10px rgba(2, 6, 23, ${shadowMainAlpha}), 0 4px 16px -4px rgba(${r}, ${g}, ${b}, ${shadowTintAlpha})`;

  const vars: Record<string, string> = {
    [`--lg-${group}-bg`]: bgLayer,
    [`--lg-${group}-bg-elevated`]: bgElevatedLayer,
    [`--lg-${group}-bg-subtle`]: bgSubtleLayer,
    [`--lg-${group}-backdrop`]: backdropVal,
    [`--lg-${group}-border`]: borderSpecular,
    [`--lg-${group}-border-strong`]: borderColor,
    [`--lg-${group}-highlight`]: `rgba(255, 255, 255, ${Math.min(0.98, insetHighlightAlpha + 0.15).toFixed(3)})`,
    [`--lg-${group}-reflection`]: `rgba(255, 255, 255, ${reflSoftAlpha})`,
    [`--lg-${group}-refraction`]: `rgba(${r}, ${g}, ${b}, ${refrGlowAlpha})`,
    [`--lg-${group}-shadow`]: `${outerShadow}, ${insetShadow}`,
    [`--lg-${group}-tint-rgb`]: `${r}, ${g}, ${b}`,
  };

  // Extra specialized tokens for primary glass buttons & active tabs
  if (group === 'buttons') {
    const lum = getRelativeLuminance(r, g, b);
    const btnTintA = Number(Math.max(0.45, Math.min(0.82, 0.42 + (tintOp / 100) * 0.65)).toFixed(3));
    const btnTintB = Number(Math.max(0.35, btnTintA - 0.14).toFixed(3));
    const r2 = Math.max(0, Math.round(r * 0.78));
    const g2 = Math.max(0, Math.round(g * 0.82));
    const b2 = Math.min(255, Math.round(b * 1.05));
    vars['--lg-buttons-primary-bg'] = `linear-gradient(135deg, rgba(255, 255, 255, ${reflSoftAlpha}) 0%, rgba(${r}, ${g}, ${b}, ${btnTintA}) 18%, rgba(${r2}, ${g2}, ${b2}, ${btnTintB}) 100%)`;
    vars['--lg-buttons-primary-text'] = lum > 0.62 ? '#0f172a' : '#ffffff';
    vars['--lg-buttons-primary-shadow'] = `0 10px 26px -6px rgba(${r}, ${g}, ${b}, ${Number(Math.min(0.65, 0.25 + shadow / 200).toFixed(3))}), inset 0 1.5px 1px rgba(255, 255, 255, ${Math.max(0.4, insetHighlightAlpha).toFixed(3)})`;
  }

  if (group === 'tabs') {
    const lum = getRelativeLuminance(r, g, b);
    const activeAlpha = Number(Math.max(0.24, Math.min(0.62, tintAlpha + 0.18)).toFixed(3));
    vars['--lg-tabs-active-bg'] = `linear-gradient(135deg, rgba(255, 255, 255, ${reflSoftAlpha}) 0%, rgba(${r}, ${g}, ${b}, ${activeAlpha}) 45%, rgba(${r}, ${g}, ${b}, ${Number((activeAlpha * 0.72).toFixed(3))}) 100%)`;
    vars['--lg-tabs-active-border'] = `rgba(${r}, ${g}, ${b}, ${Math.min(0.75, borderTintAlpha + 0.2).toFixed(3)})`;
    vars['--lg-tabs-accent'] = `rgb(${r}, ${g}, ${b})`;
    vars['--lg-tabs-active-text'] = isLight
      ? lum > 0.55
        ? '#0f172a'
        : `rgb(${Math.max(0, r - 35)}, ${Math.max(0, g - 35)}, ${Math.max(0, b - 35)})`
      : lum < 0.18
      ? '#f8fafc'
      : `rgb(${Math.min(255, r + 55)}, ${Math.min(255, g + 55)}, ${Math.min(255, b + 55)})`;
  }

  return vars;
}

export function buildAllGlassCssVars(
  config: ThemeGlassConfig,
  theme: AppTheme
): Record<string, string> {
  const allVars: Record<string, string> = {};
  for (const grp of GLASS_ELEMENT_GROUPS) {
    const style = config.elements[grp.id];
    const groupVars = computeGlassCssVarsForElement(grp.id, style, theme);
    Object.assign(allVars, groupVars);
  }
  return allVars;
}

export function loadGlassCustomizerData(): LiquidGlassCustomizerData {
  const defaults = createDefaultCustomizerData();
  if (typeof window === 'undefined') return defaults;

  try {
    const raw = localStorage.getItem(GLASS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);

    const mergeTheme = (theme: AppTheme): ThemeGlassConfig => {
      const def = defaults[theme];
      const src = parsed?.[theme];
      if (!src || typeof src !== 'object') return def;

      const mergedElements = { ...def.elements };
      for (const grp of GLASS_ELEMENT_GROUPS) {
        if (src.elements?.[grp.id]) {
          mergedElements[grp.id] = {
            ...def.elements[grp.id],
            ...src.elements[grp.id],
          };
        }
      }

      return {
        unifiedMode: typeof src.unifiedMode === 'boolean' ? src.unifiedMode : def.unifiedMode,
        elements: mergedElements,
      };
    };

    return {
      light: mergeTheme('light'),
      dark: mergeTheme('dark'),
      favorites: Array.isArray(parsed?.favorites)
        ? parsed.favorites.filter((f: unknown) => typeof f === 'string').slice(0, 18)
        : defaults.favorites,
    };
  } catch (err) {
    console.warn('[glass-theme] Failed to load custom glass colors:', err);
    return defaults;
  }
}

export function saveGlassCustomizerData(data: LiquidGlassCustomizerData): void {
  try {
    localStorage.setItem(GLASS_STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('[glass-theme] Failed to save custom glass colors:', err);
  }
}
