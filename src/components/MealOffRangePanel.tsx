import React, { useMemo, useState } from 'react';
import { CalendarOff, Trash2 } from 'lucide-react';
import { useMess } from '../context/MessContext';
import {
  formatDateBn,
  formatShortDateBn,
  getEffectiveMealTargetDate,
  getTodayDateStr,
  toBengaliDigits,
} from '../utils/accounting';
import { ExpandSection } from './ExpandSection';

interface MealOffRangePanelProps {
  testId: string;
  defaultOpen?: boolean;
}

type OffSlotOption = 'both' | 'day' | 'night';

export const MealOffRangePanel: React.FC<MealOffRangePanelProps> = ({
  testId,
  defaultOpen = false,
}) => {
  const {
    currentUser,
    isManager,
    members,
    mealOffRanges,
    settings,
    addMealOffRange,
    removeMealOffRange,
  } = useMess();

  const todayStr = getTodayDateStr();
  const dayTarget = useMemo(
    () => getEffectiveMealTargetDate({ slot: 'day', settings }),
    [settings]
  );

  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [startDate, setStartDate] = useState<string>(dayTarget.targetDate);
  const [endDate, setEndDate] = useState<string>(dayTarget.targetDate);
  const [slotChoice, setSlotChoice] = useState<OffSlotOption>('both');
  const [note, setNote] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const activeMembers = useMemo(
    () => members.filter((m) => m.isActive),
    [members]
  );

  const effectiveMemberId = useMemo(() => {
    if (!isManager) return currentUser?.uid ?? '';
    if (selectedMemberId && activeMembers.some((m) => m.uid === selectedMemberId)) {
      return selectedMemberId;
    }
    return currentUser?.uid ?? activeMembers[0]?.uid ?? '';
  }, [isManager, selectedMemberId, activeMembers, currentUser?.uid]);

  const visibleRanges = useMemo(() => {
    return mealOffRanges.filter((r) => {
      if (r.endDate < todayStr) return false;
      return isManager || r.memberId === currentUser?.uid;
    });
  }, [mealOffRanges, todayStr, isManager, currentUser?.uid]);

  const ownActiveCount = useMemo(
    () => visibleRanges.filter((r) => r.memberId === currentUser?.uid).length,
    [visibleRanges, currentUser?.uid]
  );

  const handleStartDateChange = (nextStart: string) => {
    setStartDate(nextStart);
    if (nextStart && (!endDate || nextStart > endDate)) {
      setEndDate(nextStart);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveMemberId || !startDate || !endDate) return;
    setSubmitting(true);
    try {
      const ok = await addMealOffRange({
        memberId: effectiveMemberId,
        startDate,
        endDate,
        dayOff: slotChoice === 'both' || slotChoice === 'day',
        nightOff: slotChoice === 'both' || slotChoice === 'night',
        note,
      });
      if (ok) {
        setNote('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (id: string) => {
    setRemovingId(id);
    try {
      await removeMealOffRange(id);
    } finally {
      setRemovingId(null);
    }
  };

  const summaryText =
    visibleRanges.length > 0
      ? isManager
        ? `${toBengaliDigits(visibleRanges.length)}টি নির্ধারিত বন্ধ`
        : `${toBengaliDigits(ownActiveCount)}টি নির্ধারিত বন্ধ`
      : 'সব দিন ডিফল্ট চালু';

  return (
    <ExpandSection
      testId={testId}
      defaultOpen={defaultOpen}
      title="নির্দিষ্ট তারিখে মিল বন্ধ রাখুন"
      subtitle="ডিফল্টভাবে সব মিল চালু থাকে — নির্দিষ্ট তারিখ থেকে তারিখ পর্যন্ত বন্ধ করতে সেট করুন"
      summaryText={summaryText}
    >
      <div className="space-y-5">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          {isManager && (
            <div className="lg:col-span-3 space-y-1.5">
              <label
                htmlFor={`${testId}-member`}
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                সদস্য
              </label>
              <select
                id={`${testId}-member`}
                data-testid="meal-off-member-select"
                value={effectiveMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {activeMembers.map((m) => (
                  <option key={m.uid} value={m.uid}>
                    {m.name} {m.uid === currentUser?.uid ? '(আপনি)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={`${isManager ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-1.5`}>
            <label
              htmlFor={`${testId}-start`}
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              শুরুর তারিখ
            </label>
            <input
              id={`${testId}-start`}
              data-testid="meal-off-start-date"
              type="date"
              required
              min={isManager ? undefined : todayStr}
              value={startDate}
              onChange={(e) => handleStartDateChange(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className={`${isManager ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-1.5`}>
            <label
              htmlFor={`${testId}-end`}
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              শেষের তারিখ
            </label>
            <input
              id={`${testId}-end`}
              data-testid="meal-off-end-date"
              type="date"
              required
              min={startDate || (isManager ? undefined : todayStr)}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className={`${isManager ? 'lg:col-span-2' : 'lg:col-span-2'} space-y-1.5`}>
            <label
              htmlFor={`${testId}-slot`}
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              কোন মিল বন্ধ
            </label>
            <select
              id={`${testId}-slot`}
              data-testid="meal-off-slot-select"
              value={slotChoice}
              onChange={(e) => setSlotChoice(e.target.value as OffSlotOption)}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="both">দুপুর ও রাত</option>
              <option value="day">শুধু দুপুর</option>
              <option value="night">শুধু রাত</option>
            </select>
          </div>

          <div className={`${isManager ? 'lg:col-span-3 sm:col-span-2' : 'lg:col-span-4 sm:col-span-2'} flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end`}>
            <div className="flex-1 space-y-1.5">
              <label
                htmlFor={`${testId}-note`}
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                কারণ (ঐচ্ছিক)
              </label>
              <input
                id={`${testId}-note`}
                data-testid="meal-off-note-input"
                type="text"
                maxLength={200}
                placeholder="যেমন: বাড়ি যাচ্ছি"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <button
              type="submit"
              data-testid="meal-off-submit-btn"
              disabled={submitting}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
            >
              {submitting ? 'সংরক্ষণ হচ্ছে...' : 'মিল বন্ধ রাখুন'}
            </button>
          </div>
        </form>

        {visibleRanges.length > 0 && (
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <CalendarOff className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <span>চলমান ও আসন্ন মিল বন্ধের সময়সূচী ({toBengaliDigits(visibleRanges.length)}টি)</span>
            </div>

            <ul className="border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
              {visibleRanges.map((r) => {
                const slotText =
                  r.dayOff && r.nightOff
                    ? 'দুপুর ও রাত বন্ধ'
                    : r.dayOff
                      ? 'শুধু দুপুর বন্ধ'
                      : 'শুধু রাত বন্ধ';
                const dateLabel =
                  r.startDate === r.endDate
                    ? formatDateBn(r.startDate)
                    : `${formatShortDateBn(r.startDate)} – ${formatDateBn(r.endDate)}`;
                return (
                  <li
                    key={r.id}
                    data-testid={`meal-off-item-${r.id}`}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-1.5">
                        {isManager && (
                          <>
                            <span>
                              {r.memberName}
                              {r.memberId === currentUser?.uid ? ' (আপনি)' : ''}
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span className="font-mono-num">{dateLabel}</span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-amber-800 dark:text-amber-300">{slotText}</span>
                        {r.note && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{r.note}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid={`meal-off-cancel-${r.id}`}
                      disabled={removingId === r.id}
                      onClick={() => handleRemove(r.id)}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/40 hover:border-red-200 dark:hover:border-red-800 text-xs font-semibold text-red-700 dark:text-red-400 inline-flex items-center gap-1.5 self-start sm:self-center whitespace-nowrap transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{removingId === r.id ? 'বাতিল হচ্ছে...' : 'বাতিল করুন'}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </ExpandSection>
  );
};
