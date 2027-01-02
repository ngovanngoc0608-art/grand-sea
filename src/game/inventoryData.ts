import type { AuraSkinId, ExtendedInventoryState, FruitRarity, RaceId } from './types';

export const EXTENDED_INV_STORAGE_KEY = 'grand_sea_blox_fruits_inv_v1';
export const MAX_FRUIT_STORAGE_CAP = 999;
export const FRUIT_STORAGE_COST = 250_000;

export interface InventoryItemDef {
  id: string;
  name: string;
  viName: string;
  rarity: FruitRarity;
  category:
    | 'gear'
    | 'consumable'
    | 'premium'
    | 'accessory'
    | 'trinket'
    | 'outfit'
    | 'usable'
    | 'material'
    | 'fish';
  description: string;
  color: string;
  bonuses?: {
    hp?: number;
    energy?: number;
    damagePct?: number;
    speedPct?: number;
  };
}

export interface RaceDef {
  id: RaceId;
  name: string;
  viName: string;
  rarity: FruitRarity;
  passive: string;
  color: string;
  bonuses: { hp?: number; energy?: number; damagePct?: number; speedPct?: number };
}

export interface DragonChromaticPalette {
  label: string;
  primary: string;
  secondary: string;
  belly: string;
  horn: string;
  glow: string;
  wingMembrane: string;
  stroke: string;
}

export const DRAGON_CHROMATIC_PALETTES: Record<AuraSkinId, DragonChromaticPalette> = {
  obsidian: {
    label: 'Hắc Long (Obsidian)',
    primary: '#15803d',
    secondary: '#18181b',
    belly: '#facc15',
    horn: '#fef08a',
    glow: '#22c55e',
    wingMembrane: '#052e16',
    stroke: '#09090b',
  },
  pure_red: {
    label: 'Hỏa Long (Pure Red)',
    primary: '#dc2626',
    secondary: '#7f1d1d',
    belly: '#fde047',
    horn: '#fef9c3',
    glow: '#fb923c',
    wingMembrane: '#991b1b',
    stroke: '#450a0a',
  },
  winter_sky: {
    label: 'Tử Long (Winter Sky)',
    primary: '#db2777',
    secondary: '#581c87',
    belly: '#fbcfe8',
    horn: '#fdf2f8',
    glow: '#f472b6',
    wingMembrane: '#831843',
    stroke: '#3b0764',
  },
  snow_white: {
    label: 'Băng Long (Snow White)',
    primary: '#e2e8f0',
    secondary: '#0284c7',
    belly: '#f8fafc',
    horn: '#bae6fd',
    glow: '#38bdf8',
    wingMembrane: '#cbd5e1',
    stroke: '#0c4a6e',
  },
  azure: {
    label: 'Thanh Long (Azure)',
    primary: '#0284c7',
    secondary: '#1e3a8a',
    belly: '#fde68a',
    horn: '#fef08a',
    glow: '#22d3ee',
    wingMembrane: '#0369a1',
    stroke: '#082f49',
  },
};

export function getDragonChromaticPalette(auraSkin: AuraSkinId): DragonChromaticPalette {
  return DRAGON_CHROMATIC_PALETTES[auraSkin] ?? DRAGON_CHROMATIC_PALETTES.obsidian;
}

export function getDragonTierFromFury(fury: number): 'none' | 'hybrid' | 'full' {
  if (fury >= 100) return 'full';
  if (fury >= 40) return 'hybrid';
  return 'none';
}

export function getKitsuneTailsCount(fury: number): number {
  const clamped = Math.max(0, Math.min(100, fury));
  if (clamped >= 99.5) return 3;
  if (clamped >= 66.6) return 2;
  if (clamped >= 33.3) return 1;
  return 0;
}

