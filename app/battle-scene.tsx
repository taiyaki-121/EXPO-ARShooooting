"use client";

import { Component, ReactNode, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { BossDef } from "./game-data";
import type { BattleAction } from "./use-battle";

// 3D battle: the player and the teacher stand facing each other and lunge in to hit on
// every attack (driven by BattleAction from use-battle.ts).
//
// Models: drop glTF binaries in public/models/ and they replace the placeholders:
//   public/models/<boss id>.glb  (e.g. yagi.glb) - the teacher
//   public/models/player.glb                    - the player
// Until then the teacher is their cut-out photo standing in the scene and the player
// is a simple stand-in figure. Models are auto-scaled to FIGHTER_HEIGHT and centered.
export const modelUrl = (id: string) => `/models/${id}.glb`;
const PLAYER_MODEL = "player";

const FIGHTER_HEIGHT = 2.2;
// Player front-left (near the camera), teacher back-right, facing each other
const PLAYER_POS = new THREE.Vector3(-0.85, 0, 1.6);
const BOSS_POS = new THREE.Vector3(0.75, 0, -1.2);
// The canvas is tall and narrow (phone portrait), so the camera sits well back
const CAMERA_POS: [number, number, number] = [0, 2.7, 9];
const CAMERA_LOOK = new THREE.Vector3(0, 1.1, 0.2);
const PLAYER_COLOR = new THREE.Color("#19e3f0");
const HIT_COLOR = new THREE.Color("#ff3355");

const LUNGE_S = 0.55; // whole lunge: dash in, hit, return
const LUNGE_REACH = 0.62; // how far toward the target (share of the distance)
const HIT_DELAY_S = 0.2; // target reacts when the attacker arrives
const HIT_S = 0.4;
const AURA_S = 0.9;

type Role = "player" | "boss";

// Does a model file exist? HEAD first so a missing one quietly uses the placeholder.
function useModelAvailable(id: string) {
  const [available, setAvailable] = useState<boolean | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch(modelUrl(id), { method: "HEAD" })
      .then((res) => !cancelled && setAvailable(res.ok))
      .catch(() => !cancelled && setAvailable(false));
    return () => {
      cancelled = true;
    };
  }, [id]);
  return available;
}

function GltfModel({ url, faceTowards }: { url: string; faceTowards: THREE.Vector3 }) {
  const gltf = useLoader(GLTFLoader, url);
  const scene = useMemo(() => {
    const root = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = FIGHTER_HEIGHT / Math.max(size.y, 0.001);
    root.scale.setScalar(scale);
    // Feet on the ground, centered
    root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    return root;
  }, [gltf]);

  // Play the model's first animation (idle etc.) if it has one
  const mixer = useMemo(() => {
    if (gltf.animations.length === 0) return null;
    const m = new THREE.AnimationMixer(scene);
    m.clipAction(gltf.animations[0]).play();
    return m;
  }, [gltf, scene]);
  useEffect(
    () => () => {
      mixer?.stopAllAction();
    },
    [mixer]
  );
  useFrame((_, delta) => mixer?.update(delta));

  // glTF models face +Z; turn toward the opponent
  const yaw = Math.atan2(faceTowards.x, faceTowards.z);
  return (
    <group rotation={[0, yaw, 0]}>
      <primitive object={scene} />
    </group>
  );
}

// Teacher placeholder: their cut-out photo as a standee that always faces the camera
function PhotoStandee({ image, flash }: { image: string; flash: React.RefObject<number> }) {
  const texture = useLoader(THREE.TextureLoader, image);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = useRef<THREE.MeshBasicMaterial>(null);
  const aspect = texture.image ? texture.image.width / texture.image.height : 0.8;
  const h = FIGHTER_HEIGHT * 1.1;

  useFrame(() => {
    // Red flash while being hit
    material.current?.color.setRGB(1, 1 - flash.current * 0.6, 1 - flash.current * 0.6);
  });

  return (
    <mesh position={[0, h / 2, 0]}>
      <planeGeometry args={[h * aspect, h]} />
      <meshBasicMaterial ref={material} map={texture} transparent alphaTest={0.05} side={THREE.DoubleSide} />
    </mesh>
  );
}

