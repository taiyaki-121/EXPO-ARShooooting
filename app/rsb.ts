import { BASE_STATS, BOSSES, skillLevel, type BossDef, type Progress, type Stats } from "./game-data";

// Bridge to the random-skill battle (public/battle/random_skill_battle.html), which runs
// in an iframe. The game passes the teacher and the player as #cfg=<json>; the page posts
// {type:"rsb:end", won, turns} back when the battle is over.
export const RSB_URL = "/battle/random_skill_battle.html";

type El = "fire" | "ice" | "thunder" | "wind" | "blast" | "dark";
type Res = "w" | "r" | "n"; // じゃくてん ×1.5 / たいせい ×0.5 / むこう ×0

// Each teacher's element profile and signature spell (skill index in the battle page's S
// list: 17 ひのたま 火, 21 つららうち 氷, 25 かまいたち 風, 26 いなずま 雷, 23 ばくはつ 爆,
// 27 やみのたま 闇). Placeholders - tune with the battle designer.
const TEACHER_ELEMENTS: Record<string, { res: Partial<Record<El, Res>>; spell: number }> = {
  suzuki: { res: { wind: "w", ice: "r" }, spell: 21 },
  osawa: { res: { ice: "w", fire: "r" }, spell: 17 },
  yagi: { res: { thunder: "w", dark: "r", fire: "r" }, spell: 27 },
  ohashi: { res: { dark: "w", thunder: "r" }, spell: 26 },
  shibata: { res: { fire: "w", wind: "r" }, spell: 25 },
  futamura: { res: { blast: "w", ice: "r" }, spell: 21 },
  kano: { res: { ice: "w", blast: "r" }, spell: 23 },
  kato: { res: { thunder: "w", wind: "r" }, spell: 25 },
};

const DEFAULT_ELEMENTS = { res: { thunder: "w", fire: "r" } as Partial<Record<El, Res>>, spell: 17 };

// Where each teacher is fought: the room that goes with their 合言葉, drawn in
// public/battle/rooms/<room>.svg. A teacher not listed is fought in the corridor.
type Room = { place: string; room?: string };
const TEACHER_ROOMS: Record<string, Room> = {
  suzuki: { place: "としょしつ", room: "library" }, // ことのは
  osawa: { place: "たいいくかん", room: "gym" }, // たいいく
  yagi: { place: "りかしつ", room: "lab" }, // じっけん
  ohashi: { place: "かていかしつ", room: "homeec" }, // さいほう
  shibata: { place: "すうがくの きょうしつ", room: "math" }, // けいさん
  futamura: { place: "えいごの きょうしつ", room: "english" }, // はろー
  kano: { place: "ぎじゅつしつ", room: "workshop" }, // はぐるま
  kato: { place: "ひみつの カフェ", room: "cafe" }, // こーひー
};

const CORRIDOR: Room = { place: "がっこうの ろうか" };

// A teacher at least this fast acts twice per turn (like the prototype's boss)
const DOUBLE_ACTION_SPEED = 15;

// Element of each signature spell, reused as the element of that teacher's ★ skill card
const SPELL_ELEMENT: Record<number, El> = { 17: "fire", 21: "ice", 25: "wind", 26: "thunder", 23: "blast", 27: "dark" };

// Total wins needed before each part of the battle unlocks (fewer things to learn at first)
const UNLOCK_COMBO_WINS = 1; // れんけい・「連」マーク
const UNLOCK_TABS_WINS = 3; // ほじょ／じゃま タブ

export type RsbResult = { won: boolean; turns: number };

export function rsbConfig(boss: BossDef, stats: Stats, nickname: string, progress: Progress) {
  const el = TEACHER_ELEMENTS[boss.id] ?? DEFAULT_ELEMENTS;
  const wins = BOSSES.reduce((sum, b) => sum + (progress.defeated[b.id] ?? 0), 0);
  // Every teacher beaten so far adds their skill as a ★ card (stronger / more often by level)
  const skillCards = BOSSES.filter((b) => skillLevel(progress.defeated[b.id] ?? 0) > 0).map((b) => ({
    n: b.skill.name,
    teacher: b.name,
    lv: skillLevel(progress.defeated[b.id] ?? 0),
    el: SPELL_ELEMENT[(TEACHER_ELEMENTS[b.id] ?? DEFAULT_ELEMENTS).spell],
  }));
  const { place, room } = TEACHER_ROOMS[boss.id] ?? CORRIDOR;
  return {
    embed: true,
    place,
    room,
    unlock: { combo: wins >= UNLOCK_COMBO_WINS, tabs: wins >= UNLOCK_TABS_WINS },
    autoHelper: true,
    handMax: 8,
    hideWeak: true,
    skillCards,
    foe: {
      n: boss.name,
      img: boss.image,
      model: boss.model, // 3D model in battle when the teacher has one (else the photo)
      fl: boss.description,
      hp: boss.hp * 7,
      mp: 99,
      atk: Math.round(26 + boss.attackPercent * 1.2),
      def: Math.round(18 + boss.hp / 10),
      mag: 30,
      spd: boss.speed * 3,
      acts: boss.speed >= DOUBLE_ACTION_SPEED ? 2 : 1,
      boss: true,
      res: el.res,
      ai: [
        ["atk", 3],
        ["tackle", 2],
        ["shield", 1],
        ["roar", 1],
        [el.spell, 2],
      ],
    },
    // The game's skills and gear carry into the battle as attack / すばやさ
    hero: {
      n: nickname,
      atk: 44 + (stats.attack - BASE_STATS.attack) * 2,
      spd: 30 + (stats.speed - BASE_STATS.speed) * 2,
    },
    helper: { n: "なかま" },
  };
}

// Stage raid: the same battle in raid mode - only the player's character, one card per turn.
// The phone's copy of the boss never falls (its HP is just a damage calculator); the shared
// HP, the timer and the boss's hits come from the game via postMessage (raid-screen.tsx).
export function rsbRaidConfig(
  boss: { name: string; image?: string; def: number; res: Record<string, Res>; intro: string },
  stats: Stats,
  nickname: string,
  progress: Progress
) {
  const base = rsbConfig(BOSSES[0], stats, nickname, progress);
  return {
    ...base,
    raid: true,
    place: "ステージ",
    room: undefined, // the stage raid keeps the default background
    unlock: { combo: false, tabs: false }, // one card a turn: no combos / support tab
    foe: {
      n: boss.name,
      img: boss.image,
      fl: boss.intro,
      hp: 99999,
      mp: 0,
      atk: 1,
      def: boss.def,
      mag: 1,
      spd: 1,
      acts: 0,
      boss: true,
      res: boss.res,
      ai: [["atk", 1]],
    },
  };
}

export const rsbSrc = (cfg: ReturnType<typeof rsbConfig> | ReturnType<typeof rsbRaidConfig>) =>
  `${RSB_URL}#cfg=${encodeURIComponent(JSON.stringify(cfg))}`;
