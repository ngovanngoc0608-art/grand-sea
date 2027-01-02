import { getDragonChromaticPalette } from './inventoryData';
import type { AuraSkinId, DragonVariant } from './types';

export interface BeastRenderContext {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  z: number;
  facing: number;
  walkPhase: number;
  worldTime: number;
  hitFlash: number;
  alpha: number;
  auraSkin: AuraSkinId;
}

/**
 * Draws Dragon Rework Hybrid Form back-layer (wings) and front-layer (horns, scale armor, glowing claws)
 * around the humanoid Roblox character so weapon/skill silhouettes stay crisp and agile.
 */
export function drawDragonHybridWingsAndAura(p: BeastRenderContext) {
  const { ctx, worldTime, auraSkin } = p;
  const pal = getDragonChromaticPalette(auraSkin);
  const flap = Math.sin(worldTime * 7.5) * 9;

  ctx.save();
  // Orange-gold hybrid fury aura ring beneath wings
  ctx.fillStyle = pal.glow;
  ctx.globalAlpha = 0.2;
  ctx.beginPath();
  ctx.arc(0, -6, 36 + Math.sin(worldTime * 9) * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Left & Right sweeping Dragon Wings
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.fillStyle = pal.wingMembrane;
    ctx.strokeStyle = pal.stroke;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(10, -10);
    ctx.lineTo(44, -34 + flap);
    ctx.lineTo(54, -10 + flap * 0.7);
    ctx.lineTo(39, 4 + flap * 0.45);
    ctx.lineTo(29, -4 + flap * 0.3);
    ctx.lineTo(21, 12 + flap * 0.2);
    ctx.lineTo(10, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wing bone highlight
    ctx.strokeStyle = pal.horn;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(11, -9);
    ctx.lineTo(43, -33 + flap);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function drawDragonHybridFrontFeatures(p: BeastRenderContext) {
  const { ctx, auraSkin } = p;
  const pal = getDragonChromaticPalette(auraSkin);

  ctx.save();
  // Scaled glowing shoulder pads
  ctx.fillStyle = pal.primary;
  ctx.strokeStyle = pal.stroke;
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 14, -11, 7, 5, side * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Scaled glowing chest emblem
  ctx.fillStyle = pal.belly;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(5, -2);
  ctx.lineTo(0, 6);
  ctx.lineTo(-5, -2);
  ctx.closePath();
  ctx.fill();

  // Curved Dragon Horns above head
  ctx.fillStyle = pal.horn;
  ctx.strokeStyle = pal.stroke;
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 8, -32);
    ctx.quadraticCurveTo(side * 21, -46, side * 26, -54);
    ctx.quadraticCurveTo(side * 15, -42, side * 12, -29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Glowing claws on hands
  ctx.strokeStyle = pal.glow;
  ctx.lineWidth = 2.4;
  for (const side of [-1, 1]) {
    for (let c = -1; c <= 1; c++) {
      ctx.beginPath();
      ctx.moveTo(side * 17, 1 + c * 3);
      ctx.lineTo(side * 24, 3 + c * 4);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Draws full Dragon Rework Form:
 * - Eastern: Long serpentine Asian dragon (NO wings), undulating body, antlers, whiskers, thunder clouds & flames
 * - Western: Armored European dragon, massive flapping bat wings, 4 clawed legs, thick scale plates & big horns
 */
export function drawFullDragonBeast(p: BeastRenderContext, variant: DragonVariant) {
  const { ctx, x, y, z, facing, worldTime, walkPhase, hitFlash, alpha, auraSkin } = p;
  const pal = getDragonChromaticPalette(auraSkin);
  const flipX = Math.cos(facing) < -0.15 ? -1 : 1;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y - z);

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 26 + z * 0.4, variant === 'eastern' ? 68 : 58, 19, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(flipX, 1);

  if (variant === 'eastern') {
    // === EASTERN DRAGON (Long Serpentine Asian Dragon — NO WINGS, Thunder Clouds & Flames) ===
    // Orbiting thunder clouds behind body
    for (let i = 0; i < 4; i++) {
      const a = worldTime * 1.6 + (i * Math.PI) / 2;
      const cx = Math.cos(a) * 66 - 10;
      const cy = Math.sin(a) * 26 - 16;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.arc(cx + 12, cy + 3, 10, 0, Math.PI * 2);
      ctx.arc(cx - 12, cy + 4, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Lightning spark flickering from clouds
      if (Math.sin(worldTime * 14 + i * 2) > 0.35) {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 6);
        ctx.lineTo(cx + 6, cy + 16);
        ctx.lineTo(cx - 2, cy + 20);
        ctx.lineTo(cx + 5, cy + 30);
        ctx.stroke();
      }
    }

    // Articulated serpentine body (11 undulating segments, tail -> neck)
    const segCount = 11;
    for (let i = segCount; i >= 1; i--) {
      const t = i / segCount;
      const sx = 32 - i * 11.5;
      const sy = -10 + Math.sin(worldTime * 4.5 - i * 0.65) * (14 + t * 8) - (1 - t) * 8;
      const r = 10 + (1 - t) * 14;

      // Dorsal flame mane along spine
      ctx.fillStyle = i % 2 === 0 ? pal.glow : pal.belly;
      ctx.beginPath();
      ctx.moveTo(sx - 6, sy - r * 0.7);
      ctx.lineTo(sx - 12 - Math.sin(worldTime * 9 + i) * 3, sy - r * 1.65);
      ctx.lineTo(sx + 6, sy - r * 0.75);
      ctx.closePath();
      ctx.fill();

      // Scaled segment body
      ctx.fillStyle = hitFlash > 0 ? '#ffffff' : pal.primary;
      ctx.strokeStyle = pal.stroke;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Underbelly plate
      ctx.fillStyle = pal.belly;
      ctx.beginPath();
      ctx.arc(sx + 1, sy + r * 0.38, r * 0.52, 0.15, Math.PI - 0.15);
      ctx.fill();
    }

    // Fierce floating Asian Dragon Tail Tuft
    const tailX = 32 - segCount * 11.5;
    const tailY = -10 + Math.sin(worldTime * 4.5 - segCount * 0.65) * 22;
    ctx.fillStyle = pal.glow;
    ctx.strokeStyle = pal.stroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tailX + 4, tailY);
    ctx.lineTo(tailX - 24, tailY - 12 + Math.sin(worldTime * 8) * 5);
    ctx.lineTo(tailX - 18, tailY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Small grasping Asian claws under torso segments
    ctx.fillStyle = pal.horn;
    ctx.strokeStyle = pal.stroke;
    ctx.lineWidth = 2;
    for (const segIdx of [3, 7]) {
      const cx = 32 - segIdx * 11.5;
      const cy = -10 + Math.sin(worldTime * 4.5 - segIdx * 0.65) * 18 + 14;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 4);
      ctx.lineTo(cx + 8, cy + 12);
      ctx.lineTo(cx - 4, cy + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Majestic Eastern Dragon Head (front)
    const hx = 34;
    const hy = -22 + Math.sin(worldTime * 4.5) * 6;
    ctx.save();
    ctx.translate(hx, hy);

    // Mane ruff behind head
    ctx.fillStyle = pal.secondary;
    ctx.strokeStyle = pal.stroke;
    ctx.lineWidth = 2.4;
    for (let m = 0; m < 7; m++) {
      const a = Math.PI * 0.65 + m * 0.34;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 12);
      ctx.lineTo(Math.cos(a) * 32, Math.sin(a) * 28);
      ctx.lineTo(Math.cos(a + 0.25) * 15, Math.sin(a + 0.25) * 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Antler horns
    ctx.strokeStyle = pal.horn;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-6, -12);
    ctx.lineTo(-24, -40);
    ctx.lineTo(-14, -48);
    ctx.moveTo(-18, -31);
    ctx.lineTo(-32, -32);
    ctx.stroke();

    // Head & long snout
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : pal.primary;
    ctx.strokeStyle = pal.stroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-16, -16, 48, 28, 10);
    ctx.fill();
    ctx.stroke();

    // Jaw & sharp fangs
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(4, 2, 26, 8);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(10, 2); ctx.lineTo(13, 8); ctx.lineTo(16, 2);
    ctx.moveTo(20, 2); ctx.lineTo(23, 8); ctx.lineTo(26, 2);
    ctx.fill();

    // Fierce glowing eye
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(6, -6, 5.5, 3.8, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(7, -6, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Long flowing dragon whiskers
    ctx.strokeStyle = pal.glow;
    ctx.lineWidth = 2.6;
    const wWave = Math.sin(worldTime * 8) * 6;
    ctx.beginPath();
    ctx.moveTo(28, -2);
    ctx.quadraticCurveTo(46, -16 + wWave, 58, -6 - wWave);
    ctx.moveTo(26, 3);
    ctx.quadraticCurveTo(44, 18 - wWave, 56, 12 + wWave);
    ctx.stroke();

    ctx.restore();
  } else {
    // === WESTERN DRAGON (Bulky Armored European Dragon — Huge Bat Wings, 4 Legs, Dense Scales) ===
    const flap = Math.sin(worldTime * 6.5) * 18;
    const stride = Math.sin(walkPhase) * 8;

    // Massive back bat wing
    ctx.fillStyle = pal.wingMembrane;
    ctx.strokeStyle = pal.stroke;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-4, -22);
    ctx.lineTo(-42, -78 + flap);
    ctx.lineTo(12, -62 + flap * 0.8);
    ctx.lineTo(28, -42 + flap * 0.5);
    ctx.lineTo(4, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Heavy armored tail with spiked tip
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : pal.primary;
    ctx.strokeStyle = pal.stroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-26, -6);
    ctx.quadraticCurveTo(-68, -4 + Math.sin(worldTime * 5) * 8, -92, -16 + Math.sin(worldTime * 5) * 12);
    ctx.quadraticCurveTo(-64, 16, -24, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Tail spade spike
    ctx.fillStyle = pal.horn;
    ctx.beginPath();
    ctx.moveTo(-90, -16 + Math.sin(worldTime * 5) * 12);
    ctx.lineTo(-108, -24 + Math.sin(worldTime * 5) * 12);
    ctx.lineTo(-96, -2 + Math.sin(worldTime * 5) * 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Back pair of sturdy legs
    ctx.fillStyle = pal.secondary;
    ctx.fillRect(-30 + stride * 0.6, 2, 16, 26);
    ctx.strokeRect(-30 + stride * 0.6, 2, 16, 26);
    ctx.fillRect(10 - stride * 0.6, 2, 16, 26);
    ctx.strokeRect(10 - stride * 0.6, 2, 16, 26);

    // Muscular Armored Torso
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : pal.primary;
    ctx.beginPath();
    ctx.ellipse(-2, -8, 42, 26, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Dense overlapping armor belly plates
    ctx.fillStyle = pal.belly;
    for (let s = 0; s < 4; s++) {
      ctx.beginPath();
      ctx.ellipse(-20 + s * 14, 10, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Back spines
    ctx.fillStyle = pal.horn;
    for (let s = -2; s <= 1; s++) {
      ctx.beginPath();
      ctx.moveTo(s * 14 - 5, -28);
      ctx.lineTo(s * 14 - 9, -43);
      ctx.lineTo(s * 14 + 5, -29);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Front pair of sturdy legs + glowing claws
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : pal.primary;
    ctx.fillRect(-20 - stride * 0.6, 4, 17, 26);
    ctx.strokeRect(-20 - stride * 0.6, 4, 17, 26);
    ctx.fillRect(18 + stride * 0.6, 4, 17, 26);
    ctx.strokeRect(18 + stride * 0.6, 4, 17, 26);
    ctx.fillStyle = pal.horn;
    for (const lx of [-20 - stride * 0.6, 18 + stride * 0.6]) {
      for (let c = 0; c < 3; c++) {
        ctx.beginPath();
        ctx.moveTo(lx + 4 + c * 5, 29);
        ctx.lineTo(lx + 9 + c * 5, 34);
        ctx.lineTo(lx + 2 + c * 5, 32);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Massive foreground bat wing
    ctx.fillStyle = pal.wingMembrane;
    ctx.strokeStyle = pal.stroke;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-6, -16);
    ctx.lineTo(-58, -70 - flap * 0.7);
    ctx.lineTo(-34, -46 - flap * 0.5);
    ctx.lineTo(-22, -62 - flap * 0.6);
    ctx.lineTo(-8, -38 - flap * 0.4);
    ctx.lineTo(14, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = pal.glow;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-6, -16);
    ctx.lineTo(-56, -68 - flap * 0.7);
    ctx.stroke();

    // Thick Dragon Neck & Fierce Head
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : pal.primary;
    ctx.strokeStyle = pal.stroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(24, -16);
    ctx.lineTo(44, -44);
    ctx.lineTo(66, -30);
    ctx.lineTo(42, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sculpted Fierce Head & Jaw (replaces boxy snout & round ball)
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : pal.primary;
    ctx.strokeStyle = pal.stroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(36, -46);
    ctx.lineTo(60, -48);
    ctx.lineTo(82, -38);
    ctx.lineTo(78, -28);
    ctx.lineTo(54, -26);
    ctx.lineTo(74, -22);
    ctx.lineTo(44, -20);
    ctx.lineTo(36, -30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Open mouth shadow & sharp white fangs
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(54, -28);
    ctx.lineTo(76, -29);
    ctx.lineTo(72, -23);
    ctx.lineTo(52, -23);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(60, -29); ctx.lineTo(63, -24); ctx.lineTo(66, -29);
    ctx.moveTo(69, -29); ctx.lineTo(71, -24); ctx.lineTo(73, -29);
    ctx.fill();

    // Large swept twin horns
    ctx.fillStyle = pal.horn;
    ctx.beginPath();
    ctx.moveTo(44, -46);
    ctx.lineTo(14, -70);
    ctx.lineTo(36, -50);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(38, -42);
    ctx.lineTo(16, -54);
    ctx.lineTo(35, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fierce glowing slit eye & brow ridge
    ctx.fillStyle = pal.glow;
    ctx.beginPath();
    ctx.moveTo(48, -40);
    ctx.lineTo(59, -43);
    ctx.lineTo(56, -36);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(54, -39.5, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Subtle animated nostril ember wisp
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(75, -36, 2.2, 1.3, -0.2, 0, Math.PI * 2);
    ctx.fill();
    const wisp = Math.sin(worldTime * 14) * 3;
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(77, -36);
    ctx.quadraticCurveTo(84, -41 + wisp * 0.5, 89, -37 - wisp);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws the giant mythical Kitsune transformation:
 * - Quadruped deep-blue fox body with glowing cyan markings
 * - 5 large sweeping tails with burning cyan fox-fire tips
 * - Sharp glowing red eyes & erect fox ears
 * - Dark purple Japanese saddle, glowing red halo ring, and fluttering red silk ribbons
 */
export function drawKitsuneGiantFox(p: BeastRenderContext) {
  const { ctx, x, y, z, facing, walkPhase, worldTime, hitFlash, alpha } = p;
  const flipX = Math.cos(facing) < -0.15 ? -1 : 1;
  const stride = Math.sin(walkPhase * 1.15) * 10;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y - z);

  // Glowing cyan water-walk ripple / ground aura
  ctx.fillStyle = 'rgba(34, 211, 238, 0.2)';
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 22 + z * 0.35, 58, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.scale(flipX, 1);

  // 1. Radiant Red Halo Ring hovering behind saddle
  ctx.save();
  ctx.translate(-8, -32);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#fda4af';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.stroke();
  for (let b = 0; b < 6; b++) {
    const a = worldTime * 2.5 + (b * Math.PI) / 3;
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 30, Math.sin(a) * 30, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Fluttering Red Silk Ribbons trailing behind saddle & halo
  ctx.save();
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  for (let r = 0; r < 2; r++) {
    const ry = -28 + r * 9;
    const wave = Math.sin(worldTime * 8 + r * 1.6) * 11;
    ctx.beginPath();
    ctx.moveTo(-14, ry);
    ctx.quadraticCurveTo(-52, ry - 18 + wave, -92, ry - 2 - wave);
    ctx.stroke();
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-14, ry);
    ctx.quadraticCurveTo(-52, ry - 18 + wave, -92, ry - 2 - wave);
    ctx.stroke();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 4.5;
  }
  ctx.restore();

  // 3. FIVE (5) Large Sweeping Fox Tails fanned wide with Cyan Fox-Fire tips
  const tailAngles = [-0.85, -0.44, 0, 0.44, 0.85];
  for (let i = 0; i < tailAngles.length; i++) {
    const ang = tailAngles[i] + Math.sin(worldTime * 5 + i * 0.9) * 0.08;
    ctx.save();
    ctx.translate(-26, -6);
    ctx.rotate(ang);
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : '#1e3a8a';
    ctx.strokeStyle = '#082f49';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-34, -18, -56, -4);
    ctx.quadraticCurveTo(-34, 16, 0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing cyan fox-fire tip on each tail
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.moveTo(-38, -8);
    ctx.quadraticCurveTo(-56, -12, -68 - Math.sin(worldTime * 11 + i) * 4, -2);
    ctx.quadraticCurveTo(-54, 10, -38, 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ecfeff';
    ctx.beginPath();
    ctx.ellipse(-52, -1, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 4. Quadruped Legs (back pair then front pair)
  ctx.strokeStyle = '#082f49';
  ctx.lineWidth = 2.5;
  ctx.fillStyle = '#172554';
  ctx.fillRect(-26 + stride, 2, 11, 22);
  ctx.strokeRect(-26 + stride, 2, 11, 22);
  ctx.fillRect(14 - stride, 2, 11, 22);
  ctx.strokeRect(14 - stride, 2, 11, 22);

  // 5. Sleek Deep-Blue Fox Body with Glowing Cyan Markings
  ctx.fillStyle = hitFlash > 0 ? '#ffffff' : '#1e3a8a';
  ctx.strokeStyle = '#082f49';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(-2, -6, 36, 17, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // White/Cyan glowing chest fur mane
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.ellipse(24, -4, 14, 15, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glowing cyan runes/markings running down flank
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-26, -8);
  ctx.quadraticCurveTo(-12, -16, 4, -8);
  ctx.moveTo(-18, 2);
  ctx.quadraticCurveTo(-4, -4, 12, 2);
  ctx.stroke();

  // Foreground legs with cyan ankle flame
  ctx.fillStyle = hitFlash > 0 ? '#ffffff' : '#1d4ed8';
  ctx.strokeStyle = '#082f49';
  ctx.fillRect(-16 - stride, 4, 11, 22);
  ctx.strokeRect(-16 - stride, 4, 11, 22);
  ctx.fillRect(20 + stride, 4, 11, 22);
  ctx.strokeRect(20 + stride, 4, 11, 22);
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(-15 - stride, 20, 9, 4);
  ctx.fillRect(21 + stride, 20, 9, 4);

  // 6. Dark Purple Japanese Saddle on back
  ctx.fillStyle = '#4c1d95';
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-18, -23, 28, 13, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(-10, -24, 12, 5);

  // 7. Majestic Fox Head, Erect Ears & Sharp Glowing Red Eyes
  ctx.save();
  ctx.translate(34, -20 + Math.sin(walkPhase) * 1.5);

  // Tall erect fox ears
  for (const ex of [-8, 3]) {
    ctx.fillStyle = '#1e3a8a';
    ctx.strokeStyle = '#082f49';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(ex - 5, -4);
    ctx.lineTo(ex - 1, -24);
    ctx.lineTo(ex + 7, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cyan inner ear glow
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.moveTo(ex - 2, -6);
    ctx.lineTo(ex, -18);
    ctx.lineTo(ex + 4, -8);
    ctx.closePath();
    ctx.fill();
  }

  // Head & pointed snout
  ctx.fillStyle = hitFlash > 0 ? '#ffffff' : '#1e3a8a';
  ctx.strokeStyle = '#082f49';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-12, -10);
  ctx.lineTo(14, -8);
  ctx.lineTo(28, 0);
  ctx.lineTo(12, 10);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cyan forehead flame crest
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(6, -15);
  ctx.lineTo(10, -6);
  ctx.closePath();
  ctx.fill();

  // Sharp glowing RED eye
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(3, -1);
  ctx.lineTo(12, -4);
  ctx.lineTo(10, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(8, -1, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Dark nose tip
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(26, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}
