# Pac-Man Game

A fully functional Pac-Man game built with Phaser 3, TypeScript, and Vite. Features classic arcade gameplay with authentic ghost AI, smooth grid-locked movement, and mobile support.

## Features

- **Classic Maze**: 28x31 tile maze matching the original arcade layout
- **Authentic Ghost AI**:
  - Blinky: Direct chase behavior
  - Pinky: Targets 4 tiles ahead of Pac-Man
  - Inky: Vector calculation between Pac-Man and Blinky
  - Clyde: Chase/scatter based on distance
- **Scatter & Chase Modes**: Timed mode switching like the arcade version
- **Frightened Mode**: Power pellets trigger blue ghosts that can be eaten
- **Grid-Locked Movement**: Smooth turning with input buffering
- **Level Progression**: Increasing difficulty with speed multipliers
- **Mobile Controls**: Touch-based directional buttons
- **Score System**: Classic points for dots, energizers, and ghosts
- **Lives System**: 3 lives with death animation
- **High Score**: Persistent high score using localStorage

## Project Structure

```
/src
  main.ts                 # Entry point
  game.ts                 # Phaser game configuration
  /scenes
    PreloadScene.ts       # Asset loading
    GameScene.ts          # Main game logic
    UIScene.ts            # Score and lives display
  /core
    Player.ts             # Pac-Man character
    Ghost.ts              # Ghost entities
    GhostAI.ts            # Ghost behavior algorithms
    Maze.ts               # Maze generation and collision
  /utils
    Constants.ts          # Game constants and types
/public
  index.html
  /assets
    /levels
      level1.json         # Maze layout data
```

## Running Locally

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:

```bash
npm install
```

### Development

Start the development server:

```bash
npm run dev
```

The game will be available at `http://localhost:5173`

### Controls

- **Desktop**: Arrow keys to move
- **Mobile**: Touch directional buttons
- **Start Game**: Press SPACE or tap any button

## Building for Production

Build the project:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

The built files will be in the `dist/` directory.

## Deployment

### GitHub Pages

1. **Install gh-pages package**:

```bash
npm install --save-dev gh-pages
```

2. **Update package.json** - add these scripts:

```json
{
  "scripts": {
    "predeploy": "npm run build",
    "deploy": "gh-pages -d dist"
  }
}
```

3. **Update vite.config.ts** - add base path (if you don't have this file, create it):

```typescript
import { defineConfig } from 'vite'

export default defineConfig({
  base: '/your-repo-name/',
})
```

4. **Deploy**:

```bash
npm run deploy
```

5. **Configure GitHub Pages**:
   - Go to your repository settings
   - Navigate to "Pages" section
   - Select "gh-pages" branch as source
   - Your game will be available at: `https://yourusername.github.io/your-repo-name/`

### Vercel

1. **Install Vercel CLI** (optional):

```bash
npm install -g vercel
```

2. **Deploy via CLI**:

```bash
vercel
```

Follow the prompts to link your project.

3. **Or deploy via Vercel Dashboard**:
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your Git repository
   - Vercel will auto-detect Vite configuration
   - Click "Deploy"

4. **Build Settings** (auto-configured):
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

Your game will be live at `https://your-project.vercel.app`

### Netlify

1. **Deploy via Drag & Drop**:
   - Build the project: `npm run build`
   - Go to [app.netlify.com/drop](https://app.netlify.com/drop)
   - Drag the `dist/` folder

2. **Or deploy via CLI**:

```bash
npm install -g netlify-cli
netlify deploy --prod
```

3. **Or deploy via Git**:
   - Connect your repository to Netlify
   - **Build Command**: `npm run build`
   - **Publish Directory**: `dist`

## Game Mechanics

### Pac-Man Movement

- Grid-locked movement with smooth transitions
- Input buffering for responsive controls
- Tunnel wrapping on left/right edges

### Ghost Behaviors

**Scatter Mode** (7 seconds):
- Ghosts move toward their home corners
- Provides breathing room for the player

**Chase Mode** (20 seconds):
- Each ghost uses unique targeting algorithm
- Blinky: Directly pursues Pac-Man
- Pinky: Ambushes from ahead
- Inky: Uses complex vector calculation
- Clyde: Shy behavior, alternates between chase and retreat

**Frightened Mode** (6 seconds):
- Triggered by power pellets
- Ghosts turn blue and move randomly
- Slow movement speed
- Can be eaten for bonus points
- Blinking indicates mode ending

### Scoring

- **Dot**: 10 points
- **Power Pellet**: 50 points
- **Ghost**: 200, 400, 800, 1600 points (multiplier per pellet)
- **Fruit**: 100 points (spawns at 70 dots)

### Level Progression

- Completing all dots advances to next level
- Speed increases with each level (10 difficulty levels)
- Maze resets with new dots
- Ghost patterns become more aggressive

## Technical Details

- **Frame Rate**: 60 FPS
- **Resolution**: 448x496 pixels (28x31 tiles × 16px)
- **Tile Size**: 16x16 pixels
- **Physics**: Custom grid-based movement (no Arcade Physics)
- **Rendering**: Phaser Graphics API (pure code-drawn sprites)

## Browser Compatibility

- Chrome/Edge: Full support
- Firefox: Full support
- Safari: Full support
- Mobile browsers: Full support with touch controls

## Performance Optimization

- Efficient tilemap rendering
- Object pooling for dots/pellets
- Minimal draw calls using Graphics API
- Optimized collision detection

## Future Enhancements

- Additional maze layouts
- Sound effects and music
- Bonus fruit varieties
- Intermission cutscenes
- Multiplayer mode
- Custom level editor

## License

MIT License - Feel free to use this project for learning or commercial purposes.

## Credits

Built with:
- [Phaser 3](https://phaser.io/) - Game framework
- [Vite](https://vitejs.dev/) - Build tool
- [TypeScript](https://www.typescriptlang.org/) - Programming language

Inspired by the original Pac-Man arcade game by Namco (1980).
