import type {
  AnimalKind,
  AnimalState,
  CropDef,
  CropId,
  DecorationDef,
  FestivalDef,
  HouseUpgradeDef,
  ItemDef,
  ItemId,
  NpcDef,
  NpcId,
  PlotObstacle,
  PlotState,
  SaveData,
  ToolId,
} from './types';
import { CALENDAR_FESTIVALS, getMarketTrendForDay } from './events';

export const FARM_COLS = 8;
export const FARM_ROWS = 6;
export const TILE_SIZE = 1.45;
export const FARM_ORIGIN_X = -((FARM_COLS - 1) * TILE_SIZE) / 2;
export const FARM_ORIGIN_Z = -0.6;

export const SEASONS = ['Semi', 'Panas', 'Gugur', 'Hujan'];
export const DAYS_PER_SEASON = 14;

export const CROPS: Record<CropId, CropDef> = {
  turnip: {
    id: 'turnip',
    name: 'Lobak Pulau',
    seedPrice: 25,
    sellPrice: 50,
    growDays: 1,
    accentHex: '#f5f0ea',
    leafHex: '#4fb85e',
    description: 'Cepat panen dalam 1 hari (+25g/hari), cocok untuk modal awal.',
  },
  lettuce: {
    id: 'lettuce',
    name: 'Selada Karang',
    seedPrice: 40,
    sellPrice: 110,
    growDays: 2,
    accentHex: '#7ed96f',
    leafHex: '#3fa55a',
    description: 'Segar & renyah dalam 2 hari (+35g/hari).',
  },
  strawberry: {
    id: 'strawberry',
    name: 'Stroberi Tropis',
    seedPrice: 80,
    sellPrice: 140,
    growDays: 3,
    regrowDays: 2,
    accentHex: '#ef4d60',
    leafHex: '#47ad58',
    description: 'Panen ulang tiap 2 hari (+70g/hari setelah tumbuh!).',
  },
  pineapple: {
    id: 'pineapple',
    name: 'Nanas Emas',
    seedPrice: 120,
    sellPrice: 340,
    growDays: 4,
    accentHex: '#f4be37',
    leafHex: '#349956',
    description: 'Raja panen tropis (+55g/hari & favorit juri festival!).',
  },
};

export const CROP_ORDER: CropId[] = ['turnip', 'lettuce', 'strawberry', 'pineapple'];

export const ITEMS: Record<ItemId, ItemDef> = {
  turnip: { id: 'turnip', name: 'Lobak Pulau', sellPrice: 50, category: 'crop', accentHex: '#f3d6c8' },
  lettuce: { id: 'lettuce', name: 'Selada Karang', sellPrice: 110, category: 'crop', accentHex: '#7ed96f' },
  strawberry: { id: 'strawberry', name: 'Stroberi Tropis', sellPrice: 140, category: 'crop', accentHex: '#ef4d60' },
  pineapple: { id: 'pineapple', name: 'Nanas Emas', sellPrice: 340, category: 'crop', accentHex: '#f4be37' },
  wood: { id: 'wood', name: 'Kayu Kelapa', sellPrice: 15, category: 'material', accentHex: '#b37a4c' },
  stone: { id: 'stone', name: 'Batu Karang', sellPrice: 15, category: 'material', accentHex: '#9ba6b0' },
  shell: { id: 'shell', name: 'Kerang Mutiara', sellPrice: 35, category: 'forage', accentHex: '#f6b3c6' },
  coconut: { id: 'coconut', name: 'Kelapa Muda', sellPrice: 40, category: 'forage', accentHex: '#a7c957' },
  fish_reef: { id: 'fish_reef', name: 'Ikan Karang', sellPrice: 65, category: 'fish', accentHex: '#4ecdc4' },
  fish_gold: { id: 'fish_gold', name: 'Ikan Koi Laut', sellPrice: 165, category: 'fish', accentHex: '#ff9f43' },
  shrimp: { id: 'shrimp', name: 'Udang Pasir', sellPrice: 50, category: 'fish', accentHex: '#ff7d6b' },
  egg: { id: 'egg', name: 'Telur Segar', sellPrice: 60, category: 'animal', accentHex: '#fff0d4' },
  milk: { id: 'milk', name: 'Susu Tropis', sellPrice: 125, category: 'animal', accentHex: '#e8f5ff' },
  iron_ore: { id: 'iron_ore', name: 'Bijih Besi', sellPrice: 40, category: 'ore', accentHex: '#8d99ae' },
  gold_ore: { id: 'gold_ore', name: 'Bijih Emas', sellPrice: 110, category: 'ore', accentHex: '#ffd166' },
  crystal: { id: 'crystal', name: 'Kristal Laut', sellPrice: 220, category: 'ore', accentHex: '#72efdd' },
  kelp: { id: 'kelp', name: 'Rumput Laut', sellPrice: 30, category: 'sea', accentHex: '#52b788' },
  pearl: { id: 'pearl', name: 'Mutiara Pulau', sellPrice: 140, category: 'sea', accentHex: '#f8edeb' },
  starfish: { id: 'starfish', name: 'Bintang Laut', sellPrice: 75, category: 'sea', accentHex: '#ff8fa3' },
};

