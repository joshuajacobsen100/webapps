const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status");
const newGameBtn = document.getElementById("newGameBtn");
const widthInput = document.getElementById("widthInput");
const heightInput = document.getElementById("heightInput");
const minesInput = document.getElementById("minesInput");

let timerInterval = null;
let width = 10;
let height = 10;
let mineCount = 15;
let board = [];
let gameOver = false;
let cellsRevealed = 0;

function createBoard() {
    width = Number(widthInput.value);
    height = Number(heightInput.value);
    minesCount = Number(minesInput.value);
    const maxMines = width * height - 1;
    if (minesCount > maxMines) {
        minesCount = maxMines;
        minesInput.value = minesCount;
    }
    board = [];
    gameOver = false;
    cellsRevealed = 0;
    statusEl.textContent = "";
    statusEl.className = "";
    
    // Initialize empty board
    for (let r = 0; r < height; r++) {
        const row = [];
        for (let c = 0; c < width; c++) {
            row.push({
                row: r,
                col: c,
                mine: false,
                revelaed: false,
                flagged: false,
                adjacentMindes: 0,
                element: null
            });
        }
        board.push(row);
    }
    // Place mines randomly
    let placed = 0;
    while (placed < minesCount) {
        const r = Math.floor(Math.random() * height);
        const c = Math.floor(Math.random() * width);
        if (!board[r][c].mine) {
            board[r][c].mine = true;
            placed++;
        }
    }
    // Calculate adjacent mine counts
    for (let r = 0; r < height; r++) {
        for (let c = 0; c < height; c++) {
            board[r][c].adjacentMines = countAdjacentMines(r, c);
        }
    }
    renderBoard();
    startTime = Date.now();
    clearInterval(timerInterval);
    timerInterval = setInterval(updateTimer, 1000);
}

function countAdjacentMines(r, c) {
    let count = 0;
    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < height && nc >= 0 && nc < width) {
                if (board[nr][nc].mine) count++;
            }
        }
    }
    return count;
}

function renderBoard() {
    boardEl.innerHTML = "";
    for (let r = 0; r < height; r++) {
        const rowEl = document.createElement("div");
        rowEl.className = "row";
        for (let c = 0; c < width; c++) {
            const cell = board[r][c];
            const cellEl = document.createElement("div");
            cellEl.className = "cell";
            cellEl.dataset.row = r;
            cellEl.dataset.col = c;
            
            cell.element = cellEl;
            
            cellEl.addEventListener("click", (e) => {
               e.preventDefault();
                handleCellClick(r, c, e);
            });
            
            cellEl.addEventListener("contextmenu", (e) => {
               e.preventDefault();
                toggleFlag(r, c);
            });
            
            rowEl.appendChild(cellEl);
        }
        boardEl.appendChild(rowEl);
    }
}

function handleCellClick(r, c, e) {
    if (gameOver) return;
    if (e.ctrlKey || e.metaKey) {
        toggleFlag(r, c);
        return;
    }
    revealCell(r, c);
    checkWin();
}

function toggleFlag(r, c) {
    if (gameOver) return;
    const cell = board[r][c];
    if (cell.revealed) return;
    cell.flagged = !cell.flagged;
    updateCellElement(cell);
}

function revealCell(r, c) {
    const cell = board[r][c];
    if (cell.revealed || cell.flagged) return;
    cell.revealed = true;
    cellsRevealed++;
    updateCellElement(cell);
    if (cell.mine) {
        gameOver = true;
        revealAllMines();
        clearInterval(timerInterval);
        statusEl.textContent = `Boom! You hit a mine. Time: ${Math.floor((Date.now() - startTime) / 1000)} seconds`;
        statusEl.className = "lose";
        return;
    }
    
    if (cell.adjacentMines === 0) {
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                const nr = r + dr;
                const nc = c + dc;
                if (nr >= 0 && nr < height && nc >= 0 && nc < width) {
                    if (!board[nr][nc].revealed && !board[nr][nc].mine) {
                        revealCell(nr, nc);
                    }
                }
            }
        }
    }
}

function updateCellElement(cell) {
    const el = cell.element;
    el.className = "cell";
    if (cell.revealed) {
        el.classList.add("revealed");
        if (cell.mine) {
            el.classList.add("mine");
            el.textContent = "💣";
        } else if (cell.adjacentMines > 0) {
            el.textContent = cell.adjacentMines;
            el.classList.add(`number-${cell.adjacentMines}`);
        } else {
            el.textContent = "";
        }
    } else if (cell.flagged) {
        el.classList.add("flagged");
        el.textContent = "🏴";
    } else {
        el.textContent = "";
    }
}

function revealAllMines() {
    for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
            const cell = board[r][c];
            if (cell.mine) {
                cell.revealed = true;
                updateCellElement(cell);
            }
        }
    }
}

function checkWin() {
    const totalCells = width * height;
    const nonMineCells = totalCells - minesCount;
    if (!gameOver && cellsRevealed === nonMineCells) {
        gameOver = true;
        clearInterval(timerInterval);
        statusEl.textContent = `You win! All safe cells revealed in ${Math.floor((Date.now() - startTime) / 1000)} seconds.`;
        statusEl.className = "win";
    }
}

function updateTimer() {
    if (!startTime || gameOver) return;
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    statusEl.textContent = `Tiem: ${elapsed} seconds`;
}

newGameBtn.addEventListener("click", () => {
    createBoard();
});

createBoard();
