import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Printer,
  Download,
  Upload,
  Database,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ImportBackupModal } from './ImportBackupModal';

export const ReportsView: React.FC = () => {
  const {
    invoices,
    expenses,
    workOrders,
    customers,
    inventory,
    consumables,
    settings,
    formatCurrency,
    clearAllData,
  } = useApp();
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const totalSales = useMemo(() => invoices.reduce((s, i) => s + i.total, 0), [invoices]);
  const totalPaidCash = useMemo(() => invoices.reduce((s, i) => s + i.paidAmount, 0), [invoices]);
  const totalRemainingDebts = useMemo(() => invoices.reduce((s, i) => s + i.remainingAmount, 0), [invoices]);
  const totalExpenses = useMemo(() => expenses.reduce((s, e) => s + e.amount, 0), [expenses]);
  const netProfit = totalSales - totalExpenses;
  const marginPct = totalSales > 0 ? ((netProfit / totalSales) * 100).toFixed(1) : '0';
  const totalStockValue = useMemo(() => inventory.reduce((s, i) => s + i.currentStock * i.costPerUnit, 0), [inventory]);

  // Aggregate expenses by category for high performance income statement
  const expensesByCategory = useMemo(() => {
    const map: Record<string, { label: string; amount: number; count: number }> = {
      raw_materials: { label: 'أوراق وخامات كرتون', amount: 0, count: 0 },
      inks_plates: { label: 'أحبار وزنكات CTP', amount: 0, count: 0 },
      maintenance: { label: 'صيانة ماكينات وقطع غيار', amount: 0, count: 0 },
      salaries: { label: 'رواتب وأجور الفنيين', amount: 0, count: 0 },
      operating: { label: 'كهرباء وإيجار ومحروقات', amount: 0, count: 0 },
      transport: { label: 'شحن ونقل وتوصيل', amount: 0, count: 0 },
      other: { label: 'نثريات ومصاريف أخرى', amount: 0, count: 0 },
    };

    expenses.forEach((e) => {
      const cat = map[e.category] ? e.category : 'other';
      map[cat].amount += e.amount;
      map[cat].count += 1;
    });

    return Object.entries(map).filter(([_, data]) => data.count > 0);
  }, [expenses]);

  const [showExpenseDetails, setShowExpenseDetails] = useState(false);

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

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl liquid-glass-hero border-cyan-500/30 no-print">
        <div className="relative z-10">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
            <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">
              التقارير المالية وقوائم الأرباح والخسائر
            </h1>
          </div>
          <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 mt-1">
            كشف حساب شامل، قائمة الدخل للمطبعة، التدفقات النقدية، وتصدير النسخ الاحتياطية
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto relative z-10">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl liquid-btn-primary text-xs font-bold cursor-pointer"
          >
            <Database className="w-4 h-4" />
            <span>استيراد بيانات سابقة (JSON)</span>
          </button>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl liquid-btn-glass text-xs font-bold cursor-pointer"
          >
            <Printer className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>طباعة القائمة المالية</span>
          </button>

          <button
            onClick={handleExportBackup}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 text-xs font-bold transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>تصدير نسخة احتياطية (JSON)</span>
          </button>
        </div>
      </div>

      <div className="p-6 md:p-8 rounded-3xl liquid-glass-card space-y-6 print:border-none print:shadow-none print:bg-white print:text-black">
        <div className="relative z-10 flex items-center justify-between pb-6 border-b border-slate-300/60 dark:border-slate-800 print:border-black">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl liquid-btn-primary font-black flex items-center justify-center text-xl print:bg-slate-900 print:text-white">
              ▣
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-black text-slate-900 dark:text-white print:text-black">
                {settings.pressName}
              </h2>
              <p className="text-xs text-cyan-700 dark:text-cyan-400 print:text-slate-600 font-semibold mt-0.5">
                {settings.slogan} · المدير: {settings.managerName} ({settings.managerPhone})
              </p>
            </div>
          </div>

          <div className="text-left text-xs text-slate-600 dark:text-slate-400 print:text-slate-600">
            <div>التاريخ: <span dir="ltr" className="font-mono font-bold">{new Date().toISOString().split('T')[0]}</span></div>
            <div className="font-mono">الفترة: السنة المالية 2026</div>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl liquid-glass-inset print:border-slate-300 print:bg-white">
            <span className="text-slate-600 dark:text-slate-400 text-xs print:text-slate-600">إجمالي المبيعات (الوارد)</span>
            <div className="text-lg font-black text-cyan-700 dark:text-cyan-400 font-mono mt-1 print:text-black">
              {formatCurrency(totalSales)}
            </div>
          </div>

          <div className="p-4 rounded-xl liquid-glass-inset print:border-slate-300 print:bg-white">
            <span className="text-slate-600 dark:text-slate-400 text-xs print:text-slate-600">إجمالي التكاليف والمصروف</span>
            <div className="text-lg font-black text-purple-700 dark:text-purple-400 font-mono mt-1 print:text-black">
              {formatCurrency(totalExpenses)}
            </div>
          </div>

          <div className="p-4 rounded-xl liquid-glass-inset print:border-slate-300 print:bg-white">
            <span className="text-slate-600 dark:text-slate-400 text-xs print:text-slate-600">صافي الأرباح المحققة</span>
            <div className="text-lg font-black text-emerald-700 dark:text-emerald-400 font-mono mt-1 print:text-black">
              {formatCurrency(netProfit)}
            </div>
          </div>

          <div className="p-4 rounded-xl liquid-glass-inset print:border-slate-300 print:bg-white">
            <span className="text-slate-600 dark:text-slate-400 text-xs print:text-slate-600">هامش الربح الصافي</span>
            <div className="text-lg font-black text-emerald-700 dark:text-emerald-300 font-mono mt-1 print:text-black">
              {marginPct}%
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-4 pt-4 border-t border-slate-300/60 dark:border-slate-800 print:border-slate-300">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white print:text-black flex items-center gap-2">
            <span>قائمة الدخل والأرباح والخسائر التفصيلية</span>
          </h3>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-2 border-b border-slate-300/60 dark:border-slate-800/80 font-bold text-slate-900 dark:text-slate-200 print:text-black">
              <span>(1) إجمالي الإيرادات ومبيعات المطبوعات</span>
              <span className="font-mono text-cyan-700 dark:text-cyan-400 print:text-black">{formatCurrency(totalSales)}</span>
            </div>

            <div className="pr-4 space-y-1.5 text-slate-600 dark:text-slate-400 print:text-slate-600">
              <div className="flex justify-between">
                <span>- المقبوض نقداً وبطاقات وتحويلات:</span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400 print:text-black">{formatCurrency(totalPaidCash)}</span>
              </div>
              <div className="flex justify-between">
                <span>- أرصدة مدينة ومتبقيات آجلة للعملاء:</span>
                <span className="font-mono text-amber-700 dark:text-amber-400 print:text-black">{formatCurrency(totalRemainingDebts)}</span>
              </div>
            </div>

            <div className="flex justify-between py-2 border-b border-slate-300/60 dark:border-slate-800/80 font-bold text-slate-900 dark:text-slate-200 print:text-black pt-3">
              <span>(2) المصروفات والتكاليف المباشرة والتشغيلية</span>
              <span className="font-mono text-rose-700 dark:text-rose-400 print:text-black">({formatCurrency(totalExpenses)})</span>
            </div>

            <div className="pr-4 space-y-1.5 text-slate-600 dark:text-slate-400 print:text-slate-600">
              {expensesByCategory.map(([key, cat]) => (
                <div key={key} className="flex justify-between">
                  <span>- {cat.label} ({cat.count} سندات):</span>
                  <span className="font-mono font-medium">{formatCurrency(cat.amount)}</span>
                </div>
              ))}
            </div>

            {expenses.length > 0 && (
              <div className="pt-1 pr-4 no-print">
                <button
                  type="button"
                  onClick={() => setShowExpenseDetails(!showExpenseDetails)}
                  className="text-[11px] text-cyan-700 dark:text-cyan-400 hover:text-cyan-600 dark:hover:text-cyan-300 font-semibold cursor-pointer underline"
                >
                  {showExpenseDetails
                    ? 'إخفاء السندات الفردية'
                    : `عرض تفاصيل أحدث السندات الفردية (${Math.min(expenses.length, 25)} من ${expenses.length})`}
                </button>

                {showExpenseDetails && (
                  <div className="mt-2 space-y-1 pr-2 max-h-60 overflow-y-auto border-r-2 border-slate-400/50 dark:border-slate-700/60 pl-2">
                    {expenses.slice(0, 50).map((exp) => (
                      <div key={exp.id} className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400 py-0.5">
                        <span className="truncate max-w-xs">{exp.expenseNumber} · {exp.title} ({exp.paidTo})</span>
                        <span className="font-mono">{formatCurrency(exp.amount)}</span>
                      </div>
                    ))}
                    {expenses.length > 50 && (
                      <div className="text-[10px] text-slate-500 pt-1">
                        ... وباقي السندات مسجلة ومفهرسة بالكامل ضمن قسم المصروفات
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-between py-3 border-t-2 border-b-2 border-slate-300 dark:border-slate-700 font-black text-sm text-slate-900 dark:text-white print:text-black pt-4">
              <span>صافي الدخل التشغيلي للمطبعة (Net Profit):</span>
              <span className="font-mono text-emerald-700 dark:text-emerald-400 print:text-black">
                {formatCurrency(netProfit)}
              </span>
            </div>
          </div>
        </div>

        <div className="relative z-10 pt-4 border-t border-slate-300/60 dark:border-slate-800 print:border-slate-300 text-xs flex justify-between items-center text-slate-700 dark:text-slate-300 print:text-black">
          <div>
            <b>تقييم الأصول المخزنية الحالية:</b> {inventory.length} صنف خامات وأحبار وزنكات
          </div>
          <div className="font-mono font-bold text-cyan-700 dark:text-cyan-400 print:text-black">
            القيمة التقديرية: {formatCurrency(totalStockValue)}
          </div>
        </div>
      </div>

      <div className="p-5 rounded-2xl liquid-glass-card flex flex-col sm:flex-row items-center justify-between gap-4 no-print">
        <div className="relative z-10">
          <h4 className="text-xs font-bold text-slate-900 dark:text-slate-200 flex items-center gap-2">
            <Database className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>إدارة وتصفير بيانات النظام</span>
          </h4>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
            استيراد بياناتك السابقة من ملف JSON أو تصفير جميع البيانات الوهمية للبدء الفعلي
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto relative z-10">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl liquid-btn-glass border-cyan-500/40 text-cyan-700 dark:text-cyan-300 text-xs font-bold cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>استيراد JSON</span>
          </button>
        </div>
      </div>

      <ImportBackupModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
      />
    </div>
  );
};