export const TOOLS: { id: ToolId; name: string; key: string }[] = [
  { id: 'hoe', name: 'Cangkul', key: '1' },
  { id: 'water', name: 'Siram', key: '2' },
  { id: 'seed', name: 'Bibit', key: '3' },
  { id: 'hammer', name: 'Palu', key: '4' },
  { id: 'axe', name: 'Kapak', key: '5' },
  { id: 'hand', name: 'Panen', key: '6' },
  { id: 'rod', name: 'Pancing', key: '7' },
];

export const WATER_UPGRADE_COST = 450;
export const HOE_UPGRADE_COST = 280;
export const HOE_UPGRADE_IRON = 3;
export const PICKAXE_UPGRADE_COST = 550;
export const PICKAXE_UPGRADE_GOLD = 3;
export const WOOD_BUY_PRICE = 25;
export const WOOD_BUNDLE_QTY = 5;
export const WOOD_BUNDLE_PRICE = 115;
export const STONE_BUY_PRICE = 25;
export const STONE_BUNDLE_QTY = 5;
export const STONE_BUNDLE_PRICE = 115;
export const FEED_COST_PER_ANIMAL = 10;
export const SHIPPING_BONUS_MULTIPLIER = 1.1;

export const ANIMAL_DEFS: Record<AnimalKind, { name: string; price: number; produce: ItemId; description: string }> = {
  chicken: {
    name: 'Ayam Pulau',
    price: 280,
    produce: 'egg',
    description: 'Telur Segar (60g+/hari saat kenyang, pakan 10g/ekor).',
  },
  cow: {
    name: 'Sapi Tropis',
    price: 650,
    produce: 'milk',
    description: 'Susu Tropis (125g+/hari saat kenyang, pakan 10g/ekor).',
  },
};

export const HOUSE_UPGRADES: HouseUpgradeDef[] = [
  {
    level: 1,
    name: 'Pondok Pantai',
    price: 0,
    woodCost: 0,
    stoneCost: 0,
    goldOreCost: 0,
    maxStamina: 100,
    description: 'Interior Lv.1: Kasur (tidur) & Televisi (ramalan cuaca & tren pasar).',
  },
  {
    level: 2,
    name: 'Vila Kayu Tropis',
    price: 800,
    woodCost: 6,
    stoneCost: 6,
    goldOreCost: 0,
    maxStamina: 130,
    description: 'Interior Lv.2: +Kulkas penyimpanan & Kamar Mandi (+45 Stamina/hari). Stamina maks 130!',
  },
  {
    level: 3,
    name: 'Resort Karang Agung',
    price: 1800,
    woodCost: 10,
    stoneCost: 8,
    goldOreCost: 4,
    maxStamina: 160,
    description: 'Interior Lv.3: +Dapur masak & Lemari Barang Berharga! Stamina maks 160!',
  },
];

export interface CookingRecipe {
  id: string;
  name: string;
  ingredients: Partial<Record<ItemId, number>>;
  stamina: number;
  description: string;
}

