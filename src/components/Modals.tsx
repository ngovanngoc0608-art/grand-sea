import { X } from 'lucide-react';
import {
  FRUITS,
  FRUIT_RARITY_META,
  GUNS,
  HAKI_COSTS,
  ISLANDS,
  MELEES,
  QUESTS,
  SWORDS,
  WORLD_SIZE,
  getFruitById,
  getIslandById,
  getMeleeById,
} from '../game/data';
import { AURA_SKINS, formatBeli, getAuraSkinMeta, getGachaCost } from '../game/rules';
import type { ActiveModal, AuraSkinId, FruitDef, HudSnapshot, MeleeDef, PlayerSaveData } from '../game/types';
import { FruitArtwork } from './FruitArtwork';
import { SeaMapShapes } from './SeaMapShapes';

interface ModalsProps {
  modal: ActiveModal;
  hud: HudSnapshot;
  lastGachaFruit: FruitDef | null;
  onClose: () => void;
  onAddStat: (stat: keyof PlayerSaveData['stats'], amt: number) => void;
  onResetStats: () => void;
  onAcceptQuest: (questId: string) => void;
  onBuyFruit: (fruitId: string) => void;
  onEquipFruit: (fruitId: string) => void;
  onRollGacha: () => void;
  onRemoveFruit: () => void;
  onBuySword: (swordId: string) => void;
  onBuyGun: (gunId: string) => void;
  onBuyMelee: (meleeId: MeleeDef['id']) => void;
  onUnlockAdvancedCombat: () => void;
  onBuyHaki: (kind: 'airJump' | 'aura' | 'instinct') => void;
  onSetAuraSkin: (skin: AuraSkinId) => void;
  onSetRespawn: (islandId: string) => void;
  onWarpIsland: (islandId: string) => void;
}

