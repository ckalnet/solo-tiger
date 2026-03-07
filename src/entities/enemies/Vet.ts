import { Enemy, EnemyConfig } from '../Enemy';

const VET_CONFIG: EnemyConfig = {
  texture: 'vet',
  hp: 55,
  speed: 75,
  damage: 12,
  detectionRadius: 180,
  attackRange: 50,
  attackCooldown: 1200,
};

export class Vet extends Enemy {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, VET_CONFIG);
  }
}

const SENIOR_VET_CONFIG: EnemyConfig = {
  texture: 'senior-vet',
  hp: 85,
  speed: 70,
  damage: 16,
  detectionRadius: 200,
  attackRange: 55,
  attackCooldown: 1400,
};

export class SeniorVet extends Enemy {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, SENIOR_VET_CONFIG);
  }
}
