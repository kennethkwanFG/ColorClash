const ROWS = 14;
const COLS = 10;
const NUM_COLORS = 4;
const SYMBOLS = ['▲', '●', '★', '◆'];
const MIN_GROUP = 3;
const BASE_POINTS = 10;
const CLEAR_BONUS = 500;
const PENALTY_PER_TILE = 10;

let board = [];
let score = 0;
let moves = 0;
let isAnimating = false;
let currentGroup = [];
let audioContext = null;
let isMuted = localStorage.getItem('colorClashMuted') === 'true';

function initAudio() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function playSound(type) {
  if (isMuted) return;
  initAudio();

  const now = audioContext.currentTime;

  if (type === 'clear') {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.connect(gain);
    gain.connect(audioContext.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(500, now);
    osc.frequency.exponentialRampToValueAtTime(650, now + 0.08);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

    osc.start(now);
    osc.stop(now + 0.08);
  } else if (type === 'win') {
    [500, 600, 750, 900].forEach((freq, i) => {
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      osc.connect(gain);
      gain.connect(audioContext.destination);

      osc.type = 'sine';
      const time = now + i * 0.08;
      osc.frequency.setValueAtTime(freq, time);
      gain.gain.setValueAtTime(0.1, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.12);

      osc.start(time);
      osc.stop(time + 0.12);
    });
  } else if (type === 'lose') {
    [600, 500, 400].forEach((freq, i) => {
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      osc.connect(gain);
      gain.connect(audioContext.destination);

      osc.type = 'sine';
      const time = now + i * 0.08;
      osc.frequency.setValueAtTime(freq, time);
      gain.gain.setValueAtTime(0.1, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.12);

      osc.start(time);
      osc.stop(time + 0.12);
    });
  } else if (type === 'shuffle') {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.connect(gain);
    gain.connect(audioContext.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(500, now + 0.2);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);

    osc.start(now);
    osc.stop(now + 0.2);
  }
}

function toggleMute() {
  isMuted = !isMuted;
  localStorage.setItem('colorClashMuted', isMuted);
  updateMuteButton();
}

function updateMuteButton() {
  const btn = document.getElementById('mute-btn');
  btn.textContent = isMuted ? '🔇' : '🔊';
  btn.title = isMuted ? 'Unmute' : 'Mute';
}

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
  currentGroup = [];
  scoreEl.textContent = '0';
  movesEl.textContent = '0';
  groupSizeEl.textContent = 'Group Size: 0';
  overlayEl.classList.add('hidden');
  overlayEl.classList.remove('win', 'lose');
  document.querySelectorAll('.confetti').forEach(el => el.remove());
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

  spawnScorePopup(points, group);
  playSound('clear');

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

function checkWin() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] !== null) return false;
    }
  }
  return true;
}

function countRemainingTiles() {
  let count = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] !== null) count++;
    }
  }
  return count;
}

async function shuffleBoard() {
  // Animate cards moving around
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] !== null && board[r][c].element) {
        const el = board[r][c].element;
        el.style.setProperty('--shuffle-x', (Math.random() * 200 - 100) + 'px');
        el.style.setProperty('--shuffle-y', (Math.random() * 200 - 100) + 'px');
        el.style.setProperty('--shuffle-rotate', (Math.random() * 720 - 360) + 'deg');
        el.classList.add('shuffling');
      }
    }
  }

  // Wait for animation to complete
  await new Promise(resolve => setTimeout(resolve, 800));

  // Actually shuffle the colors
  const colors = [];
  const positions = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] !== null) {
        colors.push(board[r][c].color);
        positions.push([r, c]);
      }
    }
  }
  for (let i = colors.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [colors[i], colors[j]] = [colors[j], colors[i]];
  }
  for (let i = 0; i < positions.length; i++) {
    const [r, c] = positions[i];
    board[r][c].color = colors[i];
  }
  renderBoard();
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

function canPotentiallyMakeValidMoves() {
  const colorCounts = {};
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] !== null) {
        const color = board[r][c].color;
        colorCounts[color] = (colorCounts[color] || 0) + 1;
      }
    }
  }

  for (const color in colorCounts) {
    if (colorCounts[color] >= MIN_GROUP) return true;
  }
  return false;
}

function showOverlay(title, message, type, autoDismiss = false) {
  overlayTitleEl.textContent = title;
  overlayMessageEl.textContent = message;
  overlayEl.classList.remove('hidden', 'win', 'lose', 'reshuffle');
  overlayEl.classList.add(type);
  if (type === 'win') spawnConfetti();

  if (autoDismiss) {
    setTimeout(() => {
      overlayEl.classList.add('hidden');
    }, 1000);
  }
}

