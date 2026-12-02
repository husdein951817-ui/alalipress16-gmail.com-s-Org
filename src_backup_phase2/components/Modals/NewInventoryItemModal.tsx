import React, { useState } from 'react';
import { X, Boxes } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../../context/AppContext';

interface NewInventoryItemModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NewInventoryItemModal: React.FC<NewInventoryItemModalProps> = ({ isOpen, onClose }) => {
  const { addInventoryItem } = useApp();

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<'paper' | 'ink' | 'plates' | 'finishing' | 'chemicals' | 'small_printers' | 'offset' | 'binding'>('paper');
  const [currentStock, setCurrentStock] = useState<number>(20);
  const [unit, setUnit] = useState('رزمة');
  const [minThreshold, setMinThreshold] = useState<number>(10);
  const [costPerUnit, setCostPerUnit] = useState<number>(35000);
  const [location, setLocation] = useState('مستودع الخامات الرئيسي');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    if (!name.trim()) return;

    setIsSaving(true);
    setErrorMessage(null);

    try {
      await addInventoryItem({
        code: code.trim() || `ITM-${Math.floor(100 + Math.random() * 900)}`,
        name,
        category,
        currentStock,
        unit,
        minThreshold,
        costPerUnit,
        location,
        lastUpdated: new Date().toISOString().split('T')[0],
      });

      confetti({ particleCount: 40, spread: 50 });
      onClose();
    } catch (err: any) {
      console.error('Inventory item save error:', err);
      setErrorMessage(err?.message || 'تعذر تأكيد إضافة مادة المخزون في قاعدة البيانات.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl animate-in zoom-in-95">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center font-bold">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">إضافة خامة / مادة للمخزون</h2>
              <p className="text-xs text-slate-400">تسجيل ورق، أحبار، زنكات، أو مستلزمات</p>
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
            <label className="block text-slate-400 font-semibold mb-1">اسم المادة / الخامة</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: ورق كوشيه 170جم (70×100)"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 font-semibold mb-1">كود الصنف (باركود)</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="PAP-170-70100"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 font-semibold mb-1">القسم والتصنيف الرئيسي *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-cyan-500 font-medium"
              >
                <option value="small_printers">1. قسم الطابعات الصغيرة (رولات سحب الورق، أحبار وتونرات)</option>
                <option value="offset">2. قسم الأوفسيت (الأحبار الأربعة، الكحول، الكلينر، صمغ البليت)</option>
                <option value="binding">3. قسم مواد التجليد (كارتون التجليد، غلاف اللف، الغراء)</option>
                <option value="paper">4. رزم الورق والكرتون الخام</option>
                <option value="ink">أحبار متنوعة</option>
                <option value="plates">زنكات CTP</option>
                <option value="finishing">تشطيب وسلوفان</option>
                <option value="chemicals">كيماويات ومحاليل</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 font-semibold mb-1">الرصيد الافتتاحي</label>
              <input
                type="number"
                min="0"
                value={currentStock}
                onChange={(e) => setCurrentStock(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono font-bold focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 font-semibold mb-1">وحدة القياس</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="رزمة، علبة، كيلو، لوح"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 font-semibold mb-1">تكلفة الوحدة (د.ع)</label>
              <input
                type="number"
                min="0"
                value={costPerUnit}
                onChange={(e) => setCostPerUnit(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 font-semibold mb-1">حد الأمان الأدنى للتنبيه</label>
              <input
                type="number"
                min="1"
                value={minThreshold}
                onChange={(e) => setMinThreshold(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-rose-400 font-mono focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-400 font-semibold mb-1">موقع التخزين بالمستودع</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="مثال: رف A3 قسم الورق"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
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
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20 cursor-pointer disabled:opacity-60 flex items-center gap-2"
            >
              {isSaving ? 'جاري التأكيد في قاعدة البيانات...' : 'إضافة الصنف'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
