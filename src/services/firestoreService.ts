import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AdjustmentRecord,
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
  NoticeAudienceType,
  NoticeCategory,
  UserMember,
} from '../types/mess';

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

function clampStr(raw: string, maxLen: number): string {
  return raw.trim().slice(0, maxLen);
}

export async function fetchSettingsDoc(): Promise<MessSettings | null> {
  const path = 'settings/mess';
  try {
    const snap = await getDoc(doc(db, 'settings', 'mess'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      messName: String(d.messName ?? 'আমাদের মেস'),
      managerUid: String(d.managerUid ?? ''),
      managerEmail: String(d.managerEmail ?? ''),
      activeMonthKey: String(d.activeMonthKey ?? ''),
      dayMealDeadlineHour: Number(d.dayMealDeadlineHour ?? 10),
      nightMealDeadlineHour: Number(d.nightMealDeadlineHour ?? 17),
      enforceMealDeadline: Boolean(d.enforceMealDeadline),
      allowMemberPastDayEdit: Boolean(d.allowMemberPastDayEdit),
      updatedAt: tsToIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function initializeMessSettings(settings: Omit<MessSettings, 'updatedAt'>): Promise<void> {
  const path = 'settings/mess';
  try {
    await setDoc(doc(db, 'settings', 'mess'), {
      messName: clampStr(settings.messName, 100),
      managerUid: sanitizeId(settings.managerUid),
      managerEmail: clampStr(settings.managerEmail, 160),
      activeMonthKey: settings.activeMonthKey,
      dayMealDeadlineHour: Math.min(23, Math.max(0, Math.round(settings.dayMealDeadlineHour))),
      nightMealDeadlineHour: Math.min(23, Math.max(0, Math.round(settings.nightMealDeadlineHour))),
      enforceMealDeadline: Boolean(settings.enforceMealDeadline),
      allowMemberPastDayEdit: Boolean(settings.allowMemberPastDayEdit),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateMessSettings(settings: Omit<MessSettings, 'updatedAt'>): Promise<void> {
  const path = 'settings/mess';
  try {
    await updateDoc(doc(db, 'settings', 'mess'), {
      messName: clampStr(settings.messName, 100),
      managerUid: sanitizeId(settings.managerUid),
      managerEmail: clampStr(settings.managerEmail, 160),
      activeMonthKey: settings.activeMonthKey,
      dayMealDeadlineHour: Math.min(23, Math.max(0, Math.round(settings.dayMealDeadlineHour))),
      nightMealDeadlineHour: Math.min(23, Math.max(0, Math.round(settings.nightMealDeadlineHour))),
      enforceMealDeadline: Boolean(settings.enforceMealDeadline),
      allowMemberPastDayEdit: Boolean(settings.allowMemberPastDayEdit),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserDoc(uid: string): Promise<UserMember | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      id: snap.id,
      uid: String(d.uid),
      username: String(d.username ?? ''),
      name: String(d.name),
      role: d.role === 'manager' ? 'manager' : 'member',
      isActive: Boolean(d.isActive),
      initialBalancePaisa: Number(d.initialBalancePaisa ?? 0),
      messId: 'main',
      createdAt: tsToIso(d.createdAt),
      updatedAt: tsToIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function initializeFirstManagerBatch(params: {
  uid: string;
  username: string;
  name: string;
  email: string;
  messName: string;
  activeMonthKey: string;
}): Promise<void> {
  const uid = sanitizeId(params.uid);
  const path = 'settings/mess';
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid), {
      uid,
      username: params.username.trim().toLowerCase().slice(0, 32),
      name: clampStr(params.name, 80) || 'মেস ম্যানেজার',
      role: 'manager',
      isActive: true,
      initialBalancePaisa: 0,
      messId: 'main',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(
      doc(db, 'users', uid, 'private', 'contact'),
      {
        email: clampStr(params.email, 160),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    batch.set(doc(db, 'settings', 'mess'), {
      messName: clampStr(params.messName, 100) || 'সবুজবাগ ব্যাচেলর মেস',
      managerUid: uid,
      managerEmail: clampStr(params.email, 160),
      activeMonthKey: params.activeMonthKey,
      dayMealDeadlineHour: 10,
      nightMealDeadlineHour: 17,
      enforceMealDeadline: true,
      allowMemberPastDayEdit: false,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  // Now that settings/mess & users/{uid} exist, ensure opening month document & audit entry exist
  const monthPath = `monthlyAccounts/${params.activeMonthKey}`;
  try {
    const monthRef = doc(db, 'monthlyAccounts', params.activeMonthKey);
    const existingMonth = await getDoc(monthRef);
    if (!existingMonth.exists()) {
      await setDoc(monthRef, {
        messId: 'main',
        monthKey: params.activeMonthKey,
        status: 'open',
        openingBalancesPaisa: {},
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, monthPath);
  }

  await writeAuditLogDoc({
    messId: 'main',
    action: 'INIT_MANAGER',
    entityType: 'settings',
    entityId: 'mess',
    previousValue: 'none',
    newValue: `${clampStr(params.name, 80)} (@${params.username.trim().toLowerCase()})`,
    reason: 'মেসের প্রথম ম্যানেজার নির্ধারণ করা হয়েছে',
    actorUid: uid,
    actorName: clampStr(params.name, 80) || 'মেস ম্যানেজার',
  });
}

export async function transferManagerRoleBatch(params: {
  currentManagerUid: string;
  currentManagerName: string;
  newManagerUid: string;
  newManagerName: string;
  newManagerUsername: string;
}): Promise<void> {
  const oldUid = sanitizeId(params.currentManagerUid);
  const newUid = sanitizeId(params.newManagerUid);
  const path = 'settings/mess';
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', newUid), {
      role: 'manager',
      isActive: true,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', oldUid), {
      role: 'member',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'settings', 'mess'), {
      managerUid: newUid,
      managerEmail: clampStr(`${params.newManagerUsername}@messmanager.local`, 160),
      updatedAt: serverTimestamp(),
    });
    const logId = sanitizeId(`log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
    batch.set(doc(db, 'auditLogs', logId), {
      messId: 'main',
      action: 'TRANSFER_MANAGER',
      entityType: 'settings',
      entityId: 'mess',
      previousValue: clampStr(params.currentManagerName, 80),
      newValue: clampStr(`${params.newManagerName} (@${params.newManagerUsername})`, 500),
      reason: clampStr(`ম্যানেজার দায়িত্ব ${params.newManagerName}-এর নিকট হস্তান্তর`, 250),
      actorUid: oldUid,
      actorName: clampStr(params.currentManagerName, 80),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function upsertUserProfile(params: {
  uid: string;
  username: string;
  name: string;
  role: 'manager' | 'member';
  isActive: boolean;
  initialBalancePaisa: number;
  isNew: boolean;
  contact?: { email?: string; phone?: string };
}): Promise<void> {
  const uid = sanitizeId(params.uid);
  const path = `users/${uid}`;
  try {
    if (params.isNew) {
      await setDoc(doc(db, 'users', uid), {
        uid,
        username: params.username.trim().toLowerCase().slice(0, 32),
        name: clampStr(params.name, 80) || 'সদস্য',
        role: params.role,
        isActive: params.isActive,
        initialBalancePaisa: Math.round(params.initialBalancePaisa),
        messId: 'main',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid), {
        name: clampStr(params.name, 80) || 'সদস্য',
        role: params.role,
        isActive: params.isActive,
        initialBalancePaisa: Math.round(params.initialBalancePaisa),
        updatedAt: serverTimestamp(),
      });
    }

    if (params.contact && (params.contact.email || params.contact.phone)) {
      const contactPayload: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (params.contact.email) contactPayload.email = clampStr(params.contact.email, 160);
      if (params.contact.phone) contactPayload.phone = clampStr(params.contact.phone, 30);
      await setDoc(doc(db, 'users', uid, 'private', 'contact'), contactPayload, { merge: true });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncOpenMonthOpeningBalance(
  monthKey: string,
  uid: string,
  initialBalancePaisa: number
): Promise<void> {
  const cleanUid = sanitizeId(uid);
  const path = `monthlyAccounts/${monthKey}`;
  try {
    const ref = doc(db, 'monthlyAccounts', monthKey);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const data = snap.data();
    if (data.status !== 'open') return;
    await updateDoc(ref, {
      [`openingBalancesPaisa.${cleanUid}`]: Math.round(initialBalancePaisa),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOwnMemberName(uid: string, name: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      name: clampStr(name, 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchPrivateContact(uid: string): Promise<MemberPrivateContact | null> {
  const path = `users/${uid}/private/contact`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'contact'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      email: d.email ? String(d.email) : undefined,
      phone: d.phone ? String(d.phone) : undefined,
      updatedAt: tsToIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeSettings(onData: (settings: MessSettings | null) => void): Unsubscribe {
  const path = 'settings/mess';
  return onSnapshot(
    doc(db, 'settings', 'mess'),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        messName: String(d.messName ?? 'আমাদের মেস'),
        managerUid: String(d.managerUid ?? ''),
        managerEmail: String(d.managerEmail ?? ''),
        activeMonthKey: String(d.activeMonthKey ?? ''),
        dayMealDeadlineHour: Number(d.dayMealDeadlineHour ?? 10),
        nightMealDeadlineHour: Number(d.nightMealDeadlineHour ?? 17),
        enforceMealDeadline: Boolean(d.enforceMealDeadline),
        allowMemberPastDayEdit: Boolean(d.allowMemberPastDayEdit),
        updatedAt: tsToIso(d.updatedAt),
      });
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export function subscribeMembers(onData: (members: UserMember[]) => void): Unsubscribe {
  const path = 'users';
  const q = query(collection(db, 'users'), where('messId', '==', 'main'));
  return onSnapshot(
    q,
    (snap) => {
      const list: UserMember[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          uid: String(d.uid),
          username: String(d.username ?? ''),
          name: String(d.name),
          role: d.role === 'manager' ? 'manager' : 'member',
          isActive: Boolean(d.isActive),
          initialBalancePaisa: Number(d.initialBalancePaisa ?? 0),
          messId: 'main',
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        };
      });
      list.sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name, 'bn') : a.role === 'manager' ? -1 : 1));
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeMonthlyAccounts(onData: (accounts: MonthlyAccount[]) => void): Unsubscribe {
  const path = 'monthlyAccounts';
  const q = query(collection(db, 'monthlyAccounts'), where('messId', '==', 'main'));
  return onSnapshot(
    q,
    (snap) => {
      const list: MonthlyAccount[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          messId: 'main',
          monthKey: String(d.monthKey),
          status: d.status === 'closed' ? 'closed' : 'open',
          openingBalancesPaisa: (d.openingBalancesPaisa ?? {}) as Record<string, number>,
          closingBalancesPaisa: d.closingBalancesPaisa as Record<string, number> | undefined,
          totalMeals: d.totalMeals !== undefined ? Number(d.totalMeals) : undefined,
          totalDayMeals: d.totalDayMeals !== undefined ? Number(d.totalDayMeals) : undefined,
          totalNightMeals: d.totalNightMeals !== undefined ? Number(d.totalNightMeals) : undefined,
          totalBazarPaisa: d.totalBazarPaisa !== undefined ? Number(d.totalBazarPaisa) : undefined,
          totalDepositsPaisa: d.totalDepositsPaisa !== undefined ? Number(d.totalDepositsPaisa) : undefined,
          mealRatePaisa: d.mealRatePaisa !== undefined ? Number(d.mealRatePaisa) : undefined,
          defaultOnEndDate: d.defaultOnEndDate ? String(d.defaultOnEndDate) : undefined,
          closedAt: d.closedAt ? tsToIso(d.closedAt) : undefined,
          closedBy: d.closedBy ? String(d.closedBy) : undefined,
          updatedAt: tsToIso(d.updatedAt),
        };
      });
      list.sort((a, b) => b.monthKey.localeCompare(a.monthKey));
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeMonthData(
  monthKey: string,
  callbacks: {
    onMeals: (items: MealRecord[]) => void;
    onBazar: (items: BazarRecord[]) => void;
    onDeposits: (items: DepositRecord[]) => void;
    onAdjustments: (items: AdjustmentRecord[]) => void;
  }
): Unsubscribe[] {
  const mealsQ = query(
    collection(db, 'meals'),
    where('messId', '==', 'main'),
    where('monthKey', '==', monthKey)
  );
  const bazarQ = query(
    collection(db, 'bazar'),
    where('messId', '==', 'main'),
    where('monthKey', '==', monthKey)
  );
  const depositsQ = query(
    collection(db, 'deposits'),
    where('messId', '==', 'main'),
    where('monthKey', '==', monthKey)
  );
  const adjustmentsQ = query(
    collection(db, 'adjustments'),
    where('messId', '==', 'main'),
    where('monthKey', '==', monthKey)
  );

  const unsubMeals = onSnapshot(
    mealsQ,
    (snap) => {
      callbacks.onMeals(
        snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            messId: 'main',
            memberId: String(d.memberId),
            date: String(d.date),
            monthKey: String(d.monthKey),
            dayMeal: Number(d.dayMeal ?? 0),
            nightMeal: Number(d.nightMeal ?? 0),
            updatedBy: String(d.updatedBy),
            createdAt: tsToIso(d.createdAt),
            updatedAt: tsToIso(d.updatedAt),
          };
        })
      );
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'meals')
  );

  const unsubBazar = onSnapshot(
    bazarQ,
    (snap) => {
      const list: BazarRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          messId: 'main',
          memberId: String(d.memberId),
          memberName: String(d.memberName),
          memberIds: Array.isArray(d.memberIds) ? d.memberIds.map(String) : [String(d.memberId)],
          memberNames: Array.isArray(d.memberNames) ? d.memberNames.map(String) : [String(d.memberName)],
          date: String(d.date),
          monthKey: String(d.monthKey),
          amountPaisa: Number(d.amountPaisa ?? 0),
          description: String(d.description ?? ''),
          createdBy: String(d.createdBy),
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        };
      });
      list.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
      callbacks.onBazar(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'bazar')
  );

  const unsubDeposits = onSnapshot(
    depositsQ,
    (snap) => {
      const list: DepositRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          messId: 'main',
          memberId: String(d.memberId),
          memberName: String(d.memberName),
          date: String(d.date),
          monthKey: String(d.monthKey),
          amountPaisa: Number(d.amountPaisa ?? 0),
          note: String(d.note ?? ''),
          createdBy: String(d.createdBy),
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        };
      });
      list.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
      callbacks.onDeposits(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'deposits')
  );

  const unsubAdjustments = onSnapshot(
    adjustmentsQ,
    (snap) => {
      const list: AdjustmentRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          messId: 'main',
          memberId: String(d.memberId),
          memberName: String(d.memberName),
          date: String(d.date),
          monthKey: String(d.monthKey),
          amountPaisa: Number(d.amountPaisa ?? 0),
          reason: String(d.reason ?? ''),
          createdBy: String(d.createdBy),
          createdAt: tsToIso(d.createdAt),
        };
      });
      list.sort((a, b) => b.date.localeCompare(a.date));
      callbacks.onAdjustments(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'adjustments')
  );

  return [unsubMeals, unsubBazar, unsubDeposits, unsubAdjustments];
}

export function subscribeAuditLogs(onData: (logs: AuditLog[]) => void): Unsubscribe {
  const path = 'auditLogs';
  const q = query(
    collection(db, 'auditLogs'),
    where('messId', '==', 'main'),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            messId: 'main',
            action: String(d.action),
            entityType: String(d.entityType),
            entityId: String(d.entityId),
            previousValue: String(d.previousValue),
            newValue: String(d.newValue),
            reason: String(d.reason),
            actorUid: String(d.actorUid),
            actorName: String(d.actorName),
            createdAt: tsToIso(d.createdAt),
          };
        })
      );
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function fetchHistoricalMonthBundle(monthKey: string): Promise<{
  meals: MealRecord[];
  bazar: BazarRecord[];
  deposits: DepositRecord[];
  adjustments: AdjustmentRecord[];
}> {
  try {
    const [mealsSnap, bazarSnap, depositsSnap, adjSnap] = await Promise.all([
      getDocs(query(collection(db, 'meals'), where('messId', '==', 'main'), where('monthKey', '==', monthKey))),
      getDocs(query(collection(db, 'bazar'), where('messId', '==', 'main'), where('monthKey', '==', monthKey))),
      getDocs(query(collection(db, 'deposits'), where('messId', '==', 'main'), where('monthKey', '==', monthKey))),
      getDocs(query(collection(db, 'adjustments'), where('messId', '==', 'main'), where('monthKey', '==', monthKey))),
    ]);

    return {
      meals: mealsSnap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          messId: 'main',
          memberId: String(d.memberId),
          date: String(d.date),
          monthKey: String(d.monthKey),
          dayMeal: Number(d.dayMeal ?? 0),
          nightMeal: Number(d.nightMeal ?? 0),
          updatedBy: String(d.updatedBy),
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        };
      }),
      bazar: bazarSnap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          messId: 'main',
          memberId: String(d.memberId),
          memberName: String(d.memberName),
          memberIds: Array.isArray(d.memberIds) ? d.memberIds.map(String) : [String(d.memberId)],
          memberNames: Array.isArray(d.memberNames) ? d.memberNames.map(String) : [String(d.memberName)],
          date: String(d.date),
          monthKey: String(d.monthKey),
          amountPaisa: Number(d.amountPaisa ?? 0),
          description: String(d.description ?? ''),
          createdBy: String(d.createdBy),
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        };
      }),
      deposits: depositsSnap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          messId: 'main',
          memberId: String(d.memberId),
          memberName: String(d.memberName),
          date: String(d.date),
          monthKey: String(d.monthKey),
          amountPaisa: Number(d.amountPaisa ?? 0),
          note: String(d.note ?? ''),
          createdBy: String(d.createdBy),
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        };
      }),
      adjustments: adjSnap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          messId: 'main',
          memberId: String(d.memberId),
          memberName: String(d.memberName),
          date: String(d.date),
          monthKey: String(d.monthKey),
          amountPaisa: Number(d.amountPaisa ?? 0),
          reason: String(d.reason ?? ''),
          createdBy: String(d.createdBy),
          createdAt: tsToIso(d.createdAt),
        };
      }),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `history/${monthKey}`);
  }
}

export async function saveMealDoc(params: {
  memberId: string;
  date: string;
  dayMeal: number;
  nightMeal: number;
  updatedBy: string;
  exists: boolean;
}): Promise<void> {
  const mealId = sanitizeId(`${params.date}_${params.memberId}`);
  const monthKey = params.date.slice(0, 7);
  const path = `meals/${mealId}`;
  try {
    if (params.exists) {
      await updateDoc(doc(db, 'meals', mealId), {
        dayMeal: Math.min(20, Math.max(0, Math.round(params.dayMeal))),
        nightMeal: Math.min(20, Math.max(0, Math.round(params.nightMeal))),
        updatedBy: sanitizeId(params.updatedBy),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'meals', mealId), {
        messId: 'main',
        memberId: sanitizeId(params.memberId),
        date: params.date,
        monthKey,
        dayMeal: Math.min(20, Math.max(0, Math.round(params.dayMeal))),
        nightMeal: Math.min(20, Math.max(0, Math.round(params.nightMeal))),
        updatedBy: sanitizeId(params.updatedBy),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createBazarDoc(params: {
  id: string;
  memberId: string;
  memberName: string;
  memberIds: string[];
  memberNames: string[];
  date: string;
  amountPaisa: number;
  description: string;
  createdBy: string;
}): Promise<void> {
  const id = sanitizeId(params.id);
  const path = `bazar/${id}`;
  const cleanIds = params.memberIds.slice(0, 10).map((m) => sanitizeId(m));
  const cleanNames = params.memberNames.slice(0, 10).map((n) => clampStr(n, 80) || 'সদস্য');
  try {
    await setDoc(doc(db, 'bazar', id), {
      messId: 'main',
      memberId: cleanIds[0] ?? sanitizeId(params.memberId),
      memberName: clampStr(cleanNames.join(', ') || params.memberName, 250),
      memberIds: cleanIds.length > 0 ? cleanIds : [sanitizeId(params.memberId)],
      memberNames: cleanNames.length > 0 ? cleanNames : [clampStr(params.memberName, 80) || 'সদস্য'],
      date: params.date,
      monthKey: params.date.slice(0, 7),
      amountPaisa: Math.max(1, Math.round(params.amountPaisa)),
      description: clampStr(params.description, 300),
      createdBy: sanitizeId(params.createdBy),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBazarDoc(
  id: string,
  params: {
    memberId: string;
    memberName: string;
    memberIds: string[];
    memberNames: string[];
    date: string;
    amountPaisa: number;
    description: string;
  }
): Promise<void> {
  const path = `bazar/${id}`;
  const cleanIds = params.memberIds.slice(0, 10).map((m) => sanitizeId(m));
  const cleanNames = params.memberNames.slice(0, 10).map((n) => clampStr(n, 80) || 'সদস্য');
  try {
    await updateDoc(doc(db, 'bazar', id), {
      memberId: cleanIds[0] ?? sanitizeId(params.memberId),
      memberName: clampStr(cleanNames.join(', ') || params.memberName, 250),
      memberIds: cleanIds.length > 0 ? cleanIds : [sanitizeId(params.memberId)],
      memberNames: cleanNames.length > 0 ? cleanNames : [clampStr(params.memberName, 80) || 'সদস্য'],
      date: params.date,
      monthKey: params.date.slice(0, 7),
      amountPaisa: Math.max(1, Math.round(params.amountPaisa)),
      description: clampStr(params.description, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBazarDoc(id: string): Promise<void> {
  const path = `bazar/${id}`;
  try {
    await deleteDoc(doc(db, 'bazar', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createDepositDoc(params: {
  id: string;
  memberId: string;
  memberName: string;
  date: string;
  amountPaisa: number;
  note: string;
  createdBy: string;
}): Promise<void> {
  const id = sanitizeId(params.id);
  const path = `deposits/${id}`;
  try {
    await setDoc(doc(db, 'deposits', id), {
      messId: 'main',
      memberId: sanitizeId(params.memberId),
      memberName: clampStr(params.memberName, 80),
      date: params.date,
      monthKey: params.date.slice(0, 7),
      amountPaisa: Math.max(1, Math.round(params.amountPaisa)),
      note: clampStr(params.note, 200),
      createdBy: sanitizeId(params.createdBy),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDepositDoc(
  id: string,
  params: { memberId: string; memberName: string; date: string; amountPaisa: number; note: string }
): Promise<void> {
  const path = `deposits/${id}`;
  try {
    await updateDoc(doc(db, 'deposits', id), {
      memberId: sanitizeId(params.memberId),
      memberName: clampStr(params.memberName, 80),
      date: params.date,
      monthKey: params.date.slice(0, 7),
      amountPaisa: Math.max(1, Math.round(params.amountPaisa)),
      note: clampStr(params.note, 200),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDepositDoc(id: string): Promise<void> {
  const path = `deposits/${id}`;
  try {
    await deleteDoc(doc(db, 'deposits', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createAdjustmentDoc(params: {
  id: string;
  memberId: string;
  memberName: string;
  date: string;
  amountPaisa: number;
  reason: string;
  createdBy: string;
}): Promise<void> {
  const id = sanitizeId(params.id);
  const path = `adjustments/${id}`;
  try {
    await setDoc(doc(db, 'adjustments', id), {
      messId: 'main',
      memberId: sanitizeId(params.memberId),
      memberName: clampStr(params.memberName, 80),
      date: params.date,
      monthKey: params.date.slice(0, 7),
      amountPaisa: Math.round(params.amountPaisa),
      reason: clampStr(params.reason, 250),
      createdBy: sanitizeId(params.createdBy),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAdjustmentDoc(id: string): Promise<void> {
  const path = `adjustments/${id}`;
  try {
    await deleteDoc(doc(db, 'adjustments', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveClosedMonthAndCarryForward(params: {
  closedAccount: MonthlyAccount;
  nextMonthAccount: MonthlyAccount;
  updateActiveMonthToNext: boolean;
  auditLog: Omit<AuditLog, 'id' | 'createdAt'>;
}): Promise<void> {
  const path = `monthlyAccounts/${params.closedAccount.monthKey}`;
  try {
    const batch = writeBatch(db);

    const closedRef = doc(db, 'monthlyAccounts', params.closedAccount.monthKey);
    batch.set(closedRef, {
      messId: 'main',
      monthKey: params.closedAccount.monthKey,
      status: 'closed',
      openingBalancesPaisa: params.closedAccount.openingBalancesPaisa,
      closingBalancesPaisa: params.closedAccount.closingBalancesPaisa ?? {},
      totalMeals: params.closedAccount.totalMeals ?? 0,
      totalDayMeals: params.closedAccount.totalDayMeals ?? 0,
      totalNightMeals: params.closedAccount.totalNightMeals ?? 0,
      totalBazarPaisa: params.closedAccount.totalBazarPaisa ?? 0,
      totalDepositsPaisa: params.closedAccount.totalDepositsPaisa ?? 0,
      mealRatePaisa: params.closedAccount.mealRatePaisa ?? 0,
      ...(params.closedAccount.defaultOnEndDate
        ? { defaultOnEndDate: params.closedAccount.defaultOnEndDate }
        : {}),
      closedAt: serverTimestamp(),
      closedBy: sanitizeId(params.closedAccount.closedBy ?? params.auditLog.actorUid),
      updatedAt: serverTimestamp(),
    });

    const nextRef = doc(db, 'monthlyAccounts', params.nextMonthAccount.monthKey);
    batch.set(
      nextRef,
      {
        messId: 'main',
        monthKey: params.nextMonthAccount.monthKey,
        status: params.nextMonthAccount.status,
        openingBalancesPaisa: params.nextMonthAccount.openingBalancesPaisa,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    if (params.updateActiveMonthToNext) {
      batch.update(doc(db, 'settings', 'mess'), {
        activeMonthKey: params.nextMonthAccount.monthKey,
        updatedAt: serverTimestamp(),
      });
    }

    const logId = sanitizeId(`log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
    batch.set(doc(db, 'auditLogs', logId), {
      messId: 'main',
      action: clampStr(params.auditLog.action, 64),
      entityType: clampStr(params.auditLog.entityType, 40),
      entityId: clampStr(params.auditLog.entityId, 128),
      previousValue: clampStr(params.auditLog.previousValue, 500),
      newValue: clampStr(params.auditLog.newValue, 500),
      reason: clampStr(params.auditLog.reason, 250),
      actorUid: sanitizeId(params.auditLog.actorUid),
      actorName: clampStr(params.auditLog.actorName, 80),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function reopenMonthDoc(params: {
  account: MonthlyAccount;
  auditLog: Omit<AuditLog, 'id' | 'createdAt'>;
}): Promise<void> {
  const path = `monthlyAccounts/${params.account.monthKey}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'monthlyAccounts', params.account.monthKey), {
      status: 'open',
      updatedAt: serverTimestamp(),
    });

    const logId = sanitizeId(`log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
    batch.set(doc(db, 'auditLogs', logId), {
      messId: 'main',
      action: clampStr(params.auditLog.action, 64),
      entityType: clampStr(params.auditLog.entityType, 40),
      entityId: clampStr(params.auditLog.entityId, 128),
      previousValue: clampStr(params.auditLog.previousValue, 500),
      newValue: clampStr(params.auditLog.newValue, 500),
      reason: clampStr(params.auditLog.reason, 250),
      actorUid: sanitizeId(params.auditLog.actorUid),
      actorName: clampStr(params.auditLog.actorName, 80),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function writeAuditLogDoc(auditLog: Omit<AuditLog, 'id' | 'createdAt'>): Promise<void> {
  const logId = sanitizeId(`log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `auditLogs/${logId}`;
  try {
    await setDoc(doc(db, 'auditLogs', logId), {
      messId: 'main',
      action: clampStr(auditLog.action, 64),
      entityType: clampStr(auditLog.entityType, 40),
      entityId: clampStr(auditLog.entityId, 128),
      previousValue: clampStr(auditLog.previousValue, 500),
      newValue: clampStr(auditLog.newValue, 500),
      reason: clampStr(auditLog.reason, 250),
      actorUid: sanitizeId(auditLog.actorUid),
      actorName: clampStr(auditLog.actorName, 80),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeFeastDays(onData: (items: FeastDay[]) => void): Unsubscribe {
  const path = 'feastDays';
  const q = query(collection(db, 'feastDays'), where('messId', '==', 'main'));
  return onSnapshot(
    q,
    (snap) => {
      const list: FeastDay[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          messId: 'main',
          date: String(d.date),
          title: String(d.title ?? 'ফিস্ট ডে'),
          note: String(d.note ?? ''),
          createdBy: String(d.createdBy ?? ''),
          createdAt: tsToIso(d.createdAt),
        };
      });
      list.sort((a, b) => b.date.localeCompare(a.date));
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function saveFeastDayDoc(params: {
  date: string;
  title: string;
  note: string;
  createdBy: string;
}): Promise<void> {
  const feastId = params.date.trim().slice(0, 10);
  const path = `feastDays/${feastId}`;
  try {
    await setDoc(doc(db, 'feastDays', feastId), {
      messId: 'main',
      date: feastId,
      title: clampStr(params.title, 100) || 'ফিস্ট ডে (বিশেষ ভোজ)',
      note: clampStr(params.note, 250),
      createdBy: sanitizeId(params.createdBy),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteFeastDayDoc(date: string): Promise<void> {
  const feastId = date.trim().slice(0, 10);
  const path = `feastDays/${feastId}`;
  try {
    await deleteDoc(doc(db, 'feastDays', feastId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeNotices(onData: (items: MessNotice[]) => void): Unsubscribe {
  const path = 'notices';
  const q = query(collection(db, 'notices'), where('messId', '==', 'main'));
  return onSnapshot(
    q,
    (snap) => {
      const list: MessNotice[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          messId: 'main',
          category: d.category === 'bazar_koren' ? 'bazar_koren' : 'others',
          audienceType: d.audienceType === 'selected' ? 'selected' : 'all',
          targetMemberIds: Array.isArray(d.targetMemberIds) ? d.targetMemberIds.map(String) : [],
          targetMemberNames: Array.isArray(d.targetMemberNames) ? d.targetMemberNames.map(String) : [],
          note: String(d.note ?? ''),
          createdBy: String(d.createdBy ?? ''),
          createdByName: String(d.createdByName ?? 'ম্যানেজার'),
          createdAt: tsToIso(d.createdAt),
        };
      });
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createNoticeDoc(params: {
  id: string;
  category: NoticeCategory;
  audienceType: NoticeAudienceType;
  targetMemberIds: string[];
  targetMemberNames: string[];
  note: string;
  createdBy: string;
  createdByName: string;
}): Promise<void> {
  const id = sanitizeId(params.id);
  const path = `notices/${id}`;
  const isAll = params.audienceType === 'all';
  const cleanIds = isAll ? [] : params.targetMemberIds.slice(0, 50).map(sanitizeId);
  const cleanNames = isAll
    ? []
    : params.targetMemberNames.slice(0, 50).map((n) => clampStr(n, 80) || 'সদস্য');
  try {
    await setDoc(doc(db, 'notices', id), {
      messId: 'main',
      category: params.category,
      audienceType: params.audienceType,
      targetMemberIds: cleanIds,
      targetMemberNames: cleanNames,
      note: clampStr(params.note, 500),
      createdBy: sanitizeId(params.createdBy),
      createdByName: clampStr(params.createdByName, 80) || 'ম্যানেজার',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteNoticeDoc(id: string): Promise<void> {
  const cleanId = sanitizeId(id);
  const path = `notices/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'notices', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeMealOffRanges(onData: (items: MealOffRange[]) => void): Unsubscribe {
  const path = 'mealOffRanges';
  const q = query(collection(db, 'mealOffRanges'), where('messId', '==', 'main'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list: MealOffRange[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          messId: 'main',
          memberId: String(d.memberId ?? ''),
          memberName: String(d.memberName ?? ''),
          startDate: String(d.startDate ?? ''),
          endDate: String(d.endDate ?? ''),
          dayOff: Boolean(d.dayOff),
          nightOff: Boolean(d.nightOff),
          note: String(d.note ?? ''),
          createdBy: String(d.createdBy ?? ''),
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        };
      });
      list.sort((a, b) => b.startDate.localeCompare(a.startDate) || b.updatedAt.localeCompare(a.updatedAt));
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createMealOffRangeDoc(params: {
  id: string;
  memberId: string;
  memberName: string;
  startDate: string;
  endDate: string;
  dayOff: boolean;
  nightOff: boolean;
  note: string;
  createdBy: string;
}): Promise<void> {
  const id = sanitizeId(params.id);
  const path = `mealOffRanges/${id}`;
  try {
    await setDoc(doc(db, 'mealOffRanges', id), {
      messId: 'main',
      memberId: sanitizeId(params.memberId),
      memberName: clampStr(params.memberName, 80) || 'সদস্য',
      startDate: params.startDate.trim().slice(0, 10),
      endDate: params.endDate.trim().slice(0, 10),
      dayOff: Boolean(params.dayOff),
      nightOff: Boolean(params.nightOff),
      note: clampStr(params.note, 200),
      createdBy: sanitizeId(params.createdBy),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMealOffRangeDoc(
  id: string,
  params: {
    startDate: string;
    endDate: string;
    dayOff: boolean;
    nightOff: boolean;
    note: string;
  }
): Promise<void> {
  const cleanId = sanitizeId(id);
  const path = `mealOffRanges/${cleanId}`;
  try {
    await updateDoc(doc(db, 'mealOffRanges', cleanId), {
      startDate: params.startDate.trim().slice(0, 10),
      endDate: params.endDate.trim().slice(0, 10),
      dayOff: Boolean(params.dayOff),
      nightOff: Boolean(params.nightOff),
      note: clampStr(params.note, 200),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMealOffRangeDoc(id: string): Promise<void> {
  const cleanId = sanitizeId(id);
  const path = `mealOffRanges/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'mealOffRanges', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