// Player placeholder: a simple chunky figure with a sword arm
function StandInPlayer({ flash }: { flash: React.RefObject<number> }) {
  const body = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => {
    body.current?.color.copy(PLAYER_COLOR).lerp(HIT_COLOR, flash.current);
  });
  return (
    <group>
      <mesh position={[0, 0.85, 0]}>
        <capsuleGeometry args={[0.38, 0.75, 6, 16]} />
        <meshStandardMaterial ref={body} color="#19e3f0" roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.75, 0]}>
        <sphereGeometry args={[0.3, 24, 16]} />
        <meshStandardMaterial color="#ffe0bd" roughness={0.6} />
      </mesh>
      {/* sword, held toward the opponent (+Z after facing) */}
      <mesh position={[0.42, 1.05, 0.35]} rotation={[Math.PI / 2.6, 0, 0]}>
        <boxGeometry args={[0.08, 0.95, 0.04]} />
        <meshStandardMaterial color="#e8eef8" metalness={0.8} roughness={0.2} />
      </mesh>
    </group>
  );
}

// Moves one fighter: idle bob, lunge when attacking, shake/flash when hit, aura on
// heal/guard/charge. Everything is keyed off action.seq so each step animates once.
function Fighter({
  role,
  home,
  target,
  action,
  children,
}: {
  role: Role;
  home: THREE.Vector3;
  target: THREE.Vector3;
  action: BattleAction | null;
  children: (flash: React.RefObject<number>) => ReactNode;
}) {
  const group = useRef<THREE.Group>(null);
  const aura = useRef<THREE.Mesh>(null);
  const auraMat = useRef<THREE.MeshBasicMaterial>(null);
  const flash = useRef(0);
  const started = useRef<{ seq: number; t: number } | null>(null);
  const toTarget = useMemo(() => target.clone().sub(home), [home, target]);
  const facing = useMemo(() => toTarget.clone().setY(0).normalize(), [toTarget]);

  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    const now = state.clock.elapsedTime;
    if (action && started.current?.seq !== action.seq) started.current = { seq: action.seq, t: now };
    const t = started.current && action ? now - started.current.t : Infinity;

    const pos = home.clone();
    pos.y += Math.sin(now * 2 + (role === "boss" ? 1 : 0)) * 0.04; // idle bob
    flash.current = 0;
    let auraLevel = 0;

    if (action && t < 2) {
      const mine = action.actor === role;
      if (mine && action.kind === "attack" || mine && action.kind === "miss") {
        // Dash in fast, ease back
        const k = t / LUNGE_S;
        if (k < 1) {
          const reach = k < 0.35 ? k / 0.35 : 1 - (k - 0.35) / 0.65;
          pos.addScaledVector(toTarget, LUNGE_REACH * Math.sin((reach * Math.PI) / 2));
          pos.y += Math.sin(Math.min(1, k / 0.35) * Math.PI) * 0.25; // little hop
        }
      } else if (!mine && action.kind === "attack" && action.amount > 0) {
        // Got hit: knockback shake + red flash
        const k = (t - HIT_DELAY_S) / HIT_S;
        if (k > 0 && k < 1) {
          const strength = (action.crit ? 1.6 : 1) * (1 - k);
          pos.addScaledVector(facing, -0.25 * strength);
          pos.x += Math.sin(k * 40) * 0.06 * strength;
          flash.current = 1 - k;
        }
      } else if (mine && (action.kind === "heal" || action.kind === "guard" || action.kind === "charge")) {
        auraLevel = t < AURA_S ? 1 - t / AURA_S : 0;
        if (auraMat.current) {
          auraMat.current.color.set(
            action.kind === "heal" ? "#3dff9a" : action.kind === "guard" ? "#5aa8ff" : "#c77dff"
          );
        }
      }
    }

    g.position.copy(pos);
    if (aura.current && auraMat.current) {
      aura.current.visible = auraLevel > 0;
      aura.current.scale.setScalar(1 + (1 - auraLevel) * 0.6);
      auraMat.current.opacity = auraLevel * 0.45;
    }
  });

  return (
    <group ref={group}>
      {children(flash)}
      <mesh ref={aura} position={[0, 1.1, 0]} visible={false}>
        <sphereGeometry args={[1.05, 24, 16]} />
        <meshBasicMaterial ref={auraMat} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

// Faces the player figure toward the teacher
function Facing({ from, to, children }: { from: THREE.Vector3; to: THREE.Vector3; children: ReactNode }) {
  const yaw = Math.atan2(to.x - from.x, to.z - from.z);
  return <group rotation={[0, yaw, 0]}>{children}</group>;
}

class ModelErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn("Battle model failed to load", error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function BossBody({ boss, flash, hasModel }: { boss: BossDef; flash: React.RefObject<number>; hasModel: boolean }) {
  const standee = boss.image ? <PhotoStandee image={boss.image} flash={flash} /> : null;
  if (!hasModel) return standee;
  return (
    <ModelErrorBoundary fallback={standee}>
      <GltfModel url={modelUrl(boss.id)} faceTowards={PLAYER_POS.clone().sub(BOSS_POS)} />
    </ModelErrorBoundary>
  );
}

function PlayerBody({ flash, hasModel }: { flash: React.RefObject<number>; hasModel: boolean }) {
  const standIn = (
    <Facing from={PLAYER_POS} to={BOSS_POS}>
      <StandInPlayer flash={flash} />
    </Facing>
  );
  if (!hasModel) return standIn;
  return (
    <ModelErrorBoundary fallback={standIn}>
      <GltfModel url={modelUrl(PLAYER_MODEL)} faceTowards={BOSS_POS.clone().sub(PLAYER_POS)} />
    </ModelErrorBoundary>
  );
}

// Floating damage / heal numbers over each fighter (HTML, keyed by action.seq)
function Popups({ action }: { action: BattleAction | null }) {
  if (!action || (action.kind !== "attack" && action.kind !== "heal" && action.kind !== "miss")) return null;
  const overBoss = action.kind === "attack" ? action.actor === "player" : action.actor === "boss";
  const text =
    action.kind === "miss" ? "MISS" : action.kind === "heal" ? `+${action.amount}` : String(action.amount);
  return (
    <span
      key={action.seq}
      className={`battle-popup ${overBoss ? "on-boss" : "on-player"} ${action.kind} ${action.crit ? "crit" : ""}`}
      aria-hidden="true"
    >
      {text}
    </span>
  );
}

export default function BattleScene({ boss, action }: { boss: BossDef; action: BattleAction | null }) {
  const bossModel = useModelAvailable(boss.id);
  const playerModel = useModelAvailable(PLAYER_MODEL);
  if (bossModel === null || playerModel === null) return null; // checking (a few ms)

  return (
    <div className="battle-scene" aria-label={`${boss.name}とのバトル`}>
      <Canvas
        camera={{ position: CAMERA_POS, fov: 38 }}
        gl={{ alpha: true }}
        dpr={[1, 2]}
        onCreated={({ camera }) => camera.lookAt(CAMERA_LOOK)}
      >
        <ambientLight intensity={1.1} />
        <directionalLight position={[2, 5, 4]} intensity={1.5} />
        <directionalLight position={[-3, 2, -3]} intensity={0.5} />
        {/* soft ground shadows under each fighter */}
        {[PLAYER_POS, BOSS_POS].map((p, i) => (
          <mesh key={i} position={[p.x, 0.01, p.z]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.7, 32]} />
            <meshBasicMaterial color="#000" transparent opacity={0.35} depthWrite={false} />
          </mesh>
        ))}
        <Suspense fallback={null}>
          <Fighter role="boss" home={BOSS_POS} target={PLAYER_POS} action={action}>
            {(flash) => <BossBody boss={boss} flash={flash} hasModel={bossModel} />}
          </Fighter>
          <Fighter role="player" home={PLAYER_POS} target={BOSS_POS} action={action}>
            {(flash) => <PlayerBody flash={flash} hasModel={playerModel} />}
          </Fighter>
        </Suspense>
      </Canvas>
      <Popups action={action} />
    </div>
  );
}