export const RACES: RaceDef[] = [
  {
    id: 'human',
    name: 'Human',
    viName: 'Nhân Tộc',
    rarity: 'common',
    passive: 'Cân bằng sát thương & năng lượng, dễ làm quen',
    color: '#64748b',
    bonuses: { damagePct: 5 },
  },
  {
    id: 'shark',
    name: 'Shark',
    viName: 'Người Cá',
    rarity: 'rare',
    passive: 'Tăng giáp & giảm sát thương khi chiến đấu dưới nước',
    color: '#0284c7',
    bonuses: { hp: 250, damagePct: 4 },
  },
  {
    id: 'angel',
    name: 'Angel',
    viName: 'Thiên Sứ',
    rarity: 'rare',
    passive: 'Đôi cánh trời ban giúp tăng Năng lượng & hồi phục tốt hơn',
    color: '#facc15',
    bonuses: { energy: 220, speedPct: 5 },
  },
  {
    id: 'rabbit',
    name: 'Rabbit',
    viName: 'Tộc Thỏ (Mink)',
    rarity: 'rare',
    passive: 'Tốc độ di chuyển & lướt vượt trội trên khắp Sea 1',
    color: '#ec4899',
    bonuses: { speedPct: 18, energy: 120 },
  },
  {
    id: 'cyborg',
    name: 'Cyborg',
    viName: 'Người Máy',
    rarity: 'legendary',
    passive: 'Giáp cơ khí cứng cáp tăng HP, EN và sát thương kỹ năng',
    color: '#06b6d4',
    bonuses: { hp: 320, energy: 260, damagePct: 8 },
  },
  {
    id: 'ghoul',
    name: 'Ghoul',
    viName: 'Quỷ Dạ',
    rarity: 'mythical',
    passive: 'Sức mạnh bóng đêm tăng tốc & sát thương toàn diện',
    color: '#7c3aed',
    bonuses: { hp: 200, energy: 200, damagePct: 12, speedPct: 10 },
  },
];

export const GEAR_ITEMS: InventoryItemDef[] = [
  {
    id: 'wooden_rod',
    name: 'Wooden Rod',
    viName: 'Cần câu gỗ',
    rarity: 'common',
    category: 'gear',
    description: 'Cần câu cơ bản dùng để câu cá quanh bờ biển Sea 1.',
    color: '#a16207',
  },
  {
    id: 'reinforced_rod',
    name: 'Reinforced Rod',
    viName: 'Cần câu gia cường',
    rarity: 'rare',
    category: 'gear',
    description: 'Tăng tỉ lệ câu được cá hiếm và nguyên liệu nâng cấp.',
    color: '#0284c7',
  },
];

export const CONSUMABLE_ITEMS: InventoryItemDef[] = [
  {
    id: 'health_potion',
    name: 'Health Potion',
    viName: 'Thuốc hồi máu',
    rarity: 'common',
    category: 'consumable',
    description: 'Hồi ngay 50% lượng HP tối đa.',
    color: '#ef4444',
  },
  {
    id: 'energy_potion',
    name: 'Energy Potion',
    viName: 'Thuốc hồi năng lượng',
    rarity: 'common',
    category: 'consumable',
    description: 'Hồi đầy 100% thanh Năng lượng (Energy).',
    color: '#0ea5e9',
  },
  {
    id: 'fury_elixir',
    name: 'Fury Elixir',
    viName: 'Tinh chất Nộ',
    rarity: 'legendary',
    category: 'consumable',
    description: 'Đẩy ngay thanh Nộ Dragon / 3 đuôi Kitsune lên 100% để biến hình ngay!',
    color: '#f97316',
  },
  {
    id: 'exp_scroll',
    name: '2x EXP Potion',
    viName: 'Thuốc x2 EXP',
    rarity: 'rare',
    category: 'consumable',
    description: 'Vật phẩm sự kiện giúp tăng tốc cày cấp Sea 1.',
    color: '#8b5cf6',
  },
];

export const PREMIUM_ITEMS: InventoryItemDef[] = [
  {
    id: 'mythical_scroll',
    name: 'Mythical Scroll',
    viName: 'Cuộn giấy Thần thoại',
    rarity: 'mythical',
    category: 'premium',
    description: 'Cuộn bùa cao cấp dùng để cường hóa trang bị và trái.',
    color: '#dc2626',
  },
  {
    id: 'legendary_scroll',
    name: 'Legendary Scroll',
    viName: 'Cuộn giấy Huyền thoại',
    rarity: 'legendary',
    category: 'premium',
    description: 'Cuộn giấy hiếm lưu trong kho Premium.',
    color: '#9333ea',
  },
  {
    id: 'event_gift',
    name: 'Event Gift Box',
    viName: 'Hộp quà sự kiện',
    rarity: 'rare',
    category: 'premium',
    description: 'Quà kỷ niệm Sea 1 Rework.',
    color: '#f59e0b',
  },
  {
    id: 'perm_flame_token',
    name: 'Permanent Flame',
    viName: 'Trái Lửa Vĩnh Viễn',
    rarity: 'uncommon',
    category: 'premium',
    description: 'Chứng nhận Trái Ác Quỷ vĩnh viễn chưa kích hoạt.',
    color: '#ea580c',
  },
];

