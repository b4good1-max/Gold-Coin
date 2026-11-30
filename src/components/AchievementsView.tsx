import { CheckCircle2, Clock, Trophy } from 'lucide-react';
import { useState } from 'react';
import {
  ACHIEVEMENT_DEFINITIONS,
  AchievementCategory,
  AchievementProgressSnapshot,
} from '../types/game';
import { getAchievementCurrentValue } from '../utils/achievements';

interface AchievementsViewProps {
  stats: AchievementProgressSnapshot;
  unlockedMap: Record<string, string>;
  totalBonusPct: number;
  onBackToArena: () => void;
}

const CATEGORY_LABELS: Record<'ALL' | AchievementCategory, string> = {
  ALL: 'All Milestones',
  COMBO: 'Combo',
  MINTING: 'Minting',
  ENERGY: 'Energy',
  SYSTEMS: 'Systems',
};

const CATEGORY_TITLES: Record<AchievementCategory, string> = {
  COMBO: 'Combo Milestone',
  MINTING: 'Minting Milestone',
  ENERGY: 'Energy Milestone',
  SYSTEMS: 'Systems Milestone',
};

export function AchievementsView({
  stats,
  unlockedMap,
  totalBonusPct,
  onBackToArena,
}: AchievementsViewProps) {
  const [filter, setFilter] = useState<'ALL' | AchievementCategory>('ALL');

  const unlockedCount = Object.keys(unlockedMap).length;
  const totalCount = ACHIEVEMENT_DEFINITIONS.length;
  const maxPossiblePct = ACHIEVEMENT_DEFINITIONS.reduce(
    (sum, item) => sum + item.multiplierPct,
    0
  );
  const multiplierValue = (1 + totalBonusPct / 100).toFixed(2);

  const visibleAchievements =
    filter === 'ALL'
      ? ACHIEVEMENT_DEFINITIONS
      : ACHIEVEMENT_DEFINITIONS.filter((item) => item.category === filter);

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-8 py-8 lg:py-10 space-y-6">
      <div className="bg-[#131C26] border border-slate-800/90 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-100">
                Milestones & Permanent Multipliers
              </h1>
            </div>
            <p className="mt-2 text-sm text-slate-300 max-w-2xl leading-relaxed">
              Every completed milestone permanently multiplies all ClickBank Energy earned from
              manual taps, background auto-nodes, and passive trickle generation.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToArena}
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0B1117] hover:bg-slate-800 border border-slate-700 text-sm font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            Back to Forge
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-[#0B1117]/80 border border-slate-800">
          <div>
            <span className="block text-xs text-slate-400">Permanent Multiplier</span>
            <span className="mt-1 block font-mono tabular-nums text-lg font-semibold text-amber-400">
              {multiplierValue}x (+{totalBonusPct}%)
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-400">Milestones Completed</span>
            <span className="mt-1 block font-mono tabular-nums text-lg font-semibold text-emerald-400">
              {unlockedCount} / {totalCount}
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-400">Peak Tap Combo</span>
            <span className="mt-1 block font-mono tabular-nums text-lg font-semibold text-slate-100">
              {stats.maxComboTaps.toLocaleString()} taps
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-400">Lifetime Coins Minted</span>
            <span className="mt-1 block font-mono tabular-nums text-lg font-semibold text-slate-100">
              {stats.coinsMinted.toLocaleString()} Coins
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#131C26] border border-slate-800"
          role="tablist"
          aria-label="Filter milestones by category"
        >
          {(Object.keys(CATEGORY_LABELS) as Array<'ALL' | AchievementCategory>).map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={filter === cat}
              onClick={() => setFilter(cat)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                filter === cat
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800/70'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <p className="text-xs font-mono tabular-nums text-slate-400">
          Unlocked +{totalBonusPct}% of +{maxPossiblePct}% total multiplier pool
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {visibleAchievements.map((item) => {
          const unlockedIso = unlockedMap[item.id];
          const isUnlocked = Boolean(unlockedIso);
          const currentVal = getAchievementCurrentValue(item, stats);
          const clampedCurrent = Math.min(item.target, currentVal);
          const ratio = Math.min(1, currentVal / item.target);
          const pct = Math.floor(ratio * 100);

          return (
            <article
              key={item.id}
              className={`bg-[#131C26] border rounded-2xl p-6 flex flex-col justify-between gap-4 transition-colors ${
                isUnlocked ? 'border-emerald-500/45' : 'border-slate-800/90'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-3 text-xs text-slate-400">
                  <span>
                    {CATEGORY_TITLES[item.category]} · +{item.multiplierPct}% Permanent Energy
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium shrink-0 ${
                      isUnlocked ? 'text-emerald-400' : 'text-slate-400'
                    }`}
                  >
                    {isUnlocked ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Completed</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-3.5 h-3.5" />
                        <span>In Progress</span>
                      </>
                    )}
                  </span>
                </div>

                <h2 className="mt-2 font-display text-lg font-bold text-slate-100">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="space-y-2 pt-3 border-t border-slate-800/80">
                <div className="flex items-center justify-between gap-3 text-xs font-mono tabular-nums">
                  <span className="text-slate-300">
                    {isUnlocked ? item.target.toLocaleString() : clampedCurrent.toLocaleString()} /{' '}
                    {item.target.toLocaleString()} {item.unitLabel}
                  </span>
                  <span className={isUnlocked ? 'text-emerald-400' : 'text-amber-400'}>
                    {isUnlocked
                      ? `Unlocked ${new Date(unlockedIso).toLocaleDateString()}`
                      : `${pct}%`}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#0B1117] border border-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-transform duration-200 origin-left ${
                      isUnlocked ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                    style={{ transform: `scaleX(${isUnlocked ? 1 : ratio})` }}
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
