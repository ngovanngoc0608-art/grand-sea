import {
  Anchor,
  Backpack,
  BarChart3,
  Crown,
  Map as MapIcon,
  Pause,
  Save,
  ShieldCheck,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  WORLD_SIZE,
  getFruitById,
  getGunById,
  getMeleeById,
  getQuestById,
  getSwordById,
} from '../game/data';
import { hasAnyAdminCheatActive } from '../game/adminHelpers';
import { getKitsuneTailsCount } from '../game/inventoryData';
import { formatBeli, getAuraSkinMeta, getMasteryForFruitOrMelee } from '../game/rules';
import type { ActiveModal, DragonVariant, HudSnapshot, SkillKey, WeaponSlot } from '../game/types';
import { FruitArtwork } from './FruitArtwork';
import { SeaMapShapes } from './SeaMapShapes';

interface HUDProps {
  hud: HudSnapshot;
  onSelectSlot: (slot: WeaponSlot) => void;
  onSkillDown: (key: SkillKey) => void;
  onSkillUp: (key: SkillKey) => void;
  onSkillCancel: () => void;
  onToggleBoat: () => void;
  onToggleAura: () => void;
  onToggleInstinct: () => void;
  onInteract: () => void;
  onOpenModal: (modal: ActiveModal) => void;
  onSave: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  userName: string | null;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onOpenAdmin: () => void;
  onSetDragonVariant: (variant: DragonVariant) => void;
}

