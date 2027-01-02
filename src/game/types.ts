export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type Faction = 'pirate' | 'marine';

export type FruitRarity = 'common' | 'uncommon' | 'rare' | 'legendary' | 'mythical';

export type FruitType = 'elemental' | 'natural' | 'beast';

export type SkillKey = 'Z' | 'X' | 'C' | 'V' | 'F';

export type AuraSkinId = 'obsidian' | 'pure_red' | 'winter_sky' | 'snow_white' | 'azure';

export type WeaponSlot = 1 | 2 | 3 | 4; // 1: Melee, 2: Sword, 3: Gun, 4: Blox Fruit

export type IslandBiome =
  | 'starter'
  | 'marine_starter'
  | 'mob_island'
  | 'jungle'
  | 'pirate_village'
  | 'desert'
  | 'frozen'
  | 'middle_town'
  | 'marine_fortress'
  | 'lower_sky'
  | 'mid_sky'
  | 'prison'
  | 'colosseum'
  | 'magma'
  | 'underwater'
  | 'upper_sky'
  | 'fountain';

export type IslandShape =
  | 'circle'
  | 'oval'
  | 'cluster'
  | 'irregular_circle'
  | 'square_outpost'
  | 'sandbar'
  | 'walled_circle'
  | 'colosseum_ring'
  | 'jungle_bridge'
  | 'semicircle'
  | 'stepped_mountain'
  | 'rect_fortress'
  | 'volcano'
  | 'desert_expanse'
  | 'marine_citadel'
  | 'underwater_dome'
  | 'canal_city'
  | 'cloud_tier';

export type NpcKind =
  | 'quest'
  | 'fruit_dealer'
  | 'fruit_gacha'
  | 'sword_dealer'
  | 'gun_dealer'
  | 'melee_dark_step'
  | 'melee_electric'
  | 'melee_water_kung_fu'
  | 'secrets_master'
  | 'haki_teacher'
  | 'remove_fruit'
  | 'respawn'
  | 'boat_dealer';

export interface FruitSkillDef {
  key: SkillKey;
  name: string;
  description: string;
  masteryReq: number;
  cooldown: number;
  energyCost: number;
  damageMult: number;
  range: number;
  radius: number;
  kind:
    | 'projectile'
    | 'barrage'
    | 'beam'
    | 'aoe'
    | 'slam'
    | 'dash_attack'
    | 'teleport_kick'
    | 'transform'
    | 'flight'
    | 'warp'
    | 'invis'
    | 'grab'
    | 'pull'
    | 'donut'
    | 'domain';
  stunSec?: number;
  burnSec?: number;
  knockback?: number;
  color: string;
  secondaryColor?: string;
}

export interface FruitDef {
  id: string;
  name: string;
  viName: string;
  rarity: FruitRarity;
  type: FruitType;
  price: number;
  gachaWeight: number;
  color: string;
  accentColor: string;
  bgColor: string;
  image?: string;
  passive?: string;
  hasFury?: boolean;
  waterWalkWhenTransformed?: boolean;
  waterWalkWhenFlight?: boolean;
  skills: FruitSkillDef[];
}

export interface MeleeSkillDef {
  key: SkillKey;
  name: string;
  masteryReq: number;
  cooldown: number;
  energyCost: number;
  damageMult: number;
  range: number;
  radius: number;
  kind: 'strike' | 'dash_kick' | 'aoe' | 'barrage' | 'beam';
  color: string;
}

export interface MeleeDef {
  id: 'combat' | 'advanced_combat' | 'dark_step' | 'electric' | 'water_kung_fu';
  name: string;
  viName: string;
  price: number;
  baseDamage: number;
  color: string;
  unlockHint: string;
  skills: MeleeSkillDef[];
}

export interface SwordDef {
  id: string;
  name: string;
  price: number;
  baseDamage: number;
  range: number;
  color: string;
  skills: MeleeSkillDef[];
}

export interface GunDef {
  id: string;
  name: string;
  price: number;
  baseDamage: number;
  range: number;
  cooldown: number;
  color: string;
}

export interface IslandProp {
  kind:
    | 'palm'
    | 'pine'
    | 'cactus'
    | 'rock'
    | 'house'
    | 'pillar'
    | 'tower'
    | 'fountain'
    | 'crate'
    | 'cloud'
    | 'bubble'
    | 'crater'
    | 'jail'
    | 'arch'
    | 'chest'
    | 'windmill'
    | 'pyramid'
    | 'dune'
    | 'factory'
    | 'whirlpool'
    | 'cave'
    | 'hq_tower'
    | 'palace'
    | 'temple';
  x: number;
  y: number;
  scale?: number;
  color?: string;
}

