import Phaser from 'phaser';
import {
  Direction,
  TILE_SIZE,
  PLAYER_SPEED,
  MAZE_WIDTH,
  MAZE_HEIGHT,
  TilePosition,
} from '../utils/Constants';
import { Maze } from './Maze';

// The tunnel row (row 16 in the 31-row map) allows left-right wrapping
const TUNNEL_ROW = 16;

export class Player {
  private scene: Phaser.Scene;
  private sprite: Phaser.GameObjects.Graphics;
  private maze: Maze;

  public x: number;
  public y: number;
  private currentDirection: Direction = Direction.NONE;
  private nextDirection: Direction = Direction.NONE;
  private speed: number = PLAYER_SPEED;
  private isAlive: boolean = true;
  private animationAngle: number = 0;

  // Mouth animation vars
  private mouthTimer: number = 0;
  private mouthAngle: number = Math.PI / 6;

  constructor(scene: Phaser.Scene, x: number, y: number, maze: Maze) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.maze = maze;
    this.sprite = this.scene.add.graphics();
    this.sprite.setDepth(10);
    this.draw();
  }

  // ─── Drawing ─────────────────────────────────────────────────────────────

  private draw(): void {
    this.sprite.clear();
    if (!this.isAlive) return;

    const radius = TILE_SIZE / 2 - 1;
    const cx = this.x;
    const cy = this.y;

    // Outer glow ring
    this.sprite.fillStyle(0xffdd00, 0.22);
    this.sprite.fillCircle(cx, cy, radius + 4);

    // Body
    this.sprite.fillStyle(0xffee00, 1);
    if (this.mouthAngle > 0.05) {
      this.sprite.slice(
        cx, cy, radius,
        this.animationAngle + this.mouthAngle,
        this.animationAngle + Math.PI * 2 - this.mouthAngle,
        false
      );
      this.sprite.fillPath();
    } else {
      this.sprite.fillCircle(cx, cy, radius);
    }

    // Eye
    this.sprite.fillStyle(0x000000, 1);
    const eyeX = cx + Math.cos(this.animationAngle - Math.PI / 4) * (radius * 0.5);
    const eyeY = cy + Math.sin(this.animationAngle - Math.PI / 4) * (radius * 0.5);
    this.sprite.fillCircle(eyeX, eyeY, 1.5);
  }

  // ─── Public API ──────────────────────────────────────────────────────────

  public setDirection(direction: Direction): void {
    this.nextDirection = direction;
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

  public getCurrentDirection(): Direction {
    return this.currentDirection;
  }

  public setSpeed(speed: number): void {
    this.speed = speed;
  }

  // ─── Update ──────────────────────────────────────────────────────────────

  public update(delta: number): void {
    if (!this.isAlive) return;

    // Animate mouth (smooth sine wave)
    this.mouthTimer += delta;
    const t = (this.mouthTimer % 400) / 400;
    this.mouthAngle = Math.abs(Math.sin(t * Math.PI)) * (Math.PI / 5);

    // Snap perpendicular axis to prevent floating-point drift
    this.snapPerpendicularAxis();

    // At a grid intersection, try to honour the queued direction
    if (this.isAlignedToGrid()) {
      if (this.nextDirection !== Direction.NONE && this.canMove(this.nextDirection)) {
        this.currentDirection = this.nextDirection;
      }
      // Stop if the current direction hits a wall
      if (!this.canMove(this.currentDirection)) {
        this.currentDirection = Direction.NONE;
      }
    }

    const dist = (this.speed * delta) / 1000;
    this.move(dist);

    this.enforceBounds();
    this.draw();
  }

  /** Move in the current direction, snapping to wall on collision */
  private move(dist: number): void {
    switch (this.currentDirection) {
      case Direction.UP:
        this.animationAngle = Math.PI * 1.5;
        if (!this.willCollide(this.x, this.y - dist)) {
          this.y -= dist;
        } else {
          // Snap to nearest row centre and stop
          this.y = this.snapCoord(this.y);
          this.currentDirection = Direction.NONE;
        }
        break;

      case Direction.DOWN:
        this.animationAngle = Math.PI * 0.5;
        if (!this.willCollide(this.x, this.y + dist)) {
          this.y += dist;
        } else {
          this.y = this.snapCoord(this.y);
          this.currentDirection = Direction.NONE;
        }
        break;

      case Direction.LEFT:
        this.animationAngle = Math.PI;
        if (!this.willCollide(this.x - dist, this.y)) {
          this.x -= dist;
        } else {
          this.x = this.snapCoord(this.x);
          this.currentDirection = Direction.NONE;
        }
        break;

      case Direction.RIGHT:
        this.animationAngle = 0;
        if (!this.willCollide(this.x + dist, this.y)) {
          this.x += dist;
        } else {
          this.x = this.snapCoord(this.x);
          this.currentDirection = Direction.NONE;
        }
        break;

      // Direction.NONE — no movement
    }
  }

  /** Round a pixel coordinate to the nearest tile centre */
  private snapCoord(v: number): number {
    return Math.round((v - TILE_SIZE / 2) / TILE_SIZE) * TILE_SIZE + TILE_SIZE / 2;
  }

  /**
   * Snap the axis perpendicular to movement to the nearest tile centre.
   * Eliminates floating-point drift that causes isAlignedToGrid() to miss.
   */
  private snapPerpendicularAxis(): void {
    const MARGIN = 1.5;
    if (
      this.currentDirection === Direction.LEFT ||
      this.currentDirection === Direction.RIGHT
    ) {
      const cy = this.snapCoord(this.y);
      if (Math.abs(this.y - cy) < MARGIN) this.y = cy;
    } else if (
      this.currentDirection === Direction.UP ||
      this.currentDirection === Direction.DOWN
    ) {
      const cx = this.snapCoord(this.x);
      if (Math.abs(this.x - cx) < MARGIN) this.x = cx;
    }
  }

  /**
   * Returns true when the player centre is within 3 px of a tile centre
   * on both axes — i.e. the player is at an intersection.
   */
  private isAlignedToGrid(): boolean {
    const margin = 3;
    const ax = Math.abs(this.x % TILE_SIZE - TILE_SIZE / 2) < margin;
    const ay = Math.abs(this.y % TILE_SIZE - TILE_SIZE / 2) < margin;
    return ax && ay;
  }

  /**
   * Test from the snapped grid position whether the next tile in `direction`
   * is free. Using the snapped position avoids false negatives caused by drift.
   */
  private canMove(direction: Direction): boolean {
    if (direction === Direction.NONE) return false;

    const sx = this.snapCoord(this.x);
    const sy = this.snapCoord(this.y);

    let tx = sx;
    let ty = sy;
    switch (direction) {
      case Direction.UP: ty -= TILE_SIZE; break;
      case Direction.DOWN: ty += TILE_SIZE; break;
      case Direction.LEFT: tx -= TILE_SIZE; break;
      case Direction.RIGHT: tx += TILE_SIZE; break;
    }
    return !this.willCollide(tx, ty);
  }

  /**
   * Four-corner AABB collision check at position (x, y).
   * Returns true if any corner overlaps a wall or is outside the maze.
   */
  private willCollide(x: number, y: number): boolean {
    const r = 4; // inset radius
    const corners = [
      { dx: -r, dy: -r },
      { dx: r, dy: -r },
      { dx: -r, dy: r },
      { dx: r, dy: r },
    ];

    for (const { dx, dy } of corners) {
      const col = Math.floor((x + dx) / TILE_SIZE);
      const row = Math.floor((y + dy) / TILE_SIZE);

      // Out-of-bounds counts as solid wall (player cannot leave maze)
      if (row < 0 || row >= MAZE_HEIGHT || col < 0 || col >= MAZE_WIDTH) return true;
      if (this.maze.isWall(row, col)) return true;
    }
    return false;
  }

  /**
   * Hard-clamp the player inside maze bounds.
   * Only the designated tunnel row allows horizontal wrap-around.
   */
  private enforceBounds(): void {
    const minX = TILE_SIZE / 2;
    const maxX = MAZE_WIDTH * TILE_SIZE - TILE_SIZE / 2;
    const minY = TILE_SIZE / 2;
    const maxY = MAZE_HEIGHT * TILE_SIZE - TILE_SIZE / 2;

    const currentRow = Math.round((this.y - TILE_SIZE / 2) / TILE_SIZE);

    if (currentRow === TUNNEL_ROW) {
      // Tunnel wrap
      if (this.x < -TILE_SIZE / 2) this.x = maxX;
      else if (this.x > maxX + TILE_SIZE / 2) this.x = minX;
    } else {
      this.x = Math.max(minX, Math.min(maxX, this.x));
    }
    this.y = Math.max(minY, Math.min(maxY, this.y));
  }

  // ─── Life cycle ──────────────────────────────────────────────────────────

  public reset(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.currentDirection = Direction.NONE;
    this.nextDirection = Direction.NONE;
    this.isAlive = true;
    this.mouthTimer = 0;
    this.mouthAngle = Math.PI / 6;
    this.draw();
  }

  public die(): void {
    this.isAlive = false;
    this.playDeathAnimation();
  }

  private playDeathAnimation(): void {
    let frame = 0;
    const maxFrames = 14;
    const deathTimer = this.scene.time.addEvent({
      delay: 80,
      callback: () => {
        this.sprite.clear();
        if (frame < maxFrames) {
          const progress = frame / maxFrames;
          const alpha = 1 - progress * 0.5;
          this.sprite.fillStyle(0xffff00, alpha);
          const radius = TILE_SIZE / 2 - 1;
          const startAngle = progress * Math.PI;
          const endAngle = Math.PI * 2 - startAngle;
          if (endAngle > startAngle + 0.1) {
            this.sprite.slice(this.x, this.y, radius, startAngle, endAngle, false);
            this.sprite.fillPath();
          }
          frame++;
        } else {
          deathTimer.destroy();
        }
      },
      repeat: maxFrames,
    });
  }

  public destroy(): void {
    this.sprite.destroy();
  }
}
