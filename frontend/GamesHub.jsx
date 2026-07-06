import { useState, useEffect, useRef, useCallback } from 'react';

const API_BASE = 'https://penflow.xpertcreation.com/api/games';

function getAuthToken() {
  return localStorage.getItem('token') || '';
}

function authHeaders() {
  const token = getAuthToken();
  return { 'Content-Type': 'application/json', ...(token ? { Authorization: `Token ${token}` } : {}) };
}

const colors = {
  bg: '#F7F5F0', surface: '#fff', border: '#E3E1D9', text: '#1F1E1B',
  textMuted: '#5F5E5A', primary: '#0F6E56', primaryBg: '#E1F5EE', danger: '#A32D2D',
};

async function submitScore(game, score) {
  try {
    const res = await fetch(`${API_BASE}/submit/`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ game, score }) });
    if (res.ok) return await res.json();
  } catch (e) {}
  return null;
}

function GamesHelpModal({ onClose }) {
  const sectionStyle = { marginBottom: 16 };
  const headingStyle = { fontSize: 15, fontWeight: 600, margin: '0 0 6px' };
  const textStyle = { fontSize: 13, color: '#3A3935', lineHeight: 1.5, margin: '0 0 4px' };
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '20px 12px', overflowY: 'auto' }} onClick={onClose}>
      <div style={{ background: '#fff', borderRadius: 16, maxWidth: 560, width: '100%', padding: '1.5rem', marginTop: 20 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: 19 }}>How Xpert Games works</h2>
          <button onClick={onClose} style={{ border: 'none', background: 'transparent', fontSize: 20, cursor: 'pointer', color: colors.textMuted }}>✕</button>
        </div>
        <div style={sectionStyle}><p style={headingStyle}>🐍 Snake</p><p style={textStyle}>Arrow keys or swipe to move. Eat the food, don't hit yourself or the wall.</p></div>
        <div style={sectionStyle}><p style={headingStyle}>🧱 Tetris</p><p style={textStyle}>Arrow keys: left/right move, down = soft drop, up = rotate. Clear full lines to score.</p></div>
        <div style={sectionStyle}><p style={headingStyle}>🏃 Platformer</p><p style={textStyle}>Arrow keys to move, space/up to jump. Collect all coins before time runs out.</p></div>
        <div style={sectionStyle}><p style={headingStyle}>🥊 Fighter</p><p style={textStyle}>A/D to move, F to punch, G to kick. Reduce the opponent's health to zero.</p></div>
        <div style={sectionStyle}><p style={headingStyle}>🃏 UNO</p><p style={textStyle}>Play a card matching the color or number on top. Use Wild cards anytime. First to empty their hand wins.</p></div>
        <p style={{ fontSize: 12, color: colors.textMuted, marginTop: 12 }}>Scores save to your personal best and a public leaderboard per game - no Pi payment involved, just for bragging rights! 🏆</p>
        <button onClick={onClose} style={{ width: '100%', padding: '10px', fontSize: 14, fontWeight: 500, border: 'none', borderRadius: 8, background: colors.primary, color: '#fff', cursor: 'pointer', marginTop: 12 }}>Got it</button>
      </div>
    </div>
  );
}

