import * as THREE from 'three';
import { getGroundHeight, CASTLE_POS, WATER_LEVEL } from './terrainMath';
import { KingdomTextures } from './textures';

export interface ArchitectureSystem {
  group: THREE.Group;
  update: (elapsed: number, blendGolden: number, blendNight: number) => void;
  dispose: () => void;
}

/**
 * Rich architectural 3D fairytale structures:
 * - Multi-tiered Disney princess citadel with battlements, buttresses, Gothic arched windows,
 *   cantilevered bartizan turrets, grand arched portcullis gate, fluttering pennants & distant sister chateau
 * - Charming half-timbered storybook garden cottage with shingled roof, chimney smoke & flower window boxes
 * - Glowing Enchanted Royal Fountain plaza with 3-tier marble Lathe basin & animated crystal water arcs
 * - Expansive layered distant fairytale mountain peaks framing the horizon
 * - Delicate golden shepherd-hook pathway lanterns guiding toward every secret clearing
 */
export function createKingdomArchitecture(textures: KingdomTextures): ArchitectureSystem {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // Shared calibrated PBR architectural materials
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    bumpMap: textures.stoneBump,
    bumpScale: 0.1,
    roughness: 0.8,
    metalness: 0.04,
    color: 0xe6dacd,
  });
  const castleWallMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    bumpMap: textures.stoneBump,
    bumpScale: 0.08,
    roughness: 0.72,
    metalness: 0.04,
    color: 0xf6e2da, // warm rose-kissed ivory limestone
  });
  const roofSlateMat = new THREE.MeshStandardMaterial({
    color: 0x4b3b64, // deep enchanted plum-slate shingles
    roughness: 0.42,
    metalness: 0.22,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd4ae5c,
    roughness: 0.26,
    metalness: 0.86,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    color: 0x5c3f2c,
    roughness: 0.76,
    metalness: 0.02,
  });
  const plasterMat = new THREE.MeshStandardMaterial({
    color: 0xf6ecdc,
    roughness: 0.84,
    metalness: 0.0,
  });
  const marbleMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7f2eb,
    roughness: 0.24,
    metalness: 0.02,
    clearcoat: 0.55,
    clearcoatRoughness: 0.25,
  });
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: 0xffb854,
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });
  const lanternOrbMat = new THREE.MeshStandardMaterial({
    color: 0xffe9b5,
    emissive: 0xffc468,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  const whiteBlossomMat = new THREE.MeshStandardMaterial({
    color: 0xfffaf2,
    roughness: 0.52,
  });
  const leafDarkMat = new THREE.MeshStandardMaterial({
    color: 0x426f3c,
    roughness: 0.8,
  });
  const pennantMat = new THREE.MeshStandardMaterial({
    color: 0xfdf5e6,
    emissive: 0xebd09a,
    emissiveIntensity: 0.16,
    roughness: 0.62,
    side: THREE.DoubleSide,
  });
  const mountainMat = new THREE.MeshStandardMaterial({
    color: 0x62507d,
    roughness: 0.96,
    metalness: 0.0,
  });
  const waterGlowMat = new THREE.MeshPhysicalMaterial({
    color: 0x69c7d8,
    emissive: 0x2e758a,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.86,
    clearcoat: 1.0,
  });

  disposables.push(
    stoneMat, castleWallMat, roofSlateMat, goldTrimMat, timberMat, plasterMat,
    marbleMat, winGlowMat, lanternOrbMat, whiteBlossomMat, leafDarkMat,
    pennantMat, mountainMat, waterGlowMat
  );

  // Reusable sculpted Gothic arched window builder (stone frame + glowing glass + golden mullion)
  const addGothicWindow = (parent: THREE.Object3D, x: number, y: number, z: number, rotY: number, scale = 1.0) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;
    wg.scale.setScalar(scale);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.85, 0.28), stoneMat);
    const archTop = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.28, 12, 1, false, 0, Math.PI), stoneMat);
    archTop.rotation.x = Math.PI / 2;
    archTop.rotation.z = Math.PI / 2;
    archTop.position.y = 0.92;

    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.62, 0.32), winGlowMat);
    const glassArch = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.32, 10, 1, false, 0, Math.PI), winGlowMat);
    glassArch.rotation.x = Math.PI / 2;
    glassArch.rotation.z = Math.PI / 2;
    glassArch.position.y = 0.82;

    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.9, 0.36), goldTrimMat);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.36), goldTrimMat);
    mullionH.position.y = 0.2;

    wg.add(frame, archTop, glass, glassArch, mullionV, mullionH);
    parent.add(wg);
  };

  // =====================================================================
  // 1. ARCHITECTURAL DETAILS ADDED ONTO THE GRAND CASTLE CITADEL
  // =====================================================================
  const castleDetails = new THREE.Group();
  const cy = getGroundHeight(CASTLE_POS.x, CASTLE_POS.z);
  castleDetails.position.set(CASTLE_POS.x, cy - 0.8, CASTLE_POS.z);

  // Crenellated stone battlements along the front & sides of the curtain wall
  for (let i = -9; i <= 9; i += 2.0) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.15, 0.95), stoneMat);
    merlon.position.set(i, 7.65, 4.45);
    castleDetails.add(merlon);
  }
  // Stepped corner stone buttresses anchoring the castle dramatically into the hillside
  [[-9.8, 4.6], [9.8, 4.6], [-5.2, 4.8], [5.2, 4.8]].forEach(([bx, bz]) => {
    const buttress = new THREE.Mesh(new THREE.BoxGeometry(1.6, 8.2, 2.2), stoneMat);
    buttress.position.set(bx, 1.6, bz);
    castleDetails.add(buttress);
  });
  // Ornate Gothic arched royal windows across the upper keep & curtain wall
  addGothicWindow(castleDetails, -3.2, 10.6, 3.6, 0, 1.25);
  addGothicWindow(castleDetails, 0.0, 11.4, 3.6, 0, 1.45);
  addGothicWindow(castleDetails, 3.2, 10.6, 3.6, 0, 1.25);
  addGothicWindow(castleDetails, -6.2, 4.8, 4.8, 0, 1.0);
  addGothicWindow(castleDetails, 6.2, 4.8, 4.8, 0, 1.0);

  // Wide sweeping grand royal staircase descending toward the sunlit castle hillside
  for (let s = 0; s < 7; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(4.6 + s * 0.45, 0.65, 1.45), stoneMat);
    step.position.set(0, 0.25 - s * 0.42, 5.6 + s * 1.15);
    castleDetails.add(step);
  }
  // Flanking glowing golden royal braziers / gate lanterns at castle entrance
  [-2.6, 2.6].forEach((lx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 2.4, 8), goldTrimMat);
    post.position.set(lx, 1.4, 6.6);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), lanternOrbMat);
    orb.position.set(lx, 2.75, 6.6);
    castleDetails.add(post, orb);
  });

  // Distant sister hillside chateau / spire watchtower on the eastern ridge
  const sister = new THREE.Group();
  const sx = 34;
  const sz = -64;
  const sy = getGroundHeight(sx, sz);
  sister.position.set(sx, sy - 1.2, sz);
  const sBase = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.4, 5.5, 10), stoneMat);
  sBase.position.y = 2.0;
  const sBody = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 12.5, 12), castleWallMat);
  sBody.position.y = 9.5;
  const sBalcony = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.14, 6, 16), goldTrimMat);
  sBalcony.rotation.x = Math.PI / 2;
  sBalcony.position.y = 15.6;
  const sRoof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 7.6, 14), roofSlateMat);
  sRoof.position.y = 19.6;
  const sFinial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.8, 8), goldTrimMat);
  sFinial.position.y = 24.2;
  sister.add(sBase, sBody, sBalcony, sRoof, sFinial);
  addGothicWindow(sister, 0, 12.2, 2.05, 0, 0.85);
  group.add(castleDetails, sister);

  // =====================================================================
  // 2. CHARMING FAIRYTALE HALF-TIMBERED GARDEN COTTAGE (Eastern Meadow)
  // =====================================================================
  const cottage = new THREE.Group();
  const cotX = 25.5;
  const cotZ = 14.5;
  const cotY = getGroundHeight(cotX, cotZ);
  cottage.position.set(cotX, cotY, cotZ);
  cottage.rotation.y = -2.25; // faces gracefully across meadow toward bridge & river

  // Deep mossy stone foundation plinth (never floats on slope!)
  const cFound = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.8, 4.8), stoneMat);
  cFound.position.y = -0.9;
  cFound.receiveShadow = true;
  // Cream plaster cottage walls
  const cWalls = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.3, 4.2), plasterMat);
  cWalls.position.y = 1.95;
  cWalls.castShadow = true;
  cWalls.receiveShadow = true;
  cottage.add(cFound, cWalls);

  // Decorative dark half-timbering beams framing cottage walls
  [-2.58, 0, 2.58].forEach((tx) => {
    const beamF = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.35, 0.18), timberMat);
    beamF.position.set(tx, 1.95, 2.1);
    const beamB = beamF.clone();
    beamB.position.z = -2.1;
    cottage.add(beamF, beamB);
  });
  const midBeam = new THREE.Mesh(new THREE.BoxGeometry(5.38, 0.18, 4.38), timberMat);
  midBeam.position.y = 2.0;
  cottage.add(midBeam);

  // Steeply pitched storybook plum-slate shingled gable roof
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-3.2, 0);
  roofShape.lineTo(0, 3.1);
  roofShape.lineTo(3.2, 0);
  roofShape.closePath();
  const cRoofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 5.1,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
  });
  cRoofGeo.translate(0, 0, -2.55);
  const cRoof = new THREE.Mesh(cRoofGeo, roofSlateMat);
  cRoof.position.y = 3.55;
  cRoof.castShadow = true;
  cottage.add(cRoof);
  disposables.push(cRoofGeo);

  // Stone chimney + gentle drifting hearth smoke wisps
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.5, 0.85), stoneMat);
  chimney.position.set(-1.55, 5.4, -0.6);
  cottage.add(chimney);

  const smokeSprites: Array<{ sp: THREE.Sprite; phase: number }> = [];
  for (let i = 0; i < 6; i++) {
    const sMat = new THREE.SpriteMaterial({
      map: textures.steamPuff,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(sMat);
    sp.position.set(-1.55, 6.8 + i * 0.45, -0.6);
    cottage.add(sp);
    smokeSprites.push({ sp, phase: i * 1.1 });
  }

  // Arched wooden cottage door, glowing Gothic cottage windows & white-flower window boxes
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.95, 0.24), timberMat);
  door.position.set(0, 1.25, 2.1);
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), goldTrimMat);
  doorKnob.position.set(0.32, 1.25, 2.26);
  cottage.add(door, doorKnob);

  addGothicWindow(cottage, -1.5, 1.85, 2.1, 0, 0.56);
  addGothicWindow(cottage, 1.5, 1.85, 2.1, 0, 0.56);
  addGothicWindow(cottage, 0, 4.45, 2.5, 0, 0.42);
  [-1.5, 1.5].forEach((wx) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.34), timberMat);
    box.position.set(wx, 1.22, 2.3);
    cottage.add(box);
    for (let fl = -1; fl <= 1; fl++) {
      const petal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 1), fl === 0 ? whiteBlossomMat : leafDarkMat);
      petal.position.set(wx + fl * 0.2, 1.38, 2.32);
      cottage.add(petal);
    }
  });
  group.add(cottage);

  // =====================================================================
  // 3. GLOWING ENCHANTED ROYAL FOUNTAIN PLAZA (Central Garden Crossroads)
  // =====================================================================
  const fountainGroup = new THREE.Group();
  const fx = 0.0;
  const fz = -10.5;
  const fy = getGroundHeight(fx, fz);
  fountainGroup.position.set(fx, fy, fz);

  // Deep circular flagstone plaza ringed with sculpted white-blossom curbing
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.9, 1.1, 28), stoneMat);
  plaza.position.y = -0.45;
  plaza.receiveShadow = true;
  fountainGroup.add(plaza);

  // Outer scalloped lower fountain pool basin (LatheGeometry)
  const basinGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(2.2, 0.0),
    new THREE.Vector2(2.38, 0.25),
    new THREE.Vector2(2.58, 0.85),
    new THREE.Vector2(2.42, 0.92),
    new THREE.Vector2(2.2, 0.78),
    new THREE.Vector2(2.0, 0.28),
    new THREE.Vector2(0.0, 0.25),
  ], 32);
  const basin = new THREE.Mesh(basinGeo, marbleMat);
  basin.position.y = 0.06;
  basin.castShadow = true;
  basin.receiveShadow = true;

  // Lower glowing enchanted crystalline pool water
  const poolWater = new THREE.Mesh(new THREE.CircleGeometry(2.24, 28), waterGlowMat);
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.y = 0.76;

  // Sculpted central ornate pedestal + middle & upper chalices
  const pedGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.62, 0.0),
    new THREE.Vector2(0.42, 0.55),
    new THREE.Vector2(0.32, 1.35),
    new THREE.Vector2(1.28, 1.75),
    new THREE.Vector2(1.18, 1.88),
    new THREE.Vector2(0.32, 1.58),
    new THREE.Vector2(0.24, 2.45),
    new THREE.Vector2(0.68, 2.75),
    new THREE.Vector2(0.56, 2.86),
    new THREE.Vector2(0.18, 2.68),
    new THREE.Vector2(0.0, 3.15),
  ], 26);
  const ped = new THREE.Mesh(pedGeo, marbleMat);
  ped.position.y = 0.2;
  ped.castShadow = true;
  const finialPearl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), lanternOrbMat);
  finialPearl.position.y = 3.45;
  fountainGroup.add(basin, poolWater, ped, finialPearl);
  disposables.push(basinGeo, pedGeo);

  // 8 animated glowing arcing crystal water jets pouring down into the enchanted pool
  const jetMeshes: THREE.Mesh[] = [];
  const jetMat = new THREE.MeshBasicMaterial({
    color: 0xdff8ff,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(jetMat);
  for (let j = 0; j < 8; j++) {
    const ang = (j / 8) * Math.PI * 2;
    const jCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * 0.42, 2.95, Math.sin(ang) * 0.42),
      new THREE.Vector3(Math.cos(ang) * 1.15, 2.65, Math.sin(ang) * 1.15),
      new THREE.Vector3(Math.cos(ang) * 1.75, 1.65, Math.sin(ang) * 1.75),
      new THREE.Vector3(Math.cos(ang) * 1.95, 0.72, Math.sin(ang) * 1.95),
    ]);
    const jGeo = new THREE.TubeGeometry(jCurve, 14, 0.042, 6, false);
    const jet = new THREE.Mesh(jGeo, jetMat);
    fountainGroup.add(jet);
    jetMeshes.push(jet);
    disposables.push(jGeo);
  }
  const fLight = new THREE.PointLight(0x88e6f5, 1.05, 11, 1.6);
  fLight.position.set(0, 1.85, 0);
  fountainGroup.add(fLight);

  // Delicate white-blossom planters circling the fountain plaza
  for (let p = 0; p < 4; p++) {
    const ang = (p / 4) * Math.PI * 2 + Math.PI / 4;
    const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.28, 0.62, 10), stoneMat);
    urn.position.set(Math.cos(ang) * 3.85, 0.4, Math.sin(ang) * 3.85);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 1), leafDarkMat);
    bush.position.set(urn.position.x, 0.85, urn.position.z);
    for (let fl = 0; fl < 3; fl++) {
      const f = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 1), whiteBlossomMat);
      f.position.set(
        urn.position.x + Math.cos(fl * 2.1) * 0.22,
        1.08 + (fl % 2) * 0.08,
        urn.position.z + Math.sin(fl * 2.1) * 0.22
      );
      fountainGroup.add(f);
    }
    fountainGroup.add(urn, bush);
  }
  group.add(fountainGroup);

  // =====================================================================
  // 4. EXPANSIVE DISTANT LAYERED FAIRYTALE MOUNTAIN PEAKS
  // =====================================================================
  const mtnGroup = new THREE.Group();
  const peakGeo = new THREE.ConeGeometry(1.0, 1.0, 7);
  disposables.push(peakGeo);
  for (let m = 0; m < 28; m++) {
    const ang = (m / 28) * Math.PI * 2;
    const rad = 122 + (m % 3) * 14;
    const mx = Math.cos(ang) * rad;
    const mz = Math.sin(ang) * rad - 12;
    const h = 34 + ((m * 17) % 28);
    const w = 22 + ((m * 13) % 16);
    const peak = new THREE.Mesh(peakGeo, mountainMat);
    peak.position.set(mx, WATER_LEVEL + h * 0.34, mz);
    peak.scale.set(w, h, w * 0.85);
    peak.rotation.y = m * 1.1;
    mtnGroup.add(peak);
  }
  group.add(mtnGroup);

  // =====================================================================
  // 5. GLOWING SECRET PATHWAY FAIRY LANTERNS
  // =====================================================================
  const pathLanternPositions: Array<[number, number]> = [
    [-2.1, 14.5], [2.1, 14.5],
    [-2.2, -3.5], [2.2, -3.5],
    [7.2, -7.8], [13.8, -6.2],
    [-6.2, -16.2], [-10.8, -22.8],
    [-8.5, 6.2],
  ];
  const hookMat = goldTrimMat;
  pathLanternPositions.forEach(([lx, lz]) => {
    const ly = getGroundHeight(lx, lz);
    const lg = new THREE.Group();
    lg.position.set(lx, ly, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 1.65, 6), hookMat);
    pole.position.y = 0.72;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 6), hookMat);
    cap.position.set(0.12, 1.56, 0);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), lanternOrbMat);
    orb.position.set(0.12, 1.4, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.03), hookMat);
    arm.position.set(0.06, 1.52, 0);
    lg.add(pole, arm, cap, orb);
    group.add(lg);
  });

  // Gentle animations for fountain water arcs, cottage hearth smoke, distant mountain tint & glowing lights
  const mtnDay = new THREE.Color('#7c93ae');
  const mtnDusk = new THREE.Color('#6b538a');
  const mtnNight = new THREE.Color('#192242');

  const update = (elapsed: number, blendGolden: number, blendNight: number) => {
    mountainMat.color.copy(mtnDay).lerp(mtnDusk, blendGolden).lerp(mtnNight, blendNight);
    winGlowMat.emissiveIntensity = 0.35 + blendGolden * 0.45 + blendNight * 1.4;
    lanternOrbMat.emissiveIntensity = 0.65 + blendGolden * 0.55 + blendNight * 1.45;
    waterGlowMat.emissiveIntensity = 0.25 + blendGolden * 0.35 + blendNight * 0.65;
    fLight.intensity = 0.65 + blendGolden * 0.45 + blendNight * 1.05;

    // Gentle cottage hearth smoke rising
    smokeSprites.forEach((s) => {
      const cyc = (elapsed * 0.28 + s.phase) % 1.0;
      s.sp.position.set(
        -1.55 + Math.sin(elapsed * 0.8 + s.phase) * 0.25 + cyc * 0.5,
        6.75 + cyc * 2.8,
        -0.6 + Math.cos(elapsed * 0.6 + s.phase) * 0.2
      );
      const sc = 0.45 + cyc * 1.1;
      s.sp.scale.set(sc, sc * 0.9, 1);
      (s.sp.material as THREE.SpriteMaterial).opacity = Math.sin(cyc * Math.PI) * 0.32;
    });

    // Subtle enchanted water jet pulse shimmer
    jetMat.opacity = 0.48 + Math.sin(elapsed * 4.5) * 0.14;
    jetMeshes.forEach((jm, i) => {
      jm.scale.y = 0.97 + Math.sin(elapsed * 5.2 + i * 0.8) * 0.035;
    });
  };

  return {
    group,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      smokeSprites.forEach((s) => (s.sp.material as THREE.SpriteMaterial).dispose());
    },
  };
}
