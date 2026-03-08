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

    // ─── Enemies ────────────────────────────────────────

    // Zone 1: Zookeepers
    this.load.image('zookeeper', S + 'zookeeper.png');
    this.load.spritesheet('zookeeper-walk', S + 'zookeeper-walk.png', { frameWidth: 64, frameHeight: 64 });
    this.load.image('senior-zookeeper', S + 'senior-zookeeper.png');
    this.load.spritesheet('senior-zookeeper-walk', S + 'senior-zookeeper-walk.png', { frameWidth: 64, frameHeight: 64 });

    // Zone 2: Security Guards
    this.load.image('security-guard', S + 'security-guard.png');
    this.load.spritesheet('security-guard-walk', S + 'security-guard-walk.png', { frameWidth: 64, frameHeight: 64 });
    this.load.image('security-captain', S + 'security-captain.png');
    this.load.spritesheet('security-captain-walk', S + 'security-captain-walk.png', { frameWidth: 64, frameHeight: 64 });

    // Zone 3: Vets
    this.load.image('vet', S + 'vet.png');
    this.load.spritesheet('vet-walk', S + 'vet-walk.png', { frameWidth: 64, frameHeight: 64 });
    this.load.image('senior-vet', S + 'senior-vet.png');
    this.load.spritesheet('senior-vet-walk', S + 'senior-vet-walk.png', { frameWidth: 64, frameHeight: 64 });

    // Zone 4: Animal Control
    this.load.image('animal-control', S + 'animal-control.png');
    this.load.spritesheet('animal-control-walk', S + 'animal-control-walk.png', { frameWidth: 64, frameHeight: 64 });
    this.load.image('animal-control-elite', S + 'animal-control-elite.png');
    this.load.spritesheet('animal-control-elite-walk', S + 'animal-control-elite-walk.png', { frameWidth: 64, frameHeight: 64 });

    // Zone 5: SWAT
    this.load.image('swat', S + 'swat.png');
    this.load.spritesheet('swat-walk', S + 'swat-walk.png', { frameWidth: 64, frameHeight: 64 });
    this.load.image('swat-commander', S + 'swat-commander.png');
    this.load.spritesheet('swat-commander-walk', S + 'swat-commander-walk.png', { frameWidth: 64, frameHeight: 64 });

    // ─── Tiles ──────────────────────────────────────────

    // Zone 1 floors/walls
    this.load.image('floor-grass', T + 'floor-grass.png');
    this.load.image('floor-dirt', T + 'floor-dirt.png');
    this.load.image('wall-fence', T + 'wall-fence.png');
    this.load.image('wall-rock', T + 'wall-rock.png');

    // Zone 2 floors/walls
    this.load.image('floor-concrete', T + 'floor-concrete.png');
    this.load.image('wall-metal', T + 'wall-metal.png');

    // Zone 3 floors/walls
    this.load.image('floor-tile', T + 'floor-tile.png');
    this.load.image('wall-brick', T + 'wall-brick.png');

    // Zone 4 floors/walls
    this.load.image('floor-asphalt', T + 'floor-asphalt.png');
    this.load.image('wall-chainlink', T + 'wall-chainlink.png');

    // Zone 5 floors
    this.load.image('floor-parking', T + 'floor-parking.png');

    // Shared obstacles
    this.load.image('obstacle-rock', T + 'obstacle-rock.png');
    this.load.image('obstacle-tree', T + 'obstacle-tree.png');
    this.load.image('obstacle-bush', T + 'obstacle-bush.png');
    this.load.image('water', T + 'water.png');

    // Zone 3+ obstacles
    this.load.image('obstacle-desk', T + 'obstacle-desk.png');
    this.load.image('obstacle-crate', T + 'obstacle-crate.png');

    // Zone 4+ obstacles
    this.load.image('obstacle-barrel', T + 'obstacle-barrel.png');
    this.load.image('obstacle-dumpster', T + 'obstacle-dumpster.png');

    // Zone 5 obstacles
    this.load.image('obstacle-car', T + 'obstacle-car.png');
    this.load.image('obstacle-cone', T + 'obstacle-cone.png');
    this.load.image('obstacle-barbedwire', T + 'obstacle-barbedwire.png');

    // Doors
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

    // Audio
    this.load.audio('growl', 'assets/audio/growl.wav');

    // Screens
    this.load.image('intro-screen', 'assets/screens/intro_screen.png');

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

    // Helper to create walk + idle anims for an enemy type
    const createEnemyAnims = (key: string) => {
      this.anims.create({
        key: `${key}-walk-anim`,
        frames: this.anims.generateFrameNumbers(`${key}-walk`, { start: 0, end: 3 }),
        frameRate: 6,
        repeat: -1,
      });
      this.anims.create({
        key: `${key}-idle-anim`,
        frames: [{ key: key, frame: 0 }],
        frameRate: 1,
        repeat: -1,
      });
    };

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

    // All enemy types
    createEnemyAnims('zookeeper');
    createEnemyAnims('senior-zookeeper');
    createEnemyAnims('security-guard');
    createEnemyAnims('security-captain');
    createEnemyAnims('vet');
    createEnemyAnims('senior-vet');
    createEnemyAnims('animal-control');
    createEnemyAnims('animal-control-elite');
    createEnemyAnims('swat');
    createEnemyAnims('swat-commander');

    this.scene.start('MenuScene');
  }
}
