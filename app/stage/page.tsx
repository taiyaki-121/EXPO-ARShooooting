"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { checkStaffKey } from "../event-phase";
import { MOVES } from "../moves";
import { useLoopMusic } from "../sound";
import SoundButton from "../sound-button";
import {
  RAID_BOSSES,
  RaidAction,
  fetchTurnActions,
  raidBoss,
  raidResolve,
  raidSetStatus,
  raidStart,
  secondsLeft,
  useNow,
  useRaidState,
} from "../raid";

const KEY_STORAGE = "arboss-staff-key";
const moveName = (id: string) => (id === "finisher" ? "💥必殺技" : MOVES.find((m) => m.id === id)?.name ?? id);

function savedKey() {
  try {
    return sessionStorage.getItem(KEY_STORAGE);
  } catch {
    return null;
  }
}

// Big screen for the stage (projector). Staff log in with the staff key; this page runs
// the turn timer and resolves each turn, so keep exactly one /stage tab driving the raid.
export default function StagePage() {
  const [staffKey, setStaffKey] = useState<string | null>(null);
  const [keyInput, setKeyInput] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  useEffect(() => {
    const k = savedKey();
    if (k) checkStaffKey(k).then((ok) => ok && setStaffKey(k)).catch(() => {});
  }, []);

  async function login(e: FormEvent) {
    e.preventDefault();
    const k = keyInput.trim().toUpperCase();
    try {
      if (await checkStaffKey(k)) {
        setStaffKey(k);
        try {
          sessionStorage.setItem(KEY_STORAGE, k);
        } catch {}
      } else setLoginError("スタッフキーが違います");
    } catch {
      setLoginError("確認できませんでした。通信を確認してください");
    }
  }

  if (!staffKey) {
    return (
      <main className="center-screen">
        <form className="card" onSubmit={login}>
          <h1>🎤 ステージ画面</h1>
          <p className="sub">スタッフキーでログイン</p>
          <input
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder="スタッフキー"
            aria-label="スタッフキー"
            type="password"
          />
          {loginError && <p className="error">{loginError}</p>}
          <button className="btn primary" type="submit">
            ログイン
          </button>
        </form>
      </main>
    );
  }
  return <Stage staffKey={staffKey} />;
}

