import { useState } from 'react';
import { FRUIT_IMAGE_SRC } from '../game/assetImports';
import { getFruitById } from '../game/data';

interface FruitArtworkProps {
  fruitId: string;
  size?: number;
  className?: string;
}

/**
 * Renders authentic blocky-cube Blox Fruits artwork:
 * - Uses bundled high-fidelity illustrations for Dragon, Kitsune, Dough, Light, and Buddha
 * - Uses matching thick-outline cel-shaded inline SVG cubes for Flame, Ice, Rumble, Magma, Smoke, Blade, Portal
 */
export function FruitArtwork({ fruitId, size = 64, className = '' }: FruitArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const fruit = getFruitById(fruitId);

  if (!fruit) return null;

  const imgSrc = FRUIT_IMAGE_SRC[fruitId] ?? fruit.image;
  if (imgSrc && !imgFailed) {
    return (
      <div
        className={`relative overflow-hidden rounded-lg border-2 border-slate-900/60 shrink-0 ${className}`}
        style={{ width: size, height: size, backgroundColor: fruit.bgColor }}
      >
        <img
          src={imgSrc}
          alt={`Trái Ác Quỷ ${fruit.name} (${fruit.viName})`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-lg border-2 border-slate-900/60 shrink-0 flex items-center justify-center ${className}`}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 40% 30%, ${fruit.color}55, ${fruit.bgColor})`,
      }}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full" aria-label={`Trái ${fruit.name}`}>
        {/* Outer aura element specific to each fruit */}
        {fruitId === 'flame' && (
          <g>
            <path d="M22 60 Q14 36 30 24 Q28 40 38 30 Q44 12 52 24 Q62 8 68 28 Q80 20 76 42 Q88 50 78 72 L24 72 Z" fill="#f97316" stroke="#431407" strokeWidth="3.5" />
            <path d="M30 62 Q28 42 40 36 Q48 22 54 34 Q64 24 68 42 Q76 52 68 68 L32 68 Z" fill="#fde047" />
          </g>
        )}
        {fruitId === 'ice' && (
          <g stroke="#0c4a6e" strokeWidth="3">
            <polygon points="18,46 6,34 26,30" fill="#bae6fd" />
            <polygon points="82,46 94,34 74,30" fill="#bae6fd" />
            <polygon points="24,78 12,86 34,82" fill="#7dd3fc" />
            <polygon points="76,78 88,86 66,82" fill="#7dd3fc" />
          </g>
        )}
        {fruitId === 'rumble' && (
          <g stroke="#0f172a" strokeWidth="2.5">
            <polygon points="18,28 8,52 20,52 14,72 30,44 20,44" fill="#fde047" />
            <polygon points="82,28 70,50 82,50 74,74 92,42 80,42" fill="#fde047" />
          </g>
        )}
        {fruitId === 'magma' && (
          <g>
            <circle cx="20" cy="40" r="8" fill="#ea580c" stroke="#450a0a" strokeWidth="2.5" />
            <circle cx="82" cy="48" r="7" fill="#f97316" stroke="#450a0a" strokeWidth="2.5" />
            <circle cx="26" cy="80" r="6" fill="#fbbf24" stroke="#450a0a" strokeWidth="2" />
          </g>
        )}
        {fruitId === 'smoke' && (
          <g fill="#e2e8f0" stroke="#334155" strokeWidth="3">
            <circle cx="22" cy="64" r="13" />
            <circle cx="78" cy="64" r="13" />
            <circle cx="26" cy="36" r="10" />
            <circle cx="74" cy="36" r="10" />
          </g>
        )}
        {fruitId === 'blade' && (
          <g stroke="#0f172a" strokeWidth="3">
            <polygon points="14,74 36,18 44,24 22,80" fill="#cbd5e1" />
            <polygon points="86,74 64,18 56,24 78,80" fill="#e2e8f0" />
          </g>
        )}
        {fruitId === 'portal' && (
          <g>
            <ellipse cx="50" cy="54" rx="42" ry="20" fill="none" stroke="#67e8f9" strokeWidth="4" />
            <ellipse cx="50" cy="54" rx="34" ry="12" fill="none" stroke="#a5b4fc" strokeWidth="3" />
          </g>
        )}

        {/* Stem curl on top */}
        <path
          d="M50 32 C50 18 62 12 62 20 C62 26 54 26 54 20"
          fill="none"
          stroke={fruitId === 'blade' ? '#334155' : fruitId === 'portal' ? '#67e8f9' : '#16a34a'}
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path d="M48 31 C40 24 32 26 30 20 C38 19 46 24 48 31 Z" fill="#22c55e" stroke="#0f172a" strokeWidth="2.5" />

        {/* Blocky 3D-ish Blox Fruit cube */}
        <rect x="24" y="34" width="52" height="46" rx="10" fill={fruit.color} stroke="#0f172a" strokeWidth="4" />
        {/* Top sheen */}
        <path d="M29 44 Q50 34 71 44 L71 50 Q50 42 29 50 Z" fill={fruit.accentColor} opacity="0.55" />

        {/* Characteristic texture swirls/details */}
        {fruitId === 'flame' && (
          <path d="M26 70 Q38 56 50 70 Q62 56 74 70" fill="none" stroke="#fef08a" strokeWidth="4" strokeLinecap="round" />
        )}
        {fruitId === 'ice' && (
          <g fill="#ffffff" opacity="0.6">
            <polygon points="28,40 42,38 30,56" />
            <polygon points="72,42 58,40 70,58" />
          </g>
        )}
        {fruitId === 'magma' && (
          <g fill="#fde047" stroke="#7f1d1d" strokeWidth="2">
            <path d="M26 68 Q36 58 46 68 Q56 58 74 68 L74 76 L26 76 Z" />
          </g>
        )}
        {fruitId === 'rumble' && (
          <path d="M52 38 L44 54 L54 54 L46 74" fill="none" stroke="#fef08a" strokeWidth="4" strokeLinecap="round" />
        )}
        {fruitId === 'portal' && (
          <circle cx="50" cy="57" r="14" fill="#312e81" stroke="#67e8f9" strokeWidth="3" />
        )}

        {/* Iconic Blox Fruits Eyes */}
        <g>
          <rect x="34" y="48" width="11" height="12" rx="4" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" />
          <rect x="55" y="48" width="11" height="12" rx="4" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" />
          <circle cx="40" cy="55" r="3" fill="#0f172a" />
          <circle cx="60" cy="55" r="3" fill="#0f172a" />
          {fruitId === 'flame' || fruitId === 'magma' || fruitId === 'rumble' ? (
            <path d="M32 45 L46 50 M68 45 L54 50" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
          ) : null}
          <path
            d={fruitId === 'smoke' ? 'M43 68 Q50 65 57 68' : 'M42 66 Q50 72 58 66'}
            fill="none"
            stroke="#0f172a"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}
