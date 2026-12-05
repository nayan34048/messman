import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useMess } from '../context/MessContext';
import type { DepositRecord } from '../types/mess';
import { formatDateBn, formatMonthYearBn, formatTakaFromPaisa, toBengaliDigits } from '../utils/accounting';
import { ExpandSection } from './ExpandSection';
import { TransactionModal } from './TransactionModal';

export const JomaView: React.FC = () => {
  const {
    currentUser,
    isManager,
    members,
    deposits,
    selectedMonthKey,
    currentLedger,
    unclosedPreviousMonthKey,
    setSelectedMonthKey,
    setRoute,
    removeDeposit,
  } = useMess();

  const [memberFilter, setMemberFilter] = useState<string>('all');
  const [jomaDisplayMode, setJomaDisplayMode] = useState<'net' | 'current'>('net');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DepositRecord | null>(null);

  const mySummary = useMemo(
    () => currentLedger.memberSummaries.find((s) => s.memberId === currentUser?.uid) ?? null,
    [currentLedger.memberSummaries, currentUser?.uid]
  );

  const filteredDeposits = useMemo(
    () => (memberFilter === 'all' ? deposits : deposits.filter((d) => d.memberId === memberFilter)),
    [deposits, memberFilter]
  );

  const isClosed = currentLedger.status === 'closed';

  return (
    <div className="space-y-5">
      {/* Minimal Header */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            জমা — {formatMonthYearBn(selectedMonthKey)}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            নিট জমা (পূর্বের জের + নতুন জমা) এবং নতুন মাসের জমা দেখুন
          </p>
        </div>

        <button
          type="button"
          disabled={isClosed}
          onClick={() => {
            setEditingItem(null);
            setModalOpen(true);
          }}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>টাকা জমা দিন</span>
        </button>
      </section>

      {unclosedPreviousMonthKey && (
        <section className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/70 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-xs sm:text-sm text-amber-950 dark:text-amber-200">
            <strong>{formatMonthYearBn(unclosedPreviousMonthKey)}</strong> মাসের হিসাব এখনো ক্লোজ করা হয়নি — জের এই মাসে যোগ করতে মাসটি ক্লোজ করুন।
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
              হিসাব ক্লোজ করুন
            </button>
          )}
        </section>
      )}

      {/* Net Joma vs New Month Joma Option Toggle */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
          জমা দেখার অপশন:
        </span>
        <div className="grid grid-cols-2 gap-2 w-full sm:w-auto">
          <button
            type="button"
            data-testid="joma-mode-net"
            onClick={() => setJomaDisplayMode('net')}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              jomaDisplayMode === 'net'
                ? 'bg-emerald-700 dark:bg-emerald-600 border-emerald-700 dark:border-emerald-600 text-white'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            নিট জমা (জের + নতুন জমা)
          </button>
          <button
            type="button"
            data-testid="joma-mode-current"
            onClick={() => setJomaDisplayMode('current')}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              jomaDisplayMode === 'current'
                ? 'bg-slate-900 dark:bg-slate-700 border-slate-900 dark:border-slate-600 text-white'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            শুধু নতুন মাসের জমা
          </button>
        </div>
      </section>

      {/* Minimal 2-Card Focus Strip: Mess Total + Your Total */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div
          data-testid="joma-summary-card"
          className="bg-emerald-800 dark:bg-emerald-900 dark:border dark:border-emerald-700/60 text-white rounded-2xl p-5 space-y-1"
        >
          <div className="text-xs text-emerald-100">
            {jomaDisplayMode === 'net' ? 'মেসের সম্মিলিত নিট জমা' : 'নতুন মাসের মোট জমা'}
          </div>
          <div
            data-testid="joma-summary-value"
            className="text-3xl font-bold font-mono-num tabular-nums"
          >
            {jomaDisplayMode === 'net'
              ? formatTakaFromPaisa(currentLedger.totalNetJomaPaisa, { signed: true })
              : formatTakaFromPaisa(currentLedger.totalDepositsPaisa)}
          </div>
          <div className="text-xs text-emerald-200">
            {jomaDisplayMode === 'net'
              ? `জের ${formatTakaFromPaisa(currentLedger.totalOpeningBalancePaisa, { signed: true })} + নতুন ${formatTakaFromPaisa(currentLedger.totalDepositsPaisa)}`
              : `${toBengaliDigits(deposits.length)}টি লেনদেন · নিট ${formatTakaFromPaisa(currentLedger.totalNetJomaPaisa, { signed: true })}`}
          </div>
        </div>

        <div
          data-testid="joma-personal-card"
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-1"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {jomaDisplayMode === 'net'
              ? `আপনার নিট জমা (${currentUser?.name})`
              : `আপনার নতুন জমা (${currentUser?.name})`}
          </div>
          <div
            className={`text-3xl font-bold font-mono-num tabular-nums ${
              jomaDisplayMode === 'net' && (mySummary?.netJomaPaisa ?? 0) < 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {jomaDisplayMode === 'net'
              ? formatTakaFromPaisa(mySummary?.netJomaPaisa ?? 0, { signed: true })
              : formatTakaFromPaisa(mySummary?.depositsPaisa ?? 0)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {jomaDisplayMode === 'net'
              ? `জের ${formatTakaFromPaisa(mySummary?.openingBalancePaisa ?? 0, { signed: true })} + নতুন ${formatTakaFromPaisa(mySummary?.depositsPaisa ?? 0)}`
              : `পূর্বের জের ${formatTakaFromPaisa(mySummary?.openingBalancePaisa ?? 0, { signed: true })} · নিট ${formatTakaFromPaisa(mySummary?.netJomaPaisa ?? 0, { signed: true })}`}
          </div>
        </div>
      </section>

      {/* Expand 1: Member-by-Member Breakdown */}
      <ExpandSection
        testId="joma-expand-members"
        title={`সদস্যভিত্তিক জমার হিসাব (${toBengaliDigits(currentLedger.memberSummaries.length)} জন)`}
        subtitle="প্রত্যেক সদস্যের পূর্বের জের, নতুন জমা ও নিট জমা"
        summaryText={
          jomaDisplayMode === 'net'
            ? formatTakaFromPaisa(currentLedger.totalNetJomaPaisa, { signed: true })
            : formatTakaFromPaisa(currentLedger.totalDepositsPaisa)
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {currentLedger.memberSummaries.map((s) => (
            <div
              key={s.memberId}
              data-testid={`member-joma-card-${s.memberId}`}
              className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 space-y-1"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{s.memberName}</div>
              <div
                data-testid={`member-joma-value-${s.memberId}`}
                className={`text-xl font-bold font-mono-num tabular-nums ${
                  jomaDisplayMode === 'net' && s.netJomaPaisa < 0
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {jomaDisplayMode === 'net'
                  ? formatTakaFromPaisa(s.netJomaPaisa, { signed: true })
                  : formatTakaFromPaisa(s.depositsPaisa)}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                জের {formatTakaFromPaisa(s.openingBalancePaisa, { signed: true })} + নতুন{' '}
                {formatTakaFromPaisa(s.depositsPaisa)}
              </div>
            </div>
          ))}
        </div>
      </ExpandSection>

      {/* Expand 2: Deposit History Table & Filter */}
      <ExpandSection
        testId="joma-expand-list"
        title={`জমার লেনদেন ইতিহাস ও ফিল্টার (${toBengaliDigits(deposits.length)}টি)`}
        subtitle="সদস্য ফিল্টার, সম্পাদনা ও জমার রেকর্ড"
        summaryText={formatTakaFromPaisa(currentLedger.totalDepositsPaisa)}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="joma-member-filter" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                সদস্য ফিল্টার:
              </label>
              <select
                id="joma-member-filter"
                value={memberFilter}
                onChange={(e) => setMemberFilter(e.target.value)}
                className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="all">সকল সদস্য</option>
                {members.map((m) => (
                  <option key={m.uid} value={m.uid}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="text-sm text-slate-600 dark:text-slate-300">
              মোট এন্ট্রি: <strong className="font-mono-num text-slate-900 dark:text-slate-100">{toBengaliDigits(filteredDeposits.length)}</strong>
            </div>
          </div>

          {filteredDeposits.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              কোনো জমার ইতিহাস পাওয়া যায়নি।
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="py-3 px-4 font-semibold">তারিখ</th>
                    <th className="py-3 px-4 font-semibold">সদস্য</th>
                    <th className="py-3 px-4 font-semibold">বিবরণ / নোট</th>
                    <th className="py-3 px-4 font-semibold text-right">জমার পরিমাণ</th>
                    {isManager && <th className="py-3 px-4 font-semibold text-right">অ্যাকশন</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredDeposits.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">{formatDateBn(item.date)}</td>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">{item.memberName}</td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{item.note || 'নগদ জমা'}</td>
                      <td className="py-3 px-4 text-right font-bold font-mono-num tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {formatTakaFromPaisa(item.amountPaisa)}
                      </td>
                      {isManager && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={isClosed}
                              aria-label={`${item.memberName} জমা সম্পাদনা`}
                              onClick={() => {
                                setEditingItem(item);
                                setModalOpen(true);
                              }}
                              className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              disabled={isClosed}
                              aria-label={`${item.memberName} জমা মুছুন`}
                              onClick={() => removeDeposit(item.id)}
                              className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 disabled:opacity-40"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </ExpandSection>

      <TransactionModal
        open={modalOpen}
        type="deposit"
        editingDeposit={editingItem}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
      />
    </div>
  );
};
