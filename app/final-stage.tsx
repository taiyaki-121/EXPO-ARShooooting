"use client";

import { useEffect, useState } from "react";
import type { Progress } from "./game-data";
import { RankEntry, getLeaderboard, playfabEnabled } from "./playfab";

// The 大ボス戦 phase is raid-screen.tsx; this file keeps the results screen.
export function ResultsScreen({ progress }: { progress: Progress }) {
  const [ranking, setRanking] = useState<RankEntry[] | null>(null);

  useEffect(() => {
    if (!playfabEnabled) return;
    getLeaderboard(10)
      .then(setRanking)
      .catch((e) => {
        console.warn("Leaderboard fetch failed", e);
        setRanking([]);
      });
  }, []);

  return (
    <main className="center-screen">
      <div className="card">
        <h1>🏆 結果発表</h1>
        <p className="sub">
          {progress.nickname} さんのスコア：<strong>{progress.score.toLocaleString()} pt</strong>
        </p>
        {playfabEnabled && (
          <ol className="stat-list">
            {ranking === null && <li>ランキングを読み込み中...</li>}
            {ranking?.length === 0 && <li>ランキングを表示できません。</li>}
            {ranking?.map((r) => (
              <li key={r.position}>
                {r.me ? <strong>{r.position}位 {r.name}</strong> : `${r.position}位 ${r.name}`}
                {" — "}
                {r.score.toLocaleString()} pt
              </li>
            ))}
          </ol>
        )}
        <p className="sub">ご参加ありがとうございました！</p>
      </div>
    </main>
  );
}
