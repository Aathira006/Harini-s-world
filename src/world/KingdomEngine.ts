import * as THREE from 'three';
import gsap from 'gsap';
import {
  getGroundHeight,
  getWalkHeight,
  clampWalkPosition,
  isInsideRiver,
  isOnPath,
  getRiverDistance,
  WORLD_RADIUS,
  MEADOW_START,
  BRIDGE_POS,
  TEA_SHOP_POS,
  WATERFALL_POS,
  ANCIENT_TREE_POS,
  ANCIENT_TREE_DOOR_YAW,
} from './terrainMath';
import { createKingdomTextures, KingdomTextures } from './textures';
import { createSkyAndWater, SkyWaterSystem, TimeOfDay } from './skyWater';
import { createFlora, FloraSystem } from './flora';
import { createLandmarks, LandmarksSystem } from './landmarks';
import { createKingdomArchitecture, ArchitectureSystem } from './kingdomArchitecture';
import { createCreaturesAndButterflies, CreaturesSystem } from './creatures';
import { KingdomAudio } from './audio';
import { CreatureAction, MemoryItem, MEMORIES } from './storyData';

export type StrollDestination = 'meadow' | 'bridge' | 'teashop' | 'waterfall' | 'tree';

export interface NearbyPrompt {
  id: string;
  label: string;
  kind: 'creature' | 'memory' | 'letter' | 'teapot';
}

export interface EngineCallbacks {
  onInteractCreature: (creatureId: string) => void;
  onDiscoverMemory: (memory: MemoryItem) => void;
  onOpenLetter: () => void;
  onNearbyChange: (prompt: NearbyPrompt | null) => void;
  onWebGLContextLost: () => void;
}

const EYE_HEIGHT = 1.62;

