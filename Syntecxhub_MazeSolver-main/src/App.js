import { useState, useCallback, useRef } from "react";

const ROWS = 20;
const COLS = 30;

const CELL = { EMPTY: 0, WALL: 1, START: 2, GOAL: 3, PATH: 4, VISITED: 5, FRONTIER: 6 };

const createGrid = () =>
  Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, c) => CELL.EMPTY)
  );

function heuristic(a, b) {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
}

function astar(grid, start, goal) {
  const key = (r, c) => `${r},${c}`;
  const openSet = new Map();
  const gScore = {};
  const fScore = {};
  const cameFrom = {};
  const visited = new Set();

  const startKey = key(...start);
  gScore[startKey] = 0;
  fScore[startKey] = heuristic(start, goal);
  openSet.set(startKey, start);

  const visitedOrder = [];
  const frontierOrder = [];

  while (openSet.size > 0) {
    let current = null;
    let currentKey = null;
    let lowestF = Infinity;

    for (const [k, node] of openSet) {
      if ((fScore[k] ?? Infinity) < lowestF) {
        lowestF = fScore[k];
        current = node;
        currentKey = k;
      }
    }

    if (current[0] === goal[0] && current[1] === goal[1]) {
      const path = [];
      let cur = currentKey;
      while (cameFrom[cur]) {
        const [r, c] = cur.split(",").map(Number);
        path.unshift([r, c]);
        cur = cameFrom[cur];
      }
      path.unshift(start);
      return { path, visited: visitedOrder, frontier: frontierOrder };
    }

    openSet.delete(currentKey);
    visited.add(currentKey);
    visitedOrder.push(current);

    const [r, c] = current;
    const neighbors = [
      [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]
    ];

    for (const [nr, nc] of neighbors) {
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
      if (grid[nr][nc] === CELL.WALL) continue;
      const nk = key(nr, nc);
      if (visited.has(nk)) continue;

      const tentativeG = (gScore[currentKey] ?? Infinity) + 1;
      if (tentativeG < (gScore[nk] ?? Infinity)) {
        cameFrom[nk] = currentKey;
        gScore[nk] = tentativeG;
        fScore[nk] = tentativeG + heuristic([nr, nc], goal);
        if (!openSet.has(nk)) {
          openSet.set(nk, [nr, nc]);
          frontierOrder.push([nr, nc]);
        }
      }
    }
  }

  return { path: null, visited: visitedOrder, frontier: frontierOrder };
}

const PRESET_MAZES = {
  simple: () => {
    const g = createGrid();
    [[2,5],[2,6],[2,7],[2,8],[2,9],[3,9],[4,9],[5,9],[6,9],[6,8],[6,7],[6,6],[6,5],[7,5],[8,5],[9,5],[10,5],[10,6],[10,7],[10,8],[10,9],[10,10],[10,11],[10,12]].forEach(([r,c])=>g[r][c]=CELL.WALL);
    return g;
  },
  spiral: () => {
    const g = createGrid();
    for(let c=3;c<25;c++) g[3][c]=CELL.WALL;
    for(let r=3;r<15;r++) g[r][25]=CELL.WALL;
    for(let c=6;c<25;c++) g[15][c]=CELL.WALL;
    for(let r=6;r<15;r++) g[6][6]=CELL.WALL;
    for(let r=6;r<13;r++) g[r][6]=CELL.WALL;
    for(let c=6;c<22;c++) g[12][c]=CELL.WALL;
    return g;
  },
  empty: createGrid,
};