export const COOKING_RECIPES: CookingRecipe[] = [
  {
    id: 'jus_kelapa',
    name: 'Es Jus Kelapa',
    ingredients: { coconut: 1 },
    stamina: 50,
    description: 'Segar! +50 Stamina (bahan dari Tas/Kulkas).',
  },
  {
    id: 'telur_dadar',
    name: 'Telur Dadar Tropis',
    ingredients: { egg: 1 },
    stamina: 55,
    description: 'Gurih hangat! +55 Stamina.',
  },
  {
    id: 'salad_segar',
    name: 'Salad Karang Segar',
    ingredients: { lettuce: 1 },
    stamina: 60,
    description: 'Renyah menyegarkan! +60 Stamina.',
  },
  {
    id: 'sup_ikan',
    name: 'Sup Ikan Laut',
    ingredients: { fish_reef: 1, kelp: 1 },
    stamina: 115,
    description: 'Hangat berkuah! +115 Stamina.',
  },
  {
    id: 'smoothie_stroberi',
    name: 'Smoothie Stroberi',
    ingredients: { strawberry: 1, milk: 1 },
    stamina: 135,
    description: 'Manis & creamy! +135 Stamina.',
  },
  {
    id: 'pesta_nanas',
    name: 'Pesta Nanas Emas',
    ingredients: { pineapple: 1, milk: 1 },
    stamina: 160,
    description: 'Isi penuh Stamina hingga maksimal!',
  },
];

export const DECORATIONS: DecorationDef[] = [
  {
    id: 'tiki_lantern',
    name: 'Lentera Tiki Sepasang',
    price: 120,
    woodCost: 2,
    stoneCost: 0,
    description: 'Lentera bambu hangat di gerbang kebun.',
    x: -2.4,
    z: 7.9,
    rotY: 0,
  },
  {
    id: 'flower_arch',
    name: 'Lengkungan Bunga Tropis',
    price: 220,
    woodCost: 3,
    stoneCost: 0,
    description: 'Gapura bunga warna-warni di jalan menuju rumah.',
    x: 0,
    z: -2.35,
    rotY: 0,
  },
  {
    id: 'bench',
    name: 'Bangku Kayu Pantai',
    price: 160,
    woodCost: 2,
    stoneCost: 1,
    description: 'Tempat santai menghadap kebun & laut biru.',
    x: 3.4,
    z: -4.4,
    rotY: -0.3,
  },
  {
    id: 'lotus_pond',
    name: 'Kolam Teratai Kecil',
    price: 280,
    woodCost: 0,
    stoneCost: 4,
    description: 'Kolam jernih dengan bunga teratai merah muda.',
    x: -8.2,
    z: -5.0,
    rotY: 0,
  },
  {
    id: 'turtle_statue',
    name: 'Patung Penyu Emas',
    price: 420,
    woodCost: 0,
    stoneCost: 4,
    description: 'Ikon keberuntungan Pulau Karang di dekat dermaga.',
    x: -3.2,
    z: 9.2,
    rotY: 0.45,
  },
  {
    id: 'palm_hammock',
    name: 'Hammock Santai Pantai',
    price: 300,
    woodCost: 3,
    stoneCost: 0,
    description: 'Ayunan santai warna karang di bawah pohon kelapa.',
    x: 7.8,
    z: 8.6,
    rotY: -0.5,
  },
];

