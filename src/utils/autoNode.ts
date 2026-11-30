import {
  AUTO_NODE_TAPS_PER_SEC,
  AutoNodeDurationHours,
  AutoNodeState,
  PersistedGameSnapshot,
} from '../types/game';

const NODE_STORAGE_KEY = 'clickbank_mint_auto_node_v1';
const SNAPSHOT_STORAGE_KEY = 'clickbank_mint_snapshot_v1';

export function createInactiveAutoNode(
  durationHours: AutoNodeDurationHours = 4
): AutoNodeState {
  return {
    active: false,
    durationHours,
    startedAt: null,
    expiresAt: null,
    lastSettledAt: null,
    tapsPerSec: AUTO_NODE_TAPS_PER_SEC,
    energyMined: 0,
    autoTapsCount: 0,
  };
}

export function loadAutoNodeState(): AutoNodeState {
  try {
    const raw = window.localStorage.getItem(NODE_STORAGE_KEY);
    if (!raw) return createInactiveAutoNode(4);
    const parsed = JSON.parse(raw) as Partial<AutoNodeState>;
    const durationHours: AutoNodeDurationHours =
      parsed.durationHours === 8 || parsed.durationHours === 12 ? parsed.durationHours : 4;
    return {
      active: Boolean(parsed.active),
      durationHours,
      startedAt: typeof parsed.startedAt === 'number' ? parsed.startedAt : null,
      expiresAt: typeof parsed.expiresAt === 'number' ? parsed.expiresAt : null,
      lastSettledAt: typeof parsed.lastSettledAt === 'number' ? parsed.lastSettledAt : null,
      tapsPerSec:
        typeof parsed.tapsPerSec === 'number' && parsed.tapsPerSec > 0
          ? parsed.tapsPerSec
          : AUTO_NODE_TAPS_PER_SEC,
      energyMined: typeof parsed.energyMined === 'number' ? parsed.energyMined : 0,
      autoTapsCount: typeof parsed.autoTapsCount === 'number' ? parsed.autoTapsCount : 0,
    };
  } catch {
    return createInactiveAutoNode(4);
  }
}

export function saveAutoNodeState(state: AutoNodeState): void {
  try {
    window.localStorage.setItem(NODE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function startAutoNodeSession(
  durationHours: AutoNodeDurationHours,
  now: number = Date.now()
): AutoNodeState {
  const durationMs = durationHours * 3600 * 1000;
  const next: AutoNodeState = {
    active: true,
    durationHours,
    startedAt: now,
    expiresAt: now + durationMs,
    lastSettledAt: now,
    tapsPerSec: AUTO_NODE_TAPS_PER_SEC,
    energyMined: 0,
    autoTapsCount: 0,
  };
  saveAutoNodeState(next);
  return next;
}

export function stopAutoNodeSession(current: AutoNodeState): AutoNodeState {
  const next: AutoNodeState = {
    ...current,
    active: false,
    startedAt: null,
    expiresAt: null,
    lastSettledAt: null,
  };
  saveAutoNodeState(next);
  return next;
}

export function settleAutoNodeElapsed(
  node: AutoNodeState,
  tapPower: number,
  now: number = Date.now()
): {
  updatedNode: AutoNodeState;
  settledEnergy: number;
  settledTaps: number;
  expiredNow: boolean;
} {
  if (!node.active || !node.expiresAt || !node.lastSettledAt) {
    return { updatedNode: node, settledEnergy: 0, settledTaps: 0, expiredNow: false };
  }

  const effectiveEnd = Math.min(now, node.expiresAt);
  const elapsedMs = Math.max(0, effectiveEnd - node.lastSettledAt);
  const elapsedSec = Math.floor(elapsedMs / 1000);
  const expiredNow = now >= node.expiresAt;

  if (elapsedSec <= 0 && !expiredNow) {
    return { updatedNode: node, settledEnergy: 0, settledTaps: 0, expiredNow: false };
  }

  const settledTaps = elapsedSec * node.tapsPerSec;
  const settledEnergy = settledTaps * tapPower;

  const updatedNode: AutoNodeState = {
    ...node,
    active: !expiredNow,
    lastSettledAt: expiredNow ? null : node.lastSettledAt + elapsedSec * 1000,
    expiresAt: expiredNow ? null : node.expiresAt,
    startedAt: expiredNow ? null : node.startedAt,
    energyMined: node.energyMined + settledEnergy,
    autoTapsCount: node.autoTapsCount + settledTaps,
  };

  saveAutoNodeState(updatedNode);
  return { updatedNode, settledEnergy, settledTaps, expiredNow };
}

export function loadPersistedSnapshot(): PersistedGameSnapshot | null {
  try {
    const raw = window.localStorage.getItem(SNAPSHOT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedGameSnapshot;
    if (!parsed || typeof parsed.forgeEnergy !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function savePersistedSnapshot(snapshot: PersistedGameSnapshot): void {
  try {
    window.localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clearPersistedSnapshot(): void {
  try {
    window.localStorage.removeItem(SNAPSHOT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function formatRemainingHms(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
