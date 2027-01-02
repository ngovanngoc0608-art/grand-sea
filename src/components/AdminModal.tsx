import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crown,
  Eye,
  EyeOff,
  Flame,
  Lock,
  MapPin,
  Search,
  Shield,
  Skull,
  Sparkles,
  Trash2,
  Unlock,
  X,
  Zap,
} from 'lucide-react';
import { ADMIN_MAX_LEVEL, ADMIN_MAX_STAT_VALUE, hasAnyAdminCheatActive, verifyAdminPasscode } from '../game/adminHelpers';
import { FRUITS, FRUIT_RARITY_META, ISLANDS, getFruitById } from '../game/data';
import { AURA_SKINS, formatBeli } from '../game/rules';
import type { AdminCheatState, AuraSkinId, Faction, FruitRarity, HudSnapshot } from '../game/types';
import { FruitArtwork } from './FruitArtwork';

export interface AdminActions {
  setCheat: <K extends keyof AdminCheatState>(key: K, value: boolean) => void;
  maxLevel: () => void;
  addLevels: (delta: number) => void;
  maxStats: () => void;
  addBeli: (amount: number) => void;
  addBounty: (amount: number) => void;
  fullHeal: () => void;
  equipAnyFruit: (fruitId: string) => void;
  storeAllFruits: () => void;
  removeFruitFree: () => void;
  unlockAllGear: () => void;
  unlockAllHaki: () => void;
  setAuraSkin: (skin: AuraSkinId) => void;
  setFaction: (faction: Faction) => void;
  warpToIsland: (islandId: string) => void;
  teleportToBoss: (bossUid: string) => void;
  respawnAllBosses: () => void;
  killNearbyEnemies: () => void;
  spawnFruitDropHere: (fruitId?: string) => void;
  setDragonVariant: (variant: 'eastern' | 'western') => void;
  fillFury: () => void;
  upgradeFruitStorage: (delta: number) => void;
  unlockAllInventory: () => void;
}

interface AdminModalProps {
  open: boolean;
  unlocked: boolean;
  hud: HudSnapshot;
  actions: AdminActions;
  onUnlock: () => void;
  onLock: () => void;
  onClose: () => void;
}

type AdminTab = 'cheats' | 'fruits' | 'teleport';

const TOGGLE_ITEMS: {
  key: keyof AdminCheatState;
  label: string;
  desc: string;
  activeCls: string;
}[] = [
  {
    key: 'infiniteHp',
    label: 'Vô hạn Máu (God Mode)',
    desc: 'Miễn sát thương quái, Boss & nước biển',
    activeCls: 'bg-emerald-600 text-white border-emerald-900',
  },
  {
    key: 'infiniteEnergy',
    label: 'Vô hạn Năng lượng & Nộ',
    desc: 'Dùng chiêu, bay, lướt & biến hình không tốn EN',
    activeCls: 'bg-sky-600 text-white border-sky-900',
  },
  {
    key: 'infiniteBeli',
    label: 'Vô hạn Tiền (Beli)',
    desc: 'Mua shop, Gacha, thuyền & Haki không tốn Beli',
    activeCls: 'bg-amber-500 text-slate-950 border-amber-900',
  },
  {
    key: 'noCooldown',
    label: 'Không hồi chiêu',
    desc: 'Xả chiêu Z/X/C/V/F, lướt & Gacha liên tục',
    activeCls: 'bg-violet-600 text-white border-violet-900',
  },
  {
    key: 'speedBoost',
    label: 'Siêu tốc độ (x2.2)',
    desc: 'Tăng tốc chạy, bay & thuyền trên toàn bản đồ',
    activeCls: 'bg-cyan-600 text-white border-cyan-900',
  },
  {
    key: 'unlockAllMastery',
    label: 'Mở khóa mọi chiêu',
    desc: 'Bỏ qua yêu cầu Mastery cho mọi trái & vũ khí',
    activeCls: 'bg-rose-600 text-white border-rose-900',
  },
];

const RARITY_FILTERS: { id: 'all' | FruitRarity; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'mythical', label: 'Mythical' },
  { id: 'legendary', label: 'Legendary' },
  { id: 'rare', label: 'Rare' },
  { id: 'uncommon', label: 'Uncommon' },
  { id: 'common', label: 'Common' },
];

