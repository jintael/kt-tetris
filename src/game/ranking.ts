import { RANKING_STORAGE_KEY } from './constants';
import { Difficulty, RankEntry } from './types';

const MAX_RANKINGS = 10;

function isValidDifficulty(value: unknown): value is Difficulty {
  return value === 'easy' || value === 'normal' || value === 'hard';
}

export function compareRankEntries(a: RankEntry, b: RankEntry): number {
  if (b.score !== a.score) {
    return b.score - a.score;
  }
  return a.achievedAt - b.achievedAt;
}

export function loadRankings(): RankEntry[] {
  try {
    const raw = window.localStorage.getItem(RANKING_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const valid: RankEntry[] = parsed
      .filter(
        (item): item is RankEntry =>
          item !== null &&
          typeof item === 'object' &&
          typeof item.id === 'string' &&
          typeof item.score === 'number' &&
          Number.isFinite(item.score) &&
          item.score >= 0 &&
          isValidDifficulty(item.difficulty) &&
          typeof item.achievedAt === 'number' &&
          Number.isFinite(item.achievedAt)
      )
      .sort(compareRankEntries)
      .slice(0, MAX_RANKINGS);

    return valid;
  } catch {
    return [];
  }
}

export function saveRankings(entries: RankEntry[]): RankEntry[] {
  const sortedTop = [...entries].sort(compareRankEntries).slice(0, MAX_RANKINGS);
  try {
    window.localStorage.setItem(RANKING_STORAGE_KEY, JSON.stringify(sortedTop));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
  return sortedTop;
}

export function recordRankingScore(
  score: number,
  difficulty: Difficulty
): { rankings: RankEntry[]; insertedId: string; madeTopTen: boolean } {
  const current = loadRankings();
  const maxTimestamp = current.reduce((max, item) => Math.max(max, item.achievedAt), 0);
  const achievedAt = Math.max(Date.now(), maxTimestamp + 1);
  const insertedId = `${achievedAt}-${Math.random().toString(36).slice(2, 7)}`;

  const nextEntry: RankEntry = {
    id: insertedId,
    score: Math.max(0, Math.floor(score)),
    difficulty,
    achievedAt,
  };

  const rankings = saveRankings([...current, nextEntry]);
  const madeTopTen = rankings.some((entry) => entry.id === insertedId);

  return { rankings, insertedId, madeTopTen };
}
