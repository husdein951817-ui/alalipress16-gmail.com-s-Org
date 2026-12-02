import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  FileCheck,
  TrendingDown,
  Coins,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Printer,
  ChevronLeft,
  Activity,
  Layers,
  Sparkles,
  Calendar,
  CheckCircle2,
  Droplets,
  Package,
  Scissors,
  Phone,
  User,
  Hash,
  Copy,
  Boxes,
  ExternalLink,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext';
import { JobStatus, PrintServiceType } from '../types';

const SERVICE_NAMES: Record<PrintServiceType, string> = {
  commercial: 'مطبوعات تجارية وبروشورات',
  books_magazines: 'كتب ومجلات ودفاتر',
  packaging: 'علب كرتون وتغليف',
  cards_stationery: 'كروت شخصية وفولدرات',
  carbonless: 'فواتير وسندات مكربنة',
  banners_outdoor: 'يفط وبنرات ودعاية',
  stickers_labels: 'ستكرات وليبل لاصق',
};

const SERVICE_COLORS: Record<string, string> = {
  packaging: '#06b6d4',      // Cyan
  books_magazines: '#3b82f6', // Blue
  commercial: '#8b5cf6',      // Purple
  carbonless: '#10b981',      // Emerald
  cards_stationery: '#f59e0b',// Amber
  stickers_labels: '#ec4899', // Pink
  banners_outdoor: '#6366f1', // Indigo
};

const STATUS_LABELS: Record<JobStatus, { text: string; color: string; border: string }> = {
  pending: { text: 'بانتظار الاعتماد', color: 'text-amber-400 bg-amber-500/10', border: 'border-amber-500/20' },
  design: { text: 'جاري التصميم', color: 'text-purple-400 bg-purple-500/10', border: 'border-purple-500/20' },
  plates: { text: 'تجهيز الزنكات', color: 'text-indigo-400 bg-indigo-500/10', border: 'border-indigo-500/20' },
  printing: { text: 'قيد الطباعة', color: 'text-cyan-400 bg-cyan-500/10', border: 'border-cyan-500/20' },
  finishing: { text: 'تشطيب وتجليد', color: 'text-blue-400 bg-blue-500/10', border: 'border-blue-500/20' },
  ready: { text: 'جاهز للتسليم', color: 'text-emerald-400 bg-emerald-500/10', border: 'border-emerald-500/20' },
  delivered: { text: 'تم التسليم', color: 'text-slate-400 bg-slate-800', border: 'border-slate-700' },
};

