import React, { useEffect, useMemo, useState } from 'react';
import {
  Palette,
  Sun,
  Moon,
  Copy,
  CheckCircle2,
  RotateCcw,
  Undo2,
  Heart,
  Plus,
  X,
  Layers,
  Sparkles,
  SlidersHorizontal,
  Eye,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useBackground } from '../context/BackgroundContext';
import { useGlassTheme } from '../context/GlassThemeContext';
import { AppTheme } from '../types';
import {
  getBackgroundVisualStyles,
  POSITION_TO_CSS,
  POSITION_TO_OBJECT_CLASS,
} from '../utils/backgroundStorage';
import {
  buildAllGlassCssVars,
  createDefaultThemeGlassConfig,
  GLASS_ELEMENT_GROUPS,
  GLASS_PRESET_COLORS,
  GlassElementGroup,
  GlassSurfaceStyle,
  hexToRgb,
  hslToRgb,
  normalizeHex,
  rgbToHex,
  rgbToHsl,
  ThemeGlassConfig,
} from '../utils/glassThemeStorage';

type ColorFormatTab = 'hex' | 'rgb' | 'hsl';

const cloneConfig = (cfg: ThemeGlassConfig): ThemeGlassConfig =>
  JSON.parse(JSON.stringify(cfg));

export const GlassColorCustomizer: React.FC = () => {
  const { settings } = useApp();
  const { backgrounds } = useBackground();
  const {
    customizerData,
    applyThemeGlassConfig,
    resetThemeGlassConfig,
    copyGlassConfigToOtherTheme,
    addFavoriteColor,
    removeFavoriteColor,
  } = useGlassTheme();

  const [editingTheme, setEditingTheme] = useState<AppTheme>(settings.theme);
  const [selectedGroup, setSelectedGroup] = useState<GlassElementGroup>('cards');
  const [colorFormat, setColorFormat] = useState<ColorFormatTab>('hex');
  const [draftConfig, setDraftConfig] = useState<ThemeGlassConfig>(() =>
    cloneConfig(customizerData[settings.theme])
  );
  const [hexInput, setHexInput] = useState<string>(
    customizerData[settings.theme].elements.cards.tintHex
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Sync editingTheme when user toggles global Light/Dark mode
  useEffect(() => {
    setEditingTheme(settings.theme);
  }, [settings.theme]);

  // Sync draftConfig whenever editingTheme changes or saved customizerData updates
  useEffect(() => {
    const saved = customizerData[editingTheme];
    setDraftConfig(cloneConfig(saved));
  }, [editingTheme, customizerData]);

  const activeStyle: GlassSurfaceStyle = draftConfig.elements[selectedGroup];

  // Keep HEX text field synced with currently selected element's tintHex
  useEffect(() => {
    setHexInput(activeStyle.tintHex);
  }, [activeStyle.tintHex, selectedGroup, editingTheme]);

  const rgb = useMemo(() => hexToRgb(activeStyle.tintHex), [activeStyle.tintHex]);
  const hsl = useMemo(() => rgbToHsl(rgb.r, rgb.g, rgb.b), [rgb.r, rgb.g, rgb.b]);

  const hasUnsavedChanges = useMemo(() => {
    return JSON.stringify(draftConfig) !== JSON.stringify(customizerData[editingTheme]);
  }, [draftConfig, customizerData, editingTheme]);

  const previewCssVars = useMemo(
    () => buildAllGlassCssVars(draftConfig, editingTheme),
    [draftConfig, editingTheme]
  );

  const isEditingLight = editingTheme === 'light';
  const activeBgRuntime = backgrounds[editingTheme];
  const hasCustomBg = Boolean(
    activeBgRuntime.config.hasCustomImage &&
      activeBgRuntime.objectUrl &&
      !activeBgRuntime.loadError
  );
  const bgVisualStyles = useMemo(
    () => getBackgroundVisualStyles(activeBgRuntime.config, isEditingLight),
    [activeBgRuntime.config, isEditingLight]
  );

  const showNotice = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const updateCurrentStyle = (patch: Partial<GlassSurfaceStyle>) => {
    setDraftConfig((prev) => {
      if (prev.unifiedMode) {
        const updatedStyle: GlassSurfaceStyle = {
          ...prev.elements[selectedGroup],
          ...patch,
        };
        const nextElements = { ...prev.elements };
        for (const grp of GLASS_ELEMENT_GROUPS) {
          nextElements[grp.id] = { ...updatedStyle };
        }
        return {
          ...prev,
          elements: nextElements,
        };
      }

      return {
        ...prev,
        elements: {
          ...prev.elements,
          [selectedGroup]: {
            ...prev.elements[selectedGroup],
            ...patch,
          },
        },
      };
    });
  };

  const handleToggleUnifiedMode = (unified: boolean) => {
    setDraftConfig((prev) => {
      if (!unified) {
        return { ...prev, unifiedMode: false };
      }
      const sourceStyle = prev.elements[selectedGroup];
      const nextElements = { ...prev.elements };
      for (const grp of GLASS_ELEMENT_GROUPS) {
        nextElements[grp.id] = { ...sourceStyle };
      }
      return {
        unifiedMode: true,
        elements: nextElements,
      };
    });
  };

  const handleApplyTintColorToAll = () => {
    const color = activeStyle.tintHex;
    setDraftConfig((prev) => {
      const nextElements = { ...prev.elements };
      for (const grp of GLASS_ELEMENT_GROUPS) {
        nextElements[grp.id] = {
          ...prev.elements[grp.id],
          tintHex: color,
        };
      }
      return {
        ...prev,
        elements: nextElements,
      };
    });
    showNotice('تم تعميم اللون المختار على جميع العناصر الزجاجية في المعاينة.');
  };

  const handleTintHexSelect = (rawHex: string) => {
    const norm = normalizeHex(rawHex);
    if (norm) {
      updateCurrentStyle({ tintHex: norm });
      setHexInput(norm);
    }
  };

  const handleHexInputChange = (val: string) => {
    setHexInput(val);
    const norm = normalizeHex(val);
    if (norm) {
      updateCurrentStyle({ tintHex: norm });
    }
  };

  const handleHexInputBlur = () => {
    const norm = normalizeHex(hexInput);
    if (norm) {
      setHexInput(norm);
      updateCurrentStyle({ tintHex: norm });
    } else {
      setHexInput(activeStyle.tintHex);
    }
  };

  const handleRgbChange = (channel: 'r' | 'g' | 'b', val: number) => {
    const clamped = Math.max(0, Math.min(255, Number.isNaN(val) ? 0 : val));
    const nextRgb = { ...rgb, [channel]: clamped };
    const nextHex = rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b);
    updateCurrentStyle({ tintHex: nextHex });
  };

  const handleHslChange = (channel: 'h' | 's' | 'l', val: number) => {
    const maxVal = channel === 'h' ? 360 : 100;
    const clamped = Math.max(0, Math.min(maxVal, Number.isNaN(val) ? 0 : val));
    const nextHsl = { ...hsl, [channel]: clamped };
    const nextRgb = hslToRgb(nextHsl.h, nextHsl.s, nextHsl.l);
    const nextHex = rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b);
    updateCurrentStyle({ tintHex: nextHex });
  };

  const handleApplyChanges = () => {
    applyThemeGlassConfig(editingTheme, cloneConfig(draftConfig));
    showNotice(
      `تم حفظ وتطبيق ألوان وخصائص الزجاج الشفاف ل${
        editingTheme === 'dark' ? 'لوضع الداكن' : 'لوضع الفاتح'
      } بنجاح.`
    );
  };

  const handleCancelChanges = () => {
    setDraftConfig(cloneConfig(customizerData[editingTheme]));
    showNotice('تم التراجع عن التعديلات غير المحفوظة.');
  };

  const handleRestoreDefaults = () => {
    resetThemeGlassConfig(editingTheme);
    setDraftConfig(createDefaultThemeGlassConfig(editingTheme));
    showNotice(
      `تمت استعادة الإعدادات الافتراضية للزجاج الشفاف في ${
        editingTheme === 'dark' ? 'الوضع الداكن' : 'الوضع الفاتح'
      }.`
    );
  };

  const handleCopyToOtherTheme = () => {
    copyGlassConfigToOtherTheme(editingTheme, cloneConfig(draftConfig));
    showNotice(
      `تم نسخ إعدادات الزجاج وتطبيقها على ${
        editingTheme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'
      } بنجاح.`
    );
  };

  const isCurrentFavorite = customizerData.favorites.some(
    (fav) => fav.toLowerCase() === activeStyle.tintHex.toLowerCase()
  );

  const sliderItems: {
    key: keyof Omit<GlassSurfaceStyle, 'tintHex'>;
    label: string;
    min: number;
    max: number;
    unit: string;
    hint: string;
  }[] = [
    {
      key: 'tintOpacity',
      label: 'تشبع وعتامة اللون الشفاف',
      min: 0,
      max: 65,
      unit: '%',
      hint: 'تدرج لوني خفيف فوق الزجاج دون إغلاق الشفافية',
    },
    {
      key: 'glassTransparency',
      label: 'شفافية الزجاج الكريستالية',
      min: 15,
      max: 95,
      unit: '%',
      hint: 'تحكم مباشر بمدى ظهور الخلفية من خلف الزجاج',
    },
    {
      key: 'blurIntensity',
      label: 'قوة الضبابية البصرية (Blur)',
      min: 4,
      max: 40,
      unit: 'px',
      hint: 'نعومة تشتت الخلفية خلف البطاقات والنوافذ',
    },
    {
      key: 'refractionIntensity',
      label: 'شدة الانكسار الضوئي',
      min: 0,
      max: 100,
      unit: '%',
      hint: 'حيوية الألوان المنكسرة والتوهج اللوني الداخلي',
    },
    {
      key: 'edgeGlow',
      label: 'توهج الحواف والحدود',
      min: 0,
      max: 100,
      unit: '%',
      hint: 'إبراز الحافة اللامعة والحدود الكريستالية للزجاج',
    },
    {
      key: 'reflectionIntensity',
      label: 'حدة الانعكاسات الضوئية',
      min: 0,
      max: 100,
      unit: '%',
      hint: 'الانعكاس القطري اللامع على سطح الزجاج العلوي',
    },
    {
      key: 'shadowIntensity',
      label: 'عمق الظل ثلاثي الأبعاد',
      min: 0,
      max: 100,
      unit: '%',
      hint: 'فصل العناصر الزجاجية بوضوح عن الخلفية',
    },
  ];

  return (
    <div className="mt-6 pt-5 border-t border-slate-300/60 dark:border-slate-800 space-y-5">
      {/* Header & Theme Switch Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Palette className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>نظام تخصيص ألوان الزجاج الشفاف (Real Liquid Glass)</span>
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            تغيير ألوان العناصر الزجاجية مع الحفاظ الكامل على الشفافية والانكسار الضوئي وتباين القراءة
          </p>
        </div>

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
            <span>تخصيص الوضع الداكن</span>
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
            <span>تخصيص الوضع الفاتح</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Unified Mode Toggle + Per-Element Group Selector */}
      <div className="p-4 rounded-2xl liquid-glass-inset space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={draftConfig.unifiedMode}
              onChange={(e) => handleToggleUnifiedMode(e.target.checked)}
              className="w-4 h-4 rounded accent-cyan-500 cursor-pointer"
            />
            <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>تطبيق لون موحد على جميع العناصر الزجاجية</span>
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            {!draftConfig.unifiedMode && (
              <button
                type="button"
                onClick={handleApplyTintColorToAll}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl liquid-btn-glass text-[11px] font-bold cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>تعميم هذا اللون على الكل</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyToOtherTheme}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl liquid-btn-glass text-[11px] font-bold cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>
                نسخ إعدادات هذا الوضع إلى{' '}
                {editingTheme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'}
              </span>
            </button>
          </div>
        </div>

        {/* Element Group Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {GLASS_ELEMENT_GROUPS.map((grp) => {
            const isSelected = selectedGroup === grp.id;
            const grpHex = draftConfig.elements[grp.id].tintHex;
            return (
              <button
                key={grp.id}
                type="button"
                onClick={() => setSelectedGroup(grp.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isSelected
                    ? 'liquid-glass-tab-active'
                    : 'liquid-glass-tab text-slate-700 dark:text-slate-300'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-white/50 shadow-sm shrink-0"
                  style={{ backgroundColor: grpHex }}
                />
                <span>{grp.label}</span>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-slate-600 dark:text-slate-400">
          {draftConfig.unifiedMode
            ? 'الوضع الموحد مفعل: أي تعديل باللون أو الشفافية ينعكس تلقائياً على البطاقات، النوافذ، القوائم، الأزرار، الحقول، والتبويبات.'
            : `تخصيص مستقل للعنصر المحدد حالياً: "${
                GLASS_ELEMENT_GROUPS.find((g) => g.id === selectedGroup)?.label
              }"`}
        </p>
      </div>

      {/* Main Editor Grid: Color & Sliders + Live Optical Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Controls Column */}
        <div className="lg:col-span-7 p-4 rounded-2xl liquid-glass-inset space-y-4 text-xs">
          {/* 1. Color Picker + HEX / RGB / HSL */}
          <div className="space-y-3 pb-3 border-b border-slate-300/50 dark:border-slate-700/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>لون الصبغة الزجاجية (Transparent Tint)</span>
              </span>

              <div className="flex items-center gap-1 p-0.5 rounded-lg liquid-glass-pill">
                {(['hex', 'rgb', 'hsl'] as ColorFormatTab[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setColorFormat(fmt)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold uppercase cursor-pointer transition-all ${
                      colorFormat === fmt
                        ? 'liquid-btn-primary'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Native Color Picker */}
              <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl liquid-glass-input cursor-pointer">
                <input
                  type="color"
                  value={activeStyle.tintHex}
                  onChange={(e) => handleTintHexSelect(e.target.value)}
                  className="w-8 h-7 rounded-lg cursor-pointer border-0 bg-transparent p-0"
                  aria-label="اختيار لون الزجاج"
                />
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200 uppercase">
                  {activeStyle.tintHex}
                </span>
              </label>

              {/* Format Inputs */}
              {colorFormat === 'hex' && (
                <div className="flex items-center gap-2 flex-1 min-w-[150px]">
                  <span className="text-slate-600 dark:text-slate-400 font-mono font-bold">
                    HEX
                  </span>
                  <input
                    type="text"
                    dir="ltr"
                    value={hexInput}
                    onChange={(e) => handleHexInputChange(e.target.value)}
                    onBlur={handleHexInputBlur}
                    placeholder="#0ea5e9"
                    className="w-full liquid-glass-input rounded-xl px-3 py-2 font-mono text-left uppercase"
                  />
                </div>
              )}

              {colorFormat === 'rgb' && (
                <div className="grid grid-cols-3 gap-2 flex-1 min-w-[200px]" dir="ltr">
                  <label className="flex items-center gap-1 liquid-glass-input rounded-xl px-2 py-1.5">
                    <span className="text-[10px] font-mono text-rose-500 font-bold">R</span>
                    <input
                      type="number"
                      min={0}
                      max={255}
                      value={rgb.r}
                      onChange={(e) => handleRgbChange('r', Number(e.target.value))}
                      className="w-full bg-transparent outline-none font-mono text-xs text-center"
                    />
                  </label>
                  <label className="flex items-center gap-1 liquid-glass-input rounded-xl px-2 py-1.5">
                    <span className="text-[10px] font-mono text-emerald-500 font-bold">G</span>
                    <input
                      type="number"
                      min={0}
                      max={255}
                      value={rgb.g}
                      onChange={(e) => handleRgbChange('g', Number(e.target.value))}
                      className="w-full bg-transparent outline-none font-mono text-xs text-center"
                    />
                  </label>
                  <label className="flex items-center gap-1 liquid-glass-input rounded-xl px-2 py-1.5">
                    <span className="text-[10px] font-mono text-blue-500 font-bold">B</span>
                    <input
                      type="number"
                      min={0}
                      max={255}
                      value={rgb.b}
                      onChange={(e) => handleRgbChange('b', Number(e.target.value))}
                      className="w-full bg-transparent outline-none font-mono text-xs text-center"
                    />
                  </label>
                </div>
              )}

              {colorFormat === 'hsl' && (
                <div className="grid grid-cols-3 gap-2 flex-1 min-w-[200px]" dir="ltr">
                  <label className="flex items-center gap-1 liquid-glass-input rounded-xl px-2 py-1.5">
                    <span className="text-[10px] font-mono text-cyan-500 font-bold">H</span>
                    <input
                      type="number"
                      min={0}
                      max={360}
                      value={hsl.h}
                      onChange={(e) => handleHslChange('h', Number(e.target.value))}
                      className="w-full bg-transparent outline-none font-mono text-xs text-center"
                    />
                  </label>
                  <label className="flex items-center gap-1 liquid-glass-input rounded-xl px-2 py-1.5">
                    <span className="text-[10px] font-mono text-amber-500 font-bold">S%</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={hsl.s}
                      onChange={(e) => handleHslChange('s', Number(e.target.value))}
                      className="w-full bg-transparent outline-none font-mono text-xs text-center"
                    />
                  </label>
                  <label className="flex items-center gap-1 liquid-glass-input rounded-xl px-2 py-1.5">
                    <span className="text-[10px] font-mono text-purple-500 font-bold">L%</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={hsl.l}
                      onChange={(e) => handleHslChange('l', Number(e.target.value))}
                      className="w-full bg-transparent outline-none font-mono text-xs text-center"
                    />
                  </label>
                </div>
              )}

              {/* Save to Favorites */}
              <button
                type="button"
                onClick={() => {
                  if (isCurrentFavorite) {
                    removeFavoriteColor(activeStyle.tintHex);
                  } else {
                    addFavoriteColor(activeStyle.tintHex);
                    showNotice('تم حفظ اللون في قائمة الألوان المفضلة.');
                  }
                }}
                className="flex items-center gap-1 px-2.5 py-2 rounded-xl liquid-btn-glass text-[11px] font-bold cursor-pointer shrink-0"
                title={isCurrentFavorite ? 'إزالة من المفضلة' : 'حفظ اللون في المفضلة'}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${
                    isCurrentFavorite
                      ? 'text-rose-500 fill-rose-500'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                />
                <span>{isCurrentFavorite ? 'مفضل' : 'حفظ بالمفضلة'}</span>
              </button>
            </div>

            {/* Preset Swatches */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                ألوان زجاجية جاهزة للاختيار السريع
              </div>
              <div className="flex flex-wrap gap-1.5">
                {GLASS_PRESET_COLORS.map((preset) => {
                  const active =
                    activeStyle.tintHex.toLowerCase() === preset.hex.toLowerCase();
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() => handleTintHexSelect(preset.hex)}
                      title={`${preset.name} (${preset.hex})`}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer border ${
                        active
                          ? 'border-cyan-500 ring-2 ring-cyan-500/25 bg-cyan-500/15 text-slate-900 dark:text-white'
                          : 'border-slate-300/40 dark:border-white/10 hover:border-cyan-400/60 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/60 shadow-sm shrink-0"
                        style={{ backgroundColor: preset.hex }}
                      />
                      <span>{preset.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Favorite Colors */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-400">
                <span>الألوان المفضلة المحفوظة</span>
                <button
                  type="button"
                  onClick={() => {
                    addFavoriteColor(activeStyle.tintHex);
                    showNotice('تمت إضافة اللون الحالي إلى المفضلة.');
                  }}
                  className="inline-flex items-center gap-1 text-cyan-700 dark:text-cyan-300 hover:underline cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>إضافة اللون الحالي</span>
                </button>
              </div>
              {customizerData.favorites.length === 0 ? (
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  لا توجد ألوان مفضلة بعد. اضغط «حفظ بالمفضلة» لحفظ أي لون يعجبك.
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {customizerData.favorites.map((favHex) => {
                    const active =
                      activeStyle.tintHex.toLowerCase() === favHex.toLowerCase();
                    return (
                      <div
                        key={favHex}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-mono ${
                          active
                            ? 'border-cyan-500 ring-2 ring-cyan-500/25 bg-cyan-500/15'
                            : 'border-slate-300/40 dark:border-white/10'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleTintHexSelect(favHex)}
                          className="flex items-center gap-1.5 cursor-pointer"
                          title={`اختيار ${favHex}`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-white/60 shadow-sm"
                            style={{ backgroundColor: favHex }}
                          />
                          <span className="uppercase">{favHex}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFavoriteColor(favHex)}
                          className="text-slate-500 hover:text-rose-500 cursor-pointer p-0.5"
                          title="حذف من المفضلة"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 2. Independent Optical Sliders */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
              <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>ضبط الخصائص البصرية للزجاج (تحكم مستقل)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
              {sliderItems.map((item) => {
                const value = activeStyle[item.key];
                return (
                  <div key={item.key} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-800 dark:text-slate-200">
                        {item.label}
                      </label>
                      <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300">
                        {value}
                        {item.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={item.min}
                      max={item.max}
                      step={1}
                      value={value}
                      onChange={(e) =>
                        updateCurrentStyle({ [item.key]: Number(e.target.value) })
                      }
                      className="w-full accent-cyan-500 cursor-pointer"
                    />
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      {item.hint}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Optical Preview Stage Column */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>
                معاينة بصرية حية ({isEditingLight ? 'الوضع الفاتح' : 'الوضع الداكن'})
              </span>
            </span>
            {hasUnsavedChanges && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/35">
                معاينة غير مطبقة بعد
              </span>
            )}
          </div>

          {/* Optical Stage Container with Live CSS Vars */}
          <div
            style={previewCssVars as React.CSSProperties}
            className={`relative flex-1 min-h-[360px] rounded-2xl overflow-hidden border p-3.5 flex flex-col justify-between gap-3 ${
              isEditingLight
                ? 'border-slate-300 bg-[#dbeafe]'
                : 'border-slate-700/80 bg-[#030712]'
            }`}
          >
            {/* Backdrop Layer: Uses user's custom image for editingTheme if configured, plus vivid optical shapes behind glass */}
            {hasCustomBg && activeBgRuntime.objectUrl ? (
              <>
                {activeBgRuntime.config.fit === 'repeat' ? (
                  <div
                    className="absolute inset-0"
                    style={{
                      backgroundImage: `url("${activeBgRuntime.objectUrl}")`,
                      backgroundRepeat: 'repeat',
                      backgroundPosition:
                        POSITION_TO_CSS[activeBgRuntime.config.position],
                      backgroundSize: 'auto',
                      ...bgVisualStyles.imageStyle,
                    }}
                  />
                ) : (
                  <img
                    src={activeBgRuntime.objectUrl}
                    alt=""
                    className={`absolute inset-0 w-full h-full ${
                      activeBgRuntime.config.fit === 'contain'
                        ? 'object-contain'
                        : 'object-cover'
                    } ${POSITION_TO_OBJECT_CLASS[activeBgRuntime.config.position]}`}
                    style={bgVisualStyles.imageStyle}
                  />
                )}
                <div className="absolute inset-0" style={bgVisualStyles.dimStyle} />
                {bgVisualStyles.tintStyle && (
                  <div className="absolute inset-0" style={bgVisualStyles.tintStyle} />
                )}
              </>
            ) : (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: isEditingLight
                    ? 'radial-gradient(circle at 82% 18%, #7dd3fc 0%, #bae6fd 30%, #e0e7ff 65%, #eff6ff 100%)'
                    : 'radial-gradient(circle at 82% 18%, #0e7490 0%, #1e1b4b 42%, #020617 100%)',
                }}
              >
                {/* Geometric light orbs behind glass so transparency, blur & refraction are unmistakable */}
                <div
                  className="absolute -top-8 -right-6 w-36 h-36 rounded-full opacity-80"
                  style={{
                    background: isEditingLight
                      ? 'linear-gradient(135deg, #0ea5e9, #6366f1)'
                      : 'linear-gradient(135deg, #22d3ee, #3b82f6)',
                  }}
                />
                <div
                  className="absolute bottom-8 -left-6 w-40 h-40 rounded-full opacity-75"
                  style={{
                    background: isEditingLight
                      ? 'linear-gradient(135deg, #34d399, #06b6d4)'
                      : 'linear-gradient(135deg, #a855f7, #ec4899)',
                  }}
                />
                <div
                  className="absolute top-1/2 left-1/3 w-24 h-24 rounded-2xl rotate-12 opacity-60"
                  style={{
                    background: isEditingLight
                      ? 'linear-gradient(135deg, #f59e0b, #f43f5e)'
                      : 'linear-gradient(135deg, #06b6d4, #10b981)',
                  }}
                />
              </div>
            )}

            {/* Simulated Header & Sidebar Strip */}
            <div className="relative z-10 flex items-center gap-2">
              <div
                className="flex-1 px-3 py-2 rounded-xl border flex items-center justify-between text-[11px]"
                style={{
                  background: 'var(--lg-header-bg)',
                  backdropFilter: 'var(--lg-header-backdrop)',
                  WebkitBackdropFilter: 'var(--lg-header-backdrop)',
                  borderColor: 'var(--lg-header-border)',
                  boxShadow: 'var(--lg-header-shadow)',
                  color: isEditingLight ? '#0f172a' : '#f8fafc',
                }}
              >
                <span className="font-black">الشريط العلوي</span>
                <span
                  className="px-2 py-0.5 rounded-md font-mono font-bold text-[10px]"
                  style={{
                    background: 'var(--lg-sidebar-bg)',
                    border: '1px solid var(--lg-sidebar-border)',
                  }}
                >
                  القائمة الجانبية
                </span>
              </div>
            </div>

            {/* Simulated Glass Card + Tabs + Input + Primary Button */}
            <div
              className="relative z-10 p-3.5 rounded-2xl border space-y-2.5"
              style={{
                background: 'var(--lg-cards-bg)',
                backdropFilter: 'var(--lg-cards-backdrop)',
                WebkitBackdropFilter: 'var(--lg-cards-backdrop)',
                borderColor: 'var(--lg-cards-border)',
                boxShadow: 'var(--lg-cards-shadow)',
                color: isEditingLight ? '#0f172a' : '#f8fafc',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-black">بطاقة حسابات المطبعة</div>
                  <div
                    className="text-[10px] mt-0.5"
                    style={{ color: isEditingLight ? '#334155' : '#cbd5e1' }}
                  >
                    نصوص واضحة فوق زجاج شفاف بخصائص انكسار حقيقية
                  </div>
                </div>
                <span
                  className="text-xs font-mono font-black"
                  style={{ color: isEditingLight ? '#0369a1' : '#67e8f9' }}
                >
                  2,450,000 د.ع
                </span>
              </div>

              {/* Simulated Tabs */}
              <div className="flex items-center gap-1.5">
                <span
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold"
                  style={{
                    background: 'var(--lg-tabs-active-bg)',
                    backdropFilter: 'var(--lg-tabs-backdrop)',
                    WebkitBackdropFilter: 'var(--lg-tabs-backdrop)',
                    border: '1px solid var(--lg-tabs-active-border)',
                    color: 'var(--lg-tabs-active-text)',
                    boxShadow: 'var(--lg-tabs-shadow)',
                  }}
                >
                  تبويب نشط
                </span>
                <span
                  className="px-2.5 py-1 rounded-lg text-[10px] font-semibold"
                  style={{
                    background: 'var(--lg-tabs-bg-subtle)',
                    backdropFilter: 'var(--lg-tabs-backdrop)',
                    WebkitBackdropFilter: 'var(--lg-tabs-backdrop)',
                    border: '1px solid var(--lg-tabs-border)',
                    color: isEditingLight ? '#334155' : '#cbd5e1',
                  }}
                >
                  تبويب ثانوي
                </span>
              </div>

              {/* Simulated Input + Button */}
              <div className="flex items-center gap-2">
                <div
                  className="flex-1 px-2.5 py-1.5 rounded-lg text-[10px]"
                  style={{
                    background: 'var(--lg-inputs-bg-subtle)',
                    backdropFilter: 'var(--lg-inputs-backdrop)',
                    WebkitBackdropFilter: 'var(--lg-inputs-backdrop)',
                    border: '1px solid var(--lg-inputs-border)',
                    boxShadow: 'var(--lg-inputs-shadow)',
                    color: isEditingLight ? '#1e293b' : '#e2e8f0',
                  }}
                >
                  حقل إدخال زجاجي شفاف...
                </div>
                <div
                  className="px-3 py-1.5 rounded-lg text-[10px] font-black shrink-0"
                  style={{
                    background: 'var(--lg-buttons-primary-bg)',
                    backdropFilter: 'var(--lg-buttons-backdrop)',
                    WebkitBackdropFilter: 'var(--lg-buttons-backdrop)',
                    border: '1px solid var(--lg-buttons-border)',
                    boxShadow: 'var(--lg-buttons-primary-shadow)',
                    color: 'var(--lg-buttons-primary-text)',
                  }}
                >
                  زر رئيسي
                </div>
              </div>
            </div>

            {/* Simulated Elevated Modal Fragment */}
            <div
              className="relative z-10 px-3 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-[11px]"
              style={{
                background: 'var(--lg-modals-bg-elevated)',
                backdropFilter: 'var(--lg-modals-backdrop)',
                WebkitBackdropFilter: 'var(--lg-modals-backdrop)',
                borderColor: 'var(--lg-modals-border)',
                boxShadow: 'var(--lg-modals-shadow)',
                color: isEditingLight ? '#0f172a' : '#f8fafc',
              }}
            >
              <span className="font-bold">معاينة النافذة المنبثقة</span>
              <span
                className="px-2 py-0.5 rounded-lg text-[10px] font-bold"
                style={{
                  background: 'var(--lg-buttons-bg-subtle)',
                  border: '1px solid var(--lg-buttons-border)',
                  color: isEditingLight ? '#0f172a' : '#f8fafc',
                }}
              >
                زر ثانوي
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons: Restore Defaults | Cancel Changes | Apply */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <button
          type="button"
          onClick={handleRestoreDefaults}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-500/30 font-bold text-xs transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>استعادة الإعدادات الافتراضية</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!hasUnsavedChanges}
            onClick={handleCancelChanges}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl liquid-btn-glass font-bold text-xs cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>إلغاء التغييرات</span>
          </button>

          <button
            type="button"
            onClick={handleApplyChanges}
            className="flex items-center gap-1.5 px-5 py-2 rounded-xl liquid-btn-primary font-black text-xs cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>تطبيق</span>
          </button>
        </div>
      </div>
    </div>
  );
};
