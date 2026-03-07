import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { Zookeeper, SeniorZookeeper } from '../entities/enemies/Zookeeper';
import { Pickup, shouldDropPickup, rollPickupType, getPickupConfig, PickupType } from '../entities/Pickup';
import { RoomGenerator, FloorLayout, RoomNode, Direction } from '../systems/RoomGenerator';
import { ZONE1_TEMPLATES, TILE, tileToTexture, isSolid } from '../data/roomTemplates';
import { RNG } from '../utils/rng';
import { UpgradeSystem, UpgradeDefinition } from '../systems/UpgradeSystem';
import { AudioManager } from '../systems/AudioManager';

const TILE_SIZE = 32;
const ROOM_WIDTH = 25; // tiles
const ROOM_HEIGHT = 19; // tiles
const ROOM_PIXEL_W = ROOM_WIDTH * TILE_SIZE;
const ROOM_PIXEL_H = ROOM_HEIGHT * TILE_SIZE;

interface DoorSprite {
  sprite: Phaser.Physics.Arcade.Sprite;
  direction: Direction;
  targetRoomId: number;
}

export class GameScene extends Phaser.Scene {
  player: Player;
  walls: Phaser.Physics.Arcade.StaticGroup;
  enemies: Phaser.Physics.Arcade.Group;
  enemyList: Enemy[] = [];
  killCount: number = 0;
  startTime: number = 0;

  // Procedural generation
  private floor: FloorLayout;
  private currentRoomId: number;
  private rng: RNG;

  // Doors
  private doors: DoorSprite[] = [];
  private doorsLocked: boolean = false;

  // Room objects layer for cleanup
  private roomLayer: Phaser.GameObjects.Group;

  // Upgrade system
  private upgradeSystem: UpgradeSystem;
  private roomsClearedSinceUpgrade: number = 0;
  private readonly ROOMS_PER_UPGRADE = 1; // offer upgrade after every cleared combat room

  // Pickups
  private pickups: Phaser.Physics.Arcade.Group;
  private pickupList: Pickup[] = [];

  // Active buffs { type, expiresAt }
  activeBuffs: Map<PickupType, number> = new Map();

  // Audio
  audio: AudioManager;

  constructor() {
    super({ key: 'GameScene' });
  }

  shutdown(): void {
    this.audio?.destroy();
  }

