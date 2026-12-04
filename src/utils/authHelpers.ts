import type { UserMember } from '../types/mess';

export const USERNAME_REGEX = /^[a-z0-9_.-]{3,32}$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidUsername(raw: string): boolean {
  const normalized = normalizeUsername(raw);
  return USERNAME_REGEX.test(normalized);
}

export function usernameToAuthEmail(raw: string): string {
  const normalized = normalizeUsername(raw);
  if (!USERNAME_REGEX.test(normalized)) {
    throw new Error('অবৈধ ইউজারনেম ফরম্যাট');
  }
  return `${normalized}@messmanager.local`;
}

export function validatePasswordStrength(password: string): { valid: boolean; reason?: string } {
  if (!password || password.length < 6) {
    return { valid: false, reason: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' };
  }
  if (password.length > 128) {
    return { valid: false, reason: 'পাসওয়ার্ড সর্বোচ্চ ১২৮ অক্ষরের হতে পারবে।' };
  }
  return { valid: true };
}

export function validateManagerTransfer(params: {
  currentManagerUid: string;
  targetMember: UserMember | undefined;
}): { valid: boolean; reason?: string } {
  const { currentManagerUid, targetMember } = params;
  if (!targetMember) {
    return { valid: false, reason: 'নির্বাচিত সদস্যকে খুঁজে পাওয়া যায়নি।' };
  }
  if (targetMember.uid === currentManagerUid || targetMember.role === 'manager') {
    return { valid: false, reason: 'ইনি ইতিমধ্যেই বর্তমান মিল ম্যানেজার।' };
  }
  if (!targetMember.isActive) {
    return { valid: false, reason: 'নিষ্ক্রিয় সদস্যকে ম্যানেজার করা যাবে না। আগে সদস্যকে সক্রিয় করুন।' };
  }
  return { valid: true };
}
