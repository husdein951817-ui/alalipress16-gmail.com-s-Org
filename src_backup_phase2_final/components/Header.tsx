import React, { useEffect, useState } from 'react';
import {
  Menu,
  Bell,
  Search,
  Plus,
  Clock,
  Calendar,
  AlertTriangle,
  FileText,
  Briefcase,
  TrendingDown,
  Sparkles,
  Printer,
  Lock,
  Sun,
  Moon,
  Database,
  Monitor,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface HeaderProps {
  onToggleMobile: () => void;
  onOpenNewOrder: () => void;
  onOpenNewInvoice: () => void;
  onOpenNewExpense: () => void;
  onOpenImportBackup?: () => void;
  onOpenDesktopApp?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onToggleMobile,
  onOpenNewOrder,
  onOpenNewInvoice,
  onOpenNewExpense,
  onOpenImportBackup,
  onOpenDesktopApp,
}) => {
  const { settings, smartAlerts, searchQuery, setSearchQuery, setActiveTab, toggleTheme } = useApp();
  const [currentTime, setCurrentTime] = useState('');
  const [currentDate, setCurrentDate] = useState('');
  const [showAlertsDropdown, setShowAlertsDropdown] = useState(false);
  const [showQuickAddDropdown, setShowQuickAddDropdown] = useState(false);

  useEffect(() => {
    const updateDateTime = () => {
      const now = new Date();
      const weekdays = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
      const months = [
        'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
        'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
      ];
      const weekday = weekdays[now.getDay()];
      const day = now.getDate(); // English digit
      const month = months[now.getMonth()];
      const year = now.getFullYear(); // English digit

      // Strictly English Numbers: e.g. "الإثنين، 12 أكتوبر 2026"
      setCurrentDate(`${weekday}، ${day} ${month} ${year}`);

      let hours = now.getHours();
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12 || 12;
      const hoursStr = String(hours).padStart(2, '0');

      // Strictly English Numbers: e.g. "01:25:04 PM"
      setCurrentTime(`${hoursStr}:${minutes}:${seconds} ${ampm}`);
    };

    updateDateTime();
    const interval = setInterval(updateDateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur-md border-b border-slate-800/80 px-4 lg:px-6 py-3 transition-colors duration-300">
      <div className="flex items-center justify-between gap-3">
        {/* Left side (RTL: right side) - Menu button + Search */}
        <div className="flex items-center gap-3 flex-1 max-w-xl">
          <button
            onClick={onToggleMobile}
            className="lg:hidden p-2 text-slate-300 hover:text-white rounded-lg bg-slate-800/60 border border-slate-700/60"
            aria-label="القائمة"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث سريع في أوامر العمل، الفواتير، العملاء، والمخزون..."
              className="w-full bg-slate-950/60 border border-slate-700/60 rounded-xl pr-9 pl-4 py-2 text-xs md:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-200"
              >
                مسح
              </button>
            )}
          </div>
        </div>

        {/* Center / Date Time card with Strictly English Numbers */}
        <div className="hidden xl:flex items-center gap-3.5 px-3.5 py-1.5 rounded-xl bg-slate-800/50 border border-slate-700/60 text-xs shadow-inner">
          <div className="flex items-center gap-1.5 text-slate-200 font-medium">
            <Calendar className="w-3.5 h-3.5 text-cyan-400" />
            <span dir="ltr" className="tracking-wide">{currentDate}</span>
          </div>
          <span className="text-slate-600">|</span>
          <div className="flex items-center gap-1.5 text-cyan-300 font-mono font-bold">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span dir="ltr">{currentTime}</span>
          </div>
        </div>

        {/* Right side controls */}
        <div className="flex items-center gap-2 md:gap-3">
          {/* Quick Add Dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                setShowQuickAddDropdown(!showQuickAddDropdown);
                setShowAlertsDropdown(false);
              }}
              className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-extrabold px-3.5 py-2 rounded-xl text-xs md:text-sm shadow-md shadow-cyan-500/20 transition-all"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span className="hidden sm:inline">إجراء سريع</span>
            </button>

            {showQuickAddDropdown && (
              <div
                className="absolute left-0 sm:right-0 mt-2 w-52 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2"
                onClick={() => setShowQuickAddDropdown(false)}
              >
                <button
                  onClick={onOpenNewOrder}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 rounded-lg text-right transition-colors"
                >
                  <Briefcase className="w-4 h-4 text-blue-400" />
                  <span>أمر عمل طباعة جديد</span>
                </button>
                <button
                  onClick={onOpenNewInvoice}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 rounded-lg text-right transition-colors"
                >
                  <FileText className="w-4 h-4 text-emerald-400" />
                  <span>فاتورة بيع / وارد</span>
                </button>
                <button
                  onClick={onOpenNewExpense}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 rounded-lg text-right transition-colors"
                >
                  <TrendingDown className="w-4 h-4 text-rose-400" />
                  <span>تسجيل مصروف وتكاليف</span>
                </button>
                {onOpenImportBackup && (
                  <button
                    onClick={() => {
                      setShowQuickAddDropdown(false);
                      onOpenImportBackup();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-cyan-300 hover:bg-slate-800 rounded-lg text-right transition-colors border-t border-slate-800 mt-1 pt-2 font-bold"
                  >
                    <Database className="w-4 h-4 text-cyan-400" />
                    <span>استيراد بيانات JSON / نسخة سابقة</span>
                  </button>
                )}
                {onOpenDesktopApp && (
                  <button
                    onClick={() => {
                      setShowQuickAddDropdown(false);
                      onOpenDesktopApp();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-blue-300 hover:bg-slate-800 rounded-lg text-right transition-colors font-bold"
                  >
                    <Monitor className="w-4 h-4 text-blue-400" />
                    <span>تثبيت وتشغيل كبرنامج كمبيوتر</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Desktop Program Button */}
          {onOpenDesktopApp && (
            <button
              onClick={onOpenDesktopApp}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border border-blue-500/40 bg-blue-950/40 hover:bg-blue-900/60 text-blue-300 transition-all shadow-sm"
              title="تثبيت كبرنامج كمبيوتر مستقل والتحقق من سعة التخزين"
            >
              <Monitor className="w-4 h-4 text-blue-400" />
              <span className="hidden md:inline">برنامج الكمبيوتر</span>
            </button>
          )}

          {/* Import JSON / Backup Button */}
          {onOpenImportBackup && (
            <button
              onClick={onOpenImportBackup}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border border-cyan-500/40 bg-cyan-950/40 hover:bg-cyan-900/60 text-cyan-300 transition-all shadow-sm"
              title="استيراد بيانات البرنامج السابق من ملف JSON أو تصفير البيانات"
            >
              <Database className="w-4 h-4 text-cyan-400" />
              <span className="hidden lg:inline">استيراد بيانات JSON</span>
            </button>
          )}

          {/* Dark / Light Mode Toggle Button */}
          <button
            onClick={toggleTheme}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border border-slate-700/60 bg-slate-800/60 hover:bg-slate-800 text-slate-200 transition-all shadow-sm"
            title={settings.theme === 'dark' ? 'التبديل إلى النمط الفاتح' : 'التبديل إلى النمط الداكن'}
            aria-label="تبديل النمط"
          >
            {settings.theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                <span className="hidden sm:inline">النمط الفاتح</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-indigo-500" />
                <span className="hidden sm:inline">النمط الداكن</span>
              </>
            )}
          </button>

          {/* Smart Alerts Dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                setShowAlertsDropdown(!showAlertsDropdown);
                setShowQuickAddDropdown(false);
              }}
              className="relative p-2 text-slate-300 hover:text-white bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 rounded-xl transition-colors"
              aria-label="التنبيهات الذكية"
            >
              <Bell className="w-4 h-4 md:w-5 md:h-5 text-cyan-400" />
              {smartAlerts.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                  {smartAlerts.length}
                </span>
              )}
            </button>

            {showAlertsDropdown && (
              <div className="absolute left-0 mt-2 w-80 sm:w-96 bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl p-3 z-50">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800 mb-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-cyan-400" />
                    <span className="text-sm font-bold text-slate-100">التنبيهات الذكية</span>
                  </div>
                  <span className="text-xs text-slate-400 font-mono">{smartAlerts.length} تنبيهات</span>
                </div>

                <div className="max-h-80 overflow-y-auto space-y-2">
                  {smartAlerts.length === 0 ? (
                    <div className="text-center py-6 text-slate-400 text-xs">
                      لا توجد تنبيهات عاجلة، جميع العمليات منتظمة بنجاح!
                    </div>
                  ) : (
                    smartAlerts.map((alert) => (
                      <div
                        key={alert.id}
                        onClick={() => {
                          if (alert.linkTab) setActiveTab(alert.linkTab);
                          setShowAlertsDropdown(false);
                        }}
                        className={`p-2.5 rounded-xl border text-right cursor-pointer transition-all hover:bg-slate-800/80 ${
                          alert.severity === 'high'
                            ? 'bg-rose-950/30 border-rose-800/50 text-rose-200'
                            : 'bg-amber-950/30 border-amber-800/50 text-amber-200'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-bold text-xs mb-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>{alert.title}</span>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          {alert.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Quick Print Page */}
          <button
            onClick={() => window.print()}
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-xs text-slate-300 bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 rounded-xl transition-colors"
            title="طباعة الصفحة الحالية"
          >
            <Printer className="w-3.5 h-3.5 text-slate-400" />
            <span>طباعة</span>
          </button>

          {/* Manager Badge Header with Explicit Lock */}
          <div className="hidden md:flex items-center gap-2.5 pr-2.5 border-r border-slate-800 select-none">
            <div className="relative">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/30 to-blue-600/30 text-cyan-300 border border-cyan-500/40 flex items-center justify-center font-bold text-sm shadow-sm">
                ح
              </div>
              <div
                className="absolute -bottom-1 -left-1 w-4 h-4 bg-slate-900 border border-amber-500/50 rounded-full flex items-center justify-center text-amber-400 shadow"
                title="مدير البرنامج معتمد وثابت بالنظام"
              >
                <Lock className="w-2.5 h-2.5" />
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-black text-slate-100 flex items-center gap-1 leading-tight">
                <span>حسين حافظ</span>
              </div>
              <div className="text-[10px] text-cyan-400 font-mono tracking-wider" dir="ltr">
                07726669161
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
