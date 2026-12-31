export type CropId = 'turnip' | 'lettuce' | 'strawberry' | 'pineapple';

export type ItemId =
  | CropId
  | 'wood'
  | 'stone'
  | 'shell'
  | 'coconut'
  | 'fish_reef'
  | 'fish_gold'
  | 'shrimp'
  | 'egg'
  | 'milk'
  | 'iron_ore'
  | 'gold_ore'
  | 'crystal'
  | 'kelp'
  | 'pearl'
  | 'starfish';

export type ToolId =
  | 'hoe'
  | 'water'
  | 'seed'
  | 'hammer'
  | 'axe'
  | 'hand'
  | 'rod';

export type ZoneId =
  | 'island'
  | 'town'
  | 'plaza'
  | 'beach'
  | 'mine'
  | 'reef'
  | 'home_interior'
  | 'sari_interior'
  | 'budi_interior'
  | 'cafe_interior'
  | 'maya_interior';

export type NpcId = 'sari' | 'budi' | 'maya' | 'raka' | 'dewi' | 'nando';

export type AnimalKind = 'chicken' | 'cow';

export type DecorationId =
  | 'tiki_lantern'
  | 'flower_arch'
  | 'bench'
  | 'lotus_pond'
  | 'turtle_statue'
  | 'palm_hammock';

export type WeatherKind = 'sunny' | 'rainy';

export type PlotObstacle = 'none' | 'weed' | 'stone' | 'twig';

export interface CropDef {
  id: CropId;
  name: string;
  seedPrice: number;
  sellPrice: number;
  growDays: number;
  regrowDays?: number;
  accentHex: string;
  leafHex: string;
  description: string;
}

export interface ItemDef {
  id: ItemId;
  name: string;
  sellPrice: number;
  category: 'crop' | 'forage' | 'fish' | 'material' | 'animal' | 'ore' | 'sea';
  accentHex: string;
}

export interface NpcDef {
  id: NpcId;
  name: string;
  role: string;
  color: string;
  favorites: ItemId[];
  greetings: string[];
  giftThanks: string;
  giftNeutral: string;
}

export interface DecorationDef {
  id: DecorationId;
  name: string;
  price: number;
  woodCost: number;
  stoneCost: number;
  description: string;
  x: number;
  z: number;
  rotY: number;
}

export interface HouseUpgradeDef {
  level: number;
  name: string;
  price: number;
  woodCost: number;
  stoneCost: number;
  goldOreCost: number;
  maxStamina: number;
  description: string;
}

export type FestivalKind = 'market' | 'cooking' | 'harvest' | 'swim' | 'fishing' | 'boat' | 'lantern';

export interface FestivalDef {
  seasonDay: number;
  name: string;
  description: string;
  rewardGold: number;
  rewardItem: ItemId;
  kind: FestivalKind;
}

export interface AnimalState {
  id: string;
  kind: AnimalKind;
  name: string;
  x: number;
  z: number;
  pettedToday: boolean;
  fedToday: boolean;
  produceReady: boolean;
  hearts: number; // 0..5
}

export interface PlotState {
  gx: number;
  gz: number;
  tilled: boolean;
  watered: boolean;
  obstacle: PlotObstacle;
  cropId: CropId | null;
  growthDays: number;
  ready: boolean;
}

export interface MineNodeState {
  id: string;
  kind: 'rock' | 'iron' | 'gold' | 'crystal';
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  broken: boolean;
}

export interface ReefNodeState {
  id: string;
  kind: 'trash' | 'pearl' | 'starfish' | 'kelp';
  x: number;
  z: number;
  cleared: boolean;
}

export interface ShippedEntry {
  itemId: ItemId;
  qty: number;
  unitPrice: number;
}

export interface DailySummary {
  completedDay: number;
  nextDay: number;
  seasonName: string;
  weather: WeatherKind;
  shipped: ShippedEntry[];
  totalEarned: number;
  cropsGrown: number;
  festivalName?: string;
  animalsProduced: number;
}

export interface ForageSpawn {
  id: string;
  itemId: 'shell' | 'coconut' | 'wood' | 'stone';
  x: number;
  z: number;
  collected: boolean;
}

