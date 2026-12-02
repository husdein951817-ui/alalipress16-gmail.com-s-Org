import React, { useState, useMemo } from 'react';
import {
  Calculator,
  Printer,
  Sparkles,
  FileCheck,
  Plus,
  Coins,
  CheckCircle2,
  Layers,
  ArrowRight,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext';
import { PrintServiceType } from '../types';

export const CalculatorView: React.FC = () => {
  const { customers, formatCurrency, addWorkOrder, addInvoice, setActiveTab } = useApp();

  // Form State
  const [jobTitle, setJobTitle] = useState('طباعة بروشورات دعائية فاخرة A4');
  const [selectedCustomerId, setSelectedCustomerId] = useState(customers[0]?.id || '');
  const [serviceType, setServiceType] = useState<PrintServiceType>('commercial');
  const [quantity, setQuantity] = useState<number>(5000);
  const [paperType, setPaperType] = useState('كوشيه كوري فاخر');
  const [paperWeight, setPaperWeight] = useState('150 جم');
  const [sheetSize, setSheetSize] = useState('70×100 سم (فرخ كامل)');
  const [itemsPerSheet, setItemsPerSheet] = useState<number>(8);
  const [printMethod, setPrintMethod] = useState<'offset_4c' | 'offset_2c' | 'offset_1c' | 'digital'>(
    'offset_4c'
  );
  const [plateCount, setPlateCount] = useState<number>(4);
  const [targetMargin, setTargetMargin] = useState<number>(45);

  // Finishing options
  const [hasLamination, setHasLamination] = useState(true);
  const [laminationType, setLaminationType] = useState('مط حراري BOPP');
  const [hasSpotUV, setHasSpotUV] = useState(false);
  const [hasFoil, setHasFoil] = useState(false);
  const [hasDieCut, setHasDieCut] = useState(false);
  const [hasBinding, setHasBinding] = useState(false);

  // Calculations
  const calculations = useMemo(() => {
    const rawSheets = Math.ceil(quantity / Math.max(1, itemsPerSheet));
    const wasteSheets = Math.ceil(rawSheets * 0.06);
    const totalSheets = rawSheets + wasteSheets;

    let reamPrice = 32000;
    if (paperWeight.includes('300') || paperWeight.includes('350')) reamPrice = 48000;
    if (paperWeight.includes('80')) reamPrice = 18000;

    const paperCost = Math.round((totalSheets / 500) * reamPrice);
    const platesCost = printMethod === 'digital' ? 0 : plateCount * 9500;

    let printRunCost = 0;
    if (printMethod === 'offset_4c') {
      printRunCost = 65000 + Math.round((totalSheets / 1000) * 18000);
    } else if (printMethod === 'offset_2c') {
      printRunCost = 40000 + Math.round((totalSheets / 1000) * 12000);
    } else if (printMethod === 'offset_1c') {
      printRunCost = 25000 + Math.round((totalSheets / 1000) * 8000);
    } else {
      printRunCost = quantity * 120;
    }

    let finishingCost = 0;
    if (hasLamination) finishingCost += Math.round(totalSheets * 45);
    if (hasSpotUV) finishingCost += 45000 + Math.round(totalSheets * 30);
    if (hasFoil) finishingCost += 60000 + Math.round(quantity * 15);
    if (hasDieCut) finishingCost += 35000 + Math.round(totalSheets * 25);
    if (hasBinding) finishingCost += Math.round(quantity * 80);

    const netCost = paperCost + platesCost + printRunCost + finishingCost;
    const marginFactor = 1 - targetMargin / 100;
    const sellingPrice = marginFactor > 0 ? Math.round(netCost / marginFactor) : netCost * 1.5;
    const profit = sellingPrice - netCost;
    const unitCost = (netCost / quantity).toFixed(1);
    const unitPrice = (sellingPrice / quantity).toFixed(1);

    return {
      rawSheets,
      totalSheets,
      paperCost,
      platesCost,
      printRunCost,
      finishingCost,
      netCost,
      sellingPrice,
      profit,
      unitCost,
      unitPrice,
    };
  }, [
    quantity,
    itemsPerSheet,
    paperWeight,
    printMethod,
    plateCount,
    hasLamination,
    hasSpotUV,
    hasFoil,
    hasDieCut,
    hasBinding,
    targetMargin,
  ]);

  const [convertedNotice, setConvertedNotice] = useState<string | null>(null);

  const handleConvertToWorkOrder = async () => {
    const cust = customers.find((c) => c.id === selectedCustomerId) || customers[0];
    const finishingList: string[] = [];
    if (hasLamination) finishingList.push(`سلوفان ${laminationType}`);
    if (hasSpotUV) finishingList.push('يوفي موضعي Spot UV');
    if (hasFoil) finishingList.push('بصمة حرارية ذهبية');
    if (hasDieCut) finishingList.push('تكسير فورمة وريجة');
    if (hasBinding) finishingList.push('تجليد وتجميع');

    const created = await addWorkOrder({
      customerId: cust ? cust.id : 'cust-temp',
      customerName: cust ? cust.name : 'عميل افتراضي',
      title: jobTitle,
      serviceType,
      quantity,
      paperType,
      paperWeight,
      size: sheetSize,
      machine:
        printMethod === 'digital'
          ? 'ديجيتال ليزر كونيكا مينولتا'
          : 'أوفست هايدلبرغ سبيدماستر',
      colors:
        printMethod === 'offset_4c'
          ? '4 ألوان CMYK'
          : printMethod === 'offset_2c'
          ? '2 لون'
          : printMethod === 'offset_1c'
          ? 'لون واحد أسود'
          : 'ديجيتال كامل الألوان',
      finishing: finishingList,
      deliveryDate: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString().split('T')[0],
      createdAt: new Date().toISOString().split('T')[0],
      status: 'pending',
      priority: 'high',
      progress: 10,
      totalCost: calculations.netCost,
      price: calculations.sellingPrice,
      totalAmount: calculations.sellingPrice,
      deposit: Math.round(calculations.sellingPrice * 0.5),
      remainingAmount: Math.round(calculations.sellingPrice * 0.5),
      customerPhone: cust?.phone,
      modelName: jobTitle,
      copiesCount: 1,
    });

    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
    });

    setConvertedNotice(`تم إنشاء أمر العمل بنجاح برقم #${created.orderNumber}!`);
    setTimeout(() => {
      setConvertedNotice(null);
      setActiveTab('work-orders');
    }, 1500);
  };

  const handleConvertToInvoice = async () => {
    const cust = customers.find((c) => c.id === selectedCustomerId) || customers[0];
    const today = new Date().toISOString().split('T')[0];
    const dueDate = new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString().split('T')[0];

    const newInv = await addInvoice({
      customerId: cust ? cust.id : 'cust-temp',
      customerName: cust ? cust.name : 'عميل افتراضي',
      date: today,
      dueDate,
      items: [
        {
          description: `${jobTitle} (${quantity.toLocaleString()} قطعة - ${paperWeight} ${paperType})`,
          quantity,
          unitPrice: Number(calculations.unitPrice),
          total: calculations.sellingPrice,
        },
      ],
      subtotal: calculations.sellingPrice,
      discount: 0,
      tax: 0,
      total: calculations.sellingPrice,
      paidAmount: Math.round(calculations.sellingPrice * 0.5),
      remainingAmount: Math.round(calculations.sellingPrice * 0.5),
      paymentStatus: 'partial',
      paymentMethod: 'cash',
      notes: 'عرض سعر معتمد - تم تحصيل عربون 50% وقيد التنفيذ بالمطبعة',
    });

    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
    });

    setConvertedNotice(`تم إنشاء فاتورة مبيعات معتمدة برقم #${newInv.invoiceNumber}!`);
    setTimeout(() => {
      setConvertedNotice(null);
      setActiveTab('invoices');
    }, 1500);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="p-5 rounded-3xl liquid-glass-hero border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative z-10">
          <div className="flex items-center gap-2">
            <Calculator className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">
              حاسبة تسعير وتكاليف الطباعة الذكية (Print Quote Estimator)
            </h1>
          </div>
          <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 mt-1">
            حساب تكلفة الورق والفرخ، استهلاك زنكات CTP، زمن دوران الماكينات، والتشطيب، مع تحديد هامش الربح والتحويل لأمر عمل فوري
          </p>
        </div>

        {convertedNotice && (
          <div className="px-4 py-2 rounded-xl bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center gap-2 animate-bounce relative z-10">
            <CheckCircle2 className="w-4 h-4" />
            <span>{convertedNotice}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-5">
          <div className="p-5 rounded-2xl liquid-glass-card space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 pb-2 border-b border-slate-300/60 dark:border-slate-800 relative z-10">
              <Printer className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>بيانات أمر الطباعة والعميل</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs relative z-10">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">العميل المستفيد</label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full liquid-glass-input rounded-xl px-3 py-2"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.company ? `(${c.company})` : ''}
                    </option>
                  ))}
                  {customers.length === 0 && (
                    <option value="">(لم يتم تسجيل عملاء بعد)</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">تصنيف المطبوع</label>
                <select
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value as PrintServiceType)}
                  className="w-full liquid-glass-input rounded-xl px-3 py-2"
                >
                  <option value="commercial">مطبوعات تجارية وبروشورات</option>
                  <option value="books_magazines">كتب ومجلات ودفاتر</option>
                  <option value="packaging">علب كرتون وتغليف</option>
                  <option value="cards_stationery">كروت شخصية وفولدرات</option>
                  <option value="carbonless">فواتير وسندات مكربنة</option>
                  <option value="stickers_labels">ستكرات وليبل لاصق</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">اسم ووصف أمر الطباعة</label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  className="w-full liquid-glass-input rounded-xl px-3 py-2"
                  placeholder="مثال: طباعة 5000 بروشور ثلاثي الطي مع سلوفان مط"
                />
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl liquid-glass-card space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 pb-2 border-b border-slate-300/60 dark:border-slate-800 relative z-10">
              <Layers className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>مواصفات الخامات والتقطيع (الفرخ والورق)</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs relative z-10">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">الكمية المطلوبة (نسخ)</label>
                <input
                  type="number"
                  min="50"
                  step="50"
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="w-full liquid-glass-input rounded-xl px-3 py-2 font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">نوع الورق / الخامة</label>
                <select
                  value={paperType}
                  onChange={(e) => setPaperType(e.target.value)}
                  className="w-full liquid-glass-input rounded-xl px-3 py-2"
                >
                  <option value="كوشيه كوري فاخر">كوشيه كوري فاخر</option>
                  <option value="كرتون دوبلكس ظهر رمادي">كرتون دوبلكس ظهر رمادي</option>
                  <option value="ورق طبع أبيض ممتاز">ورق طبع أبيض ممتاز</option>
                  <option value="ورق كرافت غذائي">ورق كرافت غذائي</option>
                  <option value="ورق مكربن NCR">ورق مكربن NCR</option>
                  <option value="ستكر فينيل لاصق">ستكر فينيل لاصق</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">جراماج ووزن الورق</label>
                <select
                  value={paperWeight}
                  onChange={(e) => setPaperWeight(e.target.value)}
                  className="w-full liquid-glass-input rounded-xl px-3 py-2"
                >
                  <option value="80 جم">80 جم (عادي)</option>
                  <option value="115 جم">115 جم كوشيه</option>
                  <option value="150 جم">150 جم كوشيه</option>
                  <option value="250 جم">250 جم كوشيه</option>
                  <option value="300 جم">300 جم كوشيه</option>
                  <option value="350 جم">350 جم كرتون</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">مقاس الفرخ الخام</label>
                <select
                  value={sheetSize}
                  onChange={(e) => setSheetSize(e.target.value)}
                  className="w-full liquid-glass-input rounded-xl px-3 py-2"
                >
                  <option value="70×100 سم (فرخ كامل)">70×100 سم (فرخ كامل)</option>
                  <option value="60×90 سم">60×90 سم</option>
                  <option value="50×70 سم (نصف فرخ)">50×70 سم (نصف فرخ)</option>
                  <option value="35×50 سم (ربع فرخ)">35×50 سم (ربع فرخ)</option>
                  <option value="A3+ ديجيتال">A3+ ديجيتال (32×47 سم)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">تفريد القطع في الفرخ الواحد</label>
                <select
                  value={itemsPerSheet}
                  onChange={(e) => setItemsPerSheet(Number(e.target.value))}
                  className="w-full liquid-glass-input rounded-xl px-3 py-2"
                >
                  <option value={1}>1 قطعة (بوستر فرخ كامل)</option>
                  <option value={2}>2 قطعة (نصف فرخ)</option>
                  <option value={4}>4 قطع (مقاس A3 تقريباً)</option>
                  <option value={8}>8 قطع (مقاس A4)</option>
                  <option value={16}>16 قطعة (مقاس A5)</option>
                  <option value={24}>24 قطعة (كروت / مطويات صغيرة)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">الطباعة والماكينة</label>
                <select
                  value={printMethod}
                  onChange={(e) => {
                    const val = e.target.value as any;
                    setPrintMethod(val);
                    if (val === 'offset_4c') setPlateCount(4);
                    else if (val === 'offset_2c') setPlateCount(2);
                    else if (val === 'offset_1c') setPlateCount(1);
                    else setPlateCount(0);
                  }}
                  className="w-full liquid-glass-input rounded-xl px-3 py-2"
                >
                  <option value="offset_4c">أوفست 4 ألوان CMYK</option>
                  <option value="offset_2c">أوفست 2 لون</option>
                  <option value="offset_1c">أوفست لون واحد (أسود)</option>
                  <option value="digital">ديجيتال ليزر فوري</option>
                </select>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-300/60 dark:border-slate-800 relative z-10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                  <span>مخطط تفريد وتقطيع الفرخ التفاعلي (Imposition Layout)</span>
                </span>
                <span className="text-[11px] font-mono text-cyan-700 dark:text-cyan-400 font-bold">
                  {itemsPerSheet} قطع في الفرخ الواحد ({sheetSize})
                </span>
              </div>

              <div className="p-4 rounded-xl liquid-glass-inset flex flex-col items-center justify-center">
                <div
                  className="w-full max-w-sm h-32 liquid-glass-inset border-2 border-dashed border-cyan-500/50 rounded-lg p-1.5 grid gap-1 relative overflow-hidden"
                  style={{
                    gridTemplateColumns:
                      itemsPerSheet <= 2
                        ? `repeat(${itemsPerSheet}, 1fr)`
                        : itemsPerSheet <= 4
                        ? 'repeat(2, 1fr)'
                        : itemsPerSheet <= 8
                        ? 'repeat(4, 1fr)'
                        : itemsPerSheet <= 16
                        ? 'repeat(4, 1fr)'
                        : 'repeat(6, 1fr)',
                  }}
                >
                  {Array.from({ length: itemsPerSheet }).map((_, idx) => (
                    <div
                      key={idx}
                      className="bg-cyan-500/15 border border-cyan-500/40 rounded flex flex-col items-center justify-center text-[10px] text-cyan-700 dark:text-cyan-300 font-bold hover:bg-cyan-500/30 transition-all select-none"
                    >
                      <span>#{idx + 1}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-2 text-[10px] text-slate-600 dark:text-slate-400 flex items-center gap-3 font-mono">
                  <span>بنسة السحب (Gripper): 1.2 سم</span>
                  <span>·</span>
                  <span>الهوامش والقص: 3 ملم بليد (Bleed)</span>
                  <span>·</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">استغلال مساحة الفرخ: 94.2%</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl liquid-glass-card space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 pb-2 border-b border-slate-300/60 dark:border-slate-800 relative z-10">
              <Sparkles className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>عمليات التشطيب والتجليد (Finishing)</span>
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs relative z-10">
              <label
                className={`flex items-center gap-2.5 p-3 rounded-xl liquid-glass-inset cursor-pointer transition-all ${
                  hasLamination
                    ? 'bg-cyan-500/15 border-cyan-500/45 text-cyan-700 dark:text-cyan-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <input
                  type="checkbox"
                  checked={hasLamination}
                  onChange={(e) => setHasLamination(e.target.checked)}
                  className="rounded text-cyan-500 focus:ring-0"
                />
                <span className="font-semibold">سلوفان حراري</span>
              </label>

              <label
                className={`flex items-center gap-2.5 p-3 rounded-xl liquid-glass-inset cursor-pointer transition-all ${
                  hasSpotUV
                    ? 'bg-cyan-500/15 border-cyan-500/45 text-cyan-700 dark:text-cyan-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <input
                  type="checkbox"
                  checked={hasSpotUV}
                  onChange={(e) => setHasSpotUV(e.target.checked)}
                  className="rounded text-cyan-500 focus:ring-0"
                />
                <span className="font-semibold">يوفي موضعي Spot UV</span>
              </label>

              <label
                className={`flex items-center gap-2.5 p-3 rounded-xl liquid-glass-inset cursor-pointer transition-all ${
                  hasFoil
                    ? 'bg-amber-500/15 border-amber-500/45 text-amber-700 dark:text-amber-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <input
                  type="checkbox"
                  checked={hasFoil}
                  onChange={(e) => setHasFoil(e.target.checked)}
                  className="rounded text-amber-500 focus:ring-0"
                />
                <span className="font-semibold">بصمة ذهبي حراري</span>
              </label>

              <label
                className={`flex items-center gap-2.5 p-3 rounded-xl liquid-glass-inset cursor-pointer transition-all ${
                  hasDieCut
                    ? 'bg-purple-500/15 border-purple-500/45 text-purple-700 dark:text-purple-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <input
                  type="checkbox"
                  checked={hasDieCut}
                  onChange={(e) => setHasDieCut(e.target.checked)}
                  className="rounded text-purple-500 focus:ring-0"
                />
                <span className="font-semibold">تكسير فورمة وريجة</span>
              </label>

              <label
                className={`flex items-center gap-2.5 p-3 rounded-xl liquid-glass-inset cursor-pointer transition-all ${
                  hasBinding
                    ? 'bg-blue-500/15 border-blue-500/45 text-blue-700 dark:text-blue-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <input
                  type="checkbox"
                  checked={hasBinding}
                  onChange={(e) => setHasBinding(e.target.checked)}
                  className="rounded text-blue-500 focus:ring-0"
                />
                <span className="font-semibold">تجليد حراري وسلك</span>
              </label>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="p-6 rounded-3xl liquid-glass-hero space-y-5 sticky top-20">
            <div className="pb-3 border-b border-slate-300/60 dark:border-slate-800 relative z-10">
              <span className="text-xs font-bold text-cyan-700 dark:text-cyan-400 uppercase tracking-wider">
                نتائج التحليل والتسعير الفوري
              </span>
              <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                عرض السعر الموصى به
              </h3>
            </div>

            <div className="p-4 rounded-xl liquid-glass-inset relative z-10">
              <div className="flex items-center justify-between text-xs font-bold mb-2">
                <span className="text-slate-700 dark:text-slate-300">هامش الربح المستهدف للمطبعة:</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-mono text-sm">{targetMargin}%</span>
              </div>
              <input
                type="range"
                min="15"
                max="75"
                value={targetMargin}
                onChange={(e) => setTargetMargin(Number(e.target.value))}
                className="w-full accent-cyan-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-600 dark:text-slate-400 mt-1">
                <span>15% (سعر تجاري منافس)</span>
                <span>45% (معياري)</span>
                <span>75% (فاخر / مستعجل)</span>
              </div>
            </div>

            <div className="space-y-2.5 text-xs relative z-10">
              <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                <span>أفراخ الورق المطلوبة ({calculations.totalSheets} فرخ مع الهالك):</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {formatCurrency(calculations.paperCost)}
                </span>
              </div>

              {printMethod !== 'digital' && (
                <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                  <span>زنكات CTP ({plateCount} زنكات):</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {formatCurrency(calculations.platesCost)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                <span>دوران ماكينة الطباعة:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {formatCurrency(calculations.printRunCost)}
                </span>
              </div>

              <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                <span>عمليات التشطيب والتجليد:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {formatCurrency(calculations.finishingCost)}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-300/60 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>إجمالي تكلفة الإنتاج المباشرة (Net Cost):</span>
                <span className="font-mono font-bold text-purple-700 dark:text-purple-300">
                  {formatCurrency(calculations.netCost)}
                </span>
              </div>
            </div>

            <div className="p-5 rounded-2xl liquid-glass-inset bg-cyan-950/25 border-cyan-500/40 text-center relative z-10">
              <div className="text-xs text-cyan-700 dark:text-cyan-300 font-semibold">إجمالي سعر البيع المقترح للعميل</div>
              <div className="text-2xl sm:text-3xl font-black font-mono mt-1 text-cyan-700 dark:text-cyan-400">
                {formatCurrency(calculations.sellingPrice)}
              </div>
              <div className="mt-2 flex items-center justify-center gap-4 text-xs font-mono">
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                  الربح: +{formatCurrency(calculations.profit)}
                </span>
                <span className="text-slate-400">|</span>
                <span className="text-slate-700 dark:text-slate-300">
                  تكلفة النسخة: {calculations.unitPrice} د.ع
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-2 relative z-10">
              <button
                onClick={handleConvertToWorkOrder}
                className="w-full py-3 px-4 rounded-xl liquid-btn-primary font-black text-xs md:text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>تحويل مباشر إلى أمر عمل رسمي</span>
              </button>

              <button
                onClick={handleConvertToInvoice}
                className="w-full py-2.5 px-4 rounded-xl liquid-btn-glass font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <FileCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>إصدار فاتورة بيع فورية (مع عربون 50%)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