  create(): void {
    this.killCount = 0;
    this.enemyList = [];
    this.doors = [];
    this.startTime = this.time.now;
    this.rng = new RNG();
    this.roomsClearedSinceUpgrade = 0;
    this.upgradeSystem = new UpgradeSystem();
    this.pickupList = [];
    this.activeBuffs = new Map();

    // Audio
    this.audio = new AudioManager(this);
    this.audio.playGameMusic();

    // Generate floor layout
    const generator = new RoomGenerator();
    this.floor = generator.generateFloor(6, ZONE1_TEMPLATES.length);
    this.currentRoomId = this.floor.startRoomId;

    // Set world bounds
    this.physics.world.setBounds(0, 0, ROOM_PIXEL_W, ROOM_PIXEL_H);

    // Groups
    this.walls = this.physics.add.staticGroup();
    this.enemies = this.physics.add.group();
    this.pickups = this.physics.add.group();
    this.roomLayer = this.add.group();

    // Build the starting room
    this.buildRoom(this.currentRoomId);

    // Create player at center
    this.player = new Player(this, ROOM_PIXEL_W / 2, ROOM_PIXEL_H / 2);
    this.player.setEnemyGroup(this.enemies);

    // Collisions
    this.physics.add.collider(this.player, this.walls);
    this.physics.add.collider(this.enemies, this.walls);
    this.physics.add.collider(this.enemies, this.enemies);

    // Enemy attack handler
    this.events.on('enemy-attack', (data: { enemy: Enemy; damage: number }) => {
      const dist = Phaser.Math.Distance.Between(
        data.enemy.x, data.enemy.y,
        this.player.x, this.player.y,
      );
      if (dist <= data.enemy.attackRange + 10) {
        this.player.takeDamage(data.damage);
      }
    });

    // Enemy killed
    this.events.on('enemy-killed', (enemy: Enemy) => {
      this.killCount++;
      const idx = this.enemyList.indexOf(enemy);
      if (idx >= 0) this.enemyList.splice(idx, 1);

      // Lifesteal on kill
      this.player.onEnemyKilled();

      // Audio
      this.audio.playEnemyDeath();

      // Drop pickup
      const isSenior = enemy.maxHp > 80; // Senior enemies have higher HP
      if (shouldDropPickup(isSenior)) {
        this.spawnPickup(enemy.x, enemy.y, rollPickupType());
      }

      if (this.enemyList.length === 0 && this.doorsLocked) {
        this.unlockDoors();
        this.audio.playRoomCleared();
        this.events.emit('room-cleared');
      }
    });

    this.events.on('room-cleared', () => {
      const room = this.floor.rooms.get(this.currentRoomId)!;
      room.cleared = true;

      const text = this.add.text(ROOM_PIXEL_W / 2, ROOM_PIXEL_H / 2 - 60, 'ROOM CLEARED!', {
        fontSize: '32px',
        fontFamily: 'monospace',
        color: '#00ff00',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 4,
      }).setOrigin(0.5).setDepth(100);

      this.tweens.add({
        targets: text,
        y: text.y - 40,
        alpha: 0,
        duration: 2000,
        onComplete: () => text.destroy(),
      });

      // Check if boss was killed
      if (room.type === 'boss') {
        this.audio.stopMusic();
        this.time.delayedCall(1500, () => {
          this.scene.stop('HUDScene');
          this.scene.start('GameOverScene', {
            victory: true,
            kills: this.killCount,
            zone: 1,
            time: this.time.now - this.startTime,
            upgrades: this.upgradeSystem.getAppliedUpgrades().map(u => u.name),
          });
        });
        return;
      }

      // Offer upgrade after clearing combat rooms (boss already handled above with return)
      if (room.type === 'combat') {
        this.roomsClearedSinceUpgrade++;
        if (this.roomsClearedSinceUpgrade >= this.ROOMS_PER_UPGRADE) {
          this.roomsClearedSinceUpgrade = 0;
          this.time.delayedCall(800, () => this.showUpgradeSelection());
        }
      }
    });

    // Camera
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.setBounds(0, 0, ROOM_PIXEL_W, ROOM_PIXEL_H);

    // Player death
    this.events.on('player-died', () => {
      this.audio.playPlayerDeath();
      this.audio.stopMusic();
      this.scene.stop('HUDScene');
      this.scene.start('GameOverScene', {
        victory: false,
        kills: this.killCount,
        zone: 1,
        time: this.time.now - this.startTime,
        upgrades: this.upgradeSystem.getAppliedUpgrades().map(u => u.name),
      });
    });

    // Listen for upgrade selections
    this.events.on('upgrade-selected', (upgrade: UpgradeDefinition) => {
      this.audio.playUpgrade();
      this.applyUpgrade(upgrade);
    });

    // Pause
    this.input.keyboard!.on('keydown-ESC', () => {
      this.scene.pause();
      this.scene.launch('PauseScene');
    });

    // Mute toggle
    this.input.keyboard!.on('keydown-M', () => {
      this.audio.toggleMute();
    });

    // Launch HUD
    this.scene.launch('HUDScene', {
      hp: this.player.stats.hp,
      maxHp: this.player.stats.maxHp,
    });

    // Emit floor data for minimap
    this.events.emit('floor-generated', this.floor, this.currentRoomId);
  }

  update(time: number, delta: number): void {
    this.player.update(time, delta);

    for (const enemy of this.enemyList) {
      enemy.update(time, delta);
    }

    // Check door overlaps
    this.checkDoorOverlaps();

    // Check pickup overlaps
    this.checkPickupOverlaps();

    // Update active buffs
    this.updateBuffs(time);
  }

  // ─── Room Building ────────────────────────────────────

