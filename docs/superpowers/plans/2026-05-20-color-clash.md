# Color Clash Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single-player card puzzle game where the player clears a 5×5 grid of colored cards by clicking connected groups of 3+ same-color cards.

**Architecture:** Three static files (index.html, style.css, game.js) with no dependencies. game.js owns all state as a 2D array, renders to a CSS Grid of divs, and handles hover/click events. CSS handles all animations via transitions and keyframes.

**Tech Stack:** Vanilla HTML, CSS, JavaScript. No build step — open index.html in a browser.

**Spec:** `docs/2026-05-20-color-clash-design.md`

---

## File Map

| File | Responsibility |
|------|----------------|
| `index.html` | Page structure: header, stats bar, grid container, group indicator, new-game button, win/lose overlay |
| `style.css` | Dark theme, card styling, grid layout, hover glow, clear/fall animations, overlay styling |
| `game.js` | Game state (2D board array), board init, flood-fill grouping, clearing, gravity, column collapse, scoring, win/lose detection, DOM rendering, event wiring |

---

### Task 1: HTML Structure

**Files:**
- Create: `index.html`

- [ ] **Step 1: Create index.html with full page structure**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Color Clash</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="game-container">
    <h1 class="title">COLOR CLASH</h1>
    <div class="stats">
      <span class="stat">Score: <span id="score">0</span></span>
      <span class="stat">Moves: <span id="moves">0</span></span>
    </div>
    <div id="board" class="board"></div>
    <div class="controls">
      <span id="group-size" class="group-indicator">Group Size: 0</span>
      <button id="new-game" class="btn-new-game">New Game</button>
    </div>
    <div id="overlay" class="overlay hidden">
      <div class="overlay-content">
        <h2 id="overlay-title"></h2>
        <p id="overlay-message"></p>
        <button id="play-again" class="btn-new-game">Play Again</button>
      </div>
    </div>
  </div>
  <script src="game.js"></script>
</body>
</html>
```

- [ ] **Step 2: Open in browser to verify blank page loads without errors**

Open `index.html` in a browser. Check the console — should be no errors (game.js and style.css don't exist yet, but the page should render the text elements).

---

### Task 2: CSS — Layout and Card Styling

**Files:**
- Create: `style.css`

- [ ] **Step 1: Create style.css with base layout, card styles, and animations**

```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
  color: #e2e8f0;
}

.game-container {
  text-align: center;
  padding: 2rem;
}

