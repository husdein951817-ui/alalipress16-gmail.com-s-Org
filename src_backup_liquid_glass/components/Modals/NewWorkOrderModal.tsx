import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Briefcase,
  User,
  Phone,
  Search,
  UserPlus,
  Hash,
  Layers,
  Calculator,
  Sparkles,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../../context/AppContext';
import { JobPriority, PrintServiceType } from '../../types';

interface NewWorkOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCustomerId?: string;
}

export const NewWorkOrderModal: React.FC<NewWorkOrderModalProps> = ({
  isOpen,
  onClose,
  initialCustomerId,
}) => {
  const { customers, workOrders, addCustomer, addWorkOrder, formatCurrency, settings } = useApp();

  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState(false);
  const [isAddingNewCustomerInline, setIsAddingNewCustomerInline] = useState(false);
  const [newCustomerCompany, setNewCustomerCompany] = useState('');

  const [title, setTitle] = useState('');
  const [modelName, setModelName] = useState('نموذج فواتير A4');
  const [printType, setPrintType] = useState('أوفست 4 ألوان CMYK');
  const [serviceType, setServiceType] = useState<PrintServiceType>('carbonless');
  const [size, setSize] = useState('A4');
  const [quantity, setQuantity] = useState<number>(5000);
  const [copiesCount, setCopiesCount] = useState<number>(3);
  const [serialStart, setSerialStart] = useState<number | ''>(1001);
  const [serialEnd, setSerialEnd] = useState<number | ''>(6000);

  const [paperType, setPaperType] = useState('ورق مكربن NCR ألماني 55جم');
  const [paperWeight, setPaperWeight] = useState('55 جم');
  const [machine, setMachine] = useState('أوفست هايدلبرغ 4 ألوان');
  const [colors, setColors] = useState('4 ألوان CMYK');
  const [deliveryDate, setDeliveryDate] = useState(
    new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString().split('T')[0]
  );
  const [priority, setPriority] = useState<JobPriority>('normal');
  const [notes, setNotes] = useState('');

  const [totalCost, setTotalCost] = useState<number>(450000);
  const [totalPrice, setTotalPrice] = useState<number>(950000);
  const [deposit, setDeposit] = useState<number>(450000);
  const [isDepositManual, setIsDepositManual] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const remainingAmount = useMemo(() => {
    return Math.max(0, totalPrice - deposit);
  }, [totalPrice, deposit]);

  useEffect(() => {
    if (initialCustomerId) {
      const c = customers.find((cust) => cust.id === initialCustomerId);
      if (c) {
        setSelectedCustomerId(c.id);
        setCustomerSearchQuery(c.name);
        setCustomerPhone(c.phone);
      }
    } else if (customers.length > 0 && !selectedCustomerId) {
      const first = customers[0];
      setSelectedCustomerId(first.id);
      setCustomerSearchQuery(first.name);
      setCustomerPhone(first.phone);
    }
  }, [initialCustomerId, customers, selectedCustomerId]);

  const matchingCustomers = useMemo(() => {
    const q = customerSearchQuery.trim().toLowerCase();
    if (!q) return customers.slice(0, 6);
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        (c.company && c.company.toLowerCase().includes(q))
    );
  }, [customers, customerSearchQuery]);

  const customerHistory = useMemo(() => {
    if (!selectedCustomerId) return { lastSerialEnd: null, previousOrdersCount: 0, models: [] };
    const customerOrders = workOrders.filter((wo) => wo.customerId === selectedCustomerId);
    let maxSerial = 0;
    const modelSet = new Set<string>();

    customerOrders.forEach((o) => {
      if (o.serialEnd && o.serialEnd > maxSerial) {
        maxSerial = o.serialEnd;
      }
      if (o.modelName) modelSet.add(o.modelName);
      if (o.size) modelSet.add(`مقاس ${o.size}`);
    });

    return {
      lastSerialEnd: maxSerial > 0 ? maxSerial : null,
      previousOrdersCount: customerOrders.length,
      models: Array.from(modelSet),
    };
  }, [selectedCustomerId, workOrders]);

  if (!isOpen) return null;

  const handleSelectCustomer = (cust: typeof customers[0]) => {
    setSelectedCustomerId(cust.id);
    setCustomerSearchQuery(cust.name);
    setCustomerPhone(cust.phone);
    setIsCustomerDropdownOpen(false);
    setIsAddingNewCustomerInline(false);

    const customerOrders = workOrders.filter((wo) => wo.customerId === cust.id);
    let maxSerial = 0;
    customerOrders.forEach((o) => {
      if (o.serialEnd && o.serialEnd > maxSerial) {
        maxSerial = o.serialEnd;
      }
    });

    if (maxSerial > 0) {
      setSerialStart(maxSerial + 1);
      setSerialEnd(maxSerial + quantity);
    }
  };

  const handleQuickAddNewCustomer = async () => {
    if (!customerSearchQuery.trim()) return;
    const newCust = await addCustomer({
      name: customerSearchQuery.trim(),
      phone: customerPhone.trim() || '07700000000',
      company: newCustomerCompany.trim() || undefined,
    });
    setSelectedCustomerId(newCust.id);
    setIsAddingNewCustomerInline(false);
    setIsCustomerDropdownOpen(false);
  };

  const handleCalculateEndSerial = () => {
    const start = Number(serialStart) || 1;
    const qty = Number(quantity) || 1000;
    setSerialEnd(start + qty - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    let finalCustomerId = selectedCustomerId;
    let finalCustomerName = customerSearchQuery.trim();

    setIsSaving(true);
    setErrorMessage(null);

    try {
      if (!finalCustomerId && finalCustomerName) {
        const created = await addCustomer({
          name: finalCustomerName,
          phone: customerPhone || '07700000000',
          company: newCustomerCompany || undefined,
        });
        finalCustomerId = created.id;
      }

      const matchedCust = customers.find((c) => c.id === finalCustomerId);
      if (!matchedCust && !finalCustomerName) {
        setIsSaving(false);
        return;
      }

      const finalTitle =
        title.trim() ||
        `${modelName} - ${size} (${quantity.toLocaleString('en-US')} نسخة)`;

      await addWorkOrder({
        customerId: finalCustomerId,
        customerName: matchedCust ? matchedCust.name : finalCustomerName,
        customerPhone: customerPhone || matchedCust?.phone,
        modelName: modelName.trim(),
        printType: printType.trim(),
        title: finalTitle,
        serviceType,
        quantity: Number(quantity) || 1000,
        copiesCount: Number(copiesCount) || 1,
        serialStart: serialStart !== '' ? Number(serialStart) : undefined,
        serialEnd: serialEnd !== '' ? Number(serialEnd) : undefined,
        paperType,
        paperWeight,
        size,
        machine,
        colors,
        finishing: ['ترقيم تسلسلي', 'قص وتجليد'],
        notes,
        createdAt: new Date().toISOString().split('T')[0],
        deliveryDate,
        status: 'pending',
        priority,
        progress: 10,
        totalCost,
        price: totalPrice,
        totalAmount: totalPrice,
        deposit: Number(deposit) || 0,
        remainingAmount,
        paidAmount: Number(deposit) || 0,
        deliveryPaidAmount: 0,
      });

      confetti({ particleCount: 70, spread: 65 });
      onClose();
    } catch (err: any) {
      console.error('Work order save failure:', err);
      setErrorMessage(err?.message || 'تعذر تأكيد حفظ أمر العمل في قاعدة البيانات.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 md:p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-3xl p-5 md:p-6 space-y-4 shadow-2xl animate-in zoom-in-95 my-6 text-xs max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center font-bold">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">إضافة أمر عمل طباعة جديد</h2>
              <p className="text-[11px] text-slate-400">
                اختيار أو إضافة زبون، تحديد النموذج والتسلسل، واحتساب العربون والمتبقي تلقائياً
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-4 rounded-xl bg-slate-950/70 border border-blue-500/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white flex items-center gap-2 text-xs">
                <User className="w-4 h-4 text-blue-400" />
                <span>بيانات الزبون والاتصال</span>
              </span>

              {selectedCustomerId && customerHistory.lastSerialEnd && (
                <div className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-mono text-[11px] flex items-center gap-1.5 animate-pulse">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    آخر ترقيم للعميل انتهى عند: <strong>#{customerHistory.lastSerialEnd.toLocaleString('en-US')}</strong>
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 relative">
              <div className="relative">
                <label className="block text-slate-300 font-semibold mb-1">
                  اسم الزبون (اكتب أي حرف للبحث أو الإضافة) *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={customerSearchQuery}
                    onChange={(e) => {
                      setCustomerSearchQuery(e.target.value);
                      setIsCustomerDropdownOpen(true);
                      const match = customers.find(
                        (c) => c.name.toLowerCase() === e.target.value.toLowerCase()
                      );
                      if (match) {
                        setSelectedCustomerId(match.id);
                        setCustomerPhone(match.phone);
                      } else {
                        setSelectedCustomerId('');
                      }
                    }}
                    onFocus={() => setIsCustomerDropdownOpen(true)}
                    placeholder="ابحث أو اكتب اسم زبون جديد..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-medium focus:ring-1 focus:ring-cyan-500 focus:outline-none"
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                </div>

                {isCustomerDropdownOpen && customerSearchQuery.trim() && (
                  <div className="absolute top-full left-0 right-0 z-30 mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-h-56 overflow-y-auto divide-y divide-slate-800">
                    {matchingCustomers.length > 0 ? (
                      matchingCustomers.map((c) => (
                        <div
                          key={c.id}
                          onClick={() => handleSelectCustomer(c)}
                          className="p-2.5 hover:bg-slate-800 cursor-pointer flex items-center justify-between transition-colors"
                        >
                          <div>
                            <div className="font-bold text-white text-xs">{c.name}</div>
                            <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                              <span dir="ltr" className="font-mono text-cyan-400">{c.phone}</span>
                              {c.company && <span>· {c.company}</span>}
                            </div>
                          </div>
                          {c.currentBalance > 0 && (
                            <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                              دين: {formatCurrency(c.currentBalance)}
                            </span>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="p-3 text-center text-slate-400 text-xs">
                        لا يوجد زبون مطابق لهذا الاسم.
                      </div>
                    )}

                    <div
                      onClick={() => setIsAddingNewCustomerInline(true)}
                      className="p-2.5 bg-blue-950/40 hover:bg-blue-900/40 cursor-pointer flex items-center gap-2 text-blue-300 font-bold text-xs"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>إضافة &ldquo;{customerSearchQuery}&rdquo; كزبون جديد وتثبيته فوراً</span>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">رقم هاتف الزبون *</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="077XXXXXXXX أو 078XXXXXXXX"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-cyan-300 font-mono font-bold focus:ring-1 focus:ring-cyan-500 focus:outline-none"
                    dir="ltr"
                  />
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                </div>
              </div>
            </div>

            {isAddingNewCustomerInline && (
              <div className="mt-2 p-3 rounded-xl bg-blue-950/30 border border-blue-500/40 space-y-2.5 animate-in fade-in">
                <div className="flex items-center justify-between text-blue-300 font-bold">
                  <span>إدخال تفاصيل الزبون الجديد:</span>
                  <button
                    type="button"
                    onClick={() => setIsAddingNewCustomerInline(false)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="اسم الشركة أو الجهة (اختياري)"
                    value={newCustomerCompany}
                    onChange={(e) => setNewCustomerCompany(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                  />
                  <button
                    type="button"
                    onClick={handleQuickAddNewCustomer}
                    className="px-4 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-400 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    حفظ العميل وتثبيته
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
            <span className="font-bold text-white flex items-center gap-2 text-xs">
              <Layers className="w-4 h-4 text-cyan-400" />
              <span>مواصفات المطبوع، النموذج، والأرقام التسلسلية</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  اسم النموذج (مثال: نموذج A4 & A5) *
                </label>
                <input
                  type="text"
                  required
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  placeholder="نموذج فواتير A4 أو وصولات A5"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-medium focus:ring-1 focus:ring-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">نوع الطبع *</label>
                <input
                  type="text"
                  required
                  value={printType}
                  onChange={(e) => setPrintType(e.target.value)}
                  placeholder="أوفست 4 ألوان، وجهين، لون واحد أسود..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-medium focus:ring-1 focus:ring-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">حجم المطبوع *</label>
                <input
                  type="text"
                  required
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  placeholder="A4 أو A5 أو 35×50 سم..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-medium focus:ring-1 focus:ring-cyan-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">كمية المطبوع (عدد الشيتات/الدفاتر) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono font-bold focus:ring-1 focus:ring-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-300 font-semibold">عدد النسخ (الأجزاء) *</label>
                  <span className="text-[10px] text-cyan-400 font-medium">كتابة يدوية حرة</span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    required
                    value={copiesCount}
                    onChange={(e) => setCopiesCount(e.target.value === '' ? ('' as any) : Math.max(1, parseInt(e.target.value) || 1))}
                    placeholder="مثال: 3 أو 8 أو أقل/أكثر"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono font-bold focus:ring-1 focus:ring-cyan-500 focus:outline-none"
                  />
                  <span className="absolute left-3 top-2.5 text-[11px] text-slate-400 font-medium pointer-events-none">
                    {Number(copiesCount) === 1
                      ? 'نسخة واحدة (أصل)'
                      : Number(copiesCount) === 2
                      ? 'نسختين (أصل+صورة)'
                      : `${copiesCount || 0} نسخ`}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1 mt-1.5">
                  {[1, 2, 3, 4, 5, 6, 8].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setCopiesCount(num)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-all cursor-pointer ${
                        Number(copiesCount) === num
                          ? 'bg-cyan-500 text-slate-950 shadow-sm'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {num} {num === 1 ? 'نسخة' : 'نسخ'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-300 font-semibold">التسلسل: يبدأ من</label>
                  {customerHistory.lastSerialEnd && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextStart = customerHistory.lastSerialEnd! + 1;
                        setSerialStart(nextStart);
                        setSerialEnd(nextStart + quantity - 1);
                      }}
                      className="text-[10px] text-cyan-400 hover:underline cursor-pointer"
                    >
                      استمرار من #{customerHistory.lastSerialEnd + 1}
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  value={serialStart}
                  onChange={(e) => setSerialStart(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="مثال: 1001"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-cyan-300 font-mono font-bold focus:ring-1 focus:ring-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-300 font-semibold">التسلسل: ينتهي بـ</label>
                  <button
                    type="button"
                    onClick={handleCalculateEndSerial}
                    className="text-[10px] text-emerald-400 hover:underline cursor-pointer"
                    title="احتساب تلقائي بناءً على الكمية"
                  >
                    احتساب تلقائي
                  </button>
                </div>
                <input
                  type="number"
                  value={serialEnd}
                  onChange={(e) => setSerialEnd(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="مثال: 6000"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-emerald-300 font-mono font-bold focus:ring-1 focus:ring-cyan-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-slate-400 mb-1">نوع الورق والجراماج</label>
                <input
                  type="text"
                  value={paperType}
                  onChange={(e) => setPaperType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-white"
                  placeholder="ورق مكربن أو كوشيه 150جم"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">تاريخ التسليم المتفق عليه *</label>
                <input
                  type="date"
                  required
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-white font-mono"
                />
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/80 border border-emerald-500/30 space-y-3">
            <span className="font-bold text-white flex items-center gap-2 text-xs">
              <Calculator className="w-4 h-4 text-emerald-400" />
              <span>المبالغ المالية، العربون، والمتبقي (احتساب آلي)</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  المبلغ الكلي للطلب ({settings.currency}) *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={totalPrice}
                  onChange={(e) => {
                    const newTot = Number(e.target.value) || 0;
                    setTotalPrice(newTot);
                    if (!isDepositManual) {
                      setDeposit(Math.round(newTot * 0.5));
                    }
                  }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono font-black text-base focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-300 font-semibold">العربون المدفوع ({settings.currency})</label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setDeposit(0);
                        setIsDepositManual(true);
                      }}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                    >
                      بدون عربون (0)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeposit(Math.round(totalPrice * 0.5));
                        setIsDepositManual(true);
                      }}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                    >
                      50%
                    </button>
                  </div>
                </div>
                <input
                  type="number"
                  min="0"
                  max={totalPrice}
                  value={deposit}
                  onChange={(e) => {
                    setIsDepositManual(true);
                    setDeposit(Number(e.target.value) || 0);
                  }}
                  placeholder="0 أو قيمة العربون"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-cyan-300 font-mono font-bold text-base focus:ring-1 focus:ring-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  المتبقي المطلوب (يُحسب آلياً)
                </label>
                <div className="w-full bg-slate-900/90 border border-amber-500/40 rounded-xl px-3 py-2 flex items-center justify-between">
                  <span className="font-mono font-black text-base text-amber-300">
                    {formatCurrency(remainingAmount)}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 font-bold border border-amber-500/20">
                    {remainingAmount === 0 ? 'خالص مقدماً' : 'متبقي للتسليم'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
              <span>
                💡 عند الضغط على &ldquo;تم التسليم&rdquo; لاحقاً، سيطلب منك النظام المبلغ المحصل النهائي، وفي حال لم يُدفع المتبقي كاملاً سينتقل الباقي فوراً لحساب العميل في قائمة المدينون.
              </span>
            </div>
          </div>

          <div>
            <label className="block text-slate-400 mb-1">ملاحظات خط الإنتاج والتسليم</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: التأكيد على لون الحبر، الترقيم يبدأ بدقة، والتسليم مع نماذج معتمدة"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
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
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black shadow-lg shadow-cyan-500/25 transition-all cursor-pointer disabled:opacity-60 flex items-center gap-2"
            >
              {isSaving ? 'جاري التأكيد في قاعدة البيانات...' : 'حفظ وتعميد أمر العمل'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
