import React, { useEffect, useRef, useState } from 'react';
import {
  Image as ImageIcon,
  Upload,
  CheckCircle2,
  Trash2,
  Copy,
  Sun,
  Moon,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useBackground } from '../context/BackgroundContext';
import { AppTheme } from '../types';
import {
  BackgroundFit,
  BackgroundPosition,
  DEFAULT_THEME_BACKGROUND_CONFIG,
  getBackgroundVisualStyles,
  optimizeBackgroundImage,
  POSITION_TO_CSS,
  POSITION_TO_OBJECT_CLASS,
  ThemeBackgroundConfig,
  TINT_PRESET_OPTIONS,
} from '../utils/backgroundStorage';

const FIT_OPTIONS: { id: BackgroundFit; label: string }[] = [
  { id: 'cover', label: 'ملء الشاشة (Cover)' },
  { id: 'contain', label: 'احتواء الصورة بالكامل (Contain)' },
  { id: 'repeat', label: 'تكرار الصورة (Repeat)' },
];

const POSITION_OPTIONS: { id: BackgroundPosition; label: string }[] = [
  { id: 'center', label: 'وسط' },
  { id: 'top', label: 'أعلى' },
  { id: 'bottom', label: 'أسفل' },
  { id: 'right', label: 'يمين' },
  { id: 'left', label: 'يسار' },
];

