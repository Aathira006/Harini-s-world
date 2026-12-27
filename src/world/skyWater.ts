import * as THREE from 'three';
import { WATER_LEVEL, getRiverCenterZ, getRiverHalfWidth, WATERFALL_POS } from './terrainMath';
import { KingdomTextures } from './textures';

export type TimeOfDay = 'day' | 'golden' | 'night';

export interface SkyWaterSystem {
  skyMesh: THREE.Mesh;
  starsPoints: THREE.Points;
  cloudsGroup: THREE.Group;
  riverMesh: THREE.Mesh;
  waterfallGroup: THREE.Group;
  foamParticles: THREE.Group;
  moonGlow: THREE.Mesh;
  update: (elapsed: number, blendGolden: number, blendNight: number) => void;
  dispose: () => void;
}

export function createSkyAndWater(textures: KingdomTextures, isMobile = false): SkyWaterSystem {
  // 1. Dynamic Atmospheric Sky Dome (Day / Enchanted Dusk / Deep Moonlit Night)
  const skyGeo = new THREE.SphereGeometry(220, isMobile ? 28 : 40, isMobile ? 18 : 28);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uZenithColor: { value: new THREE.Color('#4a86c8') },
      uMidColor: { value: new THREE.Color('#9cc9eb') },
      uHorizonColor: { value: new THREE.Color('#f6ebcf') },
      uSunDir: { value: new THREE.Vector3(0.45, 0.42, -0.78).normalize() },
      uSunColor: { value: new THREE.Color('#fff2cf') },
      uMoonDir: { value: new THREE.Vector3(-0.38, 0.46, -0.80).normalize() },
      uNightFactor: { value: 0 },
      uCloudOpacity: { value: 0.44 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uZenithColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uMoonDir;
      uniform float uNightFactor;
      uniform float uCloudOpacity;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.52;
        for (int i = 0; i < 3; i++) {
          v += amp * noise(p);
          p *= 2.08;
          amp *= 0.48;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float elev = clamp(dir.y, -0.2, 1.0);
        float tMid = smoothstep(-0.04, 0.28, elev);
        float tTop = smoothstep(0.22, 0.85, elev);
        vec3 col = mix(uHorizonColor, uMidColor, tMid);
        col = mix(col, uZenithColor, tTop);

        float sunCos = max(dot(dir, normalize(uSunDir)), 0.0);
        float sunGlow = pow(sunCos, 8.0) * 0.45 + pow(sunCos, 160.0) * 1.15;
        float sunDisc = smoothstep(0.9984, 0.9993, sunCos) * 1.65;
        col += uSunColor * (sunGlow + sunDisc) * (1.0 - uNightFactor);

        float moonCos = max(dot(dir, normalize(uMoonDir)), 0.0);
        float moonGlow = pow(moonCos, 12.0) * 0.36 + pow(moonCos, 110.0) * 0.52;
        float moonDisc = smoothstep(0.9982, 0.9991, moonCos);
        float crater = noise(dir.xy * 110.0) * 0.14;
        vec3 moonCol = vec3(0.91, 0.94, 1.0) * (1.0 - crater);
        col += (vec3(0.55, 0.68, 0.92) * moonGlow + moonCol * moonDisc) * uNightFactor;

        if (dir.y > 0.02) {
          vec2 cloudUv = dir.xz / (dir.y + 0.24) * 1.15;
          cloudUv.x += uTime * 0.008;
          cloudUv.y += uTime * 0.003;
          float c = fbm(cloudUv);
          float cSunSample = noise(cloudUv + normalize(uSunDir).xz * 0.085) * 0.55 + 0.22;
          float cRim = clamp((c - cSunSample) * 3.8 + 0.45, 0.0, 1.0);
          float cMask = smoothstep(0.42, 0.72, c) * smoothstep(0.02, 0.16, dir.y);
          // Warm creamy peach-gold sunlit cloud faces contrasting with dreamy lilac-violet undersides!
          vec3 cloudLitDay = mix(vec3(1.0, 0.96, 0.88), vec3(1.0, 0.82, 0.62), smoothstep(0.2, 0.9, cRim));
          vec3 cloudShadeDay = mix(vec3(0.76, 0.62, 0.84), vec3(0.95, 0.68, 0.78), pow(sunCos, 2.0) * 0.55);
          vec3 cloudDay = mix(cloudShadeDay, cloudLitDay, smoothstep(0.15, 0.85, cRim + pow(sunCos, 3.0) * 0.35));
          vec3 cloudNight = vec3(0.16, 0.22, 0.38) + vec3(0.28, 0.35, 0.54) * pow(moonCos, 4.0);
          col = mix(col, mix(cloudDay, cloudNight, uNightFactor), cMask * uCloudOpacity);
        }

        if (dir.y < 0.0) {
          col = mix(uHorizonColor, col * 0.85, smoothstep(-0.18, 0.0, dir.y));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);

  const moonGlowGeo = new THREE.SphereGeometry(4.2, 20, 20);
  const moonGlowMat = new THREE.MeshBasicMaterial({ color: 0xeaf0ff, transparent: true, opacity: 0, fog: false });
  const moonGlow = new THREE.Mesh(moonGlowGeo, moonGlowMat);
  moonGlow.position.copy(new THREE.Vector3(-0.38, 0.46, -0.80).normalize().multiplyScalar(195));

  // 2. Natural Starfield
  const starCount = isMobile ? 520 : 1050;
  const starPositions = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);
  const starPhases = new Float32Array(starCount);
  const starColors = new Float32Array(starCount * 3);

  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.08 + Math.random() * 0.92);
    const r = 185 + Math.random() * 18;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const mag = Math.pow(Math.random(), 2.8);
    starSizes[i] = 1.2 + mag * 3.1;
    starPhases[i] = Math.random() * Math.PI * 2;
    const tint = Math.random();
    if (tint < 0.2) {
      starColors[i * 3] = 0.82; starColors[i * 3 + 1] = 0.9; starColors[i * 3 + 2] = 1.0;
    } else if (tint < 0.35) {
      starColors[i * 3] = 1.0; starColors[i * 3 + 1] = 0.94; starColors[i * 3 + 2] = 0.84;
    } else {
      starColors[i * 3] = 0.96; starColors[i * 3 + 1] = 0.97; starColors[i * 3 + 2] = 1.0;
    }
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(starColors, 3));

  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 aColor;
      varying vec3 vColor;
      varying float vTwinkle;
      uniform float uTime;
      void main() {
        vColor = aColor;
        vTwinkle = 0.72 + 0.28 * sin(uTime * 1.4 + aPhase * 3.0);
        gl_PointSize = aSize;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vTwinkle;
      uniform float uOpacity;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        float alpha = smoothstep(0.5, 0.05, d) * vTwinkle * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
  });
  const starsPoints = new THREE.Points(starGeo, starMat);
  const cloudsGroup = new THREE.Group();

  // 3. Winding Crystal Reflective River Ribbon
  const riverSegs = isMobile ? 56 : 88;
  const xMin = -30;
  const xMax = 80;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= riverSegs; i++) {
    const t = i / riverSegs;
    const x = xMin + (xMax - xMin) * t;
    const cz = getRiverCenterZ(x);
    const hw = getRiverHalfWidth(x) + 1.1;
    positions.push(x, WATER_LEVEL, cz - hw);
    positions.push(x, WATER_LEVEL, cz + hw);
    uvs.push(t * 14, 0);
    uvs.push(t * 14, 1);
    if (i < riverSegs) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }
  const riverGeo = new THREE.BufferGeometry();
  riverGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  riverGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  riverGeo.setIndex(indices);
  riverGeo.computeVertexNormals();

  const riverMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uShallowColor: { value: new THREE.Color('#53a7b0') },
      uDeepColor: { value: new THREE.Color('#1c5570') },
      uSkyReflectColor: { value: new THREE.Color('#c8e4f5') },
      uSunDir: { value: new THREE.Vector3(0.45, 0.42, -0.78).normalize() },
      uSpecColor: { value: new THREE.Color('#fff1c8') },
      uFogColor: { value: new THREE.Color('#d7e6dd') },
      uFogDensity: { value: 0.0085 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vFogDepth;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.y += sin(p.x * 0.85 - uTime * 1.5 + p.z * 0.5) * 0.036;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vec4 mvPos = viewMatrix * wp;
        vFogDepth = -mvPos.z;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSkyReflectColor;
      uniform vec3 uSunDir;
      uniform vec3 uSpecColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vFogDepth;

      float ripple(vec2 p) {
        float w1 = sin(p.x * 2.7 - uTime * 2.3 + sin(p.y * 2.2 + uTime * 0.7));
        float w2 = cos(p.y * 4.4 + p.x * 1.4 - uTime * 1.9);
        float w3 = sin((p.x * 1.3 - p.y) * 5.2 - uTime * 3.1);
        return (w1 + w2 * 0.74 + w3 * 0.42) * 0.48;
      }

      void main() {
        float edgeDist = min(vUv.y, 1.0 - vUv.y);
        vec2 wp = vWorldPos.xz;
        float e = 0.085;
        float h0 = ripple(wp * 0.78);
        float hx = ripple((wp + vec2(e, 0.0)) * 0.78);
        float hz = ripple((wp + vec2(0.0, e)) * 0.78);
        vec3 n = normalize(vec3((h0 - hx) * 0.52, 1.0, (h0 - hz) * 0.52));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 2.8);

        vec3 waterCol = mix(uShallowColor, uDeepColor, smoothstep(0.05, 0.46, edgeDist));

        // Translucent flowing downstream current ribbons & delicate caustic shimmer
        float flowLine1 = sin(vUv.x * 18.0 - uTime * 3.8 + sin(vUv.y * 16.0) * 1.4);
        float flowLine2 = sin(vUv.x * 29.0 - uTime * 5.1 + vUv.y * 22.0);
        float streak = smoothstep(0.45, 0.96, flowLine1 * 0.6 + flowLine2 * 0.4) * smoothstep(0.04, 0.25, edgeDist);
        waterCol += vec3(0.2, 0.36, 0.42) * streak * 0.38;

        waterCol = mix(waterCol, uSkyReflectColor, clamp(fresnel * 0.74 + 0.16, 0.0, 0.86));

        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(dot(n, halfVec), 0.0), 86.0) * 1.45;
        waterCol += uSpecColor * spec;

        // Animated plunge-pool concentric splash rings right below the massive Crystal Waterfall
        float dPool = length(vWorldPos.xz - vec2(-22.8, -10.5));
        float poolGlow = exp(-dPool * dPool / 34.0);
        float poolRing = sin(dPool * 4.4 - uTime * 4.8) * 0.5 + 0.5;
        float poolRing2 = sin(dPool * 7.2 - uTime * 6.2 + 1.2) * 0.5 + 0.5;
        float bankFoam = smoothstep(0.14, 0.02, edgeDist) * (0.42 + 0.58 * sin(vWorldPos.x * 2.6 - uTime * 2.8));
        float foamAmt = clamp(bankFoam * 0.54 + streak * 0.16 + poolGlow * (0.44 + 0.36 * poolRing + 0.18 * poolRing2), 0.0, 0.92);
        waterCol = mix(waterCol, vec3(0.96, 0.99, 1.0), foamAmt);

        float alpha = clamp(smoothstep(0.0, 0.12, edgeDist) * 0.9 + poolGlow * 0.12, 0.18, 0.95);
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        waterCol = mix(waterCol, uFogColor, clamp(fogFactor, 0.0, 1.0));
        gl_FragColor = vec4(waterCol, alpha);
      }
    `,
  });
  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  riverMesh.renderOrder = 1;

  // 4. MASSIVE 22m-TALL MULTI-TIERED FAIRYTALE CANYON WATERFALL
  const waterfallGroup = new THREE.Group();
  waterfallGroup.position.set(WATERFALL_POS.x - 2.6, WATER_LEVEL, WATERFALL_POS.z + 0.2);
  waterfallGroup.rotation.y = 0.76; // faces south-east directly toward meadow, bridge & overlook!

  const wfDisposables: Array<{ dispose: () => void }> = [];

  // Towering wet-slate canyon rock backdrop & overhanging moss shelves
  const cliffWetMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    ...(isMobile ? {} : { bumpMap: textures.stoneBump, bumpScale: 0.24 }),
    color: 0x3b4840,
    roughness: 0.46,
    metalness: 0.1,
  });
  const cliffMossMat = new THREE.MeshStandardMaterial({
    map: textures.foliageCardMap,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.78,
  });
  const cliffBlossomMat = new THREE.MeshStandardMaterial({
    map: textures.blossomCardMap,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.65,
  });
  wfDisposables.push(cliffWetMat, cliffMossMat, cliffBlossomMat);

  const rockBaseGeo = new THREE.DodecahedronGeometry(1.0, 2);
  wfDisposables.push(rockBaseGeo);

  // Back canyon amphitheater rock masses rising up to ~23m
  const rockSpecs: Array<[number, number, number, number, number, number, number]> = [
    // [x, y, z, sx, sy, sz, rotY]
    [0.0, 11.2, -5.8, 11.5, 13.5, 4.4, 0.05],     // massive central cliff spine
    [-7.8, 9.8, -3.4, 6.2, 11.4, 4.6, 0.42],      // left canyon buttress wall
    [7.8, 9.4, -3.2, 6.4, 11.0, 4.6, -0.38],      // right canyon buttress wall
    [-11.2, 5.6, 0.6, 4.6, 6.8, 4.0, 0.65],       // far left framing wing rock
    [11.0, 5.2, 0.8, 4.8, 6.2, 4.2, -0.62],       // far right framing wing rock
    // 3 jutting horizontal wet cascade ledges
    [-0.4, 15.2, -2.5, 7.6, 1.5, 2.8, 0.08],      // upper spill shelf
    [0.6, 8.2, -0.6, 8.6, 1.7, 3.0, -0.06],       // middle spill shelf
    [-4.8, 11.8, -1.6, 3.6, 2.1, 2.8, 0.25],      // left side split boulder
    [5.2, 10.6, -1.4, 3.8, 2.2, 2.8, -0.2],       // right side split boulder
    // Plunge lagoon mossy foreground framing boulders
    [-7.2, 1.2, 3.8, 3.1, 2.0, 2.5, 0.5],
    [7.0, 1.0, 4.0, 3.2, 1.9, 2.6, -0.45],
    [-2.4, 0.9, 2.2, 2.2, 1.2, 1.8, 0.2],
    [2.8, 0.8, 2.5, 2.4, 1.1, 1.9, -0.3],
    // Dramatic cliff brow crown slabs at top (~21.8m)
    [-2.5, 21.8, -4.8, 7.5, 2.1, 3.8, 0.12],
    [3.5, 21.2, -4.6, 6.8, 2.0, 3.6, -0.1],
  ];
  rockSpecs.forEach(([rx, ry, rz, sx, sy, sz, rot], idx) => {
    const m = new THREE.Mesh(rockBaseGeo, cliffWetMat);
    m.position.set(rx, ry, rz);
    m.scale.set(sx, sy, sz);
    m.rotation.set(idx * 0.15, rot, (idx % 3 - 1) * 0.1);
    m.castShadow = false;
    m.receiveShadow = !isMobile;
    waterfallGroup.add(m);
  });

  // Draped overhanging painterly botanical greenery & white-blossom sprays along cliff brow & shelves
  const cliffSprayGeo = new THREE.PlaneGeometry(4.6, 3.8, 3, 3);
  const csp = cliffSprayGeo.attributes.position;
  for (let i = 0; i < csp.count; i++) {
    const px = csp.getX(i);
    const py = csp.getY(i);
    csp.setZ(i, -(px * px + py * py) * 0.055);
  }
  cliffSprayGeo.computeVertexNormals();
  wfDisposables.push(cliffSprayGeo);

  const canopyDrapes: Array<[number, number, number, number, boolean]> = [
    [-8.5, 21.2, -2.5, 1.35, false], [-5.2, 22.0, -2.6, 1.25, true],
    [-2.0, 22.2, -2.8, 1.15, false], [2.4, 21.9, -2.7, 1.22, true],
    [5.8, 21.5, -2.4, 1.35, false], [8.8, 20.6, -2.1, 1.28, true],
    [-8.6, 15.6, -0.5, 1.05, false], [8.4, 14.8, -0.4, 1.08, true],
    [-9.4, 9.6, 1.6, 1.05, true], [9.2, 9.2, 1.8, 1.1, false],
    [-6.6, 4.2, 3.2, 0.9, false], [6.8, 3.8, 3.4, 0.92, true],
  ];
  canopyDrapes.forEach(([gx, gy, gz, sc, blossom], idx) => {
    const mat = blossom ? cliffBlossomMat : cliffMossMat;
    const sp = new THREE.Mesh(cliffSprayGeo, mat);
    sp.position.set(gx, gy, gz);
    sp.scale.setScalar(sc);
    sp.rotation.set(0.28 + (idx % 2) * 0.14, (idx % 3 - 1) * 0.35, (idx % 2 - 0.5) * 0.18);
    waterfallGroup.add(sp);
  });

  // Rich flowing FBM turbulence water shader (aquamarine crystal core + glistening sunlit spray!)
  const fallMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uWaterTint: { value: new THREE.Color('#53b0c4') },
      uFoamTint: { value: new THREE.Color('#f4fbff') },
      uSunSparkle: { value: new THREE.Color('#fff4d4') },
      uFogColor: { value: new THREE.Color('#dae7db') },
      uFogDensity: { value: 0.0085 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vFogDepth;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = sin(uv.y * 12.0 + uTime * 5.8 + uv.x * 7.5) * 0.11;
        p.z += sway * (1.0 - uv.y);
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        vFogDepth = -mvPos.z;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uWaterTint;
      uniform vec3 uFoamTint;
      uniform vec3 uSunSparkle;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec2 vUv;
      varying float vFogDepth;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        for (int i = 0; i < 3; i++) {
          v += a * noise(p);
          p *= 2.08;
          a *= 0.48;
        }
        return v;
      }

      void main() {
        // Two fast overlapping cascading noise layers simulate rushing fairytale canyon water
        float n1 = fbm(vec2(vUv.x * 8.2, vUv.y * 3.2 + uTime * 1.65));
        float n2 = fbm(vec2(vUv.x * 16.0 + 3.7, vUv.y * 6.4 + uTime * 2.75));
        float flow = n1 * 0.58 + n2 * 0.42;

        // Soft lacy ragged side silhouette so edges never look like straight strips
        float edgeNoise = (n1 - 0.5) * 0.16;
        float edgeMask = smoothstep(0.0, 0.2, vUv.x + edgeNoise) * smoothstep(1.0, 0.8, vUv.x + edgeNoise);

        float topCrest = smoothstep(0.84, 0.99, vUv.y) * (0.65 + 0.35 * n2);
        float bottomSplash = smoothstep(0.32, 0.0, vUv.y) * (0.6 + 0.55 * n1);
        float foamMask = smoothstep(0.42, 0.76, flow) * 0.82 + topCrest * 0.62 + bottomSplash * 0.78;

        // Sparkling sunlit mist glint across fast-falling ribbons
        float sparkle = pow(max(n2, 0.0), 4.2) * 0.35;
        vec3 col = mix(uWaterTint, uFoamTint, clamp(foamMask, 0.0, 1.0)) + uSunSparkle * sparkle;

        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogFactor * 0.72, 0.0, 0.85));

        float alpha = (0.48 + foamMask * 0.46) * edgeMask;
        alpha *= smoothstep(0.0, 0.05, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
      }
    `,
  });
  wfDisposables.push(fallMat);

  // Curved organic parabolic cascade sheet builder
  const makeCascadeSheet = (w: number, h: number, forwardDrop: number) => {
    const geo = new THREE.PlaneGeometry(w, h, isMobile ? 12 : 20, isMobile ? 16 : 26);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const t = (y + h * 0.5) / h; // 0 bottom .. 1 top
      const x = p.getX(i);
      const bow = Math.cos((x / (w * 0.5)) * 1.15) * 0.62;
      p.setZ(i, (1 - t * t) * forwardDrop + bow);
    }
    geo.computeVertexNormals();
    wfDisposables.push(geo);
    return geo;
  };

  // Tier 1: High Upper Canyon Plunge (y ≈ 14.5 -> 21.8m)
  const tier1 = new THREE.Mesh(makeCascadeSheet(7.4, 7.6, 2.2), fallMat);
  tier1.position.set(0.0, 18.2, -3.5);

  // Tier 2: Broad Middle Shelf Cascade (y ≈ 7.2 -> 15.6m)
  const tier2 = new THREE.Mesh(makeCascadeSheet(10.6, 8.6, 2.8), fallMat);
  tier2.position.set(0.2, 11.4, -1.6);

  // Tier 3: Towering Lower Main Curtain + inner volumetric layer (y ≈ 0 -> 8.6m)
  const tier3Geo = makeCascadeSheet(12.8, 8.8, 3.6);
  const tier3 = new THREE.Mesh(tier3Geo, fallMat);
  tier3.position.set(0.1, 4.1, 0.55);
  const tier3Inner = new THREE.Mesh(tier3Geo, fallMat);
  tier3Inner.scale.set(0.86, 1.0, 0.9);
  tier3Inner.position.set(0.1, 4.1, -0.15);

  // Flanking vigorous side cascades tumbling down stepped canyon walls
  const sideGeoL = makeCascadeSheet(4.2, 12.2, 3.1);
  const sideL = new THREE.Mesh(sideGeoL, fallMat);
  sideL.position.set(-6.4, 6.2, -0.2);
  sideL.rotation.y = 0.28;

  const sideGeoR = makeCascadeSheet(4.4, 11.2, 3.2);
  const sideR = new THREE.Mesh(sideGeoR, fallMat);
  sideR.position.set(6.5, 5.7, 0.1);
  sideR.rotation.y = -0.26;

  // Wide churning turquoise-white splash apron spanning the lagoon entry
  const splashApronGeo = new THREE.CircleGeometry(7.2, 28);
  splashApronGeo.rotateX(-Math.PI / 2);
  const splashApronMat = new THREE.MeshBasicMaterial({
    map: textures.mistPuff,
    color: 0xf4fbff,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const splashApron = new THREE.Mesh(splashApronGeo, splashApronMat);
  splashApron.position.set(0.2, 0.14, 3.6);
  splashApron.scale.set(1.35, 1, 0.72);
  wfDisposables.push(splashApronGeo, splashApronMat);

  waterfallGroup.add(tier1, tier2, tier3, sideL, sideR, splashApron);
  if (!isMobile) {
    waterfallGroup.add(tier3Inner);
  }

  // Delicate shimmering prismatic RAINBOW MIST ARC across the canyon spray (daylight & golden hour!)
  const rainbowGeo = new THREE.RingGeometry(6.8, 8.9, 48, 1, 0.08, Math.PI - 0.16);
  const rainbowMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uOpacity: { value: 0.24 },
      uTime: { value: 0 },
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
      varying vec2 vUv;
      void main() {
        // Compute radial band (0 inner -> 1 outer) & angular end fade
        float r = length(vUv - vec2(0.5)) * 2.0;
        float band = smoothstep(0.76, 1.0, r);
        // Normalize position across arc ring thickness
        float t = clamp((r - 0.76) / 0.24, 0.0, 1.0);
        // Soft fairytale pastel spectral gradient
        vec3 col = mix(vec3(0.45, 0.65, 1.0), vec3(0.45, 0.92, 0.78), smoothstep(0.0, 0.3, t));
        col = mix(col, vec3(1.0, 0.94, 0.52), smoothstep(0.28, 0.58, t));
        col = mix(col, vec3(1.0, 0.62, 0.45), smoothstep(0.55, 0.8, t));
        col = mix(col, vec3(0.95, 0.48, 0.62), smoothstep(0.78, 1.0, t));
        float archFade = smoothstep(0.0, 0.26, vUv.y - 0.48);
        float radialFade = sin(t * 3.14159);
        float shimmer = 0.88 + 0.12 * sin(uTime * 0.9 + vUv.x * 4.0);
        float a = radialFade * archFade * band * uOpacity * shimmer;
        if (a < 0.005) discard;
        gl_FragColor = vec4(col, a);
      }
    `,
  });
  const rainbowArc = new THREE.Mesh(rainbowGeo, rainbowMat);
  rainbowArc.position.set(0.4, 0.8, 5.2);
  rainbowArc.rotation.y = 0.14;
  wfDisposables.push(rainbowGeo, rainbowMat);
  waterfallGroup.add(rainbowArc);

  // 5. Dense Billowing Rising Mist Cloud Sprites around Waterfall Lagoon & Mid-Tier Shelves
  const foamParticles = new THREE.Group();
  const mistSprites: Array<{ sp: THREE.Sprite; bx: number; by: number; bz: number; phase: number; sc: number }> = [];
  const mistCount = isMobile ? 14 : 26;
  for (let i = 0; i < mistCount; i++) {
    const sMat = new THREE.SpriteMaterial({
      map: textures.mistPuff,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(sMat);
    const isMidShelf = i >= 18;
    const bx = WATERFALL_POS.x - 0.6 + (Math.random() - 0.5) * (isMidShelf ? 11.5 : 13.5);
    const by = isMidShelf ? WATER_LEVEL + 6.8 + (i % 3) * 1.4 : WATER_LEVEL + 0.8 + (i % 4) * 0.85;
    const bz = WATERFALL_POS.z + (isMidShelf ? 1.4 : 4.2) + (Math.random() - 0.5) * 6.5;
    const sc = isMidShelf ? 3.2 + Math.random() * 2.2 : 4.2 + Math.random() * 3.4;
    sp.position.set(bx, by, bz);
    sp.scale.set(sc, sc * 0.7, 1);
    foamParticles.add(sp);
    mistSprites.push({ sp, bx, by, bz, phase: Math.random() * 6.28, sc });
  }

  // Color ramps — 'golden' is our signature Enchanted Twilight Fairytale Dusk matching the reference art!
  const cZenithDay = new THREE.Color('#4a86c8');
  const cZenithGold = new THREE.Color('#4d3896');   // rich royal violet-periwinkle zenith
  const cZenithNight = new THREE.Color('#09132b');
  const cMidDay = new THREE.Color('#9bc9eb');
  const cMidGold = new THREE.Color('#a468c4');      // luminous amethyst-lavender mid sky
  const cMidNight = new THREE.Color('#14254a');
  const cHorDay = new THREE.Color('#f4e8cc');
  const cHorGold = new THREE.Color('#ffb2cf');      // glowing rose-pink peach horizon
  const cHorNight = new THREE.Color('#22345c');
  const cSunDay = new THREE.Color('#fff1c7');
  const cSunGold = new THREE.Color('#ffd391');      // warm peach-gold sun glow
  const cWaterShDay = new THREE.Color('#53a7b0');
  const cWaterShGold = new THREE.Color('#a87ec8');  // shimmering lavender-rose shallow water
  const cWaterShNight = new THREE.Color('#1e3d59');
  const cWaterDpDay = new THREE.Color('#1c5570');
  const cWaterDpGold = new THREE.Color('#283c7c');  // deep royal sapphire-indigo river core
  const cWaterDpNight = new THREE.Color('#0b1a33');
  const cFogDay = new THREE.Color('#dae7db');
  const cFogGold = new THREE.Color('#d29ec6');      // dreamy lavender-rose atmospheric valley haze
  const cFogNight = new THREE.Color('#172542');
  const cFallDay = new THREE.Color('#6db8c4');
  const cFallNight = new THREE.Color('#3b5c7d');
  const cFoamDay = new THREE.Color('#f5f0ff');
  const cFoamNight = new THREE.Color('#8ea9c9');
  const sunDirVec = new THREE.Vector3();

  const update = (elapsed: number, blendGolden: number, blendNight: number) => {
    skyMat.uniforms.uTime.value = elapsed;
    starMat.uniforms.uTime.value = elapsed;
    riverMat.uniforms.uTime.value = elapsed;
    fallMat.uniforms.uTime.value = elapsed;

    skyMat.uniforms.uZenithColor.value.copy(cZenithDay).lerp(cZenithGold, blendGolden).lerp(cZenithNight, blendNight);
    skyMat.uniforms.uMidColor.value.copy(cMidDay).lerp(cMidGold, blendGolden).lerp(cMidNight, blendNight);
    skyMat.uniforms.uHorizonColor.value.copy(cHorDay).lerp(cHorGold, blendGolden).lerp(cHorNight, blendNight);
    skyMat.uniforms.uSunColor.value.copy(cSunDay).lerp(cSunGold, blendGolden);
    skyMat.uniforms.uNightFactor.value = blendNight;
    skyMat.uniforms.uCloudOpacity.value = 0.48 + blendGolden * 0.34 - blendNight * 0.16;

    const sunElev = THREE.MathUtils.lerp(0.52, 0.16, blendGolden);
    sunDirVec.set(-0.42, sunElev, -0.82).normalize();
    skyMat.uniforms.uSunDir.value.copy(sunDirVec);

    starMat.uniforms.uOpacity.value = THREE.MathUtils.smoothstep(blendNight, 0.25, 0.85);
    moonGlowMat.opacity = THREE.MathUtils.smoothstep(blendNight, 0.35, 0.9) * 0.92;

    riverMat.uniforms.uShallowColor.value.copy(cWaterShDay).lerp(cWaterShGold, blendGolden).lerp(cWaterShNight, blendNight);
    riverMat.uniforms.uDeepColor.value.copy(cWaterDpDay).lerp(cWaterDpGold, blendGolden).lerp(cWaterDpNight, blendNight);
    riverMat.uniforms.uSkyReflectColor.value.copy(skyMat.uniforms.uHorizonColor.value).lerp(skyMat.uniforms.uMidColor.value, 0.4);
    riverMat.uniforms.uFogColor.value.copy(cFogDay).lerp(cFogGold, blendGolden).lerp(cFogNight, blendNight);
    riverMat.uniforms.uFogDensity.value = 0.0082 + blendNight * 0.002;

    if (blendNight > 0.5) {
      riverMat.uniforms.uSunDir.value.copy(skyMat.uniforms.uMoonDir.value);
      riverMat.uniforms.uSpecColor.value.set('#b8ccf2');
    } else {
      riverMat.uniforms.uSunDir.value.copy(sunDirVec);
      riverMat.uniforms.uSpecColor.value.copy(skyMat.uniforms.uSunColor.value);
    }

    fallMat.uniforms.uWaterTint.value.copy(cFallDay).lerp(cFallNight, blendNight);
    fallMat.uniforms.uFoamTint.value.copy(cFoamDay).lerp(cFoamNight, blendNight);
    fallMat.uniforms.uSunSparkle.value.copy(cSunDay).lerp(cSunGold, blendGolden).multiplyScalar(1 - blendNight * 0.85);
    fallMat.uniforms.uFogColor.value.copy(cFogDay).lerp(cFogGold, blendGolden).lerp(cFogNight, blendNight);
    fallMat.uniforms.uFogDensity.value = 0.0082 + blendNight * 0.002;

    // Gentle prismatic rainbow mist arc visible in sunlit day & warm golden hour, vanishing softly at night
    rainbowMat.uniforms.uTime.value = elapsed;
    rainbowMat.uniforms.uOpacity.value = Math.max(0, (0.24 + blendGolden * 0.08) * (1 - blendNight * 1.4));
    splashApronMat.opacity = 0.72 - blendNight * 0.32;

    // Gentle billowing rising mist clouds around lagoon & mid-tier ledges
    mistSprites.forEach((m) => {
      const cyc = (elapsed * 0.22 + m.phase) % 1.0;
      m.sp.position.set(
        m.bx + Math.sin(elapsed * 0.5 + m.phase) * 0.9,
        m.by + cyc * 3.1,
        m.bz + Math.cos(elapsed * 0.4 + m.phase) * 0.75
      );
      const s = m.sc * (0.8 + cyc * 0.6);
      m.sp.scale.set(s, s * 0.72, 1);
      (m.sp.material as THREE.SpriteMaterial).opacity = Math.sin(cyc * Math.PI) * (0.48 - blendNight * 0.2);
    });
  };

  const dispose = () => {
    skyGeo.dispose(); skyMat.dispose(); moonGlowGeo.dispose(); moonGlowMat.dispose();
    starGeo.dispose(); starMat.dispose(); riverGeo.dispose(); riverMat.dispose();
    wfDisposables.forEach((d) => d.dispose());
    mistSprites.forEach((m) => (m.sp.material as THREE.SpriteMaterial).dispose());
  };

  return { skyMesh, starsPoints, cloudsGroup, riverMesh, waterfallGroup, foamParticles, moonGlow, update, dispose };
}