  private buildRoom(roomId: number): void {
    const room = this.floor.rooms.get(roomId)!;
    room.explored = true;

    // Clear previous room objects
    this.clearRoom();

    // Get template
    const template = ZONE1_TEMPLATES[room.templateIndex % ZONE1_TEMPLATES.length];

    // Build walls around the perimeter
    for (let row = 0; row < ROOM_HEIGHT; row++) {
      for (let col = 0; col < ROOM_WIDTH; col++) {
        const x = col * TILE_SIZE + TILE_SIZE / 2;
        const y = row * TILE_SIZE + TILE_SIZE / 2;

        const isEdge =
          row === 0 || row === ROOM_HEIGHT - 1 ||
          col === 0 || col === ROOM_WIDTH - 1;

        if (isEdge) {
          // Check if this edge should have a door
          const doorDir = this.getDoorDirection(row, col);
          if (doorDir && room.connections.has(doorDir)) {
            // Door position — add floor and a door object
            const floor = this.add.image(x, y, 'floor-grass').setDepth(0);
            this.roomLayer.add(floor);
            this.addDoor(x, y, doorDir, room.connections.get(doorDir)!, room.cleared);
          } else {
            const wall = this.walls.create(x, y, 'wall-fence') as Phaser.Physics.Arcade.Sprite;
            wall.setDepth(1);
            wall.refreshBody();
          }
        } else {
          // Interior — use template
          const templateRow = row - 1; // offset by 1 for the wall border
          const templateCol = col - 1;
          const code = template[templateRow]?.[templateCol] ?? TILE.FLOOR;

          // Always place floor underneath
          const floorTexture = (row + col) % 7 !== 0 ? 'floor-grass' : 'floor-dirt';
          const floor = this.add.image(x, y, floorTexture).setDepth(0);
          this.roomLayer.add(floor);

          if (isSolid(code)) {
            const texture = tileToTexture(code);
            const obstacle = this.walls.create(x, y, texture) as Phaser.Physics.Arcade.Sprite;
            obstacle.setDepth(1);
            obstacle.refreshBody();
          }
        }
      }
    }

    // Spawn enemies for this room
    if (!room.cleared && room.enemyCount > 0) {
      this.spawnEnemiesForRoom(room, template);
      this.lockDoors();

      // Boss room gets boss music
      if (room.type === 'boss') {
        this.audio.playBossMusic();
      }
    }

    // Special room content
    if (room.type === 'rest' && !room.cleared) {
      this.addRestContent();
    }
    if (room.type === 'treasure' && !room.cleared) {
      this.addTreasureContent(room);
    }

    // Emit event for minimap
    this.events.emit('room-changed', roomId, this.floor);
  }

  private clearRoom(): void {
    // Destroy all room layer objects
    this.roomLayer.clear(true, true);

    // Destroy walls
    this.walls.clear(true, true);

    // Destroy enemies
    for (const enemy of this.enemyList) {
      if (enemy.active) enemy.destroy();
    }
    this.enemyList = [];
    this.enemies.clear(true, true);

    // Destroy pickups
    for (const pickup of this.pickupList) {
      if (pickup.active) pickup.cleanup();
    }
    this.pickupList = [];
    this.pickups.clear(true, true);

    // Destroy doors
    for (const door of this.doors) {
      if (door.sprite.active) door.sprite.destroy();
    }
    this.doors = [];
    this.doorsLocked = false;
  }

  private getDoorDirection(row: number, col: number): Direction | null {
    const midCol = Math.floor(ROOM_WIDTH / 2);
    const midRow = Math.floor(ROOM_HEIGHT / 2);

    if (row === 0 && col === midCol) return 'north';
    if (row === ROOM_HEIGHT - 1 && col === midCol) return 'south';
    if (col === 0 && row === midRow) return 'west';
    if (col === ROOM_WIDTH - 1 && row === midRow) return 'east';

    // Also allow adjacent tiles for wider doors
    if (row === 0 && (col === midCol - 1 || col === midCol + 1)) return 'north';
    if (row === ROOM_HEIGHT - 1 && (col === midCol - 1 || col === midCol + 1)) return 'south';
    if (col === 0 && (row === midRow - 1 || row === midRow + 1)) return 'west';
    if (col === ROOM_WIDTH - 1 && (row === midRow - 1 || row === midRow + 1)) return 'east';

    return null;
  }

  private addDoor(x: number, y: number, direction: Direction, targetRoomId: number, unlocked: boolean): void {
    const texture = unlocked ? 'door-open' : 'door-closed';
    const door = this.physics.add.sprite(x, y, texture);
    door.setDepth(2);
    door.setImmovable(true);
    (door.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);

    if (!unlocked) {
      // Closed door acts as wall
      this.walls.add(door);
    }

    this.doors.push({ sprite: door, direction, targetRoomId });
    this.roomLayer.add(door);
  }

