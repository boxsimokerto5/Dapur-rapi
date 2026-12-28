import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CompartmentData,
  EngineCallbacks,
  GameScreen,
  HudSnapshot,
  KITCHEN_ITEMS,
  KitchenItemType,
  LevelConfig,
  PowerUpMode,
} from './types';
import { createTextureBank, ProceduralTextureBank } from './textures';
import {
  BACK_Z,
  BOARD_THICKNESS,
  COLUMN_GAP,
  COMPARTMENT_DEPTH,
  COMPARTMENT_HEIGHT,
  COMPARTMENT_WIDTH,
  FRONT_Z,
  KitchenModelFactory,
  SLOT_SPACING_X,
} from './models';
import { buildLevel, cloneCompartments, countAllItems } from './levels';
import { SoundEngine } from './audio';

// Module-scope scratch math objects (zero GC in render loop)
const _vec3 = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec2 = new THREE.Vector2();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -FRONT_Z);

interface UndoEntry {
  compartments: CompartmentData[];
  movesLeft: number;
  score: number;
}

interface SlotPos {
  compIdx: number;
  slotIdx: number;
  x: number;
  y: number;
  zFront: number;
  zBack: number;
}

interface ItemVisual {
  group: THREE.Group;
  type: KitchenItemType;
  compIdx: number;
  slotIdx: number;
  isBack: boolean;
  targetPos: THREE.Vector3;
  targetScale: number;
  popPhase: number;
  isHinted: boolean;
}

interface MatchAnim {
  compIdx: number;
  type: KitchenItemType;
  groups: THREE.Group[];
  center: THREE.Vector3;
  elapsed: number;
  duration: number;
}

interface Particle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  rotVel: THREE.Vector3;
  scale: number;
  life: number;
  maxLife: number;
  color: THREE.Color;
}

const MAX_PARTICLES = 180;
const DRAG_THRESHOLD_PX = 8;

const COMBO_LABELS = ['Cocok!', 'Mantap!', 'Luar Biasa!', 'Sempurna!', 'Hebat Banget!'];

