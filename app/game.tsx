"use client";

import { useEffect, useState } from "react";
import Battle from "./battle";
import CodewordEntry from "./codeword-entry";
import Entry from "./entry";
import { useEventPhase } from "./event-phase";
import Explore from "./explore";
import { ResultsScreen } from "./final-stage";
import RaidScreen from "./raid-screen";
import { BossDef, TITLES, needsStarterGear, parseCode, titleName } from "./game-data";
import Home from "./home";
import { applyWin, chooseStarterGear, computeStats, markSeen, useProgress } from "./progress";
import { useButtonSfx, useLoopMusic } from "./sound";
import StarterGear from "./starter-gear";

type Screen =
  | { name: "home" }
  | { name: "map" }
  | { name: "scan" }
  | { name: "battle"; boss: BossDef };

// A venue QR opened with the phone's own camera lands here as ?qr=<payload>
function takeQrFromUrl() {
  const url = new URL(window.location.href);
  const qr = url.searchParams.get("qr");
  if (qr) {
    url.searchParams.delete("qr");
    window.history.replaceState(null, "", url);
  }
  return qr;
}

export default function Game() {
  const { progress, update, start, signOut, newTitle, dismissTitle } = useProgress();
  const [screen, setScreen] = useState<Screen>({ name: "home" });
  const [scanError, setScanError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingQr, setPendingQr] = useState<string | null>(takeQrFromUrl);
  const phase = useEventPhase();

  function handleQr(text: string) {
    const boss = parseCode(text);
    if (!boss) {
      setScanError("合言葉がちがいます。もう一度たしかめてね。");
      return;
    }
    setScanError(null);
    // Mini-bosses are only for the collect phase
    if (phase !== "collect") {
      setNotice("小ボスの時間は終わりました。");
      setScreen({ name: "home" });
      return;
    }
    update(markSeen(boss.id));
    setScreen({ name: "battle", boss });
  }

  useEffect(() => {
    if (progress && pendingQr) {
      setPendingQr(null);
      handleQr(pendingQr);
    }
  }, [progress, pendingQr]);

  // Sound: 待機画面 music on every screen except a battle (it has its own music) and the
  // stage raid (the stage plays music for the room); 決定音 on button taps
  useLoopMusic("home", screen.name !== "battle" && phase !== "final");
  useButtonSfx();

  if (!progress) {
    return <Entry onJoin={start} />;
  }

  const stats = computeStats(progress);
  const title = newTitle ? TITLES.find((t) => t.id === newTitle) : null;

  let content;
  // Staff switched phases: everyone follows, except a mini-boss battle in progress
  // finishes first so its rewards aren't lost (its もどる button lands here).
  if (phase !== "collect" && screen.name !== "battle") {
    content =
      phase === "final" ? (
        <RaidScreen progress={progress} stats={stats} update={update} />
      ) : (
        <ResultsScreen progress={progress} />
      );
  } else if (screen.name !== "battle" && needsStarterGear(progress)) {
    // First clear: pick 1 of 3 starter gear before anything else
    content = <StarterGear onChoose={(id) => update(chooseStarterGear(id))} />;
  } else if (screen.name === "map") {
    content = (
      <Explore
        progress={progress}
        onCodeword={() => setScreen({ name: "scan" })}
        onHome={() => setScreen({ name: "home" })}
      />
    );
  } else if (screen.name === "scan") {
    content = (
      <CodewordEntry
        onSubmit={handleQr}
        error={scanError}
        onClose={() => {
          setScanError(null);
          setScreen({ name: "home" });
        }}
      />
    );
  } else if (screen.name === "battle") {
    const { boss } = screen;
    content = (
      <Battle
        monster={boss}
        progress={progress}
        stats={stats}
        onFinish={(drops) => {
          if (drops) update(applyWin(boss, drops));
          setScreen({ name: "home" });
        }}
      />
    );
  } else {
    content = (
      <Home
        progress={progress}
        stats={stats}
        update={update}
        onMap={() => setScreen({ name: "map" })}
        onScan={() => setScreen({ name: "scan" })}
        onSignOut={signOut}
      />
    );
  }

  return (
    <>
      {content}
      {(notice || title) && (
        <div className="toast" role="status">
          <span>
            {notice ?? (
              <>
                🏅 称号「<strong>{titleName(title!, progress)}</strong>」を獲得！
              </>
            )}
          </span>
          <button
            className="btn small"
            onClick={() => (notice ? setNotice(null) : dismissTitle())}
          >
            OK
          </button>
        </div>
      )}
    </>
  );
}
