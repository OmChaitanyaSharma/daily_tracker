import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { db, type CodingLog } from '../db';
import { CODING_PLATFORMS, getCodingPlatformMeta } from '../utils/codingPlatforms';
import { validateBackupPayload, KNOWN_COLLECTIONS } from '../utils/backupValidation';

describe('Coding Questions Tracker', () => {
  beforeEach(async () => {
    await db.codingLogs.clear();
  });

  it('defines all four required platforms (LeetCode, CodeChef, A2OJ Striver, Others)', () => {
    const ids = CODING_PLATFORMS.map(p => p.id);
    expect(ids).toEqual(['leetcode', 'codechef', 'a2oj_striver', 'others']);
    expect(getCodingPlatformMeta('leetcode').label).toBe('LeetCode');
    expect(getCodingPlatformMeta('codechef').label).toBe('CodeChef');
    expect(getCodingPlatformMeta('a2oj_striver').label).toBe('A2OJ Striver');
    expect(getCodingPlatformMeta('others').label).toBe('Others');
  });

  it('stores, updates, queries, and deletes coding question logs in Dexie', async () => {
    const entries: CodingLog[] = [
      { id: 'c1', date: '2026-12-25', platform: 'leetcode', count: 3, notes: 'Sliding window', createdAt: '2026-12-25T10:00:00Z' },
      { id: 'c2', date: '2026-12-25', platform: 'codechef', count: 2, createdAt: '2026-12-25T12:00:00Z' },
      { id: 'c3', date: '2026-12-25', platform: 'a2oj_striver', count: 4, notes: 'DP sheet', createdAt: '2026-12-25T15:00:00Z' },
      { id: 'c4', date: '2026-12-24', platform: 'others', count: 1, customPlatform: 'Codeforces', notes: 'Div 2 A', createdAt: '2026-12-24T18:00:00Z' }
    ];

    await db.codingLogs.bulkAdd(entries);

    const dec25 = await db.codingLogs.where('date').equals('2026-12-25').toArray();
    expect(dec25).toHaveLength(3);
    expect(dec25.reduce((sum, l) => sum + l.count, 0)).toBe(9);

    const cf = await db.codingLogs.get('c4');
    expect(cf?.customPlatform).toBe('Codeforces');

    await db.codingLogs.update('c1', { count: 5 });
    expect((await db.codingLogs.get('c1'))?.count).toBe(5);

    await db.codingLogs.delete('c2');
    expect(await db.codingLogs.count()).toBe(3);
  });

  it('includes codingLogs and scheduleSlots in backup validation schema', () => {
    expect(KNOWN_COLLECTIONS).toContain('codingLogs');
    expect(KNOWN_COLLECTIONS).toContain('scheduleSlots');
    const result = validateBackupPayload({
      _app: 'daily-tracker',
      data: {
        codingLogs: [{ id: 'c1', date: '2026-12-25', platform: 'leetcode', count: 2, createdAt: '2026-12-25T00:00:00Z' }],
        scheduleSlots: [{ id: 's1', startTime: '09:00', endTime: '10:00', title: 'Morning Launch', dayOfWeek: -1 }]
      }
    });
    expect(result.valid).toBe(true);
  });
});
