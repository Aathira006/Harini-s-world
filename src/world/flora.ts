import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  getGroundHeight,
  isInsideRiver,
  getPathDistance,
  getRiverCenterZ,
  getRiverHalfWidth,
  WATER_LEVEL,
  TEA_SHOP_POS,
  ANCIENT_TREE_POS,
  MEADOW_START,
  CASTLE_POS,
  WORLD_RADIUS,
} from './terrainMath';
import { KingdomTextures } from './textures';

export interface FloraSystem {
  group: THREE.Group;
  petalPoints: THREE.Points;
  fireflyPoints: THREE.Points;
  update: (elapsed: number, blendNight: number) => void;
  dispose: () => void;
}

/**
 * Animated-film quality botanical environment:
 * - Sculpted multi-branch trees draped with irregular layered alpha-cutout painted leaf & white blossom sprays
 * - Distant ridge canopy silhouettes using layered cutout botanical sprays (zero spheres/blobs!)
 * - Detailed 6-petal cupped white meadow blossoms with golden stamen crowns, curved stems & basal leaves
 * - Crossed painterly grass tuft clusters & woodland fern rosettes swaying smoothly in breeze
 */
export function createFlora(textures: KingdomTextures, isMobile = false): FloraSystem {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const windUniform = { value: 0 };

  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    ...(isMobile ? {} : { bumpMap: textures.barkBump, bumpScale: 0.14 }),
    roughness: 0.92,
    metalness: 0.02,
    color: 0x765a42,
  });

  // Painterly leaf-spray alpha-cutout PBR material with gentle canopy breeze sway
  const foliageCardMat = new THREE.MeshStandardMaterial({
    map: textures.foliageCardMap,
    alphaTest: 0.38,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.0,
  });
  const blossomCardMat = new THREE.MeshStandardMaterial({
    map: textures.blossomCardMap,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.68,
    metalness: 0.0,
  });

  const injectCanopySway = (mat: THREE.MeshStandardMaterial, amp: number) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windUniform;
      shader.vertexShader = 'uniform float uWindTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 wp = modelMatrix * vec4(transformed, 1.0);
        transformed.x += sin(uWindTime * 1.15 + wp.x * 0.25 + wp.y * 0.3) * ${amp.toFixed(3)} * max(uv.y, 0.0);
        transformed.z += cos(uWindTime * 0.95 + wp.z * 0.22 + wp.y * 0.25) * ${(amp * 0.7).toFixed(3)} * max(uv.y, 0.0);
        `
      );
    };
  };
  injectCanopySway(foliageCardMat, 0.14);
  injectCanopySway(blossomCardMat, 0.16);

  // Curved spray plane geometry (gently arched like real hanging boughs)
  const sprayGeo = new THREE.PlaneGeometry(3.4, 3.0, 4, 4);
  const sPos = sprayGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const px = sPos.getX(i);
    const py = sPos.getY(i);
    // Gentle organic dome curvature so cards look volumetric from every angle
    sPos.setZ(i, -(px * px + py * py) * 0.085);
  }
  sprayGeo.computeVertexNormals();

  const mossRockMat = new THREE.MeshStandardMaterial({
    color: 0x625d76,
    roughness: 0.88,
    metalness: 0.04,
    ...(isMobile ? {} : { bumpMap: textures.stoneBump, bumpScale: 0.1 }),
  });

  disposables.push(barkMat, foliageCardMat, blossomCardMat, sprayGeo, mossRockMat);

  // Batching collectors: slashes ~1,800 draw calls from 33 hero trees down to just 3 draw calls!
  const barkGeos: THREE.BufferGeometry[] = [];
  const foliageMatrices: THREE.Matrix4[] = [];
  const blossomMatrices: THREE.Matrix4[] = [];
  const _mLocal = new THREE.Matrix4();
  const _mCard = new THREE.Matrix4();
  const _euler = new THREE.Euler();
  const _quat = new THREE.Quaternion();
  const _scale = new THREE.Vector3();
  const _pos = new THREE.Vector3();

  const pushBarkGeo = (geo: THREE.BufferGeometry, treeMat: THREE.Matrix4) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(treeMat);
    barkGeos.push(g);
    geo.dispose();
  };

  // Collect lush volumetric multi-card botanical bough transforms at any branch tip
  const addBoughSpray = (
    treeMat: THREE.Matrix4,
    pos: THREE.Vector3,
    scale: number,
    isBlossom: boolean,
    seed: number
  ) => {
    const targetList = isBlossom ? blossomMatrices : foliageMatrices;
    // Use 3 intersecting curved cards on laptop, 2 on mobile -> lush volume with way less overdraw!
    const configs: Array<[number, number, number]> = isMobile
      ? [
          [0.16, seed * 1.1, 0.08],
          [-0.24, seed * 1.1 + 1.55, -0.14],
        ]
      : [
          [0.18, seed * 1.1, 0.08],
          [-0.22, seed * 1.1 + 1.05, -0.14],
          [0.42, seed * 1.1 + 2.15, 0.22],
        ];
    configs.forEach(([rx, ry, rz], k) => {
      const s = scale * (0.88 + ((k * 37 + seed) % 10) * 0.032) * (isMobile ? 1.14 : 1.04);
      _euler.set(rx, ry, rz);
      _quat.setFromEuler(_euler);
      _scale.set(s * 1.08, s * 0.92, s);
      _mLocal.compose(pos, _quat, _scale);
      _mCard.multiplyMatrices(treeMat, _mLocal);
      targetList.push(_mCard.clone());
    });
  };

  // Sculpted fairytale tree builder with flaring roots, sinuous trunk, forked branches & batched leaf sprays
  const buildFairytaleTree = (seed: number, treeMat: THREE.Matrix4, hasBlossoms: boolean) => {
    const rng = (offset: number) => {
      const s = Math.sin(seed * 91.7 + offset * 47.3) * 43758.5453;
      return s - Math.floor(s);
    };

    const h = 5.2 + rng(1) * 2.5;
    const baseR = 0.44 + rng(2) * 0.16;

    // 1. Sinuous main trunk anchored deeply below ground so it never floats on slopes
    const trunkPts = [
      new THREE.Vector3(0, -1.15, 0),
      new THREE.Vector3((rng(3) - 0.5) * 0.5, h * 0.3, (rng(4) - 0.5) * 0.5),
      new THREE.Vector3((rng(5) - 0.5) * 0.8, h * 0.66, (rng(6) - 0.5) * 0.8),
      new THREE.Vector3((rng(7) - 0.5) * 0.5, h, (rng(8) - 0.5) * 0.5),
    ];
    const trunkCurve = new THREE.CatmullRomCurve3(trunkPts);
    const trunkGeo = new THREE.TubeGeometry(trunkCurve, isMobile ? 8 : 10, baseR * 0.82, isMobile ? 7 : 8, false);
    const tp = trunkGeo.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const py = tp.getY(i);
      const t = Math.max(0, Math.min(1, py / h));
      const flare = 1.56 * Math.pow(1 - t, 1.45) + 0.3;
      const c = trunkCurve.getPoint(t);
      tp.setX(i, c.x + (tp.getX(i) - c.x) * flare);
      tp.setZ(i, c.z + (tp.getZ(i) - c.z) * flare);
    }
    trunkGeo.computeVertexNormals();
    pushBarkGeo(trunkGeo, treeMat);

    // 2. Exposed mossy anchoring roots sunk deeply underground
    for (let r = 0; r < 4; r++) {
      const ang = (r / 4) * Math.PI * 2 + rng(100 + r) * 0.8;
      const rCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(ang) * baseR * 0.5, 0.9, Math.sin(ang) * baseR * 0.5),
        new THREE.Vector3(Math.cos(ang) * baseR * 1.9, 0.2, Math.sin(ang) * baseR * 1.9),
        new THREE.Vector3(Math.cos(ang + 0.16) * baseR * 3.1, -1.15, Math.sin(ang + 0.16) * baseR * 3.1),
      ]);
      const rGeo = new THREE.TubeGeometry(rCurve, 6, baseR * 0.36, 6, false);
      pushBarkGeo(rGeo, treeMat);
    }

    // 3. Asymmetric graceful sweeping limbs + layered painterly foliage sprays
    const crownStart = trunkPts[2];
    const numBranches = 5;
    for (let b = 0; b < numBranches; b++) {
      const ang = (b / numBranches) * Math.PI * 2 + rng(10 + b) * 0.6;
      const reach = 2.0 + rng(20 + b) * 1.5;
      const bMid = new THREE.Vector3(
        crownStart.x + Math.cos(ang) * reach * 0.52,
        crownStart.y + 1.0 + rng(25 + b) * 0.6,
        crownStart.z + Math.sin(ang) * reach * 0.52
      );
      const bEnd = new THREE.Vector3(
        crownStart.x + Math.cos(ang) * reach,
        h + 0.2 + rng(30 + b) * 1.5,
        crownStart.z + Math.sin(ang) * reach
      );
      const bCurve = new THREE.CatmullRomCurve3([crownStart.clone(), bMid, bEnd]);
      const bGeo = new THREE.TubeGeometry(bCurve, 6, 0.14 + (1 - b / numBranches) * 0.05, 5, false);
      pushBarkGeo(bGeo, treeMat);

      const useBlossom = hasBlossoms && b % 2 === 0;
      addBoughSpray(treeMat, bEnd, 0.94 + rng(40 + b) * 0.38, useBlossom, seed + b * 7);
      addBoughSpray(treeMat, bMid.clone().add(new THREE.Vector3(0, 0.5, 0)), 0.76, false, seed + b * 13);
    }

    // Crown apex irregular airy sprays
    addBoughSpray(
      treeMat,
      trunkPts[3].clone().add(new THREE.Vector3(0, 1.35, 0)),
      1.2,
      hasBlossoms,
      seed + 99
    );
  };

  // Curated hero groves framing sightlines without obstructing Castle, Bridge, Tea Shop, or Arrival Meadow
  const treeSpecs: Array<[number, number, number, boolean]> = [
    [-9.6, 28.2, 1.15, true],
    [-14.8, 21.8, 1.28, false],
    [11.4, 26.8, 1.12, true],
    [15.8, 19.5, 1.26, false],
    [17.8, 12.8, 1.15, true],
    [-20.5, 11.8, 1.34, false],
    [-21.8, 3.8, 1.18, true],
    [10.4, 13.8, 0.98, true],
    [-10.6, 2.2, 1.06, true],
    [28.5, 2.5, 1.28, false],
    [27.2, -5.5, 1.22, true],
    [26.0, -14.8, 1.32, true],
    [17.5, -16.8, 1.18, true],
    [13.0, -14.5, 1.08, false],
    [-7.0, -19.5, 1.18, false],
    [-4.8, -28.0, 1.36, false],
    [-10.5, -39.5, 1.4, true],
    [-23.0, -40.2, 1.42, false],
    [-28.5, -31.5, 1.38, true],
    [-25.5, -22.8, 1.3, false],
    [-14.5, -15.5, 1.16, true],
    [-24, -50, 1.55, false],
    [-14, -55, 1.44, true],
    [18, -44, 1.48, false],
    [24, -52, 1.62, true],
    [34, -28, 1.46, false],
    [37, -15, 1.38, false],
    [36, 8, 1.34, false],
    [-38, -24, 1.56, false],
    [-37, -8, 1.46, false],
    [-34, 18, 1.42, false],
    [-24, 34, 1.42, true],
    [20, 34, 1.44, false],
  ];

  const _treeMat = new THREE.Matrix4();
  treeSpecs.forEach(([x, z, sc, blossom], idx) => {
    const y = getGroundHeight(x, z);
    _pos.set(x, y - 0.35, z);
    _euler.set(0, (idx * 2.13) % (Math.PI * 2), 0);
    _quat.setFromEuler(_euler);
    _scale.setScalar(sc);
    _treeMat.compose(_pos, _quat, _scale);
    buildFairytaleTree(idx + 1, _treeMat, blossom);
  });

  // Merge all hero tree trunks, roots & branches into 1 single draw call!
  const mergedBarkGeo = mergeGeometries(barkGeos, false);
  barkGeos.forEach((g) => g.dispose());
  if (mergedBarkGeo) {
    const barkMesh = new THREE.Mesh(mergedBarkGeo, barkMat);
    barkMesh.castShadow = !isMobile;
    barkMesh.receiveShadow = !isMobile;
    group.add(barkMesh);
    disposables.push(mergedBarkGeo);
  }

  // Render ALL hero tree foliage & blossom bough sprays in just 2 InstancedMesh draw calls!
  if (foliageMatrices.length > 0) {
    const fInst = new THREE.InstancedMesh(sprayGeo, foliageCardMat, foliageMatrices.length);
    foliageMatrices.forEach((m, i) => fInst.setMatrixAt(i, m));
    fInst.instanceMatrix.needsUpdate = true;
    fInst.computeBoundingSphere();
    group.add(fInst);
  }
  if (blossomMatrices.length > 0) {
    const bInst = new THREE.InstancedMesh(sprayGeo, blossomCardMat, blossomMatrices.length);
    blossomMatrices.forEach((m, i) => bInst.setMatrixAt(i, m));
    bInst.instanceMatrix.needsUpdate = true;
    bInst.computeBoundingSphere();
    group.add(bInst);
  }

  // Storybook misty valley pine/cypress spires along distant horizon ridges (framing the castle!)
  const dummy = new THREE.Object3D();
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x3b4963, roughness: 0.92, metalness: 0.0 });
  const pineLayerGeo = new THREE.ConeGeometry(1.5, 4.4, 7);
  const pineInst = new THREE.InstancedMesh(pineLayerGeo, pineMat, 48 * 3);
  let pCount = 0;
  for (let i = 0; i < 48; i++) {
    const ang = -Math.PI * 0.92 + (i / 47) * Math.PI * 0.84;
    const rad = 60 + (i % 5) * 4.5;
    const px = Math.cos(ang) * rad;
    const pz = Math.sin(ang) * rad - 10;
    if (Math.hypot(px - CASTLE_POS.x, pz - CASTLE_POS.z) < 15.5) continue;
    const py = getGroundHeight(px, pz);
    const sc = 0.9 + ((i * 13) % 10) * 0.14;
    for (let tier = 0; tier < 3; tier++) {
      dummy.position.set(px, py + (2.0 + tier * 2.2) * sc, pz);
      dummy.rotation.set(0, i * 0.7 + tier, 0);
      const w = (1.15 - tier * 0.25) * sc;
      dummy.scale.set(w, (1.1 - tier * 0.12) * sc, w);
      dummy.updateMatrix();
      pineInst.setMatrixAt(pCount++, dummy.matrix);
    }
  }
  pineInst.count = pCount;
  pineInst.instanceMatrix.needsUpdate = true;
  pineInst.computeBoundingSphere();
  group.add(pineInst);
  disposables.push(pineMat, pineLayerGeo);

  // Distant forested hillside silhouettes using LAYERED CUTOUT CARDS (zero green balls!)
  const distTreeCount = isMobile ? 72 : 112;
  const distCrownMat = new THREE.MeshStandardMaterial({
    map: textures.foliageCardMap,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });
  const distSprayGeo = new THREE.PlaneGeometry(7.2, 6.4);
  const distTrunkGeo = new THREE.CylinderGeometry(0.28, 0.56, 5.2, 6);
  const distCanopyA = new THREE.InstancedMesh(distSprayGeo, distCrownMat, distTreeCount);
  const distCanopyB = new THREE.InstancedMesh(distSprayGeo, distCrownMat, distTreeCount);
  const distTrunks = new THREE.InstancedMesh(distTrunkGeo, barkMat, distTreeCount);
  const colorTmp = new THREE.Color();
  let placedDist = 0;

  for (let i = 0; i < 290 && placedDist < distTreeCount; i++) {
    const ang = (i / 290) * Math.PI * 2 + Math.sin(i * 3.1) * 0.08;
    const rad = 52 + ((i * 37) % 34);
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad - 8;
    if (Math.hypot(x - CASTLE_POS.x, z - CASTLE_POS.z) < 22) continue;
    if (Math.abs(x - CASTLE_POS.x) < 12 && z < -30 && z > -78) continue;
    if (Math.hypot(x, z) > WORLD_RADIUS) continue;

    const y = getGroundHeight(x, z);
    if (y < WATER_LEVEL + 0.5) continue;
    const sc = 0.82 + ((i * 19) % 100) / 100 * 0.85;

    dummy.position.set(x, y + 2.2 * sc, z);
    dummy.rotation.set(0, ang, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    distTrunks.setMatrixAt(placedDist, dummy.matrix);

    dummy.position.set(x, y + 5.9 * sc, z);
    dummy.rotation.set(0, ang + 0.2, 0);
    dummy.scale.set(sc * 1.15, sc * 1.05, sc);
    dummy.updateMatrix();
    distCanopyA.setMatrixAt(placedDist, dummy.matrix);

    dummy.rotation.set(0, ang + Math.PI * 0.5 + 0.2, 0);
    dummy.updateMatrix();
    distCanopyB.setMatrixAt(placedDist, dummy.matrix);

    colorTmp.setRGB(
      0.86 + Math.random() * 0.14,
      0.92 + Math.random() * 0.08,
      0.82 + Math.random() * 0.12
    );
    distCanopyA.setColorAt(placedDist, colorTmp);
    distCanopyB.setColorAt(placedDist, colorTmp);
    placedDist++;
  }
  distCanopyA.count = placedDist;
  distCanopyB.count = placedDist;
  distTrunks.count = placedDist;
  [distCanopyA, distCanopyB, distTrunks].forEach((im) => {
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
  });
  if (distCanopyA.instanceColor) distCanopyA.instanceColor.needsUpdate = true;
  if (distCanopyB.instanceColor) distCanopyB.instanceColor.needsUpdate = true;
  group.add(distTrunks, distCanopyA, distCanopyB);
  disposables.push(distCrownMat, distSprayGeo, distTrunkGeo);

  // 2. SIGNATURE DETAILED 6-PETAL CUPPED WHITE FLOWERS (proper petals, golden centers, curved stems & basal leaves!)
  const maxFlowers = isMobile ? 520 : 820;
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.bezierCurveTo(0.055, 0.04, 0.075, 0.13, 0.025, 0.195);
  petalShape.quadraticCurveTo(0, 0.215, -0.025, 0.195);
  petalShape.bezierCurveTo(-0.075, 0.13, -0.055, 0.04, 0, 0);

  const singlePetal = new THREE.ShapeGeometry(petalShape, 6);
  // Gently cup each petal upward like real cosmos / daisy blossoms
  const spAttr = singlePetal.attributes.position;
  for (let i = 0; i < spAttr.count; i++) {
    const py = spAttr.getY(i);
    spAttr.setZ(i, py * py * 0.72);
  }
  singlePetal.rotateX(-Math.PI / 2 + 0.22);

  const pPosArr: number[] = [];
  const pNormArr: number[] = [];
  for (let p = 0; p < 6; p++) {
    const cloned = singlePetal.clone().rotateY((p / 6) * Math.PI * 2 + (p % 2) * 0.04);
    const nonIdx = cloned.toNonIndexed();
    nonIdx.computeVertexNormals();
    const pos = nonIdx.attributes.position.array as Float32Array;
    const norm = nonIdx.attributes.normal.array as Float32Array;
    for (let k = 0; k < pos.length; k++) pPosArr.push(pos[k]);
    for (let k = 0; k < norm.length; k++) pNormArr.push(norm[k]);
    cloned.dispose();
    nonIdx.dispose();
  }
  singlePetal.dispose();

  const flowerHeadGeo = new THREE.BufferGeometry();
  flowerHeadGeo.setAttribute('position', new THREE.Float32BufferAttribute(pPosArr, 3));
  flowerHeadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(pNormArr, 3));

  const flowerHeadMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.52,
    metalness: 0.0,
    side: THREE.DoubleSide,
    emissive: 0x3b382e,
    emissiveIntensity: 0.14,
  });
  flowerHeadMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniform;
    shader.vertexShader = 'uniform float uWindTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vec4 wInst = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float sway = sin(uWindTime * 1.4 + wInst.x * 0.42 + wInst.z * 0.36) * 0.055;
      transformed.x += sway;
      `
    );
  };

  // Sculpted basal flower leaf pair geometry
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.06, 0.1, 0, 0.24);
  leafShape.quadraticCurveTo(-0.06, 0.1, 0, 0);
  const fLeafSingle = new THREE.ShapeGeometry(leafShape, 5);
  fLeafSingle.rotateX(-Math.PI / 2 + 0.55);
  const blPos: number[] = [];
  const blNorm: number[] = [];
  [0, Math.PI].forEach((rot) => {
    const c = fLeafSingle.clone().rotateY(rot).toNonIndexed();
    c.computeVertexNormals();
    const pa = c.attributes.position.array as Float32Array;
    const na = c.attributes.normal.array as Float32Array;
    for (let k = 0; k < pa.length; k++) blPos.push(pa[k]);
    for (let k = 0; k < na.length; k++) blNorm.push(na[k]);
    c.dispose();
  });
  fLeafSingle.dispose();
  const basalLeafGeo = new THREE.BufferGeometry();
  basalLeafGeo.setAttribute('position', new THREE.Float32BufferAttribute(blPos, 3));
  basalLeafGeo.setAttribute('normal', new THREE.Float32BufferAttribute(blNorm, 3));

  const stemGeo = new THREE.CylinderGeometry(0.012, 0.018, 0.42, 4);
  stemGeo.translate(0, 0.21, 0);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x457434, roughness: 0.84, side: THREE.DoubleSide });
  const centerGeo = new THREE.SphereGeometry(0.048, 7, 5);
  centerGeo.scale(1.1, 0.65, 1.1);
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xf1c553, roughness: 0.55 });

  const flowerHeads = new THREE.InstancedMesh(flowerHeadGeo, flowerHeadMat, maxFlowers);
  const flowerCenters = new THREE.InstancedMesh(centerGeo, centerMat, maxFlowers);
  const flowerStems = new THREE.InstancedMesh(stemGeo, stemMat, maxFlowers);
  const flowerLeaves = new THREE.InstancedMesh(basalLeafGeo, stemMat, maxFlowers);

  let fIdx = 0;
  for (let i = 0; i < maxFlowers * 3.5 && fIdx < maxFlowers; i++) {
    const rad = Math.sqrt(Math.random()) * 42;
    const ang = Math.random() * Math.PI * 2;
    let x = Math.cos(ang) * rad;
    let z = Math.sin(ang) * rad + 4;

    if (i % 3 === 0) {
      x = MEADOW_START.x + (Math.random() - 0.5) * 30;
      z = MEADOW_START.z - 3 + (Math.random() - 0.5) * 26;
    } else if (i % 8 === 0) {
      x = TEA_SHOP_POS.x + (Math.random() - 0.5) * 14;
      z = TEA_SHOP_POS.z + (Math.random() - 0.5) * 14;
      if (Math.hypot(x - TEA_SHOP_POS.x, z - TEA_SHOP_POS.z) < 3.6) continue;
    }

    if (isInsideRiver(x, z, 0.8)) continue;
    if (getPathDistance(x, z) < 1.25) continue;
    if (Math.hypot(x - ANCIENT_TREE_POS.x, z - ANCIENT_TREE_POS.z) < 5.0) continue;
    if (Math.hypot(x + 36.8, z + 15.8) < 13.5) continue;
    const y = getGroundHeight(x, z);
    if (y < WATER_LEVEL + 0.35 || y > 9.6) continue;

    const sc = 0.72 + Math.random() * 0.96;
    const stemH = 0.62 + Math.random() * 0.88;
    const rotY = Math.random() * Math.PI * 2;
    const tiltX = (Math.random() - 0.5) * 0.24;
    const tiltZ = (Math.random() - 0.5) * 0.22;

    dummy.position.set(x, y - 0.04, z);
    dummy.rotation.set(tiltX, rotY, tiltZ);
    dummy.scale.set(sc, stemH, sc);
    dummy.updateMatrix();
    flowerStems.setMatrixAt(fIdx, dummy.matrix);

    dummy.position.set(x, y + 0.09, z);
    dummy.scale.setScalar(sc * 1.05);
    dummy.updateMatrix();
    flowerLeaves.setMatrixAt(fIdx, dummy.matrix);

    dummy.position.set(x, y + 0.39 * stemH, z);
    dummy.scale.setScalar(sc * 1.16);
    dummy.updateMatrix();
    flowerHeads.setMatrixAt(fIdx, dummy.matrix);
    flowerCenters.setMatrixAt(fIdx, dummy.matrix);

    // Signature white meadow blossoms with delicate soft lavender/blush accents matching the twilight theme!
    if (fIdx % 6 === 0 && x < -2) {
      colorTmp.setRGB(0.84, 0.76, 1.0); // soft fairytale lavender along cool bank
    } else if (fIdx % 11 === 0) {
      colorTmp.setRGB(1.0, 0.88, 0.94); // whisper blush petal
    } else {
      colorTmp.setRGB(
        0.96 + Math.random() * 0.04,
        0.95 + Math.random() * 0.04,
        0.9 + Math.random() * 0.1
      );
    }
    flowerHeads.setColorAt(fIdx, colorTmp);
    fIdx++;
  }
  [flowerHeads, flowerCenters, flowerStems, flowerLeaves].forEach((im) => {
    im.count = fIdx;
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
  });
  if (flowerHeads.instanceColor) flowerHeads.instanceColor.needsUpdate = true;
  group.add(flowerStems, flowerLeaves, flowerHeads, flowerCenters);
  disposables.push(flowerHeadGeo, flowerHeadMat, centerGeo, centerMat, stemGeo, stemMat, basalLeafGeo);

  // 3. Crossed Painterly Arched GRASS TUFT Cutout Clusters (lush soft meadow texture!)
  const grassCount = isMobile ? 380 : 640;
  const tuftGeo = new THREE.PlaneGeometry(0.95, 0.65);
  tuftGeo.translate(0, 0.3, 0);
  const tuftMat = new THREE.MeshStandardMaterial({
    map: textures.grassTuftMap,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.86,
  });
  tuftMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniform;
    shader.vertexShader = 'uniform float uWindTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vec4 gi = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      transformed.x += sin(uWindTime * 1.55 + gi.x * 0.45 + gi.z * 0.4) * 0.09 * max(uv.y, 0.0);
      `
    );
  };
  const tuftA = new THREE.InstancedMesh(tuftGeo, tuftMat, grassCount);
  const tuftB = new THREE.InstancedMesh(tuftGeo, tuftMat, grassCount);
  let gIdx = 0;
  for (let i = 0; i < grassCount * 2.5 && gIdx < grassCount; i++) {
    const rad = Math.sqrt(Math.random()) * 40;
    const ang = Math.random() * Math.PI * 2;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad + 4;
    if (isInsideRiver(x, z, 0.45)) continue;
    if (getPathDistance(x, z) < 1.2) continue;
    if (Math.hypot(x - ANCIENT_TREE_POS.x, z - ANCIENT_TREE_POS.z) < 4.5) continue;
    if (Math.hypot(x - TEA_SHOP_POS.x, z - TEA_SHOP_POS.z) < 3.7) continue;
    if (Math.hypot(x + 36.8, z + 15.8) < 12.8) continue;
    const y = getGroundHeight(x, z);
    if (y < WATER_LEVEL + 0.25 || y > 9.5) continue;

    const ry = Math.random() * Math.PI;
    const sc = 0.72 + Math.random() * 0.85;
    dummy.position.set(x, y - 0.04, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(sc, sc * (0.75 + Math.random() * 0.55), sc);
    dummy.updateMatrix();
    tuftA.setMatrixAt(gIdx, dummy.matrix);

    dummy.rotation.set(0, ry + Math.PI * 0.5, 0);
    dummy.updateMatrix();
    tuftB.setMatrixAt(gIdx, dummy.matrix);

    colorTmp.setRGB(0.9 + Math.random() * 0.14, 0.92 + Math.random() * 0.12, 0.86 + Math.random() * 0.12);
    tuftA.setColorAt(gIdx, colorTmp);
    tuftB.setColorAt(gIdx, colorTmp);
    gIdx++;
  }
  [tuftA, tuftB].forEach((im) => {
    im.count = gIdx;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
  });
  group.add(tuftA, tuftB);
  disposables.push(tuftGeo, tuftMat);

  // 4. Woodland FERN Rosettes framing trees, riverbanks, waterfall & Ancient Tree roots
  const fernGeo = new THREE.PlaneGeometry(0.95, 1.05);
  fernGeo.translate(0, 0.5, 0);
  const fernMat = new THREE.MeshStandardMaterial({
    map: textures.fernFrondMap,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.8,
  });
  const fernCenters: Array<[number, number, number]> = [
    [-16.5, -3.5, 1.25], [-19.2, -5.8, 1.4], [-14.2, -0.5, 1.1],
    [-10.2, 8.2, 1.05], [8.5, 8.4, 1.0], [13.5, 3.8, 1.1],
    [-11.8, -25.8, 1.3], [-21.5, -26.2, 1.45], [-9.2, -31.5, 1.35],
    [-23.5, -33.0, 1.5], [16.5, -10.2, 1.05], [24.2, -10.8, 1.15],
    [-4.8, 18.2, 0.95], [4.6, 18.4, 0.95], [-10.5, 14.5, 1.1],
  ];
  const fernInst = new THREE.InstancedMesh(fernGeo, fernMat, fernCenters.length * 5);
  let fnIdx = 0;
  fernCenters.forEach(([fx, fz, fScale]) => {
    const fy = getGroundHeight(fx, fz);
    for (let k = 0; k < 5; k++) {
      dummy.position.set(fx, fy - 0.02, fz);
      dummy.rotation.set(0.68, (k / 5) * Math.PI * 2, 0);
      dummy.scale.setScalar(fScale * (0.85 + (k % 2) * 0.22));
      dummy.updateMatrix();
      fernInst.setMatrixAt(fnIdx++, dummy.matrix);
    }
  });
  fernInst.count = fnIdx;
  fernInst.instanceMatrix.needsUpdate = true;
  fernInst.computeBoundingSphere();
  group.add(fernInst);
  disposables.push(fernGeo, fernMat);

  // 5. Riverbank Lily Pads & White Water Lilies + Mossy Boulders
  const lilyGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.03, 14, 1, false, 0.25, Math.PI * 1.88);
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x3b7242, roughness: 0.7 });
  const lilyPositions: Array<[number, number]> = [];
  for (let x = -24; x <= 34; x += 2.5) {
    const cz = getRiverCenterZ(x);
    const hw = getRiverHalfWidth(x);
    const offset = Math.sin(x * 1.7) * 0.52 * (hw - 0.85);
    if (Math.abs(x) < 2.8) continue;
    lilyPositions.push([x, cz + offset]);
  }
  const lilyPads = new THREE.InstancedMesh(lilyGeo, lilyMat, lilyPositions.length);
  lilyPositions.forEach(([lx, lz], i) => {
    const s = 0.72 + (i % 4) * 0.22;
    dummy.position.set(lx, WATER_LEVEL + 0.035, lz);
    dummy.rotation.set(0, i * 1.3, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    lilyPads.setMatrixAt(i, dummy.matrix);
  });
  lilyPads.instanceMatrix.needsUpdate = true;
  lilyPads.computeBoundingSphere();
  group.add(lilyPads);
  disposables.push(lilyGeo, lilyMat);

  const rockGeo = new THREE.DodecahedronGeometry(1.0, 2); // smoother sculpted organic stone
  const rockSpots: Array<[number, number, number, number]> = [
    [-20.0, -7.2, 1.45, 0.85],
    [-16.0, -2.5, 1.15, 0.72],
    [-7.5, 8.8, 0.9, 0.55],
    [8.2, 7.6, 1.1, 0.62],
    [13.8, 4.4, 1.25, 0.7],
    [-11.5, -26.5, 0.95, 0.6],
    [-21.5, -26.2, 1.15, 0.75],
    [14.2, -11.5, 0.85, 0.55],
    [-18.6, -15.8, 2.2, 1.9],
    [-28.8, -8.5, 2.1, 1.6],
  ];
  const rockInst = new THREE.InstancedMesh(rockGeo, mossRockMat, rockSpots.length);
  rockSpots.forEach(([rx, rz, sx, sy], idx) => {
    const ry = getGroundHeight(rx, rz);
    dummy.position.set(rx, ry + sy * 0.25 - 0.35, rz);
    dummy.scale.set(sx, sy, sx * (0.85 + (idx % 3) * 0.14));
    dummy.rotation.set(idx * 0.4, idx * 1.1, idx * 0.25);
    dummy.updateMatrix();
    rockInst.setMatrixAt(idx, dummy.matrix);
  });
  rockInst.instanceMatrix.needsUpdate = true;
  rockInst.computeBoundingSphere();
  rockInst.castShadow = !isMobile;
  rockInst.receiveShadow = !isMobile;
  group.add(rockInst);
  disposables.push(rockGeo);

  // 6. Drifting White Blossom Petals & Serene Fireflies
  const petalCount = isMobile ? 54 : 96;
  const pArr = new Float32Array(petalCount * 3);
  const pSeeds = new Float32Array(petalCount);
  for (let i = 0; i < petalCount; i++) {
    pArr[i * 3] = (Math.random() - 0.5) * 68;
    pArr[i * 3 + 1] = 1.0 + Math.random() * 11;
    pArr[i * 3 + 2] = (Math.random() - 0.5) * 68 + 4;
    pSeeds[i] = Math.random() * Math.PI * 2;
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
  const petalMat = new THREE.PointsMaterial({
    map: textures.flowerPetal,
    color: 0xfffaf0,
    size: 0.24,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  const petalPoints = new THREE.Points(petalGeo, petalMat);

  const ffCount = isMobile ? 34 : 62;
  const ffArr = new Float32Array(ffCount * 3);
  const ffSeeds = new Float32Array(ffCount);
  for (let i = 0; i < ffCount; i++) {
    if (i < 18) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.6 + Math.random() * 2.1;
      ffArr[i * 3] = ANCIENT_TREE_POS.x + Math.cos(ang) * rad;
      ffArr[i * 3 + 1] = 2.6 + Math.random() * 2.4;
      ffArr[i * 3 + 2] = ANCIENT_TREE_POS.z + Math.sin(ang) * rad;
    } else if (i < 34) {
      ffArr[i * 3] = TEA_SHOP_POS.x + (Math.random() - 0.5) * 10;
      ffArr[i * 3 + 1] = 2.0 + Math.random() * 3.0;
      ffArr[i * 3 + 2] = TEA_SHOP_POS.z + (Math.random() - 0.5) * 10;
    } else {
      const rx = (Math.random() - 0.5) * 58;
      const rz = (Math.random() - 0.5) * 56 + 4;
      ffArr[i * 3] = rx;
      ffArr[i * 3 + 1] = Math.max(WATER_LEVEL + 0.8, getGroundHeight(rx, rz)) + 0.8 + Math.random() * 2.6;
      ffArr[i * 3 + 2] = rz;
    }
    ffSeeds[i] = Math.random() * Math.PI * 2;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffArr, 3));
  const ffMat = new THREE.PointsMaterial({
    map: textures.flowerPetal,
    color: 0xf7dca2,
    size: 0.28,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fireflyPoints = new THREE.Points(ffGeo, ffMat);

  disposables.push(petalGeo, petalMat, ffGeo, ffMat);

  const update = (elapsed: number, blendNight: number) => {
    windUniform.value = elapsed;

    const pp = petalGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < petalCount; i++) {
      pp[i * 3] += Math.sin(elapsed * 0.45 + pSeeds[i]) * 0.012 + 0.008;
      pp[i * 3 + 1] -= 0.014;
      pp[i * 3 + 2] += Math.cos(elapsed * 0.35 + pSeeds[i]) * 0.009;
      if (pp[i * 3 + 1] < 0.7) {
        pp[i * 3 + 1] = 10.5 + (i % 4) * 0.6;
        pp[i * 3] = Math.sin(i * 19.3 + elapsed * 0.1) * 0.5 * 64;
      }
      if (pp[i * 3] > 36) pp[i * 3] = -36;
    }
    petalGeo.attributes.position.needsUpdate = true;
    petalMat.opacity = 0.76 - blendNight * 0.36;

    const fp = ffGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < ffCount; i++) {
      fp[i * 3] += Math.sin(elapsed * 0.65 + ffSeeds[i]) * 0.004;
      fp[i * 3 + 1] += Math.cos(elapsed * 0.9 + ffSeeds[i] * 1.3) * 0.003;
      fp[i * 3 + 2] += Math.sin(elapsed * 0.5 + ffSeeds[i] * 0.7) * 0.004;
    }
    ffGeo.attributes.position.needsUpdate = true;
    ffMat.opacity = 0.22 + blendNight * 0.68;
  };

  return {
    group,
    petalPoints,
    fireflyPoints,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