function LeaderboardPanel({ game }) {
  const [board, setBoard] = useState([]);
  const [myBest, setMyBest] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/leaderboard/${game}/`);
      if (res.ok) setBoard((await res.json()).leaderboard);
    } catch (e) {}
    if (getAuthToken()) {
      try {
        const res2 = await fetch(`${API_BASE}/my-bests/`, { headers: authHeaders() });
        if (res2.ok) setMyBest((await res2.json())[game]);
      } catch (e) {}
    }
  }, [game]);

  useEffect(() => { load(); }, [load]);

  return (
    <div style={{ marginTop: 16 }}>
      {myBest !== null && <p style={{ fontSize: 13, color: colors.primary, marginBottom: 8 }}>Your best: <b>{myBest}</b></p>}
      <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>🏆 Leaderboard</p>
      {board.length === 0 ? <p style={{ fontSize: 12, color: colors.textMuted }}>No scores yet - be the first!</p> : (
        board.slice(0, 10).map((b, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0', borderBottom: `0.5px solid ${colors.border}` }}>
            <span>{i + 1}. @{b.username}</span>
            <span style={{ fontWeight: 600 }}>{b.score}</span>
          </div>
        ))
      )}
    </div>
  );
}

// ==================== SNAKE ====================

function SnakeGame() {
  const canvasRef = useRef(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [running, setRunning] = useState(false);
  const stateRef = useRef(null);

  const GRID = 15;
  const CELLS = 20;
  const SIZE = GRID * CELLS;

  const startGame = () => {
    stateRef.current = {
      snake: [{ x: 10, y: 10 }],
      dir: { x: 1, y: 0 },
      nextDir: { x: 1, y: 0 },
      food: { x: 5, y: 5 },
    };
    setScore(0);
    setGameOver(false);
    setRunning(true);
  };

  useEffect(() => {
    if (!running) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    const placeFood = () => {
      const s = stateRef.current;
      let pos;
      do {
        pos = { x: Math.floor(Math.random() * CELLS), y: Math.floor(Math.random() * CELLS) };
      } while (s.snake.some((seg) => seg.x === pos.x && seg.y === pos.y));
      s.food = pos;
    };

    const onKey = (e) => {
      const s = stateRef.current;
      if (!s) return;
      if (e.key === 'ArrowUp' && s.dir.y === 0) s.nextDir = { x: 0, y: -1 };
      if (e.key === 'ArrowDown' && s.dir.y === 0) s.nextDir = { x: 0, y: 1 };
      if (e.key === 'ArrowLeft' && s.dir.x === 0) s.nextDir = { x: -1, y: 0 };
      if (e.key === 'ArrowRight' && s.dir.x === 0) s.nextDir = { x: 1, y: 0 };
    };
    window.addEventListener('keydown', onKey);

    const tick = () => {
      const s = stateRef.current;
      if (!s) return;
      s.dir = s.nextDir;
      const head = { x: s.snake[0].x + s.dir.x, y: s.snake[0].y + s.dir.y };

      if (head.x < 0 || head.x >= CELLS || head.y < 0 || head.y >= CELLS || s.snake.some((seg) => seg.x === head.x && seg.y === head.y)) {
        setRunning(false);
        setGameOver(true);
        submitScore('snake', score);
        return;
      }

      s.snake.unshift(head);
      if (head.x === s.food.x && head.y === s.food.y) {
        setScore((sc) => sc + 10);
        placeFood();
      } else {
        s.snake.pop();
      }

      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = colors.primary;
      s.snake.forEach((seg) => ctx.fillRect(seg.x * GRID, seg.y * GRID, GRID - 1, GRID - 1));
      ctx.fillStyle = colors.danger;
      ctx.fillRect(s.food.x * GRID, s.food.y * GRID, GRID - 1, GRID - 1);
    };

    const interval = setInterval(tick, 110);
    return () => { clearInterval(interval); window.removeEventListener('keydown', onKey); };
  }, [running, score]);

  return (
    <div style={{ textAlign: 'center' }}>
      <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Score: {score}</p>
      <canvas ref={canvasRef} width={SIZE} height={SIZE} style={{ border: `2px solid ${colors.border}`, borderRadius: 8, maxWidth: '100%', touchAction: 'none' }} />
      <div style={{ marginTop: 10 }}>
        {!running && (
          <button onClick={startGame} style={{ padding: '10px 24px', fontSize: 14, fontWeight: 500, border: 'none', borderRadius: 8, background: colors.primary, color: '#fff', cursor: 'pointer' }}>
            {gameOver ? 'Play Again' : 'Start'}
          </button>
        )}
      </div>
      {gameOver && <p style={{ color: colors.danger, marginTop: 8 }}>Game over! Final score: {score}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 50px)', gap: 4, margin: '12px auto 0', width: 160 }}>
        <div />
        <button onTouchStart={() => stateRef.current && stateRef.current.dir.y === 0 && (stateRef.current.nextDir = { x: 0, y: -1 })} style={{ padding: 10 }}>⬆️</button>
        <div />
        <button onTouchStart={() => stateRef.current && stateRef.current.dir.x === 0 && (stateRef.current.nextDir = { x: -1, y: 0 })} style={{ padding: 10 }}>⬅️</button>
        <button onTouchStart={() => stateRef.current && stateRef.current.dir.y === 0 && (stateRef.current.nextDir = { x: 0, y: 1 })} style={{ padding: 10 }}>⬇️</button>
        <button onTouchStart={() => stateRef.current && stateRef.current.dir.x === 0 && (stateRef.current.nextDir = { x: 1, y: 0 })} style={{ padding: 10 }}>➡️</button>
      </div>
      <LeaderboardPanel game="snake" />
    </div>
  );
}
// ==================== TETRIS ====================

const TETROMINOES = {
  I: [[1, 1, 1, 1]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1]],
  S: [[0, 1, 1], [1, 1, 0]],
  Z: [[1, 1, 0], [0, 1, 1]],
  J: [[1, 0, 0], [1, 1, 1]],
  L: [[0, 0, 1], [1, 1, 1]],
};
const TETRO_COLORS = { I: '#0EA5E9', O: '#F2C879', T: '#A855F7', S: '#22C55E', Z: '#EF4444', J: '#3B82F6', L: '#F97316' };
const TETRO_KEYS = Object.keys(TETROMINOES);

function rotateMatrix(m) {
  const rows = m.length, cols = m[0].length;
  const result = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) result[c][rows - 1 - r] = m[r][c];
  return result;
}

function mulberry32(seed) {
  let s = seed;
  return function () {
    s |= 0; s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GAME_API_BASE = 'https://penflow.xpertcreation.com/api/games';
const WS_BASE = 'wss://penflow.xpertcreation.com';

function TetrisEngine({ seeded, rngRef, onLinesChange, onToppedOut, opponentPanel }) {
  const canvasRef = useRef(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [running, setRunning] = useState(true);
  const stateRef = useRef(null);

  const COLS = 10, ROWS = 18, CELL = 16;

  const nextRandom = () => (seeded && rngRef.current ? rngRef.current() : Math.random());

  const spawnPiece = () => {
    const key = TETRO_KEYS[Math.floor(nextRandom() * TETRO_KEYS.length)];
    return { key, shape: TETROMINOES[key], x: Math.floor(COLS / 2) - 1, y: 0 };
  };

  const collides = (grid, piece, ox = 0, oy = 0) => {
    for (let r = 0; r < piece.shape.length; r++) {
      for (let c = 0; c < piece.shape[r].length; c++) {
        if (!piece.shape[r][c]) continue;
        const x = piece.x + c + ox, y = piece.y + r + oy;
        if (x < 0 || x >= COLS || y >= ROWS) return true;
        if (y >= 0 && grid[y][x]) return true;
      }
    }
    return false;
  };

  useEffect(() => {
    stateRef.current = {
      grid: Array.from({ length: ROWS }, () => Array(COLS).fill(null)),
      current: spawnPiece(),
      linesCleared: 0,
    };
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    const onKey = (e) => {
      const s = stateRef.current;
      if (!s || gameOver) return;
      if (e.key === 'ArrowLeft' && !collides(s.grid, s.current, -1, 0)) s.current.x -= 1;
      if (e.key === 'ArrowRight' && !collides(s.grid, s.current, 1, 0)) s.current.x += 1;
      if (e.key === 'ArrowDown' && !collides(s.grid, s.current, 0, 1)) s.current.y += 1;
      if (e.key === 'ArrowUp') {
        const rotated = { ...s.current, shape: rotateMatrix(s.current.shape) };
        if (!collides(s.grid, rotated)) s.current = rotated;
      }
    };
    window.addEventListener('keydown', onKey);

    const lockPiece = (s) => {
      s.current.shape.forEach((row, r) => row.forEach((v, c) => {
        if (v && s.current.y + r >= 0) s.grid[s.current.y + r][s.current.x + c] = s.current.key;
      }));
      let cleared = 0;
      s.grid = s.grid.filter((row) => {
        if (row.every((cell) => cell)) { cleared++; return false; }
        return true;
      });
      while (s.grid.length < ROWS) s.grid.unshift(Array(COLS).fill(null));
      if (cleared) {
        s.linesCleared += cleared;
        setScore((sc) => { const ns = sc + cleared * 100; onLinesChange && onLinesChange(s.linesCleared, ns); return ns; });
      }
      s.current = spawnPiece();
      if (collides(s.grid, s.current)) {
        setRunning(false);
        setGameOver(true);
        onToppedOut && onToppedOut();
      }
    };

    const draw = (s) => {
      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
      s.grid.forEach((row, r) => row.forEach((cell, c) => {
        if (cell) { ctx.fillStyle = TETRO_COLORS[cell]; ctx.fillRect(c * CELL, r * CELL, CELL - 1, CELL - 1); }
      }));
      ctx.fillStyle = TETRO_COLORS[s.current.key];
      s.current.shape.forEach((row, r) => row.forEach((v, c) => {
        if (v) ctx.fillRect((s.current.x + c) * CELL, (s.current.y + r) * CELL, CELL - 1, CELL - 1);
      }));
    };

    const interval = setInterval(() => {
      const s = stateRef.current;
      if (!s || gameOver) return;
      if (!collides(s.grid, s.current, 0, 1)) {
        s.current.y += 1;
      } else {
        lockPiece(s);
      }
      draw(s);
    }, 500);

    draw(stateRef.current);
    return () => { clearInterval(interval); window.removeEventListener('keydown', onKey); };
  }, [gameOver]);

  const touchMove = (dx, dy, rotate) => {
    const s = stateRef.current;
    if (!s || gameOver) return;
    if (rotate) {
      const r = { ...s.current, shape: rotateMatrix(s.current.shape) };
      if (!collides(s.grid, r)) s.current = r;
    } else if (!collides(s.grid, s.current, dx, dy)) {
      s.current.x += dx; s.current.y += dy;
    }
  };

  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', gap: 16, justifyContent: 'center', alignItems: 'flex-start' }}>
        <div>
          <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Score: {score}</p>
          <canvas ref={canvasRef} width={COLS * CELL} height={ROWS * CELL} style={{ border: `2px solid ${colors.border}`, borderRadius: 8, background: colors.bg }} />
        </div>
        {opponentPanel}
      </div>
      {gameOver && <p style={{ color: colors.danger, marginTop: 8 }}>Game over! Final score: {score}</p>}
      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 12 }}>
        <button onTouchStart={() => touchMove(-1, 0)} style={{ padding: '10px 14px' }}>⬅️</button>
        <button onTouchStart={() => touchMove(0, 0, true)} style={{ padding: '10px 14px' }}>🔄</button>
        <button onTouchStart={() => touchMove(1, 0)} style={{ padding: '10px 14px' }}>➡️</button>
        <button onTouchStart={() => touchMove(0, 1)} style={{ padding: '10px 14px' }}>⬇️</button>
      </div>
    </div>
  );
}

function TetrisSinglePlayer() {
  const rngRef = useRef(null);
  const finalScoreRef = useRef(0);
  return (
    <TetrisEngine
      seeded={false}
      rngRef={rngRef}
      onLinesChange={(lines, sc) => { finalScoreRef.current = sc; }}
      onToppedOut={() => submitScore('tetris', finalScoreRef.current)}
    />
  );
}

function TetrisMultiplayer({ onExit }) {
  const [phase, setPhase] = useState('lobby'); // lobby | waiting | matched | playing | done
  const [opponent, setOpponent] = useState('');
  const [seed, setSeed] = useState(null);
  const [room, setRoom] = useState('');
  const [myLines, setMyLines] = useState(0);
  const [oppLines, setOppLines] = useState(0);
  const [result, setResult] = useState('');
  const wsRef = useRef(null);
  const rngRef = useRef(null);
  const pollRef = useRef(null);
  const finalScoreRef = useRef(0);

  const findMatch = async () => {
    setPhase('waiting');
    const poll = async () => {
      try {
        const res = await fetch(`${GAME_API_BASE}/find-match/`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ game: 'tetris' }) });
        const data = await res.json();
        if (data.matched) {
          clearInterval(pollRef.current);
          setOpponent(data.opponent);
          setSeed(data.seed);
          setRoom(data.room);
          rngRef.current = mulberry32(data.seed);
          setPhase('matched');
          connectWs(data.room);
          setTimeout(() => setPhase('playing'), 2000);
        }
      } catch (e) {}
    };
    poll();
    pollRef.current = setInterval(poll, 1500);
  };

  const cancelSearch = async () => {
    clearInterval(pollRef.current);
    await fetch(`${GAME_API_BASE}/cancel-match/`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ game: 'tetris' }) });
    setPhase('lobby');
  };

  const connectWs = (roomName) => {
    const token = getAuthToken();
    const myUsername = localStorage.getItem('username') || '';
    const ws = new WebSocket(`${WS_BASE}/ws/game/${roomName}/?token=${token}`);
    ws.onmessage = (e) => {
      const data = JSON.parse(e.data);
      if (data.username === myUsername) return; // ignore echo of our own messages
      if (data.type === 'lines_update') setOppLines(data.lines);
      if (data.type === 'topped_out') { setResult('win'); setPhase('done'); submitScore('tetris', finalScoreRef.current); }
      if (data.type === 'player_left' && data.username !== myUsername) {
        setResult('win');
        setPhase((p) => (p === 'playing' ? 'done' : p));
        submitScore('tetris', finalScoreRef.current);
      }
    };
    wsRef.current = ws;
    wsRef.current.myUsername = myUsername;
  };

  useEffect(() => () => { clearInterval(pollRef.current); wsRef.current && wsRef.current.close(); }, []);

  const handleLinesChange = (lines, sc) => {
    setMyLines(lines);
    finalScoreRef.current = sc;
    if (wsRef.current && wsRef.current.readyState === 1) wsRef.current.send(JSON.stringify({ type: 'lines_update', lines, username: wsRef.current.myUsername }));
  };

  const handleToppedOut = () => {
    if (wsRef.current && wsRef.current.readyState === 1) wsRef.current.send(JSON.stringify({ type: 'topped_out', username: wsRef.current.myUsername }));
    setResult('lose');
    setPhase('done');
    submitScore('tetris', finalScoreRef.current);
  };

  if (phase === 'lobby') {
    return (
      <div style={{ textAlign: 'center', padding: '2rem 0' }}>
        <p style={{ fontSize: 14, color: colors.textMuted, marginBottom: 16 }}>Race another player - same pieces, first to top out loses!</p>
        <button onClick={findMatch} style={{ padding: '10px 24px', fontSize: 14, fontWeight: 500, border: 'none', borderRadius: 8, background: colors.primary, color: '#fff', cursor: 'pointer' }}>🔍 Find Opponent</button>
      </div>
    );
  }

  if (phase === 'waiting') {
    return (
      <div style={{ textAlign: 'center', padding: '2rem 0' }}>
        <p style={{ fontSize: 14, marginBottom: 12 }}>⏳ Waiting for an opponent...</p>
        <button onClick={cancelSearch} style={{ padding: '8px 20px', fontSize: 13, border: `0.5px solid ${colors.border}`, borderRadius: 8, background: '#fff', cursor: 'pointer' }}>Cancel</button>
      </div>
    );
  }

  if (phase === 'matched') {
    return (
      <div style={{ textAlign: 'center', padding: '2rem 0' }}>
        <p style={{ fontSize: 16, fontWeight: 600, color: colors.primary }}>Opponent found: @{opponent}!</p>
        <p style={{ fontSize: 13, color: colors.textMuted, marginTop: 8 }}>Starting in a moment...</p>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div style={{ textAlign: 'center', padding: '2rem 0' }}>
        <p style={{ fontSize: 18, fontWeight: 600, color: result === 'win' ? colors.primary : colors.danger, marginBottom: 12 }}>
          {result === 'win' ? `🎉 You beat @${opponent}!` : `@${opponent} topped out first - you lost this round.`}
        </p>
        <button onClick={() => { setPhase('lobby'); setMyLines(0); setOppLines(0); }} style={{ padding: '10px 24px', fontSize: 14, border: 'none', borderRadius: 8, background: colors.primary, color: '#fff', cursor: 'pointer' }}>Play Again</button>
      </div>
    );
  }

  // playing
  return (
    <TetrisEngine
      seeded={true}
      rngRef={rngRef}
      onLinesChange={handleLinesChange}
      onToppedOut={handleToppedOut}
      opponentPanel={
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>@{opponent}</p>
          <div style={{ width: 60, height: 18 * 16, border: `2px solid ${colors.border}`, borderRadius: 8, background: colors.bg, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: 4 }}>
            <div style={{ width: '100%', height: `${Math.min(100, oppLines * 8)}%`, background: colors.danger, borderRadius: 4 }} />
          </div>
          <p style={{ fontSize: 11, color: colors.textMuted, marginTop: 4 }}>{oppLines} lines</p>
        </div>
      }
    />
  );
}

function TetrisGame() {
  const [mode, setMode] = useState(null);

  if (!mode) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem 0' }}>
        <p style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>🧱 Tetris</p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button onClick={() => setMode('single')} style={{ padding: '10px 20px', fontSize: 14, fontWeight: 500, border: 'none', borderRadius: 8, background: colors.primary, color: '#fff', cursor: 'pointer' }}>🎮 Single Player</button>
          <button onClick={() => setMode('multi')} style={{ padding: '10px 20px', fontSize: 14, fontWeight: 500, border: 'none', borderRadius: 8, background: '#1D4ED8', color: '#fff', cursor: 'pointer' }}>🌐 Multiplayer</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <button onClick={() => setMode(null)} style={{ fontSize: 12, color: colors.primary, background: 'none', border: 'none', cursor: 'pointer', marginBottom: 10 }}>← Back to mode select</button>
      {mode === 'single' ? <TetrisSinglePlayer /> : <TetrisMultiplayer />}
      <LeaderboardPanel game="tetris" />
    </div>
  );
}
// ==================== PLATFORMER ====================

function PlatformerGame() {
  const canvasRef = useRef(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [running, setRunning] = useState(false);
  const [won, setWon] = useState(false);
  const stateRef = useRef(null);
  const keysRef = useRef({});

  const W = 320, H = 240;

  const buildLevel = () => ({
    player: { x: 20, y: 180, vx: 0, vy: 0, w: 16, h: 20, onGround: false },
    platforms: [
      { x: 0, y: 220, w: 320, h: 20 },
      { x: 60, y: 170, w: 60, h: 10 },
      { x: 160, y: 140, w: 60, h: 10 },
      { x: 240, y: 100, w: 60, h: 10 },
      { x: 40, y: 90, w: 60, h: 10 },
    ],
    coins: [
      { x: 80, y: 150, taken: false }, { x: 180, y: 120, taken: false },
      { x: 260, y: 80, taken: false }, { x: 60, y: 70, taken: false },
    ],
    timeLeft: 30000,
  });

  const startGame = () => {
    stateRef.current = buildLevel();
    setScore(0);
    setGameOver(false);
    setWon(false);
    setRunning(true);
  };

  useEffect(() => {
    if (!running) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    const onKeyDown = (e) => { keysRef.current[e.key] = true; };
    const onKeyUp = (e) => { keysRef.current[e.key] = false; };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let lastTime = performance.now();
    let raf;

    const loop = (now) => {
      const dt = now - lastTime;
      lastTime = now;
      const s = stateRef.current;
      if (!s) return;

      s.timeLeft -= dt;
      if (s.timeLeft <= 0) {
        setRunning(false);
        setGameOver(true);
        submitScore('platformer', score);
        return;
      }

      const p = s.player;
      if (keysRef.current['ArrowLeft']) p.vx = -2;
      else if (keysRef.current['ArrowRight']) p.vx = 2;
      else p.vx = 0;

      if ((keysRef.current['ArrowUp'] || keysRef.current[' ']) && p.onGround) {
        p.vy = -6.5;
        p.onGround = false;
      }

      p.vy += 0.3; // gravity
      p.x += p.vx;
      p.y += p.vy;
      p.onGround = false;

      s.platforms.forEach((plat) => {
        if (p.x + p.w > plat.x && p.x < plat.x + plat.w && p.y + p.h > plat.y && p.y + p.h < plat.y + plat.h + p.vy + 1 && p.vy >= 0) {
          p.y = plat.y - p.h;
          p.vy = 0;
          p.onGround = true;
        }
      });

      if (p.x < 0) p.x = 0;
      if (p.x + p.w > W) p.x = W - p.w;
      if (p.y > H) { p.x = 20; p.y = 180; p.vy = 0; }

      s.coins.forEach((coin) => {
        if (!coin.taken && Math.abs(p.x - coin.x) < 14 && Math.abs(p.y - coin.y) < 14) {
          coin.taken = true;
          setScore((sc) => sc + 25);
        }
      });

      if (s.coins.every((c) => c.taken)) {
        setRunning(false);
        setGameOver(true);
        setWon(true);
        submitScore('platformer', score + 100);
        return;
      }

      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#8B6F47';
      s.platforms.forEach((plat) => ctx.fillRect(plat.x, plat.y, plat.w, plat.h));
      ctx.fillStyle = '#F2C879';
      s.coins.forEach((coin) => { if (!coin.taken) { ctx.beginPath(); ctx.arc(coin.x, coin.y, 6, 0, Math.PI * 2); ctx.fill(); } });
      ctx.fillStyle = colors.primary;
      ctx.fillRect(p.x, p.y, p.w, p.h);

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [running, score]);

  return (
    <div style={{ textAlign: 'center' }}>
      <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Score: {score} · Collect all coins!</p>
      <canvas ref={canvasRef} width={W} height={H} style={{ border: `2px solid ${colors.border}`, borderRadius: 8, maxWidth: '100%', background: colors.bg }} />
      <div style={{ marginTop: 10 }}>
        {!running && (
          <button onClick={startGame} style={{ padding: '10px 24px', fontSize: 14, fontWeight: 500, border: 'none', borderRadius: 8, background: colors.primary, color: '#fff', cursor: 'pointer' }}>
            {gameOver ? 'Play Again' : 'Start'}
          </button>
        )}
      </div>
      {gameOver && <p style={{ color: won ? colors.primary : colors.danger, marginTop: 8 }}>{won ? 'You collected all coins! 🎉' : "Time's up!"} Score: {score}</p>}
      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 12 }}>
        <button onTouchStart={() => keysRef.current['ArrowLeft'] = true} onTouchEnd={() => keysRef.current['ArrowLeft'] = false} style={{ padding: '10px 14px' }}>⬅️</button>
        <button onTouchStart={() => keysRef.current['ArrowUp'] = true} onTouchEnd={() => keysRef.current['ArrowUp'] = false} style={{ padding: '10px 14px' }}>⬆️ Jump</button>
        <button onTouchStart={() => keysRef.current['ArrowRight'] = true} onTouchEnd={() => keysRef.current['ArrowRight'] = false} style={{ padding: '10px 14px' }}>➡️</button>
      </div>
      <LeaderboardPanel game="platformer" />
    </div>
  );
}
// ==================== FIGHTER ====================

function FighterGame() {
  const canvasRef = useRef(null);
  const [gameOver, setGameOver] = useState(false);
  const [running, setRunning] = useState(false);
  const [won, setWon] = useState(false);
  const [hp, setHp] = useState({ player: 100, ai: 100 });
  const stateRef = useRef(null);
  const keysRef = useRef({});

  const W = 320, H = 180;
  const GROUND = H - 30;

  const startGame = () => {
    stateRef.current = {
      player: { x: 40, y: GROUND, hp: 100, facing: 1, attackCooldown: 0, attackType: null, attackFrame: 0 },
      ai: { x: W - 60, y: GROUND, hp: 100, facing: -1, attackCooldown: 0, attackType: null, attackFrame: 0, aiTimer: 0 },
    };
    setHp({ player: 100, ai: 100 });
    setGameOver(false);
    setWon(false);
    setRunning(true);
  };

  useEffect(() => {
    if (!running) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    const onKeyDown = (e) => { keysRef.current[e.key.toLowerCase()] = true; };
    const onKeyUp = (e) => { keysRef.current[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const dist = (a, b) => Math.abs(a.x - b.x);

    const tryAttack = (attacker, defender, type) => {
      if (attacker.attackCooldown > 0) return;
      const range = type === 'punch' ? 30 : 40;
      const damage = type === 'punch' ? 6 : 10;
      attacker.attackType = type;
      attacker.attackFrame = 10;
      attacker.attackCooldown = type === 'punch' ? 20 : 35;
      if (dist(attacker, defender) < range) {
        defender.hp = Math.max(0, defender.hp - damage);
      }
    };

    let raf;
    const loop = () => {
      const s = stateRef.current;
      if (!s) return;
      const p = s.player, a = s.ai;

      if (keysRef.current['a']) { p.x -= 2; p.facing = -1; }
      if (keysRef.current['d']) { p.x += 2; p.facing = 1; }
      p.x = Math.max(10, Math.min(W - 30, p.x));

      if (p.attackCooldown > 0) p.attackCooldown--;
      if (p.attackFrame > 0) p.attackFrame--;
      if (keysRef.current['f']) tryAttack(p, a, 'punch');
      if (keysRef.current['g']) tryAttack(p, a, 'kick');

      // Simple AI
      a.aiTimer--;
      if (a.aiTimer <= 0) {
        a.aiTimer = 20 + Math.random() * 20;
        const d = dist(a, p);
        if (d > 35) {
          a.x += a.x > p.x ? -1.5 : 1.5;
        } else if (Math.random() > 0.4) {
          tryAttack(a, p, Math.random() > 0.5 ? 'punch' : 'kick');
        }
      }
      a.facing = a.x > p.x ? -1 : 1;
      a.x = Math.max(10, Math.min(W - 30, a.x));
      if (a.attackCooldown > 0) a.attackCooldown--;
      if (a.attackFrame > 0) a.attackFrame--;

      setHp({ player: p.hp, ai: a.hp });

      if (p.hp <= 0 || a.hp <= 0) {
        setRunning(false);
        setGameOver(true);
        const playerWon = a.hp <= 0 && p.hp > 0;
        setWon(playerWon);
        submitScore('fighter', playerWon ? 100 : 10);
        return;
      }

      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#8B6F47';
      ctx.fillRect(0, GROUND + 20, W, 10);

      const drawFighter = (f, color) => {
        ctx.fillStyle = color;
        ctx.fillRect(f.x, f.y - 20, 20, 40);
        if (f.attackFrame > 0) {
          ctx.fillStyle = f.attackType === 'punch' ? '#F2C879' : '#EF4444';
          const ax = f.facing === 1 ? f.x + 20 : f.x - 15;
          ctx.fillRect(ax, f.y - 10, 15, 8);
        }
      };
      drawFighter(p, colors.primary);
      drawFighter(a, colors.danger);

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [running]);

  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', maxWidth: W, margin: '0 auto 6px' }}>
        <div style={{ flex: 1, marginRight: 8 }}>
          <p style={{ fontSize: 11, margin: '0 0 2px' }}>You</p>
          <div style={{ background: '#F1EFE8', borderRadius: 6, height: 10, overflow: 'hidden' }}><div style={{ width: `${hp.player}%`, background: colors.primary, height: '100%' }} /></div>
        </div>
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 11, margin: '0 0 2px' }}>Opponent</p>
          <div style={{ background: '#F1EFE8', borderRadius: 6, height: 10, overflow: 'hidden' }}><div style={{ width: `${hp.ai}%`, background: colors.danger, height: '100%', marginLeft: 'auto' }} /></div>
        </div>
      </div>
      <canvas ref={canvasRef} width={W} height={H} style={{ border: `2px solid ${colors.border}`, borderRadius: 8, maxWidth: '100%', background: colors.bg }} />
      <div style={{ marginTop: 10 }}>
        {!running && (
          <button onClick={startGame} style={{ padding: '10px 24px', fontSize: 14, fontWeight: 500, border: 'none', borderRadius: 8, background: colors.primary, color: '#fff', cursor: 'pointer' }}>
            {gameOver ? 'Play Again' : 'Start'}
          </button>
        )}
      </div>
      {gameOver && <p style={{ color: won ? colors.primary : colors.danger, marginTop: 8 }}>{won ? 'You won! 🥊' : 'You lost!'}</p>}
      <p style={{ fontSize: 11, color: colors.textMuted, marginTop: 8 }}>A/D move · F punch · G kick</p>
      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 10, flexWrap: 'wrap' }}>
        <button onTouchStart={() => keysRef.current['a'] = true} onTouchEnd={() => keysRef.current['a'] = false} style={{ padding: '10px 14px' }}>⬅️</button>
        <button onTouchStart={() => keysRef.current['d'] = true} onTouchEnd={() => keysRef.current['d'] = false} style={{ padding: '10px 14px' }}>➡️</button>
        <button onTouchStart={() => keysRef.current['f'] = true} onTouchEnd={() => keysRef.current['f'] = false} style={{ padding: '10px 14px' }}>👊 Punch</button>
        <button onTouchStart={() => keysRef.current['g'] = true} onTouchEnd={() => keysRef.current['g'] = false} style={{ padding: '10px 14px' }}>🦵 Kick</button>
      </div>
      <LeaderboardPanel game="fighter" />
    </div>
  );
}
// ==================== UNO ====================

const UNO_COLORS = ['red', 'yellow', 'green', 'blue'];
const UNO_COLOR_HEX = { red: '#EF4444', yellow: '#F2C879', green: '#22C55E', blue: '#3B82F6', wild: '#374151' };

function buildUnoDeck() {
  const deck = [];
  UNO_COLORS.forEach((color) => {
    deck.push({ color, value: '0' });
    for (let n = 1; n <= 9; n++) { deck.push({ color, value: String(n) }); deck.push({ color, value: String(n) }); }
    ['skip', 'reverse', 'draw2'].forEach((v) => { deck.push({ color, value: v }); deck.push({ color, value: v }); });
  });
  for (let i = 0; i < 4; i++) { deck.push({ color: 'wild', value: 'wild' }); deck.push({ color: 'wild', value: 'wild_draw4' }); }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function unoCardLabel(card) {
  const labels = { skip: '🚫', reverse: '🔄', draw2: '+2', wild: '★', wild_draw4: '+4' };
  return labels[card.value] || card.value;
}

function UnoCard({ card, onClick, small }) {
  const size = small ? { w: 34, h: 48, fs: 14 } : { w: 46, h: 66, fs: 18 };
  return (
    <div onClick={onClick} style={{
      width: size.w, height: size.h, borderRadius: 8, background: UNO_COLOR_HEX[card.color] || '#374151',
      color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontWeight: 700, fontSize: size.fs, cursor: onClick ? 'pointer' : 'default',
      border: '2px solid rgba(255,255,255,0.5)', flexShrink: 0, boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
    }}>
      {unoCardLabel(card)}
    </div>
  );
}

function UnoGame() {
  const [state, setState] = useState(null);
  const [running, setRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [won, setWon] = useState(false);
  const [pickingColor, setPickingColor] = useState(null);
  const [msg, setMsg] = useState('');

  const startGame = () => {
    const deck = buildUnoDeck();
    const playerHand = deck.splice(0, 7);
    const aiHand = deck.splice(0, 7);
    let discard = [];
    while (deck.length) {
      const c = deck.shift();
      if (!isNaN(parseInt(c.value, 10)) && c.color !== 'wild') { discard = [c]; break; }
      deck.push(c);
    }
    setState({ playerHand, aiHand, drawPile: deck, discardPile: discard, currentColor: discard[0].color, turn: 'player' });
    setGameOver(false);
    setWon(false);
    setMsg('');
    setRunning(true);
  };

  const canPlay = (card, s) => {
    const top = s.discardPile[s.discardPile.length - 1];
    if (card.color === 'wild') return true;
    return card.color === s.currentColor || card.value === top.value;
  };

  const drawCards = (n, s) => {
    const drawn = [];
    for (let i = 0; i < n; i++) {
      if (s.drawPile.length === 0) break;
      drawn.push(s.drawPile.shift());
    }
    return drawn;
  };

  const applyCardEffect = (card, s, playerIsActor) => {
    let nextTurn = playerIsActor ? 'ai' : 'player';
    if (card.value === 'skip' || card.value === 'reverse') {
      nextTurn = playerIsActor ? 'player' : 'ai';
    } else if (card.value === 'draw2') {
      const target = playerIsActor ? 'aiHand' : 'playerHand';
      s[target] = [...s[target], ...drawCards(2, s)];
      nextTurn = playerIsActor ? 'player' : 'ai';
    } else if (card.value === 'wild_draw4') {
      const target = playerIsActor ? 'aiHand' : 'playerHand';
      s[target] = [...s[target], ...drawCards(4, s)];
      nextTurn = playerIsActor ? 'player' : 'ai';
    }
    return nextTurn;
  };

  const playPlayerCard = (index, chosenColor) => {
    setState((prev) => {
      const s = { ...prev, playerHand: [...prev.playerHand], discardPile: [...prev.discardPile] };
      const card = s.playerHand[index];
      if (!canPlay(card, s)) { setMsg("That card doesn't match."); return prev; }

      s.playerHand.splice(index, 1);
      s.discardPile.push(card);
      s.currentColor = card.color === 'wild' ? (chosenColor || 'red') : card.color;
      setMsg('');

      if (s.playerHand.length === 0) {
        setRunning(false); setGameOver(true); setWon(true);
        submitScore('uno', 100);
        return s;
      }

      s.turn = applyCardEffect(card, s, true);
      return s;
    });
  };

  const drawPlayerCard = () => {
    setState((prev) => {
      const s = { ...prev, playerHand: [...prev.playerHand] };
      s.playerHand.push(...drawCards(1, s));
      s.turn = 'ai';
      return s;
    });
  };

  // AI turn effect
  useEffect(() => {
    if (!running || !state || state.turn !== 'ai') return;
    const timer = setTimeout(() => {
      setState((prev) => {
        const s = { ...prev, aiHand: [...prev.aiHand], discardPile: [...prev.discardPile] };
        const playableIdx = s.aiHand.findIndex((c) => canPlay(c, s));

        if (playableIdx === -1) {
          s.aiHand.push(...drawCards(1, s));
          s.turn = 'player';
          return s;
        }

        const card = s.aiHand[playableIdx];
        s.aiHand.splice(playableIdx, 1);
        s.discardPile.push(card);

        if (card.color === 'wild') {
          const counts = {};
          s.aiHand.forEach((c) => { if (c.color !== 'wild') counts[c.color] = (counts[c.color] || 0) + 1; });
          const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
          s.currentColor = best ? best[0] : UNO_COLORS[Math.floor(Math.random() * 4)];
        } else {
          s.currentColor = card.color;
        }

        if (s.aiHand.length === 0) {
          setRunning(false); setGameOver(true); setWon(false);
          submitScore('uno', 10);
          return s;
        }

        s.turn = applyCardEffect(card, s, false);
        return s;
      });
    }, 900);
    return () => clearTimeout(timer);
  }, [state, running]);

  const handleCardClick = (index) => {
    if (!state || state.turn !== 'player') return;
    const card = state.playerHand[index];
    if (!canPlay(card, state)) { setMsg("That card doesn't match."); return; }
    if (card.color === 'wild') {
      setPickingColor(index);
    } else {
      playPlayerCard(index);
    }
  };

  const topCard = state?.discardPile[state.discardPile.length - 1];

  return (
    <div style={{ textAlign: 'center' }}>
      {!running && !state && (
        <button onClick={startGame} style={{ padding: '10px 24px', fontSize: 14, fontWeight: 500, border: 'none', borderRadius: 8, background: colors.primary, color: '#fff', cursor: 'pointer' }}>Start</button>
      )}

      {state && (
        <>
          <p style={{ fontSize: 12, color: colors.textMuted, marginBottom: 8 }}>AI's hand: {state.aiHand.length} cards</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 4, marginBottom: 8 }}>
            {state.aiHand.map((_, i) => <div key={i} style={{ width: 24, height: 34, borderRadius: 6, background: '#374151' }} />)}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, margin: '16px 0' }}>
            {topCard && <UnoCard card={{ ...topCard, color: state.currentColor === topCard.color ? topCard.color : state.currentColor }} />}
            <div onClick={running && state.turn === 'player' ? drawPlayerCard : undefined} style={{ width: 46, height: 66, borderRadius: 8, background: '#8B6F47', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 11, cursor: running && state.turn === 'player' ? 'pointer' : 'default', border: '2px solid rgba(255,255,255,0.5)' }}>
              Draw<br />({state.drawPile.length})
            </div>
          </div>

          <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>{running ? (state.turn === 'player' ? 'Your turn' : "AI's turn...") : ''}</p>
          {msg && <p style={{ fontSize: 12, color: colors.danger, marginBottom: 8 }}>{msg}</p>}

          {pickingColor !== null && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 10 }}>
              {UNO_COLORS.map((c) => (
                <div key={c} onClick={() => { playPlayerCard(pickingColor, c); setPickingColor(null); }} style={{ width: 36, height: 36, borderRadius: '50%', background: UNO_COLOR_HEX[c], cursor: 'pointer', border: '2px solid #fff', boxShadow: '0 0 0 1px #ccc' }} />
              ))}
            </div>
          )}

          <p style={{ fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>Your hand:</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 4, flexWrap: 'wrap', marginBottom: 12 }}>
            {state.playerHand.map((c, i) => <UnoCard key={i} card={c} onClick={() => handleCardClick(i)} />)}
          </div>
        </>
      )}

      {gameOver && (
        <>
          <p style={{ color: won ? colors.primary : colors.danger, marginTop: 8, fontWeight: 600 }}>{won ? 'You won! 🃏' : 'AI won this round.'}</p>
          <button onClick={startGame} style={{ padding: '10px 24px', fontSize: 14, fontWeight: 500, border: 'none', borderRadius: 8, background: colors.primary, color: '#fff', cursor: 'pointer', marginTop: 8 }}>Play Again</button>
        </>
      )}
      <LeaderboardPanel game="uno" />
    </div>
  );
}

// ==================== MAIN HUB ====================

const GAMES_LIST = [
  { key: 'snake', label: '🐍 Snake', color: '#0F6E56' },
  { key: 'tetris', label: '🧱 Tetris', color: '#0EA5E9' },
  { key: 'platformer', label: '🏃 Platformer', color: '#8B6F47' },
  { key: 'fighter', label: '🥊 Fighter', color: '#A32D2D' },
  { key: 'uno', label: '🃏 UNO', color: '#22C55E' },
];

export default function GamesHub() {
  const [activeGame, setActiveGame] = useState(null);
  const [showHelp, setShowHelp] = useState(false);

  const renderGame = () => {
    switch (activeGame) {
      case 'snake': return <SnakeGame />;
      case 'tetris': return <TetrisGame />;
      case 'platformer': return <PlatformerGame />;
      case 'fighter': return <FighterGame />;
      case 'uno': return <UnoGame />;
      default: return null;
    }
  };

  return (
    <div style={{ maxWidth: 700, margin: '0 auto', padding: '1.5rem', fontFamily: 'sans-serif', background: colors.bg, minHeight: '100vh' }}>
      {showHelp && <GamesHelpModal onClose={() => setShowHelp(false)} />}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: 22, margin: '0 0 4px' }}>🎮 Xpert Games</h1>
          <p style={{ fontSize: 13, color: colors.textMuted, margin: '0 0 1rem' }}>Free arcade games - compete on the leaderboard, no Pi needed.</p>
        </div>
        <button onClick={() => setShowHelp(true)} style={{ padding: '6px 14px', fontSize: 13, fontWeight: 500, border: `0.5px solid ${colors.border}`, borderRadius: 20, background: '#fff', cursor: 'pointer', flexShrink: 0 }}>❓ How it works</button>
      </div>

      {!activeGame ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12, marginTop: '1rem' }}>
          {GAMES_LIST.map((g) => (
            <div key={g.key} onClick={() => setActiveGame(g.key)} style={{ background: colors.surface, border: `0.5px solid ${colors.border}`, borderRadius: 12, padding: '1.5rem 1rem', textAlign: 'center', cursor: 'pointer' }}>
              <p style={{ fontSize: 28, margin: '0 0 8px' }}>{g.label.split(' ')[0]}</p>
              <p style={{ fontSize: 13, fontWeight: 500, margin: 0 }}>{g.label.split(' ').slice(1).join(' ')}</p>
            </div>
          ))}
        </div>
      ) : (
        <div>
          <button onClick={() => setActiveGame(null)} style={{ fontSize: 13, color: colors.primary, background: 'none', border: 'none', cursor: 'pointer', marginBottom: 12 }}>← Back to arcade</button>
          {renderGame()}
        </div>
      )}
    </div>
  );
}