export interface NpcDef {
  id: string;
  name: string;
  roleLabel: string;
  kind: NpcKind;
  islandId: string;
  x: number;
  y: number;
  shirtColor: string;
  hairColor: string;
  hatColor?: string;
}

export interface QuestDef {
  id: string;
  islandId: string;
  title: string;
  enemyTypeId: string;
  enemyLabel: string;
  minLevel: number;
  requiredCount: number;
  rewardExp: number;
  rewardBeli: number;
  rewardBounty: number;
}

export type EnemyVisualKind =
  | 'gorilla'
  | 'clown_buggy'
  | 'saw_fishman'
  | 'yeti'
  | 'mafia'
  | 'admiral'
  | 'shanks'
  | 'warden'
  | 'megalo'
  | 'magma_admiral'
  | 'fishman_lord'
  | 'shandia'
  | 'enel'
  | 'cyborg'
  | 'greybeard'
  | 'bandit'
  | 'trainee'
  | 'monkey'
  | 'pirate_striped'
  | 'snowman'
  | 'prisoner_striped'
  | 'toga'
  | 'gladiator'
  | 'military'
  | 'spy'
  | 'fishman'
  | 'royal_guard';

export type EnemyWeaponKind =
  | 'sword'
  | 'saw'
  | 'trident'
  | 'pole'
  | 'bazooka'
  | 'bisento'
  | 'ice_blade'
  | 'cutlass'
  | 'saber';

export type BossSignatureSkill =
  | 'ground_smash'
  | 'chop_split'
  | 'shark_dash'
  | 'ice_smash'
  | 'flash_combo'
  | 'triple_slash'
  | 'warden_slash'
  | 'heavy_slam'
  | 'magma_rain'
  | 'water_vortex'
  | 'bazooka_boom'
  | 'lightning_cage'
  | 'missile_barrage'
  | 'ice_epoch'
  | 'quake_light';

export interface EnemyTypeDef {
  id: string;
  name: string;
  islandId: string;
  level: number;
  maxHp: number;
  damage: number;
  speed: number;
  expReward: number;
  beliReward: number;
  bountyReward: number;
  isBoss: boolean;
  isRaidBoss?: boolean;
  hasSword?: boolean;
  hasFruit?: string;
  hasWeaponKind?: EnemyWeaponKind;
  hasFlashStep?: boolean;
  hakiChance?: number;
  visualKind?: EnemyVisualKind;
  signatureSkill?: BossSignatureSkill;
  cloakColor?: string;
  spawnOffset?: { x: number; y: number };
  aiPolicy: 'chaser' | 'ranged_kiter' | 'charger' | 'boss_aoe';
  shirtColor: string;
  pantsColor: string;
  hairColor: string;
  hatColor?: string;
  scale: number;
  weaponColor?: string;
  respawnSec: number;
}

export interface IslandDef {
  id: string;
  name: string;
  viName: string;
  biome: IslandBiome;
  levelRange: [number, number];
  x: number;
  y: number;
  radius: number;
  rx?: number;
  ry?: number;
  shape: IslandShape;
  subIsland?: { dx: number; dy: number; r: number };
  tier?: 1 | 2 | 3;
  groundColor: string;
  edgeColor: string;
  beachColor: string;
  dockSide?: 'south' | 'north' | 'east' | 'west';
  description: string;
  isSky?: boolean;
  isUnderwater?: boolean;
  isHub?: boolean;
  props: IslandProp[];
}

export interface PlayerStats {
  melee: number;
  defense: number;
  sword: number;
  gun: number;
  fruit: number;
}

export interface ActiveQuest {
  questId: string;
  progress: number;
  requiredCount: number;
}

export interface PlayerSaveData {
  version: number;
  faction: Faction;
  level: number;
  exp: number;
  beli: number;
  bounty: number;
  statPoints: number;
  stats: PlayerStats;
  equippedSlot: WeaponSlot;
  meleeId: MeleeDef['id'];
  unlockedMelees: MeleeDef['id'][];
  swordId: string | null;
  unlockedSwords: string[];
  gunId: string | null;
  unlockedGuns: string[];
  fruitId: string | null;
  storedFruits: string[];
  mastery: Record<string, number>;
  hasAura: boolean;
  hasInstinct: boolean;
  hasAirJump: boolean;
  auraOn: boolean;
  auraXp: number;
  auraSkin: AuraSkinId;
  instinctOn: boolean;
  instinctXp: number;
  respawnIslandId: string;
  secretsSolved: boolean;
  x: number;
  y: number;
  activeQuest: ActiveQuest | null;
  totalKills: number;
  bossesDefeated: string[];
}