function detectSoftwareGl(): boolean {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2') || probe.getContext('webgl');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) || '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export class ShelfGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  public sound: SoundEngine;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureBank;
  private models: KitchenModelFactory;
  private backdropMesh: THREE.Mesh;

  private boardRoot = new THREE.Group();
  private shelfGroup = new THREE.Group();
  private itemGroup = new THREE.Group();
  private fxGroup = new THREE.Group();

  // Slot highlighting ring + empty slot soft markers
  private targetRing: THREE.Mesh;
  private selectRing: THREE.Mesh;
  private hammerRing: THREE.Mesh;
  private hitPlaneMesh: THREE.Mesh;
  private raycaster = new THREE.Raycaster();

  // Pooled 3D shatter particle system
  private particleMesh: THREE.InstancedMesh;
  private particles: Particle[] = [];

  // Game state
  private screen: GameScreen = 'TITLE';
  private levelConfig: LevelConfig;
  private compartments: CompartmentData[] = [];
  private totalItems = 0;
  private movesLeft = 0;
  private score = 0;
  private combo = 0;
  private lastMatchTime = -10;
  private earnedStars = 0;
  private powerUpMode: PowerUpMode = 'NONE';
  private undoStack: UndoEntry[] = [];
  private boardFullNoMatch = false;
  private toastNonce = 0;
  private toastText: string | null = null;
  private lastMatchLabel: string | null = null;

  // Spatial layout cache
  private slotPositions: SlotPos[] = [];
  private compCenters: THREE.Vector3[] = [];
  private frontVisuals: Map<string, ItemVisual> = new Map();
  private backVisuals: Map<string, ItemVisual> = new Map();
  private matchAnims: MatchAnim[] = [];
  private boardWidth = 9;
  private boardHeight = 6.5;

  // Interaction state
  private pointerDown = false;
  private activePointerId: number | null = null;
  private pointerStartX = 0;
  private pointerStartY = 0;
  private isDragging = false;
  private draggedVisual: ItemVisual | null = null;
  private selectedKey: string | null = null;
  private hoveredSlotKey: string | null = null;
  private hoveredItemKey: string | null = null;
  private pointerNdcX = 0;
  private pointerNdcY = 0;
  private idleTimer = 0;
  private hintActive = false;
  private raycastFrontGroups: THREE.Group[] = [];

  // Camera motion / juice
  private baseCamPos = new THREE.Vector3(0, 0, 14);
  private shakeStrength = 0;
  private clockTime = 0;
  private lastFrameTime = 0;
  private frameId = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver | null = null;

  // Bound event listeners
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;
  private onPointerCancelBound: (e: PointerEvent) => void;
  private onWindowBlurBound: () => void;
  private onResizeBound: () => void;

  constructor(
    container: HTMLElement,
    initialLevel: number,
    initialMuted: boolean,
    initialBgmMuted: boolean,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.sound = new SoundEngine(initialMuted, initialBgmMuted);
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.88;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0x4cb5eb, 1);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.touchAction = 'none';

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x4cb5eb);

    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.5, 60);

    // Subtle Studio PBR RoomEnvironment so glass/plastic stay glossy without washing colors out
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.scene.environmentIntensity = 0.25;
    pmrem.dispose();

    // Rich balanced daylight so bold colors stay deep, saturated & crisp like the UI buttons
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x7a5028, 0.58);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffcf2, 2.15);
    keyLight.position.set(5.5, 8.5, 11.5);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 28;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    this.scene.add(keyLight);

    const frontFill = new THREE.DirectionalLight(0xffffff, 0.28);
    frontFill.position.set(-4.5, 1.5, 9.5);
    this.scene.add(frontFill);

    const rimLight = new THREE.DirectionalLight(0xfff4c4, 0.45);
    rimLight.position.set(-6, 5.5, -4);
    this.scene.add(rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createTextureBank(maxAniso);
    this.models = new KitchenModelFactory(this.textures, this.isSoftwareGl);

    // Full-viewport star-patterned purple backdrop plane
    const bgGeo = new THREE.PlaneGeometry(40, 40);
    const bgMat = new THREE.MeshBasicMaterial({
      map: this.textures.backdrop,
      depthWrite: false,
      fog: false,
    });
    this.backdropMesh = new THREE.Mesh(bgGeo, bgMat);
    this.backdropMesh.position.set(0, 0, -4.5);
    this.scene.add(this.backdropMesh);

    this.boardRoot.add(this.shelfGroup, this.itemGroup, this.fxGroup);
    this.scene.add(this.boardRoot);

    // Highlight rings (placed flush on shelf planks with slight Y offset to avoid z-fighting)
    const ringGeo = new THREE.RingGeometry(0.28, 0.41, 28);
    ringGeo.rotateX(-Math.PI / 2);

    this.targetRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.targetRing.visible = false;
    this.fxGroup.add(this.targetRing);

    this.selectRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.selectRing.visible = false;
    this.fxGroup.add(this.selectRing);

    this.hammerRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: 0xff5a5f,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.hammerRing.visible = false;
    this.fxGroup.add(this.hammerRing);

    // Invisible vertical plane helper for drag raycasting
    this.hitPlaneMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 20),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.hitPlaneMesh.position.set(0, 0, FRONT_Z);
    this.scene.add(this.hitPlaneMesh);

    // Pooled 3D shatter particles (InstancedMesh)
    const shardGeo = new THREE.OctahedronGeometry(0.11, 0);
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.25,
      metalness: 0.12,
    });
    this.particleMesh = new THREE.InstancedMesh(shardGeo, shardMat, MAX_PARTICLES);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(),
        rotVel: new THREE.Vector3(),
        scale: 0,
        life: 0,
        maxLife: 0.6,
        color: new THREE.Color(0xffffff),
      });
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(0xffffff));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    this.fxGroup.add(this.particleMesh);

    // Load initial level so Title screen shows a real live 3D kitchen shelf!
    this.levelConfig = buildLevel(initialLevel);
    this.rebuildBoard(this.levelConfig);

    // Bind events
    this.onPointerDownBound = this.handlePointerDown.bind(this);
    this.onPointerMoveBound = this.handlePointerMove.bind(this);
    this.onPointerUpBound = this.handlePointerUp.bind(this);
    this.onPointerCancelBound = this.handlePointerCancel.bind(this);
    this.onWindowBlurBound = this.handleWindowBlur.bind(this);
    this.onResizeBound = this.handleResize.bind(this);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('pointercancel', this.onPointerCancelBound);
    window.addEventListener('blur', this.onWindowBlurBound);
    window.addEventListener('resize', this.onResizeBound);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastFrameTime = performance.now();
    this.emitHud();
    this.scheduleNextFrame();
  }

  private slotKey(compIdx: number, slotIdx: number): string {
    return `${compIdx}_${slotIdx}`;
  }

  private resetInteractionState(returnDraggedHome = true): void {
    if (returnDraggedHome && this.draggedVisual) {
      const home = this.getSlotPos(this.draggedVisual.compIdx, this.draggedVisual.slotIdx);
      this.draggedVisual.targetPos.set(home.x, home.y, home.zFront);
      this.draggedVisual.targetScale = 1;
    }
    if (this.activePointerId !== null) {
      try {
        if (this.renderer.domElement.hasPointerCapture(this.activePointerId)) {
          this.renderer.domElement.releasePointerCapture(this.activePointerId);
        }
      } catch {
        // Ignore stale pointer capture release errors on some browsers
      }
    }
    this.pointerDown = false;
    this.activePointerId = null;
    this.isDragging = false;
    this.draggedVisual = null;
    this.selectedKey = null;
    this.hoveredSlotKey = null;
    this.hoveredItemKey = null;
    this.selectRing.visible = false;
    this.targetRing.visible = false;
    this.hammerRing.visible = false;
    this.renderer.domElement.style.cursor = 'default';
  }

  public setScreen(screen: GameScreen): void {
    this.screen = screen;
    this.sound.setBgmPausedDuck(screen === 'PAUSED');
    if (screen !== 'PLAYING') {
      this.powerUpMode = 'NONE';
      this.resetInteractionState(true);
    }
    this.emitHud();
  }

  public startLevel(levelNumber: number): void {
    this.levelConfig = buildLevel(levelNumber);
    this.rebuildBoard(this.levelConfig);
    this.screen = 'PLAYING';
    this.emitHud();
  }

  public restartLevel(): void {
    this.startLevel(this.levelConfig.level);
  }

  public togglePowerUpHammer(): void {
    if (this.screen !== 'PLAYING') return;
    this.sound.playButton();
    this.powerUpMode = this.powerUpMode === 'HAMMER' ? 'NONE' : 'HAMMER';
    this.resetInteractionState(true);
    this.emitHud();
  }

  public cancelPowerUp(): void {
    if (this.powerUpMode !== 'NONE') {
      this.powerUpMode = 'NONE';
      this.hammerRing.visible = false;
      this.emitHud();
    }
  }

  public undo(): void {
    if (this.screen !== 'PLAYING' || this.undoStack.length === 0 || this.matchAnims.length > 0) return;
    const prev = this.undoStack.pop()!;
    this.resetInteractionState(false);
    this.compartments = prev.compartments;
    this.movesLeft = prev.movesLeft;
    this.score = prev.score;
    this.powerUpMode = 'NONE';
    this.sound.playCancel();
    this.syncVisualsFromState(true);
    this.updateBoardFullFlag();
    this.emitHud();
  }

  public useShuffle(): boolean {
    if (this.screen !== 'PLAYING' || this.matchAnims.length > 0) return false;
    const remaining: KitchenItemType[] = [];
    for (const c of this.compartments) {
      for (const it of c.front) if (it) remaining.push(it);
      for (const layer of c.backLayers) {
        for (const it of layer) if (it) remaining.push(it);
      }
    }
    if (remaining.length === 0) return false;

    // Fisher-Yates shuffle
    for (let i = remaining.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = remaining[i];
      remaining[i] = remaining[j];
      remaining[j] = t;
    }

    // Re-fill preserving empty slot count so board stays maneuverable!
    let idx = 0;
    let emptyFrontBudget = Math.max(
      3,
      this.compartments.reduce((acc, c) => acc + c.front.filter((x) => x === null).length, 0)
    );
    emptyFrontBudget = Math.min(emptyFrontBudget, this.compartments.length * 3 - 3);

    // Clear all slots first
    for (const c of this.compartments) {
      c.front = [null, null, null];
      c.backLayers = [];
    }

    // Distribute front slots, keeping empties spread nicely
    const totalFrontSlots = this.compartments.length * 3;
    const targetFrontCount = Math.min(remaining.length, totalFrontSlots - emptyFrontBudget);
    const frontSlotList: Array<{ c: number; s: number }> = [];
    for (let c = 0; c < this.compartments.length; c++) {
      for (let s = 0; s < 3; s++) frontSlotList.push({ c, s });
    }
    for (let i = frontSlotList.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = frontSlotList[i];
      frontSlotList[i] = frontSlotList[j];
      frontSlotList[j] = t;
    }
    for (let i = 0; i < targetFrontCount; i++) {
      const { c, s } = frontSlotList[i];
      this.compartments[c].front[s] = remaining[idx++];
    }

    // Avoid accidental pre-solved triple after shuffle
    for (let c = 0; c < this.compartments.length; c++) {
      const f = this.compartments[c].front;
      if (f[0] && f[0] === f[1] && f[1] === f[2]) {
        const swapC = (c + 1) % this.compartments.length;
        for (let s = 0; s < 3; s++) {
          if (this.compartments[swapC].front[s] !== f[0]) {
            const tmp = f[2];
            f[2] = this.compartments[swapC].front[s];
            this.compartments[swapC].front[s] = tmp;
            break;
          }
        }
      }
    }

    // Put leftover items into back layers
    while (idx < remaining.length) {
      for (let c = 0; c < this.compartments.length && idx < remaining.length; c++) {
        const layer: [KitchenItemType | null, KitchenItemType | null, KitchenItemType | null] = [
          null,
          null,
          null,
        ];
        const take = Math.min(3, remaining.length - idx);
        for (let s = 0; s < take; s++) {
          layer[s] = remaining[idx++];
        }
        this.compartments[c].backLayers.push(layer);
      }
    }

    this.resetInteractionState(false);
    this.sound.playShuffle();
    this.shakeStrength = 0.08;
    this.syncVisualsFromState(true);
    this.frontVisuals.forEach((v) => {
      v.popPhase = 1;
      v.group.scale.setScalar(0.35);
    });
    this.showToast('Rak Diacak!');
    this.updateBoardFullFlag();
    this.callbacks.onPowerUpConsumed('shuffle');
    this.emitHud();
    return true;
  }

  public useMagicMatch(): boolean {
    if (this.screen !== 'PLAYING' || this.matchAnims.length > 0) return false;
    // Prefer an item type with at least one visible front copy
    const counts = new Map<KitchenItemType, number>();
    for (const c of this.compartments) {
      for (const it of c.front) {
        if (it) counts.set(it, (counts.get(it) || 0) + 1);
      }
    }
    let chosen: KitchenItemType | null = null;
    let bestCount = -1;
    counts.forEach((cnt, t) => {
      if (cnt > bestCount) {
        bestCount = cnt;
        chosen = t;
      }
    });
    if (!chosen) {
      for (const c of this.compartments) {
        for (const layer of c.backLayers) {
          for (const it of layer) {
            if (it) {
              chosen = it;
              break;
            }
          }
          if (chosen) break;
        }
        if (chosen) break;
      }
    }
    if (!chosen) return false;

    this.sound.playMagic();
    this.destroyTripleOfType(chosen, true);
    this.callbacks.onPowerUpConsumed('magic');
    return true;
  }

  public triggerHint(): void {
    if (this.screen !== 'PLAYING') return;
    this.clearHints();
    // Pick an item type with 3 copies in front (or 2 copies in front)
    const positions = new Map<KitchenItemType, ItemVisual[]>();
    this.frontVisuals.forEach((v) => {
      const list = positions.get(v.type) || [];
      list.push(v);
      positions.set(v.type, list);
    });
    let best: ItemVisual[] = [];
    positions.forEach((list) => {
      if (list.length >= 3 && best.length < 3) best = list.slice(0, 3);
      else if (list.length === 2 && best.length < 2) best = list.slice(0, 2);
    });
    best.forEach((v) => {
      v.isHinted = true;
    });
    this.hintActive = best.length > 0;
  }

  private clearHints(): void {
    this.frontVisuals.forEach((v) => {
      v.isHinted = false;
    });
    this.hintActive = false;
  }

  private rebuildBoard(config: LevelConfig): void {
    // Clear previous shelf & item meshes
    while (this.shelfGroup.children.length > 0) {
      this.shelfGroup.remove(this.shelfGroup.children[0]);
    }
    while (this.itemGroup.children.length > 0) {
      this.itemGroup.remove(this.itemGroup.children[0]);
    }
    this.frontVisuals.clear();
    this.backVisuals.clear();
    this.matchAnims.forEach((a) => a.groups.forEach((g) => this.fxGroup.remove(g)));
    this.matchAnims = [];
    this.slotPositions = [];
    this.compCenters = [];
    this.undoStack = [];
    this.resetInteractionState(false);
    this.powerUpMode = 'NONE';
    this.combo = 0;
    this.score = 0;
    this.earnedStars = 0;
    this.movesLeft = config.moves;
    this.compartments = cloneCompartments(config.compartments);
    this.totalItems = countAllItems(this.compartments);
    this.idleTimer = 0;

    // Build wooden shelf columns centered horizontally & vertically
    const numCols = config.columns.length;
    const colStride = COMPARTMENT_WIDTH + BOARD_THICKNESS * 2 + COLUMN_GAP;
    const totalW = numCols * colStride - COLUMN_GAP;

    let minY = Infinity;
    let maxY = -Infinity;
    config.columns.forEach((col) => {
      const yBase = col.yOffset * (COMPARTMENT_HEIGHT + BOARD_THICKNESS);
      const colH = col.rows * COMPARTMENT_HEIGHT + (col.rows + 1) * BOARD_THICKNESS;
      minY = Math.min(minY, yBase);
      maxY = Math.max(maxY, yBase + colH + 0.08);
    });
    const centerY = (minY + maxY) / 2;
    this.boardWidth = totalW;
    this.boardHeight = maxY - minY;

    let compIdx = 0;
    config.columns.forEach((col, colIdx) => {
      const xCol = -totalW / 2 + (COMPARTMENT_WIDTH + BOARD_THICKNESS * 2) / 2 + colIdx * colStride;
      const yBase = col.yOffset * (COMPARTMENT_HEIGHT + BOARD_THICKNESS) - centerY;
      const unit = this.models.createShelfUnit(col.rows, colIdx);
      unit.position.set(xCol, yBase, 0);
      this.shelfGroup.add(unit);

      for (let r = 0; r < col.rows; r++) {
        const floorY = yBase + BOARD_THICKNESS + r * (COMPARTMENT_HEIGHT + BOARD_THICKNESS);
        this.compCenters.push(new THREE.Vector3(xCol, floorY + 0.55, FRONT_Z));
        for (let s = 0; s < 3; s++) {
          const sx = xCol + (s - 1) * SLOT_SPACING_X;
          this.slotPositions.push({
            compIdx,
            slotIdx: s,
            x: sx,
            y: floorY,
            zFront: FRONT_Z,
            zBack: BACK_Z,
          });
        }
        compIdx++;
      }
    });

    this.syncVisualsFromState(false);
    this.updateBoardFullFlag();
    this.fitCameraToBoard();
  }

  private getSlotPos(compIdx: number, slotIdx: number): SlotPos {
    return this.slotPositions[compIdx * 3 + slotIdx];
  }

  private syncVisualsFromState(animateExisting: boolean): void {
    // Rebuild front and back visuals cleanly from state
    this.frontVisuals.forEach((v) => this.itemGroup.remove(v.group));
    this.backVisuals.forEach((v) => this.itemGroup.remove(v.group));
    this.frontVisuals.clear();
    this.backVisuals.clear();

    for (let c = 0; c < this.compartments.length; c++) {
      const comp = this.compartments[c];
      for (let s = 0; s < 3; s++) {
        const sp = this.getSlotPos(c, s);
        const frontType = comp.front[s];
        if (frontType) {
          const group = this.models.createItemMesh(frontType);
          this.models.setItemLayerVisual(group, false);
          group.userData.compIdx = c;
          group.userData.slotIdx = s;
          group.userData.isBack = false;
          group.position.set(sp.x, sp.y, animateExisting ? sp.zFront + 0.08 : sp.zFront);
          this.itemGroup.add(group);
          this.frontVisuals.set(this.slotKey(c, s), {
            group,
            type: frontType,
            compIdx: c,
            slotIdx: s,
            isBack: false,
            targetPos: new THREE.Vector3(sp.x, sp.y, sp.zFront),
            targetScale: 1,
            popPhase: animateExisting ? 0.45 : 0,
            isHinted: false,
          });
        }

        const backLayer = comp.backLayers[0];
        if (backLayer && backLayer[s]) {
          const backType = backLayer[s]!;
          const group = this.models.createItemMesh(backType);
          this.models.setItemLayerVisual(group, true);
          group.userData.compIdx = c;
          group.userData.slotIdx = s;
          group.userData.isBack = true;
          group.position.set(sp.x, sp.y + 0.08, sp.zBack);
          group.scale.setScalar(0.9);
          this.itemGroup.add(group);
          this.backVisuals.set(this.slotKey(c, s), {
            group,
            type: backType,
            compIdx: c,
            slotIdx: s,
            isBack: true,
            targetPos: new THREE.Vector3(sp.x, sp.y + 0.08, sp.zBack),
            targetScale: 0.9,
            popPhase: 0,
            isHinted: false,
          });
        }
      }
    }
  }

  private promoteBackLayerIfEmpty(compIdx: number): void {
    const comp = this.compartments[compIdx];
    const frontEmpty = comp.front[0] === null && comp.front[1] === null && comp.front[2] === null;
    if (!frontEmpty) return;

    // Skip any empty back layers so a compartment never stays stalled on a blank row
    while (comp.backLayers.length > 0 && !comp.backLayers[0].some((x) => x !== null)) {
      comp.backLayers.shift();
    }
    if (comp.backLayers.length === 0) return;

    const nextLayer = comp.backLayers.shift()!;
    comp.front = [...nextLayer] as [KitchenItemType | null, KitchenItemType | null, KitchenItemType | null];
    this.sound.playLayerSlide();

    for (let s = 0; s < 3; s++) {
      const key = this.slotKey(compIdx, s);
      const sp = this.getSlotPos(compIdx, s);
      const promotedType = comp.front[s];
      const backVis = this.backVisuals.get(key);

      if (backVis) {
        this.backVisuals.delete(key);
        if (promotedType) {
          this.models.setItemLayerVisual(backVis.group, false);
          backVis.type = promotedType;
          backVis.compIdx = compIdx;
          backVis.slotIdx = s;
          backVis.isBack = false;
          backVis.group.userData.compIdx = compIdx;
          backVis.group.userData.slotIdx = s;
          backVis.group.userData.isBack = false;
          backVis.targetPos.set(sp.x, sp.y, sp.zFront);
          backVis.targetScale = 1;
          backVis.popPhase = 0.85;
          this.frontVisuals.set(key, backVis);
        } else {
          this.itemGroup.remove(backVis.group);
        }
      } else if (promotedType) {
        // Fallback: recreate mesh if backVisuals ever fell out of sync with state
        const group = this.models.createItemMesh(promotedType);
        this.models.setItemLayerVisual(group, false);
        group.userData.compIdx = compIdx;
        group.userData.slotIdx = s;
        group.userData.isBack = false;
        group.position.set(sp.x, sp.y + 0.08, sp.zBack);
        group.scale.setScalar(0.9);
        this.itemGroup.add(group);
        this.frontVisuals.set(key, {
          group,
          type: promotedType,
          compIdx,
          slotIdx: s,
          isBack: false,
          targetPos: new THREE.Vector3(sp.x, sp.y, sp.zFront),
          targetScale: 1,
          popPhase: 0.85,
          isHinted: false,
        });
      }

      // Reveal the newly exposed back layer behind it
      const deeper = comp.backLayers[0];
      if (deeper && deeper[s]) {
        const group = this.models.createItemMesh(deeper[s]!);
        this.models.setItemLayerVisual(group, true);
        group.userData.compIdx = compIdx;
        group.userData.slotIdx = s;
        group.userData.isBack = true;
        group.position.set(sp.x, sp.y + 0.08, sp.zBack - 0.35);
        group.scale.setScalar(0.65);
        this.itemGroup.add(group);
        this.backVisuals.set(key, {
          group,
          type: deeper[s]!,
          compIdx,
          slotIdx: s,
          isBack: true,
          targetPos: new THREE.Vector3(sp.x, sp.y + 0.08, sp.zBack),
          targetScale: 0.9,
          popPhase: 0,
          isHinted: false,
        });
      }
    }
  }

  private checkAndTriggerMatch(compIdx: number): boolean {
    const comp = this.compartments[compIdx];
    const [a, b, c] = comp.front;
    if (!a || a !== b || b !== c) return false;

    const groups: THREE.Group[] = [];
    for (let s = 0; s < 3; s++) {
      const key = this.slotKey(compIdx, s);
      const vis = this.frontVisuals.get(key);
      if (vis) {
        this.frontVisuals.delete(key);
        this.itemGroup.remove(vis.group);
        this.fxGroup.add(vis.group);
        groups.push(vis.group);
      }
      comp.front[s] = null;
    }

    // Update combo & score
    if (this.clockTime - this.lastMatchTime <= 5.0) {
      this.combo = Math.min(this.combo + 1, 8);
    } else {
      this.combo = 1;
    }
    this.lastMatchTime = this.clockTime;
    const pts = 100 * this.combo;
    this.score += pts;

    const meta = KITCHEN_ITEMS[a];
    const phrase = COMBO_LABELS[Math.min(this.combo - 1, COMBO_LABELS.length - 1)];
    const label = this.combo > 1 ? `${phrase} x${this.combo}` : phrase;
    this.lastMatchLabel = meta.label;
    this.showToast(label);
    this.callbacks.onMatchToast(label, this.combo);

    this.matchAnims.push({
      compIdx,
      type: a,
      groups,
      center: this.compCenters[compIdx].clone(),
      elapsed: 0,
      duration: 0.24,
    });

    this.sound.playMatch(this.combo);
    this.clearHints();
    this.idleTimer = 0;
    this.emitHud();
    return true;
  }

  private destroyTripleOfType(type: KitchenItemType, isMagic = false): void {
    this.saveUndoSnapshot();
    let removed = 0;
    const burstPoints: THREE.Vector3[] = [];
    const touchedComps = new Set<number>();

    // Remove up to 3 from front first
    for (let c = 0; c < this.compartments.length && removed < 3; c++) {
      for (let s = 0; s < 3 && removed < 3; s++) {
        if (this.compartments[c].front[s] === type) {
          const key = this.slotKey(c, s);
          const vis = this.frontVisuals.get(key);
          if (vis) {
            burstPoints.push(vis.group.position.clone().add(new THREE.Vector3(0, 0.5, 0)));
            this.itemGroup.remove(vis.group);
            this.frontVisuals.delete(key);
          }
          this.compartments[c].front[s] = null;
          touchedComps.add(c);
          removed++;
        }
      }
    }

    // Then remove remaining from back layers (deepest to shallowest? shallowest first looks cleanest)
    for (let c = 0; c < this.compartments.length && removed < 3; c++) {
      const comp = this.compartments[c];
      for (let l = 0; l < comp.backLayers.length && removed < 3; l++) {
        for (let s = 0; s < 3 && removed < 3; s++) {
          if (comp.backLayers[l][s] === type) {
            comp.backLayers[l][s] = null;
            const sp = this.getSlotPos(c, s);
            burstPoints.push(new THREE.Vector3(sp.x, sp.y + 0.5, sp.zBack));
            touchedComps.add(c);
            removed++;
          }
        }
      }
      // Clean completely empty back layers
      comp.backLayers = comp.backLayers.filter((lay) => lay[0] || lay[1] || lay[2]);
    }

    const meta = KITCHEN_ITEMS[type];
    burstPoints.forEach((pt) => {
      this.spawnBurst(pt, meta.color, meta.accentColor, 18);
    });
    if (burstPoints.length === 0) {
      this.spawnBurst(new THREE.Vector3(0, 0, 0.5), meta.color, meta.accentColor, 26);
    }

    this.resetInteractionState(false);
    this.combo = Math.min(this.combo + 1, 8);
    this.score += 120;
    this.shakeStrength = 0.14;
    this.powerUpMode = 'NONE';

    this.syncVisualsFromState(true);
    touchedComps.forEach((cIdx) => this.promoteBackLayerIfEmpty(cIdx));
    this.showToast(isMagic ? `Sapu Ajaib: ${meta.label}!` : `Pecah: ${meta.label}!`);
    this.updateBoardFullFlag();
    this.checkEndState();
    this.emitHud();
  }

  private spawnBurst(origin: THREE.Vector3, colorHex: number, accentHex: number, count: number): void {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.45 + Math.random() * 0.35;
      p.pos.copy(origin);
      p.pos.x += (Math.random() - 0.5) * 0.4;
      p.pos.y += (Math.random() - 0.5) * 0.4;
      p.pos.z += Math.random() * 0.25;

      const angle = Math.random() * Math.PI * 2;
      const spd = 2.0 + Math.random() * 3.8;
      p.vel.set(Math.cos(angle) * spd, Math.sin(angle) * spd + 2.2, 1.5 + Math.random() * 2.5);
      p.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      p.rotVel.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
      p.scale = 0.65 + Math.random() * 0.85;
      p.color.setHex(spawned % 3 === 0 ? accentHex : colorHex);
      spawned++;
    }
  }

  private saveUndoSnapshot(): void {
    this.undoStack.push({
      compartments: cloneCompartments(this.compartments),
      movesLeft: this.movesLeft,
      score: this.score,
    });
    if (this.undoStack.length > 25) this.undoStack.shift();
  }

  private performMove(fromComp: number, fromSlot: number, toComp: number, toSlot: number): boolean {
    if (fromComp === toComp && fromSlot === toSlot) return false;
    const itemType = this.compartments[fromComp].front[fromSlot];
    if (!itemType) return false;
    if (this.compartments[toComp].front[toSlot] !== null) return false;

    const fromKey = this.slotKey(fromComp, fromSlot);
    const toKey = this.slotKey(toComp, toSlot);
    const vis = this.frontVisuals.get(fromKey);
    if (!vis) return false;

    this.saveUndoSnapshot();
    this.compartments[fromComp].front[fromSlot] = null;
    this.compartments[toComp].front[toSlot] = itemType;
    this.frontVisuals.delete(fromKey);
    vis.compIdx = toComp;
    vis.slotIdx = toSlot;
    vis.group.userData.compIdx = toComp;
    vis.group.userData.slotIdx = toSlot;
    const dest = this.getSlotPos(toComp, toSlot);
    vis.targetPos.set(dest.x, dest.y, dest.zFront);
    vis.targetScale = 1;
    vis.popPhase = 0.6;
    this.frontVisuals.set(toKey, vis);

    this.movesLeft = Math.max(0, this.movesLeft - 1);
    this.selectedKey = null;
    this.selectRing.visible = false;
    this.targetRing.visible = false;
    this.idleTimer = 0;
    this.clearHints();

    const matched = this.checkAndTriggerMatch(toComp);
    // Always promote the source compartment if emptied, even when this move completed a match!
    if (fromComp !== toComp) {
      this.promoteBackLayerIfEmpty(fromComp);
    }
    if (!matched) {
      this.sound.playPlace();
      this.updateBoardFullFlag();
      this.checkEndState();
    }
    this.emitHud();
    return true;
  }

  private updateBoardFullFlag(): void {
    let emptyCount = 0;
    for (const c of this.compartments) {
      for (const s of c.front) if (s === null) emptyCount++;
    }
    this.boardFullNoMatch = emptyCount === 0 && this.matchAnims.length === 0 && countAllItems(this.compartments) > 0;
  }

  private checkEndState(): void {
    if (this.screen !== 'PLAYING') return;
    if (this.matchAnims.length > 0) return;
    const rem = countAllItems(this.compartments);
    if (rem === 0) {
      const [s1, s2, s3] = this.levelConfig.starThresholds;
      this.earnedStars = this.movesLeft >= s3 ? 3 : this.movesLeft >= s2 ? 2 : this.movesLeft >= s1 ? 1 : 1;
      this.score += this.movesLeft * 25;
      this.screen = 'VICTORY';
      this.sound.playVictory();
      this.spawnBurst(new THREE.Vector3(-2, 0.8, 1.2), 0xfacc15, 0xffffff, 28);
      this.spawnBurst(new THREE.Vector3(2, 0.8, 1.2), 0x38bdf8, 0xf43f5e, 28);
      this.callbacks.onVictory(this.levelConfig.level, this.score, this.earnedStars, this.movesLeft);
      this.emitHud();
    } else if (this.movesLeft <= 0) {
      this.screen = 'GAME_OVER';
      this.sound.playGameOver();
      this.callbacks.onGameOver(this.levelConfig.level, this.score);
      this.emitHud();
    }
  }

  private showToast(text: string): void {
    this.toastText = text;
    this.toastNonce++;
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate({
      screen: this.screen,
      level: this.levelConfig.level,
      movesLeft: this.movesLeft,
      maxMoves: this.levelConfig.moves,
      score: this.score,
      remainingItems: countAllItems(this.compartments),
      totalItems: this.totalItems,
      combo: this.combo,
      canUndo: this.undoStack.length > 0 && this.matchAnims.length === 0,
      powerUpMode: this.powerUpMode,
      boardFullNoMatch: this.boardFullNoMatch,
      earnedStars: this.earnedStars,
      lastMatchLabel: this.lastMatchLabel,
      toastNonce: this.toastNonce,
      toastText: this.toastText,
    });
  }

  private updatePointerNdc(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdcX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    this.pointerNdcY = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  }

  private pickWorldOnPlane(out: THREE.Vector3): boolean {
    _vec2.set(this.pointerNdcX, this.pointerNdcY);
    this.raycaster.setFromCamera(_vec2, this.camera);
    return this.raycaster.ray.intersectPlane(_plane, out) !== null;
  }

  private findClosestFrontItem(worldPt: THREE.Vector3, maxDist = 0.85, useMeshFallback = false): ItemVisual | null {
    let best: ItemVisual | null = null;
    let bestDist = maxDist;
    this.frontVisuals.forEach((vis) => {
      const sp = this.getSlotPos(vis.compIdx, vis.slotIdx);
      const dx = worldPt.x - sp.x;
      const dy = worldPt.y - (sp.y + 0.58);
      // Generous rectangular-friendly hit zone matching bottle silhouettes
      if (Math.abs(dx) < 0.46 && Math.abs(dy) < 0.92) {
        const d = Math.hypot(dx, dy * 0.68);
        if (d < bestDist) {
          bestDist = d;
          best = vis;
        }
      }
    });

    // Fallback direct mesh raycast catches tall/tilted bottle necks & caps outside the grid box
    if (!best && useMeshFallback && this.frontVisuals.size > 0) {
      this.raycastFrontGroups.length = 0;
      this.frontVisuals.forEach((vis) => this.raycastFrontGroups.push(vis.group));
      _vec2.set(this.pointerNdcX, this.pointerNdcY);
      this.raycaster.setFromCamera(_vec2, this.camera);
      const hits = this.raycaster.intersectObjects(this.raycastFrontGroups, true);
      for (const hit of hits) {
        let obj: THREE.Object3D | null = hit.object;
        while (obj && obj !== this.itemGroup) {
          if (
            typeof obj.userData.compIdx === 'number' &&
            typeof obj.userData.slotIdx === 'number' &&
            obj.userData.isBack === false
          ) {
            const found = this.frontVisuals.get(
              this.slotKey(obj.userData.compIdx, obj.userData.slotIdx)
            );
            if (found) return found;
          }
          obj = obj.parent;
        }
      }
    }

    return best;
  }

  private findClosestSlot(worldPt: THREE.Vector3, onlyEmpty: boolean): SlotPos | null {
    let best: SlotPos | null = null;
    let bestDist = 1.05;
    for (const sp of this.slotPositions) {
      if (onlyEmpty && this.compartments[sp.compIdx].front[sp.slotIdx] !== null) continue;
      const dx = worldPt.x - sp.x;
      const dy = worldPt.y - (sp.y + 0.62);
      if (Math.abs(dx) < 0.56 && Math.abs(dy) < 0.98) {
        const d = Math.hypot(dx, dy * 0.82);
        if (d < bestDist) {
          bestDist = d;
          best = sp;
        }
      }
    }
    return best;
  }

  private handlePointerDown(e: PointerEvent): void {
    this.sound.unlock();
    if (this.screen !== 'PLAYING' || this.matchAnims.length > 0) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    // Ignore stray extra touches while a drag is already active
    if (this.pointerDown && this.activePointerId !== null && this.activePointerId !== e.pointerId) return;

    this.updatePointerNdc(e);
    if (!this.pickWorldOnPlane(_vec3)) return;
    const hitItem = this.findClosestFrontItem(_vec3, 0.85, true);

    this.idleTimer = 0;

    // Hammer power-up mode: smash 3 of clicked item type!
    if (this.powerUpMode === 'HAMMER') {
      if (hitItem) {
        this.sound.playHammer();
        this.destroyTripleOfType(hitItem.type, false);
        this.callbacks.onPowerUpConsumed('hammer');
      }
      return;
    }

    if (hitItem) {
      this.pointerDown = true;
      this.activePointerId = e.pointerId;
      this.pointerStartX = e.clientX;
      this.pointerStartY = e.clientY;
      this.isDragging = false;
      this.draggedVisual = hitItem;
      try {
        this.renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if browser disallows capture on synthetic events
      }
    } else if (this.selectedKey) {
      // Tap an empty slot while an item is selected -> move there immediately
      const emptySlot = this.findClosestSlot(_vec3, true);
      const selVis = this.frontVisuals.get(this.selectedKey);
      if (emptySlot && selVis) {
        this.performMove(selVis.compIdx, selVis.slotIdx, emptySlot.compIdx, emptySlot.slotIdx);
      } else {
        this.selectedKey = null;
        this.selectRing.visible = false;
      }
      this.pointerDown = false;
      this.activePointerId = null;
    }
  }

  private handlePointerMove(e: PointerEvent): void {
    if (this.pointerDown && this.activePointerId !== null && e.pointerId !== this.activePointerId) {
      return;
    }
    this.updatePointerNdc(e);
    if (this.screen !== 'PLAYING') return;

    const ok = this.pickWorldOnPlane(_vec3);

    // Hammer hover preview ring
    if (this.powerUpMode === 'HAMMER' && ok) {
      const hov = this.findClosestFrontItem(_vec3, 0.85, false);
      if (hov) {
        const sp = this.getSlotPos(hov.compIdx, hov.slotIdx);
        this.hammerRing.position.set(sp.x, sp.y + 0.03, sp.zFront);
        this.hammerRing.visible = true;
        this.renderer.domElement.style.cursor = 'pointer';
      } else {
        this.hammerRing.visible = false;
        this.renderer.domElement.style.cursor = 'crosshair';
      }
      return;
    } else {
      this.hammerRing.visible = false;
    }

    if (this.pointerDown && this.draggedVisual && ok) {
      const dist = Math.hypot(e.clientX - this.pointerStartX, e.clientY - this.pointerStartY);
      if (!this.isDragging && dist > DRAG_THRESHOLD_PX) {
        this.isDragging = true;
        this.selectedKey = this.slotKey(this.draggedVisual.compIdx, this.draggedVisual.slotIdx);
        this.sound.playPickup();
      }
      if (this.isDragging) {
        this.draggedVisual.targetPos.set(_vec3.x, _vec3.y - 0.5, FRONT_Z + 0.55);
        this.draggedVisual.targetScale = 1.12;
        this.renderer.domElement.style.cursor = 'grabbing';

        const slot = this.findClosestSlot(_vec3, true);
        if (slot) {
          this.hoveredSlotKey = this.slotKey(slot.compIdx, slot.slotIdx);
          this.targetRing.position.set(slot.x, slot.y + 0.03, slot.zFront);
          this.targetRing.visible = true;
        } else {
          this.hoveredSlotKey = null;
          this.targetRing.visible = false;
        }
        return;
      }
    }

    // Hover cursor feedback
    if (ok && !this.isDragging) {
      const hovItem = this.findClosestFrontItem(_vec3, 0.85, false);
      if (hovItem) {
        this.hoveredItemKey = this.slotKey(hovItem.compIdx, hovItem.slotIdx);
        this.renderer.domElement.style.cursor = 'grab';
      } else {
        this.hoveredItemKey = null;
        if (this.selectedKey && this.findClosestSlot(_vec3, true)) {
          this.renderer.domElement.style.cursor = 'pointer';
        } else {
          this.renderer.domElement.style.cursor = 'default';
        }
      }
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    if (!this.pointerDown) return;
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;

    this.updatePointerNdc(e);
    if (this.activePointerId !== null) {
      try {
        if (this.renderer.domElement.hasPointerCapture(this.activePointerId)) {
          this.renderer.domElement.releasePointerCapture(this.activePointerId);
        }
      } catch {
        // Ignore stale capture errors
      }
    }
    this.pointerDown = false;
    this.activePointerId = null;
    this.targetRing.visible = false;
    this.renderer.domElement.style.cursor = 'default';

    if (!this.draggedVisual) return;
    const vis = this.draggedVisual;
    const key = this.slotKey(vis.compIdx, vis.slotIdx);
    this.draggedVisual = null;

    if (this.isDragging) {
      this.isDragging = false;
      const ok = this.pickWorldOnPlane(_vec3);
      const dropSlot = ok ? this.findClosestSlot(_vec3, true) : null;
      if (dropSlot) {
        this.performMove(vis.compIdx, vis.slotIdx, dropSlot.compIdx, dropSlot.slotIdx);
      } else {
        // Spring cleanly back home
        const home = this.getSlotPos(vis.compIdx, vis.slotIdx);
        vis.targetPos.set(home.x, home.y, home.zFront);
        vis.targetScale = 1;
        this.selectedKey = null;
        this.selectRing.visible = false;
        this.sound.playCancel();
      }
    } else {
      // Quick click / tap toggle selection
      if (this.selectedKey === key) {
        this.selectedKey = null;
        this.selectRing.visible = false;
        this.sound.playCancel();
      } else {
        this.selectedKey = key;
        const sp = this.getSlotPos(vis.compIdx, vis.slotIdx);
        this.selectRing.position.set(sp.x, sp.y + 0.03, sp.zFront);
        this.selectRing.visible = true;
        this.sound.playPickup();
      }
    }
  }

  private handlePointerCancel(e: PointerEvent): void {
    if (!this.pointerDown) return;
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
    this.resetInteractionState(true);
  }

  private handleWindowBlur(): void {
    if (this.pointerDown || this.isDragging || this.draggedVisual) {
      this.resetInteractionState(true);
    }
  }

  private fitCameraToBoard(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();

    // Reserve clean vertical margin for top HUD (~15%) and bottom power-up dock (~16%)
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const usableVertFrac = aspect < 0.75 ? 0.6 : 0.69;
    const usableHorizFrac = aspect < 0.75 ? 0.9 : 0.86;

    const distH = (this.boardHeight / usableVertFrac) / (2 * Math.tan(fovRad / 2));
    const distW = (this.boardWidth / usableHorizFrac) / (2 * Math.tan(fovRad / 2) * aspect);
    const dist = Math.max(distH, distW, 10.5) + 0.9;

    // Slight downward shift on camera target nudges shelves comfortably into center
    this.baseCamPos.set(0, -0.1, dist);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(0, -0.1, 0);

    // Resize star backdrop plane so edges never appear
    const bgDist = dist - this.backdropMesh.position.z;
    const bgH = 2 * Math.tan(fovRad / 2) * bgDist * 1.3;
    const bgW = bgH * aspect * 1.15;
    this.backdropMesh.scale.set(bgW / 40, bgH / 40, 1);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h);
    this.fitCameraToBoard();
  }

  private stepSimulation(dt: number): void {
    this.clockTime += dt;

    // Gentle idle hint after 9s of inactivity in gameplay
    if (this.screen === 'PLAYING' && this.matchAnims.length === 0) {
      this.idleTimer += dt;
      if (this.idleTimer > 9 && !this.hintActive) {
        this.triggerHint();
      }
    }

    // Damped camera parallax + subtle title breathing + impact shake
    let targetCamX = this.baseCamPos.x;
    let targetCamY = this.baseCamPos.y;
    let targetCamZ = this.baseCamPos.z;
    if (this.screen === 'TITLE') {
      targetCamX += Math.sin(this.clockTime * 0.45) * 0.95;
      targetCamY += Math.cos(this.clockTime * 0.35) * 0.38;
      targetCamZ += 0.45;
    } else {
      targetCamX += this.pointerNdcX * 0.28;
      targetCamY += this.pointerNdcY * 0.18;
    }

    if (this.shakeStrength > 0.002) {
      targetCamX += (Math.random() - 0.5) * this.shakeStrength * 2;
      targetCamY += (Math.random() - 0.5) * this.shakeStrength * 2;
      this.shakeStrength = THREE.MathUtils.damp(this.shakeStrength, 0, 12, dt);
    } else {
      this.shakeStrength = 0;
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 6, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 6, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 6, dt);
    this.camera.lookAt(0, -0.06, 0);

    // Smooth item kinematics
    this.frontVisuals.forEach((vis, key) => {
      const isSelected = this.selectedKey === key && !this.isDragging;
      const isHovered = this.hoveredItemKey === key && !this.isDragging && this.screen === 'PLAYING';
      const liftY = isSelected ? 0.14 + Math.sin(this.clockTime * 6) * 0.03 : vis.isHinted ? Math.abs(Math.sin(this.clockTime * 4.5)) * 0.1 : 0;

      vis.group.position.x = THREE.MathUtils.damp(vis.group.position.x, vis.targetPos.x, 18, dt);
      vis.group.position.y = THREE.MathUtils.damp(vis.group.position.y, vis.targetPos.y + liftY, 18, dt);
      vis.group.position.z = THREE.MathUtils.damp(vis.group.position.z, vis.targetPos.z + (isSelected ? 0.22 : 0), 18, dt);

      let targetS = vis.targetScale;
      if (isSelected) targetS = 1.07;
      else if (isHovered && this.powerUpMode === 'NONE') targetS = 1.045;
      else if (vis.isHinted) targetS = 1.05 + Math.sin(this.clockTime * 6) * 0.04;

      if (vis.popPhase > 0) {
        vis.popPhase = Math.max(0, vis.popPhase - dt * 3.8);
        targetS *= 1 + Math.sin(vis.popPhase * Math.PI) * 0.14;
      }

      const curS = THREE.MathUtils.damp(vis.group.scale.x, targetS, 16, dt);
      vis.group.scale.setScalar(curS);
      vis.group.rotation.z = THREE.MathUtils.damp(
        vis.group.rotation.z,
        this.isDragging && this.draggedVisual === vis ? Math.sin(this.clockTime * 12) * 0.06 : 0,
        14,
        dt
      );
    });

    this.backVisuals.forEach((vis) => {
      vis.group.position.x = THREE.MathUtils.damp(vis.group.position.x, vis.targetPos.x, 12, dt);
      vis.group.position.y = THREE.MathUtils.damp(vis.group.position.y, vis.targetPos.y, 12, dt);
      vis.group.position.z = THREE.MathUtils.damp(vis.group.position.z, vis.targetPos.z, 12, dt);
      const s = THREE.MathUtils.damp(vis.group.scale.x, vis.targetScale, 12, dt);
      vis.group.scale.setScalar(s);
    });

    // Pulse selection rings gently
    if (this.selectRing.visible) {
      this.selectRing.scale.setScalar(1 + Math.sin(this.clockTime * 7) * 0.08);
    }
    if (this.targetRing.visible) {
      this.targetRing.scale.setScalar(1 + Math.sin(this.clockTime * 9) * 0.09);
    }
    if (this.hammerRing.visible) {
      this.hammerRing.scale.setScalar(1.08 + Math.sin(this.clockTime * 10) * 0.12);
    }

    // Advance triple-match shatter animations
    for (let i = this.matchAnims.length - 1; i >= 0; i--) {
      const anim = this.matchAnims[i];
      anim.elapsed += dt;
      const t = Math.min(1, anim.elapsed / anim.duration);
      const ease = t * t * (3 - 2 * t);
      const swell = t < 0.7 ? 1 + ease * 0.24 : 1.24 - ((t - 0.7) / 0.3) * 0.6;

      anim.groups.forEach((grp) => {
        grp.position.lerp(anim.center, ease * 0.36);
        grp.position.z = THREE.MathUtils.lerp(grp.position.z, FRONT_Z + 0.52, ease * 0.3);
        grp.scale.setScalar(Math.max(0.1, swell));
        grp.rotation.y += dt * 4.5;
      });

      if (t >= 1) {
        const meta = KITCHEN_ITEMS[anim.type];
        anim.groups.forEach((grp) => {
          this.fxGroup.remove(grp);
        });
        this.spawnBurst(anim.center, meta.color, meta.accentColor, 26);
        this.shakeStrength = Math.max(this.shakeStrength, 0.12);
        this.matchAnims.splice(i, 1);

        // Reveal hidden back row after the triple explodes!
        this.promoteBackLayerIfEmpty(anim.compIdx);
        this.updateBoardFullFlag();
        this.checkEndState();
        this.emitHud();
      }
    }

    // Update pooled 3D shatter particles
    let anyDirty = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyDirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      const norm = 1 - p.life / p.maxLife;
      p.vel.y -= 11.5 * dt;
      p.pos.addScaledVector(p.vel, dt);
      p.rot.x += p.rotVel.x * dt;
      p.rot.y += p.rotVel.y * dt;
      p.rot.z += p.rotVel.z * dt;
      _euler.copy(p.rot);
      _quat.setFromEuler(_euler);
      const s = p.scale * norm;
      _scale.set(s, s, s);
      _mat4.compose(p.pos, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (anyDirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }

    // Subtle unused ref guard
    _vec3B.set(0, 0, 0);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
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

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastFrameTime) / 1000;
      this.lastFrameTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.stepSimulation(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerCancelBound);
    window.removeEventListener('blur', this.onWindowBlurBound);
    window.removeEventListener('resize', this.onResizeBound);
    this.resizeObserver?.disconnect();

    this.sound.dispose();
    this.models.dispose();
    this.textures.dispose();
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.backdropMesh.geometry.dispose();
    (this.backdropMesh.material as THREE.Material).dispose();
    this.targetRing.geometry.dispose();
    (this.targetRing.material as THREE.Material).dispose();
    (this.selectRing.material as THREE.Material).dispose();
    (this.hammerRing.material as THREE.Material).dispose();
    this.hitPlaneMesh.geometry.dispose();
    (this.hitPlaneMesh.material as THREE.Material).dispose();

    if (this.scene.environment) {
      this.scene.environment.dispose();
    }
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
