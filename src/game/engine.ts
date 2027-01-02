import { sound } from './audio';
import {
  drawDragonHybridFrontFeatures,
  drawDragonHybridWingsAndAura,
  drawFullDragonBeast,
  drawKitsuneGiantFox,
} from './beastRenderers';
import {
  ADMIN_FULL_AURA_XP,
  ADMIN_FULL_INSTINCT_XP,
  ADMIN_INFINITE_BELI,
  ADMIN_MAX_LEVEL,
  ADMIN_MAX_MASTERY,
  ADMIN_MAX_STAT_VALUE,
  createDefaultAdminCheats,
} from './adminHelpers';
import {
  ACCESSORY_ITEMS,
  CONSUMABLE_ITEMS,
  EXTENDED_INV_STORAGE_KEY,
  FISH_ITEMS,
  FRUIT_STORAGE_COST,
  GEAR_ITEMS,
  MATERIAL_ITEMS,
  MAX_FRUIT_STORAGE_CAP,
  OUTFIT_ITEMS,
  PREMIUM_ITEMS,
  RACES,
  TRINKET_ITEMS,
  USABLE_ITEMS,
  addFruitCopyToStorage,
  addUniqueItem,
  computeBuildBonuses,
  createDefaultExtendedInventory,
  getDragonTierFromFury,
  getKitsuneTailsCount,
  increaseFruitStorageCap,
  parseExtendedInventory,
  removeFruitCopyFromStorage,
} from './inventoryData';
import {
  ENEMY_TYPES,
  FRUITS,
  GUNS,
  HAKI_COSTS,
  ISLANDS,
  MELEES,
  NPCS,
  SWORDS,
  WORLD_SIZE,
  getFruitById,
  getGunById,
  getIslandById,
  getMeleeById,
  getQuestById,
  getSwordById,
} from './data';
import {
  INSTINCT_REGEN_SEC,
  SAVE_STORAGE_KEY,
  STOCK_STORAGE_KEY,
  advanceQuestProgress,
  applyExpAndLevelUp,
  canMoveBoatTo,
  computeAttackDamage,
  computeMaxEnergy,
  computeMaxHp,
  createNewSave,
  doesAuraBuffAttack,
  findIslandAtPoint,
  formatBeli,
  generateFruitStock,
  getAuraDamageReduction,
  getAuraSkinMeta,
  getAuraStage,
  getBoatCost,
  getExpToNext,
  getGachaCost,
  getInstinctDodgeCost,
  getInstinctLevel,
  getInstinctMaxDodges,
  getInstinctVisionRadius,
  getIslandDimensions,
  getMasteryForFruitOrMelee,
  getWaterDamagePerSec,
  isBladeImmune,
  isLandPoint,
  isLogiaImmune,
  isPlayerInNpcSafeZone,
  parseSaveData,
  rollGachaFruit,
} from './rules';
import type {
  ActiveModal,
  AdminCheatState,
  AuraSkinId,
  DragonFormTier,
  DragonVariant,
  EnemyTypeDef,
  EnemyVisualKind,
  EnemyWeaponKind,
  ExtendedInventoryState,
  Faction,
  FruitDef,
  FruitSkillDef,
  FruitStockState,
  GameScreenState,
  HudSnapshot,
  IslandDef,
  IslandProp,
  MeleeDef,
  MeleeSkillDef,
  NpcDef,
  PlayerSaveData,
  RaceId,
  SkillKey,
  WeaponSlot,
} from './types';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  alpha: number;
  kind: 'circle' | 'square' | 'ring' | 'spark' | 'bubble';
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

interface Projectile {
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  secondaryColor: string;
  life: number;
  maxLife: number;
  explodeRadius: number;
  stunSec: number;
  burnSec: number;
  knockback: number;
  pullToPlayer?: boolean;
  piercing?: boolean;
  hitIds: Set<string>;
  kind: 'orb' | 'spear' | 'beam_bolt' | 'meteor' | 'bullet' | 'fist';
  skillSource?: 'fruit' | 'melee' | 'sword' | 'gun';
  fruitId?: string | null;
  chargeRatio?: number;
  owner?: EnemyEntity;
}

interface ActiveAoe {
  x: number;
  y: number;
  radius: number;
  color: string;
  secondaryColor: string;
  life: number;
  maxLife: number;
  fromPlayer: boolean;
  damage: number;
  hitDone: boolean;
  kind: 'ring' | 'pillar' | 'lava' | 'ice' | 'slash' | 'telegraph' | 'domain';
  stunSec?: number;
  burnSec?: number;
  knockback?: number;
  skillSource?: 'fruit' | 'melee' | 'sword' | 'gun';
  fruitId?: string | null;
  chargeRatio?: number;
  owner?: EnemyEntity;
}

interface EnemyEntity {
  uid: string;
  type: EnemyTypeDef;
  spawnX: number;
  spawnY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  facing: number;
  walkPhase: number;
  attackCooldown: number;
  flashStepCooldown: number;
  windupTimer: number;
  windupDuration: number;
  windupTargetX: number;
  windupTargetY: number;
  stunTimer: number;
  burnTimer: number;
  burnTickTimer: number;
  burnDmg: number;
  hitFlash: number;
  dead: boolean;
  koTimer: number;
  respawnTimer: number;
  hasToken: boolean;
  hasHaki: boolean;
}

interface ChestState {
  id: string;
  islandId: string;
  x: number;
  y: number;
  reward: number;
  respawnTimer: number;
}

interface GroundFruitDrop {
  id: string;
  fruitId: string;
  x: number;
  y: number;
  bobPhase: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onStateChange: (state: GameScreenState) => void;
  onOpenModal: (modal: ActiveModal) => void;
  onGachaResult: (fruit: FruitDef) => void;
  onSave?: (save: PlayerSaveData, manual: boolean) => void;
}

