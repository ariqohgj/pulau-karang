import type { ItemDef, ItemId, NpcId } from './types';

export interface CalendarEventDef {
  seasonDay: number;
  kind: 'market' | 'harvest' | 'swim' | 'fishing' | 'lantern';
  name: string;
  shortName: string;
  description: string;
  rewardGold: number;
  rewardItem: ItemId;
}

export const CALENDAR_FESTIVALS: CalendarEventDef[] = [
  {
    seasonDay: 4,
    kind: 'market',
    name: 'Pasar Tani Pesisir',
    shortName: 'Pasar',
    description: 'Semua harga jual naik +20% hari ini! Kumpul di Lapangan Kota untuk Pesanan Kilat Pasar.',
    rewardGold: 120,
    rewardItem: 'strawberry',
  },
  {
    seasonDay: 7,
    kind: 'harvest',
    name: 'Festival Panen Tropis',
    shortName: 'Panen',
    description: 'Ajang lomba hasil panen terbaik di Lapangan Kota! Serahkan 1 hasil panen dari tas untuk dinilai juri.',
    rewardGold: 260,
    rewardItem: 'pineapple',
  },
  {
    seasonDay: 9,
    kind: 'swim',
    name: 'Festival Renang Pantai',
    shortName: 'Renang',
    description: 'Lomba renang seru di Tepi Pantai Karang! Kalahkan Maya, Raka, dan Budi di lintasan ombak biru.',
    rewardGold: 300,
    rewardItem: 'starfish',
  },
  {
    seasonDay: 11,
    kind: 'fishing',
    name: 'Lomba Mancing Dermaga',
    shortName: 'Mancing',
    description: 'Kompetisi tangkapan laut Kota Karang! Tunjukkan ikan/hasil laut terbaikmu atau ikut sebagai peserta.',
    rewardGold: 280,
    rewardItem: 'gold_ore',
  },
  {
    seasonDay: 14,
    kind: 'lantern',
    name: 'Festival Lentera Laut',
    shortName: 'Lentera',
    description: 'Malam indah penuh lentera di ombak biru. Buat harapan untuk mendapat berkah pulau!',
    rewardGold: 360,
    rewardItem: 'pearl',
  },
];

export const NPC_BIRTHDAYS: Record<NpcId, { seasonDay: number; label: string }> = {
  sari: { seasonDay: 3, label: 'Ultah Sari' },
  budi: { seasonDay: 5, label: 'Ultah Budi' },
  maya: { seasonDay: 10, label: 'Ultah Maya' },
  raka: { seasonDay: 12, label: 'Ultah Raka' },
};

export interface MarketTrend {
  id: string;
  label: string;
  categories: ItemDef['category'][];
  multiplier: number;
}

export const MARKET_TRENDS: MarketTrend[] = [
  { id: 'crop', label: 'Hasil Kebun +25%', categories: ['crop'], multiplier: 1.25 },
  { id: 'fish', label: 'Hasil Laut & Ikan +25%', categories: ['fish', 'sea'], multiplier: 1.25 },
  { id: 'animal', label: 'Telur & Susu +25%', categories: ['animal'], multiplier: 1.25 },
  { id: 'ore', label: 'Bijih & Kristal +25%', categories: ['ore'], multiplier: 1.25 },
  { id: 'forage', label: 'Kerang & Kelapa +30%', categories: ['forage'], multiplier: 1.3 },
];

export function getMarketTrendForDay(day: number, isMarketFestival: boolean): MarketTrend {
  const base = MARKET_TRENDS[(day - 1) % MARKET_TRENDS.length];
  if (isMarketFestival) {
    return {
      id: 'festival_market',
      label: 'Pasar Tani: Semua Jualan +20%!',
      categories: ['crop', 'forage', 'fish', 'material', 'animal', 'ore', 'sea'],
      multiplier: 1.2,
    };
  }
  return base;
}

export interface HeartEventChoice {
  label: string;
  outcomeText: string;
  gold?: number;
  items?: Partial<Record<ItemId, number>>;
  hearts?: Partial<Record<NpcId, number>>;
  refillStamina?: boolean;
}

export interface HeartEventDef {
  id: string;
  npcId: NpcId;
  minHearts: number;
  title: string;
  prompt: string;
  choices: HeartEventChoice[];
}

