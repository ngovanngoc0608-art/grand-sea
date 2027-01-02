import { useMemo, useState } from 'react';
import {
  Backpack,
  Boxes,
  Gem,
  Plus,
  Search,
  Shirt,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import {
  FRUITS,
  FRUIT_RARITY_META,
  GUNS,
  SWORDS,
  getFruitById,
  getGunById,
  getMeleeById,
  getSwordById,
} from '../game/data';
import {
  ACCESSORY_ITEMS,
  CONSUMABLE_ITEMS,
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
  computeBuildBonuses,
  getDragonChromaticPalette,
  type InventoryItemDef,
} from '../game/inventoryData';
import { AURA_SKINS, formatBeli, getAuraSkinMeta } from '../game/rules';
import type {
  AuraSkinId,
  DragonVariant,
  FruitRarity,
  HudSnapshot,
  InventoryTab,
  MeleeDef,
  RaceId,
} from '../game/types';
import { FruitArtwork } from './FruitArtwork';

interface InventoryModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onEquipFruit: (fruitId: string) => void;
  onBuySword: (swordId: string) => void;
  onBuyGun: (gunId: string) => void;
  onBuyMelee: (meleeId: MeleeDef['id']) => void;
  onSetAuraSkin: (skin: AuraSkinId) => void;
  onSetDragonVariant: (variant: DragonVariant) => void;
  onUpgradeFruitStorage: (delta?: number) => void;
  onEquipAccessory: (id: string | null) => void;
  onEquipTrinket: (id: string | null) => void;
  onSetRace: (race: RaceId) => void;
  onUseConsumable: (id: string) => void;
}

const TABS: { id: InventoryTab; label: string; sub: string; icon: typeof Backpack }[] = [
  { id: 'backpack', label: 'Backpack', sub: 'Balo', icon: Backpack },
  { id: 'treasure', label: 'Treasure', sub: 'Kho báu', icon: Gem },
  { id: 'wardrobe', label: 'Wardrobe', sub: 'Tủ đồ', icon: Shirt },
  { id: 'stash', label: 'Stash', sub: 'Kho chứa', icon: Boxes },
  { id: 'build', label: 'Build', sub: 'Trang bị', icon: Shield },
];

const RARITY_OPTIONS: { id: 'all' | FruitRarity; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'mythical', label: 'Mythical' },
  { id: 'legendary', label: 'Legendary' },
  { id: 'rare', label: 'Rare' },
  { id: 'uncommon', label: 'Uncommon' },
  { id: 'common', label: 'Common' },
];