.title {
  font-size: 2.5rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  margin-bottom: 1rem;
  background: linear-gradient(135deg, #60a5fa, #a78bfa, #f472b6);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.stats {
  display: flex;
  justify-content: center;
  gap: 2rem;
  margin-bottom: 1.5rem;
  font-size: 1.1rem;
}

.stat {
  background: rgba(255, 255, 255, 0.08);
  padding: 0.4rem 1.2rem;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.board {
  display: inline-grid;
  grid-template-columns: repeat(5, 80px);
  grid-template-rows: repeat(5, 100px);
  gap: 8px;
  padding: 1.5rem;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.card {
  width: 80px;
  height: 100px;
  border-radius: 8px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2rem;
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.3s ease;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  user-select: none;
  position: relative;
}

.card.color-0 { background: #ef4444; }
.card.color-1 { background: #3b82f6; }
.card.color-2 { background: #22c55e; }
.card.color-3 { background: #eab308; }

.card.highlighted {
  transform: scale(1.05);
  z-index: 1;
}

.card.highlighted.color-0 { box-shadow: 0 0 16px rgba(239, 68, 68, 0.7); }
.card.highlighted.color-1 { box-shadow: 0 0 16px rgba(59, 130, 246, 0.7); }
.card.highlighted.color-2 { box-shadow: 0 0 16px rgba(34, 197, 94, 0.7); }
.card.highlighted.color-3 { box-shadow: 0 0 16px rgba(234, 179, 8, 0.7); }

.card.clearing {
  opacity: 0;
  transform: scale(0.3);
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.card.falling {
  transition: top 0.3s ease;
}

.card.empty {
  visibility: hidden;
  pointer-events: none;
}

.controls {
  margin-top: 1.5rem;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1.5rem;
}

.group-indicator {
  font-size: 0.95rem;
  color: #94a3b8;
  min-width: 120px;
}

.btn-new-game {
  background: linear-gradient(135deg, #3b82f6, #8b5cf6);
  color: white;
  border: none;
  padding: 0.6rem 1.5rem;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.btn-new-game:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
}

.overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 100;
  backdrop-filter: blur(4px);
}

.overlay.hidden {
  display: none;
}

.overlay-content {
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 16px;
  padding: 2.5rem;
  text-align: center;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
}

.overlay-content h2 {
  font-size: 2rem;
  margin-bottom: 0.75rem;
}

.overlay-content p {
  font-size: 1.1rem;
  color: #94a3b8;
  margin-bottom: 1.5rem;
}

.overlay-content .btn-new-game {
  font-size: 1.1rem;
  padding: 0.75rem 2rem;
}
```

- [ ] **Step 2: Verify in browser**

Open `index.html`. You should see:
- Dark gradient background
- Gradient title "COLOR CLASH"
- Stats pills showing "Score: 0" and "Moves: 0"
- An empty grid area with subtle border
- "Group Size: 0" text and a blue/purple "New Game" button

---

### Task 3: Game Logic — Board Init and Rendering

**Files:**
- Create: `game.js`

- [ ] **Step 1: Create game.js with constants, state, and board initialization**

```javascript
const ROWS = 5;
const COLS = 5;
const NUM_COLORS = 4;
const SYMBOLS = ['▲', '●', '★', '◆'];
const MIN_GROUP = 3;
const BASE_POINTS = 10;

let board = [];
let score = 0;
let moves = 0;
let isAnimating = false;

const boardEl = document.getElementById('board');
const scoreEl = document.getElementById('score');
const movesEl = document.getElementById('moves');
const groupSizeEl = document.getElementById('group-size');
const overlayEl = document.getElementById('overlay');
const overlayTitleEl = document.getElementById('overlay-title');
const overlayMessageEl = document.getElementById('overlay-message');

function initBoard() {
  board = [];
  score = 0;
  moves = 0;
  isAnimating = false;
  scoreEl.textContent = '0';
  movesEl.textContent = '0';
  groupSizeEl.textContent = 'Group Size: 0';
  overlayEl.classList.add('hidden');
  boardEl.innerHTML = '';

  for (let r = 0; r < ROWS; r++) {
    board[r] = [];
    for (let c = 0; c < COLS; c++) {
      const color = Math.floor(Math.random() * NUM_COLORS);
      const el = createCardElement(r, c, color);
      boardEl.appendChild(el);
      board[r][c] = { color, element: el };
    }
  }
}

function createCardElement(r, c, color) {
  const el = document.createElement('div');
  el.className = `card color-${color}`;
  el.textContent = SYMBOLS[color];
  el.dataset.row = r;
  el.dataset.col = c;
  el.addEventListener('mouseenter', onCardHover);
  el.addEventListener('mouseleave', onCardLeave);
  el.addEventListener('click', onCardClick);
  return el;
}
```

- [ ] **Step 2: Verify in browser**

Open `index.html`. The page loads but the board is empty because `initBoard()` isn't called yet. Console should have no errors.

---

### Task 4: Game Logic — Flood Fill Group Detection

**Files:**
- Modify: `game.js`

- [ ] **Step 1: Add getGroup() flood-fill function**

Append to `game.js`:

```javascript
function getGroup(r, c) {
  const cell = board[r]?.[c];
  if (!cell) return [];

  const color = cell.color;
  const visited = new Set();
  const group = [];
  const stack = [[r, c]];

  while (stack.length > 0) {
    const [cr, cc] = stack.pop();
    const key = `${cr},${cc}`;
    if (visited.has(key)) continue;
    visited.add(key);

    const current = board[cr]?.[cc];
    if (!current || current.color !== color) continue;

    group.push([cr, cc]);

    stack.push([cr - 1, cc]);
    stack.push([cr + 1, cc]);
    stack.push([cr, cc - 1]);
    stack.push([cr, cc + 1]);
  }

  return group;
}
```

- [ ] **Step 2: Verify no errors in console**

Reload `index.html` — no console errors.

---

### Task 5: Game Logic — Hover Highlight and Group Indicator

**Files:**
- Modify: `game.js`

- [ ] **Step 1: Add hover event handlers**

Append to `game.js`:

```javascript
let currentGroup = [];

function onCardHover(e) {
  if (isAnimating) return;
  const r = parseInt(e.target.dataset.row);
  const c = parseInt(e.target.dataset.col);
  currentGroup = getGroup(r, c);
  groupSizeEl.textContent = `Group Size: ${currentGroup.length}`;

  for (const [gr, gc] of currentGroup) {
    board[gr][gc].element.classList.add('highlighted');
  }
}

function onCardLeave() {
  if (isAnimating) return;
  for (const [gr, gc] of currentGroup) {
    if (board[gr]?.[gc]) {
      board[gr][gc].element.classList.remove('highlighted');
    }
  }
  currentGroup = [];
  groupSizeEl.textContent = 'Group Size: 0';
}
```

- [ ] **Step 2: Add initBoard() call and new-game wiring at bottom of file**

Append to `game.js`:

```javascript
document.getElementById('new-game').addEventListener('click', initBoard);
document.getElementById('play-again').addEventListener('click', initBoard);

initBoard();
```

- [ ] **Step 3: Test in browser**

Reload `index.html`. You should see:
- 5×5 grid of colored cards with symbols (▲ ● ★ ◆)
- Hovering over a card highlights its connected same-color group (scale + glow)
- Group Size indicator updates on hover
- Moving mouse away removes highlight
- "New Game" button regenerates the board

---

### Task 6: Game Logic — Clearing, Scoring, and Click Handler

**Files:**
- Modify: `game.js`

- [ ] **Step 1: Add scoring and clear functions**

Insert before the `onCardHover` function in `game.js`:

```javascript
function calculateScore(groupSize) {
  let multiplier = 1;
  if (groupSize === 4) multiplier = 1.5;
  if (groupSize >= 5) multiplier = 2;
  return Math.floor(groupSize * BASE_POINTS * multiplier);
}

function clearGroup(group) {
  const points = calculateScore(group.length);
  score += points;
  moves++;
  scoreEl.textContent = score;
  movesEl.textContent = moves;

  for (const [r, c] of group) {
    board[r][c].element.classList.add('clearing');
  }

  return new Promise(resolve => {
    setTimeout(() => {
      for (const [r, c] of group) {
        board[r][c].element.remove();
        board[r][c] = null;
      }
      resolve();
    }, 300);
  });
}
```

- [ ] **Step 2: Add click handler**

Insert after `onCardLeave` in `game.js`:

```javascript
async function onCardClick(e) {
  if (isAnimating) return;
  const r = parseInt(e.target.dataset.row);
  const c = parseInt(e.target.dataset.col);
  const group = getGroup(r, c);

  if (group.length < MIN_GROUP) return;

  isAnimating = true;
  currentGroup = [];
  groupSizeEl.textContent = 'Group Size: 0';

  await clearGroup(group);
  applyGravity();
  collapseColumns();
  renderBoard();

  if (checkWin()) {
    showOverlay('You Win! 🎉', `Score: ${score} | Moves: ${moves}`);
  } else if (checkGameOver()) {
    showOverlay('Game Over 💀', `Score: ${score} | Moves: ${moves}\nNo more valid groups!`);
  }

  isAnimating = false;
}
```

- [ ] **Step 3: Verify click clears cards (gravity/collapse/render not yet implemented — will error)**

This will partially work. Clicking a group of 3+ will animate them out and update score, but the board won't re-render yet. We'll fix that in the next tasks.

---

### Task 7: Game Logic — Gravity and Column Collapse

**Files:**
- Modify: `game.js`

- [ ] **Step 1: Add applyGravity()**

Insert after `clearGroup` in `game.js`:

```javascript
function applyGravity() {
  for (let c = 0; c < COLS; c++) {
    let writeRow = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r][c] !== null) {
        if (r !== writeRow) {
          board[writeRow][c] = board[r][c];
          board[r][c] = null;
        }
        writeRow--;
      }
    }
  }
}
```

- [ ] **Step 2: Add collapseColumns()**

Insert after `applyGravity` in `game.js`:

```javascript
function collapseColumns() {
  const nonEmptyCols = [];

  for (let c = 0; c < COLS; c++) {
    const hasCards = board.some(row => row[c] !== null);
    if (hasCards) {
      nonEmptyCols.push(c);
    }
  }

  const newBoard = [];
  for (let r = 0; r < ROWS; r++) {
    newBoard[r] = new Array(COLS).fill(null);
  }

  const startCol = Math.floor((COLS - nonEmptyCols.length) / 2);

  for (let i = 0; i < nonEmptyCols.length; i++) {
    const srcCol = nonEmptyCols[i];
    const destCol = startCol + i;
    for (let r = 0; r < ROWS; r++) {
      newBoard[r][destCol] = board[r][srcCol];
    }
  }

  board = newBoard;
}
```

- [ ] **Step 3: Add renderBoard()**

Insert after `collapseColumns` in `game.js`:

```javascript
function renderBoard() {
  boardEl.innerHTML = '';
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] !== null) {
        const color = board[r][c].color;
        const el = createCardElement(r, c, color);
        boardEl.appendChild(el);
        board[r][c].element = el;
      } else {
        const empty = document.createElement('div');
        empty.className = 'card empty';
        boardEl.appendChild(empty);
      }
    }
  }
}
```

- [ ] **Step 4: Test in browser**

Reload `index.html`. Now the full loop works:
- Click a group of 3+ same-color cards → they animate out
- Cards above fall down to fill gaps
- Empty columns collapse toward center
- Score and Moves update
- Board re-renders correctly after each move

---

### Task 8: Game Logic — Win/Lose Detection and Overlay

**Files:**
- Modify: `game.js`

- [ ] **Step 1: Add checkWin(), checkGameOver(), and showOverlay()**

Insert after `renderBoard` in `game.js`:

```javascript
function checkWin() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] !== null) return false;
    }
  }
  return true;
}

