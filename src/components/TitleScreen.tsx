import { Flame } from 'lucide-react';
import {
  ALLOY_DETAILS,
  CoinAlloy,
  CoinConfig,
  DailyStreakState,
  STREAK_TAP_BONUS_PER_DAY,
  TARGET_FORGE_ENERGY,
} from '../types/game';
import { calculateStreakTapBonus } from '../utils/streak';
import { CoinArtwork } from './CoinArtwork';

interface TitleScreenProps {
  coinConfig: CoinConfig;
  onChangeConfig: (next: CoinConfig) => void;
  dailyStreak: DailyStreakState;
  streakTapBonus: number;
  onClaimDailyStreak: () => void;
  onStartGame: () => void;
  onOpenContract: () => void;
}

const ALLOY_KEYS: CoinAlloy[] = ['solid-gold', 'obsidian-gold', 'platinum-mint'];

export function TitleScreen({
  coinConfig,
  onChangeConfig,
  dailyStreak,
  streakTapBonus,
  onClaimDailyStreak,
  onStartGame,
  onOpenContract,
}: TitleScreenProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartGame();
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-8 py-10 lg:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-[#131C26] border border-slate-800/90 rounded-2xl p-6 sm:p-10">
          <div>
            <p className="text-xs font-medium text-amber-400 tracking-wide mb-3">
              Interactive Kinetic Tapper · 1-of-1 Coin Forge
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-100 leading-[1.1] max-w-xl [text-wrap:balance]">
              Generate ClickBank Energy to Forge One Coin
            </h1>
            <p className="mt-4 text-base text-slate-300 leading-relaxed max-w-xl">
              Tap or click the kinetic core to build ClickBank Energy, trigger combo multipliers,
              and reach {TARGET_FORGE_ENERGY.toLocaleString()} CBE to mint your single custom coin
              inside the game.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="coin-name"
                  className="block text-xs font-medium text-slate-300 mb-2"
                >
                  Coin Name
                </label>
                <input
                  id="coin-name"
                  type="text"
                  maxLength={28}
                  value={coinConfig.name}
                  onChange={(e) =>
                    onChangeConfig({ ...coinConfig, name: e.target.value })
                  }
                  placeholder="ClickBank Genesis"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#0B1117] border border-slate-700 text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label
                  htmlFor="coin-symbol"
                  className="block text-xs font-medium text-slate-300 mb-2"
                >
                  Ticker Symbol
                </label>
                <input
                  id="coin-symbol"
                  type="text"
                  maxLength={6}
                  value={coinConfig.symbol}
                  onChange={(e) =>
                    onChangeConfig({
                      ...coinConfig,
                      symbol: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                    })
                  }
                  placeholder="CBK1"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#0B1117] border border-slate-700 text-slate-100 placeholder-slate-500 font-mono text-sm uppercase focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-300 mb-2">
                Coin Alloy Finish
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {ALLOY_KEYS.map((key) => {
                  const selected = coinConfig.alloy === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onChangeConfig({ ...coinConfig, alloy: key })}
                      className={`min-h-[44px] px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                        selected
                          ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                          : 'bg-[#0B1117] border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span className="text-xs font-semibold">{ALLOY_DETAILS[key].label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="submit"
                className="min-h-[46px] px-7 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                Start Game
              </button>
              <button
                type="button"
                onClick={onOpenContract}
                className="min-h-[46px] px-5 py-3 rounded-lg bg-[#0B1117] hover:bg-slate-800 border border-slate-700 text-slate-200 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                Preview Smart Contract
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between bg-[#131C26] border border-slate-800/90 rounded-2xl p-6 sm:p-10">
          <div className="flex flex-col items-center text-center py-4">
            <div className="relative p-5 rounded-full bg-[#0B1117] border border-slate-800">
              <CoinArtwork
                alloy={coinConfig.alloy}
                symbol={coinConfig.symbol}
                sizeClass="w-48 h-48 sm:w-56 sm:h-56"
              />
            </div>

            <div className="mt-6">
              <h2 className="font-display text-2xl font-bold text-slate-100">
                {coinConfig.name.trim() || 'ClickBank Genesis'}
              </h2>
              <div className="mt-1 flex items-center justify-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
                <span>{coinConfig.symbol || 'CBK1'}</span>
                <span aria-hidden="true">·</span>
                <span>Supply: 1.000000</span>
                <span aria-hidden="true">·</span>
                <span>{ALLOY_DETAILS[coinConfig.alloy].label}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-slate-800 space-y-4">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                  <Flame className="w-4 h-4 text-amber-400" />
                  <span>Daily Mining Streak</span>
                </div>
                <p className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                  {dailyStreak.currentStreak > 0
                    ? `Day ${dailyStreak.currentStreak} · +${streakTapBonus} base CBE/tap`
                    : `Ready for Day 1 · +${STREAK_TAP_BONUS_PER_DAY} base CBE/tap`}
                  {dailyStreak.bestStreak > 0 ? ` · Best: ${dailyStreak.bestStreak}d` : ''}
                </p>
              </div>

              {dailyStreak.canClaimToday ? (
                <button
                  type="button"
                  onClick={onClaimDailyStreak}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Claim Day {dailyStreak.nextStreakIfClaimed} (+
                  {calculateStreakTapBonus(dailyStreak.nextStreakIfClaimed)}/tap)
                </button>
              ) : (
                <span className="text-xs font-mono tabular-nums text-emerald-400 whitespace-nowrap shrink-0">
                  Checked In Today
                </span>
              )}
            </div>

            <div className="flex items-start justify-between gap-4 text-sm">
              <span className="font-medium text-slate-200">01. Tap for Energy</span>
              <span className="text-slate-400 text-right">
                Click, tap, or press Space to build combos up to 5.0x
              </span>
            </div>
            <div className="flex items-start justify-between gap-4 text-sm">
              <span className="font-medium text-slate-200">02. Daily Return Bonus</span>
              <span className="text-slate-400 text-right">
                +{STREAK_TAP_BONUS_PER_DAY} base CBE/tap per consecutive day
              </span>
            </div>
            <div className="flex items-start justify-between gap-4 text-sm">
              <span className="font-medium text-slate-200">03. Stamp & Export</span>
              <span className="text-slate-400 text-right">
                Mint 1 coin in-game and unlock its Solidity ERC-20 file
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
