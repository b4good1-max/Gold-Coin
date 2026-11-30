import { Cpu, Flame, Pause, Play, X, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  ALLOY_DETAILS,
  AUTO_NODE_DURATIONS,
  AutoNodeDurationHours,
  AutoNodeState,
  CoinConfig,
  DailyStreakState,
  GameState,
  RippleRing,
  SurgeOrb,
  TARGET_FORGE_ENERGY,
  TapBurstEvent,
  TapParticle,
  UpgradeItem,
} from '../types/game';
import { formatRemainingHms } from '../utils/autoNode';
import { calculateStreakTapBonus } from '../utils/streak';
import { CoinArtwork } from './CoinArtwork';
import { ForgeParticleCanvas } from './ForgeParticleCanvas';

interface ForgeArenaProps {
  gameState: GameState;
  coinConfig: CoinConfig;
  forgeEnergy: number;
  spendableEnergy: number;
  tapPower: number;
  baseTapPower: number;
  streakTapBonus: number;
  achievementBonusPct: number;
  dailyStreak: DailyStreakState;
  autoNode: AutoNodeState;
  nodeRemainingMs: number;
  offlineSummary: {
    energy: number;
    taps: number;
    durationHours: AutoNodeDurationHours;
  } | null;
  passivePerSec: number;
  comboMultiplier: number;
  comboTaps: number;
  maxCombo: number;
  comboTimeLeftRatio: number;
  critChance: number;
  totalTaps: number;
  overclockRemainingSec: number;
  overclockCooldownSec: number;
  upgrades: UpgradeItem[];
  particles: TapParticle[];
  lastTapBurst: TapBurstEvent | null;
  ripples: RippleRing[];
  surgeOrb: SurgeOrb | null;
  onTapCore: (clientX?: number, clientY?: number) => void;
  onClaimSurgeOrb: () => void;
  onClaimDailyStreak: () => void;
  onStartAutoNode: (hours: AutoNodeDurationHours) => void;
  onStopAutoNode: () => void;
  onDismissOfflineSummary: () => void;
  onTriggerOverclock: () => void;
  onPurchaseUpgrade: (upgradeId: string) => void;
  onTogglePause: () => void;
  onResetToTitle: () => void;
}

const ARENA_BG_SRC = `${import.meta.env.BASE_URL}src/assets/images/kinetic_forge_arena_1795808269189.jpg`;

