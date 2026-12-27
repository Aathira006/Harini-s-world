import * as THREE from 'three';
import {
  getGroundHeight,
  clampWalkPosition,
  TEA_SHOP_POS,
  ANCIENT_TREE_POS,
  WATERFALL_POS,
  BRIDGE_POS,
} from './terrainMath';
import { CREATURE_PROFILES, CreatureProfile, CreatureAction } from './storyData';
import { KingdomTextures } from './textures';

export interface CreatureInstance {
  profile: CreatureProfile;
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  armLeft: THREE.Group;
  armRight: THREE.Group;
  footLeft: THREE.Mesh;
  footRight: THREE.Mesh;
  flowerGift: THREE.Group;
  eyeLeft: THREE.Group;
  eyeRight: THREE.Group;
  eyelidLeft: THREE.Mesh;
  eyelidRight: THREE.Mesh;
  state: 'idle' | 'wave' | 'bow' | 'dance' | 'offerFlower' | 'kneelOffer' | 'follow' | 'guide';
  stateTimer: number;
  targetPos: THREE.Vector3 | null;
  bobPhase: number;
  blinkTimer: number;
  nextBlink: number;
  glancingBack: boolean;
  kneelBlend: number;
  kneelCooldown: number;
  hasProximityGreeted: boolean;
  hitMesh: THREE.Mesh;
}

export interface ButterflyInstance {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  home: THREE.Vector3;
  guideTarget: THREE.Vector3 | null;
  phase: number;
  speed: number;
  radius: number;
  isGuide: boolean;
}

export interface CreaturesSystem {
  group: THREE.Group;
  creatures: CreatureInstance[];
  butterflies: ButterflyInstance[];
  triggerAction: (id: string, action: CreatureAction) => void;
  update: (delta: number, elapsed: number, playerPos: THREE.Vector3) => void;
  dispose: () => void;
}

/**
 * Adorable animated-film woodland spirit companions with:
 * - Multi-part sculpted proportions, cream belly patches, draped leaf cloaks, satchels & distinctive hats/antlers/wings
 * - Large expressive multi-layered anime/Disney eyes (colored iris, deep pupil, dual catchlights, animated upper eyelids)
 * - Authentic physical guiding behavior: walks ahead along the path, pauses and glances back if Harini falls behind!
 */
