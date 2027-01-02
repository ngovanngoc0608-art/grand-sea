import { FRUITS, ISLANDS, getFruitById, getGunById, getMeleeById, getSwordById } from './data';
import type {
  ActiveQuest,
  AuraSkinId,
  Faction,
  FruitDef,
  FruitStockState,
  IslandDef,
  PlayerSaveData,
  PlayerStats,
  WeaponSlot,
} from './types';

export const AURA_SKINS: { id: AuraSkinId; label: string; color: string; rim: string }[] = [
  { id: 'obsidian', label: 'Đen Cổ Điển', color: '#18181b', rim: '#f8fafc' },
  { id: 'pure_red', label: 'Đỏ Thuần', color: '#b91c1c', rim: '#fca5a5' },
  { id: 'winter_sky', label: 'Hồng Bầu Trời', color: '#db2777', rim: '#fbcfe8' },
  { id: 'snow_white', label: 'Trắng Tuyết', color: '#e2e8f0', rim: '#38bdf8' },
  { id: 'azure', label: 'Xanh Lam', color: '#0369a1', rim: '#bae6fd' },
];

export const AURA_STAGE_THRESHOLDS = [0, 12, 35, 75, 130, 210] as const;
export const AURA_DR_BY_STAGE = [0, 0, 0.1, 0.16, 0.23, 0.3] as const;
export const INSTINCT_LEVEL_THRESHOLDS = [0, 10, 28, 60, 110, 200, 2824] as const;
export const INSTINCT_MAX_VISION_XP = 5000;
export const INSTINCT_REGEN_SEC = 30;

export function getAuraSkinMeta(skin: AuraSkinId) {
  return AURA_SKINS.find((s) => s.id === skin) ?? AURA_SKINS[0];
}

export function getAuraStage(auraXp: number): number {
  let stage = 0;
  for (let i = 1; i < AURA_STAGE_THRESHOLDS.length; i++) {
    if (auraXp >= AURA_STAGE_THRESHOLDS[i]) stage = i;
  }
  return stage;
}

export function getAuraDamageMult(stage: number): number {
  return stage >= 1 ? 1.2 : 1.1;
}

export function getAuraDamageReduction(stage: number): number {
  const clamped = Math.max(0, Math.min(5, Math.floor(stage)));
  return AURA_DR_BY_STAGE[clamped];
}

export function doesAuraBuffAttack(slot: WeaponSlot, fruitId: string | null): boolean {
  // Aura buffs Melee, Sword, Gun, and Dough fruit — NOT other Blox Fruits
  return slot === 1 || slot === 2 || slot === 3 || (slot === 4 && fruitId === 'dough');
}

export function getInstinctLevel(instinctXp: number): number {
  let lv = 1;
  for (let i = 1; i < INSTINCT_LEVEL_THRESHOLDS.length; i++) {
    if (instinctXp >= INSTINCT_LEVEL_THRESHOLDS[i]) lv = i + 1;
  }
  return lv;
}

export function getInstinctMaxDodges(level: number): number {
  return Math.max(2, Math.min(8, Math.floor(level) + 1));
}

export function getInstinctDodgeCost(enemyIsBoss: boolean): number {
  return enemyIsBoss ? 1 : 0.5;
}

export function getInstinctVisionRadius(instinctXp: number): number {
  const t = Math.max(0, Math.min(1, instinctXp / INSTINCT_MAX_VISION_XP));
  return Math.round(620 + t * 680);
}

export const SAVE_STORAGE_KEY = 'grand_sea_blox_fruits_save_v1';
export const STOCK_STORAGE_KEY = 'grand_sea_blox_fruits_stock_v1';
export const STOCK_REFRESH_MS = 4 * 60 * 60 * 1000; // 4 hours like Blox Fruits

export function getExpToNext(level: number): number {
  return Math.round(120 + level * 95 + Math.pow(level, 1.55) * 14);
}

export function computeMaxHp(stats: PlayerStats, level: number): number {
  return Math.round(120 + stats.defense * 22 + level * 8);
}

export function computeMaxEnergy(stats: PlayerStats, level: number): number {
  return Math.round(120 + stats.melee * 18 + level * 4);
}

