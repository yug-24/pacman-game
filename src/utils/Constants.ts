export const TILE_SIZE = 16;
export const MAZE_WIDTH = 28;
export const MAZE_HEIGHT = 31;
export const GAME_WIDTH = MAZE_WIDTH * TILE_SIZE;
export const GAME_HEIGHT = MAZE_HEIGHT * TILE_SIZE;

export const PLAYER_SPEED = 80;
export const GHOST_SPEED = 75;
export const FRIGHTENED_SPEED = 40;
export const TUNNEL_SPEED = 40;

export const SCATTER_DURATION = 7000;
export const CHASE_DURATION = 20000;

export const FRIGHTENED_DURATION = 6000;
export const FRIGHTENED_BLINK_START = 4000;

// Per-level difficulty configs: Easy (1), Medium (2), Hard (3)
export const LEVEL_CONFIGS = [
  // Level 1 - Easy
  {
    playerSpeed: 75,
    ghostSpeed: 60,
    frightenedDuration: 9000,
    frightenedBlinkStart: 7000,
    scatterDuration: 9000,
    chaseDuration: 15000,
  },
  // Level 2 - Medium
  {
    playerSpeed: 85,
    ghostSpeed: 80,
    frightenedDuration: 6000,
    frightenedBlinkStart: 4000,
    scatterDuration: 7000,
    chaseDuration: 20000,
  },
  // Level 3 - Hard
  {
    playerSpeed: 100,
    ghostSpeed: 100,
    frightenedDuration: 3000,
    frightenedBlinkStart: 1500,
    scatterDuration: 5000,
    chaseDuration: 25000,
  },
];

export const DOTS_BEFORE_FRUIT = 70;

export const POINTS = {
  DOT: 10,
  ENERGIZER: 50,
  GHOST: 200,
  FRUIT: 100,
};

export enum Direction {
  NONE = 0,
  UP = 1,
  DOWN = 2,
  LEFT = 3,
  RIGHT = 4,
}

export enum GhostMode {
  SCATTER = 'scatter',
  CHASE = 'chase',
  FRIGHTENED = 'frightened',
  EATEN = 'eaten',
}

export enum GhostType {
  BLINKY = 'blinky',
  PINKY = 'pinky',
  INKY = 'inky',
  CLYDE = 'clyde',
}

export interface Position {
  x: number;
  y: number;
}

export interface TilePosition {
  row: number;
  col: number;
}

export const GHOST_COLORS = {
  [GhostType.BLINKY]: 0xff0000,
  [GhostType.PINKY]: 0xffb8ff,
  [GhostType.INKY]: 0x00ffff,
  [GhostType.CLYDE]: 0xffb851,
};

export const GHOST_SCATTER_TARGETS = {
  [GhostType.BLINKY]: { row: 0, col: 25 },
  [GhostType.PINKY]: { row: 0, col: 2 },
  [GhostType.INKY]: { row: 30, col: 27 },
  [GhostType.CLYDE]: { row: 30, col: 0 },
};

export const GHOST_START_POSITIONS = {
  [GhostType.BLINKY]: { row: 11, col: 13 },
  [GhostType.PINKY]: { row: 14, col: 13 },
  [GhostType.INKY]: { row: 14, col: 11 },
  [GhostType.CLYDE]: { row: 14, col: 15 },
};

export const LEVEL_SPEED_MULTIPLIER = [
  1.0, 1.1, 1.2,
];
