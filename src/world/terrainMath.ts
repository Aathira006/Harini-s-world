/**
 * Shared deterministic world geometry and heightfield for Harini's Enchanted Kingdom.
 * Every terrain vertex, tree, flower, bridge, creature, tea table, and path stone
 * queries these exact functions so nothing ever floats, sinks, or clips.
 */

export const WORLD_RADIUS = 88;
export const PLAYABLE_RADIUS = 52;
export const WATER_LEVEL = 0.0;

// Key landmark world coordinates
export const MEADOW_START = { x: 0, z: 26 };
export const BRIDGE_POS = { x: 0, z: 4 };
export const TEA_SHOP_POS = { x: 20.5, z: -7.5 };
export const WATERFALL_POS = { x: -25, z: -13.5 };
export const ANCIENT_TREE_POS = { x: -16.5, z: -31.5 };
export const ANCIENT_TREE_DOOR_YAW = 0.52; // Door faces toward south-east clearing (towards center path)
export const ANCIENT_TREE_INNER_RADIUS = 3.2;
export const ANCIENT_TREE_OUTER_RADIUS = 4.3;
export const CASTLE_POS = { x: 4, z: -78 };

export function hash2D(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Center X coordinate of the winding crystal river as a function of Z.
 * The river runs roughly east-west across the valley near z = 4..8, bending
 * gracefully from the western waterfall pool (-25, -13) past the arched bridge (0, 4)
 * toward the sunlit eastern bend (40, 12).
 */
export function getRiverCenterZ(x: number): number {
  // Smooth fairytale curve across the meadow
  const westCurve = x < -4 ? Math.sin((x + 4) * 0.085) * 9.5 + (x + 4) * 0.45 : 0;
  const mainWave = Math.sin(x * 0.075) * 3.8 + Math.cos(x * 0.032) * 1.6;
  return 4.0 + mainWave + westCurve;
}

export function getRiverHalfWidth(x: number): number {
  // Wide turquoise plunge lagoon right beneath the massive Crystal Waterfall
  const poolDist = Math.abs(x + 23.5);
  const poolBulge = Math.exp(-(poolDist * poolDist) / 72) * 5.8;
  // Slightly narrower right beneath the stone bridge
  const bridgePinch = Math.exp(-(x * x) / 36) * 0.55;
  return 3.4 + poolBulge - bridgePinch + Math.sin(x * 0.14) * 0.3;
}

export function getRiverDistance(x: number, z: number): number {
  const cz = getRiverCenterZ(x);
  return Math.abs(z - cz);
}

export function isInsideRiver(x: number, z: number, margin = 0): boolean {
  if (x < -33 || x > 76) return false;
  return getRiverDistance(x, z) < getRiverHalfWidth(x) + margin;
}

/**
 * Distance to the winding main garden footpath (0 = center of stone path).
 */
export function getPathDistance(x: number, z: number): number {
  // Path 1: Meadow Arrival (0, 32) -> Bridge (0, 4) -> Fork (0, -10)
  let d = 999;
  if (z >= -11 && z <= 35) {
    const cx = Math.sin(z * 0.12) * 1.4 * smoothstep(5, 18, Math.abs(z - 4));
    d = Math.min(d, Math.abs(x - cx));
  }
  // Path 2: Fork (0, -10) -> Tea Shop Clearing (20.5, -7.5)
  if (x >= -1.5 && x <= 23.5) {
    const t = Math.max(0, Math.min(1, x / 20.5));
    const cz = -10 + t * 2.5 + Math.sin(t * Math.PI) * 3.2;
    d = Math.min(d, Math.abs(z - cz));
  }
  // Path 3: Fork (0, -10) -> Ancient Tree Clearing (-16.5, -31.5)
  if (z <= -8 && z >= -33.5 && x <= 2 && x >= -20) {
    const t = Math.max(0, Math.min(1, (z + 9.5) / -20.5));
    const cx = -t * 14.2 + Math.sin(t * Math.PI) * 2.8;
    const cz = -9.5 - t * 18.8;
    const dist = Math.hypot(x - cx, z - cz);
    d = Math.min(d, dist);
  }
  // Path 4: Meadow loop west toward waterfall lookout (-14, -4)
  if (x <= 1 && x >= -16 && z >= -8 && z <= 14) {
    const t = Math.max(0, Math.min(1, -x / 15));
    const cz = 11.5 - t * 7.5 + Math.sin(t * Math.PI) * 1.8;
    d = Math.min(d, Math.abs(z - cz));
  }
  return d;
}

export function isOnPath(x: number, z: number): boolean {
  return getPathDistance(x, z) < 1.45;
}

/**
 * Arched stone bridge elevation right across the river at x=0.
 */
export function getBridgeDeckHeight(x: number, z: number): number | null {
  const halfSpanX = 2.05;
  const centerZ = getRiverCenterZ(0); // ~5.6 -> bridge centered at river center
  const halfLengthZ = 5.4;
  if (Math.abs(x - BRIDGE_POS.x) <= halfSpanX && Math.abs(z - centerZ) <= halfLengthZ) {
    const t = (z - centerZ) / halfLengthZ; // -1..1
    const arch = (1 - t * t) * 1.75;
    return 0.92 + arch;
  }
  return null;
}

export function getBridgeCenterZ(): number {
  return getRiverCenterZ(0);
}

/**
 * Natural continuous terrain heightfield.
 * Positive slopes rise into forested hills & castle ridge; riverbed carves gently below WATER_LEVEL.
 */
export function getGroundHeight(x: number, z: number): number {
  // Base rolling pastoral meadow hills
  let h =
    Math.sin(x * 0.048) * Math.cos(z * 0.042) * 1.15 +
    Math.sin(x * 0.11 + 1.2) * Math.sin(z * 0.09 + 0.5) * 0.42 +
    0.85;

  // Grand western mossy canyon cliff amphitheater rising ~21m behind the massive waterfall
  // Positioned west-southwest enough so it NEVER pushes up underneath the Ancient Tree clearing!
  const cliffDx = x + 36.8;
  const cliffDz = z + 15.8;
  const cliffDist = Math.hypot(cliffDx * 0.85, cliffDz * 0.92);
  const cliffBump = (1 - smoothstep(5.5, 20.5, cliffDist)) * 21.5;
  h += cliffBump;

  // Keep arrival meadow soft and open so castle and river read clearly
  const arrivalDist = Math.hypot(x - MEADOW_START.x, z - MEADOW_START.z);
  const arrivalFlat = 1 - smoothstep(4, 15, arrivalDist);
  h = h * (1 - arrivalFlat * 0.55) + 1.45 * (arrivalFlat * 0.55);

  // Flat cosy clearing for Tea Shop pergola & table
  const teaDist = Math.hypot(x - TEA_SHOP_POS.x, z - TEA_SHOP_POS.z);
  const teaFlat = 1 - smoothstep(5.2, 12.2, teaDist);
  h = h * (1 - teaFlat) + 1.42 * teaFlat;

  // Generous flat sacred mossy glade for Ancient Enchanted Tree, ALL roots, Faye & approach stones
  // Applied AFTER cliffBump so the hollow trunk can never float on a hillside!
  const treeDist = Math.hypot(x - ANCIENT_TREE_POS.x, z - ANCIENT_TREE_POS.z);
  const treeFlat = 1 - smoothstep(9.5, 17.0, treeDist);
  h = h * (1 - treeFlat) + 2.05 * treeFlat;

  // Northern elevated sunlit citadel knoll for the fairytale castle (framed on hillside)
  if (z < -42) {
    const northRise = smoothstep(-42, -74, z) * 14.5;
    const castlePlateauDist = Math.hypot(x - CASTLE_POS.x, z - CASTLE_POS.z);
    const plateauFlat = 1 - smoothstep(9, 20, castlePlateauDist);
    h += northRise;
    if (plateauFlat > 0.01) {
      h = h * (1 - plateauFlat) + 15.6 * plateauFlat;
    }
  }

  // Outer rolling forested amphitheater framing the valley naturally (never a walled box)
  const rad = Math.hypot(x, z + 6);
  if (rad > 48) {
    const rim = smoothstep(48, 92, rad);
    const ridgeNoise = Math.sin(Math.atan2(z, x) * 5.0 + 0.8) * 3.8 + Math.cos(x * 0.06) * 2.2;
    h += rim * rim * (14.5 + Math.max(0, ridgeNoise));
  }

  // Carve winding riverbed cleanly beneath WATER_LEVEL
  if (x > -30.5 && x < 82) {
    const rDist = getRiverDistance(x, z);
    const hw = getRiverHalfWidth(x);
    if (rDist < hw + 3.2) {
      const bankFactor = 1 - smoothstep(hw * 0.65, hw + 3.0, rDist);
      const bedHeight = -1.35 + (rDist / (hw + 1.0)) * 0.4;
      h = h * (1 - bankFactor) + bedHeight * bankFactor;
    }
  }

  // Keep bridge approach abutments gently graded
  const bridgeCenterZ = getBridgeCenterZ();
  const abutDist = Math.abs(x - BRIDGE_POS.x);
  if (abutDist < 3.6 && Math.abs(z - bridgeCenterZ) > 3.6 && Math.abs(z - bridgeCenterZ) < 8.5) {
    const f = (1 - smoothstep(1.8, 3.6, abutDist)) * (1 - smoothstep(5.0, 8.5, Math.abs(z - bridgeCenterZ)));
    h = h * (1 - f * 0.8) + 1.02 * (f * 0.8);
  }

  return h;
}

/**
 * Walkable height including the arched stone footbridge deck.
 */
export function getWalkHeight(x: number, z: number): number {
  const bridgeH = getBridgeDeckHeight(x, z);
  if (bridgeH !== null) return bridgeH;
  return Math.max(WATER_LEVEL + 0.2, getGroundHeight(x, z));
}

/**
 * Keeps Harini gently within the valley, out of deep water (unless crossing the bridge),
 * and allows seamless walking right through the open arched doorway into the Ancient Tree's hollow chamber!
 */
export function clampWalkPosition(
  curX: number,
  curZ: number,
  nextX: number,
  nextZ: number
): { x: number; z: number } {
  let x = nextX;
  let z = nextZ;

  // Soft valley boundary
  const r = Math.hypot(x, z + 4);
  if (r > PLAYABLE_RADIUS) {
    const s = PLAYABLE_RADIUS / r;
    x *= s;
    z = (z + 4) * s - 4;
  }

  // Allow crossing over the river ONLY across the arched bridge
  const onBridge = getBridgeDeckHeight(x, z) !== null;
  if (!onBridge && isInsideRiver(x, z, -0.45)) {
    // Allow sliding gently along the riverbank instead of stopping dead
    const onCurBridge = getBridgeDeckHeight(curX, curZ) !== null;
    if (!onCurBridge && !isInsideRiver(curX, z, -0.45)) {
      x = curX;
    } else if (!onCurBridge && !isInsideRiver(x, curZ, -0.45)) {
      z = curZ;
    } else {
      return { x: curX, z: curZ };
    }
  }

  // Keep clear of the Enchanted Royal Fountain marble basin at (0, -10.5)
  const fDist = Math.hypot(x, z + 10.5);
  if (fDist < 2.95) {
    const ang = Math.atan2(z + 10.5, x);
    x = Math.cos(ang) * 2.95;
    z = -10.5 + Math.sin(ang) * 2.95;
  }

  // Keep clear of the Storybook Cottage walls at (25.5, 14.5)
  const cotDist = Math.hypot(x - 25.5, z - 14.5);
  if (cotDist < 4.1) {
    const ang = Math.atan2(z - 14.5, x - 25.5);
    x = 25.5 + Math.cos(ang) * 4.1;
    z = 14.5 + Math.sin(ang) * 4.1;
  }

  // Prevent walking up the sheer vertical waterfall canyon cliff face
  const cliffDist = Math.hypot(x + 36.8, z + 15.8);
  if (cliffDist < 11.4) {
    const ang = Math.atan2(z + 15.8, x + 36.8);
    x = -36.8 + Math.cos(ang) * 11.4;
    z = -15.8 + Math.sin(ang) * 11.4;
  }

  // Ancient Tree Hollow Trunk Collision: solid curved wall WITH a wide open doorway!
  const dx = x - ANCIENT_TREE_POS.x;
  const dz = z - ANCIENT_TREE_POS.z;
  const distToTree = Math.hypot(dx, dz);
  if (distToTree > ANCIENT_TREE_INNER_RADIUS - 0.55 && distToTree < ANCIENT_TREE_OUTER_RADIUS + 0.35) {
    // Angle of the player relative to tree center
    const angle = Math.atan2(dx, dz); // 0 = +Z (south)
    let diff = angle - ANCIENT_TREE_DOOR_YAW;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    // Generous ~52 degree arched doorway opening
    if (Math.abs(diff) > 0.48) {
      // Push gently inward if already inside chamber, or outward if outside
      const curDist = Math.hypot(curX - ANCIENT_TREE_POS.x, curZ - ANCIENT_TREE_POS.z);
      const targetR = curDist < ANCIENT_TREE_INNER_RADIUS ? ANCIENT_TREE_INNER_RADIUS - 0.55 : ANCIENT_TREE_OUTER_RADIUS + 0.35;
      const s = targetR / Math.max(0.001, distToTree);
      x = ANCIENT_TREE_POS.x + dx * s;
      z = ANCIENT_TREE_POS.z + dz * s;
    }
  }

  return { x, z };
}