  private lockDoors(): void {
    this.doorsLocked = true;
    for (const door of this.doors) {
      door.sprite.setTexture('door-closed');
      if (!this.walls.contains(door.sprite)) {
        this.walls.add(door.sprite);
        (door.sprite.body as Phaser.Physics.Arcade.StaticBody).updateFromGameObject?.();
      }
    }
  }

  private unlockDoors(): void {
    this.doorsLocked = false;
    this.audio.playDoorUnlock();
    for (const door of this.doors) {
      door.sprite.setTexture('door-open');
      this.walls.remove(door.sprite, false, false);
      // Re-enable as dynamic body for overlap detection
      if (door.sprite.body) {
        (door.sprite.body as Phaser.Physics.Arcade.Body).setImmovable(false);
      }
    }
  }

  private checkDoorOverlaps(): void {
    if (this.doorsLocked) return;

    for (const door of this.doors) {
      if (!door.sprite.active) continue;

      const dist = Phaser.Math.Distance.Between(
        this.player.x, this.player.y,
        door.sprite.x, door.sprite.y,
      );

      if (dist < TILE_SIZE * 1.2) {
        this.transitionToRoom(door.targetRoomId, door.direction);
        return;
      }
    }
  }

  private transitionToRoom(targetRoomId: number, fromDirection: Direction): void {
    // Determine player spawn position in new room (opposite side of the door)
    let spawnX = ROOM_PIXEL_W / 2;
    let spawnY = ROOM_PIXEL_H / 2;

    switch (fromDirection) {
      case 'north':
        spawnX = ROOM_PIXEL_W / 2;
        spawnY = ROOM_PIXEL_H - TILE_SIZE * 3;
        break;
      case 'south':
        spawnX = ROOM_PIXEL_W / 2;
        spawnY = TILE_SIZE * 3;
        break;
      case 'east':
        spawnX = TILE_SIZE * 3;
        spawnY = ROOM_PIXEL_H / 2;
        break;
      case 'west':
        spawnX = ROOM_PIXEL_W - TILE_SIZE * 3;
        spawnY = ROOM_PIXEL_H / 2;
        break;
    }

    // Brief fade transition
    this.cameras.main.fade(150, 0, 0, 0, false, (_cam: Phaser.Cameras.Scene2D.Camera, progress: number) => {
      if (progress >= 1) {
        this.currentRoomId = targetRoomId;
        this.buildRoom(targetRoomId);

        this.player.setPosition(spawnX, spawnY);
        this.player.setVelocity(0, 0);

        // Re-establish colliders after clearing room
        this.physics.add.collider(this.player, this.walls);
        this.physics.add.collider(this.enemies, this.walls);
        this.physics.add.collider(this.enemies, this.enemies);

        this.cameras.main.fadeIn(150);
      }
    });
  }

  // ─── Upgrade System ────────────────────────────────────

  private showUpgradeSelection(): void {
    const choices = this.upgradeSystem.getChoices(3);
    this.scene.pause();
    this.scene.launch('UpgradeSelectScene', { choices });
  }

