import { AppTheme } from '../types';

export type BackgroundFit = 'cover' | 'contain' | 'repeat';
export type BackgroundPosition = 'center' | 'top' | 'bottom' | 'right' | 'left';
export type BackgroundTintPreset =
  | 'none'
  | 'slate'
  | 'cyan'
  | 'blue'
  | 'indigo'
  | 'emerald'
  | 'warm';

export interface ThemeBackgroundConfig {
  hasCustomImage: boolean;
  fit: BackgroundFit;
  position: BackgroundPosition;
  dimming: number; // 0 - 85 (%)
  clarity: number; // 20 - 100 (%)
  tintPreset: BackgroundTintPreset;
  tintOpacity: number; // 0 - 70 (%)
  fileName?: string;
  width?: number;
  height?: number;
  updatedAt?: string;
}

export interface StoredThemeBackground {
  theme: AppTheme;
  config: ThemeBackgroundConfig;
  blob: Blob | null;
}

export const DEFAULT_THEME_BACKGROUND_CONFIG: ThemeBackgroundConfig = {
  hasCustomImage: false,
  fit: 'cover',
  position: 'center',
  dimming: 25,
  clarity: 100,
  tintPreset: 'none',
  tintOpacity: 25,
};

const BG_DB_NAME = 'PressCustomBackgroundDB';
const BG_DB_VERSION = 1;
const BG_STORE_NAME = 'backgrounds';
const MAX_DIMENSION = 2560;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

let bgDbPromise: Promise<IDBDatabase> | null = null;

function openBackgroundDB(): Promise<IDBDatabase> {
  if (bgDbPromise) return bgDbPromise;

  bgDbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB غير مدعوم في هذه البيئة لحفظ الخلفيات محلياً.'));
      return;
    }

    const request = indexedDB.open(BG_DB_NAME, BG_DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(BG_STORE_NAME)) {
        db.createObjectStore(BG_STORE_NAME, { keyPath: 'theme' });
      }
    };

    request.onsuccess = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      db.onclose = () => {
        bgDbPromise = null;
      };
      resolve(db);
    };

    request.onerror = (event) => {
      bgDbPromise = null;
      reject((event.target as IDBOpenDBRequest).error || new Error('تعذر فتح مخزن الخلفيات المحلي.'));
    };
  });

  return bgDbPromise;
}

export function isSupportedBackgroundFile(file: File): boolean {
  const mime = (file.type || '').toLowerCase();
  if (ALLOWED_MIME_TYPES.has(mime)) return true;
  const lowerName = (file.name || '').toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('تعذر قراءة ملف الصورة المحدد.'));
    img.src = src;
  });
}

/**
 * Optimizes large local images client-side (zero network upload) before storing in IndexedDB.
 */
export async function optimizeBackgroundImage(file: File): Promise<{
  blob: Blob;
  width: number;
  height: number;
  fileName: string;
}> {
  if (!isSupportedBackgroundFile(file)) {
    throw new Error('صيغة الصورة غير مدعومة. الصيغ المدعومة هي: JPG و JPEG و PNG و WebP.');
  }

  const tempUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(tempUrl);
    const origW = img.naturalWidth || img.width;
    const origH = img.naturalHeight || img.height;

    if (!origW || !origH) {
      throw new Error('أبعاد الصورة غير صالحة.');
    }

    const longestSide = Math.max(origW, origH);
    const needsResize = longestSide > MAX_DIMENSION;
    const needsReencode = needsResize || file.size > 1.5 * 1024 * 1024;

    if (!needsReencode) {
      return {
        blob: file,
        width: origW,
        height: origH,
        fileName: file.name,
      };
    }

    const scale = needsResize ? MAX_DIMENSION / longestSide : 1;
    const targetW = Math.max(1, Math.round(origW * scale));
    const targetH = Math.max(1, Math.round(origH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      return {
        blob: file,
        width: origW,
        height: origH,
        fileName: file.name,
      };
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const isPng = file.type === 'image/png' || file.name.toLowerCase().endsWith('.png');
    const outputMime = isPng ? 'image/webp' : 'image/webp';

    const encodedBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(
        (b) => {
          if (b) {
            resolve(b);
          } else {
            canvas.toBlob((fallback) => resolve(fallback), isPng ? 'image/png' : 'image/jpeg', 0.88);
          }
        },
        outputMime,
        0.86
      );
    });

    const finalBlob =
      encodedBlob && (!needsResize ? encodedBlob.size < file.size : true) ? encodedBlob : file;

    return {
      blob: finalBlob,
      width: targetW,
      height: targetH,
      fileName: file.name,
    };
  } finally {
    URL.revokeObjectURL(tempUrl);
  }
}

