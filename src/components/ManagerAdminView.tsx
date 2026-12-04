import React, { useEffect, useState } from 'react';
import { BellRing, Megaphone, PartyPopper, Save, ShoppingBasket, Trash2, Users } from 'lucide-react';
import { useMess } from '../context/MessContext';
import type { NoticeAudienceType, NoticeCategory } from '../types/mess';
import { formatDateBn, formatDeadlineHourBn, getTodayDateStr, toBengaliDigits } from '../utils/accounting';

const HOURS_24 = Array.from({ length: 24 }, (_, i) => i);

export const ManagerAdminView: React.FC = () => {
  const {
    isManager,
    settings,
    members,
    auditLogs,
    feastDays,
    notices,
    saveSettings,
    saveFeastDay,
    removeFeastDay,
    publishNotice,
    removeNotice,
  } = useMess();

  const todayStr = getTodayDateStr();

  const [messName, setMessName] = useState(settings.messName);
  const [activeMonthKey, setActiveMonthKey] = useState(settings.activeMonthKey);
  const [dayHour, setDayHour] = useState(settings.dayMealDeadlineHour);
  const [nightHour, setNightHour] = useState(settings.nightMealDeadlineHour);
  const [enforceDeadline, setEnforceDeadline] = useState(settings.enforceMealDeadline);
  const [allowPastEdit, setAllowPastEdit] = useState(settings.allowMemberPastDayEdit);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  // Feast Day form state
  const [feastDate, setFeastDate] = useState(todayStr);
  const [feastTitle, setFeastTitle] = useState('ফিস্ট ডে (বিশেষ ভোজ)');
  const [feastNote, setFeastNote] = useState('');
  const [savingFeast, setSavingFeast] = useState(false);

  // Notice Publisher form state
  const [noticeCategory, setNoticeCategory] = useState<NoticeCategory>('bazar_koren');
  const [audienceType, setAudienceType] = useState<NoticeAudienceType>('selected');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [noticeNote, setNoticeNote] = useState('');
  const [publishingNotice, setPublishingNotice] = useState(false);

  const activeMembers = members.filter((m) => m.isActive);

  useEffect(() => {
    setMessName(settings.messName);
    setActiveMonthKey(settings.activeMonthKey);
    setDayHour(settings.dayMealDeadlineHour);
    setNightHour(settings.nightMealDeadlineHour);
    setEnforceDeadline(settings.enforceMealDeadline);
    setAllowPastEdit(settings.allowMemberPastDayEdit);
  }, [settings]);

  if (!isManager) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-600 dark:text-slate-400">
        এই সেকশনটি শুধুমাত্র মিল ম্যানেজারের জন্য।
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messName.trim()) return;
    setSaving(true);
    try {
      const ok = await saveSettings(
        {
          messName: messName.trim(),
          activeMonthKey,
          dayMealDeadlineHour: Number(dayHour),
          nightMealDeadlineHour: Number(nightHour),
          enforceMealDeadline: enforceDeadline,
          allowMemberPastDayEdit: allowPastEdit,
        },
        reason.trim() || 'প্রশাসনিক সেটিংস আপডেট'
      );
      if (ok) setReason('');
    } finally {
      setSaving(false);
    }
  };

  const handleFeastSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feastDate) return;
    setSavingFeast(true);
    try {
      const ok = await saveFeastDay({
        date: feastDate,
        title: feastTitle.trim() || 'ফিস্ট ডে (বিশেষ ভোজ)',
        note: feastNote.trim(),
      });
      if (ok) {
        setFeastNote('');
      }
    } finally {
      setSavingFeast(false);
    }
  };

  const toggleNoticeMember = (uid: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleNoticeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishingNotice(true);
    try {
      const ok = await publishNotice({
        category: noticeCategory,
        audienceType,
        targetMemberIds: audienceType === 'all' ? [] : selectedMemberIds,
        note: noticeNote,
      });
      if (ok) {
        setNoticeNote('');
        setSelectedMemberIds([]);
      }
    } finally {
      setPublishingNotice(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Section 1: Feast Day Manager + Notice Board Publisher */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Feast Day Manager */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <PartyPopper className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">ফিস্ট ডে ঘোষণা (উৎসব থিম)</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                নির্ধারিত তারিখে সবার ড্যাশবোর্ডে স্বয়ংক্রিয়ভাবে উৎসবের ফিস্ট থিম ও ব্যানার প্রদর্শিত হবে
              </p>
            </div>
          </div>

          <form onSubmit={handleFeastSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="feast-date" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  ফিস্টের তারিখ
                </label>
                <input
                  id="feast-date"
                  type="date"
                  required
                  value={feastDate}
                  onChange={(e) => setFeastDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label htmlFor="feast-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  শিরোনাম
                </label>
                <input
                  id="feast-title"
                  type="text"
                  maxLength={100}
                  required
                  value={feastTitle}
                  onChange={(e) => setFeastTitle(e.target.value)}
                  placeholder="ফিস্ট ডে (বিশেষ ভোজ)"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="feast-note" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                বিশেষ মেনু বা নোট (ঐচ্ছিক)
              </label>
              <input
                id="feast-note"
                type="text"
                maxLength={250}
                value={feastNote}
                onChange={(e) => setFeastNote(e.target.value)}
                placeholder="যেমন: দুপুরে কাচ্চি বিরিয়ানি ও বোরহানি"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <button
              type="submit"
              disabled={savingFeast}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-600 dark:hover:bg-amber-500 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <PartyPopper className="w-4 h-4" />
              <span>{savingFeast ? 'সংরক্ষণ হচ্ছে...' : 'ফিস্ট ডে যোগ করুন'}</span>
            </button>
          </form>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2.5">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              নির্ধারিত ফিস্ট ডে ({toBengaliDigits(feastDays.length)}টি)
            </div>
            {feastDays.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">এখনো কোনো ফিস্ট ডে নির্ধারণ করা হয়নি।</p>
            ) : (
              <ul className="space-y-2">
                {feastDays.map((f) => {
                  const isToday = f.date === todayStr;
                  return (
                    <li
                      key={f.date}
                      className={`rounded-xl border p-3 flex items-start justify-between gap-3 ${
                        isToday
                          ? 'bg-amber-50 border-amber-300 dark:bg-amber-950/40 dark:border-amber-700/70'
                          : 'bg-slate-50 border-slate-200 dark:bg-slate-800/60 dark:border-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{f.title}</span>
                          {isToday && (
                            <span className="text-[11px] font-bold bg-amber-600 text-white px-2 py-0.5 rounded-md">
                              আজ চলছে
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mt-0.5">
                          {formatDateBn(f.date)}
                        </div>
                        {f.note && <div className="text-xs text-slate-700 dark:text-slate-300 mt-1">{f.note}</div>}
                      </div>
                      <button
                        type="button"
                        aria-label={`${formatDateBn(f.date)} ফিস্ট বাতিল করুন`}
                        onClick={() => removeFeastDay(f.date)}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Notice Board Publisher */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">নোটিশ পাঠান</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                নির্দিষ্ট ১ জন, একাধিক বা সকল সদস্যের ড্যাশবোর্ডে বড় আকারে নোটিশ দেখান
              </p>
            </div>
          </div>

          <form onSubmit={handleNoticeSubmit} className="space-y-4">
            {/* Category Selector */}
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">নোটিশের ক্যাটাগরি</span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setNoticeCategory('bazar_koren')}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                    noticeCategory === 'bazar_koren'
                      ? 'bg-amber-50 border-amber-500 text-amber-900 dark:bg-amber-950/50 dark:border-amber-500 dark:text-amber-200'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <ShoppingBasket className="w-4 h-4" />
                  <span>বাজার করেন</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNoticeCategory('others')}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                    noticeCategory === 'others'
                      ? 'bg-indigo-50 border-indigo-500 text-indigo-900 dark:bg-indigo-950/50 dark:border-indigo-500 dark:text-indigo-200'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <BellRing className="w-4 h-4" />
                  <span>অন্যান্য</span>
                </button>
              </div>
            </div>

            {/* Target Audience Selector */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">যাদের জন্য নোটিশ</span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setAudienceType('selected')}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                    audienceType === 'selected'
                      ? 'bg-emerald-50 border-emerald-600 text-emerald-900 dark:bg-emerald-950/50 dark:border-emerald-500 dark:text-emerald-200'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>নির্দিষ্ট সদস্য (১ বা একাধিক)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAudienceType('all')}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                    audienceType === 'all'
                      ? 'bg-emerald-50 border-emerald-600 text-emerald-900 dark:bg-emerald-950/50 dark:border-emerald-500 dark:text-emerald-200'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <Megaphone className="w-4 h-4" />
                  <span>সকল সদস্য</span>
                </button>
              </div>

              {audienceType === 'selected' && (
                <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span>সদস্য নির্বাচন করুন ({toBengaliDigits(selectedMemberIds.length)} জন নির্বাচিত)</span>
                    {selectedMemberIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedMemberIds([])}
                        className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline"
                      >
                        সব মুছুন
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeMembers.map((m) => {
                      const checked = selectedMemberIds.includes(m.uid);
                      return (
                        <label
                          key={m.uid}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border text-sm cursor-pointer transition-colors ${
                            checked
                              ? 'bg-white border-emerald-500 text-slate-900 font-semibold dark:bg-slate-800 dark:border-emerald-500 dark:text-slate-100'
                              : 'bg-white/70 border-slate-200 text-slate-700 hover:bg-white dark:bg-slate-800/60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleNoticeMember(m.uid)}
                            className="w-4 h-4 accent-emerald-700 dark:accent-emerald-500"
                          />
                          <span className="truncate">{m.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Optional / Custom Note */}
            <div>
              <label htmlFor="notice-note" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                নোট / বার্তা {noticeCategory === 'bazar_koren' ? '(ঐচ্ছিক)' : '(আবশ্যক)'}
              </label>
              <textarea
                id="notice-note"
                rows={3}
                maxLength={500}
                value={noticeNote}
                onChange={(e) => setNoticeNote(e.target.value)}
                placeholder={
                  noticeCategory === 'bazar_koren'
                    ? 'যেমন: আজ ২ কেজি মাছ, ডাল ও সবজি বাজার করবেন...'
                    : 'সদস্যদের জন্য নোটিশ বা বিশেষ নির্দেশনা লিখুন...'
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 resize-y focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <button
              type="submit"
              disabled={publishingNotice}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Megaphone className="w-4 h-4" />
              <span>{publishingNotice ? 'প্রকাশ হচ্ছে...' : 'নোটিশ পাঠান'}</span>
            </button>
          </form>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2.5">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              চলমান নোটিশ ({toBengaliDigits(notices.length)}টি)
            </div>
            {notices.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">এখনো কোনো নোটিশ প্রকাশ করা হয়নি।</p>
            ) : (
              <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {notices.map((n) => (
                  <li
                    key={n.id}
                    className={`rounded-xl border p-3 flex items-start justify-between gap-3 ${
                      n.category === 'bazar_koren'
                        ? 'bg-amber-50/70 border-amber-200 dark:bg-amber-950/40 dark:border-amber-800/70'
                        : 'bg-indigo-50/60 border-indigo-200 dark:bg-indigo-950/40 dark:border-indigo-800/70'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                            n.category === 'bazar_koren'
                              ? 'bg-amber-200/80 text-amber-950 dark:bg-amber-900/70 dark:text-amber-200'
                              : 'bg-indigo-200/70 text-indigo-950 dark:bg-indigo-900/70 dark:text-indigo-200'
                          }`}
                        >
                          {n.category === 'bazar_koren' ? 'বাজার করেন' : 'অন্যান্য'}
                        </span>
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          প্রাপক:{' '}
                          {n.audienceType === 'all'
                            ? 'সকল সদস্য'
                            : n.targetMemberNames.join(', ')}
                        </span>
                      </div>
                      {n.note && <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">{n.note}</p>}
                    </div>
                    <button
                      type="button"
                      aria-label="নোটিশ মুছুন"
                      onClick={() => removeNotice(n.id)}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Section 2: General Settings & Meal Timetable */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">অ্যাডমিন প্যানেল ও সেটিংস</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            মেসের নাম, চলমান মাস এবং সদস্যদের মিল পরিবর্তনের সময়সূচি (টাইমটেবিল) কনফিগার করুন
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="admin-mess-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                মেসের নাম
              </label>
              <input
                id="admin-mess-name"
                type="text"
                maxLength={100}
                required
                value={messName}
                onChange={(e) => setMessName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="admin-active-month" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                চলমান মাস (YYYY-MM)
              </label>
              <input
                id="admin-active-month"
                type="month"
                required
                value={activeMonthKey}
                onChange={(e) => setActiveMonthKey(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="admin-day-deadline" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                দুপুরের মিল শেষ সময়
              </label>
              <select
                id="admin-day-deadline"
                value={dayHour}
                onChange={(e) => setDayHour(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {HOURS_24.map((h) => (
                  <option key={h} value={h}>
                    {formatDeadlineHourBn(h)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="admin-night-deadline" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                রাতের মিল শেষ সময়
              </label>
              <select
                id="admin-night-deadline"
                value={nightHour}
                onChange={(e) => setNightHour(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {HOURS_24.map((h) => (
                  <option key={h} value={h}>
                    {formatDeadlineHourBn(h)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
            টাইমটেবিল নিয়ম: নির্ধারিত সময়ের (যেমন দুপুর {formatDeadlineHourBn(dayHour)}, রাত {formatDeadlineHourBn(nightHour)}) পরে কেউ মিল টগল করলে আজকের মিল সময় শেষ হওয়ায় গণনা/লক থাকবে এবং পরিবর্তনটি আগামীকালের মিলের জন্য কার্যকর হবে।
          </div>

          <div className="flex flex-col sm:flex-row gap-4 pt-1">
            <label className="flex items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200 cursor-pointer min-h-[40px]">
              <input
                type="checkbox"
                checked={enforceDeadline}
                onChange={(e) => setEnforceDeadline(e.target.checked)}
                className="w-4 h-4 accent-emerald-700 dark:accent-emerald-500"
              />
              <span>সদস্যদের জন্য মিল সময়সীমা কার্যকর করুন</span>
            </label>

            <label className="flex items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200 cursor-pointer min-h-[40px]">
              <input
                type="checkbox"
                checked={allowPastEdit}
                onChange={(e) => setAllowPastEdit(e.target.checked)}
                className="w-4 h-4 accent-emerald-700 dark:accent-emerald-500"
              />
              <span>সদস্যদের পূর্ববর্তী দিনের মিল এডিট অনুমোদন</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-2">
            <div className="sm:col-span-2">
              <label htmlFor="admin-change-reason" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                পরিবর্তনের কারণ (অডিট লগের জন্য)
              </label>
              <input
                id="admin-change-reason"
                type="text"
                maxLength={250}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="যেমন: রাতের মিল সময়সীমা আপডেট"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'সেটিংস সংরক্ষণ করুন'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Section 3: Immutable Audit History */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">প্রশাসনিক পরিবর্তনের অডিট ইতিহাস</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              সর্বমোট {toBengaliDigits(auditLogs.length)}টি অপরিবর্তনীয় লগ রেকর্ড
            </p>
          </div>
        </div>

        {auditLogs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">এখনো কোনো অডিট লগ তৈরি হয়নি।</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[720px]">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-semibold">তারিখ</th>
                  <th className="py-3 px-3 font-semibold">কার্যক্রম</th>
                  <th className="py-3 px-3 font-semibold">পূর্বের মান</th>
                  <th className="py-3 px-3 font-semibold">নতুন মান</th>
                  <th className="py-3 px-3 font-semibold">ব্যবহারকারী</th>
                  <th className="py-3 px-4 font-semibold">কারণ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {formatDateBn(log.createdAt.slice(0, 10))}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">{log.action}</td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400">{log.previousValue}</td>
                    <td className="py-3 px-3 text-xs text-emerald-800 dark:text-emerald-400 font-medium">{log.newValue}</td>
                    <td className="py-3 px-3 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">{log.actorName}</td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">{log.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
