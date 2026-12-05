import type {
  AdjustmentRecord,
  BazarRecord,
  DepositRecord,
  FeastDay,
  MealOffRange,
  MealRecord,
  MemberMonthlySummary,
  MessNotice,
  MessSettings,
  MonthlyAccount,
  MonthlyLedgerSummary,
  UserMember,
} from '../types/mess';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

export const BN_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
] as const;

const BN_MONTHS_SHORT = [
  'জানু',
  'ফেব',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগ',
  'সেপ্টে',
  'অক্টো',
  'নভে',
  'ডিসে',
] as const;

export function toBengaliDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

/**
 * Converts Taka input (string or number) to integer Poisha (1 Taka = 100 Poisha).
 */
export function takaToPaisa(taka: number | string): number {
  const num = typeof taka === 'string' ? Number(taka.trim()) : taka;
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

/**
 * Formats integer Poisha as Bengali Taka string, e.g. 200000 -> "৳২,০০০" or 4839 -> "৳৪৮.৩৯".
 */
export function formatTakaFromPaisa(
  paisa: number,
  options: { showDecimals?: boolean; signed?: boolean } = {}
): string {
  const { showDecimals = false, signed = false } = options;
  const roundedPaisa = Math.round(paisa);
  const sign = roundedPaisa < 0 ? '-' : signed && roundedPaisa > 0 ? '+' : '';
  const absPaisa = Math.abs(roundedPaisa);

  const wholeTaka = Math.floor(absPaisa / 100);
  const remPaisa = absPaisa % 100;

  let displayWhole = wholeTaka;
  let decPart = '';

  if (showDecimals || remPaisa !== 0) {
    const padded = String(remPaisa).padStart(2, '0');
    decPart = `.${toBengaliDigits(padded)}`;
  } else {
    displayWhole = Math.round(absPaisa / 100);
  }

  // Indian/Bengali comma grouping: 1,23,456
  const formattedWhole = formatBengaliCommaNumber(displayWhole);
  return `${sign}৳${formattedWhole}${decPart}`;
}

export function formatBengaliCommaNumber(num: number): string {
  const abs = Math.abs(Math.trunc(num));
  const str = String(abs);
  if (str.length <= 3) {
    return (num < 0 ? '-' : '') + toBengaliDigits(str);
  }
  const lastThree = str.slice(-3);
  const rest = str.slice(0, -3);
  const groupedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return (num < 0 ? '-' : '') + toBengaliDigits(`${groupedRest},${lastThree}`);
}

export function formatMonthYearBn(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const monthIdx = Number(monthStr) - 1;
  const monthName = BN_MONTHS[monthIdx] ?? monthStr;
  return `${monthName} ${toBengaliDigits(yearStr)}`;
}

export function formatDateBn(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  if (!y || !m || !d) return dateStr;
  const monthName = BN_MONTHS_SHORT[Number(m) - 1] ?? m;
  return `${toBengaliDigits(Number(d))} ${monthName} ${toBengaliDigits(y)}`;
}

export function formatShortDateBn(dateStr: string): string {
  const [, m, d] = dateStr.split('-');
  if (!m || !d) return dateStr;
  const monthName = BN_MONTHS_SHORT[Number(m) - 1] ?? m;
  return `${toBengaliDigits(Number(d))} ${monthName}`;
}

export function getTodayDateStr(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTomorrowDateStr(now: Date = new Date()): string {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return getTodayDateStr(next);
}

export function getYesterdayDateStr(base: string | Date = new Date()): string {
  if (typeof base === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(base)) {
    const [y, m, d] = base.split('-').map(Number);
    return getTodayDateStr(new Date(y, m - 1, d - 1));
  }
  const ref = base instanceof Date ? base : new Date();
  return getTodayDateStr(new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - 1));
}

export function isoToLocalDateStr(iso?: string): string {
  if (!iso) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso.slice(0, 10);
  return getTodayDateStr(parsed);
}

export function getMonthsInDateRange(startDate: string, endDate: string): string[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) return [];
  if (startDate > endDate) return [];
  const startMonth = startDate.slice(0, 7);
  const endMonth = endDate.slice(0, 7);
  const months: string[] = [];
  let cursor = startMonth;
  let guard = 0;
  while (cursor <= endMonth && guard < 36) {
    months.push(cursor);
    cursor = getNextMonthKey(cursor);
    guard += 1;
  }
  return months;
}

