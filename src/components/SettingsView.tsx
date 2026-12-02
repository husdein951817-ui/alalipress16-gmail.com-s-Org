import React, { useState } from 'react';
import {
  Settings,
  Save,
  CheckCircle2,
  Printer,
  User,
  Lock,
  Sun,
  Moon,
  Database,
  Upload,
  Download,
  Trash2,
  HardDrive,
  ShieldCheck,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppTheme } from '../types';
import { ImportBackupModal } from './ImportBackupModal';
import { ConfirmDeleteModal } from './Modals/ConfirmDeleteModal';
import { BackgroundCustomizer } from './BackgroundCustomizer';
import { GlassColorCustomizer } from './GlassColorCustomizer';

export const SettingsView: React.FC = () => {
  const {
    settings,
    updateSettings,
    setTheme,
    clearAllData,
    invoices,
    expenses,
    workOrders,
    customers,
    inventory,
    consumables,
    snapshots,
    storageMetrics,
    takeRollbackSnapshot,
    restoreRollbackSnapshot,
    deleteRollbackSnapshot,
  } = useApp();
  const [formData, setFormData] = useState(settings);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isConfirmClearOpen, setIsConfirmClearOpen] = useState(false);
  const [customSnapshotTitle, setCustomSnapshotTitle] = useState('');
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const handleExportBackup = () => {
    const backupData = {
      exportDate: new Date().toISOString(),
      settings,
      invoices,
      expenses,
      workOrders,
      customers,
      inventory,
      consumables,
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-printing-press-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(formData);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const THEMES: { id: AppTheme; title: string; desc: string; icon: typeof Moon; bgClass: string; textClass: string }[] = [
    {
      id: 'dark',
      title: 'النمط الداكن (Dark Mode)',
      desc: 'واجهة ليلية كحلية عميقة مع تباين ألوان عالي ومريح للعين، مع خطوط ورموز متوهجة واضحة',
      icon: Moon,
      bgClass: 'bg-slate-950 border-slate-800 text-cyan-400',
      textClass: 'text-slate-100',
    },
    {
      id: 'light',
      title: 'النمط الفاتح (Light Mode)',
      desc: 'واجهة نهارية فاتحة عالية التباين، نصوص داكنة جداً (Slate 900) واضحة تماماً تمنع أي كتابة بيضاء باهتة على الخلفية',
      icon: Sun,
      bgClass: 'bg-white border-slate-300 text-amber-500',
      textClass: 'text-slate-900',
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300 max-w-4xl mx-auto">
      <div className="flex items-center justify-between p-5 rounded-3xl liquid-glass-hero border-cyan-500/30">
        <div className="relative z-10">
          <div className="flex items-center gap-2">
            <Settings className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
            <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">
              إعدادات المطبعة واختيار المظهر
            </h1>
          </div>
          <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 mt-1">
            التبديل بين النمط الداكن والفاتح، ضبط عنوان المطبعة والعملة، مع تثبيت حساب مدير البرنامج المعتمد
          </p>
        </div>

        {savedSuccess && (
          <div className="relative z-10 px-4 py-2 rounded-xl bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>تم حفظ الإعدادات بنجاح!</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-6 rounded-3xl liquid-glass-card space-y-6">
        <div className="relative z-10">
          <div className="flex items-center justify-between pb-2 border-b border-slate-300/60 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sun className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>نمط المظهر (الداكن / الفاتح)</span>
            </h2>
            <span className="text-xs text-slate-600 dark:text-slate-400">
              النمط النشط: <strong className="text-cyan-700 dark:text-cyan-400">{settings.theme === 'dark' ? 'الداكن' : 'الفاتح'}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            {THEMES.map((themeItem) => {
              const isSelected = settings.theme === themeItem.id;
              const Icon = themeItem.icon;
              return (
                <div
                  key={themeItem.id}
                  onClick={() => {
                    setTheme(themeItem.id);
                    setFormData({ ...formData, theme: themeItem.id });
                  }}
                  className={`p-5 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-4 ${
                    isSelected
                      ? 'liquid-glass-hero border-cyan-500 dark:border-cyan-400 ring-4 ring-cyan-500/20'
                      : 'liquid-glass-inset hover:border-cyan-500/40'
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${themeItem.bgClass} shadow-md`}
                  >
                    <Icon className="w-6 h-6 stroke-[2.2]" />
                  </div>
                  <div className="flex-1 min-w-0 text-right">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-sm text-slate-900 dark:text-white">{themeItem.title}</span>
                      {isSelected && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30">
                          مفعل الآن
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {themeItem.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <BackgroundCustomizer />

          <GlassColorCustomizer />
        </div>

        <div className="relative z-10 pt-4 border-t border-slate-300/60 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 pb-2 border-b border-slate-300/60 dark:border-slate-800">
            <Printer className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>معلومات وهوية المطبعة</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 text-xs">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">اسم المطبعة / البرنامج</label>
              <input
                type="text"
                value={formData.pressName}
                onChange={(e) => setFormData({ ...formData, pressName: e.target.value })}
                className="w-full liquid-glass-input rounded-xl px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">الشعار اللفظي (Slogan)</label>
              <input
                type="text"
                value={formData.slogan}
                onChange={(e) => setFormData({ ...formData, slogan: e.target.value })}
                className="w-full liquid-glass-input rounded-xl px-3 py-2"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">العنوان والموقع الجغرافي للمطبعة</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full liquid-glass-input rounded-xl px-3 py-2"
              />
            </div>
          </div>
        </div>

        <div className="relative z-10 pt-4 border-t border-slate-300/60 dark:border-slate-800">
          <div className="flex items-center justify-between pb-2 border-b border-slate-300/60 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <User className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>بيانات مدير البرنامج (حساب ثابت ومعتمد)</span>
            </h2>
            <span className="flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-md bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
              <Lock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
              <span>غير قابل للتعديل (محمي)</span>
            </span>
          </div>

          <div className="mt-3 p-3.5 rounded-xl liquid-glass-inset border-amber-500/35 text-xs text-amber-800 dark:text-amber-200/90 leading-relaxed">
            تم قفل وتثبيت بيانات إدارة البرنامج بصورة دائمة لمنع أي تعديل أو تجاوز إداري:
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3 text-xs">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1 flex items-center gap-1">
                <span>اسم مدير البرنامج</span>
                <Lock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
              </label>
              <div className="relative">
                <input
                  type="text"
                  readOnly
                  disabled
                  value="حسين حافظ"
                  className="w-full liquid-glass-input rounded-xl px-3 py-2.5 font-bold cursor-not-allowed opacity-90 select-none"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-amber-700 dark:text-amber-400 font-mono">
                  معتمد 🔒
                </span>
              </div>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1 flex items-center gap-1">
                <span>رقم الهاتف المعتمد</span>
                <Lock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
              </label>
              <div className="relative">
                <input
                  type="text"
                  readOnly
                  disabled
                  dir="ltr"
                  value="07726669161"
                  className="w-full liquid-glass-input rounded-xl px-3 py-2.5 text-cyan-700 dark:text-cyan-300 font-mono font-bold cursor-not-allowed opacity-90 select-none text-right"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-amber-700 dark:text-amber-400 font-mono">
                  ثابت 🔒
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 pt-4 border-t border-slate-300/60 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 pb-2 border-b border-slate-300/60 dark:border-slate-800">
            <span>العملة المحاسبية والضريبة</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 text-xs">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">العملة المحاسبية</label>
              <input
                type="text"
                value={formData.currency}
                onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                className="w-full liquid-glass-input rounded-xl px-3 py-2 font-mono"
                placeholder="د.ع أو USD أو ر.س"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">نسبة الضريبة الافتراضية (%)</label>
              <input
                type="number"
                min="0"
                max="50"
                value={formData.taxRate}
                onChange={(e) => setFormData({ ...formData, taxRate: Number(e.target.value) })}
                className="w-full liquid-glass-input rounded-xl px-3 py-2 font-mono"
              />
            </div>
          </div>
        </div>

        <div className="relative z-10 pt-4 border-t border-slate-300/60 dark:border-slate-800 flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl liquid-btn-primary font-black text-xs md:text-sm cursor-pointer"
          >
            <Save className="w-4 h-4 stroke-[2.5]" />
            <span>حفظ وتطبيق التغييرات</span>
          </button>
        </div>
      </form>

      <div className="p-6 rounded-3xl liquid-glass-card space-y-5">
        <div className="relative z-10 flex items-center justify-between pb-3 border-b border-slate-300/60 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">إدارة البيانات والنسخ الاحتياطي (JSON)</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                استيراد بيانات برنامجك المحاسبي السابق وتصفير أو تصدير بيانات النظام
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="p-4 rounded-xl liquid-glass-inset border-cyan-500/35 hover:border-cyan-400 text-right transition group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 flex items-center justify-center mb-2 group-hover:scale-105 transition">
              <Upload className="w-5 h-5" />
            </div>
            <div className="text-xs font-bold text-slate-900 dark:text-white mb-1">استيراد بيانات برنامج سابق (JSON)</div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
              رفع ملف النسخة الاحتياطية وتحديث الواردات، المصروفات، المخزون، والزبائن
            </div>
          </button>

          <button
            type="button"
            onClick={handleExportBackup}
            className="p-4 rounded-xl liquid-glass-inset hover:border-emerald-500/40 text-right transition group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-2 group-hover:scale-105 transition">
              <Download className="w-5 h-5" />
            </div>
            <div className="text-xs font-bold text-slate-900 dark:text-white mb-1">تصدير نسخة احتياطية كاملة</div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
              تحميل ملف JSON يحتوي على كامل السجلات المحفوظة حالياً
            </div>
          </button>

          <button
            type="button"
            onClick={() => setIsConfirmClearOpen(true)}
            className="p-4 rounded-xl liquid-glass-inset border-rose-500/35 hover:border-rose-400 text-right transition group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-rose-500/15 text-rose-700 dark:text-rose-400 flex items-center justify-center mb-2 group-hover:scale-105 transition">
              <Trash2 className="w-5 h-5" />
            </div>
            <div className="text-xs font-bold text-rose-700 dark:text-rose-300 mb-1">تصفير وحذف البيانات الوهمية</div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
              مسح السجلات التجريبية مع أخذ نقطة استرجاع تلقائية تضمن عدم ضياع أي عمل
            </div>
          </button>
        </div>
      </div>

      <div className="p-6 rounded-3xl liquid-glass-card space-y-5">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-300/60 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-700 dark:text-cyan-400">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                <span>محرك الحفظ فائق السعة ونقاط الاسترجاع للكمبيوتر</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-mono font-bold border border-emerald-500/30">
                  IndexedDB 100%
                </span>
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                حفظ غير محدود بالجيجابايت على جهازك مع نقاط استرجاع تلقائية تحميك من أي حذف بالخطأ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-700 dark:text-slate-300 font-mono liquid-glass-inset px-3 py-1.5 rounded-xl">
              المستخدم: <strong className="text-cyan-700 dark:text-cyan-300">{storageMetrics?.usageFormatted || '0.9 MB'}</strong> من أصل{' '}
              <strong className="text-emerald-700 dark:text-emerald-300">{storageMetrics?.quotaFormatted || '100+ GB'}</strong>
            </span>
          </div>
        </div>

        {actionNotice && (
          <div className="relative z-10 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center gap-2 text-emerald-700 dark:text-emerald-300 text-xs font-bold animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{actionNotice}</span>
          </div>
        )}

        <div className="relative z-10 p-4 rounded-xl liquid-glass-inset space-y-3">
          <div className="text-xs font-bold text-slate-900 dark:text-slate-200 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>أخذ نقطة استرجاع وحفظ فوري الآن (Snapshot Point)</span>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={customSnapshotTitle}
              onChange={(e) => setCustomSnapshotTitle(e.target.value)}
              placeholder="اكتب تسمية للنقطة (مثال: قبل إدخال طلبيات مطبعة هايدلبرغ أو نهاية أسبوع)"
              className="flex-1 liquid-glass-input rounded-xl px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={async () => {
                const title = customSnapshotTitle.trim() || `نقطة حفظ يدوية - ${new Date().toLocaleDateString('ar-IQ')}`;
                await takeRollbackSnapshot(title, 'manual');
                setCustomSnapshotTitle('');
                setActionNotice(`تم تسجيل وحفظ نقطة الاسترجاع بنجاح: "${title}"`);
                setTimeout(() => setActionNotice(null), 4000);
              }}
              className="px-4 py-2 rounded-xl liquid-btn-primary font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>أخذ النقطة الآن</span>
            </button>
          </div>
        </div>

        <div className="relative z-10 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span className="font-bold text-slate-800 dark:text-slate-300">سجل نقاط الأمان والاسترجاع السابقة ({snapshots.length} نقطة محفوظة)</span>
            <span>يتم الحفظ التلقائي قبل أي حذف أو استيراد لضمان حماية بياناتك 100%</span>
          </div>

          {snapshots.length === 0 ? (
            <div className="p-6 rounded-xl liquid-glass-inset text-center text-xs text-slate-600 dark:text-slate-500">
              لا توجد نقاط سابقة حتى الآن. يقوم النظام بإنشاء النقاط تلقائياً عند إجراء أي حذف أو تعديل كبير.
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {snapshots.slice(0, 10).map((snap) => (
                <div
                  key={snap.id}
                  className="p-3 rounded-xl liquid-glass-inset flex items-center justify-between gap-3 text-xs hover:border-cyan-500/40 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-slate-100 truncate">{snap.title}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          snap.reason === 'pre_delete'
                            ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/30'
                            : snap.reason === 'import'
                            ? 'bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/30'
                            : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                        }`}
                      >
                        {snap.reason === 'pre_delete'
                          ? 'قبل الحذف'
                          : snap.reason === 'import'
                          ? 'قبل الاستيراد'
                          : 'نقطة يدوية'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 font-mono mt-0.5">
                      {new Date(snap.timestamp).toLocaleString('ar-IQ')} · {snap.invoicesCount} فاتورة ·{' '}
                      {snap.expensesCount} مصروف · {snap.workOrdersCount} أمر عمل · {snap.customersCount} عميل
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await restoreRollbackSnapshot(snap.id);
                        if (ok) {
                          setActionNotice(`تم استرجاع البيانات بالكامل إلى حالة: "${snap.title}"`);
                          setTimeout(() => setActionNotice(null), 5000);
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-bold text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                      title="استرجاع النظام إلى هذه النقطة"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>استرجاع</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteRollbackSnapshot(snap.id)}
                      className="p-1 text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 rounded transition-colors cursor-pointer"
                      title="حذف هذه النقطة"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDeleteModal
        isOpen={isConfirmClearOpen}
        onClose={() => setIsConfirmClearOpen(false)}
        onConfirm={async () => {
          await clearAllData();
          setIsConfirmClearOpen(false);
          setActionNotice('تم تصفير السجلات والبدء بصفحة نظيفة مع تسجيل نقطة استرجاع تلقائية في حال أردت التراجع.');
          setTimeout(() => setActionNotice(null), 6000);
        }}
        title="تصفير وحذف البيانات الوهمية"
        itemTypeLabel="كافة البيانات الوهمية"
        itemName="الواردات، المصروفات، المخزون، والزبائن التجريبية"
        details="سيتم تفريغ الجداول للبدء من الصفر. سيقوم النظام بحفظ نقطة استرجاع تلقائياً قبل المسح."
      />

      <ImportBackupModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
      />
    </div>
  );
};
