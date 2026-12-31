export type ShopBuildingId = 'sari' | 'budi' | 'cafe' | 'maya';

export const WEEKDAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'] as const;
export const WEEKDAYS_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;

export interface ShopScheduleDef {
  id: ShopBuildingId;
  name: string;
  ownerName: string;
  openHour: number;
  closeHour: number;
  closedWeekday: number; // 0 = Senin .. 6 = Minggu
  closedOnFestival: boolean;
}

export const SHOP_SCHEDULES: Record<ShopBuildingId, ShopScheduleDef> = {
  sari: {
    id: 'sari',
    name: 'Toko Bibit Sari',
    ownerName: 'Sari',
    openHour: 8,
    closeHour: 17,
    closedWeekday: 2, // Rabu
    closedOnFestival: true,
  },
  budi: {
    id: 'budi',
    name: 'Bengkel & Peternakan Budi',
    ownerName: 'Budi',
    openHour: 8,
    closeHour: 17,
    closedWeekday: 1, // Selasa
    closedOnFestival: true,
  },
  cafe: {
    id: 'cafe',
    name: 'Kafe Kelapa',
    ownerName: 'Raka',
    openHour: 10,
    closeHour: 21,
    closedWeekday: 0, // Senin
    closedOnFestival: false,
  },
  maya: {
    id: 'maya',
    name: 'Balai Selam Maya',
    ownerName: 'Maya',
    openHour: 8,
    closeHour: 18,
    closedWeekday: 3, // Kamis
    closedOnFestival: true,
  },
};

export const SHOP_ORDER: ShopBuildingId[] = ['sari', 'budi', 'cafe', 'maya'];

export function getWeekdayIndex(day: number): number {
  return (Math.max(1, day) - 1) % 7;
}

export function getWeekdayName(day: number): string {
  return WEEKDAYS[getWeekdayIndex(day)];
}

export function getWeekdayShort(day: number): string {
  return WEEKDAYS_SHORT[getWeekdayIndex(day)];
}

function fmtHour(h: number): string {
  return `${String(Math.floor(h)).padStart(2, '0')}:00`;
}

export interface ShopOpenStatus {
  open: boolean;
  reason: string;
  hoursLabel: string;
  closedDayLabel: string;
}

export function getShopOpenStatus(
  shopId: ShopBuildingId,
  day: number,
  timeMinutes: number,
  festivalName: string | null
): ShopOpenStatus {
  const def = SHOP_SCHEDULES[shopId];
  const hoursLabel = `${fmtHour(def.openHour)}–${fmtHour(def.closeHour)}`;
  const closedDayLabel = WEEKDAYS[def.closedWeekday];
  const wd = getWeekdayIndex(day);
  const h = timeMinutes / 60;

  if (festivalName && def.closedOnFestival) {
    return {
      open: false,
      reason: `${def.name} tutup karena ${festivalName}! Ayo kumpul di lokasi festival.`,
      hoursLabel,
      closedDayLabel,
    };
  }
  if (wd === def.closedWeekday) {
    return {
      open: false,
      reason: `${def.name} libur hari ${closedDayLabel}. Buka kembali besok ${fmtHour(def.openHour)}!`,
      hoursLabel,
      closedDayLabel,
    };
  }
  if (h < def.openHour) {
    return {
      open: false,
      reason: `${def.name} belum buka — jam buka ${hoursLabel} (Libur ${closedDayLabel}).`,
      hoursLabel,
      closedDayLabel,
    };
  }
  if (h >= def.closeHour) {
    return {
      open: false,
      reason: `${def.name} sudah tutup — jam buka ${hoursLabel} (Libur ${closedDayLabel}).`,
      hoursLabel,
      closedDayLabel,
    };
  }
  return {
    open: true,
    reason: `Buka (${hoursLabel})`,
    hoursLabel,
    closedDayLabel,
  };
}
