import { useEffect, useRef, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import { AdminModal, type AdminActions } from './components/AdminModal';
import { AuthModal, type AuthMode } from './components/AuthModal';
import { HUD } from './components/HUD';
import { Modals } from './components/Modals';
import { TitleScreen } from './components/TitleScreen';
import { GameEngine } from './game/engine';
import { formatBeli } from './game/rules';
import {
  deriveUsernameKeyFromUser,
  getDisplayNameFromUser,
  loadCloudSave,
  subscribeAuth,
  upsertCloudSave,
} from './services/firebase';
import type { ActiveModal, Faction, FruitDef, GameScreenState, HudSnapshot, PlayerSaveData } from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [screenState, setScreenState] = useState<GameScreenState>('title');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [hasSavedGame, setHasSavedGame] = useState(false);
  const [lastGachaFruit, setLastGachaFruit] = useState<FruitDef | null>(null);

  // Firebase Auth & Cloud Save state
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<'idle' | 'syncing' | 'saved' | 'error'>('idle');
  const [lastSyncedLabel, setLastSyncedLabel] = useState<string | null>(null);

  const currentUserRef = useRef<FirebaseUser | null>(null);
  const cloudExistsRef = useRef<boolean | undefined>(undefined);
  const lastCloudWriteMsRef = useRef<number>(0);
  const lastSyncedHashRef = useRef<string>('');
  const syncTimerRef = useRef<number | null>(null);

  const syncSaveToCloud = async (
    save: PlayerSaveData,
    opts?: { force?: boolean; user?: FirebaseUser | null; displayName?: string; usernameKey?: string; knownExists?: boolean },
  ) => {
    const user = opts?.user ?? currentUserRef.current;
    if (!user) return;

    const hash = JSON.stringify({
      l: save.level,
      e: save.exp,
      b: save.beli,
      bn: save.bounty,
      s: save.stats,
      sp: save.statPoints,
      f: save.fruitId,
      sf: save.storedFruits,
      sw: save.swordId,
      us: save.unlockedSwords,
      gn: save.gunId,
      ug: save.unlockedGuns,
      m: save.meleeId,
      um: save.unlockedMelees,
      ax: save.auraXp,
      as: save.auraSkin,
      ix: save.instinctXp,
      k: save.totalKills,
      q: save.activeQuest,
      ri: save.respawnIslandId,
      x: Math.round(save.x / 25),
      y: Math.round(save.y / 25),
    });

    if (!opts?.force && hash === lastSyncedHashRef.current) return;

    const now = Date.now();
    const minIntervalMs = 12_000;
    if (!opts?.force && now - lastCloudWriteMsRef.current < minIntervalMs) {
      if (syncTimerRef.current === null) {
        syncTimerRef.current = window.setTimeout(() => {
          syncTimerRef.current = null;
          const latest = engineRef.current?.getCurrentSave();
          if (latest) void syncSaveToCloud(latest, { force: false });
        }, minIntervalMs - (now - lastCloudWriteMsRef.current));
      }
      return;
    }

    lastCloudWriteMsRef.current = now;
    setCloudStatus('syncing');
    try {
      await upsertCloudSave({
        uid: user.uid,
        displayName: opts?.displayName ?? getDisplayNameFromUser(user),
        usernameKey: opts?.usernameKey ?? deriveUsernameKeyFromUser(user),
        save,
        knownExists: opts?.knownExists ?? cloudExistsRef.current,
      });
      cloudExistsRef.current = true;
      lastSyncedHashRef.current = hash;
      setCloudStatus('saved');
      const d = new Date();
      setLastSyncedLabel(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`);
    } catch (err) {
      console.error('Cloud save error:', err);
      setCloudStatus('error');
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(canvas, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onStateChange: (state) => setScreenState(state),
      onOpenModal: (modal) => {
        setActiveModal(modal);
        if (modal === null) {
          setAdminModalOpen(false);
          setAuthModalOpen(false);
        }
        engine.setModalOpen(modal);
      },
      onGachaResult: (fruit) => setLastGachaFruit(fruit),
      onSave: (save, manual) => {
        void syncSaveToCloud(save, { force: manual });
      },
    });

    engineRef.current = engine;
    const saved = engine.hasSavedGame();
    setHasSavedGame(saved);

    // Support ?autostart=1 for instant gameplay boot
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startNewGame('pirate');
    }

    return () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const unsub = subscribeAuth((user) => {
      currentUserRef.current = user;
      setCurrentUser(user);
      if (!user) {
        cloudExistsRef.current = undefined;
        lastSyncedHashRef.current = '';
        setCloudStatus('idle');
        setLastSyncedLabel(null);
      } else {
        // Hydrate cloud save existence silently on session restore
        void loadCloudSave(user.uid)
          .then((record) => {
            if (record) {
              cloudExistsRef.current = true;
              setHasSavedGame(true);
              setCloudStatus('saved');
              const d = new Date(record.updatedAtMs);
              setLastSyncedLabel(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
            } else {
              cloudExistsRef.current = false;
            }
          })
          .catch(() => {
            // keep local play functional if offline
          });
      }
    });
    return unsub;
  }, []);

  const openAuth = (mode: AuthMode) => {
    setAuthMode(mode);
    setAuthModalOpen(true);
    engineRef.current?.setModalOpen({ type: 'stats' });
  };

  const closeAuth = () => {
    setAuthModalOpen(false);
    engineRef.current?.setModalOpen(activeModal);
  };

  const openAdmin = () => {
    setAdminModalOpen(true);
    engineRef.current?.setModalOpen({ type: 'stats' });
  };

  const closeAdmin = () => {
    setAdminModalOpen(false);
    engineRef.current?.setModalOpen(activeModal);
  };

  const adminActions: AdminActions = {
    setCheat: (key, value) => engineRef.current?.setAdminCheat(key, value),
    maxLevel: () => engineRef.current?.adminMaxLevel(),
    addLevels: (delta) => engineRef.current?.adminAddLevels(delta),
    maxStats: () => engineRef.current?.adminMaxStats(),
    addBeli: (amount) => engineRef.current?.adminAddBeli(amount),
    addBounty: (amount) => engineRef.current?.adminAddBounty(amount),
    fullHeal: () => engineRef.current?.adminFullHeal(),
    equipAnyFruit: (id) => engineRef.current?.adminEquipAnyFruit(id),
    storeAllFruits: () => engineRef.current?.adminStoreAllFruits(),
    removeFruitFree: () => engineRef.current?.adminRemoveFruitFree(),
    unlockAllGear: () => engineRef.current?.adminUnlockAllGear(),
    unlockAllHaki: () => engineRef.current?.adminUnlockAllHaki(),
    setAuraSkin: (skin) => engineRef.current?.setAuraSkin(skin),
    setFaction: (faction) => engineRef.current?.adminSetFaction(faction),
    warpToIsland: (id) => engineRef.current?.warpToIsland(id),
    teleportToBoss: (uid) => engineRef.current?.adminTeleportToBoss(uid),
    respawnAllBosses: () => engineRef.current?.adminRespawnAllBosses(),
    killNearbyEnemies: () => engineRef.current?.adminKillNearbyEnemies(),
    spawnFruitDropHere: (id) => engineRef.current?.adminSpawnFruitDropHere(id),
    setDragonVariant: (v) => engineRef.current?.setDragonVariant(v),
    fillFury: () => engineRef.current?.adminFillFury(),
    upgradeFruitStorage: (delta) => engineRef.current?.upgradeFruitStorage(delta, true),
    unlockAllInventory: () => engineRef.current?.adminUnlockAllInventory(),
  };

  const handleAuthenticated = async (info: {
    user: FirebaseUser;
    displayName: string;
    usernameKey: string;
    isNewSignup: boolean;
  }) => {
    currentUserRef.current = info.user;
    setCurrentUser(info.user);

    const engine = engineRef.current;
    if (!engine) return;

    if (info.isNewSignup) {
      const currentSave = engine.getCurrentSave();
      cloudExistsRef.current = false;
      await syncSaveToCloud(currentSave, {
        force: true,
        user: info.user,
        displayName: info.displayName,
        usernameKey: info.usernameKey,
        knownExists: false,
      });
      setHasSavedGame(true);
      engine.notifyToast(`Chào mừng ${info.displayName}! Đã tạo tài khoản & lưu tiến trình.`);
      return;
    }

    const record = await loadCloudSave(info.user.uid);
    if (record) {
      cloudExistsRef.current = true;
      setHasSavedGame(true);
      engine.loadExternalSave(record.save, `Đã tải tiến trình của ${record.displayName} (Lv.${record.save.level})!`);
      setCloudStatus('saved');
      const d = new Date(record.updatedAtMs);
      setLastSyncedLabel(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
    } else {
      cloudExistsRef.current = false;
      const currentSave = engine.getCurrentSave();
      await syncSaveToCloud(currentSave, {
        force: true,
        user: info.user,
        displayName: info.displayName,
        usernameKey: info.usernameKey,
        knownExists: false,
      });
      setHasSavedGame(true);
      engine.notifyToast(`Đã đăng nhập ${info.displayName}! Tiến trình hiện tại đã được lưu.`);
    }
  };

  const handleLoggedOut = () => {
    currentUserRef.current = null;
    setCurrentUser(null);
    cloudExistsRef.current = undefined;
    setCloudStatus('idle');
    setLastSyncedLabel(null);
    engineRef.current?.notifyToast('Đã đăng xuất tài khoản.');
  };

  const handleManualCloudSave = async () => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.saveGame(false);
    await syncSaveToCloud(engine.getCurrentSave(), { force: true });
    engine.notifyToast('Đã lưu tiến trình lên đám mây!');
  };

  const handleCloseModal = () => {
    setActiveModal(null);
    engineRef.current?.setModalOpen(null);
  };

  const handleStartNew = (faction: Faction) => {
    setActiveModal(null);
    engineRef.current?.startNewGame(faction);
    setHasSavedGame(true);
  };

  const handleContinue = async () => {
    setActiveModal(null);
    if (currentUserRef.current) {
      try {
        const record = await loadCloudSave(currentUserRef.current.uid);
        if (record) {
          cloudExistsRef.current = true;
          engineRef.current?.loadExternalSave(record.save, `Đã tải tiến trình đám mây Lv.${record.save.level}!`);
          engineRef.current?.setScreenState('playing');
          return;
        }
      } catch {
        // fallback to local save if offline
      }
    }
    engineRef.current?.continueGame();
  };

  const handleOpenModal = (modal: ActiveModal) => {
    setActiveModal(modal);
    engineRef.current?.setModalOpen(modal);
  };

  const displayUserName = currentUser ? getDisplayNameFromUser(currentUser) : null;

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0e7dc2]">
      {/* Isolated 60 FPS Canvas2D World */}
      <canvas
        ref={canvasRef}
        tabIndex={0}
        data-testid="game-canvas"
        className="block w-full h-full outline-none cursor-crosshair"
      />

      {/* Title Screen */}
      {screenState === 'title' && (
        <TitleScreen
          hasSavedGame={hasSavedGame}
          userName={displayUserName}
          onStartNew={handleStartNew}
          onContinue={handleContinue}
          onOpenAuth={openAuth}
        />
      )}

      {/* Active Playing HUD */}
      {screenState === 'playing' && hud && (
        <HUD
          hud={hud}
          userName={displayUserName}
          onOpenAuth={openAuth}
          onOpenAdmin={openAdmin}
          onSetDragonVariant={(v) => engineRef.current?.setDragonVariant(v)}
          onSelectSlot={(slot) => engineRef.current?.selectWeaponSlot(slot)}
          onSkillDown={(key) => engineRef.current?.beginSkillCharge(key)}
          onSkillUp={(key) => engineRef.current?.releaseSkillCharge(key)}
          onSkillCancel={() => engineRef.current?.cancelSkillCharge()}
          onToggleBoat={() => engineRef.current?.toggleBoat()}
          onToggleAura={() => engineRef.current?.toggleAura()}
          onToggleInstinct={() => engineRef.current?.toggleInstinct()}
          onInteract={() => engineRef.current?.handleInteractOrInstinct()}
          onOpenModal={handleOpenModal}
          onSave={() => engineRef.current?.saveGame(true)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onPause={() => engineRef.current?.setScreenState('paused')}
        />
      )}

      {/* Interactive NPC / Shop / Stats / Map Modals */}
      {screenState === 'playing' && hud && (
        <Modals
          modal={activeModal}
          hud={hud}
          lastGachaFruit={lastGachaFruit}
          onClose={handleCloseModal}
          onAddStat={(stat, amt) => engineRef.current?.addStatPoints(stat, amt)}
          onResetStats={() => engineRef.current?.resetStats()}
          onAcceptQuest={(id) => engineRef.current?.acceptQuest(id)}
          onBuyFruit={(id) => engineRef.current?.buyFruitFromShop(id)}
          onEquipFruit={(id) => engineRef.current?.equipFruit(id)}
          onRollGacha={() => engineRef.current?.rollGacha()}
          onRemoveFruit={() => engineRef.current?.removeFruit()}
          onBuySword={(id) => engineRef.current?.buySword(id)}
          onBuyGun={(id) => engineRef.current?.buyGun(id)}
          onBuyMelee={(id) => engineRef.current?.buyMelee(id)}
          onUnlockAdvancedCombat={() => engineRef.current?.unlockSecretsAdvancedCombat()}
          onBuyHaki={(k) => engineRef.current?.buyHaki(k)}
          onSetAuraSkin={(skin) => engineRef.current?.setAuraSkin(skin)}
          onSetRespawn={(isl) => engineRef.current?.setRespawnIsland(isl)}
          onWarpIsland={(isl) => engineRef.current?.warpToIsland(isl)}
          onSetDragonVariant={(v) => engineRef.current?.setDragonVariant(v)}
          onUpgradeFruitStorage={(d) => engineRef.current?.upgradeFruitStorage(d)}
          onEquipAccessory={(id) => engineRef.current?.equipAccessory(id)}
          onEquipTrinket={(id) => engineRef.current?.equipTrinket(id)}
          onSetRace={(r) => engineRef.current?.setRace(r)}
          onUseConsumable={(id) => engineRef.current?.useConsumable(id)}
        />
      )}

      {/* Pause Modal */}
      {screenState === 'paused' && hud && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="w-full max-w-sm bg-[#f8fafc] border-3 border-slate-900 rounded-2xl p-6 shadow-[0_8px_0_#0f172a] text-center">
            <h2 className="font-display text-2xl font-extrabold text-slate-900">Tạm Dừng</h2>
            <div className="grid grid-cols-2 gap-2 my-4 text-xs font-bold">
              <div className="p-2.5 rounded-xl bg-slate-100 border border-slate-200">
                <div className="text-slate-500">Cấp độ</div>
                <div className="font-mono-num text-lg font-extrabold text-slate-900">Lv.{hud.level}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-100 border border-slate-200">
                <div className="text-slate-500">Beli</div>
                <div className="font-mono-num text-lg font-extrabold text-emerald-700">${formatBeli(hud.beli)}</div>
              </div>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.setScreenState('playing')}
                className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold border-2 border-slate-900 cursor-pointer"
              >
                Tiếp tục chơi
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.saveGame(true)}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold border-2 border-slate-900 cursor-pointer"
              >
                Lưu tiến trình
              </button>
              <button
                type="button"
                onClick={() => openAuth('login')}
                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold border-2 border-slate-900 cursor-pointer"
              >
                {displayUserName ? `Tài khoản: ${displayUserName}` : 'Đăng nhập / Đăng kí'}
              </button>
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.setScreenState('playing');
                  openAdmin();
                }}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-extrabold border-2 border-slate-950 cursor-pointer"
              >
                Admin Panel
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.setScreenState('title')}
                className="w-full py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-900 font-bold border-2 border-slate-400 cursor-pointer"
              >
                Về màn hình chính
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Defeat / Respawn Modal */}
      {screenState === 'gameover' && hud && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70">
          <div className="w-full max-w-sm bg-[#f8fafc] border-3 border-slate-900 rounded-2xl p-6 shadow-[0_8px_0_#0f172a] text-center">
            <h2 className="font-display text-2xl font-extrabold text-red-600">Bạn Đã Bị Hạ Gục!</h2>
            <p className="text-xs text-slate-600 mt-1">
              {hud.inWater && hud.fruitId
                ? 'Người dùng Trái Ác Quỷ không thể bơi dưới nước! Hãy dùng Thuyền [B] hoặc bay [F].'
                : 'Toàn bộ cấp độ, Beli và Trái Ác Quỷ của bạn vẫn được giữ nguyên.'}
            </p>
            <div className="grid grid-cols-3 gap-2 my-4 text-xs font-bold">
              <div className="p-2 rounded-xl bg-slate-100 border border-slate-200">
                <div className="text-slate-500">Level</div>
                <div className="font-mono-num text-base font-extrabold">{hud.level}</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-100 border border-slate-200">
                <div className="text-slate-500">Đã hạ</div>
                <div className="font-mono-num text-base font-extrabold">{hud.totalKills}</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-100 border border-slate-200">
                <div className="text-slate-500">Bounty</div>
                <div className="font-mono-num text-base font-extrabold">{formatBeli(hud.bounty)}</div>
              </div>
            </div>
            <button
              type="button"
              data-start="true"
              onClick={() => engineRef.current?.respawnPlayer()}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold border-2 border-slate-900 shadow-[0_4px_0_#78350f] cursor-pointer"
            >
              Hồi sinh tại đảo đã lưu
            </button>
          </div>
        </div>
      )}

      {/* Auth Login / Sign-Up / Account Modal */}
      <AuthModal
        open={authModalOpen}
        initialMode={authMode}
        currentUser={currentUser}
        cloudStatus={cloudStatus}
        lastSyncedLabel={lastSyncedLabel}
        onClose={closeAuth}
        onAuthenticated={handleAuthenticated}
        onLoggedOut={handleLoggedOut}
        onManualCloudSave={handleManualCloudSave}
      />

      {/* Admin Panel Modal (Passcode Protected) */}
      {hud && (
        <AdminModal
          open={adminModalOpen}
          unlocked={adminUnlocked}
          hud={hud}
          actions={adminActions}
          onUnlock={() => setAdminUnlocked(true)}
          onLock={() => setAdminUnlocked(false)}
          onClose={closeAdmin}
        />
      )}
    </main>
  );
}
