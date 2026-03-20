let startTime =  null;
let currentPuzzle = null;
let cellStates = []; // empty

const gridEl = document.getElementById("grid");
const resetBtn = document.getElementById("resetBtn");
const newBtn = document.getElementById("newBtn");
const statusEl = document.getElementById("status");

function initPuzzle(puzzle) {
    currentPuzzle = puzzle;
    const { size, regions, regionColors } = puzzle;
    gridEl.style.gridTemplateColumns = `repeat(${size}, 40px)`;
    gridEl.innerHTML = "";
    cellStates = [];
    
    for (let r = 0; r < size; r++) {
        cellStates[r] = [];
        for (let c = 0; c < size; c++) {
            const cell = document.createElement("div");
            cell.className = "cell";
            cell.dataset.row = r;
            cell.dataset.col = c;
            const regionId = regions[r][c];
            const bg = regionColors[regionId] || "#ffffff";
            cell.style.backgroundColor = bg;
            
            cell.addEventListener("click", () => {
                cycleCellState(r, c, cell);
            })
            gridEl.appendChild(cell);
            cellStates[r][c] = "empty";
        }
        clearStatus();
    }
}

function cycleCellState(row, col, cellEl) {
    const current = cellStates[row][col];
    let next;
    if (current === "empty") {
        next = "x";
    } else if (current === "x") {
        next = "crown";
    } else {
        next = "empty";
    }
    cellStates[row][col] = next;
    renderCellState(cellEl, next);
    checkSolution();
}

function renderCellState(cellEl, state) {
    cellEl.classList.remove("mark-x", "crown", "invalid");
    cellEl.textContent = "";
    if (state === "x") {
        cellEl.textContent = "X";
    } else if (state === "crown") {
        cellEl.classList.add("crown");
        cellEl.textContent = "👑";
    }
}

function resetBoard() {
    const cells = gridEl.querySelectorAll(".cell");
    cells.forEach((cell) => {
        const r = Number(cell.dataset.row);
        const c = Number(cell.dataset.col);
        cellStates[r][c] = "empty";
        renderCellState(cell, "empty");
    });
    clearStatus();
}

function clearStatus() {
    statusEl.textContent = "";
    statusEl.className = "";
    gridEl.querySelectorAll(".cell").forEach((cell) => {
        cell.classList.remove("invalid");
    });
}

function getCrownsFromBoard() {
    const crowns = [];
    const size = currentPuzzle.size;
    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            if (cellStates[r][c] === "crown") {
                crowns.push( { row: r, col: c})
            }
        }
    }
    return crowns;
}

function checkSolution() {
    clearStatus();
    const size = currentPuzzle.size;
    const { regions, crowns: solutionCrowns } = currentPuzzle;
    const crowns = getCrownsFromBoard();
    const cells = gridEl.querySelectorAll(".cell");
    const markInvalid = (row, col) => {
        const selector = `.cell[data-row="${row}"][data-col="${col}"]`;
        const cell = gridEl.querySelector(selector);
        if (cell) cell.classList.add("invalid");
    };
    
    let isValid = true;
    let message = "";
    
    // 1. Number of crowns
    if (crowns.length !== solutionCrowns.length) {
        isValid = false;
        message = `You placed ${crowns.length} crowns out of ${solutionCrowns.length}.`;
        statusEl.className = "info";
    }
    // 2. One crown per row & column
    const rowCount = Array(size).fill(0);
    const colCount = Array(size).fill(0);
    crowns.forEach((q) => {
        rowCount[q.row]++;
        colCount[q.col]++;
    });
    
    for (let i = 0; i < size; i++) {
        if (rowCount[i] > 1) {
            isValid = false;
            for (let c = 0; c < size; c++) {
                if (cellStates[i][c] === "crown") markInvalid(i, c);
            }
        }
        if (colCount[i] > 1) {
            isValid = false;
            for (let r = 0; r < size; r++) {
                if (cellStatus[r][i] === "crown") markInvalid(r, i);
            }
        }
    }
    // 3. One crown per region
    const regionMap = {};
    crowns.forEach((q) => {
       const regionId = regions[q.row][q.col];
        regionMap[regionId] = (regionMap[regionId] || 0) + 1;
    });
    
    Object.keys(regionMap).forEach((regionId) => {
       if (regionMap[regionId] > 1) {
           isValid = false;
           for (let r = 0; r < size; r++) {
               for (let c = 0; c < size; c++) {
                   if (regions[r][c] === regionId && cellStates[r][c] === "crowns") {
                       markInvalid(r, c);
                   }
               }
           }
       } 
    });
    // 4. Crowns cannot touch (including diagonals)
    const directions = [
        [-1, 0], [1, 0], [0, -1], [0, 1],
        [-1, -1], [-1, 1], [1, -1], [1, 1]
    ];
    crowns.forEach((q) => {
        directions.forEach(([dr, dc]) => {
            const nr = q.row + dr;
            const nc = q.col + dc;
            if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
                if (cellStates[nr][nc] === "crown") {
                    isValid = false;
                    markInvalid(q.row, q.col);
                    markInvalid(nr, nc);
                }
            }
        });
    });
    // 5. Match against provided solution
    if (isValid) {
        const solutionSet = new Set(
            solutionCrowns.map((q) => `${q.row},${q.col}`)
        );
        const userSet = new Set(
            crowns.map((q) => `${q.row},${q.col}`)
        );
        if (solutionSet.size !== userSet.size) {
            isValid = false;
        } else {
            for (const pos of solutionSet) {
                if (!userSet.has(pos)) {
                    isValid = false;
                    break;
                }
            }
        }
        if (!isValid && !message) {
            message = "The placement foollows some rules but does not match the solution.";
            statusEl.className = "error";
        }
    }
    
    if (isValid) {
        const elapsedSeconds = Math.floor((Date.now() - startTime) / 1000);
        statusEl.textContent = `Correct! You solved the puzzle in ${elapsedSeconds} seconds.`;
        statusEl.className = "success";
    } else {
        if (!message) {
            message = "There are rule violations. Red-highlighted crowns are in conflict.";
            statusEl.className = "error";
        }
        statusEl.textContent = message;
    }
}

