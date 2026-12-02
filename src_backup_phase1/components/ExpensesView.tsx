import React, { useState, useMemo } from 'react';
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
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExpenseCategory, Expense } from '../types';
import { ConfirmDeleteModal } from './Modals/ConfirmDeleteModal';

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
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      const matchSearch =
        searchQuery.trim() === '' ||
        exp.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exp.paidTo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exp.expenseNumber.toLowerCase().includes(searchQuery.toLowerCase());

      const matchCategory = selectedCategory === 'all' || exp.category === selectedCategory;
      return matchSearch && matchCategory;
    });
  }, [expenses, searchQuery, selectedCategory]);

  const totalExpenseSum = useMemo(() => {
    return filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
  }, [filteredExpenses]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-purple-950/30 via-slate-900 to-slate-900 border border-purple-500/30 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <TrendingDown className="w-6 h-6 text-purple-400" />
            <h1 className="text-xl md:text-2xl font-black text-white">
              المصروفات والتكاليف التشغيلية
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-500/30 font-bold font-mono">
              {formatCurrency(totalExpenseSum)}
            </span>
          </div>
          <p className="text-xs md:text-sm text-slate-400 mt-1">
            تسجيل وتوثيق مشتريات الورق، أحبار الأوفست، زنكات CTP، صيانة المكائن، وأجور الفنيين
          </p>
        </div>

        <button
          onClick={onOpenNewExpense}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-slate-950 font-black text-xs md:text-sm shadow-md shadow-purple-500/20 transition-all self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>تسجيل مصروف جديد</span>
        </button>
      </div>

      <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-400 font-semibold flex items-center gap-1">
          <Filter className="w-3.5 h-3.5 text-cyan-400" />
          <span>الباب / البند:</span>
        </span>

        <button
          onClick={() => setSelectedCategory('all')}
          className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-slate-700 text-white font-bold'
              : 'text-slate-400 hover:text-white bg-slate-800/40'
          }`}
        >
          جميع البنود
        </button>

        {Object.entries(CATEGORY_META).map(([key, meta]) => (
          <button
            key={key}
            onClick={() => setSelectedCategory(key)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
              selectedCategory === key
                ? `${meta.color} font-bold`
                : 'text-slate-400 hover:text-white bg-slate-800/40'
            }`}
          >
            {meta.icon}
            <span>{meta.label}</span>
          </button>
        ))}
      </div>

      <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl overflow-x-auto">
        <table className="w-full text-right text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400">
              <th className="pb-3 pr-2 font-semibold">رقم السند</th>
              <th className="pb-3 font-semibold">بيان المصروف</th>
              <th className="pb-3 font-semibold">البند والتصنيف</th>
              <th className="pb-3 font-semibold">الجهة المستلمة</th>
              <th className="pb-3 font-semibold">التاريخ</th>
              <th className="pb-3 font-semibold">المبلغ المسدد</th>
              <th className="pb-3 pl-2 font-semibold text-center">إجراء</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {filteredExpenses.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-400">
                  لا توجد مصروفات مسجلة ضمن هذا التصنيف.
                </td>
              </tr>
            ) : (
              filteredExpenses.map((exp) => {
                const meta = CATEGORY_META[exp.category] || CATEGORY_META.other;
                return (
                  <tr key={exp.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 pr-2 font-mono font-bold text-cyan-400">
                      {exp.expenseNumber}
                    </td>
                    <td className="py-3.5">
                      <div className="font-bold text-slate-100">{exp.title}</div>
                      {exp.receiptNumber && (
                        <div className="text-[11px] text-slate-400 font-mono">
                          رقم الإيصال: {exp.receiptNumber}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${meta.color}`}
                      >
                        {meta.icon}
                        <span>{meta.label}</span>
                      </span>
                    </td>
                    <td className="py-3.5 text-slate-200 font-medium">{exp.paidTo}</td>
                    <td className="py-3.5 font-mono text-slate-300">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>{exp.date}</span>
                      </div>
                    </td>
                    <td className="py-3.5 font-mono font-bold text-rose-400 text-sm">
                      {formatCurrency(exp.amount)}
                    </td>
                    <td className="py-3.5 pl-2 text-center">
                      <button
                        onClick={() => setExpenseToDelete(exp)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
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
