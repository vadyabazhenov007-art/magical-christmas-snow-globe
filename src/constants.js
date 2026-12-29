export const GLOBE_CENTER_Y = 2.85;
export const GLOBE_RADIUS = 2.65;
export const STAGE_BASE_Y = 1.40;
export const STAGE_RADIUS =
  Math.sqrt(
    GLOBE_RADIUS * GLOBE_RADIUS -
      (GLOBE_CENTER_Y - STAGE_BASE_Y) * (GLOBE_CENTER_Y - STAGE_BASE_Y)
  ) - 0.025; // ~2.19

/**
 * Shared procedural snow terrain height inside the snow globe.
 * All interior props query this so nothing floats or clips awkwardly.
 */
export function getTerrainHeight(x, z) {
  const r = Math.hypot(x, z);
  let h = STAGE_BASE_Y + 0.09;

  // Soft mound near the cottage (back-left)
  const dCottage = Math.hypot(x + 0.62, z + 0.62);
  h += Math.exp(-(dCottage * dCottage) / 1.45) * 0.22;

  // Gentle rise behind the tree (back-right)
  const dTreeHill = Math.hypot(x - 0.85, z + 0.68);
  h += Math.exp(-(dTreeHill * dTreeHill) / 1.6) * 0.14;

  // Slight welcoming mound under Santa/foreground center
  const dFront = Math.hypot(x + 0.18, z - 0.58);
  h += Math.exp(-(dFront * dFront) / 1.35) * 0.05;

  // Subtle organic rolling drifts
  h += Math.sin(x * 1.9 + 0.4) * Math.cos(z * 1.7 - 0.3) * 0.032;
  h += Math.sin(x * 3.8 - z * 2.9) * 0.014;

  // Winding sunken snow path from cottage front door to front-center
  const pathCenterX = -0.35 + Math.sin((z - 0.15) * 1.5) * 0.24;
  if (z > -0.25 && z < 1.85) {
    const dp = Math.abs(x - pathCenterX);
    const along = Math.min(1, Math.max(0, (z + 0.25) / 0.35)) *
      Math.min(1, Math.max(0, (1.85 - z) / 0.4));
    h -= Math.exp(-(dp * dp) / 0.11) * 0.055 * along;
  }

  // Smooth bevel downward right at the brass collar so snow tucks cleanly in
  const edgeStart = STAGE_RADIUS - 0.22;
  if (r > edgeStart) {
    const t = Math.min(1, (r - edgeStart) / (STAGE_RADIUS - edgeStart));
    h -= t * t * 0.12;
  }

  return h;
}