function checkGameOver() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] !== null) {
        const group = getGroup(r, c);
        if (group.length >= MIN_GROUP) return false;
      }
    }
  }
  return true;
}

function showOverlay(title, message) {
  overlayTitleEl.textContent = title;
  overlayMessageEl.textContent = message;
  overlayEl.classList.remove('hidden');
}
```

- [ ] **Step 2: Test win/lose in browser**

Reload and play the game:
- Clear groups until no valid groups remain → "Game Over" overlay appears with score/moves
- If you manage to clear the entire board → "You Win!" overlay appears
- Click "Play Again" → board resets, overlay hides
- Click "New Game" → board resets at any time

---

### Task 9: Final Polish and Verification

**Files:**
- Verify: `index.html`, `style.css`, `game.js`

- [ ] **Step 1: Full playthrough test**

Open `index.html` in a browser and verify every feature from the spec:

1. ✅ 5×5 grid of colored cards with 4 colors + symbols
2. ✅ Hover highlights connected same-color group with scale + glow
3. ✅ Group size indicator updates on hover
4. ✅ Click group of 3+ clears cards with fade animation
5. ✅ Cards fall down (gravity) after clearing
6. ✅ Empty columns collapse toward center
7. ✅ Score updates with multipliers (3=30, 4=60, 5+=100+)
8. ✅ Move counter increments per click
9. ✅ "Game Over" overlay when no valid groups remain
10. ✅ "You Win!" overlay when board is fully cleared
11. ✅ "New Game" and "Play Again" buttons work
12. ✅ Clicking groups smaller than 3 does nothing
13. ✅ Can't click during animations

- [ ] **Step 2: Check console for errors**

Open browser DevTools → Console. Play through a full game. There should be no errors or warnings.
