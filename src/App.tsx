import React, { useState, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { BackgroundProvider } from './context/BackgroundContext';
import { GlassThemeProvider } from './context/GlassThemeContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { AnalyticsView } from './components/AnalyticsView';
import { CalculatorView } from './components/CalculatorView';
import { WorkOrdersView } from './components/WorkOrdersView';
import { InvoicesView } from './components/InvoicesView';
import { ExpensesView } from './components/ExpensesView';
import { CustomersView } from './components/CustomersView';
import { InventoryView } from './components/InventoryView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { NewWorkOrderModal } from './components/Modals/NewWorkOrderModal';
import { NewInvoiceModal } from './components/Modals/NewInvoiceModal';
import { NewExpenseModal } from './components/Modals/NewExpenseModal';
import { NewCustomerModal } from './components/Modals/NewCustomerModal';
import { NewInventoryItemModal } from './components/Modals/NewInventoryItemModal';
import { PrintDocumentModal } from './components/Modals/PrintDocumentModal';
import { ImportBackupModal } from './components/ImportBackupModal';
import { DesktopAppModal } from './components/DesktopAppModal';
import { Invoice, WorkOrder } from './types';
import { ModernRiverWaves } from './components/ModernRiverWaves';
import { AlertTriangle } from 'lucide-react';

const MainAppContent: React.FC = () => {
  const { activeTab, settings, isHydrated, storageError } = useApp();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Modals state
  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false);
  const [newOrderCustomerId, setNewOrderCustomerId] = useState<string | undefined>(undefined);
  const [isNewInvoiceOpen, setIsNewInvoiceOpen] = useState(false);
  const [isNewExpenseOpen, setIsNewExpenseOpen] = useState(false);
  const [isNewCustomerOpen, setIsNewCustomerOpen] = useState(false);
  const [isNewInventoryOpen, setIsNewInventoryOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isDesktopModalOpen, setIsDesktopModalOpen] = useState(false);

  // Print Modal state
  const [printInvoice, setPrintInvoice] = useState<Invoice | null>(null);
  const [printWorkOrder, setPrintWorkOrder] = useState<WorkOrder | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const handleOpenPrintInvoice = (inv: Invoice) => {
    setPrintInvoice(inv);
    setPrintWorkOrder(null);
    setIsPrintModalOpen(true);
  };

  const handleOpenPrintWorkOrder = (wo: WorkOrder) => {
    setPrintWorkOrder(wo);
    setPrintInvoice(null);
    setIsPrintModalOpen(true);
  };

  // Desktop Workstation Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;

      if (e.key === 'Escape') {
        setIsNewOrderOpen(false);
        setIsNewInvoiceOpen(false);
        setIsNewExpenseOpen(false);
        setIsNewCustomerOpen(false);
        setIsNewInventoryOpen(false);
        setIsImportModalOpen(false);
        setIsDesktopModalOpen(false);
        setIsPrintModalOpen(false);
        return;
      }

      if (e.altKey && !isInput) {
        if (e.key === 'n' || e.key === 'N') {
          e.preventDefault();
          setIsNewOrderOpen(true);
        } else if (e.key === 'i' || e.key === 'I') {
          e.preventDefault();
          setIsNewInvoiceOpen(true);
        } else if (e.key === 'e' || e.key === 'E') {
          e.preventDefault();
          setIsNewExpenseOpen(true);
        } else if (e.key === 'c' || e.key === 'C') {
          e.preventDefault();
          setIsNewCustomerOpen(true);
        } else if (e.key === 'd' || e.key === 'D') {
          e.preventDefault();
          setIsDesktopModalOpen(true);
        }
      }

      if (e.key === 'F1') {
        e.preventDefault();
        setIsDesktopModalOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const isLight = settings.theme === 'light';

  return (
    <div
      className={`min-h-screen flex flex-row overflow-x-hidden transition-colors duration-300 relative ${
        isLight ? 'theme-light text-slate-900' : 'theme-dark text-slate-100'
      }`}
    >
      {/* Living Animated River & Waves Background */}
      <ModernRiverWaves />

      {/* Sidebar Navigation */}
      <Sidebar
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onOpenDesktopApp={() => setIsDesktopModalOpen(true)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <Header
          onToggleMobile={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
          onOpenNewOrder={() => setIsNewOrderOpen(true)}
          onOpenNewInvoice={() => setIsNewInvoiceOpen(true)}
          onOpenNewExpense={() => setIsNewExpenseOpen(true)}
          onOpenImportBackup={() => setIsImportModalOpen(true)}
          onOpenDesktopApp={() => setIsDesktopModalOpen(true)}
        />

        {/* Safety Warning Banner if Storage hydration error occurred */}
        {storageError && (
          <div className="mx-4 lg:mx-6 mt-4 p-3.5 rounded-2xl liquid-glass-card border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-200 text-xs flex items-center gap-2.5 animate-in fade-in">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <div className="flex-1 font-medium leading-relaxed">
              <strong>تنبيه أمان البيانات:</strong> {storageError}
            </div>
          </div>
        )}

        <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && <DashboardView />}
          {activeTab === 'analytics' && <AnalyticsView />}
          {activeTab === 'calculator' && <CalculatorView />}
          {activeTab === 'work-orders' && (
            <WorkOrdersView
              onOpenNewOrder={() => setIsNewOrderOpen(true)}
              onPrintJobTicket={handleOpenPrintWorkOrder}
            />
          )}
          {activeTab === 'invoices' && (
            <InvoicesView
              onOpenNewInvoice={() => setIsNewInvoiceOpen(true)}
              onPrintInvoice={handleOpenPrintInvoice}
            />
          )}
          {activeTab === 'expenses' && (
            <ExpensesView onOpenNewExpense={() => setIsNewExpenseOpen(true)} />
          )}
          {activeTab === 'customers' && (
            <CustomersView
              onOpenNewCustomer={() => setIsNewCustomerOpen(true)}
              onOpenNewOrderForCustomer={(cId) => {
                setNewOrderCustomerId(cId);
                setIsNewOrderOpen(true);
              }}
            />
          )}
          {activeTab === 'inventory' && (
            <InventoryView onOpenNewItem={() => setIsNewInventoryOpen(true)} />
          )}
          {activeTab === 'reports' && <ReportsView />}
          {activeTab === 'settings' && <SettingsView />}
        </main>

        {/* Footer */}
        <footer className="mt-auto border-t liquid-glass-chrome py-3 px-6 text-center text-xs text-slate-600 dark:text-slate-400 no-print">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 max-w-7xl mx-auto">
            <div className="flex items-center gap-3">
              <span>© {new Date().getFullYear()} {settings.pressName} — جميع الحقوق محفوظة</span>
              <button
                onClick={() => setIsDesktopModalOpen(true)}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-xl liquid-btn-glass text-[11px] text-cyan-700 dark:text-cyan-300 font-semibold transition-colors cursor-pointer"
              >
                <span className={`w-2 h-2 rounded-full ${isHydrated ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                <span>
                  {isHydrated ? 'محرك الحفظ فائق السعة (IndexedDB) نشط · محمي' : 'جاري فحص وتأمين البيانات...'}
                </span>
              </button>
            </div>
            <div className="text-slate-600 dark:text-slate-400 font-mono text-[11px]" dir="ltr">
              الإدارة: {settings.managerName} · {settings.managerPhone}
            </div>
          </div>
        </footer>
      </div>

      {/* Modals */}
      <NewWorkOrderModal
        isOpen={isNewOrderOpen}
        initialCustomerId={newOrderCustomerId}
        onClose={() => {
          setIsNewOrderOpen(false);
          setNewOrderCustomerId(undefined);
        }}
      />
      <NewInvoiceModal
        isOpen={isNewInvoiceOpen}
        onClose={() => setIsNewInvoiceOpen(false)}
      />
      <NewExpenseModal
        isOpen={isNewExpenseOpen}
        onClose={() => setIsNewExpenseOpen(false)}
      />
      <NewCustomerModal
        isOpen={isNewCustomerOpen}
        onClose={() => setIsNewCustomerOpen(false)}
      />
      <NewInventoryItemModal
        isOpen={isNewInventoryOpen}
        onClose={() => setIsNewInventoryOpen(false)}
      />
      <PrintDocumentModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        invoice={printInvoice}
        workOrder={printWorkOrder}
      />
      <ImportBackupModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
      />
      <DesktopAppModal
        isOpen={isDesktopModalOpen}
        onClose={() => setIsDesktopModalOpen(false)}
      />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <BackgroundProvider>
        <GlassThemeProvider>
          <MainAppContent />
        </GlassThemeProvider>
      </BackgroundProvider>
    </AppProvider>
  );
}
