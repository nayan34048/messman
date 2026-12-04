import React, { useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, Lock, Unlock } from 'lucide-react';
import { useMess } from '../context/MessContext';
import type { AdjustmentRecord, BazarRecord, DepositRecord, MealRecord, MonthlyAccount } from '../types/mess';
import {
  buildMealRegisterMatrix,
  calculateMonthlyLedger,
  formatDateBn,
  formatMonthYearBn,
  formatShortDateBn,
  formatTakaFromPaisa,
  resolvePreviousMonthAccount,
  toBengaliDigits,
} from '../utils/accounting';

interface LoadedMonthDetail {
  account: MonthlyAccount;
  meals: MealRecord[];
  bazar: BazarRecord[];
  deposits: DepositRecord[];
  adjustments: AdjustmentRecord[];
}

export const PreviousMonthsView: React.FC = () => {
  const { isManager, members, monthlyAccounts, loadMonthBundle, reopenMonthAccount } = useMess();

  const [selectedDetail, setSelectedDetail] = useState<LoadedMonthDetail | null>(null);
  const [loadingMonth, setLoadingMonth] = useState<string | null>(null);
  const [reopenReason, setReopenReason] = useState('');
  const [showReopenBox, setShowReopenBox] = useState(false);

  // Chronological list of months (newest or oldest—let's sort chronologically descending with clear dates)
  const chronologicalMonths = useMemo(
    () => [...monthlyAccounts].sort((a, b) => a.monthKey.localeCompare(b.monthKey)),
    [monthlyAccounts]
  );

  const openMonthDetail = async (account: MonthlyAccount) => {
    setLoadingMonth(account.monthKey);
    try {
      const bundle = await loadMonthBundle(account.monthKey);
      setSelectedDetail({
        account,
        ...bundle,
      });
      setShowReopenBox(false);
      setReopenReason('');
    } finally {
      setLoadingMonth(null);
    }
  };

  const detailLedger = useMemo(() => {
    if (!selectedDetail) return null;
    return calculateMonthlyLedger({
      monthKey: selectedDetail.account.monthKey,
      members,
      meals: selectedDetail.meals,
      bazar: selectedDetail.bazar,
      deposits: selectedDetail.deposits,
      adjustments: selectedDetail.adjustments,
      monthlyAccount: selectedDetail.account,
      previousMonthAccount: resolvePreviousMonthAccount(monthlyAccounts, selectedDetail.account.monthKey),
    });
  }, [selectedDetail, members, monthlyAccounts]);

  const detailMatrix = useMemo(() => {
    if (!selectedDetail || !detailLedger) return [];
    const activeInMonth = members.filter((m) => detailLedger.memberSummaries.some((s) => s.memberId === m.uid));
    return buildMealRegisterMatrix(selectedDetail.account.monthKey, activeInMonth, selectedDetail.meals);
  }, [selectedDetail, detailLedger, members]);

  const activeMembersInDetail = useMemo(() => {
    if (!detailLedger) return [];
    return members.filter((m) => detailLedger.memberSummaries.some((s) => s.memberId === m.uid));
  }, [detailLedger, members]);

  if (selectedDetail && detailLedger) {
    const isClosed = selectedDetail.account.status === 'closed';
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedDetail(null)}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>পূর্ববর্তী মাসের তালিকায় ফিরুন</span>
          </button>

          {isManager && isClosed && (
            <button
              type="button"
              onClick={() => setShowReopenBox((prev) => !prev)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-300 text-sm font-semibold flex items-center gap-2 transition-colors"
            >
              <Unlock className="w-4 h-4" />
              <span>হিসাব রি-ওপেন করুন</span>
            </button>
          )}
        </div>

        {showReopenBox && isManager && isClosed && (
          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 space-y-3">
            <div className="text-sm font-semibold text-amber-900 dark:text-amber-200">
              ক্লোজড মাস পুনরায় চালু করার কারণ উল্লেখ করুন (অডিট লগে সংরক্ষিত থাকবে):
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                placeholder="যেমন: বাজার এন্ট্রি সংশোধন"
                value={reopenReason}
                onChange={(e) => setReopenReason(e.target.value)}
                className="flex-1 min-h-[42px] rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <button
                type="button"
                onClick={async () => {
                  const ok = await reopenMonthAccount(selectedDetail.account.monthKey, reopenReason);
                  if (ok) {
                    setSelectedDetail({
                      ...selectedDetail,
                      account: { ...selectedDetail.account, status: 'open' },
                    });
                    setShowReopenBox(false);
                  }
                }}
                className="min-h-[42px] px-5 rounded-xl bg-amber-700 hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500 text-white text-sm font-semibold transition-colors"
              >
                নিশ্চিত করুন
              </button>
            </div>
          </div>
        )}

        {/* Historical Month Header */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {formatMonthYearBn(selectedDetail.account.monthKey)} — পূর্ণাঙ্গ ঐতিহাসিক হিসাব
              </h2>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                অবস্থা: {isClosed ? 'ক্লোজড (সংরক্ষিত)' : 'চলমান'} · মিল রেট:{' '}
                {formatTakaFromPaisa(detailLedger.mealRatePaisa, { showDecimals: true })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
            <div className="bg-slate-50 dark:bg-slate-800/70 rounded-xl p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">মোট মিল (দুপুর/রাত)</div>
              <div className="text-lg font-bold font-mono-num tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                {toBengaliDigits(detailLedger.totalMeals)} ({toBengaliDigits(detailLedger.totalDayMeals)}/{toBengaliDigits(detailLedger.totalNightMeals)})
              </div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-800/70 rounded-xl p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">মোট বাজার</div>
              <div className="text-lg font-bold font-mono-num tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                {formatTakaFromPaisa(detailLedger.totalBazarPaisa)}
              </div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-800/70 rounded-xl p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">নতুন জমা</div>
              <div className="text-lg font-bold font-mono-num tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                {formatTakaFromPaisa(detailLedger.totalDepositsPaisa)}
              </div>
            </div>
            <div className="bg-sky-50/80 dark:bg-sky-950/40 rounded-xl p-3.5">
              <div className="text-xs text-sky-800 dark:text-sky-300">নিট জমা (জেরসহ)</div>
              <div className="text-lg font-bold font-mono-num tabular-nums text-sky-900 dark:text-sky-200 mt-0.5">
                {formatTakaFromPaisa(detailLedger.totalNetJomaPaisa, { signed: true })}
              </div>
            </div>
            <div className="bg-emerald-50 dark:bg-emerald-950/50 rounded-xl p-3.5 col-span-2 sm:col-span-1">
              <div className="text-xs text-emerald-800 dark:text-emerald-300">মিল রেট</div>
              <div className="text-lg font-bold font-mono-num tabular-nums text-emerald-900 dark:text-emerald-200 mt-0.5">
                {formatTakaFromPaisa(detailLedger.mealRatePaisa, { showDecimals: true })}
              </div>
            </div>
          </div>
        </section>

        {/* Opening, Contributions, Meal Expense, Adjustments & Closing Balances */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-bold text-slate-900 dark:text-slate-100 text-base">
            সদস্যভিত্তিক ওপেনিং ও সমাপনী হিসাব
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[820px]">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-semibold">সদস্য</th>
                  <th className="py-3 px-3 font-semibold text-right">মিল</th>
                  <th className="py-3 px-3 font-semibold text-right">ওপেনিং জের</th>
                  <th className="py-3 px-3 font-semibold text-right">নতুন জমা</th>
                  <th className="py-3 px-3 font-semibold text-right">নিট জমা</th>
                  <th className="py-3 px-3 font-semibold text-right">বাজার করেছেন</th>
                  <th className="py-3 px-3 font-semibold text-right">মিল খরচ</th>
                  <th className="py-3 px-3 font-semibold text-right">অ্যাডজাস্টমেন্ট</th>
                  <th className="py-3 px-4 font-semibold text-right">সমাপনী জের</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {detailLedger.memberSummaries.map((s) => (
                  <tr key={s.memberId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">{s.memberName}</td>
                    <td className="py-3 px-3 text-right font-mono-num tabular-nums">{toBengaliDigits(s.totalMeals)}</td>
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
                      className={`py-3 px-4 text-right font-bold font-mono-num tabular-nums ${
                        s.closingBalancePaisa >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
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

        {/* Historical Meal Number Table */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-bold text-slate-900 dark:text-slate-100 text-base">
            ঐতিহাসিক মিল নম্বর রেজিস্টার
          </div>
          <div className="overflow-x-auto max-h-96">
            <table className="w-full text-sm text-left min-w-[540px]">
              <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400 sticky top-0 z-10">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">তারিখ</th>
                  {activeMembersInDetail.map((m) => (
                    <th key={m.uid} className="py-2.5 px-3 text-center font-semibold">
                      {m.name}
                    </th>
                  ))}
                  <th className="py-2.5 px-4 text-right font-semibold">মোট</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {detailMatrix.map((row) => (
                  <tr key={row.date} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                    <td className="py-2 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">{formatShortDateBn(row.date)}</td>
                    {activeMembersInDetail.map((m) => (
                      <td key={m.uid} className="py-2 px-3 text-center font-mono-num tabular-nums">
                        {toBengaliDigits(row.cells[m.uid]?.total ?? 0)}
                      </td>
                    ))}
                    <td className="py-2 px-4 text-right font-semibold font-mono-num tabular-nums text-slate-900 dark:text-slate-100">
                      {toBengaliDigits(row.dailyTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Bazar, Deposits & Adjustments */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-bold text-slate-900 dark:text-slate-100">বাজার তালিকা</div>
            {selectedDetail.bazar.length === 0 ? (
              <div className="p-6 text-sm text-slate-500 dark:text-slate-400">কোনো বাজার এন্ট্রি নেই।</div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {selectedDetail.bazar.map((b) => (
                  <li key={b.id} className="px-4 py-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-medium text-slate-900 dark:text-slate-100">{b.description}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {b.memberName} · {formatDateBn(b.date)}
                      </div>
                    </div>
                    <div className="font-bold font-mono-num tabular-nums text-slate-900 dark:text-slate-100">
                      {formatTakaFromPaisa(b.amountPaisa)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-bold text-slate-900 dark:text-slate-100">জমা ও অ্যাডজাস্টমেন্ট</div>
            {selectedDetail.deposits.length === 0 && selectedDetail.adjustments.length === 0 ? (
              <div className="p-6 text-sm text-slate-500 dark:text-slate-400">কোনো জমা বা অ্যাডজাস্টমেন্ট নেই।</div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {selectedDetail.deposits.map((d) => (
                  <li key={d.id} className="px-4 py-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-medium text-slate-900 dark:text-slate-100">{d.memberName}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {d.note || 'জমা'} · {formatDateBn(d.date)}
                      </div>
                    </div>
                    <div className="font-bold font-mono-num tabular-nums text-emerald-700 dark:text-emerald-400">
                      +{formatTakaFromPaisa(d.amountPaisa)}
                    </div>
                  </li>
                ))}
                {selectedDetail.adjustments.map((a) => (
                  <li key={a.id} className="px-4 py-3 flex items-center justify-between gap-2 bg-amber-50/40 dark:bg-amber-950/30">
                    <div>
                      <div className="font-medium text-slate-900 dark:text-slate-100">{a.memberName} (অ্যাডজাস্টমেন্ট)</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {a.reason} · {formatDateBn(a.date)}
                      </div>
                    </div>
                    <div className="font-bold font-mono-num tabular-nums text-slate-900 dark:text-slate-100">
                      {formatTakaFromPaisa(a.amountPaisa, { signed: true })}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">পূর্ববর্তী মাসের হিসাব</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          সকল মাসের হিসাব কালানুক্রমিকভাবে স্থায়ীভাবে সংরক্ষিত থাকে · যেকোনো মাসে ক্লিক করে পূর্ণাঙ্গ বিবরণী দেখুন
        </p>
      </section>

      {chronologicalMonths.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          এখনো কোনো মাসের রেকর্ড তৈরি হয়নি।
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {chronologicalMonths.map((acct) => {
            const isClosed = acct.status === 'closed';
            const closingEntries = Object.entries(acct.closingBalancesPaisa ?? {});
            return (
              <button
                key={acct.monthKey}
                type="button"
                disabled={loadingMonth === acct.monthKey}
                onClick={() => openMonthDetail(acct)}
                className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 rounded-2xl p-5 space-y-4 transition-colors w-full"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-lg font-bold text-slate-900 dark:text-slate-100">{formatMonthYearBn(acct.monthKey)}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                      {isClosed ? (
                        <Lock className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                      )}
                      <span>{isClosed ? 'ক্লোজড ও সংরক্ষিত' : 'চলমান মাস'}</span>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    <span>{loadingMonth === acct.monthKey ? 'লোড হচ্ছে...' : 'বিস্তারিত দেখুন'}</span>
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs border-t border-slate-100 dark:border-slate-800 pt-3">
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">মোট মিল</div>
                    <div className="font-bold font-mono-num text-slate-900 dark:text-slate-100 mt-0.5">
                      {acct.totalMeals !== undefined ? toBengaliDigits(acct.totalMeals) : 'চলমান'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">মোট বাজার</div>
                    <div className="font-bold font-mono-num text-slate-900 dark:text-slate-100 mt-0.5">
                      {acct.totalBazarPaisa !== undefined ? formatTakaFromPaisa(acct.totalBazarPaisa) : 'চলমান'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">মোট জমা</div>
                    <div className="font-bold font-mono-num text-slate-900 dark:text-slate-100 mt-0.5">
                      {acct.totalDepositsPaisa !== undefined ? formatTakaFromPaisa(acct.totalDepositsPaisa) : 'চলমান'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">মিল রেট</div>
                    <div className="font-bold font-mono-num text-emerald-700 dark:text-emerald-400 mt-0.5">
                      {acct.mealRatePaisa !== undefined
                        ? formatTakaFromPaisa(acct.mealRatePaisa, { showDecimals: true })
                        : 'চলমান'}
                    </div>
                  </div>
                </div>

                {closingEntries.length > 0 && (
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                    {closingEntries.map(([uid, bal]) => {
                      const memberName = members.find((m) => m.uid === uid)?.name ?? uid;
                      return (
                        <span key={uid} className="text-slate-600 dark:text-slate-400">
                          {memberName}:{' '}
                          <strong
                            className={`font-mono-num ${bal >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}
                          >
                            {formatTakaFromPaisa(bal, { signed: true })}
                          </strong>
                        </span>
                      );
                    })}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
