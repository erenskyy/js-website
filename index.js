import { evolutions, levels } from './evolutions.js';

const board = document.querySelector('#game-board');
const startBtn = document.querySelector('#start-btn');
const drawBtn = document.querySelector('#draw-btn');
const tooltip = document.querySelector('#tooltip');
const sizeSelect = document.querySelector('#board-size');
const timerDisplay = document.querySelector('#timer');
const scoreDisplay = document.querySelector('#score');
const gameOverModal = document.querySelector('#game-over-modal');
const finalScoreSpan = document.querySelector('#final-score');
const closeModalBtn = document.querySelector('#close-modal');

let boardSize = 4;
let cells = [];
let timeLeft = 0;
let timerId = null;
let score = 0;
let currentDifficulty = 'easy';
let activeChains = [];
let chainsByDifficulty = [];

startBtn.addEventListener('click', startGame);
drawBtn.addEventListener('click', () => placeRandomTechnologies(1));

function startGame() {
  const selectedSize = parseInt(sizeSelect.value);
  currentDifficulty = getDifficulty(selectedSize);
  boardSize = selectedSize;
  timeLeft = levels[currentDifficulty].time * 60;
  score = 0;
  scoreDisplay.textContent = '0';
  activeChains = [];
  chainsByDifficulty = getValidChains();

  generateBoard();
  placeInitialTechnologies();
  startTimer();
}

function getDifficulty(size) {
  return size === 4 ? 'easy' : size === 6 ? 'medium' : 'hard';
}

function getValidChains() {
  const validDifficulties = [];
  if (currentDifficulty === 'hard') validDifficulties.push('easy', 'medium', 'hard');
  else if (currentDifficulty === 'medium') validDifficulties.push('easy', 'medium');
  else validDifficulties.push('easy');
  return evolutions.filter(e => validDifficulties.includes(e.difficulty));
}

function generateBoard() {
  board.innerHTML = '';
  board.style.gridTemplateColumns = `repeat(${boardSize}, 60px)`;
  cells = [];

  for (let i = 0; i < boardSize * boardSize; i++) {
    const cell = document.createElement('div');
    cell.classList.add('cell');
    cell.dataset.level = '';
    cell.dataset.chainId = '';
    cell.dataset.index = i;
    cell.setAttribute('draggable', true);

    cell.addEventListener('click', () => {
      if (!cell.dataset.level) placeRandomTechnology();
    });

    addDragDropHandlers(cell);
    board.appendChild(cell);
    cells.push(cell);
  }
}

function placeInitialTechnologies() {
  const initialCount = boardSize;
  for (let i = 0; i < initialCount; i++) {
    placeRandomTechnology();
  }
}

function placeRandomTechnology() {
  const emptyCells = cells.filter(cell => !cell.dataset.level);
  if (emptyCells.length === 0) return;

  const randomCellIndex = Math.floor(Math.random() * emptyCells.length);
  const cell = emptyCells[randomCellIndex];
  const randomChain = chainsByDifficulty[Math.floor(Math.random() * chainsByDifficulty.length)];
  
  renderTechInCell(cell, 1, randomChain);
}

function renderTechInCell(cell, level, chain) {
  const step = chain.steps.find(s => s.step === level);
  if (!step) return;

  cell.dataset.level = level;
  cell.dataset.chainId = chain.name;
  cell.innerHTML = `<img src="assets/logos/${step.img}" alt="${step.name}" width="40">`;

  if (!activeChains.includes(chain)) {
    activeChains.push(chain);
  }

  if (level === 6) {
    score += levels[currentDifficulty].points;
    scoreDisplay.textContent = score;
  }

  cell.onmouseover = () => {
    cell.tooltipTimer = setTimeout(() => {
      tooltip.innerHTML = `
        <img src="assets/evolutions/${chain.tooltip}" alt="${chain.name}" style="max-width: 120px;">
        <strong>${chain.name}</strong><br>
        <em>${chain.description}</em><hr>
        ${chain.steps.map(s => `• ${s.description}`).join('<br>')}
      `;
      const rect = cell.getBoundingClientRect();
      tooltip.style.left = `${rect.left + window.scrollX}px`;
      tooltip.style.top = `${rect.top + window.scrollY - 140}px`;
      tooltip.classList.remove('hidden');
    }, 3000);
  };

  cell.onmouseout = () => {
    clearTimeout(cell.tooltipTimer);
    tooltip.classList.add('hidden');
  };
}

function placeRandomTechnologies(amount = 1) {
  for (let i = 0; i < amount; i++) {
    placeRandomTechnology();
  }
}

function startTimer() {
  if (timerId) clearInterval(timerId);
  
  timerId = setInterval(() => {
    timeLeft--;
    const minutes = Math.floor(timeLeft / 60).toString().padStart(2, '0');
    const seconds = (timeLeft % 60).toString().padStart(2, '0');
    timerDisplay.textContent = `${minutes}:${seconds}`;

    if (timeLeft <= 0) {
      clearInterval(timerId);
      finalScoreSpan.textContent = score;
      gameOverModal.classList.remove('hidden');
    }

    closeModalBtn.addEventListener('click', () => {
      gameOverModal.classList.add('hidden');
    });
  }, 1000);
}

function addDragDropHandlers(cell) {
  cell.addEventListener('dragstart', (e) => {
    e.dataTransfer.setData('text/plain', cell.dataset.index);
  });

  cell.addEventListener('dragover', (e) => e.preventDefault());

  cell.addEventListener('drop', (e) => {
    e.preventDefault();
    const fromIndex = parseInt(e.dataTransfer.getData('text/plain'));
    const fromCell = cells[fromIndex];
    const toCell = cell;

    if (fromCell === toCell) return;

    const fromLevel = parseInt(fromCell.dataset.level);
    const toLevel = parseInt(toCell.dataset.level);
    const fromChain = fromCell.dataset.chainId;
    const toChain = toCell.dataset.chainId;

    if (fromLevel && toLevel && 
        fromLevel === toLevel && 
        fromChain === toChain) {
      const chain = activeChains.find(c => c.name === fromChain);
      const nextLevel = fromLevel + 1;
      
      renderTechInCell(toCell, nextLevel, chain);
      fromCell.dataset.level = '';
      fromCell.innerHTML = '';
      placeRandomTechnology();
    }
  });
}