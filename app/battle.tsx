"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BossDef,
  GEAR,
  ITEMS,
  MAX_SKILL_LEVEL,
  Progress,
  Stats,
  skillLevel,
} from "./game-data";
import { Drops, rollDrops } from "./progress";
import { RsbResult, rsbConfig, rsbSrc } from "./rsb";
import { playBgm, playSfx, stopBgm, useRsbSfx } from "./sound";
import SoundButton from "./sound-button";

// A teacher battle runs in the random-skill battle page (public/battle/random_skill_battle.html)
// inside an iframe. When it reports the result, this screen shows the rewards.
// Let the final battle message show before the overlay; a win waits longer so the
// victory celebration (しょうり！, confetti, the teacher falling over) can play.
const RESULT_DELAY_MS = 1200;
const WIN_DELAY_MS = 3500;

export default function Battle({
  monster,
  progress,
  stats,
  onFinish,
}: {
  monster: BossDef;
  progress: Progress;
  stats: Stats;
  onFinish: (drops: Drops | null) => void;
}) {
  const { nickname, score } = progress;
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<RsbResult | null>(null);
  const [drops, setDrops] = useState<Drops | null>(null);
  const won = result?.won === true;
  const reward = monster.hp * 10;
  // progress only updates after もどる, so these describe the state before this win
  const winsBefore = progress.defeated[monster.id] ?? 0;
  const levelBefore = skillLevel(winsBefore);
  const levelAfter = skillLevel(winsBefore + 1);

  // Fixed for this battle: stats or progress changing mid-fight must not reload the iframe
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const src = useMemo(() => rsbSrc(rsbConfig(monster, stats, nickname, progress)), [monster.id]);

  // Sounds: the battle music from the start of each try, the battle's effects (a win stops
  // the music for win.mp3 when 「しょうり！」 appears), and 死亡時 when it's lost
  useRsbSfx();
  useEffect(() => {
    playBgm("battle");
    return () => stopBgm();
  }, [attempt]);

  useEffect(() => {
    let timer: number | undefined;
    function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin || e.data?.type !== "rsb:end") return;
      const r: RsbResult = { won: !!e.data.won, turns: Number(e.data.turns) || 0 };
      if (!r.won) {
        stopBgm(0.3);
        playSfx("lose");
      }
      timer = window.setTimeout(() => setResult((prev) => prev ?? r), r.won ? WIN_DELAY_MS : RESULT_DELAY_MS);
    }
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timer);
    };
  }, [attempt]);

  useEffect(() => {
    if (won) setDrops((d) => d ?? rollDrops(monster, stats, progress));
  }, [won, monster, stats, progress]);

  function retry() {
    setResult(null);
    setDrops(null);
    setAttempt((a) => a + 1);
  }

  return (
    <div className="battle-screen rsb-screen">
      <iframe
        key={attempt}
        className="rsb-frame"
        src={src}
        title={`${monster.name}とのバトル`}
      />
      {!result && (
        <div className="rsb-corner">
          <SoundButton />
          <button
            className="btn small rsb-escape"
            data-sfx="none"
            onClick={() => {
              playSfx("escape");
              onFinish(null);
            }}
          >
            にげる
          </button>
        </div>
      )}

      {result && (
        <div className="result-overlay">
          <h2>{won ? "🎉 勝利！" : "💀 敗北..."}</h2>
          <p>
            {won
              ? `${monster.name}を倒した！（${result.turns}ターン） +${reward} pt`
              : `${monster.name}に負けてしまった。`}
          </p>
          {won && drops && (
            <ul className="drop-list">
              {levelAfter > levelBefore && (
                <li className="rarity-SR">
                  <span aria-hidden="true">✨</span>
                  {levelBefore === 0
                    ? `スキル「${monster.skill.name}」をゲット！`
                    : `「${monster.skill.name}」が Lv.${levelAfter}${levelAfter >= MAX_SKILL_LEVEL ? "（MAX）" : ""} に上がった！`}
                </li>
              )}
              {drops.gear && (() => {
                const gear = GEAR.find((g) => g.id === drops.gear)!;
                return (
                  <li className="rarity-R">
                    <span aria-hidden="true">{gear.emoji}</span> {gear.name}（ライト版）
                    <span className="rarity-badge">装備</span>
                  </li>
                );
              })()}
              <li>
                <span aria-hidden="true">💰</span> {drops.gold} G
              </li>
              {drops.items.map((id) => {
                const item = ITEMS.find((i) => i.id === id)!;
                return (
                  <li key={id} className={`rarity-${item.rarity}`}>
                    <span aria-hidden="true">{item.emoji}</span> {item.name}
                    <span className="rarity-badge">{item.rarity}</span>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="result-score">
            <span>スコア</span>
            <strong>{(score + (won ? reward : 0)).toLocaleString()} pt</strong>
          </div>
          <div className="result-buttons">
            {!won && (
              <button className="btn" onClick={retry}>
                もう一度
              </button>
            )}
            <button
              className="btn primary"
              onClick={() => onFinish(won ? drops : null)}
              disabled={won && !drops}
            >
              もどる
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
