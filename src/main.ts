import Phaser from 'phaser';
import { registerSW } from 'virtual:pwa-register';
import { BootScene } from './scenes/BootScene';
import { PreloaderScene } from './scenes/PreloaderScene';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';
import { HUDScene } from './scenes/HUDScene';
import { PauseScene } from './scenes/PauseScene';
import { GameOverScene } from './scenes/GameOverScene';
import { UpgradeSelectScene } from './scenes/UpgradeSelectScene';
import { ProgressionScene } from './scenes/ProgressionScene';

registerSW({ immediate: true });

function initOfflineIndicator(): void {
	const el = document.getElementById('offline-indicator');
	if (!el) return;

	const show = (text: string, cls: string) => {
		el.textContent = text;
		el.className = `visible ${cls}`;
		setTimeout(() => { el.className = cls; }, 2500);
	};

	if (!navigator.onLine) {
		show('⚡ Offline Mode', 'offline');
	}

	window.addEventListener('offline', () => show('⚡ Offline Mode', 'offline'));
	window.addEventListener('online', () => show('✓ Back Online', 'online'));
}

initOfflineIndicator();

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
