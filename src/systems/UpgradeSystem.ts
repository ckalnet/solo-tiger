export type UpgradeRarity = 'common' | 'uncommon' | 'rare';

export interface UpgradeDefinition {
  id: string;
  name: string;
  description: string;
  rarity: UpgradeRarity;
  /** Apply upgrade to player stats/abilities */
  apply: (stats: UpgradeableStats) => void;
}

export interface UpgradeableStats {
  maxHp: number;
  hp: number;
  speed: number;
  damage: number;
  defense: number;
  cooldownMultiplier: number;  // 1.0 = normal
  lifestealOnKill: number;    // HP healed per kill
  iframeDuration: number;     // ms
  dodgeChance: number;        // 0-1
  pounceRangeMultiplier: number;
  clawArcMultiplier: number;
  roarDamage: number;
  bleedDps: number;           // damage per second
  bleedDuration: number;      // seconds
  revives: number;
}

export const DEFAULT_UPGRADEABLE_STATS: UpgradeableStats = {
  maxHp: 100,
  hp: 100,
  speed: 200,
  damage: 30,
  defense: 0,
  cooldownMultiplier: 1.0,
  lifestealOnKill: 0,
  iframeDuration: 500,
  dodgeChance: 0,
  pounceRangeMultiplier: 1.0,
  clawArcMultiplier: 1.0,
  roarDamage: 0,
  bleedDps: 0,
  bleedDuration: 0,
  revives: 0,
};

const UPGRADE_POOL: UpgradeDefinition[] = [
  // Common
  {
    id: 'sharper-claws',
    name: 'Sharper Claws',
    description: '+20% bite damage',
    rarity: 'common',
    apply: (s) => { s.damage = Math.round(s.damage * 1.2); },
  },
  {
    id: 'thick-fur',
    name: 'Thick Fur',
    description: '+3 defense (damage reduction)',
    rarity: 'common',
    apply: (s) => { s.defense += 3; },
  },
  {
    id: 'predator-instinct',
    name: 'Predator Instinct',
    description: '+15% movement speed',
    rarity: 'common',
    apply: (s) => { s.speed = Math.round(s.speed * 1.15); },
  },
  {
    id: 'quick-paws',
    name: 'Quick Paws',
    description: '-20% ability cooldowns',
    rarity: 'common',
    apply: (s) => { s.cooldownMultiplier *= 0.8; },
  },
  {
    id: 'tough-hide',
    name: 'Tough Hide',
    description: '+20 max HP',
    rarity: 'common',
    apply: (s) => { s.maxHp += 20; s.hp += 20; },
  },

  // Uncommon
  {
    id: 'blood-frenzy',
    name: 'Blood Frenzy',
    description: 'Heal 8 HP on each kill',
    rarity: 'uncommon',
    apply: (s) => { s.lifestealOnKill += 8; },
  },
  {
    id: 'savage-bite',
    name: 'Savage Bite',
    description: 'Attacks apply bleed (5 DPS for 3s)',
    rarity: 'uncommon',
    apply: (s) => { s.bleedDps += 5; s.bleedDuration = Math.max(s.bleedDuration, 3); },
  },
  {
    id: 'wide-swipe',
    name: 'Wide Swipe',
    description: 'Claw swipe arc +30% wider',
    rarity: 'uncommon',
    apply: (s) => { s.clawArcMultiplier *= 1.3; },
  },
  {
    id: 'power-pounce',
    name: 'Power Pounce',
    description: 'Pounce distance +40%',
    rarity: 'uncommon',
    apply: (s) => { s.pounceRangeMultiplier *= 1.4; },
  },
  {
    id: 'intimidating-roar',
    name: 'Intimidating Roar',
    description: 'Roar also deals 25 damage',
    rarity: 'uncommon',
    apply: (s) => { s.roarDamage += 25; },
  },
  {
    id: 'iron-hide',
    name: 'Iron Hide',
    description: '+30 max HP',
    rarity: 'uncommon',
    apply: (s) => { s.maxHp += 30; s.hp += 30; },
  },

  // Rare
  {
    id: 'feline-reflexes',
    name: 'Feline Reflexes',
    description: 'Invincibility duration doubled',
    rarity: 'rare',
    apply: (s) => { s.iframeDuration *= 2; },
  },
  {
    id: 'apex-predator',
    name: 'Apex Predator',
    description: '+30% damage, -15% max HP',
    rarity: 'rare',
    apply: (s) => {
      s.damage = Math.round(s.damage * 1.3);
      s.maxHp = Math.round(s.maxHp * 0.85);
      s.hp = Math.min(s.hp, s.maxHp);
    },
  },
  {
    id: 'nine-lives',
    name: 'Nine Lives',
    description: 'Revive once with 30% HP on death',
    rarity: 'rare',
    apply: (s) => { s.revives += 1; },
  },
  {
    id: 'ghost-tiger',
    name: 'Ghost Tiger',
    description: '10% chance to dodge any hit',
    rarity: 'rare',
    apply: (s) => { s.dodgeChance = Math.min(0.5, s.dodgeChance + 0.1); },
  },
];

export class UpgradeSystem {
  private appliedUpgrades: UpgradeDefinition[] = [];

  /** Get 3 random upgrade choices, weighted by rarity */
  getChoices(count: number = 3): UpgradeDefinition[] {
    // Weight: common=60%, uncommon=30%, rare=10%
    const weighted: UpgradeDefinition[] = [];
    for (const upgrade of UPGRADE_POOL) {
      const copies = upgrade.rarity === 'common' ? 6 :
                     upgrade.rarity === 'uncommon' ? 3 : 1;
      for (let i = 0; i < copies; i++) {
        weighted.push(upgrade);
      }
    }

    // Shuffle and pick unique
    const shuffled = weighted.sort(() => Math.random() - 0.5);
    const chosen: UpgradeDefinition[] = [];
    const usedIds = new Set<string>();

    for (const upgrade of shuffled) {
      if (chosen.length >= count) break;
      if (usedIds.has(upgrade.id)) continue;
      usedIds.add(upgrade.id);
      chosen.push(upgrade);
    }

    return chosen;
  }

  applyUpgrade(upgrade: UpgradeDefinition, stats: UpgradeableStats): void {
    upgrade.apply(stats);
    this.appliedUpgrades.push(upgrade);
  }

  /** Re-apply all previously collected upgrades to fresh stats (used when transitioning zones) */
  reapplyAll(stats: UpgradeableStats): void {
    for (const upgrade of this.appliedUpgrades) {
      upgrade.apply(stats);
    }
  }

  getAppliedUpgrades(): UpgradeDefinition[] {
    return [...this.appliedUpgrades];
  }

  reset(): void {
    this.appliedUpgrades = [];
  }
}