export interface SaveData {
  version: number;
  day: number;
  timeMinutes: number;
  weather: WeatherKind;
  gold: number;
  stamina: number;
  maxStamina: number;
  waterLevel: number;
  waterMax: number;
  waterUpgraded: boolean;
  hoeUpgraded: boolean;
  pickaxeUpgraded: boolean;
  houseLevel: number;
  selectedTool: ToolId;
  selectedSeed: CropId;
  seeds: Record<CropId, number>;
  items: Record<ItemId, number>;
  shippedToday: Record<ItemId, number>;
  plots: PlotState[];
  forages: ForageSpawn[];
  animals: AnimalState[];
  decorations: DecorationId[];
  npcHearts: Record<NpcId, number>;
  npcTalkedDay: Record<NpcId, number>;
  npcGiftedDay: Record<NpcId, number>;
  mineFloor: number;
  mineMaxFloor: number;
  reefTrashCleared: number;
  reefTrashTotal: number;
  festivalClaimedDays: number[];
  completedEvents: string[];
  reefRewardClaimed: boolean;
  minigameBest: Partial<Record<FestivalKind, number>>;
  practiceRewardDays: Partial<Record<FestivalKind, number>>;
  fridgeItems: Record<ItemId, number>;
  cabinetItems: Record<ItemId, number>;
  bathedDay: number;
  tomorrowWeather: WeatherKind;
  hasBouquet: boolean;
  hasBlueFeather: boolean;
  datingNpcId: NpcId | null;
  spouseId: NpcId | null;
  weddingDay: number;
  spouseGiftDay: number;
  totalEarnedAllTime: number;
  totalHarvested: number;
  fishCaught: number;
  sariTalkedDay: number;
}

export type ContextActionKind =
  | 'harvest'
  | 'till'
  | 'water'
  | 'plant'
  | 'clear_stone'
  | 'clear_twig'
  | 'clear_weed'
  | 'refill'
  | 'ship'
  | 'sleep'
  | 'enter_home'
  | 'enter_sari'
  | 'enter_budi'
  | 'enter_cafe'
  | 'enter_maya'
  | 'exit_interior'
  | 'bed'
  | 'tv'
  | 'fridge'
  | 'bath'
  | 'kitchen'
  | 'cabinet'
  | 'spouse'
  | 'shop'
  | 'npc'
  | 'forage'
  | 'fish'
  | 'mine_enter'
  | 'mine_exit'
  | 'mine_down'
  | 'mine_hit'
  | 'reef_enter'
  | 'reef_exit'
  | 'reef_action'
  | 'animal'
  | 'feed_trough'
  | 'festival'
  | 'festival_stage'
  | 'swim_start'
  | 'enter_plaza'
  | 'enter_beach'
  | 'town_enter'
  | 'town_exit'
  | 'cafe'
  | 'tool'
  | 'none';

export interface ContextPrompt {
  kind: ContextActionKind;
  label: string;
  shortLabel: string;
  detail?: string;
}

export type FishingPhase = 'idle' | 'waiting' | 'bite' | 'caught';

export interface HudSnapshot {
  started: boolean;
  zone: ZoneId;
  mineFloor: number;
  reefHealthPct: number;
  day: number;
  seasonDay: number;
  seasonName: string;
  timeText: string;
  weather: WeatherKind;
  gold: number;
  stamina: number;
  maxStamina: number;
  waterLevel: number;
  waterMax: number;
  waterUpgraded: boolean;
  hoeUpgraded: boolean;
  pickaxeUpgraded: boolean;
  houseLevel: number;
  selectedTool: ToolId;
  selectedSeed: CropId;
  seeds: Record<CropId, number>;
  items: Record<ItemId, number>;
  fridgeItems: Record<ItemId, number>;
  cabinetItems: Record<ItemId, number>;
  bathedToday: boolean;
  hasBouquet: boolean;
  hasBlueFeather: boolean;
  datingNpcId: NpcId | null;
  spouseId: NpcId | null;
  weddingDay: number;
  spouseGiftToday: boolean;
  animals: AnimalState[];
  decorations: DecorationId[];
  npcHearts: Record<NpcId, number>;
  npcGiftedDay: Record<NpcId, number>;
  currentFestival: FestivalDef | null;
  festivalClaimed: boolean;
  nextFestivalDay: number;
  nextFestivalName: string;
  marketTrendLabel: string;
  todayBirthdayNpc: NpcId | null;
  completedEvents: string[];
  availableHeartEventNpcIds: NpcId[];
  minigameBest: Partial<Record<FestivalKind, number>>;
  shippedTodayCount: number;
  shippedTodayValue: number;
  context: ContextPrompt;
  audioEnabled: boolean;
  fishingPhase: FishingPhase;
  fishingProgress: number;
  totalHarvested: number;
  fishCaught: number;
  totalEarnedAllTime: number;
}

export interface MinigameResult {
  kind: FestivalKind;
  rank: string;
  score: number;
  itemBonus: number;
  rivals: { name: string; score: number; color: string; isPlayer?: boolean }[];
  rewardText: string;
  isNewBest: boolean;
  isPractice: boolean;
}
