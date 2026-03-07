import { Enemy, EnemyConfig } from '../Enemy';

const ANIMAL_CONTROL_CONFIG: EnemyConfig = {
  texture: 'animal-control',
  hp: 90,
  speed: 70,
  damage: 20,
  detectionRadius: 160,
  attackRange: 45,
  attackCooldown: 1100,
};

export class AnimalControl extends Enemy {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, ANIMAL_CONTROL_CONFIG);
  }
}

const ANIMAL_CONTROL_ELITE_CONFIG: EnemyConfig = {
  texture: 'animal-control-elite',
  hp: 130,
  speed: 65,
  damage: 26,
  detectionRadius: 180,
  attackRange: 50,
  attackCooldown: 1300,
};

export class AnimalControlElite extends Enemy {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, ANIMAL_CONTROL_ELITE_CONFIG);
  }
}
