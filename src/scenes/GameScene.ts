import Phaser from 'phaser';
import { Player } from '../core/Player';
import { Ghost } from '../core/Ghost';
import { GhostAI } from '../core/GhostAI';
import { Maze } from '../core/Maze';

import {
  Direction,
  GhostMode,
  GhostType,
  TILE_SIZE,
  DOTS_BEFORE_FRUIT,
  POINTS,
  LEVEL_CONFIGS,
} from '../utils/Constants';

// Pac-Man canonical start position: row 23, col 14
const PACMAN_START_X = 14 * TILE_SIZE + TILE_SIZE / 2;
const PACMAN_START_Y = 23 * TILE_SIZE + TILE_SIZE / 2;

const DIFF_NAMES = ['', 'EASY', 'MEDIUM', 'HARD'];
const DIFF_COLORS = ['', '#44ff88', '#ffcc00', '#ff5555'];
const TOTAL_LEVELS = 3;
const LIVES_PER_LEVEL = 3;

export class GameScene extends Phaser.Scene {
  private player!: Player;
  private ghosts: Ghost[] = [];
  private maze!: Maze;
  private ghostAI!: GhostAI;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasdKeys!: { W: Phaser.Input.Keyboard.Key; A: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key; D: Phaser.Input.Keyboard.Key };

  private score: number = 0;
  private lives: number = LIVES_PER_LEVEL;
  private level: number = 1;

  private modeTimer: number = 0;
  private isChaseMode: boolean = false;
  private frightenedTimer: number = 0;
  private isFrightenedMode: boolean = false;

  // Per-level difficulty values (populated from LEVEL_CONFIGS)
  private frightenedDuration: number = 6000;
  private frightenedBlinkStart: number = 4000;
  private scatterDuration: number = 7000;
  private chaseDuration: number = 20000;

  private gameStarted: boolean = false;
  private isPaused: boolean = false;
  private isDead: boolean = false; // guard against double-death triggers
  private ghostEatenCount: number = 0;

  // Overlay graphics and objects
  private overlayGraphics!: Phaser.GameObjects.Graphics;
  private overlayObjects: Phaser.GameObjects.GameObject[] = [];

