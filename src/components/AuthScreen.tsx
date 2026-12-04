import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, KeyRound, Moon, ShieldCheck, Sun, UserPlus, Users } from 'lucide-react';
import { useMess } from '../context/MessContext';
import { useTheme } from '../context/ThemeContext';

export const AuthScreen: React.FC = () => {
  const { loginWithCredentials, setupInitialManager, authError, clearAuthError } = useMess();
  const { isDark, toggleTheme } = useTheme();

  // Manager login state
  const [mgrUsername, setMgrUsername] = useState('');
  const [mgrPassword, setMgrPassword] = useState('');
  const [showMgrPw, setShowMgrPw] = useState(false);

  // Member login state
  const [memUsername, setMemUsername] = useState('');
  const [memPassword, setMemPassword] = useState('');
  const [showMemPw, setShowMemPw] = useState(false);

  // First-time initial manager setup state
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupMessName, setSetupMessName] = useState('সবুজবাগ ব্যাচেলর মেস');
  const [setupName, setSetupName] = useState('');
  const [setupUsername, setSetupUsername] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [localSetupError, setLocalSetupError] = useState<string | null>(null);

  const [submittingTarget, setSubmittingTarget] = useState<'manager' | 'member' | 'setup' | null>(null);

  const handleManagerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalSetupError(null);
    setSubmittingTarget('manager');
    await loginWithCredentials(mgrUsername, mgrPassword, 'manager');
    setSubmittingTarget(null);
  };

  const handleMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalSetupError(null);
    setSubmittingTarget('member');
    await loginWithCredentials(memUsername, memPassword, 'member');
    setSubmittingTarget(null);
  };

  const handleInitialSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalSetupError(null);
    clearAuthError();

    if (setupPassword !== setupConfirmPassword) {
      setLocalSetupError('পাসওয়ার্ড এবং নিশ্চিত পাসওয়ার্ড মেলেনি।');
      return;
    }
    setSubmittingTarget('setup');
    const ok = await setupInitialManager({
      messName: setupMessName,
      name: setupName,
      username: setupUsername,
      password: setupPassword,
    });
    setSubmittingTarget(null);
    if (ok) {
      setSetupOpen(false);
    }
  };

  const activeError = localSetupError || authError;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-between transition-colors">
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
            মেস ম্যানেজার
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              ব্যাচেলর মেস হিসাব ও মিল ব্যবস্থাপনা
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন'}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
              <span>{isDark ? 'লাইট মোড' : 'ডার্ক মোড'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-10">
        <div className="max-w-4xl w-full space-y-7">
          <div className="text-center max-w-2xl mx-auto space-y-2.5">
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-slate-100 tracking-tight [text-wrap:balance]">
              ব্যাচেলর মেসের স্বচ্ছ ও নির্ভুল হিসাব রাখুন এক জায়গায়
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              নির্ধারিত ইউজারনেম ও পাসওয়ার্ড দিয়ে প্রবেশ করুন। ম্যানেজার সদস্যদের অ্যাকাউন্ট তৈরি করেন এবং প্রয়োজনে যেকোনো সদস্যকে ম্যানেজারের দায়িত্ব হস্তান্তর করতে পারেন।
            </p>
          </div>

          {activeError && (
            <div
              role="alert"
              className="max-w-2xl mx-auto bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-200 rounded-xl px-4 py-3 text-sm flex items-center justify-between gap-4"
            >
              <span>{activeError}</span>
              <button
                type="button"
                onClick={() => {
                  setLocalSetupError(null);
                  clearAuthError();
                }}
                className="text-xs font-semibold text-red-700 dark:text-red-300 hover:underline whitespace-nowrap shrink-0 min-h-[36px] px-2"
              >
                বন্ধ করুন
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* Meal Manager Login Section */}
            <section
              aria-labelledby="manager-login-heading"
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">একজন নির্ধারিত ম্যানেজার</span>
                </div>
                <div>
                  <h2 id="manager-login-heading" className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    মিল ম্যানেজার লগইন
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    সদস্যদের ইউজারনেম ও পাসওয়ার্ড তৈরি, সবার মিল ও বাজার সম্পাদনা, এবং মাসিক হিসাব ক্লোজ করুন।
                  </p>
                </div>

                <form onSubmit={handleManagerSubmit} className="space-y-3.5 pt-1">
                  <div>
                    <label htmlFor="mgr-username" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      ম্যানেজার ইউজারনেম
                    </label>
                    <input
                      id="mgr-username"
                      type="text"
                      autoComplete="username"
                      required
                      value={mgrUsername}
                      onChange={(e) => setMgrUsername(e.target.value)}
                      placeholder="যেমন: rahim"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="mgr-password" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      পাসওয়ার্ড
                    </label>
                    <div className="relative">
                      <input
                        id="mgr-password"
                        type={showMgrPw ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        value={mgrPassword}
                        onChange={(e) => setMgrPassword(e.target.value)}
                        placeholder="পাসওয়ার্ড লিখুন"
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-3.5 pr-11 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                      <button
                        type="button"
                        aria-label={showMgrPw ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                        onClick={() => setShowMgrPw((v) => !v)}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                      >
                        {showMgrPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={submittingTarget !== null}
                    className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <span>{submittingTarget === 'manager' ? 'যাচাই হচ্ছে...' : 'ম্যানেজার লগইন'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </section>

            {/* Member Login Section */}
            <section
              aria-labelledby="member-login-heading"
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">ব্যক্তিগত ও শেয়ার্ড হিসাব</span>
                </div>
                <div>
                  <h2 id="member-login-heading" className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    সদস্য লগইন
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    ম্যানেজার প্রদত্ত ইউজারনেম ও পাসওয়ার্ড দিয়ে লগইন করুন। লগইনের পর প্রোফাইল থেকে পাসওয়ার্ড পরিবর্তন করতে পারবেন।
                  </p>
                </div>

                <form onSubmit={handleMemberSubmit} className="space-y-3.5 pt-1">
                  <div>
                    <label htmlFor="mem-username" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      সদস্য ইউজারনেম
                    </label>
                    <input
                      id="mem-username"
                      type="text"
                      autoComplete="username"
                      required
                      value={memUsername}
                      onChange={(e) => setMemUsername(e.target.value)}
                      placeholder="যেমন: karim"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-700 dark:focus:ring-emerald-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="mem-password" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      পাসওয়ার্ড
                    </label>
                    <div className="relative">
                      <input
                        id="mem-password"
                        type={showMemPw ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        value={memPassword}
                        onChange={(e) => setMemPassword(e.target.value)}
                        placeholder="পাসওয়ার্ড লিখুন"
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-3.5 pr-11 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-700 dark:focus:ring-emerald-600"
                      />
                      <button
                        type="button"
                        aria-label={showMemPw ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                        onClick={() => setShowMemPw((v) => !v)}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                      >
                        {showMemPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={submittingTarget !== null}
                    className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <span>{submittingTarget === 'member' ? 'যাচাই হচ্ছে...' : 'সদস্য লগইন'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </section>
          </div>

          {/* One-Time Initial Manager Setup Panel */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">প্রথমবার ম্যানেজার সেটআপ</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                    যদি মেস এখনো তৈরি না হয়ে থাকে, তবে শুধুমাত্র প্রথমবার একজন মূল ম্যানেজার নির্ধারণ করুন। একবার নির্ধারিত হলে আর কেউ নতুন ম্যানেজার সেটআপ করতে পারবেন না।
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSetupOpen((v) => !v)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <UserPlus className="w-4 h-4" />
                <span>{setupOpen ? 'সেটআপ ফর্ম বন্ধ করুন' : 'প্রথম ম্যানেজার সেটআপ করুন'}</span>
              </button>
            </div>

            {setupOpen && (
              <form onSubmit={handleInitialSetupSubmit} className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="setup-mess-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      মেসের নাম
                    </label>
                    <input
                      id="setup-mess-name"
                      type="text"
                      maxLength={100}
                      required
                      value={setupMessName}
                      onChange={(e) => setSetupMessName(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="setup-mgr-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      ম্যানেজারের নাম
                    </label>
                    <input
                      id="setup-mgr-name"
                      type="text"
                      maxLength={80}
                      required
                      value={setupName}
                      onChange={(e) => setSetupName(e.target.value)}
                      placeholder="যেমন: রহিম উদ্দিন"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="setup-username" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      ইউজারনেম (অপরিবর্তনীয়)
                    </label>
                    <input
                      id="setup-username"
                      type="text"
                      minLength={3}
                      maxLength={32}
                      required
                      value={setupUsername}
                      onChange={(e) => setSetupUsername(e.target.value)}
                      placeholder="যেমন: rahim_mgr"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="setup-password" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)
                    </label>
                    <input
                      id="setup-password"
                      type="password"
                      minLength={6}
                      required
                      value={setupPassword}
                      onChange={(e) => setSetupPassword(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="setup-confirm-password" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      পাসওয়ার্ড নিশ্চিত করুন
                    </label>
                    <input
                      id="setup-confirm-password"
                      type="password"
                      minLength={6}
                      required
                      value={setupConfirmPassword}
                      onChange={(e) => setSetupConfirmPassword(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    ইংরেজি ছোট হাতের অক্ষর, সংখ্যা, আন্ডারস্কোর (_), ডট (.) বা হাইফেন (-) দিয়ে ইউজারনেম দিন।
                  </p>
                  <button
                    type="submit"
                    disabled={submittingTarget !== null}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap"
                  >
                    {submittingTarget === 'setup' ? 'সেটআপ হচ্ছে...' : 'প্রথম ম্যানেজার নির্ধারণ করুন'}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-4 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
        Firebase Authentication এবং Cloud Firestore নিরাপত্তা নিয়ম দ্বারা সুরক্ষিত · Mess Manager
      </footer>
    </div>
  );
};
