import Phaser from 'phaser';
import { AudioManager } from '../systems/AudioManager';

interface GameOverData {
  victory: boolean;
  kills?: number;
  zone?: number;
  time?: number;
  upgrades?: string[];
}

export class GameOverScene extends Phaser.Scene {
  private audio: AudioManager;

  constructor() {
    super({ key: 'GameOverScene' });
  }

  create(data: GameOverData): void {
    const { width, height } = this.scale;
    const victory = data.victory ?? false;
    const kills = data.kills ?? 0;

    // Audio
    this.audio = new AudioManager(this);

    // Background
    this.cameras.main.setBackgroundColor(victory ? '#1a2e1a' : '#2e1a1a');

    // Title
    const title = victory ? 'FREEDOM!' : 'YOU WERE CAPTURED';
    const titleColor = victory ? '#00ff00' : '#ff4444';

    this.add.text(width / 2, height * 0.2, title, {
      fontSize: '40px',
      fontFamily: 'monospace',
      color: titleColor,
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5);

    // Subtitle
    const subtitle = victory
      ? 'The tiger has escaped the zoo!'
      : 'The tiger was tranquilized and returned to the enclosure...';

    this.add.text(width / 2, height * 0.33, subtitle, {
      fontSize: '16px',
      fontFamily: 'monospace',
      color: '#cccccc',
      wordWrap: { width: 600 },
      align: 'center',
    }).setOrigin(0.5);

    // Stats
    const statsY = height * 0.48;
    const statsStyle = {
      fontSize: '16px',
      fontFamily: 'monospace',
      color: '#ffffff',
    };

    this.add.text(width / 2, statsY, `Enemies Defeated: ${kills}`, statsStyle).setOrigin(0.5);

    if (data.zone !== undefined) {
      this.add.text(width / 2, statsY + 24, `Zone Reached: ${data.zone}`, statsStyle).setOrigin(0.5);
    }

    if (data.time !== undefined) {
      const minutes = Math.floor(data.time / 60000);
      const seconds = Math.floor((data.time % 60000) / 1000);
      this.add.text(width / 2, statsY + 48, `Time: ${minutes}:${seconds.toString().padStart(2, '0')}`, statsStyle).setOrigin(0.5);
    }

    // Show collected upgrades
    if (data.upgrades && data.upgrades.length > 0) {
      this.add.text(width / 2, statsY + 80, `Upgrades: ${data.upgrades.join(', ')}`, {
        fontSize: '12px',
        fontFamily: 'monospace',
        color: '#ffcc00',
        wordWrap: { width: 600 },
        align: 'center',
      }).setOrigin(0.5);
    }

    // Try Again button
    const tryAgain = this.add.text(width / 2, height * 0.72, '[ Try Again ]', {
      fontSize: '24px',
      fontFamily: 'monospace',
      color: '#00ff00',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    tryAgain.on('pointerover', () => tryAgain.setColor('#88ff88'));
    tryAgain.on('pointerout', () => tryAgain.setColor('#00ff00'));
    tryAgain.on('pointerdown', () => {
      this.audio.playUIClick();
      this.audio.destroy();
      this.scene.start('GameScene');
    });

    // Main Menu button
    const mainMenu = this.add.text(width / 2, height * 0.82, '[ Main Menu ]', {
      fontSize: '24px',
      fontFamily: 'monospace',
      color: '#cccccc',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    mainMenu.on('pointerover', () => mainMenu.setColor('#ffffff'));
    mainMenu.on('pointerout', () => mainMenu.setColor('#cccccc'));
    mainMenu.on('pointerdown', () => {
      this.audio.playUIClick();
      this.audio.destroy();
      this.scene.start('MenuScene');
    });

    // ENTER to try again
    this.input.keyboard!.once('keydown-ENTER', () => {
      this.audio.playUIClick();
      this.audio.destroy();
      this.scene.start('GameScene');
    });
  }
}
