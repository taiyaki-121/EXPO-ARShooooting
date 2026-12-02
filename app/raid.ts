"use client";

import { useEffect, useState } from "react";
import { supabase } from "./event-phase";
import { BASE_STATS, BOSSES, type Stats } from "./game-data";

// Stage event raid: every phone fights one shared boss in fixed turns. The /stage screen
// runs the turn timer and calls raid_resolve (supabase/raid.sql) at each deadline.

export type RaidBoss = {
  id: string;
  name: string;
  emoji: string;
  image?: string;
  attackPercent: number; // each boss hit takes this % of a player's HP
  intro: string;
  // Used by the random-skill battle on each phone to work out a card's damage
  def: number;
  res: Record<string, "w" | "r" | "n">; // element: じゃくてん / たいせい / むこう
};

const yagi = BOSSES.find((b) => b.id === "yagi");

// Order on the stage: mid-boss, then the last boss. Placeholders - rename freely.
export const RAID_BOSSES: RaidBoss[] = [
  {
    id: "yagi",
    name: yagi?.name ?? "八木先生",
    emoji: yagi?.emoji ?? "🧔",
    image: yagi?.image,
    attackPercent: 12,
    intro: "中ボス戦！ みんなで八木先生を倒せ！",
    def: 26,
    res: { thunder: "w", dark: "r", fire: "r" },
  },
  {
    id: "lastboss",
    name: "ラスボス（仮）",
    emoji: "😈",
    attackPercent: 15,
    intro: "ラスボス出現！ 全員の力を合わせろ！",
    def: 32,
    res: { wind: "w", ice: "w", dark: "n", fire: "r" },
  },
];

export const raidBoss = (id: string) => RAID_BOSSES.find((b) => b.id === id);

export type RaidResult = {
  turn?: number;
  players?: number;
  damage?: number;
  doubled?: boolean;
  guard?: boolean;
  charge?: boolean;
  crit?: boolean;
  top?: { nickname: string; damage: number }[];
};

export type RaidState = {
  boss_id: string;
  hp: number;
  max_hp: number;
  turn: number;
  status: "idle" | "choosing" | "paused" | "won";
  deadline: string | null;
  turn_seconds: number;
  team_charge: boolean;
  finisher: boolean;
  last_result: RaidResult;
};

export type RaidAction = {
  boss_id: string;
  turn: number;
  player_id: string;
  nickname: string;
  move_id: string; // the card's name (or "finisher")
  move_kind: "attack" | "heal" | "guard" | "charge" | "finisher";
  damage: number;
  created_at?: string;
};

// Each phone works out its card's damage in the random-skill battle (elements, weaknesses,
// criticals). One player's damage per turn is capped so a fully geared player can't carry
// the room alone (a fresh player's strong spell does about 100).
export const RAID_DAMAGE_CAP = 150;
export const FINISHER_CAP = 300;
const FINISHER_BASE = 100;

// Finisher turn: everyone's 必殺技, boosted by the player's 収集度 multiplier (×1.0–3.0)
// and a little by the player's attack from skills and gear
export function finisherDamage(stats: Stats, multiplier: number) {
  const atkBonus = 1 + (stats.attack - BASE_STATS.attack) / 40;
  return Math.min(FINISHER_CAP, Math.round(FINISHER_BASE * multiplier * atkBonus));
}

// A stable anonymous id per phone, so one player = one move per turn
const PLAYER_KEY = "arboss-raid-player";
export function raidPlayerId() {
  try {
    let id = localStorage.getItem(PLAYER_KEY);
    if (!id) {
      id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(PLAYER_KEY, id);
    }
    return id;
  } catch {
    return `anon-${Math.random().toString(36).slice(2)}`;
  }
}

async function fetchRaid(): Promise<RaidState | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from("raid_state").select("*").eq("id", 1).single();
  if (error) throw error;
  return data as RaidState;
}

// Live raid state: realtime updates plus a poll as a safety net (phones drop sockets,
// and a reload must land back in the current turn).
export function useRaidState(pollMs = 2000) {
  const [state, setState] = useState<RaidState | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) {
      setError("Supabase が設定されていません");
      return;
    }
    const client = supabase;
    let alive = true;
    const refresh = () =>
      fetchRaid()
        .then((s) => {
          if (!alive) return;
          setState(s);
          setError(null);
        })
        .catch((e) => alive && setError(e.message ?? String(e)));

    refresh();
    const channel = client
      .channel("raid_state")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "raid_state" }, (payload) => {
        if (alive) setState(payload.new as RaidState);
      })
      .subscribe();
    const timer = window.setInterval(refresh, pollMs);
    return () => {
      alive = false;
      window.clearInterval(timer);
      client.removeChannel(channel);
    };
  }, [pollMs]);

  return { state, error };
}

export async function submitRaidAction(action: RaidAction) {
  if (!supabase) throw new Error("Supabase is not configured");
  const { error } = await supabase.from("raid_actions").insert(action);
  if (error) throw error;
}

export async function fetchTurnActions(bossId: string, turn: number): Promise<RaidAction[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("raid_actions")
    .select("*")
    .eq("boss_id", bossId)
    .eq("turn", turn)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  return data as RaidAction[];
}

async function rpc(name: string, args: Record<string, unknown>) {
  if (!supabase) throw new Error("Supabase is not configured");
  const { error } = await supabase.rpc(name, args);
  if (error) throw error;
}

export const raidStart = (staffKey: string, bossId: string, maxHp: number, seconds: number) =>
  rpc("raid_start", { staff_key: staffKey, new_boss_id: bossId, new_max_hp: maxHp, seconds });

export const raidSetStatus = (staffKey: string, status: "idle" | "choosing" | "paused") =>
  rpc("raid_set_status", { staff_key: staffKey, new_status: status });

export const raidResolve = (staffKey: string, turn: number) =>
  rpc("raid_resolve", { staff_key: staffKey, expected_turn: turn });

// Seconds left in the open turn (server deadline vs this device's clock)
export function secondsLeft(state: RaidState | null, now: number) {
  if (!state?.deadline || state.status !== "choosing") return 0;
  return Math.max(0, Math.ceil((new Date(state.deadline).getTime() - now) / 1000));
}

export function useNow(ms = 250) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(t);
  }, [ms]);
  return now;
}