export function computeAttackDamage(params: {
  slot: WeaponSlot;
  stats: PlayerStats;
  meleeId: PlayerSaveData['meleeId'];
  swordId: string | null;
  gunId: string | null;
  fruitId: string | null;
  auraOn: boolean;
  auraStage?: number;
  chargeRatio?: number;
  skillMult?: number;
  transformed?: boolean;
}): number {
  const {
    slot,
    stats,
    meleeId,
    swordId,
    gunId,
    fruitId,
    auraOn,
    auraStage = 1,
    chargeRatio = 0,
    skillMult = 1,
    transformed = false,
  } = params;
  let base = 10;
  let statBonus = 0;

  if (slot === 1) {
    const melee = getMeleeById(meleeId);
    base = melee.baseDamage;
    statBonus = stats.melee * 2.8;
  } else if (slot === 2) {
    const sword = getSwordById(swordId);
    if (!sword) return 0;
    base = sword.baseDamage;
    statBonus = stats.sword * 3.1;
  } else if (slot === 3) {
    const gun = getGunById(gunId);
    if (!gun) return 0;
    base = gun.baseDamage;
    statBonus = stats.gun * 2.9;
  } else {
    const fruit = getFruitById(fruitId);
    if (!fruit) return 0;
    const rarityMult =
      fruit.rarity === 'mythical' ? 1.55 :
      fruit.rarity === 'legendary' ? 1.35 :
      fruit.rarity === 'rare' ? 1.22 :
      fruit.rarity === 'uncommon' ? 1.12 : 1.0;
    base = 18 * rarityMult;
    statBonus = stats.fruit * 3.55 * rarityMult;
  }

  let dmg = (base + statBonus) * skillMult;
  if (chargeRatio > 0) dmg *= 1 + Math.min(1, chargeRatio) * 0.35; // Hold-to-charge bonus up to +35%
  if (transformed) dmg *= 1.3;
  if (auraOn && doesAuraBuffAttack(slot, fruitId)) dmg *= getAuraDamageMult(auraStage);
  return Math.max(1, Math.round(dmg));
}

export function isLogiaImmune(params: {
  playerFruitId: string | null;
  playerLevel: number;
  enemyLevel: number;
  enemyIsBoss: boolean;
  enemyHasHaki?: boolean;
}): boolean {
  const fruit = getFruitById(params.playerFruitId);
  if (!fruit || fruit.type !== 'elemental') return false;
  if (params.enemyIsBoss || params.enemyHasHaki) return false;
  return params.playerLevel >= params.enemyLevel + 5;
}

export function isBladeImmune(params: {
  playerFruitId: string | null;
  enemyHasSword: boolean;
  enemyHasHaki?: boolean;
}): boolean {
  if (params.playerFruitId !== 'blade') return false;
  if (params.enemyHasHaki) return false;
  return params.enemyHasSword;
}

export function getWaterDamagePerSec(params: {
  fruitId: string | null;
  maxHp: number;
  canWalkOnWater: boolean;
  inBoat: boolean;
  isFlying: boolean;
}): number {
  if (!params.fruitId) return 0; // No fruit -> can swim safely!
  if (params.inBoat || params.isFlying || params.canWalkOnWater) return 0;
  return Math.max(25, Math.round(params.maxHp * 0.24)); // Drown very fast with Devil Fruit!
}

export function getIslandDimensions(isl: IslandDef): { rx: number; ry: number } {
  return {
    rx: isl.rx ?? (isl.shape === 'oval' ? isl.radius * 1.12 : isl.radius),
    ry: isl.ry ?? isl.radius,
  };
}

