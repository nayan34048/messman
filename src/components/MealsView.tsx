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
  toBengaliDigits,
} from '../utils/accounting';

export const MealsView: React.FC = () => {
  const {
    currentUser,
    isManager,
    members,
    meals,
    selectedMonthKey,
    settings,
    currentLedger,
    updateMealCount,
  } = useMess();

  const [viewMode, setViewMode] = useState<'daily' | 'monthly'>('daily');
  const todayStr = getTodayDateStr();
  const defaultDate = todayStr.startsWith(selectedMonthKey) ? todayStr : `${selectedMonthKey}-01`;
  const [selectedDate, setSelectedDate] = useState<string>(defaultDate);

  const tomorrowStr = getTomorrowDateStr();
  const activeMembers = useMemo(
    () => members.filter((m) => m.isActive || currentLedger.memberSummaries.some((s) => s.memberId === m.uid)),
    [members, currentLedger.memberSummaries]
  );

  const matrix = useMemo(
    () => buildMealRegisterMatrix(selectedMonthKey, activeMembers, meals),
    [selectedMonthKey, activeMembers, meals]
  );

  const selectedDayRow = useMemo(
    () => matrix.find((r) => r.date === selectedDate),
    [matrix, selectedDate]
  );

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            মিল ব্যবস্থাপনা ও রেজিস্টার — {formatMonthYearBn(selectedMonthKey)}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            দুপুরের খাবার ও রাতের খাবার টগল করুন · পরিবর্তনের সাথে সাথে মাসিক রেজিস্টার স্বয়ংক্রিয়ভাবে আপডেট হয়
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('daily')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              viewMode === 'daily'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            দৈনিক মিল টগল
          </button>
          <button
            type="button"
            onClick={() => setViewMode('monthly')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              viewMode === 'monthly'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            মিল নম্বর রেজিস্টার
          </button>
        </div>
      </section>

      {/* Daily Toggles & Quantities */}
      {viewMode === 'daily' && (
        <section className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <label htmlFor="meal-date-picker" className="text-sm font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                তারিখ নির্বাচন:
              </label>
              <input
                id="meal-date-picker"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="flex items-center gap-4 text-sm">
              <span className="text-slate-600 dark:text-slate-300">
                দুপুর: <strong className="font-mono-num text-slate-900 dark:text-slate-100">{toBengaliDigits(selectedDayRow?.dailyDayTotal ?? 0)}</strong>
              </span>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-600 dark:text-slate-300">
                রাত: <strong className="font-mono-num text-slate-900 dark:text-slate-100">{toBengaliDigits(selectedDayRow?.dailyNightTotal ?? 0)}</strong>
              </span>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
              <span className="text-emerald-800 dark:text-emerald-400 font-semibold">
                মোট: <strong className="font-mono-num">{toBengaliDigits(selectedDayRow?.dailyTotal ?? 0)}</strong>
              </span>
            </div>
          </div>

          {settings.enforceMealDeadline && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
              <span>
                সময়সীমা সক্রিয়: দুপুর {formatDeadlineHourBn(settings.dayMealDeadlineHour)} · রাত {formatDeadlineHourBn(settings.nightMealDeadlineHour)}। নির্ধারিত সময়ের পর আজকের মিল লক হয়ে গণনা হয় এবং আগামীকালের মিল পরিবর্তন করা যায়।
              </span>
              {selectedDate !== tomorrowStr && tomorrowStr.startsWith(selectedMonthKey) && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(tomorrowStr)}
                  className="font-semibold text-emerald-800 dark:text-emerald-300 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg px-2.5 py-1 hover:bg-amber-100/60 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  আগামীকাল ({formatShortDateBn(tomorrowStr)}) দেখুন →
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeMembers.map((member) => {
              const cell = selectedDayRow?.cells[member.uid] ?? { dayMeal: 0, nightMeal: 0, total: 0 };
              const isSelf = member.uid === currentUser?.uid;
              const role = isManager ? 'manager' : 'member';
              const dayCheck = canEditMealSlot({
                role,
                targetMemberId: member.uid,
                currentUid: currentUser?.uid ?? '',
                targetDate: selectedDate,
                slot: 'day',
                monthStatus: currentLedger.status,
                settings,
              });
              const nightCheck = canEditMealSlot({
                role,
                targetMemberId: member.uid,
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
                  key={member.uid}
                  className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 space-y-3.5 ${
                    isSelf ? 'border-emerald-300 dark:border-emerald-700' : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {member.name} {isSelf ? '(আপনি)' : ''}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {formatDateBn(selectedDate)} · দৈনিক মোট: {toBengaliDigits(cell.total)} মিল
                      </div>
                    </div>
                    <div className="text-2xl font-bold font-mono-num tabular-nums text-emerald-700 dark:text-emerald-400">
                      {toBengaliDigits(cell.total)}
                    </div>
                  </div>

                  {/* Day Meal Box */}
                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/70 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                        <Sun className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>দুপুরের খাবার</span>
                      </div>
                      {dayLockedByTime ? (
                        <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">সময় শেষ · লক</span>
                      ) : (
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                          {cell.dayMeal > 0 ? `${toBengaliDigits(cell.dayMeal)}টি মিল` : 'বন্ধ'}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-1.5">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={!dayCheck.allowed}
                          aria-label={`${member.name} দুপুরের খাবার কমান`}
                          onClick={() =>
                            updateMealCount(member.uid, selectedDate, Math.max(0, cell.dayMeal - 1), cell.nightMeal)
                          }
                          className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-8 text-center font-bold font-mono-num tabular-nums text-slate-900 dark:text-slate-100">
                          {toBengaliDigits(cell.dayMeal)}
                        </span>
                        <button
                          type="button"
                          disabled={!dayCheck.allowed}
                          aria-label={`${member.name} দুপুরের খাবার বাড়ান`}
                          onClick={() =>
                            updateMealCount(member.uid, selectedDate, cell.dayMeal + 1, cell.nightMeal)
                          }
                          className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={!dayCheck.allowed}
                        aria-pressed={cell.dayMeal > 0}
                        onClick={() =>
                          updateMealCount(member.uid, selectedDate, cell.dayMeal > 0 ? 0 : 1, cell.nightMeal)
                        }
                        className={`h-9 min-w-[78px] px-3.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-40 ${
                          cell.dayMeal > 0
                            ? 'bg-emerald-700 dark:bg-emerald-600 text-white hover:bg-emerald-800 dark:hover:bg-emerald-500'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {cell.dayMeal > 0 ? 'চালু (ON)' : 'বন্ধ (OFF)'}
                      </button>
                    </div>
                  </div>

                  {/* Night Meal Box */}
                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/70 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                        <Moon className="w-4 h-4 text-slate-700 dark:text-slate-300" />
                        <span>রাতের খাবার</span>
                      </div>
                      {nightLockedByTime ? (
                        <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">সময় শেষ · লক</span>
                      ) : (
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                          {cell.nightMeal > 0 ? `${toBengaliDigits(cell.nightMeal)}টি মিল` : 'বন্ধ'}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-1.5">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={!nightCheck.allowed}
                          aria-label={`${member.name} রাতের খাবার কমান`}
                          onClick={() =>
                            updateMealCount(member.uid, selectedDate, cell.dayMeal, Math.max(0, cell.nightMeal - 1))
                          }
                          className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-8 text-center font-bold font-mono-num tabular-nums text-slate-900 dark:text-slate-100">
                          {toBengaliDigits(cell.nightMeal)}
                        </span>
                        <button
                          type="button"
                          disabled={!nightCheck.allowed}
                          aria-label={`${member.name} রাতের খাবার বাড়ান`}
                          onClick={() =>
                            updateMealCount(member.uid, selectedDate, cell.dayMeal, cell.nightMeal + 1)
                          }
                          className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={!nightCheck.allowed}
                        aria-pressed={cell.nightMeal > 0}
                        onClick={() =>
                          updateMealCount(member.uid, selectedDate, cell.dayMeal, cell.nightMeal > 0 ? 0 : 1)
                        }
                        className={`h-9 min-w-[78px] px-3.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-40 ${
                          cell.nightMeal > 0
                            ? 'bg-emerald-700 dark:bg-emerald-600 text-white hover:bg-emerald-800 dark:hover:bg-emerald-500'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {cell.nightMeal > 0 ? 'চালু (ON)' : 'বন্ধ (OFF)'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Spreadsheet-like Monthly Meal Number Register */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">মিল নম্বর রেজিস্টার ({formatMonthYearBn(selectedMonthKey)})</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              যে কোনো তারিখে ক্লিক করে দৈনিক এডিটরে যান · ডানে-বামে স্ক্রলযোগ্য
            </p>
          </div>
          <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-400">
            মাসিক সর্বমোট মিল: {toBengaliDigits(currentLedger.totalMeals)}
          </div>
        </div>

        <div className="overflow-x-auto">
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
                    className={`${isToday ? 'bg-emerald-50/50 dark:bg-emerald-950/30' : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/50'}`}
                  >
                    <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 py-2.5 px-4 border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDate(row.date);
                          setViewMode('daily');
                        }}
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
      </section>
    </div>
  );
};