const PARTICLE_POOL_SIZE = 440;
const MAX_ATTACK_TOKENS = 3;

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private rafId = 0;
  private lastTs = 0;
  private worldTime = 0;
  private resizeObserver: ResizeObserver | null = null;
  private viewW = 1280;
  private viewH = 720;

  private screenState: GameScreenState = 'title';
  private save: PlayerSaveData;
  private stock: FruitStockState;
  private gachaCooldownEndMs = 0;
  private adminCheats: AdminCheatState = createDefaultAdminCheats();

  // Player live physics state
  private hp = 150;
  private maxHp = 150;
  private ghostHp = 150;
  private energy = 150;
  private maxEnergy = 150;
  private fury = 100;
  private maxFury = 100;
  private px = 2800;
  private py = 4180;
  private pvx = 0;
  private pvy = 0;
  private pFacing = 0;
  private walkPhase = 0;
  private jumpZ = 0;
  private jumpVz = 0;
  private airJumpsLeft = 0;
  private squashX = 1;
  private squashY = 1;
  private attackAnim = 0;
  private hitFlash = 0;
  private dashTimer = 0;
  private dashDirX = 1;
  private dashDirY = 0;
  private drownSoundTimer = 0;
  private inBoat = false;
  private boatX = 0;
  private boatY = 0;
  private boatAngle = -Math.PI / 2;
  private hasBoatOwned = false;
  private isFlying = false;
  private isTransformed = false;
  private dragonFormTier: DragonFormTier = 'none';
  private extendedInv: ExtendedInventoryState = createDefaultExtendedInventory();
  private isInvisible = false;
  private invisTimer = 0;
  private instinctDodgesLeft = 2;
  private instinctRechargeTimer = 0;
  private instinctBreakTimer = 0;
  private chargingSkill: {
    key: SkillKey;
    slot: WeaponSlot;
    elapsed: number;
    maxCharge: number;
    label: string;
    color: string;
    fruitId: string | null;
  } | null = null;
  private autoAttackCd = 0;
  private skillCooldowns: Record<string, number> = {};
  private skillCooldownMax: Record<string, number> = {};
  private fruitDropTimer = 45;
  private lavaTrailTimer = 0;

  // Camera & Juice
  private camX = 2800;
  private camY = 4180;
  private shakeTrauma = 0;
  private hitstopTimer = 0;
  private toast: string | null = null;
  private toastTimer = 0;
  private hudEmitTimer = 0;
  private saveTimer = 0;

  // Entities & pools
  private enemies: EnemyEntity[] = [];
  private chests: ChestState[] = [];
  private fruitDrops: GroundFruitDrop[] = [];
  private projectiles: Projectile[] = [];
  private aoes: ActiveAoe[] = [];
  private texts: FloatingText[] = [];
  private particles: Particle[] = [];
  private particleCursor = 0;

  // Input state
  private keysHeld = new Set<string>();
  private mouseDown = false;
  private mouseScreenX = 640;
  private mouseScreenY = 360;
  private modalOpen = false;
  private modalActiveType: ActiveModal = null;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not initialize 2D canvas context');
    this.ctx = context;
    this.callbacks = callbacks;

    this.save = createNewSave('pirate');
    this.stock = this.loadOrCreateStock();
    this.extendedInv = this.loadExtendedInventory();

    // Initialize particle ring buffer once (zero GC per frame)
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        size: 4,
        color: '#fff',
        alpha: 1,
        kind: 'circle',
      });
    }

    this.initWorldEntities();
    this.syncPlayerDerivedStats(true);
    this.setupResize();
    this.bindInputs();
    this.lastTs = performance.now();
    this.emitHud();
    this.loop(this.lastTs);
  }

  private loadOrCreateStock(): FruitStockState {
    try {
      const raw = localStorage.getItem(STOCK_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as FruitStockState;
        if (parsed && typeof parsed.refreshAtMs === 'number' && parsed.refreshAtMs > Date.now() && Array.isArray(parsed.fruitIds) && parsed.fruitIds.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    const fresh = generateFruitStock(Date.now());
    try {
      localStorage.setItem(STOCK_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
    return fresh;
  }

  private loadExtendedInventory(): ExtendedInventoryState {
    try {
      return parseExtendedInventory(localStorage.getItem(EXTENDED_INV_STORAGE_KEY));
    } catch {
      return createDefaultExtendedInventory();
    }
  }

  private saveExtendedInventory() {
    try {
      localStorage.setItem(EXTENDED_INV_STORAGE_KEY, JSON.stringify(this.extendedInv));
    } catch {
      // ignore storage quota errors
    }
  }

  public hasSavedGame(): boolean {
    try {
      return Boolean(parseSaveData(localStorage.getItem(SAVE_STORAGE_KEY)));
    } catch {
      return false;
    }
  }

  public startNewGame(faction: Faction) {
    sound.unlock();
    this.save = createNewSave(faction);
    this.px = this.save.x;
    this.py = this.save.y;
    this.camX = this.px;
    this.camY = this.py;
    this.inBoat = false;
    this.hasBoatOwned = false;
    this.isFlying = false;
    this.isTransformed = false;
    this.isInvisible = false;
    this.chargingSkill = null;
    this.instinctBreakTimer = 0;
    this.instinctDodgesLeft = getInstinctMaxDodges(getInstinctLevel(this.save.instinctXp));
    this.fury = 100;
    this.skillCooldowns = {};
    this.skillCooldownMax = {};
    this.projectiles = [];
    this.aoes = [];
    this.texts = [];
    this.syncPlayerDerivedStats(true);
    this.initWorldEntities();
    this.saveGame(false);
    this.setScreenState('playing');
    this.showToast(`Chào mừng ${faction === 'pirate' ? 'Hải Tặc' : 'Hải Quân'}! Lại gần NPC [E] để nhận nhiệm vụ hoặc mua đồ.`);
  }

  public continueGame() {
    sound.unlock();
    try {
      const parsed = parseSaveData(localStorage.getItem(SAVE_STORAGE_KEY));
      if (parsed) {
        this.save = parsed;
      }
    } catch {
      // fallback to current
    }
    this.px = this.save.x;
    this.py = this.save.y;
    this.camX = this.px;
    this.camY = this.py;
    this.inBoat = false;
    this.isFlying = false;
    this.isTransformed = false;
    this.isInvisible = false;
    this.chargingSkill = null;
    this.instinctBreakTimer = 0;
    this.instinctDodgesLeft = getInstinctMaxDodges(getInstinctLevel(this.save.instinctXp));
    this.syncPlayerDerivedStats(true);
    this.setScreenState('playing');
    this.showToast(`Đã tải lại hành trình Lv.${this.save.level}!`);
  }

  public setScreenState(next: GameScreenState) {
    this.screenState = next;
    if (typeof document !== 'undefined') {
      document.body.dataset.state = next;
    }
    if (next === 'playing') {
      this.keysHeld.clear();
      this.mouseDown = false;
      this.canvas.focus?.();
    }
    this.callbacks.onStateChange(next);
    this.emitHud();
  }

  public setModalOpen(modal: ActiveModal) {
    this.modalActiveType = modal;
    this.modalOpen = modal !== null;
    if (this.modalOpen) {
      this.keysHeld.clear();
      this.mouseDown = false;
    }
  }

  public saveGame(notify = true) {
    this.save.x = Math.round(this.px);
    this.save.y = Math.round(this.py);
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(this.save));
      this.saveExtendedInventory();
      if (notify) this.showToast('Đã lưu tiến trình!');
    } catch {
      if (notify) this.showToast('Không thể lưu game.');
    }
    this.callbacks.onSave?.({ ...this.save, stats: { ...this.save.stats }, mastery: { ...this.save.mastery } }, notify);
  }

  public getCurrentSave(): PlayerSaveData {
    return {
      ...this.save,
      x: Math.round(this.px),
      y: Math.round(this.py),
      stats: { ...this.save.stats },
      mastery: { ...this.save.mastery },
      unlockedMelees: [...this.save.unlockedMelees],
      unlockedSwords: [...this.save.unlockedSwords],
      unlockedGuns: [...this.save.unlockedGuns],
      storedFruits: [...this.save.storedFruits],
      bossesDefeated: [...this.save.bossesDefeated],
      activeQuest: this.save.activeQuest ? { ...this.save.activeQuest } : null,
    };
  }

  public loadExternalSave(nextSave: PlayerSaveData, notice?: string) {
    this.save = {
      ...nextSave,
      stats: { ...nextSave.stats },
      mastery: { ...nextSave.mastery },
      unlockedMelees: [...nextSave.unlockedMelees],
      unlockedSwords: [...nextSave.unlockedSwords],
      unlockedGuns: [...nextSave.unlockedGuns],
      storedFruits: [...nextSave.storedFruits],
      bossesDefeated: [...nextSave.bossesDefeated],
      activeQuest: nextSave.activeQuest ? { ...nextSave.activeQuest } : null,
    };
    this.px = this.save.x;
    this.py = this.save.y;
    this.camX = this.px;
    this.camY = this.py;
    this.inBoat = false;
    this.isFlying = false;
    this.isTransformed = false;
    this.isInvisible = false;
    this.chargingSkill = null;
    this.instinctBreakTimer = 0;
    this.instinctDodgesLeft = getInstinctMaxDodges(getInstinctLevel(this.save.instinctXp));
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(this.save));
    } catch {
      // ignore storage errors
    }
    this.syncPlayerDerivedStats(true);
    this.emitHud();
    if (notice) this.showToast(notice);
  }

  public notifyToast(message: string) {
    this.showToast(message);
  }

  public toggleMute(): boolean {
    sound.muted = !sound.muted;
    this.emitHud();
    return sound.muted;
  }

  public respawnPlayer() {
    const island = getIslandById(this.save.respawnIslandId);
    const { ry } = getIslandDimensions(island);
    this.px = island.x;
    this.py =
      island.id === 'starter' || island.id === 'marine_starter'
        ? island.y - Math.round(ry * 0.44)
        : island.y + Math.round(ry * 0.22);
    this.pvx = 0;
    this.pvy = 0;
    this.inBoat = false;
    this.isFlying = false;
    this.isTransformed = false;
    this.isInvisible = false;
    this.syncPlayerDerivedStats(true);
    this.setScreenState('playing');
    this.showToast(`Đã hồi sinh tại ${island.viName}!`);
  }

  private initWorldEntities() {
    this.enemies = [];
    this.chests = [];
    this.fruitDrops = [];

    const nonBossCounterByIsland = new Map<string, number>();
    const placedByIsland = new Map<string, { x: number; y: number }[]>();

    const isSpotClearOfNpcs = (tx: number, ty: number, islandId: string, minQuestDist: number, minOtherDist: number) => {
      for (const npc of NPCS) {
        if (npc.islandId !== islandId) continue;
        const req = npc.kind === 'quest' ? minQuestDist : minOtherDist;
        if (Math.hypot(tx - npc.x, ty - npc.y) < req) return false;
      }
      return true;
    };

    const isSpotClearOfEnemies = (tx: number, ty: string | number, islandId: string, minEnemyDist: number) => {
      const placed = placedByIsland.get(islandId);
      if (!placed) return true;
      const ny = Number(ty);
      for (const p of placed) {
        if (Math.hypot(tx - p.x, ny - p.y) < minEnemyDist) return false;
      }
      return true;
    };

    for (const type of ENEMY_TYPES) {
      const island = getIslandById(type.islandId);
      const { rx, ry } = getIslandDimensions(island);
      const isCompact = Math.min(rx, ry) < 420;
      const count = type.isBoss ? 1 : isCompact ? 2 : 3;
      const typeGroupIdx = nonBossCounterByIsland.get(type.islandId) ?? 0;
      if (!type.isBoss) {
        nonBossCounterByIsland.set(type.islandId, typeGroupIdx + 1);
      }
      if (!placedByIsland.has(type.islandId)) {
        placedByIsland.set(type.islandId, []);
      }

      const questMinDist = Math.min(280, Math.max(165, Math.min(rx, ry) * 0.58));
      const otherNpcMinDist = Math.min(210, Math.max(140, Math.min(rx, ry) * 0.44));
      const enemyMinDist = type.isBoss ? 140 : 145;

      for (let i = 0; i < count; i++) {
        // Initial candidate spot well outward from island center & NPC plazas
        let baseAngle =
          (Math.PI * 2 * i) / Math.max(1, count) +
          (type.isBoss ? -Math.PI / 2 : 0.45 + typeGroupIdx * 1.15);
        let baseFactor = type.isBoss ? 0.56 : 0.62 + (i % 2) * 0.14;
        let sx = island.x + Math.cos(baseAngle) * (rx * baseFactor);
        let sy = island.y + Math.sin(baseAngle) * (ry * baseFactor);

        if (type.spawnOffset && type.isBoss) {
          sx = island.x + type.spawnOffset.x;
          sy = island.y + type.spawnOffset.y;
        } else if (type.islandId === 'starter' || type.islandId === 'marine_starter') {
          const arcAngle = Math.PI * 0.22 + (Math.PI * 0.56 * i) / Math.max(1, count - 1);
          sx = island.x + Math.cos(arcAngle) * (rx * 0.68);
          sy = island.y + Math.sin(arcAngle) * (ry * 0.68);
        } else if (type.islandId === 'colosseum') {
          const arcAngle = Math.PI * 0.1 + (Math.PI * 0.8 * i) / Math.max(1, count - 1);
          const distScale = 0.52 + typeGroupIdx * 0.18;
          sx = island.x + Math.cos(arcAngle) * (rx * distScale);
          sy = island.y + Math.sin(arcAngle) * (ry * distScale) + 45;
        }

        // If candidate is too close to Quest Giver/NPCs or another enemy, scan widely around the island
        const validInitial =
          findIslandAtPoint(sx, sy, -30)?.id === island.id &&
          isSpotClearOfNpcs(sx, sy, island.id, questMinDist, otherNpcMinDist) &&
          isSpotClearOfEnemies(sx, sy, island.id, enemyMinDist);

        if (!validInitial) {
          let bestX = sx;
          let bestY = sy;
          let bestScore = -1;
          const rings = [0.76, 0.64, 0.52, 0.82];
          outer: for (const rf of rings) {
            for (let step = 0; step < 18; step++) {
              const ang = baseAngle + (step * Math.PI * 2) / 18;
              const tx = island.x + Math.cos(ang) * (rx * rf);
              const ty = island.y + Math.sin(ang) * (ry * rf);
              if (findIslandAtPoint(tx, ty, -30)?.id !== island.id) continue;

              const clearNpc = isSpotClearOfNpcs(tx, ty, island.id, questMinDist, otherNpcMinDist);
              const clearEnemy = isSpotClearOfEnemies(tx, ty, island.id, enemyMinDist);
              if (clearNpc && clearEnemy) {
                bestX = tx;
                bestY = ty;
                break outer;
              }
              // Score fallback by distance from closest NPC + closest enemy
              let minNpc = 9999;
              for (const npc of NPCS) {
                if (npc.islandId !== island.id) continue;
                minNpc = Math.min(minNpc, Math.hypot(tx - npc.x, ty - npc.y));
              }
              let minEn = 9999;
              for (const p of placedByIsland.get(island.id)!) {
                minEn = Math.min(minEn, Math.hypot(tx - p.x, ty - p.y));
              }
              const score = Math.min(minNpc * 1.4, 420) + Math.min(minEn, 240);
              if (score > bestScore) {
                bestScore = score;
                bestX = tx;
                bestY = ty;
              }
            }
          }
          sx = bestX;
          sy = bestY;
        }

        placedByIsland.get(island.id)!.push({ x: sx, y: sy });
        const rolledHaki = Math.random() < (type.hakiChance ?? 0);
        this.enemies.push({
          uid: `${type.id}_${i}`,
          type,
          spawnX: sx,
          spawnY: sy,
          x: sx,
          y: sy,
          vx: 0,
          vy: 0,
          hp: type.maxHp,
          maxHp: type.maxHp,
          facing: 0,
          walkPhase: i * 1.3,
          attackCooldown: 1 + Math.random(),
          flashStepCooldown: 2 + Math.random() * 2,
          windupTimer: 0,
          windupDuration: 0,
          windupTargetX: sx,
          windupTargetY: sy,
          stunTimer: 0,
          burnTimer: 0,
          burnTickTimer: 0,
          burnDmg: 0,
          hitFlash: 0,
          dead: false,
          koTimer: 0,
          respawnTimer: 0,
          hasToken: false,
          hasHaki: rolledHaki,
        });
      }
    }

    // Treasure chests on every island
    for (const isl of ISLANDS) {
      isl.props.forEach((prop, idx) => {
        if (prop.kind === 'chest') {
          const avgLv = (isl.levelRange[0] + isl.levelRange[1]) / 2;
          const reward = Math.round(350 + avgLv * 45);
          this.chests.push({
            id: `chest_${isl.id}_${idx}`,
            islandId: isl.id,
            x: isl.x + prop.x,
            y: isl.y + prop.y,
            reward,
            respawnTimer: 0,
          });
        }
      });
    }

    // Spawn 1 starter wild fruit under a tree on Jungle so explorers find a surprise
    const jungle = getIslandById('jungle');
    this.fruitDrops.push({
      id: `drop_init_1`,
      fruitId: 'smoke',
      x: jungle.x - 205,
      y: jungle.y - 105,
      bobPhase: 0,
    });
  }

  private syncPlayerDerivedStats(fullHeal = false) {
    const bonus = computeBuildBonuses(this.extendedInv);
    this.maxHp = computeMaxHp(this.save.stats, this.save.level) + bonus.hp;
    this.maxEnergy = computeMaxEnergy(this.save.stats, this.save.level) + bonus.energy;
    if (fullHeal) {
      this.hp = this.maxHp;
      this.ghostHp = this.maxHp;
      this.energy = this.maxEnergy;
    } else {
      this.hp = Math.min(this.hp, this.maxHp);
      this.energy = Math.min(this.energy, this.maxEnergy);
    }
  }

  private setupResize() {
    const updateSize = () => {
      const rect = this.canvas.parentElement?.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect?.width ?? window.innerWidth));
      const h = Math.max(240, Math.floor(rect?.height ?? window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.viewW = w;
      this.viewH = h;
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    updateSize();
    this.resizeObserver = new ResizeObserver(updateSize);
    if (this.canvas.parentElement) {
      this.resizeObserver.observe(this.canvas.parentElement);
    }
  }

  private screenToWorld(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: this.camX + (sx - this.viewW / 2),
      y: this.camY + (sy - this.viewH / 2),
    };
  }

  private bindInputs() {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key.toLowerCase();
      const targetEl = e.target as HTMLElement | null;
      const isTyping =
        Boolean(targetEl) &&
        (targetEl!.tagName === 'INPUT' || targetEl!.tagName === 'TEXTAREA' || targetEl!.isContentEditable);

      if (isTyping && code !== 'Escape') {
        return;
      }

      if (this.screenState === 'title') {
        if (code === 'Enter' || code === 'Space') {
          e.preventDefault();
          this.startNewGame(this.save.faction);
        }
        return;
      }

      if (code === 'Escape' || (key === 'p' && !this.modalOpen)) {
        e.preventDefault();
        if (this.modalOpen) {
          this.callbacks.onOpenModal(null);
          return;
        }
        if (this.screenState === 'playing') {
          this.setScreenState('paused');
        } else if (this.screenState === 'paused') {
          this.setScreenState('playing');
        }
        return;
      }

      if (this.screenState !== 'playing') return;

      // Utility panels
      if (!e.repeat) {
        if (key === 'm') {
          this.callbacks.onOpenModal(this.modalActiveType?.type === 'stats' ? null : { type: 'stats' });
          return;
        }
        if (key === 'i') {
          this.callbacks.onOpenModal(this.modalActiveType?.type === 'inventory' ? null : { type: 'inventory' });
          return;
        }
        if (key === 'n' || code === 'Tab') {
          e.preventDefault();
          this.callbacks.onOpenModal(this.modalActiveType?.type === 'map' ? null : { type: 'map' });
          return;
        }
      }

      if (this.modalOpen) return;

      this.keysHeld.add(key);
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        e.preventDefault();
      }

      if (e.repeat) return;

      if (code === 'Space') this.triggerJump();
      else if (key === 'q') this.triggerDash();
      else if (key === 'b') this.toggleBoat();
      else if (key === 'j') this.toggleAura();
      else if (key === 'k') this.toggleInstinct();
      else if (key === 'e') this.handleInteractOrInstinct();
      else if (key === '1') this.selectWeaponSlot(1);
      else if (key === '2') this.selectWeaponSlot(2);
      else if (key === '3') this.selectWeaponSlot(3);
      else if (key === '4') this.selectWeaponSlot(4);
      else if (key === 'z') this.beginSkillCharge('Z');
      else if (key === 'x') this.beginSkillCharge('X');
      else if (key === 'c') this.beginSkillCharge('C');
      else if (key === 'v') this.beginSkillCharge('V');
      else if (key === 'f') this.triggerSkill('F');
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      this.keysHeld.delete(key);
      if (key === 'z' || key === 'x' || key === 'c' || key === 'v') {
        this.releaseSkillCharge(key.toUpperCase() as SkillKey);
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseScreenX = e.clientX - rect.left;
      this.mouseScreenY = e.clientY - rect.top;
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0 || this.screenState !== 'playing' || this.modalOpen) return;
      sound.unlock();
      this.mouseDown = true;
      const rect = this.canvas.getBoundingClientRect();
      this.mouseScreenX = e.clientX - rect.left;
      this.mouseScreenY = e.clientY - rect.top;
      this.triggerPrimaryAttack();
    };

    const onMouseUp = () => {
      this.mouseDown = false;
    };

    const onBlur = () => {
      this.keysHeld.clear();
      this.mouseDown = false;
      this.cancelSkillCharge();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onBlur);
    this.canvas.addEventListener('mousemove', onMouseMove);
    this.canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);

    this.cleanupListeners = () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onBlur);
      this.canvas.removeEventListener('mousemove', onMouseMove);
      this.canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }

  private cleanupListeners: () => void = () => {};

  public destroy() {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    this.cleanupListeners();
  }

  // --- PUBLIC UI ACTIONS ---

  public selectWeaponSlot(slot: WeaponSlot) {
    if (slot === 2 && !this.save.swordId) {
      this.showToast('Bạn chưa sở hữu Kiếm! Hãy mua tại Thợ Rèn Kiếm.');
      return;
    }
    if (slot === 3 && !this.save.gunId) {
      this.showToast('Bạn chưa sở hữu Súng! Hãy mua tại Thợ Súng.');
      return;
    }
    if (slot === 4 && !this.save.fruitId) {
      this.showToast('Bạn chưa ăn Trái Ác Quỷ! Mua tại Blox Fruit Dealer hoặc Random Gacha.');
      return;
    }
    this.save.equippedSlot = slot;
    this.emitHud();
  }

  public addStatPoints(stat: keyof PlayerSaveData['stats'], amount: number) {
    const spend = Math.min(amount, this.save.statPoints);
    if (spend <= 0) return;
    this.save.stats[stat] += spend;
    this.save.statPoints -= spend;
    this.syncPlayerDerivedStats(false);
    if (stat === 'defense') this.hp = Math.min(this.maxHp, this.hp + spend * 22);
    if (stat === 'melee') this.energy = Math.min(this.maxEnergy, this.energy + spend * 18);
    sound.playCoin();
    this.saveGame(false);
    this.emitHud();
  }

  public resetStats() {
    const totalSpent =
      this.save.stats.melee +
      this.save.stats.defense +
      this.save.stats.sword +
      this.save.stats.gun +
      this.save.stats.fruit -
      5;
    if (totalSpent <= 0) return;
    this.save.stats = { melee: 1, defense: 1, sword: 1, gun: 1, fruit: 1 };
    this.save.statPoints += totalSpent;
    this.syncPlayerDerivedStats(true);
    this.showToast('Đã hoàn lại toàn bộ điểm chỉ số!');
    this.emitHud();
  }

  public acceptQuest(questId: string) {
    const q = getQuestById(questId);
    if (!q) return;
    if (this.save.level < q.minLevel) {
      this.showToast(`Cần đạt cấp ${q.minLevel} để nhận nhiệm vụ này!`);
      return;
    }
    this.save.activeQuest = { questId: q.id, progress: 0, requiredCount: q.requiredCount };
    sound.playCoin();
    this.showToast(`Đã nhận nhiệm vụ: ${q.title}`);
    this.callbacks.onOpenModal(null);
    this.saveGame(false);
    this.emitHud();
  }

  public buyFruitFromShop(fruitId: string) {
    const fruit = getFruitById(fruitId);
    if (!fruit) return;
    if (!this.stock.fruitIds.includes(fruitId)) {
      this.showToast('Trái này hiện chưa có trong kho shop!');
      return;
    }
    if (!this.adminCheats.infiniteBeli) {
      if (this.save.beli < fruit.price) {
        this.showToast(`Không đủ Beli! Cần $${formatBeli(fruit.price)}.`);
        return;
      }
      this.save.beli -= fruit.price;
    }
    this.equipFruit(fruitId);
    sound.playGacha();
    this.showToast(`Đã mua và ăn trái ${fruit.name} (${fruit.viName})!`);
    this.saveGame(false);
    this.emitHud();
  }

  public refreshStockIfNeeded() {
    if (Date.now() >= this.stock.refreshAtMs) {
      this.stock = generateFruitStock(Date.now());
      try {
        localStorage.setItem(STOCK_STORAGE_KEY, JSON.stringify(this.stock));
      } catch {
        // ignore
      }
      this.emitHud();
    }
  }

  public rollGacha() {
    if (!this.adminCheats.noCooldown && Date.now() < this.gachaCooldownEndMs) {
      this.showToast('Đang hồi lượt quay Gacha, vui lòng đợi vài giây!');
      return;
    }
    const cost = getGachaCost(this.save.level);
    if (!this.adminCheats.infiniteBeli) {
      if (this.save.beli < cost) {
        this.showToast(`Không đủ Beli! Cần $${formatBeli(cost)} để Random.`);
        return;
      }
      this.save.beli -= cost;
    }
    this.gachaCooldownEndMs = this.adminCheats.noCooldown ? 0 : Date.now() + 2500;
    const fruit = rollGachaFruit();
    const res = addFruitCopyToStorage(this.extendedInv, fruit.id);
    if (!res.ok) {
      sound.playGacha();
      this.callbacks.onGachaResult(fruit);
      this.showToast(
        `Quay trúng ${fruit.name} nhưng kho đầy (${res.nextCount}/${res.cap})! Mua +1 Fruit Storage trong Túi đồ [I] → Treasure.`,
      );
      this.saveGame(false);
      this.emitHud();
      return;
    }
    if (!this.save.storedFruits.includes(fruit.id)) {
      this.save.storedFruits.push(fruit.id);
    }
    sound.playGacha();
    this.callbacks.onGachaResult(fruit);
    this.showToast(`Bạn quay trúng trái ${fruit.name} (${fruit.viName})! (${res.nextCount}/${res.cap})`);
    this.saveGame(false);
    this.emitHud();
  }

  public equipFruit(fruitId: string) {
    const fruit = getFruitById(fruitId);
    if (!fruit) return;
    if (this.save.fruitId && this.save.fruitId !== fruitId) {
      const st = addFruitCopyToStorage(this.extendedInv, this.save.fruitId);
      if (st.ok && !this.save.storedFruits.includes(this.save.fruitId)) {
        this.save.storedFruits.push(this.save.fruitId);
      }
    }
    const left = removeFruitCopyFromStorage(this.extendedInv, fruitId);
    if (left === 0) {
      this.save.storedFruits = this.save.storedFruits.filter((f) => f !== fruitId);
    }
    this.save.fruitId = fruitId;
    this.save.mastery[fruitId] = this.save.mastery[fruitId] ?? 1;
    this.save.equippedSlot = 4;
    this.isTransformed = false;
    this.dragonFormTier = 'none';
    this.isFlying = false;
    this.fury = 100;
    sound.playLevelUp();
    this.showToast(`Đã ăn trái ${fruit.name} (${fruit.viName})! Nhấn [4] & Z/X/C/V/F để dùng chiêu.`);
    this.saveGame(false);
    this.emitHud();
  }

  public removeFruit() {
    if (!this.save.fruitId) {
      this.showToast('Bạn hiện không có Trái Ác Quỷ nào.');
      return;
    }
    if (!this.adminCheats.infiniteBeli) {
      if (this.save.beli < 50000) {
        this.showToast('Cần $50,000 Beli để xóa Trái Ác Quỷ.');
        return;
      }
      this.save.beli -= 50000;
    }
    this.save.fruitId = null;
    this.isTransformed = false;
    this.dragonFormTier = 'none';
    this.isFlying = false;
    if (this.save.equippedSlot === 4) this.save.equippedSlot = 1;
    sound.playHit(true);
    this.showToast('Đã xóa Trái Ác Quỷ! Giờ bạn có thể bơi an toàn dưới nước.');
    this.callbacks.onOpenModal(null);
    this.saveGame(false);
    this.emitHud();
  }

  public buySword(swordId: string) {
    const sword = getSwordById(swordId);
    if (!sword) return;
    if (this.save.unlockedSwords.includes(swordId)) {
      this.save.swordId = swordId;
      this.save.equippedSlot = 2;
      this.showToast(`Đã trang bị ${sword.name}!`);
      this.emitHud();
      return;
    }
    if (!this.adminCheats.infiniteBeli) {
      if (this.save.beli < sword.price) {
        this.showToast(`Không đủ Beli! Cần $${formatBeli(sword.price)}.`);
        return;
      }
      this.save.beli -= sword.price;
    }
    this.save.unlockedSwords.push(swordId);
    this.save.swordId = swordId;
    this.save.mastery[swordId] = this.save.mastery[swordId] ?? 1;
    this.save.equippedSlot = 2;
    sound.playCoin();
    this.showToast(`Đã mua và trang bị ${sword.name}!`);
    this.saveGame(false);
    this.emitHud();
  }

  public buyGun(gunId: string) {
    const gun = getGunById(gunId);
    if (!gun) return;
    if (this.save.unlockedGuns.includes(gunId)) {
      this.save.gunId = gunId;
      this.save.equippedSlot = 3;
      this.showToast(`Đã trang bị ${gun.name}!`);
      this.emitHud();
      return;
    }
    if (!this.adminCheats.infiniteBeli) {
      if (this.save.beli < gun.price) {
        this.showToast(`Không đủ Beli! Cần $${formatBeli(gun.price)}.`);
        return;
      }
      this.save.beli -= gun.price;
    }
    this.save.unlockedGuns.push(gunId);
    this.save.gunId = gunId;
    this.save.equippedSlot = 3;
    sound.playCoin();
    this.showToast(`Đã mua và trang bị ${gun.name}!`);
    this.saveGame(false);
    this.emitHud();
  }

  public buyMelee(meleeId: MeleeDef['id']) {
    const melee = getMeleeById(meleeId);
    if (this.save.unlockedMelees.includes(meleeId)) {
      this.save.meleeId = meleeId;
      this.save.equippedSlot = 1;
      this.showToast(`Đã chuyển sang võ ${melee.name}!`);
      this.emitHud();
      return;
    }
    if (!this.adminCheats.infiniteBeli) {
      if (this.save.beli < melee.price) {
        this.showToast(`Không đủ Beli! Cần $${formatBeli(melee.price)}.`);
        return;
      }
      this.save.beli -= melee.price;
    }
    this.save.unlockedMelees.push(meleeId);
    this.save.meleeId = meleeId;
    this.save.mastery[meleeId] = this.save.mastery[meleeId] ?? 1;
    this.save.equippedSlot = 1;
    sound.playLevelUp();
    this.showToast(`Đã học võ ${melee.name} (${melee.viName})!`);
    this.saveGame(false);
    this.emitHud();
  }

  public unlockSecretsAdvancedCombat() {
    if (this.save.level < 295) {
      this.showToast('Cần đạt cấp 295+ để nhận Advanced Combat!');
      return;
    }
    this.save.secretsSolved = true;
    if (!this.save.unlockedMelees.includes('advanced_combat')) {
      this.save.unlockedMelees.push('advanced_combat');
    }
    this.save.meleeId = 'advanced_combat';
    this.save.mastery.advanced_combat = this.save.mastery.advanced_combat ?? 1;
    this.save.equippedSlot = 1;
    sound.playLevelUp();
    this.showToast('Đã giải bí mật Sea 1 và mở khóa Advanced Combat!');
    this.callbacks.onOpenModal(null);
    this.saveGame(false);
    this.emitHud();
  }

  public buyHaki(kind: 'airJump' | 'aura' | 'instinct') {
    const cost = HAKI_COSTS[kind];
    if ((kind === 'airJump' && this.save.hasAirJump) || (kind === 'aura' && this.save.hasAura) || (kind === 'instinct' && this.save.hasInstinct)) {
      this.showToast('Bạn đã học kỹ năng này rồi!');
      return;
    }
    if (!this.adminCheats.infiniteBeli) {
      if (this.save.beli < cost) {
        this.showToast(`Không đủ Beli! Cần $${formatBeli(cost)}.`);
        return;
      }
      this.save.beli -= cost;
    }
    if (kind === 'airJump') {
      this.save.hasAirJump = true;
      this.showToast('Đã học Air Jump (Nhảy liên hoàn trên không)!');
    } else if (kind === 'aura') {
      this.save.hasAura = true;
      this.save.auraOn = true;
      this.showToast('Đã học Aura / Haki Vũ Trang (Phím J, Stage 0 → 5)!');
    } else {
      this.save.hasInstinct = true;
      this.save.instinctOn = true;
      this.instinctDodgesLeft = getInstinctMaxDodges(getInstinctLevel(this.save.instinctXp));
      this.showToast('Đã học Instinct / Haki Quan Sát (Phím E/K, Lv.1 → 7)!');
    }
    sound.playLevelUp();
    this.saveGame(false);
    this.emitHud();
  }

  public setRespawnIsland(islandId: string) {
    this.save.respawnIslandId = islandId;
    sound.playCoin();
    this.showToast(`Đã đặt điểm hồi sinh tại ${getIslandById(islandId).viName}!`);
    this.callbacks.onOpenModal(null);
    this.saveGame(false);
    this.emitHud();
  }

  public warpToIsland(islandId: string) {
    const isl = getIslandById(islandId);
    const { ry } = getIslandDimensions(isl);
    this.spawnBurst(this.px, this.py, '#818cf8', 22, 220, 'ring');
    this.px = isl.x;
    this.py =
      isl.id === 'starter' || isl.id === 'marine_starter'
        ? isl.y - Math.round(ry * 0.44)
        : isl.y + Math.round(ry * 0.22);
    this.inBoat = false;
    this.isFlying = false;
    this.camX = this.px;
    this.camY = this.py;
    this.spawnBurst(this.px, this.py, '#38bdf8', 26, 250, 'circle');
    sound.playSkill('portal');
    this.callbacks.onOpenModal(null);
    this.showToast(`World Warp: Đã dịch chuyển đến ${isl.viName}!`);
    this.emitHud();
  }

  // --- ADMIN PANEL ACTIONS ---

  public setAdminCheat<K extends keyof AdminCheatState>(key: K, value: boolean) {
    this.adminCheats[key] = value;
    if (key === 'infiniteHp' && value) {
      this.hp = this.maxHp;
      this.ghostHp = this.maxHp;
    } else if (key === 'infiniteEnergy' && value) {
      this.energy = this.maxEnergy;
      this.fury = this.maxFury;
    } else if (key === 'infiniteBeli' && value) {
      this.save.beli = ADMIN_INFINITE_BELI;
    } else if (key === 'noCooldown' && value) {
      this.skillCooldowns = {};
      this.autoAttackCd = 0;
      this.gachaCooldownEndMs = 0;
    }
    const labels: Record<keyof AdminCheatState, string> = {
      infiniteHp: 'Vô hạn Máu (God Mode)',
      infiniteEnergy: 'Vô hạn Năng lượng & Nộ',
      infiniteBeli: 'Vô hạn Tiền Beli',
      noCooldown: 'Không hồi chiêu',
      speedBoost: 'Siêu tốc độ x2.2',
      unlockAllMastery: 'Mở khóa mọi chiêu (Mastery)',
    };
    this.showToast(`Admin: ${labels[key]} → ${value ? 'BẬT' : 'TẮT'}`);
    this.emitHud();
  }

  public adminMaxLevel() {
    this.save.level = ADMIN_MAX_LEVEL;
    this.save.exp = 0;
    this.save.statPoints = Math.max(this.save.statPoints, ADMIN_MAX_LEVEL * 3);
    this.syncPlayerDerivedStats(true);
    this.fury = this.maxFury;
    sound.playLevelUp();
    this.spawnBurst(this.px, this.py, '#facc15', 30, 240, 'ring');
    this.showToast(`Admin: Đã nâng Max Level ${ADMIN_MAX_LEVEL} & hồi đầy máu!`);
    this.saveGame(false);
    this.emitHud();
  }

  public adminAddLevels(delta: number) {
    const next = Math.max(1, Math.min(ADMIN_MAX_LEVEL, this.save.level + delta));
    const gained = Math.max(0, next - this.save.level);
    this.save.level = next;
    this.save.exp = 0;
    this.save.statPoints += gained * 3;
    this.syncPlayerDerivedStats(true);
    sound.playLevelUp();
    this.showToast(`Admin: Cấp độ hiện tại Lv.${this.save.level}!`);
    this.saveGame(false);
    this.emitHud();
  }

  public adminMaxStats() {
    this.save.stats = {
      melee: ADMIN_MAX_STAT_VALUE,
      defense: ADMIN_MAX_STAT_VALUE,
      sword: ADMIN_MAX_STAT_VALUE,
      gun: ADMIN_MAX_STAT_VALUE,
      fruit: ADMIN_MAX_STAT_VALUE,
    };
    this.save.statPoints = 0;
    this.syncPlayerDerivedStats(true);
    sound.playLevelUp();
    this.spawnBurst(this.px, this.py, '#38bdf8', 28, 220, 'ring');
    this.showToast(`Admin: Toàn bộ chỉ số đã lên ${ADMIN_MAX_STAT_VALUE}!`);
    this.saveGame(false);
    this.emitHud();
  }

  public adminAddBeli(amount: number) {
    this.save.beli = Math.min(ADMIN_INFINITE_BELI, this.save.beli + amount);
    sound.playCoin();
    this.showToast(`Admin: +$${formatBeli(amount)} Beli!`);
    this.saveGame(false);
    this.emitHud();
  }

  public adminAddBounty(amount: number) {
    this.save.bounty = Math.min(ADMIN_INFINITE_BELI, this.save.bounty + amount);
    sound.playCoin();
    this.showToast(`Admin: +${formatBeli(amount)} Bounty!`);
    this.saveGame(false);
    this.emitHud();
  }

  public adminFullHeal() {
    this.hp = this.maxHp;
    this.ghostHp = this.maxHp;
    this.energy = this.maxEnergy;
    this.fury = this.maxFury;
    this.instinctBreakTimer = 0;
    this.instinctDodgesLeft = getInstinctMaxDodges(getInstinctLevel(this.save.instinctXp));
    this.skillCooldowns = {};
    this.spawnBurst(this.px, this.py, '#22c55e', 24, 180, 'ring');
    sound.playLevelUp();
    this.showToast('Admin: Đã hồi đầy HP, Energy, Nộ, Né Haki & xóa hồi chiêu!');
    this.emitHud();
  }

  public adminEquipAnyFruit(fruitId: string) {
    const fruit = getFruitById(fruitId);
    if (!fruit) return;
    if (this.save.fruitId && this.save.fruitId !== fruitId) {
      const st = addFruitCopyToStorage(this.extendedInv, this.save.fruitId);
      if (st.ok && !this.save.storedFruits.includes(this.save.fruitId)) {
        this.save.storedFruits.push(this.save.fruitId);
      }
    }
    removeFruitCopyFromStorage(this.extendedInv, fruitId);
    if ((this.extendedInv.storedFruitCounts[fruitId] ?? 0) === 0) {
      this.save.storedFruits = this.save.storedFruits.filter((f) => f !== fruitId);
    }
    this.save.fruitId = fruitId;
    this.save.mastery[fruitId] = Math.max(this.save.mastery[fruitId] ?? 1, ADMIN_MAX_MASTERY);
    this.save.equippedSlot = 4;
    this.isTransformed = false;
    this.dragonFormTier = 'none';
    this.isFlying = false;
    this.fury = this.maxFury;
    this.skillCooldowns = {};
    sound.playLevelUp();
    this.spawnBurst(this.px, this.py, fruit.color, 30, 230, 'ring');
    this.showToast(`Admin: Đã tự động ăn ${fruit.name} (${fruit.viName}) · Mastery ${this.save.mastery[fruitId]}!`);
    this.saveGame(false);
    this.emitHud();
  }

  public adminStoreAllFruits() {
    for (const f of FRUITS) {
      if (f.id !== this.save.fruitId) {
        if ((this.extendedInv.storedFruitCounts[f.id] ?? 0) < 1) {
          this.extendedInv.storedFruitCounts[f.id] = 1;
        }
        if (!this.save.storedFruits.includes(f.id)) {
          this.save.storedFruits.push(f.id);
        }
      }
      this.save.mastery[f.id] = Math.max(this.save.mastery[f.id] ?? 1, ADMIN_MAX_MASTERY);
    }
    sound.playGacha();
    this.showToast(`Admin: Đã thêm tất cả ${FRUITS.length} Trái Ác Quỷ vào kho (Mastery ${ADMIN_MAX_MASTERY})!`);
    this.saveGame(false);
    this.emitHud();
  }

  public adminRemoveFruitFree() {
    this.save.fruitId = null;
    this.isTransformed = false;
    this.dragonFormTier = 'none';
    this.isFlying = false;
    if (this.save.equippedSlot === 4) this.save.equippedSlot = 1;
    this.showToast('Admin: Đã xóa Trái Ác Quỷ (miễn phí)!');
    this.saveGame(false);
    this.emitHud();
  }

  public adminUnlockAllGear() {
    for (const m of MELEES) {
      if (!this.save.unlockedMelees.includes(m.id)) this.save.unlockedMelees.push(m.id);
      this.save.mastery[m.id] = Math.max(this.save.mastery[m.id] ?? 1, ADMIN_MAX_MASTERY);
    }
    for (const s of SWORDS) {
      if (!this.save.unlockedSwords.includes(s.id)) this.save.unlockedSwords.push(s.id);
      this.save.mastery[s.id] = Math.max(this.save.mastery[s.id] ?? 1, ADMIN_MAX_MASTERY);
    }
    for (const g of GUNS) {
      if (!this.save.unlockedGuns.includes(g.id)) this.save.unlockedGuns.push(g.id);
    }
    this.save.secretsSolved = true;
    this.save.swordId = this.save.swordId ?? SWORDS[SWORDS.length - 1]?.id ?? null;
    this.save.gunId = this.save.gunId ?? GUNS[GUNS.length - 1]?.id ?? null;
    sound.playLevelUp();
    this.showToast('Admin: Đã mở khóa toàn bộ Võ, Kiếm, Súng & Mastery 300!');
    this.saveGame(false);
    this.emitHud();
  }

  public adminUnlockAllHaki() {
    this.save.hasAirJump = true;
    this.save.hasAura = true;
    this.save.auraOn = true;
    this.save.auraXp = Math.max(this.save.auraXp, ADMIN_FULL_AURA_XP);
    this.save.hasInstinct = true;
    this.save.instinctOn = true;
    this.save.instinctXp = Math.max(this.save.instinctXp, ADMIN_FULL_INSTINCT_XP);
    this.instinctBreakTimer = 0;
    this.instinctDodgesLeft = getInstinctMaxDodges(getInstinctLevel(this.save.instinctXp));
    sound.playLevelUp();
    this.spawnBurst(this.px, this.py, '#38bdf8', 30, 230, 'ring');
    this.showToast('Admin: Đã mở khóa Full Haki Vũ Trang (Stage 5), Quan Sát (Lv.7) & Air Jump!');
    this.saveGame(false);
    this.emitHud();
  }

  public adminSetFaction(faction: Faction) {
    this.save.faction = faction;
    this.showToast(`Admin: Đã đổi phe sang ${faction === 'marine' ? 'Hải Quân' : 'Hải Tặc'}!`);
    this.saveGame(false);
    this.emitHud();
  }

  public adminTeleportToBoss(bossUid: string) {
    const boss = this.enemies.find((e) => e.uid === bossUid && e.type.isBoss && !e.dead);
    if (!boss) {
      this.showToast('Boss này hiện đã bị hạ gục!');
      return;
    }
    this.spawnBurst(this.px, this.py, '#818cf8', 22, 220, 'ring');
    this.px = boss.x;
    this.py = boss.y + 120;
    this.inBoat = false;
    this.isFlying = false;
    this.camX = this.px;
    this.camY = this.py;
    this.spawnBurst(this.px, this.py, '#f59e0b', 24, 240, 'circle');
    sound.playSkill('portal');
    this.showToast(`Admin: Đã dịch chuyển đến Boss ${boss.type.name} (Lv.${boss.type.level})!`);
    this.emitHud();
  }

  public adminRespawnAllBosses() {
    let count = 0;
    for (const e of this.enemies) {
      if (e.type.isBoss && e.dead) {
        e.dead = false;
        e.hp = e.maxHp;
        e.respawnTimer = 0;
        e.koTimer = 0;
        e.x = e.spawnX;
        e.y = e.spawnY;
        e.hasToken = false;
        e.windupTimer = 0;
        e.stunTimer = 0;
        e.burnTimer = 0;
        count += 1;
      }
    }
    sound.playSkill('portal');
    this.showToast(count > 0 ? `Admin: Đã hồi sinh ${count} Boss!` : 'Tất cả Boss hiện đang còn sống.');
    this.emitHud();
  }

  public adminKillNearbyEnemies(radius = 650) {
    let count = 0;
    for (const e of this.enemies) {
      if (!e.dead && Math.hypot(e.x - this.px, e.y - this.py) <= radius) {
        this.damageEnemy(e, e.hp + 9999, '#facc15', true);
        count += 1;
      }
    }
    this.showToast(count > 0 ? `Admin: Đã hạ gục ${count} mục tiêu xung quanh!` : 'Không có quái nào trong phạm vi.');
    this.emitHud();
  }

  public adminSpawnFruitDropHere(fruitId?: string) {
    const f = (fruitId ? getFruitById(fruitId) : null) ?? rollGachaFruit();
    if (!f) return;
    this.fruitDrops.push({
      id: `admin_drop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      fruitId: f.id,
      x: this.px + 65,
      y: this.py,
      bobPhase: 0,
    });
    this.spawnBurst(this.px + 65, this.py, f.color, 18, 160, 'ring');
    sound.playGacha();
    this.showToast(`Admin: Đã thả trái ${f.name} ngay cạnh bạn!`);
    this.emitHud();
  }

  // --- DRAGON REWORK, KITSUNE & 5-TAB INVENTORY ACTIONS ---

  public setDragonVariant(variant: DragonVariant) {
    this.extendedInv.dragonVariant = variant;
    this.saveExtendedInventory();
    this.showToast(
      variant === 'eastern'
        ? 'Dragon Rework: Đã chọn Rồng Phương Đông (thân dài, mây sấm)!'
        : 'Dragon Rework: Đã chọn Rồng Phương Tây (cánh dơi khổng lồ, 4 chân)!',
    );
    this.emitHud();
  }

  public upgradeFruitStorage(delta = 1, free = false) {
    if (this.extendedInv.fruitStorageCap >= MAX_FRUIT_STORAGE_CAP) {
      this.showToast(`Fruit Storage đã đạt giới hạn tối đa ${MAX_FRUIT_STORAGE_CAP}!`);
      return;
    }
    if (!free && !this.adminCheats.infiniteBeli) {
      const cost = FRUIT_STORAGE_COST * Math.max(1, delta);
      if (this.save.beli < cost) {
        this.showToast(`Cần $${formatBeli(cost)} Beli để mở rộng +${delta} Fruit Storage!`);
        return;
      }
      this.save.beli -= cost;
    }
    const nextCap = increaseFruitStorageCap(this.extendedInv, delta);
    this.saveExtendedInventory();
    sound.playCoin();
    this.showToast(`Đã nâng Fruit Storage lên ${nextCap}/${MAX_FRUIT_STORAGE_CAP} trái mỗi loại!`);
    this.emitHud();
  }

  public equipAccessory(id: string | null) {
    if (id && !this.extendedInv.unlockedAccessories.includes(id)) return;
    this.extendedInv.equippedAccessoryId = id;
    this.syncPlayerDerivedStats(false);
    this.saveExtendedInventory();
    const acc = ACCESSORY_ITEMS.find((a) => a.id === id);
    this.showToast(acc ? `Đã mặc phụ kiện ${acc.name} (${acc.viName})!` : 'Đã tháo phụ kiện.');
    this.emitHud();
  }

  public equipTrinket(id: string | null) {
    if (id && !this.extendedInv.unlockedTrinkets.includes(id)) return;
    this.extendedInv.equippedTrinketId = id;
    this.syncPlayerDerivedStats(false);
    this.saveExtendedInventory();
    const tr = TRINKET_ITEMS.find((t) => t.id === id);
    this.showToast(tr ? `Đã đeo trang sức ${tr.name}!` : 'Đã tháo trang sức.');
    this.emitHud();
  }

  public setRace(raceId: RaceId) {
    if (!this.extendedInv.unlockedRaces.includes(raceId)) return;
    this.extendedInv.raceId = raceId;
    this.syncPlayerDerivedStats(false);
    this.saveExtendedInventory();
    const race = RACES.find((r) => r.id === raceId);
    this.showToast(`Đã chuyển chủng tộc sang ${race?.name ?? raceId}!`);
    this.emitHud();
  }

  public useConsumable(id: string) {
    const cnt = this.extendedInv.consumableCounts[id] ?? 0;
    if (cnt <= 0) return;
    if (id === 'health_potion') {
      this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.5));
      this.ghostHp = this.hp;
      this.showToast('Đã dùng Thuốc hồi máu (+50% HP)!');
    } else if (id === 'energy_potion') {
      this.energy = this.maxEnergy;
      this.showToast('Đã dùng Thuốc hồi năng lượng (100% EN)!');
    } else if (id === 'fury_elixir') {
      this.fury = this.maxFury;
      this.spawnBurst(this.px, this.py, '#f97316', 24, 180, 'ring');
      this.showToast('Đã dùng Tinh chất Nộ — Thanh Nộ / 3 Đuôi đầy 100%!');
    } else {
      const def = CONSUMABLE_ITEMS.find((c) => c.id === id);
      this.showToast(`Đã kích hoạt ${def?.name ?? id}!`);
    }
    this.extendedInv.consumableCounts[id] = cnt - 1;
    if (this.extendedInv.consumableCounts[id] <= 0) delete this.extendedInv.consumableCounts[id];
    sound.playLevelUp();
    this.saveExtendedInventory();
    this.emitHud();
  }

  public adminFillFury() {
    this.fury = this.maxFury;
    sound.playLevelUp();
    this.spawnBurst(this.px, this.py, '#ef4444', 24, 190, 'ring');
    this.showToast('Admin: Đã làm đầy thanh Nộ / 3 Đuôi (100%) — nhấn [V] để biến hình!');
    this.emitHud();
  }

  public adminUnlockAllInventory() {
    for (const r of RACES) {
      if (!this.extendedInv.unlockedRaces.includes(r.id)) this.extendedInv.unlockedRaces.push(r.id);
    }
    for (const a of ACCESSORY_ITEMS) {
      const res = addUniqueItem(this.extendedInv.unlockedAccessories, a.id);
      this.extendedInv.unlockedAccessories = res.list;
    }
    for (const t of TRINKET_ITEMS) {
      const res = addUniqueItem(this.extendedInv.unlockedTrinkets, t.id);
      this.extendedInv.unlockedTrinkets = res.list;
    }
    for (const o of OUTFIT_ITEMS) {
      const res = addUniqueItem(this.extendedInv.unlockedOutfits, o.id);
      this.extendedInv.unlockedOutfits = res.list;
    }
    for (const g of GEAR_ITEMS) this.extendedInv.gearCounts[g.id] = 1;
    for (const c of CONSUMABLE_ITEMS) this.extendedInv.consumableCounts[c.id] = Math.max(this.extendedInv.consumableCounts[c.id] ?? 0, 10);
    for (const pr of PREMIUM_ITEMS) this.extendedInv.premiumCounts[pr.id] = Math.max(this.extendedInv.premiumCounts[pr.id] ?? 0, 5);
    for (const u of USABLE_ITEMS) this.extendedInv.usableCounts[u.id] = Math.max(this.extendedInv.usableCounts[u.id] ?? 0, 20);
    for (const m of MATERIAL_ITEMS) this.extendedInv.materialCounts[m.id] = Math.max(this.extendedInv.materialCounts[m.id] ?? 0, 15);
    for (const fi of FISH_ITEMS) this.extendedInv.fishCounts[fi.id] = Math.max(this.extendedInv.fishCounts[fi.id] ?? 0, 8);
    this.saveExtendedInventory();
    sound.playLevelUp();
    this.showToast('Admin: Đã mở khóa Full Tủ đồ, Phụ kiện, Chủng tộc, Cá & Nguyên liệu!');
    this.emitHud();
  }

  public toggleAura() {
    if (!this.save.hasAura) {
      this.showToast('Bạn chưa học Haki Vũ Trang! Mua tại Ability Teacher (Làng Băng Giá).');
      return;
    }
    this.save.auraOn = !this.save.auraOn;
    const stage = getAuraStage(this.save.auraXp);
    const drPct = Math.round(getAuraDamageReduction(stage) * 100);
    const skin = getAuraSkinMeta(this.save.auraSkin);
    sound.playSkill('heavy');
    this.spawnBurst(this.px, this.py, skin.color, 14, 140, 'square');
    this.showToast(
      this.save.auraOn
        ? `Haki Vũ Trang Stage ${stage}: BẬT (${drPct > 0 ? `Giảm ${drPct}% ST` : 'Tăng ST Võ/Kiếm/Súng'})`
        : 'Haki Vũ Trang: TẮT',
    );
    this.emitHud();
  }

  public setAuraSkin(skin: AuraSkinId) {
    this.save.auraSkin = skin;
    const meta = getAuraSkinMeta(skin);
    this.spawnBurst(this.px, this.py, meta.color, 12, 110, 'ring');
    this.showToast(`Đã đổi màu Haki: ${meta.label} (chỉ thẩm mỹ)`);
    this.saveGame(false);
    this.emitHud();
  }

  public toggleInstinct() {
    if (!this.save.hasInstinct) {
      this.showToast('Bạn chưa học Haki Quan Sát! Mua tại Ability Teacher (Làng Băng Giá).');
      return;
    }
    if (this.instinctBreakTimer > 0) {
      this.showToast(`Instinct đang bị vỡ! Chờ ${this.instinctBreakTimer.toFixed(1)}s để bật lại.`);
      return;
    }
    this.save.instinctOn = !this.save.instinctOn;
    const lv = getInstinctLevel(this.save.instinctXp);
    const maxD = getInstinctMaxDodges(lv);
    sound.playSkill('portal');
    this.showToast(
      this.save.instinctOn
        ? `Haki Quan Sát Lv.${lv}: BẬT (${this.instinctDodgesLeft.toFixed(1)}/${maxD} lượt né)`
        : 'Haki Quan Sát: TẮT',
    );
    this.emitHud();
  }

  private grantAuraXp(amount: number) {
    if (!this.save.hasAura || !this.save.auraOn) return;
    const before = getAuraStage(this.save.auraXp);
    this.save.auraXp += amount;
    const after = getAuraStage(this.save.auraXp);
    if (after > before) {
      const dr = Math.round(getAuraDamageReduction(after) * 100);
      sound.playLevelUp();
      this.spawnBurst(this.px, this.py, getAuraSkinMeta(this.save.auraSkin).rim, 26, 200, 'ring');
      this.showToast(
        `★ Haki Vũ Trang lên STAGE ${after}!${after === 5 ? ' (FULL BODY — -30% ST!)' : dr > 0 ? ` (-${dr}% ST nhận vào)` : ' (+20% ST)'}`,
      );
    }
  }

  private grantInstinctXp(amount: number) {
    if (!this.save.hasInstinct) return;
    const before = getInstinctLevel(this.save.instinctXp);
    this.save.instinctXp += amount;
    const after = getInstinctLevel(this.save.instinctXp);
    if (after > before) {
      const maxD = getInstinctMaxDodges(after);
      this.instinctDodgesLeft = Math.min(maxD, this.instinctDodgesLeft + 1);
      sound.playLevelUp();
      this.spawnBurst(this.px, this.py, '#38bdf8', 24, 190, 'ring');
      this.showToast(`★ Haki Quan Sát lên LV.${after}! (Tối đa ${maxD} lượt né)`);
    }
  }

  public toggleBoat() {
    if (this.inBoat) {
      // Disembark to nearest land if close, otherwise stay at water surface
      const land = findIslandAtPoint(this.px, this.py, 75);
      if (land) {
        const { rx, ry } = getIslandDimensions(land);
        const ang = Math.atan2(this.py - land.y, this.px - land.x);
        this.px = land.x + Math.cos(ang) * Math.max(40, rx - 55);
        this.py = land.y + Math.sin(ang) * Math.max(40, ry - 55);
      }
      this.inBoat = false;
      this.showToast('Đã rời thuyền.');
      this.emitHud();
      return;
    }

    // Must be near water or in water to summon boat
    const nearestIsland = findIslandAtPoint(this.px, this.py, 75);
    let spawnX = this.px;
    let spawnY = this.py;

    if (nearestIsland) {
      // Push boat out into the ocean beside the island
      const { rx, ry } = getIslandDimensions(nearestIsland);
      const ang = Math.atan2(this.py - nearestIsland.y, this.px - nearestIsland.x);
      const pushX = rx + 90;
      const pushY = ry + 90;
      const normDist = Math.hypot((this.px - nearestIsland.x) / Math.max(1, rx), (this.py - nearestIsland.y) / Math.max(1, ry));
      if (normDist < 0.45) {
        this.showToast('Hãy ra sát bờ biển để gọi Thuyền Gỗ [B]!');
        return;
      }
      spawnX = nearestIsland.x + Math.cos(ang) * pushX;
      spawnY = nearestIsland.y + Math.sin(ang) * pushY;
    }

    if (!canMoveBoatTo(spawnX, spawnY, WORLD_SIZE)) {
      this.showToast('Thuyền chỉ chạy được ngoài biển! Hãy ra sát bờ.');
      return;
    }

    if (!this.hasBoatOwned) {
      const cost = getBoatCost(this.save.faction);
      if (!this.adminCheats.infiniteBeli) {
        if (this.save.beli < cost) {
          this.showToast(`Cần $${formatBeli(cost)} Beli để đóng thuyền!`);
          return;
        }
        this.save.beli -= cost;
      }
      this.hasBoatOwned = true;
      this.showToast(`Đã mua Thuyền (${this.save.faction === 'marine' ? 'Hải Quân ưu đãi' : 'Hải Tặc'}) với giá $${formatBeli(cost)}!`);
    } else {
      this.showToast('Đã triệu hồi Thuyền Gỗ! Chỉ có thể đi trên biển.');
    }

    this.boatX = spawnX;
    this.boatY = spawnY;
    this.px = spawnX;
    this.py = spawnY;
    this.inBoat = true;
    this.isFlying = false;
    sound.playSkill('water');
    this.spawnBurst(spawnX, spawnY, '#e0f2fe', 16, 130, 'circle');
    this.emitHud();
  }

  public triggerJump() {
    if (this.inBoat || this.isFlying) return;
    if (this.jumpZ <= 0.5) {
      this.jumpVz = 290;
      this.airJumpsLeft = this.save.hasAirJump ? 4 : 0;
      this.squashX = 0.85;
      this.squashY = 1.18;
      sound.playPunch(0.15);
      this.spawnBurst(this.px, this.py + 10, '#f8fafc', 5, 70, 'circle');
    } else if (this.airJumpsLeft > 0 && (this.adminCheats.infiniteEnergy || this.energy >= 12)) {
      if (!this.adminCheats.infiniteEnergy) this.energy -= 12;
      this.jumpVz = 265;
      this.airJumpsLeft -= 1;
      this.squashX = 0.86;
      this.squashY = 1.16;
      this.spawnBurst(this.px, this.py + 8, '#e0f2fe', 8, 95, 'ring');
      sound.playPunch(0.2);
    }
  }

  private triggerDash() {
    if (this.dashTimer > 0 || (!this.adminCheats.noCooldown && (this.skillCooldowns.Q ?? 0) > 0)) return;
    if (!this.adminCheats.infiniteEnergy && this.energy < 15) {
      this.showToast('Không đủ Energy để lướt (Q)!');
      return;
    }
    if (!this.adminCheats.infiniteEnergy) this.energy -= 15;
    if (!this.adminCheats.noCooldown) {
      this.skillCooldowns.Q = 1.1;
      this.skillCooldownMax.Q = 1.1;
    }
    this.dashTimer = 0.2;
    let dx = 0;
    let dy = 0;
    if (this.keysHeld.has('w') || this.keysHeld.has('arrowup')) dy -= 1;
    if (this.keysHeld.has('s') || this.keysHeld.has('arrowdown')) dy += 1;
    if (this.keysHeld.has('a') || this.keysHeld.has('arrowleft')) dx -= 1;
    if (this.keysHeld.has('d') || this.keysHeld.has('arrowright')) dx += 1;
    if (dx === 0 && dy === 0) {
      const worldMouse = this.screenToWorld(this.mouseScreenX, this.mouseScreenY);
      dx = worldMouse.x - this.px;
      dy = worldMouse.y - this.py;
    }
    const len = Math.hypot(dx, dy) || 1;
    this.dashDirX = dx / len;
    this.dashDirY = dy / len;
    this.squashX = 1.24;
    this.squashY = 0.82;
    this.spawnBurst(this.px, this.py, '#ffffff', 9, 110, 'square');
    sound.playSlash();
  }

  private findNearbyNpc(): NpcDef | null {
    let best: NpcDef | null = null;
    let bestD = 92;
    for (const npc of NPCS) {
      const d = Math.hypot(npc.x - this.px, npc.y - this.py);
      if (d < bestD) {
        bestD = d;
        best = npc;
      }
    }
    return best;
  }

  private findNearbyFruitDrop(): GroundFruitDrop | null {
    for (const drop of this.fruitDrops) {
      if (Math.hypot(drop.x - this.px, drop.y - this.py) < 64) return drop;
    }
    return null;
  }

  private findNearbyChest(): ChestState | null {
    for (const c of this.chests) {
      if (c.respawnTimer <= 0 && Math.hypot(c.x - this.px, c.y - this.py) < 68) return c;
    }
    return null;
  }

  public handleInteractOrInstinct() {
    // Priority 1: Ground Devil Fruit drop
    const drop = this.findNearbyFruitDrop();
    if (drop) {
      const fruit = getFruitById(drop.fruitId);
      const res = addFruitCopyToStorage(this.extendedInv, drop.fruitId);
      if (!res.ok) {
        this.showToast(`Kho đầy ${fruit?.name} (${res.nextCount}/${res.cap})! Mua +1 Fruit Storage để nhặt thêm.`);
        return;
      }
      this.fruitDrops = this.fruitDrops.filter((d) => d.id !== drop.id);
      if (!this.save.storedFruits.includes(drop.fruitId)) {
        this.save.storedFruits.push(drop.fruitId);
      }
      sound.playGacha();
      this.showToast(`Đã nhặt được trái ${fruit?.name} (${fruit?.viName}) vào Kho báu (${res.nextCount}/${res.cap})!`);
      this.saveGame(false);
      this.emitHud();
      return;
    }

    // Priority 2: Treasure chest
    const chest = this.findNearbyChest();
    if (chest) {
      chest.respawnTimer = 45;
      this.save.beli += chest.reward;
      sound.playCoin();
      this.spawnFloatingText(chest.x, chest.y - 24, `+$${formatBeli(chest.reward)}`, '#facc15', 18);
      this.spawnBurst(chest.x, chest.y, '#fbbf24', 18, 160, 'spark');
      this.showToast(`Mở rương kho báu nhận $${formatBeli(chest.reward)} Beli!`);
      this.saveGame(false);
      this.emitHud();
      return;
    }

    // Priority 3: Nearby NPC
    const npc = this.findNearbyNpc();
    if (npc) {
      if (npc.kind === 'quest') this.callbacks.onOpenModal({ type: 'quest', npcId: npc.id, islandId: npc.islandId });
      else if (npc.kind === 'fruit_dealer') {
        this.refreshStockIfNeeded();
        this.callbacks.onOpenModal({ type: 'fruit_dealer', npcId: npc.id });
      } else if (npc.kind === 'fruit_gacha') this.callbacks.onOpenModal({ type: 'fruit_gacha', npcId: npc.id });
      else if (npc.kind === 'sword_dealer') this.callbacks.onOpenModal({ type: 'sword_dealer', npcId: npc.id });
      else if (npc.kind === 'gun_dealer') this.callbacks.onOpenModal({ type: 'gun_dealer', npcId: npc.id });
      else if (npc.kind === 'melee_dark_step') this.callbacks.onOpenModal({ type: 'melee_teacher', npcId: npc.id, meleeId: 'dark_step' });
      else if (npc.kind === 'melee_electric') this.callbacks.onOpenModal({ type: 'melee_teacher', npcId: npc.id, meleeId: 'electric' });
      else if (npc.kind === 'melee_water_kung_fu') this.callbacks.onOpenModal({ type: 'melee_teacher', npcId: npc.id, meleeId: 'water_kung_fu' });
      else if (npc.kind === 'haki_teacher') this.callbacks.onOpenModal({ type: 'haki_teacher', npcId: npc.id });
      else if (npc.kind === 'secrets_master') this.callbacks.onOpenModal({ type: 'secrets_master', npcId: npc.id });
      else if (npc.kind === 'remove_fruit') this.callbacks.onOpenModal({ type: 'remove_fruit', npcId: npc.id });
      else if (npc.kind === 'respawn') this.callbacks.onOpenModal({ type: 'respawn_set', npcId: npc.id, islandId: npc.islandId });
      return;
    }

    // Priority 4: Toggle Instinct (Haki Quan Sát)
    this.toggleInstinct();
  }

  public triggerPrimaryAttack() {
    if (this.autoAttackCd > 0) return;
    const worldMouse = this.screenToWorld(this.mouseScreenX, this.mouseScreenY);
    this.pFacing = Math.atan2(worldMouse.y - this.py, worldMouse.x - this.px);
    this.attackAnim = 0.22;

    const slot = this.save.equippedSlot;
    const rangeBoost = this.isTransformed && this.save.fruitId === 'buddha' ? 2.35 : 1;

    if (slot === 3 && this.save.gunId) {
      const gun = getGunById(this.save.gunId)!;
      this.autoAttackCd = gun.cooldown;
      const dmg = computeAttackDamage({
        slot: 3,
        stats: this.save.stats,
        meleeId: this.save.meleeId,
        swordId: this.save.swordId,
        gunId: this.save.gunId,
        fruitId: this.save.fruitId,
        auraOn: this.save.auraOn,
      });
      this.projectiles.push({
        fromPlayer: true,
        x: this.px + Math.cos(this.pFacing) * 24,
        y: this.py + Math.sin(this.pFacing) * 24,
        vx: Math.cos(this.pFacing) * 760,
        vy: Math.sin(this.pFacing) * 760,
        radius: 7,
        damage: dmg,
        color: gun.color,
        secondaryColor: '#fde047',
        life: 0.7,
        maxLife: 0.7,
        explodeRadius: 0,
        stunSec: 0,
        burnSec: 0,
        knockback: 110,
        hitIds: new Set(),
        kind: 'bullet',
        skillSource: 'gun',
      });
      sound.playPunch(0.05);
      return;
    }

    if (slot === 4 && this.save.fruitId) {
      // M1 fruit attack (basic elemental tap)
      const fruit = getFruitById(this.save.fruitId)!;
      this.autoAttackCd = 0.36;
      const dmg = computeAttackDamage({
        slot: 4,
        stats: this.save.stats,
        meleeId: this.save.meleeId,
        swordId: this.save.swordId,
        gunId: this.save.gunId,
        fruitId: this.save.fruitId,
        auraOn: this.save.auraOn,
        skillMult: 0.75,
        transformed: this.isTransformed,
      });
      this.projectiles.push({
        fromPlayer: true,
        x: this.px + Math.cos(this.pFacing) * 26,
        y: this.py + Math.sin(this.pFacing) * 26,
        vx: Math.cos(this.pFacing) * 560,
        vy: Math.sin(this.pFacing) * 560,
        radius: this.isTransformed ? 22 : 13,
        damage: dmg,
        color: fruit.color,
        secondaryColor: fruit.accentColor,
        life: 0.65,
        maxLife: 0.65,
        explodeRadius: 42,
        stunSec: 0,
        burnSec: 0,
        knockback: 130,
        hitIds: new Set(),
        kind: 'orb',
        skillSource: 'fruit',
      });
      sound.playSlash();
      return;
    }

    // Melee or Sword arc swing
    const isSword = slot === 2 && this.save.swordId !== null;
    const sword = isSword ? getSwordById(this.save.swordId) : null;
    const range = (sword ? sword.range : 74) * rangeBoost;
    this.autoAttackCd = isSword ? 0.3 : 0.28;

    const dmg = computeAttackDamage({
      slot: isSword ? 2 : 1,
      stats: this.save.stats,
      meleeId: this.save.meleeId,
      swordId: this.save.swordId,
      gunId: this.save.gunId,
      fruitId: this.save.fruitId,
      auraOn: this.save.auraOn,
      auraStage: getAuraStage(this.save.auraXp),
      transformed: this.isTransformed,
    });

    const sx = this.px + Math.cos(this.pFacing) * (range * 0.45);
    const sy = this.py + Math.sin(this.pFacing) * (range * 0.45);
    const auraColor = getAuraSkinMeta(this.save.auraSkin).color;

    this.aoes.push({
      x: sx,
      y: sy,
      radius: range * 0.72,
      color: this.save.auraOn ? auraColor : (sword ? sword.color : '#f8fafc'),
      secondaryColor: this.isTransformed && this.save.fruitId === 'buddha' ? '#facc15' : getAuraSkinMeta(this.save.auraSkin).rim,
      life: 0.16,
      maxLife: 0.16,
      fromPlayer: true,
      damage: dmg,
      hitDone: false,
      kind: 'slash',
      knockback: 145,
      skillSource: isSword ? 'sword' : 'melee',
    });

    if (isSword) sound.playSlash();
    else sound.playPunch();
  }

  public beginSkillCharge(key: SkillKey) {
    if (this.screenState !== 'playing' || this.modalOpen) return;
    if (key === 'F') {
      this.triggerSkill('F');
      return;
    }
    const slot = this.save.equippedSlot;
    if (slot === 4 && this.save.fruitId) {
      const fruit = getFruitById(this.save.fruitId);
      const skill = fruit?.skills.find((s) => s.key === key);
      if (!fruit || !skill) return;
      // Instant toggles don't charge
      if (skill.kind === 'flight' || skill.kind === 'donut' || skill.kind === 'warp' || skill.kind === 'transform' || skill.kind === 'invis') {
        this.executeFruitSkill(fruit, skill, 0);
        return;
      }
      const mastery = getMasteryForFruitOrMelee(this.save.mastery, fruit.id);
      if (!this.adminCheats.unlockAllMastery && mastery < skill.masteryReq) {
        this.showToast(`Cần Mastery ${skill.masteryReq} để mở [${skill.key}] ${skill.name}! (Hiện tại: ${Math.floor(mastery)})`);
        return;
      }
      if (
        (!this.adminCheats.noCooldown && (this.skillCooldowns[skill.key] ?? 0) > 0) ||
        (!this.adminCheats.infiniteEnergy && this.energy < skill.energyCost)
      ) {
        return;
      }
      this.chargingSkill = { key, slot: 4, elapsed: 0, maxCharge: 0.85, label: skill.name, color: skill.color, fruitId: fruit.id };
      sound.playSkill('smoke');
      this.emitHud();
      return;
    }
    if (slot === 2 && this.save.swordId) {
      const sword = getSwordById(this.save.swordId);
      const skill = sword?.skills.find((s) => s.key === key);
      if (!sword || !skill) return;
      const mastery = getMasteryForFruitOrMelee(this.save.mastery, sword.id);
      if (
        (!this.adminCheats.unlockAllMastery && mastery < skill.masteryReq) ||
        (!this.adminCheats.noCooldown && (this.skillCooldowns[skill.key] ?? 0) > 0) ||
        (!this.adminCheats.infiniteEnergy && this.energy < skill.energyCost)
      ) {
        this.executeWeaponSkill(sword.id, 2, skill, 0);
        return;
      }
      this.chargingSkill = { key, slot: 2, elapsed: 0, maxCharge: 0.7, label: skill.name, color: skill.color, fruitId: null };
      this.emitHud();
      return;
    }
    if (slot === 1) {
      const melee = getMeleeById(this.save.meleeId);
      const skill = melee.skills.find((s) => s.key === key);
      if (!skill) return;
      const mastery = getMasteryForFruitOrMelee(this.save.mastery, melee.id);
      if (
        (!this.adminCheats.unlockAllMastery && mastery < skill.masteryReq) ||
        (!this.adminCheats.noCooldown && (this.skillCooldowns[skill.key] ?? 0) > 0) ||
        (!this.adminCheats.infiniteEnergy && this.energy < skill.energyCost)
      ) {
        this.executeWeaponSkill(melee.id, 1, skill, 0);
        return;
      }
      this.chargingSkill = { key, slot: 1, elapsed: 0, maxCharge: 0.65, label: skill.name, color: skill.color, fruitId: null };
      this.emitHud();
    }
  }

  public releaseSkillCharge(key: SkillKey) {
    if (!this.chargingSkill || this.chargingSkill.key !== key) return;
    const cs = this.chargingSkill;
    const ratio = Math.max(0, Math.min(1, cs.elapsed / cs.maxCharge));
    this.chargingSkill = null;
    this.triggerSkill(key, ratio);
  }

  public cancelSkillCharge() {
    if (!this.chargingSkill) return;
    this.chargingSkill = null;
    this.emitHud();
  }

  public triggerSkill(key: SkillKey, chargeRatio = 0) {
    const slot = this.save.equippedSlot;
    if (slot === 4 && this.save.fruitId) {
      const fruit = getFruitById(this.save.fruitId);
      const skill = fruit?.skills.find((s) => s.key === key);
      if (fruit && skill) this.executeFruitSkill(fruit, skill, chargeRatio);
      return;
    }
    if (slot === 2 && this.save.swordId) {
      const sword = getSwordById(this.save.swordId);
      const skill = sword?.skills.find((s) => s.key === key);
      if (sword && skill) this.executeWeaponSkill(sword.id, 2, skill, chargeRatio);
      return;
    }
    if (slot === 1) {
      const melee = getMeleeById(this.save.meleeId);
      const skill = melee.skills.find((s) => s.key === key);
      if (skill) this.executeWeaponSkill(melee.id, 1, skill, chargeRatio);
    }
  }

  private executeWeaponSkill(sourceId: string, slot: WeaponSlot, skill: MeleeSkillDef, chargeRatio = 0) {
    const mastery = getMasteryForFruitOrMelee(this.save.mastery, sourceId);
    if (!this.adminCheats.unlockAllMastery && mastery < skill.masteryReq) {
      this.showToast(`Cần Mastery ${skill.masteryReq} để mở chiêu [${skill.key}] ${skill.name}! (Hiện tại: ${Math.floor(mastery)})`);
      return;
    }
    if (!this.adminCheats.noCooldown && (this.skillCooldowns[skill.key] ?? 0) > 0) return;
    if (!this.adminCheats.infiniteEnergy && this.energy < skill.energyCost) {
      this.showToast('Không đủ Energy!');
      return;
    }
    if (!this.adminCheats.infiniteEnergy) this.energy -= skill.energyCost;
    if (!this.adminCheats.noCooldown) {
      this.skillCooldowns[skill.key] = skill.cooldown;
      this.skillCooldownMax[skill.key] = skill.cooldown;
    }

    const worldMouse = this.screenToWorld(this.mouseScreenX, this.mouseScreenY);
    this.pFacing = Math.atan2(worldMouse.y - this.py, worldMouse.x - this.px);
    const dmg = computeAttackDamage({
      slot,
      stats: this.save.stats,
      meleeId: this.save.meleeId,
      swordId: this.save.swordId,
      gunId: this.save.gunId,
      fruitId: this.save.fruitId,
      auraOn: this.save.auraOn,
      auraStage: getAuraStage(this.save.auraXp),
      chargeRatio,
      skillMult: skill.damageMult,
      transformed: this.isTransformed,
    });
    const rangeBoost = (this.isTransformed && this.save.fruitId === 'buddha' ? 1.8 : 1) * (1 + chargeRatio * 0.28);

    if (skill.kind === 'dash_kick') {
      this.px += Math.cos(this.pFacing) * Math.min(skill.range, 160);
      this.py += Math.sin(this.pFacing) * Math.min(skill.range, 160);
      this.aoes.push({
        x: this.px, y: this.py, radius: skill.radius * rangeBoost, color: skill.color, secondaryColor: '#fff',
        life: 0.25, maxLife: 0.25, fromPlayer: true, damage: dmg, hitDone: false, kind: 'ring', knockback: 260,
        skillSource: slot === 2 ? 'sword' : 'melee', chargeRatio,
      });
    } else if (skill.kind === 'beam') {
      this.projectiles.push({
        fromPlayer: true,
        x: this.px + Math.cos(this.pFacing) * 26,
        y: this.py + Math.sin(this.pFacing) * 26,
        vx: Math.cos(this.pFacing) * 680,
        vy: Math.sin(this.pFacing) * 680,
        radius: 26 * rangeBoost,
        damage: dmg,
        color: skill.color,
        secondaryColor: '#ffffff',
        life: 0.6,
        maxLife: 0.6,
        explodeRadius: 60,
        stunSec: 0.5,
        burnSec: 0,
        knockback: 280,
        piercing: true,
        hitIds: new Set(),
        kind: 'beam_bolt',
        skillSource: slot === 2 ? 'sword' : 'melee',
      });
    } else if (skill.kind === 'barrage') {
      for (let i = -2; i <= 2; i++) {
        const ang = this.pFacing + i * 0.16;
        this.projectiles.push({
          fromPlayer: true,
          x: this.px + Math.cos(ang) * 20,
          y: this.py + Math.sin(ang) * 20,
          vx: Math.cos(ang) * 580,
          vy: Math.sin(ang) * 580,
          radius: 16,
          damage: Math.round(dmg * 0.6),
          color: skill.color,
          secondaryColor: '#e0f2fe',
          life: 0.55,
          maxLife: 0.55,
          explodeRadius: 48,
          stunSec: 0.3,
          burnSec: 0,
          knockback: 180,
          hitIds: new Set(),
          kind: 'orb',
          skillSource: slot === 2 ? 'sword' : 'melee',
        });
      }
    } else {
      this.aoes.push({
        x: this.px + Math.cos(this.pFacing) * 40,
        y: this.py + Math.sin(this.pFacing) * 40,
        radius: skill.radius * rangeBoost,
        color: skill.color,
        secondaryColor: '#fff',
        life: 0.34,
        maxLife: 0.34,
        fromPlayer: true,
        damage: dmg,
        hitDone: false,
        kind: 'pillar',
        knockback: 280,
        skillSource: slot === 2 ? 'sword' : 'melee',
      });
    }
    this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.3);
    sound.playSkill(slot === 2 ? 'light' : 'heavy');
    this.emitHud();
  }

  private executeFruitSkill(fruit: FruitDef, skill: FruitSkillDef, chargeRatio = 0) {
    const mastery = getMasteryForFruitOrMelee(this.save.mastery, fruit.id);
    if (!this.adminCheats.unlockAllMastery && mastery < skill.masteryReq) {
      this.showToast(`Cần Mastery ${skill.masteryReq} để mở [${skill.key}] ${skill.name}! (Hiện tại: ${Math.floor(mastery)})`);
      return;
    }

    // Flight / Donut toggle
    if (skill.kind === 'flight' || skill.kind === 'donut') {
      if (this.isFlying) {
        this.isFlying = false;
        this.showToast(`Đã tắt ${skill.name}`);
      } else {
        if (this.inBoat) this.inBoat = false;
        this.isFlying = true;
        this.showToast(`${skill.name}: BẬT! (${fruit.id === 'light' ? 'Bay siêu tốc' : 'Giữ hướng WASD / Chuột'})`);
        sound.playSkill(fruit.id === 'light' ? 'light' : fruit.id === 'flame' ? 'fire' : 'portal');
      }
      this.emitHud();
      return;
    }

    // World Warp (Portal C)
    if (skill.kind === 'warp') {
      if ((this.skillCooldowns[skill.key] ?? 0) > 0) return;
      this.callbacks.onOpenModal({ type: 'warp' });
      this.skillCooldowns[skill.key] = skill.cooldown;
      this.skillCooldownMax[skill.key] = skill.cooldown;
      return;
    }

    // Transform (Buddha Z / Kitsune 3-Tail V / Dragon Rework Hybrid & Full V)
    if (skill.kind === 'transform') {
      if (fruit.id === 'dragon') {
        const tier = getDragonTierFromFury(this.fury);
        if (this.isTransformed) {
          if (this.dragonFormTier === 'hybrid' && tier === 'full') {
            this.dragonFormTier = 'full';
            this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.8);
            this.spawnBurst(this.px, this.py, '#ef4444', 38, 300, 'ring');
            sound.playSkill('heavy');
            this.showToast(
              this.extendedInv.dragonVariant === 'eastern'
                ? 'HÓA RỒNG PHƯƠNG ĐÔNG (FULL FORM)!'
                : 'HÓA RỒNG PHƯƠNG TÂY (FULL FORM)!',
            );
            this.emitHud();
            return;
          }
          this.isTransformed = false;
          this.dragonFormTier = 'none';
          this.showToast('Đã tắt biến hình Rồng.');
          this.emitHud();
          return;
        }
        if (tier === 'none') {
          this.showToast('Cần thanh Nộ ≥ 40% (Cam) để hóa Dạng Lai hoặc 100% (Đỏ) để hóa Rồng Toàn Phần!');
          return;
        }
        this.isTransformed = true;
        this.dragonFormTier = tier;
        this.inBoat = false;
        this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.7);
        this.spawnBurst(this.px, this.py, tier === 'full' ? '#ef4444' : '#f97316', 36, 290, 'ring');
        sound.playSkill('heavy');
        this.showToast(
          tier === 'full'
            ? this.extendedInv.dragonVariant === 'eastern'
              ? 'HÓA RỒNG PHƯƠNG ĐÔNG (EASTERN DRAGON)!'
              : 'HÓA RỒNG PHƯƠNG TÂY (WESTERN DRAGON)!'
            : 'HÓA DẠNG LAI (DRAGON HYBRID FORM)! Đầy Nộ Đỏ để lên Full Form!',
        );
        this.emitHud();
        return;
      }

      if (fruit.id === 'kitsune') {
        if (this.isTransformed) {
          this.isTransformed = false;
          this.showToast('Đã tắt biến hình Kitsune.');
          this.emitHud();
          return;
        }
        const tails = getKitsuneTailsCount(this.fury);
        if (tails < 3) {
          this.showToast(`Cần tích đủ 3/3 Đuôi cầu vồng để hóa thân Kitsune! (Hiện tại: ${tails}/3)`);
          return;
        }
        this.isTransformed = true;
        this.dragonFormTier = 'none';
        this.inBoat = false;
        this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.7);
        this.spawnBurst(this.px, this.py, '#22d3ee', 38, 290, 'ring');
        sound.playSkill('heavy');
        this.showToast('LINH THÚ HỒ LY 5 ĐUÔI! Chạy lướt siêu tốc trên mặt nước!');
        this.emitHud();
        return;
      }

      if (this.isTransformed) {
        this.isTransformed = false;
        this.showToast(`Đã tắt biến hình ${fruit.viName}.`);
        this.emitHud();
        return;
      }
      this.isTransformed = true;
      this.inBoat = false;
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.65);
      this.spawnBurst(this.px, this.py, fruit.color, 34, 280, 'ring');
      sound.playSkill('heavy');
      this.showToast(`BIẾN HÌNH ${fruit.name.toUpperCase()}! Tăng giáp & sức mạnh!`);
      this.emitHud();
      return;
    }

    // Parallel Escape (Portal X)
    if (skill.kind === 'invis') {
      if ((this.skillCooldowns[skill.key] ?? 0) > 0) return;
      this.skillCooldowns[skill.key] = skill.cooldown;
      this.skillCooldownMax[skill.key] = skill.cooldown;
      this.isInvisible = true;
      this.invisTimer = 3.5;
      sound.playSkill('portal');
      this.spawnBurst(this.px, this.py, '#818cf8', 18, 150, 'circle');
      this.showToast('Parallel Escape: Tàng hình & bất tử 3.5s!');
      this.emitHud();
      return;
    }

    if (!this.adminCheats.noCooldown && (this.skillCooldowns[skill.key] ?? 0) > 0) return;
    if (!this.adminCheats.infiniteEnergy && this.energy < skill.energyCost) {
      this.showToast('Không đủ Energy!');
      return;
    }
    if (!this.adminCheats.infiniteEnergy) this.energy -= skill.energyCost;
    if (!this.adminCheats.noCooldown) {
      this.skillCooldowns[skill.key] = skill.cooldown;
      this.skillCooldownMax[skill.key] = skill.cooldown;
    }

    const worldMouse = this.screenToWorld(this.mouseScreenX, this.mouseScreenY);
    this.pFacing = Math.atan2(worldMouse.y - this.py, worldMouse.x - this.px);
    const dmg = computeAttackDamage({
      slot: 4,
      stats: this.save.stats,
      meleeId: this.save.meleeId,
      swordId: this.save.swordId,
      gunId: this.save.gunId,
      fruitId: this.save.fruitId,
      auraOn: this.save.auraOn,
      auraStage: getAuraStage(this.save.auraXp),
      chargeRatio,
      skillMult: skill.damageMult,
      transformed: this.isTransformed,
    });
    const boost = (this.isTransformed ? 1.4 : 1) * (1 + chargeRatio * 0.28);

    const soundEl =
      fruit.id === 'flame' || fruit.id === 'magma' || fruit.id === 'dragon' ? 'fire' :
      fruit.id === 'ice' ? 'ice' :
      fruit.id === 'rumble' ? 'lightning' :
      fruit.id === 'light' || fruit.id === 'buddha' ? 'light' :
      fruit.id === 'portal' ? 'portal' : 'smoke';
    sound.playSkill(skill.key === 'V' || chargeRatio >= 0.8 ? 'heavy' : soundEl);

    if (skill.key === 'V' || chargeRatio >= 0.8) {
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.85);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
      this.spawnBurst(this.px, this.py, skill.color, 18, 220, 'ring');
    } else {
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.35);
    }

    const dx = worldMouse.x - this.px;
    const dy = worldMouse.y - this.py;
    const dist = Math.min(Math.hypot(dx, dy), skill.range);
    const tx = this.px + Math.cos(this.pFacing) * dist;
    const ty = this.py + Math.sin(this.pFacing) * dist;

    if (skill.kind === 'projectile' || skill.kind === 'pull') {
      const speed = skill.key === 'V' ? 420 : 620;
      const rad = (skill.key === 'V' ? 46 : 23) * boost;
      this.projectiles.push({
        fromPlayer: true,
        x: this.px + Math.cos(this.pFacing) * 24,
        y: this.py + Math.sin(this.pFacing) * 24,
        vx: Math.cos(this.pFacing) * speed,
        vy: Math.sin(this.pFacing) * speed,
        radius: rad,
        damage: dmg,
        color: skill.color,
        secondaryColor: skill.secondaryColor ?? '#fff',
        life: 0.95,
        maxLife: 0.95,
        explodeRadius: skill.radius * boost,
        stunSec: skill.stunSec ?? 0,
        burnSec: skill.burnSec ?? 0,
        knockback: skill.knockback ?? 250,
        pullToPlayer: skill.kind === 'pull',
        hitIds: new Set(),
        kind: skill.key === 'V' ? 'meteor' : 'orb',
        skillSource: 'fruit',
        fruitId: fruit.id,
        chargeRatio,
      });
    } else if (skill.kind === 'barrage') {
      const count = skill.key === 'V' ? 10 : 5 + Math.round(chargeRatio * 3);
      for (let i = 0; i < count; i++) {
        if (skill.key === 'V' || fruit.id === 'light' || fruit.id === 'dragon') {
          const ang = Math.random() * Math.PI * 2;
          const r = Math.random() * (skill.radius * 0.7);
          this.aoes.push({
            x: tx + Math.cos(ang) * r,
            y: ty + Math.sin(ang) * r,
            radius: (skill.key === 'V' ? 88 : 56) * boost,
            color: skill.color,
            secondaryColor: skill.secondaryColor ?? '#fff',
            life: 0.44 + i * 0.05,
            maxLife: 0.44,
            fromPlayer: true,
            damage: Math.round(dmg * (skill.key === 'V' ? 0.38 : 0.55)),
            hitDone: false,
            kind: fruit.id === 'ice' ? 'ice' : fruit.id === 'magma' ? 'lava' : 'pillar',
            stunSec: skill.stunSec,
            burnSec: skill.burnSec,
            knockback: 180,
            skillSource: 'fruit',
            fruitId: fruit.id,
            chargeRatio,
          });
        } else {
          const ang = this.pFacing + (i - (count - 1) / 2) * 0.14;
          this.projectiles.push({
            fromPlayer: true,
            x: this.px + Math.cos(ang) * 20,
            y: this.py + Math.sin(ang) * 20,
            vx: Math.cos(ang) * 650,
            vy: Math.sin(ang) * 650,
            radius: 15 * boost,
            damage: Math.round(dmg * 0.48),
            color: skill.color,
            secondaryColor: skill.secondaryColor ?? '#fff',
            life: 0.7,
            maxLife: 0.7,
            explodeRadius: 48 * (1 + chargeRatio * 0.2),
            stunSec: skill.stunSec ?? 0,
            burnSec: skill.burnSec ?? 0,
            knockback: 140,
            hitIds: new Set(),
            kind: fruit.id === 'ice' ? 'spear' : 'orb',
            skillSource: 'fruit',
            fruitId: fruit.id,
            chargeRatio,
          });
        }
      }
    } else if (skill.kind === 'beam') {
      this.projectiles.push({
        fromPlayer: true,
        x: this.px + Math.cos(this.pFacing) * 26,
        y: this.py + Math.sin(this.pFacing) * 26,
        vx: Math.cos(this.pFacing) * 760,
        vy: Math.sin(this.pFacing) * 760,
        radius: 30 * boost,
        damage: dmg,
        color: skill.color,
        secondaryColor: skill.secondaryColor ?? '#fff',
        life: 0.75,
        maxLife: 0.75,
        explodeRadius: skill.radius * boost,
        stunSec: skill.stunSec ?? 0,
        burnSec: skill.burnSec ?? 0,
        knockback: skill.knockback ?? 260,
        piercing: true,
        hitIds: new Set(),
        kind: 'beam_bolt',
        skillSource: 'fruit',
        fruitId: fruit.id,
        chargeRatio,
      });
    } else if (skill.kind === 'teleport_kick' || skill.kind === 'dash_attack' || skill.kind === 'grab') {
      this.spawnBurst(this.px, this.py, skill.color, 14, 140, 'square');
      this.px = Math.max(80, Math.min(WORLD_SIZE - 80, tx));
      this.py = Math.max(80, Math.min(WORLD_SIZE - 80, ty));
      this.aoes.push({
        x: this.px,
        y: this.py,
        radius: skill.radius * boost,
        color: skill.color,
        secondaryColor: skill.secondaryColor ?? '#fff',
        life: 0.38,
        maxLife: 0.38,
        fromPlayer: true,
        damage: dmg,
        hitDone: false,
        kind: 'ring',
        stunSec: skill.stunSec,
        burnSec: skill.burnSec,
        knockback: skill.knockback ?? 320,
        skillSource: 'fruit',
        fruitId: fruit.id,
        chargeRatio,
      });
    } else {
      // aoe, slam, domain
      this.aoes.push({
        x: skill.key === 'V' && fruit.id === 'ice' ? this.px : tx,
        y: skill.key === 'V' && fruit.id === 'ice' ? this.py : ty,
        radius: skill.radius * boost,
        color: skill.color,
        secondaryColor: skill.secondaryColor ?? '#fff',
        life: skill.kind === 'domain' ? 1.15 : 0.54,
        maxLife: skill.kind === 'domain' ? 1.15 : 0.54,
        fromPlayer: true,
        damage: dmg,
        hitDone: false,
        kind: fruit.id === 'ice' ? 'ice' : fruit.id === 'magma' ? 'lava' : skill.kind === 'domain' ? 'domain' : 'pillar',
        stunSec: skill.stunSec,
        burnSec: skill.burnSec,
        knockback: skill.knockback ?? 300,
        skillSource: 'fruit',
        fruitId: fruit.id,
        chargeRatio,
      });
    }

    this.emitHud();
  }

  private showToast(msg: string) {
    this.toast = msg;
    this.toastTimer = 3.2;
    this.emitHud();
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, size = 15) {
    this.texts.push({ x, y, vy: -52, text, color, life: 0.95, maxLife: 0.95, size });
  }

  private spawnBurst(
    x: number,
    y: number,
    color: string,
    count: number,
    speed: number,
    kind: Particle['kind'] = 'circle',
  ) {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.75);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.life = 0.35 + Math.random() * 0.35;
      p.maxLife = p.life;
      p.size = kind === 'ring' ? 14 + Math.random() * 18 : 4 + Math.random() * 6;
      p.color = color;
      p.alpha = 1;
      p.kind = kind;
    }
  }

  // --- MAIN LOOP ---

  private loop = (ts: number) => {
    const rawDt = Math.max(0, (ts - this.lastTs) / 1000);
    this.lastTs = ts;
    const dt = Math.min(rawDt, 0.05);
    this.worldTime += dt;

    if (this.screenState === 'title') {
      // Gentle scenic camera drift over Starter & Middle Town while on title
      this.camX = 2800 + Math.sin(this.worldTime * 0.14) * 260;
      this.camY = 3950 + Math.cos(this.worldTime * 0.11) * 140;
      this.render();
      this.rafId = requestAnimationFrame(this.loop);
      return;
    }

    if (this.screenState === 'playing') {
      this.updateRealTimers(dt);
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.updateSimulation(dt);
      }
    }

    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private updateRealTimers(dt: number) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast = null;
    }
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 1.9);
    this.ghostHp += (this.hp - this.ghostHp) * Math.min(1, dt * 4.5);
    this.hitFlash = Math.max(0, this.hitFlash - dt * 5);
    this.attackAnim = Math.max(0, this.attackAnim - dt);
    this.squashX += (1 - this.squashX) * Math.min(1, dt * 12);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 12);

    this.saveTimer += dt;
    if (this.saveTimer >= 12) {
      this.saveTimer = 0;
      this.saveGame(false);
    }

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updateSimulation(dt: number) {
    // Cooldowns
    this.autoAttackCd = this.adminCheats.noCooldown ? 0 : Math.max(0, this.autoAttackCd - dt);
    if (this.adminCheats.noCooldown) {
      this.skillCooldowns = {};
      this.gachaCooldownEndMs = 0;
    } else {
      for (const k of Object.keys(this.skillCooldowns)) {
        this.skillCooldowns[k] = Math.max(0, this.skillCooldowns[k] - dt);
      }
    }

    // Admin persistent live cheats
    if (this.adminCheats.infiniteHp) {
      this.hp = this.maxHp;
      this.ghostHp = this.maxHp;
    }
    if (this.adminCheats.infiniteEnergy) {
      this.energy = this.maxEnergy;
      this.fury = this.maxFury;
    }
    if (this.adminCheats.infiniteBeli) {
      this.save.beli = ADMIN_INFINITE_BELI;
    }

    // Regen energy & passive HP regen
    if (!this.isFlying && !this.adminCheats.infiniteEnergy) {
      this.energy = Math.min(this.maxEnergy, this.energy + dt * (11 + this.save.stats.melee * 0.45));
    }
    if (!this.adminCheats.infiniteHp && this.hp < this.maxHp && !this.isPlayerDrowning()) {
      this.hp = Math.min(this.maxHp, this.hp + dt * (2.5 + this.save.stats.defense * 0.2));
    }

    // Fury meter for Dragon/Kitsune
    const fruit = getFruitById(this.save.fruitId);
    if (fruit?.hasFury && !this.adminCheats.infiniteEnergy) {
      if (this.isTransformed) {
        this.fury = Math.max(0, this.fury - dt * 3.8);
        if (this.fury <= 0) {
          this.isTransformed = false;
          this.dragonFormTier = 'none';
          this.showToast('Hết thanh Nộ! Đã trở về hình dạng bình thường.');
        }
      } else {
        this.fury = Math.min(this.maxFury, this.fury + dt * 5.2);
      }
    }

    // Invisibility
    if (this.isInvisible) {
      this.invisTimer -= dt;
      if (this.invisTimer <= 0) this.isInvisible = false;
    }

    // Skill hold-to-charge timer & aim tracking
    if (this.chargingSkill) {
      this.chargingSkill.elapsed = Math.min(this.chargingSkill.maxCharge, this.chargingSkill.elapsed + dt);
      const wm = this.screenToWorld(this.mouseScreenX, this.mouseScreenY);
      this.pFacing = Math.atan2(wm.y - this.py, wm.x - this.px);
    }

    // Instinct break recovery
    if (this.instinctBreakTimer > 0) {
      this.instinctBreakTimer = Math.max(0, this.instinctBreakTimer - dt);
    }

    // Instinct dodge recharge (1 dodge per 30s, max scaled by Instinct Level 1-7)
    const maxDodges = getInstinctMaxDodges(getInstinctLevel(this.save.instinctXp));
    if (this.save.hasInstinct && this.instinctDodgesLeft < maxDodges) {
      this.instinctRechargeTimer += dt;
      if (this.instinctRechargeTimer >= INSTINCT_REGEN_SEC) {
        this.instinctRechargeTimer = 0;
        this.instinctDodgesLeft = Math.min(maxDodges, this.instinctDodgesLeft + 1);
      }
    }

    // Wild fruit spawns under island trees
    this.fruitDropTimer -= dt;
    if (this.fruitDropTimer <= 0 && this.fruitDrops.length < 3) {
      this.fruitDropTimer = 75;
      const isl = ISLANDS[Math.floor(Math.random() * ISLANDS.length)];
      const f = rollGachaFruit();
      const ang = Math.random() * Math.PI * 2;
      this.fruitDrops.push({
        id: `drop_${Date.now()}`,
        fruitId: f.id,
        x: isl.x + Math.cos(ang) * (isl.radius * 0.45),
        y: isl.y + Math.sin(ang) * (isl.radius * 0.45),
        bobPhase: 0,
      });
      this.showToast(`Một Trái Ác Quỷ vừa rơi dưới gốc cây tại ${isl.viName}!`);
    }

    // Chest respawn
    for (const c of this.chests) {
      if (c.respawnTimer > 0) c.respawnTimer -= dt;
    }

    // Held primary attack
    if (this.mouseDown && !this.modalOpen) {
      this.triggerPrimaryAttack();
    }

    // Jump Z physics
    if (this.jumpZ > 0 || this.jumpVz !== 0) {
      this.jumpZ += this.jumpVz * dt;
      this.jumpVz -= 780 * dt;
      if (this.jumpZ <= 0) {
        this.jumpZ = 0;
        this.jumpVz = 0;
        this.squashX = 1.22;
        this.squashY = 0.78;
      }
    }

    // Player movement
    let ix = 0;
    let iy = 0;
    if (!this.modalOpen) {
      if (this.keysHeld.has('w') || this.keysHeld.has('arrowup')) iy -= 1;
      if (this.keysHeld.has('s') || this.keysHeld.has('arrowdown')) iy += 1;
      if (this.keysHeld.has('a') || this.keysHeld.has('arrowleft')) ix -= 1;
      if (this.keysHeld.has('d') || this.keysHeld.has('arrowright')) ix += 1;
    }
    const moveLen = Math.hypot(ix, iy);
    if (moveLen > 0) {
      ix /= moveLen;
      iy /= moveLen;
    }

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      const dashSpd = 680;
      const nx = Math.max(60, Math.min(WORLD_SIZE - 60, this.px + this.dashDirX * dashSpd * dt));
      const ny = Math.max(60, Math.min(WORLD_SIZE - 60, this.py + this.dashDirY * dashSpd * dt));
      if (!this.inBoat || canMoveBoatTo(nx, ny, WORLD_SIZE)) {
        this.px = nx;
        this.py = ny;
      }
    } else {
      let speed = 235;
      if (this.inBoat) speed = 540;
      else if (this.isFlying) {
        speed = fruit?.id === 'light' ? 650 : fruit?.id === 'dough' ? 490 : fruit?.id === 'dragon' ? 480 : 420;
        if (!this.adminCheats.infiniteEnergy) {
          this.energy = Math.max(0, this.energy - dt * 5.5);
          if (this.energy <= 2) {
            this.isFlying = false;
            this.showToast('Hết Energy khi bay!');
          }
        }
        // Leave magma/ice/light trail particles
        this.lavaTrailTimer -= dt;
        if (this.lavaTrailTimer <= 0 && fruit) {
          this.lavaTrailTimer = 0.08;
          this.spawnBurst(this.px, this.py + 8, fruit.color, 2, 40, fruit.id === 'ice' ? 'square' : 'circle');
        }
      } else if (this.isTransformed && fruit?.id === 'kitsune') {
        speed = 410;
      } else if (!isLandPoint(this.px, this.py) && !this.canWalkOnWater()) {
        speed = 115; // Swimming slow
      }
      const speedBonusPct = computeBuildBonuses(this.extendedInv).speedPct;
      if (speedBonusPct > 0) {
        speed *= 1 + speedBonusPct / 100;
      }
      if (this.adminCheats.speedBoost) {
        speed *= 2.2;
      }

      const nx = Math.max(70, Math.min(WORLD_SIZE - 70, this.px + ix * speed * dt));
      const ny = Math.max(70, Math.min(WORLD_SIZE - 70, this.py + iy * speed * dt));

      if (this.inBoat) {
        // Strict water-only movement for boat!
        if (canMoveBoatTo(nx, ny, WORLD_SIZE)) {
          this.px = nx;
          this.py = ny;
        } else if (canMoveBoatTo(nx, this.py, WORLD_SIZE)) {
          this.px = nx;
        } else if (canMoveBoatTo(this.px, ny, WORLD_SIZE)) {
          this.py = ny;
        }
        this.boatX = this.px;
        this.boatY = this.py;
        if (moveLen > 0) {
          this.boatAngle = Math.atan2(iy, ix);
          this.spawnBurst(
            this.px - Math.cos(this.boatAngle) * 28,
            this.py - Math.sin(this.boatAngle) * 28,
            '#e0f2fe',
            1,
            45,
            'circle',
          );
        }
      } else {
        this.px = nx;
        this.py = ny;
      }

      if (moveLen > 0) {
        this.walkPhase += speed * dt * 0.065;
        this.pFacing = Math.atan2(iy, ix);
      }
    }

    // Drowning check (Devil Fruit users lose HP VERY rapidly in ocean!)
    const waterDmgPerSec = !isLandPoint(this.px, this.py)
      ? getWaterDamagePerSec({
          fruitId: this.save.fruitId,
          maxHp: this.maxHp,
          canWalkOnWater: this.canWalkOnWater(),
          inBoat: this.inBoat,
          isFlying: this.isFlying,
        })
      : 0;

    if (waterDmgPerSec > 0 && this.jumpZ <= 10 && !this.adminCheats.infiniteHp) {
      this.hp -= waterDmgPerSec * dt;
      this.drownSoundTimer -= dt;
      if (this.drownSoundTimer <= 0) {
        this.drownSoundTimer = 0.42;
        sound.playDrown();
        this.spawnBurst(this.px, this.py, '#bae6fd', 6, 80, 'bubble');
        this.spawnFloatingText(this.px, this.py - 32, `-${Math.round(waterDmgPerSec * 0.42)} (NƯỚC!)`, '#ef4444', 15);
      }
      if (this.hp <= 0) {
        this.handlePlayerDefeat();
        return;
      }
    }

    // Smooth camera follow
    this.camX += (this.px - this.camX) * Math.min(1, dt * 8);
    this.camY += (this.py - this.camY) * Math.min(1, dt * 8);

    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateAoes(dt);
    this.updateParticlesAndTexts(dt);
  }

  private canWalkOnWater(): boolean {
    const fruit = getFruitById(this.save.fruitId);
    if (!fruit) return false;
    if (this.isTransformed && fruit.waterWalkWhenTransformed) return true;
    if (this.isFlying && fruit.waterWalkWhenFlight) return true;
    return false;
  }

  private isPlayerDrowning(): boolean {
    return (
      !isLandPoint(this.px, this.py) &&
      !this.inBoat &&
      !this.isFlying &&
      !this.canWalkOnWater() &&
      this.save.fruitId !== null &&
      this.jumpZ <= 10
    );
  }

  private handlePlayerDefeat() {
    this.hp = 0;
    this.inBoat = false;
    this.isFlying = false;
    this.isTransformed = false;
    sound.playSkill('heavy');
    this.setScreenState('gameover');
  }

  private updateEnemies(dt: number) {
    // Release tokens from dead/far enemies and count active tokens
    let usedTokens = 0;
    for (const e of this.enemies) {
      if (e.dead || Math.hypot(e.x - this.px, e.y - this.py) > 480) e.hasToken = false;
      if (e.hasToken) usedTokens += 1;
    }

    for (const e of this.enemies) {
      if (e.dead) {
        if (e.koTimer > 0) {
          e.koTimer -= dt;
        } else {
          e.respawnTimer -= dt;
          if (e.respawnTimer <= 0) {
            e.dead = false;
            e.hp = e.maxHp;
            e.x = e.spawnX;
            e.y = e.spawnY;
            e.stunTimer = 0;
            e.burnTimer = 0;
            e.windupTimer = 0;
            e.hasHaki = Math.random() < (e.type.hakiChance ?? 0);
            e.flashStepCooldown = 2 + Math.random() * 2;
          }
        }
        continue;
      }

      e.hitFlash = Math.max(0, e.hitFlash - dt * 5);
      e.attackCooldown = Math.max(0, e.attackCooldown - dt);
      e.flashStepCooldown = Math.max(0, e.flashStepCooldown - dt);

      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        e.burnTickTimer -= dt;
        if (e.burnTickTimer <= 0) {
          e.burnTickTimer = 0.65;
          this.damageEnemy(e, e.burnDmg, '#f97316', false, 'fruit');
          if (e.dead) continue;
        }
      }

      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        continue;
      }

      const distToPlayer = Math.hypot(this.px - e.x, this.py - e.y);
      const aggroRange = e.type.isBoss ? 260 : 165;
      const playerSafe = this.modalOpen !== null || isPlayerInNpcSafeZone(this.px, this.py, NPCS);
      const canSeePlayer =
        distToPlayer < aggroRange &&
        !playerSafe &&
        !this.isInvisible &&
        this.jumpZ < 85 &&
        !this.inBoat;

      // Finish active attack telegraph / execute boss signature skill
      if (e.windupTimer > 0) {
        e.windupTimer -= dt;
        if (e.windupTimer <= 0) {
          const isl = getIslandById(e.type.islandId);
          const ang = Math.atan2(e.windupTargetY - e.y, e.windupTargetX - e.x);
          const sig = e.type.signatureSkill;
          if (sig === 'chop_split') {
            for (let k = -1; k <= 1; k++) {
              const a = ang + k * 0.28;
              this.projectiles.push({
                fromPlayer: false,
                owner: e,
                x: e.x + Math.cos(a) * 24,
                y: e.y + Math.sin(a) * 24,
                vx: Math.cos(a) * 340,
                vy: Math.sin(a) * 340,
                radius: 12,
                damage: Math.round(e.type.damage * 0.9),
                color: '#ef4444',
                secondaryColor: '#f8fafc',
                life: 0.95,
                maxLife: 0.95,
                explodeRadius: 30,
                stunSec: 0,
                burnSec: 0,
                knockback: 120,
                hitIds: new Set(),
                kind: 'fist',
              });
            }
          } else if (sig === 'shark_dash' || sig === 'warden_slash' || sig === 'flash_combo') {
            const tx = e.x + Math.cos(ang) * Math.min(180, distToPlayer + 36);
            const ty = e.y + Math.sin(ang) * Math.min(180, distToPlayer + 36);
            if (findIslandAtPoint(tx, ty, -22)?.id === isl.id) {
              this.spawnBurst(e.x, e.y, '#e2e8f0', 8, 90, 'circle');
              e.x = tx;
              e.y = ty;
            }
            this.aoes.push({
              x: e.x,
              y: e.y,
              radius: sig === 'flash_combo' ? 92 : 112,
              color: sig === 'shark_dash' ? '#0ea5e9' : sig === 'warden_slash' ? '#334155' : '#f8fafc',
              secondaryColor: '#fde047',
              life: 0.3,
              maxLife: 0.3,
              fromPlayer: false,
              owner: e,
              damage: e.type.damage,
              hitDone: false,
              kind: 'ring',
            });
          } else if (sig === 'triple_slash') {
            for (let k = -1; k <= 1; k++) {
              const a = ang + k * 0.3;
              this.projectiles.push({
                fromPlayer: false,
                owner: e,
                x: e.x + Math.cos(a) * 26,
                y: e.y + Math.sin(a) * 26,
                vx: Math.cos(a) * 430,
                vy: Math.sin(a) * 430,
                radius: 15,
                damage: Math.round(e.type.damage * 0.95),
                color: '#38bdf8',
                secondaryColor: '#ffffff',
                life: 1.0,
                maxLife: 1.0,
                explodeRadius: 34,
                stunSec: 0,
                burnSec: 0,
                knockback: 140,
                hitIds: new Set(),
                kind: 'beam_bolt',
              });
            }
          } else if (sig === 'magma_rain') {
            for (let k = 0; k < 4; k++) {
              const ox = (Math.random() - 0.5) * 140;
              const oy = (Math.random() - 0.5) * 140;
              this.aoes.push({
                x: e.windupTargetX + ox,
                y: e.windupTargetY + oy,
                radius: 78,
                color: '#ea580c',
                secondaryColor: '#fde047',
                life: 0.45,
                maxLife: 0.45,
                fromPlayer: false,
                owner: e,
                damage: Math.round(e.type.damage * 0.85),
                hitDone: false,
                kind: 'lava',
              });
            }
          } else if (sig === 'water_vortex') {
            this.projectiles.push({
              fromPlayer: false,
              owner: e,
              x: e.x + Math.cos(ang) * 24,
              y: e.y + Math.sin(ang) * 24,
              vx: Math.cos(ang) * 410,
              vy: Math.sin(ang) * 410,
              radius: 18,
              damage: e.type.damage,
              color: '#0284c7',
              secondaryColor: '#e0f2fe',
              life: 1.1,
              maxLife: 1.1,
              explodeRadius: 56,
              stunSec: 0,
              burnSec: 0,
              knockback: 150,
              hitIds: new Set(),
              kind: 'beam_bolt',
            });
          } else if (sig === 'bazooka_boom') {
            this.projectiles.push({
              fromPlayer: false,
              owner: e,
              x: e.x + Math.cos(ang) * 24,
              y: e.y + Math.sin(ang) * 24,
              vx: Math.cos(ang) * 380,
              vy: Math.sin(ang) * 380,
              radius: 14,
              damage: e.type.damage,
              color: '#f97316',
              secondaryColor: '#fef08a',
              life: 1.2,
              maxLife: 1.2,
              explodeRadius: 88,
              stunSec: 0,
              burnSec: 0,
              knockback: 160,
              hitIds: new Set(),
              kind: 'orb',
            });
          } else if (sig === 'lightning_cage') {
            for (let k = 0; k < 4; k++) {
              const ca = (Math.PI * 2 * k) / 4 + Math.random() * 0.4;
              this.aoes.push({
                x: e.windupTargetX + Math.cos(ca) * 74,
                y: e.windupTargetY + Math.sin(ca) * 74,
                radius: 68,
                color: '#38bdf8',
                secondaryColor: '#fef08a',
                life: 0.36,
                maxLife: 0.36,
                fromPlayer: false,
                owner: e,
                damage: Math.round(e.type.damage * 0.85),
                hitDone: false,
                kind: 'pillar',
              });
            }
          } else if (sig === 'missile_barrage') {
            for (let k = -1; k <= 1; k++) {
              const a = ang + k * 0.24;
              this.projectiles.push({
                fromPlayer: false,
                owner: e,
                x: e.x + Math.cos(a) * 22,
                y: e.y + Math.sin(a) * 22,
                vx: Math.cos(a) * 440,
                vy: Math.sin(a) * 440,
                radius: 11,
                damage: Math.round(e.type.damage * 0.85),
                color: '#ef4444',
                secondaryColor: '#fde047',
                life: 1.0,
                maxLife: 1.0,
                explodeRadius: 64,
                stunSec: 0,
                burnSec: 0,
                knockback: 120,
                hitIds: new Set(),
                kind: 'orb',
              });
            }
          } else if (sig === 'ice_epoch') {
            this.aoes.push({
              x: e.windupTargetX,
              y: e.windupTargetY,
              radius: 175,
              color: '#38bdf8',
              secondaryColor: '#e0f2fe',
              life: 0.48,
              maxLife: 0.48,
              fromPlayer: false,
              owner: e,
              damage: e.type.damage,
              hitDone: false,
              kind: 'ice',
            });
          } else if (sig === 'quake_light') {
            this.aoes.push({
              x: e.x,
              y: e.y,
              radius: 195,
              color: '#f8fafc',
              secondaryColor: '#fde047',
              life: 0.48,
              maxLife: 0.48,
              fromPlayer: false,
              owner: e,
              damage: e.type.damage,
              hitDone: false,
              kind: 'domain',
            });
            for (let k = -1; k <= 1; k++) {
              const a = ang + k * 0.28;
              this.projectiles.push({
                fromPlayer: false,
                owner: e,
                x: e.x + Math.cos(a) * 28,
                y: e.y + Math.sin(a) * 28,
                vx: Math.cos(a) * 480,
                vy: Math.sin(a) * 480,
                radius: 14,
                damage: Math.round(e.type.damage * 0.8),
                color: '#fef08a',
                secondaryColor: '#ffffff',
                life: 1.0,
                maxLife: 1.0,
                explodeRadius: 42,
                stunSec: 0,
                burnSec: 0,
                knockback: 140,
                hitIds: new Set(),
                kind: 'beam_bolt',
              });
            }
          } else {
            const hitRad = sig === 'ground_smash' || sig === 'ice_smash' || sig === 'heavy_slam'
              ? 135
              : e.type.isBoss ? 120 : e.type.aiPolicy === 'charger' ? 75 : 58;
            this.aoes.push({
              x: e.windupTargetX,
              y: e.windupTargetY,
              radius: hitRad,
              color: sig === 'ice_smash'
                ? '#7dd3fc'
                : sig === 'ground_smash'
                ? '#b45309'
                : sig === 'heavy_slam'
                ? '#64748b'
                : e.type.hasFruit
                ? (getFruitById(e.type.hasFruit)?.color ?? '#ef4444')
                : '#ef4444',
              secondaryColor: '#fde047',
              life: 0.3,
              maxLife: 0.3,
              fromPlayer: false,
              owner: e,
              damage: e.type.damage,
              hitDone: false,
              kind: sig === 'ice_smash' ? 'ice' : e.type.isBoss ? 'pillar' : 'ring',
            });
          }
          e.attackCooldown = e.type.isBoss ? 2.5 : 2.1;
          e.hasToken = false;
        }
        continue;
      }

      if (canSeePlayer) {
        const ang = Math.atan2(this.py - e.y, this.px - e.x);
        e.facing = ang;

        // Flash Step (Soru) blink for elite enemies and bosses with hasFlashStep
        if (e.type.hasFlashStep && e.flashStepCooldown <= 0 && distToPlayer > 140 && distToPlayer < 300) {
          const bx = this.px - Math.cos(ang) * 58;
          const by = this.py - Math.sin(ang) * 58;
          const isl = getIslandById(e.type.islandId);
          if (findIslandAtPoint(bx, by, -22)?.id === isl.id) {
            this.spawnBurst(e.x, e.y, '#f8fafc', 10, 95, 'circle');
            e.x = bx;
            e.y = by;
            this.spawnBurst(e.x, e.y, '#e2e8f0', 10, 95, 'circle');
            e.flashStepCooldown = e.type.isBoss ? 4.5 : 6.0;
          }
        }

        if (!e.hasToken && usedTokens < MAX_ATTACK_TOKENS && distToPlayer < 260 && e.attackCooldown <= 0) {
          e.hasToken = true;
          usedTokens += 1;
        }

        const policy = e.type.aiPolicy;
        const desiredDist = policy === 'ranged_kiter' ? 195 : e.type.isBoss ? 95 : 52;

        if (distToPlayer > desiredDist + 10) {
          const moveSpd = e.type.speed;
          const nx = e.x + Math.cos(ang) * moveSpd * dt;
          const ny = e.y + Math.sin(ang) * moveSpd * dt;
          // Keep enemies on their own island (shape-aware, including Jungle bridge & wide islands)
          const isl = getIslandById(e.type.islandId);
          if (findIslandAtPoint(nx, ny, -22)?.id === isl.id) {
            e.x = nx;
            e.y = ny;
            e.walkPhase += moveSpd * dt * 0.06;
          }
        } else if (policy === 'ranged_kiter' && distToPlayer < 130) {
          const nx = e.x - Math.cos(ang) * e.type.speed * 0.8 * dt;
          const ny = e.y - Math.sin(ang) * e.type.speed * 0.8 * dt;
          const isl = getIslandById(e.type.islandId);
          if (findIslandAtPoint(nx, ny, -22)?.id === isl.id) {
            e.x = nx;
            e.y = ny;
          }
        }

        // Gentle separation so enemies never stack on top of each other
        for (const other of this.enemies) {
          if (other === e || other.dead) continue;
          const sdx = e.x - other.x;
          const sdy = e.y - other.y;
          const sd = Math.hypot(sdx, sdy);
          const minSep = 105;
          if (sd > 0.1 && sd < minSep) {
            const push = (minSep - sd) * 2.2 * dt;
            e.x += (sdx / sd) * push;
            e.y += (sdy / sd) * push;
          }
        }

        if (e.hasToken && e.attackCooldown <= 0) {
          if (policy === 'ranged_kiter') {
            this.projectiles.push({
              fromPlayer: false,
              owner: e,
              x: e.x + Math.cos(ang) * 20,
              y: e.y + Math.sin(ang) * 20,
              vx: Math.cos(ang) * 340,
              vy: Math.sin(ang) * 340,
              radius: 10,
              damage: e.type.damage,
              color: e.type.hasFruit ? (getFruitById(e.type.hasFruit)?.color ?? '#f97316') : '#ef4444',
              secondaryColor: '#fde047',
              life: 1.1,
              maxLife: 1.1,
              explodeRadius: 34,
              stunSec: 0,
              burnSec: 0,
              knockback: 110,
              hitIds: new Set(),
              kind: 'orb',
            });
            e.attackCooldown = 2.0;
            e.hasToken = false;
          } else if (policy === 'boss_aoe' || policy === 'charger') {
            // Telegraph windup (0.45s - 0.65s) before heavy strike / signature skill
            e.windupDuration = e.type.isBoss ? 0.65 : 0.45;
            e.windupTimer = e.windupDuration;
            e.windupTargetX = this.px;
            e.windupTargetY = this.py;
            this.aoes.push({
              x: e.windupTargetX,
              y: e.windupTargetY,
              radius: e.type.signatureSkill === 'quake_light'
                ? 180
                : e.type.signatureSkill === 'ice_epoch'
                ? 165
                : e.type.isBoss ? 120 : 72,
              color: e.type.isRaidBoss ? '#facc15' : '#ef4444',
              secondaryColor: '#fecaca',
              life: e.windupDuration,
              maxLife: e.windupDuration,
              fromPlayer: false,
              owner: e,
              damage: 0,
              hitDone: true,
              kind: 'telegraph',
            });
          } else if (distToPlayer < 68) {
            this.hitPlayer(e.type.damage, e);
            e.attackCooldown = 1.45;
            e.hasToken = false;
          }
        }
      } else {
        // Release attack token and gently return to spawn when player leaves aggro or enters an NPC safe zone
        if (e.hasToken) e.hasToken = false;
        const ds = Math.hypot(e.spawnX - e.x, e.spawnY - e.y);
        if (ds > 20) {
          const ang = Math.atan2(e.spawnY - e.y, e.spawnX - e.x);
          e.x += Math.cos(ang) * 75 * dt;
          e.y += Math.sin(ang) * 75 * dt;
          e.walkPhase += 3.5 * dt;
        }
      }
    }
  }

  private hitPlayer(rawDamage: number, attacker: EnemyEntity | null) {
    if (this.isInvisible || this.adminCheats.infiniteHp) return;

    // Blade fruit sword immunity (bypassed by Haki!)
    if (
      attacker &&
      isBladeImmune({
        playerFruitId: this.save.fruitId,
        enemyHasSword: Boolean(attacker.type.hasSword),
        enemyHasHaki: attacker.hasHaki,
      })
    ) {
      this.spawnFloatingText(this.px, this.py - 34, 'MIỄN KIẾM!', '#bae6fd', 15);
      this.spawnBurst(this.px, this.py, '#e2e8f0', 8, 90, 'spark');
      return;
    }

    // Logia elemental physical immunity (bypassed by Haki & Bosses!)
    if (
      attacker &&
      isLogiaImmune({
        playerFruitId: this.save.fruitId,
        playerLevel: this.save.level,
        enemyLevel: attacker.type.level,
        enemyIsBoss: attacker.type.isBoss,
        enemyHasHaki: attacker.hasHaki,
      })
    ) {
      const f = getFruitById(this.save.fruitId);
      this.spawnFloatingText(this.px, this.py - 34, 'LOGIA!', f?.color ?? '#38bdf8', 15);
      this.spawnBurst(this.px, this.py, f?.color ?? '#cbd5e1', 12, 110, 'circle');
      return;
    }

    // Instinct (Haki Quan Sát) auto-dodge & Instinct Break (if hit while charging skill!)
    if (this.save.hasInstinct && this.save.instinctOn && this.instinctBreakTimer <= 0) {
      if (this.chargingSkill) {
        // Authentic Ken-Tricking risk: taking a hit while holding a skill breaks Instinct!
        this.instinctBreakTimer = 3.5;
        this.save.instinctOn = false;
        this.spawnFloatingText(this.px, this.py - 38, 'VỠ HAKI!', '#f97316', 17);
        this.spawnBurst(this.px, this.py, '#f97316', 16, 170, 'ring');
        this.showToast('Instinct bị phá vỡ khi đang giữ chiêu!');
      } else {
        const cost = getInstinctDodgeCost(Boolean(attacker?.type.isBoss));
        if (this.instinctDodgesLeft >= cost) {
          this.instinctDodgesLeft = Math.max(0, Number((this.instinctDodgesLeft - cost).toFixed(1)));
          this.grantInstinctXp(1);
          this.spawnFloatingText(this.px, this.py - 34, `NÉ ĐÒN! (-${cost})`, '#38bdf8', 15);
          this.spawnBurst(this.px, this.py, '#e0f2fe', 12, 130, 'ring');
          return;
        }
      }
    }

    let dmg = rawDamage;
    if (this.isTransformed) {
      dmg *= this.save.fruitId === 'buddha' ? 0.6 : 0.68;
    }
    if (this.save.auraOn) {
      const auraStage = getAuraStage(this.save.auraXp);
      dmg *= 1 - getAuraDamageReduction(auraStage);
      this.grantAuraXp(1); // +1 Aura XP when hit with Aura active
    }
    dmg = Math.max(1, Math.round(dmg));
    this.hp -= dmg;
    this.hitFlash = 1;
    this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.35);
    this.spawnFloatingText(this.px, this.py - 32, `-${dmg}`, '#ef4444', 16);
    sound.playHit(dmg > this.maxHp * 0.15);

    if (this.hp <= 0) {
      this.handlePlayerDefeat();
    }
  }

  private damageEnemy(
    e: EnemyEntity,
    amount: number,
    color = '#fef08a',
    heavy = false,
    skillSource?: 'fruit' | 'melee' | 'sword' | 'gun',
  ) {
    if (e.dead) return;
    const bonusDmgPct = computeBuildBonuses(this.extendedInv).damagePct;
    const dmg = Math.max(1, Math.round(amount * (1 + bonusDmgPct / 100)));
    e.hp -= dmg;
    e.hitFlash = 1;
    this.spawnFloatingText(e.x + (Math.random() - 0.5) * 20, e.y - 28, `${dmg}`, color, heavy ? 20 : 15);
    this.spawnBurst(e.x, e.y, color, heavy ? 14 : 6, heavy ? 190 : 110, 'spark');
    sound.playHit(heavy);

    if (heavy) {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.032);
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.28);
    }

    // Grant Mastery to used weapon/fruit & Aura XP (ONLY Melee, Sword, Gun, or Dough!)
    if (skillSource === 'fruit' && this.save.fruitId) {
      this.save.mastery[this.save.fruitId] = (this.save.mastery[this.save.fruitId] ?? 1) + (heavy ? 1.8 : 0.7);
      if (doesAuraBuffAttack(4, this.save.fruitId)) this.grantAuraXp(1);
    } else if (skillSource === 'melee') {
      this.save.mastery[this.save.meleeId] = (this.save.mastery[this.save.meleeId] ?? 1) + (heavy ? 1.5 : 0.6);
      this.grantAuraXp(1);
    } else if (skillSource === 'sword' && this.save.swordId) {
      this.save.mastery[this.save.swordId] = (this.save.mastery[this.save.swordId] ?? 1) + (heavy ? 1.5 : 0.6);
      this.grantAuraXp(1);
    } else if (skillSource === 'gun') {
      this.grantAuraXp(1);
    }

    if (e.hp <= 0) {
      e.hp = 0;
      e.dead = true;
      e.koTimer = 0.36;
      e.respawnTimer = e.type.respawnSec;
      this.onEnemyKilled(e);
    }
  }

  private onEnemyKilled(e: EnemyEntity) {
    this.save.totalKills += 1;
    if (e.type.isBoss && !this.save.bossesDefeated.includes(e.type.id)) {
      this.save.bossesDefeated.push(e.type.id);
    }
    this.save.beli += e.type.beliReward;
    this.save.bounty += e.type.bountyReward;

    const lvRes = applyExpAndLevelUp(this.save.level, this.save.exp, this.save.statPoints, e.type.expReward);
    this.save.level = lvRes.level;
    this.save.exp = lvRes.exp;
    this.save.statPoints = lvRes.statPoints;

    if (this.save.fruitId && getFruitById(this.save.fruitId)?.hasFury) {
      this.fury = Math.min(this.maxFury, this.fury + (e.type.isBoss ? 50 : 20));
    }

    // Mastery bonus on kill
    if (this.save.equippedSlot === 4 && this.save.fruitId) {
      this.save.mastery[this.save.fruitId] = (this.save.mastery[this.save.fruitId] ?? 1) + (e.type.isBoss ? 14 : 4);
    } else if (this.save.equippedSlot === 2 && this.save.swordId) {
      this.save.mastery[this.save.swordId] = (this.save.mastery[this.save.swordId] ?? 1) + (e.type.isBoss ? 12 : 3.5);
    } else {
      this.save.mastery[this.save.meleeId] = (this.save.mastery[this.save.meleeId] ?? 1) + (e.type.isBoss ? 12 : 3.5);
    }

    this.spawnFloatingText(e.x, e.y - 44, `+$${formatBeli(e.type.beliReward)}  +${formatBeli(e.type.expReward)} EXP`, '#4ade80', 14);
    this.spawnBurst(e.x, e.y, e.type.isBoss ? '#fbbf24' : '#f8fafc', e.type.isBoss ? 32 : 16, 220, 'circle');

    if (lvRes.leveledUpCount > 0) {
      this.syncPlayerDerivedStats(true);
      sound.playLevelUp();
      this.spawnBurst(this.px, this.py, '#facc15', 28, 220, 'ring');
      this.showToast(`LÊN CẤP ${this.save.level}! Nhận +${lvRes.leveledUpCount * 3} điểm chỉ số [M]!`);
    }

    // Quest progress check
    if (this.save.activeQuest) {
      const qDef = getQuestById(this.save.activeQuest.questId);
      if (qDef) {
        const res = advanceQuestProgress(this.save.activeQuest, e.type.id, qDef.enemyTypeId);
        this.save.activeQuest = res.quest;
        if (res.completed) {
          this.save.beli += qDef.rewardBeli;
          this.save.bounty += qDef.rewardBounty;
          const qLv = applyExpAndLevelUp(this.save.level, this.save.exp, this.save.statPoints, qDef.rewardExp);
          this.save.level = qLv.level;
          this.save.exp = qLv.exp;
          this.save.statPoints = qLv.statPoints;
          if (qLv.leveledUpCount > 0) this.syncPlayerDerivedStats(true);
          sound.playLevelUp();
          this.showToast(`Hoàn thành nhiệm vụ! +${formatBeli(qDef.rewardExp)} EXP, +$${formatBeli(qDef.rewardBeli)} Beli!`);
          this.saveGame(false);
        }
      }
    }
    this.emitHud();
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      if (Math.random() < 0.45) {
        this.spawnBurst(p.x, p.y, p.color, 1, 28, 'circle');
      }

      if (p.fromPlayer) {
        for (const e of this.enemies) {
          if (e.dead || p.hitIds.has(e.uid)) continue;
          const rad = 24 * e.type.scale + p.radius;
          if (Math.hypot(e.x - p.x, e.y - p.y) <= rad) {
            p.hitIds.add(e.uid);
            this.damageEnemy(e, p.damage, p.color, p.kind === 'meteor' || p.kind === 'beam_bolt', p.skillSource);
            if (p.stunSec > 0) e.stunTimer = Math.max(e.stunTimer, p.stunSec);
            if (p.burnSec > 0) {
              e.burnTimer = p.burnSec;
              e.burnDmg = Math.max(4, Math.round(p.damage * 0.16));
            }
            if (p.pullToPlayer) {
              const ang = Math.atan2(this.py - e.y, this.px - e.x);
              e.x += Math.cos(ang) * 95;
              e.y += Math.sin(ang) * 95;
            } else if (p.knockback > 0) {
              const ang = Math.atan2(p.vy, p.vx);
              const isl = getIslandById(e.type.islandId);
              const kx = e.x + Math.cos(ang) * (p.knockback * 0.14);
              const ky = e.y + Math.sin(ang) * (p.knockback * 0.14);
              if (findIslandAtPoint(kx, ky, -20)?.id === isl.id) {
                e.x = kx;
                e.y = ky;
              }
            }
            if (!p.piercing) {
              if (p.explodeRadius > 45) {
                this.aoes.push({
                  x: p.x, y: p.y, radius: p.explodeRadius, color: p.color, secondaryColor: p.secondaryColor,
                  life: 0.35, maxLife: 0.35, fromPlayer: true, damage: Math.round(p.damage * 0.55), hitDone: false,
                  kind: 'ring', stunSec: p.stunSec, burnSec: p.burnSec, skillSource: p.skillSource,
                });
              }
              p.life = 0;
              break;
            }
          }
        }
      } else if (Math.hypot(this.px - p.x, this.py - p.y) <= 26 + p.radius) {
        if (p.explodeRadius > 45) {
          this.aoes.push({
            x: p.x, y: p.y, radius: p.explodeRadius, color: p.color, secondaryColor: p.secondaryColor,
            life: 0.32, maxLife: 0.32, fromPlayer: false, owner: p.owner, damage: p.damage, hitDone: false,
            kind: 'ring',
          });
        } else {
          this.hitPlayer(p.damage, p.owner ?? null);
        }
        p.life = 0;
      }

      if (p.life <= 0) {
        if (p.fromPlayer && p.explodeRadius > 80 && p.hitIds.size === 0) {
          this.aoes.push({
            x: p.x, y: p.y, radius: p.explodeRadius, color: p.color, secondaryColor: p.secondaryColor,
            life: 0.42, maxLife: 0.42, fromPlayer: true, damage: p.damage, hitDone: false,
            kind: 'pillar', stunSec: p.stunSec, burnSec: p.burnSec, skillSource: p.skillSource,
          });
        } else if (!p.fromPlayer && p.explodeRadius > 55) {
          this.aoes.push({
            x: p.x, y: p.y, radius: p.explodeRadius, color: p.color, secondaryColor: p.secondaryColor,
            life: 0.32, maxLife: 0.32, fromPlayer: false, owner: p.owner, damage: Math.round(p.damage * 0.7), hitDone: false,
            kind: 'ring',
          });
        }
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateAoes(dt: number) {
    for (let i = this.aoes.length - 1; i >= 0; i--) {
      const a = this.aoes[i];
      a.life -= dt;
      if (!a.hitDone) {
        a.hitDone = true;
        if (a.fromPlayer) {
          for (const e of this.enemies) {
            if (e.dead) continue;
            if (Math.hypot(e.x - a.x, e.y - a.y) <= a.radius + 18 * e.type.scale) {
              this.damageEnemy(e, a.damage, a.color, a.radius >= 100, a.skillSource);
              if (a.stunSec) e.stunTimer = Math.max(e.stunTimer, a.stunSec);
              if (a.burnSec) {
                e.burnTimer = a.burnSec;
                e.burnDmg = Math.max(4, Math.round(a.damage * 0.16));
              }
              if (a.knockback) {
                const ang = Math.atan2(e.y - a.y, e.x - a.x);
                const isl = getIslandById(e.type.islandId);
                const kx = e.x + Math.cos(ang) * (a.knockback * 0.16);
                const ky = e.y + Math.sin(ang) * (a.knockback * 0.16);
                if (findIslandAtPoint(kx, ky, -20)?.id === isl.id) {
                  e.x = kx;
                  e.y = ky;
                }
              }
            }
          }
        } else if (Math.hypot(this.px - a.x, this.py - a.y) <= a.radius + 16) {
          this.hitPlayer(a.damage, a.owner ?? null);
        }
      }
      if (a.life <= 0) this.aoes.splice(i, 1);
    }
  }

  private updateParticlesAndTexts(dt: number) {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.alpha = p.life / p.maxLife;
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.y += t.vy * dt;
      t.vy *= 0.92;
      t.life -= dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
  }

  private emitHud() {
    const curIsl = findIslandAtPoint(this.px, this.py, 20);
    const nearbyNpc = this.findNearbyNpc();
    const nearbyDrop = this.findNearbyFruitDrop();
    const nearbyChest = this.findNearbyChest();

    let bossAlert: HudSnapshot['bossAlert'] = null;
    for (const e of this.enemies) {
      if (!e.dead && e.type.isBoss && Math.hypot(e.x - this.px, e.y - this.py) < 540) {
        bossAlert = { name: e.type.name, hp: Math.round(e.hp), maxHp: e.maxHp, level: e.type.level };
        break;
      }
    }

    const fruit = getFruitById(this.save.fruitId);
    this.callbacks.onHudUpdate({
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      ghostHp: Math.round(this.ghostHp),
      energy: Math.round(this.energy),
      maxEnergy: this.maxEnergy,
      fury: Math.round(this.fury),
      maxFury: this.maxFury,
      level: this.save.level,
      exp: Math.round(this.save.exp),
      expToNext: getExpToNext(this.save.level),
      beli: Math.round(this.save.beli),
      bounty: Math.round(this.save.bounty),
      statPoints: this.save.statPoints,
      stats: { ...this.save.stats },
      faction: this.save.faction,
      equippedSlot: this.save.equippedSlot,
      meleeId: this.save.meleeId,
      unlockedMelees: [...this.save.unlockedMelees],
      swordId: this.save.swordId,
      unlockedSwords: [...this.save.unlockedSwords],
      gunId: this.save.gunId,
      unlockedGuns: [...this.save.unlockedGuns],
      fruitId: this.save.fruitId,
      storedFruits: [...this.save.storedFruits],
      mastery: { ...this.save.mastery },
      hasAura: this.save.hasAura,
      hasInstinct: this.save.hasInstinct,
      hasAirJump: this.save.hasAirJump,
      auraOn: this.save.auraOn,
      auraStage: getAuraStage(this.save.auraXp),
      auraXp: this.save.auraXp,
      auraSkin: this.save.auraSkin,
      auraDmgReduction: getAuraDamageReduction(getAuraStage(this.save.auraXp)),
      instinctOn: this.save.instinctOn,
      instinctLevel: getInstinctLevel(this.save.instinctXp),
      instinctXp: this.save.instinctXp,
      instinctDodgesLeft: this.instinctDodgesLeft,
      instinctMaxDodges: getInstinctMaxDodges(getInstinctLevel(this.save.instinctXp)),
      instinctBrokenSec: Number(this.instinctBreakTimer.toFixed(1)),
      chargingSkill: this.chargingSkill
        ? {
            key: this.chargingSkill.key,
            ratio: Math.min(1, this.chargingSkill.elapsed / this.chargingSkill.maxCharge),
            label: this.chargingSkill.label,
            color: this.chargingSkill.color,
          }
        : null,
      inBoat: this.inBoat,
      inWater: !isLandPoint(this.px, this.py) && !this.inBoat && !this.isFlying,
      inSafeZone: isPlayerInNpcSafeZone(this.px, this.py, NPCS),
      isFlying: this.isFlying,
      isTransformed: this.isTransformed,
      isInvisible: this.isInvisible,
      airJumpsLeft: this.airJumpsLeft,
      maxAirJumps: this.save.hasAirJump ? 4 : 0,
      playerX: this.px,
      playerY: this.py,
      currentIslandId: curIsl?.id ?? null,
      currentIslandName: curIsl ? `${curIsl.viName} (Lv.${curIsl.levelRange[0]}-${curIsl.levelRange[1]})` : 'Đại Dương First Sea',
      respawnIslandId: this.save.respawnIslandId,
      secretsSolved: this.save.secretsSolved,
      nearbyNpc: nearbyNpc ? { id: nearbyNpc.id, name: nearbyNpc.name, roleLabel: nearbyNpc.roleLabel, kind: nearbyNpc.kind } : null,
      nearbyFruitDrop: nearbyDrop ? { fruitId: nearbyDrop.fruitId, name: getFruitById(nearbyDrop.fruitId)?.name ?? '' } : null,
      nearbyChest: Boolean(nearbyChest),
      activeQuest: this.save.activeQuest ? { ...this.save.activeQuest } : null,
      cooldowns: { ...this.skillCooldowns },
      cooldownMax: { ...this.skillCooldownMax },
      bossAlert,
      toast: this.toast,
      totalKills: this.save.totalKills,
      bossesDefeated: [...this.save.bossesDefeated],
      muted: sound.muted,
      bossPositions: this.enemies
        .filter((e) => e.type.isBoss)
        .map((e) => ({ id: e.uid, name: e.type.name, x: e.x, y: e.y, alive: !e.dead })),
      dropPositions: this.fruitDrops.map((d) => ({ x: d.x, y: d.y, fruitId: d.fruitId })),
      activeFruitStock: this.stock,
      gachaCooldownSec: Math.max(0, Math.ceil((this.gachaCooldownEndMs - Date.now()) / 1000)),
      adminCheats: { ...this.adminCheats },
      dragonVariant: this.extendedInv.dragonVariant,
      dragonFormTier: this.dragonFormTier,
      extendedInv: {
        ...this.extendedInv,
        storedFruitCounts: { ...this.extendedInv.storedFruitCounts },
        unlockedRaces: [...this.extendedInv.unlockedRaces],
        unlockedAccessories: [...this.extendedInv.unlockedAccessories],
        unlockedTrinkets: [...this.extendedInv.unlockedTrinkets],
        unlockedOutfits: [...this.extendedInv.unlockedOutfits],
        gearCounts: { ...this.extendedInv.gearCounts },
        consumableCounts: { ...this.extendedInv.consumableCounts },
        premiumCounts: { ...this.extendedInv.premiumCounts },
        materialCounts: { ...this.extendedInv.materialCounts },
        usableCounts: { ...this.extendedInv.usableCounts },
        fishCounts: { ...this.extendedInv.fishCounts },
      },
    });
    void fruit;
  }

  // --- RENDERING ---

  private render() {
    const ctx = this.ctx;
    const shakeAmt = this.shakeTrauma * this.shakeTrauma * 14;
    const sx = shakeAmt * (Math.random() * 2 - 1);
    const sy = shakeAmt * (Math.random() * 2 - 1);

    // Sunlit azure ocean background
    ctx.fillStyle = '#0e7dc2';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    ctx.save();
    ctx.translate(this.viewW / 2 - this.camX + sx, this.viewH / 2 - this.camY + sy);

    this.drawOceanWaves(ctx);

    // Draw vertical cloud-stream connectors linking the 3 stacked Skylands tiers
    this.drawSkyTierStreams(ctx);

    // Render islands visible in viewport (accounting for wide islands & bridged sub-islands)
    for (const isl of ISLANDS) {
      const { rx, ry } = getIslandDimensions(isl);
      const extraX = isl.subIsland ? isl.subIsland.dx + isl.subIsland.r : 0;
      if (
        Math.abs(isl.x + extraX * 0.4 - this.camX) > this.viewW * 0.72 + rx + extraX * 0.6 + 140 ||
        Math.abs(isl.y - this.camY) > this.viewH * 0.72 + ry + 140
      ) {
        continue;
      }
      this.drawIsland(ctx, isl);
    }

    // Treasure chests
    for (const c of this.chests) {
      if (c.respawnTimer > 0) continue;
      if (Math.abs(c.x - this.camX) > this.viewW * 0.65 || Math.abs(c.y - this.camY) > this.viewH * 0.65) continue;
      this.drawChest(ctx, c.x, c.y);
    }

    // Wild ground Devil Fruits
    for (const drop of this.fruitDrops) {
      this.drawGroundFruit(ctx, drop);
    }

    // Ground AoEs / telegraphs
    for (const a of this.aoes) {
      this.drawAoe(ctx, a);
    }

    // NPCs
    for (const npc of NPCS) {
      if (Math.abs(npc.x - this.camX) > this.viewW * 0.65 || Math.abs(npc.y - this.camY) > this.viewH * 0.65) continue;
      this.drawNpc(ctx, npc);
    }

    // Enemies (+ Instinct Sense vision ring & silhouette when Observation Haki is ON)
    const senseActive = this.save.hasInstinct && this.save.instinctOn && this.instinctBreakTimer <= 0;
    const senseRadius = senseActive ? getInstinctVisionRadius(this.save.instinctXp) : 0;
    for (const e of this.enemies) {
      if (e.dead && e.koTimer <= 0) continue;
      if (Math.abs(e.x - this.camX) > this.viewW * 0.68 || Math.abs(e.y - this.camY) > this.viewH * 0.68) continue;
      if (senseActive && !e.dead && Math.hypot(e.x - this.px, e.y - this.py) <= senseRadius) {
        ctx.save();
        ctx.strokeStyle = e.type.isBoss ? 'rgba(250, 204, 21, 0.95)' : 'rgba(125, 211, 252, 0.92)';
        ctx.lineWidth = e.type.isBoss ? 3.5 : 2.6;
        ctx.setLineDash([7, 4]);
        ctx.lineDashOffset = -this.worldTime * 18;
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + 12 * e.type.scale, 30 * e.type.scale, 14 * e.type.scale, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      this.drawEnemy(ctx, e);
    }

    // Boat + Player
    if (this.inBoat) {
      this.drawBoat(ctx, this.boatX, this.boatY, this.boatAngle);
    }
    this.drawPlayer(ctx);

    // Projectiles
    for (const p of this.projectiles) {
      this.drawProjectile(ctx, p);
    }

    // Particles
    for (const p of this.particles) {
      if (!p.active) continue;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.8 - p.alpha), 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'square' || p.kind === 'spark') {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      } else if (p.kind === 'bubble') {
        ctx.strokeStyle = '#e0f2fe';
        ctx.fillStyle = 'rgba(224,242,254,0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating damage & reward texts
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.font = `800 ${t.size}px "Bricolage Grotesque", "Be Vietnam Pro", sans-serif`;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }

    ctx.restore();

    // Red peripheral vignette when drowning with Devil Fruit or critical HP
    if (this.screenState === 'playing' && (this.isPlayerDrowning() || this.hp < this.maxHp * 0.25)) {
      const grad = ctx.createRadialGradient(
        this.viewW / 2, this.viewH / 2, this.viewH * 0.28,
        this.viewW / 2, this.viewH / 2, this.viewW * 0.65,
      );
      const pulse = 0.24 + Math.sin(this.worldTime * 8) * 0.1;
      grad.addColorStop(0, 'rgba(220,38,38,0)');
      grad.addColorStop(1, `rgba(220,38,38,${pulse})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }
  }

  private drawOceanWaves(ctx: CanvasRenderingContext2D) {
    const step = 130;
    const startX = Math.floor((this.camX - this.viewW * 0.6) / step) * step;
    const endX = this.camX + this.viewW * 0.6 + step;
    const startY = Math.floor((this.camY - this.viewH * 0.6) / step) * step;
    const endY = this.camY + this.viewH * 0.6 + step;

    ctx.strokeStyle = 'rgba(224, 242, 254, 0.28)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let y = startY; y <= endY; y += step) {
      for (let x = startX; x <= endX; x += step) {
        const waveOff = Math.sin(this.worldTime * 1.4 + x * 0.01 + y * 0.01) * 14;
        const ox = x + waveOff + ((y / step) % 2 === 0 ? 0 : 45);
        ctx.beginPath();
        ctx.moveTo(ox - 24, y);
        ctx.quadraticCurveTo(ox, y - 9, ox + 24, y);
        ctx.stroke();
      }
    }
  }

  private drawSkyTierStreams(ctx: CanvasRenderingContext2D) {
    const low = getIslandById('lower_sky');
    const mid = getIslandById('mid_sky');
    const top = getIslandById('upper_sky');
    if (!low || !mid || !top) return;

    const pairs: [IslandDef, IslandDef][] = [
      [low, mid],
      [mid, top],
    ];
    for (const [a, b] of pairs) {
      const drift = Math.sin(this.worldTime * 1.8) * 10;
      ctx.save();
      // Soft glowing sky column / cloud bridge linking vertical tiers
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.fillRect(a.x - 56, b.y + 80, 112, a.y - b.y - 160);
      ctx.fillStyle = 'rgba(254, 249, 195, 0.75)';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      const steps = 4;
      for (let i = 1; i <= steps; i++) {
        const t = i / (steps + 1);
        const cy = a.y + (b.y - a.y) * t;
        const cx = a.x + (i % 2 === 0 ? drift : -drift);
        ctx.beginPath();
        ctx.ellipse(cx, cy, 38, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawRoundedRectPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  private drawIsland(ctx: CanvasRenderingContext2D, isl: IslandDef) {
    const { rx, ry } = getIslandDimensions(isl);
    const foamPulse = Math.sin(this.worldTime * 2 + isl.x * 0.01) * 5;

    ctx.save();

    // --- 1. Base Water Foam / Cloud Halo / Silhouette Shape ---
    if (isl.shape === 'square_outpost' || isl.shape === 'rect_fortress') {
      const cr = isl.shape === 'square_outpost' ? 22 : 16;
      ctx.fillStyle = 'rgba(125, 211, 252, 0.42)';
      this.drawRoundedRectPath(ctx, isl.x - rx - 30 - foamPulse, isl.y - ry - 30 - foamPulse, (rx + 30 + foamPulse) * 2, (ry + 30 + foamPulse) * 2, cr + 20);
      ctx.fill();

      ctx.fillStyle = isl.beachColor;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
      ctx.lineWidth = 4;
      this.drawRoundedRectPath(ctx, isl.x - rx - 10, isl.y - ry - 10, (rx + 10) * 2, (ry + 10) * 2, cr + 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isl.groundColor;
      this.drawRoundedRectPath(ctx, isl.x - rx + 12, isl.y - ry + 12, (rx - 12) * 2, (ry - 12) * 2, cr);
      ctx.fill();

      ctx.strokeStyle = isl.edgeColor;
      ctx.lineWidth = isl.shape === 'rect_fortress' ? 14 : 10;
      this.drawRoundedRectPath(ctx, isl.x - rx + 18, isl.y - ry + 18, (rx - 18) * 2, (ry - 18) * 2, cr);
      ctx.stroke();

      // Inner courtyard lines for Prison / Marine Starter
      if (isl.shape === 'rect_fortress') {
        ctx.strokeStyle = '#57534e';
        ctx.lineWidth = 8;
        ctx.strokeRect(isl.x - rx + 46, isl.y - ry + 42, (rx - 46) * 2, (ry - 42) * 2);
        // Gate opening facing east dock
        ctx.fillStyle = isl.groundColor;
        ctx.fillRect(isl.x + rx - 54, isl.y - 46, 22, 92);
      } else {
        // Marine outpost tiled plaza cross-lines
        ctx.fillStyle = 'rgba(37, 99, 235, 0.14)';
        ctx.fillRect(isl.x - rx + 50, isl.y - 48, (rx - 50) * 2, 96);
        ctx.fillRect(isl.x - 42, isl.y - ry + 26, 84, (ry - 26) * 2);
      }
    } else if (isl.shape === 'irregular_circle') {
      // Slightly organic wobbly Pirate Starter silhouette
      const drawWobble = (pad: number) => {
        ctx.beginPath();
        const pts = 24;
        for (let i = 0; i <= pts; i++) {
          const a = (Math.PI * 2 * i) / pts;
          const wob = 1 + Math.sin(a * 3 + 0.4) * 0.06 + Math.cos(a * 5 - 0.8) * 0.035;
          const px = isl.x + Math.cos(a) * (rx + pad) * wob;
          const py = isl.y + Math.sin(a) * (ry + pad) * wob;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      };
      ctx.fillStyle = 'rgba(125, 211, 252, 0.42)';
      drawWobble(30 + foamPulse);
      ctx.fill();
      ctx.fillStyle = isl.beachColor;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.lineWidth = 4;
      drawWobble(10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isl.groundColor;
      drawWobble(-12);
      ctx.fill();
      ctx.strokeStyle = isl.edgeColor;
      ctx.lineWidth = 9;
      drawWobble(-18);
      ctx.stroke();
    } else if (isl.shape === 'semicircle') {
      // Pirate Village flat semicircle with straight eastern bayfront edge
      const drawSemi = (pad: number) => {
        const flatX = isl.x + rx * 0.62 + pad;
        ctx.beginPath();
        ctx.moveTo(flatX, isl.y - (ry + pad) * 0.78);
        ctx.ellipse(isl.x, isl.y, rx + pad, ry + pad, 0, -Math.PI * 0.34, Math.PI * 0.34, true);
        ctx.closePath();
      };
      ctx.fillStyle = 'rgba(125, 211, 252, 0.42)';
      drawSemi(30 + foamPulse);
      ctx.fill();
      ctx.fillStyle = isl.beachColor;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.3)';
      ctx.lineWidth = 4;
      drawSemi(10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isl.groundColor;
      drawSemi(-12);
      ctx.fill();
      ctx.strokeStyle = isl.edgeColor;
      ctx.lineWidth = 9;
      drawSemi(-17);
      ctx.stroke();
      // Stone quay promenade along flat east bay
      ctx.fillStyle = '#d6d3d1';
      ctx.strokeStyle = '#57534e';
      ctx.lineWidth = 2.5;
      ctx.fillRect(isl.x + rx * 0.62 - 42, isl.y - ry * 0.66, 30, ry * 1.32);
      ctx.strokeRect(isl.x + rx * 0.62 - 42, isl.y - ry * 0.66, 30, ry * 1.32);
      // Village cobble main street
      ctx.fillStyle = 'rgba(214, 211, 209, 0.58)';
      ctx.fillRect(isl.x - rx * 0.65, isl.y - 26, rx * 1.15, 52);
    } else if (isl.shape === 'cloud_tier') {
      // Billowing cloud-puff rim for 3-tier Skylands
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.beginPath();
      ctx.ellipse(isl.x, isl.y, rx + 36 + foamPulse, ry + 32 + foamPulse, 0, 0, Math.PI * 2);
      ctx.fill();

      // Fluffy cloud scallops around perimeter
      ctx.fillStyle = isl.beachColor;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3;
      const puffs = 14;
      for (let i = 0; i < puffs; i++) {
        const a = (Math.PI * 2 * i) / puffs;
        const cx = isl.x + Math.cos(a) * (rx - 8);
        const cy = isl.y + Math.sin(a) * (ry - 8);
        ctx.beginPath();
        ctx.arc(cx, cy, 48, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = isl.groundColor;
      ctx.beginPath();
      ctx.ellipse(isl.x, isl.y, rx - 8, ry - 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isl.edgeColor;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.ellipse(isl.x, isl.y, rx - 18, ry - 18, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Golden stone steps pointing toward next tier
      if (isl.tier === 3) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
        ctx.beginPath();
        ctx.ellipse(isl.x, isl.y - 30, rx * 0.56, ry * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Standard elliptical base (with custom overlays per shape!)
      ctx.fillStyle = isl.isSky ? 'rgba(255,255,255,0.45)' : 'rgba(125, 211, 252, 0.42)';
      ctx.beginPath();
      ctx.ellipse(isl.x, isl.y, rx + 34 + foamPulse, ry + 34 + foamPulse, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isl.beachColor;
      ctx.strokeStyle = isl.isSky ? '#e2e8f0' : 'rgba(15, 23, 42, 0.28)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(isl.x, isl.y, rx + 12, ry + 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isl.groundColor;
      ctx.beginPath();
      ctx.ellipse(isl.x, isl.y, rx - 14, ry - 14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isl.edgeColor;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(isl.x, isl.y, rx - 20, ry - 20, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // --- 2. Special Terrain / Architectural Overlays ---
    if (isl.shape === 'walled_circle') {
      // Middle Town surrounding stone walls with south gate opening
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(isl.x, isl.y, rx - 46, -Math.PI * 0.42, Math.PI * 0.42, false);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(isl.x, isl.y, rx - 46, Math.PI * 0.58, Math.PI * 1.58, false);
      ctx.stroke();
      ctx.fillStyle = 'rgba(241, 245, 249, 0.42)';
      ctx.fillRect(isl.x - 32, isl.y - ry + 60, 64, (ry - 60) * 2);
      ctx.fillRect(isl.x - rx + 60, isl.y - 32, (rx - 60) * 2, 64);
    }

    if (isl.shape === 'colosseum_ring') {
      // Massive Roman amphitheater tiers occupying nearly the whole island
      ctx.fillStyle = '#c8b28e';
      ctx.strokeStyle = '#785f3b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(isl.x, isl.y, rx - 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#d9c5a2';
      ctx.beginPath();
      ctx.arc(isl.x, isl.y, rx - 78, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Radial seat aisle dividers
      ctx.strokeStyle = 'rgba(120, 95, 59, 0.42)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 12; i++) {
        const a = (Math.PI * 2 * i) / 12;
        ctx.beginPath();
        ctx.moveTo(isl.x + Math.cos(a) * (rx - 130), isl.y + Math.sin(a) * (ry - 130));
        ctx.lineTo(isl.x + Math.cos(a) * (rx - 30), isl.y + Math.sin(a) * (ry - 30));
        ctx.stroke();
      }
      // Central sandy fighting arena floor
      ctx.fillStyle = '#f3e1bd';
      ctx.strokeStyle = '#9a7b4f';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(isl.x, isl.y, rx - 130, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (isl.shape === 'jungle_bridge' && isl.subIsland) {
      const sx = isl.x + isl.subIsland.dx;
      const sy = isl.y + isl.subIsland.dy;
      const sr = isl.subIsland.r;

      // Sub-island sea foam + beach + lush ground
      ctx.fillStyle = 'rgba(125, 211, 252, 0.42)';
      ctx.beginPath();
      ctx.arc(sx, sy, sr + 28 + foamPulse, 0, Math.PI * 2);
      ctx.fill();

      // Walkable Wooden Bridge connecting main island and east sub-island
      const bLeft = isl.x + rx - 46;
      const bRight = sx - sr + 46;
      const bw = bRight - bLeft;
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 3;
      ctx.fillRect(bLeft, sy - 34, bw, 68);
      ctx.strokeRect(bLeft, sy - 34, bw, 68);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 4;
      for (let px = bLeft + 14; px < bRight - 8; px += 20) {
        ctx.beginPath();
        ctx.moveTo(px, sy - 31);
        ctx.lineTo(px, sy + 31);
        ctx.stroke();
      }
      // Rope handrails
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(bLeft, sy - 30);
      ctx.lineTo(bRight, sy - 30);
      ctx.moveTo(bLeft, sy + 30);
      ctx.lineTo(bRight, sy + 30);
      ctx.stroke();

      // Sub-island land
      ctx.fillStyle = isl.beachColor;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx, sy, sr + 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isl.groundColor;
      ctx.beginPath();
      ctx.arc(sx, sy, sr - 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isl.edgeColor;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(sx, sy, sr - 18, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (isl.shape === 'stepped_mountain') {
      // Frozen Village stepped snow terraces ascending toward northern peak
      const steps = [
        { ox: 0, oy: -25, s: 0.72, fill: '#f0f9ff', stroke: '#38bdf8' },
        { ox: 0, oy: -55, s: 0.48, fill: '#f8fafc', stroke: '#0ea5e9' },
        { ox: 0, oy: -82, s: 0.26, fill: '#ffffff', stroke: '#0284c7' },
      ];
      for (const st of steps) {
        ctx.fillStyle = st.fill;
        ctx.strokeStyle = st.stroke;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(isl.x + st.ox, isl.y + st.oy, rx * st.s, ry * st.s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    if (isl.shape === 'volcano') {
      // Glowing lava moat pools around foot of Magma Village volcano
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(isl.x, isl.y, rx - 58, 0.25, Math.PI * 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(isl.x, isl.y, rx - 58, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      // Elevated volcanic cone
      ctx.fillStyle = '#57534e';
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(isl.x, isl.y - 10, rx * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Glowing caldera peak
      const pulse = Math.sin(this.worldTime * 3) * 6;
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.arc(isl.x, isl.y - 10, rx * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(isl.x, isl.y - 10, rx * 0.16 + pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isl.shape === 'marine_citadel') {
      // Multi-tiered fortified stone courtyards
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 10;
      ctx.fillRect(isl.x - rx * 0.72, isl.y - ry * 0.68, rx * 1.44, ry * 1.36);
      ctx.strokeRect(isl.x - rx * 0.72, isl.y - ry * 0.68, rx * 1.44, ry * 1.36);
      // Inner elevated garrison tier
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#1e40af';
      ctx.lineWidth = 8;
      ctx.fillRect(isl.x - rx * 0.44, isl.y - ry * 0.48, rx * 0.88, ry * 0.82);
      ctx.strokeRect(isl.x - rx * 0.44, isl.y - ry * 0.48, rx * 0.88, ry * 0.82);
      // Central Marine parade walkway
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(isl.x - 28, isl.y + ry * 0.34, 56, ry * 0.64);
    }

    if (isl.shape === 'underwater_dome') {
      // Giant glowing glass bubble dome covering the whole wide seabed city
      const g = ctx.createRadialGradient(
        isl.x - rx * 0.25, isl.y - ry * 0.28, 40,
        isl.x, isl.y, rx * 0.96,
      );
      g.addColorStop(0, 'rgba(224, 242, 254, 0.26)');
      g.addColorStop(0.7, 'rgba(56, 189, 248, 0.08)');
      g.addColorStop(1, 'rgba(186, 230, 253, 0.46)');
      ctx.fillStyle = g;
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.ellipse(isl.x, isl.y, rx + 8, ry + 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Coral residential district ground highlight
      ctx.fillStyle = 'rgba(103, 232, 249, 0.16)';
      ctx.beginPath();
      ctx.ellipse(isl.x + 190, isl.y + 40, 210, 145, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isl.shape === 'canal_city') {
      // Wide industrial city water canals + stone footbridges
      ctx.fillStyle = '#0ea5e9';
      ctx.strokeStyle = '#0369a1';
      ctx.lineWidth = 3;
      // Horizontal canal arms
      ctx.fillRect(isl.x - rx + 75, isl.y - 26, (rx - 75) * 2, 52);
      ctx.strokeRect(isl.x - rx + 75, isl.y - 26, (rx - 75) * 2, 52);
      // Vertical canal
      ctx.fillRect(isl.x - 28, isl.y - ry + 65, 56, (ry - 65) * 2);
      ctx.strokeRect(isl.x - 28, isl.y - ry + 65, 56, (ry - 65) * 2);
      // Stone bridges crossing the canals
      const bridges = [
        { x: isl.x - 230, y: isl.y - 34, w: 68, h: 68 },
        { x: isl.x + 162, y: isl.y - 34, w: 68, h: 68 },
        { x: isl.x - 36, y: isl.y - 190, w: 72, h: 52 },
        { x: isl.x - 36, y: isl.y + 138, w: 72, h: 52 },
      ];
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      for (const b of bridges) {
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeRect(b.x, b.y, b.w, b.h);
      }
      // Stone plaza around central Royal Fountain
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(isl.x, isl.y, 128, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Wooden dock
    if (isl.dockSide) {
      const dockEdgeX = isl.shape === 'semicircle' ? rx * 0.62 : rx;
      ctx.fillStyle = '#92400e';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 3;
      if (isl.dockSide === 'north') {
        ctx.fillRect(isl.x - 32, isl.y - ry - 52, 64, 72);
        ctx.strokeRect(isl.x - 32, isl.y - ry - 52, 64, 72);
      } else if (isl.dockSide === 'south') {
        ctx.fillRect(isl.x - 32, isl.y + ry - 20, 64, 72);
        ctx.strokeRect(isl.x - 32, isl.y + ry - 20, 64, 72);
      } else if (isl.dockSide === 'east') {
        ctx.fillRect(isl.x + dockEdgeX - 20, isl.y - 32, 72, 64);
        ctx.strokeRect(isl.x + dockEdgeX - 20, isl.y - 32, 72, 64);
      } else {
        ctx.fillRect(isl.x - rx - 52, isl.y - 32, 72, 64);
        ctx.strokeRect(isl.x - rx - 52, isl.y - 32, 72, 64);
      }
    }

    // Subtle cobblestone plaza path for Pirate Starter & Middle Town
    if (isl.id === 'starter' || isl.id === 'middle_town') {
      ctx.fillStyle = 'rgba(241, 245, 249, 0.36)';
      ctx.beginPath();
      ctx.ellipse(isl.x, isl.id === 'starter' ? isl.y - 105 : isl.y, isl.id === 'starter' ? 128 : 145, 68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(isl.x - 24, isl.id === 'starter' ? isl.y - ry - 12 : isl.y + 40, 48, isl.id === 'starter' ? ry - 120 : ry - 40);
    }

    // Grass tufts / ground pebbles for liveliness
    if (isl.biome === 'starter' || isl.biome === 'jungle' || isl.biome === 'pirate_village' || isl.biome === 'middle_town' || isl.biome === 'fountain') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI * 2 * i) / 10 + 0.3;
        const f = i % 2 === 0 ? 0.62 : 0.78;
        ctx.beginPath();
        ctx.arc(isl.x + Math.cos(a) * rx * f, isl.y + Math.sin(a) * ry * f, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Island props & landmarks
    for (const prop of isl.props) {
      if (prop.kind === 'chest') continue;
      this.drawProp(ctx, isl.x + prop.x, isl.y + prop.y, prop);
    }

    // Painted island name when player is NOT right on that island
    const playerOnThis = findIslandAtPoint(this.px, this.py, 70)?.id === isl.id;
    if (!playerOnThis) {
      ctx.save();
      ctx.font = '800 18px "Bricolage Grotesque", "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
      const label = `${isl.viName} · Lv.${isl.levelRange[0]}-${isl.levelRange[1]}`;
      ctx.strokeText(label, isl.x, isl.y + ry + 34);
      ctx.fillStyle = isl.isSky ? '#fef08a' : isl.isUnderwater ? '#67e8f9' : '#ffffff';
      ctx.fillText(label, isl.x, isl.y + ry + 34);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawProp(ctx: CanvasRenderingContext2D, x: number, y: number, prop: IslandProp) {
    const s = prop.scale ?? 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    if (prop.kind === 'palm') {
      ctx.fillStyle = 'rgba(15,23,42,0.18)';
      ctx.beginPath();
      ctx.ellipse(6, 12, 26, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-6, -28, 12, 34);
      ctx.fillStyle = '#16a34a';
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.translate(0, -28);
        ctx.rotate((Math.PI * 2 * i) / 5 + Math.sin(this.worldTime * 1.5 + x) * 0.05);
        ctx.beginPath();
        ctx.ellipse(18, 0, 22, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (prop.kind === 'pine') {
      ctx.fillStyle = '#0f766e';
      ctx.strokeStyle = '#134e4a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.lineTo(-26, 4);
      ctx.lineTo(26, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.lineTo(-14, -22);
      ctx.lineTo(14, -22);
      ctx.closePath();
      ctx.fill();
    } else if (prop.kind === 'house') {
      ctx.fillStyle = 'rgba(15,23,42,0.2)';
      ctx.fillRect(-34, -20, 76, 62);
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 3;
      ctx.fillRect(-34, -24, 68, 52);
      ctx.strokeRect(-34, -24, 68, 52);
      ctx.fillStyle = prop.color ?? '#b45309';
      ctx.beginPath();
      ctx.moveTo(-42, -22);
      ctx.lineTo(0, -52);
      ctx.lineTo(42, -22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-10, 4, 20, 24);
    } else if (prop.kind === 'windmill') {
      // Pirate Village giant rotating windmill
      ctx.fillStyle = 'rgba(15,23,42,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 26, 36, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5f5f4';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-26, 26);
      ctx.lineTo(-18, -56);
      ctx.lineTo(18, -56);
      ctx.lineTo(26, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(-22, -56);
      ctx.lineTo(0, -82);
      ctx.lineTo(22, -56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-8, 2, 16, 24);
      // Turning sails
      ctx.save();
      ctx.translate(0, -44);
      ctx.rotate(this.worldTime * 0.9);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#fef3c7';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.5;
        ctx.fillRect(-6, -54, 12, 46);
        ctx.strokeRect(-6, -54, 12, 46);
      }
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (prop.kind === 'pyramid') {
      // Giant stepped desert pyramid
      ctx.fillStyle = 'rgba(15,23,42,0.2)';
      ctx.beginPath();
      ctx.ellipse(8, 36, 98, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, -88);
      ctx.lineTo(-92, 36);
      ctx.lineTo(92, 36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Sunlit right face
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(0, -88);
      ctx.lineTo(0, 36);
      ctx.lineTo(92, 36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Pyramid entrance
      ctx.fillStyle = '#451a03';
      ctx.fillRect(-14, 10, 28, 26);
    } else if (prop.kind === 'dune') {
      ctx.fillStyle = '#eab308';
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-64, 16);
      ctx.quadraticCurveTo(0, -32, 64, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (prop.kind === 'hq_tower') {
      // Grand Marine Fortress HQ Tower
      ctx.fillStyle = 'rgba(15,23,42,0.24)';
      ctx.fillRect(-52, -16, 114, 62);
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3.5;
      ctx.fillRect(-52, -46, 104, 86);
      ctx.strokeRect(-52, -46, 104, 86);
      ctx.fillStyle = prop.color ?? '#1d4ed8';
      ctx.fillRect(-38, -92, 76, 48);
      ctx.strokeRect(-38, -92, 76, 48);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-20, -118, 40, 28);
      ctx.strokeRect(-20, -118, 40, 28);
      // Flagpole
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -118);
      ctx.lineTo(0, -148);
      ctx.stroke();
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(0, -148, 28, 16);
      // Door
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(-16, 6, 32, 34);
    } else if (prop.kind === 'factory') {
      // Industrial Fountain City factory with smokestack
      ctx.fillStyle = '#991b1b';
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 3;
      ctx.fillRect(-46, -24, 92, 54);
      ctx.strokeRect(-46, -24, 92, 54);
      ctx.fillStyle = '#475569';
      ctx.fillRect(22, -74, 18, 52);
      ctx.strokeRect(22, -74, 18, 52);
      // Windows
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-34, -8, 18, 16);
      ctx.fillRect(-8, -8, 18, 16);
      // Animated smoke puff
      const drift = (this.worldTime * 18) % 24;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.beginPath();
      ctx.arc(31 + drift * 0.4, -84 - drift, 10 + drift * 0.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'palace') {
      // Underwater City Fishman Palace
      ctx.fillStyle = '#0891b2';
      ctx.strokeStyle = '#164e63';
      ctx.lineWidth = 3.5;
      ctx.fillRect(-68, -28, 136, 70);
      ctx.strokeRect(-68, -28, 136, 70);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(0, -28, 42, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(-50, -28, 22, Math.PI, 0);
      ctx.arc(50, -28, 22, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(-18, 8, 36, 34);
    } else if (prop.kind === 'whirlpool') {
      // Animated whirlpool portal to Underwater City
      ctx.save();
      ctx.rotate(this.worldTime * 2.4);
      for (let r = 46; r >= 12; r -= 10) {
        ctx.strokeStyle = r > 30 ? '#0284c7' : r > 18 ? '#38bdf8' : '#e0f2fe';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 1.45);
        ctx.stroke();
      }
      ctx.restore();
    } else if (prop.kind === 'cave') {
      // Hidden Ice Cave at the foot of Frozen Village mountain
      ctx.fillStyle = '#93c5fd';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 8, 48, Math.PI, 0);
      ctx.lineTo(48, 26);
      ctx.lineTo(-48, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 14, 24, Math.PI, 0);
      ctx.lineTo(24, 26);
      ctx.lineTo(-24, 26);
      ctx.closePath();
      ctx.fill();
    } else if (prop.kind === 'temple') {
      ctx.fillStyle = prop.color ?? '#d97706';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 3;
      ctx.fillRect(-48, -26, 96, 52);
      ctx.strokeRect(-48, -26, 96, 52);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(-58, -24);
      ctx.lineTo(0, -64);
      ctx.lineTo(58, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(-16, -2, 32, 28);
    } else if (prop.kind === 'fountain') {
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = prop.color ?? '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(0, 0, 12 + Math.sin(this.worldTime * 4) * 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'cactus') {
      ctx.fillStyle = '#15803d';
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 2.5;
      ctx.fillRect(-7, -34, 14, 40);
      ctx.strokeRect(-7, -34, 14, 40);
      ctx.fillRect(-20, -24, 14, 8);
      ctx.fillRect(6, -18, 14, 8);
    } else if (prop.kind === 'crater') {
      ctx.fillStyle = '#292524';
      ctx.beginPath();
      ctx.ellipse(0, 0, 46, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.ellipse(0, 0, 30, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14 + Math.sin(this.worldTime * 3) * 3, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'pillar' || prop.kind === 'tower') {
      ctx.fillStyle = prop.color ?? '#cbd5e1';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      const w = prop.kind === 'tower' ? 56 : 26;
      const h = prop.kind === 'tower' ? 74 : 52;
      ctx.fillRect(-w / 2, -h + 12, w, h);
      ctx.strokeRect(-w / 2, -h + 12, w, h);
    } else if (prop.kind === 'arch') {
      ctx.fillStyle = '#d6c3a3';
      ctx.strokeStyle = '#57534e';
      ctx.lineWidth = 3;
      ctx.fillRect(-46, -48, 20, 62);
      ctx.strokeRect(-46, -48, 20, 62);
      ctx.fillRect(26, -48, 20, 62);
      ctx.strokeRect(26, -48, 20, 62);
      ctx.fillRect(-52, -56, 104, 18);
      ctx.strokeRect(-52, -56, 104, 18);
    } else if (prop.kind === 'jail') {
      ctx.fillStyle = '#78716c';
      ctx.fillRect(-38, -32, 76, 56);
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 4;
      for (let i = -28; i <= 28; i += 14) {
        ctx.beginPath();
        ctx.moveTo(i, -32);
        ctx.lineTo(i, 24);
        ctx.stroke();
      }
    } else if (prop.kind === 'cloud') {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.arc(-18, 0, 22, 0, Math.PI * 2);
      ctx.arc(0, -10, 26, 0, Math.PI * 2);
      ctx.arc(22, 0, 20, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'bubble') {
      ctx.fillStyle = 'rgba(186,230,253,0.45)';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -10, 22 + Math.sin(this.worldTime * 2 + x) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (prop.kind === 'crate') {
      ctx.fillStyle = 'rgba(15,23,42,0.22)';
      ctx.fillRect(-14, -8, 32, 26);
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2.5;
      ctx.fillRect(-16, -12, 32, 24);
      ctx.strokeRect(-16, -12, 32, 24);
      ctx.beginPath();
      ctx.moveTo(-16, -12);
      ctx.lineTo(16, 12);
      ctx.moveTo(16, -12);
      ctx.lineTo(-16, 12);
      ctx.stroke();
    } else {
      ctx.fillStyle = prop.color ?? '#94a3b8';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.5;
      ctx.fillRect(-16, -12, 32, 24);
      ctx.strokeRect(-16, -12, 32, 24);
    }
    ctx.restore();
  }

  private drawChest(ctx: CanvasRenderingContext2D, x: number, y: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-16, -10, 32, 22);
    ctx.strokeRect(-16, -10, 32, 22);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-16, -2, 32, 5);
    ctx.fillRect(-4, -5, 8, 10);
    ctx.restore();
  }

  private drawGroundFruit(ctx: CanvasRenderingContext2D, drop: GroundFruitDrop) {
    const f = getFruitById(drop.fruitId);
    if (!f) return;
    const bob = Math.sin(this.worldTime * 3.5 + drop.bobPhase) * 5;
    ctx.save();
    ctx.translate(drop.x, drop.y + bob);
    // Gentle ground aura ring
    ctx.strokeStyle = f.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 22 + Math.sin(this.worldTime * 5) * 4, 0, Math.PI * 2);
    ctx.stroke();

    // Blocky Blox Fruit cube
    ctx.fillStyle = f.color;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-13, -13, 26, 26, 5);
    ctx.fill();
    ctx.stroke();
    // Stem
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.quadraticCurveTo(6, -22, -2, -24);
    ctx.stroke();
    // Cute eyes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-7, -3, 5, 5);
    ctx.fillRect(2, -3, 5, 5);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-5, -1, 2.5, 3);
    ctx.fillRect(4, -1, 2.5, 3);
    ctx.restore();
  }

  private drawBoat(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);

    // Shadow / wake
    ctx.fillStyle = 'rgba(224,242,254,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 30, 52, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wooden hull
    ctx.fillStyle = this.save.faction === 'marine' ? '#f8fafc' : '#92400e';
    ctx.strokeStyle = this.save.faction === 'marine' ? '#1d4ed8' : '#451a03';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.quadraticCurveTo(28, -22, 24, 38);
    ctx.lineTo(-24, 38);
    ctx.quadraticCurveTo(-28, -22, 0, -48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Deck planks
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-16, -18, 32, 48);

    // Sail mast & sail
    ctx.fillStyle = this.save.faction === 'marine' ? '#2563eb' : '#fef3c7';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-26, -8, 52, 10);
    ctx.strokeRect(-26, -8, 52, 10);
    ctx.restore();
  }

  private drawBlockyCharacter(
    ctx: CanvasRenderingContext2D,
    params: {
      x: number;
      y: number;
      z?: number;
      scale?: number;
      shirtColor: string;
      pantsColor: string;
      hairColor: string;
      hatColor?: string;
      walkPhase: number;
      attackAnim?: number;
      hitFlash?: number;
      auraOn?: boolean;
      auraStage?: number;
      auraSkin?: AuraSkinId;
      chargePose?: { kind: 'fruit' | 'sword' | 'gun' | 'melee'; ratio: number; color: string; fruitId: string | null } | null;
      facing: number;
      swordColor?: string;
      weaponKind?: EnemyWeaponKind;
      cloakColor?: string;
      squashX?: number;
      squashY?: number;
      alpha?: number;
      transformFruit?: string | null;
      visualKind?: EnemyVisualKind;
      isBoss?: boolean;
    },
  ) {
    const {
      x, y, z = 0, scale = 1, shirtColor, pantsColor, hairColor, hatColor,
      walkPhase, attackAnim = 0, hitFlash = 0, auraOn = false, auraStage = 1, auraSkin = 'obsidian',
      chargePose = null, swordColor, weaponKind, cloakColor, squashX = 1, squashY = 1, alpha = 1,
      transformFruit = null, visualKind, isBoss = false,
    } = params;
    const auraPalette = getAuraSkinMeta(auraSkin);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);

    // Ground contact shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 18 * scale, 18 * scale, 8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -z);
    ctx.scale(scale * squashX, scale * squashY);

    // Back accessories by visualKind (Enel drum ring, Shandia wings)
    if (visualKind === 'enel') {
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -18, 22, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 22, -18 + Math.sin(a) * 22, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (visualKind === 'shandia') {
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, -10);
      ctx.lineTo(-30, -24);
      ctx.lineTo(-24, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(12, -10);
      ctx.lineTo(30, -24);
      ctx.lineTo(24, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Beast Transformation Visuals (Hybrid Dragon Wings + Buddha Halo)
    if (transformFruit === 'dragon_hybrid' || transformFruit === 'dragon') {
      drawDragonHybridWingsAndAura({
        ctx,
        x: 0,
        y: 0,
        z: 0,
        facing: params.facing,
        walkPhase,
        worldTime: this.worldTime,
        hitFlash,
        alpha,
        auraSkin,
      });
    } else if (transformFruit === 'buddha') {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -10, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const swing = Math.sin(walkPhase) * 6;
    const armAtk = attackAnim > 0 ? Math.sin(attackAnim * 28) * 14 : 0;

    // Cloak (Vice Admiral, Ice Admiral, Saber Expert, Greybeard, Chef/Bobby)
    if (cloakColor) {
      ctx.fillStyle = cloakColor;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.fillRect(-17, -12, 34, 28);
      ctx.strokeRect(-17, -12, 34, 28);
      if (visualKind === 'admiral' || visualKind === 'greybeard') {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-15, -12, 5, 4);
        ctx.fillRect(10, -12, 5, 4);
      }
    }

    // Skin color overrides by visualKind
    const skinColor =
      visualKind === 'gorilla'
        ? (isBoss ? '#92400e' : '#374151')
        : visualKind === 'monkey'
        ? '#b45309'
        : visualKind === 'yeti' || visualKind === 'snowman'
        ? '#f8fafc'
        : visualKind === 'saw_fishman'
        ? '#64748b'
        : visualKind === 'fishman' || visualKind === 'fishman_lord'
        ? '#38bdf8'
        : visualKind === 'cyborg'
        ? '#94a3b8'
        : '#fde6c4';

    // Legs (blocky Roblox style + Aura Stage 4 thigh / Stage 5 Full Body coating!)
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.fillStyle = auraOn && auraStage >= 5 ? auraPalette.color : pantsColor;
    ctx.fillRect(-11, 6 + swing * 0.5, 9, 13);
    ctx.strokeRect(-11, 6 + swing * 0.5, 9, 13);
    ctx.fillRect(2, 6 - swing * 0.5, 9, 13);
    ctx.strokeRect(2, 6 - swing * 0.5, 9, 13);
    if (auraOn && auraStage === 4) {
      ctx.fillStyle = auraPalette.color;
      ctx.fillRect(-11, 6 + swing * 0.5, 9, 6);
      ctx.fillRect(2, 6 - swing * 0.5, 9, 6);
    }

    // Torso (coated in Aura Stage 3+)
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : auraOn && auraStage >= 3 ? auraPalette.color : (transformFruit === 'buddha' ? '#facc15' : shirtColor);
    ctx.fillRect(-13, -12, 26, 20);
    ctx.strokeRect(-13, -12, 26, 20);
    if (auraOn && auraStage >= 3) {
      ctx.strokeStyle = auraPalette.rim;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-13, -12, 26, 20);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
    }

    // Striped outfits (Chef/Bobby, Pirate, Prisoner, Warden)
    if (hitFlash <= 0 && (visualKind === 'clown_buggy' || visualKind === 'pirate_striped')) {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-12, -8, 24, 4);
      ctx.fillRect(-12, 0, 24, 4);
    } else if (hitFlash <= 0 && (visualKind === 'prisoner_striped' || visualKind === 'warden')) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-12, -8, 24, 3);
      ctx.fillRect(-12, -1, 24, 3);
      ctx.fillRect(-12, 5, 24, 3);
    } else if (hitFlash <= 0 && visualKind === 'cyborg') {
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(0, -11, 12, 18);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-6, -5, 12, 6);
    } else if (hitFlash <= 0 && visualKind === 'megalo') {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(-19, -15, 12, 10);
      ctx.strokeRect(-19, -15, 12, 10);
      ctx.fillRect(7, -15, 12, 10);
      ctx.strokeRect(7, -15, 12, 10);
    } else if (hitFlash <= 0 && visualKind === 'magma_admiral') {
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(-12, -10, 24, 6);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-8, -8, 16, 2);
    } else if (hitFlash <= 0 && visualKind === 'royal_guard') {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-12, -11, 24, 5);
    } else if (hitFlash <= 0 && visualKind === 'toga') {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-12, -10, 24, 4);
    }

    // Arms with progressive Aura coating (Stage 0 hands -> Stage 1 forearms -> Stage 2+ full arms) & hold-to-charge stance offsets!
    const baseArm = hitFlash > 0 ? '#ffffff' : (transformFruit === 'buddha' ? '#fde047' : skinColor);
    const armLiftL = chargePose?.kind === 'fruit' ? -10 - chargePose.ratio * 6 : chargePose?.kind === 'melee' ? -5 : 0;
    const armLiftR = chargePose?.kind === 'fruit' ? -10 - chargePose.ratio * 6 : chargePose?.kind === 'sword' ? -9 : chargePose?.kind === 'gun' ? -4 : chargePose?.kind === 'melee' ? -7 : 0;
    const armColor = auraOn && auraStage >= 2 ? auraPalette.color : baseArm;
    ctx.fillStyle = armColor;
    ctx.fillRect(-21, -10 - swing * 0.4 + armLiftL, 8, 16);
    ctx.strokeRect(-21, -10 - swing * 0.4 + armLiftL, 8, 16);
    ctx.fillRect(13, -10 + swing * 0.4 - armAtk + armLiftR, 8, 16);
    ctx.strokeRect(13, -10 + swing * 0.4 - armAtk + armLiftR, 8, 16);

    if (auraOn) {
      if (auraStage === 0) {
        // Stage 0: Fists / hands only
        ctx.fillStyle = auraPalette.color;
        ctx.fillRect(-21, 1 - swing * 0.4 + armLiftL, 8, 5);
        ctx.fillRect(13, 1 + swing * 0.4 - armAtk + armLiftR, 8, 5);
      } else if (auraStage === 1) {
        // Stage 1: Forearms / wrists
        ctx.fillStyle = auraPalette.color;
        ctx.fillRect(-21, -4 - swing * 0.4 + armLiftL, 8, 10);
        ctx.fillRect(13, -4 + swing * 0.4 - armAtk + armLiftR, 8, 10);
      }
      ctx.strokeStyle = auraPalette.rim;
      ctx.lineWidth = auraStage >= 5 ? 2 : 1.4;
      ctx.strokeRect(-21, -10 - swing * 0.4 + armLiftL, 8, 16);
      ctx.strokeRect(13, -10 + swing * 0.4 - armAtk + armLiftR, 8, 16);
      if (auraStage >= 5) {
        ctx.strokeRect(-11, 6 + swing * 0.5, 9, 13);
        ctx.strokeRect(2, 6 - swing * 0.5, 9, 13);
      }
    }

    // Weapons in right hand (authentic custom silhouettes)
    const activeWeaponKind: EnemyWeaponKind | undefined = weaponKind ?? (swordColor ? 'sword' : undefined);
    if (activeWeaponKind) {
      ctx.save();
      ctx.translate(18, -2 - armAtk);
      ctx.rotate(-0.55 + (attackAnim > 0 ? 1.45 : 0));
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      const wColor = auraOn ? '#18181b' : (swordColor ?? '#cbd5e1');

      if (activeWeaponKind === 'saw') {
        ctx.fillStyle = wColor;
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(-6, -42);
        ctx.lineTo(0, -48);
        ctx.lineTo(6, -38);
        ctx.lineTo(3, -32);
        ctx.lineTo(7, -26);
        ctx.lineTo(3, -20);
        ctx.lineTo(7, -14);
        ctx.lineTo(4, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#475569';
        ctx.fillRect(-7, -3, 14, 5);
      } else if (activeWeaponKind === 'trident') {
        ctx.fillStyle = auraOn ? '#18181b' : '#0284c7';
        ctx.fillRect(-2, -40, 4, 42);
        ctx.strokeRect(-2, -40, 4, 42);
        ctx.fillStyle = wColor;
        ctx.fillRect(-9, -42, 18, 4);
        ctx.fillRect(-9, -52, 3, 12);
        ctx.fillRect(-1.5, -55, 3, 15);
        ctx.fillRect(6, -52, 3, 12);
      } else if (activeWeaponKind === 'pole') {
        ctx.fillStyle = auraOn ? '#18181b' : '#fbbf24';
        ctx.fillRect(-2.5, -48, 5, 52);
        ctx.strokeRect(-2.5, -48, 5, 52);
        ctx.beginPath();
        ctx.arc(0, -48, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (activeWeaponKind === 'bazooka') {
        ctx.fillStyle = '#334155';
        ctx.fillRect(-5, -34, 11, 30);
        ctx.strokeRect(-5, -34, 11, 30);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(-6, -37, 13, 5);
      } else if (activeWeaponKind === 'bisento') {
        ctx.fillStyle = auraOn ? '#18181b' : '#78350f';
        ctx.fillRect(-2.5, -38, 5, 42);
        ctx.strokeRect(-2.5, -38, 5, 42);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-6, -38, 12, 5);
        ctx.fillStyle = wColor;
        ctx.beginPath();
        ctx.moveTo(-2, -38);
        ctx.lineTo(10, -50);
        ctx.lineTo(1, -60);
        ctx.lineTo(-4, -38);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (activeWeaponKind === 'ice_blade') {
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.moveTo(-3, -2);
        ctx.lineTo(-4, -34);
        ctx.lineTo(0, -44);
        ctx.lineTo(4, -34);
        ctx.lineTo(3, -2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(-7, -3, 14, 4);
      } else if (activeWeaponKind === 'saber') {
        ctx.fillStyle = wColor;
        ctx.beginPath();
        ctx.moveTo(-3, -2);
        ctx.lineTo(-4, -36);
        ctx.lineTo(2, -40);
        ctx.lineTo(4, -2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-8, -4, 16, 5);
      } else if (activeWeaponKind === 'cutlass') {
        ctx.fillStyle = wColor;
        ctx.beginPath();
        ctx.moveTo(-2, -2);
        ctx.lineTo(-5, -28);
        ctx.lineTo(3, -34);
        ctx.lineTo(4, -2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-6, -3, 12, 4);
      } else {
        ctx.fillStyle = wColor;
        ctx.fillRect(-3, -34, 6, 32);
        ctx.strokeRect(-3, -34, 6, 32);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-7, -3, 14, 4);
      }
      ctx.restore();
    }

    // Blocky Head
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : (transformFruit === 'buddha' ? '#facc15' : skinColor);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-12, -32, 24, 21, 4);
    ctx.fill();
    ctx.stroke();

    // Hair / Hat / Crown / Helmet
    if (visualKind === 'gorilla' && isBoss) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-11, -32);
      ctx.lineTo(-13, -44);
      ctx.lineTo(-5, -37);
      ctx.lineTo(0, -47);
      ctx.lineTo(5, -37);
      ctx.lineTo(13, -44);
      ctx.lineTo(11, -32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (visualKind === 'fishman_lord') {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-10, -32);
      ctx.lineTo(-11, -42);
      ctx.lineTo(0, -46);
      ctx.lineTo(11, -42);
      ctx.lineTo(10, -32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (visualKind === 'mafia') {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-17, -34, 34, 4);
      ctx.fillRect(-11, -44, 22, 11);
      ctx.strokeRect(-11, -44, 22, 11);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-11, -36, 22, 2.5);
    } else if (visualKind === 'gladiator') {
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.roundRect(-13, -38, 26, 12, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-3, -46, 6, 9);
    } else if (visualKind === 'shandia') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-13, -36, 26, 6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-2, -48, 4, 13);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-8, -44, 4, 9);
      ctx.fillRect(4, -44, 4, 9);
    } else if (visualKind === 'clown_buggy') {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(-16, -40, 32, 10, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-15, -31, 4, 14);
      ctx.fillRect(11, -31, 4, 14);
    } else if (hatColor) {
      ctx.fillStyle = hatColor;
      ctx.beginPath();
      ctx.roundRect(-15, -38, 30, 10, 3);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = hairColor;
      ctx.fillRect(-13, -35, 26, 9);
      ctx.strokeRect(-13, -35, 26, 9);
    }

    // Expressive eyes & signature facial details
    const lookX = Math.cos(params.facing) * 2;
    if (visualKind === 'mafia' || visualKind === 'cyborg' || (visualKind === 'admiral' && isBoss)) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-10 + lookX, -25, 9, 5);
      ctx.fillRect(1 + lookX, -25, 9, 5);
      ctx.fillRect(-2 + lookX, -24, 4, 2);
    } else {
      ctx.fillStyle = visualKind === 'yeti' ? '#dc2626' : '#0f172a';
      ctx.fillRect(-6 + lookX, -23, 3.5, 4.5);
      ctx.fillRect(2.5 + lookX, -23, 3.5, 4.5);
    }

    if (visualKind === 'clown_buggy') {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(lookX, -19, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (visualKind === 'saw_fishman') {
      ctx.fillStyle = '#64748b';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(lookX - 2, -20);
      ctx.lineTo(lookX + 18, -19);
      ctx.lineTo(lookX - 2, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (visualKind === 'greybeard') {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-18 + lookX, -22);
      ctx.quadraticCurveTo(lookX, -12, 18 + lookX, -22);
      ctx.quadraticCurveTo(lookX, -17, -18 + lookX, -22);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-4 + lookX, -16, 8, 2);
    }

    if (transformFruit === 'dragon_hybrid' || transformFruit === 'dragon') {
      drawDragonHybridFrontFeatures({
        ctx,
        x: 0,
        y: 0,
        z: 0,
        facing: params.facing,
        walkPhase,
        worldTime: this.worldTime,
        hitFlash,
        alpha,
        auraSkin,
      });
    }
    ctx.restore();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    const fruit = getFruitById(this.save.fruitId);
    // Dough Roller Donut visual
    if (this.isFlying && fruit?.id === 'dough') {
      ctx.save();
      ctx.translate(this.px, this.py);
      ctx.rotate(this.worldTime * 14);
      ctx.strokeStyle = '#f5deb3';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 1.4);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Light flight beam
    if (this.isFlying && fruit?.id === 'light') {
      ctx.save();
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.px, this.py - 12, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Bespoke Full Dragon Rework (Eastern serpentine / Western winged wyvern)
    if (this.isTransformed && fruit?.id === 'dragon' && this.dragonFormTier === 'full') {
      drawFullDragonBeast(
        {
          ctx,
          x: this.px,
          y: this.py,
          z: this.jumpZ + 18,
          facing: this.pFacing,
          walkPhase: this.walkPhase,
          worldTime: this.worldTime,
          hitFlash: this.hitFlash,
          alpha: this.isInvisible ? 0.32 : 1,
          auraSkin: this.save.auraSkin,
        },
        this.extendedInv.dragonVariant,
      );
      return;
    }

    // Bespoke Kitsune Giant 5-Tailed Fox (Deep blue + cyan markings + purple saddle + red halo & ribbons)
    if (this.isTransformed && fruit?.id === 'kitsune') {
      drawKitsuneGiantFox({
        ctx,
        x: this.px,
        y: this.py,
        z: this.jumpZ,
        facing: this.pFacing,
        walkPhase: this.walkPhase,
        worldTime: this.worldTime,
        hitFlash: this.hitFlash,
        alpha: this.isInvisible ? 0.32 : 1,
        auraSkin: this.save.auraSkin,
      });
      return;
    }

    const scale = this.isTransformed
      ? (fruit?.id === 'buddha' ? 2.15 : fruit?.id === 'dragon' ? 1.18 : 1.35)
      : 1;
    const sword = this.save.equippedSlot === 2 ? getSwordById(this.save.swordId) : null;

    const auraStage = getAuraStage(this.save.auraXp);
    const chargePose = this.chargingSkill
      ? {
          kind: (this.chargingSkill.slot === 4
            ? 'fruit'
            : this.chargingSkill.slot === 2
              ? 'sword'
              : this.chargingSkill.slot === 3
                ? 'gun'
                : 'melee') as 'fruit' | 'sword' | 'gun' | 'melee',
          ratio: Math.min(1, this.chargingSkill.elapsed / this.chargingSkill.maxCharge),
          color: this.chargingSkill.color,
          fruitId: this.chargingSkill.fruitId,
        }
      : null;

    // Bright subtle locator ring under player feet (plus swirling charge aura ring when holding a skill!)
    ctx.save();
    ctx.strokeStyle = chargePose ? chargePose.color : 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = chargePose ? 4 : 3;
    ctx.beginPath();
    ctx.ellipse(this.px, this.py + 18, (22 + (chargePose ? chargePose.ratio * 24 : 0)) * scale, (10 + (chargePose ? chargePose.ratio * 10 : 0)) * scale, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Gun laser sight line or sword ready slash arc while holding
    if (chargePose && chargePose.kind === 'gun') {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(this.px, this.py - 4);
      ctx.lineTo(this.px + Math.cos(this.pFacing) * 280, this.py - 4 + Math.sin(this.pFacing) * 280);
      ctx.stroke();
    } else if (chargePose && chargePose.kind === 'sword') {
      ctx.strokeStyle = chargePose.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(this.px, this.py, 44 * scale + chargePose.ratio * 16, this.pFacing - 0.9, this.pFacing + 0.9);
      ctx.stroke();
    }
    ctx.restore();

    this.drawBlockyCharacter(ctx, {
      x: this.px,
      y: this.py,
      z: this.jumpZ + (this.isFlying ? 18 : 0),
      scale,
      shirtColor: this.save.faction === 'marine' ? '#f8fafc' : '#dc2626',
      pantsColor: this.save.faction === 'marine' ? '#1d4ed8' : '#1e293b',
      hairColor: '#1e293b',
      hatColor: this.save.faction === 'marine' ? '#1d4ed8' : undefined,
      cloakColor: this.save.faction === 'marine' ? '#2563eb' : '#b91c1c',
      walkPhase: this.walkPhase,
      attackAnim: this.attackAnim,
      hitFlash: this.hitFlash,
      auraOn: this.save.auraOn,
      auraStage,
      auraSkin: this.save.auraSkin,
      chargePose,
      facing: this.pFacing,
      swordColor: sword?.color,
      squashX: this.squashX * (chargePose ? 1 + chargePose.ratio * 0.08 : 1),
      squashY: this.squashY * (chargePose ? 1 - chargePose.ratio * 0.08 : 1),
      alpha: this.isInvisible ? 0.32 : 1,
      transformFruit:
        this.isTransformed && this.save.fruitId === 'dragon' && this.dragonFormTier === 'hybrid'
          ? 'dragon_hybrid'
          : this.isTransformed
            ? this.save.fruitId
            : null,
    });

    // Signature layered elemental energy orb offset clearly ahead/above hands while holding a Fruit or Melee skill!
    if (chargePose && (chargePose.kind === 'fruit' || chargePose.kind === 'melee')) {
      ctx.save();
      const fid = chargePose.fruitId;
      const orbR = 11 + chargePose.ratio * 14;
      const ox = this.px + Math.cos(this.pFacing) * (28 + chargePose.ratio * 8);
      const oy = this.py - 28 + Math.sin(this.pFacing) * 8 - chargePose.ratio * 12;

      // Outer corona aura
      ctx.fillStyle = chargePose.color;
      ctx.globalAlpha = 0.28 + chargePose.ratio * 0.22;
      ctx.beginPath();
      ctx.arc(ox, oy, orbR * 1.55 + Math.sin(this.worldTime * 16) * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Element-specific silhouette accents around the orb
      if (fid === 'flame' || fid === 'dragon' || fid === 'magma') {
        for (let i = 0; i < 6; i++) {
          const a = this.worldTime * 6 + (i * Math.PI * 2) / 6;
          ctx.fillStyle = i % 2 === 0 ? '#facc15' : chargePose.color;
          ctx.beginPath();
          ctx.moveTo(ox + Math.cos(a) * orbR * 0.7, oy + Math.sin(a) * orbR * 0.7);
          ctx.lineTo(ox + Math.cos(a + 0.28) * orbR * 1.48, oy + Math.sin(a + 0.28) * orbR * 1.48);
          ctx.lineTo(ox + Math.cos(a - 0.28) * orbR * 1.12, oy + Math.sin(a - 0.28) * orbR * 1.12);
          ctx.closePath();
          ctx.fill();
        }
      } else if (fid === 'ice') {
        ctx.fillStyle = '#e0f2fe';
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const a = this.worldTime * 2.5 + (i * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(ox + Math.cos(a) * orbR * 1.65, oy + Math.sin(a) * orbR * 1.65);
          ctx.lineTo(ox + Math.cos(a + 0.45) * orbR * 0.6, oy + Math.sin(a + 0.45) * orbR * 0.6);
          ctx.lineTo(ox + Math.cos(a - 0.45) * orbR * 0.6, oy + Math.sin(a - 0.45) * orbR * 0.6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (fid === 'rumble') {
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.5;
        for (let i = 0; i < 4; i++) {
          const a = this.worldTime * 11 + (i * Math.PI) / 2;
          const midR = orbR * 1.15;
          const tipR = orbR * 1.7;
          ctx.beginPath();
          ctx.moveTo(ox + Math.cos(a) * orbR * 0.6, oy + Math.sin(a) * orbR * 0.6);
          ctx.lineTo(ox + Math.cos(a + 0.25) * midR, oy + Math.sin(a + 0.25) * midR);
          ctx.lineTo(ox + Math.cos(a - 0.15) * tipR, oy + Math.sin(a - 0.15) * tipR);
          ctx.stroke();
        }
      }

      // Crisp inner layered core
      ctx.fillStyle = chargePose.color;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(ox, oy, orbR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(ox - orbR * 0.15, oy - orbR * 0.18, orbR * 0.56, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ox - orbR * 0.22, oy - orbR * 0.24, orbR * 0.28, 0, Math.PI * 2);
      ctx.fill();

      // Orbiting energy motes
      for (let i = 0; i < 3; i++) {
        const a = this.worldTime * 8 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = '#fef9c3';
        ctx.strokeStyle = chargePose.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ox + Math.cos(a) * (orbR + 9), oy + Math.sin(a) * (orbR + 9), 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawNpc(ctx: CanvasRenderingContext2D, npc: NpcDef) {
    const isQuest = npc.kind === 'quest';
    const isShop =
      npc.kind === 'fruit_dealer' ||
      npc.kind === 'fruit_gacha' ||
      npc.kind === 'sword_dealer' ||
      npc.kind === 'gun_dealer' ||
      npc.kind === 'boat_dealer' ||
      npc.kind === 'melee_dark_step' ||
      npc.kind === 'melee_electric' ||
      npc.kind === 'melee_water_kung_fu';
    const ringColor = isQuest ? '#facc15' : isShop ? '#22c55e' : '#94a3b8';
    const scale = npc.kind === 'melee_water_kung_fu' ? 1.28 : 1;
    const isNear = Math.hypot(npc.x - this.px, npc.y - this.py) < 92;

    // Glowing identification ring beneath feet (Yellow=Quest, Green=Shop, Gray=Misc/Secret)
    const pulse = 1 + Math.sin(this.worldTime * 3.5 + npc.x * 0.01) * 0.08;
    ctx.save();
    ctx.fillStyle = isQuest
      ? 'rgba(250, 204, 21, 0.22)'
      : isShop
        ? 'rgba(34, 197, 94, 0.22)'
        : 'rgba(148, 163, 184, 0.24)';
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = isNear ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.ellipse(npc.x, npc.y + 8 * scale, 26 * scale * pulse, 11 * scale * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    this.drawBlockyCharacter(ctx, {
      x: npc.x,
      y: npc.y,
      scale,
      shirtColor: npc.shirtColor,
      pantsColor: '#1e293b',
      hairColor: npc.hairColor,
      hatColor: npc.hatColor,
      swordColor: npc.kind === 'sword_dealer' ? '#e2e8f0' : undefined,
      walkPhase: Math.sin(this.worldTime * 1.6 + npc.x) * 0.4,
      facing: Math.PI / 2,
    });

    ctx.save();
    ctx.textAlign = 'center';
    const headTop = npc.y - 45 * scale;
    const bob = Math.sin(this.worldTime * 4 + (isShop ? 1 : 0)) * 3;
    const symbol = isShop ? '$' : '?';
    const badgeColor = isQuest ? '#facc15' : isShop ? '#22c55e' : '#cbd5e1';

    ctx.fillStyle = badgeColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(npc.x, headTop - 22 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '800 13px "Bricolage Grotesque", sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.textBaseline = 'middle';
    ctx.fillText(symbol, npc.x, headTop - 21.5 + bob);
    ctx.textBaseline = 'alphabetic';

    ctx.font = '700 12px "Be Vietnam Pro", sans-serif';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.88)';
    const label = isNear ? `[E] ${npc.roleLabel}` : npc.roleLabel;
    ctx.strokeText(label, npc.x, headTop);
    ctx.fillStyle = isNear ? '#facc15' : '#ffffff';
    ctx.fillText(label, npc.x, headTop);
    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyEntity) {
    const koAlpha = e.dead ? Math.max(0, e.koTimer / 0.36) : 1;
    this.drawBlockyCharacter(ctx, {
      x: e.x,
      y: e.y + (e.dead ? (1 - koAlpha) * 14 : 0),
      scale: e.type.scale,
      shirtColor: e.type.shirtColor,
      pantsColor: e.type.pantsColor,
      hairColor: e.type.hairColor,
      hatColor: e.type.hatColor,
      cloakColor: e.type.cloakColor,
      walkPhase: e.walkPhase,
      hitFlash: e.hitFlash,
      auraOn: e.hasHaki,
      facing: e.facing,
      swordColor: e.type.hasSword ? (e.type.weaponColor ?? '#cbd5e1') : undefined,
      weaponKind: e.type.hasWeaponKind,
      visualKind: e.type.visualKind,
      isBoss: e.type.isBoss,
      alpha: koAlpha,
    });

    if (e.dead) return;

    // Overhead level & HP bar
    const bw = e.type.isRaidBoss ? 112 : e.type.isBoss ? 86 : 48;
    const bh = e.type.isBoss ? 9 : 6;
    const by = e.y - 46 * e.type.scale;
    ctx.fillStyle = 'rgba(15,23,42,0.82)';
    ctx.fillRect(e.x - bw / 2, by, bw, bh);
    ctx.fillStyle = e.type.isRaidBoss ? '#dc2626' : e.type.isBoss ? '#f59e0b' : '#22c55e';
    ctx.fillRect(e.x - bw / 2 + 1, by + 1, (bw - 2) * (e.hp / e.maxHp), bh - 2);

    ctx.textAlign = 'center';
    ctx.font = e.type.isBoss ? '800 12px "Be Vietnam Pro", sans-serif' : '700 10px "Be Vietnam Pro", sans-serif';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(15,23,42,0.88)';
    const badge = e.type.isRaidBoss ? '★ RAID BOSS · ' : e.type.isBoss ? '★ ' : '';
    const hakiTag = e.hasHaki && !e.type.isBoss ? ' [Haki]' : '';
    const lbl = `Lv.${e.type.level} ${badge}${e.type.name}${hakiTag}`;
    ctx.strokeText(lbl, e.x, by - 5);
    ctx.fillStyle = e.type.isRaidBoss ? '#fb7185' : e.type.isBoss ? '#fde047' : e.hasHaki ? '#e2e8f0' : '#ffffff';
    ctx.fillText(lbl, e.x, by - 5);

    if (e.stunTimer > 0) {
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
      ctx.fillText('ĐÓNG BĂNG / CHOÁNG', e.x, by - 20);
    }
  }

  private drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.vy, p.vx));
    const fid = p.fruitId;
    if (p.kind === 'spear' || fid === 'ice') {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.radius * 1.7, 0);
      ctx.lineTo(-p.radius * 0.4, -7);
      ctx.lineTo(-p.radius * 1.2, 0);
      ctx.lineTo(-p.radius * 0.4, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (fid === 'flame' || fid === 'dragon') {
      // Flickering flame/dragon orb with bright inner core & trailing flame tongues
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-p.radius * 0.4, -p.radius * 0.85);
      ctx.lineTo(-p.radius * 2.1, -Math.sin(this.worldTime * 22) * 5);
      ctx.lineTo(-p.radius * 0.4, p.radius * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = p.secondaryColor;
      ctx.beginPath();
      ctx.arc(p.radius * 0.18, 0, p.radius * 0.56, 0, Math.PI * 2);
      ctx.fill();
    } else if (fid === 'kitsune') {
      // Azure fox-fire orb with twin swirling tail wisps
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-p.radius * 0.5, -5);
      ctx.quadraticCurveTo(-p.radius * 1.4, -14, -p.radius * 2.1, -4);
      ctx.moveTo(-p.radius * 0.5, 5);
      ctx.quadraticCurveTo(-p.radius * 1.4, 14, -p.radius * 2.1, 4);
      ctx.stroke();
    } else if (fid === 'blade') {
      // Sharp spinning crescent air-cutter blade
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(-6, 0, p.radius * 1.15, -0.95, 0.95);
      ctx.stroke();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-3, 0, p.radius * 1.15, -0.85, 0.85);
      ctx.stroke();
    } else if (fid === 'rumble') {
      // Jagged lightning bolt orb
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-p.radius * 1.7, -5);
      ctx.lineTo(-p.radius * 0.7, 5);
      ctx.lineTo(0, -4);
      ctx.lineTo(p.radius * 0.9, 4);
      ctx.stroke();
    } else if (fid === 'dough') {
      // Glossy frosted mochi ring
      ctx.strokeStyle = '#f5deb3';
      ctx.lineWidth = Math.max(7, p.radius * 0.55);
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.72, -1, 1.5);
      ctx.stroke();
    } else if (p.kind === 'beam_bolt') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.roundRect(-p.radius * 1.6, -p.radius * 0.55, p.radius * 3.2, p.radius * 1.1, 10);
      ctx.fill();
      ctx.fillStyle = p.secondaryColor;
      ctx.beginPath();
      ctx.roundRect(-p.radius * 1.1, -p.radius * 0.25, p.radius * 2.2, p.radius * 0.5, 6);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.secondaryColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawAoe(ctx: CanvasRenderingContext2D, a: ActiveAoe) {
    const t = Math.max(0, a.life / a.maxLife);
    const fid = a.fruitId;
    ctx.save();
    ctx.globalAlpha = a.kind === 'telegraph' ? 0.55 : t;
    if (a.kind === 'telegraph') {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (a.kind === 'slash') {
      ctx.strokeStyle = a.color;
      ctx.lineWidth = 10 * t;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.radius, this.pFacing - 1.1, this.pFacing + 1.1);
      ctx.stroke();
    } else if (fid === 'ice' || a.kind === 'ice') {
      // Hexagonal crystal frost burst
      ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 + (1 - t) * 0.2;
        const r = a.radius * (1.1 - t * 0.2);
        const px = a.x + Math.cos(ang) * r;
        const py = a.y + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (fid === 'flame' || fid === 'dragon') {
      // Layered solar fire explosion / flame pillar
      ctx.fillStyle = a.color;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.radius * (1.1 - t * 0.25), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.radius * 0.58 * t, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.radius * 1.05, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fid === 'magma' || a.kind === 'lava') {
      // Bubbling molten lava pool with dark obsidian crust
      ctx.fillStyle = '#ea580c';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      for (let i = 0; i < 3; i++) {
        const ang = i * 2.1 + this.worldTime * 2;
        ctx.beginPath();
        ctx.arc(a.x + Math.cos(ang) * a.radius * 0.42, a.y + Math.sin(ang) * a.radius * 0.42, a.radius * 0.16 * t, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (fid === 'rumble') {
      // Lightning dome with jagged inner bolts
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + this.worldTime * 10;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(a.x + Math.cos(ang + 0.25) * a.radius * 0.55, a.y + Math.sin(ang + 0.25) * a.radius * 0.55);
        ctx.lineTo(a.x + Math.cos(ang) * a.radius * 0.95, a.y + Math.sin(ang) * a.radius * 0.95);
        ctx.stroke();
      }
    } else if (fid === 'light' || fid === 'buddha') {
      // Dazzling golden starlight / lotus shockwave
      ctx.strokeStyle = '#facc15';
      ctx.fillStyle = 'rgba(254, 240, 138, 0.42)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.radius * (1.12 - t * 0.35), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(a.x - a.radius * 0.9, a.y);
      ctx.lineTo(a.x + a.radius * 0.9, a.y);
      ctx.moveTo(a.x, a.y - a.radius * 0.9);
      ctx.lineTo(a.x, a.y + a.radius * 0.9);
      ctx.stroke();
    } else if (fid === 'portal') {
      // Swirling dimensional vortex ring
      ctx.strokeStyle = '#818cf8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.radius, this.worldTime * 8, this.worldTime * 8 + Math.PI * 1.55);
      ctx.stroke();
      ctx.strokeStyle = '#e0e7ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.radius * 0.65, -this.worldTime * 10, -this.worldTime * 10 + Math.PI * 1.4);
      ctx.stroke();
    } else {
      ctx.fillStyle = a.color;
      ctx.strokeStyle = a.secondaryColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.radius * (a.kind === 'ring' ? 1.15 - t * 0.4 : 1), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}
