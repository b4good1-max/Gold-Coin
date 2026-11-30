import { User } from 'firebase/auth';
import { LogIn, LogOut, RefreshCw, Trophy } from 'lucide-react';
import { useState } from 'react';
import { LeaderboardMinerEntry } from '../firebase';
import { ALLOY_DETAILS } from '../types/game';

interface LeaderboardViewProps {
  entries: LeaderboardMinerEntry[];
  loading: boolean;
  error: string | null;
  currentUser: User | null;
  authReady: boolean;
  minerAlias: string;
  onChangeAlias: (next: string) => void;
  lifetimeTaps: number;
  lifetimeEnergy: number;
  coinsMinted: number;
  syncing: boolean;
  lastSyncedAtMs: number | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncScore: () => void;
  onBackToArena: () => void;
}

export function LeaderboardView({
  entries,
  loading,
  error,
  currentUser,
  authReady,
  minerAlias,
  onChangeAlias,
  lifetimeTaps,
  lifetimeEnergy,
  coinsMinted,
  syncing,
  lastSyncedAtMs,
  onSignIn,
  onSignOut,
  onSyncScore,
  onBackToArena,
}: LeaderboardViewProps) {
  const [aliasInput, setAliasInput] = useState(minerAlias);

  const handleAliasBlur = () => {
    const cleaned = aliasInput.trim().slice(0, 32);
    if (cleaned) {
      onChangeAlias(cleaned);
    } else {
      setAliasInput(minerAlias);
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-8 py-8 lg:py-10 space-y-6">
      <div className="bg-[#131C26] border border-slate-800/90 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-100">
                Global Leaderboard
              </h1>
            </div>
            <p className="mt-2 text-sm text-slate-300 max-w-2xl leading-relaxed">
              Live ranking of the top 10 highest-scoring miners worldwide by lifetime total taps.
              Sign in with Google to publish and update your miner profile.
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

        <div className="mt-6 p-5 rounded-xl bg-[#0B1117]/85 border border-slate-800 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="grid grid-cols-3 gap-6">
            <div>
              <span className="block text-xs text-slate-400">Your Lifetime Taps</span>
              <span className="mt-1 block font-mono tabular-nums text-lg font-semibold text-amber-400">
                {lifetimeTaps.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-400">Lifetime Energy</span>
              <span className="mt-1 block font-mono tabular-nums text-lg font-semibold text-slate-100">
                {Math.floor(lifetimeEnergy).toLocaleString()} CBE
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-400">Coins Minted</span>
              <span className="mt-1 block font-mono tabular-nums text-lg font-semibold text-emerald-400">
                {coinsMinted.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!authReady ? (
              <span className="text-xs font-mono text-slate-400">Checking account...</span>
            ) : !currentUser ? (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In with Google to Rank</span>
              </button>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <label htmlFor="miner-alias" className="sr-only">
                    Public Miner Alias
                  </label>
                  <input
                    id="miner-alias"
                    type="text"
                    maxLength={32}
                    value={aliasInput}
                    onChange={(e) => setAliasInput(e.target.value)}
                    onBlur={handleAliasBlur}
                    placeholder="Miner Alias"
                    className="min-h-[42px] w-44 px-3 py-1.5 rounded-lg bg-[#131C26] border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-amber-400"
                  />
                </div>
                <button
                  type="button"
                  disabled={syncing}
                  onClick={() => {
                    handleAliasBlur();
                    onSyncScore();
                  }}
                  className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                  <span>{syncing ? 'Syncing...' : 'Sync Score'}</span>
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-[#131C26] hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
                {lastSyncedAtMs && (
                  <span className="text-xs font-mono text-slate-400">
                    Synced {new Date(lastSyncedAtMs).toLocaleTimeString()}
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <div className="bg-[#131C26] border border-slate-800/90 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-slate-100">
            Top 10 Miners by Total Taps
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {entries.length} / 10 Ranked
          </span>
        </div>

        {error ? (
          <div className="p-6 text-sm text-red-300">
            Unable to load leaderboard data: {error}
          </div>
        ) : loading ? (
          <div className="p-8 text-center text-sm text-slate-400 font-mono">
            Loading global miner rankings...
          </div>
        ) : entries.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-200">
              No miners have synced to the Global Leaderboard yet.
            </p>
            <p className="text-xs text-slate-400">
              Sign in with Google above and sync your tap count to claim the #1 rank.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-xs font-medium text-slate-400">
                  <th className="py-3.5 px-6">Rank</th>
                  <th className="py-3.5 px-4">Miner</th>
                  <th className="py-3.5 px-4">Forged Coin</th>
                  <th className="py-3.5 px-4 text-right">Total Taps</th>
                  <th className="py-3.5 px-4 text-right">Total Energy</th>
                  <th className="py-3.5 px-4 text-right">Minted</th>
                  <th className="py-3.5 px-6 text-right">Streak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {entries.map((entry, idx) => {
                  const isSelf = currentUser?.uid === entry.uid;
                  return (
                    <tr
                      key={entry.uid}
                      className={
                        isSelf
                          ? 'bg-amber-500/10 text-slate-100'
                          : 'hover:bg-[#0B1117]/50 text-slate-200'
                      }
                    >
                      <td className="py-4 px-6 font-mono tabular-nums font-semibold">
                        <span
                          className={
                            idx === 0
                              ? 'text-amber-400'
                              : idx === 1
                                ? 'text-slate-200'
                                : idx === 2
                                  ? 'text-amber-600'
                                  : 'text-slate-400'
                          }
                        >
                          #{idx + 1}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <span className="font-semibold text-slate-100">
                          {entry.displayName}
                        </span>
                        {isSelf && (
                          <span className="ml-2 text-xs font-mono text-amber-400">
                            (You)
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-slate-200">{entry.coinName}</span>
                        <span className="ml-2 text-xs font-mono text-slate-400">
                          {entry.coinSymbol} · {ALLOY_DETAILS[entry.alloy].label}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right font-mono tabular-nums font-semibold text-amber-400">
                        {entry.totalTaps.toLocaleString()}
                      </td>
                      <td className="py-4 px-4 text-right font-mono tabular-nums text-slate-300">
                        {Math.floor(entry.totalEnergy).toLocaleString()} CBE
                      </td>
                      <td className="py-4 px-4 text-right font-mono tabular-nums text-emerald-400">
                        {entry.coinsMinted.toLocaleString()}
                      </td>
                      <td className="py-4 px-6 text-right font-mono tabular-nums text-slate-300">
                        {entry.streakDays}d
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
