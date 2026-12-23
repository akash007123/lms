import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canEditCollection,
  computeGradeFromScore,
  getAccessibleNavItems,
  hasRoleAccess,
} from './permissions';

test('hasRoleAccess grants only authorized roles', () => {
  assert.equal(hasRoleAccess('principal', ['admin', 'principal']), true);
  assert.equal(hasRoleAccess('student', ['admin', 'principal']), false);
  assert.equal(hasRoleAccess(undefined, ['student']), false);
});

test('canEditCollection enforces strict write permissions', () => {
  assert.equal(canEditCollection('super_admin', 'institutions'), true);
  assert.equal(canEditCollection('admin', 'institutions'), false);
  assert.equal(canEditCollection('admin', 'fees'), true);
  assert.equal(canEditCollection('teacher', 'fees'), false);
  assert.equal(canEditCollection('teacher', 'assignments'), true);
  assert.equal(canEditCollection('student', 'exams'), false);
  assert.equal(canEditCollection('student', 'support'), true);
});

test('computeGradeFromScore maps score percentages to 4.0 scale', () => {
  assert.deepEqual(computeGradeFromScore(96, 100), { grade: 'A+', gpa: 4.0 });
  assert.deepEqual(computeGradeFromScore(89, 100), { grade: 'A', gpa: 3.7 });
  assert.deepEqual(computeGradeFromScore(78, 100), { grade: 'B', gpa: 3.0 });
  assert.deepEqual(computeGradeFromScore(52, 100), { grade: 'F', gpa: 0.0 });
});

test('getAccessibleNavItems filters modules per role', () => {
  const sample = [
    { id: '1', label: 'Institutions', path: '/institutions', group: 'Admin', roles: ['super_admin'] as const, icon: 'Building2' },
    { id: '2', label: 'AI Tutor', path: '/ai-tutor', group: 'AI', roles: ['student', 'teacher'] as const, icon: 'Bot' },
  ] as unknown as Parameters<typeof getAccessibleNavItems>[0];
  assert.equal(getAccessibleNavItems(sample, 'super_admin').length, 1);
  assert.equal(getAccessibleNavItems(sample, 'student').length, 1);
  assert.equal(getAccessibleNavItems(sample, 'student')[0].label, 'AI Tutor');
});
