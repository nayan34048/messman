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
} from '../utils/accounting';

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
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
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
    <div className="space-y-6">
      {/* Month Close & Carry Forward Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              মাসিক হিসাব ও জের স্থানান্তর — {formatMonthYearBn(selectedMonthKey)}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              মাস ক্লোজ করলে প্রত্যেক সদস্যের সমাপনী ব্যালেন্স স্বয়ংক্রিয়ভাবে {formatMonthYearBn(nextMonthKey)}-এর ওপেনিং জের হিসেবে যুক্ত হবে।
            </p>
          </div>

          <select
            aria-label="হিসাবের মাস নির্বাচন"
            value={selectedMonthKey}
            onChange={(e) => setSelectedMonthKey(e.target.value)}
            className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-800"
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

        {/* Carry-Forward Preview Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">সদস্য</th>
                <th className="py-3 px-3 font-semibold text-right">পূর্বের জের</th>
                <th className="py-3 px-3 font-semibold text-right">মোট জমা</th>
                <th className="py-3 px-3 font-semibold text-right">মিল খরচ</th>
                <th className="py-3 px-3 font-semibold text-right">অ্যাডজাস্ট</th>
                <th className="py-3 px-4 font-semibold text-right">
                  {formatMonthYearBn(nextMonthKey)} ওপেনিং জের
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {currentLedger.memberSummaries.map((s) => (
                <tr key={s.memberId}>
                  <td className="py-3 px-4 font-medium text-slate-900">{s.memberName}</td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    {formatTakaFromPaisa(s.openingBalancePaisa, { signed: true })}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    {formatTakaFromPaisa(s.depositsPaisa)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    {formatTakaFromPaisa(s.mealExpensePaisa)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    {formatTakaFromPaisa(s.adjustmentsPaisa, { signed: true })}
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-bold font-mono-num ${
                      s.closingBalancePaisa >= 0 ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {formatTakaFromPaisa(s.closingBalancePaisa, { signed: true })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="text-sm text-slate-600">
            বর্তমান অবস্থা:{' '}
            <strong className={isClosed ? 'text-slate-900' : 'text-emerald-700'}>
              {isClosed ? 'ক্লোজড (লক করা)' : 'চলমান (ওপেন)'}
            </strong>
          </div>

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
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2"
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
                className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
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
                className="min-h-[42px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <Unlock className="w-4 h-4" />
                <span>মাস রি-ওপেন করুন</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Manual Balance Adjustments */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div>
          <h3 className="text-lg font-bold text-slate-900">ম্যানুয়াল ব্যালেন্স অ্যাডজাস্টমেন্ট</h3>
          <p className="text-xs text-slate-500 mt-1">
            গেস্ট মিল, জরিমানা বা বিশেষ ছাড় সমন্বয় করতে ধনাত্মক (+) বা ঋণাত্মক (-) পরিমাণ যোগ করুন
          </p>
        </div>

        <form onSubmit={handleAdjustmentSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label htmlFor="adj-member" className="block text-xs font-medium text-slate-600 mb-1">
              সদস্য
            </label>
            <select
              id="adj-member"
              value={adjMemberId || activeMembers[0]?.uid || ''}
              disabled={isClosed}
              onChange={(e) => setAdjMemberId(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              {activeMembers.map((m) => (
                <option key={m.uid} value={m.uid}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="adj-date" className="block text-xs font-medium text-slate-600 mb-1">
              তারিখ
            </label>
            <input
              id="adj-date"
              type="date"
              disabled={isClosed}
              value={adjDate}
              onChange={(e) => setAdjDate(e.target.value)}
              required
              className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="adj-amount" className="block text-xs font-medium text-slate-600 mb-1">
              পরিমাণ (যেমন: -১৫০ বা +২০০)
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
              className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm font-mono-num"
            />
          </div>

          <div>
            <label htmlFor="adj-reason" className="block text-xs font-medium text-slate-600 mb-1">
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
              className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={isClosed || busy}
            className="min-h-[42px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>যোগ করুন</span>
          </button>
        </form>

        {adjustments.length > 0 && (
          <div className="border-t border-slate-100 pt-4">
            <ul className="divide-y divide-slate-100 text-sm">
              {adjustments.map((a) => (
                <li key={a.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-medium text-slate-900">
                      {a.memberName} — {a.reason}
                    </div>
                    <div className="text-xs text-slate-500">{formatDateBn(a.date)}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-bold font-mono-num ${
                        a.amountPaisa >= 0 ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {formatTakaFromPaisa(a.amountPaisa, { signed: true })}
                    </span>
                    {!isClosed && (
                      <button
                        type="button"
                        aria-label="অ্যাডজাস্টমেন্ট মুছুন"
                        onClick={() => removeAdjustment(a.id)}
                        className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-red-600 hover:bg-red-50"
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
      </section>
    </div>
  );
};