function spawnConfetti() {
  const colors = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a78bfa', '#f472b6'];
  for (let i = 0; i < 60; i++) {
    const el = document.createElement('div');
    el.className = 'confetti';
    el.style.left = Math.random() * 100 + 'vw';
    el.style.top = -10 + 'px';
    el.style.background = colors[Math.floor(Math.random() * colors.length)];
    el.style.width = (Math.random() * 8 + 6) + 'px';
    el.style.height = (Math.random() * 8 + 6) + 'px';
    el.style.animationDuration = (Math.random() * 2 + 1.5) + 's';
    el.style.animationDelay = (Math.random() * 1.5) + 's';
    document.body.appendChild(el);
    el.addEventListener('animationend', () => el.remove());
  }
}

function spawnScorePopup(points, group) {
  const boardRect = boardEl.getBoundingClientRect();
  let centerX = 0, centerY = 0;

  for (const [r, c] of group) {
    const cell = board[r][c];
    if (cell?.element) {
      const rect = cell.element.getBoundingClientRect();
      centerX += rect.left + rect.width / 2;
      centerY += rect.top + rect.height / 2;
    }
  }

  centerX /= group.length;
  centerY /= group.length;

  const groupSize = group.length;
  let text = '';
  let isEpic = false;

  if (groupSize >= 15) {
    const epicWords = ['Phenomenal!', 'Legendary!', 'Unbelievable!'];
    text = epicWords[Math.floor(Math.random() * epicWords.length)];
    isEpic = true;
  } else if (groupSize >= 10) {
    const bigWords = ['Epic!', 'Incredible!', 'Amazing!'];
    text = bigWords[Math.floor(Math.random() * bigWords.length)];
    isEpic = true;
  } else if (groupSize >= 7) {
    const goodWords = ['Awesome!', 'Fantastic!', 'Excellent!'];
    text = goodWords[Math.floor(Math.random() * goodWords.length)];
  } else if (groupSize >= 5) {
    const niceWords = ['Great!', 'Sweet!', 'Nice!'];
    text = niceWords[Math.floor(Math.random() * niceWords.length)];
  } else {
    const okWords = ['Good', 'Cool'];
    text = okWords[Math.floor(Math.random() * okWords.length)];
  }

  const el = document.createElement('div');
  el.className = 'score-popup' + (isEpic ? ' epic' : '');

  const textSpan = document.createElement('span');
  textSpan.className = 'score-text';
  textSpan.textContent = text;
  el.appendChild(textSpan);

  const pointsSpan = document.createElement('span');
  pointsSpan.textContent = `+${points}`;
  el.appendChild(pointsSpan);

  el.style.left = centerX + 'px';
  el.style.top = centerY + 'px';
  document.body.appendChild(el);

  el.addEventListener('animationend', () => el.remove());
}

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
    const cell = board[gr]?.[gc];
    if (cell?.element) {
      cell.element.classList.remove('highlighted');
    }
  }
  currentGroup = [];
  groupSizeEl.textContent = 'Group Size: 0';
}

async function onCardClick(e) {
  if (isAnimating) return;
  initAudio();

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
    score += CLEAR_BONUS;
    scoreEl.textContent = score;
    playSound('win');
    showOverlay('You Win! 🎉', `Score: ${score} | Moves: ${moves} | Board Clear Bonus: +${CLEAR_BONUS}!`, 'win');
    isAnimating = false;
  } else if (checkGameOver()) {
    if (!canPotentiallyMakeValidMoves()) {
      const remaining = countRemainingTiles();
      const penalty = remaining * PENALTY_PER_TILE;
      score = Math.max(0, score - penalty);
      scoreEl.textContent = score;
      playSound('lose');
      showOverlay('Game Over 💀', `Score: ${score} | Moves: ${moves} | Penalty: -${penalty} (${remaining} tiles left)`, 'lose');
      isAnimating = false;
      return;
    }

    let shuffled = false;
    showOverlay('Reshuffling...', '', 'reshuffle', false);
    playSound('shuffle');

    for (let i = 0; i < 10; i++) {
      await shuffleBoard();
      if (!checkGameOver()) {
        shuffled = true;
        break;
      }
      if (i < 9) {
        await new Promise(resolve => setTimeout(resolve, 200));
      }
    }

    overlayEl.classList.add('hidden');

    if (!shuffled) {
      const remaining = countRemainingTiles();
      const penalty = remaining * PENALTY_PER_TILE;
      score = Math.max(0, score - penalty);
      scoreEl.textContent = score;
      playSound('lose');
      showOverlay('Game Over 💀', `Score: ${score} | Moves: ${moves} | Penalty: -${penalty} (${remaining} tiles left)`, 'lose');
    }
    isAnimating = false;
  } else {
    isAnimating = false;
  }
}

document.getElementById('new-game').addEventListener('click', initBoard);
document.getElementById('play-again').addEventListener('click', initBoard);
document.getElementById('mute-btn').addEventListener('click', toggleMute);

updateMuteButton();
initBoard();