function Stage({ staffKey }: { staffKey: string }) {
  const { state, error } = useRaidState(1000);
  const now = useNow();
  const [actions, setActions] = useState<RaidAction[]>([]);
  const [bossId, setBossId] = useState(RAID_BOSSES[0].id);
  const [maxHp, setMaxHp] = useState(3000);
  const [seconds, setSeconds] = useState(20);
  const [busy, setBusy] = useState(false);
  const [staffError, setStaffError] = useState<string | null>(null);
  const resolvedTurn = useRef<string | null>(null);

  const boss = state ? raidBoss(state.boss_id) : undefined;
  const left = secondsLeft(state, now);

  // Live feed + count of who has sent a move this turn
  useEffect(() => {
    if (!state || state.status !== "choosing") return;
    let alive = true;
    const load = () =>
      fetchTurnActions(state.boss_id, state.turn)
        .then((a) => alive && setActions(a))
        .catch(() => {});
    load();
    const t = window.setInterval(load, 1000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, [state?.boss_id, state?.turn, state?.status]);

  // Deadline reached: close the turn (the database ignores repeats, so retries are safe)
  useEffect(() => {
    if (!state || state.status !== "choosing" || left > 0) return;
    const key = `${state.boss_id}:${state.turn}`;
    if (resolvedTurn.current === key) return;
    resolvedTurn.current = key;
    raidResolve(staffKey, state.turn).catch((e) => {
      resolvedTurn.current = null; // try again on the next tick
      setStaffError(`集計に失敗: ${e.message ?? e}`);
    });
  }, [state, left, staffKey]);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setStaffError(null);
    try {
      await fn();
    } catch (e) {
      setStaffError(String((e as { message?: string })?.message ?? e));
    } finally {
      setBusy(false);
    }
  }

  const r = state?.last_result ?? {};
  const pct = state?.max_hp ? (state.hp / state.max_hp) * 100 : 0;
  const live = state && state.status !== "idle" && boss;
  // 待機画面の BGM: loops while the waiting screen is up, stops when the raid starts
  useLoopMusic("standby", !live);

  return (
    <main className="stage-screen">
      {live ? (
        <>
          <section className="stage-boss">
            <div className="stage-boss-art">
              {boss.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={boss.image} alt="" />
              ) : (
                <span>{boss.emoji}</span>
              )}
            </div>
            <h1>{boss.name}</h1>
            <div className="stage-hp">
              <div className="stage-hp-fill" style={{ width: `${pct}%` }} />
              <span>
                {state.hp.toLocaleString()} / {state.max_hp.toLocaleString()}
              </span>
            </div>
            {state.status === "won" ? (
              <p className="stage-banner win">🎉 {boss.name}を倒した！</p>
            ) : state.status === "paused" ? (
              <p className="stage-banner">⏸ 一時停止中</p>
            ) : state.finisher ? (
              <p className="stage-banner finisher">💥 必殺技ターン！全員でタップ！</p>
            ) : (
              <p className="stage-banner">{state.turn === 1 && !r.turn ? boss.intro : `ターン ${state.turn}`}</p>
            )}
          </section>

          <aside className="stage-side">
            <div className="stage-timer">
              <span>のこり</span>
              <strong className={left <= 5 ? "hurry" : ""}>{state.status === "choosing" ? left : "-"}</strong>
              <span>
                送信 <b>{state.status === "choosing" ? actions.length : 0}</b> 人
              </span>
            </div>
            {state.team_charge && state.status === "choosing" && <p className="stage-tag">💪 集中成功！このターン2倍</p>}
            {r.turn !== undefined && (
              <div className="stage-result">
                <h2>ターン{r.turn}の結果</h2>
                <p>
                  {r.players}人で <strong>{(r.damage ?? 0).toLocaleString()}</strong> ダメージ
                  {r.doubled && "（2倍！）"}
                </p>
                {r.guard && <p>🛡️ 過半数がガード → ダメージ半減</p>}
                {r.charge && <p>💪 過半数が集中 → 次のターン2倍</p>}
                {r.crit && <p>⚡ {boss.name}の本気の一撃！</p>}
                {!!r.top?.length && (
                  <ol>
                    {r.top.map((t, i) => (
                      <li key={i}>
                        {t.nickname} <b>{t.damage}</b>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
            <ul className="stage-feed">
              {actions.slice(0, 8).map((a) => (
                <li key={a.player_id}>
                  <b>{a.nickname}</b> {moveName(a.move_id)}
                  {a.damage > 0 && <em>{a.damage}</em>}
                </li>
              ))}
            </ul>
          </aside>
        </>
      ) : (
        <section className="stage-idle">
          <h1>😈 大ボス戦</h1>
          <p>{error ? `接続エラー: ${error}` : "まもなく開始！"}</p>
        </section>
      )}

      <details className="stage-controls">
        <summary>スタッフ操作</summary>
        <div className="stage-controls-row">
          <label>
            ボス
            <select value={bossId} onChange={(e) => setBossId(e.target.value)}>
              {RAID_BOSSES.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            HP
            <input type="number" min={1} value={maxHp} onChange={(e) => setMaxHp(Number(e.target.value))} />
          </label>
          <label>
            1ターン(秒)
            <input type="number" min={5} value={seconds} onChange={(e) => setSeconds(Number(e.target.value))} />
          </label>
          <button className="btn primary" disabled={busy} onClick={() => run(() => raidStart(staffKey, bossId, maxHp, seconds))}>
            ▶ 開始
          </button>
          <button className="btn" disabled={busy || state?.status !== "choosing"} onClick={() => run(() => raidSetStatus(staffKey, "paused"))}>
            ⏸ 一時停止
          </button>
          <button className="btn" disabled={busy || state?.status !== "paused"} onClick={() => run(() => raidSetStatus(staffKey, "choosing"))}>
            ⏯ 再開
          </button>
          <button className="btn" disabled={busy} onClick={() => run(() => raidSetStatus(staffKey, "idle"))}>
            ⏹ 待機画面へ
          </button>
          <label>
            BGM
            <SoundButton />
          </label>
        </div>
        <p className="stage-hint">
          目安HP: 参加人数 × 60 × ターン数（例: 100人で10ターンなら60000）。このタブがターンを進めるので、ステージ画面は1つだけ開いてください。
        </p>
        {staffError && <p className="error">{staffError}</p>}
      </details>
    </main>
  );
}
