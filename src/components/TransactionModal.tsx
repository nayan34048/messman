import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useMess } from '../context/MessContext';
import type { BazarRecord, DepositRecord } from '../types/mess';
import { getTodayDateStr, takaToPaisa, toBengaliDigits } from '../utils/accounting';

interface TransactionModalProps {
  open: boolean;
  type: 'bazar' | 'deposit';
  editingBazar?: BazarRecord | null;
  editingDeposit?: DepositRecord | null;
  onClose: () => void;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  type,
  editingBazar,
  editingDeposit,
  onClose,
}) => {
  const { currentUser, isManager, members, selectedMonthKey, addBazar, editBazar, addDeposit, editDeposit } =
    useMess();

  const activeMembers = members.filter((m) => m.isActive);
  const defaultDate = getTodayDateStr().startsWith(selectedMonthKey)
    ? getTodayDateStr()
    : `${selectedMonthKey}-01`;

  const [memberId, setMemberId] = useState<string>(currentUser?.uid ?? '');
  const [selectedBazarMemberIds, setSelectedBazarMemberIds] = useState<string[]>(
    currentUser?.uid ? [currentUser.uid] : []
  );
  const [date, setDate] = useState<string>(defaultDate);
  const [amountStr, setAmountStr] = useState<string>('');
  const [text, setText] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    if (type === 'bazar' && editingBazar) {
      const existingIds =
        editingBazar.memberIds && editingBazar.memberIds.length > 0
          ? editingBazar.memberIds
          : [editingBazar.memberId];
      setSelectedBazarMemberIds(existingIds);
      setDate(editingBazar.date);
      setAmountStr(String(editingBazar.amountPaisa / 100));
      setText(editingBazar.description);
    } else if (type === 'deposit' && editingDeposit) {
      setMemberId(editingDeposit.memberId);
      setDate(editingDeposit.date);
      setAmountStr(String(editingDeposit.amountPaisa / 100));
      setText(editingDeposit.note);
    } else {
      const defaultUid = currentUser?.uid ?? activeMembers[0]?.uid ?? '';
      setMemberId(defaultUid);
      setSelectedBazarMemberIds(defaultUid ? [defaultUid] : []);
      setDate(defaultDate);
      setAmountStr('');
      setText('');
    }
  }, [open, type, editingBazar, editingDeposit, currentUser?.uid, defaultDate]);

  if (!open) return null;

  const isEditing = Boolean(editingBazar || editingDeposit);
  const title =
    type === 'bazar'
      ? isEditing
        ? 'বাজার এন্ট্রি সম্পাদনা'
        : 'বাজার যোগ করুন'
      : isEditing
      ? 'জমা সংশোধন করুন'
      : 'টাকা জমা দিন';

  const toggleBazarMember = (uid: string) => {
    if (!isManager && uid === currentUser?.uid) return; // regular member must include themselves
    setSelectedBazarMemberIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const paisa = takaToPaisa(amountStr);
    if (paisa <= 0) {
      setFormError('অনুগ্রহ করে ০-এর চেয়ে বড় সঠিক টাকার পরিমাণ লিখুন।');
      return;
    }
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setFormError('সঠিক তারিখ নির্বাচন করুন।');
      return;
    }
    if (type === 'bazar' && selectedBazarMemberIds.length === 0) {
      setFormError('বাজারে যাওয়া কমপক্ষে একজন সদস্য নির্বাচন করুন।');
      return;
    }
    if (type === 'bazar' && !text.trim()) {
      setFormError('বাজারের বিবরণ বা নোট লিখুন।');
      return;
    }

    setSubmitting(true);
    try {
      let ok = false;
      if (type === 'bazar') {
        if (editingBazar) {
          ok = await editBazar(editingBazar.id, {
            memberIds: selectedBazarMemberIds,
            date,
            amountPaisa: paisa,
            description: text.trim(),
          });
        } else {
          ok = await addBazar({
            memberIds: selectedBazarMemberIds,
            date,
            amountPaisa: paisa,
            description: text.trim(),
          });
        }
      } else {
        if (editingDeposit) {
          ok = await editDeposit(editingDeposit.id, {
            memberId,
            date,
            amountPaisa: paisa,
            note: text.trim(),
          });
        } else {
          ok = await addDeposit({
            memberId,
            date,
            amountPaisa: paisa,
            note: text.trim(),
          });
        }
      }
      if (ok) {
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 id="tx-modal-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="মোডাল বন্ধ করুন"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {formError && (
          <div role="alert" className="bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-200 text-sm rounded-xl px-3.5 py-2.5">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {type === 'bazar' ? (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  বাজারে গিয়েছেন (একাধিক নির্বাচন করা যাবে)
                </span>
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  নির্বাচিত: {toBengaliDigits(selectedBazarMemberIds.length)} জন
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeMembers.map((m) => {
                  const checked = selectedBazarMemberIds.includes(m.uid);
                  const lockedSelf = !isManager && m.uid === currentUser?.uid;
                  return (
                    <label
                      key={m.uid}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-sm cursor-pointer transition-colors ${
                        checked
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 dark:border-emerald-600 text-emerald-950 dark:text-emerald-200 font-medium'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={lockedSelf}
                        onChange={() => toggleBazarMember(m.uid)}
                        className="w-4 h-4 accent-emerald-700 shrink-0"
                      />
                      <span className="truncate">
                        {m.name}
                        {lockedSelf ? ' (আপনি)' : ''}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor="tx-member" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                সদস্য
              </label>
              <select
                id="tx-member"
                value={memberId}
                disabled={!isManager}
                onChange={(e) => setMemberId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 disabled:bg-slate-100 dark:disabled:bg-slate-800/60 disabled:text-slate-600 dark:disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {activeMembers.map((m) => (
                  <option key={m.uid} value={m.uid}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-date" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                তারিখ
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label htmlFor="tx-amount" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                পরিমাণ (টাকা)
              </label>
              <input
                id="tx-amount"
                type="number"
                step="1"
                min="1"
                placeholder="যেমন: ৫০০"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                required
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tx-desc" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {type === 'bazar' ? 'বাজারের বিবরণ' : 'নোট (ঐচ্ছিক)'}
            </label>
            <textarea
              id="tx-desc"
              rows={3}
              maxLength={type === 'bazar' ? 300 : 200}
              placeholder={type === 'bazar' ? 'মাছ, মাংস, সবজি, চাল...' : 'যেমন: নগদ / বিকাশ জমা'}
              value={text}
              onChange={(e) => setText(e.target.value)}
              required={type === 'bazar'}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-sm font-semibold text-white transition-colors"
            >
              {submitting ? 'সংরক্ষণ হচ্ছে...' : isEditing ? 'আপডেট করুন' : 'সংরক্ষণ করুন'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
