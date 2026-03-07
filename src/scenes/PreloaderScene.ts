import Phaser from 'phaser';

export class PreloaderScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloaderScene' });
  }

  preload(): void {
    // Loading bar
    const { width, height } = this.scale;
    const barW = 300, barH = 20;
    const barX = (width - barW) / 2, barY = height / 2;

    const bg = this.add.rectangle(barX + barW / 2, barY, barW, barH, 0x333333);
    const fill = this.add.rectangle(barX + 2, barY, 0, barH - 4, 0xff8c00).setOrigin(0, 0.5);

    this.load.on('progress', (value: number) => {
      fill.width = (barW - 4) * value;
    });

    const label = this.add.text(width / 2, barY - 30, 'Loading...', {
      fontSize: '16px',
      fontFamily: 'monospace',
      color: '#ffffff',
    }).setOrigin(0.5);

    this.load.on('complete', () => {
      bg.destroy();
      fill.destroy();
      label.destroy();
    });

    // ─── Load Sprites ─────────────────────────────────
    const S = 'assets/sprites/';
    const T = 'assets/tilesets/';

    // Tiger
    this.load.image('tiger', S + 'tiger.png');
    this.load.spritesheet('tiger-walk', S + 'tiger-walk.png', { frameWidth: 64, frameHeight: 64 });
    this.load.image('tiger-attack', S + 'tiger-attack.png');
    this.load.image('tiger-pounce', S + 'tiger-pounce.png');

    // Enemies
    this.load.image('zookeeper', S + 'zookeeper.png');
    this.load.spritesheet('zookeeper-walk', S + 'zookeeper-walk.png', { frameWidth: 64, frameHeight: 64 });
    this.load.image('senior-zookeeper', S + 'senior-zookeeper.png');
    this.load.spritesheet('senior-zookeeper-walk', S + 'senior-zookeeper-walk.png', { frameWidth: 64, frameHeight: 64 });

    // Tiles
    this.load.image('floor-grass', T + 'floor-grass.png');
    this.load.image('floor-dirt', T + 'floor-dirt.png');
    this.load.image('wall-fence', T + 'wall-fence.png');
    this.load.image('wall-rock', T + 'wall-rock.png');
    this.load.image('obstacle-rock', T + 'obstacle-rock.png');
    this.load.image('obstacle-tree', T + 'obstacle-tree.png');
    this.load.image('obstacle-bush', T + 'obstacle-bush.png');
    this.load.image('water', T + 'water.png');
    this.load.image('door-open', T + 'door-open.png');
    this.load.image('door-closed', T + 'door-closed.png');

    // Effects / hitboxes
    this.load.image('hitbox-bite', S + 'hitbox-bite.png');
    this.load.image('hitbox-claw', S + 'hitbox-claw.png');
    this.load.image('hitbox-pounce', S + 'hitbox-pounce.png');
    this.load.image('hitbox-roar', S + 'hitbox-roar.png');
    this.load.image('projectile-net', S + 'projectile-net.png');

    // Pickups
    this.load.image('pickup-meat', S + 'pickup-meat.png');
    this.load.image('pickup-catnip', S + 'pickup-catnip.png');
    this.load.image('pickup-adrenaline', S + 'pickup-adrenaline.png');

    // UI
    this.load.image('ui-healthbar-bg', S + 'ui-healthbar-bg.png');
    this.load.image('ui-healthbar-fill', S + 'ui-healthbar-fill.png');
    this.load.image('ui-ability-frame', S + 'ui-ability-frame.png');
    this.load.image('ui-minimap-room', S + 'ui-minimap-room.png');
    this.load.image('ui-minimap-current', S + 'ui-minimap-current.png');
    this.load.image('ui-minimap-boss', S + 'ui-minimap-boss.png');
    this.load.image('ui-minimap-treasure', S + 'ui-minimap-treasure.png');
    this.load.image('ui-minimap-rest', S + 'ui-minimap-rest.png');
  }

  create(): void {
    // ─── Create Animations ──────────────────────────────

    // Tiger walk
    this.anims.create({
      key: 'tiger-walk-anim',
      frames: this.anims.generateFrameNumbers('tiger-walk', { start: 0, end: 3 }),
      frameRate: 8,
      repeat: -1,
    });

    // Tiger idle (single frame)
    this.anims.create({
      key: 'tiger-idle-anim',
      frames: [{ key: 'tiger', frame: 0 }],
      frameRate: 1,
      repeat: -1,
    });

    // Zookeeper walk
    this.anims.create({
      key: 'zookeeper-walk-anim',
      frames: this.anims.generateFrameNumbers('zookeeper-walk', { start: 0, end: 3 }),
      frameRate: 6,
      repeat: -1,
    });

    // Zookeeper idle
    this.anims.create({
      key: 'zookeeper-idle-anim',
      frames: [{ key: 'zookeeper', frame: 0 }],
      frameRate: 1,
      repeat: -1,
    });

    // Senior zookeeper walk
    this.anims.create({
      key: 'senior-zookeeper-walk-anim',
      frames: this.anims.generateFrameNumbers('senior-zookeeper-walk', { start: 0, end: 3 }),
      frameRate: 6,
      repeat: -1,
    });

    // Senior zookeeper idle
    this.anims.create({
      key: 'senior-zookeeper-idle-anim',
      frames: [{ key: 'senior-zookeeper', frame: 0 }],
      frameRate: 1,
      repeat: -1,
    });

    this.scene.start('MenuScene');
  }
}
