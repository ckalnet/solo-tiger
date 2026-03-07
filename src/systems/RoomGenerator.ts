import { RNG } from '../utils/rng';

export type Direction = 'north' | 'south' | 'east' | 'west';
export type RoomType = 'combat' | 'boss' | 'treasure' | 'rest' | 'start';

export interface RoomNode {
  id: number;
  gridX: number;
  gridY: number;
  type: RoomType;
  connections: Map<Direction, number>; // direction -> connected room id
  cleared: boolean;
  explored: boolean;
  templateIndex: number; // which room template to use
  enemyCount: number;    // number of enemies to spawn
}

export interface FloorLayout {
  rooms: Map<number, RoomNode>;
  startRoomId: number;
  bossRoomId: number;
  gridWidth: number;
  gridHeight: number;
}

const OPPOSITE: Record<Direction, Direction> = {
  north: 'south',
  south: 'north',
  east: 'west',
  west: 'east',
};

const DIR_OFFSETS: Record<Direction, { dx: number; dy: number }> = {
  north: { dx: 0, dy: -1 },
  south: { dx: 0, dy: 1 },
  east:  { dx: 1, dy: 0 },
  west:  { dx: -1, dy: 0 },
};

export class RoomGenerator {
  private rng: RNG;

  constructor(seed?: number) {
    this.rng = new RNG(seed);
  }

  /**
   * Generate a floor layout for a zone.
   * @param roomCount target number of rooms (excluding boss)
   * @param templateCount number of available room templates for this zone
   */
  generateFloor(roomCount: number = 6, templateCount: number = 6): FloorLayout {
    const gridWidth = 7;
    const gridHeight = 5;
    const grid: (number | null)[][] = Array.from({ length: gridHeight }, () =>
      Array(gridWidth).fill(null) as (number | null)[],
    );

    const rooms = new Map<number, RoomNode>();
    let nextId = 0;

    // Place start room at left edge
    const startY = this.rng.int(1, gridHeight - 2);
    const startX = 0;
    const startRoom = this.createRoom(nextId++, startX, startY, 'start', templateCount);
    startRoom.explored = true;
    startRoom.cleared = true;
    grid[startY][startX] = startRoom.id;
    rooms.set(startRoom.id, startRoom);

    // Random walk to create main path toward right side
    let currentX = startX;
    let currentY = startY;
    const mainPath: number[] = [startRoom.id];

    while (currentX < gridWidth - 1 && mainPath.length < roomCount) {
      // Bias toward moving right, but allow up/down
      const directions: Direction[] = [];

      if (currentX < gridWidth - 2) directions.push('east', 'east'); // double weight
      if (currentY > 1) directions.push('north');
      if (currentY < gridHeight - 2) directions.push('south');

      // Only move east sometimes to avoid straight line
      if (mainPath.length >= roomCount - 2) {
        // Force toward right edge for last rooms
        directions.push('east', 'east', 'east');
      }

      const dir = this.rng.pick(directions);
      const { dx, dy } = DIR_OFFSETS[dir];
      const nx = currentX + dx;
      const ny = currentY + dy;

      if (nx < 0 || nx >= gridWidth || ny < 0 || ny >= gridHeight) continue;
      if (grid[ny][nx] !== null) {
        // Already a room here — just connect them
        const existingId = grid[ny][nx]!;
        const currentRoom = rooms.get(mainPath[mainPath.length - 1])!;
        if (!currentRoom.connections.has(dir)) {
          currentRoom.connections.set(dir, existingId);
          rooms.get(existingId)!.connections.set(OPPOSITE[dir], currentRoom.id);
        }
        currentX = nx;
        currentY = ny;
        continue;
      }

      // Create new room
      const room = this.createRoom(nextId++, nx, ny, 'combat', templateCount);
      grid[ny][nx] = room.id;
      rooms.set(room.id, room);

      // Connect to previous room
      const prevRoom = rooms.get(mainPath[mainPath.length - 1])!;
      prevRoom.connections.set(dir, room.id);
      room.connections.set(OPPOSITE[dir], prevRoom.id);

      mainPath.push(room.id);
      currentX = nx;
      currentY = ny;
    }

    // Place boss room at the end of the path
    const bossDir: Direction = 'east';
    let bossX = currentX + 1;
    const bossY = currentY;

    if (bossX >= gridWidth) {
      bossX = gridWidth - 1;
      // Find an empty adjacent slot instead
      if (grid[bossY][bossX] !== null) {
        // Use the rightmost room as the pre-boss room
        bossX = currentX;
      }
    }

    let bossRoom: RoomNode;
    if (grid[bossY][bossX] === null) {
      bossRoom = this.createRoom(nextId++, bossX, bossY, 'boss', templateCount);
      grid[bossY][bossX] = bossRoom.id;
      rooms.set(bossRoom.id, bossRoom);

      const lastMainRoom = rooms.get(mainPath[mainPath.length - 1])!;
      lastMainRoom.connections.set(bossDir, bossRoom.id);
      bossRoom.connections.set(OPPOSITE[bossDir], lastMainRoom.id);
    } else {
      // Convert the existing room to boss
      bossRoom = rooms.get(grid[bossY][bossX]!)!;
      bossRoom.type = 'boss';
    }

    // Add branch rooms (treasure, rest)
    const branchTypes: RoomType[] = ['treasure', 'rest'];
    let branchTypeIdx = 0;

    for (const room of rooms.values()) {
      if (branchTypeIdx >= branchTypes.length) break;
      if (room.type !== 'combat') continue;

      // Try to branch off this room
      const dirs: Direction[] = ['north', 'south', 'east', 'west'];
      this.rng.shuffle(dirs);

      for (const dir of dirs) {
        if (room.connections.has(dir)) continue;
        const { dx, dy } = DIR_OFFSETS[dir];
        const bx = room.gridX + dx;
        const by = room.gridY + dy;

        if (bx < 0 || bx >= gridWidth || by < 0 || by >= gridHeight) continue;
        if (grid[by][bx] !== null) continue;

        const branchRoom = this.createRoom(nextId++, bx, by, branchTypes[branchTypeIdx], templateCount);
        branchRoom.enemyCount = 0;
        grid[by][bx] = branchRoom.id;
        rooms.set(branchRoom.id, branchRoom);

        room.connections.set(dir, branchRoom.id);
        branchRoom.connections.set(OPPOSITE[dir], room.id);

        branchTypeIdx++;
        break;
      }
    }

    return {
      rooms,
      startRoomId: startRoom.id,
      bossRoomId: bossRoom.id,
      gridWidth,
      gridHeight,
    };
  }

  private createRoom(id: number, gridX: number, gridY: number, type: RoomType, templateCount: number): RoomNode {
    return {
      id,
      gridX,
      gridY,
      type,
      connections: new Map(),
      cleared: false,
      explored: false,
      templateIndex: this.rng.int(0, templateCount - 1),
      enemyCount: type === 'combat' ? this.rng.int(3, 5) :
                  type === 'boss' ? 1 :
                  0,
    };
  }
}
