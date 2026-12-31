import type { NpcId, WeatherKind } from './types';

export type NpcActivity = 'shop' | 'flowers' | 'fountain' | 'forge' | 'mine_check' | 'cafe_break' | 'pier_watch' | 'research' | 'sunset_watch' | 'barista' | 'stroll' | 'festival' | 'shelter';

export interface NpcScheduleStop {
  npcId: NpcId;
  activity: NpcActivity;
  activityLabel: string;
  x: number;
  z: number;
  faceY?: number;
  bubbles: string[];
  dialogLine: string;
}

const STOPS: Record<NpcId, { startHour: number; endHour: number; stop: Omit<NpcScheduleStop, 'npcId'> }[]> = {
  sari: [
    {
      startHour: 5.5,
      endHour: 9,
      stop: {
        activity: 'flowers',
        activityLabel: 'Merawat bunga pagi',
        x: -7.8,
        z: -1.8,
        faceY: 0.4,
        bubbles: ['Bunga pagi segar!', 'Jangan lupa siram~'],
        dialogLine: 'Pagi! Aku lagi merawat bunga di depan toko biar aromanya sampai ke alun-alun.',
      },
    },
    {
      startHour: 9,
      endHour: 13,
      stop: {
        activity: 'shop',
        activityLabel: 'Menjaga Toko Bibit',
        x: -6.4,
        z: -2.1,
        faceY: 0.1,
        bubbles: ['Bibit segar siap!', 'Stok nanas ada~'],
        dialogLine: 'Lagi jaga Toko Bibit Sari nih! Mau cari bibit baru atau jual hasil panen?',
      },
    },
    {
      startHour: 13,
      endHour: 16,
      stop: {
        activity: 'fountain',
        activityLabel: 'Istirahat di Air Mancur',
        x: -2.5,
        z: 0.4,
        faceY: 1.5,
        bubbles: ['Air mancurnya sejuk', 'Angin siang enak!'],
        dialogLine: 'Rehat sebentar di dekat air mancur! Duduk di bangku plaza rasanya adem banget.',
      },
    },
    {
      startHour: 16,
      endHour: 24,
      stop: {
        activity: 'shop',
        activityLabel: 'Merapikan toko sore',
        x: -6.8,
        z: -2.2,
        faceY: 0.25,
        bubbles: ['Lampu toko menyala~', 'Sore yang hangat'],
        dialogLine: 'Sore menjelang malam, aku merapikan kios dulu. Tetap bisa belanja kapan aja kok!',
      },
    },
  ],
  budi: [
    {
      startHour: 5.5,
      endHour: 10,
      stop: {
        activity: 'forge',
        activityLabel: 'Menempa di bengkel',
        x: 5.4,
        z: -2.3,
        faceY: -0.4,
        bubbles: ['Trang! Besi kuat', 'Cangkul siap diasah'],
        dialogLine: 'Lagi menempa besi pagi ini! Kalau punya bijih dari tambang, alatmu bisa makin mantap.',
      },
    },
    {
      startHour: 10,
      endHour: 13.5,
      stop: {
        activity: 'mine_check',
        activityLabel: 'Cek keamanan tambang',
        x: 2.0,
        z: -5.4,
        faceY: -0.7,
        bubbles: ['Gua aman hari ini!', 'Bawa Palu ya'],
        dialogLine: 'Baru ngecek pintu Gua Tambang. Strukturnya aman — hati-hati jangan sampai stamina habis!',
      },
    },
    {
      startHour: 13.5,
      endHour: 16.5,
      stop: {
        activity: 'cafe_break',
        activityLabel: 'Ngopi di Kafe Kelapa',
        x: 2.9,
        z: 3.3,
        faceY: 1.2,
        bubbles: ['Kopinya mantap!', 'Istirahat siang dulu'],
        dialogLine: 'Abis panas-panasan di bengkel, paling pas minum Es Jus Kelapa buatan Raka!',
      },
    },
    {
      startHour: 16.5,
      endHour: 24,
      stop: {
        activity: 'forge',
        activityLabel: 'Berjaga di bengkel',
        x: 7.4,
        z: -2.2,
        faceY: -0.1,
        bubbles: ['Sapi sudah kenyang?', 'Saatnya beberes'],
        dialogLine: 'Udah mau malam! Jangan lupa isi palung pakan Ayam & Sapi di kandang kebunmu ya.',
      },
    },
  ],
  maya: [
    {
      startHour: 5.5,
      endHour: 10.5,
      stop: {
        activity: 'pier_watch',
        activityLabel: 'Memantau kejernihan laut',
        x: -7.0,
        z: 8.6,
        faceY: 0,
        bubbles: ['Airnya jernih!', 'Ada mutiara berkilau'],
        dialogLine: 'Lagi memantau ombak dari dermaga! Pelampung selamnya sudah siap kalau kamu mau turun.',
      },
    },
    {
      startHour: 10.5,
      endHour: 14,
      stop: {
        activity: 'research',
        activityLabel: 'Mencatat riset di plaza',
        x: -1.8,
        z: 2.8,
        faceY: 2.3,
        bubbles: ['Hmm, data karang...', 'Terumbu makin sehat'],
        dialogLine: 'Aku lagi mencatat perkembangan terumbu karang di buku lapangan. Terima kasih sudah bantu!',
      },
    },
    {
      startHour: 14,
      endHour: 17.5,
      stop: {
        activity: 'research',
        activityLabel: 'Merawat alat selam',
        x: -5.2,
        z: 5.8,
        faceY: 0.9,
        bubbles: ['Cek masker selam', 'Ikan koi lewat!'],
        dialogLine: 'Baru mengecek alat di Balai Selam. Bersihkan sampah laut biar warna karangnya makin terang!',
      },
    },
    {
      startHour: 17.5,
      endHour: 24,
      stop: {
        activity: 'sunset_watch',
        activityLabel: 'Menikmati senja pantai',
        x: -5.0,
        z: 6.9,
        faceY: 0.2,
        bubbles: ['Senjanya indah...', 'Suara ombak tenang'],
        dialogLine: 'Pemandangan pantai saat sore selalu bikin tenang. Besok kita lanjutkan riset laut lagi!',
      },
    },
  ],
  raka: [
    {
      startHour: 5.5,
      endHour: 9,
      stop: {
        activity: 'barista',
        activityLabel: 'Menyiapkan Kafe Kelapa',
        x: 4.5,
        z: 4.5,
        faceY: -0.9,
        bubbles: ['Kopi pagi siap!', 'Wangi kelapa segar'],
        dialogLine: 'Selamat pagi! Es Jus Kelapa baru diblender segar buat nemenin aktivitas bertanimu.',
      },
    },
    {
      startHour: 9,
      endHour: 14.5,
      stop: {
        activity: 'barista',
        activityLabel: 'Melayani di Kafe',
        x: 3.6,
        z: 4.6,
        faceY: -1.1,
        bubbles: ['Mampir Kafe yuk!', 'Sup ikan hangat~'],
        dialogLine: 'Lagi sibuk meracik minuman di Kafe Kelapa! Butuh tambahan stamina?',
      },
    },
    {
      startHour: 14.5,
      endHour: 17.5,
      stop: {
        activity: 'stroll',
        activityLabel: 'Cari inspirasi di alun-alun',
        x: 2.3,
        z: 1.0,
        faceY: -1.6,
        bubbles: ['Ide resep baru!', 'Plaza lagi ramai~'],
        dialogLine: 'Jalan-jalan sebentar di alun-alun nyari inspirasi resep baru buat menu kafe!',
      },
    },
    {
      startHour: 17.5,
      endHour: 24,
      stop: {
        activity: 'barista',
        activityLabel: 'Barista shift malam',
        x: 4.6,
        z: 4.2,
        faceY: -0.8,
        bubbles: ['Ngopi sore santai', 'Sup hangat malam~'],
        dialogLine: 'Lampu kafe sudah nyala! Cocok banget minum yang hangat sebelum pulang tidur ke kebun.',
      },
    },
  ],
  dewi: [
    {
      startHour: 5.5,
      endHour: 9.5,
      stop: {
        activity: 'stroll',
        activityLabel: 'Belanja bahan di Toko Sari',
        x: -4.4,
        z: -2.1,
        faceY: -1.1,
        bubbles: ['Cari stroberi segar~', 'Telur pagi mantap'],
        dialogLine: 'Pagi! Aku lagi pilih sayur & buah segar di depan Toko Sari buat eksperimen resep hari ini.',
      },
    },
    {
      startHour: 9.5,
      endHour: 13.5,
      stop: {
        activity: 'barista',
        activityLabel: 'Uji coba resep di Kafe',
        x: 2.2,
        z: 3.1,
        faceY: 1.0,
        bubbles: ['Hmm, tambah nanas!', 'Wanginya enak~'],
        dialogLine: 'Raka pinjamin pojok meja kafe buat aku nyoba resep baru. Mau cicip nanti di Festival Memasak?',
      },
    },
    {
      startHour: 13.5,
      endHour: 17.5,
      stop: {
        activity: 'fountain',
        activityLabel: 'Jalan santai di alun-alun',
        x: 2.1,
        z: -1.2,
        faceY: -1.4,
        bubbles: ['Ide kue baru!', 'Alun-alun ramai~'],
        dialogLine: 'Jalan-jalan siang ngeliat warga beraktivitas. Kalau kebunmu panen nanas, kabarin aku ya!',
      },
    },
    {
      startHour: 17.5,
      endHour: 24,
      stop: {
        activity: 'stroll',
        activityLabel: 'Mampir dekat gerbang Lapangan',
        x: 9.0,
        z: 0.9,
        faceY: -1.6,
        bubbles: ['Sore yang hangat', 'Dapur tutup dulu~'],
        dialogLine: 'Sore ini lagi ngecek tenda Lapangan Kota buat lomba masak nanti. Istirahat yang cukup ya!',
      },
    },
  ],
  nando: [
    {
      startHour: 5.5,
      endHour: 10,
      stop: {
        activity: 'pier_watch',
        activityLabel: 'Mengecek tali perahu',
        x: 0.9,
        z: 6.2,
        faceY: 0,
        bubbles: ['Ombak pagi tenang', 'Layar siap berlayar!'],
        dialogLine: 'Ahoy! Lagi mengecek perahu di jalur pantai selatan. Angin hari ini pas banget buat berlayar.',
      },
    },
    {
      startHour: 10,
      endHour: 13.5,
      stop: {
        activity: 'research',
        activityLabel: 'Diskusi ombak bareng Maya',
        x: -4.2,
        z: 6.6,
        faceY: -1.3,
        bubbles: ['Arus laut bagus!', 'Peta karang aman'],
        dialogLine: 'Baru ngobrol soal arus laut sama Maya. Makin bersih terumbu karangnya, makin banyak ikan lewat!',
      },
    },
    {
      startHour: 13.5,
      endHour: 17,
      stop: {
        activity: 'stroll',
        activityLabel: 'Cek paku & kayu di Bengkel',
        x: 5.8,
        z: -1.7,
        faceY: 0.7,
        bubbles: ['Perbaiki dayung dulu', 'Butuh kayu kuat'],
        dialogLine: 'Mampir bentar ke dekat Bengkel Budi buat ngecek besi & kayu perbaikan tiang layar perahuku.',
      },
    },
    {
      startHour: 17,
      endHour: 24,
      stop: {
        activity: 'sunset_watch',
        activityLabel: 'Menikmati senja dermaga',
        x: -1.8,
        z: 6.3,
        faceY: 0.1,
        bubbles: ['Senja laut indah...', 'Waktunya istirahat'],
        dialogLine: 'Gak ada yang ngalahin suara ombak waktu senja. Sampai ketemu di Balap Perahu Layar nanti!',
      },
    },
  ],
};

