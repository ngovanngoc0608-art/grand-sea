import { ISLANDS } from '../game/data';
import { getIslandDimensions } from '../game/rules';
import type { IslandDef } from '../game/types';

interface SeaMapShapesProps {
  currentIslandId?: string | null;
  showLabels?: boolean;
  interactive?: boolean;
  onSelectIsland?: (islandId: string) => void;
}

function getIrregularPath(isl: IslandDef, rx: number, ry: number): string {
  const pts: string[] = [];
  const steps = 12;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const wobble = 1 + Math.sin(a * 3 + 0.4) * 0.08 + Math.cos(a * 2 - 0.6) * 0.05;
    const px = isl.x + Math.cos(a) * rx * 0.96 * wobble;
    const py = isl.y + Math.sin(a) * ry * 0.96 * wobble;
    pts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
  }
  return `${pts.join(' ')} Z`;
}

function getSemicirclePath(isl: IslandDef, rx: number, ry: number): string {
  const rxs = rx * 0.96;
  const rys = ry * 0.96;
  const flatRatio = 0.62;
  const flatX = rxs * flatRatio;
  const hy = Math.sqrt(Math.max(0, 1 - flatRatio * flatRatio)) * rys;
  return `M ${(isl.x + flatX).toFixed(1)} ${(isl.y - hy).toFixed(1)} A ${rxs.toFixed(1)} ${rys.toFixed(1)} 0 1 0 ${(isl.x + flatX).toFixed(1)} ${(isl.y + hy).toFixed(1)} Z`;
}

