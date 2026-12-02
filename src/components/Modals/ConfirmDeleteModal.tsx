import React from 'react';
import { AlertTriangle, Trash2, X, ShieldCheck } from 'lucide-react';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  itemName?: string;
  itemTypeLabel?: string;
  details?: string;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  itemName,
  itemTypeLabel = 'العنصر',
  details,
}) => {
  const [isDeleting, setIsDeleting] = React.useState(false);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      console.error('Delete action failed:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 liquid-glass-scrim animate-in fade-in duration-200">
      <div className="relative w-full max-w-md liquid-glass-modal rounded-3xl overflow-hidden text-right">
        <div className="p-5 border-b border-slate-300/60 dark:border-slate-800 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                تأكيد حذف {itemTypeLabel} نهائياً من النظام
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isDeleting}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-500/10 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {itemName && (
            <div className="p-3.5 rounded-xl liquid-glass-inset">
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                سيتم حذف {itemTypeLabel}:
              </div>
              <div className="text-sm font-bold text-rose-700 dark:text-rose-300 font-mono">
                {itemName}
              </div>
              {details && (
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  {details}
                </div>
              )}
            </div>
          )}

          <div className="flex items-start gap-2.5 p-3 rounded-xl liquid-glass-inset border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs leading-relaxed">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div>
              <strong>حماية أمان البيانات مفعلة:</strong> لن يتم حذف أي شيء تلقائياً دون تأكيدك.
              يقوم النظام بأخذ نقطة استرجاع احتياطية تلقائياً قبل الحذف لضمان عدم ضياع أي بيانات بالخطأ.
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-300/60 dark:border-slate-800 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2 rounded-xl text-xs font-semibold liquid-btn-glass cursor-pointer disabled:opacity-50"
          >
            إلغاء الأمر
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isDeleting}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 transition-all shadow-lg shadow-rose-950/40 cursor-pointer disabled:opacity-60"
          >
            <Trash2 className="w-4 h-4" />
            <span>{isDeleting ? 'جاري الحذف الآمن وتأكيد المعاملة...' : 'نعم، قم بالحذف الآن'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
