/**
 * Zone configuration — maps zone number to all zone-specific settings.
 * GameScene uses this to determine enemies, templates, textures, boss stats, etc.
 */

import { Enemy } from '../entities/Enemy';
import { Zookeeper, SeniorZookeeper } from '../entities/enemies/Zookeeper';
import { SecurityGuard, SecurityCaptain } from '../entities/enemies/SecurityGuard';
import { Vet, SeniorVet } from '../entities/enemies/Vet';
import { AnimalControl, AnimalControlElite } from '../entities/enemies/AnimalControl';
import { SWAT, SWATCommander } from '../entities/enemies/SWAT';
import {
  ZONE1_TEMPLATES,
  ZONE2_TEMPLATES,
  ZONE3_TEMPLATES,
  ZONE4_TEMPLATES,
  ZONE5_TEMPLATES,
} from './roomTemplates';

export type EnemyConstructor = new (scene: Phaser.Scene, x: number, y: number) => Enemy;

export interface EnemySpawn {
  constructor: EnemyConstructor;
  /** Weight for random selection (higher = more likely) */
  weight: number;
}

export interface BossConfig {
  constructor: EnemyConstructor;
  hp: number;
  speed: number;
  damage: number;
  name: string;
}

export interface ZoneConfig {
  name: string;
  floorTexture: string;
  floorAlt: string;       // alternating floor tile
  wallTexture: string;
  templates: number[][][];
  /** Regular enemy types with spawn weights */
  enemies: EnemySpawn[];
  /** Boss for end of zone */
  boss: BossConfig;
  /** Min enemies per combat room */
  enemyCountMin: number;
  /** Max enemies per combat room */
  enemyCountMax: number;
}

export const ZONE_CONFIGS: Record<number, ZoneConfig> = {
  1: {
    name: 'Tiger Enclosure',
    floorTexture: 'floor-grass',
    floorAlt: 'floor-dirt',
    wallTexture: 'wall-fence',
    templates: ZONE1_TEMPLATES,
    enemies: [
      { constructor: Zookeeper, weight: 7 },
      { constructor: SeniorZookeeper, weight: 3 },
    ],
    boss: {
      constructor: SeniorZookeeper,
      hp: 300,
      speed: 60,
      damage: 25,
      name: 'Head Zookeeper',
    },
    enemyCountMin: 3,
    enemyCountMax: 5,
  },
  2: {
    name: 'Zoo Pathways',
    floorTexture: 'floor-concrete',
    floorAlt: 'floor-concrete',
    wallTexture: 'wall-metal',
    templates: ZONE2_TEMPLATES,
    enemies: [
      { constructor: SecurityGuard, weight: 7 },
      { constructor: SecurityCaptain, weight: 3 },
    ],
    boss: {
      constructor: SecurityCaptain,
      hp: 400,
      speed: 70,
      damage: 30,
      name: 'Security Chief',
    },
    enemyCountMin: 3,
    enemyCountMax: 6,
  },
  3: {
    name: 'Admin Building',
    floorTexture: 'floor-tile',
    floorAlt: 'floor-tile',
    wallTexture: 'wall-brick',
    templates: ZONE3_TEMPLATES,
    enemies: [
      { constructor: Vet, weight: 6 },
      { constructor: SeniorVet, weight: 4 },
    ],
    boss: {
      constructor: SeniorVet,
      hp: 450,
      speed: 60,
      damage: 28,
      name: 'Chief Veterinarian',
    },
    enemyCountMin: 4,
    enemyCountMax: 6,
  },
  4: {
    name: 'Loading Docks',
    floorTexture: 'floor-asphalt',
    floorAlt: 'floor-asphalt',
    wallTexture: 'wall-chainlink',
    templates: ZONE4_TEMPLATES,
    enemies: [
      { constructor: AnimalControl, weight: 6 },
      { constructor: AnimalControlElite, weight: 4 },
    ],
    boss: {
      constructor: AnimalControlElite,
      hp: 550,
      speed: 65,
      damage: 32,
      name: 'Animal Control Commander',
    },
    enemyCountMin: 4,
    enemyCountMax: 7,
  },
  5: {
    name: 'Perimeter & Parking',
    floorTexture: 'floor-parking',
    floorAlt: 'floor-parking',
    wallTexture: 'wall-chainlink',
    templates: ZONE5_TEMPLATES,
    enemies: [
      { constructor: SWAT, weight: 6 },
      { constructor: SWATCommander, weight: 4 },
    ],
    boss: {
      constructor: SWATCommander,
      hp: 700,
      speed: 75,
      damage: 35,
      name: 'SWAT Team Leader',
    },
    enemyCountMin: 5,
    enemyCountMax: 8,
  },
};

/** Total number of zones */
export const TOTAL_ZONES = 5;

/** Pick a random enemy constructor from a zone's enemy list using weighted selection */
export function pickEnemy(zone: number, rand: () => number): EnemyConstructor {
  const config = ZONE_CONFIGS[zone];
  const totalWeight = config.enemies.reduce((sum, e) => sum + e.weight, 0);
  let roll = rand() * totalWeight;
  for (const entry of config.enemies) {
    roll -= entry.weight;
    if (roll <= 0) return entry.constructor;
  }
  return config.enemies[0].constructor;
}
