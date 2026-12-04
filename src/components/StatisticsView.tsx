import React, { useMemo } from 'react';
import { useMess } from '../context/MessContext';
import {
  formatMonthYearBn,
  formatTakaFromPaisa,
  getNextMonthKey,
  toBengaliDigits,
} from '../utils/accounting';
import { ExpandSection } from './ExpandSection';

export const StatisticsView: React.FC = () => {
  const { settings, monthlyAccounts, selectedMonthKey, setSelectedMonthKey, currentLedger } = useMess();

  const monthOptions = useMemo(() => {
    const keys = new Set<string>([
      settings.activeMonthKey,
      selectedMonthKey,
      getNextMonthKey(settings.activeMonthKey),
      ...monthlyAccounts.map((a) => a.monthKey),
    ]);
    return Array.from(keys).filter(Boolean).sort((a, b) => b.localeCompare(a));
  }, [settings.activeMonthKey, selectedMonthKey, monthlyAccounts]);

  const maxMealsPerMember = useMemo(
    () => Math.max(1, ...currentLedger.memberSummaries.map((s) => s.totalMeals)),
    [currentLedger.memberSummaries]
  );

  const maxMoneyPerMember = useMemo(
    () =>
      Math.max(
        100,
        ...currentLedger.memberSummaries.map((s) =>
          Math.max(0, s.netJomaPaisa, s.depositsPaisa, s.mealExpensePaisa)
        )
      ),
    [currentLedger.memberSummaries]
  );

  return (
    <div className="space-y-5">
      {/* Minimal Header */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            পরিসংখ্যান — {formatMonthYearBn(selectedMonthKey)}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            মাসিক মূল সূচক এবং বিস্তারিত চার্ট ও পরিসংখ্যান
          </p>
        </div>

        <select
          id="stats-month-select"
          aria-label="মাস ফিল্টার"
          value={selectedMonthKey}
          onChange={(e) => setSelectedMonthKey(e.target.value)}
          className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 self-start sm:self-auto"
        >
          {monthOptions.map((mk) => (
            <option key={mk} value={mk}>
              {formatMonthYearBn(mk)}
            </option>
          ))}
        </select>
      </section>

      {/* Minimal 3-Card Focus Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-emerald-800 dark:bg-emerald-900 dark:border dark:border-emerald-700/60 text-white rounded-2xl p-5 space-y-1">
          <div className="text-xs text-emerald-100">মিল রেট</div>
          <div className="text-3xl font-bold font-mono-num tabular-nums">
            {formatTakaFromPaisa(currentLedger.mealRatePaisa, { showDecimals: true })}
          </div>
          <div className="text-xs text-emerald-200">মোট বাজার ÷ মোট মিল</div>
        </div>

        <div className="bg-sky-50/80 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800/70 rounded-2xl p-5 space-y-1">
          <div className="text-xs font-semibold text-sky-900 dark:text-sky-300">নিট জমা (জেরসহ)</div>
          <div className="text-3xl font-bold text-sky-950 dark:text-sky-100 font-mono-num tabular-nums">
            {formatTakaFromPaisa(currentLedger.totalNetJomaPaisa, { signed: true })}
          </div>
          <div className="text-xs text-sky-800/80 dark:text-sky-300/80">পূর্বের জের + নতুন জমা</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">নতুন মাসের জমা</div>
          <div className="text-3xl font-bold text-slate-900 dark:text-slate-100 font-mono-num tabular-nums">
            {formatTakaFromPaisa(currentLedger.totalDepositsPaisa)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">চলতি মাসের মোট ডিপোজিট</div>
        </div>
      </section>

      {/* Expand 1: Extra KPIs + Visual Charts */}
      <ExpandSection
        testId="stats-expand-charts"
        title="মিল, বাজার ও তুলনামূলক চার্ট"
        subtitle="দুপুর ও রাতের মিল এবং নিট জমা বনাম মিল খরচ"
        summaryText={`মোট মিল ${toBengaliDigits(currentLedger.totalMeals)} · বাজার ${formatTakaFromPaisa(currentLedger.totalBazarPaisa)}`}
      >
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">মোট মিল</div>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono-num tabular-nums mt-0.5">
                {toBengaliDigits(currentLedger.totalMeals)}
              </div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">দুপুরের মিল</div>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono-num tabular-nums mt-0.5">
                {toBengaliDigits(currentLedger.totalDayMeals)}
              </div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">রাতের মিল</div>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono-num tabular-nums mt-0.5">
                {toBengaliDigits(currentLedger.totalNightMeals)}
              </div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">মোট বাজার</div>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono-num tabular-nums mt-0.5">
                {formatTakaFromPaisa(currentLedger.totalBazarPaisa)}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">সদস্যভিত্তিক দুপুর ও রাতের মিল</h3>
                <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" /> দুপুর
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-700 dark:bg-emerald-500 inline-block" /> রাত
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                {currentLedger.memberSummaries.map((s) => {
                  const dayWidth = (s.dayMeals / maxMealsPerMember) * 100;
                  const nightWidth = (s.nightMeals / maxMealsPerMember) * 100;
                  return (
                    <div key={s.memberId} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{s.memberName}</span>
                        <span className="font-mono-num tabular-nums text-slate-600 dark:text-slate-400">
                          দুপুর {toBengaliDigits(s.dayMeals)} + রাত {toBengaliDigits(s.nightMeals)} ={' '}
                          <strong className="text-slate-900 dark:text-slate-100">{toBengaliDigits(s.totalMeals)}</strong>
                        </span>
                      </div>
                      <div className="h-4 w-full bg-slate-100 dark:bg-slate-800 rounded-lg overflow-hidden flex">
                        <div style={{ width: `${dayWidth}%` }} className="h-full bg-amber-500 transition-all" />
                        <div style={{ width: `${nightWidth}%` }} className="h-full bg-emerald-700 dark:bg-emerald-500 transition-all" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">নিট জমা বনাম মিল খরচ</h3>
                <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" /> নিট জমা
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-slate-700 dark:bg-slate-400 inline-block" /> মিল খরচ
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                {currentLedger.memberSummaries.map((s) => {
                  const credit = Math.max(0, s.netJomaPaisa);
                  const creditW = Math.min(100, (credit / maxMoneyPerMember) * 100);
                  const expenseW = Math.min(100, (s.mealExpensePaisa / maxMoneyPerMember) * 100);
                  return (
                    <div key={s.memberId} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{s.memberName}</span>
                        <span
                          className={`font-semibold font-mono-num tabular-nums ${
                            s.closingBalancePaisa >= 0
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {formatTakaFromPaisa(s.closingBalancePaisa, { signed: true })} (
                          {s.closingBalancePaisa >= 0 ? 'পাওনা' : 'বাকি'})
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div style={{ width: `${creditW}%` }} className="h-full bg-emerald-600 rounded-full" />
                        </div>
                        <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div style={{ width: `${expenseW}%` }} className="h-full bg-slate-700 dark:bg-slate-400 rounded-full" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </ExpandSection>

      {/* Expand 2: Complete 11-column Statistics Table */}
      <ExpandSection
        testId="stats-expand-table"
        title={`সদস্যভিত্তিক পূর্ণাঙ্গ পরিসংখ্যান টেবিল (${toBengaliDigits(currentLedger.memberSummaries.length)} জন)`}
        subtitle="জের, নতুন জমা, নিট জমা, বাজার, মিল খরচ ও সমাপনী ব্যালেন্স"
      >
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-sm text-left min-w-[840px]">
            <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
              <tr>
                <th className="py-3 px-4 font-semibold">সদস্য</th>
                <th className="py-3 px-3 font-semibold text-right">দুপুর</th>
                <th className="py-3 px-3 font-semibold text-right">রাত</th>
                <th className="py-3 px-3 font-semibold text-right">মোট মিল</th>
                <th className="py-3 px-3 font-semibold text-right">পূর্বের জের</th>
                <th className="py-3 px-3 font-semibold text-right">নতুন জমা</th>
                <th className="py-3 px-3 font-semibold text-right">নিট জমা</th>
                <th className="py-3 px-3 font-semibold text-right">বাজার করেছেন</th>
                <th className="py-3 px-3 font-semibold text-right">মিল খরচ</th>
                <th className="py-3 px-3 font-semibold text-right">অ্যাডজাস্ট</th>
                <th className="py-3 px-4 font-semibold text-right">ব্যালেন্স</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {currentLedger.memberSummaries.map((s) => (
                <tr key={s.memberId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300">
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">{s.memberName}</td>
                  <td className="py-3 px-3 text-right font-mono-num tabular-nums">{toBengaliDigits(s.dayMeals)}</td>
                  <td className="py-3 px-3 text-right font-mono-num tabular-nums">{toBengaliDigits(s.nightMeals)}</td>
                  <td className="py-3 px-3 text-right font-bold font-mono-num tabular-nums text-slate-900 dark:text-slate-100">{toBengaliDigits(s.totalMeals)}</td>
                  <td className="py-3 px-3 text-right font-mono-num tabular-nums">
                    {formatTakaFromPaisa(s.openingBalancePaisa, { signed: true })}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num tabular-nums">
                    {formatTakaFromPaisa(s.depositsPaisa)}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold font-mono-num tabular-nums text-sky-800 dark:text-sky-300">
                    {formatTakaFromPaisa(s.netJomaPaisa, { signed: true })}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num tabular-nums">
                    {formatTakaFromPaisa(s.bazarPaisa)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num tabular-nums">
                    {formatTakaFromPaisa(s.mealExpensePaisa)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num tabular-nums">
                    {formatTakaFromPaisa(s.adjustmentsPaisa, { signed: true })}
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-bold font-mono-num tabular-nums whitespace-nowrap ${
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
      </ExpandSection>
    </div>
  );
};
