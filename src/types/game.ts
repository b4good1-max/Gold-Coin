export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY';

export type ActiveView =
  | 'ARENA'
  | 'ACHIEVEMENTS'
  | 'LEADERBOARD'
  | 'WALLET'
  | 'CONTRACT'
  | 'RULES';

export type CoinAlloy = 'solid-gold' | 'obsidian-gold' | 'platinum-mint';

export interface CoinConfig {
  name: string;
  symbol: string;
  alloy: CoinAlloy;
}

export interface UpgradeItem {
  id: string;
  name: string;
  description: string;
  baseCost: number;
  costMultiplier: number;
  level: number;
  maxLevel: number;
  tapBonus: number;
  passivePerSec: number;
  critBonus: number;
  comboCapBonus: number;
}

export interface TapParticle {
  id: number;
  x: number;
  y: number;
  amount: number;
  isCrit: boolean;
}

export interface TapBurstEvent {
  id: number;
  clientX?: number;
  clientY?: number;
  isCrit: boolean;
  comboMultiplier: number;
  critChance: number;
  overclocked: boolean;
}

export interface RippleRing {
  id: number;
}

export interface SurgeOrb {
  id: number;
  angleDeg: number;
  reward: number;
  expiresAt: number;
}

export interface MintReceipt {
  coinName: string;
  symbol: string;
  alloy: CoinAlloy;
  hash: string;
  totalTaps: number;
  peakCombo: number;
  elapsedSeconds: number;
  completedAtIso: string;
}

export interface DailyStreakState {
  currentStreak: number;
  bestStreak: number;
  lastClaimDate: string | null;
  canClaimToday: boolean;
  nextStreakIfClaimed: number;
}

export type AutoNodeDurationHours = 4 | 8 | 12;

export interface AutoNodeState {
  active: boolean;
  durationHours: AutoNodeDurationHours;
  startedAt: number | null;
  expiresAt: number | null;
  lastSettledAt: number | null;
  tapsPerSec: number;
  energyMined: number;
  autoTapsCount: number;
}

export interface PersistedGameSnapshot {
  gameState: GameState;
  coinConfig: CoinConfig;
  forgeEnergy: number;
  spendableEnergy: number;
  upgradeLevels: Record<string, number>;
  totalTaps: number;
  peakCombo: number;
  elapsedMs: number;
  savedAt: number;
}

export const AUTO_NODE_DURATIONS: AutoNodeDurationHours[] = [4, 8, 12];
export const AUTO_NODE_TAPS_PER_SEC = 2;

export const STREAK_TAP_BONUS_PER_DAY = 5;
export const MAX_STREAK_TAP_BONUS = 100;

export const TARGET_FORGE_ENERGY = 25000;

export const INITIAL_UPGRADES: UpgradeItem[] = [
  {
    id: 'kinetic-coil',
    name: 'Kinetic Tap Coil',
    description: 'Increases ClickBank Energy gained per screen tap.',
    baseCost: 80,
    costMultiplier: 1.45,
    level: 0,
    maxLevel: 15,
    tapBonus: 18,
    passivePerSec: 0,
    critBonus: 0,
    comboCapBonus: 0,
  },
  {
    id: 'capacitor-bank',
    name: 'Capacitor Trickle Bank',
    description: 'Stores kinetic overflow to supply steady passive energy.',
    baseCost: 150,
    costMultiplier: 1.5,
    level: 0,
    maxLevel: 12,
    tapBonus: 0,
    passivePerSec: 45,
    critBonus: 0,
    comboCapBonus: 0,
  },
  {
    id: 'harmonic-resonator',
    name: 'Harmonic Combo Resonator',
    description: 'Raises your maximum rapid-tap combo multiplier.',
    baseCost: 260,
    costMultiplier: 1.65,
    level: 0,
    maxLevel: 8,
    tapBonus: 8,
    passivePerSec: 0,
    critBonus: 0,
    comboCapBonus: 0.5,
  },
  {
    id: 'clickbank-relay',
    name: 'Affiliate Surge Relay',
    description: 'Amplifies tap output and boosts passive energy flow.',
    baseCost: 520,
    costMultiplier: 1.55,
    level: 0,
    maxLevel: 10,
    tapBonus: 55,
    passivePerSec: 120,
    critBonus: 0,
    comboCapBonus: 0,
  },
  {
    id: 'quantum-die',
    name: 'Precision Mint Strike',
    description: 'Increases critical 2.5x energy strike probability.',
    baseCost: 400,
    costMultiplier: 1.6,
    level: 0,
    maxLevel: 8,
    tapBonus: 12,
    passivePerSec: 0,
    critBonus: 0.06,
    comboCapBonus: 0,
  },
];