export const ACCESSORY_ITEMS: InventoryItemDef[] = [
  {
    id: 'black_cape',
    name: 'Black Cape',
    viName: 'Áo choàng đen',
    rarity: 'uncommon',
    category: 'accessory',
    description: 'Phụ kiện kinh điển Sea 1: +100 HP, +100 EN, +5% Sát thương.',
    color: '#1e293b',
    bonuses: { hp: 100, energy: 100, damagePct: 5 },
  },
  {
    id: 'warrior_helmet',
    name: 'Warrior Helmet',
    viName: 'Mũ Chiến Binh',
    rarity: 'rare',
    category: 'accessory',
    description: 'Mũ Colosseum tăng +150 HP và +10% Sát thương Võ/Kiếm.',
    color: '#b45309',
    bonuses: { hp: 150, damagePct: 10 },
  },
  {
    id: 'cool_shades',
    name: 'Cool Shades',
    viName: 'Kính râm ngầu',
    rarity: 'rare',
    category: 'accessory',
    description: 'Kính thời trang giúp +175 HP, +175 EN, +12% Tốc độ.',
    color: '#ec4899',
    bonuses: { hp: 175, energy: 175, speedPct: 12 },
  },
  {
    id: 'tomoe_ring',
    name: 'Tomoe Ring',
    viName: 'Vòng Tomoe',
    rarity: 'rare',
    category: 'accessory',
    description: 'Cổ vật sấm sét Skylands: +10% Sát thương Trái Ác Quỷ.',
    color: '#0284c7',
    bonuses: { energy: 150, damagePct: 10 },
  },
  {
    id: 'kitsune_mask',
    name: 'Kitsune Mask',
    viName: 'Mặt nạ Hồ Ly',
    rarity: 'mythical',
    category: 'accessory',
    description: 'Tăng tốc chạy +20%, +250 HP, +250 EN và +15% Sát thương.',
    color: '#06b6d4',
    bonuses: { hp: 250, energy: 250, damagePct: 15, speedPct: 20 },
  },
  {
    id: 'dragon_mantle',
    name: 'Dragon Scales Mantle',
    viName: 'Áo giáp vảy rồng',
    rarity: 'mythical',
    category: 'accessory',
    description: 'Chiến giáp Rework: +400 HP, +200 EN, +18% Sát thương.',
    color: '#dc2626',
    bonuses: { hp: 400, energy: 200, damagePct: 18 },
  },
];

export const TRINKET_ITEMS: InventoryItemDef[] = [
  {
    id: 'sea_compass',
    name: 'Sea Compass Charm',
    viName: 'La bàn hải trình',
    rarity: 'common',
    category: 'trinket',
    description: 'Trang sức khởi đầu: +5% Tốc độ di chuyển.',
    color: '#0ea5e9',
    bonuses: { speedPct: 5 },
  },
  {
    id: 'ember_scale',
    name: 'Ember Dragon Scale',
    viName: 'Ngọc vảy rồng lửa',
    rarity: 'legendary',
    category: 'trinket',
    description: 'Trang sức cộng +120 HP và +8% Sát thương.',
    color: '#ef4444',
    bonuses: { hp: 120, damagePct: 8 },
  },
  {
    id: 'azure_fox_bead',
    name: 'Azure Fox Bead',
    viName: 'Hạt ngọc Hồ Ly xanh',
    rarity: 'mythical',
    category: 'trinket',
    description: 'Trang sức cộng +180 EN và +10% Tốc độ.',
    color: '#22d3ee',
    bonuses: { energy: 180, speedPct: 10 },
  },
];

export const OUTFIT_ITEMS: InventoryItemDef[] = [
  {
    id: 'default_outfit',
    name: 'Classic Outfit',
    viName: 'Trang phục mặc định',
    rarity: 'common',
    category: 'outfit',
    description: 'Trang phục Hải Tặc / Hải Quân cơ bản.',
    color: '#475569',
  },
  {
    id: 'dragon_rework_coat',
    name: 'Dragon Sovereign Coat',
    viName: 'Áo Bá Chủ Rồng',
    rarity: 'mythical',
    category: 'outfit',
    description: 'Ngoại hình phong cách Dragon Rework.',
    color: '#dc2626',
  },
  {
    id: 'kitsune_shrine_robe',
    name: 'Shrine Fox Robe',
    viName: 'Lễ phục Linh Hồ',
    rarity: 'mythical',
    category: 'outfit',
    description: 'Áo choàng lấy cảm hứng từ đền thờ Kitsune.',
    color: '#1e3a8a',
  },
];

