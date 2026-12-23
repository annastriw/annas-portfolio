import assert from 'node:assert/strict';
import test from 'node:test';
import { combineContributions, parseGitLabCalendar } from '../src/lib/code-contributions.ts';

test('combines both platforms by date and fills gaps in a valid GitLab snapshot', () => {
  const github = [
    { date: '2026-12-09', count: 2, level: 1 },
    { date: '2026-12-10', count: 4, level: 2 },
  ];
  const days = combineContributions(github, {
    updatedAt: '2026-12-10T23:00:00Z',
    days: { '2026-12-10': 3 },
  });
  assert.deepEqual(days.slice(-2), [
    { date: '2026-12-09', count: 2, level: 1, github: 2, gitlab: 0 },
    { date: '2026-12-10', count: 7, level: 2, github: 4, gitlab: 3 },
  ]);
});

test('preserves contributions from a newer source without inventing a complete total', () => {
  const github = [{ date: '2026-12-10', count: null, level: 3 }];
  const days = combineContributions(github, {
    updatedAt: '2026-12-11T23:00:00Z',
    days: { '2026-12-10': 1, '2026-12-11': 12 },
  });
  assert.deepEqual(days.slice(-2), [
    { date: '2026-12-10', count: null, level: 3, github: null, gitlab: 1 },
    { date: '2026-12-11', count: null, level: 4, github: null, gitlab: 12 },
  ]);
});

test('rejects malformed GitLab responses and accepts an inactive public profile', () => {
  assert.deepEqual(parseGitLabCalendar({}), {});
  assert.throws(() => parseGitLabCalendar([]));
  assert.throws(() => parseGitLabCalendar({ '2026-02-30': 2 }));
  assert.throws(() => parseGitLabCalendar({ '2026-12-10': -1 }));
  assert.throws(() => parseGitLabCalendar({ '2026-12-10': '2' }));
});
