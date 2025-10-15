// src/App.js
import { useMemo, useState } from "react";
import "./styles.css";

export default function App() {
  const [view, setView] = useState("start");

  const [players, setPlayers] = useState({ left: ["", ""], right: ["", ""] });
  const [firstServe, setFirstServe] = useState("left"); // 'left' | 'right'
  const [score, setScore] = useState({ left: 0, right: 0 });

  const cellToName = useMemo(() => {
    return [
      players.left[0], // 0: 左上 A1
      players.right[0], // 1: 右上 B1
      players.left[1], // 2: 左下 A2
      players.right[1], // 3: 右下 B2
    ];
  }, [players]);

  const [serverTeam, setServerTeam] = useState("left");
  const [serverCell, setServerCell] = useState(2);
  const [serveCount, setServeCount] = useState(0);
  const [isDeuce, setIsDeuce] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState(null);
  const gamePointTarget = 11;

  const onChangePlayer = (side, idx, val) => {
    setPlayers((prev) => {
      const copy = { ...prev, [side]: [...prev[side]] };
      copy[side][idx] = val;
      return copy;
    });
  };

  const validateStart = () => {
    const L = players.left.map((s) => s.trim());
    const R = players.right.map((s) => s.trim());
    return !(L.some((s) => !s) || R.some((s) => !s));
  };

  const initServe = (first) => {
    setServerTeam(first);
    setServerCell(first === "left" ? 2 : 1);
    setServeCount(0);
    setIsDeuce(false);
    // 不動其他狀態
  };

  const startMatch = () => {
    if (!validateStart()) return alert("請完整輸入四位參賽者");
    setScore({ left: 0, right: 0 });
    setGameOver(false);
    setWinner(null);
    initServe(firstServe);
    setView("main");
  };

  const swapPlayersTeamOrder = (team) => {
    setPlayers((prev) => {
      const next = { ...prev };
      const arr = [...next[team]];
      [arr[0], arr[1]] = [arr[1], arr[0]];
      next[team] = arr;
      return next;
    });
  };

  const switchServerTeam = () => {
    swapPlayersTeamOrder(serverTeam);
    const nextTeam = serverTeam === "left" ? "right" : "left";
    setServerTeam(nextTeam);
    setServerCell(nextTeam === "left" ? 2 : 1);
    setServeCount(0);
  };

  const increaseServeCountOrRotate = () => {
    const next = serveCount + 1;
    if (next >= 2) {
      switchServerTeam();
    } else {
      setServeCount(next);
    }
  };

  const reachedDeuce = (s) =>
    s.left >= 10 && s.right >= 10 && s.left === s.right;

  const rotateServerEveryPoint = () => {
    swapPlayersTeamOrder(serverTeam);
    const nextTeam = serverTeam === "left" ? "right" : "left";
    setServerTeam(nextTeam);
    setServerCell(nextTeam === "left" ? 2 : 1);
  };

  const hasWinner = (s) => {
    const max = Math.max(s.left, s.right);
    const min = Math.min(s.left, s.right);
    return max >= gamePointTarget && max - min >= 2;
  };

  const endGame = (winTeam) => {
    setGameOver(true);
    setWinner(winTeam);
  };

  const addPoint = (side) => {
    if (gameOver) return;

    setScore((prev) => {
      const updated = { ...prev, [side]: prev[side] + 1 };

      if (hasWinner(updated)) {
        endGame(updated.left > updated.right ? "left" : "right");
        return updated;
      }

      const nowDeuce = reachedDeuce(updated);
      if (!isDeuce && nowDeuce) setIsDeuce(true);

      if (isDeuce || nowDeuce) {
        rotateServerEveryPoint();
      } else {
        increaseServeCountOrRotate();
      }

      if (hasWinner(updated)) {
        endGame(updated.left > updated.right ? "left" : "right");
      }

      return updated;
    });
  };

  // ========= 新增函式：勝局後左右隊互換，保持「同側先攻」並清空比分 =========
  const swapSidesKeepLeftServing = () => {
    // 將左右隊整列互換
    setPlayers((prev) => ({ left: prev.right, right: prev.left }));
    // 分數清空
    setScore({ left: 0, right: 0 });
    // 保持左側為先攻（你原本固定左下/右上做發球位）
    setFirstServe("left");
    // 重置發球狀態到左側
    setServerTeam("left");
    setServerCell(2);
    setServeCount(0);
    setIsDeuce(false);
    setGameOver(false);
    setWinner(null);
  };
  // ========= 新增函式結束 =========

  return (
    // ========= 新增：safe-app 外層容器保留安全區與 100dvh =========
    <div className="safe-app">
      <div
        className={`page ${
          view === "start" ? "page-portrait" : "page-landscape"
        }`}
      >
        {view === "start" ? (
          <>
            <h1 className="title">桌球雙打 - 啟動</h1>
            <div className="panel">
              <div className="team-col">
                <h2>左隊</h2>
                <input
                  placeholder="左隊 選手1"
                  value={players.left[0]}
                  onChange={(e) => onChangePlayer("left", 0, e.target.value)}
                />
                <input
                  placeholder="左隊 選手2"
                  value={players.left[1]}
                  onChange={(e) => onChangePlayer("left", 1, e.target.value)}
                />
              </div>
              <div className="team-col">
                <h2>右隊</h2>
                <input
                  placeholder="右隊 選手1"
                  value={players.right[0]}
                  onChange={(e) => onChangePlayer("right", 0, e.target.value)}
                />
                <input
                  placeholder="右隊 選手2"
                  value={players.right[1]}
                  onChange={(e) => onChangePlayer("right", 1, e.target.value)}
                />
              </div>
            </div>

            <div className="toggle-row">
              <span>先攻隊伍：</span>
              <div className="toggle" role="group" aria-label="先攻隊伍">
                <button
                  className={`toggle-btn ${
                    firstServe === "left" ? "active" : ""
                  }`}
                  onClick={() => setFirstServe("left")}
                  type="button"
                >
                  左隊
                </button>
                <button
                  className={`toggle-btn ${
                    firstServe === "right" ? "active" : ""
                  }`}
                  onClick={() => setFirstServe("right")}
                  type="button"
                >
                  右隊
                </button>
              </div>
            </div>

            <button className="start-btn" onClick={startMatch}>
              開始比賽
            </button>
          </>
        ) : (
          <>
            <div className="topbar">
              <button onClick={() => setView("start")}>返回</button>
              <div className="serve-info">
                {gameOver
                  ? `　本局勝方：${winner === "left" ? "左隊" : "右隊"}`
                  : ""}
              </div>
            </div>

            {/* ========= 新增：加一層 table-wrap 以固定比例與響應式 ========= */}
            <div className="table-wrap">
              <div className="table-2x2">
                {/* 左上 A1（players.left[0]） */}
                <div
                  className={`cell ${serverCell === 0 ? "serve" : ""}`}
                  onClick={() => addPoint("left")}
                >
                  <div className="name">{cellToName[0]}</div>
                </div>
                {/* 右上 B1（players.right[0]，右隊固定發球位） */}
                <div
                  className={`cell ${serverCell === 1 ? "serve" : ""}`}
                  onClick={() => addPoint("right")}
                >
                  <div className="name">{cellToName[1]}</div>
                </div>
                {/* 左下 A2（players.left[1]，左隊固定發球位） */}
                <div
                  className={`cell ${serverCell === 2 ? "serve" : ""}`}
                  onClick={() => addPoint("left")}
                >
                  <div className="name">{cellToName[2]}</div>
                </div>
                {/* 右下 B2（players.right[1]） */}
                <div
                  className={`cell ${serverCell === 3 ? "serve" : ""}`}
                  onClick={() => addPoint("right")}
                >
                  <div className="name">{cellToName[3]}</div>
                </div>

                <div className="score">
                  {score.left} : {score.right}
                </div>

                {gameOver && (
                  <div
                    style={{
                      position: "absolute",
                      left: "50%",
                      top: "85%",
                      transform: "translate(-50%, -50%)",
                    }}
                  >
                    {/* ========= 變更：按鈕行為改為左右互換並維持左側先攻 ========= */}
                    <button
                      className="start-btn"
                      onClick={swapSidesKeepLeftServing}
                    >
                      再來一局（左右對調，左側先攻）
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
