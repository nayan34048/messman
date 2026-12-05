export type UserRole = 'manager' | 'member';

export interface UserMember {
  id: string;
  uid: string;
  username: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  initialBalancePaisa: number;
  messId: 'main';
  createdAt: string;
  updatedAt: string;
}

export interface MemberPrivateContact {
  email?: string;
  phone?: string;
  updatedAt: string;
}

export interface MealRecord {
  id: string; // `${date}_${memberId}`
  messId: 'main';
  memberId: string;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  dayMeal: number; // integer >= 0
  nightMeal: number; // integer >= 0
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface MealOffRange {
  id: string;
  messId: 'main';
  memberId: string;
  memberName: string;
  startDate: string; // YYYY-MM-DD (inclusive)
  endDate: string; // YYYY-MM-DD (inclusive)
  dayOff: boolean;
  nightOff: boolean;
  note: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface BazarRecord {
  id: string;
  messId: 'main';
  memberId: string;
  memberName: string;
  memberIds?: string[];
  memberNames?: string[];
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  amountPaisa: number; // integer > 0
  description: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface DepositRecord {
  id: string;
  messId: 'main';
  memberId: string;
  memberName: string;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  amountPaisa: number; // integer > 0
  note: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdjustmentRecord {
  id: string;
  messId: 'main';
  memberId: string;
  memberName: string;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  amountPaisa: number; // integer (can be positive or negative)
  reason: string;
  createdBy: string;
  createdAt: string;
}

export interface MonthlyAccount {
  id: string; // monthKey YYYY-MM
  messId: 'main';
  monthKey: string;
  status: 'open' | 'closed';
  openingBalancesPaisa: Record<string, number>;
  closingBalancesPaisa?: Record<string, number>;
  totalMeals?: number;
  totalDayMeals?: number;
  totalNightMeals?: number;
  totalBazarPaisa?: number;
  totalDepositsPaisa?: number;
  mealRatePaisa?: number;
  defaultOnEndDate?: string; // YYYY-MM-DD when closed with default-ON active
  closedAt?: string;
  closedBy?: string;
  updatedAt: string;
}

export interface MessSettings {
  messName: string;
  managerUid: string;
  managerEmail: string;
  activeMonthKey: string;
  dayMealDeadlineHour: number; // 0-23
  nightMealDeadlineHour: number; // 0-23
  enforceMealDeadline: boolean;
  allowMemberPastDayEdit: boolean;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  messId: 'main';
  action: string;
  entityType: string;
  entityId: string;
  previousValue: string;
  newValue: string;
  reason: string;
  actorUid: string;
  actorName: string;
  createdAt: string;
}

export interface FeastDay {
  id: string; // YYYY-MM-DD
  messId: 'main';
  date: string; // YYYY-MM-DD
  title: string;
  note: string;
  createdBy: string;
  createdAt: string;
}

export type NoticeCategory = 'bazar_koren' | 'others';
export type NoticeAudienceType = 'all' | 'selected';

export interface MessNotice {
  id: string;
  messId: 'main';
  category: NoticeCategory;
  audienceType: NoticeAudienceType;
  targetMemberIds: string[];
  targetMemberNames: string[];
  note: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
}

export interface MemberMonthlySummary {
  memberId: string;
  memberName: string;
  isActive: boolean;
  role: UserRole;
  dayMeals: number;
  nightMeals: number;
  totalMeals: number;
  openingBalancePaisa: number;
  depositsPaisa: number;
  netJomaPaisa: number; // openingBalancePaisa + depositsPaisa
  bazarPaisa: number;
  mealExpensePaisa: number;
  adjustmentsPaisa: number;
  closingBalancePaisa: number;
}

export interface MonthlyLedgerSummary {
  monthKey: string;
  status: 'open' | 'closed';
  totalDayMeals: number;
  totalNightMeals: number;
  totalMeals: number;
  totalBazarPaisa: number;
  totalOpeningBalancePaisa: number;
  totalDepositsPaisa: number;
  totalNetJomaPaisa: number;
  totalAdjustmentsPaisa: number;
  mealRatePaisa: number; // rounded integer poisha per meal
  memberSummaries: MemberMonthlySummary[];
}

export type AppRoute =
  | 'dashboard'
  | 'meals'
  | 'bazar'
  | 'joma'
  | 'statistics'
  | 'history'
  | 'reports'
  | 'profile'
  | 'members'
  | 'admin'
  | 'accounting';
