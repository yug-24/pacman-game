import Phaser from 'phaser';
import {
  Direction,
  GhostMode,
  GhostType,
  TILE_SIZE,
  MAZE_WIDTH,
  MAZE_HEIGHT,
  FRIGHTENED_SPEED,
  TilePosition,
  GHOST_COLORS,
  GHOST_START_POSITIONS,
} from '../utils/Constants';
import { Maze } from './Maze';
import { GhostAI } from './GhostAI';

const TUNNEL_ROW = 16;

export class Ghost {
  private scene: Phaser.Scene;
  private sprite: Phaser.GameObjects.Graphics;
  private ai: GhostAI;

  public x: number;
  public y: number;
  public type: GhostType;
  private currentDirection: Direction = Direction.LEFT;
  private mode: GhostMode = GhostMode.SCATTER;
  private speed: number;
  private color: number;
  private isFrightened: boolean = false;
  private isBlinking: boolean = false;
  private blinkState: boolean = false;
  private blinkTimer: number = 0;
  private startX: number;
  private startY: number;

  constructor(scene: Phaser.Scene, type: GhostType, _maze: Maze, ai: GhostAI) {
    this.scene = scene;
    this.type = type;
    this.ai = ai;
    this.color = GHOST_COLORS[type];
    this.speed = 75;

    const startPos = GHOST_START_POSITIONS[type];
    this.startX = startPos.col * TILE_SIZE + TILE_SIZE / 2;
    this.startY = startPos.row * TILE_SIZE + TILE_SIZE / 2;
    this.x = this.startX;
    this.y = this.startY;

    this.sprite = this.scene.add.graphics();
    this.sprite.setDepth(20);
    this.draw();
  }

  private draw(): void {
    this.sprite.clear();

    const r = TILE_SIZE / 2 - 1;
    const cx = this.x;
    const cy = this.y;

    let bodyColor: number;
    if (this.isFrightened) {
      bodyColor = this.isBlinking && this.blinkState ? 0xffffff : 0x2222cc;
    } else {
      bodyColor = this.color;
    }

    // Subtle glow
    this.sprite.fillStyle(bodyColor, 0.2);
    this.sprite.fillCircle(cx, cy, r + 4);

    // Body — top half circle
    this.sprite.fillStyle(bodyColor, 1);
    this.sprite.fillCircle(cx, cy - 2, r);

    // Body — lower rectangle
    this.sprite.fillRect(cx - r, cy - 2, r * 2, r);

    // Wavy bottom skirt
    const numWaves = 3;
    const waveW = (r * 2) / numWaves;
    for (let i = 0; i < numWaves; i++) {
      const wx = cx - r + i * waveW;
      const wy = cy + r - 2;
      this.sprite.fillTriangle(
        wx, wy,
        wx + waveW, wy,
        wx + waveW / 2, wy + 4
      );
    }

    // Eyes (only when not frightened)
    if (!this.isFrightened) {
      // Whites
      this.sprite.fillStyle(0xffffff, 1);
      this.sprite.fillCircle(cx - 3, cy - 3, 3);
      this.sprite.fillCircle(cx + 3, cy - 3, 3);

      // Pupils — track direction
      let eyeOffX = 0, eyeOffY = 0;
      switch (this.currentDirection) {
        case Direction.LEFT: eyeOffX = -1; break;
        case Direction.RIGHT: eyeOffX = 1; break;
        case Direction.UP: eyeOffY = -1; break;
        case Direction.DOWN: eyeOffY = 1; break;
      }
      this.sprite.fillStyle(0x0000ff, 1);
      this.sprite.fillCircle(cx - 3 + eyeOffX, cy - 3 + eyeOffY, 1.5);
      this.sprite.fillCircle(cx + 3 + eyeOffX, cy - 3 + eyeOffY, 1.5);

    } else {
      // Frightened face — zig-zag mouth + X eyes
      this.sprite.lineStyle(1.5, 0xffffff, 0.9);
      const mouthY = cy + 1;
      this.sprite.beginPath();
      this.sprite.moveTo(cx - 4, mouthY);
      this.sprite.lineTo(cx - 2, mouthY - 3);
      this.sprite.lineTo(cx, mouthY);
      this.sprite.lineTo(cx + 2, mouthY - 3);
      this.sprite.lineTo(cx + 4, mouthY);
      this.sprite.strokePath();

      // X eyes
      this.sprite.lineStyle(1.5, 0xffffff, 0.8);
      this.sprite.beginPath();
      this.sprite.moveTo(cx - 5, cy - 5); this.sprite.lineTo(cx - 3, cy - 3);
      this.sprite.moveTo(cx - 3, cy - 5); this.sprite.lineTo(cx - 5, cy - 3);
      this.sprite.moveTo(cx + 3, cy - 5); this.sprite.lineTo(cx + 5, cy - 3);
      this.sprite.moveTo(cx + 5, cy - 5); this.sprite.lineTo(cx + 3, cy - 3);
      this.sprite.strokePath();
    }
  }

