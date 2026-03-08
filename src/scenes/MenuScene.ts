import Phaser from 'phaser';
import { AudioManager } from '../systems/AudioManager';
import { MetaProgression } from '../systems/MetaProgression';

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

    // Meta progression info
    const meta = new MetaProgression();

    // Background image
    const bg = this.add.image(width / 2, height / 2, 'intro-screen');
    bg.setDisplaySize(width, height);
    bg.setDepth(0);

    // Semi-transparent overlay so text remains readable
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.4).setDepth(1);

    // Title
    this.add.text(width / 2, height * 0.22, 'SOLO TIGER', {
      fontSize: '64px',
      fontFamily: 'monospace',
      color: '#ff8c00',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(2);

    // Subtitle
    this.add.text(width / 2, height * 0.34, 'Escape the Zoo', {
      fontSize: '20px',
      fontFamily: 'monospace',
      color: '#cccccc',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(2);

    // Tiger Points display
    if (meta.totalTigerPoints > 0) {
      this.add.text(width / 2, height * 0.42, `${meta.tigerPoints} TP`, {
        fontSize: '16px',
        fontFamily: 'monospace',
        color: '#ffcc00',
        stroke: '#000000',
        strokeThickness: 2,
      }).setOrigin(0.5).setDepth(2);
    }

    // ─── Menu Buttons ────────────────────────────────
    const buttonStyle = {
      fontSize: '24px',
      fontFamily: 'monospace',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
    };

    // Start Game
    const startBtn = this.add.text(width / 2, height * 0.55, '[ Start Game ]', {
      ...buttonStyle,
      color: '#00ff00',
    }).setOrigin(0.5).setDepth(2).setInteractive({ useHandCursor: true });

    startBtn.on('pointerover', () => startBtn.setColor('#88ff88'));
    startBtn.on('pointerout', () => startBtn.setColor('#00ff00'));
    startBtn.on('pointerdown', () => {
      this.audio.playUIClick();
      this.audio.stopMusic();
      this.scene.start('GameScene');
    });

    // Blink the start button
    this.tweens.add({
      targets: startBtn,
      alpha: 0.5,
      duration: 800,
      yoyo: true,
      repeat: -1,
    });

    // Progression
    const progBtn = this.add.text(width / 2, height * 0.65, '[ Progression ]', {
      ...buttonStyle,
      color: '#ff8c00',
    }).setOrigin(0.5).setDepth(2).setInteractive({ useHandCursor: true });

    progBtn.on('pointerover', () => progBtn.setColor('#ffbb44'));
    progBtn.on('pointerout', () => progBtn.setColor('#ff8c00'));
    progBtn.on('pointerdown', () => {
      this.audio.playUIClick();
      this.audio.stopMusic();
      this.scene.start('ProgressionScene');
    });

    // Controls hint
    this.add.text(width / 2, height * 0.82, 'WASD - Move  |  Mouse - Aim  |  Click - Attack', {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#bbbbbb',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(2);

    this.add.text(width / 2, height * 0.88, 'SPACE - Pounce  |  Q - Roar  |  ESC - Pause', {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#bbbbbb',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(2);

    // Input — ENTER starts game
    this.input.keyboard!.once('keydown-ENTER', () => {
      this.audio.playUIClick();
      this.audio.stopMusic();
      this.scene.start('GameScene');
    });

    // P key opens progression
    this.input.keyboard!.once('keydown-P', () => {
      this.audio.playUIClick();
      this.audio.stopMusic();
      this.scene.start('ProgressionScene');
    });
  }
}
