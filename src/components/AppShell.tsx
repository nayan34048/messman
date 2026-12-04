import React, { useState } from 'react';
import {
  BarChart3,
  Calculator,
  CalendarClock,
  FileDown,
  Home,
  LogOut,
  Menu,
  Moon,
  PartyPopper,
  Settings,
  ShoppingBasket,
  Sun,
  User,
  Users,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import { useMess } from '../context/MessContext';
import { useTheme } from '../context/ThemeContext';
import type { AppRoute } from '../types/mess';
import { formatDateBn, formatMonthYearBn, getActiveFeastForDate, getTodayDateStr } from '../utils/accounting';

interface NavItem {
  id: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  managerOnly?: boolean;
}

const CORE_NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'ড্যাশবোর্ড', icon: Home },
  { id: 'meals', label: 'মিল তালিকা', icon: Utensils },
  { id: 'bazar', label: 'বাজার', icon: ShoppingBasket },
  { id: 'joma', label: 'জমা', icon: Wallet },
  { id: 'statistics', label: 'পরিসংখ্যান', icon: BarChart3 },
  { id: 'history', label: 'পূর্ববর্তী মাসের হিসাব', icon: CalendarClock },
  { id: 'reports', label: 'মাসিক রিপোর্ট', icon: FileDown },
  { id: 'profile', label: 'প্রোফাইল', icon: User },
];

