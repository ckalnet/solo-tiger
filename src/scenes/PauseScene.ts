import Phaser from 'phaser';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PauseScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    // Semi-transparent overlay
    const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.6);
    overlay.setOrigin(0.5);

    // PAUSED text
    this.add.text(width / 2, height * 0.3, 'PAUSED', {
      fontSize: '48px',
      fontFamily: 'monospace',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Resume button
    const resumeText = this.add.text(width / 2, height * 0.5, '[ Resume ]', {
      fontSize: '24px',
      fontFamily: 'monospace',
      color: '#00ff00',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    resumeText.on('pointerover', () => resumeText.setColor('#88ff88'));
    resumeText.on('pointerout', () => resumeText.setColor('#00ff00'));
    resumeText.on('pointerdown', () => this.resumeGame());

    // Quit button
    const quitText = this.add.text(width / 2, height * 0.6, '[ Quit to Menu ]', {
      fontSize: '24px',
      fontFamily: 'monospace',
      color: '#ff4444',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    quitText.on('pointerover', () => quitText.setColor('#ff8888'));
    quitText.on('pointerout', () => quitText.setColor('#ff4444'));
    quitText.on('pointerdown', () => {
      this.scene.stop('GameScene');
      this.scene.stop('HUDScene');
      this.scene.start('MenuScene');
    });

    // Controls hint
    this.add.text(width / 2, height * 0.8, 'Press ESC to resume', {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#888888',
    }).setOrigin(0.5);

    // ESC to resume
    this.input.keyboard!.once('keydown-ESC', () => this.resumeGame());
  }

  private resumeGame(): void {
    this.scene.resume('GameScene');
    this.scene.stop();
  }
}
