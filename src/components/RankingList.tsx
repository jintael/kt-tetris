import React from 'react';
import { Trophy } from 'lucide-react';
import { DIFFICULTY_CONFIG } from '../game/constants';
import { RankEntry } from '../game/types';

interface RankingListProps {
  rankings: RankEntry[];
  highlightId?: string | null;
  compact?: boolean;
}

export const RankingList: React.FC<RankingListProps> = ({
  rankings,
  highlightId = null,
  compact = false,
}) => {
  return (
    <div
      className={`w-full rounded-2xl bg-white/85 border border-[#DFCFF8] text-left ${
        compact ? 'px-2.5 py-2' : 'px-3 py-2.5'
      }`}
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#4A3869]">
          <Trophy className="w-3.5 h-3.5 text-[#D29524] shrink-0" />
          <span>TOP 10 랭킹</span>
        </span>
        <span className="text-[10px] font-bold text-[#7A679B]">점수 · 난이도</span>
      </div>

      {rankings.length === 0 ? (
        <p className="py-2.5 text-center text-[11px] sm:text-xs font-semibold text-[#746196] leading-relaxed">
          아직 기록이 없어요.
          <br />
          첫 게임을 플레이해 1위에 도전해 보세요!
        </p>
      ) : (
        <ol className="divide-y divide-[#EFE8FC]" aria-label="TOP 10 랭킹 목록">
          {rankings.map((entry, idx) => {
            const rank = idx + 1;
            const isHighlighted = highlightId !== null && entry.id === highlightId;
            return (
              <li
                key={entry.id}
                className={`flex items-center justify-between gap-1.5 py-1 px-1.5 rounded-lg text-[11px] sm:text-xs ${
                  isHighlighted
                    ? 'bg-[#EFE6FD] font-bold text-[#3B2D54]'
                    : 'font-semibold text-[#4E3C70]'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`w-4 shrink-0 text-center tabular-nums font-bold ${
                      rank === 1
                        ? 'text-[#C88816]'
                        : rank === 2
                          ? 'text-[#6D738E]'
                          : rank === 3
                            ? 'text-[#B56D45]'
                            : 'text-[#8472A5]'
                    }`}
                  >
                    {rank}
                  </span>
                  <span className="font-display tabular-nums text-[#3B2D54] truncate">
                    {entry.score.toLocaleString()}
                  </span>
                </div>
                <span className="text-[10px] sm:text-[11px] font-bold text-[#746196] shrink-0">
                  {DIFFICULTY_CONFIG[entry.difficulty].label}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
};