export const BackgroundCustomizer: React.FC = () => {
  const { settings } = useApp();
  const {
    backgrounds,
    applyThemeBackground,
    clearThemeBackground,
    copyBackgroundToOtherTheme,
  } = useBackground();

  const [editingTheme, setEditingTheme] = useState<AppTheme>(settings.theme);
  const [draftConfig, setDraftConfig] = useState<ThemeBackgroundConfig>(
    () => backgrounds[settings.theme].config
  );
  const [draftBlob, setDraftBlob] = useState<Blob | null | undefined>(undefined);
  const [draftPreviewUrl, setDraftPreviewUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const draftPreviewUrlRef = useRef<string | null>(null);

  const revokeDraftUrl = () => {
    if (draftPreviewUrlRef.current) {
      URL.revokeObjectURL(draftPreviewUrlRef.current);
      draftPreviewUrlRef.current = null;
    }
  };

  // Sync editor target theme when user switches active app theme
  useEffect(() => {
    setEditingTheme(settings.theme);
  }, [settings.theme]);

  // Sync draft state when switching editingTheme or when persisted background finishes hydrating
  useEffect(() => {
    const runtime = backgrounds[editingTheme];
    setDraftConfig({ ...DEFAULT_THEME_BACKGROUND_CONFIG, ...runtime.config });
    setDraftBlob(undefined);
    revokeDraftUrl();
    setDraftPreviewUrl(null);
    setErrorMessage(null);
  }, [
    editingTheme,
    backgrounds[editingTheme].config.updatedAt,
    backgrounds[editingTheme].config.hasCustomImage,
    backgrounds[editingTheme].objectUrl,
  ]);

  useEffect(() => {
    return () => {
      revokeDraftUrl();
    };
  }, []);

  const activePreviewUrl =
    draftPreviewUrl ||
    (draftBlob === null ? null : backgrounds[editingTheme].objectUrl);
  const hasPreviewImage = Boolean(draftConfig.hasCustomImage && activePreviewUrl);
  const isEditingLight = editingTheme === 'light';
  const previewStyles = getBackgroundVisualStyles(draftConfig, isEditingLight);

  const showSuccess = (msg: string) => {
    setErrorMessage(null);
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsProcessing(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const optimized = await optimizeBackgroundImage(file);
      revokeDraftUrl();
      const nextUrl = URL.createObjectURL(optimized.blob);
      draftPreviewUrlRef.current = nextUrl;

      setDraftBlob(optimized.blob);
      setDraftPreviewUrl(nextUrl);
      setDraftConfig((prev) => ({
        ...prev,
        hasCustomImage: true,
        fileName: optimized.fileName,
        width: optimized.width,
        height: optimized.height,
      }));
    } catch (err: any) {
      setErrorMessage(
        err?.message || 'تعذر تجهيز الصورة المختارة. تأكد من أنها بصيغة JPG أو PNG أو WebP.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveAndApply = async () => {
    setIsSaving(true);
    setErrorMessage(null);
    try {
      await applyThemeBackground(editingTheme, draftConfig, draftBlob);
      revokeDraftUrl();
      setDraftPreviewUrl(null);
      setDraftBlob(undefined);
      showSuccess(
        `تم حفظ وتطبيق الخلفية المخصصة ل${editingTheme === 'dark' ? 'لوضع الداكن' : 'لوضع الفاتح'} بنجاح.`
      );
    } catch (err: any) {
      setErrorMessage(err?.message || 'تعذر حفظ الخلفية في التخزين المحلي.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveCustomBackground = async () => {
    setIsSaving(true);
    setErrorMessage(null);
    try {
      await clearThemeBackground(editingTheme);
      revokeDraftUrl();
      setDraftPreviewUrl(null);
      setDraftBlob(undefined);
      setDraftConfig({ ...DEFAULT_THEME_BACKGROUND_CONFIG });
      showSuccess(
        `تمت إزالة الخلفية المخصصة والعودة إلى الخلفية الافتراضية ل${editingTheme === 'dark' ? 'لوضع الداكن' : 'لوضع الفاتح'}.`
      );
    } catch (err: any) {
      setErrorMessage(err?.message || 'تعذر إزالة الخلفية المخصصة.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleApplySameToBoth = async () => {
    if (!hasPreviewImage) return;
    setIsSaving(true);
    setErrorMessage(null);
    try {
      const blobToUse =
        draftBlob !== undefined ? draftBlob : backgrounds[editingTheme].blob;
      await applyThemeBackground(editingTheme, draftConfig, blobToUse);
      await copyBackgroundToOtherTheme(editingTheme, draftConfig, blobToUse);
      revokeDraftUrl();
      setDraftPreviewUrl(null);
      setDraftBlob(undefined);
      showSuccess('تم حفظ وتطبيق نفس الصورة وإعدادات العرض على الوضعين الداكن والفاتح بنجاح.');
    } catch (err: any) {
      setErrorMessage(err?.message || 'تعذر تطبيق الخلفية على الوضعين.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mt-6 pt-5 border-t border-slate-300/60 dark:border-slate-800 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>تخصيص خلفية البرنامج</span>
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            اختر خلفية مستقلة لكل من الوضع الداكن والفاتح مع الحفظ المحلي الآمن دون التأثير على قاعدة البيانات
          </p>
        </div>

        {/* Independent theme selector tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl liquid-glass-inset self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setEditingTheme('dark')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              editingTheme === 'dark'
                ? 'liquid-glass-tab-active'
                : 'liquid-glass-tab text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>خلفية الوضع الداكن</span>
          </button>
          <button
            type="button"
            onClick={() => setEditingTheme('light')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              editingTheme === 'light'
                ? 'liquid-glass-tab-active'
                : 'liquid-glass-tab text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>خلفية الوضع الفاتح</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Live Preview Panel */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-300">
              معاينة مباشرة ({editingTheme === 'dark' ? 'الوضع الداكن' : 'الوضع الفاتح'})
            </span>
            {draftConfig.fileName && hasPreviewImage && (
              <span className="text-[11px] text-slate-600 dark:text-slate-400 truncate max-w-[180px] font-mono">
                {draftConfig.fileName}
              </span>
            )}
          </div>

          <div
            className={`relative h-56 rounded-2xl overflow-hidden border ${
              isEditingLight
                ? 'border-slate-300 bg-[radial-gradient(ellipse_at_top_right,_#dbeafe_0%,_#eff6ff_48%,_#e0f2fe_100%)]'
                : 'border-slate-700/70 bg-[radial-gradient(ellipse_at_top_right,_#082042_0%,_#040c1f_52%,_#020617_100%)]'
            }`}
          >
            {hasPreviewImage && activePreviewUrl ? (
              <>
                {draftConfig.fit === 'repeat' ? (
                  <div
                    className="absolute inset-0"
                    style={{
                      backgroundImage: `url("${activePreviewUrl}")`,
                      backgroundRepeat: 'repeat',
                      backgroundPosition: POSITION_TO_CSS[draftConfig.position],
                      backgroundSize: 'auto',
                      ...previewStyles.imageStyle,
                    }}
                  />
                ) : (
                  <img
                    src={activePreviewUrl}
                    alt="معاينة الخلفية المخصصة"
                    className={`absolute inset-0 w-full h-full ${
                      draftConfig.fit === 'contain' ? 'object-contain' : 'object-cover'
                    } ${POSITION_TO_OBJECT_CLASS[draftConfig.position]}`}
                    style={previewStyles.imageStyle}
                  />
                )}
                <div className="absolute inset-0" style={previewStyles.dimStyle} />
                {previewStyles.tintStyle && (
                  <div className="absolute inset-0" style={previewStyles.tintStyle} />
                )}
              </>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
                <Sparkles
                  className={`w-6 h-6 mb-1.5 ${
                    isEditingLight ? 'text-sky-600' : 'text-cyan-400'
                  }`}
                />
                <span
                  className={`text-xs font-bold ${
                    isEditingLight ? 'text-slate-800' : 'text-slate-200'
                  }`}
                >
                  الخلفية الافتراضية ({isEditingLight ? 'الوضع الفاتح' : 'الوضع الداكن'})
                </span>
                <span
                  className={`text-[11px] mt-0.5 ${
                    isEditingLight ? 'text-slate-600' : 'text-slate-400'
                  }`}
                >
                  اختر صورة من جهازك لمعاينتها هنا
                </span>
              </div>
            )}

            {/* Simulated Liquid Glass Card Overlay to verify contrast & optical refraction */}
            <div className="absolute inset-x-3 bottom-3 p-3 rounded-xl backdrop-blur-md border shadow-lg transition-colors"
              style={{
                background: isEditingLight
                  ? 'linear-gradient(135deg, rgba(255,255,255,0.74) 0%, rgba(240,247,255,0.52) 100%)'
                  : 'linear-gradient(135deg, rgba(255,255,255,0.10) 0%, rgba(15,23,42,0.58) 100%)',
                borderColor: isEditingLight
                  ? 'rgba(255,255,255,0.85)'
                  : 'rgba(255,255,255,0.20)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-xs font-black ${
                    isEditingLight ? 'text-slate-900' : 'text-white'
                  }`}
                >
                  معاينة وضوح الزجاج والنصوص
                </span>
                <span
                  className={`text-[11px] font-mono font-bold ${
                    isEditingLight ? 'text-sky-700' : 'text-cyan-300'
                  }`}
                >
                  1,250,000 د.ع
                </span>
              </div>
              <p
                className={`text-[11px] mt-0.5 ${
                  isEditingLight ? 'text-slate-700' : 'text-slate-300'
                }`}
              >
                انكسار ضوئي متوازن يحافظ على قراءة الجداول والحقول بوضوح
              </p>
            </div>
          </div>

          {/* Primary file & action buttons */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isProcessing || isSaving}
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl liquid-btn-glass text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>{isProcessing ? 'جاري تحسين الصورة...' : 'اختيار صورة من الجهاز'}</span>
            </button>

            {hasPreviewImage && (
              <button
                type="button"
                disabled={isSaving || isProcessing}
                onClick={handleApplySameToBoth}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl liquid-btn-glass text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Copy className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>استخدام نفس الصورة في الوضعين</span>
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            الصيغ المدعومة: JPG و JPEG و PNG و WebP · يتم تحسين وحفظ الصورة محلياً على جهازك فقط.
          </p>
        </div>

        {/* Display Controls Panel */}
        <div className="lg:col-span-7 p-4 rounded-2xl liquid-glass-inset space-y-4 text-xs">
          {/* Fit Mode */}
          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
              طريقة عرض الخلفية
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {FIT_OPTIONS.map((opt) => {
                const active = draftConfig.fit === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraftConfig((prev) => ({ ...prev, fit: opt.id }))}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer text-center ${
                      active
                        ? 'liquid-btn-primary'
                        : 'liquid-btn-glass text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Image Position */}
          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
              موضع الصورة
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {POSITION_OPTIONS.map((pos) => {
                const active = draftConfig.position === pos.id;
                return (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => setDraftConfig((prev) => ({ ...prev, position: pos.id }))}
                    className={`px-2 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? 'liquid-btn-primary'
                        : 'liquid-btn-glass text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {pos.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sliders: Dimming & Clarity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-700 dark:text-slate-300 font-bold">
                  درجة تعتيم الخلفية
                </label>
                <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300">
                  {draftConfig.dimming}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={85}
                step={1}
                value={draftConfig.dimming}
                onChange={(e) =>
                  setDraftConfig((prev) => ({ ...prev, dimming: Number(e.target.value) }))
                }
                className="w-full accent-cyan-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-700 dark:text-slate-300 font-bold">
                  درجة وضوح الصورة
                </label>
                <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300">
                  {draftConfig.clarity}%
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={100}
                step={1}
                value={draftConfig.clarity}
                onChange={(e) =>
                  setDraftConfig((prev) => ({ ...prev, clarity: Number(e.target.value) }))
                }
                className="w-full accent-cyan-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Translucent Tint Layer */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-slate-700 dark:text-slate-300 font-bold">
                طبقة لونية شفافة لتحسين وضوح العناصر
              </label>
              {draftConfig.tintPreset !== 'none' && (
                <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300">
                  الشفافية: {draftConfig.tintOpacity}%
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {TINT_PRESET_OPTIONS.map((preset) => {
                const active = draftConfig.tintPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setDraftConfig((prev) => ({ ...prev, tintPreset: preset.id }))
                    }
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                      active
                        ? 'liquid-btn-primary'
                        : 'liquid-btn-glass text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span
                      className={`w-3 h-3 rounded-full border border-slate-400/60 ${preset.swatchClass}`}
                    />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>

            {draftConfig.tintPreset !== 'none' && (
              <input
                type="range"
                min={5}
                max={70}
                step={1}
                value={draftConfig.tintOpacity}
                onChange={(e) =>
                  setDraftConfig((prev) => ({
                    ...prev,
                    tintOpacity: Number(e.target.value),
                  }))
                }
                className="w-full accent-cyan-500 cursor-pointer"
              />
            )}
          </div>

          {/* Save / Remove actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-300/50 dark:border-slate-700/60">
            <button
              type="button"
              disabled={isSaving || isProcessing || (!hasPreviewImage && !backgrounds[editingTheme].config.hasCustomImage)}
              onClick={handleRemoveCustomBackground}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-500/30 font-bold text-xs transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>إزالة الخلفية المخصصة</span>
            </button>

            <button
              type="button"
              disabled={isSaving || isProcessing || !hasPreviewImage}
              onClick={handleSaveAndApply}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl liquid-btn-primary font-black text-xs cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSaving ? 'جاري الحفظ...' : 'حفظ وتطبيق الخلفية'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