export function ForgeArena({
  gameState,
  coinConfig,
  forgeEnergy,
  spendableEnergy,
  tapPower,
  baseTapPower,
  streakTapBonus,
  achievementBonusPct,
  dailyStreak,
  autoNode,
  nodeRemainingMs,
  offlineSummary,
  passivePerSec,
  comboMultiplier,
  comboTaps,
  maxCombo,
  comboTimeLeftRatio,
  critChance,
  totalTaps,
  overclockRemainingSec,
  overclockCooldownSec,
  upgrades,
  particles,
  lastTapBurst,
  ripples,
  surgeOrb,
  onTapCore,
  onClaimSurgeOrb,
  onClaimDailyStreak,
  onStartAutoNode,
  onStopAutoNode,
  onDismissOfflineSummary,
  onTriggerOverclock,
  onPurchaseUpgrade,
  onTogglePause,
  onResetToTitle,
}: ForgeArenaProps) {
  const [isPressed, setIsPressed] = useState(false);
  const [bgError, setBgError] = useState(false);
  const [selectedHours, setSelectedHours] = useState<AutoNodeDurationHours>(
    autoNode.durationHours
  );
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const coreBtnRef = useRef<HTMLButtonElement | null>(null);

  const progressRatio = Math.min(1, forgeEnergy / TARGET_FORGE_ENERGY);
  const progressPct = (progressRatio * 100).toFixed(2);
  const coinFraction = progressRatio.toFixed(6);
  const alloyInfo = ALLOY_DETAILS[coinConfig.alloy];

  const radius = 128;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState !== 'PLAYING') return;
      if (e.code === 'Space' || e.code === 'Enter') {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'BUTTON') {
          if (e.code === 'Enter') return;
        }
        e.preventDefault();
        if (!e.repeat) {
          setIsPressed(true);
          if (arenaRef.current) {
            const rect = arenaRef.current.getBoundingClientRect();
            onTapCore(rect.left + rect.width / 2, rect.top + rect.height / 2);
          } else {
            onTapCore();
          }
          window.setTimeout(() => setIsPressed(false), 110);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, onTapCore]);

  const handleCorePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (gameState !== 'PLAYING') return;
    setIsPressed(true);
    onTapCore(e.clientX, e.clientY);
  };

  const handleCorePointerUp = () => {
    setIsPressed(false);
  };

  const getUpgradeCost = (u: UpgradeItem) =>
    Math.floor(u.baseCost * Math.pow(u.costMultiplier, u.level));

  const orbRadians = surgeOrb ? (surgeOrb.angleDeg * Math.PI) / 180 : 0;
  const orbX = Math.cos(orbRadians) * 144;
  const orbY = Math.sin(orbRadians) * 144;

  const nodeRatePerSec = autoNode.active ? autoNode.tapsPerSec * tapPower : 0;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-6 lg:py-8 space-y-6">
      {offlineSummary && (
        <div className="bg-[#131C26] border border-emerald-500/40 rounded-xl px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="text-sm text-slate-200">
            <span className="font-semibold text-emerald-400">
              Background Node ({offlineSummary.durationHours}h) Collected:
            </span>{' '}
            <span className="font-mono tabular-nums font-semibold text-slate-100">
              +{offlineSummary.energy.toLocaleString()} CBE
            </span>{' '}
            <span className="text-slate-400 font-mono tabular-nums">
              ({offlineSummary.taps.toLocaleString()} auto-taps while away)
            </span>
          </div>
          <button
            type="button"
            onClick={onDismissOfflineSummary}
            aria-label="Dismiss background node summary"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 bg-[#131C26] border border-slate-800/90 rounded-2xl p-4 sm:p-5">
        <div>
          <span className="block text-xs text-slate-400">Genesis Coin Progress</span>
          <span className="mt-1 block font-mono tabular-nums text-lg sm:text-xl font-semibold text-amber-400">
            {coinFraction} {coinConfig.symbol || 'CBK1'}
          </span>
          <span className="block text-xs text-slate-400 font-mono tabular-nums mt-0.5">
            {progressPct}% of 1.000000
          </span>
        </div>

        <div>
          <span className="block text-xs text-slate-400">Spendable Energy</span>
          <span className="mt-1 block font-mono tabular-nums text-lg sm:text-xl font-semibold text-slate-100">
            {Math.floor(spendableEnergy).toLocaleString()} CBE
          </span>
          <span className="block text-xs text-slate-400 font-mono tabular-nums mt-0.5">
            +{Math.round(passivePerSec)} CBE/sec passive
          </span>
        </div>

        <div>
          <span className="block text-xs text-slate-400">Tap Output</span>
          <span className="mt-1 block font-mono tabular-nums text-lg sm:text-xl font-semibold text-slate-100">
            +{Math.round(tapPower * comboMultiplier * (overclockRemainingSec > 0 ? 2 : 1))} CBE
          </span>
          <span className="block text-xs text-slate-400 font-mono tabular-nums mt-0.5">
            Base {baseTapPower}
            {streakTapBonus > 0 ? ` + Streak ${streakTapBonus}` : ''}
            {achievementBonusPct > 0 ? ` · +${achievementBonusPct}% Ach` : ''} ·{' '}
            {totalTaps.toLocaleString()} taps
          </span>
        </div>

        <div>
          <span className="block text-xs text-slate-400">Kinetic Combo</span>
          <span className="mt-1 block font-mono tabular-nums text-lg sm:text-xl font-semibold text-emerald-400">
            {comboMultiplier.toFixed(1)}x · {comboTaps} taps
          </span>
          <div className="mt-1.5 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-transform duration-75 origin-left"
              style={{ transform: `scaleX(${Math.max(0, Math.min(1, comboTimeLeftRatio))})` }}
            />
          </div>
          <span className="block text-[11px] text-slate-500 font-mono tabular-nums mt-1">
            Cap {maxCombo.toFixed(1)}x · Crit {Math.round(critChance * 100)}%
          </span>
        </div>

        <div className="col-span-2 lg:col-span-1 flex items-center justify-start lg:justify-end gap-2">
          <button
            type="button"
            onClick={onTogglePause}
            className="flex-1 lg:flex-initial inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#0B1117] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            {gameState === 'PAUSED' ? (
              <>
                <Play className="w-4 h-4 text-emerald-400" />
                <span>Resume</span>
              </>
            ) : (
              <>
                <Pause className="w-4 h-4 text-slate-300" />
                <span>Pause</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onResetToTitle}
            className="min-h-[44px] px-3.5 py-2.5 rounded-lg bg-[#0B1117] hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-300 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            New Coin
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div
          ref={arenaRef}
          className="lg:col-span-7 relative overflow-hidden rounded-2xl border border-slate-800/90 bg-[#131C26] p-6 sm:p-8 flex flex-col items-center justify-between min-h-[490px]"
        >
          {!bgError && (
            <img
              src={ARENA_BG_SRC}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              onError={() => setBgError(true)}
              className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-25"
            />
          )}
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0B1117]/75 via-[#0B1117]/60 to-[#0B1117]/90"
            aria-hidden="true"
          />

          <ForgeParticleCanvas
            gameState={gameState}
            comboMultiplier={comboMultiplier}
            critChance={critChance}
            overclocked={overclockRemainingSec > 0}
            lastTapBurst={lastTapBurst}
            targetButtonRef={coreBtnRef}
          />

          <div className="relative z-10 w-full flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-100">
                {coinConfig.name.trim() || 'ClickBank Genesis'}
              </h1>
              <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                Target: {Math.floor(forgeEnergy).toLocaleString()} / {TARGET_FORGE_ENERGY.toLocaleString()} CBE
              </p>
            </div>

            <button
              type="button"
              onClick={onTriggerOverclock}
              disabled={gameState !== 'PLAYING' || overclockRemainingSec > 0 || overclockCooldownSec > 0}
              className={`inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                overclockRemainingSec > 0
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : overclockCooldownSec > 0
                    ? 'bg-[#0B1117]/80 border-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-amber-500 hover:bg-amber-400 border-amber-400 text-slate-950'
              }`}
            >
              <Zap className="w-4 h-4" />
              {overclockRemainingSec > 0 ? (
                <span className="font-mono tabular-nums">Overclock 2x · {overclockRemainingSec}s</span>
              ) : overclockCooldownSec > 0 ? (
                <span className="font-mono tabular-nums">Recharge · {overclockCooldownSec}s</span>
              ) : (
                <span>Activate 2x Overclock</span>
              )}
            </button>
          </div>

          <div className="relative z-10 my-6 flex items-center justify-center w-[300px] h-[300px] sm:w-[320px] sm:h-[320px]">
            <svg
              className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
              viewBox="0 0 300 300"
              aria-hidden="true"
            >
              <circle
                cx="150"
                cy="150"
                r={radius}
                fill="none"
                stroke="rgba(148, 163, 184, 0.16)"
                strokeWidth="8"
              />
              <circle
                cx="150"
                cy="150"
                r={radius}
                fill="none"
                stroke={overclockRemainingSec > 0 ? '#34D399' : alloyInfo.ringHex}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-[stroke-dashoffset] duration-100"
              />
            </svg>

            {ripples.map((r) => (
              <span
                key={r.id}
                aria-hidden="true"
                className="pointer-events-none absolute w-52 h-52 rounded-full border-2 border-amber-400/60 animate-ripple"
              />
            ))}

            <button
              ref={coreBtnRef}
              type="button"
              onPointerDown={handleCorePointerDown}
              onPointerUp={handleCorePointerUp}
              onPointerLeave={handleCorePointerUp}
              disabled={gameState !== 'PLAYING'}
              aria-label="Tap to generate ClickBank Energy"
              className={`relative rounded-full p-2 transition-transform duration-100 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400/70 disabled:opacity-60 disabled:cursor-not-allowed ${
                isPressed ? 'scale-95' : 'hover:scale-[1.02] scale-100'
              }`}
            >
              <CoinArtwork
                alloy={coinConfig.alloy}
                symbol={coinConfig.symbol}
                sizeClass="w-48 h-48 sm:w-52 sm:h-52"
                className={overclockRemainingSec > 0 ? 'ring-4 ring-emerald-400/60' : ''}
              />
            </button>

            {surgeOrb && gameState === 'PLAYING' && (
              <button
                type="button"
                onClick={onClaimSurgeOrb}
                style={{
                  transform: `translate(${orbX}px, ${orbY}px)`,
                }}
                aria-label={`Claim ClickBank Surge Orb for +${surgeOrb.reward} energy`}
                className="absolute z-20 min-w-[44px] min-h-[44px] px-3 py-2 rounded-full bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-mono tabular-nums text-xs font-bold shadow-lg border-2 border-white/60 transition-transform hover:scale-110 cursor-pointer"
              >
                +{surgeOrb.reward}
              </button>
            )}

            {particles.map((p) => (
              <span
                key={p.id}
                style={{ left: p.x, top: p.y }}
                aria-hidden="true"
                className={`pointer-events-none fixed z-30 font-mono tabular-nums font-bold animate-float-up ${
                  p.isCrit ? 'text-lg text-amber-300' : 'text-sm text-slate-100'
                }`}
              >
                +{p.amount} {p.isCrit ? 'CRIT' : ''}
              </span>
            ))}

            {gameState === 'PAUSED' && (
              <div className="absolute inset-0 z-30 rounded-full bg-[#0B1117]/85 backdrop-blur-xs flex flex-col items-center justify-center text-center p-6">
                <span className="font-display text-xl font-bold text-slate-100">Forge Paused</span>
                <button
                  type="button"
                  onClick={onTogglePause}
                  className="mt-3 min-h-[44px] px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold cursor-pointer"
                >
                  Resume
                </button>
              </div>
            )}
          </div>

          <div className="relative z-10 w-full">
            <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
              <span>Click, tap, or press Space to charge the coin</span>
              <span className="font-mono tabular-nums">{progressPct}% Charged</span>
            </div>
            <div className="h-2.5 w-full bg-[#0B1117] border border-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-transform duration-100 origin-left"
                style={{ transform: `scaleX(${progressRatio})` }}
              />
            </div>
          </div>
        </div>

        <aside className="lg:col-span-5 bg-[#131C26] border border-slate-800/90 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-slate-800">
              <h2 className="font-display text-lg font-bold text-slate-100">
                Kinetic Energy Boosters
              </h2>
              <span className="text-xs text-slate-400">
                Upgrades preserve forge progress
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {upgrades.map((u) => {
                const cost = getUpgradeCost(u);
                const isMaxed = u.level >= u.maxLevel;
                const canAfford = !isMaxed && spendableEnergy >= cost && gameState === 'PLAYING';

                const benefitLabel =
                  u.tapBonus > 0 && u.passivePerSec > 0
                    ? `+${u.tapBonus}/tap · +${u.passivePerSec}/s`
                    : u.tapBonus > 0 && u.comboCapBonus > 0
                      ? `+${u.tapBonus}/tap · +${u.comboCapBonus}x max combo`
                      : u.tapBonus > 0 && u.critBonus > 0
                        ? `+${u.tapBonus}/tap · +${Math.round(u.critBonus * 100)}% crit`
                        : u.tapBonus > 0
                          ? `+${u.tapBonus} CBE/tap`
                          : `+${u.passivePerSec} CBE/sec`;

                return (
                  <div
                    key={u.id}
                    className="p-3.5 rounded-xl bg-[#0B1117]/80 border border-slate-800 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                        <span className="truncate">{u.name}</span>
                        <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                          Lv {u.level}/{u.maxLevel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5 leading-snug">
                        {u.description}
                      </p>
                      <span className="inline-block mt-1 text-xs font-mono tabular-nums text-amber-400">
                        {benefitLabel}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onPurchaseUpgrade(u.id)}
                      className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-mono tabular-nums font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                        isMaxed
                          ? 'bg-slate-800 text-slate-400 cursor-default'
                          : canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                            : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {isMaxed ? 'Maxed' : `${cost.toLocaleString()} CBE`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-slate-200 font-medium">
                <Flame className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  {dailyStreak.currentStreak > 0
                    ? `Day ${dailyStreak.currentStreak} Streak · +${streakTapBonus} base CBE/tap`
                    : 'Daily Mining Streak'}
                </span>
              </div>
              {dailyStreak.canClaimToday ? (
                <button
                  type="button"
                  onClick={onClaimDailyStreak}
                  className="min-h-[36px] px-3 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono tabular-nums font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Claim Day {dailyStreak.nextStreakIfClaimed} (+
                  {calculateStreakTapBonus(dailyStreak.nextStreakIfClaimed)}/tap)
                </button>
              ) : (
                <span className="font-mono tabular-nums text-slate-400 whitespace-nowrap shrink-0">
                  Best: {dailyStreak.bestStreak}d
                </span>
              )}
            </div>
          </div>
        </aside>
      </div>

      <div className="bg-[#131C26] border border-slate-800/90 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-4 h-4 text-amber-400 shrink-0" />
            <h2 className="font-display text-lg font-bold text-slate-100">
              Auto-Tap Background Node
            </h2>
            <span
              className={`text-xs font-mono tabular-nums ${
                autoNode.active ? 'text-emerald-400' : 'text-slate-400'
              }`}
            >
              · {autoNode.active ? `Active (${autoNode.durationHours}h)` : 'Standby'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400">
            Runs {autoNode.tapsPerSec} auto-taps/sec (+{(autoNode.tapsPerSec * tapPower).toLocaleString()} CBE/sec) in the background for 4, 8, or 12 hours, even if you close or minimize the tab.
          </p>
          {autoNode.active && (
            <div className="pt-1 flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-slate-300">
              <span>Remaining: {formatRemainingHms(nodeRemainingMs)}</span>
              <span aria-hidden="true">·</span>
              <span>Rate: +{nodeRatePerSec.toLocaleString()} CBE/sec</span>
              <span aria-hidden="true">·</span>
              <span>
                Node Mined: +{autoNode.energyMined.toLocaleString()} CBE ({autoNode.autoTapsCount.toLocaleString()} taps)
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div
            className="inline-flex items-center gap-1 p-1 bg-[#0B1117] border border-slate-800 rounded-lg"
            role="group"
            aria-label="Select background node duration"
          >
            {AUTO_NODE_DURATIONS.map((hours) => {
              const isSelected = selectedHours === hours;
              return (
                <button
                  key={hours}
                  type="button"
                  onClick={() => setSelectedHours(hours)}
                  className={`min-h-[38px] px-3.5 py-1.5 text-xs font-mono tabular-nums font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-slate-800 text-amber-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {hours}h Node
                </button>
              );
            })}
          </div>

          {autoNode.active && autoNode.durationHours === selectedHours ? (
            <button
              type="button"
              onClick={onStopAutoNode}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0B1117] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              Stop Node
            </button>
          ) : (
            <button
              type="button"
              disabled={gameState !== 'PLAYING'}
              onClick={() => onStartAutoNode(selectedHours)}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-xs font-semibold text-slate-950 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              {autoNode.active ? `Switch to ${selectedHours}h` : `Start ${selectedHours}h Node`}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
