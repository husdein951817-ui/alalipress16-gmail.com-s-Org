import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  FileJson,
  CheckCircle,
  AlertTriangle,
  Database,
  Trash2,
  FileText,
  DollarSign,
  Package,
  Users,
  Briefcase,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface ImportBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ParsedSummary {
  invoices: number;
  expenses: number;
  workOrders: number;
  customers: number;
  inventory: number;
  hasConsumables: boolean;
  hasSettings: boolean;
  pressName?: string;
  totalRevenue?: number;
  totalExpenses?: number;
}

export const ImportBackupModal: React.FC<ImportBackupModalProps> = ({ isOpen, onClose }) => {
  const { importBackupData, clearAllData } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<'upload' | 'paste' | 'wipe'>('upload');
  const [jsonText, setJsonText] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState('');
  const [parsedData, setParsedData] = useState<any | null>(null);
  const [parsedSummary, setParsedSummary] = useState<ParsedSummary | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('replace');

  if (!isOpen) return null;

  const analyzeJson = (rawObj: any, name = 'بيانات JSON') => {
    try {
      if (!rawObj || typeof rawObj !== 'object') {
        throw new Error('محتوى الملف ليس كائناً برمجياً صالحاً (JSON Object)');
      }

      const invList = Array.isArray(rawObj.invoices)
        ? rawObj.invoices
        : Array.isArray(rawObj.income)
        ? rawObj.income
        : Array.isArray(rawObj.incomes)
        ? rawObj.incomes
        : Array.isArray(rawObj.sales)
        ? rawObj.sales
        : [];

      const expList = Array.isArray(rawObj.expenses)
        ? rawObj.expenses
        : Array.isArray(rawObj.costs)
        ? rawObj.costs
        : Array.isArray(rawObj.purchases)
        ? rawObj.purchases
        : [];

      const woList = Array.isArray(rawObj.workOrders)
        ? rawObj.workOrders
        : Array.isArray(rawObj.work_orders)
        ? rawObj.work_orders
        : Array.isArray(rawObj.orders)
        ? rawObj.orders
        : [];

      const custList = Array.isArray(rawObj.customers)
        ? rawObj.customers
        : Array.isArray(rawObj.clients)
        ? rawObj.clients
        : [];

      const invenList = Array.isArray(rawObj.inventory)
        ? rawObj.inventory
        : Array.isArray(rawObj.stock)
        ? rawObj.stock
        : Array.isArray(rawObj.materials)
        ? rawObj.materials
        : Array.isArray(rawObj.items)
        ? rawObj.items
        : [];

      const totalRev = invList.reduce((acc: number, inv: any) => {
        return acc + (Number(inv.total) || Number(inv.amount) || Number(inv.price) || 0);
      }, 0);

      const totalExp = expList.reduce((acc: number, exp: any) => {
        return acc + (Number(exp.amount) || 0);
      }, 0);

      const totalFound =
        invList.length + expList.length + woList.length + custList.length + invenList.length;

      if (totalFound === 0 && !rawObj.settings && !rawObj.consumables) {
        throw new Error(
          'لم يتم العثور على أي سجلات مطابقة (واردات، مصروفات، مخزون، زبائن، أوامر عمل) داخل ملف JSON. يرجى التأكد من هيكلة الملف.'
        );
      }

      setParsedData(rawObj);
      setParsedSummary({
        invoices: invList.length,
        expenses: expList.length,
        workOrders: woList.length,
        customers: custList.length,
        inventory: invenList.length,
        hasConsumables: !!rawObj.consumables,
        hasSettings: !!rawObj.settings,
        pressName: rawObj.settings?.pressName,
        totalRevenue: totalRev,
        totalExpenses: totalExp,
      });
      setParseError(null);
      setSuccessMessage(null);
    } catch (err: any) {
      setParsedData(null);
      setParsedSummary(null);
      setParseError(err.message || 'خطأ في معالجة وتحليل ملف JSON');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setFileSize((file.size / 1024).toFixed(1) + ' كيلوبايت');

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);
        analyzeJson(parsed, file.name);
      } catch {
        setParsedData(null);
        setParsedSummary(null);
        setParseError('فشل قراءة الملف كـ JSON صالح. تأكد أن الملف ليس تالفاً ويحتوي على تنسيق JSON سليم.');
      }
    };
    reader.onerror = () => {
      setParseError('حدث خطأ أثناء قراءة الملف من الجهاز');
    };
    reader.readAsText(file);
  };

  const handlePasteChange = (text: string) => {
    setJsonText(text);
    if (!text.trim()) {
      setParsedData(null);
      setParsedSummary(null);
      setParseError(null);
      return;
    }
    try {
      const parsed = JSON.parse(text);
      analyzeJson(parsed, 'النص المنسوخ');
    } catch {
      setParsedData(null);
      setParsedSummary(null);
      setParseError('النص المكتوب ليس بتنسيق JSON صالح بعد.');
    }
  };

  const handleExecuteImport = async () => {
    if (!parsedData) return;

    try {
      const result = await importBackupData(parsedData, importMode);
      setSuccessMessage(
        `تم استيراد البيانات بنجاح! تم حفظ: ${result.invoicesCount} فاتورة/وارد، ${result.expensesCount} مصروف، ${result.inventoryCount} مادة بالمخزون، ${result.customersCount} زبون، ${result.workOrdersCount} أمر عمل.`
      );
      setParsedData(null);
      setParsedSummary(null);
      setJsonText('');
      setFileName('');
      setTimeout(() => {
        onClose();
      }, 2500);
    } catch (err: any) {
      setParseError(err.message || 'حدث خطأ أثناء استيراد البيانات');
    }
  };

  const handleExecuteWipe = async () => {
    await clearAllData();
    setSuccessMessage('تم مسح وتصفير كافة البيانات الوهمية من البرنامج بنجاح! أصبح البرنامج جاهزاً كصفحة بيضاء لاستقبال بياناتك.');
    setTimeout(() => {
      onClose();
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 liquid-glass-scrim animate-fade-in" dir="rtl">
      <div className="relative w-full max-w-2xl liquid-glass-modal rounded-3xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-300/60 dark:border-slate-800 liquid-glass-inset rounded-none border-x-0 border-t-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-700 dark:text-cyan-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                استيراد البيانات وتصفير النظام
                <span className="text-xs px-2 py-0.5 rounded-md bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 font-mono">
                  JSON Backup
                </span>
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                حذف البيانات الوهمية السابقة واستيراد بيانات برنامجك المحاسبي القديم
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-500/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-1.5 border-b border-slate-300/60 dark:border-slate-800 px-6 py-2">
          <button
            onClick={() => {
              setActiveTab('upload');
              setParseError(null);
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
              activeTab === 'upload'
                ? 'liquid-glass-tab-active font-bold'
                : 'liquid-glass-tab text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Upload className="w-4 h-4" />
            رفع ملف JSON
          </button>
          <button
            onClick={() => {
              setActiveTab('paste');
              setParseError(null);
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
              activeTab === 'paste'
                ? 'liquid-glass-tab-active font-bold'
                : 'liquid-glass-tab text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            لصق كود JSON مباشرة
          </button>
          <button
            onClick={() => {
              setActiveTab('wipe');
              setParseError(null);
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
              activeTab === 'wipe'
                ? 'bg-rose-500/20 border border-rose-500/45 text-rose-700 dark:text-rose-300 font-bold'
                : 'liquid-glass-tab text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300'
            }`}
          >
            <Trash2 className="w-4 h-4" />
            تصفير وحذف كافة البيانات الوهمية
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {successMessage && (
            <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 flex items-start gap-3 animate-fade-in">
              <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
              <div>
                <p className="font-semibold text-sm">{successMessage}</p>
                <p className="text-xs text-emerald-700/80 dark:text-emerald-400/80 mt-1">يتم تحديث الشاشة الآن...</p>
              </div>
            </div>
          )}

          {parseError && (
            <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 flex items-start gap-3 animate-fade-in">
              <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <div className="text-sm">
                <p className="font-semibold">تنبيه في قراءة البيانات</p>
                <p className="text-xs text-rose-700/90 dark:text-rose-300/90 mt-1 leading-relaxed">{parseError}</p>
              </div>
            </div>
          )}

          {activeTab === 'upload' && (
            <div className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleFileChange}
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-400/60 dark:border-slate-700 hover:border-cyan-500/60 rounded-2xl p-8 text-center cursor-pointer transition liquid-glass-inset group"
              >
                <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-cyan-500/15 border border-cyan-500/25 text-cyan-700 dark:text-cyan-400 flex items-center justify-center group-hover:scale-110 transition">
                  <FileJson className="w-7 h-7" />
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
                  اضغط هنا لاختيار ملف النسخة الاحتياطية (.json)
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                  يدعم ملفات النسخ الاحتياطي من نظام الطباعة والمحاسبة السابق
                  أو أي ملف JSON يحتوي على الواردات والمصروفات والمخزون
                </p>
                {fileName && (
                  <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-700 dark:text-cyan-300 text-xs font-mono">
                    <FileJson className="w-4 h-4" />
                    <span>{fileName}</span>
                    <span className="text-slate-600 dark:text-slate-400">({fileSize})</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'paste' && (
            <div className="space-y-3">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                الصق محتوى كود JSON هنا مباشرة:
              </label>
              <textarea
                value={jsonText}
                onChange={(e) => handlePasteChange(e.target.value)}
                rows={7}
                placeholder='{\n  "invoices": [...],\n  "expenses": [...],\n  "inventory": [...],\n  "customers": [...]\n}'
                dir="ltr"
                className="w-full liquid-glass-input rounded-xl p-3 font-mono text-xs text-cyan-700 dark:text-cyan-300"
              />
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                يمكنك فتح ملف JSON في المفكرة (Notepad) ونسخ كامل المحتوى ولصقه هنا وسيتم تحليله تلقائياً.
              </p>
            </div>
          )}

          {activeTab === 'wipe' && (
            <div className="space-y-4 p-5 rounded-2xl liquid-glass-inset border-rose-500/35 bg-rose-500/10">
              <div className="flex items-center gap-3 text-rose-700 dark:text-rose-400">
                <Trash2 className="w-6 h-6 flex-shrink-0" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">تصفير وحذف جميع البيانات الوهمية</h3>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                هل ترغب في بدء استخدام البرنامج كصفحة بيضاء نظيفة تماماً بدون أي سجلات وهمية؟
                <br />
                الضغط على زر التصفير سيقوم بحذف السجلات الوهمية مع حفظ نقطة أمان استرجاعية تلقائياً.
              </p>
              <div className="pt-2">
                <button
                  onClick={handleExecuteWipe}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-lg shadow-rose-900/30 transition active:scale-[0.99] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  تأكيد تصفير وحذف جميع البيانات الآن
                </button>
              </div>
            </div>
          )}

          {parsedSummary && (
            <div className="space-y-3 p-4 rounded-xl liquid-glass-inset border-cyan-500/35">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-cyan-700 dark:text-cyan-400 flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  تم التعرف على محتويات الملف بنجاح:
                </span>
                {parsedSummary.pressName && (
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    المطبعة: <strong className="text-slate-900 dark:text-white">{parsedSummary.pressName}</strong>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                <div className="p-2.5 rounded-lg liquid-glass-inset flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <div className="text-sm font-bold font-mono text-slate-900 dark:text-white">{parsedSummary.invoices}</div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-400">واردات وفواتير</div>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg liquid-glass-inset flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  <div>
                    <div className="text-sm font-bold font-mono text-slate-900 dark:text-white">{parsedSummary.expenses}</div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-400">مصروفات</div>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg liquid-glass-inset flex items-center gap-2">
                  <Package className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <div>
                    <div className="text-sm font-bold font-mono text-slate-900 dark:text-white">{parsedSummary.inventory}</div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-400">أصناف مخزون</div>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg liquid-glass-inset flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <div>
                    <div className="text-sm font-bold font-mono text-slate-900 dark:text-white">{parsedSummary.customers}</div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-400">زبائن وعملاء</div>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg liquid-glass-inset flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <div>
                    <div className="text-sm font-bold font-mono text-slate-900 dark:text-white">{parsedSummary.workOrders}</div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-400">أوامر عمل</div>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg liquid-glass-inset flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {parsedSummary.hasConsumables ? 'متوفر' : 'غير متوفر'}
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-400">أحبار وخامات</div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-300/60 dark:border-slate-800/80">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  طريقة الاستيراد:
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`p-3 rounded-xl border text-right transition cursor-pointer ${
                      importMode === 'replace'
                        ? 'border-cyan-500 bg-cyan-500/15 text-slate-900 dark:text-white shadow-sm'
                        : 'liquid-glass-inset text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <div className="font-bold text-xs text-cyan-700 dark:text-cyan-300">استبدال البيانات الحالية (موصى به)</div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-400 mt-0.5">
                      حفظ نقطة أمان واستبدال السجلات ببيانات الملف المستورد
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setImportMode('merge')}
                    className={`p-3 rounded-xl border text-right transition cursor-pointer ${
                      importMode === 'merge'
                        ? 'border-cyan-500 bg-cyan-500/15 text-slate-900 dark:text-white shadow-sm'
                        : 'liquid-glass-inset text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <div className="font-bold text-xs text-slate-900 dark:text-slate-200">دمج مع البيانات الحالية</div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-400 mt-0.5">
                      إضافة السجلات الجديدة فوق السجلات الموجودة بدون حذف
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-300/60 dark:border-slate-800 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium liquid-btn-glass rounded-xl cursor-pointer"
          >
            إغلاق
          </button>

          {parsedSummary ? (
            <button
              onClick={handleExecuteImport}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl liquid-btn-primary text-xs font-bold cursor-pointer"
            >
              <CheckCircle className="w-4 h-4" />
              تأكيد الاستيراد الآن ({importMode === 'replace' ? 'استبدال كامل' : 'دمج'})
            </button>
          ) : (
            <span className="text-[11px] text-slate-600 dark:text-slate-500">اختر ملفاً أو الصق JSON للمتابعة</span>
          )}
        </div>
      </div>
    </div>
  );
};
