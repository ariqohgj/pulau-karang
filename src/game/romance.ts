import type { ItemId, NpcId } from './types';

export const MAX_NPC_HEARTS = 10;
export const BOUQUET_COST = 350; // Kalung Kerang (syarat >= 4♥)
export const BLUE_FEATHER_COST = 1200; // Bulu Biru Karang (syarat >= 8♥ & Rumah Lv.3)
export const DATING_MIN_HEARTS = 4;
export const MARRIAGE_MIN_HEARTS = 8;

export interface RelationshipStage {
  label: string;
  color: string;
  bg: string;
}

export function getRelationshipStage(
  hearts: number,
  isDating: boolean,
  isSpouse: boolean
): RelationshipStage {
  if (isSpouse) return { label: 'Pasangan Hidup ♥', color: '#be123c', bg: '#ffe4e6' };
  if (isDating) return { label: 'Pacar ♥', color: '#db2777', bg: '#fce7f3' };
  if (hearts >= 8) return { label: 'Spesial', color: '#b45309', bg: '#fef3c7' };
  if (hearts >= 6) return { label: 'Akrab', color: '#15803d', bg: '#dcfce7' };
  if (hearts >= 4) return { label: 'Sahabat', color: '#1d4ed8', bg: '#dbeafe' };
  if (hearts >= 2) return { label: 'Teman', color: '#7e22ce', bg: '#f3e8ff' };
  return { label: 'Kenalan', color: '#475569', bg: '#f1f5f9' };
}

export interface RomanceDialogDef {
  confessionAccept: string;
  vows: string;
  datingLines: string[];
  morningLines: string[];
  morningGift: ItemId;
  morningGiftLabel: string;
}

export const ROMANCE_DIALOGS: Record<NpcId, RomanceDialogDef> = {
  sari: {
    confessionAccept:
      'Sari memerah memegang Kalung Kerang: "Akhirnya kamu bilang juga... Iya! Aku mau jalan bareng kamu terus di Pulau Karang!"',
    vows: 'Aku berjanji merawat kebun, bunga, dan rumah kita dengan penuh cinta setiap pagi di Pulau Karang!',
    datingLines: [
      'Baru kepikiran kamu lho! Semangat bertani hari ini ya, sayang~',
      'Bunga matahari pagi ini cerah banget, persis senyummu!',
    ],
    morningLines: [
      'Selamat pagi, sayang! Aku sudah siapkan sarapan segar & bekal buatmu berkebun.',
      'Pulang jangan kemalaman ya, rumah terasa lebih hangat kalau kamu ada di sampingku.',
    ],
    morningGift: 'strawberry',
    morningGiftLabel: 'Stroberi Segar',
  },
  budi: {
    confessionAccept:
      'Budi tersenyum malu sambil menggaruk topinya: "Hah, serius nih? Kalau begitu aku janji bakal selalu jaga kamu sepenuh hati!"',
    vows: 'Sejak pertama ketemu di bengkel, hatiku sudah tertambat padamu. Aku siap membangun masa depan kita bersama!',
    datingLines: [
      'Hati-hati di gua tambang ya! Kalau lelah mampir aja, biar aku temani.',
      'Tadi aku kepikiran bikin bangku berdua di depan rumah kita!',
    ],
    morningLines: [
      'Pagi! Jangan lupa sarapan sebelum kerja berat di kebun. Nih, bekal hangat dariku!',
      'Kandang ternak aman dan rapi. Rumah Resort kita kelihatan makin hidup ya!',
    ],
    morningGift: 'iron_ore',
    morningGiftLabel: 'Bijih Besi',
  },
  maya: {
    confessionAccept:
      'Maya memeluk Kalung Kerang erat-erat: "Indah sekali... seperti laut yang jernih. Iya, aku sangat bahagia bisa jadi pacarmu!"',
    vows: 'Seperti ombak yang selalu pulang ke pantai, hatiku akan selalu pulang padamu di setiap senja Pulau Karang!',
    datingLines: [
      'Nanti sore mau lihat terumbu karang bareng lagi? Ditemani kamu rasanya selalu tenang.',
      'Bintang laut hari ini bersinar cerah, mengingatkanku pada kenangan kita.',
    ],
    morningLines: [
      'Selamat pagi! Angin laut pagi ini harum banget. Ini sedikit temuan berkilau buatmu!',
      'Aku suka banget dengar suara ombak dari jendela rumah kita.',
    ],
    morningGift: 'pearl',
    morningGiftLabel: 'Mutiara Pulau',
  },
  raka: {
    confessionAccept:
      'Raka menaruh cangkir kopinya sambil tersenyum lebar: "Akhirnya resep terbaikku ketemu juga... yaitu kamu! Ayo jalani ini bareng-bareng!"',
    vows: 'Dari pagi sampai lampu kafe padam, cangkir paling hangat dan hatiku hanya untukmu seorang!',
    datingLines: [
      'Hari ini kusiapkan racikan kopi paling manis khusus buat kamu.',
      'Kerja di kebun jangan dipaksa ya, istirahat dulu bareng aku!',
    ],
    morningLines: [
      'Pagi, cinta! Susu hangat & bekal kafe siap buat nemenin harimu.',
      'Bangun di sampingmu jauh lebih manis daripada gula aren terbaikku.',
    ],
    morningGift: 'milk',
    morningGiftLabel: 'Susu Tropis',
  },
  dewi: {
    confessionAccept:
      'Dewi tersenyum manis memeluk sendok kayunya: "Wahhh, hatiku langsung berdebar lebih cepat dari oven panas! Iya, aku mau banget!"',
    vows: 'Aku berjanji mengisi dapur dan rumah kita dengan masakan hangat, tawa, dan kebahagiaan setiap hari!',
    datingLines: [
      'Lagi nyoba resep kue stroberi baru khusus buat kencan kita nanti sore~',
      'Bahan terbaik di dapurku tetap perhatian darimu!',
    ],
    morningLines: [
      'Selamat pagi! Telur segar & roti hangat baru matang — ini buat bekalmu!',
      'Senang banget lihat kamu semangat tiap pagi. Hati-hati di jalan ya!',
    ],
    morningGift: 'egg',
    morningGiftLabel: 'Telur Segar',
  },
  nando: {
    confessionAccept:
      'Nando tertawa hangat di bawah topi kaptennya: "Ahoy! Kompas tuaku gak pernah salah arah kalau menunjuk ke hatimu. Iya, aku terima!"',
    vows: 'Walau badai menerjang samudra, aku berjanji selalu berlabuh setia di sisimu di Pulau Karang!',
    datingLines: [
      'Senja di dermaga selalu makin indah kalau ada kamu di sebelahku.',
      'Kalau nanti kita berlayar lagi, kamu selalu jadi navigator hatiku!',
    ],
    morningLines: [
      'Selamat pagi, kapten rumah! Ini ikan segar hasil tangkapan subuh buatmu!',
      'Ombak pagi tenang banget — cocok buat hari yang penuh rezeki!',
    ],
    morningGift: 'fish_reef',
    morningGiftLabel: 'Ikan Karang',
  },
};
