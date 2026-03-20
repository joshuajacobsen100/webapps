var currentValue = 1;

function drawBoard() {
  var SudokuBoard = document.getElementById("SudokuBoard");
  let sp = document.createElement("div");
  sp.id = "SudokuPuzzle";
  sp.classList.add("SudokuPuzzle");
  SudokuBoard.appendChild(sp);
  for(groupRow = 0; groupRow < 3; groupRow++) {
    let gr = document.createElement("div");
    gr.classList.add("SudokuGroupRow");
    sp.appendChild(gr);
    for(groupCol = 0; groupCol < 3; groupCol++) {
      let gc = document.createElement("div");
      gc.classList.add("SudokuGroup");
      gr.appendChild(gc);
      for(cellrow = 0; cellrow < 3; cellrow++) {
        let row = document.createElement("div");
        row.classList.add("SudokuRow");
        gc.appendChild(row);
        for(cellcol = 0; cellcol < 3; cellcol++) {
          let cell = document.createElement("div");
          cell.classList.add("SudokuCell");
          row.appendChild(cell);
          let track = document.createElement("div");
          track.classList.add("tracking");
          cell.appendChild(track);
          for(trackrow = 0; trackrow < 3; trackrow++) {
            let tr = document.createElement("div");
            tr.classList.add("trackrow");
            track.appendChild(tr);
            for(trackcell = 0; trackcell < 3; trackcell++) {
              let tc = document.createElement("div");
              tc.classList.add("trackcell");
              tc.innerText = trackrow * 3 + trackcell + 1;
              tr.appendChild(tc);
            }
          }
          let sv = document.createElement("div");
          sv.classList.add("SudokuValue");
          cell.appendChild(sv);
        }
      }
    }
  }
  let spick = document.createElement("div");
  spick.classList.add("SudokuPicker");
  SudokuBoard.appendChild(spick);
  let pc = document.createElement("div");
  pc.classList.add("SudokuPick");
  pc.innerText = "";
  spick.appendChild(pc);
  for(trackcell = 0; trackcell < 9; trackcell++) {
    let pc = document.createElement("div");
    pc.classList.add("SudokuPick");
    pc.innerText = trackcell + 1;
    spick.appendChild(pc);
  }

  var counter = 0;
  document.querySelectorAll(".SudokuValue").forEach(el => {
    var group = parseInt(counter / 9);
    var groupsubrow = parseInt((counter - (group * 9)) / 3);
    var groupsubcol = (counter - (group * 9)) % 3;
    var grouprow = parseInt(group / 3);
    var groupcol = group % 3;
    var row = grouprow * 3 + groupsubrow;
    var col = groupcol * 3 + groupsubcol;
    el.id = "r" + row + "c" + col;
    counter++;
  });

  document.querySelectorAll(".trackcell").forEach(el => {
    el.addEventListener("click", () => {
      trackerClick(el);
    });
  });

  document.querySelectorAll(".SudokuPick").forEach(el => {
    el.addEventListener("click", () => {
      pickValueClick(el);
    });
  });

  document.querySelectorAll(".SudokuValue").forEach(el => {
    el.addEventListener("click", () => {
      setValueClick(el);
    });
  });
}

function trackerClick(el) {
  el.classList.toggle("trackstrike");
}

function pickValueClick(el) {
  document.querySelectorAll(".SudokuPick").forEach(el => {
    el.classList.remove("picked");
  });
  el.classList.add("picked");
  currentValue = Number(el.textContent.trim());
}

function setValueClick(el, value = null) {
  value = value == null ? currentValue : value;
  if (el.classList.contains("SudokuValue") && !el.classList.contains("SudokuHint")) {
    if (value == 0) el.innerHTML = "";
    else el.innerHTML = value;
    el.classList.remove("SudokuCorrect");
  }
}

function getValue(row, col) {
  var el = document.getElementById("r" + row + "c" + col);
  return el.innerHTML;
}

function setHint(row, col, value) {
  var el = document.getElementById("r" + row + "c" + col);
  el.innerHTML = value;
  el.classList.add("SudokuHint");
}

function setCorrect(row, col) {
  var el = document.getElementById("r" + row + "c" + col);
  el.classList.add("SudokuCorrect");
}

function clear() {
  document.querySelectorAll(".SudokuValue").forEach(el => {
    el.classList.remove("SudokuHint");
    el.classList.remove("SudokuCorrect");
    setValueClick(el, "");
  });
  document.querySelectorAll(".trackcell").forEach(el => {
    el.classList.remove("trackstrike");
  });
}

function reset() {
  document.querySelectorAll(".SudokuValue").forEach(el => {
    setValueClick(el, "");
    el.classList.remove("SudokuCorrect");
  });
  document.querySelectorAll(".trackcell").forEach(el => {
    el.classList.remove("trackstrike");
  });
}

function readPuzzle(puzzle) {
  for(row = 0; row < puzzle.cells.length; row++) {
    for(col = 0; col < puzzle.cells[row].length; col++) {
      let value = puzzle.cells[row][col].value;
      if (value > 0) setHint(row, col, value);
    }
  }
}

function checkSolution(puzzle) {
  let errors = 0;
  for(row = 0; row < puzzle.cells.length; row++) {
    for(col = 0; col < puzzle.cells[row].length; col++) {
      if (puzzle.cells[row][col].hiddenValue == getValue(row, col)) {
        setCorrect(row,col);
      } else {
        errors++;
      }
    }
  }
}

function showSolution(puzzle) {
  for(row = 0; row < puzzle.cells.length; row++) {
    for(col = 0; col < puzzle.cells[row].length; col++) {
      var el = document.getElementById("r" + row + "c" + col);
      setValueClick(el, puzzle.cells[row][col].hiddenValue);
    }
  }
}

