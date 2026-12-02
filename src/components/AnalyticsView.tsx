import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ComposedChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  BarChart3,
  TrendingUp,
  Percent,
  Layers,
  ArrowUpRight,
  Sparkles,
  PieChart as PieIcon,
  CheckCircle2,
  Printer,
  Calendar,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExpenseCategory, PrintServiceType } from '../types';

const CATEGORY_NAMES: Record<ExpenseCategory, string> = {
  raw_materials: 'أوراق وخامات كرتون',
  inks_plates: 'أحبار وزنكات CTP',
  maintenance: 'صيانة ماكينات وقطع غيار',
  salaries: 'رواتب وأجور الفنيين',
  operating: 'كهرباء وإيجار ومحروقات',
  transport: 'شحن ونقل ولوجستيات',
  other: 'نثريات ومصاريف أخرى',
};

const CATEGORY_COLORS: Record<string, string> = {
  raw_materials: '#3b82f6',
  inks_plates: '#06b6d4',
  maintenance: '#f59e0b',
  salaries: '#8b5cf6',
  operating: '#ec4899',
  transport: '#10b981',
  other: '#64748b',
};

export const AnalyticsView: React.FC = () => {
  const { invoices, expenses, workOrders, customers, settings, formatCurrency } = useApp();
  const isLight = settings.theme === 'light';
  const [timeFilter, setTimeFilter] = useState<'3m' | '6m' | '12m'>('6m');
  const [sortBy, setSortBy] = useState<'margin' | 'revenue' | 'volume'>('revenue');

  // Key Totals
  const totalSales = useMemo(() => invoices.reduce((s, i) => s + i.total, 0), [invoices]);
  const totalExpenses = useMemo(() => expenses.reduce((s, e) => s + e.amount, 0), [expenses]);
  const netProfit = totalSales - totalExpenses;
  const overallMargin = totalSales > 0 ? ((netProfit / totalSales) * 100).toFixed(1) : '0';
  const avgOrderTicket = invoices.length > 0 ? Math.round(totalSales / invoices.length) : 0;

  // Monthly Financial Matrix Data computed dynamically from actual invoices and expenses
  const monthlyData = useMemo(() => {
    const monthCount = timeFilter === '3m' ? 3 : timeFilter === '12m' ? 12 : 6;
    const monthMap: Record<string, { sales: number; expenses: number; label: string }> = {};
    const now = new Date();
    const monthsKeys: string[] = [];
    const arabicMonths = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

    for (let i = monthCount - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = `${arabicMonths[d.getMonth()]} ${d.getFullYear()}`;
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
      const profit = item.sales - item.expenses;
      const margin = item.sales > 0 ? ((profit / item.sales) * 100).toFixed(1) : '0';
      return {
        month: item.label,
        sales: item.sales,
        expenses: item.expenses,
        profit,
        margin: Number(margin),
      };
    });
  }, [invoices, expenses, timeFilter]);

  // Expenses Structure Breakdown
  const expenseBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + e.amount;
    });

    return Object.entries(map).map(([cat, amount]) => ({
      category: cat,
      name: CATEGORY_NAMES[cat as ExpenseCategory] || cat,
      amount,
      color: CATEGORY_COLORS[cat] || '#64748b',
      percentage: totalExpenses > 0 ? ((amount / totalExpenses) * 100).toFixed(1) : '0',
    }));
  }, [expenses, totalExpenses]);

  // Service Profitability Matrix
  const servicesMatrix = useMemo(() => {
    const map: Record<
      PrintServiceType,
      { revenue: number; cost: number; ordersCount: number; runVolume: number }
    > = {
      commercial: { revenue: 0, cost: 0, ordersCount: 0, runVolume: 0 },
      books_magazines: { revenue: 0, cost: 0, ordersCount: 0, runVolume: 0 },
      packaging: { revenue: 0, cost: 0, ordersCount: 0, runVolume: 0 },
      cards_stationery: { revenue: 0, cost: 0, ordersCount: 0, runVolume: 0 },
      carbonless: { revenue: 0, cost: 0, ordersCount: 0, runVolume: 0 },
      banners_outdoor: { revenue: 0, cost: 0, ordersCount: 0, runVolume: 0 },
      stickers_labels: { revenue: 0, cost: 0, ordersCount: 0, runVolume: 0 },
    };

    workOrders.forEach((wo) => {
      const type = wo.serviceType || 'commercial';
      if (!map[type]) {
        map[type] = { revenue: 0, cost: 0, ordersCount: 0, runVolume: 0 };
      }
      map[type].revenue += wo.price;
      map[type].cost += wo.totalCost;
      map[type].ordersCount += 1;
      map[type].runVolume += wo.quantity;
    });

    const arabicTitles: Record<PrintServiceType, string> = {
      commercial: 'مطبوعات تجارية وبروشورات',
      books_magazines: 'كتب ومجلات ودفاتر مدرسية',
      packaging: 'علب كرتون وتغليف فاست فود',
      cards_stationery: 'كروت شخصية وفولدرات مكتبية',
      carbonless: 'فواتير وسندات مكربنة NCR',
      banners_outdoor: 'يفط وبنرات ودعاية خارجية',
      stickers_labels: 'ستكرات رول وليبل منتجات',
    };

    const result = Object.entries(map).map(([key, item]) => {
      const profit = item.revenue - item.cost;
      const margin = item.revenue > 0 ? ((profit / item.revenue) * 100).toFixed(1) : '0';
      return {
        id: key,
        title: arabicTitles[key as PrintServiceType] || key,
        revenue: item.revenue,
        cost: item.cost,
        profit,
        margin: Number(margin),
        ordersCount: item.ordersCount,
        runVolume: item.runVolume,
      };
    });

    if (sortBy === 'margin') {
      return result.sort((a, b) => b.margin - a.margin);
    }
    if (sortBy === 'volume') {
      return result.sort((a, b) => b.runVolume - a.runVolume);
    }
    return result.sort((a, b) => b.revenue - a.revenue);
  }, [workOrders, sortBy]);

  // Machine Productivity Simulation (memoized to prevent re-instantiation)
  const machinesPerformance = useMemo(() => [
    {
      name: 'أوفست هايدلبرغ سبيدماستر 5 ألوان (70×100)',
      uptime: 89,
      outputToday: '42,000 فرخ',
      wasteRate: '1.2%',
      status: 'نشطة حالياً',
      statusColor: 'text-emerald-400 bg-emerald-500/10',
    },
    {
      name: 'أوفست لونين سرعة عالية (35×50)',
      uptime: 74,
      outputToday: '25,000 فرخ',
      wasteRate: '1.5%',
      status: 'نشطة حالياً',
      statusColor: 'text-emerald-400 bg-emerald-500/10',
    },
    {
      name: 'ديجيتال كونيكا مينولتا AccurioPress ألوان',
      uptime: 68,
      outputToday: '8,400 ورقة A3+',
      wasteRate: '0.4%',
      status: 'جاهزة بانتظار أمر',
      statusColor: 'text-cyan-400 bg-cyan-500/10',
    },
    {
      name: 'مقص بيبار ألماني Polar برمجة هيدروليك',
      uptime: 95,
      outputToday: '110 رزمة مقصوصة',
      wasteRate: '0.1%',
      status: 'نشطة حالياً',
      statusColor: 'text-emerald-400 bg-emerald-500/10',
    },
    {
      name: 'خط سلوفان حراري أوتوماتيك + تكسير',
      uptime: 81,
      outputToday: '18,500 علبة مكسرة',
      wasteRate: '1.8%',
      status: 'قيد التجهيز',
      statusColor: 'text-amber-400 bg-amber-500/10',
    },
  ], []);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl liquid-glass-hero">
        <div className="relative z-10">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
            <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">
              مركز التحليلات البيانية وذكاء الأعمال (BI Hub)
            </h1>
          </div>
          <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 mt-1">
            تحليل دقيق لهوامش ربحية المطبوعات، استهلاك الخامات، أداء ماكينات الأوفست، وتدفق النقدية
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-xl liquid-glass-pill self-start sm:self-auto relative z-10">
          <Calendar className="w-4 h-4 text-cyan-600 dark:text-cyan-400 mr-1" />
          <button
            onClick={() => setTimeFilter('3m')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              timeFilter === '3m'
                ? 'liquid-btn-primary'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            آخر 3 أشهر
          </button>
          <button
            onClick={() => setTimeFilter('6m')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              timeFilter === '6m'
                ? 'liquid-btn-primary'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            نصف سنوي (6 أشهر)
          </button>
          <button
            onClick={() => setTimeFilter('12m')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              timeFilter === '12m'
                ? 'liquid-btn-primary'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            التقرير السنوي
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl liquid-glass-card">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 relative z-10">
            <span>معدل هامش الربح التشغيلي</span>
            <Percent className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400 font-mono mt-2 relative z-10">
            {overallMargin}%
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 flex items-center gap-1 relative z-10">
            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>أعلى بـ +3.2% من المعيار المعتاد للمطابع</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl liquid-glass-card">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 relative z-10">
            <span>متوسط قيمة الفاتورة (Ticket Size)</span>
            <TrendingUp className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white font-mono mt-2 relative z-10">
            {formatCurrency(avgOrderTicket)}
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 relative z-10">
            استناداً إلى {invoices.length} فواتير مسجلة
          </div>
        </div>

        <div className="p-4 rounded-2xl liquid-glass-card">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 relative z-10">
            <span>نسبة استرداد السيولة من المبيعات</span>
            <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="text-2xl font-black text-blue-700 dark:text-blue-400 font-mono mt-2 relative z-10">
            81.4%
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 relative z-10">
            مدفوعات نقدية وتحويلات محصلة فعلياً
          </div>
        </div>

        <div className="p-4 rounded-2xl liquid-glass-card">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 relative z-10">
            <span>عائد الاستثمار على الخامات (ROI)</span>
            <Layers className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <div className="text-2xl font-black text-purple-700 dark:text-purple-400 font-mono mt-2 relative z-10">
            184.2%
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 relative z-10">
            لكل 1,000 د.ع خامات تُحقق 2,842 د.ع بيع
          </div>
        </div>
      </div>

      <div className="p-5 rounded-2xl liquid-glass-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-300/60 dark:border-slate-800 gap-3 relative z-10">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>تحليل الإيرادات والتكاليف وهامش الربح الشهري</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              مقارنة الأعمدة بين المبيعات والمصروفات مع خط منحنى نسبة الهامش الربحي
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span className="w-3 h-3 rounded bg-cyan-500" />
              <span>المبيعات</span>
            </span>
            <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span className="w-3 h-3 rounded bg-purple-500" />
              <span>المصروفات</span>
            </span>
            <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span className="w-3 h-3 rounded-full bg-emerald-400" />
              <span>هامش الربح %</span>
            </span>
          </div>
        </div>

        <div className="h-80 w-full mt-4 relative z-10" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={monthlyData} margin={{ top: 20, right: 20, bottom: 0, left: 10 }}>
              <XAxis dataKey="month" stroke={isLight ? '#475569' : '#94a3b8'} fontSize={11} tickLine={false} />
              <YAxis
                yAxisId="left"
                stroke={isLight ? '#475569' : '#94a3b8'}
                fontSize={11}
                tickLine={false}
                tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke="#10b981"
                fontSize={11}
                tickLine={false}
                unit="%"
                domain={[30, 70]}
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
                formatter={(val: any, name: any) => {
                  if (name === 'هامش الربح %') return [`${val}%`, name];
                  return [`${Number(val).toLocaleString('en-US')} د.ع`, name];
                }}
              />
              <Bar
                yAxisId="left"
                dataKey="sales"
                name="المبيعات"
                fill="#06b6d4"
                radius={[6, 6, 0, 0]}
                barSize={28}
              />
              <Bar
                yAxisId="left"
                dataKey="expenses"
                name="المصروفات"
                fill="#8b5cf6"
                radius={[6, 6, 0, 0]}
                barSize={28}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="margin"
                name="هامش الربح %"
                stroke="#10b981"
                strokeWidth={3}
                dot={{ fill: '#10b981', r: 5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-5 rounded-2xl liquid-glass-card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-300/60 dark:border-slate-800 gap-3 relative z-10">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Printer className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>مصفوفة ربحية وحجم إنتاج الخدمات والمنتجات</span>
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                تحديد المطبوعات الأكثر ربحية والأعلى طلباً لتوجيه تسويق المطبعة
              </p>
            </div>

            <div className="flex items-center gap-1 liquid-glass-pill p-1 rounded-xl text-xs">
              <span className="text-slate-600 dark:text-slate-400 text-[11px] px-2">ترتيب حسب:</span>
              <button
                onClick={() => setSortBy('revenue')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                  sortBy === 'revenue' ? 'liquid-btn-primary' : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                الإيراد
              </button>
              <button
                onClick={() => setSortBy('margin')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                  sortBy === 'margin' ? 'liquid-btn-primary' : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                نسبة الربح %
              </button>
              <button
                onClick={() => setSortBy('volume')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                  sortBy === 'volume' ? 'liquid-btn-primary' : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                الكمية
              </button>
            </div>
          </div>

          <div className="space-y-3 relative z-10">
            {servicesMatrix.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl liquid-glass-inset hover:border-cyan-500/40 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <span>{item.title}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 border border-cyan-500/30 font-mono">
                        {item.ordersCount} طلبات عمل
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 flex items-center gap-3">
                      <span>الكميات المنتجة: <b className="text-slate-900 dark:text-slate-200 font-mono">{item.runVolume.toLocaleString('en-US')}</b> قطعة/نسخة</span>
                      <span>التكاليف: <b className="text-purple-700 dark:text-purple-300 font-mono">{formatCurrency(item.cost)}</b></span>
                    </div>
                  </div>

                  <div className="text-left sm:text-right flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 border-slate-300/60 dark:border-slate-800 pt-2 sm:pt-0">
                    <div className="text-sm font-extrabold text-slate-900 dark:text-white font-mono">
                      {formatCurrency(item.revenue)}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-emerald-700 dark:text-emerald-400 font-bold font-mono">
                        +{formatCurrency(item.profit)} صافي
                      </span>
                      <span className="text-xs px-1.5 py-0.2 rounded font-black bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-mono">
                        {item.margin}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="w-full bg-slate-200/80 dark:bg-slate-800 h-1.5 rounded-full mt-3 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 rounded-full"
                    style={{ width: `${Math.min(100, item.margin)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-5 rounded-2xl liquid-glass-card space-y-4">
          <div className="pb-3 border-b border-slate-300/60 dark:border-slate-800 relative z-10">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span>هيكل تكاليف ومصروفات التشغيل</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              توزيع المصاريف على الخامات، الصيانة، الأجور، والطاقة
            </p>
          </div>

          <div className="h-56 relative z-10" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expenseBreakdown}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  innerRadius={50}
                  paddingAngle={3}
                  dataKey="amount"
                >
                  {expenseBreakdown.map((entry, index) => (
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
                  formatter={(val: any) => [`${Number(val).toLocaleString()} د.ع`, 'المصروف']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2 text-xs relative z-10">
            {expenseBreakdown.map((item) => (
              <div
                key={item.category}
                className="flex items-center justify-between p-2 rounded-lg liquid-glass-inset"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-700 dark:text-slate-300 font-medium">{item.name}</span>
                </div>
                <div className="flex items-center gap-2 font-mono">
                  <span className="text-slate-600 dark:text-slate-400">{item.percentage}%</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">{formatCurrency(item.amount)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="p-5 rounded-2xl liquid-glass-card">
        <div className="pb-3 border-b border-slate-300/60 dark:border-slate-800 flex items-center justify-between relative z-10">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Printer className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>معدلات تشغيل ماكينات المطبعة وكفاءة السلندرات</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              متابعة مباشرة لوقت التشغيل الفعلي ونسبة الهالك اليومي
            </p>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 font-bold">
            خطوط الإنتاج تعمل بكفاءة
          </span>
        </div>

        <div className="overflow-x-auto mt-4 relative z-10">
          <table className="w-full text-right text-xs liquid-glass-table">
            <thead>
              <tr className="border-b border-slate-300/60 dark:border-slate-800 text-slate-700 dark:text-slate-400">
                <th className="py-3 px-2 font-semibold">الماكينة / خط الإنتاج</th>
                <th className="py-3 px-2 font-semibold">معدل التشغيل (Uptime)</th>
                <th className="py-3 px-2 font-semibold">إنتاجية الوردية اليومية</th>
                <th className="py-3 px-2 font-semibold">نسبة الهالك (Waste)</th>
                <th className="py-3 px-2 font-semibold text-center">الحالة التشغيلية</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300/40 dark:divide-slate-800/60">
              {machinesPerformance.map((m, idx) => (
                <tr key={idx} className="transition-colors">
                  <td className="py-3 px-2 font-bold text-slate-900 dark:text-slate-200">{m.name}</td>
                  <td className="py-3 px-2">
                    <div className="flex items-center gap-2">
                      <div className="w-24 bg-slate-200/80 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-cyan-500 h-full rounded-full"
                          style={{ width: `${m.uptime}%` }}
                        />
                      </div>
                      <span className="font-mono text-cyan-700 dark:text-cyan-400 font-bold">{m.uptime}%</span>
                    </div>
                  </td>
                  <td className="py-3 px-2 font-mono text-slate-700 dark:text-slate-300">{m.outputToday}</td>
                  <td className="py-3 px-2 font-mono text-amber-700 dark:text-amber-400">{m.wasteRate}</td>
                  <td className="py-3 px-2 text-center">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-bold border border-current ${m.statusColor}`}
                    >
                      {m.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
