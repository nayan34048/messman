import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidUsername,
  normalizeUsername,
  usernameToAuthEmail,
  validateManagerTransfer,
  validatePasswordStrength,
} from './authHelpers';
import type { UserMember } from '../types/mess';

const members: UserMember[] = [
  {
    id: 'u1',
    uid: 'u1',
    username: 'rahim',
    name: 'রহিম',
    role: 'manager',
    isActive: true,
    initialBalancePaisa: 0,
    messId: 'main',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'u2',
    uid: 'u2',
    username: 'karim_01',
    name: 'করিম',
    role: 'member',
    isActive: true,
    initialBalancePaisa: 0,
    messId: 'main',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'u3',
    uid: 'u3',
    username: 'hasan.bd',
    name: 'হাসান',
    role: 'member',
    isActive: false,
    initialBalancePaisa: 0,
    messId: 'main',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  },
];

test('Username normalization, validation, and synthetic email mapping enforce strict rules', () => {
  assert.equal(normalizeUsername('  Rahim_01 '), 'rahim_01');
  assert.equal(isValidUsername('Rahim_01'), true);
  assert.equal(isValidUsername('a.b-c_9'), true);
  assert.equal(isValidUsername('ab'), false); // too short
  assert.equal(isValidUsername('user@name'), false); // invalid char
  assert.equal(isValidUsername('রহিম'), false); // non-ASCII username rejected

  assert.equal(usernameToAuthEmail('  Karim_01 '), 'karim_01@messmanager.local');
  assert.throws(() => usernameToAuthEmail('bad user'));
});

test('Password strength validation enforces Firebase minimum and bounds', () => {
  assert.equal(validatePasswordStrength('12345').valid, false);
  assert.equal(validatePasswordStrength('123456').valid, true);
  assert.equal(validatePasswordStrength('x'.repeat(129)).valid, false);
});

test('Manager transfer validation permits only active non-manager members', () => {
  assert.equal(
    validateManagerTransfer({ currentManagerUid: 'u1', targetMember: members[1] }).valid,
    true
  );
  assert.equal(
    validateManagerTransfer({ currentManagerUid: 'u1', targetMember: members[0] }).valid,
    false
  );
  assert.equal(
    validateManagerTransfer({ currentManagerUid: 'u1', targetMember: members[2] }).valid,
    false
  );
  assert.equal(
    validateManagerTransfer({ currentManagerUid: 'u1', targetMember: undefined }).valid,
    false
  );
});
