import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { PreloaderScene } from './scenes/PreloaderScene';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';
import { HUDScene } from './scenes/HUDScene';
import { PauseScene } from './scenes/PauseScene';
import { GameOverScene } from './scenes/GameOverScene';
import { UpgradeSelectScene } from './scenes/UpgradeSelectScene';
import { ProgressionScene } from './scenes/ProgressionScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  parent: 'game-container',
  backgroundColor: '#1a1a2e',
  pixelArt: true,
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
      tileBias: 32,
    },
  },
  scene: [
    BootScene,
    PreloaderScene,
    MenuScene,
    GameScene,
    HUDScene,
    PauseScene,
    GameOverScene,
    UpgradeSelectScene,
    ProgressionScene,
  ],
};

new Phaser.Game(config);