const FESTIVAL_POSITIONS: Record<NpcId, { x: number; z: number; faceY: number }> = {
  sari: { x: -2.4, z: -1.2, faceY: 0.7 },
  budi: { x: 2.4, z: -1.2, faceY: -0.7 },
  maya: { x: -2.4, z: 2.4, faceY: 2.4 },
  raka: { x: 2.4, z: 2.4, faceY: -2.4 },
  dewi: { x: -0.2, z: -2.0, faceY: 0 },
  nando: { x: 0.4, z: 2.8, faceY: Math.PI },
};

const SHELTER_POSITIONS: Record<NpcId, { x: number; z: number; faceY: number; label: string }> = {
  sari: { x: -6.8, z: -2.4, faceY: 0, label: 'Berteduh di toko' },
  budi: { x: 7.2, z: -2.4, faceY: 0, label: 'Berteduh di bengkel' },
  maya: { x: -6.6, z: 5.6, faceY: 0.5, label: 'Berteduh di balai' },
  raka: { x: 4.8, z: 4.6, faceY: -0.8, label: 'Berteduh di kafe' },
  dewi: { x: 3.6, z: 3.8, faceY: -0.6, label: 'Berteduh di kafe' },
  nando: { x: -7.8, z: 5.2, faceY: 0.4, label: 'Berteduh di balai' },
};