export function findIslandAtPoint(x: number, y: number, margin = 0): IslandDef | null {
  for (const isl of ISLANDS) {
    const { rx, ry } = getIslandDimensions(isl);
    const dx = x - isl.x;
    const dy = y - isl.y;

    if (isl.shape === 'square_outpost' || isl.shape === 'rect_fortress') {
      if (Math.abs(dx) <= rx + margin && Math.abs(dy) <= ry + margin) {
        return isl;
      }
      continue;
    }

    if (isl.shape === 'semicircle') {
      const flatX = rx * 0.62 + margin;
      if (dx <= flatX && (dx * dx) / ((rx + margin) * (rx + margin)) + (dy * dy) / ((ry + margin) * (ry + margin)) <= 1) {
        return isl;
      }
      continue;
    }

    if (isl.shape === 'jungle_bridge' && isl.subIsland) {
      const mainHit =
        (dx * dx) / ((rx + margin) * (rx + margin)) +
        (dy * dy) / ((ry + margin) * (ry + margin)) <= 1;
      if (mainHit) return isl;
      const sx = isl.x + isl.subIsland.dx;
      const sy = isl.y + isl.subIsland.dy;
      if (Math.hypot(x - sx, y - sy) <= isl.subIsland.r + margin) return isl;
      // Walkable wooden bridge deck between main island and east sub-island
      const bLeft = isl.x + rx - 60 - margin;
      const bRight = sx - isl.subIsland.r + 60 + margin;
      const bTop = sy - 46 - margin;
      const bBot = sy + 46 + margin;
      if (x >= bLeft && x <= bRight && y >= bTop && y <= bBot) return isl;
      continue;
    }

    const erx = rx + margin;
    const ery = ry + margin;
    if (erx > 0 && ery > 0 && (dx * dx) / (erx * erx) + (dy * dy) / (ery * ery) <= 1) {
      return isl;
    }
  }
  return null;
}

export function isLandPoint(x: number, y: number): boolean {
  return findIslandAtPoint(x, y, -6) !== null;
}

export function canMoveBoatTo(x: number, y: number, worldSize: number): boolean {
  const pad = 70;
  if (x < pad || y < pad || x > worldSize - pad || y > worldSize - pad) return false;
  // Boat MUST stay on water — cannot enter island land!
  return findIslandAtPoint(x, y, 22) === null;
}

export function getGachaCost(level: number): number {
  // Accessible at low levels so players can experience gacha quickly, scaling up smoothly
  if (level <= 15) return 500;
  return Math.round(500 + (level - 15) * 450);
}

export function rollGachaFruit(rng: () => number = Math.random): FruitDef {
  const totalWeight = FRUITS.reduce((sum, f) => sum + f.gachaWeight, 0);
  let pick = rng() * totalWeight;
  for (const fruit of FRUITS) {
    pick -= fruit.gachaWeight;
    if (pick <= 0) return fruit;
  }
  return FRUITS[0];
}

export function generateFruitStock(nowMs = Date.now(), rng: () => number = Math.random): FruitStockState {
  // Always keep 2 common/uncommon + 2 rare + 1-2 legendary/mythical chance like Blox Fruits dealer
  const commons = FRUITS.filter((f) => f.rarity === 'common' || f.rarity === 'uncommon');
  const rares = FRUITS.filter((f) => f.rarity === 'rare');
  const highTier = FRUITS.filter((f) => f.rarity === 'legendary' || f.rarity === 'mythical');

  const chosen = new Set<string>();
  const addRandom = (list: FruitDef[]) => {
    if (list.length === 0) return;
    const item = list[Math.floor(rng() * list.length)];
    chosen.add(item.id);
  };

  addRandom(commons);
  addRandom(commons);
  addRandom(commons);
  addRandom(rares);
  addRandom(rares);
  if (rng() < 0.65) addRandom(highTier);
  if (rng() < 0.35) addRandom(highTier);
  // Ensure Smoke, Blade, Flame, Ice, Light are easy to discover on first stock
  return {
    refreshAtMs: nowMs + STOCK_REFRESH_MS,
    fruitIds: Array.from(chosen),
  };
}

export function getMasteryForFruitOrMelee(mastery: Record<string, number>, key: string): number {
  return mastery[key] ?? 1;
}

export function applyExpAndLevelUp(
  level: number,
  exp: number,
  statPoints: number,
  gainedExp: number,
): { level: number; exp: number; statPoints: number; leveledUpCount: number } {
  let lv = level;
  let curExp = exp + gainedExp;
  let pts = statPoints;
  let leveledUpCount = 0;

  while (lv < 700) {
    const req = getExpToNext(lv);
    if (curExp >= req) {
      curExp -= req;
      lv += 1;
      pts += 3;
      leveledUpCount += 1;
    } else {
      break;
    }
  }
  return { level: lv, exp: curExp, statPoints: pts, leveledUpCount };
}