export const NPC_HEART_EVENTS: HeartEventDef[] = [
  {
    id: 'event_sari_garden',
    npcId: 'sari',
    minHearts: 2,
    title: 'Mimpi Taman Pulau',
    prompt:
      'Sari menatap deretan pot kosong di dekat Toko Bibit: "Aku pengen bikin taman bunga langka buat daya tarik wisata Kota Karang, tapi bingung mulai dari mana..."',
    choices: [
      {
        label: 'Bantu siapkan tanahnya bareng Sari',
        outcomeText: 'Sari tersenyum cerah! "Bekerja bareng kamu bikin semuanya terasa ringan. Ini bibit Nanas Emas spesial buatmu!"',
        hearts: { sari: 1.0 },
        items: { pineapple: 2 },
      },
      {
        label: 'Usulkan kolaborasi bareng Kafe Kelapa',
        outcomeText: 'Mata Sari berbinar! "Ide brilian! Meja kafe Raka bakal penuh bunga segar." Kamu mendapat komisi desain!',
        hearts: { sari: 0.6, raka: 0.6 },
        gold: 160,
      },
    ],
  },
  {
    id: 'event_budi_forge',
    npcId: 'budi',
    minHearts: 2,
    title: 'Rahasia Bijih Tua',
    prompt:
      'Budi mengusap keringat di depan paron: "Aku nemu cetakan logam kuno di sudut gua tambang. Rasanya sayang kalau nggak dihidupkan lagi!"',
    choices: [
      {
        label: 'Bantu menempa di bengkel Budi',
        outcomeText: 'Trang! Hasilnya luar biasa kuat. Budi memberikan sisa bijih terbaiknya untuk petualanganmu!',
        hearts: { budi: 1.0 },
        items: { iron_ore: 2, gold_ore: 1 },
      },
      {
        label: 'Usulkan bikin lonceng alun-alun kota',
        outcomeText: 'Seluruh warga terharu mendengar dentang lonceng hangat di Kota Karang! Mereka patungan ucapan terima kasih.',
        hearts: { budi: 0.6, sari: 0.4, maya: 0.4, raka: 0.4 },
        gold: 140,
      },
    ],
  },
  {
    id: 'event_maya_reef',
    npcId: 'maya',
    minHearts: 2,
    title: 'Suara Terumbu Karang',
    prompt:
      'Maya berseri-seri memegang clipboard-nya: "Tadi pagi kawanan lumba-lumba terlihat lagi di teluk! Terumbu karang kita benar-benar mulai pulih."',
    choices: [
      {
        label: 'Catat datanya bareng di dermaga',
        outcomeText: 'Kalian berdua menyusun peta karang baru. Maya menghadiahi Mutiara Pulau & Kristal Laut langka!',
        hearts: { maya: 1.0 },
        items: { pearl: 1, crystal: 1 },
      },
      {
        label: 'Ajak seluruh warga bersih-bersih pantai',
        outcomeText: 'Aksi gotong royong bikin pantai makin kinclong! Semua warga makin akrab dan menyumbang dana konservasi.',
        hearts: { maya: 0.6, sari: 0.4, budi: 0.4, raka: 0.4 },
        gold: 180,
      },
    ],
  },
  {
    id: 'event_raka_recipe',
    npcId: 'raka',
    minHearts: 2,
    title: 'Resep Rahasia Pulau',
    prompt:
      'Raka mengetuk cangkir kopinya: "Musim ini aku mau meluncurkan minuman khas Pulau Karang! Menurutmu campuran mana yang paling cocok?"',
    choices: [
      {
        label: 'Padukan Kelapa Muda & Nanas Emas',
        outcomeText: 'Raka langsung mencobanya — "Wah, segar banget!" Ia memberimu gelas pertama + royalti resep!',
        hearts: { raka: 1.0 },
        gold: 200,
        refillStamina: true,
      },
      {
        label: 'Tambahkan aroma bunga dari kebun Sari',
        outcomeText: 'Pelanggan langsung jatuh cinta pada wangi tropisnya! Sari dan Raka berterima kasih atas ide kreatifmu.',
        hearts: { raka: 0.7, sari: 0.6 },
        gold: 150,
      },
    ],
  },
];

export const LANTERN_WISHES = [
  {
    id: 'wealth',
    label: 'Rezeki Melimpah (+380g)',
    outcomeText: 'Lenteramu meluncur tinggi berkilau keemasan. Semangat niaga Pulau Karang bersinar terang!',
    gold: 380,
  },
  {
    id: 'friendship',
    label: 'Persahabatan Erat (+1.0♥ semua warga)',
    outcomeText: 'Semua warga tersenyum menatap cahaya lentera yang berlayar berdampingan di laut.',
    heartsAll: 1.0,
  },
  {
    id: 'ocean',
    label: 'Berkah Laut (+2 Mutiara & +1 Kristal)',
    outcomeText: 'Ombak biru memantulkan cahaya lentera — keesokan paginya hadiah laut berkilau menantimu!',
    items: { pearl: 2, crystal: 1 } as Partial<Record<ItemId, number>>,
  },
];