const DAY_OFF_BY_NPC: Partial<Record<NpcId, { weekday: number; label: string; x: number; z: number; line: string }>> = {
  sari: {
    weekday: 2, // Rabu
    label: 'Libur mingguan (Jalan-jalan)',
    x: -2.2,
    z: 0.8,
    line: 'Hari Rabu waktunya Toko Bibit libur! Enak banget jalan santai di dekat air mancur.',
  },
  budi: {
    weekday: 1, // Selasa
    label: 'Libur bengkel (Cek gua)',
    x: 1.8,
    z: -4.8,
    line: 'Selasa bengkelku tutup dulu! Aku lagi patroli santai di depan gerbang tambang.',
  },
  raka: {
    weekday: 0, // Senin
    label: 'Libur kafe (Santai siang)',
    x: 1.6,
    z: 2.0,
    line: 'Kafe Kelapa libur tiap Senin biar aku bisa istirahat & cari inspirasi menu baru!',
  },
  maya: {
    weekday: 3, // Kamis
    label: 'Libur balai (Riset bebas)',
    x: -5.4,
    z: 6.2,
    line: 'Balai Selam tutup setiap Kamis, tapi aku tetap senang mengawasi laut dari dermaga.',
  },
};

export function getNpcScheduleTarget(
  npcId: NpcId,
  timeMinutes: number,
  weather: WeatherKind,
  isFestivalDay: boolean,
  day = 1
): NpcScheduleStop {
  if (isFestivalDay) {
    const pos = FESTIVAL_POSITIONS[npcId];
    return {
      npcId,
      activity: 'festival',
      activityLabel: 'Merayakan Festival!',
      x: pos.x,
      z: pos.z,
      faceY: pos.faceY,
      bubbles: ['Hore, Festival!', 'Seru banget hari ini!', 'Selamat merayakan!'],
      dialogLine: 'Yey, hari Festival di Pulau Karang! Ayo kumpul & ramaikan lombanya!',
    };
  }

  const h = timeMinutes / 60;
  if (weather === 'rainy' && h >= 11 && h < 19) {
    const sh = SHELTER_POSITIONS[npcId];
    return {
      npcId,
      activity: 'shelter',
      activityLabel: sh.label,
      x: sh.x,
      z: sh.z,
      faceY: sh.faceY,
      bubbles: ['Hujannya deras~', 'Enak buat ngopi', 'Kebun pasti subur!'],
      dialogLine: 'Hujan turun lumayan deras nih, jadi aku berteduh dulu. Enaknya kebunmu tersiram otomatis!',
    };
  }

  const weekday = (Math.max(1, day) - 1) % 7;
  const off = DAY_OFF_BY_NPC[npcId];
  if (off && off.weekday === weekday && h >= 8 && h < 19) {
    return {
      npcId,
      activity: 'stroll',
      activityLabel: off.label,
      x: off.x,
      z: off.z,
      faceY: 0,
      bubbles: ['Hari libur~', 'Santai dulu ah!'],
      dialogLine: off.line,
    };
  }

  const list = STOPS[npcId];
  const match = list.find((s) => h >= s.startHour && h < s.endHour) ?? list[list.length - 1];
  return {
    npcId,
    ...match.stop,
  };
}

export const FRIEND_LINES: Record<NpcId, string> = {
  sari: 'Kamu sudah kayak keluarga sendiri di Pulau Karang! Aku selalu senang lihat kamu mampir.',
  budi: 'Kerja kerasmu di kebun dan tambang bikin aku bangga, kawan! Butuh bantuan apa saja bilang ya.',
  maya: 'Sejak kamu datang, laut di sekitar pulau jadi lebih cerah. Makasih sudah peduli sama alam kita!',
  raka: 'Minuman favoritmu sudah kuhafal di luar kepala! Kapan pun lelah, meja terbaik kafe selalu buatmu.',
  dewi: 'Bahan dari kebunmu selalu paling enak buat dimasak! Kamu partner dapur favoritku di pulau ini.',
  nando: 'Ombak setinggi apa pun terasa enteng kalau ada kawan sepertimu di dermaga, sobat!',
};
