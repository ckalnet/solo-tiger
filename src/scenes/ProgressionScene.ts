import Phaser from 'phaser';
import { AudioManager } from '../systems/AudioManager';
import { MetaProgression, UNLOCKS, UnlockDefinition } from '../systems/MetaProgression';

export class ProgressionScene extends Phaser.Scene {
  private audio: AudioManager;
  private meta: MetaProgression;
  private tpText: Phaser.GameObjects.Text;
  private unlockCards: { bg: Phaser.GameObjects.Rectangle; texts: Phaser.GameObjects.Text[]; unlock: UnlockDefinition }[] = [];
  private scrollOffset: number = 0;
  private readonly CARDS_PER_PAGE = 6;
  private currentTab: 'unlocks' | 'stats' = 'unlocks';

  constructor() {
    super({ key: 'ProgressionScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    this.audio = new AudioManager(this);
    this.meta = new MetaProgression();
    this.scrollOffset = 0;
    this.unlockCards = [];

    // Background
    this.cameras.main.setBackgroundColor('#0d0d1a');

    // Header
    this.add.text(width / 2, 30, 'PROGRESSION', {
      fontSize: '32px',
      fontFamily: 'monospace',
      color: '#ff8c00',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5);

    // Tiger Points display
    this.tpText = this.add.text(width / 2, 60, `Tiger Points: ${this.meta.tigerPoints} TP`, {
      fontSize: '18px',
      fontFamily: 'monospace',
      color: '#ffcc00',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5);

    // Tab buttons
    this.createTabButtons(width);

    // Show default tab
    this.showUnlocks();

    // Back button
    const back = this.add.text(width / 2, height - 25, '[ Back to Menu ]  (ESC)', {
      fontSize: '18px',
      fontFamily: 'monospace',
      color: '#aaaaaa',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    back.on('pointerover', () => back.setColor('#ffffff'));
    back.on('pointerout', () => back.setColor('#aaaaaa'));
    back.on('pointerdown', () => this.goBack());

    this.input.keyboard!.on('keydown-ESC', () => this.goBack());

    // Scroll with arrow keys
    this.input.keyboard!.on('keydown-LEFT', () => this.changePage(-1));
    this.input.keyboard!.on('keydown-RIGHT', () => this.changePage(1));
  }

  private goBack(): void {
    this.audio.playUIClick();
    this.scene.start('MenuScene');
  }

  // ─── Tabs ──────────────────────────────────────────

  private tabUnlocks: Phaser.GameObjects.Text;
  private tabStats: Phaser.GameObjects.Text;

  private createTabButtons(width: number): void {
    this.tabUnlocks = this.add.text(width * 0.3, 88, '[ Unlocks ]', {
      fontSize: '16px',
      fontFamily: 'monospace',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    this.tabStats = this.add.text(width * 0.7, 88, '[ Stats ]', {
      fontSize: '16px',
      fontFamily: 'monospace',
      color: '#888888',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    this.tabUnlocks.on('pointerdown', () => {
      if (this.currentTab === 'unlocks') return;
      this.audio.playUIClick();
      this.currentTab = 'unlocks';
      this.tabUnlocks.setColor('#ffffff').setStyle({ fontStyle: 'bold' });
      this.tabStats.setColor('#888888').setStyle({ fontStyle: '' });
      this.clearContent();
      this.showUnlocks();
    });

    this.tabStats.on('pointerdown', () => {
      if (this.currentTab === 'stats') return;
      this.audio.playUIClick();
      this.currentTab = 'stats';
      this.tabStats.setColor('#ffffff').setStyle({ fontStyle: 'bold' });
      this.tabUnlocks.setColor('#888888').setStyle({ fontStyle: '' });
      this.clearContent();
      this.showStats();
    });
  }

  private contentGroup: Phaser.GameObjects.GameObject[] = [];

  private clearContent(): void {
    for (const obj of this.contentGroup) {
      obj.destroy();
    }
    this.contentGroup = [];
    this.unlockCards = [];
  }

  // ─── Unlocks Tab ───────────────────────────────────

  private showUnlocks(): void {
    const { width } = this.scale;

    // Paginated grid of unlock cards (2 columns, 3 rows per page)
    const startIndex = this.scrollOffset * this.CARDS_PER_PAGE;
    const pageUnlocks = UNLOCKS.slice(startIndex, startIndex + this.CARDS_PER_PAGE);

    const startY = 115;
    const cardW = 340;
    const cardH = 70;
    const gapX = 20;
    const gapY = 12;

    for (let i = 0; i < pageUnlocks.length; i++) {
      const unlock = pageUnlocks[i];
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = width / 2 + (col === 0 ? -(cardW / 2 + gapX / 2) : (cardW / 2 + gapX / 2));
      const cy = startY + row * (cardH + gapY) + cardH / 2;

      this.createUnlockCard(cx, cy, cardW, cardH, unlock);
    }

    // Page indicator
    const totalPages = Math.ceil(UNLOCKS.length / this.CARDS_PER_PAGE);
    if (totalPages > 1) {
      const pg = this.add.text(width / 2, 365, `< Page ${this.scrollOffset + 1}/${totalPages} >`, {
        fontSize: '14px',
        fontFamily: 'monospace',
        color: '#888888',
      }).setOrigin(0.5);
      this.contentGroup.push(pg);
    }

    // Hint
    const hint = this.add.text(width / 2, 385, 'Click to purchase  |  Arrow keys to change page', {
      fontSize: '11px',
      fontFamily: 'monospace',
      color: '#666666',
    }).setOrigin(0.5);
    this.contentGroup.push(hint);

    // Reset progress button
    const reset = this.add.text(width / 2, 540, '[ Reset All Progress ]', {
      fontSize: '12px',
      fontFamily: 'monospace',
      color: '#663333',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    reset.on('pointerover', () => reset.setColor('#ff4444'));
    reset.on('pointerout', () => reset.setColor('#663333'));
    reset.on('pointerdown', () => {
      this.meta.reset();
      this.audio.playUIClick();
      this.scene.restart();
    });
    this.contentGroup.push(reset);
  }

  private createUnlockCard(x: number, y: number, w: number, h: number, unlock: UnlockDefinition): void {
    const purchased = this.meta.isUnlocked(unlock.id);
    const canBuy = this.meta.canPurchase(unlock);
    const locked = !purchased && unlock.requires && !this.meta.isUnlocked(unlock.requires);

    // Background color
    let bgColor: number;
    let borderColor: number;
    let nameColor: string;
    let alpha: number;

    if (purchased) {
      bgColor = 0x1a3318;
      borderColor = 0x44aa44;
      nameColor = '#88ff88';
      alpha = 1;
    } else if (canBuy) {
      bgColor = 0x1a1a33;
      borderColor = 0x6666cc;
      nameColor = '#ffffff';
      alpha = 1;
    } else if (locked) {
      bgColor = 0x1a1a1a;
      borderColor = 0x444444;
      nameColor = '#666666';
      alpha = 0.6;
    } else {
      // Can't afford
      bgColor = 0x1a1a1a;
      borderColor = 0x555555;
      nameColor = '#aaaaaa';
      alpha = 0.8;
    }

    // Card background
    const bg = this.add.rectangle(x, y, w, h, bgColor, 0.9).setAlpha(alpha);
    bg.setStrokeStyle(2, borderColor);
    this.contentGroup.push(bg);

    const texts: Phaser.GameObjects.Text[] = [];

    // Name
    const statusTag = purchased ? ' [OWNED]' : locked ? ' [LOCKED]' : '';
    const nameText = this.add.text(x - w / 2 + 10, y - h / 2 + 8, unlock.name + statusTag, {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: nameColor,
      fontStyle: 'bold',
    }).setAlpha(alpha);
    texts.push(nameText);
    this.contentGroup.push(nameText);

    // Description
    const descText = this.add.text(x - w / 2 + 10, y - h / 2 + 26, unlock.description, {
      fontSize: '12px',
      fontFamily: 'monospace',
      color: '#bbbbbb',
    }).setAlpha(alpha);
    texts.push(descText);
    this.contentGroup.push(descText);

    // Cost
    if (!purchased) {
      const costColor = canBuy ? '#ffcc00' : '#666666';
      const costText = this.add.text(x + w / 2 - 10, y + h / 2 - 12, `${unlock.cost} TP`, {
        fontSize: '14px',
        fontFamily: 'monospace',
        color: costColor,
        fontStyle: 'bold',
      }).setOrigin(1, 1).setAlpha(alpha);
      texts.push(costText);
      this.contentGroup.push(costText);
    }

    // Prerequisite hint
    if (locked && unlock.requires) {
      const reqUnlock = UNLOCKS.find((u) => u.id === unlock.requires);
      if (reqUnlock) {
        const reqText = this.add.text(x - w / 2 + 10, y + h / 2 - 12, `Requires: ${reqUnlock.name}`, {
          fontSize: '10px',
          fontFamily: 'monospace',
          color: '#666666',
        }).setOrigin(0, 1).setAlpha(alpha);
        texts.push(reqText);
        this.contentGroup.push(reqText);
      }
    }

    // Interactive purchase
    if (canBuy) {
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerover', () => bg.setStrokeStyle(2, 0xffcc00));
      bg.on('pointerout', () => bg.setStrokeStyle(2, borderColor));
      bg.on('pointerdown', () => {
        if (this.meta.purchase(unlock)) {
          this.audio.playUpgrade();
          this.tpText.setText(`Tiger Points: ${this.meta.tigerPoints} TP`);
          // Refresh the page
          this.clearContent();
          this.showUnlocks();
        }
      });
    }

    this.unlockCards.push({ bg, texts, unlock });
  }

  private changePage(direction: number): void {
    if (this.currentTab !== 'unlocks') return;
    const totalPages = Math.ceil(UNLOCKS.length / this.CARDS_PER_PAGE);
    const newOffset = this.scrollOffset + direction;
    if (newOffset < 0 || newOffset >= totalPages) return;
    this.scrollOffset = newOffset;
    this.clearContent();
    this.showUnlocks();
  }

  // ─── Stats Tab ─────────────────────────────────────

  private showStats(): void {
    const { width } = this.scale;
    const stats = this.meta.stats;

    const startY = 120;
    const lineH = 26;
    const style = {
      fontSize: '15px',
      fontFamily: 'monospace',
      color: '#ffffff',
    };
    const labelStyle = {
      fontSize: '15px',
      fontFamily: 'monospace',
      color: '#aaaaaa',
    };

    const lines: [string, string][] = [
      ['Total Runs:', `${stats.totalRuns}`],
      ['Total Victories:', `${stats.totalVictories}`],
      ['Total Kills:', `${stats.totalKills}`],
      ['Best Zone:', stats.bestZone > 0 ? `Zone ${stats.bestZone}` : '--'],
      ['Best Kills (single run):', stats.bestKills > 0 ? `${stats.bestKills}` : '--'],
      ['Best Time (victory):', this.meta.formatTime(stats.bestTimeMs)],
      ['Lifetime TP Earned:', `${stats.totalTigerPoints}`],
      ['Current TP:', `${stats.tigerPoints}`],
    ];

    for (let i = 0; i < lines.length; i++) {
      const [label, value] = lines[i];
      const y = startY + i * lineH;
      const lt = this.add.text(width * 0.25, y, label, labelStyle);
      const vt = this.add.text(width * 0.75, y, value, style).setOrigin(1, 0);
      this.contentGroup.push(lt, vt);
    }

    // Recent runs
    const recentY = startY + lines.length * lineH + 20;
    const recentHeader = this.add.text(width / 2, recentY, 'RECENT RUNS', {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#ff8c00',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.contentGroup.push(recentHeader);

    if (stats.recentRuns.length === 0) {
      const noRuns = this.add.text(width / 2, recentY + 24, 'No runs yet. Go play!', {
        fontSize: '13px',
        fontFamily: 'monospace',
        color: '#666666',
      }).setOrigin(0.5);
      this.contentGroup.push(noRuns);
    } else {
      // Column headers
      const headerY = recentY + 22;
      const cols = [width * 0.1, width * 0.3, width * 0.48, width * 0.65, width * 0.85];
      const colHeaders = ['#', 'Result', 'Zone', 'Kills', 'TP'];
      for (let c = 0; c < colHeaders.length; c++) {
        const ht = this.add.text(cols[c], headerY, colHeaders[c], {
          fontSize: '11px',
          fontFamily: 'monospace',
          color: '#888888',
        });
        this.contentGroup.push(ht);
      }

      // Rows (show up to 8 to fit)
      const maxRows = Math.min(stats.recentRuns.length, 8);
      for (let i = 0; i < maxRows; i++) {
        const run = stats.recentRuns[i];
        const ry = headerY + 18 + i * 18;
        const rowStyle = {
          fontSize: '11px',
          fontFamily: 'monospace',
          color: run.victory ? '#88ff88' : '#dddddd',
        };

        const rowData = [
          `${i + 1}`,
          run.victory ? 'WIN' : 'LOSS',
          `Zone ${run.zone}`,
          `${run.kills}`,
          `+${run.tigerPoints}`,
        ];
        for (let c = 0; c < rowData.length; c++) {
          const rt = this.add.text(cols[c], ry, rowData[c], rowStyle);
          this.contentGroup.push(rt);
        }
      }
    }
  }
}