function generateRandomRegions(regionCount = 9) {
    const size = 9;
    const regions = Array.from({ length: size }, () => Array(size).fill(null));

    // 1. Pick unique random seeds
    const used = new Set();
    const seeds = [];
    while (seeds.length < regionCount) {
        const r = Math.floor(Math.random() * size);
        const c = Math.floor(Math.random() * size);
        const key = r * size + c;
        if (!used.has(key)) {
            used.add(key);
            seeds.push({ r, c });
        }
    }

    // 2. Region IDs
    const regionIds = Array.from({ length: regionCount }, (_, i) =>
        String.fromCharCode(65 + i)
    );

    // 3. Assign seeds
    seeds.forEach((s, i) => {
        regions[s.r][s.c] = regionIds[i];
    });

    // 4. Global frontier
    const frontier = new Set();

    function neighbors(r, c) {
        return [
            [r - 1, c],
            [r + 1, c],
            [r, c - 1],
            [r, c + 1]
        ].filter(([nr, nc]) => nr >= 0 && nr < size && nc >= 0 && nc < size);
    }

    function addFrontier(r, c) {
        for (const [nr, nc] of neighbors(r, c)) {
            if (regions[nr][nc] === null) {
                frontier.add(nr * size + nc);
            }
        }
    }

    seeds.forEach(s => addFrontier(s.r, s.c));

    let assigned = regionCount;

    // 5. Grow until full
    while (assigned < size * size) {
        if (frontier.size === 0) {
            throw new Error("Unexpected: frontier empty");
        }

        const arr = Array.from(frontier);
        const key = arr[Math.floor(Math.random() * arr.length)];
        frontier.delete(key);

        const r = (key / size) | 0;
        const c = key % size;

        if (regions[r][c] !== null) continue;

        // Determine which region to attach to
        const adj = new Set();
        for (const [nr, nc] of neighbors(r, c)) {
            const rid = regions[nr][nc];
            if (rid !== null) adj.add(rid);
        }

        if (adj.size === 0) {
            // Not ready yet — put it back
            frontier.add(key);
            continue;
        }

        const chosenId = Array.from(adj)[Math.floor(Math.random() * adj.size)];
        regions[r][c] = chosenId;
        assigned++;

        addFrontier(r, c);
    }

    return regions;
}

function solveCrowns(regions) {
    const size = 9;
    const solutions = [];
    const usedCols = new Set();
    const usedRegions = new Set();
    const crowns = [];
    
    function touchesAnotherCrown(r, c) {
        return crowns.some(q =>
            Math.abs(q.row - r) <= 1 &&
            Math.abs(q.col - c) <= 1
        );
    }
    
    function backtrack(row) {
        if (solutions.length > 1) return;
        if (row === size) {
            solutions.push([...crowns]);
            return;
        }
        for (let col = 0; col < size; col++) {
            const region = regions[row][col];
            
            if (usedCols.has(col)) continue;
            if (usedRegions.has(region)) continue;
            if (touchesAnotherCrown(row,col)) continue;
            
            crowns.push({ row, col });
            usedCols.add(col);
            usedRegions.add(region);
            backtrack(row + 1);
            crowns.pop();
            usedCols.delete(col);
            usedRegions.delete(region);
            if (solutions.length > 1) return;
        }
    }
    backtrack (0);
    return solutions.length;
}

function generateUniqueCrownsPuzzle() {
    while (true) {
        const regions = generateRandomRegions();
        const count = solveCrowns(regions);
        
        if (count === 1) {
            const size = 9;
            const usedCols = new Set();
            const usedRegions = new Set();
            const crowns = [];
            let solution = null;
            
            function touches(r, c) {
                return crowns.some(q =>
                    Math.abs(q.row - r) <= 1 &&
                    Math.abs(q.col - c) <= 1
                );
            }
            
            function backtrack(row) {
                if (solution) return;
                if (row === size) {
                    solution = [...crowns];
                    return;
                }
                for (let col = 0; col < size; col++) {
                    const region = regions[row][col];
                    if (usedCols.has(col)) continue;
                    if (usedRegions.has(region)) continue;
                    if (touches(row, col)) continue;
                    crowns.push({ row, col });
                    usedCols.add(col);
                    usedRegions.add(region);
                    backtrack(row + 1);
                    crowns.pop();
                    usedCols.delete(col);
                    usedRegions.delete(region);
                }
            }
            backtrack(0);
            const regionColors = {
                A: "#f7d6d6",
                B: "#f7e6d6",
                C: "#eef7d6",
                D: "#d6f7d6",
                E: "#d6f7ee",
                F: "#d6e6f7",
                G: "#d6d6f7",
                H: "#e6d6f7",
                I: "#f7d6ee"
            };
            startTime = Date.now();
            return {
                size: 9,
                regions,
                regionColors,
                crowns: solution
            };
        }
    }
}

function newPuzzle() {
    let newPuzzle = generateUniqueCrownsPuzzle();
    initPuzzle(newPuzzle);
}

resetBtn.addEventListener("click", resetBoard);
newBtn.addEventListener("click", newPuzzle);

newPuzzle();