export const NPCS: Record<NpcId, NpcDef> = {
  sari: {
    id: 'sari',
    name: 'Sari',
    role: 'Penjaga Toko Bibit',
    color: '#ff6e5e',
    favorites: ['strawberry', 'shell', 'pineapple'],
    greetings: [
      'Selamat pagi! Angin laut hari ini sejuk banget, pas buat menanam nanas.',
      'Jangan lupa siram kebunmu sebelum sore, ya! Kalau hujan, pulau yang bantu nyiram.',
      'Kamu juga bisa upgrade rumah, beli dekorasi, dan perkuat alat di kiosku!',
      'Kerang mutiara dan kelapa muda suka jatuh di pasir pantai tiap pagi.',
    ],
    giftThanks: 'Wah, ini favoritku! Makasih banyak ya, kamu baik banget!',
    giftNeutral: 'Makasih ya oleh-olehnya! Semoga panenmu makin melimpah.',
  },
  budi: {
    id: 'budi',
    name: 'Budi',
    role: 'Peternak & Penempa',
    color: '#4ea854',
    favorites: ['milk', 'iron_ore', 'wood'],
    greetings: [
      'Hewan ternak yang dielus dan diberi makan tiap hari bakal cepat menghasilkan telur & susu!',
      'Gua tambang di barat laut penuh Bijih Besi, Emas, dan Kristal Laut. Bawa Palu (4)!',
      'Sapi tropis kita paling senang makan rumput segar pagi-pagi.',
      'Makin dalam lantai tambang, makin sering kamu ketemu Bijih Emas & Kristal!',
    ],
    giftThanks: 'Mantap betul! Ini pas banget buat bengkel dan kandangku. Terima kasih!',
    giftNeutral: 'Sip, makasih! Kapan-kapan main lagi ke kandang ya.',
  },
  maya: {
    id: 'maya',
    name: 'Maya',
    role: 'Penyelam Terumbu Karang',
    color: '#24a8c2',
    favorites: ['fish_gold', 'crystal', 'pearl'],
    greetings: [
      'Selamat datang di Balai Selam Kota Karang! Yuk bantu bersihkan terumbu karang dari sampah.',
      'Di dasar laut banyak Mutiara, Bintang Laut, dan Rumput Laut yang bernilai tinggi.',
      'Kalau skor terumbu karang naik, laut di sekitar pulau & kota bakal makin jernih!',
      'Ikan Koi Laut paling sering menyambar pancing saat sore menjelang senja.',
    ],
    giftThanks: 'Indah sekali!! Aku selalu senang melihat hasil laut secerah ini. Makasih!',
    giftNeutral: 'Wah terima kasih banyak! Ini berguna buat riset lautku.',
  },
  raka: {
    id: 'raka',
    name: 'Raka',
    role: 'Barista Kafe Kelapa',
    color: '#d97736',
    favorites: ['coconut', 'fish_reef', 'egg'],
    greetings: [
      'Capek bertani atau menambang? Mampir ke Kafe Kelapa buat isi ulang stamina!',
      'Jus Kelapa segar dan Sup Ikan Karang selalu siap hangat sepanjang hari di alun-alun.',
      'Kota Karang makin ramai sejak kebunmu mulai panen — terima kasih sudah menghidupkan pulau ini!',
      'Setiap tanggal 7 dan 14 kita adakan festival seru tepat di alun-alun kota ini!',
    ],
    giftThanks: 'Wah, bahan segar! Pas banget buat resep spesial Kafe Kelapa. Makasih banyak!',
    giftNeutral: 'Makasih ya! Mampir lagi kapan-kapan buat ngopi santai.',
  },
  dewi: {
    id: 'dewi',
    name: 'Dewi',
    role: 'Koki & Pembuat Roti',
    color: '#e85d75',
    favorites: ['egg', 'milk', 'strawberry'],
    greetings: [
      'Halo! Wangi roti panggang paling enak pas disantap bareng susu hangat pagi hari.',
      'Jangan lupa mampir ke Festival Memasak Karang tanggal 6 di Lapangan Kota ya!',
      'Kalau rumahmu sudah Lv.3, kamu bisa masak langsung di Dapur memakai bahan dari Kulkas!',
      'Aku suka keliling kota nyari inspirasi bumbu segar dari kebun Sari dan Kafe Raka.',
    ],
    giftThanks: 'Wahhh, bahan berkualitas banget! Besok pasti kutambahkan ke menu spesialku!',
    giftNeutral: 'Makasih banyak oleh-olehnya ya! Semoga harimu manis terus.',
  },
  nando: {
    id: 'nando',
    name: 'Nando',
    role: 'Nahkoda & Nelayan',
    color: '#2d6a8a',
    favorites: ['fish_gold', 'fish_reef', 'pearl'],
    greetings: [
      'Ahoy! Angin timur lagi bagus banget buat berlayar hari ini.',
      'Tiap tanggal 13 kita adakan Balap Perahu Layar di Tepi Pantai — jangan sampai ketinggalan!',
      'Toko-toko di kota punya jadwal buka dan hari libur mingguan. Cek Kalender biar gak kecele!',
      'Ikan Koi Laut paling gampang terpancing pas sore menjelang senja di dermaga kebunmu.',
    ],
    giftThanks: 'Mantap betul tangkapanmu, kawan! Ini cocok buat koleksi pelaut tua sepertiku.',
    giftNeutral: 'Terima kasih banyak! Salam hangat dari dermaga bahari.',
  },
};

export const NPC_ORDER: NpcId[] = ['sari', 'budi', 'maya', 'raka', 'dewi', 'nando'];

export const CAFE_ITEMS: { id: string; name: string; price: number; stamina: number; description: string }[] = [
  { id: 'juice', name: 'Es Jus Kelapa', price: 40, stamina: 45, description: 'Segar! Memulihkan +45 Stamina seketika.' },
  { id: 'soup', name: 'Sup Ikan Karang', price: 75, stamina: 95, description: 'Hangat & gurih! Memulihkan +95 Stamina.' },
  { id: 'feast', name: 'Paket Tropis Spesial', price: 130, stamina: 160, description: 'Langsung mengisi penuh Stamina kamu!' },
];

