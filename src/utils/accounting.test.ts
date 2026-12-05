import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMealRegisterMatrix,
  buildMonthCloseCarryForward,
  buildMonthlyReportCsv,
  calculateMonthlyLedger,
  canEditMealSlot,
  formatBazarShoppers,
  formatMonthYearBn,
  formatTakaFromPaisa,
  getActiveFeastForDate,
  getEffectiveMealTargetDate,
  getVisibleNoticesForMember,
  resolveEffectiveDefaultEndDate,
  resolveMemberMealForDate,
  resolvePreviousMonthAccount,
  takaToPaisa,
} from './accounting';
import type {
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

const sampleMembers: UserMember[] = [
  {
    id: 'rahim',
    uid: 'rahim',
    username: 'rahim',
    name: 'রহিম',
    role: 'manager',
    isActive: true,
    initialBalancePaisa: 0,
    messId: 'main',
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  },
  {
    id: 'karim',
    uid: 'karim',
    username: 'karim',
    name: 'করিম',
    role: 'member',
    isActive: true,
    initialBalancePaisa: 0,
    messId: 'main',
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  },
];

test('Bengali currency formatting and integer conversion work accurately', () => {
  assert.equal(takaToPaisa(2000), 200000);
  assert.equal(takaToPaisa('48.39'), 4839);
  assert.equal(formatTakaFromPaisa(200000), '৳২,০০০');
  assert.equal(formatTakaFromPaisa(30000, { signed: true }), '+৳৩০০');
  assert.equal(formatTakaFromPaisa(-20000, { signed: true }), '-৳২০০');
  assert.equal(formatMonthYearBn('2026-12'), 'ডিসেম্বর ২০২৬');
});

test('Financial accounting deducts meal expense from Joma without adding bazar to shopper balance', () => {
  // Rahim: Deposit 2000, Bazar done from Joma 500, 44 meals. Karim: Deposit 2500, Bazar done from Joma 3500, 36 meals.
  // Total Bazar = 4000, Total Meals = 80 => Meal rate = 50 Tk.
  // Rahim balance = 2000 - (44 * 50) = -200 Tk (bazar 500 is NOT added to Rahim's balance).
  // Karim balance = 2500 - (36 * 50) = +700 Tk.
  // Total Deposits (4500) - Total Bazar (4000) = +500 Tk == Rahim (-200) + Karim (+700).
  const meals: MealRecord[] = [
    {
      id: '2026-12-01_rahim',
      messId: 'main',
      memberId: 'rahim',
      date: '2026-12-01',
      monthKey: '2026-12',
      dayMeal: 22,
      nightMeal: 22,
      updatedBy: 'rahim',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
    {
      id: '2026-12-01_karim',
      messId: 'main',
      memberId: 'karim',
      date: '2026-12-01',
      monthKey: '2026-12',
      dayMeal: 18,
      nightMeal: 18,
      updatedBy: 'karim',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
  ];
  const bazar: BazarRecord[] = [
    {
      id: 'b1',
      messId: 'main',
      memberId: 'rahim',
      memberName: 'রহিম',
      date: '2026-12-01',
      monthKey: '2026-12',
      amountPaisa: 50000, // 500 Tk spent from Joma
      description: 'মাছ ও সবজি',
      createdBy: 'rahim',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
    {
      id: 'b2',
      messId: 'main',
      memberId: 'karim',
      memberName: 'করিম',
      date: '2026-12-02',
      monthKey: '2026-12',
      amountPaisa: 350000, // 3500 Tk spent from Joma -> Total Bazar = 4000 Tk
      description: 'চাল ডাল তেল',
      createdBy: 'karim',
      createdAt: '2026-12-02T00:00:00Z',
      updatedAt: '2026-12-02T00:00:00Z',
    },
  ];
  const deposits: DepositRecord[] = [
    {
      id: 'd1',
      messId: 'main',
      memberId: 'rahim',
      memberName: 'রহিম',
      date: '2026-12-01',
      monthKey: '2026-12',
      amountPaisa: 200000, // 2000 Tk
      note: 'মাসিক জমা',
      createdBy: 'rahim',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
    {
      id: 'd2',
      messId: 'main',
      memberId: 'karim',
      memberName: 'করিম',
      date: '2026-12-01',
      monthKey: '2026-12',
      amountPaisa: 250000, // 2500 Tk
      note: 'মাসিক জমা',
      createdBy: 'karim',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
  ];

  const ledger = calculateMonthlyLedger({
    monthKey: '2026-12',
    members: sampleMembers,
    meals,
    bazar,
    deposits,
    adjustments: [],
  });

  assert.equal(ledger.totalMeals, 80);
  assert.equal(ledger.totalBazarPaisa, 400000);
  assert.equal(ledger.mealRatePaisa, 5000); // 50.00 Tk

  const rahimSummary = ledger.memberSummaries.find((s) => s.memberId === 'rahim')!;
  assert.equal(rahimSummary.depositsPaisa, 200000);
  assert.equal(rahimSummary.bazarPaisa, 50000);
  assert.equal(rahimSummary.mealExpensePaisa, 220000);
  assert.equal(rahimSummary.closingBalancePaisa, -20000); // 2000 - 2200 = -200 Tk

  const karimSummary = ledger.memberSummaries.find((s) => s.memberId === 'karim')!;
  assert.equal(karimSummary.closingBalancePaisa, 70000); // 2500 - 1800 = +700 Tk
});

test('Monthly balance carry-forward preserves negative closing balance into next month opening balance', () => {
  const decAccount: MonthlyAccount = {
    id: '2026-12',
    messId: 'main',
    monthKey: '2026-12',
    status: 'open',
    openingBalancesPaisa: { rahim: 0, karim: 0 },
    updatedAt: '2026-12-01T00:00:00Z',
  };

  // Rahim: 0 deposit, 0 bazar, 4 meals @ 50 Tk = 200 Tk expense => -200 Tk closing
  const ledgerDec = calculateMonthlyLedger({
    monthKey: '2026-12',
    members: sampleMembers,
    meals: [
      {
        id: 'm1',
        messId: 'main',
        memberId: 'rahim',
        date: '2026-12-01',
        monthKey: '2026-12',
        dayMeal: 2,
        nightMeal: 2,
        updatedBy: 'rahim',
        createdAt: '2026-12-01T00:00:00Z',
        updatedAt: '2026-12-01T00:00:00Z',
      },
    ],
    bazar: [
      {
        id: 'b1',
        messId: 'main',
        memberId: 'karim',
        memberName: 'করিম',
        date: '2026-12-01',
        monthKey: '2026-12',
        amountPaisa: 20000,
        description: 'সবজি',
        createdBy: 'karim',
        createdAt: '2026-12-01T00:00:00Z',
        updatedAt: '2026-12-01T00:00:00Z',
      },
    ],
    deposits: [],
    adjustments: [],
    monthlyAccount: decAccount,
  });

  const { closedAccount, nextMonthKey, nextMonthAccount } = buildMonthCloseCarryForward({
    monthKey: '2026-12',
    ledger: ledgerDec,
    existingAccount: decAccount,
    closedByUid: 'rahim',
    nowIso: '2026-12-31T23:59:00Z',
  });

  assert.equal(nextMonthKey, '2027-01');
  assert.equal(closedAccount.closingBalancesPaisa?.rahim, -20000);
  assert.equal(nextMonthAccount.openingBalancesPaisa.rahim, -20000);

  // Duplicate closing must throw
  assert.throws(() =>
    buildMonthCloseCarryForward({
      monthKey: '2026-12',
      ledger: ledgerDec,
      existingAccount: closedAccount,
      closedByUid: 'rahim',
      nowIso: '2027-01-01T00:00:00Z',
    })
  );

  // January: Rahim deposits 1000 Tk (100000 paisa), 0 meals so far => 800 Tk available
  const ledgerJan = calculateMonthlyLedger({
    monthKey: '2027-01',
    members: sampleMembers,
    meals: [],
    bazar: [],
    deposits: [
      {
        id: 'jan_d1',
        messId: 'main',
        memberId: 'rahim',
        memberName: 'রহিম',
        date: '2027-01-02',
        monthKey: '2027-01',
        amountPaisa: 100000,
        note: 'জানুয়ারি জমা',
        createdBy: 'rahim',
        createdAt: '2027-01-02T00:00:00Z',
        updatedAt: '2027-01-02T00:00:00Z',
      },
    ],
    adjustments: [],
    monthlyAccount: nextMonthAccount,
  });

  const rahimJan = ledgerJan.memberSummaries.find((s) => s.memberId === 'rahim')!;
  assert.equal(rahimJan.openingBalancePaisa, -20000);
  assert.equal(rahimJan.closingBalancePaisa, 80000); // 800 Tk
});

test('Meal deadline blocks member after deadline while allowing manager override', () => {
  const settings: MessSettings = {
    messName: 'সবুজবাগ মেস',
    managerUid: 'rahim',
    managerEmail: 'mgr@example.com',
    activeMonthKey: '2026-12',
    dayMealDeadlineHour: 10,
    nightMealDeadlineHour: 17,
    enforceMealDeadline: true,
    allowMemberPastDayEdit: false,
    updatedAt: '2026-12-01T00:00:00Z',
  };

  const afterDayDeadline = new Date(2026, 11, 4, 11, 30); // Dec 4, 11:30 AM
  const memberCheckToday = canEditMealSlot({
    role: 'member',
    targetMemberId: 'karim',
    currentUid: 'karim',
    targetDate: '2026-12-04',
    slot: 'day',
    monthStatus: 'open',
    settings,
    now: afterDayDeadline,
  });
  assert.equal(memberCheckToday.allowed, false);

  // Tomorrow's day meal must remain editable even after today's 10 AM deadline
  const memberCheckTomorrow = canEditMealSlot({
    role: 'member',
    targetMemberId: 'karim',
    currentUid: 'karim',
    targetDate: '2026-12-05',
    slot: 'day',
    monthStatus: 'open',
    settings,
    now: afterDayDeadline,
  });
  assert.equal(memberCheckTomorrow.allowed, true);

  // At 11:30 AM, day toggle switches to tomorrow while night toggle still targets today (cutoff 17:00)
  const dayTargetAfter10 = getEffectiveMealTargetDate({ slot: 'day', settings, now: afterDayDeadline });
  assert.equal(dayTargetAfter10.deadlinePassedForToday, true);
  assert.equal(dayTargetAfter10.targetDate, '2026-12-05');

  const nightTargetBefore17 = getEffectiveMealTargetDate({ slot: 'night', settings, now: afterDayDeadline });
  assert.equal(nightTargetBefore17.deadlinePassedForToday, false);
  assert.equal(nightTargetBefore17.targetDate, '2026-12-04');

  const afterNightDeadline = new Date(2026, 11, 4, 18, 0); // Dec 4, 6:00 PM
  const nightTargetAfter17 = getEffectiveMealTargetDate({ slot: 'night', settings, now: afterNightDeadline });
  assert.equal(nightTargetAfter17.deadlinePassedForToday, true);
  assert.equal(nightTargetAfter17.targetDate, '2026-12-05');

  const memberNightTodayAfter17 = canEditMealSlot({
    role: 'member',
    targetMemberId: 'karim',
    currentUid: 'karim',
    targetDate: '2026-12-04',
    slot: 'night',
    monthStatus: 'open',
    settings,
    now: afterNightDeadline,
  });
  assert.equal(memberNightTodayAfter17.allowed, false);

  const managerCheck = canEditMealSlot({
    role: 'manager',
    targetMemberId: 'karim',
    currentUid: 'rahim',
    targetDate: '2026-12-04',
    slot: 'day',
    monthStatus: 'open',
    settings,
    now: afterDayDeadline,
  });
  assert.equal(managerCheck.allowed, true);
});

test('Multi-member bazar entry counts total expense once and splits shopper credit without inflating balances', () => {
  const bazar: BazarRecord[] = [
    {
      id: 'b_group',
      messId: 'main',
      memberId: 'rahim',
      memberName: 'রহিম, করিম',
      memberIds: ['rahim', 'karim'],
      memberNames: ['রহিম', 'করিম'],
      date: '2026-12-04',
      monthKey: '2026-12',
      amountPaisa: 100000, // 1000 Tk spent together
      description: 'বড় বাজার (মাছ, মাংস, চাল)',
      createdBy: 'rahim',
      createdAt: '2026-12-04T10:00:00Z',
      updatedAt: '2026-12-04T10:00:00Z',
    },
  ];
  assert.equal(formatBazarShoppers(bazar[0]), 'রহিম, করিম');

  const ledger = calculateMonthlyLedger({
    monthKey: '2026-12',
    members: sampleMembers,
    meals: [],
    bazar,
    deposits: [],
    adjustments: [],
  });
  assert.equal(ledger.totalBazarPaisa, 100000);
  const rahim = ledger.memberSummaries.find((s) => s.memberId === 'rahim')!;
  const karim = ledger.memberSummaries.find((s) => s.memberId === 'karim')!;
  assert.equal(rahim.bazarPaisa, 50000);
  assert.equal(karim.bazarPaisa, 50000);
  assert.equal(rahim.closingBalancePaisa, 0);
  assert.equal(karim.closingBalancePaisa, 0);
});

test('Meal register matrix and CSV export include Bengali headers and daily totals', () => {
  const meals: MealRecord[] = [
    {
      id: '2026-12-01_rahim',
      messId: 'main',
      memberId: 'rahim',
      date: '2026-12-01',
      monthKey: '2026-12',
      dayMeal: 1,
      nightMeal: 1,
      updatedBy: 'rahim',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
    {
      id: '2026-12-01_karim',
      messId: 'main',
      memberId: 'karim',
      date: '2026-12-01',
      monthKey: '2026-12',
      dayMeal: 1,
      nightMeal: 0,
      updatedBy: 'karim',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
  ];
  const matrix = buildMealRegisterMatrix('2026-12', sampleMembers, meals);
  assert.equal(matrix.length, 31);
  assert.equal(matrix[0].dailyTotal, 3);
  assert.equal(matrix[0].cells.rahim.total, 2);

  const ledger = calculateMonthlyLedger({
    monthKey: '2026-12',
    members: sampleMembers,
    meals,
    bazar: [],
    deposits: [],
    adjustments: [],
  });

  const csv = buildMonthlyReportCsv({
    messName: 'সবুজবাগ মেস',
    monthKey: '2026-12',
    ledger,
    members: sampleMembers,
    meals,
    bazar: [],
    deposits: [],
    adjustments: [],
  });
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('মিল নম্বর রেজিস্টার'));
  assert.ok(csv.includes('নিট জমা (জের+নতুন জমা)'));
  assert.ok(csv.includes('রহিম'));
});

test('Feast day matcher triggers festive state only on matching date', () => {
  const feasts: FeastDay[] = [
    {
      id: '2026-12-04',
      messId: 'main',
      date: '2026-12-04',
      title: 'ফিস্ট ডে',
      note: 'কাচ্চি বিরিয়ানি ও বোরহানি',
      createdBy: 'rahim',
      createdAt: '2026-12-03T12:00:00Z',
    },
    {
      id: '2026-12-16',
      messId: 'main',
      date: '2026-12-16',
      title: 'বিজয় দিবস ভোজ',
      note: '',
      createdBy: 'rahim',
      createdAt: '2026-12-03T12:00:00Z',
    },
  ];

  const todayFeast = getActiveFeastForDate(feasts, '2026-12-04');
  assert.ok(todayFeast);
  assert.equal(todayFeast.title, 'ফিস্ট ডে');
  assert.equal(getActiveFeastForDate(feasts, '2026-12-05'), null);
});

test('Targeted and broadcast notices filter accurately per member', () => {
  const notices: MessNotice[] = [
    {
      id: 'n_all',
      messId: 'main',
      category: 'others',
      audienceType: 'all',
      targetMemberIds: [],
      targetMemberNames: [],
      note: 'রাত ১০টার মধ্যে মেসের গেট বন্ধ হবে।',
      createdBy: 'rahim',
      createdByName: 'রহিম',
      createdAt: '2026-12-04T08:00:00Z',
    },
    {
      id: 'n_bazar_multi',
      messId: 'main',
      category: 'bazar_koren',
      audienceType: 'selected',
      targetMemberIds: ['karim', 'hasan'],
      targetMemberNames: ['করিম', 'হাসান'],
      note: 'আজ ২ কেজি রুই মাছ ও আলু আনবেন।',
      createdBy: 'rahim',
      createdByName: 'রহিম',
      createdAt: '2026-12-04T09:00:00Z',
    },
    {
      id: 'n_single',
      messId: 'main',
      category: 'others',
      audienceType: 'selected',
      targetMemberIds: ['tarek'],
      targetMemberNames: ['তারেক'],
      note: 'বকেয়া জমা পরিশোধ করুন।',
      createdBy: 'rahim',
      createdByName: 'রহিম',
      createdAt: '2026-12-04T10:00:00Z',
    },
  ];

  const karimNotices = getVisibleNoticesForMember(notices, 'karim');
  assert.deepEqual(karimNotices.map((n) => n.id), ['n_bazar_multi', 'n_all']);

  const tarekNotices = getVisibleNoticesForMember(notices, 'tarek');
  assert.deepEqual(tarekNotices.map((n) => n.id), ['n_single', 'n_all']);

  const rahimNotices = getVisibleNoticesForMember(notices, 'rahim');
  assert.deepEqual(rahimNotices.map((n) => n.id), ['n_all']);
});

test('Manager initialBalancePaisa is not shadowed by initial 0 placeholder and adds up in Net Joma', () => {
  const nafizManager: UserMember = {
    id: 'nafiz_uid',
    uid: 'nafiz_uid',
    username: 'nafiz',
    name: 'নাফিজ',
    role: 'manager',
    isActive: true,
    initialBalancePaisa: 65000, // +650 Tk previous jer set on profile
    messId: 'main',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  };
  const memberOther: UserMember = {
    id: 'karim_uid',
    uid: 'karim_uid',
    username: 'karim',
    name: 'করিম',
    role: 'member',
    isActive: true,
    initialBalancePaisa: -20000, // -200 Tk previous due
    messId: 'main',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  };

  // Legacy initial setup doc had `{ nafiz_uid: 0 }` and no closed prior month
  const decOpenAccount: MonthlyAccount = {
    id: '2026-12',
    messId: 'main',
    monthKey: '2026-12',
    status: 'open',
    openingBalancesPaisa: { nafiz_uid: 0 },
    updatedAt: '2026-12-01T00:00:00Z',
  };

  const deposits: DepositRecord[] = [
    {
      id: 'd_nafiz',
      messId: 'main',
      memberId: 'nafiz_uid',
      memberName: 'নাফিজ',
      date: '2026-12-02',
      monthKey: '2026-12',
      amountPaisa: 150000, // +1500 Tk new deposit
      note: 'ডিসেম্বর জমা',
      createdBy: 'nafiz_uid',
      createdAt: '2026-12-02T09:00:00Z',
      updatedAt: '2026-12-02T09:00:00Z',
    },
    {
      id: 'd_karim',
      messId: 'main',
      memberId: 'karim_uid',
      memberName: 'করিম',
      date: '2026-12-02',
      monthKey: '2026-12',
      amountPaisa: 100000, // +1000 Tk new deposit
      note: 'ডিসেম্বর জমা',
      createdBy: 'nafiz_uid',
      createdAt: '2026-12-02T09:00:00Z',
      updatedAt: '2026-12-02T09:00:00Z',
    },
  ];

  const ledger = calculateMonthlyLedger({
    monthKey: '2026-12',
    members: [nafizManager, memberOther],
    meals: [],
    bazar: [],
    deposits,
    adjustments: [],
    monthlyAccount: decOpenAccount,
    previousMonthAccount: resolvePreviousMonthAccount([decOpenAccount], '2026-12'),
  });

  const nafizSummary = ledger.memberSummaries.find((s) => s.memberId === 'nafiz_uid')!;
  assert.equal(nafizSummary.openingBalancePaisa, 65000);
  assert.equal(nafizSummary.depositsPaisa, 150000);
  assert.equal(nafizSummary.netJomaPaisa, 215000); // 650 + 1500 = 2150 Tk
  assert.equal(nafizSummary.closingBalancePaisa, 215000);

  const karimSummary = ledger.memberSummaries.find((s) => s.memberId === 'karim_uid')!;
  assert.equal(karimSummary.openingBalancePaisa, -20000);
  assert.equal(karimSummary.netJomaPaisa, 80000); // -200 + 1000 = +800 Tk

  assert.equal(ledger.totalOpeningBalancePaisa, 45000);
  assert.equal(ledger.totalDepositsPaisa, 250000);
  assert.equal(ledger.totalNetJomaPaisa, 295000);

  // When a prior month WAS closed with 0 balance, do NOT resurrect Month 1 initialBalancePaisa
  const novClosedZero: MonthlyAccount = {
    id: '2026-11',
    messId: 'main',
    monthKey: '2026-11',
    status: 'closed',
    openingBalancesPaisa: { nafiz_uid: 65000 },
    closingBalancesPaisa: { nafiz_uid: 0, karim_uid: -20000 },
    updatedAt: '2026-11-30T23:59:00Z',
  };
  const ledgerAfterClosedZero = calculateMonthlyLedger({
    monthKey: '2026-12',
    members: [nafizManager, memberOther],
    meals: [],
    bazar: [],
    deposits,
    adjustments: [],
    monthlyAccount: decOpenAccount,
    previousMonthAccount: resolvePreviousMonthAccount([novClosedZero, decOpenAccount], '2026-12'),
  });
  const nafizAfterClose = ledgerAfterClosedZero.memberSummaries.find((s) => s.memberId === 'nafiz_uid')!;
  assert.equal(nafizAfterClose.openingBalancePaisa, 0);
  assert.equal(nafizAfterClose.netJomaPaisa, 150000);
});

test('Default-ON meals resolve active members ON by default and honor MealOffRange & timestamp precedence', () => {
  const newMember: UserMember = {
    id: 'm_new',
    uid: 'm_new',
    username: 'mnew',
    name: 'নতুন সদস্য',
    role: 'member',
    isActive: true,
    initialBalancePaisa: 0,
    messId: 'main',
    createdAt: '2026-12-03T08:00:00Z',
    updatedAt: '2026-12-03T08:00:00Z',
  };
  const inactiveMember: UserMember = {
    ...newMember,
    id: 'm_off',
    uid: 'm_off',
    username: 'moff',
    name: 'নিষ্ক্রিয়',
    isActive: false,
    createdAt: '2026-11-01T00:00:00Z',
  };

  // Active member defaults to 1+1 on and after createdAt, 0 before createdAt
  const beforeJoin = resolveMemberMealForDate({
    member: newMember,
    date: '2026-12-02',
    meals: [],
    defaultOnEnabled: true,
    allowFutureDefault: true,
  });
  assert.equal(beforeJoin.total, 0);

  const onDec5 = resolveMemberMealForDate({
    member: newMember,
    date: '2026-12-05',
    meals: [],
    defaultOnEnabled: true,
    allowFutureDefault: true,
  });
  assert.equal(onDec5.dayMeal, 1);
  assert.equal(onDec5.nightMeal, 1);
  assert.equal(onDec5.total, 2);

  // Inactive member stays 0
  const inactiveRes = resolveMemberMealForDate({
    member: inactiveMember,
    date: '2026-12-05',
    meals: [],
    defaultOnEnabled: true,
    allowFutureDefault: true,
  });
  assert.equal(inactiveRes.total, 0);

  // Scheduled OFF range suppresses covered slot(s), including selective day-only OFF
  const rangeDayOnly: MealOffRange = {
    id: 'off_1',
    messId: 'main',
    memberId: 'm_new',
    memberName: 'নতুন সদস্য',
    startDate: '2026-12-06',
    endDate: '2026-12-10',
    dayOff: true,
    nightOff: false,
    note: 'অফিস ট্যুর',
    createdBy: 'm_new',
    createdAt: '2026-12-05T10:00:00Z',
    updatedAt: '2026-12-05T10:00:00Z',
  };
  const dec7Selective = resolveMemberMealForDate({
    member: newMember,
    date: '2026-12-07',
    meals: [],
    mealOffRanges: [rangeDayOnly],
    defaultOnEnabled: true,
    allowFutureDefault: true,
  });
  assert.equal(dec7Selective.dayMeal, 0);
  assert.equal(dec7Selective.nightMeal, 1);
  assert.ok(dec7Selective.dayOffByRange);
  assert.equal(dec7Selective.nightOffByRange, null);

  // Older explicit MealRecord is overridden by newer MealOffRange
  const olderMeal: MealRecord = {
    id: '2026-12-07_m_new',
    messId: 'main',
    memberId: 'm_new',
    date: '2026-12-07',
    monthKey: '2026-12',
    dayMeal: 2,
    nightMeal: 1,
    updatedBy: 'm_new',
    createdAt: '2026-12-05T09:00:00Z',
    updatedAt: '2026-12-05T09:00:00Z',
  };
  const overriddenByNewerRange = resolveMemberMealForDate({
    member: newMember,
    date: '2026-12-07',
    meals: [olderMeal],
    mealOffRanges: [rangeDayOnly],
    defaultOnEnabled: true,
    allowFutureDefault: true,
  });
  assert.equal(overriddenByNewerRange.dayMeal, 0);
  assert.equal(overriddenByNewerRange.nightMeal, 1);

  // Newer explicit MealRecord overrides an older MealOffRange
  const newerMealOverride: MealRecord = {
    ...olderMeal,
    updatedAt: '2026-12-05T11:00:00Z',
  };
  const overriddenByNewerMeal = resolveMemberMealForDate({
    member: newMember,
    date: '2026-12-07',
    meals: [newerMealOverride],
    mealOffRanges: [rangeDayOnly],
    defaultOnEnabled: true,
    allowFutureDefault: true,
  });
  assert.equal(overriddenByNewerMeal.dayMeal, 2);
  assert.equal(overriddenByNewerMeal.nightMeal, 1);
  assert.equal(overriddenByNewerMeal.dayOffByRange, null);
});

test('Monthly ledger and carry-forward accrue default-ON meals up to defaultOnUpToDate minus OFF ranges', () => {
  const offRange: MealOffRange = {
    id: 'off_karim',
    messId: 'main',
    memberId: 'karim',
    memberName: 'করিম',
    startDate: '2026-12-03',
    endDate: '2026-12-04',
    dayOff: true,
    nightOff: true,
    note: 'ছুটি',
    createdBy: 'karim',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  };

  // Up to Dec 5: Rahim gets 5 * 2 = 10 meals. Karim has Dec 3 & 4 OFF -> 3 * 2 = 6 meals.
  const ledger = calculateMonthlyLedger({
    monthKey: '2026-12',
    members: sampleMembers,
    meals: [],
    bazar: [
      {
        id: 'b_dec',
        messId: 'main',
        memberId: 'rahim',
        memberName: 'রহিম',
        date: '2026-12-05',
        monthKey: '2026-12',
        amountPaisa: 160000, // 1600 Tk
        description: 'বাজার',
        createdBy: 'rahim',
        createdAt: '2026-12-05T08:00:00Z',
        updatedAt: '2026-12-05T08:00:00Z',
      },
    ],
    deposits: [],
    adjustments: [],
    mealOffRanges: [offRange],
    defaultOnUpToDate: '2026-12-05',
  });

  assert.equal(ledger.totalMeals, 16);
  assert.equal(ledger.mealRatePaisa, 10000); // 1600 / 16 = 100 Tk
  assert.equal(ledger.memberSummaries.find((s) => s.memberId === 'rahim')?.totalMeals, 10);
  assert.equal(ledger.memberSummaries.find((s) => s.memberId === 'karim')?.totalMeals, 6);

  const matrix = buildMealRegisterMatrix('2026-12', sampleMembers, [], {
    mealOffRanges: [offRange],
    defaultOnEnabled: true,
    defaultOnUpToDate: '2026-12-05',
  });
  // Dec 3 (index 2): Rahim=2, Karim=0 -> total 2
  assert.equal(matrix[2].dailyTotal, 2);
  // Future Dec 6 (index 5): not auto-accrued in matrix -> 0
  assert.equal(matrix[5].dailyTotal, 0);

  // Month close persists defaultOnEndDate so post-close reads yield identical totals
  const { closedAccount } = buildMonthCloseCarryForward({
    monthKey: '2026-12',
    ledger,
    existingAccount: null,
    closedByUid: 'rahim',
    nowIso: '2026-12-05T23:59:00Z',
    defaultOnEndDate: '2026-12-05',
  });
  assert.equal(closedAccount.defaultOnEndDate, '2026-12-05');
  assert.equal(
    resolveEffectiveDefaultEndDate({ monthlyAccount: closedAccount, todayStr: '2026-12-20' }),
    '2026-12-05'
  );

  const reEvaluated = calculateMonthlyLedger({
    monthKey: '2026-12',
    members: sampleMembers,
    meals: [],
    bazar: [
      {
        id: 'b_dec',
        messId: 'main',
        memberId: 'rahim',
        memberName: 'রহিম',
        date: '2026-12-05',
        monthKey: '2026-12',
        amountPaisa: 160000,
        description: 'বাজার',
        createdBy: 'rahim',
        createdAt: '2026-12-05T08:00:00Z',
        updatedAt: '2026-12-05T08:00:00Z',
      },
    ],
    deposits: [],
    adjustments: [],
    monthlyAccount: closedAccount,
    mealOffRanges: [offRange],
    defaultOnUpToDate: '2026-12-20',
  });
  assert.equal(reEvaluated.totalMeals, 16);
});
