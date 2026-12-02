import React from 'react';
import { X, Printer } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Invoice, WorkOrder } from '../../types';

interface PrintDocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice?: Invoice | null;
  workOrder?: WorkOrder | null;
}

export const PrintDocumentModal: React.FC<PrintDocumentModalProps> = ({
  isOpen,
  onClose,
  invoice,
  workOrder,
}) => {
  const { settings, formatCurrency } = useApp();

  if (!isOpen || (!invoice && !workOrder)) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 liquid-glass-scrim flex items-center justify-center p-4 overflow-y-auto">
      <div className="liquid-glass-modal rounded-3xl w-full max-w-2xl p-6 space-y-6 animate-in zoom-in-95 my-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-300/60 dark:border-slate-800 no-print">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-cyan-700 dark:text-cyan-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {invoice ? 'معاينة وطباعة الفاتورة' : 'معاينة وطباعة بطاقة تشغيل الإنتاج (Job Ticket)'}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl liquid-btn-primary font-bold text-xs transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة المستند</span>
            </button>
            <button
              onClick={onClose}
              className="text-slate-500 hover:text-slate-900 dark:hover:text-white p-1 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="bg-white text-slate-950 p-8 rounded-xl shadow-inner font-sans space-y-6 border border-slate-300">
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-slate-950 text-white font-black flex items-center justify-center text-xl rounded-lg">
                ▣
              </div>
              <div>
                <h1 className="text-xl font-black text-slate-950 tracking-tight">
                  {settings.pressName}
                </h1>
                <div className="text-xs text-slate-700 font-bold mt-0.5">
                  {settings.slogan}
                </div>
                <div className="text-[11px] text-slate-600">
                  {settings.address}
                </div>
              </div>
            </div>

            <div className="text-left text-xs space-y-1">
              <div className="font-bold text-slate-900">
                مدير المطبعة: {settings.managerName}
              </div>
              <div className="font-mono text-slate-700" dir="ltr">
                ☎ {settings.managerPhone}
              </div>
              <div className="font-mono text-slate-600" dir="ltr">
                Date: {new Date().toISOString().split('T')[0]}
              </div>
            </div>
          </div>

          {invoice && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between bg-slate-100 p-3 rounded-lg border border-slate-200">
                <div>
                  <span className="text-slate-600">رقم الفاتورة:</span>{' '}
                  <b className="font-mono text-slate-950 text-sm">{invoice.invoiceNumber}</b>
                </div>
                <div>
                  <span className="text-slate-600">العميل:</span>{' '}
                  <b className="text-slate-950 text-sm">{invoice.customerName}</b>
                </div>
                <div>
                  <span className="text-slate-600">تاريخ الاستحقاق:</span>{' '}
                  <b className="font-mono text-slate-950" dir="ltr">{invoice.dueDate}</b>
                </div>
              </div>

              <table className="w-full text-right border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-slate-200 text-slate-900 font-bold">
                    <th className="p-2 border border-slate-300">#</th>
                    <th className="p-2 border border-slate-300">بيان المطبوع والخدمة</th>
                    <th className="p-2 border border-slate-300">الكمية</th>
                    <th className="p-2 border border-slate-300">سعر الوحدة</th>
                    <th className="p-2 border border-slate-300">الإجمالي</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((item, idx) => (
                    <tr key={idx} className="border-b border-slate-300">
                      <td className="p-2 border border-slate-300 font-mono">{idx + 1}</td>
                      <td className="p-2 border border-slate-300 font-bold">{item.description}</td>
                      <td className="p-2 border border-slate-300 font-mono">{item.quantity.toLocaleString('en-US')}</td>
                      <td className="p-2 border border-slate-300 font-mono">{item.unitPrice.toLocaleString('en-US')} {settings.currency}</td>
                      <td className="p-2 border border-slate-300 font-mono font-bold">{item.total.toLocaleString('en-US')} {settings.currency}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-end pt-2">
                <div className="w-64 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-700">
                    <span>المجموع الفرعي:</span>
                    <span className="font-mono">{invoice.subtotal.toLocaleString('en-US')} {settings.currency}</span>
                  </div>
                  <div className="flex justify-between font-black text-sm border-t-2 border-slate-950 pt-1 text-slate-950">
                    <span>إجمالي الفاتورة:</span>
                    <span className="font-mono">{invoice.total.toLocaleString('en-US')} {settings.currency}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-bold pt-1">
                    <span>المبلغ المسدد نقداً:</span>
                    <span className="font-mono">{invoice.paidAmount.toLocaleString('en-US')} {settings.currency}</span>
                  </div>
                  <div className="flex justify-between text-rose-700 font-bold">
                    <span>المبلغ المتبقي آجل:</span>
                    <span className="font-mono">{invoice.remainingAmount.toLocaleString('en-US')} {settings.currency}</span>
                  </div>
                </div>
              </div>

              {invoice.notes && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded text-slate-700 text-[11px]">
                  <b>ملاحظات:</b> {invoice.notes}
                </div>
              )}
            </div>
          )}

          {workOrder && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between bg-slate-100 p-3 rounded-lg border border-slate-300">
                <div>
                  <span className="text-slate-600">بطاقة أمر تشغيل:</span>{' '}
                  <b className="font-mono text-slate-950 text-base">{workOrder.orderNumber}</b>
                </div>
                <div>
                  <span className="text-slate-600">العميل:</span>{' '}
                  <b className="text-slate-950 font-bold text-sm">{workOrder.customerName}</b>
                </div>
                <div>
                  <span className="text-slate-600">موعد التسليم:</span>{' '}
                  <b className="font-mono text-rose-600 text-sm font-bold">{workOrder.deliveryDate}</b>
                </div>
              </div>

              <div className="p-3 bg-cyan-50 border border-cyan-200 rounded-lg flex items-center justify-between">
                <div>
                  <span className="text-slate-600 font-bold">عنوان العمل / النموذج:</span>{' '}
                  <span className="text-slate-950 font-extrabold text-sm">
                    {workOrder.modelName ? `${workOrder.modelName} — ${workOrder.title}` : workOrder.title}
                  </span>
                </div>
                {workOrder.customerPhone && (
                  <div className="font-mono text-xs text-slate-800 font-bold" dir="ltr">
                    ☎ {workOrder.customerPhone}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-slate-50 border border-slate-300 rounded-lg">
                <div>
                  <span className="text-slate-600">الكمية المطلوبة:</span>{' '}
                  <b className="font-mono text-slate-950 text-sm">{workOrder.quantity.toLocaleString('en-US')} قطعة</b>
                </div>
                <div>
                  <span className="text-slate-600">عدد النسخ / الأجزاء:</span>{' '}
                  <b className="text-slate-950 font-bold">{workOrder.copiesCount ? `${workOrder.copiesCount} نسخ` : 'نسخة واحدة'}</b>
                </div>
                <div>
                  <span className="text-slate-600">المقاس النهائي:</span>{' '}
                  <b className="text-slate-950 font-bold">{workOrder.size}</b>
                </div>
                {workOrder.serialStart !== undefined && workOrder.serialEnd !== undefined && (
                  <div className="col-span-2 sm:col-span-3 p-2 bg-blue-100/60 border border-blue-300 rounded text-blue-950 font-bold flex items-center justify-between">
                    <span>النطاق التسلسلي المعتمد:</span>
                    <span className="font-mono text-sm">
                      يبدأ من #{workOrder.serialStart.toLocaleString('en-US')} ➔ ينتهي بـ #{workOrder.serialEnd.toLocaleString('en-US')}
                    </span>
                  </div>
                )}
                <div>
                  <span className="text-slate-600">نوع الورق والجراماج:</span>{' '}
                  <b className="text-slate-950">{workOrder.paperType} ({workOrder.paperWeight})</b>
                </div>
                <div>
                  <span className="text-slate-600">ماكينة الطباعة:</span>{' '}
                  <b className="text-slate-950">{workOrder.machine}</b>
                </div>
                <div>
                  <span className="text-slate-600">فرز الألوان:</span>{' '}
                  <b className="text-slate-950">{workOrder.colors}</b>
                </div>
                <div className="col-span-2 sm:col-span-3">
                  <span className="text-slate-600">عمليات التشطيب:</span>{' '}
                  <b className="text-slate-950">{workOrder.finishing.join(' + ') || 'قص فقط'}</b>
                </div>
              </div>

              <div className="p-3 bg-slate-100 border border-slate-300 rounded-lg flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-600">إجمالي المبلغ:</span>{' '}
                  <b className="font-mono text-slate-950 font-bold">{((workOrder.totalAmount ?? workOrder.price) || 0).toLocaleString('en-US')} {settings.currency}</b>
                </div>
                <div>
                  <span className="text-slate-600">العربون المدفوع:</span>{' '}
                  <b className="font-mono text-cyan-800 font-bold">{(workOrder.deposit || 0).toLocaleString('en-US')} {settings.currency}</b>
                </div>
                <div>
                  <span className="text-slate-600">المتبقي للتسليم:</span>{' '}
                  <b className="font-mono text-rose-700 font-black">
                    {(workOrder.remainingAmount ?? Math.max(0, (workOrder.totalAmount ?? workOrder.price) - (workOrder.deposit || 0))).toLocaleString('en-US')} {settings.currency}
                  </b>
                </div>
              </div>

              {workOrder.notes && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded text-amber-900 text-[11px]">
                  <b>تعليمات فنية لقسم الطباعة والتجليد:</b> {workOrder.notes}
                </div>
              )}
            </div>
          )}

          <div className="pt-8 border-t border-slate-300 grid grid-cols-3 text-center text-xs text-slate-600">
            <div>
              <div className="font-bold text-slate-900">توقيع المستلم / العميل</div>
              <div className="mt-8 border-b border-dashed border-slate-400 w-32 mx-auto"></div>
            </div>
            <div>
              <div className="font-bold text-slate-900">مسؤول الجودة والفرز</div>
              <div className="mt-8 border-b border-dashed border-slate-400 w-32 mx-auto"></div>
            </div>
            <div>
              <div className="font-bold text-slate-900">إدارة المطبعة</div>
              <div className="mt-8 border-b border-dashed border-slate-400 w-32 mx-auto"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
