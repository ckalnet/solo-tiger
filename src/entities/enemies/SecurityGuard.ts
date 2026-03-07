import { Enemy, EnemyConfig } from '../Enemy';

const SECURITY_GUARD_CONFIG: EnemyConfig = {
  texture: 'security-guard',
  hp: 70,
  speed: 95,
  damage: 18,
  detectionRadius: 170,
  attackRange: 42,
  attackCooldown: 900,
};

export class SecurityGuard extends Enemy {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, SECURITY_GUARD_CONFIG);
  }
}

const SECURITY_CAPTAIN_CONFIG: EnemyConfig = {
  texture: 'security-captain',
  hp: 110,
  speed: 85,
  damage: 24,
  detectionRadius: 190,
  attackRange: 48,
  attackCooldown: 1000,
};

export class SecurityCaptain extends Enemy {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, SECURITY_CAPTAIN_CONFIG);
  }
}