export default function MazeSolver() {
  const [grid, setGrid] = useState(createGrid());
  const [start, setStart] = useState([2, 2]);
  const [goal, setGoal] = useState([17, 27]);
  const [mode, setMode] = useState("wall"); // wall, start, goal
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [animGrid, setAnimGrid] = useState(null);
  const [stats, setStats] = useState(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const animRef = useRef(null);

  const clearAnimation = () => {
    if (animRef.current) clearTimeout(animRef.current);
    setAnimGrid(null);
    setResult(null);
    setStats(null);
    setIsRunning(false);
  };

  const handleCellInteract = useCallback((r, c) => {
    if (isRunning) return;
    clearAnimation();
    if (mode === "start") {
      setStart([r, c]);
    } else if (mode === "goal") {
      setGoal([r, c]);
    } else {
      setGrid(prev => {
        const next = prev.map(row => [...row]);
        if (next[r][c] === CELL.WALL) next[r][c] = CELL.EMPTY;
        else next[r][c] = CELL.WALL;
        return next;
      });
    }
  }, [mode, isRunning]);

  const handleMouseEnter = useCallback((r, c) => {
    if (!isDrawing || isRunning || mode !== "wall") return;
    setGrid(prev => {
      const next = prev.map(row => [...row]);
      next[r][c] = CELL.WALL;
      return next;
    });
  }, [isDrawing, isRunning, mode]);

  const solve = useCallback(() => {
    clearAnimation();
    setIsRunning(true);
    const { path, visited } = astar(grid, start, goal);
    setStats({
      visitedCount: visited.length,
      pathLength: path ? path.length : 0,
      found: !!path,
    });

    const display = grid.map(row => [...row]);
    let i = 0;

    const animate = () => {
      if (i < visited.length) {
        const [r, c] = visited[i];
        if (display[r][c] === CELL.EMPTY) display[r][c] = CELL.VISITED;
        setAnimGrid(display.map(row => [...row]));
        i++;
        animRef.current = setTimeout(animate, 12);
      } else if (path) {
        let j = 0;
        const animPath = () => {
          if (j < path.length) {
            const [r, c] = path[j];
            display[r][c] = CELL.PATH;
            setAnimGrid(display.map(row => [...row]));
            j++;
            animRef.current = setTimeout(animPath, 30);
          } else {
            setResult(path);
            setIsRunning(false);
          }
        };
        animPath();
      } else {
        setResult(null);
        setIsRunning(false);
      }
    };
    animate();
  }, [grid, start, goal]);

  const reset = () => {
    clearAnimation();
    setGrid(createGrid());
  };

  const loadPreset = (name) => {
    clearAnimation();
    setGrid(PRESET_MAZES[name]());
  };

  const displayGrid = animGrid || grid;

  const getCellColor = (r, c) => {
    if (r === start[0] && c === start[1]) return "#00ff88";
    if (r === goal[0] && c === goal[1]) return "#ff4d6d";
    const cell = displayGrid[r][c];
    if (cell === CELL.WALL) return "#1a1a2e";
    if (cell === CELL.PATH) return "#ffd60a";
    if (cell === CELL.VISITED) return "#16213e";
    return "#0d0d1a";
  };

  const getBorder = (r, c) => {
    if (r === start[0] && c === start[1]) return "2px solid #00ff88";
    if (r === goal[0] && c === goal[1]) return "2px solid #ff4d6d";
    const cell = displayGrid[r][c];
    if (cell === CELL.PATH) return "1px solid #ffd60a44";
    return "1px solid #ffffff08";
  };

  return (
    <div style={{
      minHeight: "100vh", background: "#060612",
      fontFamily: "'Space Mono', monospace",
      color: "#e0e0ff", display: "flex", flexDirection: "column",
      alignItems: "center", padding: "20px", userSelect: "none"
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Orbitron:wght@700;900&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: "20px" }}>
        <h1 style={{
          fontFamily: "'Orbitron', sans-serif", fontSize: "28px",
          background: "linear-gradient(90deg, #00ff88, #00bfff, #ff4d6d)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          margin: 0, letterSpacing: "2px"
        }}>A* MAZE SOLVER</h1>
        <p style={{ color: "#6060aa", fontSize: "12px", margin: "4px 0 0" }}>
          SYNTECXHUB · ARTIFICIAL INTELLIGENCE · WEEK 1 · PROJECT 1
        </p>
      </div>

      {/* Stats Bar */}
      <div style={{
        display: "flex", gap: "20px", marginBottom: "16px",
        background: "#0d0d2a", borderRadius: "8px", padding: "10px 20px",
        border: "1px solid #1a1a4a", fontSize: "12px"
      }}>
        {[
          { label: "HEURISTIC", value: "MANHATTAN" },
          { label: "NODES EXPLORED", value: stats ? stats.visitedCount : "—" },
          { label: "PATH LENGTH", value: stats ? (stats.found ? stats.pathLength : "NO PATH") : "—" },
          { label: "STATUS", value: isRunning ? "SEARCHING..." : (stats ? (stats.found ? "PATH FOUND ✓" : "UNREACHABLE ✗") : "READY") }
        ].map(({ label, value }) => (
          <div key={label} style={{ textAlign: "center" }}>
            <div style={{ color: "#404080", fontSize: "10px" }}>{label}</div>
            <div style={{
              color: label === "STATUS" && stats?.found ? "#00ff88" :
                     label === "STATUS" && stats && !stats.found ? "#ff4d6d" : "#00bfff",
              fontWeight: "bold"
            }}>{value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: "20px", alignItems: "flex-start" }}>
        {/* Grid */}
        <div
          style={{ cursor: mode === "wall" ? "crosshair" : "pointer" }}
          onMouseLeave={() => setIsDrawing(false)}
          onMouseUp={() => setIsDrawing(false)}
        >
          {displayGrid.map((row, r) => (
            <div key={r} style={{ display: "flex" }}>
              {row.map((_, c) => (
                <div
                  key={c}
                  style={{
                    width: "22px", height: "22px",
                    background: getCellColor(r, c),
                    border: getBorder(r, c),
                    boxSizing: "border-box",
                    transition: "background 0.08s",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "10px",
                    boxShadow: displayGrid[r][c] === CELL.PATH ? "0 0 4px #ffd60a66" :
                               (r === start[0] && c === start[1]) ? "0 0 8px #00ff8888" :
                               (r === goal[0] && c === goal[1]) ? "0 0 8px #ff4d6d88" : "none"
                  }}
                  onMouseDown={() => { setIsDrawing(true); handleCellInteract(r, c); }}
                  onMouseEnter={() => handleMouseEnter(r, c)}
                >
                  {r === start[0] && c === start[1] && "S"}
                  {r === goal[0] && c === goal[1] && "G"}
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Controls */}
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", minWidth: "180px" }}>
          <div>
            <div style={{ color: "#404080", fontSize: "10px", marginBottom: "8px" }}>DRAW MODE</div>
            {[
              { id: "wall", label: "🧱 Draw Walls", color: "#1a1a2e" },
              { id: "start", label: "🟢 Set Start", color: "#00ff88" },
              { id: "goal", label: "🔴 Set Goal", color: "#ff4d6d" },
            ].map(({ id, label, color }) => (
              <button key={id}
                onClick={() => setMode(id)}
                style={{
                  display: "block", width: "100%", padding: "8px 12px",
                  marginBottom: "6px", borderRadius: "6px", cursor: "pointer",
                  background: mode === id ? color + "33" : "#0d0d2a",
                  border: mode === id ? `1px solid ${color}` : "1px solid #1a1a4a",
                  color: mode === id ? color : "#6060aa", fontSize: "12px",
                  fontFamily: "'Space Mono', monospace", textAlign: "left",
                  transition: "all 0.2s"
                }}>
                {label}
              </button>
            ))}
          </div>

          <div>
            <div style={{ color: "#404080", fontSize: "10px", marginBottom: "8px" }}>PRESETS</div>
            {["simple", "spiral", "empty"].map(name => (
              <button key={name}
                onClick={() => loadPreset(name)}
                disabled={isRunning}
                style={{
                  display: "block", width: "100%", padding: "7px 12px",
                  marginBottom: "5px", borderRadius: "6px", cursor: "pointer",
                  background: "#0d0d2a", border: "1px solid #1a1a4a",
                  color: "#8080cc", fontSize: "11px",
                  fontFamily: "'Space Mono', monospace", textAlign: "left"
                }}>
                {name.toUpperCase()}
              </button>
            ))}
          </div>

          <div>
            <div style={{ color: "#404080", fontSize: "10px", marginBottom: "8px" }}>ACTIONS</div>
            <button
              onClick={solve}
              disabled={isRunning}
              style={{
                display: "block", width: "100%", padding: "10px",
                marginBottom: "8px", borderRadius: "6px", cursor: isRunning ? "not-allowed" : "pointer",
                background: isRunning ? "#0d2a1a" : "linear-gradient(135deg, #00ff8822, #00bfff22)",
                border: "1px solid " + (isRunning ? "#00ff8844" : "#00ff88"),
                color: isRunning ? "#00ff8888" : "#00ff88",
                fontSize: "13px", fontWeight: "bold",
                fontFamily: "'Orbitron', sans-serif",
                letterSpacing: "1px"
              }}>
              {isRunning ? "SOLVING..." : "▶ SOLVE"}
            </button>
            <button
              onClick={reset}
              disabled={isRunning}
              style={{
                display: "block", width: "100%", padding: "8px",
                borderRadius: "6px", cursor: "pointer",
                background: "#0d0d2a", border: "1px solid #1a1a4a",
                color: "#6060aa", fontSize: "11px",
                fontFamily: "'Space Mono', monospace"
              }}>
              CLEAR GRID
            </button>
          </div>

          {/* Legend */}
          <div style={{ marginTop: "8px" }}>
            <div style={{ color: "#404080", fontSize: "10px", marginBottom: "8px" }}>LEGEND</div>
            {[
              { color: "#00ff88", label: "Start (S)" },
              { color: "#ff4d6d", label: "Goal (G)" },
              { color: "#1a1a2e", label: "Wall" },
              { color: "#16213e", label: "Explored" },
              { color: "#ffd60a", label: "Path" },
            ].map(({ color, label }) => (
              <div key={label} style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "5px" }}>
                <div style={{ width: "14px", height: "14px", background: color, borderRadius: "3px", border: `1px solid ${color}44` }} />
                <span style={{ fontSize: "11px", color: "#6060aa" }}>{label}</span>
              </div>
            ))}
          </div>

          <div style={{
            background: "#0d0d2a", border: "1px solid #1a1a4a",
            borderRadius: "8px", padding: "10px", fontSize: "10px",
            color: "#404070", lineHeight: "1.6"
          }}>
            <b style={{ color: "#6060aa" }}>HOW TO USE</b><br/>
            • Drag to draw walls<br/>
            • Set start/goal positions<br/>
            • Click SOLVE to run A*<br/>
            • Watch the search unfold!
          </div>
        </div>
      </div>
    </div>
  );
}
