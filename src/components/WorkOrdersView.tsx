import React, { useState, useMemo, useEffect } from 'react';
import {
  Briefcase,
  Plus,
  Search,
  Filter,
  Calendar,
  Layers,
  Printer,
  CheckCircle2,
  AlertCircle,
  Hash,
  Copy,
  Clock,
  Phone,
  UserCheck,
  CreditCard,
  X,
  Sparkles,
  Trash2,
  ArrowUpDown,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext';
import { JobPriority, JobStatus, WorkOrder } from '../types';
import { ConfirmDeleteModal } from './Modals/ConfirmDeleteModal';
import { Pagination } from './Pagination';

const STATUS_CONFIG: Record<JobStatus, { label: string; bg: string; text: string; border: string }> = {
  pending: { label: 'بانتظار الاعتماد', bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20' },
  design: { label: 'جاري التصميم', bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/20' },
  plates: { label: 'تجهيز الزنكات', bg: 'bg-indigo-500/10', text: 'text-indigo-400', border: 'border-indigo-500/20' },
  printing: { label: 'قيد الطباعة', bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/20' },
  finishing: { label: 'تشطيب وتجليد', bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/20' },
  ready: { label: 'جاهز للتسليم', bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20' },
  delivered: { label: 'تم التسليم', bg: 'bg-slate-800', text: 'text-slate-400', border: 'border-slate-700' },
};

const PRIORITY_CONFIG: Record<JobPriority, { label: string; color: string }> = {
  urgent: { label: 'عاجل فوري', color: 'text-rose-400 bg-rose-500/10 border-rose-500/30' },
  high: { label: 'أولوية عالية', color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
  normal: { label: 'عادي', color: 'text-slate-400 bg-slate-800 border-slate-700' },
};

interface WorkOrdersViewProps {
  onOpenNewOrder: () => void;
  onPrintJobTicket: (order: WorkOrder) => void;
}

export const WorkOrdersView: React.FC<WorkOrdersViewProps> = ({
  onOpenNewOrder,
  onPrintJobTicket,
}) => {
  const {
    workOrders,
    searchQuery,
    formatCurrency,
    updateJobStatus,
    deliverWorkOrder,
    deleteWorkOrder,
    settings,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc' | 'priority'>('date_desc');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [orderToDelete, setOrderToDelete] = useState<WorkOrder | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(18);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, priorityFilter, sortBy, viewMode]);

  // Delivery Modal State
  const [deliveryModalOrder, setDeliveryModalOrder] = useState<WorkOrder | null>(null);
  const [deliveryPaidInput, setDeliveryPaidInput] = useState<number>(0);
  const [deliveryPaymentMethod, setDeliveryPaymentMethod] = useState<'cash' | 'card' | 'zain_cash' | 'transfer'>('cash');
  const [deliveryNotes, setDeliveryNotes] = useState('');

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const result = workOrders.filter((order) => {
      const matchSearch =
        q === '' ||
        order.orderNumber.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.title.toLowerCase().includes(q) ||
        (order.modelName && order.modelName.toLowerCase().includes(q)) ||
        (order.customerPhone && order.customerPhone.includes(q));

      const matchStatus = statusFilter === 'all' || order.status === statusFilter;
      const matchPriority = priorityFilter === 'all' || order.priority === priorityFilter;

      return matchSearch && matchStatus && matchPriority;
    });

    result.sort((a, b) => {
      if (sortBy === 'date_desc') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (sortBy === 'date_asc') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (sortBy === 'amount_desc') return (b.totalAmount ?? b.price) - (a.totalAmount ?? a.price);
      if (sortBy === 'priority') {
        const pOrder: Record<JobPriority, number> = { urgent: 3, high: 2, normal: 1 };
        return pOrder[b.priority] - pOrder[a.priority];
      }
      return 0;
    });

    return result;
  }, [workOrders, searchQuery, statusFilter, priorityFilter, sortBy]);

  const totalPages = Math.ceil(filteredOrders.length / pageSize) || 1;
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [filteredOrders, currentPage, pageSize]);

  const openDeliveryModal = (order: WorkOrder) => {
    const total = order.totalAmount ?? order.price;
    const initialDeposit = order.deposit ?? 0;
    const currentRemaining = Math.max(0, total - initialDeposit - (order.deliveryPaidAmount ?? 0));

    setDeliveryModalOrder(order);
    setDeliveryPaidInput(currentRemaining);
    setDeliveryPaymentMethod('cash');
    setDeliveryNotes('');
  };

  const handleStatusChange = async (order: WorkOrder, newStatus: JobStatus) => {
    if (newStatus === 'delivered') {
      openDeliveryModal(order);
    } else {
      await updateJobStatus(order.id, newStatus);
      if (newStatus === 'ready') {
        confetti({ particleCount: 40, spread: 50 });
      }
    }
  };

  const handleConfirmDelivery = async () => {
    if (!deliveryModalOrder) return;
    const paidNow = Math.max(0, deliveryPaidInput);

    await deliverWorkOrder(
      deliveryModalOrder.id,
      paidNow,
      deliveryPaymentMethod,
      deliveryNotes
    );

    confetti({ particleCount: 80, spread: 70 });
    setDeliveryModalOrder(null);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl liquid-glass-hero border-blue-500/30">
        <div className="relative z-10">
          <div className="flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">
              طلبات العمل ومتابعة خطوط الإنتاج
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-md bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/30 font-bold font-mono">
              {filteredOrders.length} طلب
            </span>
          </div>
          <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 mt-1">
            متابعة أوامر الطباعة، النماذج المتعددة (A4 & A5)، الأرقام التسلسلية، احتساب العربون والمتبقي، وتسجيل التحصيل المالي عند التسليم
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto relative z-10">
          <div className="flex items-center liquid-glass-pill p-1 rounded-xl text-xs">
            <button
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                viewMode === 'cards' ? 'liquid-glass-tab-active' : 'liquid-glass-tab text-slate-600 dark:text-slate-400'
              }`}
            >
              بطاقات إنتاج
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                viewMode === 'table' ? 'liquid-glass-tab-active' : 'liquid-glass-tab text-slate-600 dark:text-slate-400'
              }`}
            >
              جدول مفصل
            </button>
          </div>

          <button
            onClick={onOpenNewOrder}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl liquid-btn-primary font-black text-xs md:text-sm cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>أمر عمل جديد</span>
          </button>
        </div>
      </div>

      <div className="p-4 rounded-2xl liquid-glass-card flex flex-wrap items-center gap-3 text-xs">
        <span className="text-slate-600 dark:text-slate-400 font-semibold flex items-center gap-1 relative z-10">
          <Filter className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
          <span>تصفية الحالات:</span>
        </span>

        <div className="flex flex-wrap items-center gap-1.5 relative z-10">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
              statusFilter === 'all'
                ? 'liquid-glass-tab-active font-bold'
                : 'text-slate-700 dark:text-slate-300 liquid-glass-tab'
            }`}
          >
            الكل
          </button>
          {Object.entries(STATUS_CONFIG).map(([key, config]) => (
            <button
              key={key}
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                statusFilter === key
                  ? `${config.bg} ${config.text} border ${config.border} font-bold`
                  : 'text-slate-700 dark:text-slate-300 liquid-glass-tab'
              }`}
            >
              {config.label}
            </button>
          ))}
        </div>

        <div className="mr-auto flex flex-wrap items-center gap-3 relative z-10">
          <div className="flex items-center gap-2">
            <span className="text-slate-600 dark:text-slate-400">الأولوية:</span>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="liquid-glass-input rounded-lg px-2.5 py-1 cursor-pointer"
            >
              <option value="all">جميع الأولويات</option>
              <option value="urgent">عاجل فوري</option>
              <option value="high">أولوية عالية</option>
              <option value="normal">عادي</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span className="text-slate-600 dark:text-slate-400">الترتيب:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="liquid-glass-input rounded-lg px-2.5 py-1 cursor-pointer"
            >
              <option value="date_desc">الأحدث إنشاءً أولاً</option>
              <option value="date_asc">الأقدم إنشاءً أولاً</option>
              <option value="amount_desc">المبلغ الكلي (الأعلى)</option>
              <option value="priority">حسب درجة الأولوية</option>
            </select>
          </div>
        </div>
      </div>

      {viewMode === 'cards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {paginatedOrders.length === 0 ? (
            <div className="col-span-full py-16 text-center text-slate-600 dark:text-slate-400 liquid-glass-card rounded-2xl">
              لا توجد طلبات عمل مطابقة للتصفية المحددة.
            </div>
          ) : (
            paginatedOrders.map((order) => {
              const statusMeta = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
              const priorityMeta = PRIORITY_CONFIG[order.priority] || PRIORITY_CONFIG.normal;
              const orderTotal = order.totalAmount ?? order.price;
              const orderDeposit = order.deposit ?? 0;
              const orderRemaining = order.remainingAmount ?? Math.max(0, orderTotal - orderDeposit);

              return (
                <div
                  key={order.id}
                  className="p-5 rounded-2xl liquid-glass-card hover:border-cyan-500/45 transition-all flex flex-col justify-between group"
                >
                  <div className="relative z-10">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-300/60 dark:border-slate-800 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-cyan-700 dark:text-cyan-400 text-sm">
                          {order.orderNumber}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${priorityMeta.color}`}
                        >
                          {priorityMeta.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => onPrintJobTicket(order)}
                          className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-1 rounded-md hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          title="طباعة بطاقة تشغيل (Job Ticket)"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setOrderToDelete(order)}
                          className="text-slate-500 hover:text-rose-500 p-1 rounded-md hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title="حذف أمر العمل"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-700 dark:text-slate-300 font-bold">{order.customerName}</span>
                        {order.customerPhone && (
                          <span dir="ltr" className="font-mono text-[11px] text-cyan-700 dark:text-cyan-400">
                            {order.customerPhone}
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1 leading-snug">
                        {order.title}
                      </h3>
                      {order.modelName && (
                        <div className="mt-1 flex items-center gap-1.5">
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30 font-semibold">
                            النموذج: {order.modelName}
                          </span>
                          {order.printType && (
                            <span className="text-[10px] px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30">
                              {order.printType}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-3 p-3 rounded-xl liquid-glass-inset space-y-2 text-xs">
                      <div className="flex justify-between items-center text-slate-700 dark:text-slate-300">
                        <span className="text-slate-600 dark:text-slate-400">الكمية والمقاس:</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {order.quantity.toLocaleString('en-US')} قطعة · {order.size}
                        </span>
                      </div>

                      <div className="flex justify-between items-center text-slate-700 dark:text-slate-300">
                        <span className="text-slate-600 dark:text-slate-400">عدد النسخ / الأجزاء:</span>
                        <span className="font-semibold text-slate-900 dark:text-slate-200">
                          {order.copiesCount ? `${order.copiesCount} نسخ` : 'نسخة واحدة'}
                        </span>
                      </div>

                      {(order.serialStart !== undefined || order.serialEnd !== undefined) && (
                        <div className="pt-1.5 border-t border-slate-300/60 dark:border-slate-800 flex items-center justify-between text-xs">
                          <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1">
                            <Hash className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                            <span>النطاق التسلسلي:</span>
                          </span>
                          <span className="font-mono font-black text-cyan-700 dark:text-cyan-300 bg-cyan-500/15 px-2 py-0.5 rounded border border-cyan-500/30">
                            من #{order.serialStart?.toLocaleString('en-US') ?? 1} إلى #{order.serialEnd?.toLocaleString('en-US') ?? order.quantity}
                          </span>
                        </div>
                      )}

                      <div className="flex justify-between text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-300/50 dark:border-slate-800/60 text-[11px]">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                          <span>موعد التسليم:</span>
                        </span>
                        <span className="font-mono font-bold text-slate-900 dark:text-slate-200">{order.deliveryDate}</span>
                      </div>
                    </div>

                    <div className="mt-3 p-2.5 rounded-xl liquid-glass-inset border-emerald-500/25 grid grid-cols-3 gap-2 text-center text-xs">
                      <div>
                        <div className="text-[10px] text-slate-600 dark:text-slate-400">المبلغ الكلي</div>
                        <div className="font-mono font-bold text-slate-900 dark:text-slate-200 mt-0.5 truncate">
                          {formatCurrency(orderTotal)}
                        </div>
                      </div>

                      <div>
                        <div className="text-[10px] text-slate-600 dark:text-slate-400">العربون</div>
                        <div className="font-mono font-bold text-cyan-700 dark:text-cyan-300 mt-0.5 truncate">
                          {orderDeposit > 0 ? formatCurrency(orderDeposit) : 'بدون عربون'}
                        </div>
                      </div>

                      <div>
                        <div className="text-[10px] text-slate-600 dark:text-slate-400">المتبقي المطلوب</div>
                        <div className="font-mono font-bold mt-0.5 truncate">
                          {orderRemaining > 0 ? (
                            <span className="text-amber-700 dark:text-amber-400">{formatCurrency(orderRemaining)}</span>
                          ) : (
                            <span className="text-emerald-700 dark:text-emerald-400">خالص (0)</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600 dark:text-slate-400">نسبة الإنجاز:</span>
                        <span className="font-mono text-cyan-700 dark:text-cyan-400 font-bold">{order.progress}%</span>
                      </div>
                      <div className="w-full bg-slate-200/80 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full rounded-full transition-all"
                          style={{ width: `${order.progress}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-300/60 dark:border-slate-800 space-y-2 relative z-10">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs px-2.5 py-1 rounded-lg font-bold border ${statusMeta.bg} ${statusMeta.text} ${statusMeta.border}`}
                      >
                        {statusMeta.label}
                      </span>

                      <select
                        value={order.status}
                        onChange={(e) => handleStatusChange(order, e.target.value as JobStatus)}
                        className="liquid-glass-input text-xs rounded-xl px-2.5 py-1.5 cursor-pointer"
                      >
                        <option value="pending">بانتظار الاعتماد</option>
                        <option value="design">جاري التصميم</option>
                        <option value="plates">تجهيز الزنكات</option>
                        <option value="printing">قيد الطباعة</option>
                        <option value="finishing">تشطيب وتجليد</option>
                        <option value="ready">جاهز للتسليم</option>
                        <option value="delivered">تم التسليم</option>
                      </select>
                    </div>

                    {order.status !== 'delivered' ? (
                      <button
                        onClick={() => openDeliveryModal(order)}
                        className="w-full py-2 rounded-xl bg-gradient-to-r from-emerald-500/20 to-teal-500/20 hover:from-emerald-500/30 hover:to-teal-500/30 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-sm cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>تسليم الطلب وتحصيل المبلغ</span>
                      </button>
                    ) : (
                      <div className="p-2 rounded-xl liquid-glass-inset text-[11px] text-slate-600 dark:text-slate-400 flex items-center justify-between">
                        <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>تم التسليم بنجاح</span>
                        </span>
                        {orderRemaining > 0 ? (
                          <span className="text-amber-700 dark:text-amber-400 font-mono">دين محول: {formatCurrency(orderRemaining)}</span>
                        ) : (
                          <span className="text-emerald-700 dark:text-emerald-400 font-mono">سداد كامل</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {viewMode === 'table' && (
        <div className="p-5 rounded-2xl liquid-glass-card overflow-x-auto">
          <table className="w-full text-right text-xs liquid-glass-table relative z-10">
            <thead>
              <tr className="border-b border-slate-300/60 dark:border-slate-800 text-slate-700 dark:text-slate-400">
                <th className="py-3 px-2 font-semibold">رقم الطلب</th>
                <th className="py-3 px-2 font-semibold">العميل ورقم الهاتف</th>
                <th className="py-3 px-2 font-semibold">النموذج والمواصفات</th>
                <th className="py-3 px-2 font-semibold">الكمية والنسخ</th>
                <th className="py-3 px-2 font-semibold">الترقيم التسلسلي</th>
                <th className="py-3 px-2 font-semibold">المبلغ / العربون / المتبقي</th>
                <th className="py-3 px-2 font-semibold">الحالة</th>
                <th className="py-3 px-2 font-semibold text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300/40 dark:divide-slate-800/60">
              {paginatedOrders.map((order) => {
                const statusMeta = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
                const orderTotal = order.totalAmount ?? order.price;
                const orderDeposit = order.deposit ?? 0;
                const orderRemaining = order.remainingAmount ?? Math.max(0, orderTotal - orderDeposit);

                return (
                  <tr key={order.id} className="transition-colors">
                    <td className="py-3 px-2 font-mono font-bold text-cyan-700 dark:text-cyan-400">
                      {order.orderNumber}
                    </td>
                    <td className="py-3 px-2">
                      <div className="font-bold text-slate-900 dark:text-slate-200">{order.customerName}</div>
                      {order.customerPhone && (
                        <div dir="ltr" className="text-[11px] font-mono text-cyan-700 dark:text-cyan-400">
                          {order.customerPhone}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-2">
                      <div className="text-slate-900 dark:text-slate-200 font-medium">{order.modelName || order.title}</div>
                      <div className="text-slate-600 dark:text-slate-400 text-[11px]">{order.size} · {order.printType}</div>
                    </td>
                    <td className="py-3 px-2 font-mono">
                      <div className="text-slate-900 dark:text-slate-200 font-bold">{order.quantity.toLocaleString('en-US')}</div>
                      <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                        {order.copiesCount ? `${order.copiesCount} نسخ` : 'نسخة واحدة'}
                      </div>
                    </td>
                    <td className="py-3 px-2 font-mono text-cyan-700 dark:text-cyan-300">
                      {order.serialStart !== undefined && order.serialEnd !== undefined ? (
                        <span>#{order.serialStart} → #{order.serialEnd}</span>
                      ) : (
                        <span className="text-slate-500">-</span>
                      )}
                    </td>
                    <td className="py-3 px-2 font-mono">
                      <div className="text-emerald-700 dark:text-emerald-400 font-bold">{formatCurrency(orderTotal)}</div>
                      <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                        عربون: {orderDeposit > 0 ? formatCurrency(orderDeposit) : '0'} |{' '}
                        {orderRemaining > 0 ? (
                          <span className="text-amber-700 dark:text-amber-400 font-bold">متبقي: {formatCurrency(orderRemaining)}</span>
                        ) : (
                          <span className="text-emerald-700 dark:text-emerald-400">خالص</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-2">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-bold border ${statusMeta.bg} ${statusMeta.text} ${statusMeta.border}`}
                      >
                        {statusMeta.label}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {order.status !== 'delivered' && (
                          <button
                            onClick={() => openDeliveryModal(order)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 text-[11px] font-bold transition-all cursor-pointer"
                            title="تسليم وتحصيل المبلغ"
                          >
                            تسليم
                          </button>
                        )}
                        <button
                          onClick={() => onPrintJobTicket(order)}
                          className="p-1.5 rounded-lg liquid-btn-glass text-slate-700 dark:text-slate-300 text-[11px] cursor-pointer"
                          title="طباعة بطاقة تشغيل"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setOrderToDelete(order)}
                          className="px-2 py-1 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 text-[11px] transition-colors cursor-pointer"
                          title="حذف أمر العمل"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={filteredOrders.length}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[12, 18, 25, 50, 100, 200]}
        itemLabel="أمر عمل"
      />

      {deliveryModalOrder && (
        <div className="fixed inset-0 z-50 liquid-glass-scrim flex items-center justify-center p-4 overflow-y-auto">
          <div className="liquid-glass-modal rounded-3xl w-full max-w-lg p-6 space-y-4 animate-in zoom-in-95 my-8 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-300/60 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-bold">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">تسليم أمر العمل والتحصيل المالي</h3>
                  <p className="text-slate-600 dark:text-slate-400 text-[11px]">
                    رقم الطلب: <span className="font-mono text-cyan-700 dark:text-cyan-400 font-bold">{deliveryModalOrder.orderNumber}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDeliveryModalOrder(null)}
                className="text-slate-500 hover:text-slate-900 dark:hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl liquid-glass-inset space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400">العميل:</span>
                <span className="font-bold text-slate-900 dark:text-white text-sm">{deliveryModalOrder.customerName}</span>
              </div>
              {deliveryModalOrder.customerPhone && (
                <div className="flex justify-between items-center text-slate-700 dark:text-slate-300">
                  <span className="text-slate-600 dark:text-slate-400">رقم الهاتف:</span>
                  <span dir="ltr" className="font-mono text-cyan-700 dark:text-cyan-300">{deliveryModalOrder.customerPhone}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-slate-700 dark:text-slate-300">
                <span className="text-slate-600 dark:text-slate-400">النموذج والمقاس:</span>
                <span>{deliveryModalOrder.modelName || deliveryModalOrder.title} ({deliveryModalOrder.size})</span>
              </div>
              {deliveryModalOrder.serialStart !== undefined && deliveryModalOrder.serialEnd !== undefined && (
                <div className="flex justify-between items-center text-slate-700 dark:text-slate-300">
                  <span className="text-slate-600 dark:text-slate-400">الترقيم التسلسلي:</span>
                  <span className="font-mono font-bold text-cyan-700 dark:text-cyan-400">
                    من #{deliveryModalOrder.serialStart} إلى #{deliveryModalOrder.serialEnd}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 p-3 rounded-xl liquid-glass-inset border-emerald-500/30 text-center">
              <div>
                <span className="text-[10px] text-slate-600 dark:text-slate-400">المبلغ الكلي</span>
                <div className="font-mono font-bold text-slate-900 dark:text-slate-200 mt-0.5">
                  {formatCurrency(deliveryModalOrder.totalAmount ?? deliveryModalOrder.price)}
                </div>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 dark:text-slate-400">العربون السابق</span>
                <div className="font-mono font-bold text-cyan-700 dark:text-cyan-400 mt-0.5">
                  {formatCurrency(deliveryModalOrder.deposit ?? 0)}
                </div>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 dark:text-slate-400">المتبقي المطلوب</span>
                <div className="font-mono font-bold text-amber-700 dark:text-amber-400 mt-0.5">
                  {formatCurrency(
                    Math.max(
                      0,
                      (deliveryModalOrder.totalAmount ?? deliveryModalOrder.price) -
                        (deliveryModalOrder.deposit ?? 0)
                    )
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-slate-800 dark:text-slate-200 font-bold">
                  المبلغ المدفوع الآن عند التسليم ({settings.currency}) *
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const total = deliveryModalOrder.totalAmount ?? deliveryModalOrder.price;
                      const deposit = deliveryModalOrder.deposit ?? 0;
                      setDeliveryPaidInput(Math.max(0, total - deposit));
                    }}
                    className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-bold cursor-pointer"
                  >
                    دفع كامل المتبقي (خالص)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryPaidInput(0)}
                    className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-700 dark:text-rose-300 border border-rose-500/30 font-bold cursor-pointer"
                  >
                    بدون دفع (آجل 0 د.ع)
                  </button>
                </div>
              </div>

              <input
                type="number"
                min="0"
                value={deliveryPaidInput}
                onChange={(e) => setDeliveryPaidInput(Number(e.target.value) || 0)}
                className="w-full liquid-glass-input border-emerald-500/50 rounded-xl px-3 py-2.5 text-emerald-700 dark:text-emerald-300 font-mono font-black text-xl"
              />
            </div>

            {(() => {
              const total = deliveryModalOrder.totalAmount ?? deliveryModalOrder.price;
              const deposit = deliveryModalOrder.deposit ?? 0;
              const totalPaidSoFar = deposit + Math.max(0, deliveryPaidInput);
              const unpaidRemaining = Math.max(0, total - totalPaidSoFar);

              if (unpaidRemaining > 0) {
                return (
                  <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 space-y-1 text-amber-800 dark:text-amber-300 animate-in fade-in">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>سيبقى مبلغ غير مدفوع قدره: {formatCurrency(unpaidRemaining)}</span>
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      هذا المبلغ المتبقي سينتقل تلقائياً إلى حساب العميل <strong>({deliveryModalOrder.customerName})</strong> في قائمة <strong>العملاء والمدينون</strong> كدين معلق مستحق السداد.
                    </p>
                  </div>
                );
              } else {
                return (
                  <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>تم سداد كامل قيمة الطلب! لن يتبقى أي دين في ذمة العميل.</span>
                  </div>
                );
              }
            })()}

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1">طريقة استلام الدفعة</label>
                <select
                  value={deliveryPaymentMethod}
                  onChange={(e) => setDeliveryPaymentMethod(e.target.value as any)}
                  className="w-full liquid-glass-input rounded-xl px-2.5 py-1.5"
                >
                  <option value="cash">نقداً (كاش بالصندوق)</option>
                  <option value="zain_cash">زين كاش (محفظة)</option>
                  <option value="transfer">تحويل مصرفي</option>
                  <option value="card">بطاقة دفع إلكتروني</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1">ملاحظات التسليم والاستلام</label>
                <input
                  type="text"
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder="مثال: تم الاستلام باليد مع سند القبض"
                  className="w-full liquid-glass-input rounded-xl px-2.5 py-1.5"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-300/60 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setDeliveryModalOrder(null)}
                className="px-4 py-2 rounded-xl liquid-btn-glass cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmDelivery}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-black shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>تأكيد التسليم وقيد الحسابات</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={!!orderToDelete}
        onClose={() => setOrderToDelete(null)}
        onConfirm={async () => {
          if (orderToDelete) {
            await deleteWorkOrder(orderToDelete.id);
            setOrderToDelete(null);
          }
        }}
        title="تأكيد حذف أمر العمل"
        itemTypeLabel="أمر العمل"
        itemName={orderToDelete ? `${orderToDelete.orderNumber} - ${orderToDelete.title}` : ''}
        details={orderToDelete ? `العميل: ${orderToDelete.customerName} | القيمة: ${formatCurrency(orderToDelete.totalAmount ?? orderToDelete.price)}` : ''}
      />
    </div>
  );
};
