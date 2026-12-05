import React, { useState } from 'react';
import { Lock, Plus, Trash2, Unlock } from 'lucide-react';
import { useMess } from '../context/MessContext';
import {
  formatDateBn,
  formatMonthYearBn,
  formatTakaFromPaisa,
  getNextMonthKey,
  getTodayDateStr,
  takaToPaisa,
  toBengaliDigits,
} from '../utils/accounting';
import { ExpandSection } from './ExpandSection';

export const ManagerAccountingView: React.FC = () => {
  const {
    isManager,
    members,
    selectedMonthKey,
    setSelectedMonthKey,
    monthlyAccounts,
    currentLedger,
    adjustments,
    addAdjustment,
    removeAdjustment,
    closeMonthAccount,
    reopenMonthAccount,
  } = useMess();

  const activeMembers = members.filter((m) => m.isActive);
  const [adjMemberId, setAdjMemberId] = useState(activeMembers[0]?.uid ?? '');
  const [adjDate, setAdjDate] = useState(
    getTodayDateStr().startsWith(selectedMonthKey) ? getTodayDateStr() : `${selectedMonthKey}-01`
  );
  const [adjAmountStr, setAdjAmountStr] = useState('');
  const [adjReason, setAdjReason] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const [busy, setBusy] = useState(false);

  if (!isManager) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-600 dark:text-slate-400">
        এই সেকশনটি শুধুমাত্র মিল ম্যানেজারের জন্য।
      </div>
    );
  }

  const isClosed = currentLedger.status === 'closed';
  const nextMonthKey = getNextMonthKey(selectedMonthKey);

  const handleAdjustmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const paisa = takaToPaisa(adjAmountStr);
    if (paisa === 0 || !adjReason.trim()) return;
    setBusy(true);
    try {
      const ok = await addAdjustment({
        memberId: adjMemberId || activeMembers[0]?.uid || '',
        date: adjDate,
        amountPaisa: paisa,
        reason: adjReason.trim(),
      });
      if (ok) {
        setAdjAmountStr('');
        setAdjReason('');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Minimal Month Close Bar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              মাসিক হিসাব — {formatMonthYearBn(selectedMonthKey)}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              অবস্থা: {isClosed ? 'ক্লোজড' : 'চলমান'} · জের স্থানান্তর হবে {formatMonthYearBn(nextMonthKey)}-এ
            </p>
          </div>

          <select
            aria-label="হিসাবের মাস নির্বাচন"
            value={selectedMonthKey}
            onChange={(e) => setSelectedMonthKey(e.target.value)}
            className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 self-start sm:self-auto"
          >
            {Array.from(
              new Set([selectedMonthKey, nextMonthKey, ...monthlyAccounts.map((a) => a.monthKey)])
            )
              .sort((a, b) => b.localeCompare(a))
              .map((mk) => (
                <option key={mk} value={mk}>
                  {formatMonthYearBn(mk)}
                </option>
              ))}
          </select>
        </div>

        {/* Minimal Carry-Forward Summary (3 columns only: Name, Net Joma, Closing/Next Jer) */}
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
              <tr>
                <th className="py-3 px-4 font-semibold">সদস্য</th>
                <th className="py-3 px-3 font-semibold text-right">নিট জমা</th>
                <th className="py-3 px-4 font-semibold text-right">
                  {formatMonthYearBn(nextMonthKey)} ওপেনিং জের
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {currentLedger.memberSummaries.map((s) => (
                <tr key={s.memberId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">{s.memberName}</td>
                  <td className="py-3 px-3 text-right font-semibold font-mono-num text-sky-800 dark:text-sky-300">
                    {formatTakaFromPaisa(s.netJomaPaisa, { signed: true })}
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-bold font-mono-num ${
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

        <div className="flex justify-end">
          {!isClosed ? (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await closeMonthAccount(selectedMonthKey);
                } finally {
                  setBusy(false);
                }
              }}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Lock className="w-4 h-4" />
              <span>হিসাব ক্লোজ করুন ও জের স্থানান্তর করুন</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                placeholder="রি-ওপেন করার কারণ..."
                value={reopenReason}
                onChange={(e) => setReopenReason(e.target.value)}
                className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await reopenMonthAccount(selectedMonthKey, reopenReason);
                    setReopenReason('');
                  } finally {
                    setBusy(false);
                  }
                }}
                className="min-h-[42px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-600 dark:hover:bg-amber-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Unlock className="w-4 h-4" />
                <span>মাস রি-ওপেন করুন</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Expand 1: Full Carry-Forward Breakdown */}
      <ExpandSection
        testId="accounting-expand-details"
        title="বিস্তারিত হিসাব টেবিল (পূর্বের জের, নতুন জমা, মিল খরচ)"
      >
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-sm text-left min-w-[680px]">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
              <tr>
                <th className="py-3 px-4 font-semibold">সদস্য</th>
                <th className="py-3 px-3 font-semibold text-right">পূর্বের জের</th>
                <th className="py-3 px-3 font-semibold text-right">নতুন জমা</th>
                <th className="py-3 px-3 font-semibold text-right">নিট জমা</th>
                <th className="py-3 px-3 font-semibold text-right">মিল খরচ</th>
                <th className="py-3 px-3 font-semibold text-right">অ্যাডজাস্ট</th>
                <th className="py-3 px-4 font-semibold text-right">সমাপনী জের</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {currentLedger.memberSummaries.map((s) => (
                <tr key={s.memberId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">{s.memberName}</td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    {formatTakaFromPaisa(s.openingBalancePaisa, { signed: true })}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    {formatTakaFromPaisa(s.depositsPaisa)}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold font-mono-num text-sky-800 dark:text-sky-300">
                    {formatTakaFromPaisa(s.netJomaPaisa, { signed: true })}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    {formatTakaFromPaisa(s.mealExpensePaisa)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    {formatTakaFromPaisa(s.adjustmentsPaisa, { signed: true })}
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-bold font-mono-num ${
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
      </ExpandSection>

      {/* Expand 2: Manual Adjustments */}
      <ExpandSection
        testId="accounting-expand-adjustments"
        title={`ম্যানুয়াল ব্যালেন্স অ্যাডজাস্টমেন্ট (${toBengaliDigits(adjustments.length)}টি)`}
        subtitle="গেস্ট মিল, জরিমানা বা বিশেষ ছাড় সমন্বয় করুন"
      >
        <div className="space-y-5">
          <form onSubmit={handleAdjustmentSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label htmlFor="adj-member" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                সদস্য
              </label>
              <select
                id="adj-member"
                value={adjMemberId || activeMembers[0]?.uid || ''}
                disabled={isClosed}
                onChange={(e) => setAdjMemberId(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:bg-slate-100 dark:disabled:bg-slate-800/60 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {activeMembers.map((m) => (
                  <option key={m.uid} value={m.uid}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="adj-date" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                তারিখ
              </label>
              <input
                id="adj-date"
                type="date"
                disabled={isClosed}
                value={adjDate}
                onChange={(e) => setAdjDate(e.target.value)}
                required
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:bg-slate-100 dark:disabled:bg-slate-800/60 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="adj-amount" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                পরিমাণ (-১৫০ বা +২০০)
              </label>
              <input
                id="adj-amount"
                type="number"
                step="1"
                disabled={isClosed}
                value={adjAmountStr}
                onChange={(e) => setAdjAmountStr(e.target.value)}
                placeholder="-150"
                required
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:bg-slate-100 dark:disabled:bg-slate-800/60 px-3 text-sm font-mono-num text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="adj-reason" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                কারণ
              </label>
              <input
                id="adj-reason"
                type="text"
                maxLength={250}
                disabled={isClosed}
                value={adjReason}
                onChange={(e) => setAdjReason(e.target.value)}
                placeholder="গেস্ট মিল / সমন্বয়"
                required
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:bg-slate-100 dark:disabled:bg-slate-800/60 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <button
              type="submit"
              disabled={isClosed || busy}
              className="min-h-[42px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>যোগ করুন</span>
            </button>
          </form>

          {adjustments.length > 0 && (
            <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
              <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {adjustments.map((a) => (
                  <li key={a.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {a.memberName} — {a.reason}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{formatDateBn(a.date)}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`font-bold font-mono-num ${
                          a.amountPaisa >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {formatTakaFromPaisa(a.amountPaisa, { signed: true })}
                      </span>
                      {!isClosed && (
                        <button
                          type="button"
                          aria-label="অ্যাডজাস্টমেন্ট মুছুন"
                          onClick={() => removeAdjustment(a.id)}
                          className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </ExpandSection>
    </div>
  );
};
