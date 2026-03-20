console.log("gen1");
class SudokuPuzzle {
  cells = [[]];
}
class SudokuPuzzleCell {
  row = 0;
  col = 0;
  group = 0;
  value = 0;
  hiddenValue = 0;
}
console.log("gen2");

function makeEmptyPuzzle() {
  const p = new SudokuPuzzle();
  p.cells = new Array();
  for (row = 0; row < 9; row++) {
    p.cells[row] = new Array();
    for (col = 0; col <9; col++) {
      let cell = new SudokuPuzzleCell();
      cell.row = row;
      cell.col = col;
      cell.group = groupIndex(row, col);
      cell.value = 0;
      cell.hiddenValue = 0;
      p.cells[row][col] = cell;
    }
  }
  return p;
}

function groupIndex(row, col) {
  let group = Math.floor(row / 3) * 3 + Math.floor(col / 3);
  return group;
}

function puzzleToGrid(puzzle) {
  var grid = [];
  for (let row = 0; row < 9; row++) {
    grid[row] = [];
    for (let col = 0; col < 9; col++) {
      grid[row][col] = puzzle.cells[row][col].value;
    }
  }
  return grid;
}

function writeGridToPuzzle(grid, puzzle) {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      puzzle.cells[row][col].value = grid[row][col];
    }
  }
}

function cloneGrid(grid) {
  return grid.map(row => row.slice());
}
console.log("gen3");

function shuffle(arr) {
  // go through arr from end to start, and swap each indexed value
  // with a random other indexed value;
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    // use tuples to swap!
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function isSafe(grid, row, col, value) {
  // check if adding value to the grid at row/col violates sudoku rules
  for (let i = 0; i < 9; i++) {
    // check if value is already in column;
    if (grid[row][i] === value) return false;
    // check if value is already in row;
    if (grid[i][col] === value) return false;
  }
  // check if value is in group
  const gr = Math.floor(row / 3) * 3;
  const gc = Math.floor(col / 3) * 3;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (grid[gr + r][gc + c] === value) return false;
    }
  }
  return true;
}

function findEmptyCell(grid) {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (grid[row][col] === 0) return[row, col];
    }
  }
  return null;
}
console.log("gen4");

function fillGridRandomly(grid) {
  const empty = findEmptyCell(grid);
  if (!empty) return true; // couldn't find an empty; puzzle is done.
  const [row, col] = empty;

  const nums = shuffle([1,2,3,4,5,6,7,8,9]);
  for (const num of nums) {
    if (isSafe(grid, row, col, num)) {
      grid[row][col] = num;
      if (fillGridRandomly(grid)) return true;
      grid[row][col] = 0;
    }
  }
  return false;
}

function countSolutions(grid, limit = 2) {
  let count = 0;
  let dfs = () => {
    if (count >= limit) return; // no need to go further if already beyond limit
    const empty = findEmptyCell(grid);
    if (!empty) {
      count++;
      return;
    }
    const[row, col] = empty;

    const candidates = [];
    for (let n = 1; n <= 9; n++) {
      if (isSafe(grid, row, col, n)) candidates.push(n);
    }
    for (const n of candidates) {
      grid[row][col] = n;
      dfs();
      grid[row][col] = 0;
      if (count >= limit) return; // no need to go further if already beyond limit
    }
  }
  dfs();
  return count;
}

function rotationalSymmetryPair(row, col) {
  return [8 - row, 8 - col];
}

function generateSolvedPuzzle() {
  const puzzle = makeEmptyPuzzle();
  const grid = puzzleToGrid(puzzle);
  if (!fillGridRandomly(grid)) {
    throw new Error("Failed to generate a solved grid");
  }
  writeGridToPuzzle(grid, puzzle);
  return puzzle;
}
console.log("gen5");

function carvedPuzzle(solvedPuzzle, {clues = 30, symmetry = 'rotational', maxAttempts = 5000 } = {}) {
  if (clues < 17) clues = 17; // lower limit of clues to make a puzzle with a unique solution
  if (clues > 81) clues = 81; // 81 is a fully filled Sudoku, more is impossible
  const working = cloneGrid(puzzleToGrid(solvedPuzzle));
  let filled = 81;

  const positions = [];
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      positions.push([row, col]);
    }
  }
  shuffle(positions);
  
  let attempts = 0;
  const removed = new Set();

  const shouldStop = () => ((filled <= clues) || (attempts >= maxAttempts));
  while (!shouldStop() && positions.length) {
    attempts++;
    const [row, col] = positions.pop();
    const key = `${row},${col}`;
    if (removed.has(key)) continue;

    const rowColValue = working[row][col];
    if (rowColValue === 0) continue; // already empty;

    let pairs = [[row, col]];

    if (symmetry == 'rotational') {
      const [rrow, rcol] = rotationalSymmetryPair(row, col);
      const symmKey = `${rrow},${rcol}`;
      if (!(rrow === row && rcol === col)) {
         pairs = [[row, col], [rrow, rcol]];
      }
    }

    const prevVals = pairs.map(([prevrow, prevcol]) => working[prevrow][prevcol]);
    pairs.forEach(([prevrow, prevcol]) => (working[prevrow][prevcol] = 0));
    const count = countSolutions(working, 2);
    if (count === 1) {
      pairs.forEach(([prevrow, prevcol]) => {
        removed.add(`${prevrow},${prevcol}`);
      });
      filled -= pairs.length;
      if (filled < clues) {
      }
    } else {
      for (let i = 0; i < pairs.length; i++) {
        const [prevrow, prevcol] = pairs[i];
        working[prevrow][prevcol] = prevVals[i];
      }
    }
  }

  const puzzle = makeEmptyPuzzle();
  writeGridToPuzzle(working, puzzle);
  for (prevrow = 0; prevrow < solvedPuzzle.cells.length; prevrow++) {
    for (prevcol = 0; prevcol < solvedPuzzle.cells.length; prevcol++) {
      solvedCel = solvedPuzzle.cells[prevrow][prevcol].value;
      puzzle.cells[prevrow][prevcol].hiddenValue = solvedCel;
    }
  }
  return puzzle;
}

console.log("gen6");

function generateSudoku({ clues = 30, symmetry = "rotational", maxAttempts = 5000 } = {}) {
  const solved = generateSolvedPuzzle();
  const puzzle = carvedPuzzle(solved, { clues, symmetry, maxAttempts });
  return puzzle;
}

function hasUniqueSolution(puzzle) {
  const grid = puzzleToGrid(puzzle);
  return countSoutions(grid, 2) === 1;
}

function isSolvedValid(puzzle) {
  const grid = puzzleToGrid(puzzle);
  for (let i = 0; i < 9; i++) {
    const row = new Set();
    const col = new Set();
    for (let j = 0; j < 9; j++) {
      const rv = grid[i][j], cv = grid[j][i];
      if (rv < 1 || rv > 9 || row.has(rv)) return false;
      if (cv < 1 || cv > 9 || col.has(cv)) return false;
      row.add(rv);
      col.add(cv);
    }
  }
  for (let br = 0; br < 3; br++) {
    for (let bc = 0; vc < 3; bc++) {
      const seen = new Set();
      for (let rr = 0; rr < 3; rr++) {
        for (let cc = 0; cc < 3; cc++) {
          const v = grid[br * 3 + rr][bc * 3 + cc];
          if (v < 1 || v > 9 || seen.has(v)) return false;
          seen.add(v)
        }
      }
    }
  }
  return true;
}
console.log("gen7");
