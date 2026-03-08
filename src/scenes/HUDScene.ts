import Phaser from 'phaser';
import { FloorLayout, RoomNode } from '../systems/RoomGenerator';
import { PickupType } from '../entities/Pickup';
import { ZONE_CONFIGS } from '../data/zoneConfig';

export class HUDScene extends Phaser.Scene {
  private hpBarBg: Phaser.GameObjects.Graphics;
  private hpBarFill: Phaser.GameObjects.Graphics;
  private hpText: Phaser.GameObjects.Text;
  private zoneText: Phaser.GameObjects.Text;
  private killText: Phaser.GameObjects.Text;
  private abilityIcons: Phaser.GameObjects.Graphics;
  private minimapGfx: Phaser.GameObjects.Graphics;

  private currentHp: number = 100;
  private maxHp: number = 100;
  private currentZone: number = 1;
  private ngPlus: number = 0;

  // Minimap data
  private floorLayout: FloorLayout | null = null;
  private currentRoomId: number = 0;

  // Active buff display
  private buffTexts: Map<PickupType, Phaser.GameObjects.Text> = new Map();
  private buffTimers: Map<PickupType, { expiresAt: number; duration: number }> = new Map();

  constructor() {
    super({ key: 'HUDScene' });
  }

  init(data: { hp: number; maxHp: number; zone?: number; ngPlus?: number }): void {
    this.currentHp = data.hp;
    this.maxHp = data.maxHp;
    this.currentZone = data.zone ?? 1;
    this.ngPlus = data.ngPlus ?? 0;
  }

