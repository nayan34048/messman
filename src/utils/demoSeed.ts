import type {
  AdjustmentRecord,
  AuditLog,
  BazarRecord,
  DepositRecord,
  FeastDay,
  MealOffRange,
  MealRecord,
  MessNotice,
  MessSettings,
  MonthlyAccount,
  UserMember,
} from '../types/mess';
import { buildMonthCloseCarryForward, calculateMonthlyLedger } from './accounting';

export interface DemoStoreState {
  settings: MessSettings;
  members: UserMember[];
  meals: MealRecord[];
  mealOffRanges: MealOffRange[];
  bazar: BazarRecord[];
  deposits: DepositRecord[];
  adjustments: AdjustmentRecord[];
  monthlyAccounts: MonthlyAccount[];
  auditLogs: AuditLog[];
  feastDays: FeastDay[];
  notices: MessNotice[];
}

export function createInitialDemoState(): DemoStoreState {
  const members: UserMember[] = [
    {
      id: 'demo_rahim',
      uid: 'demo_rahim',
      username: 'rahim',
      name: 'রহিম উদ্দিন',
      role: 'manager',
      isActive: true,
      initialBalancePaisa: 0,
      messId: 'main',
      createdAt: '2026-10-01T08:00:00Z',
      updatedAt: '2026-12-01T08:00:00Z',
    },
    {
      id: 'demo_karim',
      uid: 'demo_karim',
      username: 'karim',
      name: 'করিম আহমেদ',
      role: 'member',
      isActive: true,
      initialBalancePaisa: 0,
      messId: 'main',
      createdAt: '2026-10-01T08:00:00Z',
      updatedAt: '2026-12-01T08:00:00Z',
    },
    {
      id: 'demo_hasan',
      uid: 'demo_hasan',
      username: 'hasan',
      name: 'হাসান মাহমুদ',
      role: 'member',
      isActive: true,
      initialBalancePaisa: 0,
      messId: 'main',
      createdAt: '2026-10-01T08:00:00Z',
      updatedAt: '2026-12-01T08:00:00Z',
    },
    {
      id: 'demo_tarek',
      uid: 'demo_tarek',
      username: 'tarek',
      name: 'তারেক ইসলাম',
      role: 'member',
      isActive: true,
      initialBalancePaisa: 0,
      messId: 'main',
      createdAt: '2026-10-01T08:00:00Z',
      updatedAt: '2026-12-01T08:00:00Z',
    },
  ];

  const settings: MessSettings = {
    messName: 'সবুজবাগ ব্যাচেলর মেস',
    managerUid: 'demo_rahim',
    managerEmail: 'rahim.mess@example.com',
    activeMonthKey: '2026-12',
    dayMealDeadlineHour: 10,
    nightMealDeadlineHour: 17,
    enforceMealDeadline: true,
    allowMemberPastDayEdit: false,
    updatedAt: '2026-12-01T08:00:00Z',
  };

  // November 2026 (closed historical month with carry-forward balances)
  const novMeals: MealRecord[] = [];
  for (let d = 1; d <= 30; d++) {
    const date = `2026-11-${String(d).padStart(2, '0')}`;
    novMeals.push(
      {
        id: `${date}_demo_rahim`,
        messId: 'main',
        memberId: 'demo_rahim',
        date,
        monthKey: '2026-11',
        dayMeal: 1,
        nightMeal: d % 4 === 0 ? 0 : 1,
        updatedBy: 'demo_rahim',
        createdAt: `${date}T08:00:00Z`,
        updatedAt: `${date}T08:00:00Z`,
      },
      {
        id: `${date}_demo_karim`,
        messId: 'main',
        memberId: 'demo_karim',
        date,
        monthKey: '2026-11',
        dayMeal: 1,
        nightMeal: 1,
        updatedBy: 'demo_karim',
        createdAt: `${date}T08:00:00Z`,
        updatedAt: `${date}T08:00:00Z`,
      },
      {
        id: `${date}_demo_hasan`,
        messId: 'main',
        memberId: 'demo_hasan',
        date,
        monthKey: '2026-11',
        dayMeal: d % 5 === 0 ? 0 : 1,
        nightMeal: 1,
        updatedBy: 'demo_hasan',
        createdAt: `${date}T08:00:00Z`,
        updatedAt: `${date}T08:00:00Z`,
      },
      {
        id: `${date}_demo_tarek`,
        messId: 'main',
        memberId: 'demo_tarek',
        date,
        monthKey: '2026-11',
        dayMeal: 1,
        nightMeal: d % 3 === 0 ? 0 : 1,
        updatedBy: 'demo_tarek',
        createdAt: `${date}T08:00:00Z`,
        updatedAt: `${date}T08:00:00Z`,
      }
    );
  }

  // December 2026 (active running month up to Dec 4)
  const decMeals: MealRecord[] = [
    { id: '2026-12-01_demo_rahim', messId: 'main', memberId: 'demo_rahim', date: '2026-12-01', monthKey: '2026-12', dayMeal: 1, nightMeal: 1, updatedBy: 'demo_rahim', createdAt: '2026-12-01T08:00:00Z', updatedAt: '2026-12-01T08:00:00Z' },
    { id: '2026-12-01_demo_karim', messId: 'main', memberId: 'demo_karim', date: '2026-12-01', monthKey: '2026-12', dayMeal: 1, nightMeal: 0, updatedBy: 'demo_karim', createdAt: '2026-12-01T08:00:00Z', updatedAt: '2026-12-01T08:00:00Z' },
    { id: '2026-12-01_demo_hasan', messId: 'main', memberId: 'demo_hasan', date: '2026-12-01', monthKey: '2026-12', dayMeal: 1, nightMeal: 1, updatedBy: 'demo_hasan', createdAt: '2026-12-01T08:00:00Z', updatedAt: '2026-12-01T08:00:00Z' },
    { id: '2026-12-01_demo_tarek', messId: 'main', memberId: 'demo_tarek', date: '2026-12-01', monthKey: '2026-12', dayMeal: 1, nightMeal: 1, updatedBy: 'demo_tarek', createdAt: '2026-12-01T08:00:00Z', updatedAt: '2026-12-01T08:00:00Z' },

    { id: '2026-12-02_demo_rahim', messId: 'main', memberId: 'demo_rahim', date: '2026-12-02', monthKey: '2026-12', dayMeal: 1, nightMeal: 0, updatedBy: 'demo_rahim', createdAt: '2026-12-02T08:00:00Z', updatedAt: '2026-12-02T08:00:00Z' },
    { id: '2026-12-02_demo_karim', messId: 'main', memberId: 'demo_karim', date: '2026-12-02', monthKey: '2026-12', dayMeal: 1, nightMeal: 1, updatedBy: 'demo_karim', createdAt: '2026-12-02T08:00:00Z', updatedAt: '2026-12-02T08:00:00Z' },
    { id: '2026-12-02_demo_hasan', messId: 'main', memberId: 'demo_hasan', date: '2026-12-02', monthKey: '2026-12', dayMeal: 0, nightMeal: 0, updatedBy: 'demo_hasan', createdAt: '2026-12-02T08:00:00Z', updatedAt: '2026-12-02T08:00:00Z' },
    { id: '2026-12-02_demo_tarek', messId: 'main', memberId: 'demo_tarek', date: '2026-12-02', monthKey: '2026-12', dayMeal: 1, nightMeal: 1, updatedBy: 'demo_tarek', createdAt: '2026-12-02T08:00:00Z', updatedAt: '2026-12-02T08:00:00Z' },

    { id: '2026-12-03_demo_rahim', messId: 'main', memberId: 'demo_rahim', date: '2026-12-03', monthKey: '2026-12', dayMeal: 1, nightMeal: 1, updatedBy: 'demo_rahim', createdAt: '2026-12-03T08:00:00Z', updatedAt: '2026-12-03T08:00:00Z' },
    { id: '2026-12-03_demo_karim', messId: 'main', memberId: 'demo_karim', date: '2026-12-03', monthKey: '2026-12', dayMeal: 1, nightMeal: 1, updatedBy: 'demo_karim', createdAt: '2026-12-03T08:00:00Z', updatedAt: '2026-12-03T08:00:00Z' },
    { id: '2026-12-03_demo_hasan', messId: 'main', memberId: 'demo_hasan', date: '2026-12-03', monthKey: '2026-12', dayMeal: 1, nightMeal: 1, updatedBy: 'demo_hasan', createdAt: '2026-12-03T08:00:00Z', updatedAt: '2026-12-03T08:00:00Z' },
    { id: '2026-12-03_demo_tarek', messId: 'main', memberId: 'demo_tarek', date: '2026-12-03', monthKey: '2026-12', dayMeal: 1, nightMeal: 1, updatedBy: 'demo_tarek', createdAt: '2026-12-03T08:00:00Z', updatedAt: '2026-12-03T08:00:00Z' },

    { id: '2026-12-04_demo_rahim', messId: 'main', memberId: 'demo_rahim', date: '2026-12-04', monthKey: '2026-12', dayMeal: 1, nightMeal: 1, updatedBy: 'demo_rahim', createdAt: '2026-12-04T07:00:00Z', updatedAt: '2026-12-04T07:00:00Z' },
    { id: '2026-12-04_demo_karim', messId: 'main', memberId: 'demo_karim', date: '2026-12-04', monthKey: '2026-12', dayMeal: 1, nightMeal: 1, updatedBy: 'demo_karim', createdAt: '2026-12-04T07:00:00Z', updatedAt: '2026-12-04T07:00:00Z' },
    { id: '2026-12-04_demo_hasan', messId: 'main', memberId: 'demo_hasan', date: '2026-12-04', monthKey: '2026-12', dayMeal: 1, nightMeal: 0, updatedBy: 'demo_hasan', createdAt: '2026-12-04T07:00:00Z', updatedAt: '2026-12-04T07:00:00Z' },
    { id: '2026-12-04_demo_tarek', messId: 'main', memberId: 'demo_tarek', date: '2026-12-04', monthKey: '2026-12', dayMeal: 1, nightMeal: 1, updatedBy: 'demo_tarek', createdAt: '2026-12-04T07:00:00Z', updatedAt: '2026-12-04T07:00:00Z' },
  ];

  const bazar: BazarRecord[] = [
    {
      id: 'nov_b1',
      messId: 'main',
      memberId: 'demo_rahim',
      memberName: 'রহিম উদ্দিন',
      date: '2026-11-05',
      monthKey: '2026-11',
      amountPaisa: 480000,
      description: 'মাসিক চাল, ডাল, সয়াবিন তেল ও মশলা',
      createdBy: 'demo_rahim',
      createdAt: '2026-11-05T11:30:00Z',
      updatedAt: '2026-11-05T11:30:00Z',
    },
    {
      id: 'nov_b2',
      messId: 'main',
      memberId: 'demo_karim',
      memberName: 'করিম আহমেদ',
      date: '2026-11-18',
      monthKey: '2026-11',
      amountPaisa: 520000,
      description: 'মাছ, মুরগি, ডিম ও সবজি বাজার',
      createdBy: 'demo_karim',
      createdAt: '2026-11-18T10:15:00Z',
      updatedAt: '2026-11-18T10:15:00Z',
    },
    {
      id: 'dec_b1',
      messId: 'main',
      memberId: 'demo_rahim',
      memberName: 'রহিম উদ্দিন',
      date: '2026-12-01',
      monthKey: '2026-12',
      amountPaisa: 55000,
      description: 'রুই মাছ, আলু, পেঁয়াজ ও কাঁচা মরিচ',
      createdBy: 'demo_rahim',
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: '2026-12-01T10:00:00Z',
    },
    {
      id: 'dec_b2',
      messId: 'main',
      memberId: 'demo_karim',
      memberName: 'করিম আহমেদ',
      date: '2026-12-02',
      monthKey: '2026-12',
      amountPaisa: 48000,
      description: 'মুরগির মাংস, ডাল ও শাকসবজি',
      createdBy: 'demo_karim',
      createdAt: '2026-12-02T09:45:00Z',
      updatedAt: '2026-12-02T09:45:00Z',
    },
    {
      id: 'dec_b3',
      messId: 'main',
      memberId: 'demo_hasan',
      memberName: 'হাসান মাহমুদ, তারেক ইসলাম',
      memberIds: ['demo_hasan', 'demo_tarek'],
      memberNames: ['হাসান মাহমুদ', 'তারেক ইসলাম'],
      date: '2026-12-04',
      monthKey: '2026-12',
      amountPaisa: 32000,
      description: 'ডিম, টমেটো, ধনেপাতা ও আদা-রসুন',
      createdBy: 'demo_hasan',
      createdAt: '2026-12-04T09:10:00Z',
      updatedAt: '2026-12-04T09:10:00Z',
    },
  ];

  const deposits: DepositRecord[] = [
    {
      id: 'nov_d1',
      messId: 'main',
      memberId: 'demo_rahim',
      memberName: 'রহিম উদ্দিন',
      date: '2026-11-02',
      monthKey: '2026-11',
      amountPaisa: 200000,
      note: 'নভেম্বর অগ্রিম জমা',
      createdBy: 'demo_rahim',
      createdAt: '2026-11-02T09:00:00Z',
      updatedAt: '2026-11-02T09:00:00Z',
    },
    {
      id: 'nov_d2',
      messId: 'main',
      memberId: 'demo_karim',
      memberName: 'করিম আহমেদ',
      date: '2026-11-02',
      monthKey: '2026-11',
      amountPaisa: 200000,
      note: 'নভেম্বর অগ্রিম জমা',
      createdBy: 'demo_karim',
      createdAt: '2026-11-02T09:30:00Z',
      updatedAt: '2026-11-02T09:30:00Z',
    },
    {
      id: 'nov_d3',
      messId: 'main',
      memberId: 'demo_hasan',
      memberName: 'হাসান মাহমুদ',
      date: '2026-11-03',
      monthKey: '2026-11',
      amountPaisa: 220000,
      note: 'নগদ জমা',
      createdBy: 'demo_hasan',
      createdAt: '2026-11-03T11:00:00Z',
      updatedAt: '2026-11-03T11:00:00Z',
    },
    {
      id: 'nov_d4',
      messId: 'main',
      memberId: 'demo_tarek',
      memberName: 'তারেক ইসলাম',
      date: '2026-11-03',
      monthKey: '2026-11',
      amountPaisa: 250000,
      note: 'বিকাশ জমা',
      createdBy: 'demo_tarek',
      createdAt: '2026-11-03T14:00:00Z',
      updatedAt: '2026-11-03T14:00:00Z',
    },
    {
      id: 'dec_d1',
      messId: 'main',
      memberId: 'demo_rahim',
      memberName: 'রহিম উদ্দিন',
      date: '2026-12-01',
      monthKey: '2026-12',
      amountPaisa: 150000,
      note: 'ডিসেম্বর প্রথম কিস্তি',
      createdBy: 'demo_rahim',
      createdAt: '2026-12-01T08:30:00Z',
      updatedAt: '2026-12-01T08:30:00Z',
    },
    {
      id: 'dec_d2',
      messId: 'main',
      memberId: 'demo_karim',
      memberName: 'করিম আহমেদ',
      date: '2026-12-01',
      monthKey: '2026-12',
      amountPaisa: 100000,
      note: 'ডিসেম্বর জমা',
      createdBy: 'demo_karim',
      createdAt: '2026-12-01T09:15:00Z',
      updatedAt: '2026-12-01T09:15:00Z',
    },
    {
      id: 'dec_d3',
      messId: 'main',
      memberId: 'demo_hasan',
      memberName: 'হাসান মাহমুদ',
      date: '2026-12-02',
      monthKey: '2026-12',
      amountPaisa: 120000,
      note: 'নগদ জমা',
      createdBy: 'demo_hasan',
      createdAt: '2026-12-02T11:20:00Z',
      updatedAt: '2026-12-02T11:20:00Z',
    },
    {
      id: 'dec_d4',
      messId: 'main',
      memberId: 'demo_tarek',
      memberName: 'তারেক ইসলাম',
      date: '2026-12-03',
      monthKey: '2026-12',
      amountPaisa: 150000,
      note: 'নগদ জমা',
      createdBy: 'demo_tarek',
      createdAt: '2026-12-03T12:00:00Z',
      updatedAt: '2026-12-03T12:00:00Z',
    },
  ];

  const adjustments: AdjustmentRecord[] = [
    {
      id: 'nov_adj1',
      messId: 'main',
      memberId: 'demo_hasan',
      memberName: 'হাসান মাহমুদ',
      date: '2026-11-28',
      monthKey: '2026-11',
      amountPaisa: -15000,
      reason: 'গেস্ট মিল চার্জ সমন্বয় (৩ মিল)',
      createdBy: 'demo_rahim',
      createdAt: '2026-11-28T18:00:00Z',
    },
  ];

  // Reconcile November closing balances using the exact pure accounting engine
  // so every rupee/poisha carries forward mathematically into December.
  const novOpenAccount: MonthlyAccount = {
    id: '2026-11',
    messId: 'main',
    monthKey: '2026-11',
    status: 'open',
    openingBalancesPaisa: {
      demo_rahim: 0,
      demo_karim: 0,
      demo_hasan: 0,
      demo_tarek: 0,
    },
    updatedAt: '2026-11-01T00:00:00Z',
  };

  // Compute exact November ledger & carry forward
  // Note: imported lazily below via pure calculation helper
  const novLedger = calculateMonthlyLedger({
    monthKey: '2026-11',
    members,
    meals: novMeals,
    bazar: bazar.filter((b) => b.monthKey === '2026-11'),
    deposits: deposits.filter((d) => d.monthKey === '2026-11'),
    adjustments,
    monthlyAccount: novOpenAccount,
  });

  const { closedAccount: novClosedAccount, nextMonthAccount: decOpenAccount } = buildMonthCloseCarryForward({
    monthKey: '2026-11',
    ledger: novLedger,
    existingAccount: novOpenAccount,
    closedByUid: 'demo_rahim',
    nowIso: '2026-12-01T00:05:00Z',
  });

  const monthlyAccounts: MonthlyAccount[] = [novClosedAccount, decOpenAccount];

  const auditLogs: AuditLog[] = [
    {
      id: 'audit_1',
      messId: 'main',
      action: 'CLOSE_MONTH',
      entityType: 'monthlyAccounts',
      entityId: '2026-11',
      previousValue: 'open',
      newValue: `closed (মিল রেট ৳${(novLedger.mealRatePaisa / 100).toFixed(2)})`,
      reason: 'নভেম্বর ২০২৬ মাসের চূড়ান্ত হিসাব ক্লোজ ও ডিসেম্বরে জের স্থানান্তর',
      actorUid: 'demo_rahim',
      actorName: 'রহিম উদ্দিন',
      createdAt: '2026-12-01T00:05:00Z',
    },
  ];

  const feastDays: FeastDay[] = [
    {
      id: '2026-12-16',
      messId: 'main',
      date: '2026-12-16',
      title: 'বিজয় দিবস বিশেষ ভোজ',
      note: 'দুপুরে কাচ্চি বিরিয়ানি ও বোরহানি, রাতে খাসির মাংস',
      createdBy: 'demo_rahim',
      createdAt: '2026-12-03T10:00:00Z',
    },
  ];

  const notices: MessNotice[] = [
    {
      id: 'notice_dec_bazar_1',
      messId: 'main',
      category: 'bazar_koren',
      audienceType: 'selected',
      targetMemberIds: ['demo_karim', 'demo_hasan'],
      targetMemberNames: ['করিম আহমেদ', 'হাসান মাহমুদ'],
      note: 'আজ সকাল ১১টার মধ্যে ২ কেজি রুই মাছ, আলু ও আদা-রসুন বাজার করে আনবেন।',
      createdBy: 'demo_rahim',
      createdByName: 'রহিম উদ্দিন',
      createdAt: '2026-12-04T06:00:00Z',
    },
    {
      id: 'notice_dec_all_1',
      messId: 'main',
      category: 'others',
      audienceType: 'all',
      targetMemberIds: [],
      targetMemberNames: [],
      note: 'মাসের ১০ তারিখের মধ্যে সবাই চলতি মাসের জমা পরিশোধ করবেন।',
      createdBy: 'demo_rahim',
      createdByName: 'রহিম উদ্দিন',
      createdAt: '2026-12-03T20:00:00Z',
    },
  ];

  return {
    settings,
    members,
    meals: [...novMeals, ...decMeals],
    mealOffRanges: [],
    bazar,
    deposits,
    adjustments,
    monthlyAccounts,
    auditLogs,
    feastDays,
    notices,
  };
}