export const FESTIVALS: FestivalDef[] = CALENDAR_FESTIVALS.map((ev) => ({
  seasonDay: ev.seasonDay,
  name: ev.name,
  description: ev.description,
  rewardGold: ev.rewardGold,
  rewardItem: ev.rewardItem,
  kind: ev.kind,
}));

export function getEffectiveSellPrice(itemId: ItemId, day: number, isShipping: boolean): number {
  const item = ITEMS[itemId];
  const fest = getFestivalForDay(day);
  const trend = getMarketTrendForDay(day, fest?.kind === 'market');
  let mult = trend.categories.includes(item.category) ? trend.multiplier : 1;
  if (isShipping) {
    mult *= SHIPPING_BONUS_MULTIPLIER;
  }
  return Math.round(item.sellPrice * mult);
}

export const SARI_GREETINGS = NPCS.sari.greetings;

export function getSeasonName(day: number): string {
  const seasonIdx = Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
  return SEASONS[seasonIdx];
}

export function getSeasonDay(day: number): number {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function getFestivalForDay(day: number): FestivalDef | null {
  const sd = getSeasonDay(day);
  return FESTIVALS.find((f) => f.seasonDay === sd) ?? null;
}

export function getNextFestival(day: number): { daysUntil: number; targetDay: number; festival: FestivalDef } {
  const sd = getSeasonDay(day);
  const upcoming = FESTIVALS.find((f) => f.seasonDay >= sd);
  if (upcoming) {
    return {
      daysUntil: upcoming.seasonDay - sd,
      targetDay: upcoming.seasonDay,
      festival: upcoming,
    };
  }
  const first = FESTIVALS[0];
  return {
    daysUntil: DAYS_PER_SEASON - sd + first.seasonDay,
    targetDay: first.seasonDay,
    festival: first,
  };
}

export function createEmptyItems(): Record<ItemId, number> {
  return {
    turnip: 0,
    lettuce: 0,
    strawberry: 0,
    pineapple: 0,
    wood: 0,
    stone: 0,
    shell: 0,
    coconut: 0,
    fish_reef: 0,
    fish_gold: 0,
    shrimp: 0,
    egg: 0,
    milk: 0,
    iron_ore: 0,
    gold_ore: 0,
    crystal: 0,
    kelp: 0,
    pearl: 0,
    starfish: 0,
  };
}

export function createInitialForages() {
  return [
    { id: 'f-shell-1', itemId: 'shell' as const, x: -7.8, z: 10.6, collected: false },
    { id: 'f-shell-2', itemId: 'shell' as const, x: 7.4, z: 10.9, collected: false },
    { id: 'f-coco-1', itemId: 'coconut' as const, x: -11.4, z: 6.4, collected: false },
    { id: 'f-coco-2', itemId: 'coconut' as const, x: 11.2, z: 5.2, collected: false },
    { id: 'f-wood-1', itemId: 'wood' as const, x: -7.2, z: 6.6, collected: false },
    { id: 'f-wood-2', itemId: 'wood' as const, x: 9.2, z: -4.4, collected: false },
    { id: 'f-stone-1', itemId: 'stone' as const, x: -8.0, z: -2.5, collected: false },
    { id: 'f-stone-2', itemId: 'stone' as const, x: 9.4, z: 4.6, collected: false },
  ];
}

export function createInitialAnimals(): AnimalState[] {
  return [
    {
      id: 'ani-chk-1',
      kind: 'chicken',
      name: 'Koko',
      x: -10.8,
      z: 1.8,
      pettedToday: false,
      fedToday: true,
      produceReady: true,
      hearts: 1,
    },
    {
      id: 'ani-cow-1',
      kind: 'cow',
      name: 'Mila',
      x: -12.6,
      z: 3.1,
      pettedToday: false,
      fedToday: true,
      produceReady: false,
      hearts: 1,
    },
  ];
}

export function createInitialSave(): SaveData {
  const plots: PlotState[] = [];

  const presetObstacles: Record<string, PlotObstacle> = {
    '0,3': 'stone',
    '1,5': 'twig',
    '5,4': 'weed',
    '6,1': 'stone',
    '7,2': 'twig',
    '7,4': 'weed',
    '6,5': 'weed',
    '3,5': 'stone',
    '0,0': 'twig',
    '7,0': 'stone',
  };

  for (let gz = 0; gz < FARM_ROWS; gz++) {
    for (let gx = 0; gx < FARM_COLS; gx++) {
      const key = `${gx},${gz}`;
      const plot: PlotState = {
        gx,
        gz,
        tilled: false,
        watered: false,
        obstacle: presetObstacles[key] ?? 'none',
        cropId: null,
        growthDays: 0,
        ready: false,
      };

      if (gz === 1 && gx >= 2 && gx <= 4) {
        plot.tilled = true;
        plot.watered = true;
        plot.obstacle = 'none';
        if (gx === 2 || gx === 3) {
          plot.cropId = 'turnip';
          plot.growthDays = 1;
          plot.ready = true;
        } else {
          plot.cropId = 'lettuce';
          plot.growthDays = 1;
          plot.ready = false;
        }
      } else if (gz === 2 && gx >= 2 && gx <= 4) {
        plot.tilled = true;
        plot.watered = gx === 2;
        plot.obstacle = 'none';
        if (gx === 2) {
          plot.cropId = 'strawberry';
          plot.growthDays = 1;
        }
      }

      plots.push(plot);
    }
  }

  return {
    version: 2,
    day: 1,
    timeMinutes: 6 * 60 + 30,
    weather: 'sunny',
    gold: 200,
    stamina: 100,
    maxStamina: 100,
    waterLevel: 20,
    waterMax: 20,
    waterUpgraded: false,
    hoeUpgraded: false,
    pickaxeUpgraded: false,
    houseLevel: 1,
    selectedTool: 'hoe',
    selectedSeed: 'turnip',
    seeds: {
      turnip: 4,
      lettuce: 2,
      strawberry: 1,
      pineapple: 0,
    },
    items: createEmptyItems(),
    shippedToday: createEmptyItems(),
    plots,
    forages: createInitialForages(),
    animals: createInitialAnimals(),
    decorations: [],
    npcHearts: { sari: 1, budi: 1, maya: 1, raka: 1, dewi: 1, nando: 1 },
    npcTalkedDay: { sari: 0, budi: 0, maya: 0, raka: 0, dewi: 0, nando: 0 },
    npcGiftedDay: { sari: 0, budi: 0, maya: 0, raka: 0, dewi: 0, nando: 0 },
    mineFloor: 1,
    mineMaxFloor: 1,
    reefTrashCleared: 0,
    reefTrashTotal: 8,
    festivalClaimedDays: [],
    completedEvents: [],
    reefRewardClaimed: false,
    minigameBest: {},
    practiceRewardDays: {},
    fridgeItems: createEmptyItems(),
    cabinetItems: createEmptyItems(),
    bathedDay: 0,
    tomorrowWeather: 'sunny',
    hasBouquet: false,
    hasBlueFeather: false,
    datingNpcId: null,
    spouseId: null,
    weddingDay: 0,
    spouseGiftDay: 0,
    totalEarnedAllTime: 0,
    totalHarvested: 0,
    fishCaught: 0,
    sariTalkedDay: 0,
  };
}

export function gridToWorld(gx: number, gz: number): { x: number; z: number } {
  return {
    x: FARM_ORIGIN_X + gx * TILE_SIZE,
    z: FARM_ORIGIN_Z + gz * TILE_SIZE,
  };
}

export function worldToGrid(x: number, z: number): { gx: number; gz: number } | null {
  const gx = Math.round((x - FARM_ORIGIN_X) / TILE_SIZE);
  const gz = Math.round((z - FARM_ORIGIN_Z) / TILE_SIZE);
  if (gx < 0 || gx >= FARM_COLS || gz < 0 || gz >= FARM_ROWS) {
    return null;
  }
  const center = gridToWorld(gx, gz);
  if (Math.abs(x - center.x) > TILE_SIZE * 0.65 || Math.abs(z - center.z) > TILE_SIZE * 0.65) {
    return null;
  }
  return { gx, gz };
}

export function formatTime(minutes: number): string {
  const clamped = Math.floor(minutes) % (24 * 60);
  const hh = Math.floor(clamped / 60);
  const mm = Math.floor((clamped % 60) / 10) * 10;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
