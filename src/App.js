// src/App.js
import React, { useMemo, useState } from "react";
import "./styles.css";

export default function App() {
  // 視圖：啟動 / 主要
  const [view, setView] = useState("start");

  // 四位選手：左隊[前(A1), 後(A2)]、右隊[前(B1), 後(B2)]
  // 2x2 固定對映：左上=A1(左[0])，右上=B1(右[0])，左下=A2(左[1])，右下=B2(右[1])
  const [players, setPlayers] = useState({ left: ["", ""], right: ["", ""] });

  // 本局先攻
  const [firstServe, setFirstServe] = useState("left"); // 'left' | 'right'

  // 分數
  const [score, setScore] = useState({ left: 0, right: 0 });

  // 畫面格位固定，不再用 positions 交換，改為交換 players 陣列元素
  const cellToName = useMemo(() => {
    return [
      players.left[0], // 0: 左上 A1
      players.right[0], // 1: 右上 B1
      players.left[1], // 2: 左下 A2
      players.right[1], // 3: 右下 B2
    ];
  }, [players]);

  // 當前發球隊、發球格（左隊=2 左下；右隊=1 右上）
  const [serverTeam, setServerTeam] = useState("left");
  const [serverCell, setServerCell] = useState(2);

  // 非 deuce 的兩分換發計數
  const [serveCount, setServeCount] = useState(0);

  // Deuce（10-10）
  const [isDeuce, setIsDeuce] = useState(false);

  // 結束狀態
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState(null); // 'left' | 'right' | null

  const gamePointTarget = 11;

  // 表單輸入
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

  // 初始化開局狀態
  const initServe = (first) => {
    setServerTeam(first);
    setServerCell(first === "left" ? 2 : 1);
    setServeCount(0);
    setIsDeuce(false);
  };

  const startMatch = () => {
    if (!validateStart()) return alert("請完整輸入四位參賽者");
    setScore({ left: 0, right: 0 });
    setGameOver(false);
    setWinner(null);
    initServe(firstServe);
    setView("main");
  };

  // 交換指定隊伍 players 陣列中的 [0] 與 [1]
  const swapPlayersTeamOrder = (team) => {
    setPlayers((prev) => {
      const next = { ...prev };
      const arr = [...next[team]];
      // swap arr[0] <-> arr[1]
      [arr[0], arr[1]] = [arr[1], arr[0]];
      next[team] = arr;
      return next;
    });
  };

  // 非 deuce：兩分一換
  // 達兩分時，換發流程：
  // 1) 對「上一個發球方」交換 players.<team>[0] 與 [1]
  // 2) 切到新發球隊（serverTeam 切換，serverCell 固定為左=2 或 右=1）
  // 3) serveCount 歸零
  const switchServerTeam = () => {
    // 先對剛結束發球輪的隊伍交換隊內順序
    swapPlayersTeamOrder(serverTeam);
    // 再切到新發球隊與固定發球格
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

  // Deuce 是否達成
  const reachedDeuce = (s) =>
    s.left >= 10 && s.right >= 10 && s.left === s.right;

  // Deuce：每分一換（亦需對上一個發球方交換 players）
  const rotateServerEveryPoint = () => {
    swapPlayersTeamOrder(serverTeam);
    const nextTeam = serverTeam === "left" ? "right" : "left";
    setServerTeam(nextTeam);
    setServerCell(nextTeam === "left" ? 2 : 1);
  };

  // 勝負：11 且領先 2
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

      // 1) 先檢查是否已勝（例如 11:9 或 12:10）
      if (hasWinner(updated)) {
        endGame(updated.left > updated.right ? "left" : "right");
        return updated;
      }

      // 2) 檢查是否進入 deuce
      const nowDeuce = reachedDeuce(updated);
      if (!isDeuce && nowDeuce) setIsDeuce(true);

      // 3) 換發節奏
      if (isDeuce || nowDeuce) {
        // Deuce：每分換發，換發時上一發球方交換 players 索引
        rotateServerEveryPoint();
      } else {
        // 非 Deuce：兩分一換，到 2 時 switchServerTeam（內含交換）
        increaseServeCountOrRotate();
      }

      // 4) 再檢查（例如 deuce 下 12:10）
      if (hasWinner(updated)) {
        endGame(updated.left > updated.right ? "left" : "right");
      }

      return updated;
    });
  };

  // 再來一局：翻轉先攻（等效上一局接發隊先發），分數歸零
  const nextGame = () => {
    const nextFirst = winner === "left" ? "right" : "left";
    setFirstServe(nextFirst);
    setScore({ left: 0, right: 0 });
    setGameOver(false);
    setWinner(null);
    setServeCount(0);
    initServe(nextFirst);
  };

  return (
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
                  transform: "translate(-50%,-50%)",
                }}
              >
                <button className="start-btn" onClick={nextGame}>
                  再來一局
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
