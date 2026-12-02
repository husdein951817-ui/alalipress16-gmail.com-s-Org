import React, { useState, useMemo, useEffect } from 'react';
import {
  TrendingDown,
  Plus,
  Filter,
  Calendar,
  Layers,
  Wrench,
  Users,
  Zap,
  Truck,
  Trash2,
  ArrowUpDown,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExpenseCategory, Expense } from '../types';
import { ConfirmDeleteModal } from './Modals/ConfirmDeleteModal';
import { Pagination } from './Pagination';

const CATEGORY_META: Record<
  ExpenseCategory,
  { label: string; icon: React.ReactNode; color: string }
> = {
  raw_materials: { label: 'أوراق وخامات كرتون', icon: <Layers className="w-4 h-4" />, color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
  inks_plates: { label: 'أحبار وزنكات CTP', icon: <Layers className="w-4 h-4" />, color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20' },
  maintenance: { label: 'صيانة ماكينات وقطع غيار', icon: <Wrench className="w-4 h-4" />, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
  salaries: { label: 'رواتب وأجور الفنيين', icon: <Users className="w-4 h-4" />, color: 'text-purple-400 bg-purple-500/10 border-purple-500/20' },
  operating: { label: 'كهرباء وإيجار ومحروقات', icon: <Zap className="w-4 h-4" />, color: 'text-rose-400 bg-rose-500/10 border-rose-500/20' },
  transport: { label: 'شحن ونقل وتوصيل', icon: <Truck className="w-4 h-4" />, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
  other: { label: 'نثريات ومصاريف أخرى', icon: <TrendingDown className="w-4 h-4" />, color: 'text-slate-400 bg-slate-800 border-slate-700' },
};

interface ExpensesViewProps {
  onOpenNewExpense: () => void;
}

export const ExpensesView: React.FC<ExpensesViewProps> = ({ onOpenNewExpense }) => {
  const { expenses, searchQuery, formatCurrency, deleteExpense } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc'>('date_desc');
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, sortBy]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const result = expenses.filter((exp) => {
      const matchSearch =
        q === '' ||
        exp.title.toLowerCase().includes(q) ||
        exp.paidTo.toLowerCase().includes(q) ||
        exp.expenseNumber.toLowerCase().includes(q);

      const matchCategory = selectedCategory === 'all' || exp.category === selectedCategory;
      return matchSearch && matchCategory;
    });

    result.sort((a, b) => {
      if (sortBy === 'date_desc') return new Date(b.date).getTime() - new Date(a.date).getTime();
      if (sortBy === 'date_asc') return new Date(a.date).getTime() - new Date(b.date).getTime();
      if (sortBy === 'amount_desc') return b.amount - a.amount;
      if (sortBy === 'amount_asc') return a.amount - b.amount;
      return 0;
    });

    return result;
  }, [expenses, searchQuery, selectedCategory, sortBy]);

  const totalPages = Math.ceil(filteredExpenses.length / pageSize) || 1;
  const paginatedExpenses = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredExpenses.slice(start, start + pageSize);
  }, [filteredExpenses, currentPage, pageSize]);

  const totalExpenseSum = useMemo(() => {
    return filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
  }, [filteredExpenses]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl liquid-glass-hero border-purple-500/30">
        <div className="relative z-10">
          <div className="flex items-center gap-2">
            <TrendingDown className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">
              المصروفات والتكاليف التشغيلية
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-md bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/30 font-bold font-mono">
              {formatCurrency(totalExpenseSum)}
            </span>
          </div>
          <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 mt-1">
            تسجيل وتوثيق مشتريات الورق، أحبار الأوفست، زنكات CTP، صيانة المكائن، وأجور الفنيين
          </p>
        </div>

        <button
          onClick={onOpenNewExpense}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white font-black text-xs md:text-sm shadow-md shadow-purple-500/25 transition-all self-start sm:self-auto cursor-pointer relative z-10"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>تسجيل مصروف جديد</span>
        </button>
      </div>

      <div className="p-4 rounded-2xl liquid-glass-card flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-600 dark:text-slate-400 font-semibold flex items-center gap-1 relative z-10">
          <Filter className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
          <span>الباب / البند:</span>
        </span>

        <button
          onClick={() => setSelectedCategory('all')}
          className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer relative z-10 ${
            selectedCategory === 'all'
              ? 'liquid-btn-primary font-bold'
              : 'text-slate-700 dark:text-slate-300 liquid-glass-inset'
          }`}
        >
          جميع البنود
        </button>

        {Object.entries(CATEGORY_META).map(([key, meta]) => (
          <button
            key={key}
            onClick={() => setSelectedCategory(key)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer relative z-10 ${
              selectedCategory === key
                ? `${meta.color} font-bold`
                : 'text-slate-700 dark:text-slate-300 liquid-glass-inset'
            }`}
          >
            {meta.icon}
            <span>{meta.label}</span>
          </button>
        ))}

        <div className="flex items-center gap-2 mr-auto pt-1 sm:pt-0 relative z-10">
          <ArrowUpDown className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
          <span className="text-slate-600 dark:text-slate-400 font-semibold">الترتيب:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="liquid-glass-input rounded-lg px-2.5 py-1 text-xs cursor-pointer"
          >
            <option value="date_desc">التاريخ (الأحدث أولاً)</option>
            <option value="date_asc">التاريخ (الأقدم أولاً)</option>
            <option value="amount_desc">المبلغ (الأعلى أولاً)</option>
            <option value="amount_asc">المبلغ (الأقل أولاً)</option>
          </select>
        </div>
      </div>

      <div className="p-5 rounded-2xl liquid-glass-card overflow-x-auto">
        <table className="w-full text-right text-xs liquid-glass-table relative z-10">
          <thead>
            <tr className="border-b border-slate-300/60 dark:border-slate-800 text-slate-700 dark:text-slate-400">
              <th className="py-3 px-2 font-semibold">رقم السند</th>
              <th className="py-3 px-2 font-semibold">بيان المصروف</th>
              <th className="py-3 px-2 font-semibold">البند والتصنيف</th>
              <th className="py-3 px-2 font-semibold">الجهة المستلمة</th>
              <th className="py-3 px-2 font-semibold">التاريخ</th>
              <th className="py-3 px-2 font-semibold">المبلغ المسدد</th>
              <th className="py-3 px-2 font-semibold text-center">إجراء</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-300/40 dark:divide-slate-800/60">
            {paginatedExpenses.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-600 dark:text-slate-400">
                  لا توجد مصروفات مسجلة ضمن هذا التصنيف.
                </td>
              </tr>
            ) : (
              paginatedExpenses.map((exp) => {
                const meta = CATEGORY_META[exp.category] || CATEGORY_META.other;
                return (
                  <tr key={exp.id} className="transition-colors">
                    <td className="py-3.5 px-2 font-mono font-bold text-cyan-700 dark:text-cyan-400">
                      {exp.expenseNumber}
                    </td>
                    <td className="py-3.5 px-2">
                      <div className="font-bold text-slate-900 dark:text-slate-100">{exp.title}</div>
                      {exp.receiptNumber && (
                        <div className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
                          رقم الإيصال: {exp.receiptNumber}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${meta.color}`}
                      >
                        {meta.icon}
                        <span>{meta.label}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-2 text-slate-800 dark:text-slate-200 font-medium">{exp.paidTo}</td>
                    <td className="py-3.5 px-2 font-mono text-slate-700 dark:text-slate-300">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>{exp.date}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-2 font-mono font-bold text-rose-700 dark:text-rose-400 text-sm">
                      {formatCurrency(exp.amount)}
                    </td>
                    <td className="py-3.5 px-2 text-center">
                      <button
                        onClick={() => setExpenseToDelete(exp)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        title="حذف المصروف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={filteredExpenses.length}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[15, 25, 50, 100, 200]}
        itemLabel="سند مصروف"
      />

      <ConfirmDeleteModal
        isOpen={!!expenseToDelete}
        onClose={() => setExpenseToDelete(null)}
        onConfirm={async () => {
          if (expenseToDelete) {
            await deleteExpense(expenseToDelete.id);
            setExpenseToDelete(null);
          }
        }}
        title="تأكيد حذف المصروف"
        itemTypeLabel="سند المصروف"
        itemName={expenseToDelete ? `${expenseToDelete.expenseNumber} - ${expenseToDelete.title}` : ''}
        details={expenseToDelete ? `المبلغ المسدد: ${formatCurrency(expenseToDelete.amount)} | المستلم: ${expenseToDelete.paidTo}` : ''}
      />
    </div>
  );
};
