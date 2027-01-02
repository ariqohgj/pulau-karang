import * as THREE from 'three';
import {
  ANIMAL_DEFS,
  CAFE_ITEMS,
  COOKING_RECIPES,
  CROPS,
  CROP_ORDER,
  DECORATIONS,
  FEED_COST_PER_ANIMAL,
  HOE_UPGRADE_COST,
  HOE_UPGRADE_IRON,
  HOUSE_UPGRADES,
  ITEMS,
  NPCS,
  NPC_ORDER,
  PICKAXE_UPGRADE_COST,
  PICKAXE_UPGRADE_GOLD,
  STONE_BUNDLE_PRICE,
  STONE_BUNDLE_QTY,
  STONE_BUY_PRICE,
  WATER_UPGRADE_COST,
  WOOD_BUNDLE_PRICE,
  WOOD_BUNDLE_QTY,
  WOOD_BUY_PRICE,
  createEmptyItems,
  createInitialAnimals,
  createInitialForages,
  createInitialSave,
  formatTime,
  getEffectiveSellPrice,
  getFestivalForDay,
  getNextFestival,
  getSeasonDay,
  getSeasonName,
  gridToWorld,
  worldToGrid,
} from './data';
import {
  LANTERN_WISHES,
  NPC_BIRTHDAYS,
  NPC_HEART_EVENTS,
  getMarketTrendForDay,
  type HeartEventDef,
} from './events';
import { createAnimalRig, type AnimalRig } from './animals';
import { CozyAudio } from './audio';
import { createFarmerCharacter, type CharacterRig } from './character';
import { sharedWindUniform } from './instancing';
import { PostProcessPipeline, type GradeMood } from './postprocess';
import { createStylizedEnvMap, createTextures, type TextureBundle } from './textures';
import { TOWN_POIS, buildTownZone, type TownZoneRefs } from './town';
import {
  PLAZA_BOX_COLLIDERS,
  PLAZA_CIRCLE_COLLIDERS,
  PLAZA_POIS,
  buildPlazaZone,
  type PlazaZoneRefs,
} from './plaza';
import {
  BEACH_BOX_COLLIDERS,
  BEACH_CIRCLE_COLLIDERS,
  BEACH_POIS,
  buildBeachZone,
  type BeachZoneRefs,
} from './beach';
import { FRIEND_LINES, getNpcScheduleTarget } from './npcBehavior';
import { getShopOpenStatus, type ShopBuildingId } from './schedules';
import {
  BLUE_FEATHER_COST,
  BOUQUET_COST,
  DATING_MIN_HEARTS,
  MARRIAGE_MIN_HEARTS,
  MAX_NPC_HEARTS,
  ROMANCE_DIALOGS,
} from './romance';
import {
  ISLAND_BOX_COLLIDERS,
  ISLAND_CIRCLE_COLLIDERS,
  PLAYER_RADIUS,
  TOWN_BOX_COLLIDERS,
  TOWN_CIRCLE_COLLIDERS,
  getDecorationColliders,
  getHouseUpgradeColliders,
  resolveAllColliders,
  type CircleCollider,
} from './collision';
import {
  HOME_POIS,
  SHOP_INTERIOR_COLLIDERS,
  SHOP_INTERIOR_POIS,
  buildHomeInterior,
  buildShopInterior,
  getHomeInteriorColliders,
  type HomeInteriorRefs,
  type ShopInteriorRefs,
} from './interiors';
import type {
  AnimalKind,
  ContextPrompt,
  CropId,
  DailySummary,
  DecorationId,
  FestivalKind,
  FishingPhase,
  HudSnapshot,
  ItemId,
  MineNodeState,
  MinigameResult,
  NpcId,
  PlotState,
  ReefNodeState,
  SaveData,
  ShippedEntry,
  ToolId,
  ZoneId,
} from './types';
import {
  POIS,
  buildCropMesh,
  buildForageMesh,
  buildIslandWorld,
  buildObstacleMesh,
  syncDecorationGroup,
  type WorldRefs,
} from './worldBuilder';
import {
  MINE_POIS,
  REEF_POIS,
  buildMineNodeMesh,
  buildMineNodesForFloor,
  buildMineZone,
  buildReefNodeMesh,
  buildReefNodes,
  buildReefZone,
  type MineZoneRefs,
  type ReefZoneRefs,
} from './zones';