export const USABLE_ITEMS: InventoryItemDef[] = [
  {
    id: 'basic_bait',
    name: 'Basic Bait',
    viName: 'Mồi câu thường',
    rarity: 'common',
    category: 'usable',
    description: 'Mồi dùng kèm cần câu cá tại các bến cảng.',
    color: '#84cc16',
  },
  {
    id: 'glowing_bait',
    name: 'Glowing Bait',
    viName: 'Mồi phát sáng',
    rarity: 'rare',
    category: 'usable',
    description: 'Thu hút cá hiếm ở vùng biển sâu.',
    color: '#22d3ee',
  },
];

export const MATERIAL_ITEMS: InventoryItemDef[] = [
  {
    id: 'leather',
    name: 'Leather',
    viName: 'Da thuộc',
    rarity: 'common',
    category: 'material',
    description: 'Nguyên liệu chế tạo và nâng cấp vũ khí.',
    color: '#92400e',
  },
  {
    id: 'scrap_metal',
    name: 'Scrap Metal',
    viName: 'Kim loại phế liệu',
    rarity: 'common',
    category: 'material',
    description: 'Rơi ra từ hải tặc và lính canh.',
    color: '#64748b',
  },
  {
    id: 'magma_ore',
    name: 'Magma Ore',
    viName: 'Quặng Dung Nham',
    rarity: 'rare',
    category: 'material',
    description: 'Khoáng thạch nóng chảy từ Làng Dung Nham.',
    color: '#ea580c',
  },
  {
    id: 'dragon_scale_mat',
    name: 'Dragon Scale',
    viName: 'Vảy Rồng',
    rarity: 'legendary',
    category: 'material',
    description: 'Nguyên liệu quý hiếm để đột phá dạng Rồng.',
    color: '#dc2626',
  },
  {
    id: 'plastic_fruit',
    name: 'Plastic Fruit',
    viName: 'Trái nhựa trang trí',
    rarity: 'uncommon',
    category: 'material',
    description: 'Vật phẩm sưu tầm vui trong kho nguyên liệu.',
    color: '#f472b6',
  },
];

export const FISH_ITEMS: InventoryItemDef[] = [
  {
    id: 'sardine',
    name: 'Sardine',
    viName: 'Cá mòi',
    rarity: 'common',
    category: 'fish',
    description: 'Cá phổ biến quanh Đảo Khởi Đầu.',
    color: '#94a3b8',
  },
  {
    id: 'clownfish',
    name: 'Clownfish',
    viName: 'Cá hề',
    rarity: 'uncommon',
    category: 'fish',
    description: 'Cá sắc cam sặc sỡ ở vùng nước nông.',
    color: '#f97316',
  },
  {
    id: 'sky_marlin',
    name: 'Sky Marlin',
    viName: 'Cá kiếm mây',
    rarity: 'rare',
    category: 'fish',
    description: 'Loài cá hiếm bơi quanh hồ Skylands.',
    color: '#38bdf8',
  },
  {
    id: 'lava_koi',
    name: 'Lava Koi',
    viName: 'Cá Koi dung nham',
    rarity: 'legendary',
    category: 'fish',
    description: 'Cá huyền thoại phát sáng đỏ rực.',
    color: '#dc2626',
  },
];

export function createDefaultExtendedInventory(): ExtendedInventoryState {
  return {
    fruitStorageCap: 1,
    storedFruitCounts: {},
    dragonVariant: 'eastern',
    raceId: 'human',
    unlockedRaces: ['human'],
    equippedAccessoryId: null,
    unlockedAccessories: ['black_cape'],
    equippedTrinketId: 'sea_compass',
    unlockedTrinkets: ['sea_compass'],
    gearCounts: { wooden_rod: 1 },
    consumableCounts: { health_potion: 3, energy_potion: 3, fury_elixir: 2 },
    premiumCounts: { event_gift: 1 },
    materialCounts: { leather: 4, scrap_metal: 3, magma_ore: 1 },
    usableCounts: { basic_bait: 5 },
    fishCounts: { sardine: 2 },
    outfitId: 'default_outfit',
    unlockedOutfits: ['default_outfit'],
  };
}