function ModalShell({
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-2xl',
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative w-full ${maxWidth} max-h-[86vh] flex flex-col bg-[#f8fafc] text-slate-900 border-3 border-slate-900 rounded-2xl shadow-[0_8px_0_#0f172a] overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-3.5 bg-[#0f2f4f] text-white border-b-2 border-slate-900">
          <div>
            <h2 className="font-display text-lg font-extrabold leading-tight">{title}</h2>
            {subtitle && <p className="text-xs text-sky-200 mt-0.5">{subtitle}</p>}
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
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

function formatCountdown(targetMs: number): string {
  const diff = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
  const h = Math.floor(diff / 3600);
  const m = Math.floor((diff % 3600) / 60);
  const s = diff % 60;
  return `${h}g ${String(m).padStart(2, '0')}p ${String(s).padStart(2, '0')}s`;
}

export function Modals(props: ModalsProps) {
  const { modal, hud, onClose } = props;
  if (!modal) return null;

  // 1. STATS MENU (5 Stats)
  if (modal.type === 'stats') {
    const rows: { key: keyof PlayerSaveData['stats']; label: string; desc: string; color: string }[] = [
      { key: 'melee', label: 'Melee (Cận chiến)', desc: 'Tăng sát thương võ & Energy tối đa', color: '#f97316' },
      { key: 'defense', label: 'Defense (Phòng thủ)', desc: 'Tăng Máu (HP) tối đa', color: '#16a34a' },
      { key: 'sword', label: 'Sword (Kiếm)', desc: 'Tăng sát thương tất cả Kiếm', color: '#0284c7' },
      { key: 'gun', label: 'Gun (Súng)', desc: 'Tăng sát thương Súng', color: '#64748b' },
      { key: 'fruit', label: 'Blox Fruit (Trái Ác Quỷ)', desc: 'Tăng sát thương kỹ năng Trái Ác Quỷ', color: '#7c3aed' },
    ];
    return (
      <ModalShell
        title="Bảng Chỉ Số (Stats)"
        subtitle={`Điểm tiềm năng còn lại: ${hud.statPoints} · Mỗi lần lên cấp nhận +3 điểm`}
        onClose={onClose}
        maxWidth="max-w-lg"
      >
        <div className="space-y-3">
          <div className="text-xs text-slate-600 font-medium pb-2 border-b border-slate-200">
            Mẹo Blox Fruits: Nên dồn điểm vào Melee, Defense và 1 chỉ số sát thương chính (Blox Fruit hoặc Sword).
          </div>
          {rows.map((row) => (
            <div key={row.key} className="flex items-center justify-between gap-3 py-2 border-b border-slate-200 last:border-b-0">
              <div>
                <div className="font-extrabold text-sm" style={{ color: row.color }}>{row.label}</div>
                <div className="text-xs text-slate-500">{row.desc}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono-num text-lg font-extrabold w-10 text-right">{hud.stats[row.key]}</span>
                <button
                  type="button"
                  disabled={hud.statPoints < 1}
                  onClick={() => props.onAddStat(row.key, 1)}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:bg-slate-200 disabled:text-slate-400 text-slate-950 font-extrabold text-xs border border-slate-900 cursor-pointer"
                >
                  +1
                </button>
                <button
                  type="button"
                  disabled={hud.statPoints < 5}
                  onClick={() => props.onAddStat(row.key, 5)}
                  className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-xs border border-slate-900 cursor-pointer"
                >
                  +5
                </button>
              </div>
            </div>
          ))}
          <div className="pt-3 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600">Level {hud.level} · HP {hud.maxHp} · EN {hud.maxEnergy}</span>
            <button
              type="button"
              onClick={props.onResetStats}
              className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold border border-slate-400 cursor-pointer"
            >
              Đặt lại điểm
            </button>
          </div>

          <div className="pt-3 mt-1 border-t-2 border-slate-200 space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Haki & Ngoại Trang Aura</div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-100 border border-slate-300">
                <div className="font-extrabold text-slate-900">Aura (Haki Vũ Trang)</div>
                <div className="font-mono-num text-[11px] font-bold text-slate-700 mt-0.5">
                  {hud.hasAura ? `Stage ${hud.auraStage}/5 · ${hud.auraXp} XP` : 'Chưa mở khóa'}
                </div>
                <div className="text-[11px] text-slate-500">
                  Giảm sát thương: {hud.hasAura ? `-${Math.round(hud.auraDmgReduction * 100)}%` : '0%'}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-100 border border-slate-300">
                <div className="font-extrabold text-slate-900">Instinct (Quan Sát)</div>
                <div className="font-mono-num text-[11px] font-bold text-indigo-700 mt-0.5">
                  {hud.hasInstinct ? `Lv.${hud.instinctLevel}/7 · ${hud.instinctXp} XP` : 'Chưa mở khóa'}
                </div>
                <div className="text-[11px] text-slate-500">
                  {hud.instinctBrokenSec > 0
                    ? `Vỡ Haki: ${hud.instinctBrokenSec}s`
                    : `Né: ${hud.instinctDodgesLeft}/${hud.instinctMaxDodges} lượt`}
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 mb-1.5">
                <span>Màu Aura (thẩm mỹ)</span>
                <span className="text-slate-900">{getAuraSkinMeta(hud.auraSkin).label}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {AURA_SKINS.map((skin) => {
                  const selected = hud.auraSkin === skin.id;
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      title={skin.label}
                      onClick={() => props.onSetAuraSkin(skin.id)}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border-2 text-[11px] font-bold cursor-pointer ${
                        selected ? 'border-slate-950 bg-amber-100 text-slate-950' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-500'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-slate-900"
                        style={{ backgroundColor: skin.color, boxShadow: `inset 0 0 0 1px ${skin.rim}` }}
                      />
                      <span>{skin.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </ModalShell>
    );
  }

  // 2. INVENTORY / BAG
  if (modal.type === 'inventory') {
    const equippedFruit = getFruitById(hud.fruitId);
    return (
      <ModalShell
        title="Túi Đồ & Trái Ác Quỷ"
        subtitle={`Beli: $${formatBeli(hud.beli)} · Bounty: ${formatBeli(hud.bounty)}`}
        onClose={onClose}
      >
        <div className="space-y-5">
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">Trái đang ăn</h3>
            {equippedFruit ? (
              <div className="flex items-center gap-4 p-3 rounded-xl border-2 border-slate-900 bg-white">
                <FruitArtwork fruitId={equippedFruit.id} size={72} />
                <div className="flex-1 min-w-0">
                  <div className="font-display font-extrabold text-base">
                    {equippedFruit.name} ({equippedFruit.viName})
                  </div>
                  <div className="text-xs font-bold text-slate-500">
                    {FRUIT_RARITY_META[equippedFruit.rarity].label} · Mastery: {Math.floor(hud.mastery[equippedFruit.id] ?? 1)}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{equippedFruit.passive}</p>
                </div>
              </div>
            ) : (
              <div className="text-sm text-slate-600 p-3 rounded-xl border border-dashed border-slate-400 bg-slate-100">
                Bạn chưa ăn Trái Ác Quỷ nào (có thể bơi an toàn dưới nước).
              </div>
            )}
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
              Trái Ác Quỷ đã cất ({hud.storedFruits.length})
            </h3>
            {hud.storedFruits.length === 0 ? (
              <p className="text-xs text-slate-500">Chưa có trái nào trong kho. Quay Gacha hoặc nhặt dưới gốc cây!</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {hud.storedFruits.map((fid) => {
                  const f = getFruitById(fid);
                  if (!f) return null;
                  return (
                    <div key={fid} className="p-2.5 rounded-xl border-2 border-slate-800 bg-white flex flex-col items-center gap-2">
                      <FruitArtwork fruitId={f.id} size={64} />
                      <div className="text-center">
                        <div className="text-xs font-extrabold">{f.name}</div>
                        <div className="text-[11px] font-bold" style={{ color: FRUIT_RARITY_META[f.rarity].color }}>
                          {FRUIT_RARITY_META[f.rarity].label}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => props.onEquipFruit(f.id)}
                        className="w-full py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs border border-slate-900 cursor-pointer"
                      >
                        Ăn trái này
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">Võ thuật & Haki đã học</h3>
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              {hud.unlockedMelees.map((mid) => (
                <button
                  key={mid}
                  type="button"
                  onClick={() => props.onBuyMelee(mid)}
                  className={`px-3 py-1.5 rounded-lg border border-slate-900 cursor-pointer ${
                    hud.meleeId === mid ? 'bg-amber-400 text-slate-950' : 'bg-white text-slate-800'
                  }`}
                >
                  {getMeleeById(mid).name}
                </button>
              ))}
              {hud.hasAirJump && <span className="px-3 py-1.5 rounded-lg bg-sky-100 text-sky-900 border border-sky-300">Air Jump</span>}
              {hud.hasAura && <span className="px-3 py-1.5 rounded-lg bg-slate-900 text-white">Aura (Haki Vũ Trang)</span>}
              {hud.hasInstinct && <span className="px-3 py-1.5 rounded-lg bg-indigo-100 text-indigo-900 border border-indigo-300">Instinct (Quan Sát)</span>}
            </div>
          </div>
        </div>
      </ModalShell>
    );
  }

  // 3. FULL 17-ZONE SEA 1 WORLD MAP
  if (modal.type === 'map' || modal.type === 'warp') {
    const isWarp = modal.type === 'warp';
    return (
      <ModalShell
        title={isWarp ? 'World Warp — Chọn Đảo Dịch Chuyển' : 'Bản Đồ Quần Đảo Sea 1 (17 Khu Vực)'}
        subtitle={
          isWarp
            ? 'Kỹ năng C của Trái Portal — nhấn vào bất kỳ hòn đảo nào để dịch chuyển tức thời!'
            : 'Chấm đỏ là vị trí hiện tại của bạn · Chấm vàng là Boss · Ô hồng là Trái Ác Quỷ rụng'
        }
        onClose={onClose}
        maxWidth="max-w-4xl"
      >
        <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-4 items-start">
          <div className="relative aspect-square w-full rounded-xl overflow-hidden border-2 border-slate-900 bg-[#0d6fb2]">
            <svg viewBox={`0 0 ${WORLD_SIZE} ${WORLD_SIZE}`} className="w-full h-full">
              <SeaMapShapes
                currentIslandId={hud.currentIslandId}
                showLabels
                interactive={isWarp}
                onSelectIsland={props.onWarpIsland}
              />
              {hud.bossPositions.filter((b) => b.alive).map((b) => (
                <circle key={b.id} cx={b.x} cy={b.y} r="145" fill="#f59e0b" stroke="#0f172a" strokeWidth="65" />
              ))}
              {hud.dropPositions.map((d, idx) => (
                <rect key={idx} x={d.x - 125} y={d.y - 125} width="250" height="250" fill="#ec4899" stroke="#fff" strokeWidth="50" />
              ))}
              <circle cx={hud.playerX} cy={hud.playerY} r="215" fill="#ef4444" stroke="#ffffff" strokeWidth="95" />
            </svg>
          </div>

          <div className="space-y-1.5 max-h-[430px] overflow-y-auto pr-1">
            {ISLANDS.map((isl) => {
              const isHere = hud.currentIslandId === isl.id;
              return (
                <div
                  key={isl.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs ${
                    isHere ? 'bg-amber-100 border-amber-500 font-extrabold' : 'bg-white border-slate-200'
                  }`}
                >
                  <div>
                    <div className="font-bold text-slate-900">{isl.viName}</div>
                    <div className="text-[11px] text-slate-500">
                      {isl.isHub ? 'Trung chuyển / Hồi sinh' : `Lv. ${isl.levelRange[0]}–${isl.levelRange[1]}`}
                    </div>
                  </div>
                  {isWarp ? (
                    <button
                      type="button"
                      onClick={() => props.onWarpIsland(isl.id)}
                      className="px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-bold cursor-pointer"
                    >
                      Bay tới
                    </button>
                  ) : isHere ? (
                    <span className="text-[11px] font-extrabold text-amber-800">Đang ở đây</span>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </ModalShell>
    );
  }

  // 4. QUEST GIVER
  if (modal.type === 'quest') {
    const isl = getIslandById(modal.islandId);
    const quests = QUESTS.filter((q) => q.islandId === modal.islandId);
    return (
      <ModalShell
        title={`Nhiệm vụ tại ${isl.viName}`}
        subtitle={`Cấp hiện tại của bạn: Lv.${hud.level}`}
        onClose={onClose}
        maxWidth="max-w-lg"
      >
        <div className="space-y-3">
          {quests.length === 0 ? (
            <p className="text-sm text-slate-600">Đảo này không có nhiệm vụ cày cấp chính.</p>
          ) : (
            quests.map((q) => {
              const canTake = hud.level >= q.minLevel;
              const isActive = hud.activeQuest?.questId === q.id;
              return (
                <div key={q.id} className="p-3.5 rounded-xl border-2 border-slate-800 bg-white flex items-center justify-between gap-3">
                  <div>
                    <div className="font-extrabold text-sm">{q.title}</div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Yêu cầu Lv.{q.minLevel} · Thưởng {formatBeli(q.rewardExp)} EXP · ${formatBeli(q.rewardBeli)} Beli
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canTake || isActive}
                    onClick={() => props.onAcceptQuest(q.id)}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-200 disabled:text-slate-500 text-white font-extrabold text-xs border border-slate-900 cursor-pointer whitespace-nowrap"
                  >
                    {isActive ? 'Đang làm' : canTake ? 'Nhận' : `Lv.${q.minLevel}`}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </ModalShell>
    );
  }

  // 5. BLOX FRUIT DEALER SHOP
  if (modal.type === 'fruit_dealer') {
    const stockIds = hud.activeFruitStock.fruitIds;
    return (
      <ModalShell
        title="Blox Fruit Dealer — Cửa Hàng Trái Ác Quỷ"
        subtitle={`Làm mới kho mỗi 4 tiếng (Còn ${formatCountdown(hud.activeFruitStock.refreshAtMs)}) · Beli của bạn: $${formatBeli(hud.beli)}`}
        onClose={onClose}
        maxWidth="max-w-4xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {FRUITS.map((fruit) => {
            const inStock = stockIds.includes(fruit.id);
            const rarity = FRUIT_RARITY_META[fruit.rarity];
            const equipped = hud.fruitId === fruit.id;
            const affordable = hud.beli >= fruit.price;
            return (
              <div
                key={fruit.id}
                className={`p-3 rounded-xl border-2 flex flex-col gap-2.5 ${inStock ? 'bg-white border-slate-900' : 'bg-slate-100 border-slate-300 opacity-80'}`}
              >
                <div className="flex items-start gap-3">
                  <FruitArtwork fruitId={fruit.id} size={68} />
                  <div className="min-w-0 flex-1">
                    <div className="font-display font-extrabold text-sm leading-tight">
                      {fruit.name} ({fruit.viName})
                    </div>
                    <div className="text-[11px] font-bold mt-0.5" style={{ color: rarity.color }}>
                      {rarity.label} · {fruit.type === 'elemental' ? 'Logia' : fruit.type === 'beast' ? 'Zoan' : 'Paramecia'}
                    </div>
                    <div className="font-mono-num text-xs font-extrabold text-emerald-700 mt-1">
                      ${formatBeli(fruit.price)}
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-slate-600 line-clamp-2">
                  Chiêu: {fruit.skills.map((s) => `[${s.key}] ${s.name}`).join(' · ')}
                </div>
                <button
                  type="button"
                  disabled={!inStock || equipped || !affordable}
                  onClick={() => props.onBuyFruit(fruit.id)}
                  className="w-full py-2 rounded-lg font-extrabold text-xs border border-slate-900 cursor-pointer disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 bg-amber-400 hover:bg-amber-300 text-slate-950"
                >
                  {equipped ? 'Đang sử dụng' : !inStock ? 'Hết hàng đợt này' : !affordable ? 'Không đủ Beli' : `Mua $${formatBeli(fruit.price)}`}
                </button>
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  // 6. BLOX FRUIT GACHA (Random càng xịn tỉ lệ càng thấp)
  if (modal.type === 'fruit_gacha') {
    const cost = getGachaCost(hud.level);
    const totalW = FRUITS.reduce((s, f) => s + f.gachaWeight, 0);
    return (
      <ModalShell
        title="Blox Fruit Gacha (Random Trái Ác Quỷ)"
        subtitle={`Trái càng hiếm tỉ lệ ra càng thấp · Giá quay theo cấp: $${formatBeli(cost)}`}
        onClose={onClose}
        maxWidth="max-w-2xl"
      >
        <div className="flex flex-col items-center gap-4">
          {props.lastGachaFruit ? (
            <div className="flex items-center gap-4 p-4 rounded-2xl border-2 border-slate-900 bg-amber-50 w-full">
              <FruitArtwork fruitId={props.lastGachaFruit.id} size={88} />
              <div className="flex-1">
                <div className="text-xs font-extrabold uppercase text-amber-700">Kết quả vừa quay trúng!</div>
                <div className="font-display text-xl font-extrabold">
                  {props.lastGachaFruit.name} ({props.lastGachaFruit.viName})
                </div>
                <div className="text-xs font-bold" style={{ color: FRUIT_RARITY_META[props.lastGachaFruit.rarity].color }}>
                  {FRUIT_RARITY_META[props.lastGachaFruit.rarity].label}
                </div>
                <button
                  type="button"
                  onClick={() => props.onEquipFruit(props.lastGachaFruit!.id)}
                  className="mt-2 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs border border-slate-900 cursor-pointer"
                >
                  Ăn ngay trái này
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-4 text-sm text-slate-600">
              Thử vận may! Trái quay trúng sẽ được cất vào Túi đồ [I] để bạn ăn bất cứ lúc nào.
            </div>
          )}

          <button
            type="button"
            disabled={hud.beli < cost || hud.gachaCooldownSec > 0}
            onClick={props.onRollGacha}
            className="px-8 py-3 rounded-xl bg-[#f59e0b] hover:bg-[#fbbf24] disabled:bg-slate-200 disabled:text-slate-500 text-slate-950 font-extrabold text-sm border-2 border-slate-900 shadow-[0_4px_0_#78350f] cursor-pointer"
          >
            {hud.gachaCooldownSec > 0
              ? `Đợi ${hud.gachaCooldownSec}s...`
              : `Random Trái Ác Quỷ ($${formatBeli(cost)})`}
          </button>

          <div className="w-full pt-3 border-t border-slate-200">
            <div className="text-xs font-extrabold uppercase text-slate-500 mb-2">Tỉ lệ rơi</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {FRUITS.map((f) => (
                <div key={f.id} className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white border border-slate-200">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <FruitArtwork fruitId={f.id} size={24} />
                    <span className="font-bold truncate">{f.name}</span>
                  </div>
                  <span className="font-mono-num text-[11px] font-bold" style={{ color: FRUIT_RARITY_META[f.rarity].color }}>
                    {((f.gachaWeight / totalW) * 100).toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </ModalShell>
    );
  }

  // 7. SWORD DEALER
  if (modal.type === 'sword_dealer') {
    return (
      <ModalShell title="Thợ Rèn Kiếm" subtitle={`Beli hiện có: $${formatBeli(hud.beli)}`} onClose={onClose} maxWidth="max-w-lg">
        <div className="space-y-3">
          {SWORDS.map((sw) => {
            const owned = hud.unlockedSwords.includes(sw.id);
            const active = hud.swordId === sw.id;
            return (
              <div key={sw.id} className="p-3.5 rounded-xl border-2 border-slate-800 bg-white flex items-center justify-between gap-3">
                <div>
                  <div className="font-extrabold text-sm">{sw.name}</div>
                  <div className="text-xs text-slate-600">Sát thương cơ bản: {sw.baseDamage} · Chiêu: {sw.skills.map((s) => s.name).join(', ')}</div>
                </div>
                <button
                  type="button"
                  onClick={() => props.onBuySword(sw.id)}
                  className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs border border-slate-900 cursor-pointer whitespace-nowrap"
                >
                  {active ? 'Đang cầm' : owned ? 'Trang bị' : `$${formatBeli(sw.price)}`}
                </button>
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  // 8. GUN DEALER
  if (modal.type === 'gun_dealer') {
    return (
      <ModalShell title="Cửa Hàng Súng" subtitle={`Beli hiện có: $${formatBeli(hud.beli)}`} onClose={onClose} maxWidth="max-w-lg">
        <div className="space-y-3">
          {GUNS.map((g) => {
            const owned = hud.unlockedGuns.includes(g.id);
            const active = hud.gunId === g.id;
            return (
              <div key={g.id} className="p-3.5 rounded-xl border-2 border-slate-800 bg-white flex items-center justify-between gap-3">
                <div>
                  <div className="font-extrabold text-sm">{g.name}</div>
                  <div className="text-xs text-slate-600">Sát thương cơ bản: {g.baseDamage} · Tầm bắn: {g.range}</div>
                </div>
                <button
                  type="button"
                  onClick={() => props.onBuyGun(g.id)}
                  className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs border border-slate-900 cursor-pointer whitespace-nowrap"
                >
                  {active ? 'Đang cầm' : owned ? 'Trang bị' : `$${formatBeli(g.price)}`}
                </button>
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  // 9. MELEE TEACHER (Dark Step, Electric, Water Kung Fu)
  if (modal.type === 'melee_teacher') {
    const melee = MELEES.find((m) => m.id === modal.meleeId)!;
    const owned = hud.unlockedMelees.includes(melee.id);
    const active = hud.meleeId === melee.id;
    return (
      <ModalShell title={`Học Võ: ${melee.name} (${melee.viName})`} subtitle={`Beli hiện có: $${formatBeli(hud.beli)}`} onClose={onClose} maxWidth="max-w-lg">
        <div className="space-y-4">
          <p className="text-xs text-slate-600">{melee.unlockHint}</p>
          <div className="space-y-1.5">
            {melee.skills.map((sk) => (
              <div key={sk.key} className="flex items-center justify-between px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs">
                <span className="font-bold">[{sk.key}] {sk.name}</span>
                <span className="text-slate-500">Mastery {sk.masteryReq}</span>
              </div>
            ))}
          </div>
          <button
            type="button"
            disabled={!owned && hud.beli < melee.price}
            onClick={() => props.onBuyMelee(melee.id)}
            className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-200 disabled:text-slate-500 text-slate-950 font-extrabold text-sm border-2 border-slate-900 cursor-pointer"
          >
            {active ? 'Đang sử dụng' : owned ? 'Trang bị võ này' : `Học ngay ($${formatBeli(melee.price)} Beli)`}
          </button>
        </div>
      </ModalShell>
    );
  }

  // 10. HAKI TEACHER (Air Jump, Aura, Instinct)
  if (modal.type === 'haki_teacher') {
    const items: { key: 'airJump' | 'aura' | 'instinct'; name: string; desc: string; owned: boolean; cost: number }[] = [
      { key: 'airJump', name: 'Air Jump (Nhảy trên không)', desc: 'Nhấn Space nhiều lần để bay nhảy giữa không trung', owned: hud.hasAirJump, cost: HAKI_COSTS.airJump },
      {
        key: 'aura',
        name: 'Aura (Haki Vũ Trang - Phím J)',
        desc: 'Stage 0–5 (tới Full Body -30% sát thương nhận). Buff Võ, Kiếm, Súng & trái Dough; xuyên Logia.',
        owned: hud.hasAura,
        cost: HAKI_COSTS.aura,
      },
      {
        key: 'instinct',
        name: 'Instinct (Haki Quan Sát - Phím K / E)',
        desc: 'Lv.1–7 (2–8 lượt né). Quái thường tốn 0.5, Boss tốn 1.0, hồi 1 lượt/30s. Bị đánh khi giữ chiêu sẽ Vỡ Haki.',
        owned: hud.hasInstinct,
        cost: HAKI_COSTS.instinct,
      },
    ];
    return (
      <ModalShell title="Ability Teacher — Kỹ Năng Haki" subtitle={`Beli hiện có: $${formatBeli(hud.beli)}`} onClose={onClose} maxWidth="max-w-lg">
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.key} className="p-3.5 rounded-xl border-2 border-slate-800 bg-white flex items-center justify-between gap-3">
              <div>
                <div className="font-extrabold text-sm">{item.name}</div>
                <div className="text-xs text-slate-600">{item.desc}</div>
              </div>
              <button
                type="button"
                disabled={item.owned || hud.beli < item.cost}
                onClick={() => props.onBuyHaki(item.key)}
                className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-slate-200 disabled:text-slate-500 text-white font-extrabold text-xs border border-slate-900 cursor-pointer whitespace-nowrap"
              >
                {item.owned ? 'Đã học' : `$${formatBeli(item.cost)}`}
              </button>
            </div>
          ))}

          {hud.hasAura && (
            <div className="p-3 rounded-xl border-2 border-slate-300 bg-slate-100 space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold text-slate-800">
                <span>Tiến độ Aura: Stage {hud.auraStage}/5 ({hud.auraXp} XP)</span>
                <span className="text-emerald-700">Giảm {Math.round(hud.auraDmgReduction * 100)}% ST</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {AURA_SKINS.map((skin) => (
                  <button
                    key={skin.id}
                    type="button"
                    onClick={() => props.onSetAuraSkin(skin.id)}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                      hud.auraSkin === skin.id ? 'border-slate-950 bg-amber-100 text-slate-950' : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-slate-900"
                      style={{ backgroundColor: skin.color, boxShadow: `inset 0 0 0 1px ${skin.rim}` }}
                    />
                    {skin.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </ModalShell>
    );
  }

  // 11. SECRETS MASTER (Advanced Combat)
  if (modal.type === 'secrets_master') {
    const canUnlock = hud.level >= 295;
    return (
      <ModalShell title="Secrets Master — Advanced Combat" subtitle="Bí mật lớn nhất tại Thị Trấn Trung Tâm (Middle Town)" onClose={onClose} maxWidth="max-w-md">
        <div className="space-y-4 text-sm text-slate-700">
          <p>Đạt cấp <strong>295+</strong> để mở khóa bản nâng cấp huyền thoại <strong>Advanced Combat</strong> với sát thương và tầm đánh vượt trội.</p>
          <button
            type="button"
            disabled={!canUnlock}
            onClick={props.onUnlockAdvancedCombat}
            className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-200 disabled:text-slate-500 text-slate-950 font-extrabold border-2 border-slate-900 cursor-pointer"
          >
            {hud.secretsSolved ? 'Đã mở khóa — Trang bị ngay' : canUnlock ? 'Mở khóa Advanced Combat' : `Cần cấp 295 (Hiện tại: Lv.${hud.level})`}
          </button>
        </div>
      </ModalShell>
    );
  }

  // 12. REMOVE FRUIT (Prison)
  if (modal.type === 'remove_fruit') {
    return (
      <ModalShell title="Remove Blox Fruit" subtitle="Xóa năng lực Trái Ác Quỷ để bơi an toàn trở lại" onClose={onClose} maxWidth="max-w-md">
        <div className="space-y-4 text-sm text-slate-700">
          <p>Chi phí: <strong>$50,000 Beli</strong>. Trái Ác Quỷ đang ăn sẽ biến mất vĩnh viễn.</p>
          <button
            type="button"
            disabled={!hud.fruitId || hud.beli < 50000}
            onClick={props.onRemoveFruit}
            className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-500 disabled:bg-slate-200 disabled:text-slate-500 text-white font-extrabold border-2 border-slate-900 cursor-pointer"
          >
            Xóa Trái Ác Quỷ ($50,000)
          </button>
        </div>
      </ModalShell>
    );
  }

  // 13. SET RESPAWN POINT
  if (modal.type === 'respawn_set') {
    const isl = getIslandById(modal.islandId);
    return (
      <ModalShell title="Điểm Hồi Sinh" subtitle={isl.viName} onClose={onClose} maxWidth="max-w-md">
        <div className="space-y-4 text-sm text-slate-700">
          <p>Đặt <strong>{isl.viName}</strong> làm điểm hồi sinh mặc định khi bạn bị hạ gục hoặc đuối nước.</p>
          <button
            type="button"
            onClick={() => props.onSetRespawn(modal.islandId)}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold border-2 border-slate-900 cursor-pointer"
          >
            Lưu điểm hồi sinh tại đây
          </button>
        </div>
      </ModalShell>
    );
  }

  return null;
}
