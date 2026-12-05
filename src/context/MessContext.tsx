import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth, provisionMemberAuthAccount } from '../firebase';
import {
  createAdjustmentDoc,
  createBazarDoc,
  createDepositDoc,
  createMealOffRangeDoc,
  createNoticeDoc,
  deleteAdjustmentDoc,
  deleteBazarDoc,
  deleteDepositDoc,
  deleteFeastDayDoc,
  deleteMealOffRangeDoc,
  deleteNoticeDoc,
  fetchHistoricalMonthBundle,
  fetchPrivateContact,
  fetchSettingsDoc,
  fetchUserDoc,
  initializeFirstManagerBatch,
  reopenMonthDoc,
  saveClosedMonthAndCarryForward,
  saveFeastDayDoc,
  saveMealDoc,
  subscribeAuditLogs,
  subscribeFeastDays,
  subscribeMealOffRanges,
  subscribeMembers,
  subscribeMonthData,
  subscribeMonthlyAccounts,
  subscribeNotices,
  subscribeSettings,
  syncOpenMonthOpeningBalance,
  transferManagerRoleBatch,
  updateBazarDoc,
  updateDepositDoc,
  updateMealOffRangeDoc,
  updateMessSettings,
  updateOwnMemberName,
  upsertUserProfile,
  writeAuditLogDoc,
} from '../services/firestoreService';
import type {
  AdjustmentRecord,
  AppRoute,
  AuditLog,
  BazarRecord,
  DepositRecord,
  FeastDay,
  MealOffRange,
  MealRecord,
  MemberPrivateContact,
  MessNotice,
  MessSettings,
  MonthlyAccount,
  MonthlyLedgerSummary,
  NoticeAudienceType,
  NoticeCategory,
  UserMember,
  UserRole,
} from '../types/mess';
import {
  buildMonthCloseCarryForward,
  calculateMonthlyLedger,
  canEditMealSlot,
  formatDeadlineHourBn,
  formatMonthYearBn,
  formatShortDateBn,
  getDaysInMonth,
  getMonthsInDateRange,
  getNextMonthKey,
  getPrevMonthKey,
  getTodayDateStr,
  getTomorrowDateStr,
  getYesterdayDateStr,
  resolveMemberMealForDate,
  resolvePreviousMonthAccount,
} from '../utils/accounting';
import {
  isValidUsername,
  normalizeUsername,
  usernameToAuthEmail,
  validateManagerTransfer,
  validatePasswordStrength,
} from '../utils/authHelpers';
import { createInitialDemoState, type DemoStoreState } from '../utils/demoSeed';

interface MessContextValue {
  mode: 'loading' | 'unauthenticated' | 'firebase' | 'demo';
  route: AppRoute;
  setRoute: (route: AppRoute) => void;
  currentUser: UserMember | null;
  currentContact: MemberPrivateContact | null;
  firebaseUser: FirebaseUser | null;
  isManager: boolean;
  authError: string | null;
  clearAuthError: () => void;
  actionFeedback: { type: 'success' | 'error'; message: string } | null;
  clearActionFeedback: () => void;
  loginWithCredentials: (username: string, password: string, intendedRole: UserRole) => Promise<boolean>;
  setupInitialManager: (input: {
    messName: string;
    name: string;
    username: string;
    password: string;
  }) => Promise<boolean>;
  enterDemoMode: (role: UserRole) => void;
  switchDemoRole: (role: UserRole) => void;
  logout: () => Promise<void>;

  settings: MessSettings;
  members: UserMember[];
  monthlyAccounts: MonthlyAccount[];
  selectedMonthKey: string;
  setSelectedMonthKey: (monthKey: string) => void;
  meals: MealRecord[];
  mealOffRanges: MealOffRange[];
  bazar: BazarRecord[];
  deposits: DepositRecord[];
  adjustments: AdjustmentRecord[];
  auditLogs: AuditLog[];
  feastDays: FeastDay[];
  notices: MessNotice[];
  currentLedger: MonthlyLedgerSummary;
  selectedMonthAccount: MonthlyAccount | null;
  unclosedPreviousMonthKey: string | null;

  updateMealCount: (memberId: string, date: string, dayMeal: number, nightMeal: number) => Promise<boolean>;
  addMealOffRange: (input: {
    memberId: string;
    startDate: string;
    endDate: string;
    dayOff: boolean;
    nightOff: boolean;
    note?: string;
  }) => Promise<boolean>;
  removeMealOffRange: (id: string) => Promise<boolean>;
  addBazar: (input: { memberIds: string[]; date: string; amountPaisa: number; description: string }) => Promise<boolean>;
  editBazar: (
    id: string,
    input: { memberIds: string[]; date: string; amountPaisa: number; description: string }
  ) => Promise<boolean>;
  removeBazar: (id: string) => Promise<boolean>;
  addDeposit: (input: { memberId: string; date: string; amountPaisa: number; note: string }) => Promise<boolean>;
  editDeposit: (
    id: string,
    input: { memberId: string; date: string; amountPaisa: number; note: string }
  ) => Promise<boolean>;
  removeDeposit: (id: string) => Promise<boolean>;
  addAdjustment: (input: { memberId: string; date: string; amountPaisa: number; reason: string }) => Promise<boolean>;
  removeAdjustment: (id: string) => Promise<boolean>;
  saveFeastDay: (input: { date: string; title: string; note: string }) => Promise<boolean>;
  removeFeastDay: (date: string) => Promise<boolean>;
  publishNotice: (input: {
    category: NoticeCategory;
    audienceType: NoticeAudienceType;
    targetMemberIds: string[];
    note: string;
  }) => Promise<boolean>;
  removeNotice: (id: string) => Promise<boolean>;
  closeMonthAccount: (monthKey: string) => Promise<boolean>;
  reopenMonthAccount: (monthKey: string, reason: string) => Promise<boolean>;
  saveMember: (input: {
    uid?: string;
    username?: string;
    password?: string;
    name: string;
    isActive: boolean;
    initialBalancePaisa: number;
    email?: string;
    phone?: string;
  }) => Promise<boolean>;
  transferManagerRole: (targetUid: string) => Promise<boolean>;
  changeOwnPassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
  updateOwnProfileName: (name: string) => Promise<boolean>;
  saveSettings: (input: Partial<MessSettings>, reason: string) => Promise<boolean>;
  loadMonthBundle: (monthKey: string) => Promise<{
    meals: MealRecord[];
    bazar: BazarRecord[];
    deposits: DepositRecord[];
    adjustments: AdjustmentRecord[];
  }>;
}

const DEFAULT_SETTINGS: MessSettings = {
  messName: 'সবুজবাগ ব্যাচেলর মেস',
  managerUid: '',
  managerEmail: '',
  activeMonthKey: getTodayDateStr().slice(0, 7),
  dayMealDeadlineHour: 10,
  nightMealDeadlineHour: 17,
  enforceMealDeadline: true,
  allowMemberPastDayEdit: false,
  updatedAt: new Date().toISOString(),
};

const MessContext = createContext<MessContextValue | null>(null);

function mapFirebaseAuthErrorBn(err: unknown): string {
  const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: unknown }).code) : '';
  const msg = err instanceof Error ? err.message : String(err);
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    msg.includes('invalid-credential') ||
    msg.includes('wrong-password') ||
    msg.includes('user-not-found')
  ) {
    return 'ইউজারনেম বা পাসওয়ার্ড সঠিক নয়।';
  }
  if (code === 'auth/email-already-in-use' || msg.includes('email-already-in-use')) {
    return 'এই ইউজারনেমটি ইতিমধ্যেই ব্যবহৃত হয়েছে। অন্য একটি ইউজারনেম দিন।';
  }
  if (code === 'auth/weak-password' || msg.includes('weak-password')) {
    return 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।';
  }
  if (code === 'auth/too-many-requests' || msg.includes('too-many-requests')) {
    return 'অতিরিক্ত ভুল চেষ্টার কারণে সাময়িকভাবে ব্লক করা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।';
  }
  if (code === 'auth/operation-not-allowed' || msg.includes('operation-not-allowed')) {
    return 'Firebase কনসোলে Email/Password সাইন-ইন পদ্ধতি এখনো চালু করা হয়নি।';
  }
  if (code === 'auth/requires-recent-login' || msg.includes('requires-recent-login')) {
    return 'নিরাপত্তার জন্য পুনরায় লগইন করে পাসওয়ার্ড পরিবর্তন করুন।';
  }
  return 'লগইন প্রক্রিয়ায় সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
}