export function SeaMapShapes({
  currentIslandId,
  showLabels = false,
  interactive = false,
  onSelectIsland,
}: SeaMapShapesProps) {
  const lowerSky = ISLANDS.find((i) => i.id === 'lower_sky');
  const midSky = ISLANDS.find((i) => i.id === 'mid_sky');
  const upperSky = ISLANDS.find((i) => i.id === 'upper_sky');

  return (
    <>
      {/* Vertical cloud-stream links between the 3 Skylands tiers */}
      {lowerSky && midSky && (
        <line
          x1={lowerSky.x}
          y1={lowerSky.y}
          x2={midSky.x}
          y2={midSky.y}
          stroke="rgba(224, 242, 254, 0.85)"
          strokeWidth="128"
          strokeDasharray="190 150"
        />
      )}
      {midSky && upperSky && (
        <line
          x1={midSky.x}
          y1={midSky.y}
          x2={upperSky.x}
          y2={upperSky.y}
          stroke="rgba(224, 242, 254, 0.85)"
          strokeWidth="128"
          strokeDasharray="190 150"
        />
      )}

      {ISLANDS.map((isl) => {
        const { rx, ry } = getIslandDimensions(isl);
        const isHere = currentIslandId === isl.id;
        const stroke = isHere ? '#fef08a' : isl.beachColor;
        const strokeWidth = isHere ? 170 : 112;

        return (
          <g
            key={isl.id}
            onClick={() => interactive && onSelectIsland?.(isl.id)}
            className={interactive ? 'cursor-pointer' : undefined}
          >
            {isl.shape === 'square_outpost' || isl.shape === 'rect_fortress' ? (
              <>
                <rect
                  x={isl.x - rx * 0.96}
                  y={isl.y - ry * 0.96}
                  width={rx * 1.92}
                  height={ry * 1.92}
                  rx={isl.shape === 'square_outpost' ? 85 : 60}
                  fill={isl.groundColor}
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                />
                {isl.shape === 'rect_fortress' && (
                  <rect
                    x={isl.x - rx * 0.45}
                    y={isl.y - ry * 0.42}
                    width={rx * 0.9}
                    height={ry * 0.84}
                    rx="32"
                    fill="#64748b"
                    stroke="#334155"
                    strokeWidth="48"
                  />
                )}
              </>
            ) : isl.shape === 'irregular_circle' ? (
              <path
                d={getIrregularPath(isl, rx, ry)}
                fill={isl.groundColor}
                stroke={stroke}
                strokeWidth={strokeWidth}
              />
            ) : isl.shape === 'semicircle' ? (
              <path
                d={getSemicirclePath(isl, rx, ry)}
                fill={isl.groundColor}
                stroke={stroke}
                strokeWidth={strokeWidth}
              />
            ) : isl.shape === 'jungle_bridge' && isl.subIsland ? (
              <>
                {/* Walkable wooden bridge between main Jungle island and east sub-island */}
                <line
                  x1={isl.x + rx * 0.72}
                  y1={isl.y + isl.subIsland.dy}
                  x2={isl.x + isl.subIsland.dx - isl.subIsland.r * 0.65}
                  y2={isl.y + isl.subIsland.dy}
                  stroke="#92400e"
                  strokeWidth="136"
                  strokeLinecap="round"
                />
                <ellipse
                  cx={isl.x}
                  cy={isl.y}
                  rx={rx * 0.96}
                  ry={ry * 0.96}
                  fill={isl.groundColor}
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                />
                <circle
                  cx={isl.x + isl.subIsland.dx}
                  cy={isl.y + isl.subIsland.dy}
                  r={isl.subIsland.r * 0.96}
                  fill={isl.groundColor}
                  stroke={stroke}
                  strokeWidth={isHere ? 140 : 94}
                />
              </>
            ) : isl.shape === 'underwater_dome' ? (
              <>
                <ellipse
                  cx={isl.x}
                  cy={isl.y}
                  rx={rx * 1.07}
                  ry={ry * 1.1}
                  fill="rgba(103, 232, 249, 0.25)"
                  stroke="#67e8f9"
                  strokeWidth="78"
                />
                <ellipse
                  cx={isl.x}
                  cy={isl.y}
                  rx={rx * 0.94}
                  ry={ry * 0.94}
                  fill={isl.groundColor}
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                />
              </>
            ) : (
              <>
                <ellipse
                  cx={isl.x}
                  cy={isl.y}
                  rx={rx * 0.96}
                  ry={ry * 0.96}
                  fill={isl.groundColor}
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                />
                {isl.shape === 'colosseum_ring' && (
                  <circle
                    cx={isl.x}
                    cy={isl.y}
                    r={rx * 0.56}
                    fill="#d6be96"
                    stroke="#b99c72"
                    strokeWidth="78"
                  />
                )}
                {isl.shape === 'volcano' && (
                  <>
                    <ellipse
                      cx={isl.x}
                      cy={isl.y}
                      rx={rx * 0.62}
                      ry={ry * 0.62}
                      fill="#57534e"
                      stroke="#f97316"
                      strokeWidth="66"
                    />
                    <circle cx={isl.x} cy={isl.y} r={rx * 0.24} fill="#ea580c" />
                  </>
                )}
                {isl.shape === 'stepped_mountain' && (
                  <ellipse
                    cx={isl.x}
                    cy={isl.y}
                    rx={rx * 0.58}
                    ry={ry * 0.58}
                    fill="#f8fafc"
                    stroke="#cbd5e1"
                    strokeWidth="58"
                  />
                )}
                {isl.shape === 'desert_expanse' && (
                  <polygon
                    points={`${isl.x + rx * 0.3},${isl.y - ry * 0.42} ${isl.x + rx * 0.08},${isl.y + ry * 0.14} ${isl.x + rx * 0.52},${isl.y + ry * 0.14}`}
                    fill="#d97706"
                    stroke="#92400e"
                    strokeWidth="34"
                  />
                )}
                {isl.shape === 'canal_city' && (
                  <>
                    <line
                      x1={isl.x - rx * 0.85}
                      y1={isl.y}
                      x2={isl.x + rx * 0.85}
                      y2={isl.y}
                      stroke="#38bdf8"
                      strokeWidth="84"
                    />
                    <line
                      x1={isl.x}
                      y1={isl.y - ry * 0.85}
                      x2={isl.x}
                      y2={isl.y + ry * 0.85}
                      stroke="#38bdf8"
                      strokeWidth="84"
                    />
                    <circle cx={isl.x} cy={isl.y} r="135" fill="#bae6fd" stroke="#0284c7" strokeWidth="48" />
                  </>
                )}
                {isl.shape === 'marine_citadel' && (
                  <rect
                    x={isl.x - rx * 0.34}
                    y={isl.y - ry * 0.34}
                    width={rx * 0.68}
                    height={ry * 0.68}
                    rx="36"
                    fill="#cbd5e1"
                    stroke="#1e3a8a"
                    strokeWidth="58"
                  />
                )}
                {isl.shape === 'walled_circle' && (
                  <circle
                    cx={isl.x}
                    cy={isl.y}
                    r={rx * 0.72}
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="48"
                  />
                )}
              </>
            )}

            {showLabels && (
              <text
                x={isl.shape === 'jungle_bridge' && isl.subIsland ? isl.x + 210 : isl.x}
                y={isl.y + ry + 340}
                textAnchor="middle"
                fontSize="285"
                fontWeight="800"
                fill="#ffffff"
                stroke="#0f172a"
                strokeWidth="74"
                paintOrder="stroke fill"
              >
                {isl.viName}
              </text>
            )}
          </g>
        );
      })}
    </>
  );
}
