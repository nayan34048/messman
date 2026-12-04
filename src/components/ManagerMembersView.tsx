import React, { useState } from 'react';
import { Crown, Lock, Pencil, UserCheck, UserPlus, UserX, X } from 'lucide-react';
import { useMess } from '../context/MessContext';
import type { UserMember } from '../types/mess';
import { formatTakaFromPaisa, takaToPaisa } from '../utils/accounting';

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
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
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
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">সদস্য ব্যবস্থাপনা</h2>
          <p className="text-xs text-slate-500 mt-1">
            প্রতিটি সদস্যের ইউজারনেম ও পাসওয়ার্ড তৈরি করুন, প্রয়োজনে যেকোনো সক্রিয় সদস্যকে ম্যানেজার নিয়োগ দিন
          </p>
        </div>

        <button
          type="button"
          onClick={openNewModal}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" />
          <span>নতুন সদস্য যোগ করুন</span>
        </button>
      </section>

      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3.5 px-4 font-semibold">নাম</th>
                <th className="py-3.5 px-4 font-semibold">ইউজারনেম</th>
                <th className="py-3.5 px-4 font-semibold">ভূমিকা</th>
                <th className="py-3.5 px-4 font-semibold">অবস্থা</th>
                <th className="py-3.5 px-4 font-semibold text-right">প্রারম্ভিক জের</th>
                <th className="py-3.5 px-4 font-semibold text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {members.map((m) => (
                <tr key={m.uid} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 font-semibold text-slate-900">{m.name}</td>
                  <td className="py-3.5 px-4 text-slate-600 font-mono-num">@{m.username || '—'}</td>
                  <td className="py-3.5 px-4 text-slate-700">
                    {m.role === 'manager' ? (
                      <span className="font-semibold text-emerald-700">মিল ম্যানেজার</span>
                    ) : (
                      'সদস্য'
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`text-xs font-semibold ${m.isActive ? 'text-emerald-700' : 'text-red-600'}`}>
                      {m.isActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num tabular-nums text-slate-800">
                    {formatTakaFromPaisa(m.initialBalancePaisa, { signed: true })}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`${m.name} সম্পাদনা`}
                        onClick={() => openEditModal(m)}
                        className="min-h-[36px] px-3 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>সম্পাদনা</span>
                      </button>
                      {m.role !== 'manager' && m.isActive && (
                        <button
                          type="button"
                          onClick={() => setTransferTarget(m)}
                          className="min-h-[36px] px-3 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Crown className="w-3.5 h-3.5" />
                          <span>ম্যানেজার নিয়োগ দিন</span>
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
                          className={`min-h-[36px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1 ${
                            m.isActive
                              ? 'border border-red-200 text-red-700 hover:bg-red-50'
                              : 'border border-emerald-200 text-emerald-700 hover:bg-emerald-50'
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
      </section>

      {/* Add / Edit Member Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editing ? 'সদস্য সম্পাদনা' : 'নতুন সদস্য যোগ করুন'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="বন্ধ করুন"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="member-name" className="block text-sm font-medium text-slate-700 mb-1.5">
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
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="member-username" className="block text-sm font-medium text-slate-700 mb-1.5">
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
                    className={`w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm ${
                      editing ? 'bg-slate-100 text-slate-600 cursor-not-allowed pr-10' : ''
                    }`}
                  />
                  {editing && (
                    <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  )}
                </div>
                {!editing && (
                  <p className="text-xs text-slate-500 mt-1">
                    ইংরেজি ছোট হাতের অক্ষর, সংখ্যা, _ . বা - ব্যবহার করুন।
                  </p>
                )}
              </div>

              {!editing && (
                <div>
                  <label htmlFor="member-password" className="block text-sm font-medium text-slate-700 mb-1.5">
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
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    সদস্য পরবর্তীতে প্রোফাইল থেকে এই পাসওয়ার্ড পরিবর্তন করতে পারবেন।
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="member-init-bal" className="block text-sm font-medium text-slate-700 mb-1.5">
                    প্রারম্ভিক জের (টাকা)
                  </label>
                  <input
                    id="member-init-bal"
                    type="number"
                    step="1"
                    value={initialBalStr}
                    onChange={(e) => setInitialBalStr(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label htmlFor="member-phone" className="block text-sm font-medium text-slate-700 mb-1.5">
                    ফোন (ঐচ্ছিক)
                  </label>
                  <input
                    id="member-phone"
                    type="text"
                    maxLength={30}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 text-sm font-medium text-slate-700"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold"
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
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">ম্যানেজার দায়িত্ব হস্তান্তর</h3>
              <button
                type="button"
                onClick={() => setTransferTarget(null)}
                aria-label="বন্ধ করুন"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">
              আপনি কি নিশ্চিতভাবে <strong className="text-slate-900">{transferTarget.name}</strong> (@{transferTarget.username})-কে নতুন মিল ম্যানেজার নিয়োগ দিতে চান?
            </p>
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3 leading-relaxed">
              হস্তান্তর সম্পন্ন হলে মেসে শুধুমাত্র {transferTarget.name} ম্যানেজার থাকবেন এবং আপনি সাধারণ সদস্যের ভূমিকায় চলে যাবেন।
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setTransferTarget(null)}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 text-sm font-medium text-slate-700"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={transferring}
                onClick={handleConfirmTransfer}
                className="min-h-[44px] px-5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-sm font-semibold"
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