export function parseExtendedInventory(raw: string | null): ExtendedInventoryState {
  const base = createDefaultExtendedInventory();
  if (!raw) return base;
  try {
    const parsed = JSON.parse(raw) as Partial<ExtendedInventoryState>;
    if (!parsed || typeof parsed !== 'object') return base;
    return {
      ...base,
      ...parsed,
      fruitStorageCap:
        typeof parsed.fruitStorageCap === 'number' && Number.isFinite(parsed.fruitStorageCap)
          ? Math.max(1, Math.min(MAX_FRUIT_STORAGE_CAP, Math.floor(parsed.fruitStorageCap)))
          : 1,
      dragonVariant: parsed.dragonVariant === 'western' ? 'western' : 'eastern',
      storedFruitCounts:
        parsed.storedFruitCounts && typeof parsed.storedFruitCounts === 'object' ? parsed.storedFruitCounts : {},
      unlockedRaces: Array.isArray(parsed.unlockedRaces) && parsed.unlockedRaces.length > 0 ? parsed.unlockedRaces : ['human'],
      unlockedAccessories: Array.isArray(parsed.unlockedAccessories) ? parsed.unlockedAccessories : ['black_cape'],
      unlockedTrinkets: Array.isArray(parsed.unlockedTrinkets) ? parsed.unlockedTrinkets : ['sea_compass'],
      unlockedOutfits: Array.isArray(parsed.unlockedOutfits) ? parsed.unlockedOutfits : ['default_outfit'],
      gearCounts: parsed.gearCounts && typeof parsed.gearCounts === 'object' ? parsed.gearCounts : base.gearCounts,
      consumableCounts:
        parsed.consumableCounts && typeof parsed.consumableCounts === 'object'
          ? parsed.consumableCounts
          : base.consumableCounts,
      premiumCounts:
        parsed.premiumCounts && typeof parsed.premiumCounts === 'object' ? parsed.premiumCounts : base.premiumCounts,
      materialCounts:
        parsed.materialCounts && typeof parsed.materialCounts === 'object' ? parsed.materialCounts : base.materialCounts,
      usableCounts:
        parsed.usableCounts && typeof parsed.usableCounts === 'object' ? parsed.usableCounts : base.usableCounts,
      fishCounts: parsed.fishCounts && typeof parsed.fishCounts === 'object' ? parsed.fishCounts : base.fishCounts,
    };
  } catch {
    return base;
  }
}

export function addFruitCopyToStorage(
  state: ExtendedInventoryState,
  fruitId: string,
): { ok: boolean; nextCount: number; cap: number; reason?: 'storage_full' } {
  const cur = Math.max(0, Math.floor(state.storedFruitCounts[fruitId] ?? 0));
  const cap = Math.max(1, Math.min(MAX_FRUIT_STORAGE_CAP, Math.floor(state.fruitStorageCap)));
  if (cur >= cap) {
    return { ok: false, nextCount: cur, cap, reason: 'storage_full' };
  }
  state.storedFruitCounts[fruitId] = cur + 1;
  return { ok: true, nextCount: cur + 1, cap };
}

export function removeFruitCopyFromStorage(state: ExtendedInventoryState, fruitId: string): number {
  const cur = Math.max(0, Math.floor(state.storedFruitCounts[fruitId] ?? 0));
  const next = Math.max(0, cur - 1);
  if (next === 0) {
    delete state.storedFruitCounts[fruitId];
  } else {
    state.storedFruitCounts[fruitId] = next;
  }
  return next;
}

export function addUniqueItem(list: string[], itemId: string): { added: boolean; list: string[] } {
  if (list.includes(itemId)) {
    return { added: false, list };
  }
  return { added: true, list: [...list, itemId] };
}

export function increaseFruitStorageCap(state: ExtendedInventoryState, delta = 1): number {
  const next = Math.max(1, Math.min(MAX_FRUIT_STORAGE_CAP, Math.floor(state.fruitStorageCap) + Math.floor(delta)));
  state.fruitStorageCap = next;
  return next;
}

export function computeBuildBonuses(state: ExtendedInventoryState): {
  hp: number;
  energy: number;
  damagePct: number;
  speedPct: number;
} {
  let hp = 0;
  let energy = 0;
  let damagePct = 0;
  let speedPct = 0;

  const acc = ACCESSORY_ITEMS.find((a) => a.id === state.equippedAccessoryId);
  if (acc?.bonuses) {
    hp += acc.bonuses.hp ?? 0;
    energy += acc.bonuses.energy ?? 0;
    damagePct += acc.bonuses.damagePct ?? 0;
    speedPct += acc.bonuses.speedPct ?? 0;
  }

  const trink = TRINKET_ITEMS.find((t) => t.id === state.equippedTrinketId);
  if (trink?.bonuses) {
    hp += trink.bonuses.hp ?? 0;
    energy += trink.bonuses.energy ?? 0;
    damagePct += trink.bonuses.damagePct ?? 0;
    speedPct += trink.bonuses.speedPct ?? 0;
  }

  const race = RACES.find((r) => r.id === state.raceId);
  if (race?.bonuses) {
    hp += race.bonuses.hp ?? 0;
    energy += race.bonuses.energy ?? 0;
    damagePct += race.bonuses.damagePct ?? 0;
    speedPct += race.bonuses.speedPct ?? 0;
  }

  return { hp, energy, damagePct, speedPct };
}
