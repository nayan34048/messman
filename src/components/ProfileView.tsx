import React, { useEffect, useMemo, useState } from 'react';
import { KeyRound, Lock, Save } from 'lucide-react';
import { useMess } from '../context/MessContext';
import { formatMonthYearBn, formatTakaFromPaisa, toBengaliDigits } from '../utils/accounting';

export const ProfileView: React.FC = () => {
  const {
    currentUser,
    isManager,
    selectedMonthKey,
    currentLedger,
    updateOwnProfileName,
    changeOwnPassword,
  } = useMess();

  const [name, setName] = useState(currentUser?.name ?? '');
  const [savingName, setSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setName(currentUser?.name ?? '');
  }, [currentUser?.name]);

  const mySummary = useMemo(
    () => currentLedger.memberSummaries.find((s) => s.memberId === currentUser?.uid) ?? null,
    [currentLedger.memberSummaries, currentUser?.uid]
  );

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSavingName(true);
    try {
      await updateOwnProfileName(name.trim());
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (newPassword.length < 6) {
      setPasswordError('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('নতুন পাসওয়ার্ড এবং নিশ্চিত পাসওয়ার্ড মেলেনি।');
      return;
    }

    setSavingPassword(true);
    try {
      const ok = await changeOwnPassword(currentPassword, newPassword);
      if (ok) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Personal Profile & Immutable Username */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">ব্যক্তিগত প্রোফাইল</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            ভূমিকা: {isManager ? 'মিল ম্যানেজার' : 'মেস সদস্য'} · অবস্থা:{' '}
            {currentUser?.isActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
          </p>
        </div>

        <form onSubmit={handleSaveName} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                আপনার নাম
              </label>
              <input
                id="profile-name"
                type="text"
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="profile-username" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                ইউজারনেম (অপরিবর্তনীয়)
              </label>
              <div className="relative">
                <input
                  id="profile-username"
                  type="text"
                  disabled
                  readOnly
                  value={currentUser?.username ?? ''}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/70 pl-3.5 pr-10 text-sm text-slate-600 dark:text-slate-400 cursor-not-allowed"
                />
                <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                ম্যানেজার নির্ধারিত ইউজারনেম পরিবর্তন করা যায় না।
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingName || !name.trim()}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>{savingName ? 'সংরক্ষণ হচ্ছে...' : 'নাম সংরক্ষণ করুন'}</span>
          </button>
        </form>
      </section>

      {/* Change Password Section */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">পাসওয়ার্ড পরিবর্তন করুন</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              নিরাপত্তার জন্য ম্যানেজারের দেওয়া প্রাথমিক পাসওয়ার্ড পরিবর্তন করে আপনার নিজস্ব পাসওয়ার্ড সেট করুন।
            </p>
          </div>
        </div>

        {passwordError && (
          <div
            role="alert"
            className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 text-red-800 dark:text-red-300 rounded-xl px-4 py-2.5 text-sm"
          >
            {passwordError}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="current-password" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                বর্তমান পাসওয়ার্ড
              </label>
              <input
                id="current-password"
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="new-password" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                নতুন পাসওয়ার্ড
              </label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={6}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="কমপক্ষে ৬ অক্ষর"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="confirm-password" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                নতুন পাসওয়ার্ড নিশ্চিত করুন
              </label>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                minLength={6}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="পুনরায় লিখুন"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <KeyRound className="w-4 h-4" />
            <span>{savingPassword ? 'পরিবর্তন হচ্ছে...' : 'পাসওয়ার্ড পরিবর্তন করুন'}</span>
          </button>
        </form>
      </section>

      {mySummary && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            চলতি মাসের সারসংক্ষেপ ({formatMonthYearBn(selectedMonthKey)})
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">মোট মিল</div>
              <div className="text-lg font-bold font-mono-num text-slate-900 dark:text-slate-100 mt-0.5">
                {toBengaliDigits(mySummary.totalMeals)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">পূর্বের জের</div>
              <div className="text-lg font-bold font-mono-num text-slate-900 dark:text-slate-100 mt-0.5">
                {formatTakaFromPaisa(mySummary.openingBalancePaisa, { signed: true })}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">নতুন জমা</div>
              <div className="text-lg font-bold font-mono-num text-slate-900 dark:text-slate-100 mt-0.5">
                {formatTakaFromPaisa(mySummary.depositsPaisa)}
              </div>
            </div>
            <div>
              <div className="text-xs text-sky-800 dark:text-sky-300">নিট জমা (জের + জমা)</div>
              <div className="text-lg font-bold font-mono-num text-sky-900 dark:text-sky-200 mt-0.5">
                {formatTakaFromPaisa(mySummary.netJomaPaisa, { signed: true })}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">বাজার করেছেন</div>
              <div className="text-lg font-bold font-mono-num text-slate-900 dark:text-slate-100 mt-0.5">
                {formatTakaFromPaisa(mySummary.bazarPaisa)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">মিল খরচ</div>
              <div className="text-lg font-bold font-mono-num text-slate-900 dark:text-slate-100 mt-0.5">
                {formatTakaFromPaisa(mySummary.mealExpensePaisa)}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <div className="text-xs text-slate-500 dark:text-slate-400">বর্তমান ব্যালেন্স</div>
              <div
                className={`text-lg font-bold font-mono-num mt-0.5 ${
                  mySummary.closingBalancePaisa >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                }`}
              >
                {formatTakaFromPaisa(mySummary.closingBalancePaisa, { signed: true })} (
                {mySummary.closingBalancePaisa >= 0 ? 'টাকা পাওনা' : 'টাকা বাকি'})
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
