# CLAUDE.md — AI Assistant Guide for Atari Breakout

This file documents the codebase structure, conventions, and development workflows for AI assistants working on this project.

## Project Overview

A classic Atari-style Breakout game implemented with pure HTML5 Canvas and vanilla JavaScript — no build tools, no frameworks, no external dependencies.

## Repository Structure

```
atari-game/
├── index.html   # HTML shell: canvas, HUD elements, overlay UI
├── style.css    # Retro green-on-black styling, CRT effects, layout
├── game.js      # All game logic, rendering, input handling
└── README.md    # Player-facing documentation
```

## File Responsibilities

### `index.html`
- Defines the page structure: header, HUD (`#score`, `#lives`, `#level`), canvas (`#gameCanvas`), and overlay (`#gameOverlay`).
- The overlay contains `#overlayTitle`, `#overlayMessage`, and `#startButton` — reused for start, game over, and win screens.
- Loads `game.js` at the bottom of `<body>` (no defer/async — relies on DOM being ready).

### `style.css`
- Retro aesthetic: `#00ff00` (green) text on dark gradient background.
- `font-family: 'Courier New', monospace` used throughout for the retro feel.
- `.overlay.hidden` is toggled via JS to show/hide the overlay screen.
- A CSS `::before` pseudo-element on `body` adds a scanline/CRT flicker effect using `repeating-linear-gradient` and a `flicker` keyframe animation.
- Responsive breakpoint at `850px` scales the canvas width to 100%.

### `game.js`
The entire game is in a single flat JS file. No modules, no classes — global variables and functions.

## Game Architecture

### State Machine

```
gameState: 'menu' | 'playing' | 'paused' | 'gameOver' | 'won'
```

- `'menu'` — initial state; overlay is visible
- `'playing'` — active gameplay; `update()` and `draw()` operate fully
- `'gameOver'` / `'won'` — overlay shown; waiting for player to restart
- `'paused'` — defined in state enum but not implemented yet

### Key Global Variables

| Variable | Type | Description |
|---|---|---|
| `gameState` | string | Current game state |
| `score` | number | Player's current score |
| `lives` | number | Remaining lives (starts at 3) |
| `level` | number | Current level (starts at 1, display only) |
| `paddle` | object | Paddle position, size, speed, velocity |
| `ball` | object | Ball position, radius, velocity |
| `bricks` | 2D array | `bricks[column][row]` — each brick has `x`, `y`, `status`, `color` |

### Canvas Dimensions

- Canvas: `800 × 600` px (set in HTML attributes, not CSS)
- Brick grid: 10 columns × 6 rows
- Brick size: `70 × 20` px with 5 px padding
- Grid offsets: 35 px left, 50 px top

### Game Loop

```
requestAnimationFrame(gameLoop)
  → draw()    // clear canvas, draw bricks/paddle/ball (only if 'playing')
  → update()  // move paddle/ball, check collisions (only if 'playing')
```

The loop runs unconditionally — `draw()` and `update()` gate themselves on `gameState === 'playing'`.

### Rendering Functions

- `drawPaddle()` — green filled rect with green glow (`shadowBlur`)
- `drawBall()` — white circle with white glow
- `drawBricks()` — iterates `bricks[c][r]`, draws colored rect with black border; skips `status === 0` (destroyed)

### Physics & Collision

**Ball movement** (`moveBall`):
- Wall bounces: reflect `dx` on left/right walls, reflect `dy` on top wall
- Bottom edge: decrement `lives`, reset ball, or trigger game over
- Paddle collision: uses hit position ratio (`hitPos = (ball.x - paddle.x) / paddle.width`) to compute bounce angle (-60° to +60°), preserving speed magnitude

**Brick collision** (`brickCollision`):
- AABB (axis-aligned bounding box) test against each active brick
- On hit: reverse `ball.dy`, set `brick.status = 0`, add 10 points, check win

**Paddle movement** (`movePaddle`):
- Adds `paddle.dx` each frame; clamps to canvas bounds

### Input Handling

| Input | Handler | Effect |
|---|---|---|
| `keydown` ArrowLeft/Left | `keyDown` | Sets `paddle.dx = -paddle.speed` |
| `keydown` ArrowRight/Right | `keyDown` | Sets `paddle.dx = paddle.speed` |
| `keyup` arrow keys | `keyUp` | Resets `paddle.dx = 0` |
| `mousemove` on canvas | `mouseMove` | Sets `paddle.x` directly to mouse position |

Mouse input directly sets `paddle.x`; keyboard input sets `paddle.dx` (velocity-based).

### Sound Effects

Uses the Web Audio API (`AudioContext`). `playSound(type)` creates a new oscillator + gain node per call (no reuse). All sounds use a square wave (retro style) at 0.1 gain, fading to 0.01 over 100 ms.

| Sound type | Frequency |
|---|---|
| `'brick'` | 300 Hz |
| `'paddle'` | 200 Hz |
| `'wall'` | 150 Hz |
| `'life'` | 100 Hz |

`AudioContext` is lazily initialized on first `playSound()` call to comply with browser autoplay policies.

### Brick Colors (classic Atari rainbow, top-to-bottom by row)

```
Row 0: #FF0000 (Red)
Row 1: #FF7F00 (Orange)
Row 2: #FFFF00 (Yellow)
Row 3: #00FF00 (Green)
Row 4: #0000FF (Blue)
Row 5: #8B00FF (Violet)
```

### Overlay System

`showOverlay(title, message, buttonText)` / `hideOverlay()` toggle `.hidden` on `#gameOverlay`. The same overlay element is reused for start screen, game over, and win states. The start button click listener always calls `startGame()`, which resets all state.

## Development Workflow

### Running the Game

No build step required. Open `index.html` directly in a browser:

```bash
# Option 1: open directly
open index.html

# Option 2: serve locally (avoids any browser file:// restrictions)
python3 -m http.server 8080
# then visit http://localhost:8080
```

### Making Changes

- **Game logic**: edit `game.js`
- **Visuals/layout**: edit `style.css` and/or `index.html`
- **HUD elements**: the `#score`, `#lives`, `#level` spans in `index.html` are updated by `updateScore()`, `updateLives()`, `updateLevel()` in `game.js`

### No Build Tooling

There is no `package.json`, bundler, transpiler, linter, or test framework. Changes to source files are immediately reflected on browser reload. Do not introduce build tooling unless explicitly requested.

## Key Conventions

- **Global scope**: all game state is global. Functions and variables are not namespaced or encapsulated in a module/class.
- **Brick indexing**: `bricks[column][row]` (column-major). Column (`c`) is the outer loop, row (`r`) is the inner loop.
- **Status flag**: active bricks have `status: 1`, destroyed bricks have `status: 0`. There is no removal from the array.
- **Speed preservation**: paddle-ball collision recalculates `dx`/`dy` using `Math.sqrt(dx² + dy²)` to keep ball speed constant.
- **No pause implementation**: `'paused'` is in the state enum but no keybinding or logic is wired up for it.
- **Level variable**: `level` is initialized to 1 and displayed in the HUD but is never incremented — it's a placeholder for future multi-level support.

## Known Limitations / Future Work Areas

- Pause functionality (`gameState = 'paused'`) is declared but not connected to any input
- Level progression is not implemented — game ends at win/loss with no level 2+
- Ball speed does not increase over time or with level
- No high score persistence
- Brick collision only reverses `ball.dy` (not `dx`), which can cause unrealistic corner behavior
- Mobile/touch input is not supported (no `touchmove` handler)
