# Color Clash — Card Puzzle Game Design

**Date:** 2026-05-20  
**Status:** Approved  
**Tech:** HTML, CSS, JavaScript (3 files, no dependencies)

---

## Overview

A single-player card puzzle game. A 5×5 grid of colored cards is presented to the player. The goal is to clear the entire board by clicking connected groups of 3 or more same-color cards. If no valid groups remain, the game is over.

## Game Rules

### Setup
- A 5×5 grid (25 cards) is randomly populated with 4 colors: Red, Blue, Green, Yellow
- Each color is represented by a distinct color and symbol (for accessibility)

### Symbols Per Color
| Color  | Symbol   | Hex (card bg) |
|--------|----------|---------------|
| Red    | Triangle | #EF4444       |
| Blue   | Circle   | #3B82F6       |
| Green  | Star     | #22C55E       |
| Yellow | Diamond  | #EAB308       |

### Core Mechanics

1. **Hover** — Hovering over a card highlights all connected same-color cards (adjacent horizontally/vertically, flood-fill logic)
2. **Click** — Clicking a highlighted group of 3+ cards clears them from the board
3. **Gravity** — After clearing, cards above the gap fall downward to fill empty spaces
4. **Collapse** — Empty columns collapse toward the center of the board
5. **Repeat** — Player continues until the board is cleared or no valid moves remain

### Scoring
- Base: 10 points per card cleared
- Group size multiplier:
  - 3 cards: 1× (30 pts)
  - 4 cards: 1.5× (60 pts)
  - 5+ cards: 2× (100+ pts)
- Move counter tracks total moves made

### Win/Lose Conditions
- **Win:** All cards cleared from the board
- **Lose:** No connected group of 3+ same-color cards exists anywhere on the board

## UI Layout

```
┌─────────────────────────────┐
│        COLOR CLASH          │
│   Score: 0    Moves: 0      │
├─────────────────────────────┤
│                             │
│    [C] [C] [C] [C] [C]     │
│    [C] [C] [C] [C] [C]     │
│    [C] [C] [C] [C] [C]     │
│    [C] [C] [C] [C] [C]     │
│    [C] [C] [C] [C] [C]     │
│                             │
│        [New Game]           │
├─────────────────────────────┤
│  Group Size: 0              │
└─────────────────────────────┘
```

### UI Elements
- **Header:** Game title "COLOR CLASH"
- **Stats bar:** Current score + move counter
- **Grid:** 5×5 centered card grid
- **Group indicator:** Shows size of currently hovered group (feedback before clicking)
- **New Game button:** Resets the board
- **Win/Lose overlay:** Modal with final score, move count, and "Play Again" button

## Visual Design

- **Card style:** Rounded corners (8px), soft drop shadow, white border
- **Card size:** ~80px × 100px with centered symbol
- **Hover state:** Connected group cards scale up slightly (1.05) and glow with color-matched border
- **Clear animation:** Cards fade out and shrink (0.3s ease)
- **Gravity animation:** Cards slide down smoothly (0.3s ease)
- **Background:** Dark gradient (#1a1a2e → #16213e) for contrast
- **Font:** System sans-serif stack

## Technical Architecture

### Files
| File       | Responsibility                              |
|------------|---------------------------------------------|
| index.html | Page structure, grid container, overlays     |
| style.css  | All styling, animations, responsive layout   |
| game.js    | Game state, logic, rendering, event handling |

### Key Data Structures

```
board[row][col] = { color: 0-3, element: DOM ref } | null
```

- 2D array representing the 5×5 grid
- `null` = empty cell
- Color stored as integer index (0=Red, 1=Blue, 2=Green, 3=Yellow)

### Key Functions

| Function            | Purpose                                          |
|---------------------|--------------------------------------------------|
| `initBoard()`       | Generate random 5×5 grid, render to DOM          |
| `getGroup(r, c)`    | Flood-fill to find all connected same-color cards |
| `highlightGroup()`  | Visual feedback on hover                         |
| `clearGroup()`      | Remove cards, update score, trigger animations   |
| `applyGravity()`    | Move cards down to fill gaps                     |
| `collapseColumns()` | Shift empty columns toward center                |
| `checkGameOver()`   | Scan board for any group ≥ 3                     |
| `checkWin()`        | Check if board is empty                          |

### Event Flow
1. `mouseover` on card → `getGroup()` → `highlightGroup()`
2. `mouseout` → remove highlight
3. `click` on card → if group ≥ 3: `clearGroup()` → `applyGravity()` → `collapseColumns()` → `checkWin()` / `checkGameOver()`

## Scope Boundaries

### In Scope
- Single 5×5 board with 4 colors
- Click-to-clear group mechanic with gravity + collapse
- Score + move tracking
- Win/lose detection and overlay
- New game restart
- Hover feedback with group size indicator
- Smooth CSS animations

### Out of Scope
- Levels or difficulty progression
- Sound effects
- Local storage / high score persistence
- Undo functionality
- Mobile touch optimization (works but not optimized)
- Configurable grid size or color count
