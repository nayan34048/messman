import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useMess } from '../context/MessContext';
import type { BazarRecord } from '../types/mess';
import {
  formatBazarShoppers,
  formatDateBn,
  formatMonthYearBn,
  formatTakaFromPaisa,
  toBengaliDigits,
} from '../utils/accounting';
import { ExpandSection } from './ExpandSection';
import { TransactionModal } from './TransactionModal';

export const BazarView: React.FC = () => {
  const { currentUser, isManager, members, bazar, selectedMonthKey, currentLedger, removeBazar } = useMess();

  const [memberFilter, setMemberFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BazarRecord | null>(null);

  const mySummary = useMemo(
    () => currentLedger.memberSummaries.find((s) => s.memberId === currentUser?.uid) ?? null,
    [currentLedger.memberSummaries, currentUser?.uid]
  );

  const filteredBazar = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return bazar.filter((item) => {
      const ids = item.memberIds && item.memberIds.length > 0 ? item.memberIds : [item.memberId];
      if (memberFilter !== 'all' && !ids.includes(memberFilter)) return false;
      const shoppersText = formatBazarShoppers(item).toLowerCase();
      if (q && !item.description.toLowerCase().includes(q) && !shoppersText.includes(q)) {
        return false;
      }
      return true;
    });
  }, [bazar, memberFilter, searchTerm]);

  const filteredTotalPaisa = useMemo(
    () => filteredBazar.reduce((acc, item) => acc + item.amountPaisa, 0),
    [filteredBazar]
  );

  const isClosed = currentLedger.status === 'closed';

  return (
    <div className="space-y-5">
      {/* Minimal Header & Primary Action */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            বাজার — {formatMonthYearBn(selectedMonthKey)}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            জমা তহবিল থেকেই বাজার ব্যয় হয়
          </p>
        </div>

        <button
          type="button"
          disabled={isClosed}
          onClick={() => {
            setEditingItem(null);
            setModalOpen(true);
          }}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>বাজার যোগ করুন</span>
        </button>
      </section>

      {/* Minimal 2-Card Focus Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-emerald-800 dark:bg-emerald-900 dark:border dark:border-emerald-700/60 text-white rounded-2xl p-5 space-y-1">
          <div className="text-xs text-emerald-100">মোট বাজার খরচ</div>
          <div className="text-3xl font-bold font-mono-num tabular-nums">
            {formatTakaFromPaisa(currentLedger.totalBazarPaisa)}
          </div>
          <div className="text-xs text-emerald-200">{toBengaliDigits(bazar.length)}টি এন্ট্রি</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">আপনার বাজার ({currentUser?.name})</div>
          <div className="text-3xl font-bold text-slate-900 dark:text-slate-100 font-mono-num tabular-nums">
            {formatTakaFromPaisa(mySummary?.bazarPaisa ?? 0)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">জমা তহবিল থেকে ব্যয়কৃত</div>
        </div>
      </section>

      {/* Expand 1: Member-wise Bazar Totals */}
      <ExpandSection
        testId="bazar-expand-members"
        title={`সদস্যভিত্তিক বাজারের হিসাব (${toBengaliDigits(currentLedger.memberSummaries.length)} জন)`}
        subtitle="কোন সদস্য কত টাকার বাজার করেছেন"
        summaryText={formatTakaFromPaisa(currentLedger.totalBazarPaisa)}
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {currentLedger.memberSummaries.map((s) => (
            <div key={s.memberId} className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{s.memberName}</div>
              <div className="text-lg font-bold text-slate-900 dark:text-slate-100 font-mono-num tabular-nums mt-1">
                {formatTakaFromPaisa(s.bazarPaisa)}
              </div>
            </div>
          ))}
        </div>
      </ExpandSection>

      {/* Expand 2: Bazar List & Filters */}
      <ExpandSection
        testId="bazar-expand-list"
        title={`বাজারের পূর্ণাঙ্গ তালিকা ও ফিল্টার (${toBengaliDigits(bazar.length)}টি)`}
        subtitle="সদস্য ও বিবরণ অনুযায়ী খুঁজুন, সম্পাদনা বা মুছুন"
        summaryText={formatTakaFromPaisa(filteredTotalPaisa)}
      >
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                aria-label="বাজার খুঁজুন"
                placeholder="বিবরণ বা সদস্যের নাম দিয়ে খুঁজুন..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full min-h-[42px] pl-10 pr-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <select
              aria-label="সদস্য ফিল্টার"
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="all">সকল সদস্য</option>
              {members.map((m) => (
                <option key={m.uid} value={m.uid}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          {filteredBazar.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              কোনো বাজার এন্ট্রি পাওয়া যায়নি।
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="py-3 px-4 font-semibold">তারিখ</th>
                    <th className="py-3 px-4 font-semibold">সদস্য</th>
                    <th className="py-3 px-4 font-semibold">বিবরণ</th>
                    <th className="py-3 px-4 font-semibold text-right">পরিমাণ</th>
                    {isManager && <th className="py-3 px-4 font-semibold text-right">অ্যাকশন</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredBazar.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">{formatDateBn(item.date)}</td>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100 min-w-[160px]">
                        {formatBazarShoppers(item)}
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300 min-w-[200px]">{item.description}</td>
                      <td className="py-3 px-4 text-right font-bold font-mono-num tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {formatTakaFromPaisa(item.amountPaisa)}
                      </td>
                      {isManager && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={isClosed}
                              aria-label={`${item.description} সম্পাদনা`}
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
                              aria-label={`${item.description} মুছুন`}
                              onClick={() => removeBazar(item.id)}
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
        type="bazar"
        editingBazar={editingItem}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
      />
    </div>
  );
};