  // Mobile d-pad buttons
  private mobileButtons: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super({ key: 'GameScene' });
  }

  // ─── Scene Bootstrap ──────────────────────────────────────────────────────

  create(): void {
    this.overlayGraphics = this.add.graphics();
    this.overlayGraphics.setDepth(900);

    this.loadLevel(this.level, false);

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasdKeys = {
      W: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };

    this.showStartPrompt();
  }

  // ─── Level Loading ────────────────────────────────────────────────────────

  private getLevelConfig() {
    return LEVEL_CONFIGS[Math.min(this.level - 1, LEVEL_CONFIGS.length - 1)];
  }

  private loadLevel(levelNumber: number, autoStart: boolean = true): void {
    const key = `level${levelNumber}`;
    const levelData = this.cache.json.get(key);

    if (!levelData) {
      console.error(`Level data "${key}" not found!`);
      return;
    }

    // Tear down previous level objects
    if (this.maze) this.maze.destroy();
    this.maze = new Maze(this, levelData);
    this.ghostAI = new GhostAI(this.maze);

    if (this.player) this.player.destroy();
    this.player = new Player(this, PACMAN_START_X, PACMAN_START_Y, this.maze);

    this.ghosts.forEach(g => g.destroy());
    this.ghosts = [
      new Ghost(this, GhostType.BLINKY, this.maze, this.ghostAI),
      new Ghost(this, GhostType.PINKY, this.maze, this.ghostAI),
      new Ghost(this, GhostType.INKY, this.maze, this.ghostAI),
      new Ghost(this, GhostType.CLYDE, this.maze, this.ghostAI),
    ];

    // Reset mode timers
    this.modeTimer = 0;
    this.isChaseMode = false;
    this.isFrightenedMode = false;
    this.frightenedTimer = 0;
    this.ghostEatenCount = 0;
    this.isDead = false;

    const cfg = this.getLevelConfig();
    this.frightenedDuration = cfg.frightenedDuration;
    this.frightenedBlinkStart = cfg.frightenedBlinkStart;
    this.scatterDuration = cfg.scatterDuration;
    this.chaseDuration = cfg.chaseDuration;

    this.player.setSpeed(cfg.playerSpeed);
    this.ghosts.forEach(g => g.setSpeed(cfg.ghostSpeed));

    this.events.emit('levelChanged', this.level);
    this.events.emit('livesChanged', this.lives);

    this.gameStarted = autoStart;
    this.isPaused = false;

    this.createMobileControls();
  }

  // ─── Overlay helpers ──────────────────────────────────────────────────────

  private clearOverlay(): void {
    this.overlayObjects.forEach(o => o.destroy());
    this.overlayObjects = [];
    this.overlayGraphics.clear();
  }

  private drawPanel(cy: number, height: number = 130): void {
    const cw = this.cameras.main.width;
    this.overlayGraphics.clear();
    // Outer shadow / glow
    this.overlayGraphics.fillStyle(0x000033, 0.5);
    this.overlayGraphics.fillRoundedRect(cw / 2 - 205, cy - height / 2 + 4, 410, height, 20);
    // Main panel
    this.overlayGraphics.fillStyle(0x000814, 0.92);
    this.overlayGraphics.fillRoundedRect(cw / 2 - 202, cy - height / 2, 404, height, 18);
    // Border
    this.overlayGraphics.lineStyle(2, 0x3366ff, 1);
    this.overlayGraphics.strokeRoundedRect(cw / 2 - 202, cy - height / 2, 404, height, 18);
    // Inner highlight line
    this.overlayGraphics.lineStyle(1, 0x6699ff, 0.3);
    this.overlayGraphics.strokeRoundedRect(cw / 2 - 198, cy - height / 2 + 4, 396, height - 8, 14);
  }

  // ─── Start Prompt ─────────────────────────────────────────────────────────

  private showStartPrompt(): void {
    this.clearOverlay();
    this.gameStarted = false;
    this.isPaused = false;
    this.isDead = false;

    const cx = this.cameras.main.centerX;
    const cy = this.cameras.main.centerY;

    this.drawPanel(cy - 20, 188);

    const title = this.add.text(cx, cy - 72, '👾 PAC-MAN', {
      font: 'bold 34px monospace',
      color: '#ffee00',
      stroke: '#ff8800',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(1000);

    const lvlLabel = this.add.text(
      cx, cy - 30,
      `LEVEL ${this.level}  ·  ${DIFF_NAMES[this.level] ?? ''}`,
      {
        font: '16px monospace',
        color: DIFF_COLORS[this.level] ?? '#ffffff',
      }
    ).setOrigin(0.5).setDepth(1000);

    // Hearts row
    const hearts = '❤️'.repeat(this.lives);
    const livesRow = this.add.text(cx, cy + 4, hearts, {
      font: '18px monospace',
    }).setOrigin(0.5).setDepth(1000);

    const prompt = this.add.text(cx, cy + 42, '▶  SPACE / TAP to Start', {
      font: 'bold 16px monospace',
      color: '#ffffff',
    }).setOrigin(0.5).setDepth(1000);

    const controls = this.add.text(cx, cy + 72, '← ↑ → ↓  or  W A S D', {
      font: '12px monospace',
      color: '#7799cc',
    }).setOrigin(0.5).setDepth(1000);

    // Pulse the prompt
    this.tweens.add({
      targets: prompt,
      alpha: 0.15,
      duration: 550,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.overlayObjects.push(title, lvlLabel, livesRow, prompt, controls);

    const startGame = () => {
      this.clearOverlay();
      this.gameStarted = true;
    };

    this.input.keyboard!.once('keydown-SPACE', startGame);
    this.input.once('pointerdown', startGame);
  }

  // ─── Mobile Controls ──────────────────────────────────────────────────────

  private createMobileControls(): void {
    this.mobileButtons.forEach(b => b.destroy());
    this.mobileButtons = [];

    // Show on mobile or touch devices
    if (!this.sys.game.device.os.desktop) {
      const btnSize = 54;
      const gap = 6;
      const cx = this.cameras.main.width - btnSize - 14;
      const by = this.cameras.main.height - btnSize - 14;

      const mkBtn = (x: number, y: number, icon: string, dir: Direction) => {
        const btn = this.add.text(x, y, icon, {
          font: 'bold 26px monospace',
          color: '#ffffff',
          backgroundColor: '#111133',
          padding: { x: 11, y: 7 },
        });
        btn.setAlpha(0.88).setOrigin(0.5).setInteractive().setScrollFactor(0).setDepth(1100);
        btn.on('pointerdown', () => {
          this.player.setDirection(dir);
          if (!this.gameStarted) { this.clearOverlay(); this.gameStarted = true; }
        });
        btn.on('pointerover', () => btn.setBackgroundColor('#2233aa'));
        btn.on('pointerout', () => btn.setBackgroundColor('#111133'));
        this.mobileButtons.push(btn);
      };

      mkBtn(cx, by - btnSize - gap, '▲', Direction.UP);
      mkBtn(cx, by + btnSize + gap, '▼', Direction.DOWN);
      mkBtn(cx - btnSize - gap, by, '◄', Direction.LEFT);
      mkBtn(cx + btnSize + gap, by, '►', Direction.RIGHT);
    }
  }

  // ─── Update Loop ──────────────────────────────────────────────────────────

  update(_time: number, delta: number): void {
    if (!this.gameStarted || this.isPaused) return;

    this.handleInput();
    this.player.update(delta);

    // Dot / energizer collection
    const collision = this.maze.checkDotCollision(this.player.x, this.player.y);
    if (collision) {
      this.score += collision.points;
      this.events.emit('scoreChanged', this.score);
      if (collision.type === 'energizer') this.activateFrightenedMode();
      // Fruit placeholder
      if (this.maze.getCollectedDots() >= DOTS_BEFORE_FRUIT) { /* TODO: fruit */ }
      if (this.maze.getCollectedDots() >= this.maze.getTotalDots()) {
        this.levelComplete();
        return;
      }
    }

    // Ghost AI mode timers
    if (!this.isFrightenedMode) {
      this.modeTimer += delta;
      if (this.isChaseMode && this.modeTimer >= this.chaseDuration) {
        this.switchToScatterMode();
      } else if (!this.isChaseMode && this.modeTimer >= this.scatterDuration) {
        this.switchToChaseMode();
      }
    } else {
      this.frightenedTimer += delta;
      if (this.frightenedTimer >= this.frightenedBlinkStart) {
        this.ghosts.forEach(g => {
          if (g.getMode() === GhostMode.FRIGHTENED) g.setBlinking(true);
        });
      }
      if (this.frightenedTimer >= this.frightenedDuration) this.deactivateFrightenedMode();
    }

    // Ghost update + collision
    const playerPos = this.player.getTilePosition();
    const playerDir = this.player.getCurrentDirection();
    const blinkyPos = this.ghosts[0].getTilePosition();

    this.ghosts.forEach(ghost => {
      ghost.update(delta, playerPos, playerDir, blinkyPos);
      if (ghost.checkCollision(this.player.x, this.player.y)) {
        if (ghost.getMode() === GhostMode.FRIGHTENED) {
          this.eatGhost(ghost);
        } else if (ghost.getMode() !== GhostMode.EATEN) {
          this.playerDeath();
        }
      }
    });
  }

  // ─── Input ────────────────────────────────────────────────────────────────

  private handleInput(): void {
    const jd = Phaser.Input.Keyboard.JustDown;

    // Priority: newly-pressed key > held key. Arrow keys + WASD supported.
    if (jd(this.cursors.left) || jd(this.wasdKeys.A)) this.player.setDirection(Direction.LEFT);
    else if (jd(this.cursors.right) || jd(this.wasdKeys.D)) this.player.setDirection(Direction.RIGHT);
    else if (jd(this.cursors.up) || jd(this.wasdKeys.W)) this.player.setDirection(Direction.UP);
    else if (jd(this.cursors.down) || jd(this.wasdKeys.S)) this.player.setDirection(Direction.DOWN);
    else if (this.cursors.left.isDown || this.wasdKeys.A.isDown) this.player.setDirection(Direction.LEFT);
    else if (this.cursors.right.isDown || this.wasdKeys.D.isDown) this.player.setDirection(Direction.RIGHT);
    else if (this.cursors.up.isDown || this.wasdKeys.W.isDown) this.player.setDirection(Direction.UP);
    else if (this.cursors.down.isDown || this.wasdKeys.S.isDown) this.player.setDirection(Direction.DOWN);
  }

  // ─── Ghost Modes ──────────────────────────────────────────────────────────

  private activateFrightenedMode(): void {
    this.isFrightenedMode = true;
    this.frightenedTimer = 0;
    this.ghostEatenCount = 0;
    this.ghosts.forEach(g => {
      if (g.getMode() !== GhostMode.EATEN) g.setMode(GhostMode.FRIGHTENED);
    });
  }

  private deactivateFrightenedMode(): void {
    this.isFrightenedMode = false;
    this.frightenedTimer = 0;
    this.ghosts.forEach(g => {
      if (g.getMode() === GhostMode.FRIGHTENED) {
        g.setMode(this.isChaseMode ? GhostMode.CHASE : GhostMode.SCATTER);
        g.setBlinking(false);
      }
    });
  }

  private switchToChaseMode(): void {
    this.isChaseMode = true;
    this.modeTimer = 0;
    if (!this.isFrightenedMode) this.ghosts.forEach(g => g.setMode(GhostMode.CHASE));
  }

  private switchToScatterMode(): void {
    this.isChaseMode = false;
    this.modeTimer = 0;
    if (!this.isFrightenedMode) this.ghosts.forEach(g => g.setMode(GhostMode.SCATTER));
  }

  // ─── Scoring ──────────────────────────────────────────────────────────────

  private eatGhost(ghost: Ghost): void {
    this.ghostEatenCount++;
    const points = POINTS.GHOST * Math.pow(2, this.ghostEatenCount - 1);
    this.score += points;
    this.events.emit('scoreChanged', this.score);

    const popup = this.add.text(ghost.x, ghost.y, `+${points}`, {
      font: 'bold 13px monospace',
      color: '#00ffff',
    }).setOrigin(0.5).setDepth(850);
    this.tweens.add({
      targets: popup,
      y: ghost.y - 36,
      alpha: 0,
      duration: 800,
      onComplete: () => popup.destroy(),
    });

    ghost.reset();
    ghost.setMode(GhostMode.SCATTER);
  }

  // ─── Life / Death ─────────────────────────────────────────────────────────

  private playerDeath(): void {
    if (this.isPaused || this.isDead) return;
    this.isPaused = true;
    this.isDead = true;

    this.lives--;
    this.events.emit('livesChanged', this.lives);
    this.player.die();

    if (this.lives <= 0) {
      // No lives left → game over after death animation
      this.time.delayedCall(1500, () => this.gameOver());
      return;
    }

    // Flash red, then resume
    const flash = this.add.graphics().setDepth(950);
    flash.fillStyle(0xff0000, 0.28);
    flash.fillRect(0, 0, this.cameras.main.width, this.cameras.main.height);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 800,
      onComplete: () => flash.destroy(),
    });

    this.time.delayedCall(1800, () => {
      this.resetPositions();
      this.isPaused = false;
      this.isDead = false;
    });
  }

  private resetPositions(): void {
    this.player.reset(PACMAN_START_X, PACMAN_START_Y);
    this.ghosts.forEach(g => g.reset());
    this.modeTimer = 0;
    this.isChaseMode = false;
    this.isFrightenedMode = false;
    this.frightenedTimer = 0;
  }

  // ─── Level Complete ───────────────────────────────────────────────────────

  private levelComplete(): void {
    if (this.isPaused) return;
    this.isPaused = true;

    const isLastLevel = this.level >= TOTAL_LEVELS;
    const cx = this.cameras.main.centerX;
    const cy = this.cameras.main.centerY;

    if (isLastLevel) {
      // ── Victory screen ───────────────────────────────────────────────────
      this.drawPanel(cy - 20, 170);

      const win = this.add.text(cx, cy - 58, '🏆  YOU WIN!', {
        font: 'bold 32px monospace',
        color: '#ffee00',
        stroke: '#ff8800',
        strokeThickness: 2,
      }).setOrigin(0.5).setDepth(1000);

      const scoreLine = this.add.text(cx, cy - 12, `Final Score: ${this.score}`, {
        font: '18px monospace',
        color: '#aaffaa',
      }).setOrigin(0.5).setDepth(1000);

      const sub = this.add.text(cx, cy + 22, 'All 3 Levels Complete! 🎉', {
        font: '14px monospace',
        color: '#88ccff',
      }).setOrigin(0.5).setDepth(1000);

      const reTxt = this.add.text(cx, cy + 60, '▶  SPACE / TAP to Play Again', {
        font: 'bold 14px monospace',
        color: '#ffffff',
      }).setOrigin(0.5).setDepth(1000);

      this.tweens.add({ targets: reTxt, alpha: 0.15, duration: 550, yoyo: true, repeat: -1, ease: 'Sine' });

      this.overlayObjects.push(win, scoreLine, sub, reTxt);

      const restart = () => { this.clearOverlay(); this.restartGame(); };
      this.input.keyboard!.once('keydown-SPACE', restart);
      this.input.once('pointerdown', restart);

    } else {
      // ── Advance to next level ────────────────────────────────────────────
      this.level++;
      // Reset lives to 3 for the next level
      this.lives = LIVES_PER_LEVEL;
      this.events.emit('livesChanged', this.lives);

      const nextName = DIFF_NAMES[this.level] ?? '';
      const nextColor = DIFF_COLORS[this.level] ?? '#ffffff';

      this.drawPanel(cy - 20, 170);

      const clr = this.add.text(cx, cy - 58, '✅  LEVEL CLEAR!', {
        font: 'bold 26px monospace',
        color: '#ffee00',
      }).setOrigin(0.5).setDepth(1000);

      const nxt = this.add.text(cx, cy - 14, `Next: Level ${this.level}  ·  ${nextName}`, {
        font: '17px monospace',
        color: nextColor,
      }).setOrigin(0.5).setDepth(1000);

      // Show 3 fresh hearts
      const heartRow = this.add.text(cx, cy + 20, '❤️'.repeat(LIVES_PER_LEVEL), {
        font: '20px monospace',
      }).setOrigin(0.5).setDepth(1000);

      const countdown = this.add.text(cx, cy + 60, 'Starting in 3…', {
        font: '13px monospace',
        color: '#aaaaaa',
      }).setOrigin(0.5).setDepth(1000);

      this.overlayObjects.push(clr, nxt, heartRow, countdown);

      let count = 3;
      const tick = this.time.addEvent({
        delay: 1000,
        repeat: 2,
        callback: () => {
          count--;
          if (count > 0) {
            countdown.setText(`Starting in ${count}…`);
          } else {
            tick.destroy();
            this.clearOverlay();
            this.loadLevel(this.level, false);
            this.showStartPrompt();
          }
        },
      });
    }
  }

  // ─── Game Over ────────────────────────────────────────────────────────────

  private gameOver(): void {
    this.isPaused = true;
    const cx = this.cameras.main.centerX;
    const cy = this.cameras.main.centerY;

    this.drawPanel(cy - 20, 170);

    const goTxt = this.add.text(cx, cy - 58, 'GAME OVER', {
      font: 'bold 36px monospace',
      color: '#ff3333',
      stroke: '#880000',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(1000).setAlpha(0);

    const scoreTxt = this.add.text(cx, cy - 10, `Score: ${this.score}`, {
      font: '20px monospace',
      color: '#ffee00',
    }).setOrigin(0.5).setDepth(1000).setAlpha(0);

    const lvlTxt = this.add.text(cx, cy + 24, `Reached Level ${this.level}`, {
      font: '14px monospace',
      color: '#88aaff',
    }).setOrigin(0.5).setDepth(1000).setAlpha(0);

    const reTxt = this.add.text(cx, cy + 60, '▶  SPACE / TAP to Restart from Level 1', {
      font: '12px monospace',
      color: '#ffffff',
    }).setOrigin(0.5).setDepth(1000).setAlpha(0);

    this.overlayObjects.push(goTxt, scoreTxt, lvlTxt, reTxt);

    this.tweens.add({
      targets: [goTxt, scoreTxt, lvlTxt, reTxt],
      alpha: 1,
      duration: 700,
      ease: 'Power2',
      onComplete: () => {
        this.tweens.add({
          targets: reTxt,
          alpha: 0.15,
          duration: 550,
          yoyo: true,
          repeat: -1,
          ease: 'Sine',
        });
      },
    });

    const restart = () => { this.clearOverlay(); this.restartGame(); };
    this.input.keyboard!.once('keydown-SPACE', restart);
    this.input.once('pointerdown', restart);
  }

  // ─── Restart (back to Level 1, fresh state) ───────────────────────────────

  private restartGame(): void {
    this.score = 0;
    this.lives = LIVES_PER_LEVEL;
    this.level = 1;

    this.events.emit('scoreChanged', this.score);
    this.events.emit('livesChanged', this.lives);

    this.loadLevel(1, false);
    this.showStartPrompt();
  }
}
