import { Enemy, EnemyConfig } from '../Enemy';

const SWAT_CONFIG: EnemyConfig = {
  texture: 'swat',
  hp: 100,
  speed: 90,
  damage: 22,
  detectionRadius: 200,
  attackRange: 48,
  attackCooldown: 800,
};

export class SWAT extends Enemy {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, SWAT_CONFIG);
  }
}

const SWAT_COMMANDER_CONFIG: EnemyConfig = {
  texture: 'swat-commander',
  hp: 150,
  speed: 80,
  damage: 28,
  detectionRadius: 220,
  attackRange: 52,
  attackCooldown: 900,
};

export class SWATCommander extends Enemy {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, SWAT_COMMANDER_CONFIG);
  }
}