const SAVE_KEY = 'pulau_karang_save_v1';

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onPopup: (text: string, screenX: number, screenY: number, color?: string) => void;
  onToast: (message: string, kind?: 'info' | 'success' | 'warn') => void;
  onOpenShop: (initialTab?: 'buy' | 'sell' | 'gifts' | 'upgrade' | 'materials' | 'animals' | 'decor') => void;
  onOpenNpcDialog: (npcId: NpcId, text: string, activityLabel?: string) => void;
  onNpcBubbles: (bubbles: { npcId: string; text: string; sx: number; sy: number }[]) => void;
  onOpenCafe: () => void;
  onOpenFestival: (overrideKind?: FestivalKind, isPractice?: boolean) => void;
  onOpenHeartEvent: (event: HeartEventDef) => void;
  onOpenHomeStation: (station: 'tv' | 'fridge' | 'kitchen' | 'cabinet') => void;
  onOpenWedding: (npcId: NpcId, vows: string) => void;
  onDaySummary: (summary: DailySummary) => void;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private cb: EngineCallbacks;
  private audio = new CozyAudio();

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private postProcess: PostProcessPipeline;
  private textures: TextureBundle;
  private world: WorldRefs;
  private townZone: TownZoneRefs;
  private plazaZone: PlazaZoneRefs;
  private beachZone: BeachZoneRefs;
  private mineZone: MineZoneRefs;
  private reefZone: ReefZoneRefs;
  private homeInterior: HomeInteriorRefs;
  private sariInterior: ShopInteriorRefs;
  private budiInterior: ShopInteriorRefs;
  private cafeInterior: ShopInteriorRefs;
  private mayaInterior: ShopInteriorRefs;
  private player: CharacterRig;
  private animalRigs = new Map<string, AnimalRig>();

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private reticle: THREE.Mesh;
  private rainPoints: THREE.Points;
  private particles: Particle[] = [];
  private particleGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();

  private state: SaveData;
  private zone: ZoneId = 'island';
  private mineNodes: MineNodeState[] = [];
  private reefNodes: ReefNodeState[] = [];
  private activeBubble: { npcId: NpcId; text: string; ttl: number } | null = null;
  private bubbleCooldown = 1.6;
  private bubbleCursor = 0;

  private started = false;
  private paused = false;
  private transitioning = false;
  private zonePortalCooldown = 0;

  // Input
  private keys = new Set<string>();
  private joyVec = { x: 0, y: 0 };
  private moveTarget: THREE.Vector3 | null = null;
  private pendingInteract: (() => void) | null = null;
  private pendingRadius = 0.35;
  private hoveredTarget: { kind: string; gx?: number; gz?: number; forageId?: string } | null = null;

  // Camera
  private cameraYaw = 0;
  private targetCameraYaw = 0;
  private cameraDistance = 16.0;
  private cameraPreset = 0;

  // Fishing
  private fishingPhase: FishingPhase = 'idle';
  private fishingTimer = 0;
  private fishingWindow = 0;
  private bobberMesh: THREE.Mesh;

  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hudSyncTimer = 0;
  private timeAccum = 0;
  private plotMap = new Map<string, PlotState>();

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    this.cb = callbacks;

    this.state = this.loadSave() ?? createInitialSave();
    this.rebuildPlotMap();

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x9ee3ff, 0.0042);
    this.scene.environment = createStylizedEnvMap(this.renderer);
    this.scene.environmentIntensity = 0.46;

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 160);
    this.camera.position.set(0, 12.5, 17.5);
    this.postProcess = new PostProcessPipeline(this.renderer, this.scene, this.camera);

    this.hemiLight = new THREE.HemisphereLight(0xc2f0ff, 0x6fa154, 0.56);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1cc, 1.3);
    this.sunLight.position.set(14, 22, 12);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 70;
    const d = 22;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    this.textures = createTextures();
    this.world = buildIslandWorld(this.scene, this.textures, this.state.plots);
    this.townZone = buildTownZone(this.textures);
    this.scene.add(this.townZone.group);
    this.plazaZone = buildPlazaZone(this.textures);
    this.scene.add(this.plazaZone.group);
    this.beachZone = buildBeachZone(this.textures);
    this.scene.add(this.beachZone.group);
    this.mineZone = buildMineZone(this.textures);
    this.scene.add(this.mineZone.group);
    this.reefZone = buildReefZone(this.textures);
    this.scene.add(this.reefZone.group);

    this.homeInterior = buildHomeInterior(this.textures);
    this.scene.add(this.homeInterior.group);
    this.sariInterior = buildShopInterior('sari_interior', this.textures);
    this.scene.add(this.sariInterior.group);
    this.budiInterior = buildShopInterior('budi_interior', this.textures);
    this.scene.add(this.budiInterior.group);
    this.cafeInterior = buildShopInterior('cafe_interior', this.textures);
    this.scene.add(this.cafeInterior.group);
    this.mayaInterior = buildShopInterior('maya_interior', this.textures);
    this.scene.add(this.mayaInterior.group);

    this.player = createFarmerCharacter(this.textures.shadowBlob);
    this.player.root.position.set(0, 0, -2.5);
    this.player.setTool(this.state.selectedTool);
    this.scene.add(this.player.root);

    this.reticle = new THREE.Mesh(
      new THREE.RingGeometry(0.56, 0.68, 4),
      new THREE.MeshBasicMaterial({ color: 0xffe566, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    this.reticle.rotation.x = -Math.PI / 2;
    this.reticle.rotation.z = Math.PI / 4;
    this.reticle.position.y = 0.14;
    this.reticle.visible = false;
    this.scene.add(this.reticle);

    const rainCount = 260;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 36;
      rainPos[i * 3 + 1] = Math.random() * 18;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 36;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    this.rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0xc2ebff, size: 0.18, transparent: true, opacity: 0.72 })
    );
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);

    this.bobberMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xff5a5f, roughness: 0.3 })
    );
    this.bobberMesh.visible = false;
    this.world.islandGroup.add(this.bobberMesh);

    this.mineNodes = buildMineNodesForFloor(this.state.mineFloor);
    this.reefNodes = buildReefNodes();

    this.syncAllPlotMeshes();
    this.syncForageMeshes();
    this.syncAnimalMeshes();
    this.syncMineNodes();
    this.syncReefNodes();
    this.syncHouseAndDecorations();
    this.syncFestivalVisuals();
    this.updateAtmosphere();

    this.bindEvents();
    this.handleResize();

    this.lastTime = performance.now();
    this.emitHud();
    this.loop(this.lastTime);
  }

  hasSave(): boolean {
    try {
      return Boolean(localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  }

  startGame(reset = false): void {
    this.audio.unlock();
    this.audio.playClick();
    if (reset) {
      this.state = createInitialSave();
      this.zone = 'island';
      this.mineNodes = buildMineNodesForFloor(1);
      this.reefNodes = buildReefNodes();
      this.rebuildPlotMap();
      this.syncAllPlotMeshes();
      this.syncForageMeshes();
      this.syncAnimalMeshes();
      this.syncMineNodes();
      this.syncReefNodes();
      this.syncHouseAndDecorations();
      this.syncFestivalVisuals();
      this.applyZoneVisibility();
      this.player.root.position.set(0, 0, -2.5);
      this.player.root.rotation.y = 0;
      this.player.setTool(this.state.selectedTool);
      this.persistSave();
    }
    this.started = true;
    this.paused = false;
    this.targetCameraYaw = 0;
    this.cameraPreset = 0;
    this.emitHud();
  }

  setPaused(flag: boolean): void {
    this.paused = flag;
    if (flag) {
      this.keys.clear();
      this.joyVec.x = 0;
      this.joyVec.y = 0;
      this.moveTarget = null;
    }
  }

  setJoystick(x: number, y: number): void {
    this.joyVec.x = x;
    this.joyVec.y = y;
    if (Math.abs(x) > 0.08 || Math.abs(y) > 0.08) {
      this.moveTarget = null;
      this.pendingInteract = null;
    }
  }

  selectTool(tool: ToolId): void {
    this.audio.unlock();
    if (this.fishingPhase !== 'idle' && tool !== 'rod') {
      this.cancelFishing();
    }
    this.state.selectedTool = tool;
    this.player.setTool(tool);
    this.audio.playClick();
    this.emitHud();
  }

  selectSeed(seed: CropId): void {
    this.audio.unlock();
    this.state.selectedSeed = seed;
    this.state.selectedTool = 'seed';
    this.player.setTool('seed');
    this.audio.playClick();
    this.emitHud();
  }

  cycleSeed(): void {
    const idx = CROP_ORDER.indexOf(this.state.selectedSeed);
    this.selectSeed(CROP_ORDER[(idx + 1) % CROP_ORDER.length]);
  }

  cycleCameraAngle(): void {
    this.audio.unlock();
    this.audio.playClick();
    this.cameraPreset = (this.cameraPreset + 1) % 3;
    this.targetCameraYaw = [0, 0.58, -0.58][this.cameraPreset];
  }

  toggleAudio(): boolean {
    const enabled = this.audio.toggle();
    this.emitHud();
    return enabled;
  }

  private zoneToShopId(z: ZoneId): ShopBuildingId | null {
    if (z === 'sari_interior') return 'sari';
    if (z === 'budi_interior') return 'budi';
    if (z === 'cafe_interior') return 'cafe';
    if (z === 'maya_interior') return 'maya';
    return null;
  }

  // ---- Zone Switching (Farm <-> Kota Karang <-> Mine Cave <-> Coral Reef) ----
  enterZone(target: ZoneId): void {
    if (this.transitioning || this.zone === target) return;
    const shopId = this.zoneToShopId(target);
    if (shopId) {
      const fest = getFestivalForDay(this.state.day);
      const status = getShopOpenStatus(shopId, this.state.day, this.state.timeMinutes, fest?.name ?? null);
      if (!status.open) {
        this.audio.playError();
        this.cb.onToast(status.reason, 'warn');
        return;
      }
    }
    const origin = this.zone;
    this.transitioning = true;
    this.paused = true;
    this.cancelFishing();
    this.moveTarget = null;
    this.pendingInteract = null;
    this.audio.playSplash();

    const veil = document.getElementById('fade-veil');
    if (veil) veil.classList.add('active');

    window.setTimeout(() => {
      this.zone = target;
      this.applyZoneVisibility();
      if (target === 'town') {
        if (origin === 'mine') {
          this.player.root.position.set(0, 0, -5.6);
          this.player.root.rotation.y = 0;
        } else if (origin === 'reef') {
          this.player.root.position.set(-7.0, 0, 7.6);
          this.player.root.rotation.y = Math.PI;
        } else if (origin === 'sari_interior') {
          this.player.root.position.set(-6.8, 0, -2.55);
          this.player.root.rotation.y = 0;
        } else if (origin === 'budi_interior') {
          this.player.root.position.set(7.2, 0, -2.55);
          this.player.root.rotation.y = 0;
        } else if (origin === 'cafe_interior') {
          this.player.root.position.set(4.5, 0, 3.0);
          this.player.root.rotation.y = -Math.PI * 0.8;
        } else if (origin === 'maya_interior') {
          this.player.root.position.set(-7.1, 0, 7.4);
          this.player.root.rotation.y = 0;
        } else if (origin === 'plaza') {
          this.player.root.position.set(11.6, 0, 1.0);
          this.player.root.rotation.y = -Math.PI / 2;
        } else if (origin === 'beach') {
          this.player.root.position.set(0, 0, 7.1);
          this.player.root.rotation.y = Math.PI;
        } else {
          this.player.root.position.set(-10.2, 0, 1.0);
          this.player.root.rotation.y = Math.PI / 2;
          this.cb.onToast('Selamat datang di Kota Karang! Timur ke Lapangan Kota, Selatan ke Tepi Pantai.', 'info');
        }
      } else if (target === 'plaza') {
        const fest = getFestivalForDay(this.state.day);
        this.player.root.position.set(-9.4, 0, 0.8);
        this.player.root.rotation.y = Math.PI / 2;
        this.cb.onToast(
          fest && fest.kind !== 'swim' && fest.kind !== 'fishing'
            ? `🎉 ${fest.name}! Semua warga sudah berkumpul di Lapangan Kota. Dekati Panggung!`
            : 'Lapangan Kota Karang — Tempat kumpul festival besar! Dekati Panggung untuk latihan lomba.',
          fest && fest.kind !== 'swim' ? 'success' : 'info'
        );
      } else if (target === 'beach') {
        const fest = getFestivalForDay(this.state.day);
        this.player.root.position.set(0, 0, -5.6);
        this.player.root.rotation.y = 0;
        this.cb.onToast(
          fest?.kind === 'swim'
            ? '🏊 Festival Renang Pantai dimulai! Dekati dermaga/pelampung start untuk ikut lomba!'
            : 'Tepi Pantai Karang — Santai di pasir putih atau coba Latihan Lomba Renang di dermaga!',
          fest?.kind === 'swim' ? 'success' : 'info'
        );
      } else if (target === 'home_interior') {
        this.syncHouseAndDecorations();
        this.player.root.position.set(0, 0, 1.95);
        this.player.root.rotation.y = Math.PI;
        this.cb.onToast(
          this.state.houseLevel === 1
            ? 'Rumah Lv.1 — Kasur & Televisi siap digunakan!'
            : this.state.houseLevel === 2
              ? 'Vila Lv.2 — Kasur, TV, Kulkas & Kamar Mandi siap!'
              : 'Resort Lv.3 — Semua fasilitas rumah terbuka lengkap!',
          'info'
        );
      } else if (target === 'sari_interior') {
        this.player.root.position.set(0, 0, 1.85);
        this.player.root.rotation.y = Math.PI;
        this.cb.onToast('Toko Bibit Sari — Dekati konter untuk beli bibit atau jual hasil panen!', 'info');
      } else if (target === 'budi_interior') {
        this.player.root.position.set(0, 0, 1.85);
        this.player.root.rotation.y = Math.PI;
        this.cb.onToast('Bengkel & Peternakan Budi — Upgrade rumah/alat atau adopsi ternak!', 'info');
      } else if (target === 'cafe_interior') {
        this.player.root.position.set(0, 0, 1.85);
        this.player.root.rotation.y = Math.PI;
        this.cb.onToast('Kafe Kelapa — Pesan hidangan pemulih stamina dari Raka!', 'info');
      } else if (target === 'maya_interior') {
        this.player.root.position.set(0, 0, 1.85);
        this.player.root.rotation.y = Math.PI;
        this.cb.onToast('Balai Selam Maya — Ngobrol riset laut atau beri hadiah!', 'info');
      } else if (target === 'mine') {
        this.mineNodes = buildMineNodesForFloor(this.state.mineFloor);
        this.syncMineNodes();
        this.player.root.position.set(0, 0, 4.2);
        this.player.root.rotation.y = Math.PI;
        this.selectTool('hammer');
        this.cb.onToast(`Masuk Gua Tambang Lantai ${this.state.mineFloor}! Pecahkan batu ore dengan Palu.`, 'info');
      } else if (target === 'reef') {
        this.syncReefNodes();
        this.player.root.position.set(0, 0, 4.3);
        this.player.root.rotation.y = Math.PI;
        this.cb.onToast('Menyelam di Terumbu Karang! Bersihkan sampah & kumpulkan mutiara.', 'info');
      } else {
        if (origin === 'town') {
          this.player.root.position.set(11.4, 0, 1.0);
          this.player.root.rotation.y = -Math.PI / 2;
        } else if (origin === 'home_interior') {
          this.player.root.position.set(0, 0, -5.15);
          this.player.root.rotation.y = 0;
        } else {
          this.player.root.position.set(0, 0, -3.6);
          this.player.root.rotation.y = 0;
        }
      }
      this.zonePortalCooldown = 0.85;
      this.updateAtmosphere();
      this.emitHud();
      if (veil) veil.classList.remove('active');
      this.paused = false;
      this.transitioning = false;
    }, 360);
  }

  private isInteriorZone(z: ZoneId = this.zone): boolean {
    return (
      z === 'home_interior' ||
      z === 'sari_interior' ||
      z === 'budi_interior' ||
      z === 'cafe_interior' ||
      z === 'maya_interior'
    );
  }

  private applyZoneVisibility(): void {
    this.world.islandGroup.visible = this.zone === 'island';
    this.townZone.group.visible = this.zone === 'town';
    this.plazaZone.group.visible = this.zone === 'plaza';
    this.beachZone.group.visible = this.zone === 'beach';
    this.mineZone.group.visible = this.zone === 'mine';
    this.reefZone.group.visible = this.zone === 'reef';
    this.homeInterior.group.visible = this.zone === 'home_interior';
    this.sariInterior.group.visible = this.zone === 'sari_interior';
    this.budiInterior.group.visible = this.zone === 'budi_interior';
    this.cafeInterior.group.visible = this.zone === 'cafe_interior';
    this.mayaInterior.group.visible = this.zone === 'maya_interior';
    if (this.zone !== 'island') {
      this.reticle.visible = false;
    }
  }

  getTomorrowWeather(): 'sunny' | 'rainy' {
    return this.state.tomorrowWeather;
  }

  useBath(): void {
    if (this.state.houseLevel < 2) {
      this.cb.onToast('Upgrade rumah ke Lv.2 (Vila Kayu Tropis) untuk membuka Kamar Mandi!', 'warn');
      return;
    }
    if (this.state.bathedDay === this.state.day) {
      this.cb.onToast('Kamu sudah mandi santai hari ini! Kembali lagi besok.', 'info');
      return;
    }
    this.state.bathedDay = this.state.day;
    this.state.stamina = Math.min(this.state.maxStamina, this.state.stamina + 45);
    this.audio.playWater();
    this.spawnBurst(HOME_POIS.bath.x, 1.0, HOME_POIS.bath.z, 0x8ef2ff, 16, 3.6);
    this.cb.onToast('Segar banget! Mandi hangat memulihkan +45 Stamina.', 'success');
    this.persistSave();
    this.emitHud();
  }

  storeInStorage(kind: 'fridge' | 'cabinet', itemId: ItemId, qty = 1): void {
    const reqLv = kind === 'fridge' ? 2 : 3;
    if (this.state.houseLevel < reqLv) return;
    const have = this.state.items[itemId] ?? 0;
    if (have <= 0) return;
    const move = Math.min(have, qty);
    this.state.items[itemId] -= move;
    const target = kind === 'fridge' ? this.state.fridgeItems : this.state.cabinetItems;
    target[itemId] = (target[itemId] ?? 0) + move;
    this.audio.playClick();
    this.persistSave();
    this.cb.onToast(
      `${move}× ${ITEMS[itemId].name} disimpan ke ${kind === 'fridge' ? 'Kulkas' : 'Lemari Berharga'}.`,
      'success'
    );
    this.emitHud();
  }

  takeFromStorage(kind: 'fridge' | 'cabinet', itemId: ItemId, qty = 1): void {
    const reqLv = kind === 'fridge' ? 2 : 3;
    if (this.state.houseLevel < reqLv) return;
    const source = kind === 'fridge' ? this.state.fridgeItems : this.state.cabinetItems;
    const have = source[itemId] ?? 0;
    if (have <= 0) return;
    const move = Math.min(have, qty);
    source[itemId] -= move;
    this.state.items[itemId] = (this.state.items[itemId] ?? 0) + move;
    this.audio.playClick();
    this.persistSave();
    this.cb.onToast(
      `${move}× ${ITEMS[itemId].name} diambil dari ${kind === 'fridge' ? 'Kulkas' : 'Lemari Berharga'}.`,
      'info'
    );
    this.emitHud();
  }

  cookRecipe(recipeId: string): boolean {
    if (this.state.houseLevel < 3) return false;
    const recipe = COOKING_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return false;
    const entries = Object.entries(recipe.ingredients) as [ItemId, number][];
    for (const [id, need] of entries) {
      const total = (this.state.items[id] ?? 0) + (this.state.fridgeItems[id] ?? 0);
      if (total < need) {
        this.audio.playError();
        this.cb.onToast(`Bahan kurang: butuh ${need}× ${ITEMS[id].name} (Tas/Kulkas).`, 'warn');
        return false;
      }
    }
    // Consume from Bag first, then Fridge
    for (const [id, need] of entries) {
      let rem = need;
      const takeBag = Math.min(this.state.items[id] ?? 0, rem);
      this.state.items[id] -= takeBag;
      rem -= takeBag;
      if (rem > 0) {
        this.state.fridgeItems[id] -= rem;
      }
    }
    this.state.stamina = Math.min(this.state.maxStamina, this.state.stamina + recipe.stamina);
    this.audio.playHarvest();
    this.spawnBurst(HOME_POIS.kitchen.x, 1.3, HOME_POIS.kitchen.z, 0xffe46b, 14, 3.8);
    this.cb.onToast(`${recipe.name} selesai dimasak! Stamina +${recipe.stamina}.`, 'success');
    this.persistSave();
    this.emitHud();
    return true;
  }

  buyCafeItem(cafeItemId: string): boolean {
    const item = CAFE_ITEMS.find((x) => x.id === cafeItemId);
    if (!item) return false;
    if (this.state.gold < item.price) {
      this.audio.playError();
      this.cb.onToast(`Emas belum cukup untuk ${item.name} (${item.price}g).`, 'warn');
      return false;
    }
    this.state.gold -= item.price;
    this.state.stamina = Math.min(this.state.maxStamina, this.state.stamina + item.stamina);
    this.audio.playHarvest();
    this.persistSave();
    this.cb.onToast(`Segar! Menikmati ${item.name} (+${item.stamina} Stamina).`, 'success');
    this.emitHud();
    return true;
  }

  private descendMineFloor(): void {
    if (this.transitioning) return;
    if (this.state.mineFloor >= 5) {
      this.cb.onToast('Ini lantai terdalam (Lt. 5) — penuh Emas & Kristal Laut!', 'info');
      return;
    }
    this.state.mineFloor += 1;
    this.state.mineMaxFloor = Math.max(this.state.mineMaxFloor, this.state.mineFloor);
    this.mineNodes = buildMineNodesForFloor(this.state.mineFloor);
    this.syncMineNodes();
    this.player.root.position.set(0, 0, 4.2);
    this.player.root.rotation.y = Math.PI;
    this.zonePortalCooldown = 0.85;
    this.audio.playRock();
    this.cb.onToast(`Turun ke Gua Tambang Lantai ${this.state.mineFloor}!`, 'success');
    this.persistSave();
    this.emitHud();
  }

  // ---- Shop / Upgrades / Livestock / Decorations ----
  buySeed(cropId: CropId, qty = 1): boolean {
    const cost = CROPS[cropId].seedPrice * qty;
    if (this.state.gold < cost) {
      this.audio.playError();
      this.cb.onToast('Emas belum cukup untuk bibit ini.', 'warn');
      return false;
    }
    this.state.gold -= cost;
    this.state.seeds[cropId] += qty;
    this.state.selectedSeed = cropId;
    this.audio.playCoin();
    this.persistSave();
    this.cb.onToast(`Membeli ${qty}× bibit ${CROPS[cropId].name}!`, 'success');
    this.emitHud();
    return true;
  }

  buyMaterial(item: 'wood' | 'stone', isBundle: boolean): boolean {
    const qty = isBundle ? (item === 'wood' ? WOOD_BUNDLE_QTY : STONE_BUNDLE_QTY) : 1;
    const cost = isBundle
      ? item === 'wood'
        ? WOOD_BUNDLE_PRICE
        : STONE_BUNDLE_PRICE
      : item === 'wood'
        ? WOOD_BUY_PRICE
        : STONE_BUY_PRICE;
    if (this.state.gold < cost) {
      this.audio.playError();
      this.cb.onToast(`Emas belum cukup — butuh ${cost}g.`, 'warn');
      return false;
    }
    this.state.gold -= cost;
    this.state.items[item] += qty;
    this.audio.playCoin();
    this.persistSave();
    this.cb.onToast(`Membeli ${qty}× ${ITEMS[item].name} (-${cost}g)!`, 'success');
    this.emitHud();
    return true;
  }

  sellItemDirect(itemId: ItemId, qty = 1): boolean {
    const have = this.state.items[itemId] ?? 0;
    if (have <= 0) return false;
    const sellQty = Math.min(have, qty);
    const unitPrice = getEffectiveSellPrice(itemId, this.state.day, false);
    const gain = unitPrice * sellQty;
    this.state.items[itemId] -= sellQty;
    this.state.gold += gain;
    this.state.totalEarnedAllTime += gain;
    this.audio.playCoin();
    this.persistSave();
    this.cb.onToast(`Terjual ${sellQty}× ${ITEMS[itemId].name} (+${gain}g, ${unitPrice}g/pcs)`, 'success');
    this.emitHud();
    return true;
  }

  upgradeWateringCan(): boolean {
    if (this.state.waterUpgraded) return false;
    if (this.state.gold < WATER_UPGRADE_COST) {
      this.audio.playError();
      this.cb.onToast(`Butuh ${WATER_UPGRADE_COST}g untuk Penyiram Emas.`, 'warn');
      return false;
    }
    this.state.gold -= WATER_UPGRADE_COST;
    this.state.waterUpgraded = true;
    this.state.waterMax = 40;
    this.state.waterLevel = 40;
    this.audio.playNewDay();
    this.persistSave();
    this.cb.onToast('Penyiram Emas aktif! Kapasitas 40 & siram 3 petak sejajar.', 'success');
    this.emitHud();
    return true;
  }

  upgradeHoe(): boolean {
    if (this.state.hoeUpgraded) return false;
    if (this.state.gold < HOE_UPGRADE_COST || this.state.items.iron_ore < HOE_UPGRADE_IRON) {
      this.audio.playError();
      this.cb.onToast(`Butuh ${HOE_UPGRADE_COST}g & ${HOE_UPGRADE_IRON} Bijih Besi.`, 'warn');
      return false;
    }
    this.state.gold -= HOE_UPGRADE_COST;
    this.state.items.iron_ore -= HOE_UPGRADE_IRON;
    this.state.hoeUpgraded = true;
    this.audio.playNewDay();
    this.persistSave();
    this.cb.onToast('Cangkul Besi aktif! Mencangkul 3 petak sejajar sekaligus.', 'success');
    this.emitHud();
    return true;
  }

  upgradePickaxe(): boolean {
    if (this.state.pickaxeUpgraded) return false;
    if (this.state.gold < PICKAXE_UPGRADE_COST || this.state.items.gold_ore < PICKAXE_UPGRADE_GOLD) {
      this.audio.playError();
      this.cb.onToast(`Butuh ${PICKAXE_UPGRADE_COST}g & ${PICKAXE_UPGRADE_GOLD} Bijih Emas.`, 'warn');
      return false;
    }
    this.state.gold -= PICKAXE_UPGRADE_COST;
    this.state.items.gold_ore -= PICKAXE_UPGRADE_GOLD;
    this.state.pickaxeUpgraded = true;
    this.audio.playNewDay();
    this.persistSave();
    this.cb.onToast('Beliung Emas aktif! Hasil tambang 2× & jauh lebih kuat!', 'success');
    this.emitHud();
    return true;
  }

  upgradeHouse(): boolean {
    const nextDef = HOUSE_UPGRADES.find((h) => h.level === this.state.houseLevel + 1);
    if (!nextDef) return false;
    if (
      this.state.gold < nextDef.price ||
      this.state.items.wood < nextDef.woodCost ||
      this.state.items.stone < nextDef.stoneCost ||
      this.state.items.gold_ore < nextDef.goldOreCost
    ) {
      this.audio.playError();
      this.cb.onToast('Emas atau material (Kayu/Batu/Emas) belum cukup.', 'warn');
      return false;
    }
    this.state.gold -= nextDef.price;
    this.state.items.wood -= nextDef.woodCost;
    this.state.items.stone -= nextDef.stoneCost;
    this.state.items.gold_ore -= nextDef.goldOreCost;
    this.state.houseLevel = nextDef.level;
    this.state.maxStamina = nextDef.maxStamina;
    this.state.stamina = nextDef.maxStamina;
    this.syncHouseAndDecorations();
    this.audio.playNewDay();
    this.spawnBurst(0, 3.0, -7.2, 0xffe46b, 22, 5.2);
    this.persistSave();
    this.cb.onToast(`Rumah naik ke ${nextDef.name}! Stamina maks ${nextDef.maxStamina}!`, 'success');
    this.emitHud();
    return true;
  }

  buyAnimal(kind: AnimalKind): boolean {
    if (this.state.animals.length >= 6) {
      this.cb.onToast('Kandang sudah penuh (maksimal 6 hewan)!', 'warn');
      return false;
    }
    const def = ANIMAL_DEFS[kind];
    if (this.state.gold < def.price) {
      this.audio.playError();
      this.cb.onToast(`Emas belum cukup (${def.price}g).`, 'warn');
      return false;
    }
    this.state.gold -= def.price;
    const namesChicken = ['Koko', 'Piko', 'Ceri', 'Bulu'];
    const namesCow = ['Mila', 'Susu', 'Bintang', 'Putih'];
    const countKind = this.state.animals.filter((a) => a.kind === kind).length;
    const name = kind === 'chicken' ? namesChicken[countKind % namesChicken.length] : namesCow[countKind % namesCow.length];
    const ax = -10.5 - (this.state.animals.length % 3) * 1.1;
    const az = 1.6 + Math.floor(this.state.animals.length / 3) * 1.4;
    this.state.animals.push({
      id: `ani-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      kind,
      name,
      x: ax,
      z: az,
      pettedToday: false,
      fedToday: true,
      produceReady: false,
      hearts: 1,
    });
    this.syncAnimalMeshes();
    this.audio.playHarvest();
    this.persistSave();
    this.cb.onToast(`${name} (${def.name}) kini tinggal di kandang barat!`, 'success');
    this.emitHud();
    return true;
  }

  buyDecoration(id: DecorationId): boolean {
    if (this.state.decorations.includes(id)) return false;
    const def = DECORATIONS.find((d) => d.id === id);
    if (!def) return false;
    if (
      this.state.gold < def.price ||
      this.state.items.wood < def.woodCost ||
      this.state.items.stone < def.stoneCost
    ) {
      this.audio.playError();
      this.cb.onToast('Emas atau bahan (Kayu/Batu) belum cukup.', 'warn');
      return false;
    }
    this.state.gold -= def.price;
    this.state.items.wood -= def.woodCost;
    this.state.items.stone -= def.stoneCost;
    this.state.decorations.push(id);
    this.syncHouseAndDecorations();
    this.audio.playNewDay();
    this.spawnBurst(def.x, 1.0, def.z, 0xffe46b, 16, 4.0);
    this.persistSave();
    this.cb.onToast(`${def.name} terpasang di Pulau Karang!`, 'success');
    this.emitHud();
    return true;
  }

  giftNpc(npcId: NpcId, itemId: ItemId): boolean {
    if (this.state.npcGiftedDay[npcId] === this.state.day) {
      this.cb.onToast(`Sudah memberi hadiah ke ${NPCS[npcId].name} hari ini.`, 'info');
      return false;
    }
    if ((this.state.items[itemId] ?? 0) <= 0) return false;
    this.state.items[itemId] -= 1;
    this.state.npcGiftedDay[npcId] = this.state.day;
    const npc = NPCS[npcId];
    const isFav = npc.favorites.includes(itemId);
    const isBirthday = NPC_BIRTHDAYS[npcId].seasonDay === getSeasonDay(this.state.day);
    const delta = (isFav ? 1.0 : 0.4) * (isBirthday ? 2 : 1);
    this.state.npcHearts[npcId] = Math.min(MAX_NPC_HEARTS, Math.round((this.state.npcHearts[npcId] + delta) * 10) / 10);
    this.audio.playHarvest();
    this.persistSave();
    const reply = isBirthday
      ? `Wah, kamu ingat ulang tahunku! ${isFav ? npc.giftThanks : npc.giftNeutral}`
      : isFav
        ? npc.giftThanks
        : npc.giftNeutral;
    this.cb.onOpenNpcDialog(npcId, reply, isBirthday ? 'Ulang Tahun!' : undefined);
    this.cb.onToast(
      `${npc.name} senang! Hati +${delta.toFixed(1)}${isBirthday ? ' (Bonus Ultah 2×!)' : ''}`,
      'success'
    );
    this.emitHud();
    return true;
  }

  buyBouquet(): void {
    if (this.state.hasBouquet) {
      this.cb.onToast('Kamu sudah punya Kalung Kerang di tas!', 'info');
      return;
    }
    if (this.state.datingNpcId || this.state.spouseId) {
      this.cb.onToast('Kamu sudah memiliki pasangan spesial!', 'info');
      return;
    }
    if (this.state.gold < BOUQUET_COST) {
      this.audio.playError();
      this.cb.onToast(`Emas tidak cukup — butuh ${BOUQUET_COST}g untuk Kalung Kerang.`, 'warn');
      return;
    }
    this.state.gold -= BOUQUET_COST;
    this.state.hasBouquet = true;
    this.audio.playCoin();
    this.cb.onToast('Kalung Kerang dibeli! Berikan pada warga dengan ≥ 4♥ untuk mengajak pacaran.', 'success');
    this.persistSave();
    this.emitHud();
  }

  buyBlueFeather(): void {
    if (this.state.spouseId) {
      this.cb.onToast('Kamu sudah menikah bahagia!', 'info');
      return;
    }
    if (this.state.hasBlueFeather) {
      this.cb.onToast('Kamu sudah membawa Bulu Biru Karang!', 'info');
      return;
    }
    if (this.state.houseLevel < 3) {
      this.audio.playError();
      this.cb.onToast('Upgrade rumah ke Lv.3 (Resort Karang Agung) dulu sebelum membeli Bulu Biru!', 'warn');
      return;
    }
    if (this.state.gold < BLUE_FEATHER_COST) {
      this.audio.playError();
      this.cb.onToast(`Emas tidak cukup — butuh ${BLUE_FEATHER_COST}g untuk Bulu Biru Karang.`, 'warn');
      return;
    }
    this.state.gold -= BLUE_FEATHER_COST;
    this.state.hasBlueFeather = true;
    this.audio.playCoin();
    this.cb.onToast('Bulu Biru Karang dibeli! Lamar warga dengan ≥ 8♥ untuk menikah!', 'success');
    this.persistSave();
    this.emitHud();
  }

  confessNpc(npcId: NpcId): void {
    if (this.state.spouseId) return;
    if (!this.state.hasBouquet) {
      this.cb.onToast('Beli Kalung Kerang dulu di Toko Bibit Sari (Tab Alat & Rumah)!', 'warn');
      return;
    }
    if (this.state.npcHearts[npcId] < DATING_MIN_HEARTS) {
      this.cb.onToast(`Butuh minimal ${DATING_MIN_HEARTS}♥ untuk mengajak ${NPCS[npcId].name} pacaran.`, 'warn');
      return;
    }
    this.state.hasBouquet = false;
    this.state.datingNpcId = npcId;
    this.state.npcHearts[npcId] = Math.min(MAX_NPC_HEARTS, Math.round((this.state.npcHearts[npcId] + 0.8) * 10) / 10);
    this.audio.playNewDay();
    this.cb.onOpenNpcDialog(npcId, ROMANCE_DIALOGS[npcId].confessionAccept, 'Sekarang Pacaran! ♥');
    this.cb.onToast(`Selamat! Kamu dan ${NPCS[npcId].name} resmi berpacaran!`, 'success');
    this.persistSave();
    this.emitHud();
  }

  proposeNpc(npcId: NpcId): void {
    if (this.state.spouseId) return;
    if (!this.state.hasBlueFeather) {
      this.cb.onToast('Beli Bulu Biru Karang dulu di Toko Bibit Sari!', 'warn');
      return;
    }
    if (this.state.houseLevel < 3) {
      this.cb.onToast('Upgrade rumah ke Lv.3 (Resort Karang Agung) dulu untuk tinggal berdua!', 'warn');
      return;
    }
    if (this.state.npcHearts[npcId] < MARRIAGE_MIN_HEARTS) {
      this.cb.onToast(`Butuh minimal ${MARRIAGE_MIN_HEARTS}♥ untuk melamar ${NPCS[npcId].name}.`, 'warn');
      return;
    }
    this.state.hasBlueFeather = false;
    this.state.datingNpcId = npcId;
    this.state.spouseId = npcId;
    this.state.weddingDay = this.state.day;
    this.state.npcHearts[npcId] = MAX_NPC_HEARTS;
    NPC_ORDER.forEach((id) => {
      if (id !== npcId) {
        this.state.npcHearts[id] = Math.min(MAX_NPC_HEARTS, Math.round((this.state.npcHearts[id] + 0.5) * 10) / 10);
      }
    });
    this.syncHouseAndDecorations();
    this.audio.playNewDay();
    this.persistSave();
    this.emitHud();
    this.cb.onOpenWedding(npcId, ROMANCE_DIALOGS[npcId].vows);
  }

  claimSpouseMorningGift(): void {
    const sp = this.state.spouseId;
    if (!sp) return;
    if (this.state.spouseGiftDay === this.state.day) {
      this.cb.onToast(`${NPCS[sp].name} tersenyum: "Bekal hari ini sudah kamu bawa, semangat ya!"`, 'info');
      return;
    }
    const def = ROMANCE_DIALOGS[sp];
    this.state.spouseGiftDay = this.state.day;
    this.state.stamina = Math.min(this.state.maxStamina, this.state.stamina + 35);
    this.state.items[def.morningGift] = (this.state.items[def.morningGift] ?? 0) + 1;
    this.audio.playNewDay();
    this.cb.onToast(`Bekal Cinta dari ${NPCS[sp].name}: +35 Stamina & +1 ${def.morningGiftLabel}!`, 'success');
    this.persistSave();
    this.emitHud();
  }

  claimFestival(): void {
    const fest = getFestivalForDay(this.state.day);
    if (!fest) return;
    if (this.state.festivalClaimedDays.includes(this.state.day)) {
      this.cb.onToast(`Acara ${fest.name} sudah kamu ikuti hari ini!`, 'info');
      return;
    }
    if ((fest.kind === 'swim' || fest.kind === 'boat') && this.zone !== 'beach') {
      this.enterZone('beach');
      return;
    }
    if (fest.kind !== 'swim' && fest.kind !== 'boat' && fest.kind !== 'fishing' && this.zone !== 'plaza') {
      this.enterZone('plaza');
      return;
    }
    this.cb.onOpenFestival(fest.kind, false);
  }

  playMinigameSfx(kind: 'click' | 'coin' | 'harvest' | 'water' | 'splash' | 'bite' | 'error' | 'fanfare'): void {
    this.audio.unlock();
    if (kind === 'click') this.audio.playClick();
    else if (kind === 'coin') this.audio.playCoin();
    else if (kind === 'harvest') this.audio.playHarvest();
    else if (kind === 'water') this.audio.playWater();
    else if (kind === 'splash') this.audio.playSplash();
    else if (kind === 'bite') this.audio.playBite();
    else if (kind === 'error') this.audio.playError();
    else this.audio.playNewDay();
  }

  finishFestivalMinigame(
    kind: FestivalKind,
    rawScore: number,
    meta?: { submittedItem?: ItemId; wishId?: string; isPractice?: boolean }
  ): MinigameResult {
    const isPractice = Boolean(meta?.isPractice);
    let itemBonus = 0;

    if (kind === 'harvest' && meta?.submittedItem) {
      if (!isPractice && this.state.items[meta.submittedItem] > 0) {
        this.state.items[meta.submittedItem] -= 1;
      }
      if (meta.submittedItem === 'pineapple') itemBonus = 45;
      else if (meta.submittedItem === 'strawberry' || meta.submittedItem === 'lettuce') itemBonus = 28;
      else itemBonus = 15;
    } else if (kind === 'fishing' && meta?.submittedItem) {
      if (!isPractice && this.state.items[meta.submittedItem] > 0) {
        this.state.items[meta.submittedItem] -= 1;
      }
      if (meta.submittedItem === 'fish_gold') itemBonus = 50;
      else if (meta.submittedItem === 'fish_reef') itemBonus = 30;
      else itemBonus = 18;
    }

    const totalScore = Math.max(0, Math.round(rawScore + itemBonus));
    const jitter = (seed: number, span: number) => ((this.state.day * 31 + seed * 17) % (span + 1));

    const rivalsBase: { npcId: NpcId; score: number }[] =
      kind === 'market'
        ? [
            { npcId: 'sari', score: 148 + jitter(1, 17) },
            { npcId: 'raka', score: 120 + jitter(2, 15) },
            { npcId: 'budi', score: 90 + jitter(3, 15) },
          ]
        : kind === 'cooking'
          ? [
              { npcId: 'dewi', score: 185 + jitter(1, 20) },
              { npcId: 'raka', score: 150 + jitter(2, 18) },
              { npcId: 'sari', score: 118 + jitter(3, 15) },
            ]
          : kind === 'harvest'
            ? [
                { npcId: 'sari', score: 175 + jitter(1, 20) },
                { npcId: 'budi', score: 140 + jitter(2, 18) },
                { npcId: 'raka', score: 110 + jitter(3, 15) },
              ]
            : kind === 'swim'
              ? [
                  { npcId: 'maya', score: 118 + jitter(1, 14) },
                  { npcId: 'raka', score: 102 + jitter(2, 12) },
                  { npcId: 'budi', score: 88 + jitter(3, 12) },
                ]
              : kind === 'boat'
                ? [
                    { npcId: 'nando', score: 138 + jitter(1, 18) },
                    { npcId: 'maya', score: 116 + jitter(2, 16) },
                    { npcId: 'budi', score: 96 + jitter(3, 14) },
                  ]
                : kind === 'fishing'
                  ? [
                      { npcId: 'maya', score: 168 + jitter(1, 18) },
                      { npcId: 'budi', score: 130 + jitter(2, 18) },
                      { npcId: 'raka', score: 95 + jitter(3, 17) },
                    ]
                  : [
                      { npcId: 'sari', score: 116 + jitter(1, 12) },
                      { npcId: 'budi', score: 96 + jitter(2, 10) },
                      { npcId: 'raka', score: 78 + jitter(3, 10) },
                    ];

    const board: { name: string; score: number; color: string; isPlayer?: boolean }[] = [
      ...rivalsBase.map((r) => ({
        name: NPCS[r.npcId].name,
        score: r.score,
        color: NPCS[r.npcId].color,
      })),
      { name: 'Kamu', score: totalScore, color: '#2b9cb5', isPlayer: true },
    ].sort((a, b) => b.score - a.score);

    const place = board.findIndex((e) => e.isPlayer) + 1;
    const rank = place === 1 ? 'Juara 1' : place === 2 ? 'Juara 2' : place === 3 ? 'Juara 3' : 'Peserta';

    const prevBest = this.state.minigameBest[kind] ?? 0;
    const isNewBest = totalScore > prevBest;
    if (isNewBest) {
      this.state.minigameBest[kind] = totalScore;
    }

    let rewardText = '';
    if (isPractice) {
      const hostNpc: NpcId =
        kind === 'fishing' || kind === 'swim'
          ? 'maya'
          : kind === 'boat'
            ? 'nando'
            : kind === 'cooking'
              ? 'dewi'
              : kind === 'market'
                ? 'sari'
                : kind === 'harvest'
                  ? 'budi'
                  : 'raka';
      if (this.state.practiceRewardDays[kind] !== this.state.day) {
        this.state.practiceRewardDays[kind] = this.state.day;
        this.state.gold += 15;
        this.state.totalEarnedAllTime += 15;
        this.state.npcHearts[hostNpc] = Math.min(MAX_NPC_HEARTS, Math.round((this.state.npcHearts[hostNpc] + 0.1) * 10) / 10);
        rewardText = `Bonus latihan harian: +15g & +0.1♥ ${NPCS[hostNpc].name}!`;
      } else {
        rewardText = 'Mode latihan — skor terbaik tersimpan! Ikut saat hari festival untuk hadiah penuh.';
      }
      this.audio.playNewDay();
      this.persistSave();
      this.emitHud();
      return { kind, rank, score: totalScore, itemBonus, rivals: board, rewardText, isNewBest, isPractice: true };
    }

    if (!this.state.festivalClaimedDays.includes(this.state.day)) {
      this.state.festivalClaimedDays.push(this.state.day);
    }

    const boostHearts = (delta: number) => {
      NPC_ORDER.forEach((id) => {
        this.state.npcHearts[id] = Math.min(MAX_NPC_HEARTS, Math.round((this.state.npcHearts[id] + delta) * 10) / 10);
      });
    };

    if (kind === 'market') {
      const gold = place === 1 ? 320 : place === 2 ? 220 : place === 3 ? 160 : 120;
      const seeds = place === 1 ? 3 : place === 2 ? 2 : place === 3 ? 1 : 0;
      this.state.gold += gold;
      this.state.totalEarnedAllTime += gold;
      this.state.seeds.strawberry += seeds;
      boostHearts(place === 1 ? 0.6 : 0.3);
      rewardText = `${rank}! +${gold}g${seeds ? ` + ${seeds} Bibit Stroberi` : ''} & semua harga jual +20% hari ini!`;
    } else if (kind === 'cooking') {
      const gold = place === 1 ? 520 : place === 2 ? 340 : place === 3 ? 250 : 160;
      const milkBonus = place === 1 ? 2 : place === 2 ? 1 : 0;
      this.state.gold += gold;
      this.state.totalEarnedAllTime += gold;
      if (milkBonus > 0) this.state.items.milk += milkBonus;
      boostHearts(place === 1 ? 0.8 : place === 2 ? 0.6 : 0.4);
      rewardText = `${rank}! +${gold}g${milkBonus ? ` + ${milkBonus} Susu Segar` : ''} & hati semua warga naik!`;
    } else if (kind === 'harvest') {
      const gold = place === 1 ? 480 : place === 2 ? 310 : place === 3 ? 220 : 150;
      this.state.gold += gold;
      this.state.totalEarnedAllTime += gold;
      if (place === 1) this.state.items.pearl += 1;
      boostHearts(place === 1 ? 0.8 : place === 2 ? 0.6 : 0.4);
      rewardText = `${rank}! +${gold}g${place === 1 ? ' + 1 Mutiara Pulau' : ''} & hati semua warga naik!`;
    } else if (kind === 'swim') {
      const gold = place === 1 ? 500 : place === 2 ? 330 : place === 3 ? 240 : 160;
      const stars = place === 1 ? 2 : place === 2 ? 1 : 0;
      this.state.gold += gold;
      this.state.totalEarnedAllTime += gold;
      if (stars > 0) this.state.items.starfish += stars;
      boostHearts(place === 1 ? 0.8 : place === 2 ? 0.6 : 0.4);
      rewardText = `${rank}! +${gold}g${stars ? ` + ${stars} Bintang Laut` : ''} & hati semua warga naik!`;
    } else if (kind === 'boat') {
      const gold = place === 1 ? 560 : place === 2 ? 360 : place === 3 ? 260 : 170;
      const pearls = place === 1 ? 1 : 0;
      this.state.gold += gold;
      this.state.totalEarnedAllTime += gold;
      if (pearls > 0) this.state.items.pearl += pearls;
      boostHearts(place === 1 ? 0.8 : place === 2 ? 0.6 : 0.4);
      rewardText = `${rank}! +${gold}g${pearls ? ` + ${pearls} Mutiara Pulau` : ''} & hati semua warga naik!`;
    } else if (kind === 'fishing') {
      const gold = place === 1 ? 450 : place === 2 ? 290 : place === 3 ? 210 : 150;
      const ore = place === 1 ? 2 : place === 2 ? 1 : 0;
      this.state.gold += gold;
      this.state.totalEarnedAllTime += gold;
      if (ore > 0) this.state.items.gold_ore += ore;
      boostHearts(place === 1 ? 0.7 : place === 2 ? 0.5 : 0.4);
      rewardText = `${rank}! +${gold}g${ore ? ` + ${ore} Bijih Emas` : ''} & hati semua warga naik!`;
    } else {
      const wish = LANTERN_WISHES.find((w) => w.id === meta?.wishId) ?? LANTERN_WISHES[0];
      const mult = place === 1 ? 1.5 : place === 2 ? 1.25 : place === 3 ? 1.1 : 1.0;
      if (wish.gold) {
        const g = Math.round(wish.gold * mult);
        this.state.gold += g;
        this.state.totalEarnedAllTime += g;
        rewardText = `${wish.outcomeText} (${rank}: +${g}g!)`;
      } else if (wish.heartsAll) {
        const h = Math.round((wish.heartsAll + (place === 1 ? 0.4 : place === 2 ? 0.2 : 0)) * 10) / 10;
        boostHearts(h);
        rewardText = `${wish.outcomeText} (${rank}: +${h.toFixed(1)}♥ semua warga!)`;
      } else {
        const extraPearl = place === 1 ? 1 : 0;
        this.state.items.pearl += (wish.items?.pearl ?? 0) + extraPearl;
        this.state.items.crystal += wish.items?.crystal ?? 0;
        rewardText = `${wish.outcomeText} (${rank}: +${(wish.items?.pearl ?? 0) + extraPearl} Mutiara & +${wish.items?.crystal ?? 0} Kristal!)`;
      }
    }

    this.audio.playNewDay();
    this.persistSave();
    this.emitHud();
    return { kind, rank, score: totalScore, itemBonus, rivals: board, rewardText, isNewBest, isPractice: false };
  }

  submitHarvestContest(cropItemId?: ItemId): string {
    const fest = getFestivalForDay(this.state.day);
    if (!fest || this.state.festivalClaimedDays.includes(this.state.day)) return '';
    this.state.festivalClaimedDays.push(this.state.day);

    let rank = 'Peserta';
    let reward = 150;
    let bonusPearl = false;
    if (cropItemId && this.state.items[cropItemId] > 0) {
      this.state.items[cropItemId] -= 1;
      if (cropItemId === 'pineapple') {
        rank = 'Juara 1';
        reward = 480;
        bonusPearl = true;
      } else if (cropItemId === 'strawberry' || cropItemId === 'lettuce') {
        rank = 'Juara 2';
        reward = 310;
      } else {
        rank = 'Juara 3';
        reward = 220;
      }
    }

    this.state.gold += reward;
    this.state.totalEarnedAllTime += reward;
    if (bonusPearl) this.state.items.pearl += 1;
    NPC_ORDER.forEach((id) => {
      this.state.npcHearts[id] = Math.min(MAX_NPC_HEARTS, Math.round((this.state.npcHearts[id] + (bonusPearl ? 0.8 : 0.4)) * 10) / 10);
    });
    this.audio.playNewDay();
    this.persistSave();
    this.emitHud();
    return `${rank}! +${reward}g${bonusPearl ? ' + 1 Mutiara Pulau' : ''} & hati warga naik!`;
  }

  submitFishingContest(fishItemId?: ItemId): string {
    const fest = getFestivalForDay(this.state.day);
    if (!fest || this.state.festivalClaimedDays.includes(this.state.day)) return '';
    this.state.festivalClaimedDays.push(this.state.day);

    let rank = 'Peserta';
    let reward = 150;
    let bonusOre = 0;
    if (fishItemId && this.state.items[fishItemId] > 0) {
      this.state.items[fishItemId] -= 1;
      if (fishItemId === 'fish_gold') {
        rank = 'Juara 1';
        reward = 450;
        bonusOre = 2;
      } else if (fishItemId === 'fish_reef') {
        rank = 'Juara 2';
        reward = 290;
        bonusOre = 1;
      } else {
        rank = 'Juara 3';
        reward = 210;
      }
    }

    this.state.gold += reward;
    this.state.totalEarnedAllTime += reward;
    if (bonusOre > 0) this.state.items.gold_ore += bonusOre;
    NPC_ORDER.forEach((id) => {
      this.state.npcHearts[id] = Math.min(MAX_NPC_HEARTS, Math.round((this.state.npcHearts[id] + 0.5) * 10) / 10);
    });
    this.audio.playNewDay();
    this.persistSave();
    this.emitHud();
    return `${rank}! +${reward}g${bonusOre ? ` + ${bonusOre} Bijih Emas` : ''} & hati warga naik!`;
  }

  makeLanternWish(wishId: string): string {
    const fest = getFestivalForDay(this.state.day);
    if (!fest || this.state.festivalClaimedDays.includes(this.state.day)) return '';
    const wish = LANTERN_WISHES.find((w) => w.id === wishId);
    if (!wish) return '';

    this.state.festivalClaimedDays.push(this.state.day);
    if (wish.gold) {
      this.state.gold += wish.gold;
      this.state.totalEarnedAllTime += wish.gold;
    }
    if (wish.heartsAll) {
      NPC_ORDER.forEach((id) => {
        this.state.npcHearts[id] = Math.min(MAX_NPC_HEARTS, Math.round((this.state.npcHearts[id] + wish.heartsAll!) * 10) / 10);
      });
    }
    if (wish.items) {
      (Object.entries(wish.items) as [ItemId, number][]).forEach(([id, q]) => {
        this.state.items[id] += q;
      });
    }
    this.audio.playNewDay();
    this.persistSave();
    this.emitHud();
    return wish.outcomeText;
  }

  completeHeartEvent(eventId: string, choiceIndex: number): string {
    const ev = NPC_HEART_EVENTS.find((e) => e.id === eventId);
    if (!ev || this.state.completedEvents.includes(eventId)) return '';
    const ch = ev.choices[choiceIndex];
    if (!ch) return '';

    this.state.completedEvents.push(eventId);
    if (ch.gold) {
      this.state.gold += ch.gold;
      this.state.totalEarnedAllTime += ch.gold;
    }
    if (ch.items) {
      (Object.entries(ch.items) as [ItemId, number][]).forEach(([id, q]) => {
        this.state.items[id] += q;
      });
    }
    if (ch.hearts) {
      (Object.entries(ch.hearts) as [NpcId, number][]).forEach(([id, d]) => {
        this.state.npcHearts[id] = Math.min(MAX_NPC_HEARTS, Math.round((this.state.npcHearts[id] + d) * 10) / 10);
      });
    }
    if (ch.refillStamina) {
      this.state.stamina = this.state.maxStamina;
    }
    this.audio.playNewDay();
    this.persistSave();
    this.emitHud();
    return ch.outcomeText;
  }

  shipAllInventory(): number {
    let count = 0;
    let total = 0;
    (Object.keys(this.state.items) as ItemId[]).forEach((id) => {
      const qty = this.state.items[id];
      if (qty > 0 && ITEMS[id].category !== 'material') {
        this.state.shippedToday[id] += qty;
        this.state.items[id] = 0;
        count += qty;
        total += qty * getEffectiveSellPrice(id, this.state.day, true);
      }
    });
    if (count > 0) {
      this.audio.playCoin();
      this.popupAtWorld(`+${count} (+${total}g!)`, POIS.shippingBin.x, 1.8, POIS.shippingBin.z, '#ffda59');
      this.cb.onToast(`${count} hasil masuk Kotak Kirim (estimasi +${total}g termasuk Bonus Kirim +10%!).`, 'success');
      this.persistSave();
      this.emitHud();
    } else {
      this.cb.onToast('Belum ada hasil panen/ikan/tambang/ternak untuk dikirim.', 'info');
    }
    return count;
  }

  // ---- Primary Contextual Action (100% synced with facing-aware getContextPrompt!) ----
  triggerPrimaryAction(): void {
    this.audio.unlock();
    if (!this.started || this.paused || this.transitioning) return;

    const resolved = this.resolveActionTarget();
    if (resolved) {
      resolved.run();
      return;
    }

    if (this.zone === 'island' && this.state.selectedTool === 'rod' && this.player.root.position.z > 11.5) {
      this.startFishing();
      return;
    }
    if (
      this.zone === 'island' ||
      this.zone === 'town' ||
      this.zone === 'plaza' ||
      this.zone === 'beach' ||
      this.zone === 'mine'
    ) {
      this.player.triggerSwing();
    }
  }

  private getNpcRig(npcId: NpcId) {
    return npcId === 'sari'
      ? this.townZone.sari
      : npcId === 'budi'
        ? this.townZone.budi
        : npcId === 'maya'
          ? this.townZone.maya
          : npcId === 'dewi'
            ? this.townZone.dewi
            : npcId === 'nando'
              ? this.townZone.nando
              : this.townZone.raka;
  }

  private openPlazaStageEvent(): void {
    const fest = getFestivalForDay(this.state.day);
    if (
      fest &&
      fest.kind !== 'swim' &&
      fest.kind !== 'boat' &&
      fest.kind !== 'fishing' &&
      !this.state.festivalClaimedDays.includes(this.state.day)
    ) {
      this.cb.onOpenFestival(fest.kind, false);
    } else {
      const cycle: FestivalKind[] = ['market', 'cooking', 'harvest', 'lantern'];
      const pick = cycle[(this.state.day - 1) % cycle.length];
      this.cb.onOpenFestival(pick, true);
    }
  }

  private openBeachSwimEvent(): void {
    const fest = getFestivalForDay(this.state.day);
    if ((fest?.kind === 'swim' || fest?.kind === 'boat') && !this.state.festivalClaimedDays.includes(this.state.day)) {
      this.cb.onOpenFestival(fest.kind, false);
    } else {
      this.cb.onOpenFestival(this.state.day % 2 === 0 ? 'boat' : 'swim', true);
    }
  }

  private interactWithAnimal(id: string): void {
    const ani = this.state.animals.find((a) => a.id === id);
    if (!ani) return;
    const def = ANIMAL_DEFS[ani.kind];
    if (ani.produceReady) {
      ani.produceReady = false;
      this.state.items[def.produce] += 1;
      this.audio.playHarvest();
      this.spawnBurst(ani.x, 1.0, ani.z, 0xffe46b, 12, 3.4);
      this.popupAtWorld(`+1 ${ITEMS[def.produce].name}`, ani.x, 1.5, ani.z, '#fff3a1');
    } else if (!ani.pettedToday) {
      ani.pettedToday = true;
      ani.hearts = Math.min(5, Math.round((ani.hearts + 0.5) * 10) / 10);
      this.audio.playPlant();
      this.spawnBurst(ani.x, 1.0, ani.z, 0xff8fa3, 8, 2.8);
      this.popupAtWorld(`♥ ${ani.name} senang!`, ani.x, 1.45, ani.z, '#ffadc6');
    } else {
      this.cb.onToast(`${ani.name} sudah dielus hari ini (${ani.hearts} hati).`, 'info');
    }
    this.persistSave();
    this.emitHud();
  }

  private feedAllAnimals(): void {
    const unfed = this.state.animals.filter((a) => !a.fedToday);
    if (unfed.length === 0) {
      this.cb.onToast('Palung pakan sudah penuh untuk hari ini!', 'info');
      return;
    }
    const cost = unfed.length * FEED_COST_PER_ANIMAL;
    let usedWildGrass = false;
    if (this.state.gold >= cost) {
      this.state.gold -= cost;
    } else {
      usedWildGrass = true;
    }
    unfed.forEach((a) => {
      a.fedToday = true;
    });
    this.world.feedHayMesh.visible = true;
    this.audio.playPlant();
    this.spawnBurst(POIS.feedTrough.x, 0.8, POIS.feedTrough.z, 0xf4cf58, 10, 2.8);
    this.cb.onToast(
      usedWildGrass
        ? `Rumput liar dikumpulkan untuk ${unfed.length} hewan (emas tipis).`
        : `${unfed.length} hewan diberi pakan (-${cost}g)! Besok siap panen telur/susu.`,
      'success'
    );
    this.persistSave();
    this.emitHud();
  }

  private hitMineNode(id: string): void {
    const node = this.mineNodes.find((n) => n.id === id && !n.broken);
    if (!node) return;
    const cost = this.state.pickaxeUpgraded ? 2 : 4;
    if (!this.spendStamina(cost)) return;

    this.player.triggerSwing();
    this.audio.playRock();
    node.hp -= this.state.pickaxeUpgraded ? 2 : 1;
    this.spawnBurst(node.x, 0.65, node.z, node.kind === 'gold' ? 0xffd147 : node.kind === 'crystal' ? 0x62f5e6 : 0xb6c0c9, 10, 3.6);

    if (node.hp <= 0) {
      node.broken = true;
      const bonus = this.state.pickaxeUpgraded ? 2 : 1;
      const dropItem: ItemId =
        node.kind === 'crystal' ? 'crystal' : node.kind === 'gold' ? 'gold_ore' : node.kind === 'iron' ? 'iron_ore' : 'stone';
      const qty = dropItem === 'stone' ? (this.state.pickaxeUpgraded ? 3 : 2) : bonus;
      this.state.items[dropItem] += qty;
      if (dropItem !== 'stone') {
        this.state.items.stone += 1;
        this.popupAtWorld(`+${qty} ${ITEMS[dropItem].name} & +1 Batu`, node.x, 1.4, node.z, '#ffe47a');
      } else {
        this.popupAtWorld(`+${qty} ${ITEMS[dropItem].name}`, node.x, 1.4, node.z, '#dce4ec');
      }
      this.syncMineNodes();
      this.persistSave();
    }
    this.emitHud();
  }

  private interactReefNode(id: string): void {
    const node = this.reefNodes.find((n) => n.id === id && !n.cleared);
    if (!node) return;
    if (!this.spendStamina(2)) return;

    node.cleared = true;
    this.player.triggerSwing();

    if (node.kind === 'trash') {
      this.state.reefTrashCleared = Math.min(this.state.reefTrashTotal, this.state.reefTrashCleared + 1);
      this.audio.playWater();
      this.spawnBurst(node.x, 0.4, node.z, 0x72efdd, 14, 3.6);
      this.state.gold += 20;
      this.state.totalEarnedAllTime += 20;
      this.popupAtWorld('Karang Bersih! +20g', node.x, 1.4, node.z, '#7ef9ff');
      this.updateCoralVisualHealth();
      if (this.state.reefTrashCleared >= this.state.reefTrashTotal && !this.state.reefRewardClaimed) {
        this.state.reefRewardClaimed = true;
        this.state.gold += 250;
        this.state.totalEarnedAllTime += 250;
        this.state.items.pearl += 2;
        this.audio.playNewDay();
        this.cb.onToast('Terumbu Karang pulih 100%! Bonus konservasi +250g & +2 Mutiara!', 'success');
      }
    } else {
      const itemId: ItemId = node.kind;
      this.state.items[itemId] += 1;
      this.audio.playHarvest();
      this.spawnBurst(node.x, 0.4, node.z, 0xffe46b, 12, 3.2);
      this.popupAtWorld(`+1 ${ITEMS[itemId].name}`, node.x, 1.4, node.z, '#fff3a1');
    }
    this.syncReefNodes();
    this.persistSave();
    this.emitHud();
  }

  private interactWithNpc(npcId: NpcId): void {
    const npc = NPCS[npcId];
    if (this.state.npcTalkedDay[npcId] !== this.state.day) {
      this.state.npcTalkedDay[npcId] = this.state.day;
      this.state.npcHearts[npcId] = Math.min(MAX_NPC_HEARTS, Math.round((this.state.npcHearts[npcId] + 0.2) * 10) / 10);
    }

    // Trigger unlocked NPC Heart Event automatically if player reached >= minHearts!
    const unlockedEvent = NPC_HEART_EVENTS.find(
      (ev) => ev.npcId === npcId && this.state.npcHearts[npcId] >= ev.minHearts && !this.state.completedEvents.includes(ev.id)
    );
    if (unlockedEvent) {
      this.audio.playNewDay();
      this.cb.onOpenHeartEvent(unlockedEvent);
      this.persistSave();
      this.emitHud();
      return;
    }

    const isFest = getFestivalForDay(this.state.day) !== null;
    const isBirthday = NPC_BIRTHDAYS[npcId].seasonDay === getSeasonDay(this.state.day);
    const stop = getNpcScheduleTarget(npcId, this.state.timeMinutes, this.state.weather, isFest, this.state.day);
    const isSpouse = this.state.spouseId === npcId;
    const isDating = this.state.datingNpcId === npcId;
    const rom = ROMANCE_DIALOGS[npcId];
    const useFriendLine = !isFest && !isBirthday && !isSpouse && !isDating && this.state.npcHearts[npcId] >= 3 && Math.random() < 0.45;
    const line = isSpouse
      ? rom.morningLines[this.state.day % rom.morningLines.length]
      : isBirthday
        ? `Hari ini ulang tahunku lho! ${stop.dialogLine}`
        : isDating && !isFest && Math.random() < 0.6
          ? rom.datingLines[this.state.day % rom.datingLines.length]
          : useFriendLine
            ? FRIEND_LINES[npcId]
            : stop.dialogLine || npc.greetings[this.state.day % npc.greetings.length];
    const badgeLabel = isSpouse
      ? 'Pasangan Hidup ♥'
      : isBirthday
        ? 'Ulang Tahun! (Hadiah 2×)'
        : isDating
          ? `Pacar ♥ · ${stop.activityLabel}`
          : stop.activityLabel;
    this.audio.playClick();
    this.cb.onOpenNpcDialog(npcId, line, badgeLabel);
    this.persistSave();
    this.emitHud();
  }

  sleepToNextDay(): void {
    if (this.transitioning) return;
    this.transitioning = true;
    this.paused = true;
    this.cancelFishing();

    const veil = document.getElementById('fade-veil');
    if (veil) veil.classList.add('active');
    this.audio.playNewDay();

    window.setTimeout(() => {
      const completedDay = this.state.day;
      const shipped: ShippedEntry[] = [];
      let totalEarned = 0;

      (Object.keys(this.state.shippedToday) as ItemId[]).forEach((id) => {
        const qty = this.state.shippedToday[id];
        if (qty > 0) {
          const unitPrice = getEffectiveSellPrice(id, completedDay, true);
          shipped.push({ itemId: id, qty, unitPrice });
          totalEarned += qty * unitPrice;
        }
      });

      this.state.gold += totalEarned;
      this.state.totalEarnedAllTime += totalEarned;
      this.state.shippedToday = createEmptyItems();

      // Advance day & weather
      this.state.day += 1;
      this.state.timeMinutes = 6 * 60 + 30;
      this.state.stamina = this.state.maxStamina;
      this.state.weather = this.state.tomorrowWeather ?? (Math.random() < 0.26 ? 'rainy' : 'sunny');
      this.state.tomorrowWeather = Math.random() < 0.28 ? 'rainy' : 'sunny';

      // Crops grow
      let cropsGrown = 0;
      for (const plot of this.state.plots) {
        if (plot.cropId && plot.watered && !plot.ready) {
          plot.growthDays += 1;
          cropsGrown += 1;
          if (plot.growthDays >= CROPS[plot.cropId].growDays) {
            plot.ready = true;
          }
        }
        plot.watered = plot.tilled && this.state.weather === 'rainy';
      }

      // Animals produce eggs/milk every morning if fed!
      let animalsProduced = 0;
      for (const a of this.state.animals) {
        if (a.fedToday) {
          a.produceReady = true;
          animalsProduced++;
        }
        a.fedToday = false;
        a.pettedToday = false;
      }
      this.world.feedHayMesh.visible = false;

      // Daily regrowth of wild coconut twigs (Kayu) & coral stones (Batu) on untilled grass plots
      let twigCount = 0;
      let stoneCount = 0;
      let weedCount = 0;
      const openPlots: PlotState[] = [];
      for (const p of this.state.plots) {
        if (p.obstacle === 'twig') twigCount++;
        else if (p.obstacle === 'stone') stoneCount++;
        else if (p.obstacle === 'weed') weedCount++;
        else if (!p.tilled && !p.cropId) openPlots.push(p);
      }
      // Shuffle open plots, preferring outer rows/cols first so center stays tidy
      openPlots.sort((a, b) => {
        const edgeA = a.gx === 0 || a.gx === 7 || a.gz === 0 || a.gz === 5 ? 0 : 1;
        const edgeB = b.gx === 0 || b.gx === 7 || b.gz === 0 || b.gz === 5 ? 0 : 1;
        return edgeA - edgeB + (Math.random() - 0.5) * 0.8;
      });
      let spawnBudget = 4;
      for (const p of openPlots) {
        if (spawnBudget <= 0) break;
        if (twigCount < 6) {
          p.obstacle = 'twig';
          twigCount++;
          spawnBudget--;
        } else if (stoneCount < 6) {
          p.obstacle = 'stone';
          stoneCount++;
          spawnBudget--;
        } else if (weedCount < 3) {
          p.obstacle = 'weed';
          weedCount++;
          spawnBudget--;
        } else {
          break;
        }
      }

      // Respawn beach foraging & reset cave/reef treasures
      this.state.forages = createInitialForages();
      this.state.mineFloor = 1;
      this.mineNodes = buildMineNodesForFloor(1);
      // Reef keeps cleared trash permanently, but respawns pearl/starfish/kelp
      this.reefNodes = this.reefNodes.map((n) => (n.kind === 'trash' ? n : { ...n, cleared: false }));

      // Wake up cozy inside your own bedroom (just like Harvest Moon!)
      this.zone = 'home_interior';
      this.syncHouseAndDecorations();
      this.applyZoneVisibility();
      this.syncAllPlotMeshes();
      this.syncForageMeshes();
      this.syncMineNodes();
      this.syncReefNodes();
      this.syncFestivalVisuals();
      const nextIsFest = getFestivalForDay(this.state.day) !== null;
      for (const id of NPC_ORDER) {
        const st = getNpcScheduleTarget(id, this.state.timeMinutes, this.state.weather, nextIsFest, this.state.day);
        const rig = this.getNpcRig(id);
        rig.root.position.set(st.x, 0, st.z);
        rig.root.rotation.y = st.faceY ?? 0;
      }

      this.player.root.position.set(-1.35, 0, -1.25);
      this.player.root.rotation.y = 0.6;
      this.zonePortalCooldown = 0.85;
      this.updateAtmosphere();
      this.persistSave();
      this.emitHud();

      const fest = getFestivalForDay(this.state.day);
      this.cb.onDaySummary({
        completedDay,
        nextDay: this.state.day,
        seasonName: getSeasonName(this.state.day),
        weather: this.state.weather,
        shipped,
        totalEarned,
        cropsGrown,
        animalsProduced,
        festivalName: fest?.name,
      });
      if (veil) veil.classList.remove('active');
      this.transitioning = false;
    }, 520);
  }

  resetSave(): void {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
    this.startGame(true);
    this.cb.onToast('Pulau Karang dimulai ulang dari Hari 1.', 'info');
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.dispose();
  }

  // ---- Farming Helpers ----
  private refillWateringCan(): void {
    this.player.triggerSwing();
    this.state.waterLevel = this.state.waterMax;
    this.audio.playWater();
    this.spawnBurst(POIS.well.x, 1.0, POIS.well.z, 0x6ce5ff, 12, 3.6);
    this.popupAtWorld(`Air Penuh (${this.state.waterMax}/${this.state.waterMax})`, POIS.well.x, 1.9, POIS.well.z, '#5ee7ff');
    this.persistSave();
    this.emitHud();
  }

  private collectForage(id: string): void {
    const f = this.state.forages.find((x) => x.id === id && !x.collected);
    if (!f) return;
    f.collected = true;
    this.state.items[f.itemId] += 1;
    this.audio.playHarvest();
    this.spawnBurst(f.x, 0.35, f.z, 0xffe46b, 10, 3.2);
    this.popupAtWorld(`+1 ${ITEMS[f.itemId].name}`, f.x, 1.2, f.z, '#fff3a1');
    this.syncForageMeshes();
    this.persistSave();
    this.emitHud();
  }

  private spendStamina(amount: number): boolean {
    if (this.state.stamina < amount) {
      this.audio.playError();
      this.cb.onToast('Stamina habis! Tidur di rumah untuk memulihkan tenaga.', 'warn');
      return false;
    }
    this.state.stamina = Math.max(0, this.state.stamina - amount);
    return true;
  }

  private interactWithPlot(plot: PlotState): void {
    const worldPos = gridToWorld(plot.gx, plot.gz);

    if (plot.cropId && plot.ready) {
      const def = CROPS[plot.cropId];
      this.state.items[plot.cropId] += 1;
      this.state.totalHarvested += 1;
      this.player.triggerSwing();
      this.audio.playHarvest();
      this.spawnBurst(worldPos.x, 0.55, worldPos.z, 0xffe066, 14, 4.2);
      this.popupAtWorld(`+1 ${def.name}`, worldPos.x, 1.35, worldPos.z, '#ffe46b');

      if (def.regrowDays) {
        plot.ready = false;
        plot.growthDays = Math.max(0, def.growDays - def.regrowDays);
      } else {
        plot.cropId = null;
        plot.ready = false;
        plot.growthDays = 0;
      }
      this.syncPlotMesh(plot);
      this.persistSave();
      this.emitHud();
      return;
    }

    if (plot.obstacle !== 'none') {
      if (plot.obstacle === 'stone' && (this.state.selectedTool === 'hammer' || this.state.selectedTool === 'hand')) {
        if (!this.spendStamina(2)) return;
        plot.obstacle = 'none';
        this.state.items.stone += 2;
        this.player.triggerSwing();
        this.audio.playRock();
        this.spawnBurst(worldPos.x, 0.35, worldPos.z, 0xb6c0c9, 10, 3.8);
        this.popupAtWorld('+2 Batu', worldPos.x, 1.1, worldPos.z, '#dce4ec');
      } else if (plot.obstacle === 'twig' && (this.state.selectedTool === 'axe' || this.state.selectedTool === 'hand')) {
        if (!this.spendStamina(2)) return;
        plot.obstacle = 'none';
        this.state.items.wood += 2;
        this.player.triggerSwing();
        this.audio.playChop();
        this.spawnBurst(worldPos.x, 0.35, worldPos.z, 0xb37a4c, 10, 3.8);
        this.popupAtWorld('+2 Kayu', worldPos.x, 1.1, worldPos.z, '#f0c38e');
      } else if (plot.obstacle === 'weed') {
        if (!this.spendStamina(1)) return;
        plot.obstacle = 'none';
        this.player.triggerSwing();
        this.audio.playTill();
        this.spawnBurst(worldPos.x, 0.35, worldPos.z, 0x5cc464, 9, 3.2);
        this.popupAtWorld('Bersih!', worldPos.x, 1.0, worldPos.z, '#9ce67e');
      } else {
        this.cb.onToast(
          plot.obstacle === 'stone' ? 'Gunakan Palu (4) untuk memecah batu.' : 'Gunakan Kapak (5) untuk memotong kayu.',
          'info'
        );
        this.audio.playError();
        return;
      }
      this.syncPlotMesh(plot);
      this.persistSave();
      this.emitHud();
      return;
    }

    const tool = this.state.selectedTool;
    if (tool === 'hoe') {
      if (!plot.tilled) {
        if (!this.spendStamina(3)) return;
        const targets: PlotState[] = [plot];
        if (this.state.hoeUpgraded) {
          const left = this.plotMap.get(`${plot.gx - 1},${plot.gz}`);
          const right = this.plotMap.get(`${plot.gx + 1},${plot.gz}`);
          if (left && !left.tilled && left.obstacle === 'none') targets.push(left);
          if (right && !right.tilled && right.obstacle === 'none') targets.push(right);
        }
        this.player.triggerSwing();
        this.audio.playTill();
        for (const tp of targets) {
          tp.tilled = true;
          tp.watered = this.state.weather === 'rainy';
          const wp = gridToWorld(tp.gx, tp.gz);
          this.spawnBurst(wp.x, 0.2, wp.z, 0xb07549, 10, 3.5);
          this.syncPlotMesh(tp);
        }
        this.popupAtWorld(targets.length > 1 ? `Cangkul ${targets.length} petak!` : 'Gembur!', worldPos.x, 1.0, worldPos.z, '#f0c692');
        this.persistSave();
        this.emitHud();
      } else {
        this.cb.onToast('Sudah dicangkul — pilih Bibit (3) untuk menanam!', 'info');
      }
      return;
    }

    if (tool === 'seed') {
      if (!plot.tilled) {
        this.cb.onToast('Cangkul dulu tanah ini pakai Cangkul (1).', 'info');
        this.audio.playError();
        return;
      }
      if (plot.cropId) {
        this.cb.onToast('Petak ini sudah ada tanaman.', 'info');
        return;
      }
      const seedId = this.state.selectedSeed;
      if (this.state.seeds[seedId] <= 0) {
        this.cb.onToast(`Bibit ${CROPS[seedId].name} habis! Beli di Toko Sari.`, 'warn');
        this.audio.playError();
        return;
      }
      this.state.seeds[seedId] -= 1;
      plot.cropId = seedId;
      plot.growthDays = 0;
      plot.ready = false;
      this.player.triggerSwing();
      this.audio.playPlant();
      this.spawnBurst(worldPos.x, 0.3, worldPos.z, 0x8be26d, 8, 2.8);
      this.popupAtWorld(`Tanam ${CROPS[seedId].name.split(' ')[0]}`, worldPos.x, 1.1, worldPos.z, '#b7ff9e');
      this.syncPlotMesh(plot);
      this.persistSave();
      this.emitHud();
      return;
    }

    if (tool === 'water') {
      if (!plot.tilled) {
        this.cb.onToast('Cangkul tanahnya dulu sebelum disiram.', 'info');
        return;
      }
      if (this.state.waterLevel <= 0) {
        this.audio.playError();
        this.cb.onToast('Air habis! Isi ulang di Sumur batu sebelah kiri.', 'warn');
        return;
      }
      if (!this.spendStamina(2)) return;

      const targets: PlotState[] = [plot];
      if (this.state.waterUpgraded) {
        const left = this.plotMap.get(`${plot.gx - 1},${plot.gz}`);
        const right = this.plotMap.get(`${plot.gx + 1},${plot.gz}`);
        if (left && left.tilled) targets.push(left);
        if (right && right.tilled) targets.push(right);
      }

      this.state.waterLevel = Math.max(0, this.state.waterLevel - 1);
      this.player.triggerSwing();
      this.audio.playWater();
      for (const tp of targets) {
        tp.watered = true;
        const p = gridToWorld(tp.gx, tp.gz);
        this.spawnBurst(p.x, 0.35, p.z, 0x5ce1ff, 10, 3.2);
        this.syncPlotMesh(tp);
      }
      this.popupAtWorld(targets.length > 1 ? `Siram ${targets.length} petak!` : 'Tersiram!', worldPos.x, 1.1, worldPos.z, '#7ae8ff');
      this.persistSave();
      this.emitHud();
      return;
    }

    if (tool === 'hand' && !plot.tilled) {
      this.selectTool('hoe');
      this.interactWithPlot(plot);
    } else if (tool === 'hand' && plot.tilled && !plot.cropId && this.state.seeds[this.state.selectedSeed] > 0) {
      this.selectTool('seed');
      this.interactWithPlot(plot);
    } else if (tool === 'hand' && plot.tilled && !plot.watered && this.state.waterLevel > 0) {
      this.selectTool('water');
      this.interactWithPlot(plot);
    }
  }

  private startFishing(): void {
    if (this.fishingPhase !== 'idle') return;
    if (!this.spendStamina(4)) return;
    this.player.root.rotation.y = 0;
    this.player.triggerSwing();
    this.audio.playSplash();
    this.fishingPhase = 'waiting';
    this.fishingTimer = 2.0 + Math.random() * 2.2;
    this.bobberMesh.position.set(this.player.root.position.x, -0.78, 17.6);
    this.bobberMesh.visible = true;
    this.spawnBurst(this.bobberMesh.position.x, -0.65, this.bobberMesh.position.z, 0xd8f8ff, 12, 3.6);
    this.emitHud();
  }

  private completeFishingCatch(): void {
    const roll = Math.random();
    const caught: ItemId = roll < 0.22 ? 'fish_gold' : roll < 0.65 ? 'fish_reef' : 'shrimp';
    this.state.items[caught] += 1;
    this.state.fishCaught += 1;
    this.fishingPhase = 'idle';
    this.bobberMesh.visible = false;
    this.player.triggerSwing();
    this.audio.playHarvest();
    this.spawnBurst(this.player.root.position.x, 1.0, 15.6, 0x7ce8ff, 14, 4.2);
    this.popupAtWorld(`Dapat ${ITEMS[caught].name}!`, this.player.root.position.x, 1.9, this.player.root.position.z, '#7ef9ff');
    this.cb.onToast(`Berhasil memancing ${ITEMS[caught].name}!`, 'success');
    this.persistSave();
    this.emitHud();
  }

  private cancelFishing(): void {
    this.fishingPhase = 'idle';
    this.bobberMesh.visible = false;
    this.emitHud();
  }

  // ---- Facing-Direction-Aware Interaction Resolver ----
  private facingDot(tx: number, tz: number): number {
    const dx = tx - this.player.root.position.x;
    const dz = tz - this.player.root.position.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.08) return 1;
    const fwdX = Math.sin(this.player.root.rotation.y);
    const fwdZ = Math.cos(this.player.root.rotation.y);
    return (dx / len) * fwdX + (dz / len) * fwdZ;
  }

  private pickFacingCandidate<
    T extends { x: number; z: number; maxDist: number; minDot?: number; priorityBias?: number }
  >(candidates: T[]): T | null {
    const pos = this.player.root.position;
    let best: T | null = null;
    let bestScore = Infinity;
    for (const c of candidates) {
      const dist = Math.hypot(pos.x - c.x, pos.z - c.z);
      if (dist > c.maxDist) continue;
      const dot = this.facingDot(c.x, c.z);
      const minDot = c.minDot ?? 0.25;
      // Ignore targets behind or far off to the player's side unless standing right on top
      if (dist > 0.45 && dot < minDot) continue;
      const score = dist - dot * 1.25 - (c.priorityBias ?? 0);
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
    return best;
  }

  private getTargetedPlot(): PlotState | null {
    const fwdX = Math.sin(this.player.root.rotation.y);
    const fwdZ = Math.cos(this.player.root.rotation.y);
    const ahead = worldToGrid(this.player.root.position.x + fwdX * 1.1, this.player.root.position.z + fwdZ * 1.1);
    if (ahead) return this.plotMap.get(`${ahead.gx},${ahead.gz}`) ?? null;
    const under = worldToGrid(this.player.root.position.x, this.player.root.position.z);
    return under ? this.plotMap.get(`${under.gx},${under.gz}`) ?? null : null;
  }

  private resolveActionTarget(): { prompt: ContextPrompt; run: () => void } | null {
    type Candidate = {
      x: number;
      z: number;
      maxDist: number;
      minDot?: number;
      priorityBias?: number;
      prompt: ContextPrompt;
      run: () => void;
    };
    const candidates: Candidate[] = [];

    if (this.zone === 'home_interior') {
      candidates.push(
        {
          x: HOME_POIS.bed.x,
          z: HOME_POIS.bed.z,
          maxDist: 2.3,
          minDot: 0.2,
          prompt: { kind: 'bed', label: 'Tidur di Kasur & Ganti Hari', shortLabel: 'Tidur' },
          run: () => this.sleepToNextDay(),
        },
        {
          x: HOME_POIS.tv.x,
          z: HOME_POIS.tv.z,
          maxDist: 2.05,
          minDot: 0.2,
          prompt: { kind: 'tv', label: 'Nonton TV (Cuaca & Pasar Besok)', shortLabel: 'TV' },
          run: () => {
            this.audio.playClick();
            this.cb.onOpenHomeStation('tv');
          },
        }
      );
      if (this.state.houseLevel >= 2) {
        candidates.push(
          {
            x: HOME_POIS.fridge.x,
            z: HOME_POIS.fridge.z,
            maxDist: 2.2,
            minDot: 0.2,
            prompt: { kind: 'fridge', label: 'Buka Kulkas (Simpan Bahan)', shortLabel: 'Kulkas' },
            run: () => {
              this.audio.playClick();
              this.cb.onOpenHomeStation('fridge');
            },
          },
          {
            x: HOME_POIS.bath.x,
            z: HOME_POIS.bath.z,
            maxDist: 2.35,
            minDot: 0.2,
            prompt: {
              kind: 'bath',
              label:
                this.state.bathedDay === this.state.day
                  ? 'Kamar Mandi (Sudah mandi hari ini)'
                  : 'Mandi Hangat (+45 Stamina)',
              shortLabel: 'Mandi',
            },
            run: () => this.useBath(),
          }
        );
      }
      if (this.state.houseLevel >= 3) {
        candidates.push(
          {
            x: HOME_POIS.kitchen.x,
            z: HOME_POIS.kitchen.z,
            maxDist: 2.3,
            minDot: 0.2,
            prompt: { kind: 'kitchen', label: 'Dapur (Masak Hidangan)', shortLabel: 'Masak' },
            run: () => {
              this.audio.playClick();
              this.cb.onOpenHomeStation('kitchen');
            },
          },
          {
            x: HOME_POIS.cabinet.x,
            z: HOME_POIS.cabinet.z,
            maxDist: 2.1,
            minDot: 0.2,
            prompt: { kind: 'cabinet', label: 'Lemari Barang Berharga', shortLabel: 'Lemari' },
            run: () => {
              this.audio.playClick();
              this.cb.onOpenHomeStation('cabinet');
            },
          }
        );
      }
      if (this.state.spouseId) {
        const spId = this.state.spouseId;
        const name = NPCS[spId].name;
        candidates.push({
          x: HOME_POIS.spouse.x,
          z: HOME_POIS.spouse.z,
          maxDist: 2.3,
          minDot: 0.2,
          prompt: { kind: 'spouse', label: `${name} · Pasangan Hidup ♥`, shortLabel: name },
          run: () => this.interactWithNpc(spId),
        });
      }
      return this.pickFacingCandidate(candidates);
    }

    if (
      this.zone === 'sari_interior' ||
      this.zone === 'budi_interior' ||
      this.zone === 'cafe_interior' ||
      this.zone === 'maya_interior'
    ) {
      const z = this.zone;
      candidates.push({
        x: SHOP_INTERIOR_POIS.counter.x,
        z: SHOP_INTERIOR_POIS.counter.z,
        maxDist: 2.9,
        minDot: 0.2,
        prompt:
          z === 'sari_interior'
            ? { kind: 'shop', label: 'Toko Bibit Sari (Bibit, Jual & Hadiah)', shortLabel: 'Toko' }
            : z === 'budi_interior'
              ? { kind: 'npc', label: 'Bengkel Budi (Alat, Bahan & Ternak)', shortLabel: 'Budi' }
              : z === 'cafe_interior'
                ? { kind: 'cafe', label: 'Pesan di Kafe Kelapa (Raka)', shortLabel: 'Kafe' }
                : { kind: 'npc', label: 'Bicara dengan Maya', shortLabel: 'Maya' },
        run: () => {
          if (z === 'sari_interior') this.interactWithNpc('sari');
          else if (z === 'budi_interior') this.interactWithNpc('budi');
          else if (z === 'cafe_interior') this.interactWithNpc('raka');
          else this.interactWithNpc('maya');
        },
      });
      return this.pickFacingCandidate(candidates);
    }

    if (this.zone === 'town') {
      const festName = getFestivalForDay(this.state.day)?.name ?? null;
      const isFest = festName !== null;
      const sariSt = getShopOpenStatus('sari', this.state.day, this.state.timeMinutes, festName);
      const budiSt = getShopOpenStatus('budi', this.state.day, this.state.timeMinutes, festName);
      const cafeSt = getShopOpenStatus('cafe', this.state.day, this.state.timeMinutes, festName);
      const mayaSt = getShopOpenStatus('maya', this.state.day, this.state.timeMinutes, festName);
      candidates.push(
        {
          x: -6.8,
          z: -3.2,
          maxDist: 2.4,
          minDot: 0.35,
          prompt: {
            kind: 'enter_sari',
            label: `Toko Bibit Sari [${sariSt.open ? 'BUKA' : 'TUTUP'}]`,
            shortLabel: sariSt.open ? 'Masuk' : 'Tutup',
          },
          run: () => this.enterZone('sari_interior'),
        },
        {
          x: 7.2,
          z: -3.3,
          maxDist: 2.4,
          minDot: 0.35,
          prompt: {
            kind: 'enter_budi',
            label: `Bengkel Budi [${budiSt.open ? 'BUKA' : 'TUTUP'}]`,
            shortLabel: budiSt.open ? 'Masuk' : 'Tutup',
          },
          run: () => this.enterZone('budi_interior'),
        },
        {
          x: 4.6,
          z: 3.6,
          maxDist: 2.2,
          minDot: 0.35,
          prompt: {
            kind: 'enter_cafe',
            label: `Kafe Kelapa [${cafeSt.open ? 'BUKA' : 'TUTUP'}]`,
            shortLabel: cafeSt.open ? 'Masuk' : 'Tutup',
          },
          run: () => this.enterZone('cafe_interior'),
        },
        {
          x: -9.2,
          z: 7.6,
          maxDist: 2.7,
          minDot: 0.35,
          prompt: {
            kind: 'enter_maya',
            label: `Balai Selam Maya [${mayaSt.open ? 'BUKA' : 'TUTUP'}]`,
            shortLabel: mayaSt.open ? 'Masuk' : 'Tutup',
          },
          run: () => this.enterZone('maya_interior'),
        }
      );
      for (const id of NPC_ORDER) {
        const np = this.getNpcRig(id).root.position;
        const stop = getNpcScheduleTarget(id, this.state.timeMinutes, this.state.weather, isFest, this.state.day);
        candidates.push({
          x: np.x,
          z: np.z,
          maxDist: 2.7,
          minDot: 0.2,
          priorityBias: 0.15,
          prompt: { kind: 'npc', label: `${NPCS[id].name} · ${stop.activityLabel}`, shortLabel: NPCS[id].name },
          run: () => this.interactWithNpc(id),
        });
      }
      return this.pickFacingCandidate(candidates);
    }

    if (this.zone === 'plaza') {
      const fest = getFestivalForDay(this.state.day);
      const activeBig =
        fest && fest.kind !== 'swim' && fest.kind !== 'fishing' && !this.state.festivalClaimedDays.includes(this.state.day);
      candidates.push({
        x: PLAZA_POIS.stage.x,
        z: PLAZA_POIS.stage.z,
        maxDist: 3.8,
        minDot: 0.2,
        prompt: {
          kind: 'festival_stage',
          label: activeBig ? `Mulai ${fest.name}!` : 'Panggung Festival (Latihan)',
          shortLabel: activeBig ? 'Lomba!' : 'Latihan',
        },
        run: () => {
          this.audio.playClick();
          this.openPlazaStageEvent();
        },
      });
      for (const id of NPC_ORDER) {
        const np = this.plazaZone.npcs[id].root.position;
        candidates.push({
          x: np.x,
          z: np.z,
          maxDist: 2.5,
          minDot: 0.2,
          priorityBias: 0.15,
          prompt: { kind: 'npc', label: `Bicara dengan ${NPCS[id].name}`, shortLabel: NPCS[id].name },
          run: () => this.interactWithNpc(id),
        });
      }
      return this.pickFacingCandidate(candidates);
    }

    if (this.zone === 'beach') {
      const fest = getFestivalForDay(this.state.day);
      const activeSwim = fest?.kind === 'swim' && !this.state.festivalClaimedDays.includes(this.state.day);
      candidates.push(
        {
          x: BEACH_POIS.swimStart.x,
          z: BEACH_POIS.swimStart.z,
          maxDist: 3.6,
          minDot: 0.25,
          prompt: {
            kind: 'swim_start',
            label: activeSwim ? 'Mulai Festival Renang Pantai!' : 'Lomba Renang Ombak (Latihan)',
            shortLabel: activeSwim ? 'Renang!' : 'Latihan',
          },
          run: () => {
            this.audio.playClick();
            this.openBeachSwimEvent();
          },
        },
        {
          x: BEACH_POIS.lifeguard.x,
          z: BEACH_POIS.lifeguard.z,
          maxDist: 2.8,
          minDot: 0.2,
          prompt: {
            kind: 'swim_start',
            label: activeSwim ? 'Mulai Festival Renang Pantai!' : 'Lomba Renang Ombak (Latihan)',
            shortLabel: activeSwim ? 'Renang!' : 'Latihan',
          },
          run: () => {
            this.audio.playClick();
            this.openBeachSwimEvent();
          },
        }
      );
      for (const id of NPC_ORDER) {
        const np = this.beachZone.npcs[id].root.position;
        candidates.push({
          x: np.x,
          z: np.z,
          maxDist: 2.5,
          minDot: 0.2,
          priorityBias: 0.15,
          prompt: { kind: 'npc', label: `Bicara dengan ${NPCS[id].name}`, shortLabel: NPCS[id].name },
          run: () => this.interactWithNpc(id),
        });
      }
      return this.pickFacingCandidate(candidates);
    }

    if (this.zone === 'mine') {
      for (const mn of this.mineNodes) {
        if (mn.broken) continue;
        const name =
          mn.kind === 'gold' ? 'Bijih Emas' : mn.kind === 'iron' ? 'Bijih Besi' : mn.kind === 'crystal' ? 'Kristal Laut' : 'Batu';
        candidates.push({
          x: mn.x,
          z: mn.z,
          maxDist: 2.55,
          minDot: 0.2,
          priorityBias: 0.15,
          prompt: { kind: 'mine_hit', label: `Pecahkan ${name}`, shortLabel: 'Gali' },
          run: () => this.hitMineNode(mn.id),
        });
      }
      return this.pickFacingCandidate(candidates);
    }

    if (this.zone === 'reef') {
      for (const node of this.reefNodes) {
        if (node.cleared) continue;
        candidates.push({
          x: node.x,
          z: node.z,
          maxDist: 2.5,
          minDot: 0.2,
          priorityBias: 0.15,
          prompt: {
            kind: 'reef_action',
            label: node.kind === 'trash' ? 'Bersihkan Sampah Laut (+20g)' : `Ambil ${ITEMS[node.kind].name}`,
            shortLabel: node.kind === 'trash' ? 'Bersih' : 'Ambil',
          },
          run: () => this.interactReefNode(node.id),
        });
      }
      return this.pickFacingCandidate(candidates);
    }

    // Island (Farm Homestead)
    if (this.fishingPhase === 'bite') {
      return {
        prompt: { kind: 'fish', label: 'Tarik Sekarang!', shortLabel: 'Tarik!' },
        run: () => this.completeFishingCatch(),
      };
    }
    if (this.fishingPhase === 'waiting') {
      return {
        prompt: { kind: 'fish', label: 'Menunggu ikan menyambar...', shortLabel: 'Tunggu' },
        run: () => {
          this.cancelFishing();
          this.cb.onToast('Pancing ditarik.', 'info');
        },
      };
    }

    for (const f of this.state.forages) {
      if (f.collected) continue;
      candidates.push({
        x: f.x,
        z: f.z,
        maxDist: 2.25,
        minDot: 0.2,
        priorityBias: 0.2,
        prompt: { kind: 'forage', label: `Pungut ${ITEMS[f.itemId].name}`, shortLabel: 'Pungut' },
        run: () => this.collectForage(f.id),
      });
    }
    for (const rig of this.animalRigs.values()) {
      const a = this.state.animals.find((x) => x.id === rig.id);
      if (!a) continue;
      candidates.push({
        x: rig.root.position.x,
        z: rig.root.position.z,
        maxDist: 2.25,
        minDot: 0.2,
        priorityBias: 0.15,
        prompt: {
          kind: 'animal',
          label: a.produceReady
            ? `Ambil ${ITEMS[ANIMAL_DEFS[a.kind].produce].name} (${a.name})`
            : `Elus ${a.name} (${a.hearts} hati)`,
          shortLabel: a.produceReady ? 'Ambil' : 'Elus',
        },
        run: () => this.interactWithAnimal(a.id),
      });
    }
    candidates.push(
      {
        x: POIS.feedTrough.x,
        z: POIS.feedTrough.z,
        maxDist: 2.3,
        minDot: 0.25,
        prompt: { kind: 'feed_trough', label: 'Isi Pakan Ternak', shortLabel: 'Pakan' },
        run: () => this.feedAllAnimals(),
      },
      {
        x: POIS.shippingBin.x,
        z: POIS.shippingBin.z,
        maxDist: 2.4,
        minDot: 0.25,
        prompt: { kind: 'ship', label: 'Masukkan hasil ke Kotak Kirim', shortLabel: 'Kirim' },
        run: () => this.shipAllInventory(),
      },
      {
        x: POIS.well.x,
        z: POIS.well.z,
        maxDist: 2.45,
        minDot: 0.25,
        prompt: {
          kind: 'refill',
          label: `Isi Ulang Penyiram (${this.state.waterLevel}/${this.state.waterMax})`,
          shortLabel: 'Isi Air',
        },
        run: () => this.refillWateringCan(),
      },
      {
        x: POIS.houseDoor.x,
        z: POIS.houseDoor.z,
        maxDist: 2.6,
        minDot: 0.35,
        prompt: { kind: 'enter_home', label: 'Masuk ke Rumah', shortLabel: 'Masuk' },
        run: () => this.enterZone('home_interior'),
      },
      {
        x: POIS.dockEnd.x,
        z: POIS.dockEnd.z,
        maxDist: 2.9,
        minDot: 0.35,
        prompt: { kind: 'fish', label: 'Lempar Pancing ke Laut', shortLabel: 'Mancing' },
        run: () => {
          this.selectTool('rod');
          this.startFishing();
        },
      }
    );

    const bestPoi = this.pickFacingCandidate(candidates);
    if (bestPoi) return bestPoi;

    const plot = this.getTargetedPlot();
    if (plot) {
      let prompt: ContextPrompt = { kind: 'tool', label: '', shortLabel: 'Aksi' };
      if (plot.cropId && plot.ready) prompt = { kind: 'harvest', label: `Panen ${CROPS[plot.cropId].name}`, shortLabel: 'Panen' };
      else if (plot.obstacle === 'stone') prompt = { kind: 'clear_stone', label: 'Pecahkan Batu Karang (+2)', shortLabel: 'Pecah' };
      else if (plot.obstacle === 'twig') prompt = { kind: 'clear_twig', label: 'Potong Kayu Kelapa (+2)', shortLabel: 'Potong' };
      else if (plot.obstacle === 'weed') prompt = { kind: 'clear_weed', label: 'Bersihkan Rumput Liar', shortLabel: 'Bersih' };
      else if (this.state.selectedTool === 'hoe' && !plot.tilled) prompt = { kind: 'till', label: 'Cangkul Tanah', shortLabel: 'Cangkul' };
      else if (this.state.selectedTool === 'seed' && plot.tilled && !plot.cropId)
        prompt = { kind: 'plant', label: `Tanam ${CROPS[this.state.selectedSeed].name}`, shortLabel: 'Tanam' };
      else if (this.state.selectedTool === 'water' && plot.tilled && !plot.watered)
        prompt = { kind: 'water', label: 'Siram Petak', shortLabel: 'Siram' };
      return { prompt, run: () => this.interactWithPlot(plot) };
    }
    return null;
  }

  private getContextPrompt(): ContextPrompt {
    const resolved = this.resolveActionTarget();
    if (resolved) return resolved.prompt;
    if (
      this.zone === 'home_interior' ||
      this.zone === 'sari_interior' ||
      this.zone === 'budi_interior' ||
      this.zone === 'cafe_interior' ||
      this.zone === 'maya_interior' ||
      this.zone === 'plaza' ||
      this.zone === 'beach'
    ) {
      return { kind: 'none', label: '', shortLabel: 'Aksi' };
    }
    if (this.zone === 'mine') return { kind: 'tool', label: '', shortLabel: 'Gali' };
    if (this.zone === 'reef') return { kind: 'tool', label: '', shortLabel: 'Selam' };
    return { kind: 'tool', label: '', shortLabel: 'Aksi' };
  }

  // ---- Visual Syncs ----
  private rebuildPlotMap(): void {
    this.plotMap.clear();
    for (const p of this.state.plots) this.plotMap.set(`${p.gx},${p.gz}`, p);
  }

  private syncAllPlotMeshes(): void {
    for (const p of this.state.plots) this.syncPlotMesh(p);
  }

  private syncPlotMesh(plot: PlotState): void {
    const ref = this.world.plotMeshes.get(`${plot.gx},${plot.gz}`);
    if (!ref) return;
    const mat = ref.tile.material as THREE.MeshStandardMaterial;
    mat.map = plot.tilled ? (plot.watered ? this.textures.soilWet : this.textures.soilDry) : this.textures.soilPlotGrass;
    mat.normalMap = plot.tilled ? this.textures.soilNormal : this.textures.grassNormal;
    mat.normalScale.set(plot.tilled ? 0.72 : 0.35, plot.tilled ? 0.72 : 0.35);
    mat.roughnessMap = plot.tilled && plot.watered ? this.textures.soilWetRough : null;
    mat.roughness = plot.watered ? 0.38 : 0.88;
    mat.needsUpdate = true;

    while (ref.propGroup.children.length > 0) ref.propGroup.remove(ref.propGroup.children[0]);
    if (plot.obstacle !== 'none') {
      const obs = buildObstacleMesh(plot.obstacle, this.textures);
      if (obs) ref.propGroup.add(obs);
    } else if (plot.cropId) {
      ref.propGroup.add(buildCropMesh(plot.cropId, plot.growthDays, plot.ready));
    }
  }

  private syncForageMeshes(): void {
    for (const m of this.world.forageMeshes.values()) this.world.islandGroup.remove(m);
    this.world.forageMeshes.clear();
    for (const f of this.state.forages) {
      if (f.collected) continue;
      const mesh = buildForageMesh(f.itemId, this.textures);
      mesh.position.set(f.x, -0.05, f.z);
      mesh.traverse((child) => {
        child.userData = { kind: 'forage', forageId: f.id };
      });
      this.world.islandGroup.add(mesh);
      this.world.forageMeshes.set(f.id, mesh);
    }
  }

  private syncAnimalMeshes(): void {
    for (const r of this.animalRigs.values()) this.world.islandGroup.remove(r.root);
    this.animalRigs.clear();
    for (const a of this.state.animals) {
      const rig = createAnimalRig(a.id, a.kind, a.x, a.z, this.textures.shadowBlob, this.textures);
      this.world.islandGroup.add(rig.root);
      this.animalRigs.set(a.id, rig);
    }
  }

  private syncMineNodes(): void {
    for (const m of this.mineZone.nodeMeshes.values()) this.mineZone.group.remove(m);
    this.mineZone.nodeMeshes.clear();
    for (const n of this.mineNodes) {
      if (n.broken) continue;
      const mesh = buildMineNodeMesh(n, this.textures);
      this.mineZone.group.add(mesh);
      this.mineZone.nodeMeshes.set(n.id, mesh);
    }
  }

  private syncReefNodes(): void {
    for (const m of this.reefZone.nodeMeshes.values()) this.reefZone.group.remove(m);
    this.reefZone.nodeMeshes.clear();
    for (const n of this.reefNodes) {
      if (n.cleared) continue;
      const mesh = buildReefNodeMesh(n);
      this.reefZone.group.add(mesh);
      this.reefZone.nodeMeshes.set(n.id, mesh);
    }
    this.updateCoralVisualHealth();
  }

  private updateCoralVisualHealth(): void {
    const pct = this.state.reefTrashTotal > 0 ? this.state.reefTrashCleared / this.state.reefTrashTotal : 1;
    this.reefZone.coralMats.forEach((m) => {
      m.emissiveIntensity = 0.08 + pct * 0.45;
    });
  }

  private syncHouseAndDecorations(): void {
    this.world.houseLv2Group.visible = this.state.houseLevel >= 2;
    this.world.houseLv3Group.visible = this.state.houseLevel >= 3;
    this.homeInterior.lv2Group.visible = this.state.houseLevel >= 2;
    this.homeInterior.lv3Group.visible = this.state.houseLevel >= 3;
    NPC_ORDER.forEach((id) => {
      this.homeInterior.spouseRigs[id].root.visible = this.state.spouseId === id;
    });
    syncDecorationGroup(this.world.decorationGroup, this.state.decorations);
  }

  private syncFestivalVisuals(): void {
    const isFest = getFestivalForDay(this.state.day) !== null;
    this.world.festivalGroup.visible = isFest;
    this.townZone.festivalGroup.visible = isFest;
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count = 10, speed = 3.5): void {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.set(x + (Math.random() - 0.5) * 0.35, y, z + (Math.random() - 0.5) * 0.35);
      m.scale.setScalar(0.5 + Math.random() * 0.85);
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.65) * speed;
      const vel = new THREE.Vector3(Math.cos(angle) * spd, 2.2 + Math.random() * 2.5, Math.sin(angle) * spd);
      this.scene.add(m);
      this.particles.push({ mesh: m, vel, life: 0, maxLife: 0.45 + Math.random() * 0.25, gravity: 10.5 });
    }
  }

  private popupAtWorld(text: string, x: number, y: number, z: number, color = '#fff7cc'): void {
    const vec = new THREE.Vector3(x, y, z).project(this.camera);
    const sx = (vec.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-vec.y * 0.5 + 0.5) * window.innerHeight;
    this.cb.onPopup(text, sx, sy, color);
  }

  private updateAtmosphere(): void {
    const fog = this.scene.fog as THREE.FogExp2;
    if (this.isInteriorZone()) {
      this.world.skyUniforms.topColor.value.set(0x2d241e);
      this.world.skyUniforms.bottomColor.value.set(0x47382d);
      this.sunLight.color.set(0xffe8c2);
      this.sunLight.intensity = 0.92;
      this.hemiLight.color.set(0xffe4b8);
      this.hemiLight.groundColor.set(0x5c4230);
      this.hemiLight.intensity = 0.52;
      this.scene.environmentIntensity = 0.34;
      fog.color.set(0x362b23);
      fog.density = 0.005;
      this.rainPoints.visible = false;
      this.world.seasonParticles.visible = false;
      (this.world.fireflies.material as THREE.PointsMaterial).opacity = 0;
      this.postProcess.setMood('interior');
      return;
    }

    if (this.zone === 'mine') {
      this.world.skyUniforms.topColor.value.set(0x1b2436);
      this.world.skyUniforms.bottomColor.value.set(0x32425e);
      this.sunLight.color.set(0x9fc8f5);
      this.sunLight.intensity = 0.8;
      this.hemiLight.color.set(0x7ca6d4);
      this.hemiLight.groundColor.set(0x2f3644);
      this.hemiLight.intensity = 0.55;
      this.scene.environmentIntensity = 0.28;
      fog.color.set(0x1f2a3c);
      fog.density = 0.011;
      this.rainPoints.visible = false;
      this.world.seasonParticles.visible = false;
      (this.world.fireflies.material as THREE.PointsMaterial).opacity = 0;
      this.postProcess.setMood('mine');
      return;
    }

    if (this.zone === 'reef') {
      this.world.skyUniforms.topColor.value.set(0x0a5b82);
      this.world.skyUniforms.bottomColor.value.set(0x2ec4d4);
      this.sunLight.color.set(0x8cf4ff);
      this.sunLight.intensity = 1.08;
      this.hemiLight.color.set(0x6be8ff);
      this.hemiLight.groundColor.set(0x165a68);
      this.hemiLight.intensity = 0.68;
      this.scene.environmentIntensity = 0.42;
      fog.color.set(0x178ca8);
      fog.density = 0.01;
      this.rainPoints.visible = false;
      this.world.seasonParticles.visible = false;
      (this.world.fireflies.material as THREE.PointsMaterial).opacity = 0;
      this.postProcess.setMood('reef');
      return;
    }

    const h = this.state.timeMinutes / 60;
    const season = getSeasonName(this.state.day);
    const rainy = this.state.weather === 'rainy';

    // Rich, saturated Coral Island / Nintendo tropical daytime palettes!
    let topHex = 0x2da6e6;
    let botHex = 0xb5efff;
    let sunHex = 0xfff1cc;
    let fogHex = 0xa2e6ff;
    let hemiSkyHex = 0xc2f0ff;
    let hemiGroundHex = 0x6fa154;
    let grassHex = 0xffffff;
    let sandHex = 0xffffff;
    let leafHex = 0x2ea13e;
    let waterHex = 0x16b7d6;
    let particleHex = 0xffa6be;
    let particleOpacity = 0.8;
    let particleSize = 0.23;

    if (season === 'Panas') {
      topHex = 0x1d99eb;
      botHex = 0xc6f6ff;
      sunHex = 0xffebad;
      fogHex = 0x9ce6ff;
      hemiSkyHex = 0xc8f6ff;
      hemiGroundHex = 0x76b050;
      grassHex = 0xf4ffc2;
      sandHex = 0xfff0c4;
      leafHex = 0x249438;
      waterHex = 0x0ec0e3;
      particleHex = 0xffe46b;
      particleOpacity = 0.65;
      particleSize = 0.19;
    } else if (season === 'Gugur') {
      topHex = 0x4a80c2;
      botHex = 0xffd59e;
      sunHex = 0xffcf8c;
      fogHex = 0xf0c796;
      hemiSkyHex = 0xffdeb0;
      hemiGroundHex = 0x9c7b42;
      grassHex = 0xf2cf85;
      sandHex = 0xfae0ad;
      leafHex = 0xc96924;
      waterHex = 0x2996ad;
      particleHex = 0xff8533;
      particleOpacity = 0.88;
      particleSize = 0.26;
    } else if (season === 'Hujan') {
      topHex = 0x436a87;
      botHex = 0x9ec0ce;
      sunHex = 0xd2e6f2;
      fogHex = 0x8fb2c2;
      hemiSkyHex = 0x9ac2d6;
      hemiGroundHex = 0x508562;
      grassHex = 0xc4e6cd;
      sandHex = 0xdce3e0;
      leafHex = 0x2a734f;
      waterHex = 0x1d88a3;
      particleHex = 0xb8e8ff;
      particleOpacity = 0.58;
      particleSize = 0.18;
    }

    const top = new THREE.Color(topHex);
    const bottom = new THREE.Color(botHex);
    const sunCol = new THREE.Color(sunHex);
    let sunInt = season === 'Panas' ? 1.4 : season === 'Hujan' ? 0.98 : 1.3;
    let hemiInt = season === 'Hujan' ? 0.52 : 0.56;
    let envInt = season === 'Panas' ? 0.5 : season === 'Hujan' ? 0.4 : 0.46;
    let fogDensity = season === 'Hujan' ? 0.0072 : 0.0042;
    const fogCol = new THREE.Color(fogHex);
    let lanternInt = 0.18;
    let fireflyOpacity = 0;
    let mood: GradeMood =
      season === 'Panas' ? 'panas_day' : season === 'Gugur' ? 'gugur_day' : season === 'Hujan' ? 'hujan_day' : 'semi_day';

    if (h >= 16.5 && h < 19.5) {
      const t = (h - 16.5) / 3.0;
      top.lerp(new THREE.Color(0x4a5aa3), t);
      bottom.lerp(new THREE.Color(0xffa469), t);
      sunCol.lerp(new THREE.Color(0xff9b54), t);
      sunInt = THREE.MathUtils.lerp(sunInt, 0.88, t);
      hemiInt = THREE.MathUtils.lerp(hemiInt, 0.36, t);
      envInt = THREE.MathUtils.lerp(envInt, 0.34, t);
      fogDensity = THREE.MathUtils.lerp(fogDensity, 0.006, t);
      fogCol.lerp(new THREE.Color(0xf2b185), t);
      lanternInt = THREE.MathUtils.lerp(0.25, 1.65, t);
      fireflyOpacity = t * 0.72;
      mood = 'sunset';
    } else if (h >= 19.5 || h < 5.5) {
      top.set(0x14264d);
      bottom.set(0x2d4575);
      sunCol.set(0x8faeff);
      sunInt = 0.42;
      hemiInt = 0.32;
      envInt = 0.22;
      fogDensity = 0.0068;
      fogCol.set(0x1d3157);
      lanternInt = 2.15;
      fireflyOpacity = 0.94;
      mood = 'night';
    } else if (rainy) {
      top.lerp(new THREE.Color(0x4f7690), 0.72);
      bottom.lerp(new THREE.Color(0x9ab9c7), 0.72);
      sunCol.lerp(new THREE.Color(0xcde2ed), 0.7);
      sunInt = 0.82;
      hemiInt = 0.46;
      envInt = 0.35;
      fogDensity = 0.0085;
      fogCol.lerp(new THREE.Color(0x96b4c4), 0.75);
      lanternInt = 1.0;
      mood = 'hujan_day';
    }

    this.postProcess.setMood(mood);

    this.world.skyUniforms.topColor.value.copy(top);
    this.world.skyUniforms.bottomColor.value.copy(bottom);
    this.sunLight.color.copy(sunCol);
    this.sunLight.intensity = sunInt;
    this.hemiLight.color.set(hemiSkyHex);
    this.hemiLight.groundColor.set(hemiGroundHex);
    this.hemiLight.intensity = hemiInt;
    this.scene.environmentIntensity = envInt;
    fog.color.copy(fogCol);
    fog.density = fogDensity;

    // Apply seasonal tint to grass, sand, ocean, and foliage in BOTH island & town
    this.world.grassMat.color.set(grassHex);
    this.world.beachMat.color.set(sandHex);
    (this.world.waterMesh.material as THREE.MeshStandardMaterial).color.set(waterHex);
    this.world.leafMats.forEach((m) => m.color.set(leafHex));

    this.townZone.grassMat.color.set(grassHex);
    this.townZone.sandMat.color.set(sandHex);
    (this.townZone.waterMesh.material as THREE.MeshStandardMaterial).color.set(waterHex);
    this.townZone.leafMats.forEach((m) => m.color.set(leafHex));

    this.plazaZone.grassMat.color.set(grassHex);
    this.plazaZone.sandMat.color.set(sandHex);
    (this.plazaZone.waterMesh.material as THREE.MeshStandardMaterial).color.set(waterHex);
    this.plazaZone.leafMats.forEach((m) => m.color.set(leafHex));

    this.beachZone.sandMat.color.set(sandHex);
    (this.beachZone.waterMesh.material as THREE.MeshStandardMaterial).color.set(waterHex);
    this.beachZone.leafMats.forEach((m) => m.color.set(leafHex));

    this.world.seasonParticles.visible = true;
    this.world.seasonParticleMat.color.set(particleHex);
    this.world.seasonParticleMat.size = particleSize;
    this.world.seasonParticleMat.opacity = h >= 19.5 || h < 5.5 ? particleOpacity * 0.35 : particleOpacity;

    const sunAngle = ((h - 6) / 14) * Math.PI;
    this.sunLight.position.set(Math.cos(sunAngle) * 18, Math.max(8, Math.sin(sunAngle) * 24), 12);

    for (const light of this.world.lanternLights) light.intensity = lanternInt;
    for (const bulb of this.world.lanternBulbs) bulb.emissiveIntensity = Math.min(2.2, lanternInt * 0.95 + 0.2);
    for (const light of this.townZone.lampLights) light.intensity = lanternInt;
    for (const bulb of this.townZone.lampBulbs) bulb.emissiveIntensity = Math.min(1.6, lanternInt * 0.75 + 0.15);
    for (const light of this.plazaZone.lanternLights) light.intensity = Math.max(0.65, lanternInt);
    for (const bulb of this.plazaZone.lanternBulbs) bulb.emissiveIntensity = Math.min(1.6, lanternInt * 0.75 + 0.35);
    (this.world.fireflies.material as THREE.PointsMaterial).opacity = fireflyOpacity;
    this.rainPoints.visible = rainy;
  }

  private clampToBounds(pos: THREE.Vector3): void {
    if (this.zone === 'home_interior') {
      pos.x = THREE.MathUtils.clamp(pos.x, -4.15, 4.15);
      pos.z = THREE.MathUtils.clamp(pos.z, -3.1, 3.25);
      resolveAllColliders(pos, PLAYER_RADIUS, getHomeInteriorColliders(this.state.houseLevel), [], 2);
      return;
    }

    if (
      this.zone === 'sari_interior' ||
      this.zone === 'budi_interior' ||
      this.zone === 'cafe_interior' ||
      this.zone === 'maya_interior'
    ) {
      pos.x = THREE.MathUtils.clamp(pos.x, -4.15, 4.15);
      pos.z = THREE.MathUtils.clamp(pos.z, -0.3, 3.05);
      resolveAllColliders(pos, PLAYER_RADIUS, SHOP_INTERIOR_COLLIDERS, [], 2);
      return;
    }

    if (this.zone === 'town') {
      const onDivePier = Math.abs(pos.x - -7.0) < 0.85 && pos.z > 7.2 && pos.z < 11.2;
      const onWestBridge = Math.abs(pos.z - 1.0) < 1.05 && pos.x < -12.0 && pos.x > -15.4;
      const onEastBridge = Math.abs(pos.z - 1.0) < 1.05 && pos.x > 11.8 && pos.x < 15.2;
      const onSouthPier = Math.abs(pos.x) < 1.15 && pos.z > 7.0 && pos.z < 11.0;
      if (onDivePier) {
        pos.x = THREE.MathUtils.clamp(pos.x, -7.75, -6.25);
        pos.z = THREE.MathUtils.clamp(pos.z, 7.2, 11.1);
        return;
      }
      if (onWestBridge) {
        pos.z = THREE.MathUtils.clamp(pos.z, 0.05, 1.95);
        pos.x = THREE.MathUtils.clamp(pos.x, -15.2, -12.0);
        return;
      }
      if (onEastBridge) {
        pos.z = THREE.MathUtils.clamp(pos.z, 0.05, 1.95);
        pos.x = THREE.MathUtils.clamp(pos.x, 11.8, 15.0);
        return;
      }
      if (onSouthPier) {
        pos.x = THREE.MathUtils.clamp(pos.x, -1.0, 1.0);
        pos.z = THREE.MathUtils.clamp(pos.z, 7.0, 10.8);
        return;
      }
      pos.x = THREE.MathUtils.clamp(pos.x, -12.9, 12.5);
      pos.z = THREE.MathUtils.clamp(pos.z, -7.6, 7.7);
      resolveAllColliders(pos, PLAYER_RADIUS, TOWN_BOX_COLLIDERS, TOWN_CIRCLE_COLLIDERS, 2);
      return;
    }

    if (this.zone === 'plaza') {
      const onWestBridge = Math.abs(pos.z - 0.8) < 1.1 && pos.x < -10.5 && pos.x > -13.8;
      if (onWestBridge) {
        pos.z = THREE.MathUtils.clamp(pos.z, -0.15, 1.75);
        pos.x = THREE.MathUtils.clamp(pos.x, -13.5, -10.5);
        return;
      }
      pos.x = THREE.MathUtils.clamp(pos.x, -10.9, 10.9);
      pos.z = THREE.MathUtils.clamp(pos.z, -7.8, 7.6);
      resolveAllColliders(pos, PLAYER_RADIUS, PLAZA_BOX_COLLIDERS, PLAZA_CIRCLE_COLLIDERS, 2);
      return;
    }

    if (this.zone === 'beach') {
      const onNorthBridge = Math.abs(pos.x) < 1.25 && pos.z < -6.4 && pos.z > -9.2;
      const onSwimPier = Math.abs(pos.x) < 1.8 && pos.z > 1.2 && pos.z < 4.1;
      if (onNorthBridge) {
        pos.x = THREE.MathUtils.clamp(pos.x, -1.1, 1.1);
        pos.z = THREE.MathUtils.clamp(pos.z, -9.0, -6.4);
        return;
      }
      if (onSwimPier) {
        pos.x = THREE.MathUtils.clamp(pos.x, -1.7, 1.7);
        pos.z = THREE.MathUtils.clamp(pos.z, 1.2, 3.9);
        return;
      }
      pos.x = THREE.MathUtils.clamp(pos.x, -11.4, 11.4);
      pos.z = THREE.MathUtils.clamp(pos.z, -6.8, 2.05);
      resolveAllColliders(pos, PLAYER_RADIUS, BEACH_BOX_COLLIDERS, BEACH_CIRCLE_COLLIDERS, 2);
      return;
    }

    if (this.zone === 'mine') {
      const r = Math.hypot(pos.x, pos.z);
      if (r > 6.7) {
        const s = 6.7 / r;
        pos.x *= s;
        pos.z *= s;
      }
      const nodeCircles: CircleCollider[] = this.mineNodes
        .filter((n) => !n.broken)
        .map((n) => ({ x: n.x, z: n.z, r: 0.72 }));
      resolveAllColliders(pos, PLAYER_RADIUS, [], nodeCircles, 2);
      return;
    }

    if (this.zone === 'reef') {
      const r = Math.hypot(pos.x, pos.z);
      if (r > 6.8) {
        const s = 6.8 / r;
        pos.x *= s;
        pos.z *= s;
      }
      return;
    }

    // Southern pier walk
    if (pos.z > 9.4 && pos.z < 16.0 && Math.abs(pos.x) < 1.15) {
      pos.x = THREE.MathUtils.clamp(pos.x, -0.95, 0.95);
      pos.z = Math.min(15.6, pos.z);
      return;
    }
    // East bridge walk toward Kota Karang
    if (Math.abs(pos.z - 1.0) < 1.25 && pos.x > 11.4 && pos.x < 15.6) {
      pos.z = THREE.MathUtils.clamp(pos.z, 0.05, 1.95);
      pos.x = Math.min(15.3, pos.x);
      return;
    }

    const rx = 14.5;
    const rz = 12.6;
    const norm = (pos.x * pos.x) / (rx * rx) + ((pos.z - 0.5) * (pos.z - 0.5)) / (rz * rz);
    if (norm > 1) {
      const s = 1 / Math.sqrt(norm);
      pos.x *= s;
      pos.z = 0.5 + (pos.z - 0.5) * s;
    }

    const decoCols = getDecorationColliders(this.state.decorations);
    const boxes = [...ISLAND_BOX_COLLIDERS, ...getHouseUpgradeColliders(this.state.houseLevel), ...decoCols.boxes];
    const circles = [...ISLAND_CIRCLE_COLLIDERS, ...decoCols.circles];
    resolveAllColliders(pos, PLAYER_RADIUS, boxes, circles, 2);
  }

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    if (this.zone === 'island') {
      this.textures.water.offset.x += dt * 0.035;
      this.textures.water.offset.y += dt * 0.022;
      this.textures.waterNormal.offset.x -= dt * 0.024;
      this.textures.waterNormal.offset.y += dt * 0.031;
      this.world.foamRing.scale.setScalar(1 + Math.sin(this.elapsed * 1.4) * 0.018);
      this.world.boat.position.y = -0.68 + Math.sin(this.elapsed * 1.6) * 0.09;
      this.world.palms.forEach((palm, i) => {
        palm.rotation.z = Math.sin(this.elapsed * 1.1 + i * 0.9) * 0.03;
      });
      this.world.clouds.forEach((cloud, i) => {
        cloud.position.x += dt * (0.28 + i * 0.04);
        if (cloud.position.x > 34) cloud.position.x = -34;
      });
      this.world.seagulls.forEach((g) => {
        g.angle += dt * g.speed;
        g.group.position.set(
          Math.cos(g.angle) * g.radius,
          g.height + Math.sin(this.elapsed * 2 + g.angle) * 0.4,
          Math.sin(g.angle) * g.radius
        );
        g.group.rotation.y = -g.angle;
        const flap = Math.sin(this.elapsed * 7 + g.angle) * 0.35;
        g.group.children[0].rotation.z = flap;
        g.group.children[1].rotation.z = -flap;
      });
      this.world.butterflies.forEach((b) => {
        b.group.position.x = b.base.x + Math.sin(this.elapsed * 0.9 + b.phase) * 1.2;
        b.group.position.z = b.base.z + Math.cos(this.elapsed * 0.7 + b.phase) * 0.9;
        b.group.position.y = b.base.y + Math.sin(this.elapsed * 3.1 + b.phase) * 0.25;
        const flap = Math.sin(this.elapsed * 18 + b.phase) * 0.75;
        b.wings[0].rotation.y = flap;
        b.wings[1].rotation.y = -flap;
      });
      this.world.smokePuffs.forEach((p) => {
        p.t = (p.t + dt * 0.24) % 1;
        p.mesh.position.y = 5.55 + p.t * 2.4;
        p.mesh.position.x = -1.6 + Math.sin(p.t * 4 + this.elapsed) * 0.2;
        p.mesh.scale.setScalar(0.55 + p.t * 1.15);
        (p.mesh.material as THREE.MeshStandardMaterial).opacity = (1 - p.t) * 0.5;
      });
      this.world.festivalLanterns.forEach((l, i) => {
        l.position.y = -0.68 + Math.sin(this.elapsed * 1.5 + i) * 0.1;
      });
      this.state.animals.forEach((a) => {
        const rig = this.animalRigs.get(a.id);
        if (rig) rig.update(this.elapsed, a.produceReady);
      });
      this.world.plotMeshes.forEach((pm) => {
        const sp = pm.propGroup.getObjectByName('ready-sparkle');
        if (sp) {
          sp.rotation.y = this.elapsed * 2.5;
          sp.position.y = (sp.position.y > 1.1 ? 1.28 : 0.95) + Math.sin(this.elapsed * 4.5) * 0.08;
        }
      });
    } else if (this.zone === 'town') {
      this.textures.water.offset.x += dt * 0.035;
      this.textures.water.offset.y += dt * 0.022;
      this.textures.waterNormal.offset.x -= dt * 0.024;
      this.textures.waterNormal.offset.y += dt * 0.031;
      this.townZone.foamRing.scale.setScalar(1 + Math.sin(this.elapsed * 1.4) * 0.015);
      const isFest = getFestivalForDay(this.state.day) !== null;
      for (const id of NPC_ORDER) {
        const stop = getNpcScheduleTarget(id, this.state.timeMinutes, this.state.weather, isFest, this.state.day);
        const rig = this.getNpcRig(id);
        rig.update(dt, this.elapsed, stop.activity, stop.x, stop.z, stop.faceY ?? 0, this.player.root.position);
      }

      // Ambient persona speech bubbles projected cleanly above NPC heads
      if (!this.paused && this.started) {
        if (this.activeBubble) {
          this.activeBubble.ttl -= dt;
          if (this.activeBubble.ttl <= 0) {
            this.activeBubble = null;
            this.bubbleCooldown = 2.4;
            this.cb.onNpcBubbles([]);
          } else {
            const rig = this.getNpcRig(this.activeBubble.npcId);
            const proj = new THREE.Vector3(rig.root.position.x, 1.98, rig.root.position.z).project(this.camera);
            if (proj.z < 1 && Math.abs(proj.x) < 0.96 && Math.abs(proj.y) < 0.92) {
              this.cb.onNpcBubbles([
                {
                  npcId: this.activeBubble.npcId,
                  text: this.activeBubble.text,
                  sx: (proj.x * 0.5 + 0.5) * window.innerWidth,
                  sy: (-proj.y * 0.5 + 0.5) * window.innerHeight,
                },
              ]);
            } else {
              this.cb.onNpcBubbles([]);
            }
          }
        } else {
          this.bubbleCooldown -= dt;
          if (this.bubbleCooldown <= 0) {
            const npcId = NPC_ORDER[this.bubbleCursor % NPC_ORDER.length];
            this.bubbleCursor++;
            const stop = getNpcScheduleTarget(npcId, this.state.timeMinutes, this.state.weather, isFest, this.state.day);
            const line = stop.bubbles[Math.floor(Math.random() * stop.bubbles.length)];
            this.activeBubble = { npcId, text: line, ttl: 3.4 };
          }
        }
      } else {
        this.cb.onNpcBubbles([]);
      }

      this.townZone.diveBuoy.position.y = -0.58 + Math.sin(this.elapsed * 2.1) * 0.08;
      this.townZone.palms.forEach((p, i) => {
        p.rotation.z = Math.sin(this.elapsed * 1.1 + i * 0.9) * 0.03;
      });
      this.townZone.fountainDrops.forEach((d, i) => {
        const t = (this.elapsed * 1.15 + i / this.townZone.fountainDrops.length) % 1;
        const a = (i / this.townZone.fountainDrops.length) * Math.PI * 2;
        const rad = t * 1.15;
        d.position.set(Math.cos(a) * rad, 1.38 + Math.sin(t * Math.PI) * 0.72 - t * 0.95, Math.sin(a) * rad);
      });
    } else if (this.zone === 'plaza') {
      this.textures.water.offset.x += dt * 0.03;
      this.textures.water.offset.y += dt * 0.02;
      this.textures.waterNormal.offset.x -= dt * 0.022;
      this.textures.waterNormal.offset.y += dt * 0.028;
      this.plazaZone.foamRing.scale.setScalar(1 + Math.sin(this.elapsed * 1.4) * 0.014);
      this.plazaZone.palms.forEach((p, i) => {
        p.rotation.z = Math.sin(this.elapsed * 1.1 + i * 0.9) * 0.03;
      });
      const fest = getFestivalForDay(this.state.day);
      const isPlazaFest = fest !== null && fest.kind !== 'swim' && fest.kind !== 'boat' && fest.kind !== 'fishing';
      this.plazaZone.festivalBanner.visible = true;
      NPC_ORDER.forEach((id, i) => {
        const rig = this.plazaZone.npcs[id];
        rig.root.visible = true;
        rig.update(
          dt,
          this.elapsed + i * 0.4,
          isPlazaFest ? 'festival' : 'fountain',
          rig.root.position.x,
          rig.root.position.z,
          0,
          this.player.root.position
        );
      });
    } else if (this.zone === 'beach') {
      this.textures.water.offset.x += dt * 0.042;
      this.textures.water.offset.y += dt * 0.026;
      this.textures.waterNormal.offset.x -= dt * 0.028;
      this.textures.waterNormal.offset.y += dt * 0.036;
      this.beachZone.foamRing.scale.setScalar(1 + Math.sin(this.elapsed * 1.6) * 0.016);
      this.beachZone.surfWave.position.z = 2.35 + Math.sin(this.elapsed * 1.7) * 0.42;
      (this.beachZone.surfWave.material as THREE.MeshBasicMaterial).opacity = 0.56 + Math.sin(this.elapsed * 1.7) * 0.2;
      this.beachZone.buoys.forEach((b, i) => {
        b.position.y = -0.42 + Math.sin(this.elapsed * 2.2 + i * 0.7) * 0.08;
      });
      this.beachZone.palms.forEach((p, i) => {
        p.rotation.z = Math.sin(this.elapsed * 1.2 + i * 0.8) * 0.038;
      });
      this.beachZone.fireGlow.intensity = 1.25 + Math.sin(this.elapsed * 8.5) * 0.25;
      const festKind = getFestivalForDay(this.state.day)?.kind;
      const isBeachFest = festKind === 'swim' || festKind === 'boat';
      NPC_ORDER.forEach((id, i) => {
        const rig = this.beachZone.npcs[id];
        // Maya, Raka & Nando hang out at the beach; everyone joins on Festival Renang / Balap Perahu!
        rig.root.visible = isBeachFest || id === 'maya' || id === 'raka' || id === 'nando';
        if (rig.root.visible) {
          rig.update(
            dt,
            this.elapsed + i * 0.5,
            isBeachFest ? 'festival' : 'pier_watch',
            rig.root.position.x,
            rig.root.position.z,
            0,
            this.player.root.position
          );
        }
      });
    } else if (this.zone === 'mine') {
      if (this.activeBubble) {
        this.activeBubble = null;
        this.cb.onNpcBubbles([]);
      }
      this.mineZone.torches.forEach((t, i) => {
        t.intensity = 1.9 + Math.sin(this.elapsed * 8 + i * 2) * 0.35;
      });
      this.mineZone.crystals.forEach((c, i) => {
        c.rotation.y = Math.sin(this.elapsed * 0.8 + i) * 0.05;
      });
    } else if (this.zone === 'reef') {
      this.reefZone.kelpBlades.forEach((k, i) => {
        k.rotation.z = Math.sin(this.elapsed * 1.8 + i) * 0.14;
      });
      this.reefZone.fishSchools.forEach((f) => {
        f.angle += dt * f.speed;
        f.group.position.set(
          Math.cos(f.angle) * f.radius,
          f.y + Math.sin(this.elapsed * 2 + f.angle) * 0.25,
          Math.sin(f.angle) * f.radius
        );
        f.group.rotation.y = -f.angle;
      });
      const attr = this.reefZone.bubbles.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) + dt * 1.3;
        if (y > 8) y = 0.2;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    } else if (this.isInteriorZone()) {
      if (this.activeBubble) {
        this.activeBubble = null;
        this.cb.onNpcBubbles([]);
      }
      if (this.zone === 'home_interior') {
        this.homeInterior.tvScreenMat.emissiveIntensity = 0.72 + Math.sin(this.elapsed * 2.4) * 0.14;
        this.homeInterior.bathWater.position.y = 0.66 + Math.sin(this.elapsed * 2.1) * 0.012;
        this.homeInterior.potSteam.forEach((s, i) => {
          const cycle = (this.elapsed * 0.75 + i * 0.33) % 1;
          s.position.set(
            -0.1 + Math.sin(this.elapsed * 2.2 + i * 1.7) * 0.06,
            1.36 + cycle * 0.85,
            -0.55 + Math.cos(this.elapsed * 1.9 + i) * 0.04
          );
          const sc = 0.72 + cycle * 0.85;
          s.scale.setScalar(sc);
          (s.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.55 * (1 - cycle));
        });
        if (this.state.spouseId) {
          this.homeInterior.spouseRigs[this.state.spouseId].update(
            dt,
            this.elapsed,
            'festival',
            HOME_POIS.spouse.x,
            HOME_POIS.spouse.z,
            0,
            this.player.root.position
          );
        }
      } else if (this.zone === 'sari_interior') {
        this.sariInterior.npc.update(dt, this.elapsed, 'shop', SHOP_INTERIOR_POIS.npc.x, SHOP_INTERIOR_POIS.npc.z, 0, this.player.root.position);
      } else if (this.zone === 'budi_interior') {
        this.budiInterior.npc.update(dt, this.elapsed, 'forge', SHOP_INTERIOR_POIS.npc.x, SHOP_INTERIOR_POIS.npc.z, 0, this.player.root.position);
        if (this.budiInterior.extraLight) {
          this.budiInterior.extraLight.intensity = 1.7 + Math.sin(this.elapsed * 9.5) * 0.28 + Math.cos(this.elapsed * 15) * 0.12;
        }
      } else if (this.zone === 'cafe_interior') {
        this.cafeInterior.npc.update(dt, this.elapsed, 'barista', SHOP_INTERIOR_POIS.npc.x, SHOP_INTERIOR_POIS.npc.z, 0, this.player.root.position);
      } else if (this.zone === 'maya_interior') {
        this.mayaInterior.npc.update(dt, this.elapsed, 'research', SHOP_INTERIOR_POIS.npc.x, SHOP_INTERIOR_POIS.npc.z, 0, this.player.root.position);
        if (this.mayaInterior.fish) {
          this.mayaInterior.fish.forEach((f, i) => {
            f.position.x = Math.sin(this.elapsed * (0.55 + i * 0.12) + i * 1.8) * 1.55;
            f.position.y = 2.4 + Math.sin(this.elapsed * 2.1 + i) * 0.16 + (i % 2) * 0.22;
          });
        }
      }
    }

    // Shared ambient weather & seasonal atmosphere particles (island & town)
    if (this.rainPoints.visible) {
      const attr = this.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) - dt * 16;
        if (y < -0.5) y = 17;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }
    if (this.world.seasonParticles.visible) {
      const season = getSeasonName(this.state.day);
      const attr = this.world.seasonParticles.geometry.getAttribute('position') as THREE.BufferAttribute;
      const fallRate = season === 'Hujan' ? 4.2 : season === 'Gugur' ? 1.15 : season === 'Semi' ? 0.85 : 0.25;
      const driftRate = season === 'Panas' ? 0.35 : 0.95;
      for (let i = 0; i < attr.count; i++) {
        let x = attr.getX(i) + Math.sin(this.elapsed * 0.9 + i * 0.7) * dt * driftRate;
        let y = attr.getY(i) - dt * fallRate;
        if (y < 0.2) y = 10.5;
        if (x > 14.5) x = -14.5;
        else if (x < -14.5) x = 14.5;
        attr.setX(i, x);
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }
    if ((this.world.fireflies.material as THREE.PointsMaterial).opacity > 0.02) {
      this.world.fireflies.position.y = Math.sin(this.elapsed * 1.1) * 0.28;
    }

    // Burst particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.scale.multiplyScalar(0.95);
    }

    if (!this.started) {
      const orbitAngle = this.elapsed * 0.13;
      this.camera.position.set(Math.sin(orbitAngle) * 21, 12.2, Math.cos(orbitAngle) * 21);
      this.camera.lookAt(0, 0.5, 0.8);
      this.player.update(dt, false, this.elapsed);
    } else {
      if (!this.paused) {
        this.updatePlayerMovement(dt);
        this.updateClock(dt);
        if (this.zone === 'island') this.updateFishing(dt);
      } else {
        this.player.update(dt, false, this.elapsed);
      }

      this.cameraYaw = THREE.MathUtils.lerp(this.cameraYaw, this.targetCameraYaw, Math.min(1, dt * 5));
      const target = this.player.root.position;
      if (this.isInteriorZone()) {
        const desiredCam = new THREE.Vector3(target.x * 0.28, 8.2, 10.6);
        this.camera.position.lerp(desiredCam, Math.min(1, dt * 6));
        this.camera.lookAt(target.x * 0.28, 0.55, -0.3);
      } else if (this.zone === 'plaza') {
        const dist = 20.2;
        const offsetX = Math.sin(this.cameraYaw) * dist;
        const offsetZ = Math.cos(this.cameraYaw) * dist * 0.85;
        const desiredCam = new THREE.Vector3(target.x * 0.45 + offsetX * 0.52, dist * 0.78, target.z * 0.5 + offsetZ);
        this.camera.position.lerp(desiredCam, Math.min(1, dt * 6));
        this.camera.lookAt(target.x * 0.38, 0.45, target.z * 0.45 - 0.3);
      } else if (this.zone === 'beach') {
        const dist = 21.0;
        const offsetX = Math.sin(this.cameraYaw) * dist;
        const offsetZ = Math.cos(this.cameraYaw) * dist * 0.88;
        const desiredCam = new THREE.Vector3(target.x * 0.45 + offsetX * 0.5, dist * 0.76, target.z * 0.45 + offsetZ + 1.8);
        this.camera.position.lerp(desiredCam, Math.min(1, dt * 6));
        this.camera.lookAt(target.x * 0.42, 0.25, Math.max(0.6, target.z * 0.5 + 1.8));
      } else {
        const dist = this.zone === 'island' ? this.cameraDistance : this.zone === 'town' ? 17.5 : 13.0;
        const offsetX = Math.sin(this.cameraYaw) * dist;
        const offsetZ = Math.cos(this.cameraYaw) * dist * 0.85;
        const desiredCam = new THREE.Vector3(target.x + offsetX * 0.55, dist * 0.78, target.z + offsetZ);
        this.camera.position.lerp(desiredCam, Math.min(1, dt * 6));
        this.camera.lookAt(target.x * 0.72, 0.4, target.z * 0.78 + 0.5);
      }

      if (this.zone === 'island') {
        const tPlot = this.getTargetedPlot();
        if (tPlot && !this.paused && this.fishingPhase === 'idle') {
          const w = gridToWorld(tPlot.gx, tPlot.gz);
          this.reticle.position.set(w.x, 0.14, w.z);
          this.reticle.visible = true;
          this.reticle.scale.setScalar(1 + Math.sin(this.elapsed * 6) * 0.05);
          (this.reticle.material as THREE.MeshBasicMaterial).color.setHex(
            tPlot.ready ? 0x6dff8c : this.hoveredTarget?.gx === tPlot.gx ? 0xffffff : 0xffe566
          );
        } else {
          this.reticle.visible = false;
        }
      }

      this.hudSyncTimer += dt;
      if (this.hudSyncTimer > 0.15) {
        this.hudSyncTimer = 0;
        this.emitHud();
      }
    }

    sharedWindUniform.value = this.elapsed;
    this.postProcess.update(dt);
    this.postProcess.render();
  };

  private updatePlayerMovement(dt: number): void {
    if (this.fishingPhase !== 'idle') {
      this.player.update(dt, false, this.elapsed);
      return;
    }

    let ix = this.joyVec.x;
    let iy = this.joyVec.y;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

    let moving = false;
    const speed = this.zone === 'reef' ? 4.6 : 5.6;

    if (Math.abs(ix) > 0.05 || Math.abs(iy) > 0.05) {
      this.moveTarget = null;
      this.pendingInteract = null;
      this.pendingRadius = 0.35;
      const len = Math.hypot(ix, iy);
      const nx = ix / Math.max(1, len);
      const ny = iy / Math.max(1, len);
      const cos = Math.cos(this.cameraYaw * 0.55);
      const sin = Math.sin(this.cameraYaw * 0.55);
      const wx = nx * cos + ny * sin;
      const wz = -nx * sin + ny * cos;

      this.player.root.position.x += wx * speed * dt;
      this.player.root.position.z += wz * speed * dt;
      this.player.root.rotation.y = this.lerpAngle(this.player.root.rotation.y, Math.atan2(wx, wz), dt * 14);
      moving = true;
    } else if (this.moveTarget) {
      const dx = this.moveTarget.x - this.player.root.position.x;
      const dz = this.moveTarget.z - this.player.root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > this.pendingRadius) {
        const step = Math.min(dist, speed * dt);
        this.player.root.position.x += (dx / dist) * step;
        this.player.root.position.z += (dz / dist) * step;
        this.player.root.rotation.y = this.lerpAngle(this.player.root.rotation.y, Math.atan2(dx, dz), dt * 14);
        moving = true;
      } else {
        this.moveTarget = null;
        this.pendingRadius = 0.35;
        if (this.pendingInteract) {
          const fn = this.pendingInteract;
          this.pendingInteract = null;
          fn();
        }
      }
    }

    this.clampToBounds(this.player.root.position);
    if (this.zonePortalCooldown > 0) {
      this.zonePortalCooldown = Math.max(0, this.zonePortalCooldown - dt);
    } else if (moving && !this.transitioning) {
      this.checkSeamlessZonePortals();
    }
    this.player.update(dt, moving, this.elapsed);
  }

  private checkSeamlessZonePortals(): void {
    const pos = this.player.root.position;
    if (this.zone === 'island') {
      if (pos.x >= 12.6 && Math.abs(pos.z - 1.0) < 1.35) {
        this.enterZone('town');
      }
      return;
    }
    if (this.zone === 'town') {
      if (pos.x <= -11.9 && Math.abs(pos.z - 1.0) < 1.35) {
        this.enterZone('island');
      } else if (pos.x >= 12.4 && Math.abs(pos.z - 1.0) < 1.35) {
        this.enterZone('plaza');
      } else if (pos.z >= 8.2 && Math.abs(pos.x) < 1.35) {
        this.enterZone('beach');
      } else if (pos.z <= -6.85 && Math.abs(pos.x) < 1.15) {
        this.enterZone('mine');
      } else if (pos.z >= 9.4 && Math.abs(pos.x - -7.0) < 1.05) {
        this.enterZone('reef');
      }
      return;
    }
    if (this.zone === 'plaza') {
      if (pos.x <= -10.4 && Math.abs(pos.z - 0.8) < 1.35) {
        this.enterZone('town');
      }
      return;
    }
    if (this.zone === 'beach') {
      if (pos.z <= -6.55 && Math.abs(pos.x) < 1.35) {
        this.enterZone('town');
      }
      return;
    }
    if (this.zone === 'mine') {
      if (Math.hypot(pos.x - MINE_POIS.exitLadder.x, pos.z - MINE_POIS.exitLadder.z) < 1.08) {
        this.enterZone('town');
      } else if (
        this.state.mineFloor < 5 &&
        Math.hypot(pos.x - MINE_POIS.downLadder.x, pos.z - MINE_POIS.downLadder.z) < 1.12
      ) {
        this.descendMineFloor();
      }
      return;
    }
    if (this.zone === 'reef') {
      if (Math.hypot(pos.x - REEF_POIS.surfaceBuoy.x, pos.z - REEF_POIS.surfaceBuoy.z) < 1.12) {
        this.enterZone('town');
      }
      return;
    }
    if (this.zone === 'home_interior') {
      if (pos.z >= 2.85 && Math.abs(pos.x) < 0.95) {
        this.enterZone('island');
      }
      return;
    }
    if (
      this.zone === 'sari_interior' ||
      this.zone === 'budi_interior' ||
      this.zone === 'cafe_interior' ||
      this.zone === 'maya_interior'
    ) {
      if (pos.z >= 2.65 && Math.abs(pos.x) < 0.95) {
        this.enterZone('town');
      }
    }
  }

  private updateClock(dt: number): void {
    this.timeAccum += dt;
    if (this.timeAccum >= 7.5) {
      this.timeAccum = 0;
      this.state.timeMinutes += 10;
      if (this.state.timeMinutes >= 23 * 60 + 50) this.state.timeMinutes = 23 * 60 + 50;
      if (this.zone === 'island' || this.zone === 'town' || this.zone === 'plaza' || this.zone === 'beach') {
        this.updateAtmosphere();
      }
    }
  }

  private updateFishing(dt: number): void {
    if (this.fishingPhase === 'waiting') {
      this.bobberMesh.position.y = -0.78 + Math.sin(this.elapsed * 4) * 0.04;
      this.fishingTimer -= dt;
      if (this.fishingTimer <= 0) {
        this.fishingPhase = 'bite';
        this.fishingWindow = 2.6;
        this.audio.playBite();
        this.spawnBurst(this.bobberMesh.position.x, -0.6, this.bobberMesh.position.z, 0xffffff, 10, 3.0);
        this.emitHud();
      }
    } else if (this.fishingPhase === 'bite') {
      this.bobberMesh.position.y = -0.92 + Math.sin(this.elapsed * 26) * 0.09;
      this.fishingWindow -= dt;
      if (this.fishingWindow <= 0) {
        this.fishingPhase = 'idle';
        this.bobberMesh.visible = false;
        this.audio.playError();
        this.cb.onToast('Yah, ikannya lepas! Coba lempar pancing lagi.', 'info');
        this.emitHud();
      }
    }
  }

  private lerpAngle(a: number, b: number, t: number): number {
    let diff = b - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * Math.min(1, t);
  }

  private emitHud(): void {
    let shippedCount = 0;
    let shippedValue = 0;
    (Object.keys(this.state.shippedToday) as ItemId[]).forEach((id) => {
      const q = this.state.shippedToday[id];
      shippedCount += q;
      shippedValue += q * getEffectiveSellPrice(id, this.state.day, true);
    });
    const currentFestival = getFestivalForDay(this.state.day);
    const nextFest = getNextFestival(this.state.day);
    const reefHealthPct =
      this.state.reefTrashTotal > 0 ? Math.round((this.state.reefTrashCleared / this.state.reefTrashTotal) * 100) : 100;
    const seasonDay = getSeasonDay(this.state.day);
    const todayBirthdayNpc = NPC_ORDER.find((id) => NPC_BIRTHDAYS[id].seasonDay === seasonDay) ?? null;
    const trend = getMarketTrendForDay(this.state.day, currentFestival?.kind === 'market');
    const availableHeartEventNpcIds = NPC_HEART_EVENTS.filter(
      (ev) => this.state.npcHearts[ev.npcId] >= ev.minHearts && !this.state.completedEvents.includes(ev.id)
    ).map((ev) => ev.npcId);

    this.cb.onHudUpdate({
      started: this.started,
      zone: this.zone,
      mineFloor: this.state.mineFloor,
      reefHealthPct,
      day: this.state.day,
      seasonDay,
      seasonName: getSeasonName(this.state.day),
      timeText: formatTime(this.state.timeMinutes),
      weather: this.state.weather,
      gold: this.state.gold,
      stamina: this.state.stamina,
      maxStamina: this.state.maxStamina,
      waterLevel: this.state.waterLevel,
      waterMax: this.state.waterMax,
      waterUpgraded: this.state.waterUpgraded,
      hoeUpgraded: this.state.hoeUpgraded,
      pickaxeUpgraded: this.state.pickaxeUpgraded,
      houseLevel: this.state.houseLevel,
      selectedTool: this.state.selectedTool,
      selectedSeed: this.state.selectedSeed,
      seeds: { ...this.state.seeds },
      items: { ...this.state.items },
      fridgeItems: { ...this.state.fridgeItems },
      cabinetItems: { ...this.state.cabinetItems },
      bathedToday: this.state.bathedDay === this.state.day,
      hasBouquet: this.state.hasBouquet,
      hasBlueFeather: this.state.hasBlueFeather,
      datingNpcId: this.state.datingNpcId,
      spouseId: this.state.spouseId,
      weddingDay: this.state.weddingDay,
      spouseGiftToday: this.state.spouseGiftDay === this.state.day,
      animals: this.state.animals.map((a) => ({ ...a })),
      decorations: [...this.state.decorations],
      npcHearts: { ...this.state.npcHearts },
      npcGiftedDay: { ...this.state.npcGiftedDay },
      currentFestival,
      festivalClaimed: currentFestival ? this.state.festivalClaimedDays.includes(this.state.day) : false,
      nextFestivalDay: nextFest.targetDay,
      nextFestivalName: nextFest.festival.name,
      marketTrendLabel: trend.label,
      todayBirthdayNpc,
      completedEvents: [...this.state.completedEvents],
      availableHeartEventNpcIds,
      minigameBest: { ...this.state.minigameBest },
      shippedTodayCount: shippedCount,
      shippedTodayValue: shippedValue,
      context: this.getContextPrompt(),
      audioEnabled: this.audio.isEnabled(),
      fishingPhase: this.fishingPhase,
      fishingProgress: this.fishingPhase === 'bite' ? Math.max(0, this.fishingWindow / 2.6) : 0,
      totalHarvested: this.state.totalHarvested,
      fishCaught: this.state.fishCaught,
      totalEarnedAllTime: this.state.totalEarnedAllTime,
    });
  }

  private loadSave(): SaveData | null {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      if (!parsed || !Array.isArray(parsed.plots)) return null;
      const base = createInitialSave();
      return {
        ...base,
        ...parsed,
        seeds: { ...base.seeds, ...parsed.seeds },
        items: { ...createEmptyItems(), ...parsed.items },
        fridgeItems: { ...createEmptyItems(), ...parsed.fridgeItems },
        cabinetItems: { ...createEmptyItems(), ...parsed.cabinetItems },
        bathedDay: Number(parsed.bathedDay) || 0,
        tomorrowWeather: parsed.tomorrowWeather === 'rainy' ? 'rainy' : 'sunny',
        hasBouquet: Boolean(parsed.hasBouquet),
        hasBlueFeather: Boolean(parsed.hasBlueFeather),
        datingNpcId: parsed.datingNpcId ?? null,
        spouseId: parsed.spouseId ?? null,
        weddingDay: Number(parsed.weddingDay) || 0,
        spouseGiftDay: Number(parsed.spouseGiftDay) || 0,
        shippedToday: { ...createEmptyItems(), ...parsed.shippedToday },
        animals: Array.isArray(parsed.animals) && parsed.animals.length > 0 ? parsed.animals : createInitialAnimals(),
        forages: Array.isArray(parsed.forages)
          ? [
              ...parsed.forages,
              ...createInitialForages().filter((df) => !parsed.forages!.some((pf) => pf.id === df.id)),
            ]
          : createInitialForages(),
        decorations: Array.isArray(parsed.decorations) ? parsed.decorations : [],
        npcHearts: { ...base.npcHearts, ...parsed.npcHearts },
        npcTalkedDay: { ...base.npcTalkedDay, ...parsed.npcTalkedDay },
        npcGiftedDay: { ...base.npcGiftedDay, ...parsed.npcGiftedDay },
        festivalClaimedDays: Array.isArray(parsed.festivalClaimedDays) ? parsed.festivalClaimedDays : [],
        completedEvents: Array.isArray(parsed.completedEvents) ? parsed.completedEvents : [],
        reefRewardClaimed: Boolean(parsed.reefRewardClaimed),
        minigameBest: parsed.minigameBest && typeof parsed.minigameBest === 'object' ? { ...parsed.minigameBest } : {},
        practiceRewardDays:
          parsed.practiceRewardDays && typeof parsed.practiceRewardDays === 'object' ? { ...parsed.practiceRewardDays } : {},
      };
    } catch {
      return null;
    }
  }

  private persistSave(): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore
    }
  }

  private getActiveRaycastRoot(): THREE.Object3D {
    switch (this.zone) {
      case 'town':
        return this.townZone.group;
      case 'plaza':
        return this.plazaZone.group;
      case 'beach':
        return this.beachZone.group;
      case 'mine':
        return this.mineZone.group;
      case 'reef':
        return this.reefZone.group;
      case 'home_interior':
        return this.homeInterior.group;
      case 'sari_interior':
        return this.sariInterior.group;
      case 'budi_interior':
        return this.budiInterior.group;
      case 'cafe_interior':
        return this.cafeInterior.group;
      case 'maya_interior':
        return this.mayaInterior.group;
      default:
        return this.world.islandGroup;
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.started || this.paused) return;
      this.audio.unlock();
      if (e.button === 2) return;

      if (this.fishingPhase === 'bite') {
        this.completeFishingCatch();
        return;
      }

      const rect = this.canvas.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);

      const hits = this.raycaster.intersectObjects(this.getActiveRaycastRoot().children, true);
      const interactive = hits.find((h) => h.object.userData && h.object.userData.kind);

      if (interactive) {
        const data = interactive.object.userData as {
          kind: string;
          gx?: number;
          gz?: number;
          forageId?: string;
          animalId?: string;
          npcId?: NpcId;
          nodeId?: string;
        };

        if (this.zone === 'home_interior') {
          if (data.kind === 'exit_interior') {
            this.moveTarget = new THREE.Vector3(HOME_POIS.exitDoor.x, 0, HOME_POIS.exitDoor.z - 0.35);
            this.pendingInteract = () => this.enterZone('island');
            return;
          }
          if (data.kind === 'bed') {
            this.moveTarget = new THREE.Vector3(-1.6, 0, -1.4);
            this.pendingInteract = () => this.sleepToNextDay();
            return;
          }
          if (data.kind === 'tv') {
            this.moveTarget = new THREE.Vector3(-0.35, 0, -1.8);
            this.pendingInteract = () => {
              this.audio.playClick();
              this.cb.onOpenHomeStation('tv');
            };
            return;
          }
          if (data.kind === 'fridge' && this.state.houseLevel >= 2) {
            this.moveTarget = new THREE.Vector3(3.1, 0, -1.55);
            this.pendingInteract = () => {
              this.audio.playClick();
              this.cb.onOpenHomeStation('fridge');
            };
            return;
          }
          if (data.kind === 'bath' && this.state.houseLevel >= 2) {
            this.moveTarget = new THREE.Vector3(-1.7, 0, 1.3);
            this.pendingInteract = () => this.useBath();
            return;
          }
          if (data.kind === 'kitchen' && this.state.houseLevel >= 3) {
            this.moveTarget = new THREE.Vector3(2.3, 0, 0.75);
            this.pendingInteract = () => {
              this.audio.playClick();
              this.cb.onOpenHomeStation('kitchen');
            };
            return;
          }
          if (data.kind === 'cabinet' && this.state.houseLevel >= 3) {
            this.moveTarget = new THREE.Vector3(1.65, 0, -1.85);
            this.pendingInteract = () => {
              this.audio.playClick();
              this.cb.onOpenHomeStation('cabinet');
            };
            return;
          }
          if (data.kind === 'spouse' && this.state.spouseId) {
            this.moveTarget = new THREE.Vector3(HOME_POIS.spouse.x - 0.1, 0, HOME_POIS.spouse.z + 1.0);
            this.pendingRadius = 1.4;
            this.pendingInteract = () => {
              if (this.state.spouseId) this.interactWithNpc(this.state.spouseId);
            };
            return;
          }
        }

        if (
          this.zone === 'sari_interior' ||
          this.zone === 'budi_interior' ||
          this.zone === 'cafe_interior' ||
          this.zone === 'maya_interior'
        ) {
          if (data.kind === 'exit_interior') {
            this.moveTarget = new THREE.Vector3(SHOP_INTERIOR_POIS.exitDoor.x, 0, SHOP_INTERIOR_POIS.exitDoor.z - 0.35);
            this.pendingInteract = () => this.enterZone('town');
            return;
          }
          if (data.kind === 'shop' || data.kind === 'cafe' || data.kind === 'npc') {
            this.moveTarget = new THREE.Vector3(0, 0, 0.3);
            const targetNpc: NpcId =
              this.zone === 'sari_interior'
                ? 'sari'
                : this.zone === 'budi_interior'
                  ? 'budi'
                  : this.zone === 'cafe_interior'
                    ? 'raka'
                    : 'maya';
            this.pendingInteract = () => this.interactWithNpc(targetNpc);
            return;
          }
        }

        if (this.zone === 'plaza') {
          if (data.kind === 'town_exit') {
            this.moveTarget = PLAZA_POIS.westGate.clone();
            this.pendingRadius = 1.6;
            this.pendingInteract = () => this.enterZone('town');
            return;
          }
          if (data.kind === 'festival_stage') {
            const tx = PLAZA_POIS.stage.x;
            const tz = PLAZA_POIS.stage.z + 1.0;
            if (Math.hypot(this.player.root.position.x - tx, this.player.root.position.z - tz) < 3.6) {
              this.audio.playClick();
              this.openPlazaStageEvent();
            } else {
              this.moveTarget = new THREE.Vector3(tx, 0, tz);
              this.pendingRadius = 2.0;
              this.pendingInteract = () => {
                this.audio.playClick();
                this.openPlazaStageEvent();
              };
            }
            return;
          }
          if (data.kind === 'npc' && data.npcId) {
            const p = this.plazaZone.npcs[data.npcId].root.position;
            this.moveTarget = new THREE.Vector3(p.x, 0, p.z + 1.1);
            this.pendingRadius = 1.4;
            this.pendingInteract = () => this.interactWithNpc(data.npcId!);
            return;
          }
        }

        if (this.zone === 'beach') {
          if (data.kind === 'town_exit') {
            this.moveTarget = BEACH_POIS.northGate.clone();
            this.pendingRadius = 1.6;
            this.pendingInteract = () => this.enterZone('town');
            return;
          }
          if (data.kind === 'swim_start') {
            const tx = BEACH_POIS.swimStart.x;
            const tz = BEACH_POIS.swimStart.z - 0.5;
            if (Math.hypot(this.player.root.position.x - tx, this.player.root.position.z - tz) < 3.4) {
              this.audio.playClick();
              this.openBeachSwimEvent();
            } else {
              this.moveTarget = new THREE.Vector3(tx, 0, tz);
              this.pendingRadius = 2.0;
              this.pendingInteract = () => {
                this.audio.playClick();
                this.openBeachSwimEvent();
              };
            }
            return;
          }
          if (data.kind === 'npc' && data.npcId) {
            const p = this.beachZone.npcs[data.npcId].root.position;
            this.moveTarget = new THREE.Vector3(p.x, 0, p.z + 1.1);
            this.pendingRadius = 1.4;
            this.pendingInteract = () => this.interactWithNpc(data.npcId!);
            return;
          }
        }

        if (this.zone === 'town') {
          if (data.kind === 'town_exit') {
            this.moveTarget = TOWN_POIS.westBridge.clone();
            this.pendingRadius = 1.6;
            this.pendingInteract = () => this.enterZone('island');
            return;
          }
          if (data.kind === 'plaza_enter') {
            this.moveTarget = TOWN_POIS.eastGate.clone();
            this.pendingRadius = 1.8;
            this.pendingInteract = () => this.enterZone('plaza');
            return;
          }
          if (data.kind === 'beach_enter') {
            this.moveTarget = TOWN_POIS.southBeach.clone();
            this.pendingRadius = 1.8;
            this.pendingInteract = () => this.enterZone('beach');
            return;
          }
          if (data.kind === 'mine_enter') {
            this.moveTarget = new THREE.Vector3(TOWN_POIS.mineEntrance.x, 0, TOWN_POIS.mineEntrance.z + 2.6);
            this.pendingInteract = () => this.enterZone('mine');
            return;
          }
          if (data.kind === 'reef_enter') {
            this.moveTarget = new THREE.Vector3(TOWN_POIS.diveBuoy.x, 0, TOWN_POIS.diveBuoy.z - 1.4);
            this.pendingInteract = () => this.enterZone('reef');
            return;
          }
          if (data.kind === 'shop') {
            const tx = -6.8;
            const tz = -2.35;
            if (Math.hypot(this.player.root.position.x - tx, this.player.root.position.z - tz) < 2.2) {
              this.enterZone('sari_interior');
            } else {
              this.moveTarget = new THREE.Vector3(tx, 0, tz);
              this.pendingRadius = 1.6;
              this.pendingInteract = () => this.enterZone('sari_interior');
            }
            return;
          }
          if (data.kind === 'budi_shop') {
            const tx = 7.2;
            const tz = -2.4;
            if (Math.hypot(this.player.root.position.x - tx, this.player.root.position.z - tz) < 2.4) {
              this.enterZone('budi_interior');
            } else {
              this.moveTarget = new THREE.Vector3(tx, 0, tz);
              this.pendingRadius = 1.8;
              this.pendingInteract = () => this.enterZone('budi_interior');
            }
            return;
          }
          if (data.kind === 'cafe') {
            const tx = 4.6;
            const tz = 2.95;
            if (Math.hypot(this.player.root.position.x - tx, this.player.root.position.z - tz) < 2.2) {
              this.enterZone('cafe_interior');
            } else {
              this.moveTarget = new THREE.Vector3(tx, 0, tz);
              this.pendingRadius = 1.6;
              this.pendingInteract = () => this.enterZone('cafe_interior');
            }
            return;
          }
          if (data.kind === 'maya_hut') {
            const tx = -7.2;
            const tz = 7.6;
            if (Math.hypot(this.player.root.position.x - tx, this.player.root.position.z - tz) < 2.4) {
              this.enterZone('maya_interior');
            } else {
              this.moveTarget = new THREE.Vector3(tx, 0, tz);
              this.pendingRadius = 1.8;
              this.pendingInteract = () => this.enterZone('maya_interior');
            }
            return;
          }
          if (data.kind === 'npc' && data.npcId) {
            const p = this.getNpcRig(data.npcId).root.position;
            this.moveTarget = new THREE.Vector3(p.x, 0, p.z + 1.1);
            this.pendingInteract = () => this.interactWithNpc(data.npcId!);
            return;
          }
        }

        if (this.zone === 'mine') {
          if (data.kind === 'mine_exit') {
            this.moveTarget = MINE_POIS.exitLadder.clone();
            this.pendingInteract = () => this.enterZone('town');
            return;
          }
          if (data.kind === 'mine_down') {
            this.moveTarget = MINE_POIS.downLadder.clone();
            this.pendingInteract = () => this.descendMineFloor();
            return;
          }
          if (data.kind === 'mine_node' && data.nodeId) {
            const n = this.mineNodes.find((x) => x.id === data.nodeId && !x.broken);
            if (n) {
              this.moveTarget = new THREE.Vector3(n.x, 0, n.z + 1.0);
              this.pendingInteract = () => this.hitMineNode(n.id);
            }
            return;
          }
        }

        if (this.zone === 'reef') {
          if (data.kind === 'reef_exit') {
            this.moveTarget = REEF_POIS.surfaceBuoy.clone();
            this.pendingInteract = () => this.enterZone('town');
            return;
          }
          if (data.kind === 'reef_node' && data.nodeId) {
            const n = this.reefNodes.find((x) => x.id === data.nodeId && !x.cleared);
            if (n) {
              this.moveTarget = new THREE.Vector3(n.x, 0, n.z + 0.8);
              this.pendingInteract = () => this.interactReefNode(n.id);
            }
            return;
          }
        }

        if (this.zone === 'island') {
          if (data.kind === 'town_enter') {
            this.moveTarget = POIS.eastBridge.clone();
            this.pendingInteract = () => this.enterZone('town');
            return;
          }
          if (data.kind === 'plot' && data.gx !== undefined && data.gz !== undefined) {
            const wp = gridToWorld(data.gx, data.gz);
            const plot = this.plotMap.get(`${data.gx},${data.gz}`);
            if (!plot) return;
            const dist = Math.hypot(this.player.root.position.x - wp.x, this.player.root.position.z - wp.z);
            if (dist < 2.2) {
              this.player.root.rotation.y = Math.atan2(wp.x - this.player.root.position.x, wp.z - this.player.root.position.z);
              this.interactWithPlot(plot);
            } else {
              this.moveTarget = new THREE.Vector3(wp.x, 0, wp.z);
              this.pendingInteract = () => {
                this.player.root.rotation.y = Math.atan2(wp.x - this.player.root.position.x, wp.z - this.player.root.position.z);
                this.interactWithPlot(plot);
              };
            }
            return;
          }
          if (data.kind === 'animal' && data.animalId) {
            const rig = this.animalRigs.get(data.animalId);
            if (rig) {
              this.moveTarget = new THREE.Vector3(rig.root.position.x, 0, rig.root.position.z + 0.8);
              this.pendingInteract = () => this.interactWithAnimal(data.animalId!);
            }
            return;
          }
          if (data.kind === 'feed_trough') {
            this.moveTarget = new THREE.Vector3(POIS.feedTrough.x + 1.0, 0, POIS.feedTrough.z + 0.6);
            this.pendingInteract = () => this.feedAllAnimals();
            return;
          }
          if (data.kind === 'forage' && data.forageId) {
            const f = this.state.forages.find((x) => x.id === data.forageId && !x.collected);
            if (f) {
              this.moveTarget = new THREE.Vector3(f.x, 0, f.z);
              this.pendingInteract = () => this.collectForage(f.id);
            }
            return;
          }
          if (data.kind === 'bin') {
            this.moveTarget = new THREE.Vector3(POIS.shippingBin.x, 0, POIS.shippingBin.z + 1.4);
            this.pendingInteract = () => this.shipAllInventory();
            return;
          }
          if (data.kind === 'well') {
            this.moveTarget = new THREE.Vector3(POIS.well.x + 1.5, 0, POIS.well.z + 0.8);
            this.pendingInteract = () => this.refillWateringCan();
            return;
          }
          if (data.kind === 'house') {
            const tx = POIS.houseDoor.x;
            const tz = POIS.houseDoor.z + 0.6;
            if (Math.hypot(this.player.root.position.x - tx, this.player.root.position.z - tz) < 2.2) {
              this.enterZone('home_interior');
            } else {
              this.moveTarget = new THREE.Vector3(tx, 0, tz);
              this.pendingRadius = 1.6;
              this.pendingInteract = () => this.enterZone('home_interior');
            }
            return;
          }
          if (data.kind === 'fish') {
            this.moveTarget = new THREE.Vector3(0, 0, 14.8);
            this.pendingInteract = () => {
              this.selectTool('rod');
              this.startFishing();
            };
            return;
          }
        }
      }

      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const pt = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(plane, pt)) {
        this.clampToBounds(pt);
        this.moveTarget = pt;
        this.pendingInteract = null;
        this.pendingRadius = 0.35;
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.started || this.paused) return;
      const rect = this.canvas.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.raycaster.intersectObjects(this.getActiveRaycastRoot().children, true);
      const interactive = hits.find((h) => h.object.userData && h.object.userData.kind);
      this.hoveredTarget = interactive ? (interactive.object.userData as { kind: string; gx?: number; gz?: number }) : null;
      this.canvas.style.cursor = interactive ? 'pointer' : 'default';
    });

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.started) return;
        this.cameraDistance = THREE.MathUtils.clamp(this.cameraDistance + e.deltaY * 0.008, 10.5, 24);
      },
      { passive: true }
    );
  }

  private handleResize = (): void => {
    this.camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.postProcess.setSize(window.innerWidth, window.innerHeight);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat && (e.code === 'Space' || e.code === 'KeyE')) return;
    this.keys.add(e.code);
    if (!this.started) {
      if (e.code === 'Enter' || e.code === 'Space') this.startGame(false);
      return;
    }
    if (this.paused) return;

    const toolKeys: Record<string, ToolId> = {
      Digit1: 'hoe',
      Digit2: 'water',
      Digit3: 'seed',
      Digit4: 'hammer',
      Digit5: 'axe',
      Digit6: 'hand',
      Digit7: 'rod',
    };
    if (toolKeys[e.code]) this.selectTool(toolKeys[e.code]);
    else if (e.code === 'Space' || e.code === 'KeyE') {
      e.preventDefault();
      this.triggerPrimaryAction();
    } else if (e.code === 'KeyQ' || e.code === 'Tab') {
      e.preventDefault();
      this.cycleSeed();
    } else if (e.code === 'KeyC') this.cycleCameraAngle();
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };
}