  create(): void {
    // HP Bar
    this.hpBarBg = this.add.graphics();
    this.hpBarFill = this.add.graphics();

    this.hpText = this.add.text(16, 6, '', {
      fontSize: '12px',
      fontFamily: 'monospace',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 2,
    }).setDepth(1);

    // Zone indicator
    const zoneName = ZONE_CONFIGS[this.currentZone]?.name ?? 'Unknown';
    this.zoneText = this.add.text(400, 8, `Zone ${this.currentZone}: ${zoneName}`, {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#ffcc00',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5, 0);
    // suppress unused var
    this.zoneText.setVisible(true);

    // NG+ indicator
    if (this.ngPlus > 0) {
      this.add.text(400, 24, `NG+${this.ngPlus} (${Math.round(this.ngPlus * 10)}% harder)`, {
        fontSize: '10px',
        fontFamily: 'monospace',
        color: '#ff6666',
        stroke: '#000000',
        strokeThickness: 2,
      }).setOrigin(0.5, 0);
    }

    // Kill counter
    this.killText = this.add.text(780, 580, 'Kills: 0', {
      fontSize: '12px',
      fontFamily: 'monospace',
      color: '#cccccc',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(1, 1);

    // Ability bar (bottom center)
    this.abilityIcons = this.add.graphics();
    const abilityNames = ['LMB: Bite', 'RMB: Claw', 'SPC: Pounce', 'Q: Roar'];
    const startX = 400 - (abilityNames.length * 90) / 2;

    for (let i = 0; i < abilityNames.length; i++) {
      this.add.text(startX + i * 90 + 40, 575, abilityNames[i], {
        fontSize: '10px',
        fontFamily: 'monospace',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 2,
      }).setOrigin(0.5, 0);
    }

    // Minimap
    this.minimapGfx = this.add.graphics();

    this.drawHpBar();

    // Listen for events from GameScene
    const gameScene = this.scene.get('GameScene');

    gameScene.events.on('player-damaged', (hp: number, maxHp: number) => {
      this.currentHp = hp;
      this.maxHp = maxHp;
      this.drawHpBar();
    });

    gameScene.events.on('player-healed', (hp: number, maxHp: number) => {
      this.currentHp = hp;
      this.maxHp = maxHp;
      this.drawHpBar();
    });

    gameScene.events.on('enemy-killed', () => {
      const gs = this.scene.get('GameScene') as { killCount?: number };
      if (gs.killCount !== undefined) {
        this.killText.setText(`Kills: ${gs.killCount}`);
      }
    });

    gameScene.events.on('floor-generated', (floor: FloorLayout, currentRoomId: number) => {
      this.floorLayout = floor;
      this.currentRoomId = currentRoomId;
      this.drawMinimap();
    });

    gameScene.events.on('room-changed', (roomId: number, floor: FloorLayout) => {
      this.currentRoomId = roomId;
      this.floorLayout = floor;
      this.drawMinimap();
    });

    // Buff events
    gameScene.events.on('buff-applied', (type: PickupType, duration: number) => {
      this.showBuff(type, duration);
    });

    gameScene.events.on('buff-expired', (type: PickupType) => {
      this.removeBuff(type);
    });
  }

  private drawHpBar(): void {
    const barX = 12;
    const barY = 12;
    const barWidth = 180;
    const barHeight = 14;

    this.hpBarBg.clear();
    this.hpBarBg.fillStyle(0x333333, 0.8);
    this.hpBarBg.fillRect(barX, barY, barWidth, barHeight);
    this.hpBarBg.lineStyle(1, 0x666666, 1);
    this.hpBarBg.strokeRect(barX, barY, barWidth, barHeight);

    this.hpBarFill.clear();
    const hpPercent = this.currentHp / this.maxHp;
    const fillColor = hpPercent > 0.5 ? 0x00cc00 : hpPercent > 0.25 ? 0xcccc00 : 0xcc0000;
    this.hpBarFill.fillStyle(fillColor, 1);
    this.hpBarFill.fillRect(barX + 2, barY + 2, (barWidth - 4) * hpPercent, barHeight - 4);

    this.hpText.setText(`HP: ${this.currentHp} / ${this.maxHp}`);
    this.hpText.setPosition(barX + barWidth / 2, barY + 1);
    this.hpText.setOrigin(0.5, 0);
  }

  private drawMinimap(): void {
    this.minimapGfx.clear();

    if (!this.floorLayout) return;

    const cellSize = 14;
    const padding = 2;
    const mapX = 800 - (this.floorLayout.gridWidth * (cellSize + padding)) - 12;
    const mapY = 36;

    // Background
    const bgW = this.floorLayout.gridWidth * (cellSize + padding) + padding;
    const bgH = this.floorLayout.gridHeight * (cellSize + padding) + padding;
    this.minimapGfx.fillStyle(0x000000, 0.6);
    this.minimapGfx.fillRect(mapX - padding, mapY - padding, bgW + padding, bgH + padding);

    for (const room of this.floorLayout.rooms.values()) {
      if (!room.explored) continue;

      const rx = mapX + room.gridX * (cellSize + padding);
      const ry = mapY + room.gridY * (cellSize + padding);

      // Room color based on type
      let color = 0x555555;
      if (room.id === this.currentRoomId) {
        color = 0xff8c00; // current room = orange
      } else if (room.type === 'boss') {
        color = 0xff0000;
      } else if (room.type === 'treasure') {
        color = 0xffd700;
      } else if (room.type === 'rest') {
        color = 0x00ff00;
      } else if (room.type === 'start') {
        color = 0x4488ff;
      } else if (room.cleared) {
        color = 0x888888;
      }

      this.minimapGfx.fillStyle(color, 0.9);
      this.minimapGfx.fillRect(rx, ry, cellSize, cellSize);

      // Draw connections
      this.drawMinimapConnections(room, rx, ry, cellSize, padding);
    }
  }

  private drawMinimapConnections(room: RoomNode, rx: number, ry: number, cellSize: number, padding: number): void {
    this.minimapGfx.lineStyle(2, 0x666666, 0.6);

    for (const dir of room.connections.keys()) {
      const halfCell = cellSize / 2;
      let lineEndX = rx + halfCell;
      let lineEndY = ry + halfCell;

      switch (dir) {
        case 'north':
          lineEndY = ry - padding;
          this.minimapGfx.lineBetween(rx + halfCell, ry, lineEndX, lineEndY);
          break;
        case 'south':
          lineEndY = ry + cellSize + padding;
          this.minimapGfx.lineBetween(rx + halfCell, ry + cellSize, lineEndX, lineEndY);
          break;
        case 'east':
          lineEndX = rx + cellSize + padding;
          this.minimapGfx.lineBetween(rx + cellSize, ry + halfCell, lineEndX, lineEndY);
          break;
        case 'west':
          lineEndX = rx - padding;
          this.minimapGfx.lineBetween(rx, ry + halfCell, lineEndX, lineEndY);
          break;
      }
    }
  }

  update(): void {
    this.drawAbilityCooldowns();
    this.updateBuffDisplay();
  }

  private drawAbilityCooldowns(): void {
    this.abilityIcons.clear();

    const gameScene = this.scene.get('GameScene') as { player?: { abilities: { getCooldownPercent: (name: string) => number } } };
    if (!gameScene.player) return;

    const abilities = ['bite', 'claw', 'pounce', 'roar'];
    const colors = [0xff8c00, 0xff4444, 0x4488ff, 0xffff00];
    const startX = 400 - (abilities.length * 90) / 2;

    for (let i = 0; i < abilities.length; i++) {
      const x = startX + i * 90;
      const y = 556;
      const w = 76;
      const h = 16;

      const cooldownPct = gameScene.player.abilities.getCooldownPercent(abilities[i]);

      this.abilityIcons.fillStyle(0x222222, 0.8);
      this.abilityIcons.fillRect(x, y, w, h);

      this.abilityIcons.fillStyle(colors[i], cooldownPct > 0 ? 0.3 : 0.8);
      this.abilityIcons.fillRect(x, y, w * (1 - cooldownPct), h);

      this.abilityIcons.lineStyle(1, cooldownPct > 0 ? 0x444444 : colors[i], 1);
      this.abilityIcons.strokeRect(x, y, w, h);
    }
  }

  // ─── Buff Display ─────────────────────────────────────

  private showBuff(type: PickupType, duration: number): void {
    // Remove existing buff text if it exists
    this.removeBuff(type);

    const buffColors: Record<PickupType, string> = {
      meat: '#ff8888',
      catnip: '#88ff88',
      adrenaline: '#8888ff',
    };
    const buffNames: Record<PickupType, string> = {
      meat: 'Meat',
      catnip: 'Catnip',
      adrenaline: 'Adrenaline',
    };

    const yOffset = this.buffTexts.size * 18;
    const text = this.add.text(16, 36 + yOffset, `${buffNames[type]}`, {
      fontSize: '12px',
      fontFamily: 'monospace',
      color: buffColors[type],
      stroke: '#000000',
      strokeThickness: 2,
    }).setDepth(1);

    this.buffTexts.set(type, text);
    this.buffTimers.set(type, {
      expiresAt: this.scene.get('GameScene').time.now + duration,
      duration,
    });
  }

  private removeBuff(type: PickupType): void {
    const text = this.buffTexts.get(type);
    if (text) {
      text.destroy();
      this.buffTexts.delete(type);
    }
    this.buffTimers.delete(type);
    this.repositionBuffTexts();
  }

  private repositionBuffTexts(): void {
    let i = 0;
    for (const text of this.buffTexts.values()) {
      text.setY(36 + i * 18);
      i++;
    }
  }

  private updateBuffDisplay(): void {
    const gameScene = this.scene.get('GameScene') as { time: Phaser.Time.Clock };
    if (!gameScene) return;
    const now = gameScene.time.now;

    for (const [type, timer] of this.buffTimers) {
      const text = this.buffTexts.get(type);
      if (!text) continue;

      const remaining = Math.max(0, timer.expiresAt - now);
      const seconds = Math.ceil(remaining / 1000);
      const buffNames: Record<PickupType, string> = {
        meat: 'Meat',
        catnip: 'Catnip',
        adrenaline: 'Adrenaline',
      };
      text.setText(`${buffNames[type]} (${seconds}s)`);

      // Flash when about to expire
      if (remaining < 2000) {
        text.setAlpha(Math.sin(now * 0.01) > 0 ? 1 : 0.4);
      }
    }
  }
}
