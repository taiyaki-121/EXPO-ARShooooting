"use client";

import { useMuted } from "./sound";

// 🔊 / 🔇: turns the game's music and effects on or off on this device
export default function SoundButton({ className = "" }: { className?: string }) {
  const [muted, setMuted] = useMuted();
  return (
    <button
      type="button"
      className={`btn small sound-btn ${className}`}
      aria-label={muted ? "音を出す" : "音を消す"}
      aria-pressed={!muted}
      onClick={() => setMuted(!muted)}
    >
      <span aria-hidden="true">{muted ? "🔇" : "🔊"}</span>
    </button>
  );
}
