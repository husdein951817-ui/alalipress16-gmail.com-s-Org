import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  AppSettings,
  Customer,
  Expense,
  InventoryItem,
  Invoice,
  JobStatus,
  NavTab,
  PressConsumables,
  SmartAlert,
  WorkOrder,
} from '../types';
import {
  initialConsumables,
  initialCustomers,
  initialExpenses,
  initialInventory,
  initialInvoices,
  initialSettings,
  initialWorkOrders,
} from '../data/initialData';
import {
  BackupSnapshotRecord,
  getStorageMetrics,
  idbDeleteItem,
  idbDeleteSnapshot,
  idbLoadArray,
  idbLoadMeta,
  idbLoadSnapshots,
  idbPutItem,
  idbSaveArray,
  idbSaveMeta,
  idbSaveSnapshot,
  reconcileRecordSets,
  requestPersistentStorage,
  StorageMetrics,
} from '../utils/db';

export interface AppContextType {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  invoices: Invoice[];
  expenses: Expense[];
  workOrders: WorkOrder[];
  customers: Customer[];
  inventory: InventoryItem[];
  settings: AppSettings;
  smartAlerts: SmartAlert[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  formatCurrency: (amount: number) => string;
  
  // Storage hydration & safety state
  isHydrated: boolean;
  storageError: string | null;

  // Invoices
  addInvoice: (invoice: Omit<Invoice, 'id' | 'invoiceNumber'>) => Promise<Invoice>;
  updateInvoice: (id: string, invoice: Partial<Invoice>) => Promise<void>;
  deleteInvoice: (id: string) => Promise<void>;

  // Expenses
  addExpense: (expense: Omit<Expense, 'id' | 'expenseNumber'>) => Promise<Expense>;
  updateExpense: (id: string, expense: Partial<Expense>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;

  // Work Orders
  addWorkOrder: (order: Omit<WorkOrder, 'id' | 'orderNumber'>) => Promise<WorkOrder>;
  updateWorkOrder: (id: string, order: Partial<WorkOrder>) => Promise<void>;
  deleteWorkOrder: (id: string) => Promise<void>;
  updateJobStatus: (id: string, status: JobStatus) => Promise<void>;
  updateJobProgress: (id: string, progress: number) => Promise<void>;
  deliverWorkOrder: (id: string, deliveryPaidAmount: number, paymentMethod?: string, notes?: string) => Promise<void>;

  // Customers
  addCustomer: (customer: Omit<Customer, 'id' | 'totalOrders' | 'totalSpent' | 'currentBalance' | 'createdAt'>) => Promise<Customer>;
  updateCustomer: (id: string, customer: Partial<Customer>) => Promise<void>;
  deleteCustomer: (id: string) => Promise<void>;
  settleCustomerBalance: (id: string, amount: number) => Promise<void>;

  // Inventory
  addInventoryItem: (item: Omit<InventoryItem, 'id'>) => Promise<InventoryItem>;
  updateStock: (id: string, delta: number, reason: string) => Promise<void>;
  deleteInventoryItem: (id: string) => Promise<void>;

  // Consumables (Inks, Alcohol, Cleaner, Plate Gum)
  consumables: PressConsumables;
  updateConsumable: (key: keyof PressConsumables, delta: number) => void;
  setConsumableExact: (key: keyof PressConsumables, value: number) => void;

  // Settings & Reset & Backup
  updateSettings: (newSettings: Partial<AppSettings>) => void;
  setTheme: (theme: AppSettings['theme']) => void;
  toggleTheme: () => void;
  resetToSampleData: () => Promise<void>;
  clearAllData: () => Promise<void>;
  importBackupData: (rawJson: any, mode?: 'replace' | 'merge') => Promise<{
    invoicesCount: number;
    expensesCount: number;
    workOrdersCount: number;
    customersCount: number;
    inventoryCount: number;
  }>;

  // High-Capacity Storage & Rollback Protection
  snapshots: BackupSnapshotRecord[];
  storageMetrics: StorageMetrics | null;
  refreshStorageMetrics: () => Promise<void>;
  takeRollbackSnapshot: (title: string, reason?: BackupSnapshotRecord['reason']) => Promise<void>;
  restoreRollbackSnapshot: (snapshotId: string) => Promise<boolean>;
  deleteRollbackSnapshot: (snapshotId: string) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  INVOICES: 'press_acc_invoices_v3',
  EXPENSES: 'press_acc_expenses_v3',
  WORK_ORDERS: 'press_acc_work_orders_v3',
  CUSTOMERS: 'press_acc_customers_v3',
  INVENTORY: 'press_acc_inventory_v3',
  CONSUMABLES: 'press_acc_consumables_v3',
  SETTINGS: 'press_acc_settings_v3',
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [snapshots, setSnapshots] = useState<BackupSnapshotRecord[]>([]);
  const [storageMetrics, setStorageMetrics] = useState<StorageMetrics | null>(null);

  // Hydration protection flags
  const [isHydrated, setIsHydrated] = useState(false);
  const isHydratedRef = useRef(false);
  const isHydratingRef = useRef(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  // Primary state stores
  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices);
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(initialWorkOrders);
  const [customers, setCustomers] = useState<Customer[]>(initialCustomers);
  const [inventory, setInventory] = useState<InventoryItem[]>(initialInventory);
  const [consumables, setConsumables] = useState<PressConsumables>(initialConsumables);
  const [settings, setSettings] = useState<AppSettings>(initialSettings);
  const [smartAlerts, setSmartAlerts] = useState<SmartAlert[]>([]);

  // Safe localStorage helper - acts as secondary cache without crashing or throwing
  const safeLocalStorageSet = (key: string, value: string) => {
    try {
      // High-volume performance guard: Prevent blocking main thread or throwing quota exceptions
      // if dataset exceeds 2.5MB. IndexedDB handles full unlimited storage.
      if (value.length > 2.5 * 1024 * 1024) {
        return;
      }
      localStorage.setItem(key, value);
    } catch (e) {
      console.warn(`[storage] LocalStorage write deferred for ${key}:`, e);
    }
  };

  const safeLocalStorageGet = <T,>(key: string): T | null => {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  };

  // 1. Initial Load: Protected Hydration & Safe Reconciliation between IndexedDB and LocalStorage
  useEffect(() => {
    if (isHydratedRef.current || isHydratingRef.current) return;
    isHydratingRef.current = true;

    let isMounted = true;

    const hydrateStorage = async () => {
      try {
        requestPersistentStorage().catch(() => {});

        // Load IndexedDB records
        const [
          idbInvoices,
          idbExpenses,
          idbWorkOrders,
          idbCustomers,
          idbInventory,
          idbConsumables,
          idbSettings,
          idbSnapshots,
        ] = await Promise.all([
          idbLoadArray<Invoice>('invoices'),
          idbLoadArray<Expense>('expenses'),
          idbLoadArray<WorkOrder>('work_orders'),
          idbLoadArray<Customer>('customers'),
          idbLoadArray<InventoryItem>('inventory'),
          idbLoadMeta<PressConsumables>('consumables'),
          idbLoadMeta<AppSettings>('settings'),
          idbLoadSnapshots(),
        ]);

        if (!isMounted) return;

        // Load fallback records from LocalStorage for seamless reconciliation
        const localInvoices = safeLocalStorageGet<Invoice[]>(STORAGE_KEYS.INVOICES) || [];
        const localExpenses = safeLocalStorageGet<Expense[]>(STORAGE_KEYS.EXPENSES) || [];
        const localWorkOrders = safeLocalStorageGet<WorkOrder[]>(STORAGE_KEYS.WORK_ORDERS) || [];
        const localCustomers = safeLocalStorageGet<Customer[]>(STORAGE_KEYS.CUSTOMERS) || [];
        const localInventory = safeLocalStorageGet<InventoryItem[]>(STORAGE_KEYS.INVENTORY) || [];
        const localConsumables = safeLocalStorageGet<PressConsumables>(STORAGE_KEYS.CONSUMABLES);
        const localSettings = safeLocalStorageGet<AppSettings>(STORAGE_KEYS.SETTINGS);

        // Reconcile datasets using timestamp and structural analysis: NO records from EITHER storage are lost
        const mergedInvoices = reconcileRecordSets(idbInvoices, localInvoices);
        const mergedExpenses = reconcileRecordSets(idbExpenses, localExpenses);
        const mergedWorkOrders = reconcileRecordSets(idbWorkOrders, localWorkOrders);
        const mergedCustomers = reconcileRecordSets(idbCustomers, localCustomers);
        const mergedInventory = reconcileRecordSets(idbInventory, localInventory);
        const activeConsumables = idbConsumables || localConsumables || initialConsumables;
        const activeSettings = idbSettings || localSettings || initialSettings;

        // Populate React State safely
        setInvoices(mergedInvoices);
        setExpenses(mergedExpenses);
        setWorkOrders(mergedWorkOrders);
        setCustomers(mergedCustomers);
        setInventory(mergedInventory);
        setConsumables(activeConsumables);
        setSettings({
          ...activeSettings,
          managerName: 'حسين حافظ',
          managerPhone: '07726669161',
        });
        if (idbSnapshots && idbSnapshots.length > 0) {
          setSnapshots(idbSnapshots);
        }

        // Sync reconciled data back to IndexedDB so both storages are unified
        if (mergedInvoices.length > 0) await idbSaveArray('invoices', mergedInvoices);
        if (mergedExpenses.length > 0) await idbSaveArray('expenses', mergedExpenses);
        if (mergedWorkOrders.length > 0) await idbSaveArray('work_orders', mergedWorkOrders);
        if (mergedCustomers.length > 0) await idbSaveArray('customers', mergedCustomers);
        if (mergedInventory.length > 0) await idbSaveArray('inventory', mergedInventory);

        // Load storage metrics
        const metrics = await getStorageMetrics();
        if (isMounted) setStorageMetrics(metrics);

        // Mark hydration as completely successful
        isHydratedRef.current = true;
        setIsHydrated(true);
        setStorageError(null);
      } catch (err: any) {
        console.error('[storage] Critical Hydration Failure:', err);
        if (isMounted) {
          setStorageError('تعذر قراءة بيانات التخزين بأمان. تم تجميد الحفظ التلقائي لحماية سجلاتك من الاستبدال.');
        }
      } finally {
        isHydratingRef.current = false;
      }
    };

    hydrateStorage();

    return () => {
      isMounted = false;
    };
  }, []);

  const refreshStorageMetrics = async () => {
    try {
      const m = await getStorageMetrics();
      setStorageMetrics(m);
      const snaps = await idbLoadSnapshots();
      setSnapshots(snaps);
    } catch (e) {
      console.warn('Refresh storage metrics error:', e);
    }
  };

  // 2. Protected LocalStorage Cache Sync (only runs after complete hydration with debouncing)
  useEffect(() => {
    if (!isHydratedRef.current) return;
    const timer = setTimeout(() => {
      try {
        safeLocalStorageSet(STORAGE_KEYS.INVOICES, JSON.stringify(invoices));
      } catch (e) {
        console.warn('Deferred invoices sync error:', e);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [invoices]);

  useEffect(() => {
    if (!isHydratedRef.current) return;
    const timer = setTimeout(() => {
      try {
        safeLocalStorageSet(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
      } catch (e) {
        console.warn('Deferred expenses sync error:', e);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [expenses]);

  useEffect(() => {
    if (!isHydratedRef.current) return;
    const timer = setTimeout(() => {
      try {
        safeLocalStorageSet(STORAGE_KEYS.WORK_ORDERS, JSON.stringify(workOrders));
      } catch (e) {
        console.warn('Deferred workOrders sync error:', e);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [workOrders]);

  useEffect(() => {
    if (!isHydratedRef.current) return;
    const timer = setTimeout(() => {
      try {
        safeLocalStorageSet(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
      } catch (e) {
        console.warn('Deferred customers sync error:', e);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [customers]);

  useEffect(() => {
    if (!isHydratedRef.current) return;
    const timer = setTimeout(() => {
      try {
        safeLocalStorageSet(STORAGE_KEYS.INVENTORY, JSON.stringify(inventory));
      } catch (e) {
        console.warn('Deferred inventory sync error:', e);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [inventory]);

  useEffect(() => {
    if (!isHydratedRef.current) return;
    idbSaveMeta('consumables', consumables).catch(() => {});
    safeLocalStorageSet(STORAGE_KEYS.CONSUMABLES, JSON.stringify(consumables));
  }, [consumables]);

  useEffect(() => {
    if (!isHydratedRef.current) return;
    idbSaveMeta('settings', settings).catch(() => {});
    safeLocalStorageSet(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }, [settings]);

  // Apply theme class to document element
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
  }, [settings.theme]);

  // Rollback Snapshot functions (Automatic protection against accidental deletes)
  const takeRollbackSnapshot = async (
    title: string,
    reason: BackupSnapshotRecord['reason'] = 'manual'
  ) => {
    const snapshot: BackupSnapshotRecord = {
      id: `snap-${Date.now()}`,
      timestamp: new Date().toISOString(),
      title,
      reason,
      invoicesCount: invoices.length,
      expensesCount: expenses.length,
      workOrdersCount: workOrders.length,
      customersCount: customers.length,
      inventoryCount: inventory.length,
      data: {
        invoices: [...invoices],
        expenses: [...expenses],
        workOrders: [...workOrders],
        customers: [...customers],
        inventory: [...inventory],
        consumables: { ...consumables },
        settings: { ...settings },
      },
    };

    await idbSaveSnapshot(snapshot);
    const updated = await idbLoadSnapshots();
    setSnapshots(updated);
  };

  const restoreRollbackSnapshot = async (snapshotId: string): Promise<boolean> => {
    const snap = snapshots.find((s) => s.id === snapshotId);
    if (!snap || !snap.data) return false;

    // First take a pre-restore safety snapshot of the current state
    await takeRollbackSnapshot(`نقطة أمان قبل استرجاع: ${snap.title}`, 'auto');

    // Restore state
    if (Array.isArray(snap.data.invoices)) {
      setInvoices(snap.data.invoices);
      await idbSaveArray('invoices', snap.data.invoices, { allowEmptyWipe: true, allowDeleteMissing: true });
    }
    if (Array.isArray(snap.data.expenses)) {
      setExpenses(snap.data.expenses);
      await idbSaveArray('expenses', snap.data.expenses, { allowEmptyWipe: true, allowDeleteMissing: true });
    }
    if (Array.isArray(snap.data.workOrders)) {
      setWorkOrders(snap.data.workOrders);
      await idbSaveArray('work_orders', snap.data.workOrders, { allowEmptyWipe: true, allowDeleteMissing: true });
    }
    if (Array.isArray(snap.data.customers)) {
      setCustomers(snap.data.customers);
      await idbSaveArray('customers', snap.data.customers, { allowEmptyWipe: true, allowDeleteMissing: true });
    }
    if (Array.isArray(snap.data.inventory)) {
      setInventory(snap.data.inventory);
      await idbSaveArray('inventory', snap.data.inventory, { allowEmptyWipe: true, allowDeleteMissing: true });
    }
    if (snap.data.consumables) {
      setConsumables(snap.data.consumables);
      await idbSaveMeta('consumables', snap.data.consumables);
    }
    if (snap.data.settings) {
      const restSettings = {
        ...snap.data.settings,
        managerName: 'حسين حافظ',
        managerPhone: '07726669161',
      };
      setSettings(restSettings);
      await idbSaveMeta('settings', restSettings);
    }

    return true;
  };

  const deleteRollbackSnapshot = async (snapshotId: string) => {
    await idbDeleteSnapshot(snapshotId);
    const updated = await idbLoadSnapshots();
    setSnapshots(updated);
  };

  // Generate Smart Alerts
  useEffect(() => {
    const alerts: SmartAlert[] = [];
    const today = new Date().toISOString().split('T')[0];

    inventory.forEach((item) => {
      if (item.currentStock <= item.minThreshold) {
        alerts.push({
          id: `low-stock-${item.id}`,
          type: 'inventory',
          title: `نقص في المخزون: ${item.name}`,
          message: `الرصيد الحالي (${item.currentStock} ${item.unit}) وصل أو قل عن حد الأمان (${item.minThreshold} ${item.unit}). يرجى طلب توريد.`,
          severity: item.currentStock === 0 ? 'high' : 'medium',
          date: today,
          linkTab: 'inventory',
        });
      }
    });

    if (consumables.cyanCans < 2) {
      alerts.push({
        id: 'low-cyan',
        type: 'inventory',
        title: 'نقص حبر أزرق Cyan أوفست',
        message: `المتبقي ${consumables.cyanCans} علبة فقط. يُرجى التجهيز قبل بدء طلبيات الطبع الكبيرة.`,
        severity: 'high',
        date: today,
        linkTab: 'inventory',
      });
    }

    if (consumables.alcoholJugs < 2) {
      alerts.push({
        id: 'low-alcohol',
        type: 'inventory',
        title: 'نقص كحول ترطيب أوفست IPA',
        message: `المتبقي ${consumables.alcoholJugs} دبة كحول فقط في المخزن.`,
        severity: 'medium',
        date: today,
        linkTab: 'inventory',
      });
    }

    workOrders.forEach((wo) => {
      if (wo.status !== 'delivered' && wo.deliveryDate < today) {
        alerts.push({
          id: `overdue-wo-${wo.id}`,
          type: 'deadline',
          title: `تأخر موعد تسليم طلب: ${wo.orderNumber}`,
          message: `الطلب الخاص بالعميل (${wo.customerName}) كان موعد تسليمه ${wo.deliveryDate}. الحالة الحالية: ${wo.status}`,
          severity: 'high',
          date: today,
          linkTab: 'work-orders',
        });
      }
    });

    customers.forEach((cust) => {
      if (cust.currentBalance > 1000000) {
        alerts.push({
          id: `high-debt-${cust.id}`,
          type: 'debt',
          title: `مستحقات معلقة مرتفعة`,
          message: `العميل (${cust.name}) لديه رصيد آجل مستحق بقيمة ${formatCurrency(cust.currentBalance)}.`,
          severity: 'medium',
          date: today,
          linkTab: 'customers',
        });
      }
    });

    setSmartAlerts(alerts);
  }, [inventory, workOrders, customers, consumables]);

  const formatCurrency = (amount: number): string => {
    return `${Math.round(amount).toLocaleString('en-US')} ${settings.currency}`;
  };

  // ==========================================
  // ACTION METHODS WITH DIRECT TRANSACTION COMMIT
  // ==========================================

  const addInvoice = async (invoiceData: Omit<Invoice, 'id' | 'invoiceNumber'>): Promise<Invoice> => {
    if (!isHydratedRef.current) {
      throw new Error('النظام قيد التهيئة الآمنة للبيانات. يرجى الانتظار ثانية قبل الحفظ.');
    }

    const nextNum = invoices.length + 90;
    const nowIso = new Date().toISOString();
    const newInvoice: Invoice = {
      ...invoiceData,
      id: `inv-${Date.now()}`,
      invoiceNumber: `INV-2026-${String(nextNum).padStart(3, '0')}`,
      updatedAt: nowIso,
    };

    // 1. Direct durable commit of new invoice to IndexedDB FIRST!
    await idbPutItem('invoices', newInvoice);

    // 2. Link work order if specified (avoids double debt later)
    let linkedWoToUpdate: WorkOrder | undefined;
    if (invoiceData.workOrderId) {
      const wo = workOrders.find((w) => w.id === invoiceData.workOrderId);
      if (wo) {
        linkedWoToUpdate = {
          ...wo,
          hasInvoice: true,
          invoiceId: newInvoice.id,
          updatedAt: nowIso,
        };
        await idbPutItem('work_orders', linkedWoToUpdate);
      }
    }

    // 3. Update customer stats & persist with durable commit
    let targetCustToUpdate: Customer | undefined;
    const cust = customers.find((c) => c.id === invoiceData.customerId);
    if (cust) {
      targetCustToUpdate = {
        ...cust,
        totalOrders: cust.totalOrders + 1,
        totalSpent: cust.totalSpent + invoiceData.total,
        currentBalance: cust.currentBalance + invoiceData.remainingAmount,
        updatedAt: nowIso,
      };
      await idbPutItem('customers', targetCustToUpdate);
    }

    // 4. Update React state AFTER all persistent writes succeed
    setInvoices((prev) => [newInvoice, ...prev]);
    if (linkedWoToUpdate) {
      setWorkOrders((prev) =>
        prev.map((wo) => (wo.id === linkedWoToUpdate!.id ? linkedWoToUpdate! : wo))
      );
    }
    if (targetCustToUpdate) {
      setCustomers((prev) =>
        prev.map((c) => (c.id === targetCustToUpdate!.id ? targetCustToUpdate! : c))
      );
    }

    return newInvoice;
  };

  const updateInvoice = async (id: string, updated: Partial<Invoice>) => {
    if (!isHydratedRef.current) {
      throw new Error('النظام قيد التهيئة الآمنة للبيانات.');
    }
    const existing = invoices.find((i) => i.id === id);
    if (!existing) return;

    const merged: Invoice = {
      ...existing,
      ...updated,
      updatedAt: new Date().toISOString(),
    };

    // Direct durable write
    await idbPutItem('invoices', merged);

    setInvoices((prev) => prev.map((inv) => (inv.id === id ? merged : inv)));
  };

  const deleteInvoice = async (id: string) => {
    if (!isHydratedRef.current) {
      throw new Error('النظام قيد التهيئة الآمنة للبيانات.');
    }
    const target = invoices.find((i) => i.id === id);
    if (!target) return;

    await takeRollbackSnapshot(`قبل حذف فاتورة ${target.invoiceNumber || id}`, 'pre_delete');

    const nowIso = new Date().toISOString();

    // 1. If linked to a work order, release the link cleanly and commit to IndexedDB
    let unlinkedWoToSave: WorkOrder | undefined;
    if (target.workOrderId) {
      const wo = workOrders.find((w) => w.id === target.workOrderId);
      if (wo) {
        unlinkedWoToSave = {
          ...wo,
          hasInvoice: false,
          invoiceId: undefined,
          updatedAt: nowIso,
        };
        await idbPutItem('work_orders', unlinkedWoToSave);
      }
    }

    // 2. Adjust customer financial balance safely and commit to IndexedDB
    let adjCustToSave: Customer | undefined;
    const cust = customers.find((c) => c.id === target.customerId);
    if (cust) {
      adjCustToSave = {
        ...cust,
        totalOrders: Math.max(0, cust.totalOrders - 1),
        totalSpent: Math.max(0, cust.totalSpent - target.total),
        currentBalance: Math.max(0, cust.currentBalance - target.remainingAmount),
        updatedAt: nowIso,
      };
      await idbPutItem('customers', adjCustToSave);
    }

    // 3. Delete invoice record from IndexedDB with transaction oncomplete
    await idbDeleteItem('invoices', id);

    // 4. Update React state only after all database commits succeed
    if (unlinkedWoToSave) {
      setWorkOrders((prev) =>
        prev.map((wo) => (wo.id === unlinkedWoToSave!.id ? unlinkedWoToSave! : wo))
      );
    }
    if (adjCustToSave) {
      setCustomers((prev) =>
        prev.map((c) => (c.id === adjCustToSave!.id ? adjCustToSave! : c))
      );
    }
    setInvoices((prev) => prev.filter((inv) => inv.id !== id));
  };

  const addExpense = async (expenseData: Omit<Expense, 'id' | 'expenseNumber'>): Promise<Expense> => {
    if (!isHydratedRef.current) {
      throw new Error('النظام قيد التهيئة الآمنة للبيانات.');
    }
    const nextNum = expenses.length + 52;
    const nowIso = new Date().toISOString();
    const newExpense: Expense = {
      ...expenseData,
      id: `exp-${Date.now()}`,
      expenseNumber: `EXP-2026-${String(nextNum).padStart(3, '0')}`,
      updatedAt: nowIso,
    };

    // Direct durable write
    await idbPutItem('expenses', newExpense);

    setExpenses((prev) => [newExpense, ...prev]);
    return newExpense;
  };

  const updateExpense = async (id: string, updated: Partial<Expense>) => {
    if (!isHydratedRef.current) {
      throw new Error('النظام قيد التهيئة الآمنة للبيانات.');
    }
    const existing = expenses.find((e) => e.id === id);
    if (!existing) return;

    const merged: Expense = {
      ...existing,
      ...updated,
      updatedAt: new Date().toISOString(),
    };

    await idbPutItem('expenses', merged);
    setExpenses((prev) => prev.map((exp) => (exp.id === id ? merged : exp)));
  };

  const deleteExpense = async (id: string) => {
    if (!isHydratedRef.current) {
      throw new Error('النظام قيد التهيئة الآمنة للبيانات.');
    }
    const target = expenses.find((e) => e.id === id);
    await takeRollbackSnapshot(`قبل حذف مصروف ${target?.expenseNumber || id}`, 'pre_delete');

    await idbDeleteItem('expenses', id);
    setExpenses((prev) => prev.filter((exp) => exp.id !== id));
  };

  const addWorkOrder = async (orderData: Omit<WorkOrder, 'id' | 'orderNumber'>): Promise<WorkOrder> => {
    if (!isHydratedRef.current) {
      throw new Error('النظام قيد التهيئة الآمنة للبيانات.');
    }
    const nextNum = workOrders.length + 107;
    const nowIso = new Date().toISOString();
    const dep = orderData.deposit ?? 0;
    const tot = orderData.totalAmount ?? orderData.price;
    const rem = orderData.remainingAmount ?? Math.max(0, tot - dep);
    const newOrder: WorkOrder = {
      ...orderData,
      id: `wo-${Date.now()}`,
      orderNumber: `WO-2026-${String(nextNum).padStart(3, '0')}`,
      totalAmount: tot,
      deposit: dep,
      remainingAmount: rem,
      paidAmount: orderData.paidAmount ?? dep,
      updatedAt: nowIso,
      hasInvoice: false,
    };

    // Direct durable write
    await idbPutItem('work_orders', newOrder);

    setWorkOrders((prev) => [newOrder, ...prev]);
    return newOrder;
  };

  const updateWorkOrder = async (id: string, updated: Partial<WorkOrder>) => {
    if (!isHydratedRef.current) {
      throw new Error('النظام قيد التهيئة الآمنة للبيانات.');
    }
    const existing = workOrders.find((w) => w.id === id);
    if (!existing) return;

    const merged: WorkOrder = {
      ...existing,
      ...updated,
      updatedAt: new Date().toISOString(),
    };

    await idbPutItem('work_orders', merged);
    setWorkOrders((prev) => prev.map((wo) => (wo.id === id ? merged : wo)));
  };

  const deleteWorkOrder = async (id: string) => {
    if (!isHydratedRef.current) {
      throw new Error('النظام قيد التهيئة الآمنة للبيانات.');
    }
    const target = workOrders.find((w) => w.id === id);
    if (!target) return;

    await takeRollbackSnapshot(`قبل حذف أمر عمل ${target.orderNumber || id}`, 'pre_delete');

    const nowIso = new Date().toISOString();

    // If an invoice is linked to this work order, unlink it safely
    let linkedInvToUpdate: Invoice | undefined;
    const inv = invoices.find((i) => i.workOrderId === id);
    if (inv) {
      linkedInvToUpdate = {
        ...inv,
        workOrderId: undefined,
        updatedAt: nowIso,
      };
      await idbPutItem('invoices', linkedInvToUpdate);
    }

    await idbDeleteItem('work_orders', id);

    if (linkedInvToUpdate) {
      setInvoices((prev) =>
        prev.map((i) => (i.id === linkedInvToUpdate!.id ? linkedInvToUpdate! : i))
      );
    }
    setWorkOrders((prev) => prev.filter((wo) => wo.id !== id));
  };

  const updateJobStatus = async (id: string, status: JobStatus) => {
    const progressMap: Record<JobStatus, number> = {
      pending: 10,
      design: 25,
      plates: 40,
      printing: 65,
      finishing: 85,
      ready: 95,
      delivered: 100,
    };

    await updateWorkOrder(id, {
      status,
      progress: progressMap[status],
    });
  };

  const updateJobProgress = async (id: string, progress: number) => {
    await updateWorkOrder(id, {
      progress,
      status: progress >= 100 ? 'delivered' : progress >= 95 ? 'ready' : undefined,
    });
  };

  /**
   * Safe delivery accounting:
   * Prevents double debt and double revenue if an invoice already exists for this work order!
   */
  const deliverWorkOrder = async (
    id: string,
    deliveryPaidAmount: number,
    _paymentMethod: string = 'cash',
    notes?: string
  ) => {
    const order = workOrders.find((w) => w.id === id);
    if (!order) return;

    const totalPrice = order.totalAmount ?? order.price;
    const initialDeposit = order.deposit ?? 0;
    const paidNow = Math.max(0, deliveryPaidAmount);
    const totalPaid = initialDeposit + paidNow;
    const unpaidRemaining = Math.max(0, totalPrice - totalPaid);
    const nowIso = new Date().toISOString();

    // Check if this work order is ALREADY invoiced
    const hasLinkedInvoice =
      order.hasInvoice ||
      Boolean(order.invoiceId) ||
      invoices.some((inv) => inv.workOrderId === order.id);

    const updatedOrder: WorkOrder = {
      ...order,
      status: 'delivered',
      progress: 100,
      deliveryPaidAmount: paidNow,
      paidAmount: totalPaid,
      remainingAmount: unpaidRemaining,
      paymentStatus: unpaidRemaining === 0 ? 'paid' : totalPaid > 0 ? 'partial' : 'unpaid',
      notes: notes ? (order.notes ? `${order.notes} | ${notes}` : notes) : order.notes,
      updatedAt: nowIso,
    };

    // 1. Commit updated work order
    await idbPutItem('work_orders', updatedOrder);

    // 2. Adjust customer accounts cleanly without double booking
    let adjCustToSave: Customer | undefined;
    const targetCust = customers.find((c) => c.id === order.customerId);
    if (targetCust) {
      let newTotalOrders = targetCust.totalOrders;
      let newTotalSpent = targetCust.totalSpent;
      let newBalance = targetCust.currentBalance;

      if (hasLinkedInvoice) {
        // Already counted as an invoice sale earlier!
        // Only reduce debt by whatever paidNow amount was collected at delivery
        if (paidNow > 0) {
          newBalance = Math.max(0, newBalance - paidNow);
        }
      } else {
        // Uninvoiced order: record the new order, full revenue, and remaining debt
        newTotalOrders += 1;
        newTotalSpent += totalPrice;
        newBalance += unpaidRemaining;
      }

      adjCustToSave = {
        ...targetCust,
        totalOrders: newTotalOrders,
        totalSpent: newTotalSpent,
        currentBalance: newBalance,
        updatedAt: nowIso,
      };
      await idbPutItem('customers', adjCustToSave);
    }

    // 3. If there is a linked invoice, sync the payment into the invoice
    let updatedInvToSave: Invoice | undefined;
    if (hasLinkedInvoice && paidNow > 0) {
      const inv = invoices.find((i) => i.workOrderId === order.id || i.id === order.invoiceId);
      if (inv) {
        const newPaid = inv.paidAmount + paidNow;
        const newRemaining = Math.max(0, inv.total - newPaid);
        updatedInvToSave = {
          ...inv,
          paidAmount: newPaid,
          remainingAmount: newRemaining,
          paymentStatus: newRemaining === 0 ? 'paid' : 'partial',
          updatedAt: nowIso,
        };
        await idbPutItem('invoices', updatedInvToSave);
      }
    }

    // 4. Update React states only after all database commits succeed
    setWorkOrders((prev) => prev.map((wo) => (wo.id === id ? updatedOrder : wo)));
    if (adjCustToSave) {
      setCustomers((prev) =>
        prev.map((c) => (c.id === order.customerId ? adjCustToSave! : c))
      );
    }
    if (updatedInvToSave) {
      setInvoices((prev) =>
        prev.map((inv) =>
          inv.workOrderId === order.id || inv.id === order.invoiceId
            ? updatedInvToSave!
            : inv
        )
      );
    }
  };

  const addCustomer = async (
    customerData: Omit<Customer, 'id' | 'totalOrders' | 'totalSpent' | 'currentBalance' | 'createdAt'>
  ): Promise<Customer> => {
    if (!isHydratedRef.current) {
      throw new Error('النظام قيد التهيئة الآمنة للبيانات.');
    }
    const nowIso = new Date().toISOString();
    const newCustomer: Customer = {
      ...customerData,
      id: `cust-${Date.now()}`,
      totalOrders: 0,
      totalSpent: 0,
      currentBalance: 0,
      createdAt: nowIso.split('T')[0],
      updatedAt: nowIso,
    };

    // Direct durable write
    await idbPutItem('customers', newCustomer);

    setCustomers((prev) => [newCustomer, ...prev]);
    return newCustomer;
  };

  const updateCustomer = async (id: string, updated: Partial<Customer>) => {
    if (!isHydratedRef.current) {
      throw new Error('النظام قيد التهيئة الآمنة للبيانات.');
    }
    const existing = customers.find((c) => c.id === id);
    if (!existing) return;

    const merged: Customer = {
      ...existing,
      ...updated,
      updatedAt: new Date().toISOString(),
    };

    await idbPutItem('customers', merged);
    setCustomers((prev) => prev.map((c) => (c.id === id ? merged : c)));
  };

  const deleteCustomer = async (id: string) => {
    if (!isHydratedRef.current) {
      throw new Error('النظام قيد التهيئة الآمنة للبيانات.');
    }
    const target = customers.find((c) => c.id === id);
    if (!target) return;

    await takeRollbackSnapshot(`قبل حذف العميل ${target.name || id}`, 'pre_delete');

    await idbDeleteItem('customers', id);
    setCustomers((prev) => prev.filter((c) => c.id !== id));
  };

  const settleCustomerBalance = async (id: string, amount: number) => {
    if (!isHydratedRef.current) {
      throw new Error('النظام قيد التهيئة الآمنة للبيانات.');
    }
    const target = customers.find((c) => c.id === id);
    if (!target) return;

    const newBal = Math.max(0, target.currentBalance - amount);
    await updateCustomer(id, { currentBalance: newBal });
  };

  const addInventoryItem = async (itemData: Omit<InventoryItem, 'id'>): Promise<InventoryItem> => {
    if (!isHydratedRef.current) {
      throw new Error('النظام قيد التهيئة الآمنة للبيانات.');
    }
    const nowIso = new Date().toISOString();
    const newItem: InventoryItem = {
      ...itemData,
      id: `inv-item-${Date.now()}`,
      updatedAt: nowIso,
    };

    // Direct durable write
    await idbPutItem('inventory', newItem);

    setInventory((prev) => [newItem, ...prev]);
    return newItem;
  };

  const updateStock = async (id: string, delta: number, _reason: string) => {
    if (!isHydratedRef.current) {
      throw new Error('النظام قيد التهيئة الآمنة للبيانات.');
    }
    const target = inventory.find((i) => i.id === id);
    if (!target) return;

    const newStock = Math.max(0, target.currentStock + delta);
    const updated: InventoryItem = {
      ...target,
      currentStock: newStock,
      lastUpdated: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString(),
    };

    await idbPutItem('inventory', updated);
    setInventory((prev) => prev.map((item) => (item.id === id ? updated : item)));
  };

  const deleteInventoryItem = async (id: string) => {
    if (!isHydratedRef.current) {
      throw new Error('النظام قيد التهيئة الآمنة للبيانات.');
    }
    const target = inventory.find((i) => i.id === id);
    if (!target) return;

    await takeRollbackSnapshot(`قبل حذف مادة المخزون ${target.name || id}`, 'pre_delete');

    await idbDeleteItem('inventory', id);
    setInventory((prev) => prev.filter((item) => item.id !== id));
  };

  const updateConsumable = (key: keyof PressConsumables, delta: number) => {
    setConsumables((prev) => ({
      ...prev,
      [key]: Math.max(0, (prev[key] || 0) + delta),
    }));
  };

  const setConsumableExact = (key: keyof PressConsumables, value: number) => {
    setConsumables((prev) => ({
      ...prev,
      [key]: Math.max(0, value),
    }));
  };

  const updateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings((prev) => ({
      ...prev,
      ...newSettings,
      managerName: 'حسين حافظ', // STRICTLY LOCKED
      managerPhone: '07726669161', // STRICTLY LOCKED
    }));
  };

  const setTheme = (theme: AppSettings['theme']) => {
    setSettings((prev) => ({ ...prev, theme }));
  };

  const toggleTheme = () => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const clearAllData = async () => {
    await takeRollbackSnapshot('نقطة أمان شاملة قبل مسح البيانات', 'pre_delete');

    setInvoices([]);
    setExpenses([]);
    setWorkOrders([]);
    setCustomers([]);
    setInventory([]);
    setConsumables({
      cyanCans: 0,
      magentaCans: 0,
      yellowCans: 0,
      blackCans: 0,
      spotInkCans: 0,
      alcoholJugs: 0,
      cleanerJugs: 0,
      plateGumJugs: 0,
      fountainJugs: 0,
    });

    await Promise.all([
      idbSaveArray('invoices', [], { allowEmptyWipe: true }),
      idbSaveArray('expenses', [], { allowEmptyWipe: true }),
      idbSaveArray('work_orders', [], { allowEmptyWipe: true }),
      idbSaveArray('customers', [], { allowEmptyWipe: true }),
      idbSaveArray('inventory', [], { allowEmptyWipe: true }),
    ]);

    localStorage.removeItem(STORAGE_KEYS.INVOICES);
    localStorage.removeItem(STORAGE_KEYS.EXPENSES);
    localStorage.removeItem(STORAGE_KEYS.WORK_ORDERS);
    localStorage.removeItem(STORAGE_KEYS.CUSTOMERS);
    localStorage.removeItem(STORAGE_KEYS.INVENTORY);
    localStorage.removeItem(STORAGE_KEYS.CONSUMABLES);
  };

  const importBackupData = async (rawJson: any, mode: 'replace' | 'merge' = 'replace') => {
    if (!rawJson || typeof rawJson !== 'object') {
      throw new Error('ملف النسخة الاحتياطية غير صالح أو فارغ');
    }

    await takeRollbackSnapshot('نقطة أمان قبل استيراد بيانات سابقة', 'import');

    // 1. Invoices / Income / Incomes / Sales
    const rawInvoices = Array.isArray(rawJson.invoices)
      ? rawJson.invoices
      : Array.isArray(rawJson.income)
      ? rawJson.income
      : Array.isArray(rawJson.incomes)
      ? rawJson.incomes
      : Array.isArray(rawJson.sales)
      ? rawJson.sales
      : [];

    const parsedInvoices: Invoice[] = rawInvoices.map((inv: any, idx: number) => ({
      id: inv.id ? String(inv.id) : `inv-imp-${Date.now()}-${idx}`,
      invoiceNumber: inv.invoiceNumber || inv.number || inv.code || `INV-${2026}-${String(idx + 1).padStart(3, '0')}`,
      workOrderId: inv.workOrderId ? String(inv.workOrderId) : undefined,
      customerName: inv.customerName || inv.clientName || inv.customer || 'عميل مسجل',
      customerId: inv.customerId ? String(inv.customerId) : `cust-gen-${idx}`,
      date: inv.date || new Date().toISOString().split('T')[0],
      dueDate: inv.dueDate || inv.date || new Date().toISOString().split('T')[0],
      items: Array.isArray(inv.items) && inv.items.length > 0 ? inv.items : [
        {
          description: inv.description || inv.notes || inv.title || 'مطبوعات وخدمات طباعية',
          quantity: Number(inv.quantity) || 1,
          unitPrice: Number(inv.total) || Number(inv.amount) || Number(inv.price) || 0,
          total: Number(inv.total) || Number(inv.amount) || Number(inv.price) || 0,
        }
      ],
      subtotal: Number(inv.subtotal) || Number(inv.total) || Number(inv.amount) || Number(inv.price) || 0,
      discount: Number(inv.discount) || 0,
      tax: Number(inv.tax) || 0,
      total: Number(inv.total) || Number(inv.amount) || Number(inv.price) || 0,
      paidAmount: Number(inv.paidAmount) !== undefined ? Number(inv.paidAmount) : (Number(inv.paid) !== undefined ? Number(inv.paid) : (inv.paymentStatus === 'paid' ? (Number(inv.total) || 0) : 0)),
      remainingAmount: Number(inv.remainingAmount) !== undefined ? Number(inv.remainingAmount) : Math.max(0, (Number(inv.total) || Number(inv.amount) || 0) - (Number(inv.paidAmount) || Number(inv.paid) || 0)),
      paymentStatus: inv.paymentStatus || (Number(inv.remainingAmount) === 0 ? 'paid' : (Number(inv.paidAmount) > 0 ? 'partial' : 'unpaid')),
      paymentMethod: inv.paymentMethod || 'cash',
      notes: inv.notes || '',
      updatedAt: inv.updatedAt || new Date().toISOString(),
    }));

    // 2. Expenses
    const rawExpenses = Array.isArray(rawJson.expenses) ? rawJson.expenses : [];
    const parsedExpenses: Expense[] = rawExpenses.map((exp: any, idx: number) => ({
      id: exp.id ? String(exp.id) : `exp-imp-${Date.now()}-${idx}`,
      expenseNumber: exp.expenseNumber || exp.number || exp.code || `EXP-${2026}-${String(idx + 1).padStart(3, '0')}`,
      title: exp.title || exp.name || exp.description || 'مصروف عام',
      category: exp.category || 'other',
      amount: Number(exp.amount) || 0,
      date: exp.date || new Date().toISOString().split('T')[0],
      paidTo: exp.paidTo || exp.recipient || 'مورد / جهة',
      paymentMethod: exp.paymentMethod || 'cash',
      receiptNumber: exp.receiptNumber || '',
      notes: exp.notes || '',
      updatedAt: exp.updatedAt || new Date().toISOString(),
    }));

    // 3. Work Orders
    const rawOrders = Array.isArray(rawJson.workOrders)
      ? rawJson.workOrders
      : Array.isArray(rawJson.work_orders)
      ? rawJson.work_orders
      : Array.isArray(rawJson.orders)
      ? rawJson.orders
      : [];

    const parsedOrders: WorkOrder[] = rawOrders.map((ord: any, idx: number) => {
      const tot = Number(ord.totalAmount) || Number(ord.price) || Number(ord.total) || 0;
      const dep = Number(ord.deposit) || 0;
      const paid = Number(ord.paidAmount) || dep;
      const rem = Number(ord.remainingAmount) !== undefined ? Number(ord.remainingAmount) : Math.max(0, tot - paid);

      return {
        id: ord.id ? String(ord.id) : `wo-imp-${Date.now()}-${idx}`,
        orderNumber: ord.orderNumber || ord.number || ord.code || `WO-${2026}-${String(idx + 1).padStart(3, '0')}`,
        customerName: ord.customerName || ord.clientName || 'عميل مسجل',
        customerId: ord.customerId ? String(ord.customerId) : `cust-gen-${idx}`,
        customerPhone: ord.customerPhone || ord.phone || '',
        modelName: ord.modelName || ord.model || '',
        printType: ord.printType || 'أوفست 4 ألوان',
        title: ord.title || ord.name || ord.description || 'طلب طباعة',
        serviceType: ord.serviceType || 'commercial',
        quantity: Number(ord.quantity) || 1000,
        copiesCount: Number(ord.copiesCount) || Number(ord.copies) || 1,
        serialStart: ord.serialStart !== undefined ? Number(ord.serialStart) : undefined,
        serialEnd: ord.serialEnd !== undefined ? Number(ord.serialEnd) : undefined,
        paperType: ord.paperType || 'كوشيه',
        paperWeight: ord.paperWeight || '300 جم',
        size: ord.size || 'A4',
        machine: ord.machine || 'ماكينة طباعة أوفست',
        colors: ord.colors || '4 ألوان CMYK',
        finishing: Array.isArray(ord.finishing) ? ord.finishing : [],
        notes: ord.notes || '',
        createdAt: ord.createdAt || ord.date || new Date().toISOString().split('T')[0],
        deliveryDate: ord.deliveryDate || ord.dueDate || new Date().toISOString().split('T')[0],
        status: ord.status || 'pending',
        priority: ord.priority || 'normal',
        progress: Number(ord.progress) || 10,
        totalCost: Number(ord.totalCost) || Number(ord.cost) || 0,
        price: tot,
        totalAmount: tot,
        deposit: dep,
        remainingAmount: rem,
        paidAmount: paid,
        deliveryPaidAmount: Number(ord.deliveryPaidAmount) || 0,
        paymentStatus: ord.paymentStatus || (rem === 0 ? 'paid' : (paid > 0 ? 'partial' : 'unpaid')),
        hasInvoice: Boolean(ord.hasInvoice),
        invoiceId: ord.invoiceId || undefined,
        updatedAt: ord.updatedAt || new Date().toISOString(),
      };
    });

    // 4. Customers
    const rawCustomers = Array.isArray(rawJson.customers) ? rawJson.customers : [];
    const parsedCustomers: Customer[] = rawCustomers.map((c: any, idx: number) => ({
      id: c.id ? String(c.id) : `cust-imp-${Date.now()}-${idx}`,
      name: c.name || 'عميل بدون اسم',
      phone: c.phone || '',
      email: c.email || '',
      company: c.company || '',
      address: c.address || '',
      notes: c.notes || '',
      createdAt: c.createdAt || new Date().toISOString().split('T')[0],
      totalOrders: Number(c.totalOrders) || 0,
      totalSpent: Number(c.totalSpent) || 0,
      currentBalance: Number(c.currentBalance) || Number(c.balance) || Number(c.debt) || 0,
      updatedAt: c.updatedAt || new Date().toISOString(),
    }));

    // 5. Inventory
    const rawInventory = Array.isArray(rawJson.inventory)
      ? rawJson.inventory
      : Array.isArray(rawJson.items)
      ? rawJson.items
      : Array.isArray(rawJson.stock)
      ? rawJson.stock
      : [];

    const parsedInventory: InventoryItem[] = rawInventory.map((item: any, idx: number) => ({
      id: item.id ? String(item.id) : `inv-item-imp-${Date.now()}-${idx}`,
      code: item.code || `ITM-${String(idx + 1).padStart(3, '0')}`,
      name: item.name || item.title || 'مادة مخزون',
      category: item.category || 'paper',
      subCategory: item.subCategory || item.sub_category || '',
      compatibility: item.compatibility || '',
      currentStock: Number(item.currentStock) !== undefined ? Number(item.currentStock) : (Number(item.quantity) || 0),
      unit: item.unit || 'حبة',
      minThreshold: Number(item.minThreshold) || 5,
      costPerUnit: Number(item.costPerUnit) || Number(item.price) || Number(item.cost) || 0,
      location: item.location || 'المخزن الرئيسي',
      lastUpdated: item.lastUpdated || new Date().toISOString().split('T')[0],
      updatedAt: item.updatedAt || new Date().toISOString(),
    }));

    // 6. Consumables
    if (rawJson.consumables && typeof rawJson.consumables === 'object') {
      const parsedConsumables: PressConsumables = {
        cyanCans: Number(rawJson.consumables.cyanCans) || 0,
        magentaCans: Number(rawJson.consumables.magentaCans) || 0,
        yellowCans: Number(rawJson.consumables.yellowCans) || 0,
        blackCans: Number(rawJson.consumables.blackCans) || 0,
        spotInkCans: Number(rawJson.consumables.spotInkCans) || 0,
        alcoholJugs: Number(rawJson.consumables.alcoholJugs) || 0,
        cleanerJugs: Number(rawJson.consumables.cleanerJugs) || 0,
        plateGumJugs: Number(rawJson.consumables.plateGumJugs) || 0,
        fountainJugs: Number(rawJson.consumables.fountainJugs) || 0,
      };
      setConsumables(parsedConsumables);
      await idbSaveMeta('consumables', parsedConsumables);
    }

    // 7. Settings
    if (rawJson.settings && typeof rawJson.settings === 'object') {
      const restSettings: AppSettings = {
        pressName: rawJson.settings.pressName || settings.pressName,
        slogan: rawJson.settings.slogan || settings.slogan,
        currency: rawJson.settings.currency || settings.currency,
        address: rawJson.settings.address || settings.address,
        taxRate: Number(rawJson.settings.taxRate) || 0,
        accentColor: rawJson.settings.accentColor || settings.accentColor,
        theme: rawJson.settings.theme || settings.theme,
        managerName: 'حسين حافظ', // STRICTLY LOCKED
        managerPhone: '07726669161', // STRICTLY LOCKED
      };
      setSettings(restSettings);
      await idbSaveMeta('settings', restSettings);
    }

    if (mode === 'replace') {
      setInvoices(parsedInvoices);
      setExpenses(parsedExpenses);
      setWorkOrders(parsedOrders);
      setCustomers(parsedCustomers);
      setInventory(parsedInventory);

      await Promise.all([
        idbSaveArray('invoices', parsedInvoices, { allowEmptyWipe: true, allowDeleteMissing: true }),
        idbSaveArray('expenses', parsedExpenses, { allowEmptyWipe: true, allowDeleteMissing: true }),
        idbSaveArray('work_orders', parsedOrders, { allowEmptyWipe: true, allowDeleteMissing: true }),
        idbSaveArray('customers', parsedCustomers, { allowEmptyWipe: true, allowDeleteMissing: true }),
        idbSaveArray('inventory', parsedInventory, { allowEmptyWipe: true, allowDeleteMissing: true }),
      ]);
    } else {
      // Merge
      const finalInvoices = reconcileRecordSets(parsedInvoices, invoices);
      const finalExpenses = reconcileRecordSets(parsedExpenses, expenses);
      const finalOrders = reconcileRecordSets(parsedOrders, workOrders);
      const finalCustomers = reconcileRecordSets(parsedCustomers, customers);
      const finalInventory = reconcileRecordSets(parsedInventory, inventory);

      setInvoices(finalInvoices);
      setExpenses(finalExpenses);
      setWorkOrders(finalOrders);
      setCustomers(finalCustomers);
      setInventory(finalInventory);

      await Promise.all([
        idbSaveArray('invoices', finalInvoices),
        idbSaveArray('expenses', finalExpenses),
        idbSaveArray('work_orders', finalOrders),
        idbSaveArray('customers', finalCustomers),
        idbSaveArray('inventory', finalInventory),
      ]);
    }

    return {
      invoicesCount: parsedInvoices.length,
      expensesCount: parsedExpenses.length,
      workOrdersCount: parsedOrders.length,
      customersCount: parsedCustomers.length,
      inventoryCount: parsedInventory.length,
    };
  };

  const resetToSampleData = async () => {
    await takeRollbackSnapshot('نقطة أمان قبل إعادة التعيين', 'manual');
    setInvoices(initialInvoices);
    setExpenses(initialExpenses);
    setWorkOrders(initialWorkOrders);
    setCustomers(initialCustomers);
    setInventory(initialInventory);
    setConsumables(initialConsumables);
    setSettings(initialSettings);
  };

  return (
    <AppContext.Provider
      value={{
        activeTab,
        setActiveTab,
        invoices,
        expenses,
        workOrders,
        customers,
        inventory,
        consumables,
        updateConsumable,
        setConsumableExact,
        settings,
        smartAlerts,
        searchQuery,
        setSearchQuery,
        formatCurrency,
        isHydrated,
        storageError,
        addInvoice,
        updateInvoice,
        deleteInvoice,
        addExpense,
        updateExpense,
        deleteExpense,
        addWorkOrder,
        updateWorkOrder,
        deleteWorkOrder,
        updateJobStatus,
        updateJobProgress,
        deliverWorkOrder,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        settleCustomerBalance,
        addInventoryItem,
        updateStock,
        deleteInventoryItem,
        updateSettings,
        setTheme,
        toggleTheme,
        resetToSampleData,
        clearAllData,
        importBackupData,
        snapshots,
        storageMetrics,
        refreshStorageMetrics,
        takeRollbackSnapshot,
        restoreRollbackSnapshot,
        deleteRollbackSnapshot,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