export type ActiveModal =
  | null
  | { type: 'stats' }
  | { type: 'inventory' }
  | { type: 'map' }
  | { type: 'warp' }
  | { type: 'quest'; npcId: string; islandId: string }
  | { type: 'fruit_dealer'; npcId: string }
  | { type: 'fruit_gacha'; npcId: string }
  | { type: 'sword_dealer'; npcId: string }
  | { type: 'gun_dealer'; npcId: string }
  | { type: 'melee_teacher'; npcId: string; meleeId: MeleeDef['id'] }
  | { type: 'haki_teacher'; npcId: string }
  | { type: 'secrets_master'; npcId: string }
  | { type: 'remove_fruit'; npcId: string }
  | { type: 'respawn_set'; npcId: string; islandId: string };

export interface FruitStockState {
  refreshAtMs: number;
  fruitIds: string[];
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  ghostHp: number;
  energy: number;
  maxEnergy: number;
  fury: number;
  maxFury: number;
  level: number;
  exp: number;
  expToNext: number;
  beli: number;
  bounty: number;
  statPoints: number;
  stats: PlayerStats;
  faction: Faction;
  equippedSlot: WeaponSlot;
  meleeId: MeleeDef['id'];
  unlockedMelees: MeleeDef['id'][];
  swordId: string | null;
  unlockedSwords: string[];
  gunId: string | null;
  unlockedGuns: string[];
  fruitId: string | null;
  storedFruits: string[];
  mastery: Record<string, number>;
  hasAura: boolean;
  hasInstinct: boolean;
  hasAirJump: boolean;
  auraOn: boolean;
  auraStage: number;
  auraXp: number;
  auraSkin: AuraSkinId;
  auraDmgReduction: number;
  instinctOn: boolean;
  instinctLevel: number;
  instinctXp: number;
  instinctDodgesLeft: number;
  instinctMaxDodges: number;
  instinctBrokenSec: number;
  chargingSkill: { key: SkillKey; ratio: number; label: string; color: string } | null;
  inBoat: boolean;
  inWater: boolean;
  inSafeZone: boolean;
  isFlying: boolean;
  isTransformed: boolean;
  isInvisible: boolean;
  airJumpsLeft: number;
  maxAirJumps: number;
  playerX: number;
  playerY: number;
  currentIslandId: string | null;
  currentIslandName: string;
  respawnIslandId: string;
  secretsSolved: boolean;
  nearbyNpc: { id: string; name: string; roleLabel: string; kind: NpcKind } | null;
  nearbyFruitDrop: { fruitId: string; name: string } | null;
  nearbyChest: boolean;
  activeQuest: ActiveQuest | null;
  cooldowns: Record<string, number>; // key e.g. 'Z','X','C','V','F','Q'
  cooldownMax: Record<string, number>;
  bossAlert: { name: string; hp: number; maxHp: number; level: number } | null;
  toast: string | null;
  totalKills: number;
  bossesDefeated: string[];
  muted: boolean;
  bossPositions: { id: string; name: string; x: number; y: number; alive: boolean }[];
  dropPositions: { x: number; y: number; fruitId: string }[];
  activeFruitStock: FruitStockState;
  gachaCooldownSec: number;
  adminCheats: AdminCheatState;
  dragonVariant: DragonVariant;
  dragonFormTier: DragonFormTier;
  extendedInv: ExtendedInventoryState;
}

export interface AdminCheatState {
  infiniteHp: boolean;
  infiniteEnergy: boolean;
  infiniteBeli: boolean;
  noCooldown: boolean;
  speedBoost: boolean;
  unlockAllMastery: boolean;
}

export type DragonVariant = 'eastern' | 'western';
export type DragonFormTier = 'none' | 'hybrid' | 'full';
export type RaceId = 'human' | 'shark' | 'angel' | 'rabbit' | 'cyborg' | 'ghoul';
export type InventoryTab = 'backpack' | 'treasure' | 'wardrobe' | 'stash' | 'build';

export interface ExtendedInventoryState {
  fruitStorageCap: number; // Default 1, stackable up to 999
  storedFruitCounts: Record<string, number>;
  dragonVariant: DragonVariant;
  raceId: RaceId;
  unlockedRaces: RaceId[];
  equippedAccessoryId: string | null;
  unlockedAccessories: string[];
  equippedTrinketId: string | null;
  unlockedTrinkets: string[];
  gearCounts: Record<string, number>;
  consumableCounts: Record<string, number>;
  premiumCounts: Record<string, number>;
  materialCounts: Record<string, number>;
  usableCounts: Record<string, number>;
  fishCounts: Record<string, number>;
  outfitId: string;
  unlockedOutfits: string[];
}