function ItemCard({
  item,
  count,
  equipped,
  actionLabel,
  onAction,
}: {
  item: InventoryItemDef;
  count?: number;
  equipped?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const meta = FRUIT_RARITY_META[item.rarity];
  return (
    <div
      className={`p-2.5 rounded-xl border-2 flex flex-col gap-2 bg-white ${
        equipped ? 'border-amber-500 bg-amber-50' : 'border-slate-200'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <div
          className="w-10 h-10 rounded-lg border-2 border-slate-900 shrink-0 flex items-center justify-center text-white font-display font-extrabold text-xs"
          style={{ backgroundColor: item.color }}
        >
          {item.name.slice(0, 2).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <div className="text-xs font-extrabold text-slate-900 truncate">{item.name}</div>
            {typeof count === 'number' && (
              <span className="text-[10px] font-extrabold font-mono-num px-1.5 py-0.5 rounded bg-slate-900 text-amber-300 shrink-0">
                x{count}
              </span>
            )}
          </div>
          <div className="text-[10px] font-bold text-slate-500 truncate">{item.viName}</div>
          <span
            className="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase text-white"
            style={{ backgroundColor: meta.color }}
          >
            {meta.label}
          </span>
        </div>
      </div>
      <p className="text-[11px] text-slate-600 leading-snug">{item.description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className={`mt-auto w-full py-1.5 rounded-lg text-[11px] font-extrabold border-2 cursor-pointer ${
            equipped
              ? 'bg-emerald-600 text-white border-emerald-900'
              : 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-slate-900'
          }`}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function InventoryModal(props: InventoryModalProps) {
  const { hud, onClose } = props;
  const inv = hud.extendedInv;
  const [tab, setTab] = useState<InventoryTab>('backpack');
  const [search, setSearch] = useState('');
  const [rarityFilter, setRarityFilter] = useState<'all' | FruitRarity>('all');

  const q = search.trim().toLowerCase();
  const matchFilter = (name: string, viName: string, rarity: FruitRarity) => {
    if (rarityFilter !== 'all' && rarity !== rarityFilter) return false;
    if (!q) return true;
    return name.toLowerCase().includes(q) || viName.toLowerCase().includes(q);
  };

  const equippedFruit = getFruitById(hud.fruitId);
  const equippedSword = getSwordById(hud.swordId);
  const equippedGun = getGunById(hud.gunId);
  const equippedMelee = getMeleeById(hud.meleeId);
  const equippedAcc = ACCESSORY_ITEMS.find((a) => a.id === inv.equippedAccessoryId) ?? null;
  const equippedTrinket = TRINKET_ITEMS.find((t) => t.id === inv.equippedTrinketId) ?? null;
  const currentRace = RACES.find((r) => r.id === inv.raceId) ?? RACES[0];
  const auraMeta = getAuraSkinMeta(hud.auraSkin);
  const dragonPal = getDragonChromaticPalette(hud.auraSkin);
  const bonuses = computeBuildBonuses(inv);

  const storedFruitIds = useMemo(() => {
    const keys = new Set<string>([...hud.storedFruits, ...Object.keys(inv.storedFruitCounts)]);
    return Array.from(keys).filter((id) => {
      const f = getFruitById(id);
      if (!f) return false;
      const cnt = inv.storedFruitCounts[id] ?? (hud.storedFruits.includes(id) ? 1 : 0);
      return cnt > 0 && matchFilter(f.name, f.viName, f.rarity);
    });
  }, [hud.storedFruits, inv.storedFruitCounts, q, rarityFilter]);

  const ownedSwords = SWORDS.filter(
    (s) => hud.unlockedSwords.includes(s.id) && matchFilter(s.name, s.name, s.price >= 500000 ? 'legendary' : s.price >= 10000 ? 'rare' : 'common'),
  );
  const ownedGuns = GUNS.filter(
    (g) => hud.unlockedGuns.includes(g.id) && matchFilter(g.name, g.name, g.price >= 50000 ? 'rare' : 'uncommon'),
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Inventory 5 Tab"
        className="relative w-full max-w-5xl h-[86vh] max-h-[760px] flex flex-col bg-[#f8fafc] text-slate-900 border-3 border-slate-900 rounded-2xl shadow-[0_8px_0_#0f172a] overflow-hidden"
      >
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#0f2f4f] text-white border-b-2 border-slate-900">
          <div>
            <h2 className="font-display text-lg font-extrabold leading-tight">Kho Đồ (Inventory)</h2>
            <p className="text-[11px] text-sky-200">
              Beli: {hud.adminCheats.infiniteBeli ? '$∞' : `$${formatBeli(hud.beli)}`} · Fruit Storage: <strong>{inv.fruitStorageCap}/{MAX_FRUIT_STORAGE_CAP}</strong> mỗi loại
            </p>
          </div>

          <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm vật phẩm..."
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-600 text-xs font-bold text-white placeholder:text-slate-400 outline-none focus:border-amber-400"
              />
            </div>
            <button
              type="button"
              aria-label="Đóng cửa sổ"
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-red-600 text-white flex items-center justify-center border border-white/20 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Rarity Filter Strip */}
        <div className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 border-b border-slate-200 overflow-x-auto">
          <span className="text-[10px] font-extrabold uppercase text-slate-500 mr-1 shrink-0">Độ hiếm:</span>
          {RARITY_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRarityFilter(opt.id)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold border shrink-0 cursor-pointer ${
                rarityFilter === opt.id
                  ? 'bg-slate-900 text-amber-300 border-slate-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-slate-500'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Main 5-Tab Layout: Left Rail + Content */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0">
          {/* Left Rail */}
          <nav
            aria-label="Danh mục Inventory"
            className="flex md:flex-col gap-1.5 p-2.5 bg-slate-200/75 border-b md:border-b-0 md:border-r-2 border-slate-300 overflow-x-auto md:w-[168px] shrink-0"
          >
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border-2 text-left cursor-pointer shrink-0 transition-colors ${
                    active
                      ? 'bg-[#0f2f4f] text-amber-300 border-slate-900 shadow-[0_2px_0_#0f172a]'
                      : 'bg-white text-slate-800 border-slate-300 hover:border-slate-500'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold leading-tight">{t.label}</div>
                    <div className={`text-[10px] font-bold ${active ? 'text-sky-200' : 'text-slate-500'}`}>{t.sub}</div>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Content Area */}
          <div className="flex-1 p-4 overflow-y-auto space-y-5">
            {/* TAB 1: BACKPACK (Balo: Swords, Guns, Gear, Consumables) */}
            {tab === 'backpack' && (
              <>
                <section>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                    Kiếm & Súng đã sở hữu (Tối đa 1 bản / loại)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {ownedSwords.map((s) => (
                      <div
                        key={s.id}
                        className={`p-2.5 rounded-xl border-2 flex items-center justify-between gap-2 ${
                          hud.swordId === s.id ? 'bg-amber-50 border-amber-500' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate">{s.name}</div>
                          <div className="text-[10px] font-bold text-slate-500">Kiếm · ST gốc {s.baseDamage} · x1</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => props.onBuySword(s.id)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold border cursor-pointer shrink-0 ${
                            hud.swordId === s.id
                              ? 'bg-emerald-600 text-white border-emerald-900'
                              : 'bg-amber-400 text-slate-950 border-slate-900'
                          }`}
                        >
                          {hud.swordId === s.id ? 'Đang dùng' : 'Cầm'}
                        </button>
                      </div>
                    ))}
                    {ownedGuns.map((g) => (
                      <div
                        key={g.id}
                        className={`p-2.5 rounded-xl border-2 flex items-center justify-between gap-2 ${
                          hud.gunId === g.id ? 'bg-amber-50 border-amber-500' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate">{g.name}</div>
                          <div className="text-[10px] font-bold text-slate-500">Súng · ST gốc {g.baseDamage} · x1</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => props.onBuyGun(g.id)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold border cursor-pointer shrink-0 ${
                            hud.gunId === g.id
                              ? 'bg-emerald-600 text-white border-emerald-900'
                              : 'bg-amber-400 text-slate-950 border-slate-900'
                          }`}
                        >
                          {hud.gunId === g.id ? 'Đang dùng' : 'Cầm'}
                        </button>
                      </div>
                    ))}
                    {ownedSwords.length === 0 && ownedGuns.length === 0 && (
                      <p className="col-span-full text-xs text-slate-500">Chưa có kiếm hoặc súng. Mua tại NPC trên đảo hoặc mở từ Admin Panel.</p>
                    )}
                  </div>
                </section>

                <section>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                    Dụng cụ (Gear — Cần câu cá)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {GEAR_ITEMS.filter((i) => (inv.gearCounts[i.id] ?? 0) > 0 && matchFilter(i.name, i.viName, i.rarity)).map((item) => (
                      <ItemCard key={item.id} item={item} count={inv.gearCounts[item.id]} />
                    ))}
                  </div>
                </section>

                <section>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                    Vật phẩm tiêu hao (Consumables)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {CONSUMABLE_ITEMS.filter((i) => (inv.consumableCounts[i.id] ?? 0) > 0 && matchFilter(i.name, i.viName, i.rarity)).map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        count={inv.consumableCounts[item.id]}
                        actionLabel="Sử dụng ngay"
                        onAction={() => props.onUseConsumable(item.id)}
                      />
                    ))}
                  </div>
                </section>
              </>
            )}

            {/* TAB 2: TREASURE (Kho báu: Physical Fruits + Fruit Storage + Premium) */}
            {tab === 'treasure' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-amber-50 border-2 border-amber-400">
                  <div>
                    <div className="text-xs font-extrabold text-amber-950">
                      Giới hạn kho Trái Ác Quỷ: {inv.fruitStorageCap} / {MAX_FRUIT_STORAGE_CAP} trái mỗi loại
                    </div>
                    <p className="text-[11px] text-amber-900/80">
                      Mặc định chỉ cất được 1 trái mỗi loại. Mua +1 Fruit Storage để chứa trùng (cộng dồn tối đa 999).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => props.onUpgradeFruitStorage(1)}
                    className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs border-2 border-slate-900 flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+1 Storage ({hud.adminCheats.infiniteBeli ? 'Miễn phí' : `$${formatBeli(FRUIT_STORAGE_COST)}`})</span>
                  </button>
                </div>

                <section>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                    Trái Ác Quỷ vật lý trong kho ({storedFruitIds.length}/{FRUITS.length})
                  </h3>
                  {storedFruitIds.length === 0 ? (
                    <p className="text-xs text-slate-500 p-3 rounded-xl bg-slate-100 border border-dashed border-slate-400">
                      Chưa có trái nào trong kho. Quay Gacha hoặc nhặt dưới gốc cây!
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                      {storedFruitIds.map((fid) => {
                        const f = getFruitById(fid);
                        if (!f) return null;
                        const cnt = inv.storedFruitCounts[fid] ?? (hud.storedFruits.includes(fid) ? 1 : 0);
                        return (
                          <div key={fid} className="p-2.5 rounded-xl border-2 border-slate-800 bg-white flex flex-col items-center gap-2">
                            <div className="relative">
                              <FruitArtwork fruitId={f.id} size={60} />
                              <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded bg-slate-950 text-amber-300 text-[9px] font-extrabold font-mono-num">
                                {cnt}/{inv.fruitStorageCap}
                              </span>
                            </div>
                            <div className="text-center">
                              <div className="text-xs font-extrabold">{f.name}</div>
                              <div className="text-[10px] font-bold" style={{ color: FRUIT_RARITY_META[f.rarity].color }}>
                                {FRUIT_RARITY_META[f.rarity].label}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => props.onEquipFruit(f.id)}
                              className="w-full py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-[11px] border border-slate-900 cursor-pointer"
                            >
                              Ăn trái này
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                    Premium (Scrolls, Quà sự kiện & Trái vĩnh viễn)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {PREMIUM_ITEMS.filter((i) => (inv.premiumCounts[i.id] ?? 0) > 0 && matchFilter(i.name, i.viName, i.rarity)).map((item) => (
                      <ItemCard key={item.id} item={item} count={inv.premiumCounts[item.id]} />
                    ))}
                  </div>
                </section>
              </>
            )}

            {/* TAB 3: WARDROBE (Tủ đồ: Accessories, Trinkets, Dragon Variant, Aura Skin, Race, Outfits) */}
            {tab === 'wardrobe' && (
              <>
                <section className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-white border-2 border-slate-300">
                    <div className="text-xs font-extrabold text-slate-800 mb-2">Biến thể Rồng (Dragon Rework)</div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => props.onSetDragonVariant('eastern')}
                        className={`p-2 rounded-xl border-2 text-left cursor-pointer ${
                          inv.dragonVariant === 'eastern'
                            ? 'bg-red-600 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-800 border-slate-300'
                        }`}
                      >
                        <div className="text-xs font-extrabold">Phương Đông</div>
                        <div className="text-[10px] opacity-85">Rồng dài, mây sấm</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onSetDragonVariant('western')}
                        className={`p-2 rounded-xl border-2 text-left cursor-pointer ${
                          inv.dragonVariant === 'western'
                            ? 'bg-red-600 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-800 border-slate-300'
                        }`}
                      >
                        <div className="text-xs font-extrabold">Phương Tây</div>
                        <div className="text-[10px] opacity-85">Cánh dơi lớn, 4 chân</div>
                      </button>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white border-2 border-slate-300">
                    <div className="text-xs font-extrabold text-slate-800 mb-2">
                      Màu Haki / Chromatic Skin Rồng: <span style={{ color: dragonPal.primary }}>{dragonPal.label}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {AURA_SKINS.map((sk) => (
                        <button
                          key={sk.id}
                          type="button"
                          onClick={() => props.onSetAuraSkin(sk.id)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border-2 flex items-center gap-1.5 cursor-pointer ${
                            hud.auraSkin === sk.id
                              ? 'bg-slate-900 text-amber-300 border-amber-400'
                              : 'bg-slate-100 text-slate-800 border-slate-300'
                          }`}
                        >
                          <span className="w-3 h-3 rounded-full border border-slate-950" style={{ backgroundColor: sk.color }} />
                          <span>{sk.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                <section>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                    Phụ kiện (Accessories — Duy nhất 1 bản / loại)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {ACCESSORY_ITEMS.filter((i) => inv.unlockedAccessories.includes(i.id) && matchFilter(i.name, i.viName, i.rarity)).map((item) => {
                      const eq = inv.equippedAccessoryId === item.id;
                      return (
                        <ItemCard
                          key={item.id}
                          item={item}
                          equipped={eq}
                          actionLabel={eq ? 'Đang mặc (Tháo)' : 'Trang bị'}
                          onAction={() => props.onEquipAccessory(eq ? null : item.id)}
                        />
                      );
                    })}
                  </div>
                </section>

                <section>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                    Đồ trang sức (Trinkets)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {TRINKET_ITEMS.filter((i) => inv.unlockedTrinkets.includes(i.id) && matchFilter(i.name, i.viName, i.rarity)).map((item) => {
                      const eq = inv.equippedTrinketId === item.id;
                      return (
                        <ItemCard
                          key={item.id}
                          item={item}
                          equipped={eq}
                          actionLabel={eq ? 'Đang đeo (Tháo)' : 'Đeo ngay'}
                          onAction={() => props.onEquipTrinket(eq ? null : item.id)}
                        />
                      );
                    })}
                  </div>
                </section>

                <section>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                    Chủng tộc & Ngoại hình (Races / Outfits)
                  </h3>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {RACES.map((r) => {
                      const unlocked = inv.unlockedRaces.includes(r.id);
                      const eq = inv.raceId === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => props.onSetRace(r.id)}
                          className={`px-3 py-1.5 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${
                            eq
                              ? 'bg-slate-900 text-amber-300 border-amber-400'
                              : unlocked
                                ? 'bg-white text-slate-800 border-slate-300 hover:border-slate-600'
                                : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                          }`}
                        >
                          {r.name} ({r.viName}){!unlocked ? ' 🔒' : ''}
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {OUTFIT_ITEMS.filter((o) => inv.unlockedOutfits.includes(o.id)).map((item) => (
                      <ItemCard key={item.id} item={item} equipped={inv.outfitId === item.id} />
                    ))}
                  </div>
                </section>
              </>
            )}

            {/* TAB 4: STASH (Kho chứa: Usables/Bait, Materials, Fish) */}
            {tab === 'stash' && (
              <>
                <section>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">Mồi câu (Usables)</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {USABLE_ITEMS.filter((i) => (inv.usableCounts[i.id] ?? 0) > 0 && matchFilter(i.name, i.viName, i.rarity)).map((item) => (
                      <ItemCard key={item.id} item={item} count={inv.usableCounts[item.id]} />
                    ))}
                  </div>
                </section>
                <section>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                    Nguyên liệu chế tạo & Plastic Fruits (Materials)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {MATERIAL_ITEMS.filter((i) => (inv.materialCounts[i.id] ?? 0) > 0 && matchFilter(i.name, i.viName, i.rarity)).map((item) => (
                      <ItemCard key={item.id} item={item} count={inv.materialCounts[item.id]} />
                    ))}
                  </div>
                </section>
                <section>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">Cá câu được (Fish)</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {FISH_ITEMS.filter((i) => (inv.fishCounts[i.id] ?? 0) > 0 && matchFilter(i.name, i.viName, i.rarity)).map((item) => (
                      <ItemCard key={item.id} item={item} count={inv.fishCounts[item.id]} />
                    ))}
                  </div>
                </section>
              </>
            )}

            {/* TAB 5: BUILD (Full equipped loadout summary) */}
            {tab === 'build' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-white border-2 border-slate-900">
                    <div className="text-[10px] font-extrabold uppercase text-slate-500">Võ thuật (Melee)</div>
                    <div className="font-display text-base font-extrabold mt-0.5">{equippedMelee.name}</div>
                    <div className="text-xs text-slate-600">Mastery: {Math.floor(hud.mastery[equippedMelee.id] ?? 1)}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border-2 border-slate-900">
                    <div className="text-[10px] font-extrabold uppercase text-slate-500">Kiếm (Sword)</div>
                    <div className="font-display text-base font-extrabold mt-0.5">{equippedSword?.name ?? 'Chưa trang bị'}</div>
                    <div className="text-xs text-slate-600">
                      {equippedSword ? `ST gốc ${equippedSword.baseDamage}` : 'Mua tại NPC Kiếm'}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border-2 border-slate-900">
                    <div className="text-[10px] font-extrabold uppercase text-slate-500">Súng (Gun)</div>
                    <div className="font-display text-base font-extrabold mt-0.5">{equippedGun?.name ?? 'Chưa trang bị'}</div>
                    <div className="text-xs text-slate-600">
                      {equippedGun ? `ST gốc ${equippedGun.baseDamage}` : 'Mua tại NPC Súng'}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border-2 border-slate-900 flex items-center gap-3">
                    {equippedFruit && <FruitArtwork fruitId={equippedFruit.id} size={48} />}
                    <div className="min-w-0">
                      <div className="text-[10px] font-extrabold uppercase text-slate-500">Trái Ác Quỷ (Fruit)</div>
                      <div className="font-display text-base font-extrabold truncate">{equippedFruit?.name ?? 'Chưa có'}</div>
                      <div className="text-xs text-slate-600">
                        {equippedFruit ? `M.${Math.floor(hud.mastery[equippedFruit.id] ?? 1)}` : 'Có thể bơi an toàn'}
                      </div>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border-2 border-slate-900">
                    <div className="text-[10px] font-extrabold uppercase text-slate-500">Phụ kiện & Trang sức</div>
                    <div className="text-sm font-extrabold mt-0.5">{equippedAcc?.name ?? 'Không có'}</div>
                    <div className="text-xs text-slate-600">Trang sức: {equippedTrinket?.name ?? 'Không có'}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border-2 border-slate-900">
                    <div className="text-[10px] font-extrabold uppercase text-slate-500">Chủng tộc · Haki · Rồng</div>
                    <div className="text-sm font-extrabold mt-0.5">{currentRace.name} ({currentRace.viName})</div>
                    <div className="text-xs text-slate-600">
                      Haki: {auraMeta.label} · Rồng: {inv.dragonVariant === 'eastern' ? 'Phương Đông' : 'Phương Tây'}
                    </div>
                  </div>
                </div>

                {/* Bonus Summary Bar */}
                <div className="p-4 rounded-2xl bg-[#0f2f4f] text-white border-2 border-slate-900">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300 mb-3">
                    <Sparkles className="w-4 h-4" />
                    <span>Tổng Chỉ Số Cộng Thêm Từ Build (Phụ kiện + Trang sức + Chủng tộc)</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                    <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-700">
                      <div className="text-[10px] text-slate-400 font-bold uppercase">HP Cộng</div>
                      <div className="font-mono-num text-lg font-extrabold text-emerald-400">+{bonuses.hp}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-700">
                      <div className="text-[10px] text-slate-400 font-bold uppercase">Energy Cộng</div>
                      <div className="font-mono-num text-lg font-extrabold text-sky-400">+{bonuses.energy}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-700">
                      <div className="text-[10px] text-slate-400 font-bold uppercase">Sát thương</div>
                      <div className="font-mono-num text-lg font-extrabold text-amber-300">+{bonuses.damagePct}%</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-700">
                      <div className="text-[10px] text-slate-400 font-bold uppercase">Tốc độ</div>
                      <div className="font-mono-num text-lg font-extrabold text-cyan-300">+{bonuses.speedPct}%</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
