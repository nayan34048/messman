import React, { useState } from 'react';
import { Crown, Lock, Pencil, UserCheck, UserPlus, UserX, X } from 'lucide-react';
import { useMess } from '../context/MessContext';
import type { UserMember } from '../types/mess';
import { formatTakaFromPaisa, takaToPaisa, toBengaliDigits } from '../utils/accounting';
import { ExpandSection } from './ExpandSection';

export const ManagerMembersView: React.FC = () => {
  const { isManager, members, saveMember, transferManagerRole } = useMess();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UserMember | null>(null);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [initialBalStr, setInitialBalStr] = useState('0');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [transferTarget, setTransferTarget] = useState<UserMember | null>(null);
  const [transferring, setTransferring] = useState(false);

  if (!isManager) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-600 dark:text-slate-400">
        এই সেকশনটি শুধুমাত্র মিল ম্যানেজারের জন্য।
      </div>
    );
  }

  const openNewModal = () => {
    setEditing(null);
    setName('');
    setUsername('');
    setPassword('');
    setInitialBalStr('0');
    setPhone('');
    setModalOpen(true);
  };

  const openEditModal = (m: UserMember) => {
    setEditing(m);
    setName(m.name);
    setUsername(m.username);
    setPassword('');
    setInitialBalStr(String(m.initialBalancePaisa / 100));
    setPhone('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const ok = await saveMember({
        uid: editing?.uid,
        username: editing ? undefined : username.trim(),
        password: editing ? undefined : password,
        name: name.trim(),
        isActive: editing ? editing.isActive : true,
        initialBalancePaisa: takaToPaisa(initialBalStr),
        phone: phone.trim() || undefined,
      });
      if (ok) setModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmTransfer = async () => {
    if (!transferTarget) return;
    setTransferring(true);
    try {
      const ok = await transferManagerRole(transferTarget.uid);
      if (ok) setTransferTarget(null);
    } finally {
      setTransferring(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">সদস্য ব্যবস্থাপনা</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            সক্রিয় সদস্য: {toBengaliDigits(members.filter((m) => m.isActive).length)} জন
          </p>
        </div>

        <button
          type="button"
          onClick={openNewModal}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
        >
          <UserPlus className="w-4 h-4" />
          <span>নতুন সদস্য যোগ করুন</span>
        </button>
      </section>

      {/* Minimal Member List */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {members.map((m) => (
            <div key={m.uid} className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {m.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {m.role === 'manager' ? 'মিল ম্যানেজার' : 'সদস্য'} · প্রারম্ভিক জের{' '}
                  <span className="font-mono-num text-slate-700 dark:text-slate-300">
                    {formatTakaFromPaisa(m.initialBalancePaisa, { signed: true })}
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label={`${m.name} সম্পাদনা`}
                onClick={() => openEditModal(m)}
                className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 transition-colors shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>সম্পাদনা</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Expand: Usernames, Status & Role Transfer */}
      <ExpandSection
        testId="members-expand-actions"
        title="বিস্তারিত সদস্য তালিকা ও রোল ব্যবস্থাপনা"
        subtitle="ইউজারনেম, সক্রিয়/নিষ্ক্রিয় এবং ম্যানেজার দায়িত্ব হস্তান্তর"
      >
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
              <tr>
                <th className="py-3 px-4 font-semibold">নাম</th>
                <th className="py-3 px-4 font-semibold">ইউজারনেম</th>
                <th className="py-3 px-4 font-semibold">অবস্থা</th>
                <th className="py-3 px-4 font-semibold text-right">প্রারম্ভিক জের</th>
                <th className="py-3 px-4 font-semibold text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {members.map((m) => (
                <tr key={m.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">{m.name}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400 font-mono-num">@{m.username || '—'}</td>
                  <td className="py-3 px-4">
                    <span className={`text-xs font-semibold ${m.isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                      {m.isActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num tabular-nums text-slate-800 dark:text-slate-200">
                    {formatTakaFromPaisa(m.initialBalancePaisa, { signed: true })}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {m.role !== 'manager' && m.isActive && (
                        <button
                          type="button"
                          onClick={() => setTransferTarget(m)}
                          className="min-h-[34px] px-3 rounded-lg border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                        >
                          <Crown className="w-3.5 h-3.5" />
                          <span>ম্যানেজার নিয়োগ</span>
                        </button>
                      )}
                      {m.role !== 'manager' && (
                        <button
                          type="button"
                          onClick={() =>
                            saveMember({
                              uid: m.uid,
                              name: m.name,
                              isActive: !m.isActive,
                              initialBalancePaisa: m.initialBalancePaisa,
                            })
                          }
                          className={`min-h-[34px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                            m.isActive
                              ? 'border border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40'
                              : 'border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                          }`}
                        >
                          {m.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                          <span>{m.isActive ? 'নিষ্ক্রিয় করুন' : 'সক্রিয় করুন'}</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ExpandSection>

      {/* Add / Edit Member Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 dark:bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-slate-900 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {editing ? 'সদস্য সম্পাদনা' : 'নতুন সদস্য যোগ করুন'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="বন্ধ করুন"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="member-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  সদস্যের নাম
                </label>
                <input
                  id="member-name"
                  type="text"
                  maxLength={80}
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="যেমন: সাকিব হাসান"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label htmlFor="member-username" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  ইউজারনেম {editing ? '(অপরিবর্তনীয়)' : '(সদস্য পরিবর্তন করতে পারবেন না)'}
                </label>
                <div className="relative">
                  <input
                    id="member-username"
                    type="text"
                    minLength={3}
                    maxLength={32}
                    required={!editing}
                    disabled={Boolean(editing)}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="যেমন: sakib_01"
                    className={`w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
                      editing
                        ? 'bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-400 cursor-not-allowed pr-10'
                        : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500'
                    }`}
                  />
                  {editing && (
                    <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  )}
                </div>
              </div>

              {!editing && (
                <div>
                  <label htmlFor="member-password" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    প্রাথমিক পাসওয়ার্ড
                  </label>
                  <input
                    id="member-password"
                    type="password"
                    minLength={6}
                    maxLength={128}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="কমপক্ষে ৬ অক্ষর"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="member-init-bal" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    প্রারম্ভিক জের (টাকা)
                  </label>
                  <input
                    id="member-init-bal"
                    type="number"
                    step="1"
                    value={initialBalStr}
                    onChange={(e) => setInitialBalStr(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm font-mono-num text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label htmlFor="member-phone" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    ফোন (ঐচ্ছিক)
                  </label>
                  <input
                    id="member-phone"
                    type="text"
                    maxLength={30}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
                >
                  {submitting ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manager Role Transfer Confirmation Modal */}
      {transferTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 dark:bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-slate-900 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">ম্যানেজার দায়িত্ব হস্তান্তর</h3>
              <button
                type="button"
                onClick={() => setTransferTarget(null)}
                aria-label="বন্ধ করুন"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              আপনি কি নিশ্চিতভাবে <strong className="text-slate-900 dark:text-slate-100">{transferTarget.name}</strong> (@{transferTarget.username})-কে নতুন মিল ম্যানেজার নিয়োগ দিতে চান?
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setTransferTarget(null)}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={transferring}
                onClick={handleConfirmTransfer}
                className="min-h-[44px] px-5 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-600 dark:hover:bg-amber-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                {transferring ? 'হস্তান্তর হচ্ছে...' : 'নিশ্চিত করুন'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
