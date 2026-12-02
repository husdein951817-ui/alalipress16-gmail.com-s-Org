import React, { useState, useMemo, useEffect } from 'react';
import {
  Users,
  Plus,
  Search,
  Phone,
  Building,
  CreditCard,
  Hash,
  Layers,
  Eye,
  X,
  Sparkles,
  Trash2,
  ArrowUpDown,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext';
import { Customer, WorkOrder } from '../types';
import { ConfirmDeleteModal } from './Modals/ConfirmDeleteModal';
import { Pagination } from './Pagination';

interface CustomersViewProps {
  onOpenNewCustomer: () => void;
  onOpenNewOrderForCustomer?: (customerId: string) => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  onOpenNewCustomer,
  onOpenNewOrderForCustomer,
}) => {
  const {
    customers,
    workOrders,
    searchQuery,
    formatCurrency,
    settleCustomerBalance,
    deleteCustomer,
    settings,
  } = useApp();

  const [profileCustomer, setProfileCustomer] = useState<Customer | null>(null);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [sortBy, setSortBy] = useState<'balance_desc' | 'name_asc' | 'spent_desc' | 'orders_desc'>('balance_desc');

  const [settleModalCust, setSettleModalCust] = useState<Customer | null>(null);
  const [settleAmount, setSettleAmount] = useState<number>(0);

  // High performance pagination states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(24);

  // Reset to first page when search query or sorting changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, sortBy]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const result = customers.filter((c) => {
      return (
        q === '' ||
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        (c.company && c.company.toLowerCase().includes(q))
      );
    });

    result.sort((a, b) => {
      if (sortBy === 'balance_desc') return b.currentBalance - a.currentBalance;
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name, 'ar');
      if (sortBy === 'spent_desc') return b.totalSpent - a.totalSpent;
      if (sortBy === 'orders_desc') return b.totalOrders - a.totalOrders;
      return 0;
    });

    return result;
  }, [customers, searchQuery, sortBy]);

  const totalPages = Math.ceil(filteredCustomers.length / pageSize) || 1;
  const paginatedCustomers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCustomers.slice(start, start + pageSize);
  }, [filteredCustomers, currentPage, pageSize]);

  const totalReceivables = useMemo(() => {
    return customers.reduce((sum, c) => sum + c.currentBalance, 0);
  }, [customers]);

  const handleOpenSettle = (c: Customer, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSettleModalCust(c);
    setSettleAmount(c.currentBalance);
  };

  const handleConfirmSettle = async () => {
    if (!settleModalCust || settleAmount <= 0) return;
    await settleCustomerBalance(settleModalCust.id, settleAmount);
    confetti({ particleCount: 50, spread: 60 });
    if (profileCustomer && profileCustomer.id === settleModalCust.id) {
      setProfileCustomer({
        ...profileCustomer,
        currentBalance: Math.max(0, profileCustomer.currentBalance - settleAmount),
      });
    }
    setSettleModalCust(null);
  };

  // Pre-indexed map for customer stats to prevent heavy O(N*M) recalculation
  const customerStatsMap = useMemo(() => {
    const map = new Map<string, {
      orders: WorkOrder[];
      totalPrints: number;
      totalCopies: number;
      modelsCount: number;
      modelsMap: Record<string, { lastSerialEnd: number; count: number }>;
      globalMaxSerial: number | null;
    }>();

    // Group orders by customerId
    const ordersByCust = new Map<string, WorkOrder[]>();
    for (const order of workOrders) {
      const list = ordersByCust.get(order.customerId) || [];
      list.push(order);
      ordersByCust.set(order.customerId, list);
    }

    for (const cust of customers) {
      const orders = ordersByCust.get(cust.id) || [];
      const totalPrints = orders.reduce((sum, o) => sum + (o.quantity || 0), 0);
      const totalCopies = orders.reduce((sum, o) => sum + (o.copiesCount || 1), 0);

      const modelsMap: Record<string, { lastSerialEnd: number; count: number }> = {};
      let globalMaxSerial = 0;

      orders.forEach((o) => {
        const modelKey = o.modelName || o.size || 'نموذج مطبوع';
        if (!modelsMap[modelKey]) {
          modelsMap[modelKey] = { lastSerialEnd: 0, count: 0 };
        }
        modelsMap[modelKey].count += 1;
        if (o.serialEnd && o.serialEnd > modelsMap[modelKey].lastSerialEnd) {
          modelsMap[modelKey].lastSerialEnd = o.serialEnd;
        }
        if (o.serialEnd && o.serialEnd > globalMaxSerial) {
          globalMaxSerial = o.serialEnd;
        }
      });

      map.set(cust.id, {
        orders,
        totalPrints,
        totalCopies,
        modelsCount: Object.keys(modelsMap).length,
        modelsMap,
        globalMaxSerial: globalMaxSerial > 0 ? globalMaxSerial : null,
      });
    }

    return map;
  }, [customers, workOrders]);

  const getCustomerPrintStats = (customerId: string) => {
    return (
      customerStatsMap.get(customerId) || {
        orders: [],
        totalPrints: 0,
        totalCopies: 0,
        modelsCount: 0,
        modelsMap: {},
        globalMaxSerial: null,
      }
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl liquid-glass-hero border-blue-500/30">
        <div className="relative z-10">
          <div className="flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">
              دليل العملاء والمدينون (الحسابات والتسلسل)
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-md bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/30 font-bold font-mono">
              {filteredCustomers.length} عملاء
            </span>
          </div>
          <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 mt-1">
            سجل حسابات العملاء، تتبع النماذج المطبوعة (A4 & A5)، سجل الأرقام التسلسلية من البداية حتى النهاية، وإدارة ديون المدينين
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto relative z-10">
          <div className="px-3.5 py-2 rounded-xl liquid-glass-inset border-amber-500/30 text-xs">
            <span className="text-slate-600 dark:text-slate-400">إجمالي الديون المعلقة: </span>
            <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
              {formatCurrency(totalReceivables)}
            </span>
          </div>

          <button
            onClick={onOpenNewCustomer}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl liquid-btn-primary font-black text-xs md:text-sm cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>إضافة عميل جديد</span>
          </button>
        </div>
      </div>

      <div className="p-3.5 rounded-2xl liquid-glass-card flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 relative z-10">
          <span className="text-slate-600 dark:text-slate-400 font-semibold">عرض:</span>
          <span className="text-cyan-700 dark:text-cyan-400 font-bold font-mono">{filteredCustomers.length} عميل</span>
        </div>

        <div className="flex items-center gap-2 relative z-10">
          <ArrowUpDown className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
          <span className="text-slate-600 dark:text-slate-400 font-semibold">ترتيب العملاء:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="liquid-glass-input rounded-lg px-2.5 py-1 text-xs cursor-pointer"
          >
            <option value="balance_desc">أعلى ديون معلقة أولاً</option>
            <option value="name_asc">الاسم (أبجدياً أ-ي)</option>
            <option value="spent_desc">أعلى إجمالي مشتريات</option>
            <option value="orders_desc">أكثر عدد طلبات</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {paginatedCustomers.length === 0 ? (
          <div className="col-span-full py-16 text-center text-slate-600 dark:text-slate-400 liquid-glass-card rounded-2xl">
            <Users className="w-10 h-10 text-slate-500 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-300">لا يوجد زبائن أو عملاء مسجلين حالياً</p>
            <p className="text-xs text-slate-600 dark:text-slate-500 mt-1 max-w-sm mx-auto">
              يمكنك إضافة زبون جديد يدوياً أو استيراد ملف JSON من برنامجك السابق.
            </p>
            <button
              onClick={onOpenNewCustomer}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl liquid-btn-primary font-bold text-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة عميل جديد الآن</span>
            </button>
          </div>
        ) : (
          paginatedCustomers.map((cust) => {
            const hasDebt = cust.currentBalance > 0;
            const stats = getCustomerPrintStats(cust.id);

            return (
              <div
                key={cust.id}
                onClick={() => setProfileCustomer(cust)}
                className="p-5 rounded-2xl liquid-glass-card hover:border-blue-500/45 transition-all flex flex-col justify-between cursor-pointer group"
              >
              <div className="relative z-10">
                <div className="flex items-start justify-between pb-3 border-b border-slate-300/60 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-700 dark:text-blue-400 border border-blue-500/30 flex items-center justify-center font-bold text-base group-hover:scale-105 transition-transform">
                      {cust.name.slice(0, 1)}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm leading-tight group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors">
                        {cust.name}
                      </h3>
                      {cust.company && (
                        <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                          <Building className="w-3 h-3 text-slate-500" />
                          <span>{cust.company}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <span className="text-[11px] px-2 py-0.5 rounded liquid-glass-inset text-slate-700 dark:text-slate-300 font-mono font-bold">
                    {stats.orders.length || cust.totalOrders} طلب
                  </span>
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                    <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                      <Phone className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                      <span>الهاتف:</span>
                    </span>
                    <span className="font-mono text-cyan-700 dark:text-cyan-300 font-bold" dir="ltr">
                      {cust.phone}
                    </span>
                  </div>

                  {stats.globalMaxSerial && (
                    <div className="p-2 rounded-lg liquid-glass-inset bg-blue-950/25 border-blue-500/25 flex items-center justify-between text-[11px]">
                      <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1">
                        <Hash className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                        <span>آخر رقم تسلسلي:</span>
                      </span>
                      <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300">
                        انتهى عند #{stats.globalMaxSerial.toLocaleString('en-US')}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 text-[11px]">
                    <span className="flex items-center gap-1">
                      <Layers className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                      <span>النماذج المسجلة (A4, A5...):</span>
                    </span>
                    <span className="font-semibold text-purple-700 dark:text-purple-300">
                      {stats.modelsCount > 0 ? `${stats.modelsCount} نماذج` : '1 نموذج'}
                    </span>
                  </div>
                </div>

                <div className="mt-4 p-3 rounded-xl liquid-glass-inset grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-600 dark:text-slate-400 text-[11px]">إجمالي المشتريات:</span>
                    <div className="font-mono font-bold text-slate-900 dark:text-slate-200 mt-0.5 truncate">
                      {formatCurrency(cust.totalSpent)}
                    </div>
                  </div>

                  <div>
                    <span className="text-slate-600 dark:text-slate-400 text-[11px]">الرصيد / الدين المتبقي:</span>
                    <div className="font-mono font-bold mt-0.5 truncate">
                      {hasDebt ? (
                        <span className="text-amber-700 dark:text-amber-400">{formatCurrency(cust.currentBalance)}</span>
                      ) : (
                        <span className="text-emerald-700 dark:text-emerald-400">خالص (0)</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-300/60 dark:border-slate-800 flex items-center justify-between gap-2 relative z-10">
                <button
                  type="button"
                  onClick={() => setProfileCustomer(cust)}
                  className="px-3 py-1.5 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 text-blue-700 dark:text-blue-300 border border-blue-500/30 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>ملف وسجل المطبوعات</span>
                </button>

                <div className="flex items-center gap-1.5">
                  {hasDebt ? (
                    <button
                      type="button"
                      onClick={(e) => handleOpenSettle(cust, e)}
                      className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-700 dark:text-amber-300 border border-amber-500/40 text-xs font-bold transition-all cursor-pointer"
                    >
                      سداد دفعة
                    </button>
                  ) : (
                    <a
                      href={`https://wa.me/${cust.phone.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      واتساب
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCustomerToDelete(cust);
                    }}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    title="حذف العميل"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={filteredCustomers.length}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[12, 24, 48, 96, 192]}
        itemLabel="عميل"
      />

      {profileCustomer && (() => {
        const stats = getCustomerPrintStats(profileCustomer.id);
        const hasDebt = profileCustomer.currentBalance > 0;

        return (
          <div className="fixed inset-0 z-50 liquid-glass-scrim flex items-center justify-center p-3 md:p-4 overflow-y-auto">
            <div className="liquid-glass-modal rounded-3xl w-full max-w-4xl p-5 md:p-6 space-y-5 animate-in zoom-in-95 my-6 text-xs max-h-[92vh] overflow-y-auto">
              <div className="flex items-start justify-between pb-4 border-b border-slate-300/60 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-500 text-white flex items-center justify-center font-black text-xl shadow-lg">
                    {profileCustomer.name.slice(0, 1)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg md:text-xl font-black text-slate-900 dark:text-white">
                        {profileCustomer.name}
                      </h2>
                      {profileCustomer.company && (
                        <span className="text-xs px-2 py-0.5 rounded liquid-glass-inset text-slate-700 dark:text-slate-300">
                          {profileCustomer.company}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 mt-1 text-slate-600 dark:text-slate-400 text-xs">
                      <span className="flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                        <span dir="ltr" className="font-mono text-cyan-700 dark:text-cyan-300 font-bold">
                          {profileCustomer.phone}
                        </span>
                      </span>
                      {profileCustomer.address && (
                        <span>· العنوان: {profileCustomer.address}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {onOpenNewOrderForCustomer && (
                    <button
                      onClick={() => {
                        onOpenNewOrderForCustomer(profileCustomer.id);
                        setProfileCustomer(null);
                      }}
                      className="px-3 py-1.5 rounded-xl liquid-btn-primary font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[3]" />
                      <span>أمر عمل جديد للعميل</span>
                    </button>
                  )}
                  <button
                    onClick={() => setProfileCustomer(null)}
                    className="text-slate-500 hover:text-slate-900 dark:hover:text-white p-1.5 rounded-lg cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 rounded-xl liquid-glass-inset">
                  <div className="text-[11px] text-slate-600 dark:text-slate-400">إجمالي المطبوعات المنفذة</div>
                  <div className="font-mono font-black text-lg text-slate-900 dark:text-white mt-1">
                    {stats.totalPrints.toLocaleString('en-US')} <span className="text-xs font-normal text-slate-500">قطعة</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl liquid-glass-inset">
                  <div className="text-[11px] text-slate-600 dark:text-slate-400">عدد النماذج المختلفة (A4 & A5)</div>
                  <div className="font-mono font-black text-lg text-purple-700 dark:text-purple-300 mt-1">
                    {stats.modelsCount || 1} <span className="text-xs font-normal text-slate-500">نماذج</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl liquid-glass-inset">
                  <div className="text-[11px] text-slate-600 dark:text-slate-400">إجمالي التعاملات المالية</div>
                  <div className="font-mono font-black text-lg text-emerald-700 dark:text-emerald-400 mt-1">
                    {formatCurrency(profileCustomer.totalSpent)}
                  </div>
                </div>

                <div className="p-3 rounded-xl liquid-glass-inset border-amber-500/35">
                  <div className="text-[11px] text-slate-600 dark:text-slate-400">الديون المستحقة الحالية</div>
                  <div className="font-mono font-black text-lg text-amber-700 dark:text-amber-400 mt-1">
                    {hasDebt ? formatCurrency(profileCustomer.currentBalance) : '0 د.ع (خالص)'}
                  </div>
                  {hasDebt && (
                    <button
                      onClick={() => handleOpenSettle(profileCustomer)}
                      className="mt-1 text-[10px] text-amber-700 dark:text-amber-300 hover:underline font-bold cursor-pointer"
                    >
                      تسديد دفعة سريعة
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-sm">
                    <Layers className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                    <span>سجل نماذج الطباعة والتسلسل الرقمي (من أين بدأ وأين انتهى)</span>
                  </div>
                  <span className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
                    {stats.orders.length} أوامر عمل سابقة وحالية
                  </span>
                </div>

                {stats.orders.length === 0 ? (
                  <div className="p-8 text-center text-slate-600 dark:text-slate-400 liquid-glass-inset rounded-xl">
                    لا توجد أوامر عمل مسجلة لهذا العميل حتى الآن.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {stats.orders.map((order) => {
                      const orderTotal = order.totalAmount ?? order.price;
                      const orderDeposit = order.deposit ?? 0;
                      const orderRemaining = order.remainingAmount ?? Math.max(0, orderTotal - orderDeposit);

                      return (
                        <div
                          key={order.id}
                          className="p-4 rounded-xl liquid-glass-inset space-y-3 transition-colors"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-300/60 dark:border-slate-800/80">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-cyan-700 dark:text-cyan-400 text-xs">
                                  {order.orderNumber}
                                </span>
                                <span className="font-bold text-slate-900 dark:text-white text-sm">
                                  {order.modelName || order.title}
                                </span>
                                <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30">
                                  المقاس: {order.size}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                                نوع الطبع: <strong className="text-slate-900 dark:text-slate-200">{order.printType || 'أوفست'}</strong> · الخامة: {order.paperType} ({order.paperWeight})
                              </div>
                            </div>

                            <div className="flex items-center gap-2 self-start sm:self-auto">
                              <span
                                className={`text-[11px] px-2.5 py-1 rounded-lg font-bold border ${
                                  order.status === 'delivered'
                                    ? 'liquid-glass-inset text-slate-600 dark:text-slate-400'
                                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                                }`}
                              >
                                {order.status === 'delivered' ? 'تم التسليم' : 'قيد المعالجة'}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                            <div className="p-2.5 rounded-lg liquid-glass-inset flex items-center justify-between">
                              <span className="text-slate-600 dark:text-slate-400">كمية المطبوع & النسخ:</span>
                              <span className="font-mono font-bold text-slate-900 dark:text-white">
                                {order.quantity.toLocaleString('en-US')} قطعة ({order.copiesCount || 1} نسخ)
                              </span>
                            </div>

                            <div className="p-2.5 rounded-lg liquid-glass-inset bg-cyan-950/25 border-cyan-500/30 flex items-center justify-between">
                              <span className="text-cyan-700 dark:text-cyan-300 font-semibold flex items-center gap-1">
                                <Hash className="w-3.5 h-3.5" />
                                <span>النطاق التسلسلي:</span>
                              </span>
                              <span className="font-mono font-black text-cyan-700 dark:text-cyan-300 text-sm">
                                {order.serialStart !== undefined && order.serialEnd !== undefined ? (
                                  <span>من #{order.serialStart.toLocaleString('en-US')} إلى #{order.serialEnd.toLocaleString('en-US')}</span>
                                ) : (
                                  <span className="text-slate-500 font-normal">غير محدد</span>
                                )}
                              </span>
                            </div>

                            <div className="p-2.5 rounded-lg liquid-glass-inset flex items-center justify-between">
                              <span className="text-slate-600 dark:text-slate-400">المبلغ / المتبقي:</span>
                              <div className="font-mono text-left">
                                <span className="font-bold text-emerald-700 dark:text-emerald-400">{formatCurrency(orderTotal)}</span>
                                {orderRemaining > 0 && (
                                  <span className="text-[10px] text-amber-700 dark:text-amber-400 block font-bold">
                                    دين متبقي: {formatCurrency(orderRemaining)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {order.serialEnd !== undefined && (
                            <div className="p-2.5 rounded-lg liquid-glass-inset flex items-center justify-between text-[11px] text-slate-700 dark:text-slate-300">
                              <span className="flex items-center gap-1.5 text-cyan-700 dark:text-cyan-300">
                                <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                                <span>
                                  الترقيم التسلسلي لهذا النموذج انتهى عند: <strong className="font-mono text-cyan-700 dark:text-cyan-400">#{order.serialEnd.toLocaleString('en-US')}</strong>
                                </span>
                              </span>
                              <span className="text-slate-600 dark:text-slate-400">
                                البدء في الدفعة القادمة من: <strong className="font-mono text-emerald-700 dark:text-emerald-300">#{(order.serialEnd + 1).toLocaleString('en-US')}</strong>
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-300/60 dark:border-slate-800 flex justify-end">
                <button
                  onClick={() => setProfileCustomer(null)}
                  className="px-5 py-2 rounded-xl liquid-btn-glass font-bold text-xs cursor-pointer"
                >
                  إغلاق الملف
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Settle Debt Modal */}
      {settleModalCust && (
        <div className="fixed inset-0 z-50 liquid-glass-scrim flex items-center justify-center p-4">
          <div className="liquid-glass-modal rounded-3xl w-full max-w-md p-6 space-y-4 animate-in zoom-in-95 text-xs">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <span>تسجيل سداد دفعة للعميل المدين</span>
            </h3>

            <p className="text-slate-700 dark:text-slate-300">
              العميل: <b className="text-slate-900 dark:text-white">{settleModalCust.name}</b>
              <br />
              إجمالي الدين المعلق: <b className="text-amber-700 dark:text-amber-400 font-mono">{formatCurrency(settleModalCust.currentBalance)}</b>
            </p>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                المبلغ المسدد حالياً ({settings.currency})
              </label>
              <input
                type="number"
                max={settleModalCust.currentBalance}
                value={settleAmount}
                onChange={(e) => setSettleAmount(Number(e.target.value))}
                className="w-full liquid-glass-input rounded-xl px-3 py-2 font-mono font-bold text-base"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-300/60 dark:border-slate-800">
              <button
                onClick={() => setSettleModalCust(null)}
                className="px-4 py-2 rounded-xl liquid-btn-glass cursor-pointer"
              >
                إلغاء
              </button>
              <button
                onClick={handleConfirmSettle}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold shadow-md transition-all cursor-pointer"
              >
                تأكيد وقيد السداد
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Customer Modal */}
      <ConfirmDeleteModal
        isOpen={!!customerToDelete}
        onClose={() => setCustomerToDelete(null)}
        onConfirm={async () => {
          if (customerToDelete) {
            await deleteCustomer(customerToDelete.id);
            setCustomerToDelete(null);
          }
        }}
        title="تأكيد حذف العميل"
        itemTypeLabel="العميل"
        itemName={customerToDelete ? customerToDelete.name : ''}
        details={customerToDelete ? `رقم الهاتف: ${customerToDelete.phone} | الرصيد المتبقي: ${formatCurrency(customerToDelete.currentBalance)}` : ''}
      />
    </div>
  );
};