export class KingdomEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: KingdomTextures;
  private skyWater: SkyWaterSystem;
  private flora: FloraSystem;
  private landmarks: LandmarksSystem;
  private architecture: ArchitectureSystem;
  private creatures: CreaturesSystem;
  public audio: KingdomAudio;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;
  private terrainMesh: THREE.Mesh;

  private isSoftwareGl: boolean;
  private isMobile: boolean;
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private nearbyCheckTimer = 0;

  // Player state
  private playerPos = new THREE.Vector3(MEADOW_START.x, 1.5, MEADOW_START.z);
  private yaw = 0; // looking north (-Z) toward bridge & distant castle
  private pitch = -0.04;
  private targetYaw = 0;
  private targetPitch = -0.04;
  private walkTarget: THREE.Vector3 | null = null;
  private moveBob = 0;
  private footstepTimer = 0;
  private keys: Record<string, boolean> = {};
  private virtualInput = { x: 0, y: 0 };

  // Modes & atmosphere interpolation — opens directly in signature Enchanted Dusk fairytale palette!
  private isOpening = true;
  private openingProgress = 0;
  private timeMode: TimeOfDay = 'golden';
  private blendGolden = 1;
  private blendNight = 0;
  private letterOpenProgress = { value: 0 };
  private letterHovered = 0;
  private isDialogueActive = false;

  // Input drag vs click tracking
  private isDragging = false;
  private pointerDownPos = { x: 0, y: 0 };
  private lastPointerPos = { x: 0, y: 0 };
  private pointerMovedDist = 0;
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private lastNearbyId: string | null = null;

  // Pre-allocated math helpers (zero GC inside animation loop)
  private _forward = new THREE.Vector3();
  private _right = new THREE.Vector3();
  private _moveDir = new THREE.Vector3();
  private _lookTarget = new THREE.Vector3();
  private _fogDay = new THREE.Color('#dae7db');
  private _fogGold = new THREE.Color('#d29ec6');
  private _fogNight = new THREE.Color('#172542');
  private _sunDay = new THREE.Color('#fff2d1');
  private _sunGold = new THREE.Color('#ffc996');
  private _sunNight = new THREE.Color('#9ab3e2');
  private _hemiSkyDay = new THREE.Color('#b6dcf4');
  private _hemiSkyGold = new THREE.Color('#c895e0');
  private _hemiSkyNight = new THREE.Color('#273f6e');
  private _hemiGndDay = new THREE.Color('#4a6e3d');
  private _hemiGndGold = new THREE.Color('#3c3a62');
  private _hemiGndNight = new THREE.Color('#15242e');

  private cleanupListeners: Array<() => void> = [];

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.isMobile =
      /Mobi|Android|iPhone|iPad|iPod|Opera Mini|IEMobile/i.test(navigator.userAgent) ||
      window.innerWidth < 820;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && !this.isMobile,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl || this.isMobile ? 1 : Math.min(window.devicePixelRatio, 1.35)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && !this.isMobile;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Handle context loss gracefully
    const onLost = (e: Event) => {
      e.preventDefault();
      this.callbacks.onWebGLContextLost();
    };
    this.renderer.domElement.addEventListener('webglcontextlost', onLost);
    this.cleanupListeners.push(() => this.renderer.domElement.removeEventListener('webglcontextlost', onLost));

    // Scene & Fog
    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2('#dae7db', 0.0085);
    this.scene.fog = this.fog;

    // Camera
    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(56, aspect, 0.12, 320);

    // Balanced painterly lighting rig (fast zero-IBL hemisphere fill + crisp key sunlight)
    this.hemiLight = new THREE.HemisphereLight('#b6dcf4', '#4a6e3d', 0.92);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff2d1', 2.05);
    this.sunLight.position.set(38, 42, -32);
    this.sunLight.castShadow = !this.isSoftwareGl && !this.isMobile;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.left = -46;
    this.sunLight.shadow.camera.right = 46;
    this.sunLight.shadow.camera.top = 46;
    this.sunLight.shadow.camera.bottom = -46;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 140;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.04;
    this.scene.add(this.sunLight);

    // Build all procedural assets & world modules (optimized geometry & lights on mobile phones!)
    const maxAniso = this.isMobile ? 2 : Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    this.textures = createKingdomTextures(maxAniso);
    this.terrainMesh = this.buildTerrain();
    this.scene.add(this.terrainMesh);

    this.skyWater = createSkyAndWater(this.textures, this.isMobile);
    this.scene.add(
      this.skyWater.skyMesh,
      this.skyWater.moonGlow,
      this.skyWater.starsPoints,
      this.skyWater.riverMesh,
      this.skyWater.waterfallGroup,
      this.skyWater.foamParticles
    );

    this.flora = createFlora(this.textures, this.isMobile);
    this.scene.add(this.flora.group, this.flora.petalPoints, this.flora.fireflyPoints);

    this.landmarks = createLandmarks(this.textures, this.isMobile);
    this.scene.add(this.landmarks.group);

    this.architecture = createKingdomArchitecture(this.textures, this.isMobile);
    this.scene.add(this.architecture.group);

    this.creatures = createCreaturesAndButterflies(this.textures, this.isMobile);
    this.scene.add(this.creatures.group);

    this.audio = new KingdomAudio();

    // Place Harini gently in the white-flower arrival meadow facing the castle vista
    this.playerPos.y = getWalkHeight(this.playerPos.x, this.playerPos.z);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private buildTerrain(): THREE.Mesh {
    const size = WORLD_RADIUS * 2.2;
    const segs = this.isMobile ? 96 : 148;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cMeadow = new THREE.Color('#7ca84f');   // luminous sunlit golden-emerald meadow
    const cLush = new THREE.Color('#4a7b45');
    const cForest = new THREE.Color('#35455e');   // cool indigo-violet woodland shade
    const cCoolBank = new THREE.Color('#434770'); // enchanting twilight violet foreground banks
    const cBank = new THREE.Color('#b6978c');     // warm rose-pebble riverbank
    const cCliff = new THREE.Color('#5a546d');    // violet-slate canyon cliff face
    const cPath = new THREE.Color('#b29b8a');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getGroundHeight(x, z);
      pos.setY(i, y);

      // Rich painted Disney warm-vs-cool contrast: sunlit golden meadow on right/hilltop, cool violet-emerald left banks!
      const noise = (Math.sin(x * 0.12) * Math.cos(z * 0.11) + 1) * 0.5;
      tmp.copy(cMeadow).lerp(cLush, noise);

      // Cool twilight-violet tint along shaded left side of valley framing the bright stream & castle
      if (x < -4) {
        tmp.lerp(cCoolBank, THREE.MathUtils.smoothstep(-4, -24, x) * 0.42);
      }

      // Forest floor moss near Ancient Tree
      const treeD = Math.hypot(x - ANCIENT_TREE_POS.x, z - ANCIENT_TREE_POS.z);
      if (treeD < 18) {
        tmp.lerp(cForest, THREE.MathUtils.smoothstep(18, 5, treeD) * 0.58);
      }
      // Subtle worn earth near stepping stones
      if (isOnPath(x, z)) {
        tmp.lerp(cPath, 0.34);
      }
      // Pebble bank near river edges
      if (isInsideRiver(x, z, 1.35)) {
        tmp.lerp(cBank, 0.65);
      }
      // Misty wet-slate stone cliff face around massive canyon waterfall
      const cliffD = Math.hypot(x + 36.8, z + 15.8);
      if (cliffD < 18 && y > 3.5) {
        tmp.lerp(cCliff, THREE.MathUtils.smoothstep(3.5, 11.5, y) * 0.9);
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      map: this.textures.grassMap,
      ...(this.isMobile ? {} : { bumpMap: this.textures.grassBump, bumpScale: 0.08 }),
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = !this.isMobile;
    return mesh;
  }

  public beginExploration(): void {
    this.audio.start();
    this.audio.playChime('soft');
    if (!this.isOpening) return;
    this.isOpening = false;
    this.playerPos.set(MEADOW_START.x, getWalkHeight(MEADOW_START.x, MEADOW_START.z), MEADOW_START.z);
    this.targetYaw = 0;
    this.yaw = 0;
    this.targetPitch = -0.02;
    this.pitch = -0.02;
    this.walkTarget = null;
  }

  public setTimeOfDay(mode: TimeOfDay): void {
    this.timeMode = mode;
    this.audio.start();
  }

  public setDialogueActive(active: boolean): void {
    this.isDialogueActive = active;
  }

  public setVirtualInput(x: number, y: number): void {
    this.virtualInput.x = x;
    this.virtualInput.y = y;
    if (Math.hypot(x, y) > 0.05) {
      this.walkTarget = null;
    }
  }

  public triggerCreatureAction(id: string, action: CreatureAction): void {
    this.creatures.triggerAction(id, action);
    if (action === 'offerFlower' || action === 'dance') {
      this.audio.playChime('discovery');
    } else if (action === 'guideBridge' || action === 'guideTea' || action === 'guideTree' || action === 'guideWaterfall') {
      this.audio.playChime('soft');
    }
  }

  public setLetterModalOpen(open: boolean): void {
    gsap.to(this.letterOpenProgress, {
      value: open ? 1 : 0,
      duration: open ? 1.15 : 0.7,
      ease: 'power2.inOut',
      onUpdate: () => this.landmarks.setLetterOpenProgress(this.letterOpenProgress.value),
    });
  }

  public strollTo(dest: StrollDestination): void {
    this.audio.start();
    this.isOpening = false;
    let tx = MEADOW_START.x;
    let tz = MEADOW_START.z;
    let lookYaw = 0;
    let lookPitch = -0.03;

    if (dest === 'meadow') {
      tx = 0; tz = 24.5; lookYaw = 0; lookPitch = -0.02;
    } else if (dest === 'bridge') {
      tx = 0; tz = BRIDGE_POS.z + 7.2; lookYaw = 0; lookPitch = -0.06;
    } else if (dest === 'teashop') {
      tx = TEA_SHOP_POS.x - 2.3; tz = TEA_SHOP_POS.z + 2.4; lookYaw = -0.78; lookPitch = -0.22;
    } else if (dest === 'waterfall') {
      tx = WATERFALL_POS.x + 12.2; tz = WATERFALL_POS.z + 11.2; lookYaw = 0.84; lookPitch = 0.16;
    } else if (dest === 'tree') {
      // Guide gracefully right outside the real open hollow archway looking straight in!
      tx = ANCIENT_TREE_POS.x + Math.sin(ANCIENT_TREE_DOOR_YAW) * 7.8;
      tz = ANCIENT_TREE_POS.z + Math.cos(ANCIENT_TREE_DOOR_YAW) * 7.8;
      lookYaw = ANCIENT_TREE_DOOR_YAW;
      lookPitch = 0.02;
    }

    const ty = getWalkHeight(tx, tz);
    this.walkTarget = null;
    gsap.to(this.playerPos, {
      x: tx,
      y: ty,
      z: tz,
      duration: 2.1,
      ease: 'power2.inOut',
    });
    gsap.to(this, {
      targetYaw: lookYaw,
      targetPitch: lookPitch,
      duration: 1.8,
      ease: 'power2.inOut',
    });
    this.audio.playChime('soft');
  }

  public interactWithNearby(): void {
    const prompt = this.findNearestPrompt();
    if (!prompt) return;
    this.executePrompt(prompt);
  }

  private executePrompt(prompt: NearbyPrompt): void {
    this.audio.start();
    if (prompt.kind === 'creature') {
      this.audio.playChime('soft');
      this.callbacks.onInteractCreature(prompt.id);
    } else if (prompt.kind === 'letter') {
      this.audio.playChime('letter');
      this.setLetterModalOpen(true);
      this.callbacks.onOpenLetter();
    } else if (prompt.kind === 'teapot') {
      const m = MEMORIES.find((item) => item.id === 'harini-tea-wish');
      if (m) {
        this.audio.playChime('discovery');
        this.callbacks.onDiscoverMemory(m);
      }
    } else if (prompt.kind === 'memory') {
      const target = this.landmarks.interactables.find((it) => it.id === prompt.id);
      if (target?.memory) {
        this.audio.playChime('discovery');
        this.callbacks.onDiscoverMemory(target.memory);
      }
    }
  }

  private findNearestPrompt(): NearbyPrompt | null {
    if (this.isOpening || this.isDialogueActive) return null;
    let best: NearbyPrompt | null = null;
    let bestDist = 4.6;

    // Check creatures
    for (const c of this.creatures.creatures) {
      const d = Math.hypot(c.group.position.x - this.playerPos.x, c.group.position.z - this.playerPos.z);
      if (d < bestDist) {
        bestDist = d;
        best = {
          id: c.profile.id,
          label: `Speak with ${c.profile.name}`,
          kind: 'creature',
        };
      }
    }

    // Check floating letter inside Ancient Tree hollow
    const lDist = Math.hypot(
      this.landmarks.letterWorldPos.x - this.playerPos.x,
      this.landmarks.letterWorldPos.z - this.playerPos.z
    );
    if (lDist < 4.4 && lDist < bestDist) {
      bestDist = lDist;
      best = {
        id: 'secret_letter',
        label: 'Inspect the sealed letter',
        kind: 'letter',
      };
    }

    // Check memory keepsakes & teapot
    for (const it of this.landmarks.interactables) {
      if (it.kind === 'letter') continue;
      const d = Math.hypot(it.position.x - this.playerPos.x, it.position.z - this.playerPos.z);
      const maxD = it.kind === 'teapot' ? 4.0 : 3.7;
      if (d < maxD && d < bestDist) {
        bestDist = d;
        best = {
          id: it.id,
          label: it.kind === 'teapot' ? 'Pause by the tea table' : it.memory?.title ?? 'Discover memory',
          kind: it.kind,
        };
      }
    }
    return best;
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const onResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      this.keys[e.code] = true;
      if (Math.abs(this.keys['KeyW'] ? 1 : 0) || this.keys['KeyS'] || this.keys['KeyA'] || this.keys['KeyD']) {
        this.walkTarget = null;
      }
      if (e.code === 'KeyE') {
        this.interactWithNearby();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      this.keys[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onPointerDown = (e: PointerEvent) => {
      if (this.isOpening) return;
      this.audio.start();
      this.isDragging = true;
      this.pointerMovedDist = 0;
      this.pointerDownPos.x = e.clientX;
      this.pointerDownPos.y = e.clientY;
      this.lastPointerPos.x = e.clientX;
      this.lastPointerPos.y = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!this.isDragging || this.isOpening) return;
      const dx = e.clientX - this.lastPointerPos.x;
      const dy = e.clientY - this.lastPointerPos.y;
      this.pointerMovedDist += Math.hypot(dx, dy);
      this.lastPointerPos.x = e.clientX;
      this.lastPointerPos.y = e.clientY;

      const sensitivity = e.pointerType === 'touch' ? 0.0046 : 0.0036;
      this.targetYaw -= dx * sensitivity;
      this.targetPitch = THREE.MathUtils.clamp(this.targetPitch - dy * sensitivity * 0.8, -0.52, 0.56);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      // Treat as intentional click/tap if user barely dragged
      if (!this.isOpening && !this.isDialogueActive && this.pointerMovedDist < 9) {
        this.handleWorldTap(e.clientX, e.clientY);
      }
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    this.cleanupListeners.push(() => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    });
  }

  private handleWorldTap(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.camera);

    // 1. Check creatures first
    const creatureHits = this.creatures.creatures.map((c) => c.hitMesh);
    const cIntersects = this.raycaster.intersectObjects(creatureHits, false);
    if (cIntersects.length > 0) {
      const cid = cIntersects[0].object.userData.creatureId as string;
      this.audio.playChime('soft');
      this.callbacks.onInteractCreature(cid);
      return;
    }

    // 2. Check interactive landmarks (letter, teapot, memory keepsakes)
    for (const it of this.landmarks.interactables) {
      const hits = this.raycaster.intersectObject(it.mesh, true);
      if (hits.length > 0 && hits[0].distance < 28) {
        if (it.kind === 'letter') {
          this.audio.playChime('letter');
          this.setLetterModalOpen(true);
          this.callbacks.onOpenLetter();
        } else if (it.kind === 'teapot') {
          const m = MEMORIES.find((item) => item.id === 'nitheesh-tea-wish');
          if (m) {
            this.audio.playChime('discovery');
            this.callbacks.onDiscoverMemory(m);
          }
        } else if (it.memory) {
          this.audio.playChime('discovery');
          this.callbacks.onDiscoverMemory(it.memory);
        }
        return;
      }
    }

    // 3. Otherwise smoothly tap-to-walk on the terrain meadow & paths!
    const gHits = this.raycaster.intersectObject(this.terrainMesh, false);
    if (gHits.length > 0 && gHits[0].distance < 42) {
      const pt = gHits[0].point;
      this.walkTarget = new THREE.Vector3(pt.x, 0, pt.z);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(this.clock.getDelta(), 0.05);
      this.elapsed += dt;

      this.stepAtmosphere(dt);
      this.stepCameraAndPlayer(dt);

      this.skyWater.update(this.elapsed, this.blendGolden, this.blendNight);
      this.flora.update(this.elapsed, this.blendNight);

      const letterDist = Math.hypot(
        this.landmarks.letterWorldPos.x - this.playerPos.x,
        this.landmarks.letterWorldPos.z - this.playerPos.z
      );
      this.letterHovered = THREE.MathUtils.damp(this.letterHovered, letterDist < 5.5 ? 1 : 0, 3.0, dt);
      this.landmarks.update(this.elapsed, this.blendNight, this.letterHovered);
      this.architecture.update(this.elapsed, this.blendGolden, this.blendNight);
      this.creatures.update(dt, this.elapsed, this.playerPos);

      // Dynamic spatial river sound volume
      const riverDist = getRiverDistance(this.playerPos.x, this.playerPos.z);
      this.audio.updateEnvironment(1 - THREE.MathUtils.clamp((riverDist - 2) / 16, 0, 1), this.blendNight > 0.48);

      // Update gentle contextual prompt (throttled cleanly for zero mobile overhead)
      this.nearbyCheckTimer -= dt;
      if (this.nearbyCheckTimer <= 0) {
        this.nearbyCheckTimer = 0.14;
        const nearby = this.findNearestPrompt();
        const nid = nearby ? nearby.id : null;
        if (nid !== this.lastNearbyId) {
          this.lastNearbyId = nid;
          this.callbacks.onNearbyChange(nearby);
        }
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    tick();
  }

  private stepAtmosphere(dt: number): void {
    const targetGold = this.timeMode === 'golden' ? 1 : 0;
    const targetNight = this.timeMode === 'night' ? 1 : 0;
    this.blendGolden = THREE.MathUtils.damp(this.blendGolden, targetGold, 1.35, dt);
    this.blendNight = THREE.MathUtils.damp(this.blendNight, targetNight, 1.35, dt);

    this.fog.color.copy(this._fogDay).lerp(this._fogGold, this.blendGolden).lerp(this._fogNight, this.blendNight);
    this.fog.density = 0.0082 + this.blendNight * 0.0022;

    this.sunLight.color.copy(this._sunDay).lerp(this._sunGold, this.blendGolden).lerp(this._sunNight, this.blendNight);
    this.sunLight.intensity = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(2.1, 1.65, this.blendGolden),
      0.58,
      this.blendNight
    );
    const sunY = THREE.MathUtils.lerp(THREE.MathUtils.lerp(42, 20, this.blendGolden), 34, this.blendNight);
    const sunX = THREE.MathUtils.lerp(36, -34, Math.max(this.blendGolden, this.blendNight));
    this.sunLight.position.set(sunX, sunY, -24);

    this.hemiLight.color.copy(this._hemiSkyDay).lerp(this._hemiSkyGold, this.blendGolden).lerp(this._hemiSkyNight, this.blendNight);
    this.hemiLight.groundColor.copy(this._hemiGndDay).lerp(this._hemiGndGold, this.blendGolden).lerp(this._hemiGndNight, this.blendNight);
    this.hemiLight.intensity = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(0.96, 1.08, this.blendGolden),
      0.52,
      this.blendNight
    );

    const targetExp = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(1.08, 1.14, this.blendGolden),
      0.95,
      this.blendNight
    );
    this.renderer.toneMappingExposure = targetExp;
  }

  private stepCameraAndPlayer(dt: number): void {
    if (this.isOpening) {
      // Breathtaking cinematic fairytale opening pan across white flowers, river, bridge, creatures & distant castle!
      this.openingProgress += dt * 0.085;
      const sway = Math.sin(this.openingProgress * 0.9);
      const camX = sway * 6.5;
      const camZ = 27.5 - Math.cos(this.openingProgress * 0.65) * 4.2;
      const camY = getGroundHeight(camX, camZ) + 4.4 + Math.sin(this.openingProgress * 0.5) * 0.6;
      this.camera.position.set(camX, camY, camZ);
      this._lookTarget.set(sway * 1.4, 4.8, -18);
      this.camera.lookAt(this._lookTarget);
      return;
    }

    // Gentle damped look angles
    this.yaw = THREE.MathUtils.damp(this.yaw, this.targetYaw, 8.5, dt);
    this.pitch = THREE.MathUtils.damp(this.pitch, this.targetPitch, 8.5, dt);

    let moving = false;
    let moveSpeed = 4.55;

    if (!this.isDialogueActive) {
      this._forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      this._right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      this._moveDir.set(0, 0, 0);

      if (this.keys['KeyW'] || this.keys['ArrowUp']) this._moveDir.add(this._forward);
      if (this.keys['KeyS'] || this.keys['ArrowDown']) this._moveDir.sub(this._forward);
      if (this.keys['KeyD'] || this.keys['ArrowRight']) this._moveDir.add(this._right);
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) this._moveDir.sub(this._right);

      if (Math.hypot(this.virtualInput.x, this.virtualInput.y) > 0.05) {
        this._moveDir.addScaledVector(this._forward, this.virtualInput.y);
        this._moveDir.addScaledVector(this._right, this.virtualInput.x);
      }

      if (this._moveDir.lengthSq() > 0.001) {
        this._moveDir.normalize();
        moving = true;
      } else if (this.walkTarget) {
        this._moveDir.set(this.walkTarget.x - this.playerPos.x, 0, this.walkTarget.z - this.playerPos.z);
        const dist = this._moveDir.length();
        if (dist > 0.35) {
          this._moveDir.normalize();
          moving = true;
          moveSpeed = Math.min(4.2, 2.2 + dist * 0.45);
        } else {
          this.walkTarget = null;
        }
      }

      if (moving) {
        const clamped = clampWalkPosition(
          this.playerPos.x,
          this.playerPos.z,
          this.playerPos.x + this._moveDir.x * moveSpeed * dt,
          this.playerPos.z + this._moveDir.z * moveSpeed * dt
        );
        this.playerPos.x = clamped.x;
        this.playerPos.z = clamped.z;
        this.moveBob += dt * 7.8;

        this.footstepTimer -= dt;
        if (this.footstepTimer <= 0) {
          this.audio.playFootstep(isOnPath(this.playerPos.x, this.playerPos.z));
          this.footstepTimer = 0.46;
        }
      }
    }

    const groundY = getWalkHeight(this.playerPos.x, this.playerPos.z);
    this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, groundY, 10, dt);

    const bobY = moving ? Math.sin(this.moveBob) * 0.042 : Math.sin(this.elapsed * 1.1) * 0.015;
    this.camera.position.set(this.playerPos.x, this.playerPos.y + EYE_HEIGHT + bobY, this.playerPos.z);

    // Apply smooth YXZ look rotation
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
    this.camera.rotation.z = 0;
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners.forEach((fn) => fn());
    this.audio.dispose();
    this.skyWater.dispose();
    this.flora.dispose();
    this.landmarks.dispose();
    this.architecture.dispose();
    this.creatures.dispose();
    this.textures.dispose();
    this.terrainMesh.geometry.dispose();
    (this.terrainMesh.material as THREE.Material).dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
