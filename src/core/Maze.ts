// src/core/Maze.ts
import Phaser from 'phaser';
import { TILE_SIZE } from '../utils/Constants';

export class Maze {
  private scene: Phaser.Scene;
  private tilemap: number[][];
  private originalLevelData: number[][];
  private dots: Phaser.GameObjects.Arc[] = [];
  private energizers: Phaser.GameObjects.Arc[] = [];
  private walls: Phaser.GameObjects.Graphics;
  private floor: Phaser.GameObjects.Graphics;

  private totalDots: number = 0;
  private collectedDots: number = 0;

  constructor(scene: Phaser.Scene, levelData: number[][]) {
    this.scene = scene;
    this.originalLevelData = levelData;
    this.tilemap = levelData.map((r) => r.slice());
    this.floor = this.scene.add.graphics();
    this.walls = this.scene.add.graphics();
    this.createMaze();
  }

  private createMaze(): void {
    this.floor.clear();
    this.walls.clear();

    const rows = this.tilemap.length;
    const cols = this.tilemap[0].length;

    // Dark floor background
    this.floor.setDepth(0);
    this.floor.fillStyle(0x000010, 1);
    this.floor.fillRect(0, 0, cols * TILE_SIZE, rows * TILE_SIZE);

    this.walls.setDepth(1);

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const tile = this.tilemap[row][col];
        const x = col * TILE_SIZE;
        const y = row * TILE_SIZE;

        switch (tile) {
          case 1:
            this.drawWall(x, y, row, col);
            break;
          case 2:
            this.createDot(row, col, x, y);
            break;
          case 3:
            this.createEnergizer(row, col, x, y);
            break;
        }
      }
    }
  }

  private drawWall(x: number, y: number, row: number, col: number): void {
    const rows = this.tilemap.length;
    const cols = this.tilemap[0].length;

    // Deep neon blue fill
    this.walls.fillStyle(0x0a0a4a, 1);
    this.walls.fillRect(x, y, TILE_SIZE, TILE_SIZE);

    // Draw bright border edges only where the neighbor is NOT a wall
    const edgeColor = 0x2255dd;
    const glowColor = 0x4488ff;
    const edgeW = 2;

    const up = row > 0 ? this.tilemap[row - 1][col] : 1;
    const down = row < rows - 1 ? this.tilemap[row + 1][col] : 1;
    const left = col > 0 ? this.tilemap[row][col - 1] : 1;
    const right = col < cols - 1 ? this.tilemap[row][col + 1] : 1;

    // Inner glow lines on exposed edges
    this.walls.lineStyle(edgeW, glowColor, 1);
    if (up !== 1) { this.walls.strokeRect(x + 1, y + 1, TILE_SIZE - 2, 1); }
    if (down !== 1) { this.walls.strokeRect(x + 1, y + TILE_SIZE - 2, TILE_SIZE - 2, 1); }
    if (left !== 1) { this.walls.strokeRect(x + 1, y + 1, 1, TILE_SIZE - 2); }
    if (right !== 1) { this.walls.strokeRect(x + TILE_SIZE - 2, y + 1, 1, TILE_SIZE - 2); }

    // Brighter outer edge bevel
    this.walls.lineStyle(1, edgeColor, 0.7);
    if (up !== 1) { this.walls.strokeRect(x, y, TILE_SIZE, 1); }
    if (down !== 1) { this.walls.strokeRect(x, y + TILE_SIZE - 1, TILE_SIZE, 1); }
    if (left !== 1) { this.walls.strokeRect(x, y, 1, TILE_SIZE); }
    if (right !== 1) { this.walls.strokeRect(x + TILE_SIZE - 1, y, 1, TILE_SIZE); }
  }

  private createDot(row: number, col: number, x: number, y: number): void {
    const dot = this.scene.add.circle(
      x + TILE_SIZE / 2,
      y + TILE_SIZE / 2,
      2,
      0xffcc99
    ) as Phaser.GameObjects.Arc;

    dot.setDepth(5);
    dot.setData('row', row);
    dot.setData('col', col);
    dot.setData('collected', false);

    this.dots.push(dot);
    this.totalDots++;
  }

  private createEnergizer(row: number, col: number, x: number, y: number): void {
    const energizer = this.scene.add.circle(
      x + TILE_SIZE / 2,
      y + TILE_SIZE / 2,
      6,
      0xffaa55
    ) as Phaser.GameObjects.Arc;

    energizer.setDepth(5);
    energizer.setData('row', row);
    energizer.setData('col', col);
    energizer.setData('collected', false);

    // Pulsing glow animation
    this.scene.tweens.add({
      targets: energizer,
      scaleX: 1.4,
      scaleY: 1.4,
      alpha: 0.5,
      duration: 400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.energizers.push(energizer);
    this.totalDots++;
  }

  public isWall(row: number, col: number): boolean {
    if (row < 0 || row >= this.tilemap.length || col < 0 || col >= this.tilemap[0].length) {
      return true; // Out of bounds = solid wall
    }
    return this.tilemap[row][col] === 1;
  }

  public getTile(row: number, col: number): number {
    if (row < 0 || row >= this.tilemap.length || col < 0 || col >= this.tilemap[0].length) {
      return 1;
    }
    return this.tilemap[row][col];
  }

  public checkDotCollision(x: number, y: number): { type: string; points: number } | null {
    const col = Math.floor(x / TILE_SIZE);
    const row = Math.floor(y / TILE_SIZE);

    if (!this.tilemap[row] || this.tilemap[row][col] === undefined) return null;

    if (this.tilemap[row][col] === 2) {
      const dot = this.dots.find(
        (d) => d.getData('row') === row && d.getData('col') === col
      );
      if (dot && !dot.getData('collected')) {
        dot.setData('collected', true);
        dot.destroy();
        this.tilemap[row][col] = 0;
        this.collectedDots++;
        return { type: 'dot', points: 10 };
      }
    }

    if (this.tilemap[row][col] === 3) {
      const energizer = this.energizers.find(
        (e) => e.getData('row') === row && e.getData('col') === col
      );
      if (energizer && !energizer.getData('collected')) {
        energizer.setData('collected', true);
        energizer.destroy();
        this.tilemap[row][col] = 0;
        this.collectedDots++;
        return { type: 'energizer', points: 50 };
      }
    }

    return null;
  }

  public getCollectedDots(): number {
    return this.collectedDots;
  }

  public getTotalDots(): number {
    return this.totalDots;
  }

  public reset(): void {
    this.dots.forEach((d) => d.destroy());
    this.energizers.forEach((e) => e.destroy());
    this.walls.destroy();
    this.floor.destroy();

    this.dots = [];
    this.energizers = [];
    this.collectedDots = 0;
    this.totalDots = 0;

    this.tilemap = this.originalLevelData.map((r) => r.slice());

    this.floor = this.scene.add.graphics();
    this.walls = this.scene.add.graphics();
    this.createMaze();
  }

  public destroy(): void {
    this.dots.forEach((d) => d.destroy());
    this.energizers.forEach((e) => e.destroy());
    this.walls.destroy();
    this.floor.destroy();
  }
}
