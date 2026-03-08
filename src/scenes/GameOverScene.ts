import Phaser from 'phaser';
import { AudioManager } from '../systems/AudioManager';
import { ZONE_CONFIGS } from '../data/zoneConfig';
import { MetaProgression } from '../systems/MetaProgression';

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
    const zone = data.zone ?? 1;
    const timeMs = data.time ?? 0;

    // Audio
    this.audio = new AudioManager(this);

    // Record run and award Tiger Points
    const meta = new MetaProgression();
    const record = meta.recordRun(kills, zone, victory, timeMs);

    // Background
    this.cameras.main.setBackgroundColor(victory ? '#1a2e1a' : '#2e1a1a');

    // Title
    const title = victory ? 'FREEDOM!' : 'YOU WERE CAPTURED';
    const titleColor = victory ? '#00ff00' : '#ff4444';

    this.add.text(width / 2, height * 0.12, title, {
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

    this.add.text(width / 2, height * 0.22, subtitle, {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#cccccc',
      wordWrap: { width: 600 },
      align: 'center',
    }).setOrigin(0.5);

    // Stats
    const statsY = height * 0.32;
    const statsStyle = {
      fontSize: '15px',
      fontFamily: 'monospace',
      color: '#ffffff',
    };

    this.add.text(width / 2, statsY, `Enemies Defeated: ${kills}`, statsStyle).setOrigin(0.5);

    const zoneName = ZONE_CONFIGS[zone]?.name ?? 'Unknown';
    this.add.text(width / 2, statsY + 22, `Zone Reached: ${zone} — ${zoneName}`, statsStyle).setOrigin(0.5);

    const minutes = Math.floor(timeMs / 60000);
    const seconds = Math.floor((timeMs % 60000) / 1000);
    this.add.text(width / 2, statsY + 44, `Time: ${minutes}:${seconds.toString().padStart(2, '0')}`, statsStyle).setOrigin(0.5);

    // Show collected upgrades
    if (data.upgrades && data.upgrades.length > 0) {
      this.add.text(width / 2, statsY + 68, `Upgrades: ${data.upgrades.join(', ')}`, {
        fontSize: '11px',
        fontFamily: 'monospace',
        color: '#ffcc00',
        wordWrap: { width: 600 },
        align: 'center',
      }).setOrigin(0.5);
    }

    // ─── Tiger Points Breakdown ──────────────────────
    const tpY = height * 0.56;
    this.add.text(width / 2, tpY, 'TIGER POINTS EARNED', {
      fontSize: '16px',
      fontFamily: 'monospace',
      color: '#ff8c00',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5);

    // Breakdown
    const breakdownStyle = {
      fontSize: '13px',
      fontFamily: 'monospace',
      color: '#dddddd',
    };

    const zonesCompleted = victory ? zone : zone - 1;
    let by = tpY + 20;

    this.add.text(width * 0.35, by, `Kills: ${kills} x 1`, breakdownStyle);
    this.add.text(width * 0.7, by, `${kills} TP`, { ...breakdownStyle, color: '#ffcc00' });
    by += 18;

    if (zonesCompleted > 0) {
      this.add.text(width * 0.35, by, `Zones cleared: ${zonesCompleted} x 10`, breakdownStyle);
      this.add.text(width * 0.7, by, `${zonesCompleted * 10} TP`, { ...breakdownStyle, color: '#ffcc00' });
      by += 18;
    }

    if (victory) {
      this.add.text(width * 0.35, by, `Escape bonus`, breakdownStyle);
      this.add.text(width * 0.7, by, `50 TP`, { ...breakdownStyle, color: '#ffcc00' });
      by += 18;

      const mins = timeMs / 60000;
      if (mins < 10) {
        this.add.text(width * 0.35, by, `Speed bonus (<10 min)`, breakdownStyle);
        this.add.text(width * 0.7, by, `20 TP`, { ...breakdownStyle, color: '#ffcc00' });
        by += 18;
      } else if (mins < 15) {
        this.add.text(width * 0.35, by, `Speed bonus (<15 min)`, breakdownStyle);
        this.add.text(width * 0.7, by, `10 TP`, { ...breakdownStyle, color: '#ffcc00' });
        by += 18;
      }
    }

    // Total
    by += 4;
    this.add.text(width / 2, by, `TOTAL: +${record.tigerPoints} TP`, {
      fontSize: '18px',
      fontFamily: 'monospace',
      color: '#ff8c00',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5);

    by += 20;
    this.add.text(width / 2, by, `Bank: ${meta.tigerPoints} TP`, {
      fontSize: '13px',
      fontFamily: 'monospace',
      color: '#aaaaaa',
    }).setOrigin(0.5);

    // ─── Buttons ─────────────────────────────────────
    const buttonY = height * 0.88;

    // Try Again button
    const tryAgain = this.add.text(width * 0.3, buttonY, '[ Try Again ]', {
      fontSize: '22px',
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
    const mainMenu = this.add.text(width * 0.7, buttonY, '[ Main Menu ]', {
      fontSize: '22px',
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
