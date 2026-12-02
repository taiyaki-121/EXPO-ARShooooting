// Turn-based battle moves. Every move is unlocked from the start; each turn the player
// is dealt HAND_SIZE random ones and picks one, so newcomers and regulars draw from the
// same pool. Stats (attack, すばやさ) still come from skills and gear.
// Names and numbers are placeholders - tune freely.

export type MoveDef = {
  id: string;
  name: string;
  emoji: string;
  description: string;
  // attack: hits `hits` times for attack × power each. heal: restores `heal`% of max HP.
  // guard: halves damage taken this turn. charge: next attack ×2.
  kind: "attack" | "heal" | "guard" | "charge";
  power?: number;
  hits?: number;
  heal?: number;
  priority?: boolean; // acts first this turn regardless of すばやさ
  accuracy?: number; // 0-1, default 1
  drain?: number; // heals this share of the damage dealt
};

export const HAND_SIZE = 5;

export const MOVES: MoveDef[] = [
  { id: "punch", name: "こうげき", emoji: "👊", kind: "attack", power: 1, description: "ふつうの攻撃" },
  { id: "chalk", name: "チョーク投げ", emoji: "🖍️", kind: "attack", power: 0.8, priority: true, description: "必ず先に動ける" },
  { id: "eraser", name: "黒板消しアタック", emoji: "🧽", kind: "attack", power: 1.3, description: "少し強い攻撃" },
  { id: "textbook", name: "教科書スマッシュ", emoji: "📕", kind: "attack", power: 1.8, accuracy: 0.75, description: "強いがはずれることも" },
  { id: "flurry", name: "連続ノック", emoji: "✊", kind: "attack", power: 0.5, hits: 3, description: "3回攻撃" },
  { id: "pencil", name: "えんぴつ乱れ打ち", emoji: "✏️", kind: "attack", power: 0.35, hits: 5, description: "5回攻撃" },
  { id: "allnighter", name: "徹夜の一撃", emoji: "🌙", kind: "attack", power: 2.5, accuracy: 0.5, description: "大ダメージ、命中50%" },
  { id: "report", name: "レポート提出", emoji: "📄", kind: "attack", power: 1.1, drain: 0.5, description: "与えたダメージの半分回復" },
  { id: "dash", name: "廊下ダッシュ", emoji: "💨", kind: "attack", power: 1.1, priority: true, description: "先に動ける攻撃" },
  { id: "lunch", name: "お弁当タイム", emoji: "🍱", kind: "heal", heal: 35, description: "HPを35%回復" },
  { id: "nap", name: "保健室で休む", emoji: "🛏️", kind: "heal", heal: 60, description: "HPを60%回復" },
  { id: "snack", name: "おやつ", emoji: "🍙", kind: "heal", heal: 20, priority: true, description: "先にHPを20%回復" },
  { id: "notebook", name: "ノートでガード", emoji: "📓", kind: "guard", priority: true, description: "このターンのダメージ半減" },
  { id: "focus", name: "集中する", emoji: "🧘", kind: "charge", description: "次の攻撃が2倍" },
  { id: "cram", name: "一夜漬け", emoji: "📚", kind: "charge", priority: true, description: "先に動いて次の攻撃2倍" },
];

// HAND_SIZE distinct random moves, always including at least one attack
export function dealHand(): MoveDef[] {
  const pool = [...MOVES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const hand = pool.slice(0, HAND_SIZE);
  if (!hand.some((m) => m.kind === "attack")) {
    hand[0] = pool.slice(HAND_SIZE).find((m) => m.kind === "attack")!;
  }
  return hand;
}
