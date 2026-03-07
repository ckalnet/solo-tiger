import Phaser from 'phaser';

export type EnemyState = 'idle' | 'patrol' | 'alert' | 'chase' | 'attack' | 'stunned' | 'dead';

export interface EnemyConfig {
  texture: string;
  hp: number;
  speed: number;
  damage: number;
  detectionRadius: number;
  attackRange: number;
  attackCooldown: number;
}

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  detectionRadius: number;
  attackRange: number;
  attackCooldown: number;
  attackTimer: number = 0;

  state: EnemyState = 'idle';
  stunTimer: number = 0;
  alertTimer: number = 0;

  // Patrol
  patrolPoints: Phaser.Math.Vector2[] = [];
  currentPatrolIndex: number = 0;

  // Health bar
  private healthBarBg: Phaser.GameObjects.Graphics;
  private healthBarFill: Phaser.GameObjects.Graphics;

  // Alert indicator
  private alertIcon: Phaser.GameObjects.Text;

  // Reference to player for AI
  protected playerRef: Phaser.Physics.Arcade.Sprite | null = null;

  // Animation keys
  protected walkAnim: string;
  protected idleAnim: string;

  constructor(scene: Phaser.Scene, x: number, y: number, config: EnemyConfig) {
    super(scene, x, y, config.texture);

    scene.add.existing(this as Phaser.GameObjects.GameObject);
    scene.physics.add.existing(this as Phaser.GameObjects.GameObject);

    this.setCollideWorldBounds(true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(34, 34);
    body.setOffset(15, 15);

    this.maxHp = config.hp;
    this.hp = config.hp;
    this.speed = config.speed;
    this.damage = config.damage;
    this.detectionRadius = config.detectionRadius;
    this.attackRange = config.attackRange;
    this.attackCooldown = config.attackCooldown;

    this.setDepth(9);

    // Health bar
    this.healthBarBg = scene.add.graphics().setDepth(20);
    this.healthBarFill = scene.add.graphics().setDepth(21);

    // Alert icon (hidden by default)
    this.alertIcon = scene.add.text(x, y - 40, '!', {
      fontSize: '16px',
      fontFamily: 'monospace',
      color: '#ffff00',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(22).setVisible(false);

    // Generate patrol points around spawn
    this.generatePatrolPoints(x, y);

    // Animation keys based on texture name
    this.walkAnim = config.texture + '-walk-anim';
    this.idleAnim = config.texture + '-idle-anim';
  }

  setPlayer(player: Phaser.Physics.Arcade.Sprite): void {
    this.playerRef = player;
  }

  private generatePatrolPoints(spawnX: number, spawnY: number): void {
    const range = 60;
    this.patrolPoints = [
      new Phaser.Math.Vector2(spawnX - range, spawnY),
      new Phaser.Math.Vector2(spawnX + range, spawnY),
      new Phaser.Math.Vector2(spawnX, spawnY - range),
      new Phaser.Math.Vector2(spawnX, spawnY + range),
    ];
    // Shuffle
    Phaser.Utils.Array.Shuffle(this.patrolPoints);
  }

  update(_time: number, delta: number): void {
    if (this.state === 'dead') return;

    this.attackTimer = Math.max(0, this.attackTimer - delta);
    this.updateHealthBar();
    this.updateAlertIcon();

    switch (this.state) {
      case 'idle':
        this.setAIState('patrol');
        break;
      case 'patrol':
        this.updatePatrol();
        this.checkDetection();
        break;
      case 'alert':
        this.updateAlert(delta);
        break;
      case 'chase':
        this.updateChase();
        break;
      case 'attack':
        this.updateAttack();
        break;
      case 'stunned':
        this.updateStunned(delta);
        break;
    }

    this.updateEnemyAnimation();
  }

  private updateEnemyAnimation(): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (!body) return;
    const isMoving = Math.abs(body.velocity.x) > 5 || Math.abs(body.velocity.y) > 5;

    if (isMoving && this.state !== 'stunned' && this.state !== 'dead') {
      if (this.anims.currentAnim?.key !== this.walkAnim) {
        this.play(this.walkAnim, true);
      }
    } else {
      if (this.anims.currentAnim?.key !== this.idleAnim) {
        this.play(this.idleAnim, true);
      }
    }
  }

  private updatePatrol(): void {
    if (this.patrolPoints.length === 0) return;

    const target = this.patrolPoints[this.currentPatrolIndex];
    const dist = Phaser.Math.Distance.Between(this.x, this.y, target.x, target.y);

    if (dist < 5) {
      this.currentPatrolIndex = (this.currentPatrolIndex + 1) % this.patrolPoints.length;
      return;
    }

    this.moveToward(target.x, target.y, this.speed * 0.5);
  }

  private checkDetection(): void {
    if (!this.playerRef) return;

    const dist = Phaser.Math.Distance.Between(this.x, this.y, this.playerRef.x, this.playerRef.y);
    if (dist <= this.detectionRadius) {
      this.setAIState('alert');
      this.alertTimer = 300; // 300ms alert pause
      this.setVelocity(0, 0);
    }
  }

  private updateAlert(delta: number): void {
    this.alertTimer -= delta;
    if (this.alertTimer <= 0) {
      this.alertIcon.setVisible(false);
      this.setAIState('chase');
    }
  }

  private updateChase(): void {
    if (!this.playerRef) {
      this.setAIState('patrol');
      return;
    }

    const dist = Phaser.Math.Distance.Between(this.x, this.y, this.playerRef.x, this.playerRef.y);

    // Lost player — return to patrol
    if (dist > this.detectionRadius * 2) {
      this.setAIState('patrol');
      return;
    }

    // In attack range
    if (dist <= this.attackRange && this.attackTimer <= 0) {
      this.setAIState('attack');
      return;
    }

    this.moveToward(this.playerRef.x, this.playerRef.y, this.speed);
    this.setFlipX(this.playerRef.x < this.x);
  }

  protected updateAttack(): void {
    if (!this.playerRef) {
      this.setAIState('chase');
      return;
    }

    this.setVelocity(0, 0);

    // Deal damage via event
    this.scene.events.emit('enemy-attack', {
      enemy: this,
      damage: this.damage,
    });

    this.attackTimer = this.attackCooldown;
    this.setAIState('chase');
  }

  private updateStunned(delta: number): void {
    this.setVelocity(0, 0);
    this.stunTimer -= delta;
    if (this.stunTimer <= 0) {
      this.clearTint();
      this.setAIState('chase');
    }
  }

  protected setAIState(newState: EnemyState): void {
    this.state = newState;
    if (newState === 'alert') {
      this.alertIcon.setVisible(true);
    }
  }

  takeDamage(amount: number): void {
    if (this.state === 'dead') return;

    this.hp = Math.max(0, this.hp - amount);

    // Red flash
    this.setTint(0xff0000);
    this.scene.time.delayedCall(100, () => {
      if (this.active && this.state !== 'stunned') {
        this.clearTint();
      }
    });

    // If was patrolling, now chase
    if (this.state === 'patrol' || this.state === 'idle') {
      this.setAIState('chase');
    }

    if (this.hp <= 0) {
      this.die();
    }
  }

  stun(duration: number): void {
    if (this.state === 'dead') return;
    this.setAIState('stunned');
    this.stunTimer = duration;
    this.setTint(0x8888ff);
    this.setVelocity(0, 0);
  }

  private die(): void {
    this.setAIState('dead');
    this.setVelocity(0, 0);
    this.setTint(0x666666);

    this.scene.events.emit('enemy-killed', this);

    // Fade out and destroy
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scaleX: 0.5,
      scaleY: 0.5,
      duration: 300,
      onComplete: () => {
        this.healthBarBg.destroy();
        this.healthBarFill.destroy();
        this.alertIcon.destroy();
        this.destroy();
      },
    });
  }

  private moveToward(targetX: number, targetY: number, speed: number): void {
    const angle = Phaser.Math.Angle.Between(this.x, this.y, targetX, targetY);
    this.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
  }

  private updateHealthBar(): void {
    const barWidth = 30;
    const barHeight = 4;
    const x = this.x - barWidth / 2;
    const y = this.y - 38;

    this.healthBarBg.clear();
    this.healthBarBg.fillStyle(0x333333, 0.8);
    this.healthBarBg.fillRect(x, y, barWidth, barHeight);

    this.healthBarFill.clear();
    const hpPercent = this.hp / this.maxHp;
    const color = hpPercent > 0.5 ? 0x00ff00 : hpPercent > 0.25 ? 0xffff00 : 0xff0000;
    this.healthBarFill.fillStyle(color, 0.9);
    this.healthBarFill.fillRect(x, y, barWidth * hpPercent, barHeight);
  }

  private updateAlertIcon(): void {
    if (this.alertIcon.visible) {
      this.alertIcon.setPosition(this.x, this.y - 42);
    }
  }
}
