import { useEffect, useState } from "react";

// Game sounds (the team's tracks, in public/sounds/):
//   home.mp3    待機画面        loops on the phone's screens outside battle (a 128kbps copy,
//                               lighter for phones; re-encoded with Blender's FFmpeg)
//   standby.mp3 待機画面        loops on the stage screen's waiting screen (/stage), original
//   battle.mp3  通常バトルBGM   loops during a teacher battle
//   turn.mp3    自分のターン    the player's turn to pick a card
//   hit.mp3     打撃音          damage lands
//   decide.mp3  決定音          any button tap, a card / move is chosen in battle
//   escape.mp3  逃げる          にげる
//   lose.mp3    死亡時          the battle is lost
//   win.mp3     （勝利）        「しょうり！」 appears (the battle music stops first)
//
// Battle BGM and effects go through the Web Audio API (gapless loop, effects can overlap).
// Browsers only let a page make sound after it has been touched, so the audio starts on
// the first tap anywhere in the game. The battle runs in an iframe: it asks for its effects
// with {type:"rsb:sfx", name} messages (useRsbSfx), so the sound plays in this page,
// which the player has already tapped many times before a battle.

export type Sfx = "turn" | "hit" | "decide" | "escape" | "lose" | "win";
type Clip = Sfx | "battle";

const url = (name: Clip | Loop) => `/sounds/${name}.mp3`;
const BGM_VOLUME = 0.5;
const SFX_VOLUME = 0.9;
const SFX: readonly Sfx[] = ["turn", "hit", "decide", "escape", "lose", "win"];
const OFF_KEY = "arshooting-sound-off";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const buffers = new Map<Clip, Promise<AudioBuffer | null>>();

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = isMuted() ? 0 : 1;
    master.connect(ctx.destination);
  }
  return ctx;
}

function load(name: Clip): Promise<AudioBuffer | null> {
  let p = buffers.get(name);
  if (!p) {
    const c = audio();
    p = !c
      ? Promise.resolve(null)
      : fetch(url(name))
          .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
          .then((data) => c.decodeAudioData(data))
          .catch((e) => {
            console.warn("sound not loaded:", name, e);
            buffers.delete(name); // try again next time
            return null;
          });
    buffers.set(name, p);
  }
  return p;
}

// Start (or wake) the audio on the first tap / key, then keep the short effects ready
if (typeof window !== "undefined") {
  let preloaded = false;
  const unlock = () => {
    const c = audio();
    if (c && c.state !== "running") c.resume().catch(() => {});
    if (c && !preloaded) {
      preloaded = true;
      SFX.forEach(load);
    }
  };
  for (const ev of ["pointerdown", "pointerup", "touchend", "mousedown", "keydown"])
    window.addEventListener(ev, unlock, { capture: true, passive: true });
}

export function playSfx(name: Sfx) {
  load(name).then((buf) => {
    if (!buf || !ctx || !master) return;
    const g = ctx.createGain();
    g.gain.value = SFX_VOLUME;
    g.connect(master);
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.connect(g);
    s.start();
  });
}

let bgm: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
let bgmToken = 0;

// Loops the battle music from the start (stops whatever was playing)
export function playBgm(name: "battle") {
  stopBgm(0.1);
  const token = ++bgmToken;
  load(name).then((buf) => {
    if (!buf || token !== bgmToken || !ctx || !master) return;
    const gain = ctx.createGain();
    gain.gain.value = BGM_VOLUME;
    gain.connect(master);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(gain);
    src.start();
    bgm = { src, gain };
  });
}

export function stopBgm(fadeSeconds = 0.5) {
  bgmToken++;
  if (!bgm || !ctx) return;
  const { src, gain } = bgm;
  bgm = null;
  gain.gain.setTargetAtTime(0, ctx.currentTime, fadeSeconds / 4);
  src.stop(ctx.currentTime + fadeSeconds);
}

// The battle iframe's effects (see the file's top comment)
export function useRsbSfx() {
  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin || e.data?.type !== "rsb:sfx") return;
      if (!SFX.includes(e.data.name)) return;
      if (e.data.name === "win") stopBgm(0.15);
      playSfx(e.data.name);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
}

// --- on / off (kept per device) ---
const mutedListeners = new Set<(m: boolean) => void>();

export function isMuted() {
  try {
    return localStorage.getItem(OFF_KEY) === "1";
  } catch {
    return false;
  }
}

export function setMuted(m: boolean) {
  try {
    if (m) localStorage.setItem(OFF_KEY, "1");
    else localStorage.removeItem(OFF_KEY);
  } catch {}
  if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05);
  mutedListeners.forEach((f) => f(m));
}

export function useMuted(): [boolean, (m: boolean) => void] {
  const [muted, setState] = useState(false);
  useEffect(() => {
    setState(isMuted());
    mutedListeners.add(setState);
    return () => {
      mutedListeners.delete(setState);
    };
  }, []);
  return [muted, setMuted];
}

// --- long music: 待機画面 (home screen and the stage) ---
// Five minutes is too big to decode into memory, so it streams from an <audio> element.
// One element per track: leaving the screen pauses it and coming back carries on from there.
// It's routed through the same Web Audio volume / on-off as the rest (iPhones ignore
// <audio>.volume); if that isn't possible it plays on its own.
type Loop = "home" | "standby";
const loops = new Map<Loop, HTMLAudioElement>();

function loopElement(name: Loop) {
  let el = loops.get(name);
  if (!el) {
    el = new Audio(url(name));
    el.loop = true;
    el.preload = "none";
    const c = audio();
    try {
      if (!c || !master) throw new Error("no Web Audio");
      const gain = c.createGain();
      gain.gain.value = BGM_VOLUME;
      c.createMediaElementSource(el).connect(gain);
      gain.connect(master);
    } catch {
      el.volume = BGM_VOLUME;
      el.muted = isMuted();
      const e = el;
      mutedListeners.add((m) => (e.muted = m));
    }
    loops.set(name, el);
  }
  return el;
}

// Plays the track while `on`. If the browser blocks it because the page hasn't been
// touched yet, it starts on the first tap.
export function useLoopMusic(name: Loop, on: boolean) {
  useEffect(() => {
    if (!on) return;
    const el = loopElement(name);
    const events = ["pointerdown", "keydown"] as const;
    const stopRetry = () => events.forEach((ev) => window.removeEventListener(ev, start, true));
    const start = () => el.play().then(stopRetry, () => {});
    events.forEach((ev) => window.addEventListener(ev, start, true));
    start();
    return () => {
      stopRetry();
      el.pause();
    };
  }, [name, on]);
}

// 決定音 on every button tap in the game. A button with data-sfx="none" makes its own
// sound instead (にげる). The battle's buttons are inside its iframe and aren't affected.
export function useButtonSfx() {
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const b = (e.target as Element | null)?.closest?.("button");
      if (b && !b.disabled && b.dataset.sfx !== "none") playSfx("decide");
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
}
