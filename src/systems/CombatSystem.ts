import Phaser from 'phaser';

export interface DamageEvent {
  source: Phaser.Physics.Arcade.Sprite;
  target: Phaser.Physics.Arcade.Sprite;
  amount: number;
  knockbackForce: number;
}

export class CombatSystem {
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /** Shake the camera for impact feedback */
  shake(intensity: number = 0.005, duration: number = 100): void {
    this.scene.cameras.main.shake(duration, intensity);
  }

  dealDamage(event: DamageEvent): void {
    const { source, target, amount, knockbackForce } = event;

    // Apply knockback
    if (knockbackForce > 0) {
      const angle = Phaser.Math.Angle.Between(source.x, source.y, target.x, target.y);
      const body = target.body as Phaser.Physics.Arcade.Body;
      body.setVelocity(
        Math.cos(angle) * knockbackForce,
        Math.sin(angle) * knockbackForce,
      );

      // Decay knockback after a short delay
      this.scene.time.delayedCall(200, () => {
        if (target.active) {
          body.setVelocity(0, 0);
        }
      });
    }

    // Emit damage event for the target to handle
    this.scene.events.emit('deal-damage', { target, amount });

    // Show floating damage number
    this.showDamageNumber(target.x, target.y - 20, amount);
  }

  showDamageNumber(x: number, y: number, amount: number): void {
    const text = this.scene.add.text(x, y, `-${amount}`, {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#ff4444',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(100);

    this.scene.tweens.add({
      targets: text,
      y: y - 30,
      alpha: 0,
      duration: 600,
      onComplete: () => text.destroy(),
    });
  }

  showHealNumber(x: number, y: number, amount: number): void {
    const text = this.scene.add.text(x, y, `+${amount}`, {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#44ff44',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(100);

    this.scene.tweens.add({
      targets: text,
      y: y - 30,
      alpha: 0,
      duration: 600,
      onComplete: () => text.destroy(),
    });
  }

  /**
   * Create a short-lived hitbox sprite at a position.
   * Returns the sprite so callers can set up overlap detection.
   */
  createHitbox(
    x: number,
    y: number,
    texture: string,
    duration: number,
    angle: number = 0,
  ): Phaser.Physics.Arcade.Sprite {
    const hitbox = this.scene.physics.add.sprite(x, y, texture);
    hitbox.setAlpha(0.3);
    hitbox.setDepth(5);
    hitbox.setAngle(Phaser.Math.RadToDeg(angle));

    // Make it a sensor (no physical collision, only overlap)
    const body = hitbox.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);

    // Auto-destroy after duration
    this.scene.time.delayedCall(duration, () => {
      if (hitbox.active) {
        hitbox.destroy();
      }
    });

    return hitbox;
  }
}
