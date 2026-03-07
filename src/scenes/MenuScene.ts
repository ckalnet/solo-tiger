import Phaser from 'phaser';
import { AudioManager } from '../systems/AudioManager';

export class MenuScene extends Phaser.Scene {
  private audio: AudioManager;

  constructor() {
    super({ key: 'MenuScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    // Audio
    this.audio = new AudioManager(this);
    this.audio.playMenuMusic();

    // Title
    this.add.text(width / 2, height * 0.3, 'SOLO TIGER', {
      fontSize: '64px',
      fontFamily: 'monospace',
      color: '#ff8c00',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(width / 2, height * 0.42, 'Escape the Zoo', {
      fontSize: '20px',
      fontFamily: 'monospace',
      color: '#cccccc',
    }).setOrigin(0.5);

    // Start prompt
    const startText = this.add.text(width / 2, height * 0.65, 'Press ENTER to start', {
      fontSize: '24px',
      fontFamily: 'monospace',
      color: '#ffffff',
    }).setOrigin(0.5);

    // Blink the start prompt
    this.tweens.add({
      targets: startText,
      alpha: 0.3,
      duration: 800,
      yoyo: true,
      repeat: -1,
    });

    // Controls hint
    this.add.text(width / 2, height * 0.82, 'WASD - Move  |  Mouse - Aim  |  Click - Attack', {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#888888',
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.88, 'SPACE - Pounce  |  Q - Roar  |  ESC - Pause', {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#888888',
    }).setOrigin(0.5);

    // Input
    this.input.keyboard!.once('keydown-ENTER', () => {
      this.audio.playUIClick();
      this.audio.stopMusic();
      this.scene.start('GameScene');
    });
  }
}