export async function loadThemeBackground(theme: AppTheme): Promise<StoredThemeBackground> {
  try {
    const db = await openBackgroundDB();
    return await new Promise<StoredThemeBackground>((resolve) => {
      const tx = db.transaction(BG_STORE_NAME, 'readonly');
      const store = tx.objectStore(BG_STORE_NAME);
      const req = store.get(theme);

      req.onsuccess = () => {
        const res = req.result as StoredThemeBackground | undefined;
        if (res && res.config) {
          resolve({
            theme,
            config: { ...DEFAULT_THEME_BACKGROUND_CONFIG, ...res.config },
            blob: res.blob || null,
          });
        } else {
          resolve({
            theme,
            config: { ...DEFAULT_THEME_BACKGROUND_CONFIG },
            blob: null,
          });
        }
      };

      req.onerror = () => {
        resolve({
          theme,
          config: { ...DEFAULT_THEME_BACKGROUND_CONFIG },
          blob: null,
        });
      };
    });
  } catch (err) {
    console.warn(`[background] Failed to load ${theme} background:`, err);
    return {
      theme,
      config: { ...DEFAULT_THEME_BACKGROUND_CONFIG },
      blob: null,
    };
  }
}

export async function saveThemeBackground(
  theme: AppTheme,
  config: ThemeBackgroundConfig,
  blob: Blob | null
): Promise<void> {
  const db = await openBackgroundDB();
  const payload: StoredThemeBackground = {
    theme,
    config: {
      ...DEFAULT_THEME_BACKGROUND_CONFIG,
      ...config,
      updatedAt: new Date().toISOString(),
    },
    blob,
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(BG_STORE_NAME, 'readwrite');
    const store = tx.objectStore(BG_STORE_NAME);
    const req = store.put(payload);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('تم إلغاء عملية حفظ الخلفية.'));
  });
}

export async function removeThemeBackground(theme: AppTheme): Promise<void> {
  try {
    const db = await openBackgroundDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(BG_STORE_NAME, 'readwrite');
      const store = tx.objectStore(BG_STORE_NAME);
      const req = store.delete(theme);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn(`[background] Failed to remove ${theme} background:`, err);
  }
}

export const TINT_PRESET_OPTIONS: {
  id: BackgroundTintPreset;
  label: string;
  rgb: string;
  swatchClass: string;
}[] = [
  { id: 'none', label: 'بدون طبقة', rgb: '', swatchClass: 'bg-transparent border-dashed' },
  { id: 'slate', label: 'داكن متوازن', rgb: '15, 23, 42', swatchClass: 'bg-slate-800' },
  { id: 'cyan', label: 'زجاجي سماوي', rgb: '8, 145, 178', swatchClass: 'bg-cyan-600' },
  { id: 'blue', label: 'أزرق عميق', rgb: '29, 78, 216', swatchClass: 'bg-blue-700' },
  { id: 'indigo', label: 'نيلي أنيق', rgb: '67, 56, 202', swatchClass: 'bg-indigo-700' },
  { id: 'emerald', label: 'زمردي هادئ', rgb: '4, 120, 87', swatchClass: 'bg-emerald-700' },
  { id: 'warm', label: 'دافئ حليبي', rgb: '248, 250, 252', swatchClass: 'bg-slate-100' },
];

export const POSITION_TO_CSS: Record<BackgroundPosition, string> = {
  center: 'center center',
  top: 'center top',
  bottom: 'center bottom',
  right: 'right center',
  left: 'left center',
};

export const POSITION_TO_OBJECT_CLASS: Record<BackgroundPosition, string> = {
  center: 'object-center',
  top: 'object-top',
  bottom: 'object-bottom',
  right: 'object-right',
  left: 'object-left',
};

export function getBackgroundVisualStyles(
  config: ThemeBackgroundConfig,
  isLight: boolean
) {
  const clarityNormalized = Math.max(20, Math.min(100, config.clarity ?? 100));
  const blurPx = Number((((100 - clarityNormalized) / 100) * 10).toFixed(2));
  const imageOpacity = Number((0.28 + 0.72 * (clarityNormalized / 100)).toFixed(3));
  const dimmingAlpha = Number(
    (Math.max(0, Math.min(85, config.dimming ?? 0)) / 100).toFixed(3)
  );

  const tintPreset = TINT_PRESET_OPTIONS.find((p) => p.id === config.tintPreset);
  const tintAlpha =
    tintPreset && tintPreset.rgb
      ? Number((Math.max(0, Math.min(70, config.tintOpacity ?? 25)) / 100).toFixed(3))
      : 0;

  return {
    imageStyle: {
      opacity: imageOpacity,
      filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
      transform: blurPx > 0 ? 'scale(1.03)' : undefined,
    },
    dimStyle: {
      backgroundColor: isLight
        ? `rgba(15, 23, 42, ${dimmingAlpha})`
        : `rgba(2, 6, 23, ${dimmingAlpha})`,
    },
    tintStyle:
      tintPreset && tintPreset.rgb && tintAlpha > 0
        ? {
            backgroundColor: `rgba(${tintPreset.rgb}, ${tintAlpha})`,
          }
        : undefined,
  };
}

