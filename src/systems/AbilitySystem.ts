export interface Ability {
  name: string;
  cooldown: number;       // total cooldown in ms
  currentTimer: number;   // remaining cooldown in ms
  duration: number;       // how long the attack hitbox/effect lasts in ms
  damage: number;
  range: number;          // pixels
  isActive: boolean;      // currently executing
}

export class AbilitySystem {
  abilities: Map<string, Ability> = new Map();

  register(ability: Ability): void {
    this.abilities.set(ability.name, ability);
  }

  isReady(name: string): boolean {
    const ability = this.abilities.get(name);
    if (!ability) return false;
    return ability.currentTimer <= 0 && !ability.isActive;
  }

  use(name: string): Ability | null {
    const ability = this.abilities.get(name);
    if (!ability || !this.isReady(name)) return null;

    ability.isActive = true;
    ability.currentTimer = ability.cooldown;
    return ability;
  }

  finishAbility(name: string): void {
    const ability = this.abilities.get(name);
    if (ability) {
      ability.isActive = false;
    }
  }

  update(delta: number): void {
    for (const ability of this.abilities.values()) {
      if (ability.currentTimer > 0) {
        ability.currentTimer = Math.max(0, ability.currentTimer - delta);
      }
    }
  }

  getCooldownPercent(name: string): number {
    const ability = this.abilities.get(name);
    if (!ability || ability.cooldown === 0) return 0;
    return ability.currentTimer / ability.cooldown;
  }

  /** Scale all cooldowns by a multiplier (e.g., 0.8 = 20% faster) */
  scaleCooldowns(multiplier: number): void {
    for (const ability of this.abilities.values()) {
      ability.cooldown *= multiplier;
    }
  }

  /** Reset all ability cooldowns to 0 (ready to use) */
  resetAllCooldowns(): void {
    for (const ability of this.abilities.values()) {
      ability.currentTimer = 0;
    }
  }
}