export function createCreaturesAndButterflies(textures: KingdomTextures, isMobile = false): CreaturesSystem {
  const group = new THREE.Group();
  const creatures: CreatureInstance[] = [];
  const butterflies: ButterflyInstance[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x171210, roughness: 0.08, metalness: 0.12 });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xfefcf7, roughness: 0.16 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.8 });
  const petalWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.52, side: THREE.DoubleSide });
  const stemGreenMat = new THREE.MeshStandardMaterial({ color: 0x4d7e3c, roughness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xdab050, roughness: 0.3, metalness: 0.78 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x7c5436, roughness: 0.72 });
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  disposables.push(pupilMat, catchlightMat, scleraMat, bellyMat, petalWhiteMat, stemGreenMat, goldMat, leatherMat, shadowMat);

  CREATURE_PROFILES.forEach((profile, idx) => {
    const root = new THREE.Group();
    const gy = getGroundHeight(profile.homeX, profile.homeZ);
    root.position.set(profile.homeX, gy, profile.homeZ);
    root.rotation.y = profile.facing;

    // Grounded contact shadow
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    root.add(shadow);

    const bodyMat = new THREE.MeshStandardMaterial({ color: profile.bodyColor, roughness: 0.74, metalness: 0.0 });
    const capMat = new THREE.MeshStandardMaterial({ color: profile.capColor, roughness: 0.65, metalness: 0.02 });
    const blushMat = new THREE.MeshStandardMaterial({ color: profile.accentColor, roughness: 0.62 });
    const irisMat = new THREE.MeshStandardMaterial({ color: profile.eyeColor, roughness: 0.12, metalness: 0.08 });
    disposables.push(bodyMat, capMat, blushMat, irisMat);

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    // 1. Soft sculpted plush pear-torso + contrasting belly patch
    const bodyGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0.0, 0.08),
      new THREE.Vector2(0.19, 0.11),
      new THREE.Vector2(0.3, 0.24),
      new THREE.Vector2(0.31, 0.4),
      new THREE.Vector2(0.24, 0.58),
      new THREE.Vector2(0.16, 0.69),
      new THREE.Vector2(0.0, 0.72),
    ], 22);
    const torso = new THREE.Mesh(bodyGeo, bodyMat);
    torso.castShadow = true;
    torso.receiveShadow = true;
    bodyPivot.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), bellyMat);
    belly.scale.set(0.95, 1.15, 0.55);
    belly.position.set(0, 0.34, 0.2);
    bodyPivot.add(belly);

    // Draped scalloped leaf-cloak cape + cozy shoulder scarf
    const cloakGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0.14, 0.68),
      new THREE.Vector2(0.26, 0.63),
      new THREE.Vector2(0.36, 0.48),
      new THREE.Vector2(0.38, 0.44),
    ], 14);
    const cloak = new THREE.Mesh(cloakGeo, capMat);
    cloak.castShadow = true;
    bodyPivot.add(cloak);

    // Tiny woven ribbon bow at throat / cute satchel strap
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 6, 16), blushMat);
    ribbon.rotation.x = Math.PI / 2;
    ribbon.position.set(0, 0.65, 0);
    bodyPivot.add(ribbon);
    if (profile.personality === 'warm' || profile.personality === 'curious') {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.018, 5, 18), leatherMat);
      strap.rotation.y = 0.5;
      strap.rotation.x = 0.72;
      strap.position.set(0, 0.42, 0.04);
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.13, 0.09), leatherMat);
      pouch.position.set(-0.24, 0.29, 0.14);
      bodyPivot.add(strap, pouch);
    }

    // Rounded little feet
    const footGeo = new THREE.SphereGeometry(0.095, 12, 10);
    footGeo.scale(0.92, 0.6, 1.42);
    const footLeft = new THREE.Mesh(footGeo, capMat);
    footLeft.position.set(-0.13, 0.06, 0.06);
    const footRight = new THREE.Mesh(footGeo, capMat);
    footRight.position.set(0.13, 0.06, 0.06);
    bodyPivot.add(footLeft, footRight);

    // Articulated shoulder-pivoted arms with tiny plush mittens
    const makeArm = (side: -1 | 1) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.26, 0.54, 0.04);
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.15, 6, 10), bodyMat);
      sleeve.position.set(side * 0.08, -0.07, 0.04);
      sleeve.rotation.z = side * 0.52;
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), capMat);
      paw.position.set(side * 0.14, -0.15, 0.07);
      pivot.add(sleeve, paw);
      bodyPivot.add(pivot);
      return pivot;
    };
    const armLeft = makeArm(-1);
    const armRight = makeArm(1);

    // Fresh white blossom gift held in right hand when offering to Princess Harini
    const flowerGift = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 5), stemGreenMat);
    stem.position.y = 0.14;
    const fHead = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 1), petalWhiteMat);
    fHead.scale.set(1.25, 0.52, 1.25);
    fHead.position.y = 0.3;
    const fCore = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), goldMat);
    fCore.position.y = 0.32;
    flowerGift.add(stem, fHead, fCore);
    flowerGift.position.set(0.16, -0.05, 0.18);
    flowerGift.rotation.x = 0.55;
    flowerGift.visible = false;
    armRight.add(flowerGift);

    // 2. EXPRESSIVE ANIMATED-FILM HEAD & MULTI-LAYERED EYES
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.72, 0);
    bodyPivot.add(headPivot);

    const headGeo = new THREE.SphereGeometry(0.285, 24, 18);
    headGeo.scale(1.08, 0.96, 1.0);
    const head = new THREE.Mesh(headGeo, bodyMat);
    head.position.y = 0.15;
    head.castShadow = true;
    headPivot.add(head);

    const makeExpressiveEye = (ex: number) => {
      const eg = new THREE.Group();
      eg.position.set(ex, 0.165, 0.25);
      // Soft bright sclera oval
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), scleraMat);
      sclera.scale.set(0.92, 1.12, 0.55);
      // Colored iris matching creature's personality
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.054, 14, 12), irisMat);
      iris.scale.set(0.92, 1.1, 0.58);
      iris.position.set(0, -0.002, 0.015);
      // Deep glossy pupil
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), pupilMat);
      pupil.scale.set(0.92, 1.08, 0.58);
      pupil.position.set(0, -0.002, 0.029);
      // Dual crisp Disney-style white catchlights
      const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6), catchlightMat);
      c1.position.set(0.017, 0.024, 0.044);
      const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), catchlightMat);
      c2.position.set(-0.015, -0.019, 0.043);
      // Animated plush upper eyelid for authentic blinking!
      const lid = new THREE.Mesh(
        new THREE.SphereGeometry(0.072, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
        bodyMat
      );
      lid.scale.set(0.96, 1.12, 0.68);
      lid.rotation.x = -1.25; // open position tucked smoothly above eye
      lid.position.set(0, 0.008, 0.006);

      eg.add(sclera, iris, pupil, c1, c2, lid);
      headPivot.add(eg);
      return { eg, lid };
    };
    const eL = makeExpressiveEye(-0.108);
    const eR = makeExpressiveEye(0.108);

    // Soft sculpted button nose & rosy cheeks & warm smile
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), blushMat);
    nose.scale.set(1.25, 0.85, 0.85);
    nose.position.set(0, 0.125, 0.282);
    headPivot.add(nose);

    [-0.168, 0.168].forEach((cx) => {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), blushMat);
      cheek.scale.set(1.3, 0.68, 0.38);
      cheek.position.set(cx, 0.095, 0.232);
      headPivot.add(cheek);
    });
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0065, 6, 12, Math.PI), pupilMat);
    smile.rotation.z = Math.PI;
    smile.position.set(0, 0.092, 0.27);
    headPivot.add(smile);

    // 3. DISTINCTIVE PERSONALITY HATS, EARS, ANTLERS & WINGS
    if (profile.personality === 'playful') {
      // Luma: Swept leaf beret topped with a bright white daisy
      const beret = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), capMat);
      beret.scale.set(1.16, 0.68, 1.12);
      beret.position.set(0.04, 0.33, -0.02);
      beret.rotation.z = -0.22;
      const daisy = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 1), petalWhiteMat);
      daisy.scale.set(1.2, 0.55, 1.2);
      daisy.position.set(0.18, 0.44, 0.12);
      const dCore = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), goldMat);
      dCore.position.set(0.18, 0.46, 0.12);
      headPivot.add(beret, daisy, dCore);
    } else if (profile.personality === 'shy') {
      // Pip: Oversized drooping bluebell lily-pad hood with pearly dewdrop
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.34, 14), capMat);
      hood.position.set(0, 0.38, -0.04);
      hood.rotation.x = -0.35;
      const dew = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), scleraMat);
      dew.position.set(-0.18, 0.33, 0.16);
      headPivot.add(hood, dew);
    } else if (profile.personality === 'warm') {
      // Milo: Cozy rounded baker/acorn tea-keeper cap with wooden button stem
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), capMat);
      cap.scale.set(1.06, 0.85, 1.06);
      cap.position.y = 0.3;
      const stemTop = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.032, 0.12, 6), leatherMat);
      stemTop.position.set(0, 0.56, -0.02);
      stemTop.rotation.z = 0.25;
      headPivot.add(cap, stemTop);
    } else if (profile.personality === 'curious') {
      // Sylva: Delicate branching woodland sprout antlers hung with tiny white buds
      [-1, 1].forEach((side) => {
        const antCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.12, 0.36, 0),
          new THREE.Vector3(side * 0.24, 0.52, -0.02),
          new THREE.Vector3(side * 0.28, 0.66, 0.04),
        ]);
        const ant = new THREE.Mesh(new THREE.TubeGeometry(antCurve, 8, 0.02, 6, false), leatherMat);
        const bud = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), petalWhiteMat);
        bud.position.set(side * 0.28, 0.67, 0.04);
        headPivot.add(ant, bud);
      });
    } else {
      // Faye: Delicate golden blossom circlet & shimmering translucent gossamer fairy wings
      const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.016, 6, 22), goldMat);
      circlet.rotation.x = Math.PI / 2 - 0.12;
      circlet.position.set(0, 0.32, 0.01);
      headPivot.add(circlet);
      for (let fl = 0; fl < 3; fl++) {
        const f = new THREE.Mesh(new THREE.DodecahedronGeometry(0.05, 1), petalWhiteMat);
        f.position.set((fl - 1) * 0.11, 0.34, 0.22 - Math.abs(fl - 1) * 0.04);
        headPivot.add(f);
      }

      const wShape = new THREE.Shape();
      wShape.moveTo(0, 0);
      wShape.bezierCurveTo(-0.28, 0.38, -0.58, 0.24, -0.44, -0.02);
      wShape.bezierCurveTo(-0.36, -0.26, -0.14, -0.24, 0, -0.04);
      const wGeo = new THREE.ShapeGeometry(wShape, 12);
      const wMat = new THREE.MeshStandardMaterial({
        color: 0xfbf7ee,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        emissive: 0xffdf99,
        emissiveIntensity: 0.32,
        roughness: 0.22,
      });
      const wl = new THREE.Mesh(wGeo, wMat);
      wl.position.set(-0.08, 0.56, -0.22);
      wl.rotation.y = 0.42;
      const wr = new THREE.Mesh(wGeo, wMat);
      wr.position.set(0.08, 0.56, -0.22);
      wr.scale.x = -1;
      wr.rotation.y = -0.42;
      bodyPivot.add(wl, wr);
      disposables.push(wGeo, wMat);
    }

    // Soft sculpted ears for non-antler spirits
    if (profile.personality !== 'curious') {
      const earGeo = new THREE.SphereGeometry(0.085, 10, 8);
      earGeo.scale(0.5, 1.45, 0.35);
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(earGeo, profile.personality === 'gentle' ? petalWhiteMat : bodyMat);
        ear.position.set(side * 0.26, 0.22, -0.02);
        ear.rotation.z = side * -0.62;
        headPivot.add(ear);
      });
    }

    // Invisible generous tap/click cylinder
    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 1.55, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 0.76;
    hitMesh.userData.creatureId = profile.id;
    root.add(hitMesh);

    group.add(root);
    disposables.push(bodyGeo, cloakGeo, footGeo, headGeo);

    creatures.push({
      profile,
      group: root,
      bodyPivot,
      headPivot,
      armLeft,
      armRight,
      footLeft,
      footRight,
      flowerGift,
      eyeLeft: eL.eg,
      eyeRight: eR.eg,
      eyelidLeft: eL.lid,
      eyelidRight: eR.lid,
      state: 'idle',
      stateTimer: 0,
      targetPos: null,
      bobPhase: idx * 1.4,
      blinkTimer: 0,
      nextBlink: 2.2 + idx * 0.65,
      glancingBack: false,
      kneelBlend: 0,
      kneelCooldown: 0,
      hasProximityGreeted: false,
      hitMesh,
    });
  });

  // =====================================================================
  // ARTICULATED LIVING 3D BUTTERFLIES
  // =====================================================================
  const bWingShape = new THREE.Shape();
  bWingShape.moveTo(0, 0);
  bWingShape.bezierCurveTo(0.09, 0.16, 0.2, 0.18, 0.18, 0.04);
  bWingShape.bezierCurveTo(0.16, -0.03, 0.1, -0.07, 0.12, -0.13);
  bWingShape.bezierCurveTo(0.06, -0.16, 0.01, -0.07, 0, 0);
  const bWingGeo = new THREE.ShapeGeometry(bWingShape, 8);
  const bBodyGeo = new THREE.CylinderGeometry(0.012, 0.01, 0.15, 5);
  bBodyGeo.rotateX(Math.PI / 2);
  disposables.push(bWingGeo, bBodyGeo);

  const butterflyColors = [0xfff9ec, 0xf7e3b5, 0xd8e8f8, 0xfce7ea, 0xf5f1e6];
  const butterflyBodyMat = new THREE.MeshStandardMaterial({ color: 0x3b3127, roughness: 0.7 });
  disposables.push(butterflyBodyMat);

  const guideTargets = [
    new THREE.Vector3(TEA_SHOP_POS.x - 1.5, 2.2, TEA_SHOP_POS.z + 1.0),
    new THREE.Vector3(WATERFALL_POS.x + 10.5, 2.5, WATERFALL_POS.z + 9.2),
    new THREE.Vector3(ANCIENT_TREE_POS.x + 2.5, 3.2, ANCIENT_TREE_POS.z + 3.8),
  ];

  const bMats = butterflyColors.map((col) => {
    const m = new THREE.MeshStandardMaterial({
      color: col,
      side: THREE.DoubleSide,
      roughness: 0.42,
      emissive: col,
      emissiveIntensity: 0.2,
    });
    disposables.push(m);
    return m;
  });

  const bfCount = isMobile ? 16 : 24;
  for (let i = 0; i < bfCount; i++) {
    const bGroup = new THREE.Group();
    const wMat = bMats[i % bMats.length];
    const bBody = new THREE.Mesh(bBodyGeo, butterflyBodyMat);
    const wingL = new THREE.Mesh(bWingGeo, wMat);
    const wingR = new THREE.Mesh(bWingGeo, wMat);
    wingL.scale.x = -1;
    bGroup.add(bBody, wingL, wingR);

    const isGuide = i < 3;
    const bx = isGuide ? [-2, 4, -5][i] : (Math.random() - 0.5) * 44;
    const bz = isGuide ? [16, -2, -14][i] : (Math.random() - 0.5) * 44 + 4;
    const by = Math.max(1.2, getGroundHeight(bx, bz)) + 1.1 + Math.random() * 1.4;
    bGroup.position.set(bx, by, bz);
    bGroup.scale.setScalar(0.88 + Math.random() * 0.52);
    group.add(bGroup);

    butterflies.push({
      group: bGroup,
      wingL,
      wingR,
      home: new THREE.Vector3(bx, by, bz),
      guideTarget: isGuide ? guideTargets[i] : null,
      phase: Math.random() * Math.PI * 2,
      speed: 0.65 + Math.random() * 0.55,
      radius: 2.2 + Math.random() * 3.4,
      isGuide,
    });
  }

  const triggerAction = (id: string, action: CreatureAction) => {
    const c = creatures.find((cr) => cr.profile.id === id);
    if (!c) return;
    c.flowerGift.visible = false;
    c.targetPos = null;
    c.glancingBack = false;

    switch (action) {
      case 'wave':
        c.state = 'wave';
        c.stateTimer = 3.2;
        break;
      case 'bow':
        c.state = 'bow';
        c.stateTimer = 3.0;
        break;
      case 'offerFlower':
        c.state = 'offerFlower';
        c.stateTimer = 5.0;
        c.flowerGift.visible = true;
        break;
      case 'kneelOffer':
        c.state = 'kneelOffer';
        c.stateTimer = 5.4;
        c.kneelCooldown = 28.0;
        c.hasProximityGreeted = true;
        c.flowerGift.visible = true;
        break;
      case 'dance':
        c.state = 'dance';
        c.stateTimer = 4.6;
        break;
      case 'follow':
        c.state = 'follow';
        c.stateTimer = 26.0;
        break;
      case 'guideMeadowArch':
        c.state = 'guide';
        c.stateTimer = 22.0;
        c.targetPos = new THREE.Vector3(-3.2, 0, 19.6);
        break;
      case 'guideBridge':
        c.state = 'guide';
        c.stateTimer = 24.0;
        c.targetPos = new THREE.Vector3(BRIDGE_POS.x + 1.5, 0, BRIDGE_POS.z + 5.6);
        break;
      case 'guideWaterfall':
        c.state = 'guide';
        c.stateTimer = 28.0;
        c.targetPos = new THREE.Vector3(WATERFALL_POS.x + 10.6, 0, WATERFALL_POS.z + 9.4);
        break;
      case 'guideTea':
        c.state = 'guide';
        c.stateTimer = 24.0;
        c.targetPos = new THREE.Vector3(TEA_SHOP_POS.x - 1.6, 0, TEA_SHOP_POS.z + 0.8);
        break;
      case 'guideTree':
        c.state = 'guide';
        c.stateTimer = 30.0;
        c.targetPos = new THREE.Vector3(ANCIENT_TREE_POS.x + 3.2, 0, ANCIENT_TREE_POS.z + 4.4);
        break;
      default:
        c.state = 'idle';
        c.stateTimer = 0;
    }
  };

  const _toTarget = new THREE.Vector3();

  const update = (delta: number, elapsed: number, playerPos: THREE.Vector3) => {
    const dt = Math.min(delta, 0.05);

    creatures.forEach((c) => {
      c.bobPhase += dt * 3.0;
      c.blinkTimer += dt;

      // Realistic eyelid blinking & joyful happy squint during dancing/kneeling offer
      const isBlinking = c.blinkTimer > c.nextBlink && c.blinkTimer < c.nextBlink + 0.14;
      const lidTarget = isBlinking ? -0.1 : c.state === 'dance' ? -0.58 : c.state === 'kneelOffer' ? -0.52 : -1.25;
      c.eyelidLeft.rotation.x = THREE.MathUtils.lerp(c.eyelidLeft.rotation.x, lidTarget, dt * 18);
      c.eyelidRight.rotation.x = THREE.MathUtils.lerp(c.eyelidRight.rotation.x, lidTarget, dt * 18);
      if (c.blinkTimer >= c.nextBlink + 0.14) {
        c.blinkTimer = 0;
        c.nextBlink = 2.5 + Math.random() * 2.8;
      }

      const distToPlayer = Math.hypot(playerPos.x - c.group.position.x, playerPos.z - c.group.position.z);

      // Gentle cooldown so proximity kneel-offer feels heartfelt & special rather than spamming
      if (c.kneelCooldown > 0) {
        c.kneelCooldown = Math.max(0, c.kneelCooldown - dt * (distToPlayer > 9.5 ? 2.4 : 1.0));
      }

      // Smoothly initiate royal kneel & flower offer when Harini approaches closely
      if (c.state === 'idle' && c.kneelCooldown <= 0 && distToPlayer < 4.2 && distToPlayer > 1.25) {
        c.state = 'kneelOffer';
        c.stateTimer = 5.2;
        c.kneelCooldown = 28.0;
        c.hasProximityGreeted = true;
      }

      // Smooth blend weight for graceful lowering into / rising out of a royal kneel
      c.kneelBlend = THREE.MathUtils.damp(c.kneelBlend, c.state === 'kneelOffer' ? 1 : 0, 4.5, dt);

      // Gentle turn to face Princess Harini
      const shouldLookAtPlayer = distToPlayer < 8.5 && (c.state !== 'guide' || c.glancingBack);
      if (shouldLookAtPlayer) {
        const targetYaw = Math.atan2(playerPos.x - c.group.position.x, playerPos.z - c.group.position.z);
        let diff = targetYaw - c.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        c.group.rotation.y += diff * Math.min(1, dt * 5.0);
      }

      // Soft rest pose lerp (zero snapping!)
      c.bodyPivot.rotation.x = THREE.MathUtils.lerp(c.bodyPivot.rotation.x, 0, dt * 6);
      c.headPivot.rotation.x = THREE.MathUtils.lerp(c.headPivot.rotation.x, 0, dt * 6);
      c.headPivot.rotation.z = Math.sin(elapsed * 1.4 + c.bobPhase) * 0.055;
      c.armLeft.rotation.z = THREE.MathUtils.lerp(c.armLeft.rotation.z, 0.15, dt * 6);
      c.armRight.rotation.z = THREE.MathUtils.lerp(c.armRight.rotation.z, -0.15, dt * 6);
      c.armRight.rotation.x = THREE.MathUtils.lerp(c.armRight.rotation.x, 0, dt * 6);
      c.footLeft.position.z = THREE.MathUtils.lerp(c.footLeft.position.z, 0.06, dt * 7);
      c.footRight.position.z = THREE.MathUtils.lerp(c.footRight.position.z, 0.06, dt * 7);

      if (c.stateTimer > 0) {
        c.stateTimer -= dt;
        if (c.stateTimer <= 0) {
          c.state = 'idle';
          c.targetPos = null;
          c.glancingBack = false;
        }
      }

      // Keep flower visible smoothly across kneel blend & explicit offerFlower
      c.flowerGift.visible = c.kneelBlend > 0.16 || c.state === 'offerFlower';

      if (c.state === 'idle') {
        const idleBob = Math.sin(c.bobPhase * 0.85) * 0.032;
        c.bodyPivot.position.y = idleBob * (1 - c.kneelBlend) - 0.21 * c.kneelBlend;
        if (c.kneelBlend < 0.05 && distToPlayer < 6.4 && distToPlayer >= 4.2) {
          c.armRight.rotation.z = 2.0 + Math.sin(elapsed * 7.2) * 0.35;
        }
      } else if (c.state === 'wave') {
        c.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 5.0)) * 0.06;
        c.armRight.rotation.z = 2.15 + Math.sin(elapsed * 9.0) * 0.42;
      } else if (c.state === 'bow') {
        c.bodyPivot.rotation.x = THREE.MathUtils.lerp(c.bodyPivot.rotation.x, 0.44, dt * 6);
        c.bodyPivot.position.y = -0.02;
        c.armLeft.rotation.z = 0.65;
        c.armRight.rotation.z = -0.65;
      } else if (c.state === 'offerFlower') {
        c.bodyPivot.position.y = Math.sin(elapsed * 2.8) * 0.025;
        c.armRight.rotation.x = -0.92;
      } else if (c.state === 'kneelOffer') {
        c.bodyPivot.position.y = -0.21 * c.kneelBlend + Math.sin(elapsed * 2.4) * 0.012;
      } else if (c.state === 'dance') {
        c.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 8.0)) * 0.25;
        c.group.rotation.y += dt * 5.5;
        c.armLeft.rotation.z = -1.9 + Math.sin(elapsed * 12) * 0.32;
        c.armRight.rotation.z = 1.9 + Math.cos(elapsed * 12) * 0.32;
      } else if (c.state === 'follow' || c.state === 'guide') {
        // Real thoughtful guiding: if Harini falls behind, STOP and glance back invitingly!
        if (c.state === 'guide' && distToPlayer > 7.2) {
          c.glancingBack = true;
          c.bodyPivot.position.y = Math.sin(elapsed * 3.2) * 0.03;
          c.armRight.rotation.z = 2.0 + Math.sin(elapsed * 6.5) * 0.35;
          return;
        }
        c.glancingBack = false;

        const dest = c.state === 'guide' && c.targetPos ? c.targetPos : playerPos;
        _toTarget.set(dest.x - c.group.position.x, 0, dest.z - c.group.position.z);
        const d = _toTarget.length();
        const stopDist = c.state === 'follow' ? 2.4 : 1.05;

        if (d > stopDist) {
          _toTarget.normalize();
          const speed = c.state === 'guide' ? 2.85 : 2.35;
          const next = clampWalkPosition(
            c.group.position.x,
            c.group.position.z,
            c.group.position.x + _toTarget.x * speed * dt,
            c.group.position.z + _toTarget.z * speed * dt
          );
          c.group.position.x = next.x;
          c.group.position.z = next.z;
          c.group.position.y = getGroundHeight(next.x, next.z);
          c.group.rotation.y = Math.atan2(_toTarget.x, _toTarget.z);
          c.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 10)) * 0.12;
          c.footLeft.position.z = Math.sin(elapsed * 10) * 0.12;
          c.footRight.position.z = -Math.sin(elapsed * 10) * 0.12;
        } else if (c.state === 'guide') {
          c.state = 'wave';
          c.stateTimer = 4.2;
        } else {
          c.bodyPivot.position.y = Math.sin(elapsed * 3.0) * 0.03;
        }
      }

      // Layer smooth kneeling & blossom-offering posture seamlessly across lowering & rising
      if (c.kneelBlend > 0.01 && c.state !== 'follow' && c.state !== 'guide' && c.state !== 'dance') {
        const kb = c.kneelBlend;
        c.bodyPivot.rotation.x = THREE.MathUtils.lerp(c.bodyPivot.rotation.x, 0.34, kb);
        c.headPivot.rotation.x = THREE.MathUtils.lerp(c.headPivot.rotation.x, -0.24, kb);
        c.armRight.rotation.x = THREE.MathUtils.lerp(c.armRight.rotation.x, -1.06 + Math.sin(elapsed * 2.8) * 0.04, kb);
        c.armRight.rotation.z = THREE.MathUtils.lerp(c.armRight.rotation.z, -0.1, kb);
        c.armLeft.rotation.z = THREE.MathUtils.lerp(c.armLeft.rotation.z, 0.68, kb);
        c.footLeft.position.z = THREE.MathUtils.lerp(c.footLeft.position.z, 0.16, kb);
        c.footRight.position.z = THREE.MathUtils.lerp(c.footRight.position.z, -0.14, kb);
      }
    });

    // Organic living butterfly flight
    butterflies.forEach((b) => {
      const flap = Math.sin(elapsed * (13.0 + b.speed * 4.0) + b.phase * 5.0) * 0.92;
      b.wingL.rotation.y = flap;
      b.wingR.rotation.y = -flap;

      if (b.isGuide && b.guideTarget) {
        const t = Math.sin(elapsed * 0.18 + b.phase) * 0.5 + 0.5;
        const tx = THREE.MathUtils.lerp(b.home.x, b.guideTarget.x, t) + Math.sin(elapsed * 1.4 + b.phase) * 1.3;
        const tz = THREE.MathUtils.lerp(b.home.z, b.guideTarget.z, t) + Math.cos(elapsed * 1.2 + b.phase) * 1.3;
        const ty = Math.max(1.1, getGroundHeight(tx, tz)) + 1.2 + Math.sin(elapsed * 2.2 + b.phase) * 0.45;
        _toTarget.set(tx, ty, tz);
        b.group.position.lerp(_toTarget, dt * 1.4);
      } else {
        const ang = elapsed * b.speed * 0.45 + b.phase;
        const nx = b.home.x + Math.cos(ang) * b.radius;
        const nz = b.home.z + Math.sin(ang * 1.3) * b.radius * 0.85;
        const ny = Math.max(1.0, getGroundHeight(nx, nz)) + 0.85 + Math.sin(elapsed * 2.0 + b.phase) * 0.55;
        b.group.rotation.y = Math.atan2(nx - b.group.position.x, nz - b.group.position.z);
        b.group.position.set(nx, ny, nz);
      }
    });
  };

  return {
    group,
    creatures,
    butterflies,
    triggerAction,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
