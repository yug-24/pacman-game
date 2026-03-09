import Phaser from 'phaser';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' });
  }

  preload(): void {
    const W = this.cameras.main.width;
    const H = this.cameras.main.height;

    // Dark background
    this.add.rectangle(W / 2, H / 2, W, H, 0x000010);

    // Title
    this.add.text(W / 2, H / 2 - 70, '🟡 PAC-MAN', {
      font: 'bold 32px monospace',
      color: '#ffff00',
    }).setOrigin(0.5);

    // Loading bar container
    const barW = 300, barH = 20;
    const barX = W / 2 - barW / 2;
    const barY = H / 2 - barH / 2;

    const bg = this.add.graphics();
    bg.fillStyle(0x111133, 1);
    bg.fillRoundedRect(barX - 2, barY - 2, barW + 4, barH + 4, 6);
    bg.lineStyle(1, 0x2244aa, 1);
    bg.strokeRoundedRect(barX - 2, barY - 2, barW + 4, barH + 4, 6);

    const bar = this.add.graphics();

    const pctText = this.add.text(W / 2, barY + barH + 14, 'Loading…', {
      font: '14px monospace',
      color: '#aaaaaa',
    }).setOrigin(0.5);

    this.load.on('progress', (v: number) => {
      bar.clear();
      bar.fillStyle(0x2255ff, 1);
      bar.fillRoundedRect(barX, barY, barW * v, barH, 4);
      pctText.setText(`Loading… ${Math.floor(v * 100)}%`);
    });

    this.load.on('complete', () => {
      pctText.setText('Ready!');
    });

    // Load all 3 level JSONs here so GameScene can access them via cache
    this.load.json('level1', '/levels/level1.json');
    this.load.json('level2', '/levels/level2.json');
    this.load.json('level3', '/levels/level3.json');
  }

  create(): void {
    this.scene.start('GameScene');
    this.scene.launch('UIScene');
  }
}
