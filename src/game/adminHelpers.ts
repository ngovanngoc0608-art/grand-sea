import type { AdminCheatState } from './types';

export const ADMIN_MAX_LEVEL = 700;
export const ADMIN_INFINITE_BELI = 999_999_999;
export const ADMIN_MAX_MASTERY = 300;
export const ADMIN_MAX_STAT_VALUE = 2100;
export const ADMIN_FULL_AURA_XP = 250; // Stage 5 (Full Body, -30% DR)
export const ADMIN_FULL_INSTINCT_XP = 3000; // Lv.7 (8 dodges)

const ADMIN_PASS_SALT = 'grandsea_adm_v1:';
const ADMIN_PASS_HASH = '03d87489';

function fnv1aHex(input: string): string {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export function verifyAdminPasscode(rawInput: string): boolean {
  const cleaned = rawInput.trim();
  if (!cleaned) return false;
  return fnv1aHex(`${ADMIN_PASS_SALT}${cleaned}`) === ADMIN_PASS_HASH;
}

export function createDefaultAdminCheats(): AdminCheatState {
  return {
    infiniteHp: false,
    infiniteEnergy: false,
    infiniteBeli: false,
    noCooldown: false,
    speedBoost: false,
    unlockAllMastery: false,
  };
}

export function hasAnyAdminCheatActive(cheats: AdminCheatState): boolean {
  return (
    cheats.infiniteHp ||
    cheats.infiniteEnergy ||
    cheats.infiniteBeli ||
    cheats.noCooldown ||
    cheats.speedBoost ||
    cheats.unlockAllMastery
  );
}
