"use client";

import { useEffect, useRef, useState } from "react";
import { PLAYER_MAX_HP, type BossDef, type Stats } from "./game-data";
import { MoveDef, dealHand } from "./moves";

// Turn-based battle: each turn the player picks one of HAND_SIZE random moves, then the
// player and the teacher act in すばやさ order (a priority move always goes first).
const STEP_MS = 900; // pause between messages while a turn plays out
// A teacher at least this many times faster than the player acts twice per turn
const DOUBLE_ACTION_RATIO = 1.5;
const BOSS_CRIT_CHANCE = 0.2;
const BOSS_CRIT_MULTIPLIER = 1.8;

type Phase = "choose" | "acting" | "won" | "lost";

// What happened on one step, so the 3D scene can animate it (battle-scene.tsx).
// amount = damage dealt (attack) or HP restored (heal).
export type BattleAction = {
  seq: number; // increments every step so repeated identical actions still animate
  actor: "player" | "boss";
  kind: "attack" | "miss" | "heal" | "guard" | "charge";
  amount: number;
  crit?: boolean;
};

type Step = {
  text: string;
  playerHp: number;
  monsterHp: number;
  action?: Omit<BattleAction, "seq">;
};

const jitter = () => 0.9 + Math.random() * 0.2;

export function useBattle(boss: BossDef, stats: Stats, nickname: string) {
  const playerMaxHp = PLAYER_MAX_HP;
  const monsterMaxHp = boss.hp;
  const [playerHp, setPlayerHp] = useState(playerMaxHp);
  const [monsterHp, setMonsterHp] = useState(monsterMaxHp);
  const [phase, setPhase] = useState<Phase>("choose");
  const [hand, setHand] = useState<MoveDef[]>(dealHand);
  const [turn, setTurn] = useState(1);
  const [message, setMessage] = useState("わざを選ぼう！");
  const [charged, setCharged] = useState(false);
  const [action, setAction] = useState<BattleAction | null>(null);
  const actionSeq = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const bossActsTwice = boss.speed >= stats.speed * DOUBLE_ACTION_RATIO;

  function resolveTurn(move: MoveDef) {
    let p = playerHp;
    let m = monsterHp;
    let charge = charged;
    const guarding = move.kind === "guard";
    const steps: Step[] = [];
    const push = (text: string, action?: Step["action"]) =>
      steps.push({ text, playerHp: p, monsterHp: m, action });

    const playerAct = () => {
      if (move.kind === "heal") {
        const amount = Math.min(playerMaxHp - p, Math.round((playerMaxHp * (move.heal ?? 0)) / 100));
        p += amount;
        push(`${nickname}の${move.name}！ HPが${amount}回復した`, { actor: "player", kind: "heal", amount });
        return;
      }
      if (move.kind === "guard") {
        return push(`${nickname}は${move.name}！ 身を守っている`, { actor: "player", kind: "guard", amount: 0 });
      }
      if (move.kind === "charge") {
        charge = true;
        return push(`${nickname}は${move.name}！ 次の攻撃が2倍になる`, { actor: "player", kind: "charge", amount: 0 });
      }
      if (Math.random() > (move.accuracy ?? 1)) {
        return push(`${nickname}の${move.name}！ …はずれた！`, { actor: "player", kind: "miss", amount: 0 });
      }
      const hits = move.hits ?? 1;
      let total = 0;
      for (let i = 0; i < hits && m > 0; i++) {
        const dmg = Math.max(1, Math.round(stats.attack * (move.power ?? 1) * jitter() * (charge ? 2 : 1)));
        m = Math.max(0, m - dmg);
        total += dmg;
      }
      charge = false;
      const healed = move.drain ? Math.min(playerMaxHp - p, Math.round(total * move.drain)) : 0;
      p += healed;
      push(
        `${nickname}の${move.name}！ ${hits > 1 ? `${hits}回攻撃で` : ""}${total}のダメージ` +
          (healed ? `、HPが${healed}回復` : ""),
        { actor: "player", kind: "attack", amount: total, crit: (move.power ?? 1) * hits >= 1.8 }
      );
    };

    const bossAct = () => {
      const crit = Math.random() < BOSS_CRIT_CHANCE;
      const base = (playerMaxHp * boss.attackPercent) / 100;
      const dmg = Math.max(1, Math.ceil(base * (crit ? BOSS_CRIT_MULTIPLIER : 1) * (guarding ? 0.5 : 1)));
      p = Math.max(0, p - dmg);
      push(`${boss.name}の${crit ? "本気の一撃" : "攻撃"}！ ${dmg}のダメージ${guarding ? "（ガードで半減）" : ""}`, {
        actor: "boss",
        kind: "attack",
        amount: dmg,
        crit,
      });
    };

    const playerFirst = move.priority || stats.speed >= boss.speed;
    const order: ("player" | "boss")[] = playerFirst ? ["player", "boss"] : ["boss", "player"];
    if (bossActsTwice) order.splice(order.indexOf("boss") + 1, 0, "boss");
    if (!playerFirst) push(`${boss.name}のほうがすばやい！`);

    for (const actor of order) {
      if (p <= 0 || m <= 0) break;
      if (actor === "player") playerAct();
      else bossAct();
    }
    if (m <= 0) push(`${boss.name}を倒した！`);
    else if (p <= 0) push(`${nickname}は倒れてしまった…`);

    // Play the steps one by one, then hand back control
    setPhase("acting");
    steps.forEach((s, i) => {
      timers.current.push(
        window.setTimeout(() => {
          setMessage(s.text);
          setPlayerHp(s.playerHp);
          setMonsterHp(s.monsterHp);
          if (s.action) setAction({ ...s.action, seq: ++actionSeq.current });
        }, i * STEP_MS)
      );
    });
    timers.current.push(
      window.setTimeout(() => {
        setCharged(charge);
        if (m <= 0) setPhase("won");
        else if (p <= 0) setPhase("lost");
        else {
          setPhase("choose");
          setHand(dealHand());
          setTurn((t) => t + 1);
          setMessage("わざを選ぼう！");
        }
      }, steps.length * STEP_MS)
    );
  }

  function choose(move: MoveDef) {
    if (phase !== "choose") return;
    resolveTurn(move);
  }

  function reset() {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setPlayerHp(playerMaxHp);
    setMonsterHp(monsterMaxHp);
    setPhase("choose");
    setHand(dealHand());
    setTurn(1);
    setCharged(false);
    setAction(null);
    setMessage("わざを選ぼう！");
  }

  const status = phase === "won" ? "won" : phase === "lost" ? "lost" : "fighting";

  return {
    playerHp,
    playerMaxHp,
    monsterHp,
    monsterMaxHp,
    phase,
    status,
    hand,
    turn,
    charged,
    message,
    action,
    playerFirst: stats.speed >= boss.speed,
    bossActsTwice,
    choose,
    reset,
  };
}
