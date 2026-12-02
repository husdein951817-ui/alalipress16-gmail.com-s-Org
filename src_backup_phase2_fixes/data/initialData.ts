import { AppSettings, Customer, Expense, InventoryItem, Invoice, PressConsumables, WorkOrder } from '../types';

export const initialSettings: AppSettings = {
  pressName: 'برنامج المحاسبة للمطابع',
  slogan: 'إدارة أسهل .. أرباح أكبر',
  managerName: 'حسين حافظ',
  managerPhone: '07726669161',
  currency: 'د.ع',
  address: 'بغداد - شارع المتنبي / المنطقة الصناعية',
  taxRate: 0,
  accentColor: '#06b6d4',
  theme: 'dark',
};

// خامات الطباعة والمستهلكات بقيم نظيفة وصفرية قابلة للتعديل
export const initialConsumables: PressConsumables = {
  cyanCans: 0,
  magentaCans: 0,
  yellowCans: 0,
  blackCans: 0,
  spotInkCans: 0,
  alcoholJugs: 0,
  cleanerJugs: 0,
  plateGumJugs: 0,
  fountainJugs: 0,
};

// تصفير كافة بيانات الزبائن الوهمية لتجهيز البرنامج لبيانات المستخدم
export const initialCustomers: Customer[] = [];

// تصفير أوامر العمل الوهمية
export const initialWorkOrders: WorkOrder[] = [];

// تصفير الواردات والفواتير السابقة الوهمية
export const initialInvoices: Invoice[] = [];

// تصفير المصروفات الوهمية
export const initialExpenses: Expense[] = [];

// تصفير المخزون الوهمي
export const initialInventory: InventoryItem[] = [];
