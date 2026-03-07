import Phaser from 'phaser';

export type PickupType = 'meat' | 'catnip' | 'adrenaline';

export interface PickupConfig {
  type: PickupType;
  texture: string;
  /** Display name for HUD */
  name: string;
  /** Duration of buff in ms (0 = instant) */
  duration: number;
}

const PICKUP_CONFIGS: Record<PickupType, PickupConfig> = {
  meat: {
    type: 'meat',
    texture: 'pickup-meat',
    name: 'Raw Meat',
    duration: 0, // instant heal
  },
  catnip: {
    type: 'catnip',
    texture: 'pickup-catnip',
    name: 'Catnip',
    duration: 8000, // 8s speed + damage boost
  },
  adrenaline: {
    type: 'adrenaline',
    texture: 'pickup-adrenaline',
    name: 'Adrenaline',
    duration: 6000, // 6s cooldown reset + reduced cooldowns
  },
};

/** Drop table: [type, weight] */
const DROP_TABLE: [PickupType, number][] = [
  ['meat', 50],
  ['catnip', 30],
  ['adrenaline', 20],
];

const TOTAL_WEIGHT = DROP_TABLE.reduce((sum, [, w]) => sum + w, 0);

/**
 * Base drop chance per enemy kill. Senior enemies have higher chance.
 */
const BASE_DROP_CHANCE = 0.35;
const SENIOR_DROP_CHANCE = 0.55;

export function shouldDropPickup(isSenior: boolean): boolean {
  return Math.random() < (isSenior ? SENIOR_DROP_CHANCE : BASE_DROP_CHANCE);
}

export function rollPickupType(): PickupType {
  let roll = Math.random() * TOTAL_WEIGHT;
  for (const [type, weight] of DROP_TABLE) {
    roll -= weight;
    if (roll <= 0) return type;
  }
  return 'meat'; // fallback
}

export function getPickupConfig(type: PickupType): PickupConfig {
  return PICKUP_CONFIGS[type];
}

export class Pickup extends Phaser.Physics.Arcade.Sprite {
  pickupType: PickupType;
  config: PickupConfig;
  private bobTween: Phaser.Tweens.Tween;

  constructor(scene: Phaser.Scene, x: number, y: number, type: PickupType) {
    const config = PICKUP_CONFIGS[type];
    super(scene, x, y, config.texture);

    this.pickupType = type;
    this.config = config;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(20, 20);
    body.setOffset(2, 2);
    body.setAllowGravity(false);
    body.setImmovable(true);

    this.setDepth(5);

    // Bobbing animation
    this.bobTween = scene.tweens.add({
      targets: this,
      y: y - 4,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Glow tint based on type
    switch (type) {
      case 'meat':
        this.setTint(0xff8888);
        break;
      case 'catnip':
        this.setTint(0x88ff88);
        break;
      case 'adrenaline':
        this.setTint(0x8888ff);
        break;
    }

    // Auto-despawn after 15 seconds
    scene.time.delayedCall(15000, () => {
      if (this.active) {
        // Blink before despawn
        scene.tweens.add({
          targets: this,
          alpha: 0,
          duration: 2000,
          onComplete: () => this.cleanup(),
        });
      }
    });
  }

  cleanup(): void {
    if (this.bobTween) {
      this.bobTween.destroy();
    }
    this.destroy();
  }
}
