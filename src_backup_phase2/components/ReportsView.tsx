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

  const handleExportBackup = () => {
    const backupData = {
      exportDate: new Date().toISOString(),
      settings,
      invoices,
      expenses,
      workOrders,
      customers,
      inventory,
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-cyan-950/30 border border-slate-800 shadow-xl no-print">
        <div>
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-cyan-400" />
            <h1 className="text-xl md:text-2xl font-black text-white">
              التقارير المالية وقوائم الأرباح والخسائر
            </h1>
          </div>
          <p className="text-xs md:text-sm text-slate-400 mt-1">
            كشف حساب شامل، قائمة الدخل للمطبعة، التدفقات النقدية، وتصدير النسخ الاحتياطية
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-all shadow-md shadow-cyan-900/30 cursor-pointer"
          >
            <Database className="w-4 h-4" />
            <span>استيراد بيانات سابقة (JSON)</span>
          </button>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4 text-cyan-400" />
            <span>طباعة القائمة المالية</span>
          </button>

          <button
            onClick={handleExportBackup}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-bold transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>تصدير نسخة احتياطية (JSON)</span>
          </button>
        </div>
      </div>

      <div className="p-6 md:p-8 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-2xl space-y-6 print:border-none print:shadow-none print:bg-white print:text-black">
        <div className="flex items-center justify-between pb-6 border-b border-slate-800 print:border-black">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-cyan-500 text-slate-950 font-black flex items-center justify-center text-xl">
              ▣
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-black text-white print:text-black">
                {settings.pressName}
              </h2>
              <p className="text-xs text-cyan-400 print:text-slate-600 font-semibold mt-0.5">
                {settings.slogan} · المدير: {settings.managerName} ({settings.managerPhone})
              </p>
            </div>
          </div>

          <div className="text-left text-xs text-slate-400 print:text-slate-600">
            <div>التاريخ: <span dir="ltr" className="font-mono font-bold">{new Date().toISOString().split('T')[0]}</span></div>
            <div className="font-mono">الفترة: السنة المالية 2026</div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 print:border-slate-300">
            <span className="text-slate-400 text-xs print:text-slate-600">إجمالي المبيعات (الوارد)</span>
            <div className="text-lg font-black text-cyan-400 font-mono mt-1 print:text-black">
              {formatCurrency(totalSales)}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 print:border-slate-300">
            <span className="text-slate-400 text-xs print:text-slate-600">إجمالي التكاليف والمصروف</span>
            <div className="text-lg font-black text-purple-400 font-mono mt-1 print:text-black">
              {formatCurrency(totalExpenses)}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 print:border-slate-300">
            <span className="text-slate-400 text-xs print:text-slate-600">صافي الأرباح المحققة</span>
            <div className="text-lg font-black text-emerald-400 font-mono mt-1 print:text-black">
              {formatCurrency(netProfit)}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 print:border-slate-300">
            <span className="text-slate-400 text-xs print:text-slate-600">هامش الربح الصافي</span>
            <div className="text-lg font-black text-emerald-300 font-mono mt-1 print:text-black">
              {marginPct}%
            </div>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-slate-800 print:border-slate-300">
          <h3 className="text-sm font-bold text-white print:text-black flex items-center gap-2">
            <span>قائمة الدخل والأرباح والخسائر التفصيلية</span>
          </h3>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-2 border-b border-slate-800/80 font-bold text-slate-200 print:text-black">
              <span>(1) إجمالي الإيرادات ومبيعات المطبوعات</span>
              <span className="font-mono text-cyan-400 print:text-black">{formatCurrency(totalSales)}</span>
            </div>

            <div className="pr-4 space-y-1.5 text-slate-400 print:text-slate-600">
              <div className="flex justify-between">
                <span>- المقبوض نقداً وبطاقات وتحويلات:</span>
                <span className="font-mono text-emerald-400 print:text-black">{formatCurrency(totalPaidCash)}</span>
              </div>
              <div className="flex justify-between">
                <span>- أرصدة مدينة ومتبقيات آجلة للعملاء:</span>
                <span className="font-mono text-amber-400 print:text-black">{formatCurrency(totalRemainingDebts)}</span>
              </div>
            </div>

            <div className="flex justify-between py-2 border-b border-slate-800/80 font-bold text-slate-200 print:text-black pt-3">
              <span>(2) المصروفات والتكاليف المباشرة والتشغيلية</span>
              <span className="font-mono text-rose-400 print:text-black">({formatCurrency(totalExpenses)})</span>
            </div>

            <div className="pr-4 space-y-1.5 text-slate-400 print:text-slate-600">
              {expenses.map((exp) => (
                <div key={exp.id} className="flex justify-between">
                  <span>- {exp.title} ({exp.paidTo}):</span>
                  <span className="font-mono">{formatCurrency(exp.amount)}</span>
                </div>
              ))}
            </div>

            <div className="flex justify-between py-3 border-t-2 border-b-2 border-slate-700 font-black text-sm text-white print:text-black pt-4">
              <span>صافي الدخل التشغيلي للمطبعة (Net Profit):</span>
              <span className="font-mono text-emerald-400 print:text-black">
                {formatCurrency(netProfit)}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800 print:border-slate-300 text-xs flex justify-between items-center text-slate-300 print:text-black">
          <div>
            <b>تقييم الأصول المخزنية الحالية:</b> {inventory.length} صنف خامات وأحبار وزنكات
          </div>
          <div className="font-mono font-bold text-cyan-400 print:text-black">
            القيمة التقديرية: {formatCurrency(totalStockValue)}
          </div>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 no-print">
        <div>
          <h4 className="text-xs font-bold text-slate-200 flex items-center gap-2">
            <Database className="w-4 h-4 text-cyan-400" />
            <span>إدارة وتصفير بيانات النظام</span>
          </h4>
          <p className="text-[11px] text-slate-400 mt-1">
            استيراد بياناتك السابقة من ملف JSON أو تصفير جميع البيانات الوهمية للبدء الفعلي
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-500/40 text-cyan-300 text-xs font-bold transition-colors cursor-pointer"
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