export function AdminModal({ open, unlocked, hud, actions, onUnlock, onLock, onClose }: AdminModalProps) {
  const [passcode, setPasscode] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<AdminTab>('cheats');
  const [fruitSearch, setFruitSearch] = useState('');
  const [rarityFilter, setRarityFilter] = useState<'all' | FruitRarity>('all');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open && !unlocked) {
      setPasscode('');
      setError(null);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open, unlocked]);

  const filteredFruits = useMemo(() => {
    const q = fruitSearch.trim().toLowerCase();
    return FRUITS.filter((f) => {
      if (rarityFilter !== 'all' && f.rarity !== rarityFilter) return false;
      if (!q) return true;
      return f.name.toLowerCase().includes(q) || f.viName.toLowerCase().includes(q) || f.id.toLowerCase().includes(q);
    });
  }, [fruitSearch, rarityFilter]);

  if (!open) return null;

  const activeFruit = getFruitById(hud.fruitId);
  const anyActive = hasAnyAdminCheatActive(hud.adminCheats);
  const aliveBosses = hud.bossPositions.filter((b) => b.alive);
  const deadBossCount = hud.bossPositions.length - aliveBosses.length;

  const handleSubmitPass = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyAdminPasscode(passcode)) {
      setError(null);
      setPasscode('');
      onUnlock();
    } else {
      setError('Mật mã không đúng. Vui lòng thử lại.');
      setPasscode('');
      inputRef.current?.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Admin Panel"
        className={`relative w-full ${unlocked ? 'max-w-3xl' : 'max-w-sm'} max-h-[88vh] flex flex-col bg-[#f8fafc] text-slate-900 border-3 border-slate-900 rounded-2xl shadow-[0_8px_0_#0f172a] overflow-hidden`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-[#0f2f4f] text-white border-b-2 border-slate-900">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 border-2 border-slate-950 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-extrabold leading-tight flex items-center gap-2">
                <span>Admin Panel</span>
                {unlocked && anyActive && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-extrabold uppercase">
                    Đang bật
                  </span>
                )}
              </h2>
              <p className="text-xs text-sky-200 truncate">
                {unlocked
                  ? `Lv.${hud.level} · ${hud.adminCheats.infiniteBeli ? '∞ Beli' : `$${formatBeli(hud.beli)}`} · ${activeFruit ? activeFruit.name : 'Chưa có trái'}`
                  : 'Nhập mật mã quản trị viên để mở khóa'}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Đóng Admin Panel"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-red-600 text-white flex items-center justify-center border border-white/20 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Locked Passcode Gate */}
        {!unlocked ? (
          <form onSubmit={handleSubmitPass} className="p-5 flex flex-col gap-3.5">
            <div className="flex flex-col items-center text-center py-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-200 border-2 border-slate-900 flex items-center justify-center mb-2.5">
                <Lock className="w-6 h-6 text-slate-800" />
              </div>
              <p className="text-sm font-bold text-slate-800">Khu vực quản trị Sea 1</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Mở khóa Max Level, vô hạn máu/năng lượng/tiền, chọn trái ác quỷ & dịch chuyển.
              </p>
            </div>

            <div>
              <label htmlFor="admin-passcode-input" className="block text-xs font-extrabold text-slate-700 mb-1">
                Mật mã Admin
              </label>
              <div className="relative">
                <input
                  ref={inputRef}
                  id="admin-passcode-input"
                  type={showPass ? 'text' : 'password'}
                  inputMode="numeric"
                  autoComplete="off"
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Nhập mật mã..."
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-white border-2 border-slate-900 text-sm font-extrabold font-mono-num tracking-widest text-slate-900 outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  aria-label={showPass ? 'Ẩn mật mã' : 'Hiện mật mã'}
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {error && <p className="mt-1.5 text-xs font-bold text-red-600">{error}</p>}
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm border-2 border-slate-900 shadow-[0_3px_0_#78350f] active:translate-y-[1px] cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Unlock className="w-4 h-4" />
              <span>Mở khóa Admin Panel</span>
            </button>
          </form>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="grid grid-cols-3 gap-1.5 px-4 pt-3 pb-2 bg-slate-100 border-b-2 border-slate-200">
              <button
                type="button"
                onClick={() => setTab('cheats')}
                className={`py-2 px-3 rounded-xl text-xs font-extrabold border-2 flex items-center justify-center gap-1.5 cursor-pointer ${
                  tab === 'cheats'
                    ? 'bg-[#0f2f4f] text-amber-300 border-slate-900 shadow-[0_2px_0_#0f172a]'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-slate-500'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Tự động & Chỉ số</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('fruits')}
                className={`py-2 px-3 rounded-xl text-xs font-extrabold border-2 flex items-center justify-center gap-1.5 cursor-pointer ${
                  tab === 'fruits'
                    ? 'bg-[#0f2f4f] text-amber-300 border-slate-900 shadow-[0_2px_0_#0f172a]'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-slate-500'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Trái Ác Quỷ ({FRUITS.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('teleport')}
                className={`py-2 px-3 rounded-xl text-xs font-extrabold border-2 flex items-center justify-center gap-1.5 cursor-pointer ${
                  tab === 'teleport'
                    ? 'bg-[#0f2f4f] text-amber-300 border-slate-900 shadow-[0_2px_0_#0f172a]'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-slate-500'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Dịch chuyển ({ISLANDS.length})</span>
              </button>
            </div>

            {/* Body */}
            <div className="p-4 overflow-y-auto flex-1 space-y-4">
              {tab === 'cheats' && (
                <>
                  {/* Toggles */}
                  <section>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                      Bật / Tắt Chế Độ Admin
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {TOGGLE_ITEMS.map((item) => {
                        const on = hud.adminCheats[item.key];
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => actions.setCheat(item.key, !on)}
                            className={`flex items-center justify-between gap-2 p-3 rounded-xl border-2 text-left cursor-pointer transition-colors ${
                              on
                                ? item.activeCls
                                : 'bg-white text-slate-800 border-slate-300 hover:border-slate-500'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold leading-tight">{item.label}</div>
                              <div className={`text-[11px] mt-0.5 ${on ? 'text-white/90' : 'text-slate-500'}`}>
                                {item.desc}
                              </div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border shrink-0 ${
                                on
                                  ? 'bg-slate-950/25 border-white/40 text-white'
                                  : 'bg-slate-100 border-slate-300 text-slate-600'
                              }`}
                            >
                              {on ? 'BẬT' : 'TẮT'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Quick Power Actions */}
                  <section>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                      Lệnh Nâng Nhanh
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button
                        type="button"
                        onClick={actions.maxLevel}
                        className="p-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs border-2 border-slate-900 shadow-[0_2px_0_#78350f] cursor-pointer"
                      >
                        Max Level {ADMIN_MAX_LEVEL}
                      </button>
                      <button
                        type="button"
                        onClick={() => actions.addLevels(100)}
                        className="p-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-extrabold text-xs border-2 border-amber-700 cursor-pointer"
                      >
                        +100 Level
                      </button>
                      <button
                        type="button"
                        onClick={actions.maxStats}
                        className="p-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-extrabold text-xs border-2 border-slate-900 shadow-[0_2px_0_#0f172a] cursor-pointer"
                      >
                        Max Chỉ số ({ADMIN_MAX_STAT_VALUE})
                      </button>
                      <button
                        type="button"
                        onClick={actions.fullHeal}
                        className="p-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold text-xs border-2 border-slate-900 shadow-[0_2px_0_#0f172a] cursor-pointer"
                      >
                        Hồi đầy HP/EN/Nộ
                      </button>
                      <button
                        type="button"
                        onClick={() => actions.addBeli(50_000_000)}
                        className="p-2.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-950 font-extrabold text-xs border-2 border-emerald-700 cursor-pointer"
                      >
                        +$50M Beli
                      </button>
                      <button
                        type="button"
                        onClick={() => actions.addBounty(10_000_000)}
                        className="p-2.5 rounded-xl bg-orange-100 hover:bg-orange-200 text-orange-950 font-extrabold text-xs border-2 border-orange-700 cursor-pointer"
                      >
                        +10M Bounty
                      </button>
                      <button
                        type="button"
                        onClick={actions.unlockAllHaki}
                        className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs border-2 border-slate-900 cursor-pointer"
                      >
                        Full Haki & Air Jump
                      </button>
                      <button
                        type="button"
                        onClick={actions.unlockAllGear}
                        className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-extrabold text-xs border-2 border-slate-950 cursor-pointer"
                      >
                        Mở Full Võ/Kiếm/Súng
                      </button>
                    </div>
                  </section>

                  {/* Faction & Aura Skins */}
                  <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-white border-2 border-slate-200">
                      <div className="text-xs font-extrabold text-slate-700 mb-2">Phe phái</div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => actions.setFaction('pirate')}
                          className={`py-1.5 rounded-lg text-xs font-extrabold border-2 cursor-pointer ${
                            hud.faction === 'pirate'
                              ? 'bg-red-600 text-white border-slate-900'
                              : 'bg-slate-100 text-slate-700 border-slate-300 hover:border-slate-500'
                          }`}
                        >
                          Hải Tặc
                        </button>
                        <button
                          type="button"
                          onClick={() => actions.setFaction('marine')}
                          className={`py-1.5 rounded-lg text-xs font-extrabold border-2 cursor-pointer ${
                            hud.faction === 'marine'
                              ? 'bg-sky-600 text-white border-slate-900'
                              : 'bg-slate-100 text-slate-700 border-slate-300 hover:border-slate-500'
                          }`}
                        >
                          Hải Quân
                        </button>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-white border-2 border-slate-200">
                      <div className="text-xs font-extrabold text-slate-700 mb-2">Màu Haki (Aura Skin)</div>
                      <div className="flex flex-wrap gap-1.5">
                        {AURA_SKINS.map((sk) => (
                          <button
                            key={sk.id}
                            type="button"
                            title={sk.label}
                            onClick={() => actions.setAuraSkin(sk.id)}
                            className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border-2 flex items-center gap-1 cursor-pointer ${
                              hud.auraSkin === sk.id
                                ? 'bg-slate-900 text-amber-300 border-amber-400'
                                : 'bg-slate-100 text-slate-800 border-slate-300 hover:border-slate-500'
                            }`}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-slate-950"
                              style={{ backgroundColor: sk.color }}
                            />
                            <span>{sk.label.split(' ')[0]}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>

                  {/* World quick tools */}
                  <section className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={actions.fillFury}
                      className="px-3 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-extrabold text-xs border-2 border-slate-900 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Flame className="w-3.5 h-3.5" />
                      <span>Đầy Nộ / 3 Đuôi (100%)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => actions.setDragonVariant(hud.dragonVariant === 'eastern' ? 'western' : 'eastern')}
                      className="px-3 py-2 rounded-xl bg-red-700 hover:bg-red-600 text-amber-200 font-extrabold text-xs border-2 border-slate-900 cursor-pointer"
                    >
                      Rồng: {hud.dragonVariant === 'eastern' ? 'Phương Đông ⇄' : 'Phương Tây ⇄'}
                    </button>
                    <button
                      type="button"
                      onClick={() => actions.upgradeFruitStorage(10)}
                      className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs border-2 border-slate-900 cursor-pointer"
                    >
                      +10 Fruit Storage ({hud.extendedInv.fruitStorageCap}/999)
                    </button>
                    <button
                      type="button"
                      onClick={actions.unlockAllInventory}
                      className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs border-2 border-slate-900 cursor-pointer"
                    >
                      Mở Full Tủ đồ / Phụ kiện
                    </button>
                    <button
                      type="button"
                      onClick={() => actions.spawnFruitDropHere()}
                      className="px-3 py-2 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-extrabold text-xs border-2 border-slate-900 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Thả Trái Ác Quỷ ngẫu nhiên cạnh bạn</span>
                    </button>
                    <button
                      type="button"
                      onClick={actions.killNearbyEnemies}
                      className="px-3 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-extrabold text-xs border-2 border-slate-900 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Skull className="w-3.5 h-3.5" />
                      <span>Hạ quái xung quanh (650px)</span>
                    </button>
                    <button
                      type="button"
                      onClick={actions.respawnAllBosses}
                      className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-extrabold text-xs border-2 border-slate-900 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span>Hồi sinh toàn bộ Boss{deadBossCount > 0 ? ` (${deadBossCount})` : ''}</span>
                    </button>
                  </section>
                </>
              )}

              {tab === 'fruits' && (
                <>
                  {/* Quick Fruit Actions & Search */}
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative flex-1 min-w-[180px]">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={fruitSearch}
                          onChange={(e) => setFruitSearch(e.target.value)}
                          placeholder="Tìm trái ác quỷ (vd: Dragon, Light, Kitsune...)"
                          className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border-2 border-slate-300 focus:border-slate-900 text-xs font-bold text-slate-900 outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={actions.storeAllFruits}
                        className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs border-2 border-slate-900 cursor-pointer"
                      >
                        Thêm tất cả vào túi
                      </button>
                      <button
                        type="button"
                        onClick={actions.removeFruitFree}
                        className="px-3 py-2 rounded-xl bg-red-100 hover:bg-red-200 text-red-800 font-extrabold text-xs border-2 border-red-400 flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa trái</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {RARITY_FILTERS.map((rf) => (
                        <button
                          key={rf.id}
                          type="button"
                          onClick={() => setRarityFilter(rf.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border cursor-pointer ${
                            rarityFilter === rf.id
                              ? 'bg-slate-900 text-amber-300 border-slate-900'
                              : 'bg-white text-slate-700 border-slate-300 hover:border-slate-500'
                          }`}
                        >
                          {rf.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Fruits Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {filteredFruits.map((f) => {
                      const equipped = hud.fruitId === f.id;
                      const rarity = FRUIT_RARITY_META[f.rarity];
                      return (
                        <div
                          key={f.id}
                          className={`flex items-center gap-2.5 p-2.5 rounded-xl border-2 ${
                            equipped ? 'bg-amber-50 border-amber-500' : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="w-12 h-12 rounded-lg overflow-hidden border border-slate-900/20 shrink-0 bg-slate-100 flex items-center justify-center">
                            <FruitArtwork fruitId={f.id} size={46} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-extrabold text-slate-900 truncate">{f.name}</div>
                            <div className="text-[10px] font-bold text-slate-500 truncate">{f.viName}</div>
                            <div className="flex items-center gap-1 mt-0.5">
                              <span
                                className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded text-white"
                                style={{ backgroundColor: rarity.color }}
                              >
                                {rarity.label}
                              </span>
                              <span className="text-[9px] font-bold text-slate-500 uppercase">
                                {f.type === 'elemental' ? 'Logia' : f.type === 'beast' ? 'Zoan' : 'Paramecia'}
                              </span>
                            </div>
                          </div>
                          <div className="flex flex-col gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => actions.equipAnyFruit(f.id)}
                              className={`px-2.5 py-1.5 rounded-lg text-[10px] font-extrabold border-2 cursor-pointer ${
                                equipped
                                  ? 'bg-emerald-600 text-white border-emerald-900'
                                  : 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-slate-900'
                              }`}
                            >
                              {equipped ? 'Đang dùng' : 'Dùng ngay'}
                            </button>
                            <button
                              type="button"
                              onClick={() => actions.spawnFruitDropHere(f.id)}
                              title={`Thả trái ${f.name} xuống đất cạnh bạn`}
                              className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[9px] font-bold border border-slate-300 cursor-pointer"
                            >
                              Thả cạnh
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    {filteredFruits.length === 0 && (
                      <div className="col-span-full py-8 text-center text-xs font-bold text-slate-500">
                        Không tìm thấy Trái Ác Quỷ phù hợp.
                      </div>
                    )}
                  </div>
                </>
              )}

              {tab === 'teleport' && (
                <>
                  {/* Sea 1 Islands */}
                  <section>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        Dịch chuyển đến 17 Đảo Sea 1
                      </h3>
                      <span className="text-[11px] font-bold text-slate-500">
                        Hiện tại: <strong className="text-slate-900">{hud.currentIslandName}</strong>
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {ISLANDS.map((isl) => {
                        const here = hud.currentIslandId === isl.id;
                        return (
                          <button
                            key={isl.id}
                            type="button"
                            onClick={() => {
                              actions.warpToIsland(isl.id);
                              onClose();
                            }}
                            className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border-2 text-left cursor-pointer ${
                              here
                                ? 'bg-sky-100 border-sky-600 text-sky-950'
                                : 'bg-white border-slate-200 hover:border-slate-900 text-slate-900'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold truncate">{isl.viName}</div>
                              <div className="text-[10px] font-bold text-slate-500 truncate">{isl.name}</div>
                            </div>
                            <span className="px-2 py-0.5 rounded-md bg-slate-900 text-amber-300 text-[10px] font-extrabold font-mono-num shrink-0">
                              Lv.{isl.levelRange[0]}-{isl.levelRange[1]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Boss Teleport */}
                  <section>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        Dịch chuyển tới Boss ({aliveBosses.length}/{hud.bossPositions.length} đang sống)
                      </h3>
                      <button
                        type="button"
                        onClick={actions.respawnAllBosses}
                        className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold border-2 border-slate-900 cursor-pointer"
                      >
                        Hồi sinh tất cả Boss
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {hud.bossPositions.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          disabled={!b.alive}
                          onClick={() => {
                            actions.teleportToBoss(b.id);
                            onClose();
                          }}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border-2 text-left text-xs font-extrabold ${
                            b.alive
                              ? 'bg-white hover:bg-amber-50 border-slate-300 hover:border-amber-600 text-slate-900 cursor-pointer'
                              : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          <span className="truncate">{b.name}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-extrabold shrink-0 ${
                              b.alive ? 'bg-red-100 text-red-700' : 'bg-slate-200 text-slate-500'
                            }`}
                          >
                            {b.alive ? 'Đến Boss' : 'Đã hạ'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                </>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-slate-100 border-t-2 border-slate-200">
              <div className="text-[11px] font-bold text-slate-600 truncate">
                Tọa độ: <span className="font-mono-num text-slate-900">{Math.round(hud.playerX)}, {Math.round(hud.playerY)}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onLock}
                  className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-900 font-extrabold text-xs border border-slate-400 flex items-center gap-1 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Khóa lại</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
