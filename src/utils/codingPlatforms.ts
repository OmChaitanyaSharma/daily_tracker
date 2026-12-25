import type { CodingPlatform } from '../db';

export interface CodingPlatformMeta {
  id: CodingPlatform;
  label: string;
  shortLabel: string;
  color: string;
  bgColor: string;
  description: string;
}

export const CODING_PLATFORMS: CodingPlatformMeta[] = [
  {
    id: 'leetcode',
    label: 'LeetCode',
    shortLabel: 'LC',
    color: 'var(--accent-yellow)',
    bgColor: 'var(--accent-yellow-bg)',
    description: 'DSA patterns, daily challenge & contests'
  },
  {
    id: 'codechef',
    label: 'CodeChef',
    shortLabel: 'CC',
    color: 'var(--accent-blue)',
    bgColor: 'var(--accent-blue-bg)',
    description: 'Starters, rating practice & CP drills'
  },
  {
    id: 'a2oj_striver',
    label: 'A2OJ Striver',
    shortLabel: 'A2OJ',
    color: 'var(--accent-red)',
    bgColor: 'var(--accent-red-bg)',
    description: 'Striver A2Z / SDE Sheet & A2OJ ladders'
  },
  {
    id: 'others',
    label: 'Others',
    shortLabel: 'Other',
    color: 'var(--accent-green)',
    bgColor: 'var(--accent-green-bg)',
    description: 'Codeforces, CSES, HackerRank, GFG, custom'
  }
];

export function getCodingPlatformMeta(platform: CodingPlatform): CodingPlatformMeta {
  return CODING_PLATFORMS.find(p => p.id === platform) || CODING_PLATFORMS[3];
}
