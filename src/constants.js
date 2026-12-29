export const GLOBE_CENTER_Y = 2.85;
export const GLOBE_RADIUS = 2.65;
export const STAGE_BASE_Y = 1.40;
export const STAGE_RADIUS =
  Math.sqrt(
    GLOBE_RADIUS * GLOBE_RADIUS -
      (GLOBE_CENTER_Y - STAGE_BASE_Y) * (GLOBE_CENTER_Y - STAGE_BASE_Y)
  ) - 0.025; // ~2.19

export const TRAIN_TRACK_RADIUS = 1.80;
export const TRAIN_RAIL_Y = STAGE_BASE_Y + 0.095;

/**
 * Shared procedural snow terrain height inside the snow globe.
 * Levels out seamlessly along the circular railway terrace so the steam train
 * glides smoothly with zero clipping or floating.
 */
export function getTerrainHeight(x, z) {
  const r = Math.hypot(x, z);
  let h = STAGE_BASE_Y + 0.09;

  // Soft mound near the cottage (back-left)
  const dCottage = Math.hypot(x + 0.72, z + 0.58);
  h += Math.exp(-(dCottage * dCottage) / 1.15) * 0.21;

  // Gentle rise behind the tree (back-right)
  const dTreeHill = Math.hypot(x - 0.78, z + 0.56);
  h += Math.exp(-(dTreeHill * dTreeHill) / 1.25) * 0.14;

  // Slight welcoming mound under Santa/foreground center
  const dFront = Math.hypot(x + 0.14, z - 0.65);
  h += Math.exp(-(dFront * dFront) / 1.2) * 0.05;

  // Subtle organic rolling drifts
  h += Math.sin(x * 1.9 + 0.4) * Math.cos(z * 1.7 - 0.3) * 0.03;
  h += Math.sin(x * 3.8 - z * 2.9) * 0.012;

  // Winding sunken snow path from cottage front door to front-center
  const pathCenterX = -0.35 + Math.sin((z - 0.15) * 1.5) * 0.22;
  if (z > -0.25 && z < 1.55) {
    const dp = Math.abs(x - pathCenterX);
    const along =
      Math.min(1, Math.max(0, (z + 0.25) / 0.32)) *
      Math.min(1, Math.max(0, (1.55 - z) / 0.35));
    h -= Math.exp(-(dp * dp) / 0.10) * 0.05 * along;
  }

  // Perfectly level circular railway embankment around r = 1.80
  const distTrack = Math.abs(r - TRAIN_TRACK_RADIUS);
  if (distTrack < 0.24) {
    const blend = 1 - smoothstep(0.08, 0.24, distTrack);
    h = h * (1 - blend) + TRAIN_RAIL_Y * blend;
  }

  // Smooth bevel downward right at the brass collar so snow tucks cleanly in
  const edgeStart = STAGE_RADIUS - 0.18;
  if (r > edgeStart) {
    const t = Math.min(1, (r - edgeStart) / (STAGE_RADIUS - edgeStart));
    h -= t * t * 0.12;
  }

  return h;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