export function advanceQuestProgress(
  quest: ActiveQuest | null,
  killedEnemyTypeId: string,
  requiredEnemyTypeId: string,
): { quest: ActiveQuest | null; completed: boolean } {
  if (!quest) return { quest: null, completed: false };
  if (killedEnemyTypeId !== requiredEnemyTypeId) return { quest, completed: false };
  const next = quest.progress + 1;
  if (next >= quest.requiredCount) {
    return { quest: null, completed: true };
  }
  return { quest: { ...quest, progress: next }, completed: false };
}

export function createNewSave(faction: Faction): PlayerSaveData {
  const starterId = faction === 'marine' ? 'marine_starter' : 'starter';
  const starter = ISLANDS.find((i) => i.id === starterId) ?? ISLANDS[0];
  return {
    version: 1,
    faction,
    level: 1,
    exp: 0,
    beli: 1000, // Enough for a Katana or Starter Gacha roll soon after first quest
    bounty: 0,
    statPoints: 0,
    stats: { melee: 1, defense: 1, sword: 1, gun: 1, fruit: 1 },
    equippedSlot: 1,
    meleeId: 'combat',
    unlockedMelees: ['combat'],
    swordId: null,
    unlockedSwords: [],
    gunId: null,
    unlockedGuns: [],
    fruitId: null, // Starts with NO Devil Fruit as requested!
    storedFruits: [],
    mastery: { combat: 1 },
    hasAura: false,
    hasInstinct: false,
    hasAirJump: false,
    auraOn: false,
    auraXp: 0,
    auraSkin: 'obsidian',
    instinctOn: false,
    instinctXp: 0,
    respawnIslandId: starter.id,
    secretsSolved: false,
    x: starter.x,
    y: starter.y - Math.round(getIslandDimensions(starter).ry * 0.44),
    activeQuest: null,
    totalKills: 0,
    bossesDefeated: [],
  };
}

export function parseSaveData(raw: string | null): PlayerSaveData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
    if (!parsed || typeof parsed.level !== 'number' || !parsed.stats) return null;
    const base = createNewSave(parsed.faction === 'marine' ? 'marine' : 'pirate');
    return {
      ...base,
      ...parsed,
      stats: { ...base.stats, ...parsed.stats },
      unlockedMelees: Array.isArray(parsed.unlockedMelees) ? parsed.unlockedMelees : ['combat'],
      unlockedSwords: Array.isArray(parsed.unlockedSwords) ? parsed.unlockedSwords : [],
      unlockedGuns: Array.isArray(parsed.unlockedGuns) ? parsed.unlockedGuns : [],
      storedFruits: Array.isArray(parsed.storedFruits) ? parsed.storedFruits : [],
      mastery: parsed.mastery && typeof parsed.mastery === 'object' ? parsed.mastery : { combat: 1 },
      auraXp: typeof parsed.auraXp === 'number' ? parsed.auraXp : 0,
      auraSkin: parsed.auraSkin && AURA_SKINS.some((s) => s.id === parsed.auraSkin) ? parsed.auraSkin : 'obsidian',
      instinctXp: typeof parsed.instinctXp === 'number' ? parsed.instinctXp : 0,
      bossesDefeated: Array.isArray(parsed.bossesDefeated) ? parsed.bossesDefeated : [],
    };
  } catch {
    return null;
  }
}

export function formatBeli(amount: number): string {
  return Math.round(amount).toLocaleString('en-US');
}

export function getBoatCost(faction: Faction): number {
  return faction === 'marine' ? 300 : 1000;
}

export const NPC_SAFE_RADIUS_QUEST = 190;
export const NPC_SAFE_RADIUS_OTHER = 150;

export function isPlayerInNpcSafeZone(
  px: number,
  py: number,
  npcs: ReadonlyArray<{ x: number; y: number; kind: string }>,
): boolean {
  for (const npc of npcs) {
    const safeR = npc.kind === 'quest' ? NPC_SAFE_RADIUS_QUEST : NPC_SAFE_RADIUS_OTHER;
    if (Math.hypot(px - npc.x, py - npc.y) <= safeR) {
      return true;
    }
  }
  return false;
}