  private applyUpgrade(upgrade: UpgradeDefinition): void {
    const prevCooldownMultiplier = this.player.stats.cooldownMultiplier;
    this.upgradeSystem.applyUpgrade(upgrade, this.player.stats);

    // Sync ability cooldowns if the multiplier changed
    if (this.player.stats.cooldownMultiplier !== prevCooldownMultiplier) {
      this.player.syncAbilityCooldowns(prevCooldownMultiplier);
    }

    // Update HUD with new stats
    this.scene.get('HUDScene').events.emit('stats-updated', this.player.stats);
    this.events.emit('player-healed', this.player.stats.hp, this.player.stats.maxHp);

    // Brief feedback text
    const text = this.add.text(ROOM_PIXEL_W / 2, ROOM_PIXEL_H / 2 - 30, `${upgrade.name}!`, {
      fontSize: '22px',
      fontFamily: 'monospace',
      color: upgrade.rarity === 'rare' ? '#ffd700' :
             upgrade.rarity === 'uncommon' ? '#00ff55' : '#cccccc',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(100);

    this.tweens.add({
      targets: text,
      y: text.y - 40,
      alpha: 0,
      duration: 2000,
      onComplete: () => text.destroy(),
    });
  }

  // ─── Enemy Spawning ───────────────────────────────────

  private spawnEnemiesForRoom(room: RoomNode, template: number[][]): void {
    // Find spawn points from template
    const spawnPoints: { x: number; y: number }[] = [];
    for (let row = 0; row < template.length; row++) {
      for (let col = 0; col < template[row].length; col++) {
        if (template[row][col] === TILE.SPAWN) {
          spawnPoints.push({
            x: (col + 1) * TILE_SIZE + TILE_SIZE / 2,
            y: (row + 1) * TILE_SIZE + TILE_SIZE / 2,
          });
        }
      }
    }

    // If not enough spawn points, generate random valid positions
    while (spawnPoints.length < room.enemyCount) {
      const col = this.rng.int(3, ROOM_WIDTH - 4);
      const row = this.rng.int(3, ROOM_HEIGHT - 4);
      // Avoid center where player spawns
      const centerCol = Math.floor(ROOM_WIDTH / 2);
      const centerRow = Math.floor(ROOM_HEIGHT / 2);
      if (Math.abs(col - centerCol) <= 2 && Math.abs(row - centerRow) <= 2) continue;

      spawnPoints.push({
        x: col * TILE_SIZE + TILE_SIZE / 2,
        y: row * TILE_SIZE + TILE_SIZE / 2,
      });
    }

    // Spawn enemies at points
    const count = Math.min(room.enemyCount, spawnPoints.length);
    for (let i = 0; i < count; i++) {
      const { x, y } = spawnPoints[i];

      let enemy: Enemy;
      if (room.type === 'boss') {
        // Boss room — spawn a tough enemy (Head Zookeeper placeholder)
        enemy = new SeniorZookeeper(this, x, y);
        enemy.maxHp = 300;
        enemy.hp = 300;
        enemy.speed = 60;
        enemy.damage = 25;
      } else {
        // Regular room — mix of enemy types
        enemy = this.rng.chance(0.3)
          ? new SeniorZookeeper(this, x, y)
          : new Zookeeper(this, x, y);
      }

      enemy.setPlayer(this.player);
      this.enemies.add(enemy as unknown as Phaser.GameObjects.GameObject);
      this.enemyList.push(enemy);
    }
  }

  // ─── Special Rooms ────────────────────────────────────

  private addRestContent(): void {
    const x = ROOM_PIXEL_W / 2;
    const y = ROOM_PIXEL_H / 2;

    // Healing fountain visual
    const fountain = this.add.circle(x, y, 20, 0x00ff88, 0.5).setDepth(3);
    this.roomLayer.add(fountain);

    const label = this.add.text(x, y - 30, 'Rest (Press E to heal)', {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#00ff88',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(3);
    this.roomLayer.add(label);

    // Pulsing animation
    this.tweens.add({
      targets: fountain,
      alpha: 0.8,
      scaleX: 1.2,
      scaleY: 1.2,
      duration: 1000,
      yoyo: true,
      repeat: -1,
    });

    // E key to heal
    const eKey = this.input.keyboard!.addKey('E');
    let healed = false;
    eKey.on('down', () => {
      if (healed) return;
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, x, y);
      if (dist < 60) {
        healed = true;
        const healAmount = Math.floor(this.player.stats.maxHp * 0.5);
        this.player.heal(healAmount);

        label.setText('Healed!');
        fountain.setFillStyle(0x888888, 0.3);

        const room = this.floor.rooms.get(this.currentRoomId)!;
        room.cleared = true;
      }
    });
  }

  private addTreasureContent(room: RoomNode): void {
    const x = ROOM_PIXEL_W / 2;
    const y = ROOM_PIXEL_H / 2;

    const chest = this.add.rectangle(x, y, 32, 24, 0xffd700).setDepth(3);
    this.roomLayer.add(chest);

    const label = this.add.text(x, y - 24, 'Treasure! (Press E)', {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#ffd700',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(3);
    this.roomLayer.add(label);

    const eKey = this.input.keyboard!.addKey('E');
    let opened = false;
    eKey.on('down', () => {
      if (opened) return;
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, x, y);
      if (dist < 60) {
        opened = true;
        room.cleared = true;

        // Heal 50% and offer an upgrade
        this.player.heal(Math.floor(this.player.stats.maxHp * 0.5));
        label.setText('Healed + Upgrade!');
        label.setColor('#00ff00');
        chest.setFillStyle(0x888888);

        this.time.delayedCall(500, () => this.showUpgradeSelection());
      }
    });
  }

  // ─── Pickups ─────────────────────────────────────────

  private spawnPickup(x: number, y: number, type: PickupType): void {
    // Slight random offset so pickups don't stack perfectly
    const ox = (Math.random() - 0.5) * 20;
    const oy = (Math.random() - 0.5) * 20;

    const pickup = new Pickup(this, x + ox, y + oy, type);
    this.pickups.add(pickup as unknown as Phaser.GameObjects.GameObject);
    this.pickupList.push(pickup);
  }

  private checkPickupOverlaps(): void {
    for (let i = this.pickupList.length - 1; i >= 0; i--) {
      const pickup = this.pickupList[i];
      if (!pickup.active) {
        this.pickupList.splice(i, 1);
        continue;
      }

      const dist = Phaser.Math.Distance.Between(
        this.player.x, this.player.y,
        pickup.x, pickup.y,
      );

      if (dist < 28) {
        this.collectPickup(pickup);
        this.pickupList.splice(i, 1);
      }
    }
  }

  private collectPickup(pickup: Pickup): void {
    this.audio.playPickup();

    const config = getPickupConfig(pickup.pickupType);

    switch (pickup.pickupType) {
      case 'meat':
        // Instant heal 15-25% max HP
        {
          const healAmount = Math.floor(this.player.stats.maxHp * (0.15 + Math.random() * 0.1));
          this.player.heal(healAmount);

          const text = this.add.text(pickup.x, pickup.y - 10, `+${healAmount} HP`, {
            fontSize: '14px', fontFamily: 'monospace', color: '#ff8888',
            fontStyle: 'bold', stroke: '#000000', strokeThickness: 2,
          }).setOrigin(0.5).setDepth(100);
          this.tweens.add({
            targets: text, y: text.y - 30, alpha: 0, duration: 800,
            onComplete: () => text.destroy(),
          });
        }
        break;

      case 'catnip':
        // Speed + damage buff for duration
        {
          this.activeBuffs.set('catnip', this.time.now + config.duration);
          this.player.stats.speed = Math.round(this.player.stats.speed * 1.3);
          this.player.stats.damage = Math.round(this.player.stats.damage * 1.25);
          this.events.emit('buff-applied', 'catnip', config.duration);

          const text = this.add.text(pickup.x, pickup.y - 10, 'CATNIP!', {
            fontSize: '14px', fontFamily: 'monospace', color: '#88ff88',
            fontStyle: 'bold', stroke: '#000000', strokeThickness: 2,
          }).setOrigin(0.5).setDepth(100);
          this.tweens.add({
            targets: text, y: text.y - 30, alpha: 0, duration: 1000,
            onComplete: () => text.destroy(),
          });
        }
        break;

      case 'adrenaline':
        // Reset all cooldowns + reduce cooldowns for duration
        {
          this.activeBuffs.set('adrenaline', this.time.now + config.duration);
          this.player.abilities.resetAllCooldowns();
          // Temporarily boost cooldown multiplier
          this.player.stats.cooldownMultiplier *= 0.5;
          this.events.emit('buff-applied', 'adrenaline', config.duration);

          const text = this.add.text(pickup.x, pickup.y - 10, 'ADRENALINE!', {
            fontSize: '14px', fontFamily: 'monospace', color: '#8888ff',
            fontStyle: 'bold', stroke: '#000000', strokeThickness: 2,
          }).setOrigin(0.5).setDepth(100);
          this.tweens.add({
            targets: text, y: text.y - 30, alpha: 0, duration: 1000,
            onComplete: () => text.destroy(),
          });
        }
        break;
    }

    pickup.cleanup();
  }

  private updateBuffs(time: number): void {
    // Check for expired buffs
    for (const [type, expiresAt] of this.activeBuffs) {
      if (time >= expiresAt) {
        this.expireBuff(type);
        this.activeBuffs.delete(type);
      }
    }
  }

  private expireBuff(type: PickupType): void {
    switch (type) {
      case 'catnip':
        // Reverse the speed + damage buff
        this.player.stats.speed = Math.round(this.player.stats.speed / 1.3);
        this.player.stats.damage = Math.round(this.player.stats.damage / 1.25);
        break;
      case 'adrenaline':
        // Reverse the cooldown buff
        this.player.stats.cooldownMultiplier /= 0.5;
        break;
    }
    this.events.emit('buff-expired', type);
  }
}
