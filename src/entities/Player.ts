import Phaser from 'phaser';
import { AbilitySystem } from '../systems/AbilitySystem';
import { CombatSystem } from '../systems/CombatSystem';
import { AudioManager } from '../systems/AudioManager';
import { Enemy } from './Enemy';
import { UpgradeableStats, DEFAULT_UPGRADEABLE_STATS } from '../systems/UpgradeSystem';
import { ParticleEffects } from '../systems/ParticleEffects';

export class Player extends Phaser.Physics.Arcade.Sprite {
  stats: UpgradeableStats;
  facing: Phaser.Math.Vector2;
  isInvulnerable: boolean = false;
  isPouncing: boolean = false;
  abilities: AbilitySystem;

  private invulnerabilityTimer: number = 0;

  // Input
  private keys: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    UP: Phaser.Input.Keyboard.Key;
    DOWN: Phaser.Input.Keyboard.Key;
    LEFT: Phaser.Input.Keyboard.Key;
    RIGHT: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
    Q: Phaser.Input.Keyboard.Key;
  };

  // References
  private combatSystem: CombatSystem;
  private particles: ParticleEffects;
  private enemyGroup: Phaser.Physics.Arcade.Group | null = null;

  /** Access audio from the GameScene */
  private get audio(): AudioManager | null {
    return (this.scene as unknown as { audio?: AudioManager }).audio ?? null;
  }

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'tiger');

    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Physics body setup
    this.setCollideWorldBounds(true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(32, 32);
    body.setOffset(16, 16);

    // Stats — use upgradeable stats with all fields
    this.stats = { ...DEFAULT_UPGRADEABLE_STATS };

    // Facing direction (defaults to right)
    this.facing = new Phaser.Math.Vector2(1, 0);

    // Ability system
    this.abilities = new AbilitySystem();
    this.abilities.register({
      name: 'bite',
      cooldown: 300,
      currentTimer: 0,
      duration: 100,
      damage: 30,
      range: 48,
      isActive: false,
    });
    this.abilities.register({
      name: 'claw',
      cooldown: 800,
      currentTimer: 0,
      duration: 150,
      damage: 20,
      range: 56,
      isActive: false,
    });
    this.abilities.register({
      name: 'pounce',
      cooldown: 3000,
      currentTimer: 0,
      duration: 300,
      damage: 40,
      range: 150,
      isActive: false,
    });
    this.abilities.register({
      name: 'roar',
      cooldown: 12000,
      currentTimer: 0,
      duration: 200,
      damage: 0,
      range: 100,
      isActive: false,
    });

    // Combat system
    this.combatSystem = new CombatSystem(scene);

    // Particle effects
    this.particles = new ParticleEffects(scene);

    // Input keys
    this.keys = scene.input.keyboard!.addKeys({
      W: Phaser.Input.Keyboard.KeyCodes.W,
      A: Phaser.Input.Keyboard.KeyCodes.A,
      S: Phaser.Input.Keyboard.KeyCodes.S,
      D: Phaser.Input.Keyboard.KeyCodes.D,
      UP: Phaser.Input.Keyboard.KeyCodes.UP,
      DOWN: Phaser.Input.Keyboard.KeyCodes.DOWN,
      LEFT: Phaser.Input.Keyboard.KeyCodes.LEFT,
      RIGHT: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      SPACE: Phaser.Input.Keyboard.KeyCodes.SPACE,
      Q: Phaser.Input.Keyboard.KeyCodes.Q,
    }) as {
      W: Phaser.Input.Keyboard.Key;
      A: Phaser.Input.Keyboard.Key;
      S: Phaser.Input.Keyboard.Key;
      D: Phaser.Input.Keyboard.Key;
      UP: Phaser.Input.Keyboard.Key;
      DOWN: Phaser.Input.Keyboard.Key;
      LEFT: Phaser.Input.Keyboard.Key;
      RIGHT: Phaser.Input.Keyboard.Key;
      SPACE: Phaser.Input.Keyboard.Key;
      Q: Phaser.Input.Keyboard.Key;
    };

    // Mouse input for attacks
    scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.leftButtonDown()) {
        this.useBite();
      } else if (pointer.rightButtonDown()) {
        this.useClaw();
      }
    });

    // Disable right-click context menu
    scene.input.mouse?.disableContextMenu();

    // Keyboard abilities
    this.keys.SPACE.on('down', () => this.usePounce());
    this.keys.Q.on('down', () => this.useRoar());

    this.setDepth(10);
  }

  setEnemyGroup(group: Phaser.Physics.Arcade.Group): void {
    this.enemyGroup = group;
  }

  update(_time: number, delta: number): void {
    if (!this.isPouncing) {
      this.handleMovement();
    }
    this.handleFacing();
    this.updateInvulnerability(delta);
    this.abilities.update(delta);
    this.updateAnimation();
  }

  private updateAnimation(): void {
    if (this.isPouncing) {
      this.setTexture('tiger-pounce');
      return;
    }

    // Check if any attack ability is active
    const biteActive = this.abilities.abilities.get('bite')?.isActive;
    const clawActive = this.abilities.abilities.get('claw')?.isActive;
    if (biteActive || clawActive) {
      this.setTexture('tiger-attack');
      return;
    }

    const body = this.body as Phaser.Physics.Arcade.Body;
    const isMoving = Math.abs(body.velocity.x) > 10 || Math.abs(body.velocity.y) > 10;

    if (isMoving) {
      if (this.anims.currentAnim?.key !== 'tiger-walk-anim') {
        this.play('tiger-walk-anim');
      }
    } else {
      this.anims.stop();
      this.setTexture('tiger');
    }
  }

  // ─── Abilities ────────────────────────────────────────

  private useBite(): void {
    const ability = this.abilities.use('bite');
    if (!ability) return;

    this.audio?.playBite();

    const angle = this.getFacingAngle();
    const hitX = this.x + Math.cos(angle) * ability.range;
    const hitY = this.y + Math.sin(angle) * ability.range;

    const hitbox = this.combatSystem.createHitbox(hitX, hitY, 'hitbox-bite', ability.duration, angle);

    this.checkHitboxOverlap(hitbox, ability.damage, 150);

    this.scene.time.delayedCall(ability.duration, () => {
      this.abilities.finishAbility('bite');
    });
  }

  private useClaw(): void {
    const ability = this.abilities.use('claw');
    if (!ability) return;

    this.audio?.playClaw();

    const angle = this.getFacingAngle();
    const hitX = this.x + Math.cos(angle) * (ability.range * 0.6);
    const hitY = this.y + Math.sin(angle) * (ability.range * 0.6);

    const hitbox = this.combatSystem.createHitbox(hitX, hitY, 'hitbox-claw', ability.duration, angle);

    this.checkHitboxOverlap(hitbox, ability.damage, 120);

    this.scene.time.delayedCall(ability.duration, () => {
      this.abilities.finishAbility('claw');
    });
  }

  private usePounce(): void {
    const ability = this.abilities.use('pounce');
    if (!ability) return;

    this.audio?.playPounce();

    this.isPouncing = true;
    this.isInvulnerable = true;

    const angle = this.getFacingAngle();
    const effectiveRange = ability.range * this.stats.pounceRangeMultiplier;
    const pounceSpeed = effectiveRange / (ability.duration / 1000);

    this.setVelocity(
      Math.cos(angle) * pounceSpeed,
      Math.sin(angle) * pounceSpeed,
    );

    // Landing damage at end of pounce
    this.scene.time.delayedCall(ability.duration, () => {
      this.isPouncing = false;
      this.isInvulnerable = false;
      this.setVelocity(0, 0);
      this.abilities.finishAbility('pounce');

      // Pounce landing particles
      this.particles.pounceLand(this.x, this.y);

      // AoE damage at landing point
      const hitbox = this.combatSystem.createHitbox(this.x, this.y, 'hitbox-pounce', 100);
      this.checkHitboxOverlap(hitbox, ability.damage, 200);
    });
  }

  private useRoar(): void {
    const ability = this.abilities.use('roar');
    if (!ability) return;

    this.audio?.playRoar();

    // Visual: expanding circle
    const circle = this.scene.add.circle(this.x, this.y, 10, 0xffff00, 0.3).setDepth(5);
    this.scene.tweens.add({
      targets: circle,
      radius: ability.range,
      alpha: 0,
      duration: ability.duration,
      onUpdate: () => {
        circle.setRadius(circle.radius);
      },
      onComplete: () => circle.destroy(),
    });

    // Stun all enemies in range (and deal roar damage if upgraded)
    if (this.enemyGroup) {
      for (const child of this.enemyGroup.getChildren()) {
        const enemy = child as unknown as Enemy;
        if (!enemy.active) continue;
        const dist = Phaser.Math.Distance.Between(this.x, this.y, enemy.x, enemy.y);
        if (dist <= ability.range) {
          enemy.stun(2000);
          if (this.stats.roarDamage > 0) {
            enemy.takeDamage(this.stats.roarDamage);
          }
        }
      }
    }

    this.scene.time.delayedCall(ability.duration, () => {
      this.abilities.finishAbility('roar');
    });
  }

  private checkHitboxOverlap(hitbox: Phaser.Physics.Arcade.Sprite, damage: number, knockback: number): void {
    if (!this.enemyGroup) return;

    // Track which enemies were already hit by this hitbox
    const hitEnemies = new Set<Enemy>();

    this.scene.physics.add.overlap(hitbox, this.enemyGroup, (_hitbox, enemyObj) => {
      const enemy = enemyObj as unknown as Enemy;
      if (hitEnemies.has(enemy)) return;
      hitEnemies.add(enemy);

      const scaledDamage = Math.round(damage * (this.stats.damage / 30)); // scale with stat
      this.audio?.playEnemyHit();
      this.combatSystem.dealDamage({
        source: this as Phaser.Physics.Arcade.Sprite,
        target: enemy as unknown as Phaser.Physics.Arcade.Sprite,
        amount: scaledDamage,
        knockbackForce: knockback,
      });
      enemy.takeDamage(scaledDamage);
    });
  }

  // ─── Damage & Health ──────────────────────────────────

  private handleMovement(): void {
    const velocity = new Phaser.Math.Vector2(0, 0);

    if (this.keys.A.isDown || this.keys.LEFT.isDown) velocity.x -= 1;
    if (this.keys.D.isDown || this.keys.RIGHT.isDown) velocity.x += 1;
    if (this.keys.W.isDown || this.keys.UP.isDown) velocity.y -= 1;
    if (this.keys.S.isDown || this.keys.DOWN.isDown) velocity.y += 1;

    if (velocity.length() > 0) {
      velocity.normalize().scale(this.stats.speed);
    }

    this.setVelocity(velocity.x, velocity.y);
  }

  private handleFacing(): void {
    const pointer = this.scene.input.activePointer;
    const worldPoint = this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
    this.facing.set(worldPoint.x - this.x, worldPoint.y - this.y).normalize();
    this.setFlipX(this.facing.x < 0);
  }

  private updateInvulnerability(delta: number): void {
    if (!this.isInvulnerable) return;
    // Don't tick down invulnerability timer during pounce (handled separately)
    if (this.isPouncing) return;

    this.invulnerabilityTimer -= delta;
    this.setAlpha(Math.sin(this.invulnerabilityTimer * 0.02) > 0 ? 1 : 0.3);

    if (this.invulnerabilityTimer <= 0) {
      this.isInvulnerable = false;
      this.setAlpha(1);
    }
  }

  takeDamage(amount: number): void {
    if (this.isInvulnerable) return;

    // Dodge check
    if (this.stats.dodgeChance > 0 && Math.random() < this.stats.dodgeChance) {
      this.audio?.playDodge();
      // Show dodge text
      const text = this.scene.add.text(this.x, this.y - 20, 'DODGE!', {
        fontSize: '14px',
        fontFamily: 'monospace',
        color: '#00ccff',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 2,
      }).setOrigin(0.5).setDepth(100);
      this.scene.tweens.add({
        targets: text,
        y: text.y - 30,
        alpha: 0,
        duration: 800,
        onComplete: () => text.destroy(),
      });
      return;
    }

    const actualDamage = Math.max(1, amount - this.stats.defense);
    this.stats.hp = Math.max(0, this.stats.hp - actualDamage);

    this.audio?.playPlayerHit();

    // Screen shake on player hit
    this.scene.cameras.main.shake(120, 0.006);

    // Hit particles
    this.particles.playerHit(this.x, this.y);
    this.isInvulnerable = true;
    this.invulnerabilityTimer = this.stats.iframeDuration;

    this.setTint(0xff0000);
    this.scene.time.delayedCall(100, () => this.clearTint());

    this.scene.events.emit('player-damaged', this.stats.hp, this.stats.maxHp);

    if (this.stats.hp <= 0) {
      // Check for revive
      if (this.stats.revives > 0) {
        this.stats.revives--;
        this.stats.hp = Math.floor(this.stats.maxHp * 0.3);
        this.isInvulnerable = true;
        this.invulnerabilityTimer = 2000; // 2s i-frames on revive

        this.audio?.playRevive();

        const text = this.scene.add.text(this.x, this.y - 30, 'REVIVE!', {
          fontSize: '20px',
          fontFamily: 'monospace',
          color: '#ffcc00',
          fontStyle: 'bold',
          stroke: '#000000',
          strokeThickness: 3,
        }).setOrigin(0.5).setDepth(100);
        this.scene.tweens.add({
          targets: text,
          y: text.y - 40,
          alpha: 0,
          duration: 1500,
          onComplete: () => text.destroy(),
        });

        this.scene.events.emit('player-healed', this.stats.hp, this.stats.maxHp);
        return;
      }
      this.die();
    }
  }

  heal(amount: number): void {
    this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + amount);
    this.particles.heal(this.x, this.y);
    this.scene.events.emit('player-healed', this.stats.hp, this.stats.maxHp);
  }

  /** Called when any enemy is killed — handles lifesteal */
  onEnemyKilled(): void {
    if (this.stats.lifestealOnKill > 0) {
      this.heal(this.stats.lifestealOnKill);
    }
  }

  /** Sync ability system cooldowns with current stats.cooldownMultiplier */
  syncAbilityCooldowns(previousMultiplier: number): void {
    // Apply only the delta so stacking works: new / old
    const delta = this.stats.cooldownMultiplier / previousMultiplier;
    this.abilities.scaleCooldowns(delta);
  }

  private die(): void {
    this.setVelocity(0, 0);
    this.scene.events.emit('player-died');
  }

  getFacingAngle(): number {
    return Math.atan2(this.facing.y, this.facing.x);
  }
}
