/**
 * Meta-Progression System
 * Persists Tiger Points (TP), permanent unlocks, and run history to localStorage.
 */

import { UpgradeableStats } from './UpgradeSystem';

// ─── Unlock Definitions ────────────────────────────────

export interface UnlockDefinition {
  id: string;
  name: string;
  description: string;
  cost: number;
  /** Apply this unlock's effect to starting stats at the beginning of a run */
  apply: (stats: UpgradeableStats) => void;
  /** Prerequisites: unlock IDs that must be purchased first */
  requires?: string;
}

export const UNLOCKS: UnlockDefinition[] = [
  // HP line
  {
    id: 'thick-skin-1',
    name: 'Thick Skin I',
    description: '+10 starting max HP',
    cost: 30,
    apply: (s) => { s.maxHp += 10; s.hp += 10; },
  },
  {
    id: 'thick-skin-2',
    name: 'Thick Skin II',
    description: '+20 starting max HP',
    cost: 60,
    requires: 'thick-skin-1',
    apply: (s) => { s.maxHp += 20; s.hp += 20; },
  },
  {
    id: 'thick-skin-3',
    name: 'Thick Skin III',
    description: '+30 starting max HP',
    cost: 100,
    requires: 'thick-skin-2',
    apply: (s) => { s.maxHp += 30; s.hp += 30; },
  },

  // Speed line
  {
    id: 'swift-paws-1',
    name: 'Swift Paws I',
    description: '+10% starting movement speed',
    cost: 40,
    apply: (s) => { s.speed = Math.round(s.speed * 1.1); },
  },
  {
    id: 'swift-paws-2',
    name: 'Swift Paws II',
    description: '+10% more starting speed',
    cost: 80,
    requires: 'swift-paws-1',
    apply: (s) => { s.speed = Math.round(s.speed * 1.1); },
  },

  // Damage line
  {
    id: 'sharp-fangs-1',
    name: 'Sharp Fangs I',
    description: '+15% starting damage',
    cost: 50,
    apply: (s) => { s.damage = Math.round(s.damage * 1.15); },
  },
  {
    id: 'sharp-fangs-2',
    name: 'Sharp Fangs II',
    description: '+15% more starting damage',
    cost: 100,
    requires: 'sharp-fangs-1',
    apply: (s) => { s.damage = Math.round(s.damage * 1.15); },
  },

  // Utility
  {
    id: 'iron-stomach',
    name: 'Iron Stomach',
    description: 'Meat pickups heal 50% more',
    cost: 60,
    apply: () => { /* handled in GameScene.collectPickup */ },
  },
  {
    id: 'catnip-tolerance',
    name: 'Catnip Tolerance',
    description: 'Catnip buff lasts 50% longer',
    cost: 75,
    apply: () => { /* handled in GameScene.collectPickup */ },
  },
  {
    id: 'head-start',
    name: 'Head Start',
    description: 'Begin each run with 1 random upgrade',
    cost: 100,
    apply: () => { /* handled in GameScene.create */ },
  },
  {
    id: 'danger-sense',
    name: 'Danger Sense',
    description: 'Start with 5% dodge chance',
    cost: 120,
    apply: (s) => { s.dodgeChance = Math.min(0.5, s.dodgeChance + 0.05); },
  },
  {
    id: 'second-wind',
    name: 'Second Wind',
    description: 'Start with 1 revive (Nine Lives)',
    cost: 150,
    apply: (s) => { s.revives += 1; },
  },
];

// ─── Save Data ─────────────────────────────────────────

export interface RunRecord {
  victory: boolean;
  kills: number;
  zone: number;
  timeMs: number;
  tigerPoints: number;
  date: number; // timestamp
}

export interface SaveData {
  version: number;
  tigerPoints: number;
  totalTigerPoints: number; // lifetime earned
  unlockedIds: string[];
  totalRuns: number;
  totalKills: number;
  totalVictories: number;
  bestZone: number;
  bestKills: number;
  bestTimeMs: number; // best victory time (0 if never won)
  recentRuns: RunRecord[]; // last 10 runs
}

const SAVE_KEY = 'solo-tiger-save';
const SAVE_VERSION = 1;
const MAX_RECENT_RUNS = 10;

function defaultSaveData(): SaveData {
  return {
    version: SAVE_VERSION,
    tigerPoints: 0,
    totalTigerPoints: 0,
    unlockedIds: [],
    totalRuns: 0,
    totalKills: 0,
    totalVictories: 0,
    bestZone: 0,
    bestKills: 0,
    bestTimeMs: 0,
    recentRuns: [],
  };
}