  public update(
    delta: number,
    playerPos: TilePosition,
    playerDirection: Direction,
    blinkyPos?: TilePosition
  ): void {
    if (this.isBlinking) {
      this.blinkTimer += delta;
      if (this.blinkTimer >= 250) {
        this.blinkState = !this.blinkState;
        this.blinkTimer = 0;
      }
    }

    if (this.isAlignedToGrid()) {
      const ghostPos = this.getTilePosition();
      this.currentDirection = this.ai.getNextDirection(
        this.type,
        ghostPos,
        this.currentDirection,
        this.mode,
        playerPos,
        playerDirection,
        blinkyPos
      );
    }

    const currentSpeed = this.isFrightened ? FRIGHTENED_SPEED : this.speed;
    const movement = (currentSpeed * delta) / 1000;

    switch (this.currentDirection) {
      case Direction.UP: this.y -= movement; break;
      case Direction.DOWN: this.y += movement; break;
      case Direction.LEFT: this.x -= movement; break;
      case Direction.RIGHT: this.x += movement; break;
    }

    this.enforceBounds();
    this.draw();
  }

  private enforceBounds(): void {
    const currentRow = Math.floor(this.y / TILE_SIZE);
    const minX = TILE_SIZE / 2;
    const maxX = MAZE_WIDTH * TILE_SIZE - TILE_SIZE / 2;
    const minY = TILE_SIZE / 2;
    const maxY = MAZE_HEIGHT * TILE_SIZE - TILE_SIZE / 2;

    if (currentRow === TUNNEL_ROW) {
      if (this.x < -TILE_SIZE / 2) this.x = maxX;
      else if (this.x > maxX + TILE_SIZE / 2) this.x = minX;
    } else {
      this.x = Math.max(minX, Math.min(maxX, this.x));
    }
    this.y = Math.max(minY, Math.min(maxY, this.y));
  }

  private isAlignedToGrid(): boolean {
    const margin = 3;
    const alignedX = Math.abs(this.x % TILE_SIZE - TILE_SIZE / 2) < margin;
    const alignedY = Math.abs(this.y % TILE_SIZE - TILE_SIZE / 2) < margin;
    return alignedX && alignedY;
  }

  public getTilePosition(): TilePosition {
    return {
      row: Math.floor(this.y / TILE_SIZE),
      col: Math.floor(this.x / TILE_SIZE),
    };
  }

  public getPosition(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }

  public setMode(mode: GhostMode): void {
    this.mode = mode;
    if (mode === GhostMode.FRIGHTENED) {
      this.isFrightened = true;
      this.isBlinking = false;
      this.blinkState = false;
    } else {
      this.isFrightened = false;
      this.isBlinking = false;
    }
  }

  public getMode(): GhostMode {
    return this.mode;
  }

  public setBlinking(blinking: boolean): void {
    this.isBlinking = blinking;
    if (!blinking) this.blinkState = false;
  }

  public checkCollision(playerX: number, playerY: number): boolean {
    const dist = Math.sqrt(
      Math.pow(this.x - playerX, 2) + Math.pow(this.y - playerY, 2)
    );
    return dist < TILE_SIZE - 3;
  }

  public reset(): void {
    this.x = this.startX;
    this.y = this.startY;
    this.currentDirection = Direction.LEFT;
    this.mode = GhostMode.SCATTER;
    this.isFrightened = false;
    this.isBlinking = false;
    this.blinkState = false;
    this.blinkTimer = 0;
    this.draw();
  }

  public destroy(): void {
    this.sprite.destroy();
  }

  public setSpeed(speed: number): void {
    this.speed = speed;
  }
}
