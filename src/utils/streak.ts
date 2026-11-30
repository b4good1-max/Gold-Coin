import { DailyStreakState, MAX_STREAK_TAP_BONUS, STREAK_TAP_BONUS_PER_DAY } from '../types/game';

const STORAGE_KEY = 'clickbank_mint_daily_streak_v1';

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getYesterdayDateKey(date: Date = new Date()): string {
  const yesterday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  return getLocalDateKey(yesterday);
}

export function calculateStreakTapBonus(streakDays: number): number {
  if (streakDays <= 0) return 0;
  return Math.min(MAX_STREAK_TAP_BONUS, streakDays * STREAK_TAP_BONUS_PER_DAY);
}

export function loadDailyStreakState(now: Date = new Date()): DailyStreakState {
  const today = getLocalDateKey(now);
  const yesterday = getYesterdayDateKey(now);

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        currentStreak: 0,
        bestStreak: 0,
        lastClaimDate: null,
        canClaimToday: true,
        nextStreakIfClaimed: 1,
      };
    }

    const parsed = JSON.parse(raw) as {
      currentStreak?: number;
      bestStreak?: number;
      lastClaimDate?: string | null;
    };

    const storedStreak = typeof parsed.currentStreak === 'number' && parsed.currentStreak > 0 ? parsed.currentStreak : 0;
    const bestStreak = typeof parsed.bestStreak === 'number' && parsed.bestStreak > 0 ? parsed.bestStreak : storedStreak;
    const lastClaimDate = typeof parsed.lastClaimDate === 'string' ? parsed.lastClaimDate : null;

    if (lastClaimDate === today) {
      return {
        currentStreak: storedStreak,
        bestStreak: Math.max(bestStreak, storedStreak),
        lastClaimDate,
        canClaimToday: false,
        nextStreakIfClaimed: storedStreak,
      };
    }

    if (lastClaimDate === yesterday) {
      return {
        currentStreak: storedStreak,
        bestStreak,
        lastClaimDate,
        canClaimToday: true,
        nextStreakIfClaimed: storedStreak + 1,
      };
    }

    return {
      currentStreak: 0,
      bestStreak,
      lastClaimDate,
      canClaimToday: true,
      nextStreakIfClaimed: 1,
    };
  } catch {
    return {
      currentStreak: 0,
      bestStreak: 0,
      lastClaimDate: null,
      canClaimToday: true,
      nextStreakIfClaimed: 1,
    };
  }
}

export function claimDailyStreak(now: Date = new Date()): DailyStreakState {
  const current = loadDailyStreakState(now);
  if (!current.canClaimToday) {
    return current;
  }

  const today = getLocalDateKey(now);
  const nextStreak = current.nextStreakIfClaimed;
  const nextBest = Math.max(current.bestStreak, nextStreak);

  const payload = {
    currentStreak: nextStreak,
    bestStreak: nextBest,
    lastClaimDate: today,
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / privacy mode errors
  }

  return {
    currentStreak: nextStreak,
    bestStreak: nextBest,
    lastClaimDate: today,
    canClaimToday: false,
    nextStreakIfClaimed: nextStreak,
  };
}
