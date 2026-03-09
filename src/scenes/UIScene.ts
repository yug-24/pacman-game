import Phaser from 'phaser';

const DIFF_NAMES = ['', 'EASY', 'MEDIUM', 'HARD'];
const DIFF_COLORS = ['', '#44ff88', '#ffcc00', '#ff5555'];

export class UIScene extends Phaser.Scene {
  private scoreText!: Phaser.GameObjects.Text;
  private highScoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private levelBadge!: Phaser.GameObjects.Text;
  private hudBg!: Phaser.GameObjects.Graphics;

  private score: number = 0;
  private lives: number = 3;
  private highScore: number = 0;

  constructor() {
    super({ key: 'UIScene' });
  }

  create(): void {
    this.loadHighScore();

    const W = this.cameras.main.width;
    const H = this.cameras.main.height;

    // ── HUD background strip ──────────────────────────────────────────────
    this.hudBg = this.add.graphics();
    this.hudBg.setDepth(990);
    this.hudBg.fillStyle(0x000000, 0.90);
    this.hudBg.fillRect(0, 0, W, 28);
    this.hudBg.lineStyle(1, 0x2255cc, 1);
    this.hudBg.strokeRect(0, 0, W, 28);
    // Subtle inner glow
    this.hudBg.lineStyle(1, 0x4477ff, 0.25);
    this.hudBg.strokeRect(2, 2, W - 4, 24);

    // ── Score (left) ──────────────────────────────────────────────────────
    this.scoreText = this.add.text(10, 6, 'SCORE  0', {
      font: '13px monospace',
      color: '#ffffff',
    });
    this.scoreText.setScrollFactor(0).setDepth(1000);

    // ── High Score (centre) ───────────────────────────────────────────────
    this.highScoreText = this.add.text(W / 2, 6, `BEST  ${this.highScore}`, {
      font: '13px monospace',
      color: '#ffee44',
    });
    this.highScoreText.setOrigin(0.5, 0).setScrollFactor(0).setDepth(1000);

    // ── Lives / Hearts (right) ────────────────────────────────────────────
    // Using filled ♥ and empty ♡ so it works without emoji rendering issues
    this.livesText = this.add.text(W - 10, 6, this.buildLivesString(), {
      font: '14px monospace',
      color: '#ff4466',
    });
    this.livesText.setOrigin(1, 0).setScrollFactor(0).setDepth(1000);

    // ── Level badge (bottom centre) ───────────────────────────────────────
    this.levelBadge = this.add.text(W / 2, H - 5, 'LV 1  ·  EASY', {
      font: 'bold 12px monospace',
      color: '#44ff88',
      backgroundColor: '#000d1a',
      padding: { x: 9, y: 3 },
    });
    this.levelBadge.setOrigin(0.5, 1).setScrollFactor(0).setDepth(1000);

    // ── Listen to GameScene events ─────────────────────────────────────────
    const gs = this.scene.get('GameScene');
    gs.events.on('scoreChanged', this.updateScore, this);
    gs.events.on('livesChanged', this.updateLives, this);
    gs.events.on('levelChanged', this.updateLevel, this);
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  /** Returns e.g. "♥♥♡" for lives=2, maxLives=3 */
  private buildLivesString(lives = this.lives, max = 3): string {
    const filled = Math.max(0, Math.min(lives, max));
    const empty = Math.max(0, max - filled);
    return '♥'.repeat(filled) + '♡'.repeat(empty);
  }

  private updateScore(score: number): void {
    this.score = score;
    this.scoreText.setText(`SCORE  ${this.score}`);

    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.highScoreText.setText(`BEST  ${this.highScore}`);
      this.saveHighScore();

      // Pulse gold on new high score
      this.tweens.add({
        targets: this.highScoreText,
        scaleX: 1.18,
        scaleY: 1.18,
        duration: 100,
        yoyo: true,
        repeat: 3,
        ease: 'Sine',
      });
    }
  }

  private updateLives(lives: number): void {
    this.lives = lives;
    this.livesText.setText(this.buildLivesString(lives));

    // Flash red when a life is lost
    if (lives < this.lives) {
      this.tweens.add({
        targets: this.livesText,
        alpha: 0.1,
        duration: 80,
        yoyo: true,
        repeat: 4,
      });
    }
  }

  private updateLevel(level: number): void {
    const name = DIFF_NAMES[level] ?? '';
    const color = DIFF_COLORS[level] ?? '#ffffff';
    this.levelBadge.setText(`LV ${level}  ·  ${name}`);
    this.levelBadge.setColor(color);
  }

  // ── Persistence ───────────────────────────────────────────────────────────

  private loadHighScore(): void {
    const saved = localStorage.getItem('pacman_highscore');
    if (saved) this.highScore = parseInt(saved, 10) || 0;
  }

  private saveHighScore(): void {
    localStorage.setItem('pacman_highscore', this.highScore.toString());
  }
}
