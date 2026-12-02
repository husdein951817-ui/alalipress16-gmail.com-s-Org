import React, { useState } from 'react';
import { X, Users, Plus } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../../context/AppContext';

interface NewCustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NewCustomerModal: React.FC<NewCustomerModalProps> = ({ isOpen, onClose }) => {
  const { addCustomer } = useApp();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    if (!name.trim() || !phone.trim()) return;

    setIsSaving(true);
    setErrorMessage(null);

    try {
      await addCustomer({
        name,
        phone,
        company: company.trim() || undefined,
        address: address.trim() || undefined,
        email: email.trim() || undefined,
      });

      confetti({ particleCount: 50, spread: 60 });
      onClose();
    } catch (err: any) {
      console.error('Customer save error:', err);
      setErrorMessage(err?.message || 'تعذر تأكيد إضافة العميل في قاعدة البيانات.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 liquid-glass-scrim flex items-center justify-center p-4">
      <div className="liquid-glass-modal rounded-3xl w-full max-w-md p-6 space-y-4 animate-in zoom-in-95">
        <div className="flex items-center justify-between pb-3 border-b border-slate-300/60 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-700 dark:text-blue-400 border border-blue-500/30 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">إضافة عميل جديد</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">تسجيل بيانات الشركة أو الفرد</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-900 dark:hover:text-white p-1 rounded-lg cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-400 text-xs">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">اسم العميل / الشخص المسؤول</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: المهندس وسام العبيدي"
              className="w-full liquid-glass-input rounded-xl px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">رقم الهاتف / الواتساب</label>
            <input
              type="text"
              required
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="077XXXXXXXX"
              className="w-full liquid-glass-input rounded-xl px-3 py-2 font-mono text-right"
            />
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">اسم الشركة أو المؤسسة</label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="مثال: شركة المدار للإعلام"
              className="w-full liquid-glass-input rounded-xl px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">العنوان / المنطقة</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="مثال: بغداد - الكرادة"
              className="w-full liquid-glass-input rounded-xl px-3 py-2"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-300/60 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl liquid-btn-glass cursor-pointer disabled:opacity-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl liquid-btn-primary font-bold cursor-pointer disabled:opacity-60 flex items-center gap-2"
            >
              {isSaving ? 'جاري التأكيد في قاعدة البيانات...' : 'حفظ العميل'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
