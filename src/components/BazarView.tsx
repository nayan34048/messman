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
import { TransactionModal } from './TransactionModal';

export const BazarView: React.FC = () => {
  const { isManager, members, bazar, selectedMonthKey, currentLedger, removeBazar } = useMess();

  const [memberFilter, setMemberFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BazarRecord | null>(null);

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
    <div className="space-y-6">
      {/* Header & Action */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            বাজার ব্যবস্থাপনা — {formatMonthYearBn(selectedMonthKey)}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            মেসের জমা তহবিল থেকেই বাজার খরচ করা হয়; এটি ব্যক্তিগত ব্যালেন্সে যোগ হয় না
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

      {/* Member Bazar Credit Summary */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 rounded-2xl p-4">
          <div className="text-xs text-emerald-800 dark:text-emerald-300 font-medium">মোট বাজার</div>
          <div className="text-2xl font-bold text-emerald-900 dark:text-emerald-200 font-mono-num tabular-nums mt-1">
            {formatTakaFromPaisa(currentLedger.totalBazarPaisa)}
          </div>
          <div className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">{toBengaliDigits(bazar.length)}টি এন্ট্রি</div>
        </div>
        {currentLedger.memberSummaries.slice(0, 3).map((s) => (
          <div key={s.memberId} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{s.memberName} (বাজার করেছেন)</div>
            <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono-num tabular-nums mt-1">
              {formatTakaFromPaisa(s.bazarPaisa)}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">জমা তহবিল থেকে ব্যয়</div>
          </div>
        ))}
      </section>

      {/* Filters */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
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

        <div className="flex items-center px-3 text-sm font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
          ফিল্টার মোট: <span className="ml-1.5 font-mono-num text-emerald-700 dark:text-emerald-400">{formatTakaFromPaisa(filteredTotalPaisa)}</span>
        </div>
      </section>

      {/* Shared Bazar Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        {filteredBazar.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <div className="text-base font-semibold text-slate-800 dark:text-slate-200">কোনো বাজার এন্ট্রি পাওয়া যায়নি</div>
            <p className="text-sm text-slate-500 dark:text-slate-400">নতুন বাজার খরচ যোগ করতে উপরের "বাজার যোগ করুন" বোতামে ক্লিক করুন।</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">তারিখ</th>
                  <th className="py-3.5 px-4 font-semibold">সদস্য</th>
                  <th className="py-3.5 px-4 font-semibold">বিবরণ</th>
                  <th className="py-3.5 px-4 font-semibold text-right">পরিমাণ</th>
                  {isManager && <th className="py-3.5 px-4 font-semibold text-right">অ্যাকশন</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredBazar.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">{formatDateBn(item.date)}</td>
                    <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-slate-100 min-w-[160px]">
                      {formatBazarShoppers(item)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 min-w-[200px]">{item.description}</td>
                    <td className="py-3.5 px-4 text-right font-bold font-mono-num tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatTakaFromPaisa(item.amountPaisa)}
                    </td>
                    {isManager && (
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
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
      </section>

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
