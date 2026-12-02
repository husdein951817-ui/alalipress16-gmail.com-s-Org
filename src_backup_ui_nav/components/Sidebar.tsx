import React from 'react';
import {
  LayoutDashboard,
  BarChart3,
  Calculator,
  Briefcase,
  FileText,
  TrendingDown,
  Users,
  Boxes,
  FileSpreadsheet,
  Settings,
  Sparkles,
  Printer,
  ChevronLeft,
  Monitor,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NavTab } from '../types';

interface SidebarProps {
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenDesktopApp?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isMobileOpen,
  onCloseMobile,
  onOpenDesktopApp,
}) => {
  const { activeTab, setActiveTab, workOrders, inventory, settings } = useApp();

  const activeOrdersCount = workOrders.filter((w) => w.status !== 'delivered').length;
  const lowStockCount = inventory.filter((i) => i.currentStock <= i.minThreshold).length;

  const navItems: { id: NavTab; label: string; icon: React.ReactNode; badge?: string | number; badgeColor?: string; isSpecial?: boolean }[] = [
    { id: 'dashboard', label: 'الرئيسية', icon: <LayoutDashboard className="w-5 h-5" /> },
    {
      id: 'analytics',
      label: 'التحليلات البيانية',
      icon: <BarChart3 className="w-5 h-5 text-cyan-400" />,
      badge: 'تفاعلي',
      badgeColor: 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30',
      isSpecial: true,
    },
    {
      id: 'calculator',
      label: 'حاسبة تسعير الطباعة',
      icon: <Calculator className="w-5 h-5 text-amber-400" />,
      badge: 'جديد',
      badgeColor: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
    },
    {
      id: 'work-orders',
      label: 'طلبات العمل والإنتاج',
      icon: <Briefcase className="w-5 h-5" />,
      badge: activeOrdersCount > 0 ? activeOrdersCount : undefined,
      badgeColor: 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
    },
    { id: 'invoices', label: 'الوارد والمبيعات', icon: <FileText className="w-5 h-5" /> },
    { id: 'expenses', label: 'المصروف والتكاليف', icon: <TrendingDown className="w-5 h-5" /> },
    { id: 'customers', label: 'العملاء والديون', icon: <Users className="w-5 h-5" /> },
    {
      id: 'inventory',
      label: 'المخزون والمستلزمات',
      icon: <Boxes className="w-5 h-5" />,
      badge: lowStockCount > 0 ? `${lowStockCount} ناقص` : undefined,
      badgeColor: 'bg-rose-500/20 text-rose-300 border border-rose-500/30',
    },
    { id: 'reports', label: 'التقارير وسندات القبض', icon: <FileSpreadsheet className="w-5 h-5" /> },
    { id: 'settings', label: 'الإعدادات والنسخ', icon: <Settings className="w-5 h-5" /> },
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
        />
      )}

      <aside
        className={`fixed lg:static top-0 right-0 bottom-0 z-50 w-72 bg-slate-900/95 border-l border-slate-800/80 flex flex-col transition-transform duration-300 backdrop-blur-md shadow-2xl lg:shadow-none ${
          isMobileOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500 via-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 text-white font-bold text-lg ring-1 ring-cyan-400/40">
              <Printer className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-white tracking-tight leading-tight">
                {settings.pressName}
              </h1>
              <p className="text-xs text-cyan-400 font-medium flex items-center gap-1 mt-0.5">
                <Sparkles className="w-3 h-3 text-cyan-300" />
                {settings.slogan}
              </p>
            </div>
          </div>
          <button
            onClick={onCloseMobile}
            className="lg:hidden text-slate-400 hover:text-white p-1 rounded-lg"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            قائمة النظام
          </div>
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                  isActive
                    ? 'bg-gradient-to-l from-cyan-500/15 to-blue-500/10 text-white border-r-4 border-cyan-400 shadow-sm shadow-cyan-500/5'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`transition-colors ${
                      isActive ? 'text-cyan-400' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </div>

                {item.badge && (
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-md font-semibold ${
                      item.badgeColor || 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Desktop App Mode Launcher */}
        {onOpenDesktopApp && (
          <div className="px-4 pb-2">
            <button
              onClick={() => {
                onOpenDesktopApp();
                onCloseMobile();
              }}
              className="w-full flex items-center justify-between p-2.5 rounded-xl bg-gradient-to-r from-blue-950/40 via-cyan-950/30 to-slate-900 border border-blue-500/30 hover:border-blue-400 text-xs font-bold text-blue-200 transition-all shadow-md group cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Monitor className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
                <span>برنامج الكمبيوتر</span>
              </div>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-cyan-300 font-mono font-bold">
                Desktop
              </span>
            </button>
          </div>
        )}

        {/* Quick Manager Card in Sidebar - Locked */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950/60 select-none">
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 shadow-sm">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/30 text-cyan-300 border border-cyan-500/40 flex items-center justify-center font-bold text-sm shadow">
                ح
              </div>
              <span className="absolute -bottom-1 -left-1 text-[9px] bg-slate-900 text-amber-400 p-0.5 rounded-full border border-amber-500/40">
                🔒
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
                <span>مدير البرنامج (معتمد)</span>
              </div>
              <div className="text-xs font-black text-white truncate">{settings.managerName}</div>
              <div className="text-[11px] text-cyan-400 font-mono font-bold" dir="ltr">
                {settings.managerPhone}
              </div>
            </div>
          </div>
          <div className="mt-3 text-center text-[11px] text-slate-500 font-mono" dir="ltr">
            Version 2026.10 © Printing Press Accounting
          </div>
        </div>
      </aside>
    </>
  );
};