export function formatDeadlineHourBn(hour: number): string {
  const h = Math.min(23, Math.max(0, Math.round(hour)));
  if (h === 0) return 'রাত ১২:০০';
  if (h >= 1 && h <= 4) return `রাত ${toBengaliDigits(h)}:০০`;
  if (h >= 5 && h <= 11) return `সকাল ${toBengaliDigits(h)}:০০`;
  if (h === 12) return 'দুপুর ১২:০০';
  if (h >= 13 && h <= 15) return `দুপুর ${toBengaliDigits(h - 12)}:০০`;
  if (h >= 16 && h <= 17) return `বিকাল ${toBengaliDigits(h - 12)}:০০`;
  if (h >= 18 && h <= 19) return `সন্ধ্যা ${toBengaliDigits(h - 12)}:০০`;
  return `রাত ${toBengaliDigits(h - 12)}:০০`;
}

export function formatBazarShoppers(item: Pick<BazarRecord, 'memberName' | 'memberNames'>): string {
  if (item.memberNames && item.memberNames.length > 0) {
    return item.memberNames.join(', ');
  }
  return item.memberName;
}

export function getMonthKeyFromDate(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function getNextMonthKey(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (m === 12) return `${y + 1}-01`;
  return `${y}-${String(m + 1).padStart(2, '0')}`;
}

export function getPrevMonthKey(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (m === 1) return `${y - 1}-12`;
  return `${y}-${String(m - 1).padStart(2, '0')}`;
}

export function getDaysInMonth(monthKey: string): string[] {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return [];
  const count = new Date(y, m, 0).getDate();
  const days: string[] = [];
  for (let d = 1; d <= count; d++) {
    days.push(`${monthKey}-${String(d).padStart(2, '0')}`);
  }
  return days;
}

export function resolvePreviousMonthAccount(
  monthlyAccounts: MonthlyAccount[],
  monthKey: string
): MonthlyAccount | null {
  const prevKey = getPrevMonthKey(monthKey);
  return monthlyAccounts.find((a) => a.monthKey === prevKey) ?? null;
}

export interface ResolvedMealState {
  dayMeal: number;
  nightMeal: number;
  total: number;
  dayOffByRange: MealOffRange | null;
  nightOffByRange: MealOffRange | null;
}

/**
 * Resolves a member's effective day & night meal counts on a given date:
 * - Active members default to ON (1 day, 1 night) once active/joined (within date bounds),
 * - Scheduled MealOffRanges turn covered slots OFF (0) unless a newer explicit MealRecord toggled them back ON,
 * - Explicit MealRecords override defaults (or stay overridden by newer MealOffRanges).
 */
export function resolveMemberMealForDate(params: {
  member: Pick<UserMember, 'uid' | 'isActive' | 'createdAt'>;
  date: string;
  meals: MealRecord[];
  mealOffRanges?: MealOffRange[];
  defaultOnEnabled?: boolean;
  defaultOnUpToDate?: string;
  allowFutureDefault?: boolean;
}): ResolvedMealState {
  const {
    member,
    date,
    meals,
    mealOffRanges,
    defaultOnEnabled = false,
    defaultOnUpToDate,
    allowFutureDefault = false,
  } = params;

  const rec = meals.find((m) => m.date === date && m.memberId === member.uid);
  const matchingRanges = (mealOffRanges ?? [])
    .filter((r) => r.memberId === member.uid && r.startDate <= date && date <= r.endDate)
    .sort((a, b) => (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt));

  const latestDayRange = matchingRanges.find((r) => r.dayOff) ?? null;
  const latestNightRange = matchingRanges.find((r) => r.nightOff) ?? null;

  const memberCreatedDate = isoToLocalDateStr(member.createdAt);
  const withinTenure = !memberCreatedDate || date >= memberCreatedDate;
  const withinUpperBound = allowFutureDefault || !defaultOnUpToDate || date <= defaultOnUpToDate;
  const canDefaultOn = Boolean(defaultOnEnabled && member.isActive && withinTenure && withinUpperBound);

  const recTime = rec ? rec.updatedAt || rec.createdAt || '' : '';
  const dayRangeTime = latestDayRange ? latestDayRange.updatedAt || latestDayRange.createdAt || '' : '';
  const nightRangeTime = latestNightRange ? latestNightRange.updatedAt || latestNightRange.createdAt || '' : '';

  let dayMeal: number;
  let dayOffByRange: MealOffRange | null = null;
  if (latestDayRange && (!rec || dayRangeTime >= recTime)) {
    dayMeal = 0;
    dayOffByRange = latestDayRange;
  } else if (rec) {
    dayMeal = Math.max(0, Math.round(rec.dayMeal));
  } else {
    dayMeal = canDefaultOn ? 1 : 0;
  }

  let nightMeal: number;
  let nightOffByRange: MealOffRange | null = null;
  if (latestNightRange && (!rec || nightRangeTime >= recTime)) {
    nightMeal = 0;
    nightOffByRange = latestNightRange;
  } else if (rec) {
    nightMeal = Math.max(0, Math.round(rec.nightMeal));
  } else {
    nightMeal = canDefaultOn ? 1 : 0;
  }

  return {
    dayMeal,
    nightMeal,
    total: dayMeal + nightMeal,
    dayOffByRange,
    nightOffByRange,
  };
}

export function resolveEffectiveDefaultEndDate(params: {
  monthStatus?: 'open' | 'closed';
  monthlyAccount?: MonthlyAccount | null;
  todayStr?: string;
}): string | undefined {
  const { monthStatus, monthlyAccount, todayStr = getTodayDateStr() } = params;
  const status = monthStatus ?? monthlyAccount?.status ?? 'open';
  if (status === 'closed') {
    return monthlyAccount?.defaultOnEndDate;
  }
  return todayStr;
}

/**
 * Pure integer accounting engine for a single month.
 * Ensures zero floating-point drift by computing all monetary totals in integer Poisha.
 */
export function calculateMonthlyLedger(params: {
  monthKey: string;
  members: UserMember[];
  meals: MealRecord[];
  bazar: BazarRecord[];
  deposits: DepositRecord[];
  adjustments: AdjustmentRecord[];
  monthlyAccount?: MonthlyAccount | null;
  previousMonthAccount?: MonthlyAccount | null;
  mealOffRanges?: MealOffRange[];
  defaultOnUpToDate?: string;
}): MonthlyLedgerSummary {
  const {
    monthKey,
    members,
    meals,
    bazar,
    deposits,
    adjustments,
    monthlyAccount,
    previousMonthAccount,
    mealOffRanges,
    defaultOnUpToDate,
  } = params;

  const openingMap = monthlyAccount?.openingBalancesPaisa ?? {};
  const monthMeals = meals.filter((m) => m.monthKey === monthKey);
  const monthBazar = bazar.filter((b) => b.monthKey === monthKey);
  const monthDeposits = deposits.filter((d) => d.monthKey === monthKey);
  const monthAdjustments = adjustments.filter((a) => a.monthKey === monthKey);

  // Sum totals across explicit records + optional default-ON/OFF range resolution
  let totalDayMeals = 0;
  let totalNightMeals = 0;
  const memberMealTotals = new Map<string, { day: number; night: number }>();

  const effectiveDefaultUpTo =
    monthlyAccount?.status === 'closed'
      ? monthlyAccount.defaultOnEndDate
      : defaultOnUpToDate;

  const hasOffRanges = Boolean(mealOffRanges && mealOffRanges.length > 0);

  if (effectiveDefaultUpTo || hasOffRanges) {
    const days = getDaysInMonth(monthKey);
    const knownMemberIds = new Set(members.map((m) => m.uid));
    const monthMealMap = new Map<string, MealRecord>();
    for (const m of monthMeals) {
      monthMealMap.set(`${m.date}_${m.memberId}`, m);
      if (!knownMemberIds.has(m.memberId)) {
        const day = Math.max(0, Math.round(m.dayMeal));
        const night = Math.max(0, Math.round(m.nightMeal));
        totalDayMeals += day;
        totalNightMeals += night;
        const prev = memberMealTotals.get(m.memberId) ?? { day: 0, night: 0 };
        memberMealTotals.set(m.memberId, { day: prev.day + day, night: prev.night + night });
      }
    }

    for (const date of days) {
      const dayDefaultEnabled = Boolean(effectiveDefaultUpTo && date <= effectiveDefaultUpTo);
      for (const member of members) {
        const rec = monthMealMap.get(`${date}_${member.uid}`);
        if (!dayDefaultEnabled && !rec) continue;
        const resolved = resolveMemberMealForDate({
          member,
          date,
          meals: rec ? [rec] : [],
          mealOffRanges,
          defaultOnEnabled: dayDefaultEnabled,
          defaultOnUpToDate: effectiveDefaultUpTo,
          allowFutureDefault: false,
        });
        if (resolved.dayMeal > 0 || resolved.nightMeal > 0 || rec) {
          totalDayMeals += resolved.dayMeal;
          totalNightMeals += resolved.nightMeal;
          const prev = memberMealTotals.get(member.uid) ?? { day: 0, night: 0 };
          memberMealTotals.set(member.uid, {
            day: prev.day + resolved.dayMeal,
            night: prev.night + resolved.nightMeal,
          });
        }
      }
    }
  } else {
    for (const meal of monthMeals) {
      const day = Math.max(0, Math.round(meal.dayMeal));
      const night = Math.max(0, Math.round(meal.nightMeal));
      totalDayMeals += day;
      totalNightMeals += night;
      const prev = memberMealTotals.get(meal.memberId) ?? { day: 0, night: 0 };
      memberMealTotals.set(meal.memberId, { day: prev.day + day, night: prev.night + night });
    }
  }

  const totalMeals = totalDayMeals + totalNightMeals;

  let totalBazarPaisa = 0;
  const memberBazarTotals = new Map<string, number>();
  for (const item of monthBazar) {
    const amt = Math.round(item.amountPaisa);
    totalBazarPaisa += amt;
    const shopperIds =
      item.memberIds && item.memberIds.length > 0
        ? Array.from(new Set(item.memberIds.filter(Boolean)))
        : [item.memberId];
    if (shopperIds.length <= 1) {
      const uid = shopperIds[0] ?? item.memberId;
      memberBazarTotals.set(uid, (memberBazarTotals.get(uid) ?? 0) + amt);
    } else {
      const baseShare = Math.floor(amt / shopperIds.length);
      const remainder = amt - baseShare * shopperIds.length;
      shopperIds.forEach((uid, idx) => {
        const share = baseShare + (idx === 0 ? remainder : 0);
        memberBazarTotals.set(uid, (memberBazarTotals.get(uid) ?? 0) + share);
      });
    }
  }

  let totalDepositsPaisa = 0;
  const memberDepositTotals = new Map<string, number>();
  for (const dep of monthDeposits) {
    const amt = Math.round(dep.amountPaisa);
    totalDepositsPaisa += amt;
    memberDepositTotals.set(dep.memberId, (memberDepositTotals.get(dep.memberId) ?? 0) + amt);
  }

  let totalAdjustmentsPaisa = 0;
  const memberAdjustmentTotals = new Map<string, number>();
  for (const adj of monthAdjustments) {
    const amt = Math.round(adj.amountPaisa);
    totalAdjustmentsPaisa += amt;
    memberAdjustmentTotals.set(adj.memberId, (memberAdjustmentTotals.get(adj.memberId) ?? 0) + amt);
  }

  const mealRatePaisa = totalMeals > 0 ? Math.round(totalBazarPaisa / totalMeals) : 0;

  const resolveOpeningBalancePaisa = (member: UserMember): number => {
    const hasClosedPrevEntry =
      previousMonthAccount?.status === 'closed' &&
      previousMonthAccount.closingBalancesPaisa?.[member.uid] !== undefined;
    const rawOpening = openingMap[member.uid];
    const initialBal = Math.round(member.initialBalancePaisa ?? 0);

    if (rawOpening !== undefined) {
      // Guard against initial setup placeholder `{ [managerUid]: 0 }` shadowing manager's initialBalancePaisa
      if (rawOpening === 0 && !hasClosedPrevEntry && initialBal !== 0) {
        return initialBal;
      }
      return Math.round(rawOpening);
    }

    if (hasClosedPrevEntry) {
      return Math.round(previousMonthAccount!.closingBalancesPaisa![member.uid]);
    }

    return initialBal;
  };

  // Include all active members plus any inactive member who has transactions/opening balance in this month
  const participatingMembers = members.filter((m) => {
    const hasMeals = memberMealTotals.has(m.uid);
    const hasBazar = memberBazarTotals.has(m.uid);
    const hasDeposits = memberDepositTotals.has(m.uid);
    const hasAdj = memberAdjustmentTotals.has(m.uid);
    const hasOpening = resolveOpeningBalancePaisa(m) !== 0;
    return m.isActive || hasMeals || hasBazar || hasDeposits || hasAdj || hasOpening;
  });

  let totalOpeningBalancePaisa = 0;

  const memberSummaries: MemberMonthlySummary[] = participatingMembers.map((member) => {
    const mealCounts = memberMealTotals.get(member.uid) ?? { day: 0, night: 0 };
    const indTotalMeals = mealCounts.day + mealCounts.night;
    const openingBalancePaisa = resolveOpeningBalancePaisa(member);
    totalOpeningBalancePaisa += openingBalancePaisa;
    const depositsPaisa = memberDepositTotals.get(member.uid) ?? 0;
    const netJomaPaisa = openingBalancePaisa + depositsPaisa;
    const bazarPaisa = memberBazarTotals.get(member.uid) ?? 0;
    const adjustmentsPaisa = memberAdjustmentTotals.get(member.uid) ?? 0;

    // Multiply before dividing in integer space to avoid cumulative rate rounding error
    const mealExpensePaisa =
      totalMeals > 0 ? Math.round((indTotalMeals * totalBazarPaisa) / totalMeals) : 0;

    // Bazar is spent from the mess Joma fund, so it is NOT added to the member's balance;
    // meal expenses (khoroch) are subtracted from Net Joma (opening balance + new deposits).
    const closingBalancePaisa = netJomaPaisa - mealExpensePaisa + adjustmentsPaisa;

    return {
      memberId: member.uid,
      memberName: member.name,
      isActive: member.isActive,
      role: member.role,
      dayMeals: mealCounts.day,
      nightMeals: mealCounts.night,
      totalMeals: indTotalMeals,
      openingBalancePaisa,
      depositsPaisa,
      netJomaPaisa,
      bazarPaisa,
      mealExpensePaisa,
      adjustmentsPaisa,
      closingBalancePaisa,
    };
  });

  const totalNetJomaPaisa = totalOpeningBalancePaisa + totalDepositsPaisa;

  return {
    monthKey,
    status: monthlyAccount?.status ?? 'open',
    totalDayMeals,
    totalNightMeals,
    totalMeals,
    totalBazarPaisa,
    totalOpeningBalancePaisa,
    totalDepositsPaisa,
    totalNetJomaPaisa,
    totalAdjustmentsPaisa,
    mealRatePaisa,
    memberSummaries,
  };
}

/**
 * Prepares the closed month snapshot and the next month's carried-forward opening balances.
 * Prevents duplicate closing by throwing an error if the month is already closed.
 */
export function buildMonthCloseCarryForward(params: {
  monthKey: string;
  ledger: MonthlyLedgerSummary;
  existingAccount?: MonthlyAccount | null;
  existingNextAccount?: MonthlyAccount | null;
  closedByUid: string;
  nowIso: string;
  defaultOnEndDate?: string;
}): {
  closedAccount: MonthlyAccount;
  nextMonthKey: string;
  nextMonthAccount: MonthlyAccount;
} {
  const { monthKey, ledger, existingAccount, existingNextAccount, closedByUid, nowIso, defaultOnEndDate } = params;

  if (existingAccount?.status === 'closed') {
    throw new Error('এই মাসের হিসাব ইতিমধ্যেই ক্লোজ করা হয়েছে।');
  }

  const openingBalancesPaisa: Record<string, number> = {};
  const closingBalancesPaisa: Record<string, number> = {};

  for (const summary of ledger.memberSummaries) {
    openingBalancesPaisa[summary.memberId] = summary.openingBalancePaisa;
    closingBalancesPaisa[summary.memberId] = summary.closingBalancePaisa;
  }

  const closedAccount: MonthlyAccount = {
    id: monthKey,
    messId: 'main',
    monthKey,
    status: 'closed',
    openingBalancesPaisa,
    closingBalancesPaisa,
    totalMeals: ledger.totalMeals,
    totalDayMeals: ledger.totalDayMeals,
    totalNightMeals: ledger.totalNightMeals,
    totalBazarPaisa: ledger.totalBazarPaisa,
    totalDepositsPaisa: ledger.totalDepositsPaisa,
    mealRatePaisa: ledger.mealRatePaisa,
    ...(defaultOnEndDate ? { defaultOnEndDate } : {}),
    closedAt: nowIso,
    closedBy: closedByUid,
    updatedAt: nowIso,
  };

  const nextMonthKey = getNextMonthKey(monthKey);
  const nextMonthAccount: MonthlyAccount = {
    id: nextMonthKey,
    messId: 'main',
    monthKey: nextMonthKey,
    status: existingNextAccount?.status ?? 'open',
    openingBalancesPaisa: { ...closingBalancesPaisa },
    ...(existingNextAccount?.closingBalancesPaisa
      ? { closingBalancesPaisa: existingNextAccount.closingBalancesPaisa }
      : {}),
    updatedAt: nowIso,
  };

  return {
    closedAccount,
    nextMonthKey,
    nextMonthAccount,
  };
}

export interface MealMatrixRow {
  date: string;
  cells: Record<string, { dayMeal: number; nightMeal: number; total: number }>;
  dailyTotal: number;
  dailyDayTotal: number;
  dailyNightTotal: number;
}

export function buildMealRegisterMatrix(
  monthKey: string,
  members: UserMember[],
  meals: MealRecord[],
  options?: {
    mealOffRanges?: MealOffRange[];
    defaultOnEnabled?: boolean;
    defaultOnUpToDate?: string;
  }
): MealMatrixRow[] {
  const days = getDaysInMonth(monthKey);
  const mealMap = new Map<string, MealRecord>();
  for (const m of meals) {
    if (m.monthKey === monthKey) {
      mealMap.set(`${m.date}_${m.memberId}`, m);
    }
  }

  const defaultOnEnabled = options?.defaultOnEnabled ?? false;
  const defaultOnUpToDate = options?.defaultOnUpToDate;
  const mealOffRanges = options?.mealOffRanges;

  return days.map((date) => {
    const cells: Record<string, { dayMeal: number; nightMeal: number; total: number }> = {};
    let dailyTotal = 0;
    let dailyDayTotal = 0;
    let dailyNightTotal = 0;

    for (const member of members) {
      const rec = mealMap.get(`${date}_${member.uid}`);
      const resolved = resolveMemberMealForDate({
        member,
        date,
        meals: rec ? [rec] : [],
        mealOffRanges,
        defaultOnEnabled,
        defaultOnUpToDate,
        allowFutureDefault: false,
      });
      cells[member.uid] = {
        dayMeal: resolved.dayMeal,
        nightMeal: resolved.nightMeal,
        total: resolved.total,
      };
      dailyTotal += resolved.total;
      dailyDayTotal += resolved.dayMeal;
      dailyNightTotal += resolved.nightMeal;
    }

    return {
      date,
      cells,
      dailyTotal,
      dailyDayTotal,
      dailyNightTotal,
    };
  });
}

export function isMealSlotDeadlinePassed(
  slot: 'day' | 'night',
  settings: MessSettings,
  now: Date = new Date()
): boolean {
  if (!settings.enforceMealDeadline) return false;
  const deadlineHour = slot === 'day' ? settings.dayMealDeadlineHour : settings.nightMealDeadlineHour;
  return now.getHours() >= deadlineHour;
}

/**
 * Resolves which date a quick meal toggle controls:
 * - Before the slot's daily cutoff (or when deadline enforcement is disabled), it controls today's meal.
 * - Once today's cutoff passes, today's meal stays locked/counted and the toggle targets tomorrow's meal.
 */
export function getEffectiveMealTargetDate(params: {
  slot: 'day' | 'night';
  settings: MessSettings;
  now?: Date;
}): {
  todayStr: string;
  tomorrowStr: string;
  targetDate: string;
  deadlinePassedForToday: boolean;
  isTargetingTomorrow: boolean;
} {
  const { slot, settings, now = new Date() } = params;
  const todayStr = getTodayDateStr(now);
  const tomorrowStr = getTomorrowDateStr(now);
  const deadlinePassedForToday = isMealSlotDeadlinePassed(slot, settings, now);
  return {
    todayStr,
    tomorrowStr,
    targetDate: deadlinePassedForToday ? tomorrowStr : todayStr,
    deadlinePassedForToday,
    isTargetingTomorrow: deadlinePassedForToday,
  };
}

/**
 * Checks whether a user can edit a given meal slot (day/night) on a target date.
 */
export function canEditMealSlot(params: {
  role: 'manager' | 'member';
  targetMemberId: string;
  currentUid: string;
  targetDate: string;
  slot: 'day' | 'night';
  monthStatus: 'open' | 'closed';
  settings: MessSettings;
  now?: Date;
}): { allowed: boolean; reason?: string } {
  const {
    role,
    targetMemberId,
    currentUid,
    targetDate,
    slot,
    monthStatus,
    settings,
    now = new Date(),
  } = params;

  if (role === 'manager') {
    if (monthStatus === 'closed') {
      return { allowed: false, reason: 'মাসিক হিসাব ক্লোজ করা আছে। পরিবর্তন করতে আগে রি-ওপেন করুন।' };
    }
    return { allowed: true };
  }

  if (targetMemberId !== currentUid) {
    return { allowed: false, reason: 'আপনি শুধুমাত্র নিজের মিল পরিবর্তন করতে পারবেন।' };
  }

  if (monthStatus === 'closed') {
    return { allowed: false, reason: 'এই মাসের হিসাব ক্লোজ করা হয়েছে।' };
  }

  const todayStr = getTodayDateStr(now);
  if (targetDate < todayStr && !settings.allowMemberPastDayEdit) {
    return { allowed: false, reason: 'অতীতের তারিখের মিল পরিবর্তন বন্ধ আছে।' };
  }

  if (targetDate === todayStr && settings.enforceMealDeadline) {
    const currentHour = now.getHours();
    const deadlineHour = slot === 'day' ? settings.dayMealDeadlineHour : settings.nightMealDeadlineHour;
    if (currentHour >= deadlineHour) {
      const slotName = slot === 'day' ? 'দুপুরের খাবার' : 'রাতের খাবার';
      return {
        allowed: false,
        reason: `আজকের ${slotName}-এর সময়সীমা (${formatDeadlineHourBn(deadlineHour)}) পার হয়ে গেছে। আজকের মিল গণনা সম্পন্ন হয়েছে; আগামীকালের জন্য পরিবর্তন করুন।`,
      };
    }
  }

  return { allowed: true };
}

function escapeCsvCell(val: string | number): string {
  const s = String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Builds Excel/Google Sheets compatible UTF-8 CSV (with BOM) from real ledger records.
 */
export function buildMonthlyReportCsv(params: {
  messName: string;
  monthKey: string;
  ledger: MonthlyLedgerSummary;
  members: UserMember[];
  meals: MealRecord[];
  bazar: BazarRecord[];
  deposits: DepositRecord[];
  adjustments: AdjustmentRecord[];
  mealOffRanges?: MealOffRange[];
  defaultOnUpToDate?: string;
}): string {
  const {
    messName,
    monthKey,
    ledger,
    members,
    meals,
    bazar,
    deposits,
    adjustments,
    mealOffRanges,
    defaultOnUpToDate,
  } = params;
  const lines: string[] = [];

  lines.push([messName, `মাসিক রিপোর্ট - ${formatMonthYearBn(monthKey)}`].map(escapeCsvCell).join(','));
  lines.push(['অবস্থা', ledger.status === 'closed' ? 'ক্লোজড' : 'চলমান'].map(escapeCsvCell).join(','));
  lines.push(['মোট মিল', ledger.totalMeals, 'দুপুরের মিল', ledger.totalDayMeals, 'রাতের মিল', ledger.totalNightMeals].map(escapeCsvCell).join(','));
  lines.push([
    'মোট বাজার (টাকা)',
    (ledger.totalBazarPaisa / 100).toFixed(2),
    'পূর্বের মোট জের (টাকা)',
    (ledger.totalOpeningBalancePaisa / 100).toFixed(2),
    'নতুন জমা (টাকা)',
    (ledger.totalDepositsPaisa / 100).toFixed(2),
    'নিট জমা (টাকা)',
    (ledger.totalNetJomaPaisa / 100).toFixed(2),
    'মিল রেট (টাকা)',
    (ledger.mealRatePaisa / 100).toFixed(2),
  ].map(escapeCsvCell).join(','));
  lines.push('');

  // Section 1: Member Financial Statement
  lines.push('সদস্যভিত্তিক আর্থিক বিবরণী');
  lines.push(['সদস্য', 'দুপুর', 'রাত', 'মোট মিল', 'পূর্বের জের', 'নতুন জমা', 'নিট জমা (জের+নতুন জমা)', 'বাজার করেছেন', 'মিল খরচ', 'অ্যাডজাস্টমেন্ট', 'বর্তমান/সমাপনী ব্যালেন্স', 'অবস্থা'].map(escapeCsvCell).join(','));
  for (const s of ledger.memberSummaries) {
    lines.push([
      s.memberName,
      s.dayMeals,
      s.nightMeals,
      s.totalMeals,
      (s.openingBalancePaisa / 100).toFixed(2),
      (s.depositsPaisa / 100).toFixed(2),
      (s.netJomaPaisa / 100).toFixed(2),
      (s.bazarPaisa / 100).toFixed(2),
      (s.mealExpensePaisa / 100).toFixed(2),
      (s.adjustmentsPaisa / 100).toFixed(2),
      (s.closingBalancePaisa / 100).toFixed(2),
      s.closingBalancePaisa >= 0 ? 'টাকা পাওনা' : 'টাকা বাকি',
    ].map(escapeCsvCell).join(','));
  }
  lines.push('');

  // Section 2: Meal Number Register
  lines.push('মিল নম্বর রেজিস্টার');
  const activeMembers = members.filter((m) => ledger.memberSummaries.some((s) => s.memberId === m.uid));
  lines.push(['তারিখ', ...activeMembers.map((m) => m.name), 'দৈনিক মোট'].map(escapeCsvCell).join(','));
  const matrix = buildMealRegisterMatrix(monthKey, activeMembers, meals, {
    mealOffRanges,
    defaultOnEnabled: Boolean(defaultOnUpToDate),
    defaultOnUpToDate,
  });
  for (const row of matrix) {
    lines.push([
      row.date,
      ...activeMembers.map((m) => row.cells[m.uid]?.total ?? 0),
      row.dailyTotal,
    ].map(escapeCsvCell).join(','));
  }
  lines.push('');

  // Section 3: Bazar List
  lines.push('বাজার তালিকা');
  lines.push(['তারিখ', 'সদস্য', 'বিবরণ', 'টাকা'].map(escapeCsvCell).join(','));
  for (const b of bazar.filter((x) => x.monthKey === monthKey)) {
    lines.push([b.date, formatBazarShoppers(b), b.description, (b.amountPaisa / 100).toFixed(2)].map(escapeCsvCell).join(','));
  }
  lines.push('');

  // Section 4: Deposit List
  lines.push('জমা তালিকা');
  lines.push(['তারিখ', 'সদস্য', 'নোট', 'টাকা'].map(escapeCsvCell).join(','));
  for (const d of deposits.filter((x) => x.monthKey === monthKey)) {
    lines.push([d.date, d.memberName, d.note || '-', (d.amountPaisa / 100).toFixed(2)].map(escapeCsvCell).join(','));
  }

  // Section 5: Adjustments
  const monthAdj = adjustments.filter((x) => x.monthKey === monthKey);
  if (monthAdj.length > 0) {
    lines.push('');
    lines.push('অ্যাডজাস্টমেন্ট তালিকা');
    lines.push(['তারিখ', 'সদস্য', 'কারণ', 'টাকা'].map(escapeCsvCell).join(','));
    for (const a of monthAdj) {
      lines.push([a.date, a.memberName, a.reason, (a.amountPaisa / 100).toFixed(2)].map(escapeCsvCell).join(','));
    }
  }

  return '\uFEFF' + lines.join('\r\n');
}

export function getActiveFeastForDate(feastDays: FeastDay[], dateStr: string): FeastDay | null {
  return feastDays.find((f) => f.date === dateStr) ?? null;
}

export function getVisibleNoticesForMember(
  notices: MessNotice[],
  memberUid: string
): MessNotice[] {
  if (!memberUid) return [];
  return notices
    .filter((n) => n.audienceType === 'all' || n.targetMemberIds.includes(memberUid))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

