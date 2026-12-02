import React, { useState, useMemo } from 'react';
import {
  FileText,
  Plus,
  Search,
  Filter,
  Printer,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Invoice } from '../types';
import { ConfirmDeleteModal } from './Modals/ConfirmDeleteModal';

interface InvoicesViewProps {
  onOpenNewInvoice: () => void;
  onPrintInvoice: (invoice: Invoice) => void;
}

export const InvoicesView: React.FC<InvoicesViewProps> = ({
  onOpenNewInvoice,
  onPrintInvoice,
}) => {
  const { invoices, searchQuery, formatCurrency, updateInvoice, deleteInvoice } = useApp();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [invoiceToDelete, setInvoiceToDelete] = useState<Invoice | null>(null);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const matchSearch =
        searchQuery.trim() === '' ||
        inv.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        inv.customerName.toLowerCase().includes(searchQuery.toLowerCase());

      const matchStatus = statusFilter === 'all' || inv.paymentStatus === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [invoices, searchQuery, statusFilter]);

  const handleQuickPayRemaining = async (inv: Invoice) => {
    if (inv.remainingAmount <= 0) return;
    await updateInvoice(inv.id, {
      paidAmount: inv.total,
      remainingAmount: 0,
      paymentStatus: 'paid',
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-emerald-950/30 via-slate-900 to-slate-900 border border-emerald-500/30 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <FileText className="w-6 h-6 text-emerald-400" />
            <h1 className="text-xl md:text-2xl font-black text-white">
              الوارد والمبيعات والفواتير
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold font-mono">
              {filteredInvoices.length} فاتورة
            </span>
          </div>
          <p className="text-xs md:text-sm text-slate-400 mt-1">
            إدارة فواتير المبيعات، تحصيل الدفعات، متابعة المبالغ المتبقية، وطباعة سندات القبض
          </p>
        </div>

        <button
          onClick={onOpenNewInvoice}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-black text-xs md:text-sm shadow-md shadow-emerald-500/20 transition-all self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>إصدار فاتورة جديدة</span>
        </button>
      </div>

      <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-slate-400 font-semibold">حالة التحصيل:</span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-slate-700 text-white font-bold'
                  : 'text-slate-400 hover:text-white bg-slate-800/40'
              }`}
            >
              الكل
            </button>
            <button
              onClick={() => setStatusFilter('paid')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                statusFilter === 'paid'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold'
                  : 'text-slate-400 hover:text-white bg-slate-800/40'
              }`}
            >
              مسددة بالكامل
            </button>
            <button
              onClick={() => setStatusFilter('partial')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                statusFilter === 'partial'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold'
                  : 'text-slate-400 hover:text-white bg-slate-800/40'
              }`}
            >
              دفعات جزئية / متبقي
            </button>
            <button
              onClick={() => setStatusFilter('unpaid')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                statusFilter === 'unpaid'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold'
                  : 'text-slate-400 hover:text-white bg-slate-800/40'
              }`}
            >
              غير مسددة
            </button>
          </div>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl overflow-x-auto">
        <table className="w-full text-right text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400">
              <th className="pb-3 pr-2 font-semibold">رقم الفاتورة</th>
              <th className="pb-3 font-semibold">العميل والتفاصيل</th>
              <th className="pb-3 font-semibold">تاريخ الفاتورة</th>
              <th className="pb-3 font-semibold">إجمالي المبلغ</th>
              <th className="pb-3 font-semibold">المسدد نقداً</th>
              <th className="pb-3 font-semibold">المتبقي آجل</th>
              <th className="pb-3 font-semibold">حالة الدفع</th>
              <th className="pb-3 pl-2 font-semibold text-center">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {filteredInvoices.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-400">
                  لا توجد فواتير مطابقة لبحثك.
                </td>
              </tr>
            ) : (
              filteredInvoices.map((inv) => {
                const isPaid = inv.paymentStatus === 'paid';
                const isPartial = inv.paymentStatus === 'partial';

                return (
                  <tr key={inv.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 pr-2 font-mono font-bold text-cyan-400">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-3.5">
                      <div className="font-bold text-slate-100">{inv.customerName}</div>
                      <div className="text-[11px] text-slate-400 truncate max-w-xs">
                        {inv.items[0]?.description || 'طباعة وتوريد'}
                      </div>
                    </td>
                    <td className="py-3.5 font-mono text-slate-300">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>{inv.date}</span>
                      </div>
                    </td>
                    <td className="py-3.5 font-mono font-bold text-slate-100 text-sm">
                      {formatCurrency(inv.total)}
                    </td>
                    <td className="py-3.5 font-mono font-bold text-emerald-400">
                      {formatCurrency(inv.paidAmount)}
                    </td>
                    <td className="py-3.5 font-mono font-bold">
                      {inv.remainingAmount > 0 ? (
                        <span className="text-amber-400">{formatCurrency(inv.remainingAmount)}</span>
                      ) : (
                        <span className="text-slate-500 font-normal">خالص</span>
                      )}
                    </td>
                    <td className="py-3.5">
                      {isPaid ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>خالص تماماً</span>
                        </span>
                      ) : isPartial ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          <Clock className="w-3 h-3" />
                          <span>دفعة جزئية</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                          <AlertCircle className="w-3 h-3" />
                          <span>غير مسدد</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 pl-2 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {inv.remainingAmount > 0 && (
                          <button
                            onClick={() => handleQuickPayRemaining(inv)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-bold border border-emerald-500/30 text-[11px] transition-all cursor-pointer"
                            title="تحصيل المبلغ المتبقي بالكامل"
                          >
                            سداد المتبقي
                          </button>
                        )}
                        <button
                          onClick={() => onPrintInvoice(inv)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                          title="طباعة الفاتورة"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setInvoiceToDelete(inv)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title="حذف الفاتورة"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDeleteModal
        isOpen={!!invoiceToDelete}
        onClose={() => setInvoiceToDelete(null)}
        onConfirm={async () => {
          if (invoiceToDelete) {
            await deleteInvoice(invoiceToDelete.id);
            setInvoiceToDelete(null);
          }
        }}
        title="تأكيد حذف الفاتورة"
        itemTypeLabel="الفاتورة"
        itemName={invoiceToDelete ? `${invoiceToDelete.invoiceNumber} - ${invoiceToDelete.customerName}` : ''}
        details={invoiceToDelete ? `المبلغ الكلي: ${formatCurrency(invoiceToDelete.total)}` : ''}
      />
    </div>
  );
};
