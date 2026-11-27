"use client";
import { useState } from "react";

type Player = "melon" | "pine";
type Cell = Player | null;
type Score = Record<Player | "draw", number>;

const PLAYERS: Record<Player, { emoji: string; name: string }> = {
  melon: { emoji: "🍉", name: "Watermelon" },
  pine: { emoji: "🍍", name: "Pineapple" },
};

const LINES: number[][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function getWinner(board: Cell[]): { player: Player; line: number[] } | null {
  for (const line of LINES) {
    const [a, b, c] = line;
    const mark = board[a];
    if (mark && mark === board[b] && mark === board[c]) return { player: mark, line };
  }
  return null;
}

// Cell centre on a 300x300 grid (each cell is 100x100)
const centre = (i: number) => ({ x: (i % 3) * 100 + 50, y: Math.floor(i / 3) * 100 + 50 });

// A slash from point a to point b, stretched a bit past both ends
function slashPath(ax: number, ay: number, bx: number, by: number, ext = 40) {
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const ux = (bx - ax) / len;
  const uy = (by - ay) / len;
  return { x1: ax - ux * ext, y1: ay - uy * ext, x2: bx + ux * ext, y2: by + uy * ext };
}

export default function Home() {
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<Player>("melon");
  const [score, setScore] = useState<Score>({ melon: 0, pine: 0, draw: 0 });
  const [round, setRound] = useState(0); // restarts the ninja animation each game

  const result = getWinner(board);
  const isDraw = !result && board.every(Boolean);
  const over = Boolean(result) || isDraw;

  function play(i: number) {
    if (board[i] || over) return;
    const next = board.slice();
    next[i] = turn;
    setBoard(next);

    const w = getWinner(next);
    if (w) setScore((s) => ({ ...s, [w.player]: s[w.player] + 1 }));
    else if (next.every(Boolean)) setScore((s) => ({ ...s, draw: s.draw + 1 }));
    else setTurn(turn === "melon" ? "pine" : "melon");
  }

  function newGame() {
    setBoard(Array(9).fill(null));
    setRound((r) => r + 1);
    if (result) setTurn(result.player === "melon" ? "pine" : "melon"); // loser starts
  }

  let status: string;
  if (result) status = `${PLAYERS[result.player].emoji} ${PLAYERS[result.player].name} wins! Sliced!`;
  else if (isDraw) status = "🥷 Draw. The ninja is not amused.";
  else status = `${PLAYERS[turn].emoji} ${PLAYERS[turn].name}'s turn`;

  // Slash geometry
  let winSlash = null;
  let winDirection = "";
  if (result) {
    const s = centre(result.line[0]);
    const e = centre(result.line[2]);
    winSlash = slashPath(s.x, s.y, e.x, e.y);
    const dx = e.x - s.x;
    const dy = e.y - s.y;
    if (dx === 0) winDirection = "cut-vertical";
    else if (dy === 0) winDirection = "cut-horizontal";
    else if (dx * dy > 0) winDirection = "cut-diagonal-down";
    else winDirection = "cut-diagonal-up";
  }
  const drawA = slashPath(0, 0, 300, 300, 20);
  const drawB = slashPath(300, 0, 0, 300, 20);

  return (
    <main className={`wrap ${over ? "game-over" : ""}`}>
      <div className="ninja-chase" aria-hidden="true">
        <span className="chase-ninja runner"><span className="chase-art" /></span>
        <span className="chase-ninja chaser"><span className="chase-art" /></span>
      </div>
      <h1>Fruit Ninja Tic-Tac-Toe</h1>
      <p className="sub">Three in a row, and the ninja slices it.</p>

      <section className="scores" aria-label="Scoreboard">
        <div className="score melon"><span>🍉</span><b>{score.melon}</b><small>wins</small></div>
        <div className="score draw"><span>🥷</span><b>{score.draw}</b><small>draws</small></div>
        <div className="score pine"><span>🍍</span><b>{score.pine}</b><small>wins</small></div>
      </section>

      <p className={`status ${result ? result.player : ""}`} role="status" aria-live="polite">
        {status}
      </p>

      <div className="stage">
        <div className={`board ${isDraw ? "cut" : ""}`} role="grid" aria-label="Tic-tac-toe board">
          {board.map((cell, i) => {
            const win = result?.line.includes(i);
            return (
              <button
                key={i}
                className={`cell ${win ? `win ${winDirection}` : ""}`}
                onClick={() => play(i)}
                disabled={Boolean(cell) || over}
                aria-label={cell ? `Square ${i + 1}: ${PLAYERS[cell].name}` : `Square ${i + 1}: empty`}
              >
                {cell && (
                  <span className="mark">
                    {win ? (
                      <>
                        <span className="half a">{PLAYERS[cell].emoji}</span>
                        <span className="half b">{PLAYERS[cell].emoji}</span>
                      </>
                    ) : (
                      PLAYERS[cell].emoji
                    )}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {over && (
          <div className="fx" key={round} aria-hidden="true">
            <svg viewBox="0 0 300 300" className="slashes">
              {winSlash && <line {...winSlash} pathLength={1} className="slash win-slash" />}
              {isDraw && (
                <>
                  <line {...drawA} pathLength={1} className="slash draw-a" />
                  <line {...drawB} pathLength={1} className="slash draw-b" />
                </>
              )}
            </svg>
            <span className="ninja idle-ninja" />
            {result && <span className="ninja win-ninja" />}
            {isDraw && <span className="ninja mad-ninja" />}
          </div>
        )}
      </div>

      <button className="new" onClick={newGame}>New game</button>
    </main>
  );
}