export const DashboardView: React.FC = () => {
  const {
    invoices,
    expenses,
    workOrders,
    customers,
    inventory,
    consumables,
    smartAlerts,
    settings,
    formatCurrency,
    setActiveTab,
    updateJobStatus,
  } = useApp();

  const isLight = settings.theme === 'light';

  const [periodMonths, setPeriodMonths] = useState<number>(6);

  // Financial aggregates (memoized to prevent unneeded recalculations)
  const totalSales = useMemo(() => invoices.reduce((sum, inv) => sum + inv.total, 0), [invoices]);
  const totalExpenses = useMemo(() => expenses.reduce((sum, exp) => sum + exp.amount, 0), [expenses]);
  const netProfit = totalSales - totalExpenses;
  const profitMargin = totalSales > 0 ? ((netProfit / totalSales) * 100).toFixed(1) : '0';
  const pendingInvoicesCount = useMemo(
    () => invoices.filter((inv) => inv.paymentStatus !== 'paid').length,
    [invoices]
  );
  const totalReceivables = useMemo(
    () => customers.reduce((sum, c) => sum + c.currentBalance, 0),
    [customers]
  );

  // Pre-indexed map of latest work order per customer for instant O(1) lookups
  const customerLastOrderMap = useMemo(() => {
    const map = new Map<string, (typeof workOrders)[0]>();
    for (const wo of workOrders) {
      // Latest order by customerId
      map.set(wo.customerId, wo);
    }
    return map;
  }, [workOrders]);

  // Customers with outstanding balance (debtors)
  const debtorsList = useMemo(() => {
    return customers
      .filter((c) => c.currentBalance > 0)
      .sort((a, b) => b.currentBalance - a.currentBalance);
  }, [customers]);

  const [showAllDebtors, setShowAllDebtors] = useState(false);
  const visibleDebtors = useMemo(() => {
    return showAllDebtors ? debtorsList : debtorsList.slice(0, 9);
  }, [debtorsList, showAllDebtors]);

  // Production pipeline counts
  const pipelineCounts = useMemo(() => {
    const counts: Record<JobStatus, number> = {
      pending: 0,
      design: 0,
      plates: 0,
      printing: 0,
      finishing: 0,
      ready: 0,
      delivered: 0,
    };
    workOrders.forEach((wo) => {
      if (counts[wo.status] !== undefined) {
        counts[wo.status]++;
      }
    });
    return counts;
  }, [workOrders]);

  // Top print models statistics
  const topModels = useMemo(() => {
    const map: Record<string, { count: number; totalQty: number; lastSerialEnd?: number; lastDate: string }> = {};
    workOrders.forEach((wo) => {
      const name = wo.modelName || wo.title || 'نموذج مطبوع';
      if (!map[name]) {
        map[name] = { count: 0, totalQty: 0, lastDate: wo.createdAt };
      }
      map[name].count++;
      map[name].totalQty += wo.quantity;
      if (wo.serialEnd && (!map[name].lastSerialEnd || wo.serialEnd > map[name].lastSerialEnd!)) {
        map[name].lastSerialEnd = wo.serialEnd;
      }
    });
    return Object.entries(map)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.totalQty - a.totalQty)
      .slice(0, 4);
  }, [workOrders]);

  // Monthly Trend Data computed dynamically from actual invoices and expenses
  const trendData = useMemo(() => {
    const monthMap: Record<string, { sales: number; expenses: number; label: string }> = {};
    const now = new Date();
    const monthsKeys: string[] = [];
    const arabicMonths = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = arabicMonths[d.getMonth()];
      monthsKeys.push(key);
      monthMap[key] = { sales: 0, expenses: 0, label };
    }

    invoices.forEach((inv) => {
      if (inv.date) {
        const ym = inv.date.slice(0, 7);
        if (monthMap[ym]) {
          monthMap[ym].sales += inv.total;
        }
      }
    });

    expenses.forEach((exp) => {
      if (exp.date) {
        const ym = exp.date.slice(0, 7);
        if (monthMap[ym]) {
          monthMap[ym].expenses += exp.amount;
        }
      }
    });

    return monthsKeys.map((ym) => {
      const item = monthMap[ym];
      return {
        month: item.label,
        sales: item.sales,
        expenses: item.expenses,
        profit: item.sales - item.expenses,
      };
    }).slice(6 - periodMonths);
  }, [invoices, expenses, periodMonths]);

  // Service Breakdown Donut Data
  const distributionData = useMemo(() => {
    const map: Record<string, number> = {};
    workOrders.forEach((wo) => {
      const type = wo.serviceType || 'commercial';
      map[type] = (map[type] || 0) + wo.price;
    });

    return Object.entries(map).map(([key, value]) => ({
      key,
      name: SERVICE_NAMES[key as PrintServiceType] || key,
      value,
      color: SERVICE_COLORS[key] || '#94a3b8',
    }));
  }, [workOrders]);

  const activeOrders = useMemo(
    () => workOrders.filter((wo) => wo.status !== 'delivered'),
    [workOrders]
  );
  const avgProgress = useMemo(() => {
    return workOrders.length > 0
      ? (workOrders.reduce((sum, wo) => sum + wo.progress, 0) / workOrders.length).toFixed(1)
      : '100';
  }, [workOrders]);

  const handleStatusChangeWithEffect = (id: string, newStatus: JobStatus) => {
    updateJobStatus(id, newStatus);
    if (newStatus === 'ready' || newStatus === 'delivered') {
      confetti({ particleCount: 50, spread: 60 });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Banner with Animated Lighting */}
      <div className="relative overflow-hidden p-6 rounded-3xl liquid-glass-hero">
        <div className="absolute top-0 right-1/4 w-96 h-32 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-3 h-3 rounded-full bg-cyan-400 animate-ping" />
              <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                لوحة التحكم ومركز قيادة عمليات المطبعة
              </h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 font-bold font-mono">
                LIVE 2026
              </span>
            </div>
            <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 mt-1.5">
              رصد حي للتدفقات المالية، مستحقات وديون العملاء، خط سير الإنتاج اليومي، ومتابعة النماذج والتسلسل
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setActiveTab('inventory')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl liquid-btn-primary text-xs font-black cursor-pointer"
            >
              <Boxes className="w-4 h-4 stroke-[2.5]" />
              <span>المخزون والمستلزمات الجديدة</span>
            </button>

            <button
              onClick={() => setActiveTab('work-orders')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl liquid-btn-glass text-cyan-700 dark:text-cyan-300 border-cyan-500/30 text-xs font-bold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طلبات العمل</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 Core Summary Metric Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="ملخص الحسابات">
        {/* Total Sales */}
        <div className="relative overflow-hidden p-5 rounded-2xl liquid-glass-card border-cyan-500/40 group hover:border-cyan-400 transition-all">
          <div className="flex items-start justify-between relative z-10">
            <div>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-400">إجمالي المبيعات والوارد</span>
              <div className="text-xl lg:text-2xl font-black text-slate-900 dark:text-white mt-1.5 font-mono tracking-tight">
                {formatCurrency(totalSales)}
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/40 flex items-center justify-center shadow-lg shadow-cyan-500/10">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400 font-bold relative z-10">
            <ArrowUpRight className="w-4 h-4" />
            <span>+14.8% نمو المبيعات للفترة الحالية</span>
          </div>
        </div>

        {/* Debtors & Receivables (ذمم مدينة وديون العملاء) */}
        <div className="relative overflow-hidden p-5 rounded-2xl liquid-glass-card border-amber-500/40 group hover:border-amber-400 transition-all">
          <div className="flex items-start justify-between relative z-10">
            <div>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-400">مستحقات وديون العملاء (الذمم)</span>
              <div className="text-xl lg:text-2xl font-black text-amber-700 dark:text-amber-400 mt-1.5 font-mono tracking-tight">
                {formatCurrency(totalReceivables)}
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40 flex items-center justify-center shadow-lg shadow-amber-500/10">
              <Coins className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300 font-bold relative z-10">
            <Clock className="w-3.5 h-3.5" />
            <span>{debtorsList.length} عملاء عليهم مبالغ متبقية للتحصيل</span>
          </div>
        </div>

        {/* Total Expenses */}
        <div className="relative overflow-hidden p-5 rounded-2xl liquid-glass-card border-purple-500/40 group hover:border-purple-400 transition-all">
          <div className="flex items-start justify-between relative z-10">
            <div>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-400">إجمالي التكاليف والمصروف</span>
              <div className="text-xl lg:text-2xl font-black text-slate-900 dark:text-white mt-1.5 font-mono tracking-tight">
                {formatCurrency(totalExpenses)}
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/40 flex items-center justify-center shadow-lg shadow-purple-500/10">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 font-medium relative z-10">
            <ArrowDownRight className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>خامات، أحبار، كارتون تجليد، ورواتب</span>
          </div>
        </div>

        {/* Net Profit */}
        <div className="relative overflow-hidden p-5 rounded-2xl liquid-glass-card border-emerald-500/40 group hover:border-emerald-400 transition-all">
          <div className="flex items-start justify-between relative z-10">
            <div>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-400">صافي الأرباح المحققة</span>
              <div className="text-xl lg:text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-1.5 font-mono tracking-tight">
                {formatCurrency(netProfit)}
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 flex items-center justify-center shadow-lg shadow-emerald-500/10">
              <Coins className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 font-bold relative z-10">
            <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/40 font-mono">
              {profitMargin}%
            </span>
            <span>هامش الربح التشغيلي الصافي</span>
          </div>
        </div>
      </section>

      {/* Pillars Summary */}
      <section className="p-5 md:p-6 rounded-3xl liquid-glass-card space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-slate-300/60 dark:border-slate-800 gap-3 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-600/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-bold">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">
                خطة القائمة الرئيسية بعد نقل مستلزمات الطباعة إلى قسم المخزون
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                تم نقل خزانات الأحبار والكيماويات بالكامل إلى تبويبات المخزون، وأصبحت لوحة التحكم الرئيسية مركزاً تنفيذياً يركز على 4 محاور أساسية:
              </p>
            </div>
          </div>
          <span className="text-xs px-3 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-bold self-start md:self-auto font-mono">
            نظام تشغيل وإدارة المطابع 2026
          </span>
        </div>

        {/* 4 Feature Pillars Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs relative z-10">
          {/* Pillar 1: Debtors Radar */}
          <div className="p-4 rounded-2xl liquid-glass-inset bg-amber-950/20 border-amber-500/30 flex flex-col justify-between hover:border-amber-400/60 transition-all">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-black text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>1. رادار ديون العملاء</span>
                </span>
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300">
                  تحصيل فوري
                </span>
              </div>
              <p className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                متابعة المبالغ المتبقية في ذمة الزبائن بعد التسليم أو الحسابات المعلقة مع هاتف العميل وزر مباشر لفتح كشف حسابه.
              </p>
            </div>
            <div className="pt-3 mt-3 border-t border-amber-500/20 flex items-center justify-between font-mono text-[11px]">
              <span className="text-slate-600 dark:text-slate-400">المتبقي للتحصيل:</span>
              <strong className="text-amber-700 dark:text-amber-300">{formatCurrency(totalReceivables)}</strong>
            </div>
          </div>

          {/* Pillar 2: Live Pipeline */}
          <div className="p-4 rounded-2xl liquid-glass-inset bg-blue-950/20 border-blue-500/30 flex flex-col justify-between hover:border-blue-400/60 transition-all">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-black text-blue-700 dark:text-blue-300 flex items-center gap-1.5">
                  <Printer className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>2. خط سير الإنتاج الحي</span>
                </span>
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-700 dark:text-blue-300">
                  {activeOrders.length} جاري
                </span>
              </div>
              <p className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                رصد تدفق مراحل العمل لحظياً: زنكات CTP ← طباعة أوفست ← تجليد وتشطيب ← جاهز للتسليم مع تحويل المرحلة بنقرة واحدة.
              </p>
            </div>
            <div className="pt-3 mt-3 border-t border-blue-500/20 flex items-center justify-between font-mono text-[11px]">
              <span className="text-slate-600 dark:text-slate-400">إنجاز عام:</span>
              <strong className="text-blue-700 dark:text-blue-300">{avgProgress}%</strong>
            </div>
          </div>

          {/* Pillar 3: Model & Serial Tracker */}
          <div className="p-4 rounded-2xl liquid-glass-inset bg-purple-950/20 border-purple-500/30 flex flex-col justify-between hover:border-purple-400/60 transition-all">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-black text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                  <Hash className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <span>3. النماذج والتسلسل الرقمي</span>
                </span>
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-700 dark:text-purple-300">
                  A4 / A5
                </span>
              </div>
              <p className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                معرفة أين انتهى الرقم التسلسلي للزبائن لتفادي التكرار عند إعادة الطباعة، وتتبع النماذج الأكثر طلباً (فواتير، وصولات).
              </p>
            </div>
            <div className="pt-3 mt-3 border-t border-purple-500/20 flex items-center justify-between font-mono text-[11px]">
              <span className="text-slate-600 dark:text-slate-400">عدد النماذج النشطة:</span>
              <strong className="text-purple-700 dark:text-purple-300">{topModels.length} نماذج</strong>
            </div>
          </div>

          {/* Pillar 4: Supplies Health */}
          <div className="p-4 rounded-2xl liquid-glass-inset bg-cyan-950/20 border-cyan-500/30 flex flex-col justify-between hover:border-cyan-400/60 transition-all">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-black text-cyan-700 dark:text-cyan-300 flex items-center gap-1.5">
                  <Boxes className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  <span>4. قسم المخزون المخصص</span>
                </span>
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-700 dark:text-cyan-300">
                  3 أقسام
                </span>
              </div>
              <p className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                نقل خزانات الأحبار والكيماويات إلى قسم المخزون المنفصل المقسم إلى: طابعات صغيرة، أوفست، ومواد التجليد.
              </p>
            </div>
            <div className="pt-3 mt-3 border-t border-cyan-500/20 flex items-center justify-between font-mono text-[11px]">
              <button
                onClick={() => setActiveTab('inventory')}
                className="text-cyan-700 dark:text-cyan-400 hover:text-cyan-500 font-bold flex items-center gap-1 cursor-pointer"
              >
                <span>فتح المخزون والمستلزمات</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Debtors Radar */}
      <section className="p-5 md:p-6 rounded-3xl liquid-glass-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-300/60 dark:border-slate-800 gap-3 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-bold">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">
                رادار ديون ومستحقات العملاء للتحصيل (الذمم المدينة)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                العملاء الذين لديهم مبالغ متبقية مستحقة بعد تسليم المطبوعات أو دفع عربون جزئي
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">إجمالي المتبقي:</span>
            <span className="font-mono font-black text-amber-400 text-sm">
              {formatCurrency(totalReceivables)}
            </span>
            <button
              onClick={() => setActiveTab('customers')}
              className="text-xs px-3 py-1.5 rounded-xl liquid-btn-glass text-cyan-700 dark:text-cyan-400 font-bold flex items-center gap-1 cursor-pointer"
            >
              <span>دليل العملاء والمدينون</span>
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {debtorsList.length === 0 ? (
          <div className="py-8 text-center text-slate-600 dark:text-slate-400 text-xs relative z-10">
            🎉 لا توجد ديون معلقة حالياً، جميع الزبائن مسددين بالكامل!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs relative z-10">
            {visibleDebtors.map((cust) => {
              const lastOrder = customerLastOrderMap.get(cust.id);

              return (
                <div
                  key={cust.id}
                  className="p-4 rounded-2xl liquid-glass-inset border-amber-500/30 flex flex-col justify-between hover:border-amber-400 transition-all shadow-md group"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl liquid-glass-inset text-slate-700 dark:text-slate-200 flex items-center justify-center font-bold">
                          <User className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                        </div>
                        <div>
                          <h4 className="font-black text-slate-900 dark:text-white text-sm">{cust.name}</h4>
                          {cust.company && (
                            <span className="text-[11px] text-slate-600 dark:text-slate-400">{cust.company}</span>
                          )}
                        </div>
                      </div>

                      <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 font-mono font-bold text-xs">
                        مدين
                      </span>
                    </div>

                    <div className="pt-2 flex items-center justify-between text-slate-700 dark:text-slate-300">
                      <span className="text-slate-600 dark:text-slate-400">رقم الهاتف:</span>
                      <a
                        href={`tel:${cust.phone}`}
                        className="text-cyan-700 dark:text-cyan-300 font-mono font-bold flex items-center gap-1 hover:underline"
                        dir="ltr"
                      >
                        <Phone className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                        <span>{cust.phone}</span>
                      </a>
                    </div>

                    {lastOrder && (
                      <div className="p-2 rounded-xl liquid-glass-inset text-[11px] text-slate-700 dark:text-slate-300 space-y-1">
                        <div className="flex justify-between">
                          <span className="text-slate-600 dark:text-slate-400">آخر مطبوع:</span>
                          <span className="font-semibold text-slate-900 dark:text-white truncate max-w-44">
                            {lastOrder.modelName || lastOrder.title}
                          </span>
                        </div>
                        {lastOrder.serialEnd && (
                          <div className="flex justify-between text-cyan-700 dark:text-cyan-400 font-mono text-[10px]">
                            <span>آخر تسلسل:</span>
                            <span>#{lastOrder.serialStart} إلى #{lastOrder.serialEnd}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 mt-3 border-t border-slate-300/60 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-600 dark:text-slate-400 block">المبلغ المتبقي بذمته:</span>
                      <span className="font-mono font-black text-base text-amber-700 dark:text-amber-400">
                        {formatCurrency(cust.currentBalance)}
                      </span>
                    </div>

                    <button
                      onClick={() => setActiveTab('customers')}
                      className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-700 dark:text-amber-300 border border-amber-500/40 font-bold text-xs flex items-center gap-1 transition-all cursor-pointer"
                    >
                      <span>ملف وسجل العميل</span>
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {debtorsList.length > 9 && (
          <div className="pt-2 text-center relative z-10">
            <button
              onClick={() => setShowAllDebtors(!showAllDebtors)}
              className="px-4 py-2 rounded-xl liquid-btn-glass text-amber-700 dark:text-amber-300 border-amber-500/30 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              <span>
                {showAllDebtors
                  ? 'عرض أهم 9 مدينين فقط'
                  : `عرض جميع المدينين البالغ عددهم (${debtorsList.length}) عميلاً`}
              </span>
            </button>
          </div>
        )}
      </section>

      {/* Pipeline Status */}
      <section className="p-5 md:p-6 rounded-3xl liquid-glass-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-300/60 dark:border-slate-800 gap-3 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 text-cyan-700 dark:text-cyan-400 border border-cyan-500/30 flex items-center justify-center font-bold">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                شريط تدفق ومراحل خطوط الإنتاج والطباعة
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                تتبع موقع كل أمر عمل عبر المحطات والمراحل لضمان التسليم في الوقت المحدد
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-600 dark:text-slate-400 font-mono">
              إجمالي الطلبات النشطة: <strong className="text-cyan-700 dark:text-cyan-400">{activeOrders.length}</strong>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs relative z-10">
          <div className="p-3 rounded-2xl liquid-glass-inset border-amber-500/30 text-center space-y-1">
            <span className="text-amber-700 dark:text-amber-400 font-bold block text-[11px]">بانتظار الاعتماد</span>
            <span className="font-mono font-black text-xl text-slate-900 dark:text-white">{pipelineCounts.pending}</span>
            <span className="text-[10px] text-slate-600 dark:text-slate-400 block">طلب جديد</span>
          </div>

          <div className="p-3 rounded-2xl liquid-glass-inset border-purple-500/30 text-center space-y-1">
            <span className="text-purple-700 dark:text-purple-400 font-bold block text-[11px]">جاري التصميم</span>
            <span className="font-mono font-black text-xl text-slate-900 dark:text-white">{pipelineCounts.design}</span>
            <span className="text-[10px] text-slate-600 dark:text-slate-400 block">تصميم ومونتاج</span>
          </div>

          <div className="p-3 rounded-2xl liquid-glass-inset border-indigo-500/30 text-center space-y-1">
            <span className="text-indigo-700 dark:text-indigo-400 font-bold block text-[11px]">تجهيز الزنكات CTP</span>
            <span className="font-mono font-black text-xl text-slate-900 dark:text-white">{pipelineCounts.plates}</span>
            <span className="text-[10px] text-slate-600 dark:text-slate-400 block">فرز ألوان</span>
          </div>

          <div className="p-3 rounded-2xl liquid-glass-inset border-cyan-500/40 text-center space-y-1 bg-cyan-950/10">
            <span className="text-cyan-700 dark:text-cyan-400 font-bold block text-[11px]">قيد الطباعة</span>
            <span className="font-mono font-black text-xl text-cyan-700 dark:text-cyan-300">{pipelineCounts.printing}</span>
            <span className="text-[10px] text-slate-600 dark:text-slate-400 block">على الماكينات</span>
          </div>

          <div className="p-3 rounded-2xl liquid-glass-inset border-blue-500/30 text-center space-y-1">
            <span className="text-blue-700 dark:text-blue-400 font-bold block text-[11px]">تشطيب وتجليد</span>
            <span className="font-mono font-black text-xl text-slate-900 dark:text-white">{pipelineCounts.finishing}</span>
            <span className="text-[10px] text-slate-600 dark:text-slate-400 block">قص وتغرية وسلوفان</span>
          </div>

          <div className="p-3 rounded-2xl liquid-glass-inset border-emerald-500/40 text-center space-y-1 bg-emerald-950/10">
            <span className="text-emerald-700 dark:text-emerald-400 font-bold block text-[11px]">جاهز للتسليم</span>
            <span className="font-mono font-black text-xl text-emerald-700 dark:text-emerald-300">{pipelineCounts.ready}</span>
            <span className="text-[10px] text-slate-600 dark:text-slate-400 block">بانتظار العميل</span>
          </div>
        </div>
      </section>

      {/* Main Charts & Side Intelligence Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="p-5 rounded-2xl liquid-glass-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-300/60 dark:border-slate-800 gap-3 relative z-10">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  <span>اتجاه المبيعات والأرباح التفاعلي</span>
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  تتبع حركة الإيرادات مقابل صافي الأرباح على مدار الأشهر
                </p>
              </div>

              <div className="flex items-center gap-1 liquid-glass-pill p-1 rounded-xl self-start sm:self-auto">
                <button
                  onClick={() => setPeriodMonths(3)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    periodMonths === 3
                      ? 'bg-cyan-500 text-slate-950 shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  3 أشهر
                </button>
                <button
                  onClick={() => setPeriodMonths(6)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    periodMonths === 6
                      ? 'bg-cyan-500 text-slate-950 shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  6 أشهر
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between py-3 gap-3 text-xs">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400/50" />
                  <span className="text-slate-300 font-medium">المبيعات الإجمالية</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                  <span className="text-slate-300 font-medium">صافي الأرباح</span>
                </div>
              </div>
              <span className="text-slate-400 text-[11px] font-mono">القيم بالدينار العراقي (IQD)</span>
            </div>

            <div className="h-72 w-full mt-2" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="month"
                    stroke={isLight ? '#475569' : '#94a3b8'}
                    fontSize={12}
                    tickLine={false}
                    axisLine={{ stroke: isLight ? 'rgba(148,163,184,0.35)' : '#334155' }}
                  />
                  <YAxis
                    stroke={isLight ? '#475569' : '#94a3b8'}
                    fontSize={11}
                    tickLine={false}
                    axisLine={{ stroke: isLight ? 'rgba(148,163,184,0.35)' : '#334155' }}
                    tickFormatter={(val) => `${(val / 1000000).toFixed(1)}M`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isLight ? 'rgba(255, 255, 255, 0.92)' : 'rgba(15, 23, 42, 0.92)',
                      backdropFilter: 'blur(16px)',
                      borderColor: isLight ? 'rgba(14, 116, 144, 0.25)' : 'rgba(56, 189, 248, 0.25)',
                      borderRadius: '0.75rem',
                      color: isLight ? '#0f172a' : '#f8fafc',
                      direction: 'rtl',
                      textAlign: 'right',
                    }}
                    formatter={(val: any) => [`${Number(val).toLocaleString('en-US')} د.ع`, '']}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke="#06b6d4"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#salesGrad)"
                    name="المبيعات"
                  />
                  <Area
                    type="monotone"
                    dataKey="profit"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#profitGrad)"
                    name="الأرباح"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Models */}
          <div className="p-5 rounded-2xl liquid-glass-card space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-300/60 dark:border-slate-800 relative z-10">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Hash className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>إحصائيات النماذج المطبوعة الأكثر تكراراً وأرقام تسلسلها</span>
              </h2>
              <button
                onClick={() => setActiveTab('work-orders')}
                className="text-xs text-cyan-700 dark:text-cyan-400 hover:text-cyan-500 font-bold flex items-center gap-1 cursor-pointer"
              >
                <span>جميع الأوامر</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs relative z-10">
              {topModels.map((m) => (
                <div
                  key={m.name}
                  className="p-3.5 rounded-xl liquid-glass-inset flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-slate-900 dark:text-slate-100 truncate">{m.name}</span>
                      <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {m.count} طلبات
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400">
                      إجمالي الكمية: <strong className="text-cyan-700 dark:text-cyan-300 font-mono">{m.totalQty.toLocaleString('en-US')}</strong> نسخة
                    </div>
                  </div>
                  {m.lastSerialEnd && (
                    <div className="mt-2.5 pt-2 border-t border-slate-300/60 dark:border-slate-800 flex items-center justify-between font-mono text-[11px]">
                      <span className="text-slate-600 dark:text-slate-400">آخر رقم تسلسلي مسجل:</span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-500/30">
                        #{m.lastSerialEnd}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Smart Alerts & Supplies Overview */}
        <div className="space-y-6">
          <div className="p-5 rounded-2xl liquid-glass-card">
            <div className="flex items-center justify-between pb-3 border-b border-slate-300/60 dark:border-slate-800 relative z-10">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">تنبيهات عاجلة للمطبعة</h3>
              </div>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono">
                {smartAlerts.length}
              </span>
            </div>

            <div className="mt-3 space-y-2.5 max-h-72 overflow-y-auto relative z-10">
              {smartAlerts.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-xs">
                  لا توجد تنبيهات عاجلة، سير العمل ممتاز!
                </div>
              ) : (
                smartAlerts.slice(0, 4).map((alert) => (
                  <div
                    key={alert.id}
                    onClick={() => alert.linkTab && setActiveTab(alert.linkTab)}
                    className={`p-3 rounded-xl liquid-glass-inset cursor-pointer transition-all hover:scale-[1.01] ${
                      alert.severity === 'high'
                        ? 'bg-rose-950/20 border-rose-500/35 hover:bg-rose-950/30'
                        : 'bg-amber-950/20 border-amber-500/35 hover:bg-amber-950/30'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-1 flex items-center justify-between">
                      <span>{alert.title}</span>
                      <span className="text-[10px] text-slate-600 dark:text-slate-400 font-mono" dir="ltr">{alert.date}</span>
                    </div>
                    <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">{alert.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Supplies Overview Widget */}
          <div className="p-5 rounded-2xl liquid-glass-card space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-300/60 dark:border-slate-800 relative z-10">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Boxes className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>حالة أقسام المخزون والمستلزمات</span>
              </h3>
              <button
                onClick={() => setActiveTab('inventory')}
                className="text-xs text-cyan-700 dark:text-cyan-400 hover:text-cyan-500 font-bold flex items-center gap-0.5 cursor-pointer"
              >
                <span>المخزون</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs relative z-10">
              <div
                onClick={() => setActiveTab('inventory')}
                className="p-3 rounded-xl liquid-glass-inset bg-cyan-950/20 border-cyan-500/30 hover:border-cyan-400/60 transition-all cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <Printer className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-slate-200 block">قسم الطابعات الصغيرة</span>
                    <span className="text-[10px] text-slate-600 dark:text-slate-400">رولات سحب الورق + تونرات ليزر وأحبار</span>
                  </div>
                </div>
                <span className="font-mono text-cyan-700 dark:text-cyan-300 font-bold text-[11px]">مستقر ✓</span>
              </div>

              <div
                onClick={() => setActiveTab('inventory')}
                className="p-3 rounded-xl liquid-glass-inset bg-blue-950/20 border-blue-500/30 hover:border-blue-400/60 transition-all cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-slate-200 block">قسم الأوفست والكيماويات</span>
                    <span className="text-[10px] text-slate-600 dark:text-slate-400">الأحبار الأربعة + كحول + كلينر + صمغ البليت</span>
                  </div>
                </div>
                <span className="font-mono text-blue-700 dark:text-blue-300 font-bold text-[11px]">
                  {consumables.alcoholJugs + consumables.cleanerJugs + (consumables.plateGumJugs ?? 5)} دبة
                </span>
              </div>

              <div
                onClick={() => setActiveTab('inventory')}
                className="p-3 rounded-xl liquid-glass-inset bg-amber-950/20 border-amber-500/30 hover:border-amber-400/60 transition-all cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <Scissors className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-slate-200 block">قسم مواد التجليد والتشطيب</span>
                    <span className="text-[10px] text-slate-600 dark:text-slate-400">كارتون تجليد + غلاف لف وسلوفان + غراء</span>
                  </div>
                </div>
                <span className="font-mono text-amber-700 dark:text-amber-300 font-bold text-[11px]">جاهز ✓</span>
              </div>
            </div>
          </div>

          {/* Interactive Donut */}
          <div className="p-5 rounded-2xl liquid-glass-card">
            <div className="flex items-center justify-between pb-3 border-b border-slate-300/60 dark:border-slate-800 relative z-10">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>توزيع المبيعات حسب نوع الخدمة</span>
              </h2>
            </div>

            <div className="h-44 relative flex items-center justify-center mt-2 z-10" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {distributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke={isLight ? '#ffffff' : '#0f172a'} strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isLight ? 'rgba(255, 255, 255, 0.92)' : 'rgba(15, 23, 42, 0.92)',
                      backdropFilter: 'blur(16px)',
                      borderColor: isLight ? 'rgba(14, 116, 144, 0.25)' : 'rgba(56, 189, 248, 0.25)',
                      borderRadius: '0.75rem',
                      color: isLight ? '#0f172a' : '#f8fafc',
                      direction: 'rtl',
                      textAlign: 'right',
                    }}
                    formatter={(val: any) => [`${Number(val).toLocaleString('en-US')} د.ع`, 'الإيراد']}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">المبيعات</span>
                <span className="text-xs font-black text-slate-900 dark:text-white font-mono mt-0.5">
                  {formatCurrency(totalSales)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Print Work Orders Table */}
      <section className="p-5 rounded-2xl liquid-glass-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-300/60 dark:border-slate-800 gap-3 relative z-10">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Printer className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
              <span>أحدث أوامر الطباعة وحالات الإنتاج</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              متابعة مباشرة للطلبات مع خيار التعديل والتسليم الفوري
            </p>
          </div>

          <button
            onClick={() => setActiveTab('work-orders')}
            className="flex items-center gap-1.5 text-xs text-cyan-700 dark:text-cyan-400 hover:text-cyan-500 font-bold self-start sm:self-auto cursor-pointer"
          >
            <span>عرض جميع طلبات العمل ({workOrders.length})</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto mt-4 relative z-10">
          <table className="w-full text-right text-xs liquid-glass-table">
            <thead>
              <tr className="border-b border-slate-300/60 dark:border-slate-800 text-slate-700 dark:text-slate-400">
                <th className="py-3 px-2 font-semibold">رقم الطلب</th>
                <th className="py-3 px-2 font-semibold">العميل والمطبوع</th>
                <th className="py-3 px-2 font-semibold">المواصفات والكمية</th>
                <th className="py-3 px-2 font-semibold">النموذج والتسلسل</th>
                <th className="py-3 px-2 font-semibold">تاريخ التسليم</th>
                <th className="py-3 px-2 font-semibold">المرحلة الحالية</th>
                <th className="py-3 px-2 font-semibold text-center">إجراء سريع</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300/40 dark:divide-slate-800/60">
              {workOrders.slice(0, 5).map((order) => {
                const statusMeta = STATUS_LABELS[order.status] || STATUS_LABELS.pending;
                return (
                  <tr key={order.id} className="transition-colors">
                    <td className="py-3 px-2 font-mono font-bold text-cyan-700 dark:text-cyan-400">
                      {order.orderNumber}
                    </td>
                    <td className="py-3 px-2">
                      <div className="font-bold text-slate-900 dark:text-slate-200">{order.customerName}</div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate max-w-xs">{order.title}</div>
                    </td>
                    <td className="py-3 px-2">
                      <div className="font-semibold text-slate-900 dark:text-slate-200 font-mono">
                        {order.quantity.toLocaleString('en-US')} {order.copiesCount ? `(${order.copiesCount} نسخ)` : 'نسخة'}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400">{order.paperWeight || order.paperType}</div>
                    </td>
                    <td className="py-3 px-2">
                      <div className="font-semibold text-slate-900 dark:text-white">{order.modelName || '—'}</div>
                      {order.serialStart !== undefined && order.serialEnd !== undefined ? (
                        <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-mono" dir="ltr">
                          #{order.serialStart} - #{order.serialEnd}
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-500">بدون تسلسل</span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-slate-700 dark:text-slate-300">
                      <div className="flex items-center gap-1 font-mono" dir="ltr">
                        <Calendar className="w-3 h-3 text-slate-500" />
                        <span>{order.deliveryDate}</span>
                      </div>
                    </td>
                    <td className="py-3 px-2">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-lg text-[11px] font-bold border ${statusMeta.color} ${statusMeta.border}`}
                      >
                        {statusMeta.text}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <select
                        value={order.status}
                        onChange={(e) => handleStatusChangeWithEffect(order.id, e.target.value as JobStatus)}
                        className="liquid-glass-input text-[11px] rounded-lg px-2 py-1"
                      >
                        <option value="pending">بانتظار الاعتماد</option>
                        <option value="design">جاري التصميم</option>
                        <option value="plates">تجهيز الزنكات</option>
                        <option value="printing">قيد الطباعة</option>
                        <option value="finishing">تشطيب وتجليد</option>
                        <option value="ready">جاهز للتسليم</option>
                        <option value="delivered">تم التسليم</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