const MANAGER_NAV_ITEMS: NavItem[] = [
  { id: 'members', label: 'সদস্য ব্যবস্থাপনা', icon: Users, managerOnly: true },
  { id: 'accounting', label: 'মাসিক হিসাব', icon: Calculator, managerOnly: true },
  { id: 'admin', label: 'অ্যাডমিন প্যানেল', icon: Settings, managerOnly: true },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    mode,
    route,
    setRoute,
    currentUser,
    isManager,
    settings,
    selectedMonthKey,
    feastDays,
    logout,
    switchDemoRole,
    actionFeedback,
    clearActionFeedback,
  } = useMess();
  const { isDark, toggleTheme } = useTheme();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const todayStr = getTodayDateStr();
  const activeTodayFeast = getActiveFeastForDate(feastDays, todayStr);
  const activeItem =
    [...CORE_NAV_ITEMS, ...MANAGER_NAV_ITEMS].find((item) => item.id === route) ?? CORE_NAV_ITEMS[0];

  const handleNavClick = (id: AppRoute) => {
    setRoute(id);
    setMobileDrawerOpen(false);
  };

  return (
    <div
      className={`min-h-screen flex flex-col md:flex-row transition-colors ${
        activeTodayFeast
          ? 'bg-gradient-to-b from-amber-50/80 via-orange-50/30 to-slate-50 dark:from-amber-950/35 dark:via-slate-950 dark:to-slate-950'
          : 'bg-slate-50 dark:bg-slate-950'
      }`}
    >
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 lg:w-72 md:fixed md:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-30 no-print">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 space-y-1">
          <div className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">{settings.messName}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <span>{formatMonthYearBn(selectedMonthKey)}</span>
            <span aria-hidden="true">·</span>
            <span>{isManager ? 'ম্যানেজার' : 'সদস্য'}</span>
          </div>
        </div>

        <nav aria-label="প্রধান নেভিগেশন" className="flex-1 overflow-y-auto p-3 space-y-6">
          <div className="space-y-1">
            {CORE_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[44px] whitespace-nowrap ${
                    active
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          {isManager && (
            <div className="space-y-1 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="px-3.5 pb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                ম্যানেজার কন্ট্রোল
              </div>
              {MANAGER_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[44px] whitespace-nowrap ${
                      active
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          {mode === 'demo' && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl p-2.5 text-xs space-y-2">
              <div className="font-semibold text-amber-900 dark:text-amber-200">ডেমো প্রিভিউ মোড</div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => switchDemoRole('manager')}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    isManager
                      ? 'bg-amber-700 text-white'
                      : 'bg-white dark:bg-slate-800 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800'
                  }`}
                >
                  ম্যানেজার
                </button>
                <button
                  type="button"
                  onClick={() => switchDemoRole('member')}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    !isManager
                      ? 'bg-amber-700 text-white'
                      : 'bg-white dark:bg-slate-800 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800'
                  }`}
                >
                  সদস্য
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন'}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-between gap-2 transition-colors whitespace-nowrap"
          >
            <span className="flex items-center gap-2">
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
              <span>{isDark ? 'লাইট মোড' : 'ডার্ক মোড'}</span>
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {isDark ? 'চালু' : 'বন্ধ'}
            </span>
          </button>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{currentUser?.name}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {isManager ? 'মিল ম্যানেজার' : 'মেস সদস্য'}
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label="লগআউট"
              title="লগআউট"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 lg:pl-72 flex flex-col min-w-0">
        {/* Compact Sticky Top Bar (<56px height) */}
        <header
          className={`sticky top-0 z-20 h-14 backdrop-blur-sm border-b px-4 sm:px-6 flex items-center justify-between gap-4 no-print ${
            activeTodayFeast
              ? 'bg-amber-50/90 dark:bg-amber-950/75 border-amber-200 dark:border-amber-800/60'
              : 'bg-white/95 dark:bg-slate-900/95 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold text-slate-900 dark:text-slate-100 text-base truncate md:hidden">
              {route === 'dashboard' ? settings.messName : activeItem.label}
            </span>
            <h1 className="hidden md:block text-base font-bold text-slate-900 dark:text-slate-100 truncate">
              {activeItem.label}
            </h1>
            {activeTodayFeast && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-lg bg-amber-100 dark:bg-amber-900/60 border border-amber-300 dark:border-amber-700 px-2 py-0.5 text-xs font-bold text-amber-900 dark:text-amber-200 whitespace-nowrap">
                <PartyPopper className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300" />
                <span>ফিস্ট ডে</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
              {formatMonthYearBn(selectedMonthKey)}
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-600">
              ·
            </span>
            <span className="hidden sm:inline whitespace-nowrap">{formatDateBn(todayStr)}</span>
            <button
              type="button"
              onClick={toggleTheme}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              aria-label={isDark ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন'}
              title={isDark ? 'লাইট মোড' : 'ডার্ক মোড'}
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={logout}
              className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="লগআউট"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Action Toast Banner */}
        {actionFeedback && (
          <div className="px-4 sm:px-6 pt-3 no-print">
            <div
              role="status"
              className={`max-w-7xl mx-auto rounded-xl px-4 py-2.5 text-sm flex items-center justify-between gap-3 border ${
                actionFeedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                  : 'bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-900 text-red-900 dark:text-red-200'
              }`}
            >
              <span>{actionFeedback.message}</span>
              <button
                type="button"
                onClick={clearActionFeedback}
                aria-label="বার্তা বন্ধ করুন"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-6 pb-24 md:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (60px height, combined with 56px header = 116px <= 13.7% of 844px) */}
      <nav
        aria-label="মোবাইল নেভিগেশন"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-[60px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center no-print"
      >
        {[
          { id: 'dashboard' as AppRoute, label: 'ড্যাশবোর্ড', icon: Home },
          { id: 'meals' as AppRoute, label: 'মিল', icon: Utensils },
          { id: 'bazar' as AppRoute, label: 'বাজার', icon: ShoppingBasket },
          { id: 'joma' as AppRoute, label: 'জমা', icon: Wallet },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = route === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavClick(tab.id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          aria-expanded={mobileDrawerOpen}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            ['statistics', 'history', 'reports', 'profile', 'members', 'accounting', 'admin'].includes(route)
              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Menu className="w-5 h-5" />
          <span className="whitespace-nowrap">আরও</span>
        </button>
      </nav>

      {/* Mobile Drawer Sheet for secondary & manager navigation */}
      {mobileDrawerOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/50 backdrop-blur-xs no-print">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl p-5 max-h-[85vh] overflow-y-auto space-y-5 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-900 dark:text-slate-100">{currentUser?.name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {settings.messName} · {isManager ? 'মিল ম্যানেজার' : 'মেস সদস্য'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="মেনু বন্ধ করুন"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {mode === 'demo' && (
              <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl p-3 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-amber-900 dark:text-amber-200">ডেমো ভূমিকা পরিবর্তন:</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      switchDemoRole('manager');
                      setMobileDrawerOpen(false);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                      isManager
                        ? 'bg-amber-700 text-white'
                        : 'bg-white dark:bg-slate-800 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800'
                    }`}
                  >
                    ম্যানেজার
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      switchDemoRole('member');
                      setMobileDrawerOpen(false);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                      !isManager
                        ? 'bg-amber-700 text-white'
                        : 'bg-white dark:bg-slate-800 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800'
                    }`}
                  >
                    সদস্য
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              {[...CORE_NAV_ITEMS.slice(4), ...(isManager ? MANAGER_NAV_ITEMS : [])].map((item) => {
                const Icon = item.icon;
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-left text-sm font-medium min-h-[48px] ${
                      active
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold text-sm flex items-center justify-center gap-2"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              <span>{isDark ? 'লাইট মোডে ফিরুন' : 'ডার্ক মোড চালু করুন'}</span>
            </button>

            <button
              type="button"
              onClick={logout}
              className="w-full min-h-[48px] rounded-xl border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 font-semibold text-sm flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>লগআউট করুন</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
