import { User, onAuthStateChanged } from 'firebase/auth';
import { Trophy, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AchievementsView } from './components/AchievementsView';
import { ContractKitView } from './components/ContractKitView';
import { ForgeArena } from './components/ForgeArena';
import { IpoCountdownSection } from './components/IpoCountdownSection';
import { LeaderboardView } from './components/LeaderboardView';
import { RulesView } from './components/RulesView';
import { TitleScreen } from './components/TitleScreen';
import { TopBar } from './components/TopBar';
import { VictoryScreen } from './components/VictoryScreen';
import { WalletView } from './components/WalletView';
import {
  LeaderboardMinerEntry,
  auth,
  signInWithGooglePopup,
  signOutUser,
  subscribeTopMiners,
  syncMinerScore,
} from './firebase';
import {
  AchievementDefinition,
  AchievementProgressSnapshot,
  ActiveView,
  AutoNodeDurationHours,
  AutoNodeState,
  CoinConfig,
  DailyStreakState,
  GameState,
  INITIAL_UPGRADES,
  MintReceipt,
  RippleRing,
  SurgeOrb,
  TARGET_FORGE_ENERGY,
  TapBurstEvent,
  TapParticle,
  UpgradeItem,
} from './types/game';
import {
  clearPersistedSnapshot,
  loadAutoNodeState,
  loadPersistedSnapshot,
  savePersistedSnapshot,
  settleAutoNodeElapsed,
  startAutoNodeSession,
  stopAutoNodeSession,
} from './utils/autoNode';
import { computeMintReceiptHash } from './utils/cryptoBlueprint';
import {
  playComboTierSound,
  playMintCompleteSound,
  playOverclockSound,
  playSurgeSound,
  playTapSound,
  playUpgradeSound,
} from './utils/sound';
import {
  calculateAchievementBonusPct,
  evaluateAchievements,
  loadUnlockedAchievements,
  saveUnlockedAchievements,
} from './utils/achievements';
import {
  calculateStreakTapBonus,
  claimDailyStreak,
  loadDailyStreakState,
} from './utils/streak';

const BASE_TAP_POWER = 25;
const BASE_CRIT_CHANCE = 0.08;
const BASE_COMBO_CAP = 3.0;
const COMBO_DECAY_MS = 1800;
const LIFETIME_STORAGE_KEY = 'clickbank_mint_lifetime_v1';
const VAULT_STORAGE_KEY = 'clickbank_mint_vault_v1';

interface LifetimeStats {
  taps: number;
  energy: number;
  coinsMinted: number;
  alias: string;
  maxComboTaps: number;
  surgeOrbsClaimed: number;
}

function loadMintedVault(): MintReceipt[] {
  try {
    const raw = window.localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MintReceipt[]) : [];
  } catch {
    return [];
  }
}

