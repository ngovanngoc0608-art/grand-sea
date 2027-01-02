import { useState } from 'react';
import { LogIn, User, UserPlus } from 'lucide-react';
import { TITLE_BG_SRC } from '../game/assetImports';
import type { Faction } from '../game/types';

interface TitleScreenProps {
  hasSavedGame: boolean;
  userName: string | null;
  onStartNew: (faction: Faction) => void;
  onContinue: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

export function TitleScreen({
  hasSavedGame,
  userName,
  onStartNew,
  onContinue,
  onOpenAuth,
}: TitleScreenProps) {
  const [faction, setFaction] = useState<Faction>('pirate');
  const [bgFailed, setBgFailed] = useState(false);

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between overflow-hidden bg-[#0e7dc2]">
      {/* Illustrated Key-Art Backdrop */}
      {!bgFailed && (
        <img
          src={TITLE_BG_SRC}
          alt="Quần đảo Grand Sea Blox Fruits 2D"
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      )}
      {/* Calm scrim strictly on left third + subtle bottom strip for control hint */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(100deg, rgba(10, 42, 74, 0.72) 0%, rgba(10, 42, 74, 0.42) 38%, rgba(10, 42, 74, 0.0) 68%), linear-gradient(to top, rgba(8, 32, 58, 0.68) 0%, rgba(8, 32, 58, 0.0) 16%)',
        }}
      />

      {/* Top-Right: Login / Register Buttons (or Signed-In Account Badge) */}
      <div className="relative z-20 flex items-center justify-end gap-2.5 px-6 pt-5">
        {userName ? (
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900/88 hover:bg-slate-800 text-white border-2 border-emerald-400 font-extrabold text-sm shadow-[0_3px_0_#0f172a] cursor-pointer whitespace-nowrap"
          >
            <User className="w-4 h-4 text-emerald-300" />
            <span>{userName}</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#f8fafc] hover:bg-white text-slate-900 border-2 border-[#0f172a] font-extrabold text-sm shadow-[0_4px_0_#334155] active:translate-y-0.5 cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" />
              <span>Đăng nhập</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#f59e0b] hover:bg-[#fbbf24] text-slate-950 border-2 border-[#0f172a] font-extrabold text-sm shadow-[0_4px_0_#78350f] active:translate-y-0.5 cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              <span>Đăng kí</span>
            </button>
          </>
        )}
      </div>

      {/* Asymmetric left-third title lockup & faction selector */}
      <div className="relative z-10 flex flex-col items-start justify-center flex-1 px-8 md:px-14 max-w-2xl">
        {/* Custom Inline SVG Emblem Lockup */}
        <svg viewBox="0 0 460 128" className="w-full max-w-[440px] h-auto mb-5 drop-shadow-[0_6px_18px_rgba(10,30,60,0.45)]" aria-label="Grand Sea: Blox Fruits 2D">
          {/* Anchor & Fruit Crest */}
          <g transform="translate(8, 12)">
            <rect x="6" y="18" width="58" height="58" rx="14" fill="#f59e0b" stroke="#0f172a" strokeWidth="5" />
            <path d="M35 18 C35 6 48 2 48 12" fill="none" stroke="#16a34a" strokeWidth="6" strokeLinecap="round" />
            <path d="M33 17 C24 10 18 12 16 6 C25 5 31 11 33 17 Z" fill="#4ade80" stroke="#0f172a" strokeWidth="3" />
            <rect x="18" y="38" width="12" height="14" rx="4" fill="#fff" stroke="#0f172a" strokeWidth="3" />
            <rect x="40" y="38" width="12" height="14" rx="4" fill="#fff" stroke="#0f172a" strokeWidth="3" />
            <circle cx="24" cy="46" r="3.5" fill="#0f172a" />
            <circle cx="46" cy="46" r="3.5" fill="#0f172a" />
            <path d="M26 60 Q35 66 44 60" fill="none" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
          </g>
          <text
            x="84"
            y="60"
            fill="#fef08a"
            stroke="#0f172a"
            strokeWidth="8"
            paintOrder="stroke fill"
            fontFamily="Bricolage Grotesque, Be Vietnam Pro, sans-serif"
            fontWeight="800"
            fontSize="48"
            letterSpacing="-1"
          >
            GRAND SEA
          </text>
          <text
            x="86"
            y="98"
            fill="#ffffff"
            stroke="#0f172a"
            strokeWidth="6"
            paintOrder="stroke fill"
            fontFamily="Be Vietnam Pro, sans-serif"
            fontWeight="800"
            fontSize="26"
            letterSpacing="0.5"
          >
            BLOX FRUITS · SEA 1
          </text>
        </svg>

        {/* Faction Selection (Pirates vs Marines) */}
        <div className="flex items-center gap-3 mb-6">
          <button
            type="button"
            onClick={() => setFaction('pirate')}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm border-2 transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
              faction === 'pirate'
                ? 'bg-[#dc2626] text-white border-[#fef08a] shadow-[0_4px_0_#7f1d1d]'
                : 'bg-[#0f172a]/70 text-slate-100 border-white/30 hover:bg-[#0f172a]/90'
            }`}
          >
            Hải Tặc (Pirates)
          </button>
          <button
            type="button"
            onClick={() => setFaction('marine')}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm border-2 transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
              faction === 'marine'
                ? 'bg-[#0284c7] text-white border-[#fef08a] shadow-[0_4px_0_#0c4a6e]'
                : 'bg-[#0f172a]/70 text-slate-100 border-white/30 hover:bg-[#0f172a]/90'
            }`}
          >
            Hải Quân (Marines)
          </button>
        </div>

        <p className="text-sm text-sky-50/95 font-medium mb-6 max-w-md hud-outline">
          {faction === 'pirate'
            ? 'Hải Tặc: Khởi đầu tự do, săn Bounty và chinh phục cả 14 hòn đảo First Sea.'
            : 'Hải Quân: Ưu đãi giá Thuyền biển rẻ hơn ($300 so với $1,000) để tuần tra đại dương.'}
        </p>

        {/* Primary Action CTAs */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={() => onStartNew(faction)}
            className="px-8 py-3.5 rounded-xl bg-[#f59e0b] hover:bg-[#fbbf24] text-slate-950 font-extrabold text-base border-2 border-[#0f172a] shadow-[0_5px_0_#78350f] active:translate-y-0.5 active:shadow-[0_2px_0_#78350f] transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            Chơi mới
          </button>
          {hasSavedGame && (
            <button
              type="button"
              onClick={onContinue}
              className="px-6 py-3.5 rounded-xl bg-[#f8fafc] hover:bg-white text-slate-900 font-bold text-base border-2 border-[#0f172a] shadow-[0_5px_0_#334155] active:translate-y-0.5 active:shadow-[0_2px_0_#334155] transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              Tiếp tục hành trình
            </button>
          )}
        </div>
      </div>

      {/* Single flat borderless control hint line in bottom safe margin */}
      <div className="relative z-10 px-8 pb-5 text-xs md:text-sm font-semibold text-white/95 hud-outline tracking-wide">
        WASD Di chuyển · Space Nhảy · Q Lướt · Chuột trái Đánh · 1–4 Vũ khí · Z X C V F Chiêu thức · B Gọi thuyền · E Tương tác · J Haki · M Chỉ số
      </div>
    </div>
  );
}
