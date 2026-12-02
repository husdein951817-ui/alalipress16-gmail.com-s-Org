export type NavTab = 
  | 'dashboard'
  | 'analytics'
  | 'calculator'
  | 'work-orders'
  | 'invoices'
  | 'expenses'
  | 'customers'
  | 'inventory'
  | 'reports'
  | 'settings';

export type JobStatus = 
  | 'pending'          // بانتظار الاعتماد
  | 'design'           // جاري التصميم
  | 'plates'           // تجهيز الزنكات
  | 'printing'         // قيد الطباعة
  | 'finishing'        // تشطيب وتجليد
  | 'ready'            // جاهز للتسليم
  | 'delivered';       // تم التسليم

export type JobPriority = 'urgent' | 'high' | 'normal';

export type PaymentStatus = 'paid' | 'partial' | 'unpaid';

export type ExpenseCategory = 
  | 'raw_materials'    // أوراق ومواد خام
  | 'inks_plates'      // أحبار وزنكات CTP
  | 'maintenance'      // صيانة وقطع غيار
  | 'salaries'         // أجور ورواتب
  | 'operating'        // كهرباء وإيجار ومحروقات
  | 'transport'        // شحن ونقل ولوجستيات
  | 'other';           // نثريات ومصاريف أخرى

export type PrintServiceType = 
  | 'commercial'       // مطبوعات تجارية وبروشورات
  | 'books_magazines'  // كتب ومجلات ودفاتر
  | 'packaging'        // علب كرتون وتغليف
  | 'cards_stationery' // كروت شخصية وفولدرات
  | 'carbonless'       // فواتير وسندات مكربنة
  | 'banners_outdoor'  // يفط وبنرات ودعاية خارجية
  | 'stickers_labels'; // ستكرات وليبل منتجات

export interface WorkOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerId: string;
  customerPhone?: string; // رقم هاتف العميل
  modelName?: string;     // اسم النموذج (مثال: نموذج فواتير A4، وصولات A5)
  printType?: string;     // نوع الطبع (أوفست 4 ألوان، وجه واحد، وجهين، لون واحد...)
  title: string;
  serviceType: PrintServiceType;
  quantity: number;       // كمية المطبوع
  copiesCount?: number;   // عدد النسخ (نسخة واحدة، أصل وصورة، 3 نسخ...)
  serialStart?: number;   // الرقم التسلسلي: يبدأ من
  serialEnd?: number;     // الرقم التسلسلي: ينتهي بـ
  paperType: string;
  paperWeight: string;    // e.g. "300 جم كوشيه"
  size: string;           // e.g. "A4" or "70×100 سم"
  machine: string;        // e.g. "أوفست هايدلبرغ 4 ألوان"
  colors: string;         // e.g. "4 ألوان CMYK"
  finishing: string[];    // e.g. ["سلوفان مط", "بصمة حرارية ذهبي", "تكسير"]
  notes?: string;
  createdAt: string;
  updatedAt?: string;     // تاريخ آخر تعديل للتحقق من التعارض
  deliveryDate: string;
  status: JobStatus;
  priority: JobPriority;
  progress: number;       // 0 - 100 %
  totalCost: number;      // د.ع (تكلفة الإنتاج المباشرة)
  price: number;          // د.ع (المبلغ الكلي للطلب)
  totalAmount?: number;   // المبلغ الكلي للطلب
  deposit: number;        // العربون المدفوع (يمكن أن يكون 0)
  remainingAmount: number;// المبلغ المتبقي (محسوب تلقائياً)
  paidAmount?: number;    // إجمالي المدفوع (عربون + دفعات)
  deliveryPaidAmount?: number; // المبلغ المسدد عند الضغط على تم التسليم
  paymentStatus?: PaymentStatus;
  hasInvoice?: boolean;   // علامة ربط محاسبي: هل تم إصدار فاتورة مبيعات لهذا الأمر
  invoiceId?: string;     // معرّف الفاتورة المرتبطة لمنع ازدواجية الحسابات
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  workOrderId?: string;   // معرّف أمر العمل المرتبط (إن وُجد)
  customerName: string;
  customerId: string;
  date: string;
  dueDate: string;
  updatedAt?: string;     // تاريخ آخر تعديل
  items: {
    description: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paidAmount: number;
  remainingAmount: number;
  paymentStatus: PaymentStatus;
  paymentMethod: 'cash' | 'card' | 'zain_cash' | 'transfer' | 'cheque';
  notes?: string;
}

export interface Expense {
  id: string;
  expenseNumber: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  updatedAt?: string;
  paidTo: string;
  paymentMethod: 'cash' | 'card' | 'zain_cash' | 'transfer';
  receiptNumber?: string;
  notes?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  company?: string;
  address?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
  totalOrders: number;
  totalSpent: number;
  currentBalance: number; // Positive means customer owes money
}

export type InventoryCategory =
  | 'small_printers' // قسم الطابعات الصغيرة: رولات سحب الورق والأحبار
  | 'offset'         // قسم الأوفسيت: الأحبار الأربعة، الكحول، الكلينر، صمغ البليت، الزنكات
  | 'binding'        // قسم مواد التجليد: كارتون التجليد، غلاف اللف، الغراء
  | 'paper'          // قسم الورق والكرتون
  | 'ink'            // أحبار
  | 'plates'         // زنكات CTP
  | 'finishing'      // تشطيب وسلوفان
  | 'chemicals';     // مواد كيميائية

export interface InventoryItem {
  id: string;
  code: string;
  name: string;
  category: InventoryCategory;
  subCategory?: string;       // مثل: رولات سحب ورق، تونر، أحبار أوفست، كارتون تجليد، غراء
  compatibility?: string;    // موديل الطابعة أو ماكينة التجليد المتوافقة (HP, Canon, Konica, Heidelberg...)
  currentStock: number;
  unit: string;               // رزمة، حبة، لفة، كيلو، دبة، علبة، كارتون
  minThreshold: number;
  costPerUnit: number;
  location: string;
  lastUpdated: string;
  updatedAt?: string;
}

export interface InventoryMovement {
  id: string;
  itemId: string;
  itemName: string;
  type: 'in' | 'out';
  quantity: number;
  date: string;
  workOrderId?: string;
  reason: string;
  cost?: number;
}

export interface SmartAlert {
  id: string;
  type: 'inventory' | 'deadline' | 'debt' | 'maintenance';
  title: string;
  message: string;
  severity: 'low' | 'medium' | 'high';
  date: string;
  linkTab?: NavTab;
}

export type AppTheme = 'dark' | 'light';

export interface PressConsumables {
  cyanCans: number;       // علب حبر أزرق Cyan
  magentaCans: number;    // علب حبر أحمر Magenta
  yellowCans: number;     // علب حبر أصفر Yellow
  blackCans: number;      // علب حبر أسود Black
  spotInkCans: number;    // علب أحبار خاصة وبانتون Pantone / Spot
  alcoholJugs: number;    // دبات كحول ترطيب IPA
  cleanerJugs: number;    // دبات محلول غسيل وكلينر Wash
  plateGumJugs: number;   // دبات / علب صمغ البليت لحماية زنكات الأوفست (Plate Gum)
  fountainJugs?: number;  // دبات محلول تخميد فاونتن (اختياري للتوافق)
}

export interface AppSettings {
  pressName: string;
  slogan: string;
  managerName: string; // LOCKED: حسين حافظ
  managerPhone: string; // LOCKED: 07726669161
  currency: string;
  address: string;
  taxRate: number; // percentage
  accentColor: string;
  theme: AppTheme;
}
