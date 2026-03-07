import Phaser from 'phaser';
import { UpgradeDefinition, UpgradeRarity } from '../systems/UpgradeSystem';

const RARITY_COLORS: Record<UpgradeRarity, number> = {
  common: 0xcccccc,
  uncommon: 0x00cc44,
  rare: 0xffcc00,
};

const RARITY_BORDER: Record<UpgradeRarity, number> = {
  common: 0x888888,
  uncommon: 0x00ff55,
  rare: 0xffd700,
};

export class UpgradeSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: 'UpgradeSelectScene' });
  }

  create(data: { choices: UpgradeDefinition[] }): void {
    const { width, height } = this.scale;
    const choices = data.choices;

    // Semi-transparent overlay
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7).setOrigin(0.5);

    // Title
    this.add.text(width / 2, 60, 'CHOOSE AN UPGRADE', {
      fontSize: '28px',
      fontFamily: 'monospace',
      color: '#ffffff',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);

    // Render upgrade cards
    const cardWidth = 200;
    const cardHeight = 220;
    const gap = 30;
    const totalWidth = choices.length * cardWidth + (choices.length - 1) * gap;
    const startX = (width - totalWidth) / 2;

    for (let i = 0; i < choices.length; i++) {
      const upgrade = choices[i];
      const cardX = startX + i * (cardWidth + gap);
      const cardY = (height - cardHeight) / 2;

      this.createUpgradeCard(cardX, cardY, cardWidth, cardHeight, upgrade, i);
    }

    // Keyboard shortcuts
    for (let i = 0; i < choices.length; i++) {
      this.input.keyboard!.once(`keydown-${i + 1}`, () => {
        this.selectUpgrade(choices[i]);
      });
    }
  }

  private createUpgradeCard(
    x: number, y: number, w: number, h: number,
    upgrade: UpgradeDefinition, index: number,
  ): void {
    const gfx = this.add.graphics();

    // Card background
    gfx.fillStyle(0x1a1a2e, 0.95);
    gfx.fillRect(x, y, w, h);

    // Border
    gfx.lineStyle(2, RARITY_BORDER[upgrade.rarity], 1);
    gfx.strokeRect(x, y, w, h);

    // Rarity label
    this.add.text(x + w / 2, y + 16, upgrade.rarity.toUpperCase(), {
      fontSize: '10px',
      fontFamily: 'monospace',
      color: `#${RARITY_COLORS[upgrade.rarity].toString(16).padStart(6, '0')}`,
    }).setOrigin(0.5);

    // Name
    this.add.text(x + w / 2, y + 50, upgrade.name, {
      fontSize: '16px',
      fontFamily: 'monospace',
      color: '#ffffff',
      fontStyle: 'bold',
      wordWrap: { width: w - 20 },
      align: 'center',
    }).setOrigin(0.5);

    // Description
    this.add.text(x + w / 2, y + 100, upgrade.description, {
      fontSize: '12px',
      fontFamily: 'monospace',
      color: '#aaaaaa',
      wordWrap: { width: w - 20 },
      align: 'center',
    }).setOrigin(0.5);

    // Key hint
    this.add.text(x + w / 2, y + h - 30, `[ ${index + 1} ]`, {
      fontSize: '18px',
      fontFamily: 'monospace',
      color: '#ffcc00',
    }).setOrigin(0.5);

    // Click zone
    const zone = this.add.zone(x + w / 2, y + h / 2, w, h).setInteractive({ useHandCursor: true });

    zone.on('pointerover', () => {
      gfx.clear();
      gfx.fillStyle(0x2a2a4e, 0.95);
      gfx.fillRect(x, y, w, h);
      gfx.lineStyle(3, RARITY_BORDER[upgrade.rarity], 1);
      gfx.strokeRect(x, y, w, h);
    });

    zone.on('pointerout', () => {
      gfx.clear();
      gfx.fillStyle(0x1a1a2e, 0.95);
      gfx.fillRect(x, y, w, h);
      gfx.lineStyle(2, RARITY_BORDER[upgrade.rarity], 1);
      gfx.strokeRect(x, y, w, h);
    });

    zone.on('pointerdown', () => {
      this.selectUpgrade(upgrade);
    });
  }

  private selectUpgrade(upgrade: UpgradeDefinition): void {
    // Play click sound via GameScene's audio
    const gameScene = this.scene.get('GameScene') as unknown as { audio?: { playUIClick: () => void } };
    gameScene.audio?.playUIClick();

    // Emit selection back to GameScene
    this.scene.get('GameScene').events.emit('upgrade-selected', upgrade);
    this.scene.resume('GameScene');
    this.scene.stop();
  }
}
