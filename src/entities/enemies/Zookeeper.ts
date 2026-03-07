import { Enemy, EnemyConfig } from '../Enemy';

const ZOOKEEPER_CONFIG: EnemyConfig = {
  texture: 'zookeeper',
  hp: 60,
  speed: 80,
  damage: 15,
  detectionRadius: 150,
  attackRange: 40,
  attackCooldown: 1000,
};

export class Zookeeper extends Enemy {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, ZOOKEEPER_CONFIG);
  }
}

const SENIOR_ZOOKEEPER_CONFIG: EnemyConfig = {
  texture: 'senior-zookeeper',
  hp: 90,
  speed: 70,
  damage: 20,
  detectionRadius: 160,
  attackRange: 45,
  attackCooldown: 1200,
};

export class SeniorZookeeper extends Enemy {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, SENIOR_ZOOKEEPER_CONFIG);
  }
}