export function HUD({
  hud,
  onSelectSlot,
  onSkillDown,
  onSkillUp,
  onSkillCancel,
  onToggleBoat,
  onToggleAura,
  onToggleInstinct,
  onInteract,
  onOpenModal,
  onSave,
  onToggleMute,
  onPause,
  userName,
  onOpenAuth,
  onOpenAdmin,
  onSetDragonVariant,
}: HUDProps) {
  const fruit = getFruitById(hud.fruitId);
  const melee = getMeleeById(hud.meleeId);
  const sword = getSwordById(hud.swordId);
  const gun = getGunById(hud.gunId);
  const activeQuestDef = hud.activeQuest ? getQuestById(hud.activeQuest.questId) : null;

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const ghostPct = Math.max(0, Math.min(100, (hud.ghostHp / Math.max(1, hud.maxHp)) * 100));
  const enPct = Math.max(0, Math.min(100, (hud.energy / Math.max(1, hud.maxEnergy)) * 100));
  const expPct = Math.max(0, Math.min(100, (hud.exp / Math.max(1, hud.expToNext)) * 100));
  const furyPct = Math.max(0, Math.min(100, (hud.fury / Math.max(1, hud.maxFury)) * 100));

  // Skills for currently equipped weapon slot
  const activeSkills: { key: SkillKey; name: string; masteryReq: number; color: string }[] = (() => {
    if (hud.equippedSlot === 4 && fruit) {
      return fruit.skills.map((s) => ({ key: s.key, name: s.name, masteryReq: s.masteryReq, color: s.color }));
    }
    if (hud.equippedSlot === 2 && sword) {
      return sword.skills.map((s) => ({ key: s.key, name: s.name, masteryReq: s.masteryReq, color: s.color }));
    }
    if (hud.equippedSlot === 1) {
      return melee.skills.map((s) => ({ key: s.key, name: s.name, masteryReq: s.masteryReq, color: s.color }));
    }
    return [];
  })();

  const currentMasteryKey =
    hud.equippedSlot === 4 && fruit ? fruit.id :
    hud.equippedSlot === 2 && sword ? sword.id :
    melee.id;
  const currentMastery = Math.floor(getMasteryForFruitOrMelee(hud.mastery, currentMasteryKey));
  const auraSkinMeta = getAuraSkinMeta(hud.auraSkin);

  const mmSize = 152;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Top-Center: Boss Alert Bar */}
      {hud.bossAlert && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-[340px] max-w-[75vw] bg-slate-900/90 border-2 border-amber-400 rounded-xl px-4 py-2 shadow-lg">
          <div className="flex items-center justify-between text-xs font-extrabold text-amber-300 mb-1">
            <span>★ {hud.bossAlert.name}</span>
            <span className="font-mono-num">Lv.{hud.bossAlert.level}</span>
          </div>
          <div className="h-3 w-full bg-slate-800 rounded-md overflow-hidden border border-slate-950">
            <div
              className="h-full bg-amber-400 transition-all duration-100"
              style={{ width: `${Math.max(0, (hud.bossAlert.hp / Math.max(1, hud.bossAlert.maxHp)) * 100)}%` }}
            />
          </div>
          <div className="text-[11px] font-mono-num text-white/90 text-right mt-0.5">
            {formatBeli(hud.bossAlert.hp)} / {formatBeli(hud.bossAlert.maxHp)} HP
          </div>
        </div>
      )}

      {/* Top-Left: Current Island Location & Toast */}
      <div className="absolute top-3 left-3 flex flex-col gap-2 max-w-[290px]">
        <div className="bg-slate-900/82 border-2 border-slate-700/90 rounded-lg px-3 py-1.5 text-white shadow-md">
          <div className="text-[10px] font-bold text-sky-300 uppercase tracking-wider">
            {hud.faction === 'pirate' ? 'Hải Tặc' : 'Hải Quân'} · First Sea
          </div>
          <div className="text-xs font-extrabold truncate">{hud.currentIslandName}</div>
        </div>

        {/* Left Side Active Quest Tracker */}
        {hud.activeQuest && activeQuestDef && (
          <div className="bg-[#fef3c7]/95 border-2 border-[#78350f] rounded-xl px-3 py-2 text-slate-900 shadow-md">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800">Nhiệm vụ đang làm</div>
            <div className="text-xs font-extrabold mt-0.5">{activeQuestDef.title}</div>
            <div className="flex items-center justify-between text-[11px] font-bold mt-1">
              <span>{activeQuestDef.enemyLabel}</span>
              <span className="font-mono-num">{hud.activeQuest.progress}/{hud.activeQuest.requiredCount}</span>
            </div>
            <div className="h-2 bg-amber-900/20 rounded-full overflow-hidden mt-1">
              <div
                className="h-full bg-emerald-600 transition-all"
                style={{ width: `${(hud.activeQuest.progress / hud.activeQuest.requiredCount) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Top-Right: Minimap (17 Sea 1 Zones + Player Dot + Bosses) + Utility Icon Buttons */}
      <div className="absolute top-3 right-3 flex flex-col items-end gap-2 pointer-events-auto">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            title="Bản đồ thế giới (N)"
            aria-label="Mở bản đồ thế giới"
            onClick={(e) => { e.currentTarget.blur(); onOpenModal({ type: 'map' }); }}
            className="w-9 h-9 rounded-lg bg-slate-900/85 hover:bg-slate-800 text-sky-300 border-2 border-slate-600 flex items-center justify-center cursor-pointer"
          >
            <MapIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            title="Chỉ số (M)"
            aria-label="Mở bảng chỉ số"
            onClick={(e) => { e.currentTarget.blur(); onOpenModal({ type: 'stats' }); }}
            className="relative w-9 h-9 rounded-lg bg-slate-900/85 hover:bg-slate-800 text-amber-300 border-2 border-slate-600 flex items-center justify-center cursor-pointer"
          >
            <BarChart3 className="w-4 h-4" />
            {hud.statPoints > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-extrabold flex items-center justify-center border border-slate-950 font-mono-num">
                {hud.statPoints}
              </span>
            )}
          </button>
          <button
            type="button"
            tabIndex={-1}
            title="Túi đồ & Trái Ác Quỷ (I)"
            aria-label="Mở túi đồ"
            onClick={(e) => { e.currentTarget.blur(); onOpenModal({ type: 'inventory' }); }}
            className="w-9 h-9 rounded-lg bg-slate-900/85 hover:bg-slate-800 text-emerald-300 border-2 border-slate-600 flex items-center justify-center cursor-pointer"
          >
            <Backpack className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            title={userName ? `Tài khoản: ${userName}` : 'Đăng nhập / Đăng kí lưu đám mây'}
            aria-label={userName ? `Mở tài khoản ${userName}` : 'Đăng nhập hoặc đăng kí'}
            onClick={(e) => { e.currentTarget.blur(); onOpenAuth('login'); }}
            className={`relative w-9 h-9 rounded-lg border-2 flex items-center justify-center cursor-pointer ${
              userName
                ? 'bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-300'
                : 'bg-slate-900/85 hover:bg-slate-800 text-amber-300 border-slate-600'
            }`}
          >
            <User className="w-4 h-4" />
            {userName && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-300 border border-slate-950" />
            )}
          </button>
          <button
            type="button"
            tabIndex={-1}
            title="Lưu game"
            aria-label="Lưu game"
            onClick={(e) => { e.currentTarget.blur(); onSave(); }}
            className="w-9 h-9 rounded-lg bg-slate-900/85 hover:bg-slate-800 text-slate-100 border-2 border-slate-600 flex items-center justify-center cursor-pointer"
          >
            <Save className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            title="Bật/Tắt âm thanh"
            aria-label="Bật tắt âm thanh"
            onClick={(e) => { e.currentTarget.blur(); onToggleMute(); }}
            className="w-9 h-9 rounded-lg bg-slate-900/85 hover:bg-slate-800 text-slate-100 border-2 border-slate-600 flex items-center justify-center cursor-pointer"
          >
            {hud.muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            title="Admin Panel"
            aria-label="Mở Admin Panel"
            onClick={(e) => { e.currentTarget.blur(); onOpenAdmin(); }}
            className={`relative w-9 h-9 rounded-lg border-2 flex items-center justify-center cursor-pointer ${
              hasAnyAdminCheatActive(hud.adminCheats)
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-slate-950'
                : 'bg-slate-900/85 hover:bg-slate-800 text-amber-300 border-slate-600'
            }`}
          >
            <Crown className="w-4 h-4" />
            {hasAnyAdminCheatActive(hud.adminCheats) && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-slate-950" />
            )}
          </button>
          <button
            type="button"
            tabIndex={-1}
            title="Tạm dừng (P)"
            aria-label="Tạm dừng trò chơi"
            onClick={(e) => { e.currentTarget.blur(); onPause(); }}
            className="w-9 h-9 rounded-lg bg-slate-900/85 hover:bg-slate-800 text-slate-100 border-2 border-slate-600 flex items-center justify-center cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>

        {/* Clickable Sea 1 Minimap */}
        <button
          type="button"
          tabIndex={-1}
          aria-label="Bản đồ nhỏ Sea 1 — nhấn để mở rộng"
          onClick={(e) => { e.currentTarget.blur(); onOpenModal({ type: 'map' }); }}
          className="relative rounded-xl overflow-hidden border-2 border-slate-900 shadow-lg bg-[#0c6aa8] cursor-pointer"
          style={{ width: mmSize, height: mmSize }}
        >
          <svg viewBox={`0 0 ${WORLD_SIZE} ${WORLD_SIZE}`} className="w-full h-full">
            <SeaMapShapes currentIslandId={hud.currentIslandId} />
            {/* Boss markers */}
            {hud.bossPositions.filter((b) => b.alive).map((b) => (
              <circle key={b.id} cx={b.x} cy={b.y} r="185" fill="#f59e0b" stroke="#0f172a" strokeWidth="85" />
            ))}
            {/* Wild fruit drop markers */}
            {hud.dropPositions.map((d, idx) => (
              <rect key={idx} x={d.x - 150} y={d.y - 150} width="300" height="300" fill="#ec4899" stroke="#fff" strokeWidth="60" />
            ))}
            {/* Player small dot */}
            <circle cx={hud.playerX} cy={hud.playerY} r="280" fill="#ef4444" stroke="#ffffff" strokeWidth="120" />
          </svg>
          <span className="absolute bottom-1 right-1.5 text-[10px] font-extrabold text-white hud-outline">
            Bản đồ [N]
          </span>
        </button>
      </div>

      {/* Bottom-Left: Classic Blox Fruits Level / HP / Energy / Beli / Bounty */}
      <div className="absolute bottom-3 left-3 w-[250px] max-w-[44vw] flex flex-col gap-1.5">
        {/* Toast feedback above bars */}
        {hud.toast && (
          <div className="bg-slate-950/90 border border-amber-400/80 text-amber-100 text-xs font-semibold px-3 py-1.5 rounded-lg shadow-md">
            {hud.toast}
          </div>
        )}

        <div className="bg-slate-900/86 border-2 border-slate-950 rounded-xl px-3 py-2.5 shadow-lg text-white">
          <div className="flex items-baseline justify-between mb-1">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[11px] font-bold text-slate-300 uppercase">Lv.</span>
              <span className="font-display text-2xl font-extrabold leading-none font-mono-num text-amber-300">
                {hud.level}
              </span>
            </div>
            <span className="font-mono-num text-sm font-extrabold text-emerald-400">
              {hud.adminCheats.infiniteBeli ? '$∞' : `$${formatBeli(hud.beli)}`}
            </span>
          </div>

          {/* HP Bar (Green with trailing damage ghost) */}
          <div className="relative h-4 bg-slate-800 rounded-md overflow-hidden border border-slate-950 mb-1">
            <div className="absolute inset-y-0 left-0 bg-red-500/80 transition-all duration-300" style={{ width: `${ghostPct}%` }} />
            <div className="absolute inset-y-0 left-0 bg-emerald-500 transition-all duration-100" style={{ width: `${hpPct}%` }} />
            <span className="relative z-10 text-[10px] font-extrabold font-mono-num flex items-center justify-between px-1.5 h-full hud-outline">
              <span>HP</span>
              <span>{hud.adminCheats.infiniteHp ? '∞' : `${hud.hp}/${hud.maxHp}`}</span>
            </span>
          </div>

          {/* Energy Bar (Blue) */}
          <div className="relative h-3.5 bg-slate-800 rounded-md overflow-hidden border border-slate-950 mb-1">
            <div className="absolute inset-y-0 left-0 bg-sky-500 transition-all duration-100" style={{ width: `${enPct}%` }} />
            <span className="relative z-10 text-[10px] font-bold font-mono-num flex items-center justify-between px-1.5 h-full hud-outline">
              <span>EN</span>
              <span>{hud.adminCheats.infiniteEnergy ? '∞' : `${hud.energy}/${hud.maxEnergy}`}</span>
            </span>
          </div>

          {/* Fury Meter (Dragon Rework 2-Tier + East/West OR Kitsune 3-Tail Rainbow) */}
          {fruit?.hasFury && fruit.id === 'dragon' && (
            <div className="mb-1 space-y-1">
              <div className="relative h-3 bg-slate-800 rounded-md overflow-hidden border border-slate-950">
                <div
                  className="absolute inset-y-0 left-0 transition-all"
                  style={{
                    width: `${furyPct}%`,
                    background: furyPct >= 100 ? 'linear-gradient(90deg,#f97316,#ef4444)' : '#f97316',
                  }}
                />
                <span className="relative z-10 text-[9px] font-extrabold flex items-center justify-between px-1.5 h-full hud-outline">
                  <span>{furyPct >= 100 ? 'NỘ ĐỎ · FULL' : furyPct >= 40 ? 'NỘ CAM · LAI' : 'NỘ RỒNG'}</span>
                  <span className="font-mono-num">{Math.round(furyPct)}%</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-1 text-[9px] font-extrabold pointer-events-auto">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => { e.currentTarget.blur(); onSetDragonVariant('eastern'); }}
                  className={`flex-1 py-0.5 rounded border cursor-pointer ${
                    hud.dragonVariant === 'eastern'
                      ? 'bg-red-600 text-white border-amber-300'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  Đông
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => { e.currentTarget.blur(); onSetDragonVariant('western'); }}
                  className={`flex-1 py-0.5 rounded border cursor-pointer ${
                    hud.dragonVariant === 'western'
                      ? 'bg-red-600 text-white border-amber-300'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  Tây
                </button>
              </div>
            </div>
          )}

          {fruit?.hasFury && fruit.id === 'kitsune' && (() => {
            const tails = getKitsuneTailsCount(hud.fury);
            const fullRainbow = tails >= 3;
            return (
              <div className="mb-1 space-y-0.5">
                <div className="flex items-center gap-1">
                  {[1, 2, 3].map((idx) => {
                    const lit = tails >= idx;
                    return (
                      <div
                        key={idx}
                        className="flex-1 h-2.5 rounded-md border border-slate-950 overflow-hidden bg-slate-800"
                      >
                        <div
                          className="h-full transition-all"
                          style={{
                            width: lit ? '100%' : `${Math.max(0, Math.min(100, (hud.fury - (idx - 1) * 33.33) * 3))}%`,
                            background: fullRainbow
                              ? 'linear-gradient(90deg,#06b6d4,#8b5cf6,#ec4899,#facc15)'
                              : '#06b6d4',
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="text-[9px] font-extrabold flex items-center justify-between text-cyan-300">
                  <span>{fullRainbow ? 'CẦU VỒNG · ĐỦ 3 ĐUÔI' : 'ĐUÔI KITSUNE'}</span>
                  <span className="font-mono-num">{tails}/3</span>
                </div>
              </div>
            );
          })()}

          {fruit?.hasFury && fruit.id !== 'dragon' && fruit.id !== 'kitsune' && (
            <div className="relative h-2.5 bg-slate-800 rounded-md overflow-hidden border border-slate-950 mb-1">
              <div className="absolute inset-y-0 left-0 bg-orange-500 transition-all" style={{ width: `${furyPct}%` }} />
              <span className="sr-only">Fury {hud.fury}%</span>
            </div>
          )}

          {/* EXP Bar */}
          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mb-1">
            <div className="h-full bg-amber-300 transition-all" style={{ width: `${expPct}%` }} />
          </div>

          <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
            <span>Bounty: <strong className="text-white font-mono-num">{formatBeli(hud.bounty)}</strong></span>
            {hud.inWater && hud.fruitId && !hud.isFlying && !hud.inBoat && (
              <span className="text-red-400 font-extrabold">ĐUỐI NƯỚC!</span>
            )}
          </div>
        </div>
      </div>

      {/* Center-Bottom: Interact Prompt + Safe-Zone Notice + Hold-to-Charge Bar + Skill Slots (Z, X, C, V, F) + Weapon Hotbar (1–4) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 pointer-events-auto">
        {/* Contextual Interact Prompt */}
        {(hud.nearbyNpc || hud.nearbyFruitDrop || hud.nearbyChest) && (
          <button
            type="button"
            onClick={onInteract}
            className="px-4 py-1.5 rounded-lg bg-[#f59e0b] hover:bg-[#fbbf24] text-slate-950 font-extrabold text-xs border-2 border-slate-950 shadow-md cursor-pointer whitespace-nowrap"
          >
            {hud.nearbyFruitDrop
              ? `[E] Nhặt trái ${hud.nearbyFruitDrop.name}`
              : hud.nearbyChest
                ? '[E] Mở rương kho báu'
                : `[E] ${hud.nearbyNpc?.name} (${hud.nearbyNpc?.roleLabel})`}
          </button>
        )}

        {/* Safe-Zone Bottom Notice */}
        {hud.inSafeZone && (
          <div className="pointer-events-none flex items-center gap-1.5 px-3.5 py-1 rounded-lg bg-emerald-950/90 border-2 border-emerald-400 text-emerald-100 text-xs font-extrabold shadow-md whitespace-nowrap">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            <span>Bạn đang ở trong vùng an toàn</span>
          </div>
        )}

        {/* Hold-to-charge power gauge */}
        {hud.chargingSkill && (
          <div className="w-[240px] bg-slate-900/92 border-2 border-slate-950 rounded-lg px-2.5 py-1.5 shadow-lg">
            <div className="flex items-center justify-between text-[10px] font-extrabold text-white mb-1">
              <span className="truncate">
                [{hud.chargingSkill.key}] {hud.chargingSkill.label}
              </span>
              <span className="font-mono-num ml-2" style={{ color: hud.chargingSkill.color }}>
                {Math.round(hud.chargingSkill.ratio * 100)}%
              </span>
            </div>
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-950">
              <div
                className="h-full transition-all duration-75"
                style={{
                  width: `${Math.round(hud.chargingSkill.ratio * 100)}%`,
                  backgroundColor: hud.chargingSkill.color,
                }}
              />
            </div>
          </div>
        )}

        {/* Skill bar for equipped weapon/fruit */}
        {activeSkills.length > 0 && (
          <div className="flex items-center gap-1.5">
            {activeSkills.map((sk) => {
              const locked = !hud.adminCheats.unlockAllMastery && currentMastery < sk.masteryReq;
              const cd = hud.cooldowns[sk.key] ?? 0;
              const cdMax = Math.max(0.1, hud.cooldownMax[sk.key] ?? 1);
              const isChargingThis = hud.chargingSkill?.key === sk.key;
              return (
                <button
                  key={sk.key}
                  type="button"
                  tabIndex={-1}
                  title={`Giữ [${sk.key}] để tụ lực — ${sk.name} (Mastery ${sk.masteryReq})`}
                  onPointerDown={(e) => {
                    e.currentTarget.blur();
                    if (e.button === 0 || e.pointerType !== 'mouse') {
                      onSkillDown(sk.key);
                    }
                  }}
                  onPointerUp={() => onSkillUp(sk.key)}
                  onPointerLeave={() => {
                    if (isChargingThis) onSkillUp(sk.key);
                  }}
                  onPointerCancel={() => onSkillCancel()}
                  onContextMenu={(e) => e.preventDefault()}
                  className={`relative w-[68px] h-11 rounded-lg border-2 px-1 flex flex-col items-center justify-center overflow-hidden cursor-pointer touch-none ${
                    locked
                      ? 'bg-slate-900/80 border-slate-700 text-slate-400'
                      : isChargingThis
                        ? 'bg-slate-950 border-amber-300 text-white scale-105'
                        : 'bg-slate-900/90 border-slate-950 hover:border-amber-300 text-white'
                  }`}
                >
                  {cd > 0 && (
                    <div
                      className="absolute inset-x-0 bottom-0 bg-slate-950/75 pointer-events-none"
                      style={{ height: `${Math.min(100, (cd / cdMax) * 100)}%` }}
                    />
                  )}
                  <span className="relative z-10 text-[10px] font-extrabold leading-none" style={{ color: locked ? '#94a3b8' : sk.color }}>
                    [{sk.key}] {cd > 0 ? `${cd.toFixed(1)}s` : ''}
                  </span>
                  <span className="relative z-10 text-[9px] font-bold truncate max-w-full leading-tight mt-0.5">
                    {locked ? `M.${sk.masteryReq}` : sk.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Main Hotbar: 1 Melee, 2 Sword, 3 Gun, 4 Blox Fruit + Boat/Aura toggles */}
        <div className="flex items-center gap-1.5 bg-slate-900/86 border-2 border-slate-950 rounded-xl p-1.5 shadow-lg">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => { e.currentTarget.blur(); onSelectSlot(1); }}
            className={`px-2.5 h-11 rounded-lg border-2 flex flex-col items-center justify-center cursor-pointer min-w-[66px] ${
              hud.equippedSlot === 1 ? 'bg-amber-400 text-slate-950 border-slate-950' : 'bg-slate-800 text-white border-slate-700'
            }`}
          >
            <span className="text-[10px] font-extrabold">[1] Võ</span>
            <span className="text-[9px] font-bold truncate max-w-[64px]">{melee.name}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => { e.currentTarget.blur(); onSelectSlot(2); }}
            className={`px-2.5 h-11 rounded-lg border-2 flex flex-col items-center justify-center cursor-pointer min-w-[66px] ${
              hud.equippedSlot === 2 ? 'bg-amber-400 text-slate-950 border-slate-950' : sword ? 'bg-slate-800 text-white border-slate-700' : 'bg-slate-900 text-slate-500 border-slate-800'
            }`}
          >
            <span className="text-[10px] font-extrabold">[2] Kiếm</span>
            <span className="text-[9px] font-bold truncate max-w-[64px]">{sword ? sword.name : 'Trống'}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => { e.currentTarget.blur(); onSelectSlot(3); }}
            className={`px-2.5 h-11 rounded-lg border-2 flex flex-col items-center justify-center cursor-pointer min-w-[60px] ${
              hud.equippedSlot === 3 ? 'bg-amber-400 text-slate-950 border-slate-950' : gun ? 'bg-slate-800 text-white border-slate-700' : 'bg-slate-900 text-slate-500 border-slate-800'
            }`}
          >
            <span className="text-[10px] font-extrabold">[3] Súng</span>
            <span className="text-[9px] font-bold truncate max-w-[58px]">{gun ? gun.name : 'Trống'}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => { e.currentTarget.blur(); onSelectSlot(4); }}
            className={`px-2 h-11 rounded-lg border-2 flex items-center gap-1.5 cursor-pointer min-w-[82px] ${
              hud.equippedSlot === 4 ? 'bg-amber-400 text-slate-950 border-slate-950' : fruit ? 'bg-slate-800 text-white border-slate-700' : 'bg-slate-900 text-slate-500 border-slate-800'
            }`}
          >
            {fruit && <FruitArtwork fruitId={fruit.id} size={28} />}
            <div className="flex flex-col items-start">
              <span className="text-[10px] font-extrabold leading-none">[4] Trái</span>
              <span className="text-[9px] font-bold truncate max-w-[56px]">{fruit ? fruit.name : 'Chưa có'}</span>
            </div>
          </button>

          <div className="w-px h-7 bg-slate-700 mx-0.5" />

          <button
            type="button"
            tabIndex={-1}
            title={`Haki Vũ Trang / Aura (J)${hud.hasAura ? ` — Stage ${hud.auraStage}, giảm ${Math.round(hud.auraDmgReduction * 100)}% sát thương` : ''}`}
            onClick={(e) => { e.currentTarget.blur(); onToggleAura(); }}
            className={`px-2 h-11 rounded-lg border-2 flex flex-col items-center justify-center cursor-pointer whitespace-nowrap min-w-[66px] ${
              hud.auraOn ? 'bg-slate-950 text-white border-amber-300' : 'bg-slate-800 text-slate-200 border-slate-700'
            }`}
          >
            <span className="flex items-center gap-1 text-[10px] font-extrabold leading-none">
              <span
                className="w-2 h-2 rounded-full border border-white/70 shrink-0"
                style={{ backgroundColor: auraSkinMeta.color }}
              />
              [J] Haki
            </span>
            <span className="text-[9px] font-bold leading-tight mt-0.5 text-amber-300">
              {hud.hasAura ? `S.${hud.auraStage}${hud.auraOn ? ' BẬT' : ''}` : 'Chưa học'}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            title={`Haki Quan Sát / Instinct (K)${hud.hasInstinct ? ` — Lv.${hud.instinctLevel}, né ${hud.instinctDodgesLeft}/${hud.instinctMaxDodges}` : ''}`}
            onClick={(e) => { e.currentTarget.blur(); onToggleInstinct(); }}
            className={`px-2 h-11 rounded-lg border-2 flex flex-col items-center justify-center cursor-pointer whitespace-nowrap min-w-[74px] ${
              hud.instinctBrokenSec > 0
                ? 'bg-orange-950 text-orange-200 border-orange-400'
                : hud.instinctOn
                  ? 'bg-sky-950 text-white border-sky-300'
                  : 'bg-slate-800 text-slate-200 border-slate-700'
            }`}
          >
            <span className="text-[10px] font-extrabold leading-none">[K] Quan Sát</span>
            <span
              className={`text-[9px] font-bold font-mono-num leading-tight mt-0.5 ${
                hud.instinctBrokenSec > 0 ? 'text-orange-300' : hud.instinctOn ? 'text-sky-300' : 'text-slate-300'
              }`}
            >
              {hud.instinctBrokenSec > 0
                ? `VỠ ${hud.instinctBrokenSec}s`
                : hud.hasInstinct
                  ? `${hud.instinctDodgesLeft}/${hud.instinctMaxDodges}`
                  : 'Chưa học'}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Triệu hồi / Rời thuyền (B)"
            onClick={(e) => { e.currentTarget.blur(); onToggleBoat(); }}
            className={`px-2 h-11 rounded-lg border-2 text-[10px] font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              hud.inBoat ? 'bg-sky-500 text-slate-950 border-white' : 'bg-slate-800 text-sky-200 border-slate-700'
            }`}
          >
            <Anchor className="w-3.5 h-3.5" />
            [B]
          </button>
        </div>
      </div>
    </div>
  );
}
