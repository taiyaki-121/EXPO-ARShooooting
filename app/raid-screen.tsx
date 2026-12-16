"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Progress, Stats } from "./game-data";
import { collectionRate, finisherMultiplier } from "./progress";
import {
  RAID_DAMAGE_CAP,
  RaidResult,
  finisherDamage,
  raidBoss,
  raidPlayerId,
  secondsLeft,
  submitRaidAction,
  useNow,
  useRaidState,
} from "./raid";
import { rsbRaidConfig, rsbSrc } from "./rsb";
import { useRsbSfx } from "./sound";

type Props = {
  progress: Progress;
  stats: Stats;
  update: (fn: (p: Progress) => Progress) => void;
};

type Pick = { type: "rsb:raid-pick"; skill: string; kind: "attack" | "heal" | "guard" | "charge"; damage: number };

// The phone side of the stage raid (大ボス戦). Each phone plays the random-skill battle in
// raid mode (public/battle/random_skill_battle.html, one card per turn, own character
// only). The shared boss, its HP and the turn timer come from Supabase; this screen relays
// them into the battle and sends the picked card's damage back to the database.
export default function RaidScreen({ progress, stats, update }: Props) {
  const { state, error } = useRaidState();
  const now = useNow(1000);
  const frame = useRef<HTMLIFrameElement>(null);
  const [sentTurn, setSentTurn] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const lastTurn = useRef<string | null>(null);
  const lastHit = useRef<string | null>(null);
  // The battle's effects (自分のターン・決定音・打撃音). No music on the phones here: the stage
  // plays it for the whole room
  useRsbSfx();

  const boss = state ? raidBoss(state.boss_id) : undefined;
  const turnKey = state ? `${state.boss_id}:${state.turn}` : "";
  const multiplier = finisherMultiplier(progress);
  const left = secondsLeft(state, now);

  // One battle per boss: a new boss reloads the battle with a fresh hand
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const src = useMemo(() => (boss ? rsbSrc(rsbRaidConfig(boss, stats, progress.nickname, progress)) : ""), [boss?.id]);

  const post = (msg: object) => frame.current?.contentWindow?.postMessage(msg, window.location.origin);

  // Shared HP / timer display inside the battle (every second)
  useEffect(() => {
    if (!state || !boss) return;
    post({ type: "rsb:raid-state", name: boss.name, hp: state.hp, max: state.max_hp, turn: state.turn, left });
  });

  // A new turn opened: let the battle deal 2 more cards
  useEffect(() => {
    if (!state || state.status !== "choosing") return;
    if (lastTurn.current !== turnKey) {
      lastTurn.current = turnKey;
      post({ type: "rsb:raid-turn", turn: state.turn });
    }
  }, [turnKey, state?.status]);

  // A turn closed: the boss hits this player's character (team guard halves it)
  useEffect(() => {
    const r: RaidResult | undefined = state?.last_result;
    if (!state || !boss || r?.turn === undefined || state.status === "won") return;
    const key = `${state.boss_id}:${r.turn}`;
    if (lastHit.current === null) {
      lastHit.current = key; // opened mid-raid: don't replay an old hit
      return;
    }
    if (lastHit.current === key) return;
    lastHit.current = key;
    post({ type: "rsb:raid-hit", name: boss.name, percent: boss.attackPercent, crit: !!r.crit, guard: !!r.guard });
  }, [state, boss]);

  async function send(skill: string, kind: Pick["kind"] | "finisher", damage: number) {
    if (!state) return;
    try {
      await submitRaidAction({
        boss_id: state.boss_id,
        turn: state.turn,
        player_id: raidPlayerId(),
        nickname: progress.nickname,
        move_id: skill || kind,
        move_kind: kind,
        damage,
      });
      setSentTurn(turnKey);
      setNotice(null);
      if (damage > 0) update((p) => ({ ...p, score: p.score + damage * 10 }));
    } catch (e) {
      const msg = String((e as { message?: string })?.message ?? e);
      const text = /duplicate|unique/i.test(msg)
        ? "このターンは もう おくったよ"
        : /row-level|policy/i.test(msg)
          ? "じかんぎれ！ つぎの ターンを まってね"
          : "おくれなかった… でんぱを たしかめてね";
      setNotice(text);
      post({ type: "rsb:raid-wait", text });
    }
  }

  // The battle reports the card the player used and the damage it did
  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin || e.data?.type !== "rsb:raid-pick") return;
      const p = e.data as Pick;
      send(p.skill, p.kind, Math.min(RAID_DAMAGE_CAP, Math.max(0, Math.round(p.damage) || 0)));
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  });

  if (error && !state) {
    return (
      <main className="center-screen boss-stage">
        <div className="card">
          <h1>😈 大ボス戦</h1>
          <p className="sub">サーバーに接続できません。電波のいい場所で待ってね（自動で再接続します）。</p>
        </div>
      </main>
    );
  }

  if (!state || state.status === "idle" || !boss) {
    return (
      <main className="center-screen boss-stage">
        <div className="card">
          <h1>😈 大ボス戦</h1>
          <p className="sub">まもなく開始！ステージに注目してください。</p>
          <ul className="stat-list">
            <li>
              <span className="stat-label">プレイヤー</span> {progress.nickname}
            </li>
            <li>
              <span className="stat-label">攻撃力</span> {stats.attack}
            </li>
            <li>
              <span className="stat-label">収集度</span> {Math.round(collectionRate(progress) * 100)}%
            </li>
            <li>
              <span className="stat-label">必殺技倍率</span> ×{multiplier.toFixed(1)}
            </li>
          </ul>
        </div>
      </main>
    );
  }

  const r = state.last_result;
  const sent = sentTurn === turnKey;
  const overlay =
    state.status === "won"
      ? `🎉 ${boss.name}を倒した！ステージに注目！`
      : state.status === "paused"
        ? "⏸ 一時停止中…"
        : null;

  return (
    <main className="raid-screen rsb-raid">
      <iframe key={boss.id} ref={frame} className="rsb-frame" src={src} title={`${boss.name}とのレイド戦`} />

      {r.turn !== undefined && state.status !== "won" && (
        <div className="raid-result rsb-raid-result" role="status">
          ターン{r.turn}：{r.players}人で <strong>{(r.damage ?? 0).toLocaleString()}</strong> ダメージ
          {r.doubled && "（集中で2倍！）"}
          {r.guard && " / 🛡️ みんなでガード"}
          {r.charge && " / 💪 次は2倍"}
        </div>
      )}
      {notice && <p className="raid-notice rsb-raid-notice">{notice}</p>}

      {state.status === "choosing" && state.finisher && !sent && left > 0 && (
        <div className="rsb-raid-overlay">
          <button
            className="raid-finisher"
            onClick={() => send("必殺技", "finisher", finisherDamage(stats, multiplier))}
          >
            💥 必殺技！
            <small>収集度の倍率 ×{multiplier.toFixed(1)}</small>
          </button>
        </div>
      )}
      {overlay && (
        <div className="rsb-raid-overlay">
          <p className="raid-big-message">{overlay}</p>
        </div>
      )}
    </main>
  );
}
