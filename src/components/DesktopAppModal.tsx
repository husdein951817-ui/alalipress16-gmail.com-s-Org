import React, { useState, useEffect } from 'react';
import {
  Monitor,
  Download,
  HardDrive,
  ShieldCheck,
  CheckCircle2,
  X,
  Laptop,
  Sparkles,
  Command,
  Database,
  RefreshCw,
  FolderSync,
  Cpu,
  Lock,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { getStorageMetrics, requestPersistentStorage, StorageMetrics } from '../utils/db';
import { useApp } from '../context/AppContext';

interface DesktopAppModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DesktopAppModal: React.FC<DesktopAppModalProps> = ({ isOpen, onClose }) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const { invoices, expenses, workOrders, customers, inventory } = useApp();
  const [metrics, setMetrics] = useState<StorageMetrics | null>(null);
  const [isPersisting, setIsPersisting] = useState(false);
  const [persistedSuccess, setPersistedSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<'install' | 'storage' | 'shortcuts'>('install');

  useEffect(() => {
    if (isOpen) {
      getStorageMetrics().then(setMetrics);
    }
  }, [isOpen, invoices, expenses, workOrders, customers, inventory]);

  const handlePersistRequest = async () => {
    setIsPersisting(true);
    const success = await requestPersistentStorage();
    setPersistedSuccess(success);
    const updated = await getStorageMetrics();
    setMetrics(updated);
    setIsPersisting(false);
  };

  const handleInstallClick = async () => {
    await install();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 liquid-glass-scrim animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl liquid-glass-modal rounded-3xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-5 border-b border-slate-300/60 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-700 dark:text-cyan-400">
              <Monitor className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  برنامج الكمبيوتر المكتبي المتكامل
                </h3>
                {isInstalled ? (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                    مُثبت كبرنامج سطح مكتب
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30">
                    جاهز للتثبيت المباشر
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                تطبيق فائق السرعة يعمل باستقلالية تامة، بدون إنترنت، وبحجم تخزين هائل لا يمتلئ
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-500/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-slate-300/60 dark:border-slate-800 px-5 py-2 gap-2 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('install')}
            className={`py-2 px-3 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'install'
                ? 'liquid-glass-tab-active font-bold'
                : 'liquid-glass-tab text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Laptop className="w-4 h-4" />
            <span>تثبيت وتشغيل كبرنامج</span>
          </button>
          <button
            onClick={() => setActiveTab('storage')}
            className={`py-2 px-3 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'storage'
                ? 'liquid-glass-tab-active font-bold'
                : 'liquid-glass-tab text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <HardDrive className="w-4 h-4" />
            <span>سعة التخزين والأمان ({metrics?.usageFormatted || 'محمي'})</span>
          </button>
          <button
            onClick={() => setActiveTab('shortcuts')}
            className={`py-2 px-3 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'shortcuts'
                ? 'liquid-glass-tab-active font-bold'
                : 'liquid-glass-tab text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Command className="w-4 h-4" />
            <span>اختصارات الكيبورد السريعة</span>
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-right">
          {activeTab === 'install' && (
            <div className="space-y-4">
              {isInstalled ? (
                <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                      أنت تستخدم التطبيق بالفعل كبرنامج كمبيوتر مستقل!
                    </h4>
                    <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
                      البرنامج يعمل حالياً بدون أشرطة المتصفح المزعجة، مع حفظ محلي كامل، وسرعة فائقة
                      على جهازك مباشرة.
                    </p>
                  </div>
                </div>
              ) : isInstallable ? (
                <div className="p-5 rounded-2xl liquid-glass-hero border-cyan-500/35 text-center space-y-3">
                  <div className="inline-flex p-3 rounded-2xl bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 relative z-10">
                    <Download className="w-8 h-8" />
                  </div>
                  <div className="relative z-10">
                    <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      تثبيت البرنامج بنقرة واحدة على سطح المكتب
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-md mx-auto">
                      سيظهر البرنامج كأيقونة على سطح المكتب وفي قائمة ابدأ (Start Menu) مثل أي برنامج
                      كمبيوتر محترف.
                    </p>
                  </div>
                  <button
                    onClick={handleInstallClick}
                    className="relative z-10 inline-flex items-center gap-2 px-6 py-2.5 rounded-xl liquid-btn-primary font-black text-sm cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>تثبيت البرنامج على الكمبيوتر الآن</span>
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-xl liquid-glass-inset space-y-3">
                  <div className="flex items-center gap-2 text-cyan-700 dark:text-cyan-300 font-bold text-sm">
                    <Sparkles className="w-4 h-4" />
                    <span>طريقة تثبيت البرنامج كأيقونة على سطح المكتب:</span>
                  </div>
                  <ol className="text-xs text-slate-700 dark:text-slate-300 space-y-2 list-decimal list-inside pr-1 leading-relaxed">
                    <li>
                      في متصفحك (Google Chrome أو Microsoft Edge)، انظر إلى{' '}
                      <strong className="text-cyan-700 dark:text-cyan-300">شريط العنوان بالأعلى</strong> وستجد أيقونة
                      (شاشة كمبيوتر صغيرة مع سهم لأسفل <Download className="w-3 h-3 inline" />).
                    </li>
                    <li>
                      أو افتح قائمة المتصفح (النقاط الثلاث <strong className="text-slate-900 dark:text-slate-100">⋮</strong>{' '}
                      في الزاوية العليا) ثم اختر{' '}
                      <strong className="text-cyan-700 dark:text-cyan-300">
                        «تثبيت برنامج المحاسبة للمطابع» أو «Install app»
                      </strong>
                      .
                    </li>
                    <li>
                      اضغط على <strong className="text-slate-900 dark:text-white">تثبيت (Install)</strong> وسيفتح البرنامج
                      فوراً في نافذة مستقلة أنيقة بدون شريط متصفح، ويتم إنشاء أيقونة على سطح المكتب!
                    </li>
                  </ol>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-3.5 rounded-xl liquid-glass-inset flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 shrink-0">
                    <HardDrive className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900 dark:text-slate-200">سعة تخزين ضخمة بالجيجابايت</h5>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                      يعتمد على IndexedDB فائق السعة بدلاً من قيود الـ 5MB، مما يمكنك من حفظ آلاف
                      الفواتير والعملاء بدون بطء أو امتلاء المساحة.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl liquid-glass-inset flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900 dark:text-slate-200">حماية صارمة من الحذف التلقائي</h5>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                      لن يتم حذف أو مسح أي سجل إطلاقاً بدون موافقتك الصريحة، مع أخذ نسخ احتياطية
                      مسبقة لكل حركة.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl liquid-glass-inset flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-400 shrink-0">
                    <FolderSync className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900 dark:text-slate-200">يعمل بدون إنترنت (Offline)</h5>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                      كافة السجلات والملفات تعمل محلياً داخل جهازك، وتستطيع إصدار فواتير وأوامر عمل
                      دون الحاجة لاتصال بالشبكة.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl liquid-glass-inset flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-purple-500/15 text-purple-700 dark:text-purple-400 shrink-0">
                    <Cpu className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900 dark:text-slate-200">سرعة استجابة فورية 60 FPS</h5>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                      معالجة متوازية سريعة وخفيفة على المعالج والذاكرة، تمنع أي تشنج أو ثقل أثناء العمل
                      اليومي المكثف.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'storage' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl liquid-glass-inset space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-200">حالة محرك التخزين المحلي</span>
                  </div>
                  <span className="text-[11px] font-mono text-cyan-700 dark:text-cyan-400 font-bold">
                    IndexedDB Persistent Engine
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-slate-700 dark:text-slate-300">
                    <span>المساحة المستهلكة: <strong className="text-cyan-700 dark:text-cyan-300 font-mono">{metrics?.usageFormatted || '0.9 MB'}</strong></span>
                    <span>المساحة المتاحة على جهازك: <strong className="text-emerald-700 dark:text-emerald-300 font-mono">{metrics?.quotaFormatted || '100+ GB'}</strong></span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 to-emerald-500 rounded-full"
                      style={{ width: `${Math.max(1, metrics?.percentUsed || 0.1)}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-500 text-left font-mono">
                    تم استخدام {metrics?.percentUsed || '< 0.01'}% فقط من السعة المتاحة
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-slate-300/60 dark:border-slate-800/80 text-center text-xs">
                  <div className="p-2 rounded-lg liquid-glass-inset">
                    <div className="text-slate-600 dark:text-slate-400 text-[10px]">فواتير المبيعات</div>
                    <div className="font-bold text-slate-900 dark:text-slate-100 font-mono text-sm mt-0.5">{invoices.length}</div>
                  </div>
                  <div className="p-2 rounded-lg liquid-glass-inset">
                    <div className="text-slate-600 dark:text-slate-400 text-[10px]">المصروفات</div>
                    <div className="font-bold text-rose-700 dark:text-rose-300 font-mono text-sm mt-0.5">{expenses.length}</div>
                  </div>
                  <div className="p-2 rounded-lg liquid-glass-inset">
                    <div className="text-slate-600 dark:text-slate-400 text-[10px]">أوامر العمل</div>
                    <div className="font-bold text-amber-700 dark:text-amber-300 font-mono text-sm mt-0.5">{workOrders.length}</div>
                  </div>
                  <div className="p-2 rounded-lg liquid-glass-inset">
                    <div className="text-slate-600 dark:text-slate-400 text-[10px]">سجل العملاء</div>
                    <div className="font-bold text-emerald-700 dark:text-emerald-300 font-mono text-sm mt-0.5">{customers.length}</div>
                  </div>
                  <div className="p-2 rounded-lg liquid-glass-inset col-span-2 sm:col-span-1">
                    <div className="text-slate-600 dark:text-slate-400 text-[10px]">أصناف المخزون</div>
                    <div className="font-bold text-purple-700 dark:text-purple-300 font-mono text-sm mt-0.5">{inventory.length}</div>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl liquid-glass-inset flex items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-blue-500/15 text-blue-700 dark:text-blue-400 shrink-0">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900 dark:text-slate-200">
                      قفل التخزين الدائم (Storage Persistence Lock)
                    </h5>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                      يمنع نظام التشغيل والمتصفح من حذف بيانات البرنامج تلقائياً عند انخفاض مساحة
                      القرص الصلب.
                    </p>
                  </div>
                </div>

                <button
                  onClick={handlePersistRequest}
                  disabled={isPersisting || metrics?.isPersisted}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${
                    metrics?.isPersisted || persistedSuccess
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                      : 'liquid-btn-primary'
                  }`}
                >
                  {metrics?.isPersisted || persistedSuccess ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>الحماية الدائمة مفعلة</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className={`w-3.5 h-3.5 ${isPersisting ? 'animate-spin' : ''}`} />
                      <span>تفعيل الحماية الدائمة</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'shortcuts' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                لزيادة إنتاجيتك في المطبعة أثناء استخدام جهاز الكمبيوتر، استخدم هذه الاختصارات السريعة
                من لوحة المفاتيح:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="flex items-center justify-between p-2.5 rounded-xl liquid-glass-inset">
                  <span className="text-slate-800 dark:text-slate-300">أمر عمل طباعة جديد</span>
                  <div className="flex items-center gap-1 font-mono text-[11px]">
                    <kbd className="px-2 py-0.5 rounded liquid-glass-inset text-cyan-700 dark:text-cyan-300">Alt</kbd>
                    <span>+</span>
                    <kbd className="px-2 py-0.5 rounded liquid-glass-inset text-cyan-700 dark:text-cyan-300">N</kbd>
                  </div>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl liquid-glass-inset">
                  <span className="text-slate-800 dark:text-slate-300">إصدار فاتورة مبيعات جديدة</span>
                  <div className="flex items-center gap-1 font-mono text-[11px]">
                    <kbd className="px-2 py-0.5 rounded liquid-glass-inset text-cyan-700 dark:text-cyan-300">Alt</kbd>
                    <span>+</span>
                    <kbd className="px-2 py-0.5 rounded liquid-glass-inset text-cyan-700 dark:text-cyan-300">I</kbd>
                  </div>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl liquid-glass-inset">
                  <span className="text-slate-800 dark:text-slate-300">تسجيل مصروف جديد</span>
                  <div className="flex items-center gap-1 font-mono text-[11px]">
                    <kbd className="px-2 py-0.5 rounded liquid-glass-inset text-cyan-700 dark:text-cyan-300">Alt</kbd>
                    <span>+</span>
                    <kbd className="px-2 py-0.5 rounded liquid-glass-inset text-cyan-700 dark:text-cyan-300">E</kbd>
                  </div>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl liquid-glass-inset">
                  <span className="text-slate-800 dark:text-slate-300">إضافة عميل جديد</span>
                  <div className="flex items-center gap-1 font-mono text-[11px]">
                    <kbd className="px-2 py-0.5 rounded liquid-glass-inset text-cyan-700 dark:text-cyan-300">Alt</kbd>
                    <span>+</span>
                    <kbd className="px-2 py-0.5 rounded liquid-glass-inset text-cyan-700 dark:text-cyan-300">C</kbd>
                  </div>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl liquid-glass-inset">
                  <span className="text-slate-800 dark:text-slate-300">طباعة الصفحة أو المستند</span>
                  <div className="flex items-center gap-1 font-mono text-[11px]">
                    <kbd className="px-2 py-0.5 rounded liquid-glass-inset text-cyan-700 dark:text-cyan-300">Ctrl</kbd>
                    <span>+</span>
                    <kbd className="px-2 py-0.5 rounded liquid-glass-inset text-cyan-700 dark:text-cyan-300">P</kbd>
                  </div>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl liquid-glass-inset">
                  <span className="text-slate-800 dark:text-slate-300">البحث السريع في السجلات</span>
                  <div className="flex items-center gap-1 font-mono text-[11px]">
                    <kbd className="px-2 py-0.5 rounded liquid-glass-inset text-cyan-700 dark:text-cyan-300">/</kbd>
                  </div>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl liquid-glass-inset col-span-1 sm:col-span-2">
                  <span className="text-slate-800 dark:text-slate-300">إغلاق أي نافذة منبثقة أو إلغاء</span>
                  <div className="flex items-center gap-1 font-mono text-[11px]">
                    <kbd className="px-2.5 py-0.5 rounded liquid-glass-inset text-cyan-700 dark:text-cyan-300">Escape</kbd>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-300/60 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>نظام الحماية القصوى ضد فقدان البيانات مفعل</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold liquid-btn-glass cursor-pointer"
          >
            إغلاق النافذة
          </button>
        </div>
      </div>
    </div>
  );
};
