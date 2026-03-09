// src/core/GhostAI.ts
import {
  Direction,
  GhostMode,
  GhostType,
  TilePosition,
  GHOST_SCATTER_TARGETS,
} from '../utils/Constants';
import { Maze } from './Maze';

export class GhostAI {
  private maze: Maze;

  constructor(maze: Maze) {
    this.maze = maze;
  }

  public getNextDirection(
    ghostType: GhostType,
    ghostPos: TilePosition,
    currentDirection: Direction,
    mode: GhostMode,
    playerPos: TilePosition,
    playerDirection: Direction,
    blinkyPos?: TilePosition
  ): Direction {
    if (mode === GhostMode.FRIGHTENED) {
      return this.getRandomDirection(ghostPos, currentDirection);
    }

    let targetTile: TilePosition;

    if (mode === GhostMode.SCATTER) {
      targetTile = GHOST_SCATTER_TARGETS[ghostType];
    } else {
      targetTile = this.getChaseTarget(ghostType, playerPos, playerDirection, blinkyPos);
    }

    return this.getDirectionToTarget(ghostPos, targetTile, currentDirection);
  }

  private getChaseTarget(
    ghostType: GhostType,
    playerPos: TilePosition,
    playerDirection: Direction,
    blinkyPos?: TilePosition
  ): TilePosition {
    switch (ghostType) {
      case GhostType.BLINKY:
        return playerPos;

      case GhostType.PINKY:
        return this.getPinkyTarget(playerPos, playerDirection);

      case GhostType.INKY:
        return this.getInkyTarget(playerPos, playerDirection, blinkyPos);

      case GhostType.CLYDE:
        return this.getClydeTarget(playerPos, playerPos);

      default:
        return playerPos;
    }
  }

  private getPinkyTarget(playerPos: TilePosition, playerDir: Direction): TilePosition {
    let { row, col } = playerPos;

    switch (playerDir) {
      case Direction.UP:
        row -= 4; col -= 4; break;
      case Direction.DOWN:
        row += 4; break;
      case Direction.LEFT:
        col -= 4; break;
      case Direction.RIGHT:
        col += 4; break;
    }

    return { row, col };
  }

  private getInkyTarget(
    playerPos: TilePosition,
    playerDir: Direction,
    blinkyPos?: TilePosition
  ): TilePosition {
    if (!blinkyPos) return playerPos;

    let row = playerPos.row;
    let col = playerPos.col;

    switch (playerDir) {
      case Direction.UP: row -= 2; col -= 2; break;
      case Direction.DOWN: row += 2; break;
      case Direction.LEFT: col -= 2; break;
      case Direction.RIGHT: col += 2; break;
    }

    const vectorRow = row - blinkyPos.row;
    const vectorCol = col - blinkyPos.col;

    return {
      row: blinkyPos.row + vectorRow * 2,
      col: blinkyPos.col + vectorCol * 2,
    };
  }

  private getClydeTarget(playerPos: TilePosition, ghostPos: TilePosition): TilePosition {
    const dist = this.getDistance(ghostPos, playerPos);
    return dist > 8 ? playerPos : GHOST_SCATTER_TARGETS[GhostType.CLYDE];
  }

  private getDirectionToTarget(
    ghostPos: TilePosition,
    targetTile: TilePosition,
    currentDirection: Direction
  ): Direction {
    const possibleDirections = this.getPossibleDirections(ghostPos, currentDirection);

    if (possibleDirections.length === 0) {
      return currentDirection;
    }

    let bestDirection = possibleDirections[0];
    let shortestDistance = Infinity;

    for (const direction of possibleDirections) {
      const nextPos = this.getNextTilePosition(ghostPos, direction);
      const distance = this.getDistance(nextPos, targetTile);

      if (distance < shortestDistance) {
        shortestDistance = distance;
        bestDirection = direction;
      }
    }

    return bestDirection;
  }

  private getPossibleDirections(ghostPos: TilePosition, currentDirection: Direction): Direction[] {
    const directions: Direction[] = [];
    const oppositeDirection = this.getOppositeDirection(currentDirection);

    const directionsToCheck = [Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT];

    for (const direction of directionsToCheck) {
      if (direction === oppositeDirection) {
        continue;
      }

      const nextPos = this.getNextTilePosition(ghostPos, direction);
      if (!this.maze.isWall(nextPos.row, nextPos.col)) {
        directions.push(direction);
      }
    }

    if (directions.length === 0 && currentDirection !== Direction.NONE) {
      const reversePos = this.getNextTilePosition(ghostPos, oppositeDirection);
      if (!this.maze.isWall(reversePos.row, reversePos.col)) {
        directions.push(oppositeDirection);
      }
    }

    return directions;
  }

  private getRandomDirection(ghostPos: TilePosition, currentDirection: Direction): Direction {
    const possibleDirections = this.getPossibleDirections(ghostPos, currentDirection);

    if (possibleDirections.length === 0) {
      return currentDirection;
    }

    const randomIndex = Math.floor(Math.random() * possibleDirections.length);
    return possibleDirections[randomIndex];
  }

  private getNextTilePosition(pos: TilePosition, direction: Direction): TilePosition {
    let nextRow = pos.row;
    let nextCol = pos.col;

    switch (direction) {
      case Direction.UP:
        nextRow--;
        break;
      case Direction.DOWN:
        nextRow++;
        break;
      case Direction.LEFT:
        nextCol--;
        break;
      case Direction.RIGHT:
        nextCol++;
        break;
    }

    return { row: nextRow, col: nextCol };
  }

  private getOppositeDirection(direction: Direction): Direction {
    switch (direction) {
      case Direction.UP:
        return Direction.DOWN;
      case Direction.DOWN:
        return Direction.UP;
      case Direction.LEFT:
        return Direction.RIGHT;
      case Direction.RIGHT:
        return Direction.LEFT;
      default:
        return Direction.NONE;
    }
  }

  private getDistance(pos1: TilePosition, pos2: TilePosition): number {
    const dx = pos2.col - pos1.col;
    const dy = pos2.row - pos1.row;
    return Math.sqrt(dx * dx + dy * dy);
  }
}