function loadLifetimeStats(): LifetimeStats {
  try {
    const raw = window.localStorage.getItem(LIFETIME_STORAGE_KEY);
    if (!raw) {
      return {
        taps: 0,
        energy: 0,
        coinsMinted: 0,
        alias: '',
        maxComboTaps: 0,
        surgeOrbsClaimed: 0,
      };
    }
    const parsed = JSON.parse(raw) as Partial<LifetimeStats>;
    return {
      taps: typeof parsed.taps === 'number' && parsed.taps >= 0 ? parsed.taps : 0,
      energy: typeof parsed.energy === 'number' && parsed.energy >= 0 ? parsed.energy : 0,
      coinsMinted:
        typeof parsed.coinsMinted === 'number' && parsed.coinsMinted >= 0
          ? parsed.coinsMinted
          : 0,
      alias: typeof parsed.alias === 'string' ? parsed.alias.slice(0, 32) : '',
      maxComboTaps:
        typeof parsed.maxComboTaps === 'number' && parsed.maxComboTaps >= 0
          ? parsed.maxComboTaps
          : 0,
      surgeOrbsClaimed:
        typeof parsed.surgeOrbsClaimed === 'number' && parsed.surgeOrbsClaimed >= 0
          ? parsed.surgeOrbsClaimed
          : 0,
    };
  } catch {
    return {
      taps: 0,
      energy: 0,
      coinsMinted: 0,
      alias: '',
      maxComboTaps: 0,
      surgeOrbsClaimed: 0,
    };
  }
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [activeView, setActiveView] = useState<ActiveView>('ARENA');
  const [muted, setMuted] = useState(false);

  const [coinConfig, setCoinConfig] = useState<CoinConfig>({
    name: 'ClickBank Genesis',
    symbol: 'CBK1',
    alloy: 'solid-gold',
  });

  const [forgeEnergy, setForgeEnergy] = useState(0);
  const [spendableEnergy, setSpendableEnergy] = useState(0);
  const [upgrades, setUpgrades] = useState<UpgradeItem[]>(() =>
    INITIAL_UPGRADES.map((u) => ({ ...u }))
  );

  const [comboMultiplier, setComboMultiplier] = useState(1.0);
  const [comboTaps, setComboTaps] = useState(0);
  const [peakCombo, setPeakCombo] = useState(1.0);
  const [comboExpiresAt, setComboExpiresAt] = useState(0);
  const [comboTimeLeftRatio, setComboTimeLeftRatio] = useState(0);

  const [totalTaps, setTotalTaps] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);

  const [overclockRemainingSec, setOverclockRemainingSec] = useState(0);
  const [overclockCooldownSec, setOverclockCooldownSec] = useState(0);

  const [particles, setParticles] = useState<TapParticle[]>([]);
  const [lastTapBurst, setLastTapBurst] = useState<TapBurstEvent | null>(null);
  const [ripples, setRipples] = useState<RippleRing[]>([]);
  const [surgeOrb, setSurgeOrb] = useState<SurgeOrb | null>(null);
  const [receipt, setReceipt] = useState<MintReceipt | null>(null);
  const [dailyStreak, setDailyStreak] = useState<DailyStreakState>(() =>
    loadDailyStreakState()
  );
  const [autoNode, setAutoNode] = useState<AutoNodeState>(() => loadAutoNodeState());
  const [nodeRemainingMs, setNodeRemainingMs] = useState<number>(() => {
    const initial = loadAutoNodeState();
    return initial.active && initial.expiresAt ? Math.max(0, initial.expiresAt - Date.now()) : 0;
  });
  const [offlineSummary, setOfflineSummary] = useState<{
    energy: number;
    taps: number;
    durationHours: AutoNodeDurationHours;
  } | null>(null);

  const [lifetimeStats, setLifetimeStats] = useState<LifetimeStats>(() =>
    loadLifetimeStats()
  );
  const [mintedCoins, setMintedCoins] = useState<MintReceipt[]>(() =>
    loadMintedVault()
  );
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardMinerEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
  const [syncingScore, setSyncingScore] = useState(false);
  const [lastSyncedAtMs, setLastSyncedAtMs] = useState<number | null>(null);

  const [unlockedAchievements, setUnlockedAchievements] = useState<Record<string, string>>(() =>
    loadUnlockedAchievements()
  );
  const [achievementToast, setAchievementToast] = useState<AchievementDefinition | null>(null);

  const nextIdRef = useRef(1);
  const nextOrbAtRef = useRef(0);
  const victoryTriggeredRef = useRef(false);
  const hydratedRef = useRef(false);
  const achievementToastTimerRef = useRef<number | null>(null);

  const streakTapBonus = calculateStreakTapBonus(dailyStreak.currentStreak);
  const achievementBonusPct = useMemo(
    () => calculateAchievementBonusPct(unlockedAchievements),
    [unlockedAchievements]
  );

  const derivedStats = useMemo(() => {
    let rawTapPower = BASE_TAP_POWER + streakTapBonus;
    let passivePerSec = 0;
    let critChance = BASE_CRIT_CHANCE;
    let maxCombo = BASE_COMBO_CAP;

    for (const u of upgrades) {
      rawTapPower += u.tapBonus * u.level;
      passivePerSec += u.passivePerSec * u.level;
      critChance += u.critBonus * u.level;
      maxCombo += u.comboCapBonus * u.level;
    }

    const achievementMultiplier = 1 + achievementBonusPct / 100;
    const tapPower = Math.round(rawTapPower * achievementMultiplier);

    return {
      tapPower,
      passivePerSec: passivePerSec * achievementMultiplier,
      critChance: Math.min(0.65, critChance),
      maxCombo,
    };
  }, [upgrades, streakTapBonus, achievementBonusPct]);

  const achievementSnapshot = useMemo<AchievementProgressSnapshot>(
    () => ({
      maxComboTaps: lifetimeStats.maxComboTaps,
      coinsMinted: Math.max(lifetimeStats.coinsMinted, mintedCoins.length),
      lifetimeTaps: lifetimeStats.taps,
      lifetimeEnergy: lifetimeStats.energy,
      bestStreakDays: Math.max(dailyStreak.bestStreak, dailyStreak.currentStreak),
      surgeOrbsClaimed: lifetimeStats.surgeOrbsClaimed,
    }),
    [lifetimeStats, mintedCoins.length, dailyStreak.bestStreak, dailyStreak.currentStreak]
  );

  useEffect(() => {
    const result = evaluateAchievements(achievementSnapshot, unlockedAchievements);
    if (result.newlyUnlocked.length > 0) {
      setUnlockedAchievements(result.updatedUnlocked);
      saveUnlockedAchievements(result.updatedUnlocked);
      playSurgeSound(muted);
      setAchievementToast(result.newlyUnlocked[result.newlyUnlocked.length - 1]);
      if (achievementToastTimerRef.current !== null) {
        window.clearTimeout(achievementToastTimerRef.current);
      }
      achievementToastTimerRef.current = window.setTimeout(() => {
        setAchievementToast(null);
      }, 5000);
    }
  }, [achievementSnapshot, unlockedAchievements, muted]);

  const completeMint = useCallback(
    async (finalTaps: number, finalPeakCombo: number, finalElapsedMs: number) => {
      if (victoryTriggeredRef.current) return;
      victoryTriggeredRef.current = true;
      setForgeEnergy(TARGET_FORGE_ENERGY);
      setGameState('VICTORY');
      setSurgeOrb(null);
      setAutoNode((prev) => (prev.active ? stopAutoNodeSession(prev) : prev));
      setNodeRemainingMs(0);
      clearPersistedSnapshot();
      playMintCompleteSound(muted);

      const completedAtIso = new Date().toISOString();
      const elapsedSeconds = Math.max(1, Math.round(finalElapsedMs / 1000));
      const sanitizedConfig: CoinConfig = {
        name: coinConfig.name.trim() || 'ClickBank Genesis',
        symbol: coinConfig.symbol.trim().toUpperCase() || 'CBK1',
        alloy: coinConfig.alloy,
      };
      const hash = await computeMintReceiptHash(
        sanitizedConfig,
        finalTaps,
        elapsedSeconds,
        completedAtIso
      );

      const mintedReceipt: MintReceipt = {
        coinName: sanitizedConfig.name,
        symbol: sanitizedConfig.symbol,
        alloy: sanitizedConfig.alloy,
        hash,
        totalTaps: finalTaps,
        peakCombo: finalPeakCombo,
        elapsedSeconds,
        completedAtIso,
      };

      setReceipt(mintedReceipt);
      setMintedCoins((prev) => {
        const next = [mintedReceipt, ...prev.filter((c) => c.hash !== hash)].slice(0, 50);
        try {
          window.localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });

      setLifetimeStats((prev) => ({
        ...prev,
        coinsMinted: prev.coinsMinted + 1,
      }));
    },
    [coinConfig, muted]
  );

  const addEnergy = useCallback((amount: number) => {
    setSpendableEnergy((prev) => prev + amount);
    setForgeEnergy((prev) => Math.min(TARGET_FORGE_ENERGY, prev + amount));
    if (amount > 0) {
      setLifetimeStats((prev) => ({ ...prev, energy: prev.energy + amount }));
    }
  }, []);

  useEffect(() => {
    if (gameState === 'PLAYING' && forgeEnergy >= TARGET_FORGE_ENERGY) {
      completeMint(totalTaps, peakCombo, elapsedMs);
    }
  }, [gameState, forgeEnergy, totalTaps, peakCombo, elapsedMs, completeMint]);

  useEffect(() => {
    if (gameState !== 'PLAYING' || activeView !== 'ARENA') return;

    const tickMs = 100;
    const intervalId = window.setInterval(() => {
      const now = Date.now();
      setElapsedMs((prev) => prev + tickMs);

      if (derivedStats.passivePerSec > 0) {
        addEnergy(derivedStats.passivePerSec * (tickMs / 1000));
      }

      if (comboExpiresAt > 0) {
        const remaining = comboExpiresAt - now;
        if (remaining <= 0) {
          setComboMultiplier(1.0);
          setComboTaps(0);
          setComboExpiresAt(0);
          setComboTimeLeftRatio(0);
        } else {
          setComboTimeLeftRatio(remaining / COMBO_DECAY_MS);
        }
      }

      setSurgeOrb((currentOrb) => {
        if (currentOrb && now >= currentOrb.expiresAt) {
          return null;
        }
        if (!currentOrb && nextOrbAtRef.current > 0 && now >= nextOrbAtRef.current) {
          nextOrbAtRef.current = now + 15000 + Math.random() * 7000;
          return {
            id: nextIdRef.current++,
            angleDeg: Math.floor(Math.random() * 360),
            reward: Math.round(derivedStats.tapPower * 18),
            expiresAt: now + 6000,
          };
        }
        return currentOrb;
      });
    }, tickMs);

    return () => window.clearInterval(intervalId);
  }, [gameState, activeView, derivedStats.passivePerSec, derivedStats.tapPower, comboExpiresAt, addEnergy]);

  useEffect(() => {
    if (gameState !== 'PLAYING' || activeView !== 'ARENA') return;

    const secTimer = window.setInterval(() => {
      setOverclockRemainingSec((prev) => (prev > 0 ? prev - 1 : 0));
      setOverclockCooldownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(secTimer);
  }, [gameState, activeView]);

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;

    const snapshot = loadPersistedSnapshot();
    const loadedNode = loadAutoNodeState();
    if (!snapshot || (snapshot.gameState !== 'PLAYING' && snapshot.gameState !== 'PAUSED')) {
      return;
    }

    const restoredUpgrades = INITIAL_UPGRADES.map((u) => ({
      ...u,
      level: Math.min(u.maxLevel, Math.max(0, snapshot.upgradeLevels[u.id] ?? 0)),
    }));

    let rawRestoredTapPower = BASE_TAP_POWER + calculateStreakTapBonus(loadDailyStreakState().currentStreak);
    for (const u of restoredUpgrades) {
      rawRestoredTapPower += u.tapBonus * u.level;
    }
    const restoredTapPower = Math.round(
      rawRestoredTapPower * (1 + calculateAchievementBonusPct(loadUnlockedAchievements()) / 100)
    );

    let restoredForge = snapshot.forgeEnergy;
    let restoredSpendable = snapshot.spendableEnergy;
    let restoredTaps = snapshot.totalTaps;

    if (loadedNode.active && snapshot.gameState === 'PLAYING') {
      const settled = settleAutoNodeElapsed(loadedNode, restoredTapPower, Date.now());
      setAutoNode(settled.updatedNode);
      setNodeRemainingMs(
        settled.updatedNode.active && settled.updatedNode.expiresAt
          ? Math.max(0, settled.updatedNode.expiresAt - Date.now())
          : 0
      );
      if (settled.settledEnergy > 0) {
        restoredForge = Math.min(TARGET_FORGE_ENERGY, restoredForge + settled.settledEnergy);
        restoredSpendable += settled.settledEnergy;
        restoredTaps += settled.settledTaps;
        setLifetimeStats((prev) => ({
          ...prev,
          taps: prev.taps + settled.settledTaps,
          energy: prev.energy + settled.settledEnergy,
        }));
        setOfflineSummary({
          energy: settled.settledEnergy,
          taps: settled.settledTaps,
          durationHours: loadedNode.durationHours,
        });
      }
    } else {
      setAutoNode(loadedNode);
    }

    setCoinConfig(snapshot.coinConfig);
    setUpgrades(restoredUpgrades);
    setForgeEnergy(restoredForge);
    setSpendableEnergy(restoredSpendable);
    setTotalTaps(restoredTaps);
    setPeakCombo(snapshot.peakCombo || 1.0);
    setElapsedMs(snapshot.elapsedMs || 0);
    setGameState(snapshot.gameState);
    nextOrbAtRef.current = Date.now() + 9000;
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    if (gameState !== 'PLAYING' && gameState !== 'PAUSED') return;

    const upgradeLevels: Record<string, number> = {};
    for (const u of upgrades) {
      upgradeLevels[u.id] = u.level;
    }

    savePersistedSnapshot({
      gameState,
      coinConfig,
      forgeEnergy,
      spendableEnergy,
      upgradeLevels,
      totalTaps,
      peakCombo,
      elapsedMs,
      savedAt: Date.now(),
    });
  }, [gameState, coinConfig, forgeEnergy, spendableEnergy, upgrades, totalTaps, peakCombo, elapsedMs]);

  useEffect(() => {
    if (!autoNode.active || gameState !== 'PLAYING') {
      if (!autoNode.active) setNodeRemainingMs(0);
      return;
    }

    const runNodeTick = (isResumeCheck: boolean) => {
      const now = Date.now();
      setAutoNode((currentNode) => {
        if (!currentNode.active) return currentNode;
        const settled = settleAutoNodeElapsed(currentNode, derivedStats.tapPower, now);
        if (settled.settledEnergy > 0) {
          addEnergy(settled.settledEnergy);
          setTotalTaps((prev) => prev + settled.settledTaps);
          setLifetimeStats((prev) => ({
            ...prev,
            taps: prev.taps + settled.settledTaps,
          }));
          if (isResumeCheck && settled.settledEnergy >= derivedStats.tapPower * 6) {
            setOfflineSummary({
              energy: settled.settledEnergy,
              taps: settled.settledTaps,
              durationHours: currentNode.durationHours,
            });
          }
        }
        setNodeRemainingMs(
          settled.updatedNode.active && settled.updatedNode.expiresAt
            ? Math.max(0, settled.updatedNode.expiresAt - now)
            : 0
        );
        return settled.updatedNode;
      });
    };

    const nodeTimer = window.setInterval(() => runNodeTick(false), 1000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        runNodeTick(true);
      }
    };
    const handleFocus = () => runNodeTick(true);

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    return () => {
      window.clearInterval(nodeTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
    };
  }, [autoNode.active, gameState, derivedStats.tapPower, addEnergy]);

  const resetAllProgress = useCallback(() => {
    victoryTriggeredRef.current = false;
    setForgeEnergy(0);
    setSpendableEnergy(0);
    setUpgrades(INITIAL_UPGRADES.map((u) => ({ ...u })));
    setComboMultiplier(1.0);
    setComboTaps(0);
    setPeakCombo(1.0);
    setComboExpiresAt(0);
    setComboTimeLeftRatio(0);
    setTotalTaps(0);
    setElapsedMs(0);
    setOverclockRemainingSec(0);
    setOverclockCooldownSec(0);
    setParticles([]);
    setLastTapBurst(null);
    setRipples([]);
    setSurgeOrb(null);
    setReceipt(null);
    setOfflineSummary(null);
    setAutoNode((prev) => stopAutoNodeSession(prev));
    setNodeRemainingMs(0);
    clearPersistedSnapshot();
    nextOrbAtRef.current = Date.now() + 9000;
  }, []);

  useEffect(() => {
    const refreshStreak = () => {
      setDailyStreak(loadDailyStreakState());
    };
    window.addEventListener('focus', refreshStreak);
    const rolloverCheckId = window.setInterval(refreshStreak, 30000);
    return () => {
      window.removeEventListener('focus', refreshStreak);
      window.clearInterval(rolloverCheckId);
    };
  }, []);

  const handleClaimDailyStreak = useCallback(() => {
    setDailyStreak((prev) => {
      if (!prev.canClaimToday) return prev;
      const updated = claimDailyStreak();
      playSurgeSound(muted);
      return updated;
    });
  }, [muted]);

  const handleStartGame = () => {
    if (dailyStreak.canClaimToday) {
      setDailyStreak(claimDailyStreak());
    }
    resetAllProgress();
    setActiveView('ARENA');
    setGameState('PLAYING');
  };

  const handlePlayAgain = () => {
    resetAllProgress();
    setActiveView('ARENA');
    setGameState('PLAYING');
  };

  const handleResetToTitle = () => {
    resetAllProgress();
    setActiveView('ARENA');
    setGameState('TITLE_MENU');
  };

  const handleTapCore = useCallback(
    (clientX?: number, clientY?: number) => {
      if (gameState !== 'PLAYING' || activeView !== 'ARENA') return;

      const now = Date.now();
      const nextCombo = Math.min(
        derivedStats.maxCombo,
        Number((comboMultiplier + 0.1).toFixed(1))
      );
      const nextComboTaps = comboTaps + 1;
      setComboMultiplier(nextCombo);
      setComboTaps(nextComboTaps);
      setPeakCombo((prev) => Math.max(prev, nextCombo));
      setComboExpiresAt(now + COMBO_DECAY_MS);
      setComboTimeLeftRatio(1);

      const isCrit = Math.random() < derivedStats.critChance;
      const overclockFactor = overclockRemainingSec > 0 ? 2 : 1;
      const critFactor = isCrit ? 2.5 : 1;
      const earned = Math.round(
        derivedStats.tapPower * nextCombo * overclockFactor * critFactor
      );

      setTotalTaps((prev) => prev + 1);
      setLifetimeStats((prev) => ({
        ...prev,
        taps: prev.taps + 1,
        maxComboTaps: Math.max(prev.maxComboTaps, nextComboTaps),
      }));
      addEnergy(earned);
      const burstId = nextIdRef.current++;
      setLastTapBurst({
        id: burstId,
        clientX,
        clientY,
        isCrit,
        comboMultiplier: nextCombo,
        critChance: derivedStats.critChance,
        overclocked: overclockRemainingSec > 0,
      });

      playTapSound(nextCombo, isCrit, muted, derivedStats.critChance);
      if (Math.floor(nextCombo) > Math.floor(comboMultiplier)) {
        playComboTierSound(nextCombo, muted);
      }

      const particleId = nextIdRef.current++;
      const px = clientX ?? window.innerWidth / 2;
      const py = clientY ?? window.innerHeight / 2;
      setParticles((prev) => [...prev.slice(-14), { id: particleId, x: px, y: py, amount: earned, isCrit }]);
      window.setTimeout(() => {
        setParticles((prev) => prev.filter((p) => p.id !== particleId));
      }, 650);

      const rippleId = nextIdRef.current++;
      setRipples((prev) => [...prev.slice(-4), { id: rippleId }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== rippleId));
      }, 500);
    },
    [
      gameState,
      activeView,
      derivedStats.maxCombo,
      derivedStats.critChance,
      derivedStats.tapPower,
      comboMultiplier,
      comboTaps,
      overclockRemainingSec,
      addEnergy,
      muted,
    ]
  );

  const handleClaimSurgeOrb = () => {
    if (!surgeOrb || gameState !== 'PLAYING') return;
    const reward = surgeOrb.reward;
    setSurgeOrb(null);
    addEnergy(reward);
    setLifetimeStats((prev) => ({
      ...prev,
      surgeOrbsClaimed: prev.surgeOrbsClaimed + 1,
    }));
    setComboExpiresAt(Date.now() + COMBO_DECAY_MS);
    setComboTimeLeftRatio(1);
    playSurgeSound(muted);
  };

  const handleTriggerOverclock = () => {
    if (gameState !== 'PLAYING' || overclockRemainingSec > 0 || overclockCooldownSec > 0) {
      return;
    }
    setOverclockRemainingSec(8);
    setOverclockCooldownSec(24);
    playOverclockSound(muted);
  };

  const handlePurchaseUpgrade = (upgradeId: string) => {
    if (gameState !== 'PLAYING') return;
    setUpgrades((prev) => {
      const target = prev.find((u) => u.id === upgradeId);
      if (!target || target.level >= target.maxLevel) return prev;
      const cost = Math.floor(target.baseCost * Math.pow(target.costMultiplier, target.level));
      if (spendableEnergy < cost) return prev;

      setSpendableEnergy((bal) => bal - cost);
      playUpgradeSound(muted);
      return prev.map((u) => (u.id === upgradeId ? { ...u, level: u.level + 1 } : u));
    });
  };

  const handleTogglePause = () => {
    setGameState((prev) => {
      if (prev === 'PLAYING') return 'PAUSED';
      if (prev === 'PAUSED') return 'PLAYING';
      return prev;
    });
  };

  const handleStartAutoNode = useCallback(
    (hours: AutoNodeDurationHours) => {
      if (gameState !== 'PLAYING') return;
      const started = startAutoNodeSession(hours, Date.now());
      setAutoNode(started);
      setNodeRemainingMs(hours * 3600 * 1000);
      setOfflineSummary(null);
      playSurgeSound(muted);
    },
    [gameState, muted]
  );

  const handleStopAutoNode = useCallback(() => {
    setAutoNode((prev) => stopAutoNodeSession(prev));
    setNodeRemainingMs(0);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(LIFETIME_STORAGE_KEY, JSON.stringify(lifetimeStats));
    } catch {
      // Ignore storage errors
    }
  }, [lifetimeStats]);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
      if (user) {
        setLifetimeStats((prev) => {
          if (prev.alias) return prev;
          const fallbackName =
            user.displayName?.trim().slice(0, 32) || 'Miner';
          return { ...prev, alias: fallbackName };
        });
      }
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    setLeaderboardLoading(true);
    const unsubLeaderboard = subscribeTopMiners(
      (entries) => {
        setLeaderboardEntries(entries);
        setLeaderboardLoading(false);
        setLeaderboardError(null);
      },
      (errMsg) => {
        setLeaderboardError(errMsg);
        setLeaderboardLoading(false);
      }
    );
    return () => unsubLeaderboard();
  }, []);

  const handleSyncLeaderboard = useCallback(async () => {
    if (!currentUser || syncingScore) return;
    setSyncingScore(true);
    setLeaderboardError(null);
    try {
      await syncMinerScore(currentUser, {
        displayName:
          lifetimeStats.alias || currentUser.displayName || 'Miner',
        coinName: coinConfig.name,
        coinSymbol: coinConfig.symbol,
        alloy: coinConfig.alloy,
        totalTaps: lifetimeStats.taps,
        totalEnergy: lifetimeStats.energy,
        coinsMinted: lifetimeStats.coinsMinted,
        streakDays: Math.max(dailyStreak.bestStreak, dailyStreak.currentStreak),
      });
      setLastSyncedAtMs(Date.now());
    } catch (error) {
      setLeaderboardError(
        error instanceof Error ? error.message : 'Unable to sync score.'
      );
    } finally {
      setSyncingScore(false);
    }
  }, [
    currentUser,
    syncingScore,
    lifetimeStats,
    coinConfig,
    dailyStreak.bestStreak,
    dailyStreak.currentStreak,
  ]);

  useEffect(() => {
    if (gameState === 'VICTORY' && currentUser) {
      void handleSyncLeaderboard();
    }
  }, [gameState, currentUser, handleSyncLeaderboard]);

  const handleGoogleSignIn = useCallback(async () => {
    setLeaderboardError(null);
    try {
      const user = await signInWithGooglePopup();
      const alias =
        lifetimeStats.alias || user.displayName?.trim().slice(0, 32) || 'Miner';
      await syncMinerScore(user, {
        displayName: alias,
        coinName: coinConfig.name,
        coinSymbol: coinConfig.symbol,
        alloy: coinConfig.alloy,
        totalTaps: lifetimeStats.taps,
        totalEnergy: lifetimeStats.energy,
        coinsMinted: lifetimeStats.coinsMinted,
        streakDays: Math.max(dailyStreak.bestStreak, dailyStreak.currentStreak),
      });
      setLastSyncedAtMs(Date.now());
    } catch (error) {
      setLeaderboardError(
        error instanceof Error ? error.message : 'Sign-in failed.'
      );
    }
  }, [
    lifetimeStats,
    coinConfig,
    dailyStreak.bestStreak,
    dailyStreak.currentStreak,
  ]);

  const handleGoogleSignOut = useCallback(async () => {
    await signOutUser();
    setLastSyncedAtMs(null);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#0B1117] text-slate-100">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        muted={muted}
        onToggleMute={() => setMuted((m) => !m)}
      />

      <main className="flex-1">
        {activeView === 'LEADERBOARD' && (
          <LeaderboardView
            entries={leaderboardEntries}
            loading={leaderboardLoading}
            error={leaderboardError}
            currentUser={currentUser}
            authReady={authReady}
            minerAlias={lifetimeStats.alias || currentUser?.displayName || 'Miner'}
            onChangeAlias={(alias) =>
              setLifetimeStats((prev) => ({ ...prev, alias }))
            }
            lifetimeTaps={lifetimeStats.taps}
            lifetimeEnergy={lifetimeStats.energy}
            coinsMinted={lifetimeStats.coinsMinted}
            syncing={syncingScore}
            lastSyncedAtMs={lastSyncedAtMs}
            onSignIn={handleGoogleSignIn}
            onSignOut={handleGoogleSignOut}
            onSyncScore={handleSyncLeaderboard}
            onBackToArena={() => setActiveView('ARENA')}
          />
        )}

        {activeView === 'ACHIEVEMENTS' && (
          <AchievementsView
            stats={achievementSnapshot}
            unlockedMap={unlockedAchievements}
            totalBonusPct={achievementBonusPct}
            onBackToArena={() => setActiveView('ARENA')}
          />
        )}

        {activeView === 'WALLET' && (
          <WalletView
            spendableEnergy={spendableEnergy}
            forgeEnergy={forgeEnergy}
            lifetimeEnergy={lifetimeStats.energy}
            lifetimeTaps={lifetimeStats.taps}
            mintedCoins={mintedCoins}
            onInspectContract={(selectedCoin) => {
              setCoinConfig({
                name: selectedCoin.coinName,
                symbol: selectedCoin.symbol,
                alloy: selectedCoin.alloy,
              });
              setReceipt(selectedCoin);
              setActiveView('CONTRACT');
            }}
            onBackToArena={() => setActiveView('ARENA')}
          />
        )}

        {activeView === 'CONTRACT' && (
          <ContractKitView
            coinConfig={coinConfig}
            receipt={receipt}
            onBackToArena={() => setActiveView('ARENA')}
          />
        )}

        {activeView === 'RULES' && (
          <RulesView onBackToArena={() => setActiveView('ARENA')} />
        )}

        {activeView === 'ARENA' && gameState === 'TITLE_MENU' && (
          <TitleScreen
            coinConfig={coinConfig}
            onChangeConfig={setCoinConfig}
            dailyStreak={dailyStreak}
            streakTapBonus={streakTapBonus}
            onClaimDailyStreak={handleClaimDailyStreak}
            onStartGame={handleStartGame}
            onOpenContract={() => setActiveView('CONTRACT')}
          />
        )}

        {activeView === 'ARENA' && (gameState === 'PLAYING' || gameState === 'PAUSED') && (
          <ForgeArena
            gameState={gameState}
            coinConfig={coinConfig}
            forgeEnergy={forgeEnergy}
            spendableEnergy={spendableEnergy}
            tapPower={derivedStats.tapPower}
            baseTapPower={BASE_TAP_POWER}
            streakTapBonus={streakTapBonus}
            achievementBonusPct={achievementBonusPct}
            dailyStreak={dailyStreak}
            autoNode={autoNode}
            nodeRemainingMs={nodeRemainingMs}
            offlineSummary={offlineSummary}
            passivePerSec={derivedStats.passivePerSec}
            comboMultiplier={comboMultiplier}
            comboTaps={comboTaps}
            maxCombo={derivedStats.maxCombo}
            comboTimeLeftRatio={comboTimeLeftRatio}
            critChance={derivedStats.critChance}
            totalTaps={totalTaps}
            overclockRemainingSec={overclockRemainingSec}
            overclockCooldownSec={overclockCooldownSec}
            upgrades={upgrades}
            particles={particles}
            lastTapBurst={lastTapBurst}
            ripples={ripples}
            surgeOrb={surgeOrb}
            onTapCore={handleTapCore}
            onClaimSurgeOrb={handleClaimSurgeOrb}
            onClaimDailyStreak={handleClaimDailyStreak}
            onStartAutoNode={handleStartAutoNode}
            onStopAutoNode={handleStopAutoNode}
            onDismissOfflineSummary={() => setOfflineSummary(null)}
            onTriggerOverclock={handleTriggerOverclock}
            onPurchaseUpgrade={handlePurchaseUpgrade}
            onTogglePause={handleTogglePause}
            onResetToTitle={handleResetToTitle}
          />
        )}

        {activeView === 'ARENA' && gameState === 'VICTORY' && receipt && (
          <VictoryScreen
            receipt={receipt}
            onOpenContractKit={() => setActiveView('CONTRACT')}
            onPlayAgain={handlePlayAgain}
          />
        )}

        {activeView === 'ARENA' && <IpoCountdownSection />}
      </main>

      {achievementToast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 max-w-sm bg-[#131C26] border border-emerald-500/50 rounded-xl p-4 shadow-xl flex items-start gap-3"
        >
          <Trophy className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-emerald-400 font-medium">
              Milestone Unlocked · +{achievementToast.multiplierPct}% Permanent Energy
            </p>
            <p className="mt-0.5 font-display text-sm font-bold text-slate-100">
              {achievementToast.title}
            </p>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setAchievementToast(null);
                  setActiveView('ACHIEVEMENTS');
                }}
                className="text-xs font-semibold text-amber-400 hover:text-amber-300 cursor-pointer"
              >
                View Achievements
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAchievementToast(null)}
            aria-label="Dismiss milestone notification"
            className="p-1 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <footer className="border-t border-slate-800/70 bg-[#0B1117]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>ClickBank Energy Mint · Open Source (MIT License)</span>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveView('RULES')}
              className="hover:text-slate-300 transition-colors cursor-pointer"
            >
              How It Works & MIT License
            </button>
            <button
              type="button"
              onClick={() => setActiveView('ACHIEVEMENTS')}
              className="hover:text-slate-300 transition-colors cursor-pointer"
            >
              Achievements
            </button>
            <button
              type="button"
              onClick={() => setActiveView('WALLET')}
              className="hover:text-slate-300 transition-colors cursor-pointer"
            >
              Wallet
            </button>
            <button
              type="button"
              onClick={() => setActiveView('CONTRACT')}
              className="hover:text-slate-300 transition-colors cursor-pointer"
            >
              Contract Kit
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
