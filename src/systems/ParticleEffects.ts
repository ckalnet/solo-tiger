/**
 * Particle effect helpers for visual polish.
 * Uses simple rectangle graphics as particles (no external textures needed).
 */
import Phaser from 'phaser';

export class ParticleEffects {
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /**
   * Burst of colored squares at a position.
   */
  burst(x: number, y: number, color: number, count: number = 8, speed: number = 120, lifetime: number = 400): void {
    for (let i = 0; i < count; i++) {
      const size = Phaser.Math.Between(2, 5);
      const particle = this.scene.add.rectangle(x, y, size, size, color).setDepth(50);

      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const dist = speed * (0.5 + Math.random() * 0.5);

      this.scene.tweens.add({
        targets: particle,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scaleX: 0,
        scaleY: 0,
        duration: lifetime * (0.7 + Math.random() * 0.6),
        ease: 'Power2',
        onComplete: () => particle.destroy(),
      });
    }
  }

  /**
   * Enemy death: red/dark burst
   */
  enemyDeath(x: number, y: number): void {
    this.burst(x, y, 0xff4444, 10, 100, 350);
    this.burst(x, y, 0x882222, 5, 60, 250);
  }

  /**
   * Boss death: large dramatic burst
   */
  bossDeath(x: number, y: number): void {
    this.burst(x, y, 0xff4444, 16, 160, 500);
    this.burst(x, y, 0xffcc00, 10, 120, 400);
    this.burst(x, y, 0xff8800, 8, 80, 300);
  }

  /**
   * Player hit: small red spray toward direction of damage
   */
  playerHit(x: number, y: number): void {
    this.burst(x, y, 0xff6666, 6, 80, 300);
  }

  /**
   * Pickup collection: colored sparkle
   */
  pickupCollect(x: number, y: number, color: number): void {
    this.burst(x, y, color, 8, 60, 300);
    // Rising sparkles
    for (let i = 0; i < 4; i++) {
      const size = Phaser.Math.Between(2, 4);
      const offsetX = (Math.random() - 0.5) * 20;
      const particle = this.scene.add.rectangle(x + offsetX, y, size, size, color).setDepth(50);
      this.scene.tweens.add({
        targets: particle,
        y: y - 40 - Math.random() * 20,
        alpha: 0,
        duration: 500 + Math.random() * 300,
        ease: 'Power1',
        onComplete: () => particle.destroy(),
      });
    }
  }

  /**
   * Pounce landing: ground slam ring
   */
  pounceLand(x: number, y: number): void {
    // Circle of dust particles
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12;
      const size = Phaser.Math.Between(3, 6);
      const particle = this.scene.add.rectangle(x, y, size, size, 0xccaa77).setDepth(50).setAlpha(0.7);
      const dist = 40 + Math.random() * 30;
      this.scene.tweens.add({
        targets: particle,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scaleX: 0.3,
        scaleY: 0.3,
        duration: 300 + Math.random() * 200,
        ease: 'Power2',
        onComplete: () => particle.destroy(),
      });
    }
  }

  /**
   * Heal effect: green rising particles
   */
  heal(x: number, y: number): void {
    for (let i = 0; i < 8; i++) {
      const offsetX = (Math.random() - 0.5) * 30;
      const size = Phaser.Math.Between(2, 4);
      const particle = this.scene.add.rectangle(x + offsetX, y + 10, size, size, 0x44ff44).setDepth(50);
      this.scene.tweens.add({
        targets: particle,
        y: y - 30 - Math.random() * 20,
        alpha: 0,
        duration: 600 + Math.random() * 300,
        delay: i * 40,
        ease: 'Power1',
        onComplete: () => particle.destroy(),
      });
    }
  }

  /**
   * Level up / upgrade acquired: golden sparkle burst
   */
  upgrade(x: number, y: number): void {
    this.burst(x, y, 0xffd700, 12, 100, 500);
    this.burst(x, y, 0xffeeaa, 6, 50, 350);
  }

  /**
   * Zone transition: wide flash effect
   */
  zoneTransition(width: number, height: number): void {
    const flash = this.scene.add.rectangle(width / 2, height / 2, width, height, 0xffffff, 0.6).setDepth(200);
    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 800,
      ease: 'Power2',
      onComplete: () => flash.destroy(),
    });
  }
}
