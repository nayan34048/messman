import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BellRing,
  Megaphone,
  Minus,
  Moon,
  PartyPopper,
  Plus,
  ShoppingBasket,
  Sparkles,
  Sun,
  Users,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { useMess } from '../context/MessContext';
import {
  formatBazarShoppers,
  formatDateBn,
  formatDeadlineHourBn,
  formatMonthYearBn,
  formatShortDateBn,
  formatTakaFromPaisa,
  getActiveFeastForDate,
  getEffectiveMealTargetDate,
  getNextMonthKey,
  getTodayDateStr,
  getVisibleNoticesForMember,
  toBengaliDigits,
} from '../utils/accounting';
import { TransactionModal } from './TransactionModal';

export const DashboardView: React.FC = () => {
  const {
    currentUser,
    isManager,
    settings,
    selectedMonthKey,
    setSelectedMonthKey,
    monthlyAccounts,
    meals,
    bazar,
    deposits,
    feastDays,
    notices,
    currentLedger,
    unclosedPreviousMonthKey,
    updateMealCount,
    setRoute,
  } = useMess();

  const [modalType, setModalType] = useState<'bazar' | 'deposit' | null>(null);

  const todayStr = getTodayDateStr();
  const activeDisplayDate = todayStr.startsWith(selectedMonthKey) ? todayStr : `${selectedMonthKey}-01`;
  const activeTodayFeast = useMemo(() => getActiveFeastForDate(feastDays, todayStr), [feastDays, todayStr]);
  const isFestive = Boolean(activeTodayFeast);
  const visibleNotices = useMemo(
    () => getVisibleNoticesForMember(notices, currentUser?.uid ?? ''),
    [notices, currentUser?.uid]
  );

  // Today's daytime and tonight meal counts across all members
  const todayCounts = useMemo(() => {
    let day = 0;
    let night = 0;
    for (const m of meals) {
      if (m.date === todayStr) {
        day += m.dayMeal;
        night += m.nightMeal;
      }
    }
    return { day, night };
  }, [meals, todayStr]);

  const dayTarget = useMemo(
    () => getEffectiveMealTargetDate({ slot: 'day', settings }),
    [settings]
  );
  const nightTarget = useMemo(
    () => getEffectiveMealTargetDate({ slot: 'night', settings }),
    [settings]
  );

  // Logged-in user's meal records for today and the effective toggle target dates
  const myTodayMeal = useMemo(() => {
    const found = meals.find((m) => m.date === todayStr && m.memberId === currentUser?.uid);
    return {
      dayMeal: found?.dayMeal ?? 0,
      nightMeal: found?.nightMeal ?? 0,
    };
  }, [meals, todayStr, currentUser?.uid]);

  const myDayTargetMeal = useMemo(() => {
    const found = meals.find((m) => m.date === dayTarget.targetDate && m.memberId === currentUser?.uid);
    return {
      dayMeal: found?.dayMeal ?? 0,
      nightMeal: found?.nightMeal ?? 0,
    };
  }, [meals, dayTarget.targetDate, currentUser?.uid]);

  const myNightTargetMeal = useMemo(() => {
    const found = meals.find((m) => m.date === nightTarget.targetDate && m.memberId === currentUser?.uid);
    return {
      dayMeal: found?.dayMeal ?? 0,
      nightMeal: found?.nightMeal ?? 0,
    };
  }, [meals, nightTarget.targetDate, currentUser?.uid]);

  const mySummary = useMemo(
    () => currentLedger.memberSummaries.find((s) => s.memberId === currentUser?.uid) ?? null,
    [currentLedger.memberSummaries, currentUser?.uid]
  );

  // Month choices for selector
  const monthOptions = useMemo(() => {
    const keys = new Set<string>([
      settings.activeMonthKey,
      selectedMonthKey,
      getNextMonthKey(settings.activeMonthKey),
      ...monthlyAccounts.map((a) => a.monthKey),
    ]);
    return Array.from(keys).filter(Boolean).sort((a, b) => b.localeCompare(a));
  }, [settings.activeMonthKey, selectedMonthKey, monthlyAccounts]);

  const recentTransactions = useMemo(() => {
    const list = [
      ...bazar.map((b) => ({
        id: `b_${b.id}`,
        kind: 'বাজার' as const,
        memberName: formatBazarShoppers(b),
        date: b.date,
        amountPaisa: b.amountPaisa,
        detail: b.description,
      })),
      ...deposits.map((d) => ({
        id: `d_${d.id}`,
        kind: 'জমা' as const,
        memberName: d.memberName,
        date: d.date,
        amountPaisa: d.amountPaisa,
        detail: d.note || 'নগদ জমা',
      })),
    ];
    return list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  }, [bazar, deposits]);

  const myBalance = mySummary?.closingBalancePaisa ?? 0;

  return (
    <div className="space-y-6">
        {/* Festive Feast Day Banner (shown to everyone when today is a Feast Day) */}
      {activeTodayFeast && (
        <section
          data-testid="festive-feast-banner"
          className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600 dark:from-amber-700 dark:via-orange-700 dark:to-rose-700 text-white p-5 sm:p-7 shadow-md border border-amber-300/60 dark:border-amber-500/40"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 w-44 h-44 rounded-full bg-amber-300/20 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-12 bottom-0 w-32 h-32 rounded-full bg-rose-300/20 blur-xl"
          />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <UtensilsCrossed className="w-6 h-6 sm:w-7 sm:h-7 text-amber-100" />
              </div>
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-100">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>আজ ফিস্ট ডে · উৎসবের বিশেষ দিন</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  {activeTodayFeast.title}
                </h2>
                {activeTodayFeast.note && (
                  <p className="text-sm sm:text-base text-amber-50 font-medium">
                    {activeTodayFeast.note}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-center rounded-xl bg-white/15 border border-white/25 px-3.5 py-2 text-xs sm:text-sm font-bold whitespace-nowrap">
              <PartyPopper className="w-4 h-4 text-amber-100" />
              <span>{formatDateBn(activeTodayFeast.date)}</span>
            </div>
          </div>
        </section>
      )}

      {/* Prominent Large Manager Notices targeted to this user (or All) */}
      {visibleNotices.length > 0 && (
        <section aria-label="জরুরি নোটিশ" className="space-y-3">
          {visibleNotices.map((notice) => {
            const isBazarNotice = notice.category === 'bazar_koren';
            const displayNote =
              notice.note ||
              (isBazarNotice ? 'আজকের বাজার করার জন্য ম্যানেজার অনুরোধ করেছেন।' : '');
            return (
              <div
                key={notice.id}
                data-testid="dashboard-notice-card"
                className={`rounded-2xl border-2 p-5 sm:p-6 shadow-sm transition-colors ${
                  isBazarNotice
                    ? 'bg-gradient-to-r from-amber-50 via-orange-50/70 to-white dark:from-amber-950/55 dark:via-slate-900 dark:to-slate-900 border-amber-400 dark:border-amber-700/70'
                    : 'bg-gradient-to-r from-indigo-50 via-sky-50/60 to-white dark:from-indigo-950/55 dark:via-slate-900 dark:to-slate-900 border-indigo-300 dark:border-indigo-700/70'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    <div
                      className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                        isBazarNotice
                          ? 'bg-amber-600 text-white'
                          : 'bg-indigo-700 text-white'
                      }`}
                    >
                      {isBazarNotice ? (
                        <ShoppingBasket className="w-6 h-6 sm:w-7 sm:h-7" />
                      ) : (
                        <BellRing className="w-6 h-6 sm:w-7 sm:h-7" />
                      )}
                    </div>
                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ${
                            isBazarNotice
                              ? 'bg-amber-200/80 dark:bg-amber-900/60 text-amber-950 dark:text-amber-200'
                              : 'bg-indigo-200/75 dark:bg-indigo-900/60 text-indigo-950 dark:text-indigo-200'
                          }`}
                        >
                          <Megaphone className="w-3.5 h-3.5" />
                          <span>{isBazarNotice ? 'বাজার করেন' : 'অন্যান্য নোটিশ'}</span>
                        </span>
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                          {notice.audienceType === 'all'
                            ? 'সকল সদস্যের জন্য'
                            : `প্রাপক: ${notice.targetMemberNames.join(', ')}`}
                        </span>
                      </div>

                      <h3
                        className={`text-xl sm:text-2xl font-extrabold tracking-tight ${
                          isBazarNotice
                            ? 'text-amber-950 dark:text-amber-200'
                            : 'text-indigo-950 dark:text-indigo-200'
                        }`}
                      >
                        {isBazarNotice ? 'বাজার করার নির্দেশনা' : 'ম্যানেজারের নোটিশ'}
                      </h3>

                      {displayNote && (
                        <p className="text-base sm:text-lg font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                          {displayNote}
                        </p>
                      )}

                      <div className="text-xs text-slate-500 dark:text-slate-400 pt-0.5">
                        প্রেরক: {notice.createdByName} · {formatDateBn(notice.createdAt.slice(0, 10))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Alert when previous month is still open and has not carried forward balances */}
      {unclosedPreviousMonthKey && (
        <section
          data-testid="unclosed-prev-month-banner"
          className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/70 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="text-xs sm:text-sm text-amber-950 dark:text-amber-200 leading-relaxed">
            <strong>{formatMonthYearBn(unclosedPreviousMonthKey)}</strong> মাসের হিসাব এখনো ক্লোজ করা হয়নি। ওই মাসের সমাপনী জের এই মাসের জমার সাথে যোগ করতে অনুগ্রহ করে মাসটি ক্লোজ করুন।
          </div>
          {isManager && (
            <button
              type="button"
              onClick={() => {
                setSelectedMonthKey(unclosedPreviousMonthKey);
                setRoute('accounting');
              }}
              className="min-h-[38px] px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold whitespace-nowrap self-start sm:self-center transition-colors"
            >
              {formatMonthYearBn(unclosedPreviousMonthKey)} ক্লোজ করুন
            </button>
          )}
        </section>
      )}

      {/* Header Banner: Running Month, Year & Date + Primary CTAs */}
      <section
        className={`border rounded-2xl p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 ${
          isFestive
            ? 'bg-gradient-to-br from-amber-50/90 via-white to-rose-50/70 dark:from-amber-950/45 dark:via-slate-900 dark:to-rose-950/35 border-amber-300 dark:border-amber-700/60'
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
        }`}
      >
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <span>{settings.messName}</span>
            <span aria-hidden="true">·</span>
            <span>{currentLedger.status === 'closed' ? 'মাস ক্লোজড' : 'চলমান মাস'}</span>
          </div>
          <div className="flex flex-wrap items-center justify-between sm:justify-start gap-x-3 gap-y-2">
            <div className="flex items-baseline gap-2.5">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                {formatMonthYearBn(selectedMonthKey)}
              </h2>
              <span className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
                {formatDateBn(activeDisplayDate)}
              </span>
            </div>
            <select
              id="dash-month-select"
              aria-label="মাস পরিবর্তন"
              value={selectedMonthKey}
              onChange={(e) => setSelectedMonthKey(e.target.value)}
              className="text-xs font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 rounded-lg px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {monthOptions.map((mk) => (
                <option key={mk} value={mk}>
                  {formatMonthYearBn(mk)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setModalType('bazar')}
            className="flex-1 sm:flex-none min-h-[48px] px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <ShoppingBasket className="w-4 h-4" />
            <span>বাজার যোগ করুন</span>
          </button>
          <button
            type="button"
            onClick={() => setModalType('deposit')}
            className="flex-1 sm:flex-none min-h-[48px] px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Wallet className="w-4 h-4" />
            <span>টাকা জমা দিন</span>
          </button>
        </div>
      </section>

      {/* Primary Metrics: Large Meal Rate + Large Day & Night Counters */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Large Monthly Meal Rate */}
        <div
          className={`text-white rounded-2xl p-6 flex flex-col justify-between space-y-4 ${
            isFestive
              ? 'bg-gradient-to-br from-amber-800 via-orange-800 to-rose-900 border border-amber-300/60 dark:border-amber-500/40'
              : 'bg-emerald-800 dark:bg-emerald-900 dark:border dark:border-emerald-700/60'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-sm font-medium ${isFestive ? 'text-amber-100' : 'text-emerald-100'}`}>
              বর্তমান মাসিক মিল রেট
            </span>
            <span className={`text-xs ${isFestive ? 'text-amber-200' : 'text-emerald-200'}`}>
              মোট বাজার ÷ মোট মিল
            </span>
          </div>
          <div
            data-testid="meal-rate-value"
            className="text-4xl sm:text-5xl font-bold font-mono-num tracking-tight tabular-nums"
          >
            {formatTakaFromPaisa(currentLedger.mealRatePaisa, { showDecimals: true })}
          </div>
          <div
            className={`text-xs flex items-center justify-between border-t pt-3 ${
              isFestive ? 'text-amber-100 border-amber-600/60' : 'text-emerald-100 border-emerald-700/70'
            }`}
          >
            <span>মোট মিল: {toBengaliDigits(currentLedger.totalMeals)}</span>
            <span>মোট বাজার: {formatTakaFromPaisa(currentLedger.totalBazarPaisa)}</span>
          </div>
        </div>

        {/* Today's Daytime Meal Counter */}
        <div
          className={`border rounded-2xl p-5 flex flex-col justify-between space-y-4 ${
            isFestive
              ? 'bg-gradient-to-b from-amber-50/60 to-white dark:from-amber-950/35 dark:to-slate-900 border-amber-300 dark:border-amber-700/60'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300 block">আজকের দুপুরের মিল</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {settings.enforceMealDeadline
                  ? `শেষ সময়: ${formatDeadlineHourBn(settings.dayMealDeadlineHour)}`
                  : 'যেকোনো সময় পরিবর্তনযোগ্য'}
              </span>
            </div>
            <Sun className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          </div>
          <div
            data-testid="today-day-meals"
            className="text-4xl font-bold text-slate-900 dark:text-slate-100 font-mono-num tabular-nums"
          >
            {toBengaliDigits(todayCounts.day)}
          </div>
          {currentUser && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/70 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {dayTarget.isTargetingTomorrow
                    ? `আগামীকাল (${formatShortDateBn(dayTarget.targetDate)})`
                    : 'আপনার আজকের দুপুর'}
                </span>
                {dayTarget.deadlinePassedForToday ? (
                  <span className="font-semibold text-amber-800 dark:text-amber-300">
                    আজ: {toBengaliDigits(myTodayMeal.dayMeal)} (সময় শেষ)
                  </span>
                ) : (
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {toBengaliDigits(myDayTargetMeal.dayMeal)}টি
                  </span>
                )}
              </div>

              <div className="grid grid-cols-[40px_1fr_40px] items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-1">
                <button
                  type="button"
                  aria-label="দুপুরের খাবার কমান"
                  onClick={() =>
                    updateMealCount(
                      currentUser.uid,
                      dayTarget.targetDate,
                      Math.max(0, myDayTargetMeal.dayMeal - 1),
                      myDayTargetMeal.nightMeal
                    )
                  }
                  className="h-9 w-full rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="দুপুরের খাবার টগল"
                  onClick={() =>
                    updateMealCount(
                      currentUser.uid,
                      dayTarget.targetDate,
                      myDayTargetMeal.dayMeal > 0 ? 0 : 1,
                      myDayTargetMeal.nightMeal
                    )
                  }
                  className={`h-9 w-full px-3 rounded-lg text-xs font-semibold transition-colors ${
                    myDayTargetMeal.dayMeal > 0
                      ? 'bg-emerald-700 dark:bg-emerald-600 text-white hover:bg-emerald-800 dark:hover:bg-emerald-500'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {myDayTargetMeal.dayMeal > 0
                    ? `চালু · ${toBengaliDigits(myDayTargetMeal.dayMeal)}টি`
                    : 'বন্ধ · ০টি'}
                </button>
                <button
                  type="button"
                  aria-label="দুপুরের খাবার বাড়ান"
                  onClick={() =>
                    updateMealCount(
                      currentUser.uid,
                      dayTarget.targetDate,
                      myDayTargetMeal.dayMeal + 1,
                      myDayTargetMeal.nightMeal
                    )
                  }
                  className="h-9 w-full rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Tonight's Meal Counter */}
        <div
          className={`border rounded-2xl p-5 flex flex-col justify-between space-y-4 ${
            isFestive
              ? 'bg-gradient-to-b from-amber-50/60 to-white dark:from-amber-950/35 dark:to-slate-900 border-amber-300 dark:border-amber-700/60'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300 block">আজকের রাতের মিল</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {settings.enforceMealDeadline
                  ? `শেষ সময়: ${formatDeadlineHourBn(settings.nightMealDeadlineHour)}`
                  : 'যেকোনো সময় পরিবর্তনযোগ্য'}
              </span>
            </div>
            <Moon className="w-5 h-5 text-slate-700 dark:text-slate-300 shrink-0" />
          </div>
          <div
            data-testid="today-night-meals"
            className="text-4xl font-bold text-slate-900 dark:text-slate-100 font-mono-num tabular-nums"
          >
            {toBengaliDigits(todayCounts.night)}
          </div>
          {currentUser && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/70 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {nightTarget.isTargetingTomorrow
                    ? `আগামীকাল (${formatShortDateBn(nightTarget.targetDate)})`
                    : 'আপনার আজকের রাত'}
                </span>
                {nightTarget.deadlinePassedForToday ? (
                  <span className="font-semibold text-amber-800 dark:text-amber-300">
                    আজ: {toBengaliDigits(myTodayMeal.nightMeal)} (সময় শেষ)
                  </span>
                ) : (
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {toBengaliDigits(myNightTargetMeal.nightMeal)}টি
                  </span>
                )}
              </div>

              <div className="grid grid-cols-[40px_1fr_40px] items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-1">
                <button
                  type="button"
                  aria-label="রাতের খাবার কমান"
                  onClick={() =>
                    updateMealCount(
                      currentUser.uid,
                      nightTarget.targetDate,
                      myNightTargetMeal.dayMeal,
                      Math.max(0, myNightTargetMeal.nightMeal - 1)
                    )
                  }
                  className="h-9 w-full rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="রাতের খাবার টগল"
                  onClick={() =>
                    updateMealCount(
                      currentUser.uid,
                      nightTarget.targetDate,
                      myNightTargetMeal.dayMeal,
                      myNightTargetMeal.nightMeal > 0 ? 0 : 1
                    )
                  }
                  className={`h-9 w-full px-3 rounded-lg text-xs font-semibold transition-colors ${
                    myNightTargetMeal.nightMeal > 0
                      ? 'bg-emerald-700 dark:bg-emerald-600 text-white hover:bg-emerald-800 dark:hover:bg-emerald-500'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {myNightTargetMeal.nightMeal > 0
                    ? `চালু · ${toBengaliDigits(myNightTargetMeal.nightMeal)}টি`
                    : 'বন্ধ · ০টি'}
                </button>
                <button
                  type="button"
                  aria-label="রাতের খাবার বাড়ান"
                  onClick={() =>
                    updateMealCount(
                      currentUser.uid,
                      nightTarget.targetDate,
                      myNightTargetMeal.dayMeal,
                      myNightTargetMeal.nightMeal + 1
                    )
                  }
                  className="h-9 w-full rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Personal Financial Breakdown (including Net Joma = previous jer + new month joma) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            আপনার ব্যক্তিগত আর্থিক হিসাব ({currentUser?.name})
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            মোট মিল: {toBengaliDigits(mySummary?.totalMeals ?? 0)}টি
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">পূর্বের মাসের জের</div>
            <div
              data-testid="personal-opening-jer"
              className={`text-xl font-bold font-mono-num tabular-nums ${
                (mySummary?.openingBalancePaisa ?? 0) < 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {formatTakaFromPaisa(mySummary?.openingBalancePaisa ?? 0, { signed: true })}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">নতুন মাসের জমা</div>
            <div
              data-testid="personal-new-joma"
              className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono-num tabular-nums"
            >
              {formatTakaFromPaisa(mySummary?.depositsPaisa ?? 0)}
            </div>
          </div>

          <div className="bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/70 rounded-2xl p-4 space-y-1">
            <div className="text-xs font-medium text-sky-900 dark:text-sky-300">নিট জমা (জের + জমা)</div>
            <div
              data-testid="personal-net-joma"
              className={`text-xl font-bold font-mono-num tabular-nums ${
                (mySummary?.netJomaPaisa ?? 0) < 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-sky-900 dark:text-sky-200'
              }`}
            >
              {formatTakaFromPaisa(mySummary?.netJomaPaisa ?? 0, { signed: true })}
            </div>
            <div className="text-[11px] text-sky-700 dark:text-sky-400">পূর্বের জের + নতুন জমা</div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">বাজার করেছেন (তহবিল)</div>
            <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono-num tabular-nums">
              {formatTakaFromPaisa(mySummary?.bazarPaisa ?? 0)}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">ব্যক্তিগত মিল খরচ</div>
            <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono-num tabular-nums">
              {formatTakaFromPaisa(mySummary?.mealExpensePaisa ?? 0)}
            </div>
          </div>

          <div
            className={`rounded-2xl p-4 space-y-1 border ${
              myBalance >= 0
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70'
                : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/70'
            }`}
          >
            <div className="text-xs font-medium text-slate-700 dark:text-slate-300">বর্তমান জমার ব্যালেন্স</div>
            <div
              data-testid="personal-closing-balance"
              className={`text-xl font-bold font-mono-num tabular-nums ${
                myBalance >= 0 ? 'text-emerald-800 dark:text-emerald-300' : 'text-red-700 dark:text-red-400'
              }`}
            >
              {formatTakaFromPaisa(myBalance, { signed: true })}
            </div>
            <div
              className={`text-xs font-semibold ${
                myBalance >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
              }`}
            >
              {myBalance >= 0 ? 'টাকা পাওনা' : 'টাকা বাকি'}
            </div>
          </div>
        </div>
      </section>

      {/* Combined Mess Summary Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">মেসের মোট মিল</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono-num tabular-nums mt-1">
            {toBengaliDigits(currentLedger.totalMeals)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            দুপুর {toBengaliDigits(currentLedger.totalDayMeals)} · রাত {toBengaliDigits(currentLedger.totalNightMeals)}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">মোট বাজার খরচ</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono-num tabular-nums mt-1">
            {formatTakaFromPaisa(currentLedger.totalBazarPaisa)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{toBengaliDigits(bazar.length)}টি এন্ট্রি</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">নিট জমা তহবিল (জের + নতুন)</div>
          <div
            data-testid="mess-net-joma"
            className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono-num tabular-nums mt-1"
          >
            {formatTakaFromPaisa(currentLedger.totalNetJomaPaisa, { signed: true })}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            নতুন জমা {formatTakaFromPaisa(currentLedger.totalDepositsPaisa)} · হাতে আছে:{' '}
            {formatTakaFromPaisa(
              currentLedger.totalNetJomaPaisa - currentLedger.totalBazarPaisa + currentLedger.totalAdjustmentsPaisa,
              { signed: true }
            )}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">সক্রিয় সদস্য</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono-num tabular-nums mt-1">
            {toBengaliDigits(currentLedger.memberSummaries.filter((m) => m.isActive).length)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">জন সদস্য হিসাবভুক্ত</div>
        </div>
      </section>

      {/* Manager Administrative Summary Table + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isManager ? 'ম্যানেজার ওভারভিউ: সবার ব্যালেন্স' : 'সদস্যদের মাসিক সারসংক্ষেপ'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {formatMonthYearBn(selectedMonthKey)} · পূর্বের জের + নতুন জমা (নিট জমা)
              </p>
            </div>
            {isManager && (
              <button
                type="button"
                onClick={() => setRoute('accounting')}
                className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 whitespace-nowrap"
              >
                <span>মাসিক হিসাব</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[560px]">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-semibold">সদস্য</th>
                  <th className="py-3 px-2.5 font-semibold text-right">মিল</th>
                  <th className="py-3 px-2.5 font-semibold text-right">পূর্বের জের</th>
                  <th className="py-3 px-2.5 font-semibold text-right">নতুন জমা</th>
                  <th className="py-3 px-2.5 font-semibold text-right">নিট জমা</th>
                  <th className="py-3 px-2.5 font-semibold text-right">খরচ</th>
                  <th className="py-3 px-4 font-semibold text-right">ব্যালেন্স</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {currentLedger.memberSummaries.map((s) => (
                  <tr key={s.memberId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">{s.memberName}</td>
                    <td className="py-3 px-2.5 text-right font-mono-num tabular-nums text-slate-700 dark:text-slate-300">
                      {toBengaliDigits(s.totalMeals)}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono-num tabular-nums text-slate-600 dark:text-slate-400">
                      {formatTakaFromPaisa(s.openingBalancePaisa, { signed: true })}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono-num tabular-nums text-slate-700 dark:text-slate-300">
                      {formatTakaFromPaisa(s.depositsPaisa)}
                    </td>
                    <td className="py-3 px-2.5 text-right font-semibold font-mono-num tabular-nums text-sky-800 dark:text-sky-300">
                      {formatTakaFromPaisa(s.netJomaPaisa, { signed: true })}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono-num tabular-nums text-slate-700 dark:text-slate-300">
                      {formatTakaFromPaisa(s.mealExpensePaisa)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-semibold font-mono-num tabular-nums whitespace-nowrap ${
                        s.closingBalancePaisa >= 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {formatTakaFromPaisa(s.closingBalancePaisa, { signed: true })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">সাম্প্রতিক লেনদেন</h3>
            <button
              type="button"
              onClick={() => setRoute('bazar')}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              সব দেখুন
            </button>
          </div>
          {recentTransactions.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              এই মাসে এখনো কোনো বাজার বা জমার এন্ট্রি নেই।
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentTransactions.map((tx) => (
                <li key={tx.id} className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{tx.detail}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                      <span>{tx.kind}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tx.memberName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateBn(tx.date)}</span>
                    </div>
                  </div>
                  <div className="text-sm font-bold font-mono-num tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
                    {formatTakaFromPaisa(tx.amountPaisa)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {isManager && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">ম্যানেজার প্রশাসনিক তথ্য</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                মিল সময়সীমা: {settings.enforceMealDeadline ? `চালু (দুপুর ${formatDeadlineHourBn(settings.dayMealDeadlineHour)}, রাত ${formatDeadlineHourBn(settings.nightMealDeadlineHour)})` : 'বন্ধ (যেকোনো সময় এডিট)'} · অতীত দিনের এডিট: {settings.allowMemberPastDayEdit ? 'অনুমোদিত' : 'শুধু ম্যানেজার'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setRoute('members')}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              সদস্য ব্যবস্থাপনা
            </button>
            <button
              type="button"
              onClick={() => setRoute('admin')}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-slate-600 whitespace-nowrap"
            >
              ফিস্ট ডে, নোটিশ ও সেটিংস
            </button>
          </div>
        </section>
      )}

      <TransactionModal
        open={modalType !== null}
        type={modalType ?? 'bazar'}
        onClose={() => setModalType(null)}
      />
    </div>
  );
};
