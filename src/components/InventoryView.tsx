import React, { useState, useMemo, useEffect } from 'react';
import {
  Boxes,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Layers,
  MapPin,
  Calendar,
  Printer,
  Droplets,
  Package,
  Scissors,
  CheckCircle2,
  Sparkles,
  Minus,
  Cpu,
  FileSpreadsheet,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { InventoryItem, InventoryCategory } from '../types';
import { ConfirmDeleteModal } from './Modals/ConfirmDeleteModal';
import { Pagination } from './Pagination';

interface InventoryViewProps {
  onOpenNewItem: () => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({ onOpenNewItem }) => {
  const {
    inventory,
    searchQuery,
    formatCurrency,
    updateStock,
    deleteInventoryItem,
    consumables,
    updateConsumable,
    setConsumableExact,
  } = useApp();

  const [activeSection, setActiveSection] = useState<string>('all');
  const [internalSearch, setInternalSearch] = useState<string>('');
  const [stockModalItem, setStockModalItem] = useState<InventoryItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<InventoryItem | null>(null);
  const [stockDelta, setStockDelta] = useState<number>(10);
  const [stockType, setStockType] = useState<'in' | 'out'>('in');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('all');

  // Pagination states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  const effectiveSearch = (internalSearch || searchQuery).trim().toLowerCase();

  useEffect(() => {
    setCurrentPage(1);
  }, [activeSection, selectedSubCategory, effectiveSearch]);

  const categoryCounts = useMemo(() => {
    return {
      all: inventory.length,
      small_printers: inventory.filter((i) => i.category === 'small_printers').length,
      offset: inventory.filter(
        (i) => i.category === 'offset' || i.category === 'ink' || i.category === 'plates'
      ).length,
      binding: inventory.filter(
        (i) => i.category === 'binding' || i.category === 'finishing' || i.category === 'chemicals'
      ).length,
      paper: inventory.filter((i) => i.category === 'paper').length,
    };
  }, [inventory]);

  const filteredItems = useMemo(() => {
    return inventory.filter((item) => {
      let matchCat = true;
      if (activeSection === 'small_printers') {
        matchCat = item.category === 'small_printers';
      } else if (activeSection === 'offset') {
        matchCat =
          item.category === 'offset' ||
          item.category === 'ink' ||
          item.category === 'plates';
      } else if (activeSection === 'binding') {
        matchCat =
          item.category === 'binding' ||
          item.category === 'finishing' ||
          item.category === 'chemicals';
      } else if (activeSection === 'paper') {
        matchCat = item.category === 'paper';
      }

      const matchSub =
        selectedSubCategory === 'all' || item.subCategory === selectedSubCategory;

      const matchSearch =
        effectiveSearch === '' ||
        item.name.toLowerCase().includes(effectiveSearch) ||
        item.code.toLowerCase().includes(effectiveSearch) ||
        item.location.toLowerCase().includes(effectiveSearch) ||
        (item.subCategory && item.subCategory.toLowerCase().includes(effectiveSearch)) ||
        (item.compatibility && item.compatibility.toLowerCase().includes(effectiveSearch));

      return matchCat && matchSub && matchSearch;
    });
  }, [inventory, activeSection, selectedSubCategory, effectiveSearch]);

  const totalPages = Math.ceil(filteredItems.length / pageSize) || 1;
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, currentPage, pageSize]);

  const availableSubCategories = useMemo(() => {
    const subs = new Set<string>();
    inventory.forEach((item) => {
      let inCurrent = false;
      if (activeSection === 'all') inCurrent = true;
      else if (activeSection === 'small_printers' && item.category === 'small_printers') inCurrent = true;
      else if (
        activeSection === 'offset' &&
        (item.category === 'offset' || item.category === 'ink' || item.category === 'plates')
      )
        inCurrent = true;
      else if (
        activeSection === 'binding' &&
        (item.category === 'binding' || item.category === 'finishing' || item.category === 'chemicals')
      )
        inCurrent = true;
      else if (activeSection === 'paper' && item.category === 'paper') inCurrent = true;

      if (inCurrent && item.subCategory) {
        subs.add(item.subCategory);
      }
    });
    return Array.from(subs);
  }, [inventory, activeSection]);

  const totalInventoryValue = useMemo(() => {
    return inventory.reduce((sum, item) => sum + item.currentStock * item.costPerUnit, 0);
  }, [inventory]);

  const lowStockItems = useMemo(() => {
    return inventory.filter((item) => item.currentStock <= item.minThreshold);
  }, [inventory]);

  const handleConfirmStockChange = async () => {
    if (!stockModalItem || stockDelta <= 0) return;
    const delta = stockType === 'in' ? stockDelta : -stockDelta;
    await updateStock(
      stockModalItem.id,
      delta,
      stockType === 'in' ? 'توريد شراء جديد للمستودع' : 'صرف لخط الإنتاج والطباعة'
    );
    setStockModalItem(null);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 md:p-6 rounded-3xl liquid-glass-hero border-cyan-500/30">
        <div className="relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 text-cyan-700 dark:text-cyan-400 border border-cyan-500/30 flex items-center justify-center font-bold">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">
                المخزون والمستلزمات وخامات الطباعة
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                إدارة شاملة ومقسمة: قسم الطابعات الصغيرة، قسم الأوفسيت وخزانات الأحبار والكيماويات، وقسم مواد التجليد
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto relative z-10">
          <div className="px-3.5 py-2 rounded-xl liquid-glass-inset text-xs">
            <span className="text-slate-600 dark:text-slate-400">القيمة التقديرية للمخزون: </span>
            <span className="font-mono font-bold text-cyan-700 dark:text-cyan-400 text-sm">
              {formatCurrency(totalInventoryValue)}
            </span>
          </div>

          <button
            onClick={onOpenNewItem}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl liquid-btn-primary font-black text-xs md:text-sm cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>إضافة صنف مخزني جديد</span>
          </button>
        </div>
      </div>

      <section className="p-5 md:p-6 rounded-3xl liquid-glass-card space-y-5">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between pb-4 border-b border-slate-300/60 dark:border-slate-800 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 text-cyan-700 dark:text-cyan-400 border border-cyan-500/30 flex items-center justify-center font-bold shadow-md shadow-cyan-500/10">
              <Droplets className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base md:text-lg font-black text-slate-900 dark:text-white">
                  محطة خزانات أحبار الأوفست ودبات الكحول والكلينر وصمغ البليت
                </h2>
                <span className="text-xs px-2.5 py-0.5 rounded-md bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 font-bold font-mono">
                  تحكم مباشر بالمخزون الميداني
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                تتبع علب الأحبار الأربعة (CMYK) ودبات الكحول والكلينر وصمغ البليت، مع إمكانية التعديل السريع (+) و (-) أو كتابة الكمية الفعلية يدوياً
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="px-3 py-1.5 rounded-xl liquid-glass-inset border-blue-500/35 flex items-center gap-2">
              <span className="text-blue-800 dark:text-blue-200">دبات الكحول (IPA):</span>
              <span className="font-mono font-bold text-blue-700 dark:text-blue-300">
                {consumables.alcoholJugs.toLocaleString('en-US')} دبة
              </span>
            </div>
            <div className="px-3 py-1.5 rounded-xl liquid-glass-inset border-emerald-500/35 flex items-center gap-2">
              <span className="text-emerald-800 dark:text-emerald-200">دبات الكلينر (Wash):</span>
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                {consumables.cleanerJugs.toLocaleString('en-US')} دبة
              </span>
            </div>
            <div className="px-3 py-1.5 rounded-xl liquid-glass-inset border-indigo-500/35 flex items-center gap-2">
              <span className="text-indigo-800 dark:text-indigo-200">صمغ البليت (Plate Gum):</span>
              <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">
                {(consumables.plateGumJugs ?? consumables.fountainJugs ?? 0).toLocaleString('en-US')} دبة
              </span>
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-900 dark:text-slate-200 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" />
              <span>خزانات أحبار الأوفست الأربعة (CMYK) والألوان الخاصة</span>
            </div>
            <span className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
              إجمالي علب الأحبار المتوفرة:{' '}
              <strong className="text-cyan-700 dark:text-cyan-400">
                {(
                  consumables.cyanCans +
                  consumables.magentaCans +
                  consumables.yellowCans +
                  consumables.blackCans +
                  (consumables.spotInkCans || 0)
                ).toLocaleString('en-US')}{' '}
                علبة
              </strong>
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            <div className="p-4 rounded-2xl liquid-glass-inset border-cyan-500/35 flex flex-col justify-between relative group hover:border-cyan-400 transition-all">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-cyan-700 dark:text-cyan-400 mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400/50" />
                    <span>حبر أزرق</span>
                  </span>
                  <span className="font-mono text-[11px] bg-cyan-500/10 px-1.5 py-0.5 rounded border border-cyan-500/20">
                    Cyan (C)
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">علبة 2.5 كغ / أوفست</div>

                <div className="w-full bg-slate-200/80 dark:bg-slate-800 h-2 rounded-full my-2.5 overflow-hidden">
                  <div
                    className="bg-cyan-500 dark:bg-cyan-400 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, (consumables.cyanCans / 20) * 100)}%` }}
                  />
                </div>

                <div className="flex items-center justify-center gap-2 my-1">
                  <input
                    type="number"
                    min="0"
                    value={consumables.cyanCans}
                    onChange={(e) =>
                      setConsumableExact('cyanCans', Math.max(0, parseInt(e.target.value) || 0))
                    }
                    className="w-20 text-center font-mono font-black text-2xl text-cyan-700 dark:text-cyan-300 liquid-glass-input border-cyan-500/40 rounded-xl py-1"
                    title="اكتب الكمية المتوفرة لديك مباشرة"
                  />
                  <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">علبة</span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 pt-2.5 mt-2 border-t border-slate-300/60 dark:border-slate-800">
                <button
                  onClick={() => updateConsumable('cyanCans', -1)}
                  className="flex-1 py-1 rounded-lg liquid-btn-glass hover:bg-rose-500/20 hover:text-rose-700 dark:hover:text-rose-300 font-black text-base flex items-center justify-center cursor-pointer"
                  title="إنقاص علبة حبر واحدة (-1)"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => updateConsumable('cyanCans', 1)}
                  className="flex-1 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-700 dark:text-cyan-300 font-black text-base flex items-center justify-center border border-cyan-500/40 transition-all cursor-pointer"
                  title="زيادة علبة حبر واحدة (+1)"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-4 rounded-2xl liquid-glass-inset border-pink-500/35 flex flex-col justify-between relative group hover:border-pink-400 transition-all">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-pink-700 dark:text-pink-400 mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-pink-500 shadow-sm shadow-pink-500/50" />
                    <span>حبر أحمر</span>
                  </span>
                  <span className="font-mono text-[11px] bg-pink-500/10 px-1.5 py-0.5 rounded border border-pink-500/20">
                    Magenta (M)
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">علبة 2.5 كغ / أوفست</div>

                <div className="w-full bg-slate-200/80 dark:bg-slate-800 h-2 rounded-full my-2.5 overflow-hidden">
                  <div
                    className="bg-pink-500 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, (consumables.magentaCans / 20) * 100)}%` }}
                  />
                </div>

                <div className="flex items-center justify-center gap-2 my-1">
                  <input
                    type="number"
                    min="0"
                    value={consumables.magentaCans}
                    onChange={(e) =>
                      setConsumableExact('magentaCans', Math.max(0, parseInt(e.target.value) || 0))
                    }
                    className="w-20 text-center font-mono font-black text-2xl text-pink-700 dark:text-pink-300 liquid-glass-input border-pink-500/40 rounded-xl py-1"
                    title="اكتب الكمية المتوفرة لديك مباشرة"
                  />
                  <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">علبة</span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 pt-2.5 mt-2 border-t border-slate-300/60 dark:border-slate-800">
                <button
                  onClick={() => updateConsumable('magentaCans', -1)}
                  className="flex-1 py-1 rounded-lg liquid-btn-glass hover:bg-rose-500/20 hover:text-rose-700 dark:hover:text-rose-300 font-black text-base flex items-center justify-center cursor-pointer"
                  title="إنقاص علبة حبر واحدة (-1)"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => updateConsumable('magentaCans', 1)}
                  className="flex-1 py-1 rounded-lg bg-pink-500/20 hover:bg-pink-500/30 text-pink-700 dark:text-pink-300 font-black text-base flex items-center justify-center border border-pink-500/40 transition-all cursor-pointer"
                  title="زيادة علبة حبر واحدة (+1)"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-4 rounded-2xl liquid-glass-inset border-amber-500/35 flex flex-col justify-between relative group hover:border-amber-400 transition-all">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-amber-700 dark:text-amber-400 mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" />
                    <span>حبر أصفر</span>
                  </span>
                  <span className="font-mono text-[11px] bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                    Yellow (Y)
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">علبة 2.5 كغ / أوفست</div>

                <div className="w-full bg-slate-200/80 dark:bg-slate-800 h-2 rounded-full my-2.5 overflow-hidden">
                  <div
                    className="bg-amber-400 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, (consumables.yellowCans / 20) * 100)}%` }}
                  />
                </div>

                <div className="flex items-center justify-center gap-2 my-1">
                  <input
                    type="number"
                    min="0"
                    value={consumables.yellowCans}
                    onChange={(e) =>
                      setConsumableExact('yellowCans', Math.max(0, parseInt(e.target.value) || 0))
                    }
                    className="w-20 text-center font-mono font-black text-2xl text-amber-700 dark:text-amber-300 liquid-glass-input border-amber-500/40 rounded-xl py-1"
                    title="اكتب الكمية المتوفرة لديك مباشرة"
                  />
                  <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">علبة</span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 pt-2.5 mt-2 border-t border-slate-300/60 dark:border-slate-800">
                <button
                  onClick={() => updateConsumable('yellowCans', -1)}
                  className="flex-1 py-1 rounded-lg liquid-btn-glass hover:bg-rose-500/20 hover:text-rose-700 dark:hover:text-rose-300 font-black text-base flex items-center justify-center cursor-pointer"
                  title="إنقاص علبة حبر واحدة (-1)"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => updateConsumable('yellowCans', 1)}
                  className="flex-1 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-700 dark:text-amber-300 font-black text-base flex items-center justify-center border border-amber-500/40 transition-all cursor-pointer"
                  title="زيادة علبة حبر واحدة (+1)"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-4 rounded-2xl liquid-glass-inset border-slate-400/40 dark:border-slate-600/40 flex flex-col justify-between relative group hover:border-slate-400 transition-all">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-300 mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-slate-800 dark:bg-slate-300 shadow-sm" />
                    <span>حبر أسود</span>
                  </span>
                  <span className="font-mono text-[11px] liquid-glass-inset px-1.5 py-0.5 rounded">
                    Black (K)
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">علبة 2.5 كغ / أوفست</div>

                <div className="w-full bg-slate-200/80 dark:bg-slate-800 h-2 rounded-full my-2.5 overflow-hidden">
                  <div
                    className="bg-slate-700 dark:bg-slate-300 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, (consumables.blackCans / 20) * 100)}%` }}
                  />
                </div>

                <div className="flex items-center justify-center gap-2 my-1">
                  <input
                    type="number"
                    min="0"
                    value={consumables.blackCans}
                    onChange={(e) =>
                      setConsumableExact('blackCans', Math.max(0, parseInt(e.target.value) || 0))
                    }
                    className="w-20 text-center font-mono font-black text-2xl text-slate-900 dark:text-slate-200 liquid-glass-input rounded-xl py-1"
                    title="اكتب الكمية المتوفرة لديك مباشرة"
                  />
                  <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">علبة</span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 pt-2.5 mt-2 border-t border-slate-300/60 dark:border-slate-800">
                <button
                  onClick={() => updateConsumable('blackCans', -1)}
                  className="flex-1 py-1 rounded-lg liquid-btn-glass hover:bg-rose-500/20 hover:text-rose-700 dark:hover:text-rose-300 font-black text-base flex items-center justify-center cursor-pointer"
                  title="إنقاص علبة حبر واحدة (-1)"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => updateConsumable('blackCans', 1)}
                  className="flex-1 py-1 rounded-lg bg-slate-700/20 dark:bg-slate-700 hover:bg-slate-700/30 dark:hover:bg-slate-600 text-slate-900 dark:text-white font-black text-base flex items-center justify-center border border-slate-500/40 dark:border-slate-600 transition-all cursor-pointer"
                  title="زيادة علبة حبر واحدة (+1)"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-4 rounded-2xl liquid-glass-inset border-purple-500/35 flex flex-col justify-between relative group hover:border-purple-400 transition-all">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-purple-700 dark:text-purple-400 mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-purple-500 shadow-sm shadow-purple-500/50" />
                    <span>ألوان خاصة</span>
                  </span>
                  <span className="font-mono text-[11px] bg-purple-500/10 px-1.5 py-0.5 rounded border border-purple-500/20">
                    Spot/Pantone
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">علب أحبار بانتون ذهبي وفضي</div>

                <div className="w-full bg-slate-200/80 dark:bg-slate-800 h-2 rounded-full my-2.5 overflow-hidden">
                  <div
                    className="bg-purple-500 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, ((consumables.spotInkCans || 0) / 20) * 100)}%` }}
                  />
                </div>

                <div className="flex items-center justify-center gap-2 my-1">
                  <input
                    type="number"
                    min="0"
                    value={consumables.spotInkCans || 0}
                    onChange={(e) =>
                      setConsumableExact('spotInkCans', Math.max(0, parseInt(e.target.value) || 0))
                    }
                    className="w-20 text-center font-mono font-black text-2xl text-purple-700 dark:text-purple-300 liquid-glass-input border-purple-500/40 rounded-xl py-1"
                    title="اكتب الكمية المتوفرة لديك مباشرة"
                  />
                  <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">علبة</span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 pt-2.5 mt-2 border-t border-slate-300/60 dark:border-slate-800">
                <button
                  onClick={() => updateConsumable('spotInkCans', -1)}
                  className="flex-1 py-1 rounded-lg liquid-btn-glass hover:bg-rose-500/20 hover:text-rose-700 dark:hover:text-rose-300 font-black text-base flex items-center justify-center cursor-pointer"
                  title="إنقاص علبة واحدة (-1)"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => updateConsumable('spotInkCans', 1)}
                  className="flex-1 py-1 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 text-purple-700 dark:text-purple-300 font-black text-base flex items-center justify-center border border-purple-500/40 transition-all cursor-pointer"
                  title="زيادة علبة واحدة (+1)"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-3 pt-3 border-t border-slate-300/60 dark:border-slate-800/80">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-900 dark:text-slate-200 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
              <span>دبات الكحول الإيثيلي، سائل غسيل الكلينر، وصمغ البليت</span>
            </div>
            <span className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
              إجمالي الدبات بالمستودع:{' '}
              <strong className="text-emerald-700 dark:text-emerald-400">
                {(
                  consumables.alcoholJugs +
                  consumables.cleanerJugs +
                  (consumables.plateGumJugs ?? consumables.fountainJugs ?? 0)
                ).toLocaleString('en-US')}{' '}
                دبة
              </strong>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl liquid-glass-inset border-blue-500/35 flex flex-col justify-between relative group hover:border-blue-400 transition-all">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-blue-700 dark:text-blue-400 mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-blue-500 shadow-sm shadow-blue-500/50" />
                    <span>دبات الكحول (IPA)</span>
                  </span>
                  <span className="font-mono text-[11px] bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                    سعة 20 لتر
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">كحول ايزوبروبيل نقي لوحدة ترطيب ماكينات الأوفست</p>

                <div className="flex items-center justify-center gap-3 my-3">
                  <input
                    type="number"
                    min="0"
                    value={consumables.alcoholJugs}
                    onChange={(e) =>
                      setConsumableExact('alcoholJugs', Math.max(0, parseInt(e.target.value) || 0))
                    }
                    className="w-24 text-center font-mono font-black text-2xl text-blue-700 dark:text-blue-300 liquid-glass-input border-blue-500/40 rounded-xl py-1.5"
                    title="اكتب عدد الدبات المتوفرة لديك مباشرة"
                  />
                  <span className="text-xs text-slate-700 dark:text-slate-300 font-bold">دبة متوفرة</span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 pt-2.5 mt-2 border-t border-slate-300/60 dark:border-slate-800">
                <button
                  onClick={() => updateConsumable('alcoholJugs', -1)}
                  className="flex-1 py-1.5 rounded-lg liquid-btn-glass hover:bg-rose-500/20 hover:text-rose-700 dark:hover:text-rose-300 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                  title="إنقاص دبة واحدة (-1)"
                >
                  <Minus className="w-3.5 h-3.5" />
                  <span>إنقاص دبة</span>
                </button>
                <button
                  onClick={() => updateConsumable('alcoholJugs', 1)}
                  className="flex-1 py-1.5 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-700 dark:text-blue-300 font-bold text-xs flex items-center justify-center gap-1 border border-blue-500/40 transition-all cursor-pointer"
                  title="زيادة دبة واحدة (+1)"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>زيادة دبة</span>
                </button>
              </div>
            </div>

            <div className="p-4 rounded-2xl liquid-glass-inset border-emerald-500/35 flex flex-col justify-between relative group hover:border-emerald-400 transition-all">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
                    <span>دبات الكلينر (Wash)</span>
                  </span>
                  <span className="font-mono text-[11px] bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    سعة 20 لتر
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">سائل كلينر سريع لغسيل رولات الحبر والبلانكيت والسلندرات</p>

                <div className="flex items-center justify-center gap-3 my-3">
                  <input
                    type="number"
                    min="0"
                    value={consumables.cleanerJugs}
                    onChange={(e) =>
                      setConsumableExact('cleanerJugs', Math.max(0, parseInt(e.target.value) || 0))
                    }
                    className="w-24 text-center font-mono font-black text-2xl text-emerald-700 dark:text-emerald-300 liquid-glass-input border-emerald-500/40 rounded-xl py-1.5"
                    title="اكتب عدد الدبات المتوفرة لديك مباشرة"
                  />
                  <span className="text-xs text-slate-700 dark:text-slate-300 font-bold">دبة متوفرة</span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 pt-2.5 mt-2 border-t border-slate-300/60 dark:border-slate-800">
                <button
                  onClick={() => updateConsumable('cleanerJugs', -1)}
                  className="flex-1 py-1.5 rounded-lg liquid-btn-glass hover:bg-rose-500/20 hover:text-rose-700 dark:hover:text-rose-300 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                  title="إنقاص دبة واحدة (-1)"
                >
                  <Minus className="w-3.5 h-3.5" />
                  <span>إنقاص دبة</span>
                </button>
                <button
                  onClick={() => updateConsumable('cleanerJugs', 1)}
                  className="flex-1 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center justify-center gap-1 border border-emerald-500/40 transition-all cursor-pointer"
                  title="زيادة دبة واحدة (+1)"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>زيادة دبة</span>
                </button>
              </div>
            </div>

            <div className="p-4 rounded-2xl liquid-glass-inset border-indigo-500/40 flex flex-col justify-between relative group hover:border-indigo-400 transition-all">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-indigo-700 dark:text-indigo-400 mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/50" />
                    <span>صمغ البليت (Plate Gum)</span>
                  </span>
                  <span className="font-mono text-[11px] bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                    سعة 5 لتر
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">صمغ حماية ومعالجة زنكات وبليتات الأوفست لحفظها من الأكسدة</p>

                <div className="flex items-center justify-center gap-3 my-3">
                  <input
                    type="number"
                    min="0"
                    value={consumables.plateGumJugs ?? consumables.fountainJugs ?? 0}
                    onChange={(e) =>
                      setConsumableExact('plateGumJugs', Math.max(0, parseInt(e.target.value) || 0))
                    }
                    className="w-24 text-center font-mono font-black text-2xl text-indigo-700 dark:text-indigo-300 liquid-glass-input border-indigo-500/40 rounded-xl py-1.5"
                    title="اكتب عدد الدبات المتوفرة لديك مباشرة"
                  />
                  <span className="text-xs text-slate-700 dark:text-slate-300 font-bold">دبة متوفرة</span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 pt-2.5 mt-2 border-t border-slate-300/60 dark:border-slate-800">
                <button
                  onClick={() => updateConsumable('plateGumJugs', -1)}
                  className="flex-1 py-1.5 rounded-lg liquid-btn-glass hover:bg-rose-500/20 hover:text-rose-700 dark:hover:text-rose-300 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                  title="إنقاص دبة صمغ بليت واحدة (-1)"
                >
                  <Minus className="w-3.5 h-3.5" />
                  <span>إنقاص دبة</span>
                </button>
                <button
                  onClick={() => updateConsumable('plateGumJugs', 1)}
                  className="flex-1 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-center gap-1 border border-indigo-500/40 transition-all cursor-pointer"
                  title="زيادة دبة صمغ بليت واحدة (+1)"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>زيادة دبة</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {lowStockItems.length > 0 && (
        <div className="p-4 rounded-2xl liquid-glass-inset border-rose-500/40 bg-rose-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-800 dark:text-rose-200">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>
              يوجد <b>{lowStockItems.length}</b> أصناف قاربت على النفاد وتجاوزت حد الأمان الأدنى بالمخزن!
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono">
            {lowStockItems.map((i) => (
              <span key={i.id} className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-700 dark:text-rose-300 text-[11px] border border-rose-500/30">
                {i.name} ({i.currentStock} {i.unit})
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="p-4 md:p-5 rounded-3xl liquid-glass-card space-y-4">
        <div className="relative z-10 flex flex-wrap items-center gap-2 border-b border-slate-300/60 dark:border-slate-800 pb-3">
          <button
            onClick={() => {
              setActiveSection('all');
              setSelectedSubCategory('all');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSection === 'all'
                ? 'liquid-btn-primary shadow-md'
                : 'liquid-glass-inset text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Boxes className="w-4 h-4" />
            <span>كافة الأقسام والمستلزمات</span>
            <span className="font-mono text-[11px] px-1.5 py-0.2 rounded bg-black/15 dark:bg-black/30">
              {categoryCounts.all}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveSection('small_printers');
              setSelectedSubCategory('all');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSection === 'small_printers'
                ? 'bg-cyan-500 text-slate-950 font-black shadow-md shadow-cyan-500/20'
                : 'liquid-glass-inset border-cyan-500/30 text-cyan-700 dark:text-cyan-300'
            }`}
          >
            <Printer className="w-4 h-4" />
            <span>1. قسم الطابعات الصغيرة (رولات سحب الورق والأحبار)</span>
            <span className="font-mono text-[11px] px-1.5 py-0.2 rounded bg-black/15 dark:bg-black/30">
              {categoryCounts.small_printers}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveSection('offset');
              setSelectedSubCategory('all');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSection === 'offset'
                ? 'bg-blue-600 text-white font-black shadow-md shadow-blue-500/20'
                : 'liquid-glass-inset border-blue-500/30 text-blue-700 dark:text-blue-300'
            }`}
          >
            <Droplets className="w-4 h-4" />
            <span>2. قسم الأوفسيت (الأحبار الأربعة والكحول والكلينر وصمغ البليت)</span>
            <span className="font-mono text-[11px] px-1.5 py-0.2 rounded bg-black/15 dark:bg-black/30">
              {categoryCounts.offset}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveSection('binding');
              setSelectedSubCategory('all');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSection === 'binding'
                ? 'bg-amber-500 text-slate-950 font-black shadow-md shadow-amber-500/20'
                : 'liquid-glass-inset border-amber-500/30 text-amber-700 dark:text-amber-300'
            }`}
          >
            <Scissors className="w-4 h-4" />
            <span>3. قسم مواد التجليد (كارتون التجليد وغلاف اللف والغراء)</span>
            <span className="font-mono text-[11px] px-1.5 py-0.2 rounded bg-black/15 dark:bg-black/30">
              {categoryCounts.binding}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveSection('paper');
              setSelectedSubCategory('all');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSection === 'paper'
                ? 'bg-purple-600 text-white font-black shadow-md shadow-purple-500/20'
                : 'liquid-glass-inset border-purple-500/30 text-purple-700 dark:text-purple-300'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>رزم الورق والكرتون</span>
            <span className="font-mono text-[11px] px-1.5 py-0.2 rounded bg-black/15 dark:bg-black/30">
              {categoryCounts.paper}
            </span>
          </button>
        </div>

        <div className="relative z-10 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-1">
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              value={internalSearch}
              onChange={(e) => setInternalSearch(e.target.value)}
              placeholder="ابحث باسم المادة، كود الصنف، الموديل المتوافق (HP, Konica...)، أو الرف..."
              className="w-full liquid-glass-input rounded-xl pr-9 pl-4 py-2 text-xs"
            />
            <Search className="w-4 h-4 text-slate-500 absolute right-3 top-2.5 pointer-events-none" />
          </div>

          {availableSubCategories.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-slate-600 dark:text-slate-400 font-semibold flex items-center gap-1">
                <Filter className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>النوع الفرعي:</span>
              </span>
              <button
                onClick={() => setSelectedSubCategory('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  selectedSubCategory === 'all'
                    ? 'liquid-btn-primary'
                    : 'liquid-glass-inset text-slate-700 dark:text-slate-300'
                }`}
              >
                الكل
              </button>
              {availableSubCategories.map((sub) => (
                <button
                  key={sub}
                  onClick={() => setSelectedSubCategory(sub)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    selectedSubCategory === sub
                      ? 'liquid-btn-primary'
                      : 'liquid-glass-inset text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="p-5 md:p-6 rounded-3xl liquid-glass-card overflow-x-auto">
        <div className="relative z-10 flex items-center justify-between pb-3 border-b border-slate-300/60 dark:border-slate-800 mb-3">
          <span className="text-xs font-bold text-slate-900 dark:text-slate-300">
            جدول المواد المتوفرة ({filteredItems.length} صنف معروض)
          </span>
          <span className="text-[11px] text-slate-600 dark:text-slate-500 font-mono">
            المستودع الرئيسي والمحطات الميدانية
          </span>
        </div>

        <table className="w-full text-right text-xs liquid-glass-table relative z-10">
          <thead>
            <tr className="border-b border-slate-300/60 dark:border-slate-800 text-slate-700 dark:text-slate-400">
              <th className="py-3 px-2 font-semibold">كود الصنف</th>
              <th className="py-3 px-2 font-semibold">اسم الخامة / المادة</th>
              <th className="py-3 px-2 font-semibold">القسم والتصنيف الفرعي</th>
              <th className="py-3 px-2 font-semibold">التوافق والموديل</th>
              <th className="py-3 px-2 font-semibold">الرصيد المتاح</th>
              <th className="py-3 px-2 font-semibold">حد الأمان الأدنى</th>
              <th className="py-3 px-2 font-semibold">سعر الوحدة</th>
              <th className="py-3 px-2 font-semibold">إجمالي القيمة</th>
              <th className="py-3 px-2 font-semibold">الموقع بالمستودع</th>
              <th className="py-3 px-2 font-semibold text-center">إجراء حركة</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-300/40 dark:divide-slate-800/60">
            {paginatedItems.map((item) => {
              const isLow = item.currentStock <= item.minThreshold;
              const itemTotal = item.currentStock * item.costPerUnit;

              return (
                <tr key={item.id} className="transition-colors">
                  <td className="py-3.5 px-2 font-mono font-bold text-cyan-700 dark:text-cyan-400">
                    {item.code}
                  </td>
                  <td className="py-3.5 px-2 font-bold text-slate-900 dark:text-slate-100 max-w-xs">
                    <div>{item.name}</div>
                  </td>
                  <td className="py-3.5 px-2">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold border ${
                        item.category === 'small_printers'
                          ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30'
                          : item.category === 'offset'
                          ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30'
                          : item.category === 'binding'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                          : 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30'
                      }`}
                    >
                      {item.subCategory || item.category}
                    </span>
                  </td>
                  <td className="py-3.5 px-2 text-slate-600 dark:text-slate-400 text-[11px] font-mono">
                    {item.compatibility ? (
                      <span className="text-slate-800 dark:text-slate-300 liquid-glass-inset px-2 py-0.5 rounded">
                        {item.compatibility}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-3.5 px-2 font-mono">
                    <span
                      className={`font-black text-sm ${
                        isLow ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {item.currentStock.toLocaleString('en-US')}
                    </span>{' '}
                    <span className="text-[11px] text-slate-600 dark:text-slate-400">{item.unit}</span>
                  </td>
                  <td className="py-3.5 px-2 font-mono text-slate-600 dark:text-slate-400">
                    {item.minThreshold.toLocaleString('en-US')} {item.unit}
                  </td>
                  <td className="py-3.5 px-2 font-mono text-slate-800 dark:text-slate-300">
                    {formatCurrency(item.costPerUnit)}
                  </td>
                  <td className="py-3.5 px-2 font-mono font-bold text-cyan-700 dark:text-cyan-300">
                    {formatCurrency(itemTotal)}
                  </td>
                  <td className="py-3.5 px-2 text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-500" />
                      <span>{item.location}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-2 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => {
                          setStockModalItem(item);
                          setStockType('in');
                          setStockDelta(10);
                        }}
                        className="px-2 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-500/30 text-[11px] transition-all flex items-center gap-1 cursor-pointer"
                        title="توريد وإضافة للمخزون"
                      >
                        <ArrowDownRight className="w-3 h-3" />
                        <span>توريد</span>
                      </button>

                      <button
                        onClick={() => {
                          setStockModalItem(item);
                          setStockType('out');
                          setStockDelta(5);
                        }}
                        className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 font-bold border border-rose-500/30 text-[11px] transition-all flex items-center gap-1 cursor-pointer"
                        title="صرف واستخدام بخط الطباعة"
                      >
                        <ArrowUpRight className="w-3 h-3" />
                        <span>صرف</span>
                      </button>

                      <button
                        onClick={() => setItemToDelete(item)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 text-[11px] transition-colors cursor-pointer"
                        title="حذف المادة من المخزون"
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

        {filteredItems.length === 0 && (
          <div className="py-12 text-center text-slate-600 dark:text-slate-500 space-y-2 relative z-10">
            <Boxes className="w-8 h-8 mx-auto text-slate-500" />
            <p className="font-semibold text-xs">لا توجد مواد مطابقة لخيارات البحث أو التصنيف المحدد</p>
          </div>
        )}
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={filteredItems.length}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[15, 25, 50, 100, 200]}
        itemLabel="صنف مخزني"
      />

      {stockModalItem && (
        <div className="fixed inset-0 z-50 liquid-glass-scrim flex items-center justify-center p-4">
          <div className="liquid-glass-modal rounded-3xl w-full max-w-md p-6 space-y-4 animate-in zoom-in-95 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-300/60 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                    stockType === 'in'
                      ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                      : 'bg-rose-500/20 text-rose-700 dark:text-rose-400 border border-rose-500/30'
                  }`}
                >
                  {stockType === 'in' ? (
                    <ArrowDownRight className="w-5 h-5" />
                  ) : (
                    <ArrowUpRight className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900 dark:text-white">
                    {stockType === 'in' ? 'تسجيل توريد مواد جديدة' : 'صرف مواد لخط الإنتاج'}
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">{stockModalItem.name}</p>
                </div>
              </div>
              <button
                onClick={() => setStockModalItem(null)}
                className="text-slate-500 hover:text-slate-900 dark:hover:text-white p-1 rounded-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-3 rounded-xl liquid-glass-inset space-y-1 text-slate-700 dark:text-slate-300">
              <div className="flex justify-between">
                <span>الرصيد الحالي بالمخزن:</span>
                <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300">
                  {stockModalItem.currentStock} {stockModalItem.unit}
                </span>
              </div>
              <div className="flex justify-between">
                <span>الموقع:</span>
                <span className="text-slate-600 dark:text-slate-400">{stockModalItem.location}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStockType('in')}
                className={`py-2 rounded-xl font-bold transition-all cursor-pointer ${
                  stockType === 'in'
                    ? 'bg-emerald-500 text-slate-950 shadow-md'
                    : 'liquid-glass-inset text-slate-700 dark:text-slate-300'
                }`}
              >
                + توريد (إضافة للمخزن)
              </button>
              <button
                type="button"
                onClick={() => setStockType('out')}
                className={`py-2 rounded-xl font-bold transition-all cursor-pointer ${
                  stockType === 'out'
                    ? 'bg-rose-500 text-white shadow-md'
                    : 'liquid-glass-inset text-slate-700 dark:text-slate-300'
                }`}
              >
                - صرف (استخدام وإنتاج)
              </button>
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                الكمية ({stockModalItem.unit}):
              </label>
              <input
                type="number"
                min="1"
                value={stockDelta}
                onChange={(e) => setStockDelta(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full liquid-glass-input rounded-xl px-3 py-2 font-mono font-black text-lg text-center"
              />
            </div>

            <div className="p-3 rounded-xl liquid-glass-inset flex justify-between items-center text-xs">
              <span className="text-slate-600 dark:text-slate-400">الرصيد المتوقع بعد الحركة:</span>
              <span className="font-mono font-black text-base text-cyan-700 dark:text-cyan-400">
                {stockType === 'in'
                  ? stockModalItem.currentStock + stockDelta
                  : Math.max(0, stockModalItem.currentStock - stockDelta)}{' '}
                {stockModalItem.unit}
              </span>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStockModalItem(null)}
                className="flex-1 py-2 rounded-xl liquid-btn-glass font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmStockChange}
                className="flex-1 py-2 rounded-xl liquid-btn-primary font-black cursor-pointer"
              >
                تأكيد الحركة
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={!!itemToDelete}
        onClose={() => setItemToDelete(null)}
        onConfirm={async () => {
          if (itemToDelete) {
            await deleteInventoryItem(itemToDelete.id);
            setItemToDelete(null);
          }
        }}
        title="تأكيد حذف مادة المخزون"
        itemTypeLabel="مادة المخزون"
        itemName={itemToDelete ? `${itemToDelete.code} - ${itemToDelete.name}` : ''}
        details={itemToDelete ? `الرصيد المتاح: ${itemToDelete.currentStock} ${itemToDelete.unit} | التكلفة: ${formatCurrency(itemToDelete.costPerUnit * itemToDelete.currentStock)}` : ''}
      />
    </div>
  );
};
