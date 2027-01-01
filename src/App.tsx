import { useEffect, useRef, useState } from 'react';
import { HUD } from './components/HUD';
import { Modals } from './components/Modals';
import { TitleScreen } from './components/TitleScreen';
import { GameEngine } from './game/engine';
import { formatBeli } from './game/rules';
import type { ActiveModal, Faction, FruitDef, GameScreenState, HudSnapshot } from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [screenState, setScreenState] = useState<GameScreenState>('title');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [hasSavedGame, setHasSavedGame] = useState(false);
  const [lastGachaFruit, setLastGachaFruit] = useState<FruitDef | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(canvas, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onStateChange: (state) => setScreenState(state),
      onOpenModal: (modal) => {
        setActiveModal(modal);
        engine.setModalOpen(modal);
      },
      onGachaResult: (fruit) => setLastGachaFruit(fruit),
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
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleCloseModal = () => {
    setActiveModal(null);
    engineRef.current?.setModalOpen(null);
  };

  const handleStartNew = (faction: Faction) => {
    setActiveModal(null);
    engineRef.current?.startNewGame(faction);
    setHasSavedGame(true);
  };

  const handleContinue = () => {
    setActiveModal(null);
    engineRef.current?.continueGame();
  };

  const handleOpenModal = (modal: ActiveModal) => {
    setActiveModal(modal);
    engineRef.current?.setModalOpen(modal);
  };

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
          onStartNew={handleStartNew}
          onContinue={handleContinue}
        />
      )}

      {/* Active Playing HUD */}
      {screenState === 'playing' && hud && (
        <HUD
          hud={hud}
          onSelectSlot={(slot) => engineRef.current?.selectWeaponSlot(slot)}
          onTriggerSkill={(key) => engineRef.current?.triggerSkill(key)}
          onToggleBoat={() => engineRef.current?.toggleBoat()}
          onToggleAura={() => engineRef.current?.toggleAura()}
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
          onSetRespawn={(isl) => engineRef.current?.setRespawnIsland(isl)}
          onWarpIsland={(isl) => engineRef.current?.warpToIsland(isl)}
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
    </main>
  );
}
