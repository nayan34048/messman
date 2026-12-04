import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useMess } from '../context/MessContext';
import type { DepositRecord } from '../types/mess';
import { formatDateBn, formatMonthYearBn, formatTakaFromPaisa, toBengaliDigits } from '../utils/accounting';
import { TransactionModal } from './TransactionModal';

export const JomaView: React.FC = () => {
  const { isManager, members, deposits, selectedMonthKey, currentLedger, removeDeposit } = useMess();

  const [memberFilter, setMemberFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DepositRecord | null>(null);

  const filteredDeposits = useMemo(
    () => (memberFilter === 'all' ? deposits : deposits.filter((d) => d.memberId === memberFilter)),
    [deposits, memberFilter]
  );

  const isClosed = currentLedger.status === 'closed';

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            জমা / ডিপোজিট — {formatMonthYearBn(selectedMonthKey)}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            সদস্যদের সকল নগদ ও মোবাইল ব্যাংকিং জমার পূর্ণ ইতিহাস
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

      {/* Individual & Combined Deposit Summary */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-emerald-800 dark:bg-emerald-900 dark:border dark:border-emerald-700/60 text-white rounded-2xl p-4 col-span-2 sm:col-span-1">
          <div className="text-xs text-emerald-100">সম্মিলিত মোট জমা</div>
          <div className="text-2xl font-bold font-mono-num tabular-nums mt-1">
            {formatTakaFromPaisa(currentLedger.totalDepositsPaisa)}
          </div>
          <div className="text-xs text-emerald-200 mt-1">{toBengaliDigits(deposits.length)}টি লেনদেন</div>
        </div>
        {currentLedger.memberSummaries.map((s) => (
          <div key={s.memberId} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{s.memberName}</div>
            <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono-num tabular-nums mt-1">
              {formatTakaFromPaisa(s.depositsPaisa)}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              পূর্বের জের: {formatTakaFromPaisa(s.openingBalancePaisa, { signed: true })}
            </div>
          </div>
        ))}
      </section>

      {/* Filter Bar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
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
      </section>

      {/* Deposit History Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        {filteredDeposits.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <div className="text-base font-semibold text-slate-800 dark:text-slate-200">কোনো জমার ইতিহাস পাওয়া যায়নি</div>
            <p className="text-sm text-slate-500 dark:text-slate-400">নতুন টাকা জমা দিতে উপরের "টাকা জমা দিন" বোতামে ক্লিক করুন।</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">তারিখ</th>
                  <th className="py-3.5 px-4 font-semibold">সদস্য</th>
                  <th className="py-3.5 px-4 font-semibold">বিবরণ / নোট</th>
                  <th className="py-3.5 px-4 font-semibold text-right">জমার পরিমাণ</th>
                  {isManager && <th className="py-3.5 px-4 font-semibold text-right">অ্যাকশন</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredDeposits.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">{formatDateBn(item.date)}</td>
                    <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">{item.memberName}</td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">{item.note || 'নগদ জমা'}</td>
                    <td className="py-3.5 px-4 text-right font-bold font-mono-num tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                      {formatTakaFromPaisa(item.amountPaisa)}
                    </td>
                    {isManager && (
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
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
      </section>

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
