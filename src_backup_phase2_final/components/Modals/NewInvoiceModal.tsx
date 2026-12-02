import React, { useState } from 'react';
import { X, FileText, Plus } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../../context/AppContext';

interface NewInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NewInvoiceModal: React.FC<NewInvoiceModalProps> = ({ isOpen, onClose }) => {
  const { customers, workOrders, addInvoice } = useApp();

  const [customerId, setCustomerId] = useState(customers[0]?.id || '');
  const [description, setDescription] = useState('طباعة وتوريد مطبوعات ورقية');
  const [quantity, setQuantity] = useState<number>(1);
  const [unitPrice, setUnitPrice] = useState<number>(1500000);
  const [paidAmount, setPaidAmount] = useState<number>(1000000);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'zain_cash' | 'transfer' | 'cheque'>('cash');
  const [notes, setNotes] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const total = quantity * unitPrice;
  const remaining = Math.max(0, total - paidAmount);
  const paymentStatus = remaining === 0 ? 'paid' : paidAmount > 0 ? 'partial' : 'unpaid';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const cust = customers.find((c) => c.id === customerId) || customers[0];
    if (!cust) return;

    setIsSaving(true);
    setErrorMessage(null);

    try {
      await addInvoice({
        customerId: cust.id,
        customerName: cust.name,
        date: new Date().toISOString().split('T')[0],
        dueDate: new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString().split('T')[0],
        items: [
          {
            description,
            quantity,
            unitPrice,
            total,
          },
        ],
        subtotal: total,
        discount: 0,
        tax: 0,
        total,
        paidAmount,
        remainingAmount: remaining,
        paymentStatus,
        paymentMethod,
        notes,
      });

      confetti({ particleCount: 60, spread: 60 });
      onClose();
    } catch (err: any) {
      console.error('Invoice save failure:', err);
      setErrorMessage(err?.message || 'تعذر تأكيد حفظ الفاتورة في قاعدة البيانات. لم يتم فقدان أي بيانات.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-xl p-6 space-y-4 shadow-2xl animate-in zoom-in-95 my-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">إصدار فاتورة بيع / وارد</h2>
              <p className="text-xs text-slate-400">تسجيل مبيعات جديدة وقيد المبالغ المحصلة</p>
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
          <div className="space-y-4">
            <div>
              <label className="block text-slate-400 font-semibold mb-1">العميل</label>
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.company ? `(${c.company})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 font-semibold mb-1">بيان البند / المطبوع</label>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="مثال: طباعة 10,000 كرتون فاست فود دوبلكس 350جم"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 font-semibold mb-1">الكمية</label>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono font-bold focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">سعر الوحدة (د.ع)</label>
                <input
                  type="number"
                  min="0"
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono font-bold focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex justify-between items-center text-xs">
              <span className="text-slate-400">إجمالي قيمة الفاتورة:</span>
              <span className="text-base font-black text-white font-mono">{total.toLocaleString()} د.ع</span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 font-semibold mb-1">المبلغ المحصل نقداً (د.ع)</label>
                <input
                  type="number"
                  min="0"
                  max={total}
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-emerald-400 font-mono font-bold focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">طريقة الدفع</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                >
                  <option value="cash">نقداً (كاش الصندوق)</option>
                  <option value="zain_cash">محفظة زين كاش Zain Cash</option>
                  <option value="transfer">حوالة بنكية</option>
                  <option value="card">بطاقة دفع إلكتروني</option>
                  <option value="cheque">شيك مصرفي</option>
                </select>
              </div>
            </div>

            <div className="flex justify-between text-xs text-slate-400">
              <span>المتبقي ذمة / آجل:</span>
              <span className="font-mono font-bold text-amber-400">{remaining.toLocaleString()} د.ع</span>
            </div>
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
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20 cursor-pointer disabled:opacity-60 flex items-center gap-2"
            >
              {isSaving ? 'جاري التأكيد في قاعدة البيانات...' : 'إصدار وقيد الفاتورة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
