import React, { useState } from 'react';
import { X, TrendingDown, Plus } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../../context/AppContext';
import { ExpenseCategory } from '../../types';

interface NewExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NewExpenseModal: React.FC<NewExpenseModalProps> = ({ isOpen, onClose }) => {
  const { addExpense } = useApp();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('raw_materials');
  const [amount, setAmount] = useState<number>(250000);
  const [paidTo, setPaidTo] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'zain_cash' | 'transfer'>('cash');
  const [receiptNumber, setReceiptNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    if (!title.trim() || amount <= 0) return;

    setIsSaving(true);
    setErrorMessage(null);

    try {
      await addExpense({
        title,
        category,
        amount,
        paidTo: paidTo.trim() || 'الصندوق العام',
        date: new Date().toISOString().split('T')[0],
        paymentMethod,
        receiptNumber: receiptNumber.trim() || undefined,
        notes,
      });

      confetti({ particleCount: 50, spread: 60 });
      onClose();
    } catch (err: any) {
      console.error('Expense save error:', err);
      setErrorMessage(err?.message || 'تعذر تأكيد حفظ المصروف في قاعدة البيانات. بياناتك محفوظة بأمان.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl animate-in zoom-in-95 my-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center font-bold">
              <TrendingDown className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">تسجيل سند صرف / مصروف جديد</h2>
              <p className="text-xs text-slate-400">توثيق مصاريف الخامات، الصيانة، والتشغيل</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-400 font-semibold mb-1">بيان المصروف</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: شراء 10 رزم كرتون دوبلكس 350جم"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 font-semibold mb-1">بند وتصنيف المصروف</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
              >
                <option value="raw_materials">أوراق وخامات كرتون</option>
                <option value="inks_plates">أحبار وزنكات CTP</option>
                <option value="maintenance">صيانة ماكينات وقطع غيار</option>
                <option value="salaries">رواتب وأجور الفنيين</option>
                <option value="operating">كهرباء وإيجار ومحروقات</option>
                <option value="transport">شحن ونقل وتوصيل</option>
                <option value="other">نثريات ومصاريف أخرى</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 font-semibold mb-1">المبلغ المسدد (د.ع)</label>
              <input
                type="number"
                required
                min="1000"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-rose-400 font-mono font-bold focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 font-semibold mb-1">صُرف إلى (المستلم/المورد)</label>
              <input
                type="text"
                required
                value={paidTo}
                onChange={(e) => setPaidTo(e.target.value)}
                placeholder="مثال: شركة دجلة لتجارة الورق"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 font-semibold mb-1">طريقة الدفع</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
              >
                <option value="cash">نقداً من الصندوق</option>
                <option value="zain_cash">زين كاش Zain Cash</option>
                <option value="transfer">تحويل مصرفي</option>
                <option value="card">بطاقة دفع</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-400 font-semibold mb-1">رقم الفاتورة أو الوصل (اختياري)</label>
            <input
              type="text"
              value={receiptNumber}
              onChange={(e) => setReceiptNumber(e.target.value)}
              placeholder="مثال: REC-9941"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:ring-1 focus:ring-cyan-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl text-slate-400 hover:text-white cursor-pointer disabled:opacity-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-slate-950 font-bold shadow-md shadow-purple-500/20 cursor-pointer disabled:opacity-60 flex items-center gap-2"
            >
              {isSaving ? 'جاري التأكيد في قاعدة البيانات...' : 'حفظ وقيد المصروف'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
