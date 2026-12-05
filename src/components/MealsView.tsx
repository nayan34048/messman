import React, { useMemo, useState } from 'react';
import { Minus, Moon, Plus, Sun } from 'lucide-react';
import { useMess } from '../context/MessContext';
import {
  buildMealRegisterMatrix,
  canEditMealSlot,
  formatDateBn,
  formatDeadlineHourBn,
  formatMonthYearBn,
  formatShortDateBn,
  getTodayDateStr,
  getTomorrowDateStr,
  resolveEffectiveDefaultEndDate,
  resolveMemberMealForDate,
  toBengaliDigits,
} from '../utils/accounting';
import { ExpandSection } from './ExpandSection';
import { MealOffRangePanel } from './MealOffRangePanel';

export const MealsView: React.FC = () => {
  const {
    currentUser,
    isManager,
    members,
    meals,
    mealOffRanges,
    selectedMonthKey,
    selectedMonthAccount,
    settings,
    currentLedger,
    updateMealCount,
  } = useMess();

  const todayStr = getTodayDateStr();
  const defaultDate = todayStr.startsWith(selectedMonthKey) ? todayStr : `${selectedMonthKey}-01`;
  const [selectedDate, setSelectedDate] = useState<string>(defaultDate);
  const [registerOpen, setRegisterOpen] = useState(false);

  const tomorrowStr = getTomorrowDateStr();
  const activeMembers = useMemo(
    () => members.filter((m) => m.isActive || currentLedger.memberSummaries.some((s) => s.memberId === m.uid)),
    [members, currentLedger.memberSummaries]
  );

  const effectiveDefaultEnd = useMemo(
    () =>
      resolveEffectiveDefaultEndDate({
        monthStatus: currentLedger.status,
        monthlyAccount: selectedMonthAccount,
      }),
    [currentLedger.status, selectedMonthAccount]
  );

  const matrix = useMemo(
    () =>
      buildMealRegisterMatrix(selectedMonthKey, activeMembers, meals, {
        mealOffRanges,
        defaultOnEnabled: Boolean(effectiveDefaultEnd),
        defaultOnUpToDate: effectiveDefaultEnd,
      }),
    [selectedMonthKey, activeMembers, meals, mealOffRanges, effectiveDefaultEnd]
  );

  const selectedDateResolvedMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof resolveMemberMealForDate>>();
    const allowDefault = currentLedger.status !== 'closed';
    for (const member of activeMembers) {
      map.set(
        member.uid,
        resolveMemberMealForDate({
          member,
          date: selectedDate,
          meals,
          mealOffRanges,
          defaultOnEnabled: allowDefault,
          allowFutureDefault: true,
        })
      );
    }
    return map;
  }, [activeMembers, selectedDate, meals, mealOffRanges, currentLedger.status]);

  const selectedDateSummary = useMemo(() => {
    let day = 0;
    let night = 0;
    let total = 0;
    for (const resolved of selectedDateResolvedMap.values()) {
      day += resolved.dayMeal;
      night += resolved.nightMeal;
      total += resolved.total;
    }
    return { day, night, total };
  }, [selectedDateResolvedMap]);

  const selfMember = useMemo(
    () => activeMembers.find((m) => m.uid === currentUser?.uid) ?? null,
    [activeMembers, currentUser?.uid]
  );

  const renderMemberMealToggleCard = (memberId: string, memberName: string, isSelf: boolean) => {
    const cell = selectedDateResolvedMap.get(memberId) ?? {
      dayMeal: 0,
      nightMeal: 0,
      total: 0,
      dayOffByRange: null,
      nightOffByRange: null,
    };
    const role = isManager ? 'manager' : 'member';
    const dayCheck = canEditMealSlot({
      role,
      targetMemberId: memberId,
      currentUid: currentUser?.uid ?? '',
      targetDate: selectedDate,
      slot: 'day',
      monthStatus: currentLedger.status,
      settings,
    });
    const nightCheck = canEditMealSlot({
      role,
      targetMemberId: memberId,
      currentUid: currentUser?.uid ?? '',
      targetDate: selectedDate,
      slot: 'night',
      monthStatus: currentLedger.status,
      settings,
    });
    const dayLockedByTime = selectedDate === todayStr && !dayCheck.allowed && isSelf;
    const nightLockedByTime = selectedDate === todayStr && !nightCheck.allowed && isSelf;

    return (
      <div
        key={memberId}
        className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 space-y-4 ${
          isSelf ? 'border-emerald-300 dark:border-emerald-700' : 'border-slate-200 dark:border-slate-800'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-base font-bold text-slate-900 dark:text-slate-100">
              {memberName} {isSelf ? '(আপনি)' : ''}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {formatDateBn(selectedDate)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">মোট মিল</div>
            <div className="text-xl font-bold font-mono-num tabular-nums text-emerald-700 dark:text-emerald-400">
              {toBengaliDigits(cell.total)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-100 dark:border-slate-800 pt-3">
          {/* Day Meal */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                <Sun className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>দুপুর</span>
              </span>
              {dayLockedByTime ? (
                <span className="font-semibold text-amber-800 dark:text-amber-300">সময় শেষ · লক</span>
              ) : (
                <span className="font-mono-num text-slate-500 dark:text-slate-400">
                  {cell.dayMeal > 0 ? `${toBengaliDigits(cell.dayMeal)}টি` : 'বন্ধ'}
                </span>
              )}
            </div>

            <div className="grid grid-cols-[36px_1fr_36px] items-center gap-1 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl p-1">
              <button
                type="button"
                disabled={!dayCheck.allowed}
                aria-label={`${memberName} দুপুরের খাবার কমান`}
                onClick={() => updateMealCount(memberId, selectedDate, Math.max(0, cell.dayMeal - 1), cell.nightMeal)}
                className="h-9 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!dayCheck.allowed}
                aria-pressed={cell.dayMeal > 0}
                onClick={() => updateMealCount(memberId, selectedDate, cell.dayMeal > 0 ? 0 : 1, cell.nightMeal)}
                className={`h-9 px-2 rounded-lg text-xs font-semibold transition-colors disabled:opacity-40 ${
                  cell.dayMeal > 0
                    ? 'bg-emerald-700 dark:bg-emerald-600 text-white hover:bg-emerald-800 dark:hover:bg-emerald-500'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {cell.dayMeal > 0 ? `চালু · ${toBengaliDigits(cell.dayMeal)}` : 'বন্ধ · ০'}
              </button>
              <button
                type="button"
                disabled={!dayCheck.allowed}
                aria-label={`${memberName} দুপুরের খাবার বাড়ান`}
                onClick={() => updateMealCount(memberId, selectedDate, cell.dayMeal + 1, cell.nightMeal)}
                className="h-9 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Night Meal */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                <Moon className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
                <span>রাত</span>
              </span>
              {nightLockedByTime ? (
                <span className="font-semibold text-amber-800 dark:text-amber-300">সময় শেষ · লক</span>
              ) : (
                <span className="font-mono-num text-slate-500 dark:text-slate-400">
                  {cell.nightMeal > 0 ? `${toBengaliDigits(cell.nightMeal)}টি` : 'বন্ধ'}
                </span>
              )}
            </div>

            <div className="grid grid-cols-[36px_1fr_36px] items-center gap-1 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl p-1">
              <button
                type="button"
                disabled={!nightCheck.allowed}
                aria-label={`${memberName} রাতের খাবার কমান`}
                onClick={() => updateMealCount(memberId, selectedDate, cell.dayMeal, Math.max(0, cell.nightMeal - 1))}
                className="h-9 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!nightCheck.allowed}
                aria-pressed={cell.nightMeal > 0}
                onClick={() => updateMealCount(memberId, selectedDate, cell.dayMeal, cell.nightMeal > 0 ? 0 : 1)}
                className={`h-9 px-2 rounded-lg text-xs font-semibold transition-colors disabled:opacity-40 ${
                  cell.nightMeal > 0
                    ? 'bg-emerald-700 dark:bg-emerald-600 text-white hover:bg-emerald-800 dark:hover:bg-emerald-500'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {cell.nightMeal > 0 ? `চালু · ${toBengaliDigits(cell.nightMeal)}` : 'বন্ধ · ০'}
              </button>
              <button
                type="button"
                disabled={!nightCheck.allowed}
                aria-label={`${memberName} রাতের খাবার বাড়ান`}
                onClick={() => updateMealCount(memberId, selectedDate, cell.dayMeal, cell.nightMeal + 1)}
                className="h-9 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {(cell.dayOffByRange || cell.nightOffByRange) && (
          <div className="text-[11px] text-amber-800 dark:text-amber-300 border-t border-slate-100 dark:border-slate-800 pt-2">
            নির্ধারিত মিল বন্ধ সক্রিয় (
            {cell.dayOffByRange && cell.nightOffByRange
              ? 'দুপুর ও রাত'
              : cell.dayOffByRange
                ? 'শুধু দুপুর'
                : 'শুধু রাত'}
            )
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Minimal Header + Date Selector */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            মিল তালিকা — {formatMonthYearBn(selectedMonthKey)}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {settings.enforceMealDeadline
              ? `সময়সীমা: দুপুর ${formatDeadlineHourBn(settings.dayMealDeadlineHour)} · রাত ${formatDeadlineHourBn(settings.nightMealDeadlineHour)}`
              : 'যেকোনো সময় মিল অন/অফ করুন'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            id="meal-date-picker"
            aria-label="তারিখ নির্বাচন"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          {selectedDate !== tomorrowStr && tomorrowStr.startsWith(selectedMonthKey) && (
            <button
              type="button"
              onClick={() => setSelectedDate(tomorrowStr)}
              className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              আগামীকাল ({formatShortDateBn(tomorrowStr)})
            </button>
          )}
        </div>
      </section>

      {/* Primary Focus: Your Daily Meal On/Off Toggle */}
      {selfMember && renderMemberMealToggleCard(selfMember.uid, selfMember.name, true)}

      {/* Date-Range Meal OFF Scheduler */}
      <MealOffRangePanel testId="meals-expand-off-range" />

      {/* Expand 1: All Members Daily Toggles */}
      <ExpandSection
        testId="meals-expand-members"
        title={`সকল সদস্যের দৈনিক মিল (${toBengaliDigits(activeMembers.length)} জন)`}
        subtitle={`${formatDateBn(selectedDate)} · দুপুর ${toBengaliDigits(selectedDateSummary.day)} · রাত ${toBengaliDigits(selectedDateSummary.night)}`}
        summaryText={`মোট ${toBengaliDigits(selectedDateSummary.total)}`}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeMembers.map((m) => renderMemberMealToggleCard(m.uid, m.name, m.uid === currentUser?.uid))}
        </div>
      </ExpandSection>

      {/* Expand 2: Monthly Meal Number Register */}
      <ExpandSection
        testId="meals-expand-register"
        title={`মাসিক মিল নম্বর রেজিস্টার (${formatMonthYearBn(selectedMonthKey)})`}
        subtitle="তারিখে ক্লিক করে ওই দিনের এডিটরে যান"
        summaryText={`মোট ${toBengaliDigits(currentLedger.totalMeals)} মিল`}
        open={registerOpen}
        onToggle={setRegisterOpen}
      >
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-sm border-collapse min-w-[600px]">
            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300">
              <tr>
                <th className="sticky left-0 z-10 bg-slate-50 dark:bg-slate-800 py-3 px-4 text-left font-semibold border-r border-slate-200 dark:border-slate-700 whitespace-nowrap">
                  তারিখ
                </th>
                {activeMembers.map((m) => (
                  <th key={m.uid} className="py-3 px-3 text-center font-semibold whitespace-nowrap">
                    {m.name}
                  </th>
                ))}
                <th className="py-3 px-4 text-right font-semibold bg-slate-100/80 dark:bg-slate-800 whitespace-nowrap">
                  দৈনিক মোট
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {matrix.map((row) => {
                const isToday = row.date === todayStr;
                return (
                  <tr
                    key={row.date}
                    className={
                      isToday
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/30'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/50'
                    }
                  >
                    <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 py-2.5 px-4 border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedDate(row.date)}
                        className="text-left font-medium text-slate-800 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-400 hover:underline"
                      >
                        {formatShortDateBn(row.date)}
                      </button>
                    </td>
                    {activeMembers.map((m) => {
                      const cell = row.cells[m.uid];
                      return (
                        <td
                          key={m.uid}
                          className="py-2.5 px-3 text-center font-mono-num tabular-nums text-slate-800 dark:text-slate-200"
                          title={`দুপুর ${cell.dayMeal}, রাত ${cell.nightMeal}`}
                        >
                          {toBengaliDigits(cell.total)}
                        </td>
                      );
                    })}
                    <td className="py-2.5 px-4 text-right font-bold font-mono-num tabular-nums bg-slate-50/60 dark:bg-slate-800/40 text-slate-900 dark:text-slate-100">
                      {toBengaliDigits(row.dailyTotal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-100 dark:bg-slate-800 border-t-2 border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-slate-100">
              <tr>
                <td className="sticky left-0 z-10 bg-slate-100 dark:bg-slate-800 py-3 px-4 border-r border-slate-200 dark:border-slate-700 whitespace-nowrap">
                  মাসিক মোট
                </td>
                {activeMembers.map((m) => {
                  const summary = currentLedger.memberSummaries.find((s) => s.memberId === m.uid);
                  return (
                    <td key={m.uid} className="py-3 px-3 text-center font-mono-num tabular-nums">
                      {toBengaliDigits(summary?.totalMeals ?? 0)}
                    </td>
                  );
                })}
                <td className="py-3 px-4 text-right font-mono-num tabular-nums text-emerald-800 dark:text-emerald-400">
                  {toBengaliDigits(currentLedger.totalMeals)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </ExpandSection>
    </div>
  );
};
