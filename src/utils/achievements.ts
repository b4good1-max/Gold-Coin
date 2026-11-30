import {
  ACHIEVEMENT_DEFINITIONS,
  AchievementDefinition,
  AchievementProgressSnapshot,
} from '../types/game';

const ACHIEVEMENTS_STORAGE_KEY = 'clickbank_mint_achievements_v1';

export function loadUnlockedAchievements(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const validIds = new Set(ACHIEVEMENT_DEFINITIONS.map((d) => d.id));
    const result: Record<string, string> = {};
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (validIds.has(key) && typeof val === 'string') {
        result[key] = val;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function saveUnlockedAchievements(records: Record<string, string>): void {
  try {
    window.localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage errors
  }
}

export function getAchievementCurrentValue(
  def: AchievementDefinition,
  stats: AchievementProgressSnapshot
): number {
  switch (def.id) {
    case 'combo-25':
    case 'combo-100':
    case 'combo-250':
      return stats.maxComboTaps;
    case 'mint-1':
    case 'mint-5':
    case 'mint-10':
      return stats.coinsMinted;
    case 'taps-500':
    case 'taps-5000':
      return stats.lifetimeTaps;
    case 'energy-50k':
    case 'energy-250k':
      return Math.floor(stats.lifetimeEnergy);
    case 'streak-3':
      return stats.bestStreakDays;
    case 'surge-5':
      return stats.surgeOrbsClaimed;
    default:
      return 0;
  }
}

export function calculateAchievementBonusPct(
  unlockedMap: Record<string, string>
): number {
  let total = 0;
  for (const def of ACHIEVEMENT_DEFINITIONS) {
    if (unlockedMap[def.id]) {
      total += def.multiplierPct;
    }
  }
  return total;
}

export function evaluateAchievements(
  stats: AchievementProgressSnapshot,
  existingUnlocked: Record<string, string>
): {
  updatedUnlocked: Record<string, string>;
  newlyUnlocked: AchievementDefinition[];
  totalBonusPct: number;
} {
  const newlyUnlocked: AchievementDefinition[] = [];
  const updatedUnlocked = { ...existingUnlocked };
  const nowIso = new Date().toISOString();

  for (const def of ACHIEVEMENT_DEFINITIONS) {
    if (updatedUnlocked[def.id]) continue;
    const current = getAchievementCurrentValue(def, stats);
    if (current >= def.target) {
      updatedUnlocked[def.id] = nowIso;
      newlyUnlocked.push(def);
    }
  }

  return {
    updatedUnlocked,
    newlyUnlocked,
    totalBonusPct: calculateAchievementBonusPct(updatedUnlocked),
  };
}
