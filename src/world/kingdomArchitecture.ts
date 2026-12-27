import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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
export function createKingdomArchitecture(textures: KingdomTextures, isMobile = false): ArchitectureSystem {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // Shared calibrated PBR architectural materials
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    ...(isMobile ? {} : { bumpMap: textures.stoneBump, bumpScale: 0.1 }),
    roughness: 0.8,
    metalness: 0.04,
    color: 0xe6dacd,
  });
  const castleWallMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    ...(isMobile ? {} : { bumpMap: textures.stoneBump, bumpScale: 0.08 }),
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
  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xf7f2eb,
    roughness: 0.24,
    metalness: 0.06,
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
  const waterGlowMat = new THREE.MeshStandardMaterial({
    color: 0x69c7d8,
    emissive: 0x2e758a,
    emissiveIntensity: 0.35,
    roughness: 0.14,
    metalness: 0.1,
    transparent: true,
    opacity: 0.86,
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

  // Lower fountain pool water surface with real concentric jet ripples, dancing caustics,
  // frothy aerated splash rings, and sky/sun/moon Fresnel reflections (zero extra draw calls!)
  const jetImpactRadius = 1.88;
  const jetCount = 8;
  const fountainWaterUniforms = {
    uTime: { value: 0 },
    uShallow: { value: new THREE.Color('#66cbd6') },
    uDeep: { value: new THREE.Color('#1d657c') },
    uSkyReflect: { value: new THREE.Color('#e4b9da') },
    uSunColor: { value: new THREE.Color('#ffe8c4') },
    uNightFactor: { value: 0 },
  };
  const makePoolShader = (isMainPool: boolean, impactR: number) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        ...fountainWaterUniforms,
        uIsMain: { value: isMainPool ? 1.0 : 0.0 },
        uImpactR: { value: impactR },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vLocal;
        varying vec3 vWorldPos;
        void main() {
          vec3 p = position;
          vLocal = p.xy;
          float r = length(p.xy);
          float ang = atan(p.y, p.x);
          // Delicate concentric surface waves driven by falling water
          float wave = sin(r * 16.0 - uTime * 6.5) * 0.008 + sin(ang * 8.0 + uTime * 3.0) * 0.003;
          p.z += wave;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uShallow;
        uniform vec3 uDeep;
        uniform vec3 uSkyReflect;
        uniform vec3 uSunColor;
        uniform float uNightFactor;
        uniform float uIsMain;
        uniform float uImpactR;
        varying vec2 vLocal;
        varying vec3 vWorldPos;

        void main() {
          vec2 p = vLocal;
          float r = length(p);
          float ang = atan(p.y, p.x);

          // Fast analytic caustic interference + concentric expanding rings from central overflow
          float ring1 = sin(r * 18.0 - uTime * 7.2);
          float ring2 = sin(r * 31.0 - uTime * 10.4 + sin(ang * 8.0) * 0.45);
          float caustic = smoothstep(0.32, 0.92,
            0.5 + 0.25 * sin(p.x * 11.0 + uTime * 2.4 + cos(p.y * 9.0 - uTime * 1.9))
                + 0.25 * cos(p.y * 12.5 - uTime * 2.8 + sin(p.x * 8.5 + uTime * 2.1))
          );

          // Exact splash ripples & aerated white foam rings beneath the 8 pouring water arcs
          float jetSplash = 0.0;
          float jetWave = 0.0;
          if (uIsMain > 0.5) {
            float sector = mod(ang + 6.2831853 + 0.392699, 0.785398) - 0.392699;
            vec2 nearest = vec2(cos(sector), sin(sector)) * r;
            float dJet = length(nearest - vec2(uImpactR, 0.0));
            jetSplash = exp(-dJet * dJet * 22.0) * (0.72 + 0.28 * sin(uTime * 13.0 + ang * 8.0));
            jetWave = sin(dJet * 34.0 - uTime * 11.5) * exp(-dJet * 3.8);
          }

          // Center overflow curtain foam ring
          float curtainR = uIsMain > 0.5 ? 1.18 : 0.48;
          float dCurtain = abs(r - curtainR);
          float curtainFoam = exp(-dCurtain * dCurtain * 38.0) * (0.55 + 0.45 * sin(ang * 14.0 + uTime * 5.2));

          // Subtle perturbed normal for crisp sky Fresnel reflection & sun/moon glints
          float nx = cos(ang) * (ring1 * 0.09 + ring2 * 0.05) + jetWave * 0.22;
          float ny = sin(ang) * (ring1 * 0.09 + ring2 * 0.05) + jetWave * 0.22;
          vec3 n = normalize(vec3(nx, 1.0, ny));
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 2.6);

          float depthT = smoothstep(0.25, uIsMain > 0.5 ? 2.1 : 1.05, r);
          vec3 col = mix(uDeep, uShallow, depthT);
          // Warm turquoise caustic pool floor shimmer
          col += vec3(0.22, 0.48, 0.52) * caustic * (0.34 - uNightFactor * 0.14);
          // Luminous sky/dusk reflection
          col = mix(col, uSkyReflect, clamp(fresnel * 0.68 + 0.14, 0.0, 0.8));

          // Dancing specular water sparkles
          vec3 lightDir = normalize(vec3(-0.35, 0.72, -0.55));
          vec3 halfV = normalize(lightDir + viewDir);
          float spec = pow(max(dot(n, halfV), 0.0), 72.0) * (1.15 - uNightFactor * 0.35);
          col += uSunColor * spec;

          // Aerated bright frothy white foam around splash sites, overflow curtain & rim lap
          float rimLap = smoothstep(uIsMain > 0.5 ? 2.02 : 0.96, uIsMain > 0.5 ? 2.24 : 1.15, r) * 0.32;
          float foam = clamp(jetSplash * 0.92 + curtainFoam * 0.65 + rimLap, 0.0, 0.95);
          vec3 foamCol = mix(vec3(0.95, 0.99, 1.0), vec3(0.72, 0.84, 0.96), uNightFactor * 0.7);
          col = mix(col, foamCol, foam);

          float alpha = clamp(0.76 + foam * 0.22 + fresnel * 0.14, 0.72, 0.96);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

  const poolWaterMat = makePoolShader(true, jetImpactRadius);
  const chaliceWaterMat = makePoolShader(false, 0.52);
  disposables.push(poolWaterMat, chaliceWaterMat);

  const poolWater = new THREE.Mesh(new THREE.CircleGeometry(2.24, isMobile ? 28 : 40), poolWaterMat);
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.y = 0.78;
  poolWater.renderOrder = 2;

  // Water discs inside middle & upper sculpted marble chalices
  const midWater = new THREE.Mesh(new THREE.CircleGeometry(1.16, isMobile ? 22 : 30), chaliceWaterMat);
  midWater.rotation.x = -Math.PI / 2;
  midWater.position.y = 2.02;
  midWater.renderOrder = 2;

  const topWater = new THREE.Mesh(new THREE.CircleGeometry(0.56, isMobile ? 16 : 24), chaliceWaterMat);
  topWater.rotation.x = -Math.PI / 2;
  topWater.position.y = 3.0;
  topWater.renderOrder = 2;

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
  ], isMobile ? 22 : 28);
  const ped = new THREE.Mesh(pedGeo, marbleMat);
  ped.position.y = 0.2;
  ped.castShadow = !isMobile;
  const finialPearl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), lanternOrbMat);
  finialPearl.position.y = 3.45;
  fountainGroup.add(basin, poolWater, midWater, topWater, ped, finialPearl);
  disposables.push(basinGeo, pedGeo);

  // Flowing crystal stream shader (fast UV-scrolling liquid streaks, bubbles & sunlit glints!)
  const makeFlowShader = (speed: number, density: number, baseAlpha: number) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: fountainWaterUniforms.uTime,
        uNightFactor: fountainWaterUniforms.uNightFactor,
        uSunColor: fountainWaterUniforms.uSunColor,
        uSpeed: { value: speed },
        uDensity: { value: density },
        uBaseAlpha: { value: baseAlpha },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          // Subtle living pressure pulse rippling along each falling stream
          float flutter = sin(uv.x * 16.0 - uTime * 11.5) * 0.012;
          p += normal * flutter * sin(uv.x * 3.14159);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uNightFactor;
        uniform vec3 uSunColor;
        uniform float uSpeed;
        uniform float uDensity;
        uniform float uBaseAlpha;
        varying vec2 vUv;

        void main() {
          // Scroll DOWNWARD continuously along tube U (0 at spout -> 1 at splash!)
          float s1 = sin((vUv.x * uDensity - uTime * uSpeed) * 6.28318 + sin(vUv.y * 12.0 + uTime * 2.5) * 0.6);
          float s2 = sin((vUv.x * (uDensity * 1.9) - uTime * (uSpeed * 1.48)) * 6.28318 + vUv.y * 24.0);
          float streak = smoothstep(-0.15, 0.85, s1 * 0.62 + s2 * 0.38);

          // Aerated bright foam intensifies near spout exit & splash landing
          float endFoam = smoothstep(0.18, 0.0, vUv.x) * 0.45 + smoothstep(0.72, 1.0, vUv.x) * 0.65;
          float core = clamp(streak * 0.72 + endFoam, 0.0, 1.0);

          vec3 aqua = mix(vec3(0.56, 0.88, 0.96), vec3(0.35, 0.56, 0.74), uNightFactor * 0.55);
          vec3 foam = mix(vec3(0.96, 0.99, 1.0), vec3(0.8, 0.9, 1.0), uNightFactor * 0.45);
          vec3 col = mix(aqua, foam, core) + uSunColor * pow(max(streak, 0.0), 4.0) * 0.28;

          float edgeFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
          float alpha = clamp((uBaseAlpha + core * 0.42) * edgeFade, 0.0, 0.9);
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

  const jetFlowMat = makeFlowShader(2.4, 3.2, 0.42);
  const crownFlowMat = makeFlowShader(2.8, 2.6, 0.38);
  disposables.push(jetFlowMat, crownFlowMat);

  // Batch ALL 8 main royal parabolic jets into 1 single draw call!
  const mainJetGeos: THREE.BufferGeometry[] = [];
  const upperArcGeos: THREE.BufferGeometry[] = [];
  const jetNozzles: Array<{ x: number; z: number; ang: number }> = [];

  for (let j = 0; j < jetCount; j++) {
    const ang = (j / jetCount) * Math.PI * 2;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    jetNozzles.push({ x: ca * jetImpactRadius, z: sa * jetImpactRadius, ang });

    // Lower parabolic pouring arc: middle chalice rim -> lower pool basin
    const lowerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 1.15, 2.04, sa * 1.15),
      new THREE.Vector3(ca * 1.48, 2.16, sa * 1.48),
      new THREE.Vector3(ca * 1.76, 1.62, sa * 1.76),
      new THREE.Vector3(ca * jetImpactRadius, 0.74, sa * jetImpactRadius),
    ]);
    const lj = new THREE.TubeGeometry(lowerCurve, isMobile ? 12 : 16, 0.044, isMobile ? 5 : 7, false);
    mainJetGeos.push(lj.index ? lj.toNonIndexed() : lj);

    // Upper delicate crown fountain arcs: finial crown -> upper chalice -> middle chalice
    const upperCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.14, 3.36, sa * 0.14),
      new THREE.Vector3(ca * 0.34, 3.68, sa * 0.34),
      new THREE.Vector3(ca * 0.48, 3.38, sa * 0.48),
      new THREE.Vector3(ca * 0.5, 2.98, sa * 0.5),
    ]);
    const uj = new THREE.TubeGeometry(upperCurve, isMobile ? 9 : 12, 0.025, 5, false);
    upperArcGeos.push(uj.index ? uj.toNonIndexed() : uj);
  }

  const mergedMainJets = mergeGeometries(mainJetGeos, false);
  mainJetGeos.forEach((g) => g.dispose());
  if (mergedMainJets) {
    const jetsMesh = new THREE.Mesh(mergedMainJets, jetFlowMat);
    jetsMesh.renderOrder = 3;
    fountainGroup.add(jetsMesh);
    disposables.push(mergedMainJets);
  }

  const mergedUpperArcs = mergeGeometries(upperArcGeos, false);
  upperArcGeos.forEach((g) => g.dispose());
  if (mergedUpperArcs) {
    const crownMesh = new THREE.Mesh(mergedUpperArcs, crownFlowMat);
    crownMesh.renderOrder = 3;
    fountainGroup.add(crownMesh);
    disposables.push(mergedUpperArcs);
  }

  // Translucent silky overflowing water veil curtains spilling over upper & middle chalice lips (2 draw calls!)
  const makeVeilShader = () =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: fountainWaterUniforms.uTime,
        uNightFactor: fountainWaterUniforms.uNightFactor,
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float ripple = sin(uv.x * 37.699 + uTime * 3.8) * 0.015 * (1.0 - uv.y);
          p.x += normal.x * ripple;
          p.z += normal.z * ripple;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uNightFactor;
        varying vec2 vUv;
        void main() {
          // Lacy downward-rushing vertical water curtain streaks
          float col1 = sin(vUv.x * 75.398 + sin(vUv.y * 8.0 + uTime * 5.2) * 0.8);
          float fall = sin((vUv.y * 6.0 + uTime * 3.6) * 6.28318);
          float sheet = smoothstep(-0.35, 0.85, col1 * 0.58 + fall * 0.42);
          float topLip = smoothstep(0.75, 1.0, vUv.y);
          float botFoam = smoothstep(0.32, 0.0, vUv.y);
          float mask = clamp(sheet * 0.72 + topLip * 0.4 + botFoam * 0.58, 0.0, 1.0);

          vec3 c = mix(vec3(0.62, 0.9, 0.97), vec3(0.96, 0.99, 1.0), mask);
          c = mix(c, vec3(0.62, 0.78, 0.94), uNightFactor * 0.45);
          float alpha = mask * (0.28 + botFoam * 0.32) * smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(c, alpha);
        }
      `,
    });
  const veilMat = makeVeilShader();
  disposables.push(veilMat);

  // Upper chalice spill veil -> middle chalice
  const upperVeilGeo = new THREE.CylinderGeometry(0.66, 0.82, 0.98, isMobile ? 22 : 30, 6, true);
  const upperVeil = new THREE.Mesh(upperVeilGeo, veilMat);
  upperVeil.position.y = 2.55;
  upperVeil.renderOrder = 3;

  // Middle chalice gentle curtain veil -> lower pool basin
  const midVeilGeo = new THREE.CylinderGeometry(1.22, 1.38, 1.24, isMobile ? 26 : 36, 6, true);
  const midVeil = new THREE.Mesh(midVeilGeo, veilMat);
  midVeil.position.y = 1.44;
  midVeil.renderOrder = 3;
  fountainGroup.add(upperVeil, midVeil);
  disposables.push(upperVeilGeo, midVeilGeo);

  // Animated ballistic water droplet spray (1 single Points draw call!)
  const dropCount = isMobile ? 72 : 136;
  const dropPositions = new Float32Array(dropCount * 3);
  const dropSeeds = new Float32Array(dropCount * 4); // [phase, originIdx, speedScale, radJitter]
  for (let i = 0; i < dropCount; i++) {
    dropSeeds[i * 4] = Math.random();
    dropSeeds[i * 4 + 1] = i % 10; // 0..7 = 8 pool splash impacts, 8..9 = central upper crown spray
    dropSeeds[i * 4 + 2] = 0.72 + Math.random() * 0.56;
    dropSeeds[i * 4 + 3] = (Math.random() - 0.5) * 0.34;
  }
  const dropGeo = new THREE.BufferGeometry();
  dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPositions, 3));
  const dropMat = new THREE.PointsMaterial({
    map: textures.flowerPetal,
    color: 0xf4fbff,
    size: isMobile ? 0.14 : 0.13,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dropPoints = new THREE.Points(dropGeo, dropMat);
  dropPoints.renderOrder = 4;
  fountainGroup.add(dropPoints);
  disposables.push(dropGeo, dropMat);

  // Subtle cool mist wisps floating right above the splash ring
  const fMistSprites: Array<{ sp: THREE.Sprite; ang: number; phase: number; r: number }> = [];
  const fMistCount = isMobile ? 4 : 6;
  for (let m = 0; m < fMistCount; m++) {
    const sMat = new THREE.SpriteMaterial({
      map: textures.mistPuff,
      color: 0xeaf8ff,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(sMat);
    const ang = (m / fMistCount) * Math.PI * 2;
    const r = 1.65;
    sp.position.set(Math.cos(ang) * r, 0.92, Math.sin(ang) * r);
    sp.scale.set(1.15, 0.65, 1);
    fountainGroup.add(sp);
    fMistSprites.push({ sp, ang, phase: m * 1.15, r });
  }

  const fLight = new THREE.PointLight(0x88e6f5, isMobile ? 0 : 1.05, 11, 1.6);
  fLight.position.set(0, 1.85, 0);
  if (!isMobile) fountainGroup.add(fLight);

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
  // 4. EXPANSIVE DISTANT LAYERED FAIRYTALE MOUNTAIN PEAKS (1 InstancedMesh!)
  // =====================================================================
  const peakGeo = new THREE.ConeGeometry(1.0, 1.0, 7);
  disposables.push(peakGeo);
  const peakCount = 28;
  const peakInst = new THREE.InstancedMesh(peakGeo, mountainMat, peakCount);
  const pDummy = new THREE.Object3D();
  for (let m = 0; m < peakCount; m++) {
    const ang = (m / peakCount) * Math.PI * 2;
    const rad = 122 + (m % 3) * 14;
    const mx = Math.cos(ang) * rad;
    const mz = Math.sin(ang) * rad - 12;
    const h = 34 + ((m * 17) % 28);
    const w = 22 + ((m * 13) % 16);
    pDummy.position.set(mx, WATER_LEVEL + h * 0.34, mz);
    pDummy.scale.set(w, h, w * 0.85);
    pDummy.rotation.set(0, m * 1.1, 0);
    pDummy.updateMatrix();
    peakInst.setMatrixAt(m, pDummy.matrix);
  }
  peakInst.instanceMatrix.needsUpdate = true;
  peakInst.computeBoundingSphere();
  group.add(peakInst);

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
  const fShallowDay = new THREE.Color('#5ec7d4');
  const fShallowDusk = new THREE.Color('#80b4d8');
  const fShallowNight = new THREE.Color('#27506e');
  const fDeepDay = new THREE.Color('#1b627c');
  const fDeepDusk = new THREE.Color('#244478');
  const fDeepNight = new THREE.Color('#0c2138');
  const fSkyDay = new THREE.Color('#d2ebfc');
  const fSkyDusk = new THREE.Color('#ebaad6');
  const fSkyNight = new THREE.Color('#20345e');
  const fSunDay = new THREE.Color('#fff5d6');
  const fSunDusk = new THREE.Color('#ffd6a5');
  const fSunNight = new THREE.Color('#b6cff5');

  const update = (elapsed: number, blendGolden: number, blendNight: number) => {
    mountainMat.color.copy(mtnDay).lerp(mtnDusk, blendGolden).lerp(mtnNight, blendNight);
    winGlowMat.emissiveIntensity = 0.35 + blendGolden * 0.45 + blendNight * 1.4;
    lanternOrbMat.emissiveIntensity = 0.65 + blendGolden * 0.55 + blendNight * 1.45;
    waterGlowMat.emissiveIntensity = 0.25 + blendGolden * 0.35 + blendNight * 0.65;
    fLight.intensity = 0.65 + blendGolden * 0.45 + blendNight * 1.05;

    // Sync realistic fountain water shaders with live sky palette
    fountainWaterUniforms.uTime.value = elapsed;
    fountainWaterUniforms.uNightFactor.value = blendNight;
    fountainWaterUniforms.uShallow.value.copy(fShallowDay).lerp(fShallowDusk, blendGolden).lerp(fShallowNight, blendNight);
    fountainWaterUniforms.uDeep.value.copy(fDeepDay).lerp(fDeepDusk, blendGolden).lerp(fDeepNight, blendNight);
    fountainWaterUniforms.uSkyReflect.value.copy(fSkyDay).lerp(fSkyDusk, blendGolden).lerp(fSkyNight, blendNight);
    fountainWaterUniforms.uSunColor.value.copy(fSunDay).lerp(fSunDusk, blendGolden).lerp(fSunNight, blendNight);

    // Ballistic splashing water droplets flying from each jet impact & upper spout
    const dp = dropGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < dropCount; i++) {
      const phase = dropSeeds[i * 4];
      const oIdx = dropSeeds[i * 4 + 1];
      const spd = dropSeeds[i * 4 + 2];
      const jitter = dropSeeds[i * 4 + 3];
      const t = (elapsed * spd * 1.35 + phase) % 1.0;

      if (oIdx < 8) {
        const nz = jetNozzles[oIdx];
        const radial = Math.sin(t * Math.PI) * 0.28 + t * jitter * 0.65;
        dp[i * 3] = nz.x + Math.cos(nz.ang + jitter * 1.8) * radial;
        dp[i * 3 + 1] = 0.78 + Math.sin(t * Math.PI) * (0.32 + (i % 3) * 0.11);
        dp[i * 3 + 2] = nz.z + Math.sin(nz.ang + jitter * 1.8) * radial;
      } else {
        const ang = (i * 2.399) + elapsed * 0.8;
        const spread = 0.08 + t * (0.44 + Math.abs(jitter) * 0.35);
        dp[i * 3] = Math.cos(ang) * spread;
        dp[i * 3 + 1] = 3.42 + (t * 1.15 - t * t * 1.65) * 0.88;
        dp[i * 3 + 2] = Math.sin(ang) * spread;
      }
    }
    dropGeo.attributes.position.needsUpdate = true;
    dropMat.opacity = 0.84 - blendNight * 0.25;

    // Gentle cool mist hugging the fountain splash zone
    fMistSprites.forEach((m) => {
      const cyc = (elapsed * 0.42 + m.phase) % 1.0;
      const dr = m.r + cyc * 0.25;
      m.sp.position.set(
        Math.cos(m.ang + elapsed * 0.14) * dr,
        0.84 + cyc * 0.62,
        Math.sin(m.ang + elapsed * 0.14) * dr
      );
      const s = 0.85 + cyc * 0.75;
      m.sp.scale.set(s, s * 0.56, 1);
      (m.sp.material as THREE.SpriteMaterial).opacity = Math.sin(cyc * Math.PI) * (0.24 - blendNight * 0.09);
    });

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
  };

  return {
    group,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      smokeSprites.forEach((s) => (s.sp.material as THREE.SpriteMaterial).dispose());
      fMistSprites.forEach((m) => (m.sp.material as THREE.SpriteMaterial).dispose());
    },
  };
}
