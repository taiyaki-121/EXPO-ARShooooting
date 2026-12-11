"use client";

import { CSSProperties, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

type Move = { id: string; label: string };

// Procedural moves, for models without animation clips: parts named head / armL / armR /
// book get extra motion, other models just jump and spin.
type ProcAction = "wave" | "jump" | "spin" | "book";
const PROC_MOVES: Move[] = [
  { id: "wave", label: "👋 あいさつ" },
  { id: "jump", label: "🦘 ジャンプ" },
  { id: "spin", label: "💫 まわる" },
  { id: "book", label: "📖 じゅぎょう" },
];
const DURATION: Record<ProcAction, number> = { wave: 1.6, jump: 0.9, spin: 1.1, book: 1.8 };

// Animation clips made in Blender (see teacherClips). "idle" loops; the others are buttons.
const CLIP_MOVES: Move[] = [
  { id: "attack", label: "👊 こうげき" },
  { id: "defend", label: "🛡️ ぼうぎょ" },
  { id: "special", label: "✨ ひっさつ" },
  { id: "start", label: "🚀 バトルスタート" },
  { id: "hit", label: "😵 やられ" },
  { id: "walk", label: "🚶 あるく" },
];

// The teacher models are exported from Blender as one timeline with every move on it, and a
// table of where each move is (scene extras: {"fps":24,"clips":{"idle":[401,592],...}}).
// Cut that timeline into one clip per move.
export function teacherClips(gltf: GLTF): Record<string, THREE.AnimationClip> {
  const out: Record<string, THREE.AnimationClip> = {};
  let info: { fps: number; clips: Record<string, [number, number]> } | null = null;
  try {
    info = JSON.parse(gltf.scene.userData.clips);
  } catch {
    return out;
  }
  if (!info || !gltf.animations.length) return out;
  const all = new THREE.AnimationClip("all", -1, gltf.animations.flatMap((a) => a.tracks));
  for (const [name, [start, end]] of Object.entries(info.clips)) {
    out[name] = THREE.AnimationUtils.subclip(all, name, start, end, info.fps);
  }
  return out;
}

type Props = {
  url: string;
  hue?: number;
  // Called when the teacher reacts (tap or button), e.g. to play their voice line
  onAction?: (action: string) => void;
};

// Playable 3D teacher for the 図鑑: drag to turn them, tap them or press a button to make
// them move. Teachers modelled in Blender play their own moves; others get simple motions.
export default function Teacher3D({ url, hue = 230, onAction }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const play = useRef<(a: string) => void>(() => {});
  const onActionRef = useRef(onAction);
  onActionRef.current = onAction;
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [moves, setMoves] = useState<Move[]>(PROC_MOVES);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let alive = true;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x445066, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(2, 4, 3);
    scene.add(sun);

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 32),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 })
    );
    shadow.rotation.x = -Math.PI / 2;
    scene.add(shadow);

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 1.15, 5.4);
    camera.lookAt(0, 1, 0);

    const resize = () => {
      const w = el.clientWidth || 300;
      const h = el.clientHeight || 400;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const turn = new THREE.Group(); // drag rotation
    const pose = new THREE.Group(); // procedural motion
    turn.add(pose);
    scene.add(turn);

    let parts: { head?: THREE.Object3D; armL?: THREE.Object3D; armR?: THREE.Object3D; book?: THREE.Object3D } = {};
    const rest = new Map<THREE.Object3D, THREE.Euler>();

    // Clip playback: idle loops, a move plays once and then fades back to idle
    let mixer: THREE.AnimationMixer | null = null;
    let clips: Record<string, THREE.AnimationClip> = {};
    let idle: THREE.AnimationAction | null = null;
    let current: THREE.AnimationAction | null = null;
    let available: Move[] = PROC_MOVES;

    new GLTFLoader().load(
      url,
      (gltf) => {
        if (!alive) return;
        const model = gltf.scene;
        clips = teacherClips(gltf);
        if (Object.keys(clips).length) {
          mixer = new THREE.AnimationMixer(model);
          if (clips.idle) {
            idle = mixer.clipAction(clips.idle);
            idle.play();
          }
          mixer.update(0); // measure the model in its idle pose, not the bind pose
          mixer.addEventListener("finished", (e) => {
            if (e.action !== current) return;
            current.fadeOut(0.3);
            idle?.reset().fadeIn(0.3).play();
            current = null;
          });
          available = CLIP_MOVES.filter((m) => clips[m.id]);
        } else if (gltf.animations.length) {
          mixer = new THREE.AnimationMixer(model);
          mixer.clipAction(gltf.animations[0]).play();
        }
        model.traverse((o) => {
          // Animated parts can leave the bounds measured at rest: never cull them
          if ((o as THREE.Mesh).isMesh) o.frustumCulled = false;
        });
        // Same size for every model: 2 units tall (or 2.4 wide, for 大澤先生's wings), feet on
        // the floor, centered
        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const s = Math.min(2 / (size.y || 1), 2.4 / (size.x || 1));
        model.scale.setScalar(s);
        const c = box.getCenter(new THREE.Vector3());
        model.position.set(-c.x * s, -box.min.y * s, -c.z * s);
        pose.add(model);
        parts = {
          head: model.getObjectByName("head"),
          armL: model.getObjectByName("armL"),
          armR: model.getObjectByName("armR"),
          book: model.getObjectByName("book"),
        };
        for (const p of Object.values(parts)) if (p) rest.set(p, p.rotation.clone());
        setMoves(available);
        setStatus("ready");
      },
      undefined,
      () => alive && setStatus("error")
    );

    // Current procedural action
    let action: ProcAction | null = null;
    let actionT = 0;
    play.current = (a) => {
      const clip = clips[a];
      if (mixer && clip) {
        const next = mixer.clipAction(clip);
        next.reset();
        next.setLoop(THREE.LoopOnce, 1);
        next.clampWhenFinished = true;
        next.fadeIn(0.2).play();
        if (current && current !== next) current.fadeOut(0.2);
        idle?.fadeOut(0.2);
        current = next;
      } else if (a in DURATION) {
        action = a as ProcAction;
        actionT = 0;
      }
      onActionRef.current?.(a);
    };

    // Drag to turn, tap to react
    let yaw = 0;
    let spinVel = 0;
    let down: { x: number; y: number; yaw: number; t: number } | null = null;
    let lastX = 0;
    let releasedAt = 0;
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY, yaw, t: performance.now() };
      lastX = e.clientX;
      spinVel = 0;
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      yaw = down.yaw + (e.clientX - down.x) * 0.012;
      spinVel = (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
    };
    const onUp = (e: PointerEvent) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (moved < 8 && performance.now() - down.t < 400) {
        play.current(available[Math.floor(Math.random() * available.length)].id);
      }
      down = null;
      releasedAt = performance.now();
    };
    const canvas = renderer.domElement;
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    const clock = new THREE.Clock();
    const setRot = (o: THREE.Object3D | undefined, x = 0, y = 0, z = 0) => {
      const r = o && rest.get(o);
      if (o && r) o.rotation.set(r.x + x, r.y + y, r.z + z);
    };

    renderer.setAnimationLoop(() => {
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;
      mixer?.update(dt);

      // Spin keeps going a little after a flick, then they turn back to face the player
      if (!down) {
        yaw += spinVel;
        spinVel *= 0.92;
        if (performance.now() - releasedAt > 1500 || action || current) {
          const front = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2;
          yaw += (front - yaw) * 0.06;
        }
      }
      turn.rotation.y = yaw;

      // Models with their own idle animation need no procedural idle
      if (idle) {
        renderer.render(scene, camera);
        return;
      }

      // Idle: breathing and a slight arm sway
      let y = Math.sin(t * 2) * 0.015;
      let spin = 0;
      let headX = Math.sin(t * 0.9) * 0.04;
      let armL = Math.sin(t * 1.6) * 0.05;
      let armR = -Math.sin(t * 1.6) * 0.05;
      let armRX = 0;
      let bookX = 0;

      if (action) {
        actionT += dt;
        const k = actionT / DURATION[action];
        if (k >= 1) action = null;
        else if (action === "wave") {
          armL = 2.6 + Math.sin(actionT * 14) * 0.35; // raise the left arm and wave
          headX = Math.sin(k * Math.PI * 2) * 0.25; // nod
        } else if (action === "jump") {
          y = Math.sin(k * Math.PI) * 0.55;
          armL = Math.sin(k * Math.PI) * 1.2;
          armR = -Math.sin(k * Math.PI) * 1.2;
        } else if (action === "spin") {
          spin = k * Math.PI * 2;
          y = Math.sin(k * Math.PI) * 0.15;
        } else if (action === "book") {
          const up = Math.sin(Math.min(1, k * 2.5) * Math.PI * 0.5) * (k > 0.8 ? (1 - k) / 0.2 : 1);
          armRX = -1.4 * up; // hold the book up in front
          bookX = 0.6 * up;
          headX = -0.15 * up + Math.sin(actionT * 10) * 0.05 * up;
        }
      }

      pose.position.y = y;
      pose.rotation.y = spin;
      shadow.scale.setScalar(1 - y * 0.5);
      setRot(parts.head, headX);
      setRot(parts.armL, 0, 0, armL);
      setRot(parts.armR, armRX, 0, armR);
      setRot(parts.book, bookX);
      renderer.render(scene, camera);
    });

    return () => {
      alive = false;
      play.current = () => {};
      renderer.setAnimationLoop(null);
      mixer?.stopAllAction();
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          const m = o.material as THREE.Material | THREE.Material[];
          (Array.isArray(m) ? m : [m]).forEach((x) => {
            for (const v of Object.values(x)) if (v instanceof THREE.Texture) v.dispose();
            x.dispose();
          });
        }
      });
      renderer.dispose();
      canvas.remove();
    };
  }, [url]);

  return (
    <div className="teacher-3d" style={{ "--h": hue } as CSSProperties}>
      <div className="teacher-3d-view" ref={host}>
        {status !== "ready" && (
          <p className="teacher-3d-status">{status === "loading" ? "よみこみ中…" : "3Dモデルを よみこめませんでした"}</p>
        )}
      </div>
      <small className="teacher-3d-hint">ドラッグで まわす・タッチで リアクション</small>
      <div className="teacher-3d-actions">
        {moves.map((a) => (
          <button key={a.id} className="btn" disabled={status !== "ready"} onClick={() => play.current(a.id)}>
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}