export const MessProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<'loading' | 'unauthenticated' | 'firebase' | 'demo'>('loading');
  const [route, setRoute] = useState<AppRoute>('dashboard');
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<UserMember | null>(null);
  const [currentContact, setCurrentContact] = useState<MemberPrivateContact | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Prevents onAuthStateChanged from running verification mid-initial-setup batch
  const setupInProgressRef = useRef(false);

  // Live Firestore state
  const [liveSettings, setLiveSettings] = useState<MessSettings | null>(null);
  const [liveMembers, setLiveMembers] = useState<UserMember[]>([]);
  const [liveAccounts, setLiveAccounts] = useState<MonthlyAccount[]>([]);
  const [liveMeals, setLiveMeals] = useState<MealRecord[]>([]);
  const [liveMealOffRanges, setLiveMealOffRanges] = useState<MealOffRange[]>([]);
  const [liveBazar, setLiveBazar] = useState<BazarRecord[]>([]);
  const [liveDeposits, setLiveDeposits] = useState<DepositRecord[]>([]);
  const [liveAdjustments, setLiveAdjustments] = useState<AdjustmentRecord[]>([]);
  const [liveAuditLogs, setLiveAuditLogs] = useState<AuditLog[]>([]);
  const [liveFeastDays, setLiveFeastDays] = useState<FeastDay[]>([]);
  const [liveNotices, setLiveNotices] = useState<MessNotice[]>([]);

  // Demo sandbox state (only reachable via ?autostart=1 for automated UI testing)
  const [demoState, setDemoState] = useState<DemoStoreState>(() => createInitialDemoState());
  const [demoUid, setDemoUid] = useState<string>('demo_rahim');
  const [demoPasswords, setDemoPasswords] = useState<Record<string, string>>({
    demo_rahim: '123456',
    demo_karim: '123456',
    demo_hasan: '123456',
    demo_tarek: '123456',
  });

  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(() => getTodayDateStr().slice(0, 7));

  const showSuccess = useCallback((message: string) => {
    setActionFeedback({ type: 'success', message });
  }, []);

  const showError = useCallback((message: string) => {
    setActionFeedback({ type: 'error', message });
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);
  const clearActionFeedback = useCallback(() => setActionFeedback(null), []);

  const enterDemoMode = useCallback((role: UserRole) => {
    const fresh = createInitialDemoState();
    setDemoState(fresh);
    setDemoUid(role === 'manager' ? 'demo_rahim' : 'demo_karim');
    setSelectedMonthKey(fresh.settings.activeMonthKey);
    setMode('demo');
    setRoute('dashboard');
    setAuthError(null);
  }, []);

  const switchDemoRole = useCallback(
    (role: UserRole) => {
      const match = demoState.members.find((m) => m.role === role);
      setDemoUid(match?.uid ?? (role === 'manager' ? 'demo_rahim' : 'demo_karim'));
      setRoute('dashboard');
    },
    [demoState.members]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const roleParam = params.get('role') === 'member' ? 'member' : 'manager';
      enterDemoMode(roleParam);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (setupInProgressRef.current) return;

      setFirebaseUser(user);
      if (!user) {
        setCurrentUser(null);
        setCurrentContact(null);
        setMode((prev) => (prev === 'demo' ? 'demo' : 'unauthenticated'));
        return;
      }

      try {
        const [settingsDoc, userDoc] = await Promise.all([fetchSettingsDoc(), fetchUserDoc(user.uid)]);
        const intendedRole = (sessionStorage.getItem('mess_intended_role') as UserRole | null) ?? null;

        if (!settingsDoc || !userDoc) {
          await signOut(auth);
          sessionStorage.removeItem('mess_intended_role');
          setAuthError('আপনার অ্যাকাউন্টটি নিবন্ধিত নয়। প্রথমবার হলে "প্রথমবার ম্যানেজার সেটআপ" ব্যবহার করুন অথবা ম্যানেজারের কাছ থেকে ইউজারনেম ও পাসওয়ার্ড নিন।');
          setMode('unauthenticated');
          return;
        }

        if (!userDoc.isActive) {
          await signOut(auth);
          sessionStorage.removeItem('mess_intended_role');
          setAuthError('আপনার অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে। অনুগ্রহ করে ম্যানেজারের সাথে যোগাযোগ করুন।');
          setMode('unauthenticated');
          return;
        }

        const isVerifiedManager =
          settingsDoc.managerUid === user.uid && userDoc.role === 'manager';

        if (intendedRole === 'manager' && !isVerifiedManager) {
          await signOut(auth);
          sessionStorage.removeItem('mess_intended_role');
          setAuthError('আপনি এই মেসের মিল ম্যানেজার নন। অনুগ্রহ করে সদস্য লগইন সেকশন ব্যবহার করুন।');
          setMode('unauthenticated');
          return;
        }

        if (intendedRole === 'member' && isVerifiedManager) {
          await signOut(auth);
          sessionStorage.removeItem('mess_intended_role');
          setAuthError('আপনি মেসের মিল ম্যানেজার। অনুগ্রহ করে ম্যানেজার লগইন সেকশন ব্যবহার করুন।');
          setMode('unauthenticated');
          return;
        }

        const contact = await fetchPrivateContact(user.uid).catch(() => null);
        setCurrentUser(userDoc);
        setCurrentContact(contact);
        setMode('firebase');
        sessionStorage.removeItem('mess_intended_role');
      } catch (err) {
        console.error(err);
        await signOut(auth).catch(() => {});
        sessionStorage.removeItem('mess_intended_role');
        setAuthError('লগইন যাচাই করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
        setMode('unauthenticated');
      }
    });

    return () => unsub();
  }, [enterDemoMode]);

  useEffect(() => {
    if (mode !== 'firebase' || !firebaseUser) return;

    const unsubSettings = subscribeSettings((s) => {
      setLiveSettings(s);
      if (s?.activeMonthKey) {
        setSelectedMonthKey((prev) => prev || s.activeMonthKey);
      }
    });
    const unsubMembers = subscribeMembers((list) => {
      setLiveMembers(list);
      const me = list.find((m) => m.uid === firebaseUser.uid);
      if (me) {
        setCurrentUser(me);
      }
    });
    const unsubAccounts = subscribeMonthlyAccounts(setLiveAccounts);
    const unsubLogs = subscribeAuditLogs(setLiveAuditLogs);
    const unsubFeasts = subscribeFeastDays(setLiveFeastDays);
    const unsubNotices = subscribeNotices(setLiveNotices);
    const unsubOffRanges = subscribeMealOffRanges(setLiveMealOffRanges);

    return () => {
      unsubSettings();
      unsubMembers();
      unsubAccounts();
      unsubLogs();
      unsubFeasts();
      unsubNotices();
      unsubOffRanges();
    };
  }, [mode, firebaseUser]);

  useEffect(() => {
    if (mode !== 'firebase' || !firebaseUser || !selectedMonthKey) return;
    const unsubs = subscribeMonthData(selectedMonthKey, {
      onMeals: setLiveMeals,
      onBazar: setLiveBazar,
      onDeposits: setLiveDeposits,
      onAdjustments: setLiveAdjustments,
    });
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [mode, firebaseUser, selectedMonthKey]);

  const loginWithCredentials = useCallback(
    async (username: string, password: string, intendedRole: UserRole): Promise<boolean> => {
      setAuthError(null);
      const norm = normalizeUsername(username);
      if (!isValidUsername(norm)) {
        setAuthError('সঠিক ইউজারনেম দিন (কমপক্ষে ৩ অক্ষর, শুধু ইংরেজি ছোট হাতের অক্ষর, সংখ্যা বা _ . -)।');
        return false;
      }
      if (!password) {
        setAuthError('অনুগ্রহ করে পাসওয়ার্ড দিন।');
        return false;
      }
      const email = usernameToAuthEmail(norm);
      sessionStorage.setItem('mess_intended_role', intendedRole);
      try {
        await signInWithEmailAndPassword(auth, email, password);
        return true;
      } catch (err) {
        sessionStorage.removeItem('mess_intended_role');
        setAuthError(mapFirebaseAuthErrorBn(err));
        return false;
      }
    },
    []
  );

  const setupInitialManager = useCallback(
    async (input: { messName: string; name: string; username: string; password: string }): Promise<boolean> => {
      setAuthError(null);
      const norm = normalizeUsername(input.username);
      if (!input.name.trim()) {
        setAuthError('ম্যানেজারের নাম লিখুন।');
        return false;
      }
      if (!isValidUsername(norm)) {
        setAuthError('ইউজারনেম কমপক্ষে ৩ অক্ষরের হতে হবে (শুধু ইংরেজি অক্ষর, সংখ্যা, _, ., -)।');
        return false;
      }
      const pwCheck = validatePasswordStrength(input.password);
      if (!pwCheck.valid) {
        setAuthError(pwCheck.reason ?? 'সঠিক পাসওয়ার্ড দিন।');
        return false;
      }

      const email = usernameToAuthEmail(norm);
      const activeMonthKey = getTodayDateStr().slice(0, 7);
      setupInProgressRef.current = true;
      let newlyCreatedUser: FirebaseUser | null = null;
      let activeCredUser: FirebaseUser | null = null;

      try {
        try {
          const cred = await createUserWithEmailAndPassword(auth, email, input.password);
          newlyCreatedUser = cred.user;
          activeCredUser = cred.user;
        } catch (createErr) {
          const code =
            typeof createErr === 'object' && createErr !== null && 'code' in createErr
              ? String((createErr as { code: unknown }).code)
              : '';
          if (code === 'auth/email-already-in-use') {
            try {
              const signInCred = await signInWithEmailAndPassword(auth, email, input.password);
              const existingProfile = await fetchUserDoc(signInCred.user.uid).catch(() => null);
              if (existingProfile) {
                await signOut(auth).catch(() => {});
                setAuthError('এই ইউজারনেমটি ইতিমধ্যেই নিবন্ধিত আছে। অনুগ্রহ করে লগইন করুন।');
                setMode('unauthenticated');
                return false;
              }
              activeCredUser = signInCred.user;
            } catch {
              setAuthError('এই ইউজারনেমটি ইতিমধ্যেই ব্যবহৃত হয়েছে। অন্য একটি ইউজারনেম দিন।');
              setMode('unauthenticated');
              return false;
            }
          } else {
            throw createErr;
          }
        }

        if (!activeCredUser) {
          setMode('unauthenticated');
          return false;
        }

        const existingSettings = await fetchSettingsDoc().catch(() => null);
        if (existingSettings && existingSettings.managerEmail.endsWith('@messmanager.local')) {
          if (newlyCreatedUser) {
            await newlyCreatedUser.delete().catch(() => signOut(auth).catch(() => {}));
          } else {
            await signOut(auth).catch(() => {});
          }
          setAuthError('এই মেসের ম্যানেজার ইতিমধ্যেই নির্ধারিত আছে। নতুন করে প্রথম ম্যানেজার সেটআপ করা যাবে না।');
          setMode('unauthenticated');
          return false;
        }

        await initializeFirstManagerBatch({
          uid: activeCredUser.uid,
          username: norm,
          name: input.name.trim(),
          email,
          messName: input.messName.trim() || 'সবুজবাগ ব্যাচেলর মেস',
          activeMonthKey,
        });

        const [userDoc, contact] = await Promise.all([
          fetchUserDoc(activeCredUser.uid),
          fetchPrivateContact(activeCredUser.uid).catch(() => null),
        ]);
        setFirebaseUser(activeCredUser);
        setCurrentUser(userDoc);
        setCurrentContact(contact);
        setSelectedMonthKey(activeMonthKey);
        setMode('firebase');
        setRoute('dashboard');
        showSuccess('ম্যানেজার অ্যাকাউন্ট সফলভাবে সেটআপ হয়েছে। এখন সদস্য তৈরি করুন।');
        return true;
      } catch (err) {
        if (newlyCreatedUser) {
          await newlyCreatedUser.delete().catch(() => signOut(auth).catch(() => {}));
        } else {
          await signOut(auth).catch(() => {});
        }
        const rawMsg = err instanceof Error ? err.message : String(err);
        if (rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('Missing or insufficient permissions')) {
          setAuthError('এই মেসের ম্যানেজার ইতিমধ্যেই নির্ধারিত আছে। নতুন করে প্রথম ম্যানেজার সেটআপ করা যাবে না।');
        } else {
          setAuthError(mapFirebaseAuthErrorBn(err));
        }
        setMode('unauthenticated');
        return false;
      } finally {
        setupInProgressRef.current = false;
      }
    },
    [showSuccess]
  );

  const logout = useCallback(async () => {
    if (mode === 'demo') {
      setMode('unauthenticated');
      setCurrentUser(null);
      setRoute('dashboard');
      return;
    }
    await signOut(auth);
    setCurrentUser(null);
    setCurrentContact(null);
    setMode('unauthenticated');
    setRoute('dashboard');
  }, [mode]);

  const settings = mode === 'demo' ? demoState.settings : (liveSettings ?? DEFAULT_SETTINGS);
  const members = mode === 'demo' ? demoState.members : liveMembers;
  const monthlyAccounts = mode === 'demo' ? demoState.monthlyAccounts : liveAccounts;
  const meals = useMemo(
    () => (mode === 'demo' ? demoState.meals.filter((m) => m.monthKey === selectedMonthKey) : liveMeals),
    [mode, demoState.meals, liveMeals, selectedMonthKey]
  );
  const mealOffRanges = useMemo(
    () =>
      (mode === 'demo' ? demoState.mealOffRanges : liveMealOffRanges)
        .slice()
        .sort((a, b) => b.startDate.localeCompare(a.startDate) || b.updatedAt.localeCompare(a.updatedAt)),
    [mode, demoState.mealOffRanges, liveMealOffRanges]
  );
  const bazar = useMemo(
    () =>
      mode === 'demo'
        ? demoState.bazar
            .filter((b) => b.monthKey === selectedMonthKey)
            .sort((a, b) => b.date.localeCompare(a.date))
        : liveBazar,
    [mode, demoState.bazar, liveBazar, selectedMonthKey]
  );
  const deposits = useMemo(
    () =>
      mode === 'demo'
        ? demoState.deposits
            .filter((d) => d.monthKey === selectedMonthKey)
            .sort((a, b) => b.date.localeCompare(a.date))
        : liveDeposits,
    [mode, demoState.deposits, liveDeposits, selectedMonthKey]
  );
  const adjustments = useMemo(
    () =>
      mode === 'demo'
        ? demoState.adjustments.filter((a) => a.monthKey === selectedMonthKey)
        : liveAdjustments,
    [mode, demoState.adjustments, liveAdjustments, selectedMonthKey]
  );
  const auditLogs = mode === 'demo' ? demoState.auditLogs : liveAuditLogs;
  const feastDays = useMemo(
    () =>
      (mode === 'demo' ? demoState.feastDays : liveFeastDays)
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date)),
    [mode, demoState.feastDays, liveFeastDays]
  );
  const notices = useMemo(
    () =>
      (mode === 'demo' ? demoState.notices : liveNotices)
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [mode, demoState.notices, liveNotices]
  );

  const activeUser = useMemo(() => {
    if (mode === 'demo') {
      return demoState.members.find((m) => m.uid === demoUid) ?? demoState.members[0];
    }
    return currentUser;
  }, [mode, demoState.members, demoUid, currentUser]);

  const activeContact = useMemo(() => {
    if (mode === 'demo' && activeUser) {
      return {
        email: `${activeUser.username}@messmanager.local`,
        phone: activeUser.role === 'manager' ? '০১৭১১-০০০০০১' : '০১৮১২-০০০০০২',
        updatedAt: activeUser.updatedAt,
      };
    }
    return currentContact;
  }, [mode, activeUser, currentContact]);

  const isManager = activeUser?.role === 'manager';

  const selectedMonthAccount = useMemo(
    () => monthlyAccounts.find((a) => a.monthKey === selectedMonthKey) ?? null,
    [monthlyAccounts, selectedMonthKey]
  );

  const previousMonthAccount = useMemo(
    () => resolvePreviousMonthAccount(monthlyAccounts, selectedMonthKey),
    [monthlyAccounts, selectedMonthKey]
  );

  const unclosedPreviousMonthKey = useMemo(() => {
    const prevKey = getPrevMonthKey(selectedMonthKey);
    const prevAcct = monthlyAccounts.find((a) => a.monthKey === prevKey);
    return prevAcct && prevAcct.status === 'open' ? prevKey : null;
  }, [monthlyAccounts, selectedMonthKey]);

  const currentLedger = useMemo(
    () =>
      calculateMonthlyLedger({
        monthKey: selectedMonthKey,
        members,
        meals,
        bazar,
        deposits,
        adjustments,
        monthlyAccount: selectedMonthAccount,
        previousMonthAccount,
        mealOffRanges,
        defaultOnUpToDate: getTodayDateStr(),
      }),
    [selectedMonthKey, members, meals, bazar, deposits, adjustments, selectedMonthAccount, previousMonthAccount, mealOffRanges]
  );

  const nextMonotonicIso = (existingTimestamps: string[]): string => {
    const nowMs = Date.now();
    const maxExistingMs = existingTimestamps.reduce((acc, ts) => {
      const parsed = Date.parse(ts);
      return Number.isFinite(parsed) && parsed > acc ? parsed : acc;
    }, 0);
    return new Date(Math.max(nowMs, maxExistingMs + 1)).toISOString();
  };

  const updateMealCount = useCallback(
    async (memberId: string, date: string, dayMeal: number, nightMeal: number): Promise<boolean> => {
      if (!activeUser) return false;
      const targetMonthKey = date.slice(0, 7);
      const targetAcct = monthlyAccounts.find((a) => a.monthKey === targetMonthKey);
      const monthStatus = targetAcct?.status ?? 'open';

      const allMeals = mode === 'demo' ? demoState.meals : liveMeals;
      const prevRec = allMeals.find((m) => m.date === date && m.memberId === memberId);
      const targetMember = members.find((m) => m.uid === memberId);
      const prevResolved = targetMember
        ? resolveMemberMealForDate({
            member: targetMember,
            date,
            meals: allMeals,
            mealOffRanges,
            defaultOnEnabled: monthStatus !== 'closed',
            allowFutureDefault: true,
          })
        : { dayMeal: prevRec?.dayMeal ?? 1, nightMeal: prevRec?.nightMeal ?? 1 };

      const slotChanged: 'day' | 'night' =
        prevResolved.dayMeal === dayMeal && prevResolved.nightMeal !== nightMeal ? 'night' : 'day';

      const check = canEditMealSlot({
        role: activeUser.role,
        targetMemberId: memberId,
        currentUid: activeUser.uid,
        targetDate: date,
        slot: slotChanged,
        monthStatus,
        settings,
      });

      if (!check.allowed) {
        showError(check.reason ?? 'মিল পরিবর্তনের অনুমতি নেই।');
        return false;
      }

      const safeDay = Math.min(20, Math.max(0, Math.round(dayMeal)));
      const safeNight = Math.min(20, Math.max(0, Math.round(nightMeal)));

      if (mode === 'demo') {
        const id = `${date}_${memberId}`;
        const rangeTimestamps = mealOffRanges.map((r) => r.updatedAt || r.createdAt);
        const nowIso = nextMonotonicIso(prevRec ? [prevRec.updatedAt, ...rangeTimestamps] : rangeTimestamps);
        setDemoState((prev) => {
          const exists = prev.meals.some((m) => m.id === id);
          const nextMeals = exists
            ? prev.meals.map((m) =>
                m.id === id
                  ? { ...m, dayMeal: safeDay, nightMeal: safeNight, updatedBy: activeUser.uid, updatedAt: nowIso }
                  : m
              )
            : [
                ...prev.meals,
                {
                  id,
                  messId: 'main' as const,
                  memberId,
                  date,
                  monthKey: targetMonthKey,
                  dayMeal: safeDay,
                  nightMeal: safeNight,
                  updatedBy: activeUser.uid,
                  createdAt: nowIso,
                  updatedAt: nowIso,
                },
              ];
          return { ...prev, meals: nextMeals };
        });
        showSuccess('মিলের হিসাব আপডেট হয়েছে।');
        return true;
      }

      await saveMealDoc({
        memberId,
        date,
        dayMeal: safeDay,
        nightMeal: safeNight,
        updatedBy: activeUser.uid,
        exists: Boolean(prevRec),
      });
      showSuccess('মিলের হিসাব সংরক্ষণ করা হয়েছে।');
      return true;
    },
    [activeUser, monthlyAccounts, mode, demoState.meals, liveMeals, members, mealOffRanges, settings, showError, showSuccess]
  );

  const addMealOffRange = useCallback(
    async (input: {
      memberId: string;
      startDate: string;
      endDate: string;
      dayOff: boolean;
      nightOff: boolean;
      note?: string;
    }): Promise<boolean> => {
      if (!activeUser) return false;
      const startDate = input.startDate.trim().slice(0, 10);
      const endDate = input.endDate.trim().slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
        showError('সঠিক শুরুর ও শেষের তারিখ নির্বাচন করুন।');
        return false;
      }
      if (startDate > endDate) {
        showError('শুরুর তারিখ শেষের তারিখের পর হতে পারবে না।');
        return false;
      }
      if (!input.dayOff && !input.nightOff) {
        showError('কমপক্ষে দুপুর অথবা রাত নির্বাচন করুন।');
        return false;
      }
      if (!isManager && input.memberId !== activeUser.uid) {
        showError('আপনি শুধুমাত্র নিজের মিল বন্ধের সময়সূচী সেট করতে পারবেন।');
        return false;
      }
      const member = members.find((m) => m.uid === input.memberId);
      if (!member) {
        showError('সদস্য খুঁজে পাওয়া যায়নি।');
        return false;
      }

      const touchedMonths = getMonthsInDateRange(startDate, endDate);
      const closedMonth = touchedMonths.find(
        (mk) => monthlyAccounts.find((a) => a.monthKey === mk)?.status === 'closed'
      );
      if (closedMonth) {
        showError(`${formatMonthYearBn(closedMonth)} ক্লোজড থাকায় ওই তারিখে মিল বন্ধ সেট করা যাবে না।`);
        return false;
      }

      const todayStr = getTodayDateStr();
      const tomorrowStr = getTomorrowDateStr();

      if (!isManager) {
        if (startDate < todayStr && !settings.allowMemberPastDayEdit) {
          showError('অতীতের তারিখের জন্য মিল বন্ধ রাখা যাবে না। আজ বা পরবর্তী তারিখ দিন।');
          return false;
        }
        if (startDate === todayStr && settings.enforceMealDeadline) {
          const dayBlocked =
            input.dayOff &&
            !canEditMealSlot({
              role: 'member',
              targetMemberId: member.uid,
              currentUid: activeUser.uid,
              targetDate: todayStr,
              slot: 'day',
              monthStatus: 'open',
              settings,
            }).allowed;
          const nightBlocked =
            input.nightOff &&
            !canEditMealSlot({
              role: 'member',
              targetMemberId: member.uid,
              currentUid: activeUser.uid,
              targetDate: todayStr,
              slot: 'night',
              monthStatus: 'open',
              settings,
            }).allowed;

          if (dayBlocked && !nightBlocked && !input.nightOff) {
            showError(
              `আজকের দুপুরের মিলের সময়সীমা (${formatDeadlineHourBn(settings.dayMealDeadlineHour)}) পার হয়ে গেছে। আগামীকাল (${formatShortDateBn(tomorrowStr)}) থেকে শুরু করুন।`
            );
            return false;
          }
          if (dayBlocked) {
            showError(
              `আজকের দুপুরের মিলের সময়সীমা (${formatDeadlineHourBn(settings.dayMealDeadlineHour)}) পার হয়ে গেছে। আগামীকাল (${formatShortDateBn(tomorrowStr)}) থেকে তারিখ দিন অথবা শুধু রাত নির্বাচন করুন।`
            );
            return false;
          }
          if (nightBlocked) {
            showError(
              `আজকের রাতের মিলের সময়সীমা (${formatDeadlineHourBn(settings.nightMealDeadlineHour)}) পার হয়ে গেছে। আগামীকাল (${formatShortDateBn(tomorrowStr)}) থেকে তারিখ দিন।`
            );
            return false;
          }
        }
      }

      const id = `off_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const cleanNote = (input.note ?? '').trim().slice(0, 200);

      if (mode === 'demo') {
        const allMealTs = demoState.meals.map((m) => m.updatedAt || m.createdAt);
        const nowIso = nextMonotonicIso(allMealTs);
        const newRange: MealOffRange = {
          id,
          messId: 'main',
          memberId: member.uid,
          memberName: member.name,
          startDate,
          endDate,
          dayOff: Boolean(input.dayOff),
          nightOff: Boolean(input.nightOff),
          note: cleanNote,
          createdBy: activeUser.uid,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        setDemoState((prev) => ({
          ...prev,
          mealOffRanges: [newRange, ...prev.mealOffRanges],
        }));
        showSuccess(`${formatShortDateBn(startDate)} থেকে ${formatShortDateBn(endDate)} পর্যন্ত মিল বন্ধ নির্ধারিত হয়েছে।`);
        return true;
      }

      await createMealOffRangeDoc({
        id,
        memberId: member.uid,
        memberName: member.name,
        startDate,
        endDate,
        dayOff: Boolean(input.dayOff),
        nightOff: Boolean(input.nightOff),
        note: cleanNote,
        createdBy: activeUser.uid,
      });
      showSuccess(`${formatShortDateBn(startDate)} থেকে ${formatShortDateBn(endDate)} পর্যন্ত মিল বন্ধ নির্ধারিত হয়েছে।`);
      return true;
    },
    [activeUser, isManager, members, monthlyAccounts, settings, mode, demoState.meals, showError, showSuccess]
  );

  const removeMealOffRange = useCallback(
    async (id: string): Promise<boolean> => {
      if (!activeUser) return false;
      const range = mealOffRanges.find((r) => r.id === id);
      if (!range) return false;

      if (!isManager && range.memberId !== activeUser.uid) {
        showError('আপনি শুধুমাত্র নিজের মিল বন্ধের সময়সূচী বাতিল করতে পারবেন।');
        return false;
      }

      const endAcct = monthlyAccounts.find((a) => a.monthKey === range.endDate.slice(0, 7));
      if (endAcct?.status === 'closed') {
        showError('ক্লোজড মাসের মিল বন্ধের সময়সূচী পরিবর্তন করা যাবে না।');
        return false;
      }

      const todayStr = getTodayDateStr();
      const yesterdayStr = getYesterdayDateStr(todayStr);

      if (!isManager && !settings.allowMemberPastDayEdit) {
        if (range.endDate < todayStr) {
          showError('অতীতের তারিখের বন্ধ সময়সূচী বাতিল করা যাবে না।');
          return false;
        }

        const todayInRange = range.startDate <= todayStr && todayStr <= range.endDate;
        const dayAllowedToday =
          !range.dayOff ||
          canEditMealSlot({
            role: 'member',
            targetMemberId: range.memberId,
            currentUid: activeUser.uid,
            targetDate: todayStr,
            slot: 'day',
            monthStatus: 'open',
            settings,
          }).allowed;
        const nightAllowedToday =
          !range.nightOff ||
          canEditMealSlot({
            role: 'member',
            targetMemberId: range.memberId,
            currentUid: activeUser.uid,
            targetDate: todayStr,
            slot: 'night',
            monthStatus: 'open',
            settings,
          }).allowed;

        if (todayInRange && !dayAllowedToday && !nightAllowedToday) {
          if (range.endDate === todayStr) {
            showError('আজকের উভয় মিলের সময়সীমা পার হয়ে গেছে।');
            return false;
          }
          // Keep today and earlier dates locked OFF; free tomorrow onward
          if (mode === 'demo') {
            const nowIso = nextMonotonicIso([range.updatedAt]);
            setDemoState((prev) => ({
              ...prev,
              mealOffRanges: prev.mealOffRanges.map((r) =>
                r.id === id ? { ...r, endDate: todayStr, updatedAt: nowIso } : r
              ),
            }));
          } else {
            await updateMealOffRangeDoc(id, {
              startDate: range.startDate,
              endDate: todayStr,
              dayOff: range.dayOff,
              nightOff: range.nightOff,
              note: range.note,
            });
          }
          showSuccess('আগামীকাল থেকে মিল পুনরায় চালু করা হয়েছে।');
          return true;
        }

        if (todayInRange && !dayAllowedToday && nightAllowedToday && range.dayOff) {
          // Today's lunch deadline passed, night still open: preserve today's lunch=0 explicitly while freeing tonight & future
          const existingToday = (mode === 'demo' ? demoState.meals : liveMeals).find(
            (m) => m.date === todayStr && m.memberId === range.memberId
          );
          const todayNightVal = range.nightOff ? 1 : existingToday?.nightMeal ?? 1;
          if (mode === 'demo') {
            const nowIso = nextMonotonicIso([range.updatedAt]);
            setDemoState((prev) => {
              const mealId = `${todayStr}_${range.memberId}`;
              const hasMeal = prev.meals.some((m) => m.id === mealId);
              const nextMeals = hasMeal
                ? prev.meals.map((m) =>
                    m.id === mealId
                      ? { ...m, dayMeal: 0, nightMeal: todayNightVal, updatedBy: activeUser.uid, updatedAt: nowIso }
                      : m
                  )
                : [
                    ...prev.meals,
                    {
                      id: mealId,
                      messId: 'main' as const,
                      memberId: range.memberId,
                      date: todayStr,
                      monthKey: todayStr.slice(0, 7),
                      dayMeal: 0,
                      nightMeal: todayNightVal,
                      updatedBy: activeUser.uid,
                      createdAt: nowIso,
                      updatedAt: nowIso,
                    },
                  ];
              const nextRanges =
                range.startDate < todayStr
                  ? prev.mealOffRanges.map((r) =>
                      r.id === id ? { ...r, endDate: yesterdayStr, updatedAt: nowIso } : r
                    )
                  : prev.mealOffRanges.filter((r) => r.id !== id);
              return { ...prev, meals: nextMeals, mealOffRanges: nextRanges };
            });
          } else {
            await saveMealDoc({
              memberId: range.memberId,
              date: todayStr,
              dayMeal: 0,
              nightMeal: todayNightVal,
              updatedBy: activeUser.uid,
              exists: Boolean(existingToday),
            });
            if (range.startDate < todayStr) {
              await updateMealOffRangeDoc(id, {
                startDate: range.startDate,
                endDate: yesterdayStr,
                dayOff: range.dayOff,
                nightOff: range.nightOff,
                note: range.note,
              });
            } else {
              await deleteMealOffRangeDoc(id);
            }
          }
          showSuccess('আজ রাত থেকে মিল পুনরায় চালু করা হয়েছে (দুপুরের সময়সীমা শেষ হওয়ায় আজ দুপুর বন্ধ রয়েছে)।');
          return true;
        }

        if (range.startDate < todayStr && range.endDate >= todayStr) {
          // Past portion stays OFF; trim endDate to yesterday
          if (mode === 'demo') {
            const nowIso = nextMonotonicIso([range.updatedAt]);
            setDemoState((prev) => ({
              ...prev,
              mealOffRanges: prev.mealOffRanges.map((r) =>
                r.id === id ? { ...r, endDate: yesterdayStr, updatedAt: nowIso } : r
              ),
            }));
          } else {
            await updateMealOffRangeDoc(id, {
              startDate: range.startDate,
              endDate: yesterdayStr,
              dayOff: range.dayOff,
              nightOff: range.nightOff,
              note: range.note,
            });
          }
          showSuccess('আজ থেকে মিল পুনরায় চালু করা হয়েছে।');
          return true;
        }
      }

      if (mode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          mealOffRanges: prev.mealOffRanges.filter((r) => r.id !== id),
        }));
        showSuccess('মিল বন্ধের সময়সূচী বাতিল করা হয়েছে।');
        return true;
      }

      await deleteMealOffRangeDoc(id);
      showSuccess('মিল বন্ধের সময়সূচী বাতিল করা হয়েছে।');
      return true;
    },
    [
      activeUser,
      mealOffRanges,
      isManager,
      monthlyAccounts,
      settings,
      mode,
      demoState.meals,
      liveMeals,
      showError,
      showSuccess,
    ]
  );

  const addBazar = useCallback(
    async (input: { memberIds: string[]; date: string; amountPaisa: number; description: string }): Promise<boolean> => {
      if (!activeUser) return false;
      const monthKey = input.date.slice(0, 7);
      const acct = monthlyAccounts.find((a) => a.monthKey === monthKey);
      if (acct?.status === 'closed') {
        showError('ক্লোজড মাসে নতুন বাজার যোগ করা যাবে না।');
        return false;
      }
      const uniqueIds = Array.from(new Set(input.memberIds.filter(Boolean))).slice(0, 10);
      const selectedMembers = uniqueIds
        .map((uid) => members.find((m) => m.uid === uid))
        .filter((m): m is UserMember => Boolean(m));

      if (selectedMembers.length === 0) {
        showError('কমপক্ষে একজন বাজারকারী সদস্য নির্বাচন করুন।');
        return false;
      }
      if (!isManager && !selectedMembers.some((m) => m.uid === activeUser.uid)) {
        showError('আপনি বাজারে না থাকলে অন্য সদস্যের নামে বাজার এন্ট্রি দিতে পারবেন না।');
        return false;
      }

      const primary = selectedMembers[0];
      const memberIds = selectedMembers.map((m) => m.uid);
      const memberNames = selectedMembers.map((m) => m.name);
      const combinedName = memberNames.join(', ');
      const id = `baz_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const nowIso = new Date().toISOString();

      if (mode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          bazar: [
            {
              id,
              messId: 'main',
              memberId: primary.uid,
              memberName: combinedName,
              memberIds,
              memberNames,
              date: input.date,
              monthKey,
              amountPaisa: input.amountPaisa,
              description: input.description.trim(),
              createdBy: activeUser.uid,
              createdAt: nowIso,
              updatedAt: nowIso,
            },
            ...prev.bazar,
          ],
        }));
        showSuccess('বাজার খরচ সফলভাবে যোগ হয়েছে।');
        return true;
      }

      await createBazarDoc({
        id,
        memberId: primary.uid,
        memberName: combinedName,
        memberIds,
        memberNames,
        date: input.date,
        amountPaisa: input.amountPaisa,
        description: input.description,
        createdBy: activeUser.uid,
      });
      showSuccess('বাজার খরচ সফলভাবে যোগ হয়েছে।');
      return true;
    },
    [activeUser, monthlyAccounts, isManager, members, mode, showError, showSuccess]
  );

  const editBazar = useCallback(
    async (
      id: string,
      input: { memberIds: string[]; date: string; amountPaisa: number; description: string }
    ): Promise<boolean> => {
      if (!activeUser || !isManager) {
        showError('শুধুমাত্র ম্যানেজার বাজার এন্ট্রি সম্পাদনা করতে পারবেন।');
        return false;
      }
      const uniqueIds = Array.from(new Set(input.memberIds.filter(Boolean))).slice(0, 10);
      const selectedMembers = uniqueIds
        .map((uid) => members.find((m) => m.uid === uid))
        .filter((m): m is UserMember => Boolean(m));

      if (selectedMembers.length === 0) {
        showError('কমপক্ষে একজন বাজারকারী সদস্য নির্বাচন করুন।');
        return false;
      }
      const monthKey = input.date.slice(0, 7);
      const acct = monthlyAccounts.find((a) => a.monthKey === monthKey);
      if (acct?.status === 'closed') {
        showError('ক্লোজড মাসের বাজার পরিবর্তন করা যাবে না।');
        return false;
      }

      const primary = selectedMembers[0];
      const memberIds = selectedMembers.map((m) => m.uid);
      const memberNames = selectedMembers.map((m) => m.name);
      const combinedName = memberNames.join(', ');

      if (mode === 'demo') {
        const nowIso = new Date().toISOString();
        setDemoState((prev) => ({
          ...prev,
          bazar: prev.bazar.map((b) =>
            b.id === id
              ? {
                  ...b,
                  memberId: primary.uid,
                  memberName: combinedName,
                  memberIds,
                  memberNames,
                  date: input.date,
                  monthKey,
                  amountPaisa: input.amountPaisa,
                  description: input.description.trim(),
                  updatedAt: nowIso,
                }
              : b
          ),
        }));
        showSuccess('বাজার এন্ট্রি আপডেট হয়েছে।');
        return true;
      }

      await updateBazarDoc(id, {
        memberId: primary.uid,
        memberName: combinedName,
        memberIds,
        memberNames,
        date: input.date,
        amountPaisa: input.amountPaisa,
        description: input.description,
      });
      showSuccess('বাজার এন্ট্রি আপডেট হয়েছে।');
      return true;
    },
    [activeUser, isManager, members, monthlyAccounts, mode, showError, showSuccess]
  );

  const removeBazar = useCallback(
    async (id: string): Promise<boolean> => {
      if (!activeUser || !isManager) {
        showError('শুধুমাত্র ম্যানেজার বাজার এন্ট্রি মুছতে পারবেন।');
        return false;
      }
      if (mode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          bazar: prev.bazar.filter((b) => b.id !== id),
        }));
        showSuccess('বাজার এন্ট্রি মুছে ফেলা হয়েছে।');
        return true;
      }
      await deleteBazarDoc(id);
      showSuccess('বাজার এন্ট্রি মুছে ফেলা হয়েছে।');
      return true;
    },
    [activeUser, isManager, mode, showError, showSuccess]
  );

  const addDeposit = useCallback(
    async (input: { memberId: string; date: string; amountPaisa: number; note: string }): Promise<boolean> => {
      if (!activeUser) return false;
      const monthKey = input.date.slice(0, 7);
      const acct = monthlyAccounts.find((a) => a.monthKey === monthKey);
      if (acct?.status === 'closed') {
        showError('ক্লোজড মাসে নতুন জমা যোগ করা যাবে না।');
        return false;
      }
      if (!isManager && input.memberId !== activeUser.uid) {
        showError('আপনি শুধুমাত্র নিজের জমা এন্ট্রি দিতে পারবেন।');
        return false;
      }
      const member = members.find((m) => m.uid === input.memberId);
      if (!member) return false;
      const id = `dep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const nowIso = new Date().toISOString();

      if (mode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          deposits: [
            {
              id,
              messId: 'main',
              memberId: member.uid,
              memberName: member.name,
              date: input.date,
              monthKey,
              amountPaisa: input.amountPaisa,
              note: input.note.trim(),
              createdBy: activeUser.uid,
              createdAt: nowIso,
              updatedAt: nowIso,
            },
            ...prev.deposits,
          ],
        }));
        showSuccess('টাকা জমা সফলভাবে রেকর্ড হয়েছে।');
        return true;
      }

      await createDepositDoc({
        id,
        memberId: member.uid,
        memberName: member.name,
        date: input.date,
        amountPaisa: input.amountPaisa,
        note: input.note,
        createdBy: activeUser.uid,
      });
      showSuccess('টাকা জমা সফলভাবে রেকর্ড হয়েছে।');
      return true;
    },
    [activeUser, monthlyAccounts, isManager, members, mode, showError, showSuccess]
  );

  const editDeposit = useCallback(
    async (
      id: string,
      input: { memberId: string; date: string; amountPaisa: number; note: string }
    ): Promise<boolean> => {
      if (!activeUser || !isManager) {
        showError('শুধুমাত্র ম্যানেজার জমার হিসাব সংশোধন করতে পারবেন।');
        return false;
      }
      const member = members.find((m) => m.uid === input.memberId);
      if (!member) return false;
      const monthKey = input.date.slice(0, 7);

      if (mode === 'demo') {
        const nowIso = new Date().toISOString();
        setDemoState((prev) => ({
          ...prev,
          deposits: prev.deposits.map((d) =>
            d.id === id
              ? {
                  ...d,
                  memberId: member.uid,
                  memberName: member.name,
                  date: input.date,
                  monthKey,
                  amountPaisa: input.amountPaisa,
                  note: input.note.trim(),
                  updatedAt: nowIso,
                }
              : d
          ),
        }));
        showSuccess('জমার তথ্য সংশোধন করা হয়েছে।');
        return true;
      }

      await updateDepositDoc(id, {
        memberId: member.uid,
        memberName: member.name,
        date: input.date,
        amountPaisa: input.amountPaisa,
        note: input.note,
      });
      showSuccess('জমার তথ্য সংশোধন করা হয়েছে।');
      return true;
    },
    [activeUser, isManager, members, mode, showError, showSuccess]
  );

  const removeDeposit = useCallback(
    async (id: string): Promise<boolean> => {
      if (!activeUser || !isManager) {
        showError('শুধুমাত্র ম্যানেজার জমার এন্ট্রি মুছতে পারবেন।');
        return false;
      }
      if (mode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          deposits: prev.deposits.filter((d) => d.id !== id),
        }));
        showSuccess('জমার এন্ট্রি মুছে ফেলা হয়েছে।');
        return true;
      }
      await deleteDepositDoc(id);
      showSuccess('জমার এন্ট্রি মুছে ফেলা হয়েছে।');
      return true;
    },
    [activeUser, isManager, mode, showError, showSuccess]
  );

  const addAdjustment = useCallback(
    async (input: { memberId: string; date: string; amountPaisa: number; reason: string }): Promise<boolean> => {
      if (!activeUser || !isManager) {
        showError('শুধুমাত্র ম্যানেজার অ্যাডজাস্টমেন্ট করতে পারবেন।');
        return false;
      }
      const monthKey = input.date.slice(0, 7);
      const acct = monthlyAccounts.find((a) => a.monthKey === monthKey);
      if (acct?.status === 'closed') {
        showError('ক্লোজড মাসে অ্যাডজাস্টমেন্ট যোগ করা যাবে না।');
        return false;
      }
      const member = members.find((m) => m.uid === input.memberId);
      if (!member) return false;
      const id = `adj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const nowIso = new Date().toISOString();

      if (mode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          adjustments: [
            {
              id,
              messId: 'main',
              memberId: member.uid,
              memberName: member.name,
              date: input.date,
              monthKey,
              amountPaisa: input.amountPaisa,
              reason: input.reason.trim(),
              createdBy: activeUser.uid,
              createdAt: nowIso,
            },
            ...prev.adjustments,
          ],
          auditLogs: [
            {
              id: `audit_${Date.now()}`,
              messId: 'main',
              action: 'BALANCE_ADJUSTMENT',
              entityType: 'adjustments',
              entityId: id,
              previousValue: '0',
              newValue: `${member.name}: ${input.amountPaisa / 100} টাকা`,
              reason: input.reason.trim(),
              actorUid: activeUser.uid,
              actorName: activeUser.name,
              createdAt: nowIso,
            },
            ...prev.auditLogs,
          ],
        }));
        showSuccess('ম্যানুয়াল অ্যাডজাস্টমেন্ট যোগ হয়েছে।');
        return true;
      }

      await createAdjustmentDoc({
        id,
        memberId: member.uid,
        memberName: member.name,
        date: input.date,
        amountPaisa: input.amountPaisa,
        reason: input.reason,
        createdBy: activeUser.uid,
      });
      await writeAuditLogDoc({
        messId: 'main',
        action: 'BALANCE_ADJUSTMENT',
        entityType: 'adjustments',
        entityId: id,
        previousValue: '0',
        newValue: `${member.name}: ${input.amountPaisa / 100} টাকা`,
        reason: input.reason.trim(),
        actorUid: activeUser.uid,
        actorName: activeUser.name,
      });
      showSuccess('ম্যানুয়াল অ্যাডজাস্টমেন্ট যোগ হয়েছে।');
      return true;
    },
    [activeUser, isManager, monthlyAccounts, members, mode, showError, showSuccess]
  );

  const removeAdjustment = useCallback(
    async (id: string): Promise<boolean> => {
      if (!activeUser || !isManager) return false;
      if (mode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          adjustments: prev.adjustments.filter((a) => a.id !== id),
        }));
        showSuccess('অ্যাডজাস্টমেন্ট মুছে ফেলা হয়েছে।');
        return true;
      }
      await deleteAdjustmentDoc(id);
      showSuccess('অ্যাডজাস্টমেন্ট মুছে ফেলা হয়েছে।');
      return true;
    },
    [activeUser, isManager, mode, showSuccess]
  );

  const loadMonthBundle = useCallback(
    async (monthKey: string) => {
      if (mode === 'demo') {
        return {
          meals: demoState.meals.filter((m) => m.monthKey === monthKey),
          bazar: demoState.bazar.filter((b) => b.monthKey === monthKey),
          deposits: demoState.deposits.filter((d) => d.monthKey === monthKey),
          adjustments: demoState.adjustments.filter((a) => a.monthKey === monthKey),
        };
      }
      return fetchHistoricalMonthBundle(monthKey);
    },
    [mode, demoState.meals, demoState.bazar, demoState.deposits, demoState.adjustments]
  );

  const closeMonthAccount = useCallback(
    async (monthKey: string): Promise<boolean> => {
      if (!activeUser || !isManager) {
        showError('শুধুমাত্র ম্যানেজার মাসিক হিসাব ক্লোজ করতে পারবেন।');
        return false;
      }
      const existingAcct = monthlyAccounts.find((a) => a.monthKey === monthKey) ?? null;
      if (existingAcct?.status === 'closed') {
        showError('এই মাসের হিসাব ইতিমধ্যেই ক্লোজ করা হয়েছে।');
        return false;
      }

      const bundle = monthKey === selectedMonthKey ? { meals, bazar, deposits, adjustments } : await loadMonthBundle(monthKey);
      const todayStr = getTodayDateStr();
      const monthDays = getDaysInMonth(monthKey);
      const monthStart = monthDays[0];
      const monthEnd = monthDays[monthDays.length - 1];
      const defaultOnEndDate =
        monthStart && monthEnd && todayStr >= monthStart
          ? todayStr < monthEnd
            ? todayStr
            : monthEnd
          : undefined;

      const ledger = calculateMonthlyLedger({
        monthKey,
        members,
        meals: bundle.meals,
        bazar: bundle.bazar,
        deposits: bundle.deposits,
        adjustments: bundle.adjustments,
        monthlyAccount: existingAcct,
        previousMonthAccount: resolvePreviousMonthAccount(monthlyAccounts, monthKey),
        mealOffRanges,
        defaultOnUpToDate: defaultOnEndDate,
      });

      const nextKey = getNextMonthKey(monthKey);
      const existingNext = monthlyAccounts.find((a) => a.monthKey === nextKey) ?? null;
      const nowIso = new Date().toISOString();

      const { closedAccount, nextMonthAccount } = buildMonthCloseCarryForward({
        monthKey,
        ledger,
        existingAccount: existingAcct,
        existingNextAccount: existingNext,
        closedByUid: activeUser.uid,
        nowIso,
        defaultOnEndDate,
      });

      const logPayload: Omit<AuditLog, 'id' | 'createdAt'> = {
        messId: 'main',
        action: 'CLOSE_MONTH',
        entityType: 'monthlyAccounts',
        entityId: monthKey,
        previousValue: existingAcct?.status ?? 'open',
        newValue: `closed (মিল রেট ৳${(ledger.mealRatePaisa / 100).toFixed(2)})`,
        reason: `${formatMonthYearBn(monthKey)} ক্লোজ করে ${formatMonthYearBn(nextKey)}-এ জের স্থানান্তর`,
        actorUid: activeUser.uid,
        actorName: activeUser.name,
      };

      if (mode === 'demo') {
        setDemoState((prev) => {
          const filtered = prev.monthlyAccounts.filter((a) => a.monthKey !== monthKey && a.monthKey !== nextKey);
          const nextSettings =
            prev.settings.activeMonthKey === monthKey
              ? { ...prev.settings, activeMonthKey: nextKey, updatedAt: nowIso }
              : prev.settings;
          return {
            ...prev,
            settings: nextSettings,
            monthlyAccounts: [nextMonthAccount, closedAccount, ...filtered].sort((a, b) =>
              b.monthKey.localeCompare(a.monthKey)
            ),
            auditLogs: [{ ...logPayload, id: `audit_${Date.now()}`, createdAt: nowIso }, ...prev.auditLogs],
          };
        });
        if (settings.activeMonthKey === monthKey) {
          setSelectedMonthKey(nextKey);
        }
        showSuccess(`${formatMonthYearBn(monthKey)}-এর হিসাব ক্লোজ হয়েছে এবং জের ${formatMonthYearBn(nextKey)}-এ স্থানান্তরিত হয়েছে।`);
        return true;
      }

      await saveClosedMonthAndCarryForward({
        closedAccount,
        nextMonthAccount,
        updateActiveMonthToNext: settings.activeMonthKey === monthKey,
        auditLog: logPayload,
      });
      if (settings.activeMonthKey === monthKey) {
        setSelectedMonthKey(nextKey);
      }
      showSuccess(`${formatMonthYearBn(monthKey)}-এর হিসাব ক্লোজ হয়েছে এবং জের পরবর্তী মাসে স্থানান্তরিত হয়েছে।`);
      return true;
    },
    [
      activeUser,
      isManager,
      monthlyAccounts,
      selectedMonthKey,
      meals,
      bazar,
      deposits,
      adjustments,
      loadMonthBundle,
      mealOffRanges,
      members,
      mode,
      settings.activeMonthKey,
      showError,
      showSuccess,
    ]
  );

  const reopenMonthAccount = useCallback(
    async (monthKey: string, reason: string): Promise<boolean> => {
      if (!activeUser || !isManager) {
        showError('শুধুমাত্র ম্যানেজার ক্লোজড মাস রি-ওপেন করতে পারবেন।');
        return false;
      }
      const existingAcct = monthlyAccounts.find((a) => a.monthKey === monthKey);
      if (!existingAcct || existingAcct.status !== 'closed') {
        showError('এই মাসটি ক্লোজড অবস্থায় নেই।');
        return false;
      }
      const nowIso = new Date().toISOString();
      const logPayload: Omit<AuditLog, 'id' | 'createdAt'> = {
        messId: 'main',
        action: 'REOPEN_MONTH',
        entityType: 'monthlyAccounts',
        entityId: monthKey,
        previousValue: 'closed',
        newValue: 'open',
        reason: reason.trim() || 'ম্যানেজার কর্তৃক সংশোধনের জন্য রি-ওপেন',
        actorUid: activeUser.uid,
        actorName: activeUser.name,
      };

      if (mode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          monthlyAccounts: prev.monthlyAccounts.map((a) =>
            a.monthKey === monthKey ? { ...a, status: 'open', updatedAt: nowIso } : a
          ),
          auditLogs: [{ ...logPayload, id: `audit_${Date.now()}`, createdAt: nowIso }, ...prev.auditLogs],
        }));
        showSuccess(`${formatMonthYearBn(monthKey)} পুনরায় চালু করা হয়েছে।`);
        return true;
      }

      await reopenMonthDoc({ account: existingAcct, auditLog: logPayload });
      showSuccess(`${formatMonthYearBn(monthKey)} পুনরায় চালু করা হয়েছে।`);
      return true;
    },
    [activeUser, isManager, monthlyAccounts, mode, showError, showSuccess]
  );

  const saveMember = useCallback(
    async (input: {
      uid?: string;
      username?: string;
      password?: string;
      name: string;
      isActive: boolean;
      initialBalancePaisa: number;
      email?: string;
      phone?: string;
    }): Promise<boolean> => {
      if (!activeUser || !isManager) {
        showError('শুধুমাত্র ম্যানেজার সদস্য ব্যবস্থাপনা করতে পারবেন।');
        return false;
      }
      const isNew = !input.uid;
      const nowIso = new Date().toISOString();
      const prevMember = input.uid ? members.find((m) => m.uid === input.uid) : undefined;

      if (isNew) {
        const normUsername = normalizeUsername(input.username ?? '');
        if (!isValidUsername(normUsername)) {
          showError('সঠিক ইউজারনেম দিন (৩–৩২ অক্ষর, শুধু ইংরেজি ছোট হাতের অক্ষর, সংখ্যা, _, ., -)।');
          return false;
        }
        if (members.some((m) => m.username === normUsername)) {
          showError('এই ইউজারনেমটি ইতিমধ্যেই ব্যবহৃত হয়েছে।');
          return false;
        }
        const pwCheck = validatePasswordStrength(input.password ?? '');
        if (!pwCheck.valid) {
          showError(pwCheck.reason ?? 'সঠিক পাসওয়ার্ড দিন।');
          return false;
        }

        if (mode === 'demo') {
          const uid = `member_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          setDemoPasswords((prev) => ({ ...prev, [uid]: input.password! }));
          setDemoState((prev) => ({
            ...prev,
            members: [
              ...prev.members,
              {
                id: uid,
                uid,
                username: normUsername,
                name: input.name.trim(),
                role: 'member',
                isActive: input.isActive,
                initialBalancePaisa: Math.round(input.initialBalancePaisa),
                messId: 'main',
                createdAt: nowIso,
                updatedAt: nowIso,
              },
            ],
            auditLogs: [
              {
                id: `audit_${Date.now()}`,
                messId: 'main',
                action: 'ADD_MEMBER',
                entityType: 'users',
                entityId: uid,
                previousValue: 'নতুন',
                newValue: `${input.name.trim()} (@${normUsername})`,
                reason: 'নতুন মেস সদস্য ও লগইন অ্যাকাউন্ট যুক্ত করা হয়েছে',
                actorUid: activeUser.uid,
                actorName: activeUser.name,
                createdAt: nowIso,
              },
              ...prev.auditLogs,
            ],
          }));
          showSuccess('নতুন সদস্য ও লগইন অ্যাকাউন্ট তৈরি হয়েছে।');
          return true;
        }

        try {
          const authEmail = usernameToAuthEmail(normUsername);
          const createdUid = await provisionMemberAuthAccount(authEmail, input.password!);
          await upsertUserProfile({
            uid: createdUid,
            username: normUsername,
            name: input.name,
            role: 'member',
            isActive: input.isActive,
            initialBalancePaisa: input.initialBalancePaisa,
            isNew: true,
            contact: { email: input.email || authEmail, phone: input.phone },
          });
          await writeAuditLogDoc({
            messId: 'main',
            action: 'ADD_MEMBER',
            entityType: 'users',
            entityId: createdUid,
            previousValue: 'নতুন',
            newValue: `${input.name.trim()} (@${normUsername})`,
            reason: 'নতুন মেস সদস্য ও লগইন অ্যাকাউন্ট যুক্ত করা হয়েছে',
            actorUid: activeUser.uid,
            actorName: activeUser.name,
          });
          showSuccess('নতুন সদস্য ও লগইন অ্যাকাউন্ট তৈরি হয়েছে।');
          return true;
        } catch (err) {
          showError(mapFirebaseAuthErrorBn(err));
          return false;
        }
      }

      // Existing member edit (username & role are preserved)
      if (!prevMember) {
        showError('সদস্য খুঁজে পাওয়া যায়নি।');
        return false;
      }

      const canSyncSelectedOpening =
        (!selectedMonthAccount || selectedMonthAccount.status === 'open') &&
        previousMonthAccount?.status !== 'closed';
      const roundedInitialPaisa = Math.round(input.initialBalancePaisa);

      if (mode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          members: prev.members.map((m) =>
            m.uid === prevMember.uid
              ? {
                  ...m,
                  name: input.name.trim(),
                  isActive: input.isActive,
                  initialBalancePaisa: roundedInitialPaisa,
                  updatedAt: nowIso,
                }
              : m
          ),
          monthlyAccounts: canSyncSelectedOpening
            ? prev.monthlyAccounts.map((acct) =>
                acct.monthKey === selectedMonthKey && acct.status === 'open'
                  ? {
                      ...acct,
                      openingBalancesPaisa: {
                        ...acct.openingBalancesPaisa,
                        [prevMember.uid]: roundedInitialPaisa,
                      },
                      updatedAt: nowIso,
                    }
                  : acct
              )
            : prev.monthlyAccounts,
          auditLogs: [
            {
              id: `audit_${Date.now()}`,
              messId: 'main',
              action: 'UPDATE_MEMBER',
              entityType: 'users',
              entityId: prevMember.uid,
              previousValue: `${prevMember.name} (${prevMember.isActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'})`,
              newValue: `${input.name.trim()} (${input.isActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'})`,
              reason: 'সদস্যের তথ্য আপডেট করা হয়েছে',
              actorUid: activeUser.uid,
              actorName: activeUser.name,
              createdAt: nowIso,
            },
            ...prev.auditLogs,
          ],
        }));
        showSuccess('সদস্যের তথ্য আপডেট হয়েছে।');
        return true;
      }

      await upsertUserProfile({
        uid: prevMember.uid,
        username: prevMember.username,
        name: input.name,
        role: prevMember.role,
        isActive: input.isActive,
        initialBalancePaisa: roundedInitialPaisa,
        isNew: false,
        contact: { email: input.email, phone: input.phone },
      });
      if (canSyncSelectedOpening && selectedMonthAccount?.status === 'open') {
        await syncOpenMonthOpeningBalance(selectedMonthKey, prevMember.uid, roundedInitialPaisa);
      }
      await writeAuditLogDoc({
        messId: 'main',
        action: 'UPDATE_MEMBER',
        entityType: 'users',
        entityId: prevMember.uid,
        previousValue: `${prevMember.name} (${prevMember.isActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'})`,
        newValue: `${input.name.trim()} (${input.isActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'})`,
        reason: 'সদস্যের তথ্য আপডেট করা হয়েছে',
        actorUid: activeUser.uid,
        actorName: activeUser.name,
      });
      showSuccess('সদস্যের তথ্য আপডেট হয়েছে।');
      return true;
    },
    [
      activeUser,
      isManager,
      members,
      mode,
      previousMonthAccount,
      selectedMonthAccount,
      selectedMonthKey,
      showError,
      showSuccess,
    ]
  );

  const transferManagerRole = useCallback(
    async (targetUid: string): Promise<boolean> => {
      if (!activeUser || !isManager) {
        showError('শুধুমাত্র বর্তমান মিল ম্যানেজার দায়িত্ব হস্তান্তর করতে পারবেন।');
        return false;
      }
      const target = members.find((m) => m.uid === targetUid);
      const check = validateManagerTransfer({ currentManagerUid: activeUser.uid, targetMember: target });
      if (!check.valid || !target) {
        showError(check.reason ?? 'ম্যানেজার পরিবর্তন করা সম্ভব হয়নি।');
        return false;
      }

      const nowIso = new Date().toISOString();
      if (mode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            managerUid: target.uid,
            managerEmail: `${target.username}@messmanager.local`,
            updatedAt: nowIso,
          },
          members: prev.members.map((m) => {
            if (m.uid === target.uid) return { ...m, role: 'manager', isActive: true, updatedAt: nowIso };
            if (m.uid === activeUser.uid) return { ...m, role: 'member', updatedAt: nowIso };
            return m;
          }),
          auditLogs: [
            {
              id: `audit_${Date.now()}`,
              messId: 'main',
              action: 'TRANSFER_MANAGER',
              entityType: 'settings',
              entityId: 'mess',
              previousValue: activeUser.name,
              newValue: `${target.name} (@${target.username})`,
              reason: `ম্যানেজার দায়িত্ব ${target.name}-এর নিকট হস্তান্তর`,
              actorUid: activeUser.uid,
              actorName: activeUser.name,
              createdAt: nowIso,
            },
            ...prev.auditLogs,
          ],
        }));
        setRoute('dashboard');
        showSuccess(`${target.name}-কে নতুন মিল ম্যানেজার নিয়োগ দেওয়া হয়েছে।`);
        return true;
      }

      await transferManagerRoleBatch({
        currentManagerUid: activeUser.uid,
        currentManagerName: activeUser.name,
        newManagerUid: target.uid,
        newManagerName: target.name,
        newManagerUsername: target.username,
      });
      setRoute('dashboard');
      showSuccess(`${target.name}-কে নতুন মিল ম্যানেজার নিয়োগ দেওয়া হয়েছে।`);
      return true;
    },
    [activeUser, isManager, members, mode, showError, showSuccess]
  );

  const changeOwnPassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<boolean> => {
      if (!activeUser) return false;
      if (!currentPassword) {
        showError('বর্তমান পাসওয়ার্ড দিন।');
        return false;
      }
      const pwCheck = validatePasswordStrength(newPassword);
      if (!pwCheck.valid) {
        showError(pwCheck.reason ?? 'সঠিক নতুন পাসওয়ার্ড দিন।');
        return false;
      }

      if (mode === 'demo') {
        const expected = demoPasswords[activeUser.uid] ?? '123456';
        if (currentPassword !== expected) {
          showError('বর্তমান পাসওয়ার্ড সঠিক নয়।');
          return false;
        }
        setDemoPasswords((prev) => ({ ...prev, [activeUser.uid]: newPassword }));
        showSuccess('পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে।');
        return true;
      }

      const user = auth.currentUser;
      if (!user) return false;
      try {
        const email = user.email || usernameToAuthEmail(activeUser.username);
        const credential = EmailAuthProvider.credential(email, currentPassword);
        await reauthenticateWithCredential(user, credential);
        await updatePassword(user, newPassword);
        showSuccess('পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে।');
        return true;
      } catch (err) {
        showError(mapFirebaseAuthErrorBn(err));
        return false;
      }
    },
    [activeUser, mode, demoPasswords, showError, showSuccess]
  );

  const updateOwnProfileName = useCallback(
    async (name: string): Promise<boolean> => {
      if (!activeUser) return false;
      if (mode === 'demo') {
        const nowIso = new Date().toISOString();
        setDemoState((prev) => ({
          ...prev,
          members: prev.members.map((m) =>
            m.uid === activeUser.uid ? { ...m, name: name.trim(), updatedAt: nowIso } : m
          ),
        }));
        showSuccess('প্রোফাইল নাম আপডেট হয়েছে।');
        return true;
      }
      await updateOwnMemberName(activeUser.uid, name);
      showSuccess('প্রোফাইল নাম আপডেট হয়েছে।');
      return true;
    },
    [activeUser, mode, showSuccess]
  );

  const saveSettings = useCallback(
    async (input: Partial<MessSettings>, reason: string): Promise<boolean> => {
      if (!activeUser || !isManager) {
        showError('শুধুমাত্র ম্যানেজার সেটিংস পরিবর্তন করতে পারবেন।');
        return false;
      }
      const next: MessSettings = {
        ...settings,
        ...input,
        updatedAt: new Date().toISOString(),
      };
      const prevSummary = `${settings.messName} | দুপুর ${formatDeadlineHourBn(settings.dayMealDeadlineHour)} | রাত ${formatDeadlineHourBn(settings.nightMealDeadlineHour)} | ডেডলাইন: ${settings.enforceMealDeadline ? 'চালু' : 'বন্ধ'}`;
      const newSummary = `${next.messName} | দুপুর ${formatDeadlineHourBn(next.dayMealDeadlineHour)} | রাত ${formatDeadlineHourBn(next.nightMealDeadlineHour)} | ডেডলাইন: ${next.enforceMealDeadline ? 'চালু' : 'বন্ধ'}`;

      if (mode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          settings: next,
          auditLogs: [
            {
              id: `audit_${Date.now()}`,
              messId: 'main',
              action: 'UPDATE_SETTINGS',
              entityType: 'settings',
              entityId: 'mess',
              previousValue: prevSummary,
              newValue: newSummary,
              reason: reason.trim() || 'মেস সেটিংস পরিবর্তন',
              actorUid: activeUser.uid,
              actorName: activeUser.name,
              createdAt: next.updatedAt,
            },
            ...prev.auditLogs,
          ],
        }));
        showSuccess('মেস সেটিংস সংরক্ষণ করা হয়েছে।');
        return true;
      }

      await updateMessSettings(next);
      await writeAuditLogDoc({
        messId: 'main',
        action: 'UPDATE_SETTINGS',
        entityType: 'settings',
        entityId: 'mess',
        previousValue: prevSummary,
        newValue: newSummary,
        reason: reason.trim() || 'মেস সেটিংস পরিবর্তন',
        actorUid: activeUser.uid,
        actorName: activeUser.name,
      });
      showSuccess('মেস সেটিংস সংরক্ষণ করা হয়েছে।');
      return true;
    },
    [activeUser, isManager, settings, mode, showError, showSuccess]
  );

  const saveFeastDay = useCallback(
    async (input: { date: string; title: string; note: string }): Promise<boolean> => {
      if (!activeUser || !isManager) {
        showError('শুধুমাত্র ম্যানেজার ফিস্ট ডে ঘোষণা করতে পারবেন।');
        return false;
      }
      const cleanDate = input.date.trim().slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
        showError('সঠিক তারিখ নির্বাচন করুন।');
        return false;
      }
      const cleanTitle = input.title.trim().slice(0, 100) || 'ফিস্ট ডে (বিশেষ ভোজ)';
      const cleanNote = input.note.trim().slice(0, 250);
      const nowIso = new Date().toISOString();

      if (mode === 'demo') {
        setDemoState((prev) => {
          const filtered = prev.feastDays.filter((f) => f.date !== cleanDate);
          const nextFeast: FeastDay = {
            id: cleanDate,
            messId: 'main',
            date: cleanDate,
            title: cleanTitle,
            note: cleanNote,
            createdBy: activeUser.uid,
            createdAt: nowIso,
          };
          return {
            ...prev,
            feastDays: [nextFeast, ...filtered].sort((a, b) => b.date.localeCompare(a.date)),
            auditLogs: [
              {
                id: `audit_${Date.now()}`,
                messId: 'main',
                action: 'SET_FEAST_DAY',
                entityType: 'feastDays',
                entityId: cleanDate,
                previousValue: '-',
                newValue: `${cleanDate}: ${cleanTitle}`,
                reason: cleanNote || 'বিশেষ ভোজ/ফিস্ট ডে ঘোষণা',
                actorUid: activeUser.uid,
                actorName: activeUser.name,
                createdAt: nowIso,
              },
              ...prev.auditLogs,
            ],
          };
        });
        showSuccess('ফিস্ট ডে সংরক্ষণ করা হয়েছে।');
        return true;
      }

      await saveFeastDayDoc({
        date: cleanDate,
        title: cleanTitle,
        note: cleanNote,
        createdBy: activeUser.uid,
      });
      await writeAuditLogDoc({
        messId: 'main',
        action: 'SET_FEAST_DAY',
        entityType: 'feastDays',
        entityId: cleanDate,
        previousValue: '-',
        newValue: `${cleanDate}: ${cleanTitle}`,
        reason: cleanNote || 'বিশেষ ভোজ/ফিস্ট ডে ঘোষণা',
        actorUid: activeUser.uid,
        actorName: activeUser.name,
      });
      showSuccess('ফিস্ট ডে সংরক্ষণ করা হয়েছে।');
      return true;
    },
    [activeUser, isManager, mode, showError, showSuccess]
  );

  const removeFeastDay = useCallback(
    async (date: string): Promise<boolean> => {
      if (!activeUser || !isManager) {
        showError('শুধুমাত্র ম্যানেজার ফিস্ট ডে মুছতে পারবেন।');
        return false;
      }
      const cleanDate = date.trim().slice(0, 10);
      if (mode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          feastDays: prev.feastDays.filter((f) => f.date !== cleanDate),
        }));
        showSuccess('ফিস্ট ডে বাতিল করা হয়েছে।');
        return true;
      }
      await deleteFeastDayDoc(cleanDate);
      showSuccess('ফিস্ট ডে বাতিল করা হয়েছে।');
      return true;
    },
    [activeUser, isManager, mode, showError, showSuccess]
  );

  const publishNotice = useCallback(
    async (input: {
      category: NoticeCategory;
      audienceType: NoticeAudienceType;
      targetMemberIds: string[];
      note: string;
    }): Promise<boolean> => {
      if (!activeUser || !isManager) {
        showError('শুধুমাত্র ম্যানেজার নোটিশ পাঠাতে পারবেন।');
        return false;
      }
      const isAll = input.audienceType === 'all';
      const uniqueIds = Array.from(new Set(input.targetMemberIds.filter(Boolean))).slice(0, 50);
      const selectedMembers = uniqueIds
        .map((uid) => members.find((m) => m.uid === uid))
        .filter((m): m is UserMember => Boolean(m));

      if (!isAll && selectedMembers.length === 0) {
        showError('কমপক্ষে একজন সদস্য নির্বাচন করুন অথবা "সকল সদস্য" বেছে নিন।');
        return false;
      }

      const cleanNote = input.note.trim().slice(0, 500);
      if (input.category === 'others' && !cleanNote) {
        showError('অন্যান্য নোটিশের জন্য অনুগ্রহ করে একটি নোট লিখুন।');
        return false;
      }

      const id = `notice_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const nowIso = new Date().toISOString();
      const targetIds = isAll ? [] : selectedMembers.map((m) => m.uid);
      const targetNames = isAll ? [] : selectedMembers.map((m) => m.name);

      if (mode === 'demo') {
        const newNotice: MessNotice = {
          id,
          messId: 'main',
          category: input.category,
          audienceType: input.audienceType,
          targetMemberIds: targetIds,
          targetMemberNames: targetNames,
          note: cleanNote,
          createdBy: activeUser.uid,
          createdByName: activeUser.name,
          createdAt: nowIso,
        };
        setDemoState((prev) => ({
          ...prev,
          notices: [newNotice, ...prev.notices],
          auditLogs: [
            {
              id: `audit_${Date.now()}`,
              messId: 'main',
              action: 'PUBLISH_NOTICE',
              entityType: 'notices',
              entityId: id,
              previousValue: '-',
              newValue: `${input.category === 'bazar_koren' ? 'বাজার করেন' : 'অন্যান্য'} (${isAll ? 'সকল সদস্য' : targetNames.join(', ')})`,
              reason: cleanNote || 'মেস নোটিশ প্রকাশ',
              actorUid: activeUser.uid,
              actorName: activeUser.name,
              createdAt: nowIso,
            },
            ...prev.auditLogs,
          ],
        }));
        showSuccess('নোটিশ সফলভাবে প্রকাশ করা হয়েছে।');
        return true;
      }

      await createNoticeDoc({
        id,
        category: input.category,
        audienceType: input.audienceType,
        targetMemberIds: targetIds,
        targetMemberNames: targetNames,
        note: cleanNote,
        createdBy: activeUser.uid,
        createdByName: activeUser.name,
      });
      await writeAuditLogDoc({
        messId: 'main',
        action: 'PUBLISH_NOTICE',
        entityType: 'notices',
        entityId: id,
        previousValue: '-',
        newValue: `${input.category === 'bazar_koren' ? 'বাজার করেন' : 'অন্যান্য'} (${isAll ? 'সকল সদস্য' : targetNames.join(', ')})`,
        reason: cleanNote || 'মেস নোটিশ প্রকাশ',
        actorUid: activeUser.uid,
        actorName: activeUser.name,
      });
      showSuccess('নোটিশ সফলভাবে প্রকাশ করা হয়েছে।');
      return true;
    },
    [activeUser, isManager, members, mode, showError, showSuccess]
  );

  const removeNotice = useCallback(
    async (id: string): Promise<boolean> => {
      if (!activeUser || !isManager) {
        showError('শুধুমাত্র ম্যানেজার নোটিশ মুছতে পারবেন।');
        return false;
      }
      if (mode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          notices: prev.notices.filter((n) => n.id !== id),
        }));
        showSuccess('নোটিশ মুছে ফেলা হয়েছে।');
        return true;
      }
      await deleteNoticeDoc(id);
      showSuccess('নোটিশ মুছে ফেলা হয়েছে।');
      return true;
    },
    [activeUser, isManager, mode, showError, showSuccess]
  );

  const value: MessContextValue = {
    mode,
    route,
    setRoute,
    currentUser: activeUser,
    currentContact: activeContact,
    firebaseUser,
    isManager,
    authError,
    clearAuthError,
    actionFeedback,
    clearActionFeedback,
    loginWithCredentials,
    setupInitialManager,
    enterDemoMode,
    switchDemoRole,
    logout,
    settings,
    members,
    monthlyAccounts,
    selectedMonthKey,
    setSelectedMonthKey,
    meals,
    mealOffRanges,
    bazar,
    deposits,
    adjustments,
    auditLogs,
    feastDays,
    notices,
    currentLedger,
    selectedMonthAccount,
    unclosedPreviousMonthKey,
    updateMealCount,
    addMealOffRange,
    removeMealOffRange,
    addBazar,
    editBazar,
    removeBazar,
    addDeposit,
    editDeposit,
    removeDeposit,
    addAdjustment,
    removeAdjustment,
    saveFeastDay,
    removeFeastDay,
    publishNotice,
    removeNotice,
    closeMonthAccount,
    reopenMonthAccount,
    saveMember,
    transferManagerRole,
    changeOwnPassword,
    updateOwnProfileName,
    saveSettings,
    loadMonthBundle,
  };

  return <MessContext.Provider value={value}>{children}</MessContext.Provider>;
};

export function useMess(): MessContextValue {
  const ctx = useContext(MessContext);
  if (!ctx) throw new Error('useMess must be used within MessProvider');
  return ctx;
}
