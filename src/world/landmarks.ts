import * as THREE from 'three';
import {
  getGroundHeight,
  getBridgeCenterZ,
  getBridgeDeckHeight,
  BRIDGE_POS,
  TEA_SHOP_POS,
  ANCIENT_TREE_POS,
  ANCIENT_TREE_DOOR_YAW,
  ANCIENT_TREE_INNER_RADIUS,
  CASTLE_POS,
} from './terrainMath';
import { KingdomTextures } from './textures';
import { MEMORIES, MemoryItem } from './storyData';

export interface InteractiveTarget {
  id: string;
  kind: 'memory' | 'letter' | 'teapot';
  mesh: THREE.Object3D;
  position: THREE.Vector3;
  memory?: MemoryItem;
}

export interface LandmarksSystem {
  group: THREE.Group;
  interactables: InteractiveTarget[];
  lanternLights: THREE.PointLight[];
  letterGroup: THREE.Group;
  letterWorldPos: THREE.Vector3;
  setLetterOpenProgress: (progress: number) => void;
  update: (elapsed: number, blendNight: number, letterHover: number) => void;
  dispose: () => void;
}

export function createLandmarks(textures: KingdomTextures, isMobile = false): LandmarksSystem {
  const group = new THREE.Group();
  const interactables: InteractiveTarget[] = [];
  const lanternLights: THREE.PointLight[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  // Shared calibrated PBR materials
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    ...(isMobile ? {} : { bumpMap: textures.stoneBump, bumpScale: 0.08 }),
    roughness: 0.86,
    metalness: 0.02,
    color: 0xe3dac8,
  });
  const warmWoodMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    roughness: 0.62,
    metalness: 0.02,
    color: 0xa67c56,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    roughness: 0.72,
    metalness: 0.02,
    color: 0x6f4e34,
  });
  const ivoryMat = new THREE.MeshStandardMaterial({
    color: 0xf7f1e5,
    roughness: 0.36,
    metalness: 0.04,
  });
  const porcelainMat = new THREE.MeshStandardMaterial({
    map: textures.porcelainMap,
    color: 0xffffff,
    roughness: 0.16,
    metalness: 0.06,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xc9a050,
    roughness: 0.28,
    metalness: 0.85,
  });
  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    ...(isMobile ? {} : { bumpMap: textures.barkBump, bumpScale: 0.14 }),
    roughness: 0.92,
    metalness: 0.02,
    color: 0x6d523c,
  });
  const innerBarkMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    ...(isMobile ? {} : { bumpMap: textures.barkBump, bumpScale: 0.08 }),
    roughness: 0.88,
    metalness: 0.02,
    color: 0x5c4430,
    side: THREE.DoubleSide,
  });
  const canopyDeepMat = new THREE.MeshStandardMaterial({
    map: textures.foliageCardMap,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.8,
  });
  const canopySunMat = new THREE.MeshStandardMaterial({
    map: textures.foliageCardMap,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.74,
  });
  const blossomMat = new THREE.MeshStandardMaterial({
    map: textures.blossomCardMap,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.65,
  });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4aa,
    emissive: 0xffb958,
    emissiveIntensity: 0.65,
    roughness: 0.3,
  });
  const castleWallMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    roughness: 0.74,
    metalness: 0.04,
    color: 0xf4dfd8,
  });
  const castleRoofMat = new THREE.MeshStandardMaterial({
    color: 0x4b3d63,
    roughness: 0.44,
    metalness: 0.2,
  });
  const castleWinMat = new THREE.MeshStandardMaterial({
    color: 0xffdf99,
    emissive: 0xffbd5c,
    emissiveIntensity: 0.25,
    roughness: 0.25,
  });
  const roseMat = new THREE.MeshStandardMaterial({
    color: 0xfbf7f2,
    roughness: 0.55,
  });
  const mossMat = new THREE.MeshStandardMaterial({
    color: 0x4f7841,
    roughness: 0.9,
  });

  disposables.push(
    stoneMat, warmWoodMat, darkWoodMat, ivoryMat, porcelainMat, goldMat,
    barkMat, innerBarkMat, canopyDeepMat, canopySunMat, blossomMat,
    lanternGlowMat, castleWallMat, castleRoofMat, castleWinMat, roseMat, mossMat
  );

  // =====================================================================
  // 1. WINDING STEPPING-STONE PATHWAYS (flush on terrain across valley)
  // =====================================================================
  const stepGeo = new THREE.CylinderGeometry(0.68, 0.84, 0.44, 9);
  disposables.push(stepGeo);
  const stepCoords: Array<[number, number, number]> = [];

  // Arrival meadow -> Bridge -> Enchanted Royal Fountain plaza
  const bcz = getBridgeCenterZ();
  for (let z = 31; z >= -6; z -= 1.45) {
    if (Math.abs(z - bcz) < 5.3) continue; // bridge deck replaces stepping stones
    const cx = Math.sin(z * 0.12) * 1.4 * THREE.MathUtils.smoothstep(Math.abs(z - 4), 5, 18);
    stepCoords.push([cx + (Math.sin(z * 2.1) * 0.22), z, 0.95]);
  }
  // Fork -> Tea Shop Clearing
  for (let i = 1; i <= 14; i++) {
    const t = i / 14;
    const x = t * 18.2;
    const z = -10 + t * 2.5 + Math.sin(t * Math.PI) * 3.2;
    stepCoords.push([x, z, 0.85]);
  }
  // Fork -> Ancient Tree Hollow Doorway
  for (let i = 1; i <= 14; i++) {
    const t = i / 14;
    const x = -t * 14.0 + Math.sin(t * Math.PI) * 2.8;
    const z = -9.5 - t * 18.5;
    stepCoords.push([x, z, 0.88]);
  }
  // Meadow branch west toward Waterfall lookout
  for (let i = 1; i <= 9; i++) {
    const t = i / 9;
    const x = -t * 14.2;
    const z = 11.5 - t * 7.5 + Math.sin(t * Math.PI) * 1.8;
    stepCoords.push([x, z, 0.76]);
  }

  const stepInst = new THREE.InstancedMesh(stepGeo, stoneMat, stepCoords.length);
  const dummy = new THREE.Object3D();
  stepCoords.forEach(([sx, sz, sc], idx) => {
    const sy = getGroundHeight(sx, sz);
    const gx = getGroundHeight(sx + 0.45, sz) - getGroundHeight(sx - 0.45, sz);
    const gz = getGroundHeight(sx, sz + 0.45) - getGroundHeight(sx, sz - 0.45);
    dummy.position.set(sx, sy - 0.14, sz);
    dummy.rotation.set(Math.atan2(gz, 0.9) * 0.65, idx * 0.85, -Math.atan2(gx, 0.9) * 0.65);
    dummy.scale.set(sc * (1.05 + (idx % 3) * 0.12), 1, sc * (0.78 + (idx % 2) * 0.18));
    dummy.updateMatrix();
    stepInst.setMatrixAt(idx, dummy.matrix);
  });
  stepInst.instanceMatrix.needsUpdate = true;
  stepInst.receiveShadow = true;
  stepInst.computeBoundingSphere();
  group.add(stepInst);

  // =====================================================================
  // 2. SCULPTED ARCHED STONE & TIMBER FOOTBRIDGE
  // =====================================================================
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(BRIDGE_POS.x, 0, bcz);
  const halfLen = 5.5;
  const bridgeW = 3.9;
  const segs = 14;

  for (let i = 0; i < segs; i++) {
    const t0 = -1 + (i / segs) * 2;
    const t1 = -1 + ((i + 1) / segs) * 2;
    const tm = (t0 + t1) * 0.5;
    const zLocal = tm * halfLen;
    const yDeck = getBridgeDeckHeight(BRIDGE_POS.x, bcz + zLocal) ?? 1.5;
    const slope = -2 * tm * (1.75 / halfLen);

    // Timber plank deck
    const plank = new THREE.Mesh(new THREE.BoxGeometry(bridgeW, 0.24, (halfLen * 2) / segs + 0.06), warmWoodMat);
    plank.position.set(0, yDeck - 0.12, zLocal);
    plank.rotation.x = Math.atan(slope) * -1;
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridgeGroup.add(plank);

    // Stone arch fascia skirt underneath
    const archBlock = new THREE.Mesh(new THREE.BoxGeometry(bridgeW + 0.35, 0.65, (halfLen * 2) / segs + 0.08), stoneMat);
    archBlock.position.set(0, yDeck - 0.52, zLocal);
    archBlock.rotation.x = Math.atan(slope) * -1;
    archBlock.castShadow = true;
    archBlock.receiveShadow = true;
    bridgeGroup.add(archBlock);

    // Curved stone side balustrades
    [-1, 1].forEach((side) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.92, 0.26), stoneMat);
      post.position.set(side * (bridgeW * 0.5 + 0.08), yDeck + 0.42, zLocal);
      post.castShadow = true;
      bridgeGroup.add(post);
      if (i < segs - 1) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, (halfLen * 2) / segs + 0.1), stoneMat);
        rail.position.set(side * (bridgeW * 0.5 + 0.08), yDeck + 0.88, zLocal + halfLen / segs);
        rail.rotation.x = Math.atan(slope) * -1;
        bridgeGroup.add(rail);
      }
    });
  }

  // Sculpted abutment piers & warm bridge lantern posts
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const zEnd = sz * (halfLen - 0.2);
    const yEnd = getBridgeDeckHeight(BRIDGE_POS.x, bcz + zEnd) ?? 1.0;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.2, 0.65), stoneMat);
    pier.position.set(sx * (bridgeW * 0.5 + 0.15), yEnd + 0.2, zEnd);
    pier.castShadow = true;
    bridgeGroup.add(pier);

    // Delicate iron-gold lantern finial sitting atop bridge pier
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.16, 6), goldMat);
    cap.position.set(pier.position.x, yEnd + 1.48, zEnd);
    const globe = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.26, 8), lanternGlowMat);
    globe.position.set(pier.position.x, yEnd + 1.32, zEnd);
    bridgeGroup.add(cap, globe);

    if (sz === 1 && !isMobile) {
      const bLight = new THREE.PointLight(0xffcb78, 0.5, 9, 1.8);
      bLight.position.set(pier.position.x, yEnd + 1.4, zEnd);
      bridgeGroup.add(bLight);
      lanternLights.push(bLight);
    }
  });

  // Draped delicate vine & white-blossom garlands curving along both bridge balustrades
  const garlandLeafMat = new THREE.MeshStandardMaterial({ color: 0x4b7b3e, roughness: 0.78 });
  disposables.push(garlandLeafMat);
  [-1, 1].forEach((side) => {
    const xPos = side * (bridgeW * 0.5 + 0.24);
    for (let seg = 0; seg < 2; seg++) {
      const z0 = seg === 0 ? -halfLen + 0.4 : 0.1;
      const z1 = seg === 0 ? -0.1 : halfLen - 0.4;
      const zm = (z0 + z1) * 0.5;
      const y0 = (getBridgeDeckHeight(BRIDGE_POS.x, bcz + z0) ?? 1.2) + 0.85;
      const ym = (getBridgeDeckHeight(BRIDGE_POS.x, bcz + zm) ?? 1.8) + 0.22; // gentle swag droop
      const y1 = (getBridgeDeckHeight(BRIDGE_POS.x, bcz + z1) ?? 1.2) + 0.85;
      const gCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xPos, y0, z0),
        new THREE.Vector3(xPos, ym, zm),
        new THREE.Vector3(xPos, y1, z1),
      ]);
      const vineGeo = new THREE.TubeGeometry(gCurve, 16, 0.045, 6, false);
      const vine = new THREE.Mesh(vineGeo, garlandLeafMat);
      bridgeGroup.add(vine);
      disposables.push(vineGeo);
      for (let f = 1; f <= 6; f++) {
        const pt = gCurve.getPoint(f / 7);
        const blossom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 1), f % 2 === 0 ? roseMat : goldMat);
        blossom.scale.set(1.15, 0.85, 1.15);
        blossom.position.set(pt.x + side * 0.05, pt.y + (f % 2 === 0 ? 0.02 : -0.02), pt.z);
        bridgeGroup.add(blossom);
      }
    }
  });
  group.add(bridgeGroup);

  // =====================================================================
  // 3. GRAND DISTANT FAIRYTALE CASTLE (composite spires, keep & glowing windows)
  // =====================================================================
  const castleGroup = new THREE.Group();
  const cy = getGroundHeight(CASTLE_POS.x, CASTLE_POS.z);
  castleGroup.position.set(CASTLE_POS.x, cy - 0.8, CASTLE_POS.z);

  const addTower = (tx: number, tz: number, radius: number, height: number, spireH: number, hasWin = true) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, tz);
    // Stone base plinth
    const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.12, radius * 1.24, 2.8, 12), stoneMat);
    base.position.y = 1.4;
    // Tall cylindrical tower body
    const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.04, height, 14), castleWallMat);
    body.position.y = 2.4 + height * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    // Corbeled turret collar + ornate golden royal balcony ring
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.18, radius * 0.96, 1.2, 14), stoneMat);
    collar.position.y = 2.4 + height;
    const balcony = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.2, 0.09, 6, 18), goldMat);
    balcony.rotation.x = Math.PI / 2;
    balcony.position.y = 2.4 + height + 0.55;
    // Steep Disney-inspired slate-blue conical spire roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(radius * 1.26, spireH, 16), castleRoofMat);
    roof.position.y = 2.4 + height + spireH * 0.5 + 0.5;
    roof.castShadow = true;
    // Golden finial spire tip
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 2.2, 8), goldMat);
    finial.position.y = 2.4 + height + spireH + 1.3;
    tGroup.add(base, body, collar, balcony, roof, finial);

    // Subtle arched dormer rooflet accenting taller towers
    if (spireH > 7.2) {
      const dormer = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.34, 1.6, 8), castleRoofMat);
      dormer.position.set(0, 2.4 + height + spireH * 0.28, radius * 0.78);
      tGroup.add(dormer);
    }

    if (hasWin) {
      for (let w = 0; w < 3; w++) {
        const ang = (w / 3) * Math.PI * 2 - Math.PI * 0.5;
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.15, 0.25), castleWinMat);
        win.position.set(Math.cos(ang) * radius * 0.94, 2.4 + height * 0.65, Math.sin(ang) * radius * 0.94);
        win.lookAt(tx + Math.cos(ang) * 10, win.position.y, tz + Math.sin(ang) * 10);
        tGroup.add(win);
      }
    }
    castleGroup.add(tGroup);
    return 2.4 + height + spireH + 2.3;
  };

  // Curtain walls & central keep
  const curtain = new THREE.Mesh(new THREE.BoxGeometry(20, 7.2, 9.5), castleWallMat);
  curtain.position.y = 3.6;
  curtain.castShadow = true;
  curtain.receiveShadow = true;
  const upperKeep = new THREE.Mesh(new THREE.BoxGeometry(11.5, 9.8, 8.2), castleWallMat);
  upperKeep.position.set(0, 8.9, -0.6);
  const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 7.2, 4), castleRoofMat);
  keepRoof.position.set(0, 17.2, -0.6);
  keepRoof.rotation.y = Math.PI / 4;
  castleGroup.add(curtain, upperKeep, keepRoof);

  // Grand central spire & slender flanking fairytale turrets
  const centerTopY = addTower(0, -1.0, 2.35, 22.8, 13.8, true);
  const leftTopY = addTower(-6.2, 2.0, 1.72, 14.8, 8.6, true);
  addTower(6.2, 2.0, 1.72, 14.8, 8.6, true);
  addTower(-10.2, -1.6, 1.6, 11.4, 7.0, true);
  addTower(10.2, -1.6, 1.6, 11.4, 7.0, true);
  addTower(-3.4, -3.5, 1.4, 17.6, 9.6, true);
  addTower(3.6, -3.0, 1.32, 16.0, 8.4, true);

  // Fluttering ivory-and-gold royal pennants atop main spires
  const pennantMat = new THREE.MeshStandardMaterial({
    color: 0xfef8ec,
    emissive: 0xebd09a,
    emissiveIntensity: 0.16,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const pShape = new THREE.Shape();
  pShape.moveTo(0, 0.35);
  pShape.lineTo(2.4, 0);
  pShape.lineTo(0, -0.35);
  pShape.closePath();
  const pGeo = new THREE.ShapeGeometry(pShape);
  const pennantMain = new THREE.Mesh(pGeo, pennantMat);
  pennantMain.position.set(0, centerTopY - 0.1, -1.0);
  const pennantSide = new THREE.Mesh(pGeo, pennantMat);
  pennantSide.scale.setScalar(0.75);
  pennantSide.position.set(-6.2, leftTopY - 0.1, 2.0);
  castleGroup.add(pennantMain, pennantSide);
  disposables.push(pennantMat, pGeo);

  // Distant graceful arched stone viaduct extending along the castle hillside ridge
  for (let v = 0; v < 5; v++) {
    const vx = -13.5 - v * 3.8;
    const pierV = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.5, 1.8), stoneMat);
    pierV.position.set(vx, 1.5, 1.8 + v * 0.4);
    const deckV = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.9, 2.1), castleWallMat);
    deckV.position.set(vx - 1.4, 5.2, 1.8 + v * 0.4);
    castleGroup.add(pierV, deckV);
  }

  // Grand glowing castle arched entry gate
  const gate = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.8, 0.6), castleWinMat);
  gate.position.set(0, 2.1, 4.7);
  castleGroup.add(gate);

  // Lush hillside foliage sprays hugging the castle knoll base (matching storybook hilltop silhouettes!)
  const knollSprayGeo = new THREE.PlaneGeometry(6.8, 5.4);
  disposables.push(knollSprayGeo);
  [
    [-11.5, 1.2, 5.6, 1.15], [-7.8, 2.4, 6.2, 1.25], [-4.2, 1.4, 6.8, 1.05],
    [4.4, 1.8, 6.6, 1.12], [8.2, 2.6, 5.8, 1.28], [11.8, 1.4, 4.8, 1.1],
    [-14.2, 0.6, 2.4, 1.0], [13.8, 1.0, 1.2, 1.15],
  ].forEach(([kx, ky, kz, ks], idx) => {
    const spA = new THREE.Mesh(knollSprayGeo, idx % 2 === 0 ? canopySunMat : canopyDeepMat);
    spA.position.set(kx, ky, kz);
    spA.scale.setScalar(ks);
    spA.rotation.set(0.18, idx * 0.6, 0);
    const spB = spA.clone();
    spB.rotation.y += Math.PI * 0.45;
    castleGroup.add(spA, spB);
  });

  // Subtle castle warm horizon glow at night (skipped on mobile where emissive windows shine directly)
  const castleGlow = new THREE.PointLight(0xffcb80, isMobile ? 0 : 0.85, 38, 1.35);
  castleGlow.position.set(0, 14, 8);
  if (!isMobile) castleGroup.add(castleGlow);
  group.add(castleGroup);

  // =====================================================================
  // 4. SUNLIT ROSE & BLOSSOM TEA-SHOP CLEARING (REAL CERAMIC TEAPOT + 2 CUPS!)
  // =====================================================================
  const teaGroup = new THREE.Group();
  const ty = getGroundHeight(TEA_SHOP_POS.x, TEA_SHOP_POS.z);
  teaGroup.position.set(TEA_SHOP_POS.x, ty, TEA_SHOP_POS.z);

  // Circular limestone garden patio floor
  const patio = new THREE.Mesh(new THREE.CylinderGeometry(3.75, 3.9, 0.14, 24), stoneMat);
  patio.position.y = 0.04;
  patio.receiveShadow = true;
  teaGroup.add(patio);

  // Open white-rose pergola framing the clearing
  const postRadius = 3.15;
  const pergolaH = 3.05;
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.3;
    const px = Math.cos(ang) * postRadius;
    const pz = Math.sin(ang) * postRadius;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, pergolaH, 10), ivoryMat);
    post.position.set(px, pergolaH * 0.5, pz);
    post.castShadow = true;
    teaGroup.add(post);

    // Delicate white rose vine clusters climbing the posts
    for (let r = 0; r < 5; r++) {
      const f = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 1), r % 2 === 0 ? roseMat : mossMat);
      f.position.set(
        px + Math.cos(ang + r) * 0.18,
        0.5 + r * 0.55,
        pz + Math.sin(ang + r) * 0.18
      );
      teaGroup.add(f);
    }
  }
  // Ring beam & overhead wooden lattice beams draped with blossoms
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(postRadius, 0.11, 8, 28), ivoryMat);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = pergolaH;
  teaGroup.add(topRing);
  for (let b = -2; b <= 2; b++) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(postRadius * 2.15, 0.12, 0.12), warmWoodMat);
    beam.position.set(0, pergolaH + 0.1, b * 1.15);
    beam.castShadow = true;
    teaGroup.add(beam);
  }
  // Overhead hanging painterly blossom sprays & warm glass lanterns
  const pSprayGeo = new THREE.PlaneGeometry(1.55, 1.35);
  disposables.push(pSprayGeo);
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2;
    const bCluster = new THREE.Mesh(pSprayGeo, k % 2 === 0 ? blossomMat : canopySunMat);
    bCluster.position.set(Math.cos(a) * (postRadius - 0.1), pergolaH + 0.18, Math.sin(a) * (postRadius - 0.1));
    bCluster.rotation.set(Math.PI * 0.42 + (k % 3) * 0.12, a, 0.15);
    teaGroup.add(bCluster);
  }
  for (let l = 0; l < 3; l++) {
    const a = (l / 3) * Math.PI * 2 + 0.5;
    const lx = Math.cos(a) * 1.95;
    const lz = Math.sin(a) * 1.95;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.52, 6), goldMat);
    cord.position.set(lx, pergolaH - 0.24, lz);
    const lan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.24, 8), lanternGlowMat);
    lan.position.set(lx, pergolaH - 0.56, lz);
    teaGroup.add(cord, lan);
  }
  const teaLight = new THREE.PointLight(0xffcb82, 0.9, 12, 1.5);
  teaLight.position.set(0, 2.35, 0);
  teaGroup.add(teaLight);
  lanternLights.push(teaLight);

  // Carved circular oak Tea Table (height 0.78m)
  const tableTopY = 0.84;
  const tableBase = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.46, 0),
    new THREE.Vector2(0.42, 0.08),
    new THREE.Vector2(0.15, 0.2),
    new THREE.Vector2(0.11, 0.45),
    new THREE.Vector2(0.16, 0.62),
    new THREE.Vector2(0.28, 0.78),
  ], 18), warmWoodMat);
  tableBase.position.y = 0.06;
  tableBase.castShadow = true;
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.88, 0.075, 28), warmWoodMat);
  tableTop.position.y = tableTopY;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  // Soft cream linen table runner across center
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.014, 0.56), ivoryMat);
  cloth.position.y = tableTopY + 0.044;
  teaGroup.add(tableBase, tableTop, cloth);

  // Two comfortable curved wooden chairs facing each other across table
  const makeChair = (cx: number, cz: number, rotY: number) => {
    const ch = new THREE.Group();
    ch.position.set(cx, 0.06, cz);
    ch.rotation.y = rotY;
    // 4 tapered legs
    [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.48, 8), darkWoodMat);
      leg.position.set(lx, 0.24, lz);
      leg.castShadow = true;
      ch.add(leg);
    });
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.06, 14), warmWoodMat);
    seat.position.y = 0.49;
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 14), new THREE.MeshStandardMaterial({ color: 0xede2ce, roughness: 0.88 }));
    cushion.position.y = 0.54;
    // Curved slatted backrest
    const backPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.58, 8), darkWoodMat);
    backPostL.position.set(-0.22, 0.78, -0.24);
    backPostL.rotation.x = -0.14;
    const backPostR = backPostL.clone();
    backPostR.position.x = 0.22;
    const backCrest = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.04), warmWoodMat);
    backCrest.position.set(0, 1.04, -0.28);
    const backMid = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.03), warmWoodMat);
    backMid.position.set(0, 0.8, -0.25);
    ch.add(seat, cushion, backPostL, backPostR, backCrest, backMid);
    teaGroup.add(ch);
  };
  makeChair(-1.26, 0, Math.PI / 2);
  makeChair(1.26, 0, -Math.PI / 2);

  // Scalloped Oval Serving Tray
  const trayY = tableTopY + 0.056;
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.028, 22), goldMat);
  tray.scale.set(1.28, 1, 0.82);
  tray.position.set(0, trayY, 0.08);
  teaGroup.add(tray);

  // ---- PROPER RECOGNIZABLE 3D CERAMIC TEAPOT (Lathe body + fitted lid + finial + S-spout + arched handle!) ----
  const teapotGroup = new THREE.Group();
  teapotGroup.position.set(0.0, trayY + 0.015, 0.08);
  teapotGroup.rotation.y = 0.25;

  // Classic graceful rounded porcelain belly via LatheGeometry
  const potProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.125, 0.02),
    new THREE.Vector2(0.175, 0.09),
    new THREE.Vector2(0.19, 0.155),
    new THREE.Vector2(0.165, 0.22),
    new THREE.Vector2(0.115, 0.26),
    new THREE.Vector2(0.105, 0.285),
    new THREE.Vector2(0.116, 0.295),
    new THREE.Vector2(0.098, 0.295),
  ];
  const potBodyGeo = new THREE.LatheGeometry(potProfile, 28);
  const potBody = new THREE.Mesh(potBodyGeo, porcelainMat);
  potBody.castShadow = true;

  // Fitted dome lid with golden knob finial
  const lidGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.104, 0.285),
    new THREE.Vector2(0.092, 0.325),
    new THREE.Vector2(0.04, 0.345),
    new THREE.Vector2(0.0, 0.348),
  ], 22);
  const potLid = new THREE.Mesh(lidGeo, ivoryMat);
  const potKnob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), goldMat);
  potKnob.position.y = 0.368;

  // Clearly visible graceful curved S-spout projecting forward (+X)
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.155, 0.115, 0),
    new THREE.Vector3(0.245, 0.135, 0),
    new THREE.Vector3(0.295, 0.215, 0),
    new THREE.Vector3(0.32, 0.275, 0),
  ]);
  const spoutGeo = new THREE.TubeGeometry(spoutCurve, 16, 0.032, 12, false);
  // Taper spout cleanly toward pouring lip
  const spPos = spoutGeo.attributes.position;
  for (let i = 0; i < spPos.count; i++) {
    const px = spPos.getX(i);
    const t = THREE.MathUtils.clamp((px - 0.15) / 0.17, 0, 1);
    const c = spoutCurve.getPoint(t);
    const s = 1.25 - t * 0.58;
    spPos.setY(i, c.y + (spPos.getY(i) - c.y) * s);
    spPos.setZ(i, c.z + (spPos.getZ(i) - c.z) * s);
  }
  spoutGeo.computeVertexNormals();
  const potSpout = new THREE.Mesh(spoutGeo, ivoryMat);
  potSpout.castShadow = true;

  // Graceful arched ceramic handle on opposite side (-X)
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.145, 0.235, 0),
    new THREE.Vector3(-0.265, 0.245, 0),
    new THREE.Vector3(-0.29, 0.155, 0),
    new THREE.Vector3(-0.245, 0.085, 0),
    new THREE.Vector3(-0.165, 0.095, 0),
  ]);
  const handleGeo = new THREE.TubeGeometry(handleCurve, 16, 0.022, 10, false);
  const potHandle = new THREE.Mesh(handleGeo, goldMat);
  potHandle.castShadow = true;

  teapotGroup.add(potBody, potLid, potKnob, potSpout, potHandle);
  teaGroup.add(teapotGroup);
  disposables.push(potBodyGeo, lidGeo, spoutGeo, handleGeo);

  // ---- TWO SEPARATE PORCELAIN TEA CUPS ON SAUCERS WITH VISIBLE AMBER TEA ----
  const steamSprites: Array<{ sprite: THREE.Sprite; baseX: number; baseY: number; baseZ: number; phase: number }> = [];
  const teaLiquidMat = new THREE.MeshPhysicalMaterial({
    color: 0x9c4c1b,
    roughness: 0.12,
    metalness: 0.0,
    clearcoat: 1.0,
  });
  disposables.push(teaLiquidMat);

  const cupProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.068, 0.03),
    new THREE.Vector2(0.088, 0.095),
    new THREE.Vector2(0.092, 0.105),
    new THREE.Vector2(0.081, 0.105),
    new THREE.Vector2(0.06, 0.035),
    new THREE.Vector2(0.0, 0.015),
  ];
  const cupGeo = new THREE.LatheGeometry(cupProfile, 22);
  const saucerGeo = new THREE.CylinderGeometry(0.135, 0.095, 0.022, 22);
  const liquidGeo = new THREE.CircleGeometry(0.078, 20);
  disposables.push(cupGeo, saucerGeo, liquidGeo);

  const placeTeaCup = (cx: number, cz: number, handleAngle: number) => {
    const cg = new THREE.Group();
    cg.position.set(cx, tableTopY + 0.055, cz);
    cg.rotation.y = handleAngle;

    const saucer = new THREE.Mesh(saucerGeo, ivoryMat);
    saucer.receiveShadow = true;
    const cup = new THREE.Mesh(cupGeo, porcelainMat);
    cup.position.y = 0.012;
    cup.castShadow = true;

    // Delicate small cup handle
    const chCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.082, 0.088, 0),
      new THREE.Vector3(0.128, 0.076, 0),
      new THREE.Vector3(0.122, 0.038, 0),
      new THREE.Vector3(0.072, 0.036, 0),
    ]);
    const chGeo = new THREE.TubeGeometry(chCurve, 10, 0.011, 8, false);
    const cupHandle = new THREE.Mesh(chGeo, goldMat);
    disposables.push(chGeo);

    // Rich warm amber tea visibly filling inside each cup!
    const liquid = new THREE.Mesh(liquidGeo, teaLiquidMat);
    liquid.rotation.x = -Math.PI / 2;
    liquid.position.y = 0.094;

    cg.add(saucer, cup, cupHandle, liquid);
    teaGroup.add(cg);

    // Rising gentle steam wisps above hot tea
    for (let s = 0; s < 3; s++) {
      const sMat = new THREE.SpriteMaterial({
        map: textures.steamPuff,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(sMat);
      sp.scale.set(0.24, 0.32, 1);
      sp.position.set(cx, tableTopY + 0.24 + s * 0.14, cz);
      teaGroup.add(sp);
      steamSprites.push({
        sprite: sp,
        baseX: cx,
        baseY: tableTopY + 0.18,
        baseZ: cz,
        phase: s * 2.1 + cx * 3.0,
      });
    }
  };

  placeTeaCup(-0.56, 0.06, -2.5);
  placeTeaCup(0.56, 0.06, -0.5);

  // Small plate with delicate pastries / biscuits
  const snackPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.02, 18), ivoryMat);
  snackPlate.position.set(-0.22, tableTopY + 0.056, -0.34);
  teaGroup.add(snackPlate);
  const pastryMat = new THREE.MeshStandardMaterial({ color: 0xd9a86e, roughness: 0.72 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfbf4e8, roughness: 0.55 });
  for (let p = 0; p < 3; p++) {
    const a = (p / 3) * Math.PI * 2;
    const tart = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.045, 10), pastryMat);
    tart.position.set(-0.22 + Math.cos(a) * 0.072, tableTopY + 0.088, -0.34 + Math.sin(a) * 0.072);
    const topping = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), creamMat);
    topping.position.set(tart.position.x, tart.position.y + 0.028, tart.position.z);
    teaGroup.add(tart, topping);
  }

  // Slender porcelain flower vase with fresh white blossoms
  const vaseGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.06, 0),
    new THREE.Vector2(0.088, 0.09),
    new THREE.Vector2(0.045, 0.21),
    new THREE.Vector2(0.062, 0.265),
  ], 18);
  const vase = new THREE.Mesh(vaseGeo, ivoryMat);
  vase.position.set(0.24, tableTopY + 0.055, -0.38);
  teaGroup.add(vase);
  disposables.push(vaseGeo);
  for (let fl = 0; fl < 5; fl++) {
    const ang = (fl / 5) * Math.PI * 2;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.007, 0.22, 5), canopySunMat);
    stem.position.set(0.24 + Math.cos(ang) * 0.035, tableTopY + 0.34, -0.38 + Math.sin(ang) * 0.035);
    stem.rotation.set(Math.sin(ang) * 0.28, 0, -Math.cos(ang) * 0.28);
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 1), roseMat);
    head.position.set(0.24 + Math.cos(ang) * 0.072, tableTopY + 0.44 + (fl % 2) * 0.04, -0.38 + Math.sin(ang) * 0.072);
    teaGroup.add(stem, head);
  }

  // Make teapot interactively clickable to discover the shared tea wish memory
  interactables.push({
    id: 'teapot_interact',
    kind: 'teapot',
    mesh: teapotGroup,
    position: new THREE.Vector3(TEA_SHOP_POS.x, ty + tableTopY + 0.25, TEA_SHOP_POS.z + 0.08),
  });
  group.add(teaGroup);

  // =====================================================================
  // 5. MONUMENTAL ANCIENT ENCHANTED TREE WITH REAL 3D HOLLOW CHAMBER!
  // =====================================================================
  const treeGroup = new THREE.Group();
  const atY = getGroundHeight(ANCIENT_TREE_POS.x, ANCIENT_TREE_POS.z);
  treeGroup.position.set(ANCIENT_TREE_POS.x, atY, ANCIENT_TREE_POS.z);

  // Deeply grounded circular mossy earth & stone plinth inside hollow trunk (never floats!)
  const chamberFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(ANCIENT_TREE_INNER_RADIUS + 1.05, ANCIENT_TREE_INNER_RADIUS + 2.4, 2.4, 24),
    mossMat
  );
  chamberFloor.position.y = -1.1;
  chamberFloor.receiveShadow = true;
  treeGroup.add(chamberFloor);

  // REAL 3D HOLLOW TRUNK SHELL: deeply sunk organic curved bark wall segments encircling chamber
  const wallHeight = 10.2;
  const totalWallSegs = 12;
  for (let i = 0; i < totalWallSegs; i++) {
    const segAngle = (i / totalWallSegs) * Math.PI * 2;
    let diff = segAngle - ANCIENT_TREE_DOOR_YAW;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    // Leave open arched doorway!
    const isDoor = Math.abs(diff) < 0.44;
    if (isDoor) {
      // Only place upper curved arch lintel HIGH overhead (leaves 4.2m tall open doorway!)
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 1.35), barkMat);
      const lx = Math.sin(segAngle) * 3.55;
      const lz = Math.cos(segAngle) * 3.55;
      lintel.position.set(lx, 5.85, lz);
      lintel.rotation.y = segAngle;
      lintel.castShadow = true;
      treeGroup.add(lintel);
      continue;
    }

    const rMid = 3.55 + Math.sin(i * 1.9) * 0.16;
    const wx = Math.sin(segAngle) * rMid;
    const wz = Math.cos(segAngle) * rMid;
    const thickness = 1.18;
    const segWidth = (2 * Math.PI * rMid) / totalWallSegs + 0.65;

    const wallGeo = new THREE.CylinderGeometry(segWidth * 0.56, segWidth * 0.72, wallHeight, 8);
    wallGeo.scale(1.0, 1.0, thickness / segWidth);
    const wall = new THREE.Mesh(wallGeo, i % 2 === 0 ? barkMat : innerBarkMat);
    wall.position.set(wx, wallHeight * 0.5 - 2.4, wz);
    wall.rotation.y = segAngle;
    wall.castShadow = true;
    wall.receiveShadow = true;
    treeGroup.add(wall);
    disposables.push(wallGeo);

    // Flared massive twisting buttress roots deeply anchored into the earth (no dangling tips!)
    if (Math.abs(diff) > 0.65) {
      const rootCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.sin(segAngle) * 3.25, 2.5, Math.cos(segAngle) * 3.25),
        new THREE.Vector3(Math.sin(segAngle) * 4.8, 0.9, Math.cos(segAngle) * 4.8),
        new THREE.Vector3(Math.sin(segAngle + 0.14) * 6.5, 0.02, Math.cos(segAngle + 0.14) * 6.5),
        new THREE.Vector3(Math.sin(segAngle + 0.2) * 8.1, -2.4, Math.cos(segAngle + 0.2) * 8.1),
      ]);
      const rGeo = new THREE.TubeGeometry(rootCurve, 12, 0.44, 8, false);
      const root = new THREE.Mesh(rGeo, barkMat);
      root.castShadow = true;
      root.receiveShadow = true;
      treeGroup.add(root);
      disposables.push(rGeo);
    }
  }

  // Sculpted organic gnarled arch frame framing the real hollow doorway, rooted deep underground!
  const doorArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.42, -1.8, 0),
    new THREE.Vector3(-1.55, 2.2, 0.2),
    new THREE.Vector3(-0.92, 3.85, 0.3),
    new THREE.Vector3(0.0, 4.35, 0.25),
    new THREE.Vector3(0.95, 3.8, 0.28),
    new THREE.Vector3(1.52, 2.1, 0.15),
    new THREE.Vector3(1.42, -1.8, 0),
  ]);
  const doorArchGeo = new THREE.TubeGeometry(doorArchCurve, 22, 0.42, 10, false);
  const doorArch = new THREE.Mesh(doorArchGeo, barkMat);
  doorArch.position.set(Math.sin(ANCIENT_TREE_DOOR_YAW) * 3.82, 0, Math.cos(ANCIENT_TREE_DOOR_YAW) * 3.82);
  doorArch.rotation.y = ANCIENT_TREE_DOOR_YAW;
  doorArch.castShadow = true;
  treeGroup.add(doorArch);
  disposables.push(doorArchGeo);

  // Thick deeply seated stone threshold slab outside door
  const threshold = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.1, 1.55), stoneMat);
  threshold.position.set(Math.sin(ANCIENT_TREE_DOOR_YAW) * 3.9, -0.42, Math.cos(ANCIENT_TREE_DOOR_YAW) * 3.9);
  threshold.rotation.y = ANCIENT_TREE_DOOR_YAW;
  threshold.receiveShadow = true;
  treeGroup.add(threshold);

  // Enormous sweeping upper dome ceiling & colossal branching boughs overhead
  const upperTrunkCap = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 3.9, 3.2, 14), barkMat);
  upperTrunkCap.position.y = 8.4;
  upperTrunkCap.castShadow = true;
  treeGroup.add(upperTrunkCap);

  // Arched painterly botanical foliage spray card geometry for Ancient Heart Tree crown
  const atSprayGeo = new THREE.PlaneGeometry(5.6, 4.8, 4, 4);
  const asp = atSprayGeo.attributes.position;
  for (let i = 0; i < asp.count; i++) {
    const px = asp.getX(i);
    const py = asp.getY(i);
    asp.setZ(i, -(px * px + py * py) * 0.042);
  }
  atSprayGeo.computeVertexNormals();
  disposables.push(atSprayGeo);

  const addAncientBoughSpray = (pos: THREE.Vector3, scale: number, mat: THREE.Material, seed: number) => {
    const g = new THREE.Group();
    g.position.copy(pos);
    ([
      [0.2, seed * 0.9, 0.08],
      [-0.24, seed * 0.9 + 1.05, -0.14],
      [0.4, seed * 0.9 + 2.1, 0.2],
      [-0.5, seed * 0.9 + 3.05, -0.12],
    ] as Array<[number, number, number]>).forEach(([rx, ry, rz]) => {
      const m = new THREE.Mesh(atSprayGeo, mat);
      m.scale.set(scale * 1.12, scale * 0.94, scale);
      m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    });
    treeGroup.add(g);
  };

  for (let b = 0; b < 8; b++) {
    const a = (b / 8) * Math.PI * 2;
    const reach = 7.4 + (b % 2) * 2.4;
    const bTop = new THREE.Vector3(Math.cos(a) * reach, 11.4 + (b % 3) * 1.3, Math.sin(a) * reach);
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 2.4, 7.6, Math.sin(a) * 2.4),
      new THREE.Vector3(Math.cos(a) * 4.8, 10.2, Math.sin(a) * 4.8),
      bTop,
    ]);
    const bGeo = new THREE.TubeGeometry(bCurve, 10, 0.62, 8, false);
    const bough = new THREE.Mesh(bGeo, barkMat);
    bough.castShadow = true;
    treeGroup.add(bough);
    disposables.push(bGeo);

    // Sweeping irregular layered leaf & white-blossom botanical sprays (zero geometric blobs!)
    addAncientBoughSpray(bTop.clone().add(new THREE.Vector3(0, 0.9, 0)), 1.32, b % 2 === 0 ? blossomMat : canopySunMat, b * 3.1);
    addAncientBoughSpray(
      new THREE.Vector3(Math.cos(a) * 4.8, 10.9, Math.sin(a) * 4.8),
      1.15,
      canopyDeepMat,
      b * 5.7
    );
  }
  addAncientBoughSpray(new THREE.Vector3(0, 14.4, 0), 1.85, blossomMat, 21.3);
  addAncientBoughSpray(new THREE.Vector3(0, 12.9, 0), 1.65, canopySunMat, 11.8);

  // Delicate warm glowing amber light inside the secret hollow chamber
  const chamberLight = new THREE.PointLight(0xffcf82, 2.5, 14, 1.3);
  chamberLight.position.set(0, 3.2, 0);
  treeGroup.add(chamberLight);

  // Soft overhead golden skylight beam filtering down through canopy straight onto the sealed letter!
  const skyShaftMat = new THREE.MeshBasicMaterial({
    color: 0xffe8b0,
    transparent: true,
    opacity: 0.11,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const skyShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 1.85, 6.2, 16, 1, true), skyShaftMat);
  skyShaft.position.set(0, 3.3, 0);
  treeGroup.add(skyShaft);
  disposables.push(skyShaftMat);

  // Glowing crystal lantern alcoves & delicate white blossoms nestled around the curved interior bark walls
  for (let c = 0; c < 6; c++) {
    const a = ANCIENT_TREE_DOOR_YAW + 0.95 + (c / 5) * (Math.PI * 2 - 1.9);
    const rx = Math.sin(a) * 2.82;
    const rz = Math.cos(a) * 2.82;
    const mossPatch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), mossMat);
    mossPatch.scale.set(1.3, 0.48, 1.0);
    mossPatch.position.set(rx, 0.14, rz);
    const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 1), roseMat);
    bloom.position.set(rx * 0.96, 0.34, rz * 0.96);
    treeGroup.add(mossPatch, bloom);

    if (c % 2 === 0) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.32), warmWoodMat);
      shelf.position.set(rx, 1.82, rz);
      shelf.rotation.y = a;
      const orb = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.22, 8), lanternGlowMat);
      orb.position.set(rx * 0.98, 2.0, rz * 0.98);
      treeGroup.add(shelf, orb);
    }
  }

  // Sculpted circular moss-and-timber dais platform cradling the sacred floating antique letter
  const daisBase = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.38, 0.24, 20), warmWoodMat);
  daisBase.position.y = 0.12;
  daisBase.receiveShadow = true;
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.72, 0.62, 14), stoneMat);
  pedestal.position.y = 0.44;
  pedestal.receiveShadow = true;
  const pedTrim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 6, 20), goldMat);
  pedTrim.rotation.x = Math.PI / 2;
  pedTrim.position.y = 0.74;
  treeGroup.add(daisBase, pedestal, pedTrim);

  // Delicate white blossoms ringing the carved wooden dais
  for (let b = 0; b < 7; b++) {
    const ba = (b / 7) * Math.PI * 2;
    const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 1), roseMat);
    fl.position.set(Math.cos(ba) * 1.12, 0.28, Math.sin(ba) * 1.12);
    treeGroup.add(fl);
  }

  // ---- FLOATING CLOSED ANTIQUE 3D PARCHMENT LETTER WITH GOLD-RIMMED HEART WAX SEAL ----
  const letterGroup = new THREE.Group();
  letterGroup.position.set(0, 1.65, 0);

  const paperMat = new THREE.MeshStandardMaterial({
    map: textures.parchmentMap,
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const paperBackMat = new THREE.MeshStandardMaterial({
    color: 0xefe3cb,
    roughness: 0.85,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const waxSealMat = new THREE.MeshStandardMaterial({
    color: 0xa63c46,
    roughness: 0.34,
    metalness: 0.12,
  });
  disposables.push(paperMat, paperBackMat, waxSealMat);

  // Center parchment sheet (opaque thick physical panel)
  const centerSheet = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.62, 0.022), paperMat);
  centerSheet.castShadow = true;
  letterGroup.add(centerSheet);

  // Articulated upper fold flap (hinged cleanly at y = +0.31)
  const topFlapPivot = new THREE.Group();
  topFlapPivot.position.set(0, 0.31, 0);
  const topFlap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.36, 0.016), paperBackMat);
  topFlap.position.set(0, 0.18, 0);
  topFlapPivot.add(topFlap);
  letterGroup.add(topFlapPivot);

  // Articulated lower fold flap (hinged at y = -0.31)
  const botFlapPivot = new THREE.Group();
  botFlapPivot.position.set(0, -0.31, 0);
  const botFlap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.36, 0.016), paperBackMat);
  botFlap.position.set(0, -0.18, 0);
  botFlapPivot.add(botFlap);
  letterGroup.add(botFlapPivot);

  // Rose-crimson wax seal with golden outer rim sitting delicately on top flap
  const waxSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.098, 0.028, 18), waxSealMat);
  waxSeal.rotation.x = Math.PI / 2;
  waxSeal.position.set(0, 0.04, 0.024);
  const sealRim = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.012, 6, 16), goldMat);
  sealRim.position.set(0, 0.04, 0.04);
  topFlapPivot.add(waxSeal, sealRim);

  // Soft warm magical aura glow emanating from inside the letter
  const letterGlow = new THREE.PointLight(0xffdca0, isMobile ? 0 : 1.4, 7, 1.5);
  letterGlow.position.set(0, 0.05, 0.4);
  if (!isMobile) letterGroup.add(letterGlow);

  treeGroup.add(letterGroup);

  const setLetterOpenProgress = (progress: number) => {
    const p = THREE.MathUtils.clamp(progress, 0, 1);
    // Closed: flaps folded over center sheet. Open: flaps unfold gracefully flat revealing full sheet!
    topFlapPivot.rotation.x = THREE.MathUtils.lerp(-Math.PI * 0.96, 0, p);
    botFlapPivot.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.96, 0, p);
    waxSeal.visible = p < 0.72;
    sealRim.visible = p < 0.72;
    letterGlow.intensity = 1.1 + p * 1.4;
  };
  setLetterOpenProgress(0);

  const letterWorldPos = new THREE.Vector3(ANCIENT_TREE_POS.x, atY + 1.65, ANCIENT_TREE_POS.z);
  interactables.push({
    id: 'secret_letter',
    kind: 'letter',
    mesh: letterGroup,
    position: letterWorldPos,
  });

  group.add(treeGroup);

  // =====================================================================
  // 6. NATURAL IN-WORLD HIDDEN MEMORY KEEPSAKES (ALL 10 REAL MEMORIES!)
  // =====================================================================
  const floatingKeepsakes: Array<{ mesh: THREE.Object3D; baseY: number; phase: number }> = [];

  MEMORIES.forEach((mem, idx) => {
    // Tea table cup memories live seamlessly at the tea table cups
    if (mem.style === 'cup') {
      const cyPos = ty + tableTopY + 0.14;
      const cupHit = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.36, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      cupHit.position.set(mem.x, cyPos, mem.z);
      group.add(cupHit);
      interactables.push({
        id: `mem_${mem.id}`,
        kind: 'memory',
        mesh: cupHit,
        position: new THREE.Vector3(mem.x, cyPos, mem.z),
        memory: mem,
      });
      return;
    }

    const my = getGroundHeight(mem.x, mem.z);
    const kGroup = new THREE.Group();
    kGroup.position.set(mem.x, my, mem.z);

    if (mem.style === 'lantern') {
      // Sculpted mossy stone fairytale garden lantern
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.22, 8), stoneMat);
      plinth.position.y = 0.11;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.72, 8), stoneMat);
      post.position.y = 0.56;
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.28, 6), lanternGlowMat);
      housing.position.y = 1.02;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 6), stoneMat);
      roof.position.y = 1.26;
      const flowerAcc = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08, 1), roseMat);
      flowerAcc.position.set(0.2, 0.26, 0.16);
      kGroup.add(plinth, post, housing, roof, flowerAcc);
      floatingKeepsakes.push({ mesh: housing, baseY: 1.02, phase: idx * 1.1 });
    } else if (mem.style === 'bench') {
      // Romantic carved wooden garden bench adorned with white blossoms
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 0.46), warmWoodMat);
      seat.position.y = 0.46;
      seat.castShadow = true;
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.42, 0.06), warmWoodMat);
      back.position.set(0, 0.74, -0.2);
      back.rotation.x = -0.14;
      [-0.62, 0.62].forEach((lx) => {
        const legF = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.08), darkWoodMat);
        legF.position.set(lx, 0.23, 0.16);
        const legB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.88, 0.08), darkWoodMat);
        legB.position.set(lx, 0.44, -0.18);
        kGroup.add(legF, legB);
      });
      // Delicate bouquet resting gently on bench edge
      const bq = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 1), roseMat);
      bq.position.set(0.45, 0.56, 0.02);
      kGroup.add(seat, back, bq);
      kGroup.rotation.y = mem.x > 0 ? -0.65 : 0.72;
    } else if (mem.style === 'musicbox') {
      // Carved ivory & gold keepsake music box resting on mossy waterfall stone
      const ped = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 1), mossMat);
      ped.scale.set(1.2, 0.65, 1.1);
      ped.position.y = 0.22;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.26), ivoryMat);
      box.position.y = 0.6;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.26), goldMat);
      lid.position.set(0, 0.76, -0.1);
      lid.rotation.x = -0.75;
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), lanternGlowMat);
      pearl.position.set(0, 0.74, 0.0);
      kGroup.add(ped, box, lid, pearl);
      floatingKeepsakes.push({ mesh: pearl, baseY: 0.74, phase: idx * 1.4 });
    } else if (mem.style === 'ribbon') {
      // Graceful sunlit wooden garden signpost with swaying ivory ribbons
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 1.65, 8), warmWoodMat);
      post.position.y = 0.82;
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.06), ivoryMat);
      cross.position.set(0.18, 1.44, 0);
      const ribbon1 = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.48), new THREE.MeshStandardMaterial({ color: 0xfff8ed, side: THREE.DoubleSide }));
      ribbon1.position.set(0.55, 1.2, 0.04);
      ribbon1.rotation.z = 0.22;
      const charm = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 1), roseMat);
      charm.position.set(-0.24, 1.48, 0.06);
      kGroup.add(post, cross, ribbon1, charm);
      floatingKeepsakes.push({ mesh: ribbon1, baseY: 1.2, phase: idx * 0.9 });
    } else {
      // Valley Overlook Wish Stone carved with white blossoms & golden heart inlay
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 1), stoneMat);
      stone.scale.set(1.05, 1.35, 0.72);
      stone.position.y = 0.65;
      const inlay = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), lanternGlowMat);
      inlay.position.set(0, 0.88, 0.36);
      const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 1), roseMat);
      fl.position.set(0.32, 0.32, 0.3);
      kGroup.add(stone, inlay, fl);
      floatingKeepsakes.push({ mesh: inlay, baseY: 0.88, phase: idx * 1.2 });
    }

    // Subtle soft amber memory orb aura right above keepsake so Harini naturally notices it
    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe8b5, transparent: true, opacity: 0.68 })
    );
    aura.position.y = 1.15;
    kGroup.add(aura);
    floatingKeepsakes.push({ mesh: aura, baseY: 1.15, phase: idx * 2.3 });

    group.add(kGroup);
    interactables.push({
      id: `mem_${mem.id}`,
      kind: 'memory',
      mesh: kGroup,
      position: new THREE.Vector3(mem.x, my + 0.95, mem.z),
      memory: mem,
    });
  });

  // Gentle arrival blossom arch welcoming Harini softly into the kingdom meadow
  const archGroup = new THREE.Group();
  const ay = getGroundHeight(0, 18.8);
  archGroup.position.set(0, ay, 18.8);
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.4, -0.1, 0),
    new THREE.Vector3(-2.2, 2.5, 0),
    new THREE.Vector3(0, 3.65, 0),
    new THREE.Vector3(2.2, 2.5, 0),
    new THREE.Vector3(2.4, -0.1, 0),
  ]);
  const archTube = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 22, 0.14, 8, false), ivoryMat);
  archTube.castShadow = true;
  archGroup.add(archTube);
  for (let i = 0; i <= 14; i++) {
    const pt = archCurve.getPoint(i / 14);
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), i % 2 === 0 ? roseMat : canopySunMat);
    leaf.position.set(pt.x + (Math.sin(i * 2.3) * 0.16), pt.y + (Math.cos(i * 1.8) * 0.12), pt.z + Math.sin(i * 1.4) * 0.15);
    archGroup.add(leaf);
  }
  group.add(archGroup);

  // =====================================================================
  // 7. SUBTLE VOLUMETRIC GOLDEN SUNBEAM SHAFTS (Ancient Tree & Meadow Glade)
  // =====================================================================
  const sunbeamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uOpacity: { value: 0.14 },
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#ffefc2') },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float horiz = sin(vUv.x * 3.14159);
        horiz = pow(max(horiz, 0.0), 2.2);
        float vert = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float shimmer = 0.85 + 0.15 * sin(uTime * 0.45 + vUv.x * 6.0);
        float a = horiz * vert * uOpacity * shimmer;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });
  const beamGeo = new THREE.PlaneGeometry(5.6, 20.0);
  disposables.push(sunbeamMat, beamGeo);

  const beamSpecs: Array<[number, number, number, number, number]> = [
    // [x, y, z, rotY, rotZ]
    [ANCIENT_TREE_POS.x + 2.2, atY + 8.5, ANCIENT_TREE_POS.z + 3.8, 0.4, -0.34],
    [ANCIENT_TREE_POS.x - 1.4, atY + 9.2, ANCIENT_TREE_POS.z + 5.2, -0.25, -0.36],
    [3.8, 9.6, 15.2, 0.35, -0.38],
    [-4.6, 10.2, 13.4, -0.2, -0.36],
    [TEA_SHOP_POS.x - 2.2, ty + 8.4, TEA_SHOP_POS.z + 1.4, 0.65, -0.34],
    [-9.5, 11.4, -6.5, 0.55, -0.38],
  ];
  beamSpecs.forEach(([bx, by, bz, ry, rz]) => {
    const b1 = new THREE.Mesh(beamGeo, sunbeamMat);
    b1.position.set(bx, by, bz);
    b1.rotation.set(0, ry, rz);
    const b2 = new THREE.Mesh(beamGeo, sunbeamMat);
    b2.position.set(bx, by, bz);
    b2.rotation.set(0, ry + Math.PI * 0.5, rz * 0.7);
    group.add(b1, b2);
  });

  // Softly animate rising tea steam, glowing lanterns, fluttering pennants, sunbeams & floating letter
  const update = (elapsed: number, blendNight: number, letterHover: number) => {
    // Tea steam rises gently and fades
    steamSprites.forEach((st) => {
      const cycle = ((elapsed * 0.42 + st.phase) % 1.0);
      st.sprite.position.set(
        st.baseX + Math.sin(elapsed * 1.1 + st.phase) * 0.05,
        st.baseY + cycle * 0.62,
        st.baseZ + Math.cos(elapsed * 0.9 + st.phase) * 0.04
      );
      const sc = 0.18 + cycle * 0.28;
      st.sprite.scale.set(sc, sc * 1.35, 1);
      (st.sprite.material as THREE.SpriteMaterial).opacity = Math.sin(cycle * Math.PI) * 0.34;
    });

    // Keepsake shimmer breath
    floatingKeepsakes.forEach((fk) => {
      fk.mesh.position.y = fk.baseY + Math.sin(elapsed * 1.6 + fk.phase) * 0.045;
    });

    // Fluttering royal castle pennants waving gently in the highland breeze
    pennantMain.rotation.y = Math.sin(elapsed * 2.2) * 0.28 + 0.18;
    pennantSide.rotation.y = Math.sin(elapsed * 2.6 + 1.1) * 0.32 + 0.12;

    // Volumetric golden sunbeam shafts glow richly in daylight and fade away softly at night
    sunbeamMat.uniforms.uTime.value = elapsed;
    sunbeamMat.uniforms.uOpacity.value = Math.max(0, 0.13 * (1 - blendNight * 1.35));

    // Floating letter hovers gracefully inside the Ancient Tree hollow
    letterGroup.position.y = 1.62 + Math.sin(elapsed * 1.35) * 0.09 + letterHover * 0.14;
    letterGroup.rotation.y = ANCIENT_TREE_DOOR_YAW + Math.sin(elapsed * 0.55) * 0.14;

    // Warm lanterns & castle windows softly glow brighter as night falls
    castleWinMat.emissiveIntensity = 0.22 + blendNight * 1.5;
    lanternGlowMat.emissiveIntensity = 0.45 + blendNight * 1.75;
    castleGlow.intensity = 0.5 + blendNight * 1.9;
    chamberLight.intensity = 2.2 + blendNight * 0.9;
    lanternLights.forEach((lt) => {
      lt.intensity = 0.45 + blendNight * 1.25;
    });
  };

  return {
    group,
    interactables,
    lanternLights,
    letterGroup,
    letterWorldPos,
    setLetterOpenProgress,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