// ─── MetaProgression Class ─────────────────────────────

export class MetaProgression {
  private data: SaveData;

  constructor() {
    this.data = this.load();
  }

  // ─── Persistence ───────────────────────────────────

  private load(): SaveData {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSaveData();
      const parsed = JSON.parse(raw) as SaveData;
      if (parsed.version !== SAVE_VERSION) return defaultSaveData();
      return parsed;
    } catch {
      return defaultSaveData();
    }
  }

  save(): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // localStorage full or unavailable — silently fail
    }
  }

  reset(): void {
    this.data = defaultSaveData();
    this.save();
  }

  // ─── Tiger Points ──────────────────────────────────

  get tigerPoints(): number {
    return this.data.tigerPoints;
  }

  get totalTigerPoints(): number {
    return this.data.totalTigerPoints;
  }

  /**
   * Calculate Tiger Points earned from a run.
   */
  static calculateTP(kills: number, zone: number, victory: boolean, timeMs: number): number {
    let tp = 0;

    // 1 TP per kill
    tp += kills;

    // 10 TP per zone completed (boss killed = next zone reached, or victory for zone 5)
    // zone is the highest zone reached; completed zones = zone - 1 if not victory, zone if victory
    const zonesCompleted = victory ? zone : zone - 1;
    tp += zonesCompleted * 10;

    // 50 TP bonus for full victory
    if (victory) {
      tp += 50;
    }

    // Time bonus (only on victory)
    if (victory) {
      const minutes = timeMs / 60000;
      if (minutes < 10) {
        tp += 20;
      } else if (minutes < 15) {
        tp += 10;
      }
    }

    return tp;
  }

  /**
   * Record a completed run and award Tiger Points.
   */
  recordRun(kills: number, zone: number, victory: boolean, timeMs: number): RunRecord {
    const tp = MetaProgression.calculateTP(kills, zone, victory, timeMs);

    this.data.tigerPoints += tp;
    this.data.totalTigerPoints += tp;
    this.data.totalRuns++;
    this.data.totalKills += kills;
    if (victory) this.data.totalVictories++;

    // Update bests
    if (zone > this.data.bestZone) this.data.bestZone = zone;
    if (kills > this.data.bestKills) this.data.bestKills = kills;
    if (victory && (this.data.bestTimeMs === 0 || timeMs < this.data.bestTimeMs)) {
      this.data.bestTimeMs = timeMs;
    }

    const record: RunRecord = { victory, kills, zone, timeMs, tigerPoints: tp, date: Date.now() };
    this.data.recentRuns.unshift(record);
    if (this.data.recentRuns.length > MAX_RECENT_RUNS) {
      this.data.recentRuns = this.data.recentRuns.slice(0, MAX_RECENT_RUNS);
    }

    this.save();
    return record;
  }

  // ─── Unlocks ───────────────────────────────────────

  get unlockedIds(): string[] {
    return [...this.data.unlockedIds];
  }

  isUnlocked(id: string): boolean {
    return this.data.unlockedIds.includes(id);
  }

  canAfford(unlock: UnlockDefinition): boolean {
    return this.data.tigerPoints >= unlock.cost;
  }

  canPurchase(unlock: UnlockDefinition): boolean {
    if (this.isUnlocked(unlock.id)) return false;
    if (!this.canAfford(unlock)) return false;
    if (unlock.requires && !this.isUnlocked(unlock.requires)) return false;
    return true;
  }

  purchase(unlock: UnlockDefinition): boolean {
    if (!this.canPurchase(unlock)) return false;
    this.data.tigerPoints -= unlock.cost;
    this.data.unlockedIds.push(unlock.id);
    this.save();
    return true;
  }

  /**
   * Apply all purchased unlocks to starting stats.
   */
  applyUnlocks(stats: UpgradeableStats): void {
    for (const id of this.data.unlockedIds) {
      const unlock = UNLOCKS.find((u) => u.id === id);
      if (unlock) {
        unlock.apply(stats);
      }
    }
  }

  hasUnlock(id: string): boolean {
    return this.data.unlockedIds.includes(id);
  }

  // ─── Stats ─────────────────────────────────────────

  get stats(): Readonly<SaveData> {
    return this.data;
  }

  formatTime(ms: number): string {
    if (ms === 0) return '--:--';
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
}