export const ALLOY_DETAILS: Record<
  CoinAlloy,
  { label: string; filterClass: string; ringHex: string; description: string }
> = {
  'solid-gold': {
    label: '24K Sovereign Gold',
    filterClass: 'brightness-100 saturate-100',
    ringHex: '#E5A93B',
    description: 'Warm brushed bullion finish with high-amber reflection.',
  },
  'obsidian-gold': {
    label: 'Obsidian Bullion',
    filterClass: 'brightness-90 contrast-125 sepia-[0.25]',
    ringHex: '#D97706',
    description: 'Deep charred bronze-gold sheen forged under high pressure.',
  },
  'platinum-mint': {
    label: 'Cold Platinum Alloy',
    filterClass: 'grayscale brightness-110 contrast-110',
    ringHex: '#94A3B8',
    description: 'Crisp silver-titanium finish with cool specular edges.',
  },
};

export type AchievementCategory = 'COMBO' | 'MINTING' | 'ENERGY' | 'SYSTEMS';

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  target: number;
  unitLabel: string;
  multiplierPct: number;
}

export interface AchievementProgressSnapshot {
  maxComboTaps: number;
  coinsMinted: number;
  lifetimeTaps: number;
  lifetimeEnergy: number;
  bestStreakDays: number;
  surgeOrbsClaimed: number;
}

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  {
    id: 'combo-25',
    title: 'Kinetic Spark',
    description: 'Land 25 consecutive taps before the combo timer decays.',
    category: 'COMBO',
    target: 25,
    unitLabel: 'tap combo',
    multiplierPct: 5,
  },
  {
    id: 'combo-100',
    title: 'Centurion Combo',
    description: 'Reach a 100-tap consecutive combo streak in a single run.',
    category: 'COMBO',
    target: 100,
    unitLabel: 'tap combo',
    multiplierPct: 15,
  },
  {
    id: 'combo-250',
    title: 'Unbroken Chain',
    description: 'Sustain a 250-tap combo streak without dropping momentum.',
    category: 'COMBO',
    target: 250,
    unitLabel: 'tap combo',
    multiplierPct: 25,
  },
  {
    id: 'mint-1',
    title: 'Genesis Forge',
    description: 'Charge the core to 100% and mint your first 1-of-1 Genesis Coin.',
    category: 'MINTING',
    target: 1,
    unitLabel: 'coins minted',
    multiplierPct: 10,
  },
  {
    id: 'mint-5',
    title: 'Five-Coin Vault',
    description: 'Complete 5 full Genesis Coin mints across your mining career.',
    category: 'MINTING',
    target: 5,
    unitLabel: 'coins minted',
    multiplierPct: 30,
  },
  {
    id: 'mint-10',
    title: 'Sovereign Treasury',
    description: 'Forge 10 Genesis Coins to establish a full bullion reserve.',
    category: 'MINTING',
    target: 10,
    unitLabel: 'coins minted',
    multiplierPct: 50,
  },
  {
    id: 'taps-500',
    title: 'Warming the Core',
    description: 'Accumulate 500 lifetime taps across manual and auto-node sessions.',
    category: 'ENERGY',
    target: 500,
    unitLabel: 'lifetime taps',
    multiplierPct: 5,
  },
  {
    id: 'taps-5000',
    title: 'High-Frequency Miner',
    description: 'Reach 5,000 lifetime taps powering the kinetic core.',
    category: 'ENERGY',
    target: 5000,
    unitLabel: 'lifetime taps',
    multiplierPct: 15,
  },
  {
    id: 'energy-50k',
    title: 'Grid Surger',
    description: 'Generate 50,000 lifetime ClickBank Energy across all runs.',
    category: 'ENERGY',
    target: 50000,
    unitLabel: 'lifetime CBE',
    multiplierPct: 10,
  },
  {
    id: 'energy-250k',
    title: 'Energy Magnate',
    description: 'Produce 250,000 lifetime ClickBank Energy in total output.',
    category: 'ENERGY',
    target: 250000,
    unitLabel: 'lifetime CBE',
    multiplierPct: 25,
  },
  {
    id: 'streak-3',
    title: 'Three-Day Return',
    description: 'Claim daily check-in streaks for 3 consecutive calendar days.',
    category: 'SYSTEMS',
    target: 3,
    unitLabel: 'day streak',
    multiplierPct: 10,
  },
  {
    id: 'surge-5',
    title: 'Orb Catcher',
    description: 'Intercept 5 golden Surge Orbs inside the Forge Arena.',
    category: 'SYSTEMS',
    target: 5,
    unitLabel: 'surge orbs',
    multiplierPct: 10,
  },
];

