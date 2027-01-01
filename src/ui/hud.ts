import {
  ANIMAL_DEFS,
  CAFE_ITEMS,
  COOKING_RECIPES,
  CROPS,
  CROP_ORDER,
  DECORATIONS,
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
  TOOLS,
  WATER_UPGRADE_COST,
  WOOD_BUNDLE_PRICE,
  WOOD_BUNDLE_QTY,
  WOOD_BUY_PRICE,
  getEffectiveSellPrice,
} from '../game/data';
import {
  CALENDAR_FESTIVALS,
  LANTERN_WISHES,
  NPC_BIRTHDAYS,
  NPC_HEART_EVENTS,
  getMarketTrendForDay,
  type HeartEventDef,
} from '../game/events';
import {
  SHOP_ORDER,
  SHOP_SCHEDULES,
  getShopOpenStatus,
  getWeekdayName,
  getWeekdayShort,
} from '../game/schedules';
import {
  BLUE_FEATHER_COST,
  BOUQUET_COST,
  DATING_MIN_HEARTS,
  MARRIAGE_MIN_HEARTS,
  MAX_NPC_HEARTS,
  ROMANCE_DIALOGS,
  getRelationshipStage,
} from '../game/romance';
import type { GameEngine } from '../game/engine';
import type { DailySummary, FestivalKind, HudSnapshot, ItemId, MinigameResult, NpcId } from '../game/types';
import { ITEM_ICONS, TOOL_ICONS, UI_ICONS } from './icons';
import { getMinigameIntro, mountFestivalMinigame } from './minigames';

type ShopTab = 'buy' | 'sell' | 'gifts' | 'upgrade' | 'materials' | 'animals' | 'decor';
type BagTab = 'overview' | 'items' | 'villagers' | 'animals';

export class HudController {
  private engine: GameEngine;
  private latest: HudSnapshot | null = null;
  private activeShopTab: ShopTab = 'buy';
  private activeBagTab: BagTab = 'overview';
  private cleanupMinigame: (() => void) | null = null;

  private titleScreen = document.getElementById('title-screen')!;
  private hud = document.getElementById('hud')!;
  private btnStart = document.getElementById('btn-start')!;
  private btnContinue = document.getElementById('btn-continue')!;

  private hudClockCard = document.getElementById('hud-clock-card')!;
  private weatherIcon = document.getElementById('weather-icon')!;
  private hudDay = document.getElementById('hud-day')!;
  private hudTime = document.getElementById('hud-time')!;
  private hudGold = document.getElementById('hud-gold')!;
  private staminaFill = document.getElementById('stamina-fill') as HTMLDivElement;
  private hudStamina = document.getElementById('hud-stamina')!;
  private contextBanner = document.getElementById('context-banner')!;
  private fishingBanner = document.getElementById('fishing-banner')!;
  private fishingText = document.getElementById('fishing-text')!;
  private fishingProgress = document.getElementById('fishing-progress') as HTMLDivElement;

  private btnZoneTown = document.getElementById('btn-zone-town')!;
  private btnZoneMine = document.getElementById('btn-zone-mine')!;
  private btnZoneReef = document.getElementById('btn-zone-reef')!;
  private btnZonePlaza = document.getElementById('btn-zone-plaza')!;
  private btnZoneBeach = document.getElementById('btn-zone-beach')!;
  private btnZoneCafe = document.getElementById('btn-zone-cafe')!;
  private btnZoneExit = document.getElementById('btn-zone-exit')!;
  private reefChipLabel = document.getElementById('reef-chip-label')!;
  private exitChipLabel = document.getElementById('exit-chip-label')!;
  private btnFestival = document.getElementById('btn-festival')!;
  private festChipLabel = document.getElementById('fest-chip-label')!;

  private seedPicker = document.getElementById('seed-picker')!;
  private hotbar = document.getElementById('hotbar')!;
  private actionFab = document.getElementById('btn-action')!;
  private actionFabIcon = document.getElementById('action-fab-icon')!;
  private actionFabLabel = document.getElementById('action-fab-label')!;

  private modalBackdrop = document.getElementById('modal-backdrop')!;
  private shopModal = document.getElementById('shop-modal')!;
  private shopTitle = document.getElementById('shop-title')!;
  private shopSubtitle = document.getElementById('shop-subtitle')!;
  private shopNote = document.getElementById('shop-note')!;
  private shopContent = document.getElementById('shop-content')!;
  private shopGold = document.getElementById('shop-gold')!;
  private bagModal = document.getElementById('bag-modal')!;
  private bagContent = document.getElementById('bag-content')!;
  private cafeModal = document.getElementById('cafe-modal')!;
  private cafeContent = document.getElementById('cafe-content')!;
  private cafeGold = document.getElementById('cafe-gold')!;
  private cafeStamina = document.getElementById('cafe-stamina')!;
  private calendarModal = document.getElementById('calendar-modal')!;
  private calTitle = document.getElementById('cal-title')!;
  private calendarContent = document.getElementById('calendar-content')!;
  private calTrendFoot = document.getElementById('cal-trend-foot')!;
  private festivalModal = document.getElementById('festival-modal')!;
  private btnCloseFestival = document.getElementById('btn-close-festival') as HTMLButtonElement;
  private minigameLocked = false;
  private festTitle = document.getElementById('fest-title')!;
  private festSubtitle = document.getElementById('fest-subtitle')!;
  private festivalContent = document.getElementById('festival-content')!;
  private eventModal = document.getElementById('event-modal')!;
  private eventTitle = document.getElementById('event-title')!;
  private eventSubtitle = document.getElementById('event-subtitle')!;
  private eventContent = document.getElementById('event-content')!;
  private homeModal = document.getElementById('home-modal')!;
  private homeTitle = document.getElementById('home-title')!;
  private homeSubtitle = document.getElementById('home-subtitle')!;
  private homeContent = document.getElementById('home-content')!;
  private weddingModal = document.getElementById('wedding-modal')!;
  private weddingTitle = document.getElementById('wedding-title')!;
  private weddingSubtitle = document.getElementById('wedding-subtitle')!;
  private weddingBody = document.getElementById('wedding-body')!;
  private dialogModal = document.getElementById('dialog-modal')!;
  private dialogAvatar = document.getElementById('dialog-avatar')!;
  private dialogName = document.getElementById('dialog-name')!;
  private dialogText = document.getElementById('dialog-text')!;
  private dialogActions = document.getElementById('dialog-actions')!;
  private summaryModal = document.getElementById('summary-modal')!;
  private summaryWeather = document.getElementById('summary-weather')!;
  private summaryTitle = document.getElementById('summary-title')!;
  private summarySubtitle = document.getElementById('summary-subtitle')!;
  private summaryBody = document.getElementById('summary-body')!;

  private popupLayer = document.getElementById('popup-layer')!;
  private npcBubbleLayer = document.getElementById('npc-bubble-layer')!;
  private toastLayer = document.getElementById('toast-layer')!;
  private audioBtnIcon = document.getElementById('audio-btn-icon')!;

  constructor(engine: GameEngine) {
    this.engine = engine;
    this.mountStaticIcons();
    this.buildHotbar();
    this.bindControls();
    this.bindJoystick();

    if (this.engine.hasSave()) {
      this.btnContinue.classList.remove('hidden');
      this.btnStart.textContent = 'Pulau Baru';
      this.btnStart.classList.remove('btn-primary');
      this.btnStart.classList.add('btn-ghost');
      this.btnContinue.classList.remove('btn-secondary');
      this.btnContinue.classList.add('btn-primary');
    }
  }

  private mountStaticIcons(): void {
    document.querySelector('.title-crest')!.innerHTML = `<span class="icon-slot icon-lg">${UI_ICONS.sun}</span>`;
    document.getElementById('gold-icon')!.innerHTML = UI_ICONS.coin;
    document.getElementById('energy-icon')!.innerHTML = UI_ICONS.energy;
    document.getElementById('bag-btn-icon')!.innerHTML = UI_ICONS.bag;
    document.getElementById('shop-btn-icon')!.innerHTML = UI_ICONS.shop;
    document.getElementById('audio-btn-icon')!.innerHTML = UI_ICONS.soundOn;
    document.getElementById('camera-btn-icon')!.innerHTML = UI_ICONS.camera;
    document.getElementById('sleep-btn-icon')!.innerHTML = UI_ICONS.sleep;
    document.getElementById('town-chip-icon')!.innerHTML = UI_ICONS.town;
    document.getElementById('mine-chip-icon')!.innerHTML = UI_ICONS.mine;
    document.getElementById('reef-chip-icon')!.innerHTML = UI_ICONS.reef;
    document.getElementById('plaza-chip-icon')!.innerHTML = UI_ICONS.festival;
    document.getElementById('beach-chip-icon')!.innerHTML = UI_ICONS.sun;
    document.getElementById('cafe-chip-icon')!.innerHTML = UI_ICONS.cafe;
    document.getElementById('fest-chip-icon')!.innerHTML = UI_ICONS.festival;
    this.actionFabIcon.innerHTML = UI_ICONS.action;
  }

  private buildHotbar(): void {
    this.hotbar.innerHTML = '';
    for (const tool of TOOLS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tool-slot';
      btn.dataset.tool = tool.id;
      btn.id = `tool-${tool.id}`;
      btn.setAttribute('aria-label', `${tool.name} (${tool.key})`);
      btn.innerHTML = `
        <span class="tool-key">${tool.key}</span>
        <span class="tool-badge hidden" id="badge-${tool.id}"></span>
        <span class="icon-slot icon-md">${TOOL_ICONS[tool.id]}</span>
        <span class="tool-label">${tool.name}</span>
      `;
      btn.addEventListener('click', () => this.engine.selectTool(tool.id));
      this.hotbar.appendChild(btn);
    }
  }

  private bindControls(): void {
    this.btnStart.addEventListener('click', () => {
      const reset = this.engine.hasSave();
      this.titleScreen.classList.add('hidden');
      this.hud.classList.remove('hidden');
      this.engine.startGame(reset);
    });

    this.btnContinue.addEventListener('click', () => {
      this.titleScreen.classList.add('hidden');
      this.hud.classList.remove('hidden');
      this.engine.startGame(false);
    });

    this.btnZoneTown.addEventListener('click', () => this.engine.enterZone('town'));
    this.btnZoneMine.addEventListener('click', () => this.engine.enterZone('mine'));
    this.btnZoneReef.addEventListener('click', () => this.engine.enterZone('reef'));
    this.btnZonePlaza.addEventListener('click', () => this.engine.enterZone('plaza'));
    this.btnZoneBeach.addEventListener('click', () => this.engine.enterZone('beach'));
    this.btnZoneCafe.addEventListener('click', () => this.openCafe());
    this.btnZoneExit.addEventListener('click', () => {
      const z = this.latest?.zone;
      if (
        z === 'mine' ||
        z === 'reef' ||
        z === 'plaza' ||
        z === 'beach' ||
        z === 'sari_interior' ||
        z === 'budi_interior' ||
        z === 'cafe_interior' ||
        z === 'maya_interior'
      ) {
        this.engine.enterZone('town');
      } else {
        this.engine.enterZone('island');
      }
    });
    this.btnFestival.addEventListener('click', () => this.engine.claimFestival());

    this.hudClockCard.addEventListener('click', () => this.openCalendar());
    document.getElementById('btn-bag')!.addEventListener('click', () => this.openBag());
    document.getElementById('btn-shop')!.addEventListener('click', () => {
      if (this.latest?.zone === 'sari_interior') this.openShop('buy');
      else if (this.latest?.zone === 'budi_interior') this.openShop('upgrade');
      else this.showToast('Masuk ke Toko Bibit Sari (bibit/jual) atau Bengkel Budi (alat, bahan & ternak) dulu!', 'info');
    });
    document.getElementById('btn-audio')!.addEventListener('click', () => this.engine.toggleAudio());
    document.getElementById('btn-camera')!.addEventListener('click', () => this.engine.cycleCameraAngle());
    document.getElementById('btn-sleep-quick')!.addEventListener('click', () => {
      if (this.latest?.zone === 'home_interior') this.engine.sleepToNextDay();
      else {
        this.engine.enterZone('home_interior');
        this.showToast('Arahkan ke Kasur di dalam rumah untuk tidur!', 'info');
      }
    });
    this.actionFab.addEventListener('click', () => this.engine.triggerPrimaryAction());

    document.getElementById('btn-close-shop')!.addEventListener('click', () => this.closeModals());
    document.getElementById('btn-close-bag')!.addEventListener('click', () => this.closeModals());
    document.getElementById('btn-close-cafe')!.addEventListener('click', () => this.closeModals());
    document.getElementById('btn-close-calendar')!.addEventListener('click', () => this.closeModals());
    this.btnCloseFestival.addEventListener('click', () => {
      if (this.minigameLocked) {
        this.showToast('Selesaikan minigame dulu sebelum menutup!', 'warn');
        return;
      }
      this.closeModals();
    });
    document.getElementById('btn-close-event')!.addEventListener('click', () => this.closeModals());
    document.getElementById('btn-close-home')!.addEventListener('click', () => this.closeModals());
    document.getElementById('btn-wedding-done')!.addEventListener('click', () => {
      this.closeModals();
      this.engine.enterZone('plaza');
    });
    document.getElementById('btn-next-day')!.addEventListener('click', () => this.closeModals());
    document.getElementById('btn-reset-save')!.addEventListener('click', () => {
      this.closeModals();
      this.engine.resetSave();
    });

    document.getElementById('tab-buy')!.addEventListener('click', () => this.switchShopTab('buy'));
    document.getElementById('tab-sell')!.addEventListener('click', () => this.switchShopTab('sell'));
    document.getElementById('tab-gifts')!.addEventListener('click', () => this.switchShopTab('gifts'));
    document.getElementById('tab-upgrade')!.addEventListener('click', () => this.switchShopTab('upgrade'));
    document.getElementById('tab-materials')!.addEventListener('click', () => this.switchShopTab('materials'));
    document.getElementById('tab-animals')!.addEventListener('click', () => this.switchShopTab('animals'));
    document.getElementById('tab-decor')!.addEventListener('click', () => this.switchShopTab('decor'));

    this.bagModal.querySelectorAll('[data-bag-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeBagTab = (btn as HTMLButtonElement).dataset.bagTab as BagTab;
        this.renderBag();
      });
    });

    this.modalBackdrop.addEventListener('click', (e) => {
      if (
        e.target === this.modalBackdrop &&
        !this.minigameLocked &&
        this.summaryModal.classList.contains('hidden') &&
        this.weddingModal.classList.contains('hidden')
      ) {
        this.closeModals();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (!this.latest?.started) return;
      if (e.code === 'KeyB') {
        if (this.minigameLocked) {
          this.showToast('Selesaikan minigame dulu!', 'warn');
          return;
        }
        if (this.bagModal.classList.contains('hidden')) this.openBag();
        else this.closeModals();
      } else if (e.code === 'Escape') {
        if (this.minigameLocked) {
          this.showToast('Selesaikan minigame dulu!', 'warn');
          return;
        }
        if (this.summaryModal.classList.contains('hidden') && this.weddingModal.classList.contains('hidden')) {
          this.closeModals();
        }
      }
    });
  }

  private bindJoystick(): void {
    const zone = document.getElementById('joystick-zone')!;
    const knob = document.getElementById('joystick-knob') as HTMLDivElement;
    let pointerId: number | null = null;
    let originX = 0;
    let originY = 0;
    const maxRadius = 34;

    const reset = () => {
      pointerId = null;
      knob.style.transform = 'translate(0px, 0px)';
      this.engine.setJoystick(0, 0);
    };

    zone.addEventListener('pointerdown', (e) => {
      pointerId = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      const rect = zone.getBoundingClientRect();
      originX = rect.left + rect.width / 2;
      originY = rect.top + rect.height / 2;
    });
    zone.addEventListener('pointermove', (e) => {
      if (pointerId !== e.pointerId) return;
      const dx = e.clientX - originX;
      const dy = e.clientY - originY;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, maxRadius);
      const angle = Math.atan2(dy, dx);
      const ox = Math.cos(angle) * clamped;
      const oy = Math.sin(angle) * clamped;
      knob.style.transform = `translate(${ox}px, ${oy}px)`;
      this.engine.setJoystick(ox / maxRadius, oy / maxRadius);
    });
    zone.addEventListener('pointerup', reset);
    zone.addEventListener('pointercancel', reset);
  }

  update(snapshot: HudSnapshot): void {
    this.latest = snapshot;
    if (!snapshot.started) return;

    this.hudDay.textContent = `${getWeekdayShort(snapshot.day)} · ${snapshot.seasonName} ${snapshot.seasonDay}`;
    this.hudTime.textContent = snapshot.timeText;
    this.hudGold.textContent = `${snapshot.gold}g`;
    this.weatherIcon.innerHTML = snapshot.weather === 'rainy' ? UI_ICONS.rain : UI_ICONS.sun;
    this.audioBtnIcon.innerHTML = snapshot.audioEnabled ? UI_ICONS.soundOn : UI_ICONS.soundOff;

    const pct = Math.max(0, Math.min(100, (snapshot.stamina / snapshot.maxStamina) * 100));
    this.staminaFill.style.width = `${pct}%`;
    this.staminaFill.style.background =
      pct > 45 ? 'linear-gradient(90deg, #52cf6b, #8ae36f)' : pct > 20 ? '#f4b63f' : '#eb5757';
    this.hudStamina.textContent = `${Math.round(snapshot.stamina)}`;

    // Zone bar
    this.btnZonePlaza.classList.add('hidden');
    this.btnZoneBeach.classList.add('hidden');
    if (snapshot.zone === 'island') {
      this.btnZoneTown.classList.remove('hidden');
      this.btnZoneExit.classList.add('hidden');
      this.btnZoneMine.classList.add('hidden');
      this.btnZoneReef.classList.add('hidden');
      this.btnZoneCafe.classList.add('hidden');
    } else if (snapshot.zone === 'home_interior') {
      this.btnZoneTown.classList.add('hidden');
      this.btnZoneMine.classList.add('hidden');
      this.btnZoneReef.classList.add('hidden');
      this.btnZoneCafe.classList.add('hidden');
      this.btnZoneExit.classList.remove('hidden');
      this.exitChipLabel.textContent = `← Kebun (Rumah Lv.${snapshot.houseLevel})`;
    } else if (snapshot.zone === 'town') {
      this.btnZoneTown.classList.add('hidden');
      this.btnZoneExit.classList.remove('hidden');
      this.exitChipLabel.textContent = '← Kebun';
      this.btnZoneMine.classList.remove('hidden');
      this.btnZoneReef.classList.remove('hidden');
      this.btnZonePlaza.classList.remove('hidden');
      this.btnZoneBeach.classList.remove('hidden');
      this.btnZoneCafe.classList.add('hidden');
      this.reefChipLabel.textContent = `Selam ${snapshot.reefHealthPct}%`;
    } else if (snapshot.zone === 'plaza') {
      this.btnZoneTown.classList.add('hidden');
      this.btnZoneMine.classList.add('hidden');
      this.btnZoneReef.classList.add('hidden');
      this.btnZoneCafe.classList.add('hidden');
      this.btnZoneExit.classList.remove('hidden');
      this.exitChipLabel.textContent = '← Kota (Lapangan)';
    } else if (snapshot.zone === 'beach') {
      this.btnZoneTown.classList.add('hidden');
      this.btnZoneMine.classList.add('hidden');
      this.btnZoneReef.classList.add('hidden');
      this.btnZoneCafe.classList.add('hidden');
      this.btnZoneExit.classList.remove('hidden');
      this.exitChipLabel.textContent = '← Kota (Pantai)';
    } else if (
      snapshot.zone === 'sari_interior' ||
      snapshot.zone === 'budi_interior' ||
      snapshot.zone === 'cafe_interior' ||
      snapshot.zone === 'maya_interior'
    ) {
      this.btnZoneTown.classList.add('hidden');
      this.btnZoneMine.classList.add('hidden');
      this.btnZoneReef.classList.add('hidden');
      this.btnZoneCafe.classList.add('hidden');
      this.btnZoneExit.classList.remove('hidden');
      const roomLabel =
        snapshot.zone === 'sari_interior'
          ? 'Toko Sari'
          : snapshot.zone === 'budi_interior'
            ? 'Bengkel Budi'
            : snapshot.zone === 'cafe_interior'
              ? 'Kafe Kelapa'
              : 'Balai Selam';
      this.exitChipLabel.textContent = `← Kota (${roomLabel})`;
    } else if (snapshot.zone === 'mine') {
      this.btnZoneTown.classList.add('hidden');
      this.btnZoneMine.classList.add('hidden');
      this.btnZoneReef.classList.add('hidden');
      this.btnZoneCafe.classList.add('hidden');
      this.btnZoneExit.classList.remove('hidden');
      this.exitChipLabel.textContent = `← Kota (Gua Lt.${snapshot.mineFloor})`;
    } else {
      this.btnZoneTown.classList.add('hidden');
      this.btnZoneMine.classList.add('hidden');
      this.btnZoneReef.classList.add('hidden');
      this.btnZoneCafe.classList.add('hidden');
      this.btnZoneExit.classList.remove('hidden');
      this.exitChipLabel.textContent = `← Kota (Karang ${snapshot.reefHealthPct}%)`;
    }

    if (
      snapshot.currentFestival &&
      !snapshot.festivalClaimed &&
      (snapshot.zone === 'island' ||
        snapshot.zone === 'town' ||
        snapshot.zone === 'plaza' ||
        snapshot.zone === 'beach')
    ) {
      this.btnFestival.classList.remove('hidden');
      this.festChipLabel.textContent = `${snapshot.currentFestival.name}!`;
    } else {
      this.btnFestival.classList.add('hidden');
    }

    this.hotbar.querySelectorAll('.tool-slot').forEach((el) => {
      const btn = el as HTMLButtonElement;
      btn.classList.toggle('active', btn.dataset.tool === snapshot.selectedTool);
    });

    const waterBadge = document.getElementById('badge-water')!;
    waterBadge.classList.remove('hidden');
    waterBadge.textContent = `${snapshot.waterLevel}`;

    const seedBadge = document.getElementById('badge-seed')!;
    seedBadge.classList.remove('hidden');
    seedBadge.textContent = `${snapshot.seeds[snapshot.selectedSeed]}`;

    if (snapshot.selectedTool === 'seed' && snapshot.zone === 'island') {
      this.seedPicker.classList.remove('hidden');
      this.seedPicker.innerHTML = CROP_ORDER.map((id) => {
        const def = CROPS[id];
        const qty = snapshot.seeds[id];
        return `<button type="button" class="seed-chip ${snapshot.selectedSeed === id ? 'active' : ''} ${qty <= 0 ? 'empty' : ''}" data-seed="${id}">
          <span class="icon-slot icon-xs">${ITEM_ICONS[id]}</span>
          <span>${def.name.split(' ')[0]} (${qty})</span>
        </button>`;
      }).join('');
      this.seedPicker.querySelectorAll('[data-seed]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.engine.selectSeed((btn as HTMLButtonElement).dataset.seed as typeof CROP_ORDER[number]);
        });
      });
    } else {
      this.seedPicker.classList.add('hidden');
    }

    if (snapshot.context.label) {
      this.contextBanner.classList.remove('hidden');
      this.contextBanner.textContent = snapshot.context.label;
      this.actionFab.classList.add('highlight');
    } else {
      this.contextBanner.classList.add('hidden');
      this.actionFab.classList.remove('highlight');
    }
    this.actionFabLabel.textContent = snapshot.context.shortLabel;

    if (snapshot.fishingPhase === 'waiting') {
      this.fishingBanner.classList.remove('hidden', 'bite');
      this.fishingText.textContent = 'Menunggu ikan menyambar...';
      this.fishingProgress.style.width = '100%';
    } else if (snapshot.fishingPhase === 'bite') {
      this.fishingBanner.classList.remove('hidden');
      this.fishingBanner.classList.add('bite');
      this.fishingText.textContent = '! TARIK SEKARANG !';
      this.fishingProgress.style.width = `${Math.round(snapshot.fishingProgress * 100)}%`;
    } else {
      this.fishingBanner.classList.add('hidden');
    }

    if (!this.shopModal.classList.contains('hidden')) {
      this.shopGold.textContent = `${snapshot.gold}g`;
    }
  }

  private getAllowedShopTabs(): ShopTab[] {
    if (this.latest?.zone === 'budi_interior') return ['upgrade', 'materials', 'animals', 'decor'];
    return ['buy', 'sell', 'gifts'];
  }

  openShop(tab?: ShopTab): void {
    const allowed = this.getAllowedShopTabs();
    const targetTab = tab && allowed.includes(tab) ? tab : allowed[0];
    this.closeAllInnerModals();
    this.activeShopTab = targetTab;
    this.modalBackdrop.classList.remove('hidden');
    this.shopModal.classList.remove('hidden');
    this.engine.setPaused(true);
    this.renderShop();
  }

  private switchShopTab(tab: ShopTab): void {
    const allowed = this.getAllowedShopTabs();
    this.activeShopTab = allowed.includes(tab) ? tab : allowed[0];
    this.renderShop();
  }

  private renderShop(): void {
    if (!this.latest) return;
    const s = this.latest;
    this.shopGold.textContent = `${s.gold}g`;

    const isBudi = s.zone === 'budi_interior';
    const allowed = this.getAllowedShopTabs();
    if (!allowed.includes(this.activeShopTab)) this.activeShopTab = allowed[0];

    if (isBudi) {
      this.shopTitle.textContent = 'Bengkel & Peternakan Budi';
      this.shopSubtitle.textContent = 'Upgrade alat/rumah, beli kayu & batu, ternak & dekorasi';
      this.shopNote.textContent = 'Kayu & Batu juga tumbuh tiap pagi di Kebun & Tambang';
    } else {
      this.shopTitle.textContent = 'Toko Bibit Sari';
      this.shopSubtitle.textContent = 'Bibit tanaman musiman, jual hasil panen & hadiah cinta';
      this.shopNote.textContent = 'Jual langsung di sini, atau lewat Kotak Kirim (+10%)';
    }

    (['buy', 'sell', 'gifts', 'upgrade', 'materials', 'animals', 'decor'] as ShopTab[]).forEach((t) => {
      const btn = document.getElementById(`tab-${t}`)!;
      btn.classList.toggle('hidden', !allowed.includes(t));
      btn.classList.toggle('active', this.activeShopTab === t);
    });

    if (this.activeShopTab === 'buy') {
      this.shopContent.innerHTML = CROP_ORDER.map((id) => {
        const crop = CROPS[id];
        return `<div class="shop-row">
          <div class="shop-row-icon"><span class="icon-slot icon-md">${ITEM_ICONS[id]}</span></div>
          <div class="shop-row-info">
            <strong>${crop.name}</strong>
            <span>${crop.growDays} hari • Jual ${crop.sellPrice}g • Dimiliki: ${s.seeds[id]}</span>
          </div>
          <div class="shop-row-actions">
            <button type="button" class="btn-primary" data-buy="${id}" data-qty="1">Beli ${crop.seedPrice}g</button>
            <button type="button" class="btn-ghost" data-buy="${id}" data-qty="3">3× (${crop.seedPrice * 3}g)</button>
          </div>
        </div>`;
      }).join('');
      this.shopContent.querySelectorAll('[data-buy]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const el = btn as HTMLButtonElement;
          this.engine.buySeed(el.dataset.buy as typeof CROP_ORDER[number], Number(el.dataset.qty));
          this.renderShop();
        });
      });
    } else if (this.activeShopTab === 'sell') {
      const entries = (Object.keys(s.items) as ItemId[]).filter((id) => s.items[id] > 0);
      const trendHtml = `<div class="trend-banner">
        <span>Tren Hari Ini: ${s.marketTrendLabel}</span>
        <span>Kotak Kirim +10%</span>
      </div>`;
      if (entries.length === 0) {
        this.shopContent.innerHTML =
          trendHtml +
          `<div class="shop-row"><div class="shop-row-info"><strong>Tas hasil masih kosong</strong><span>Panen kebun, ambil telur/susu, tambang ore, selam terumbu, atau memancing!</span></div></div>`;
        return;
      }
      this.shopContent.innerHTML =
        trendHtml +
        entries
          .map((id) => {
            const def = ITEMS[id];
            const qty = s.items[id];
            const unitPrice = getEffectiveSellPrice(id, s.day, false);
            const boosted = unitPrice > def.sellPrice;
            const priceText = boosted
              ? `<span class="price-boost">${unitPrice}g ▲</span> (normal ${def.sellPrice}g) • total ${unitPrice * qty}g`
              : `Harga satuan ${unitPrice}g (total ${unitPrice * qty}g)`;
            return `<div class="shop-row">
              <div class="shop-row-icon"><span class="icon-slot icon-md">${ITEM_ICONS[id]}</span></div>
              <div class="shop-row-info">
                <strong>${def.name} ×${qty}</strong>
                <span>${priceText}</span>
              </div>
              <div class="shop-row-actions">
                <button type="button" class="btn-leaf" data-sell="${id}" data-qty="1">Jual 1</button>
                ${qty > 1 ? `<button type="button" class="btn-ghost" data-sell="${id}" data-qty="${qty}">Semua</button>` : ''}
              </div>
            </div>`;
          })
          .join('');
      this.shopContent.querySelectorAll('[data-sell]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const el = btn as HTMLButtonElement;
          this.engine.sellItemDirect(el.dataset.sell as ItemId, Number(el.dataset.qty));
          this.renderShop();
        });
      });
    } else if (this.activeShopTab === 'gifts') {
      this.shopContent.innerHTML = `
        <div class="section-label">Hadiah Cinta &amp; Pernikahan</div>
        <div class="shop-row romance-card">
          <div class="shop-row-icon"><span class="icon-slot icon-md">${UI_ICONS.heart}</span></div>
          <div class="shop-row-info">
            <strong>Kalung Kerang (Pacaran)</strong>
            <span>Berikan ke warga dengan ≥ ${DATING_MIN_HEARTS}♥ untuk mulai berpacaran!</span>
          </div>
          <div class="shop-row-actions">
            ${
              s.spouseId || s.datingNpcId
                ? `<button type="button" class="btn-ghost" disabled>Sudah Berpasangan</button>`
                : s.hasBouquet
                  ? `<button type="button" class="btn-ghost" disabled>Di Tas</button>`
                  : `<button type="button" class="btn-primary" id="btn-buy-bouquet">${BOUQUET_COST}g</button>`
            }
          </div>
        </div>
        <div class="shop-row romance-card">
          <div class="shop-row-icon"><span class="icon-slot icon-md">${UI_ICONS.festival}</span></div>
          <div class="shop-row-info">
            <strong>Bulu Biru Karang (Menikah)</strong>
            <span>Lamar warga dengan ≥ ${MARRIAGE_MIN_HEARTS}♥ (syarat Rumah Lv.3 Resort Karang Agung)!</span>
          </div>
          <div class="shop-row-actions">
            ${
              s.spouseId
                ? `<button type="button" class="btn-ghost" disabled>Sudah Menikah ♥</button>`
                : s.hasBlueFeather
                  ? `<button type="button" class="btn-ghost" disabled>Di Tas</button>`
                  : `<button type="button" class="btn-secondary" id="btn-buy-feather">${BLUE_FEATHER_COST}g</button>`
            }
          </div>
        </div>`;

      document.getElementById('btn-buy-bouquet')?.addEventListener('click', () => {
        this.engine.buyBouquet();
        this.renderShop();
      });
      document.getElementById('btn-buy-feather')?.addEventListener('click', () => {
        this.engine.buyBlueFeather();
        this.renderShop();
      });
    } else if (this.activeShopTab === 'upgrade') {
      const nextHouse = HOUSE_UPGRADES.find((h) => h.level === s.houseLevel + 1);
      const houseHtml = nextHouse
        ? `<div class="shop-row">
            <div class="shop-row-icon"><span class="icon-slot icon-md">${UI_ICONS.home}</span></div>
            <div class="shop-row-info">
              <strong>Upgrade Rumah: ${nextHouse.name}</strong>
              <span>${nextHouse.description}</span>
              <span>Syarat: ${nextHouse.price}g, ${nextHouse.woodCost} Kayu (${s.items.wood}), ${nextHouse.stoneCost} Batu (${s.items.stone})${nextHouse.goldOreCost > 0 ? `, ${nextHouse.goldOreCost} Emas (${s.items.gold_ore})` : ''}</span>
            </div>
            <div class="shop-row-actions">
              <button type="button" class="btn-primary" id="btn-upg-house">Bangun</button>
            </div>
          </div>`
        : `<div class="shop-row"><div class="shop-row-icon"><span class="icon-slot icon-md">${UI_ICONS.home}</span></div><div class="shop-row-info"><strong>Resort Karang Agung (Maks)</strong><span>Rumah impianmu sudah maksimal! Stamina maks ${s.maxStamina}.</span></div></div>`;

      this.shopContent.innerHTML =
        `<div class="section-label">Rumah</div>` +
        houseHtml +
        `<div class="section-label">Peralatan</div>
        <div class="shop-row">
          <div class="shop-row-icon"><span class="icon-slot icon-md">${TOOL_ICONS.water}</span></div>
          <div class="shop-row-info">
            <strong>Penyiram Emas</strong>
            <span>Kapasitas 40 &amp; siram 3 petak sejajar.</span>
          </div>
          <div class="shop-row-actions">
            ${s.waterUpgraded ? `<button type="button" class="btn-ghost" disabled>Dimiliki</button>` : `<button type="button" class="btn-secondary" id="btn-upg-water">${WATER_UPGRADE_COST}g</button>`}
          </div>
        </div>
        <div class="shop-row">
          <div class="shop-row-icon"><span class="icon-slot icon-md">${TOOL_ICONS.hoe}</span></div>
          <div class="shop-row-info">
            <strong>Cangkul Besi</strong>
            <span>Mencangkul 3 petak sejajar! (${HOE_UPGRADE_COST}g + ${HOE_UPGRADE_IRON} Bijih Besi, punya ${s.items.iron_ore})</span>
          </div>
          <div class="shop-row-actions">
            ${s.hoeUpgraded ? `<button type="button" class="btn-ghost" disabled>Dimiliki</button>` : `<button type="button" class="btn-secondary" id="btn-upg-hoe">Upgrade</button>`}
          </div>
        </div>
        <div class="shop-row">
          <div class="shop-row-icon"><span class="icon-slot icon-md">${TOOL_ICONS.hammer}</span></div>
          <div class="shop-row-info">
            <strong>Beliung Emas</strong>
            <span>2× hasil tambang &amp; hemat stamina! (${PICKAXE_UPGRADE_COST}g + ${PICKAXE_UPGRADE_GOLD} Bijih Emas, punya ${s.items.gold_ore})</span>
          </div>
          <div class="shop-row-actions">
            ${s.pickaxeUpgraded ? `<button type="button" class="btn-ghost" disabled>Dimiliki</button>` : `<button type="button" class="btn-secondary" id="btn-upg-pick">Upgrade</button>`}
          </div>
        </div>`;

      document.getElementById('btn-upg-house')?.addEventListener('click', () => {
        this.engine.upgradeHouse();
        this.renderShop();
      });
      document.getElementById('btn-upg-water')?.addEventListener('click', () => {
        this.engine.upgradeWateringCan();
        this.renderShop();
      });
      document.getElementById('btn-upg-hoe')?.addEventListener('click', () => {
        this.engine.upgradeHoe();
        this.renderShop();
      });
      document.getElementById('btn-upg-pick')?.addEventListener('click', () => {
        this.engine.upgradePickaxe();
        this.renderShop();
      });
    } else if (this.activeShopTab === 'materials') {
      this.shopContent.innerHTML = `
        <div class="stats-strip">
          <div class="stat-box"><strong>${s.items.wood}</strong><span>Kayu Kelapa</span></div>
          <div class="stat-box"><strong>${s.items.stone}</strong><span>Batu Karang</span></div>
          <div class="stat-box"><strong>${s.items.iron_ore + s.items.gold_ore}</strong><span>Total Bijih</span></div>
        </div>
        <div class="trend-banner">
          <span>Grinding Gratis: Pungut kayu/batu di pinggir Kebun tiap pagi (+1), potong ranting/batu ladang (+2), &amp; tambang (+2–3 Batu, bijih +1 Batu).</span>
        </div>
        <div class="section-label">Beli Bahan Bangunan</div>
        <div class="shop-row">
          <div class="shop-row-icon"><span class="icon-slot icon-md">${ITEM_ICONS.wood}</span></div>
          <div class="shop-row-info">
            <strong>Kayu Kelapa</strong>
            <span>Bahan upgrade rumah &amp; dekorasi kayu. Dimiliki: ${s.items.wood}</span>
          </div>
          <div class="shop-row-actions">
            <button type="button" class="btn-primary" data-buy-mat="wood" data-bundle="0">1× (${WOOD_BUY_PRICE}g)</button>
            <button type="button" class="btn-ghost" data-buy-mat="wood" data-bundle="1">${WOOD_BUNDLE_QTY}× (${WOOD_BUNDLE_PRICE}g)</button>
          </div>
        </div>
        <div class="shop-row">
          <div class="shop-row-icon"><span class="icon-slot icon-md">${ITEM_ICONS.stone}</span></div>
          <div class="shop-row-info">
            <strong>Batu Karang</strong>
            <span>Bahan upgrade rumah &amp; dekorasi batu. Dimiliki: ${s.items.stone}</span>
          </div>
          <div class="shop-row-actions">
            <button type="button" class="btn-secondary" data-buy-mat="stone" data-bundle="0">1× (${STONE_BUY_PRICE}g)</button>
            <button type="button" class="btn-ghost" data-buy-mat="stone" data-bundle="1">${STONE_BUNDLE_QTY}× (${STONE_BUNDLE_PRICE}g)</button>
          </div>
        </div>`;

      this.shopContent.querySelectorAll('[data-buy-mat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const el = btn as HTMLButtonElement;
          this.engine.buyMaterial(el.dataset.buyMat as 'wood' | 'stone', el.dataset.bundle === '1');
          this.renderShop();
        });
      });
    } else if (this.activeShopTab === 'animals') {
      this.shopContent.innerHTML =
        `<div class="section-label">Kapasitas Kandang: ${s.animals.length}/6 Hewan</div>` +
        (['chicken', 'cow'] as const)
          .map((kind) => {
            const def = ANIMAL_DEFS[kind];
            return `<div class="shop-row">
              <div class="shop-row-icon"><span class="icon-slot icon-md">${kind === 'chicken' ? UI_ICONS.chicken : UI_ICONS.cow}</span></div>
              <div class="shop-row-info">
                <strong>${def.name}</strong>
                <span>${def.description}</span>
              </div>
              <div class="shop-row-actions">
                <button type="button" class="btn-primary" data-buy-ani="${kind}">Adopsi ${def.price}g</button>
              </div>
            </div>`;
          })
          .join('');
      this.shopContent.querySelectorAll('[data-buy-ani]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.engine.buyAnimal((btn as HTMLButtonElement).dataset.buyAni as 'chicken' | 'cow');
          this.renderShop();
        });
      });
    } else {
      this.shopContent.innerHTML = DECORATIONS.map((d) => {
        const owned = s.decorations.includes(d.id);
        return `<div class="shop-row">
          <div class="shop-row-icon"><span class="icon-slot icon-md">${UI_ICONS.decor}</span></div>
          <div class="shop-row-info">
            <strong>${d.name}</strong>
            <span>${d.description}</span>
            <span>Syarat: ${d.price}g${d.woodCost ? `, ${d.woodCost} Kayu (${s.items.wood})` : ''}${d.stoneCost ? `, ${d.stoneCost} Batu (${s.items.stone})` : ''}</span>
          </div>
          <div class="shop-row-actions">
            ${owned ? `<button type="button" class="btn-ghost" disabled>Terpasang</button>` : `<button type="button" class="btn-leaf" data-buy-decor="${d.id}">Pasang</button>`}
          </div>
        </div>`;
      }).join('');
      this.shopContent.querySelectorAll('[data-buy-decor]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.engine.buyDecoration((btn as HTMLButtonElement).dataset.buyDecor as typeof DECORATIONS[number]['id']);
          this.renderShop();
        });
      });
    }
  }

  openBag(tab?: BagTab): void {
    if (!this.latest) return;
    if (tab) this.activeBagTab = tab;
    this.closeAllInnerModals();
    this.modalBackdrop.classList.remove('hidden');
    this.bagModal.classList.remove('hidden');
    this.engine.setPaused(true);
    this.renderBag();
  }

  private renderBag(): void {
    if (!this.latest) return;
    const s = this.latest;

    this.bagModal.querySelectorAll('[data-bag-tab]').forEach((el) => {
      const btn = el as HTMLButtonElement;
      btn.classList.toggle('active', btn.dataset.bagTab === this.activeBagTab);
    });

    const ownedItems = (Object.keys(s.items) as ItemId[]).filter((id) => s.items[id] > 0);
    const seedList = CROP_ORDER.filter((id) => s.seeds[id] > 0);

    if (this.activeBagTab === 'overview') {
      const stats = `<div class="stats-strip-4">
        <div class="stat-box"><strong>${s.totalHarvested}</strong><span>Total Panen</span></div>
        <div class="stat-box"><strong>${s.fishCaught}</strong><span>Ikan Didapat</span></div>
        <div class="stat-box"><strong>${s.reefHealthPct}%</strong><span>Terumbu Karang</span></div>
        <div class="stat-box"><strong>${s.totalEarnedAllTime}g</strong><span>Total Emas</span></div>
      </div>`;

      const festHtml = s.currentFestival
        ? `<div class="shop-row fest-card">
            <div class="shop-row-icon"><span class="icon-slot icon-md">${UI_ICONS.festival}</span></div>
            <div class="shop-row-info">
              <strong>Hari Ini: ${s.currentFestival.name}!</strong>
              <span>${s.currentFestival.description}</span>
            </div>
            <div class="shop-row-actions">
              ${s.festivalClaimed ? `<button type="button" class="btn-ghost" disabled>Selesai</button>` : `<button type="button" class="btn-primary" id="bag-claim-fest">Rayakan!</button>`}
              <button type="button" class="btn-ghost" id="bag-open-cal">Kalender</button>
            </div>
          </div>`
        : `<div class="shop-row">
            <div class="shop-row-icon"><span class="icon-slot icon-md">${UI_ICONS.festival}</span></div>
            <div class="shop-row-info">
              <strong>Festival Berikutnya: ${s.nextFestivalName}</strong>
              <span>Hari ke-${s.nextFestivalDay} musim ${s.seasonName} (sekarang Hari ${s.seasonDay})</span>
            </div>
            <div class="shop-row-actions">
              <button type="button" class="btn-secondary" id="bag-open-cal">Kalender</button>
            </div>
          </div>`;

      const romBadge = s.spouseId
        ? `<div class="shop-row romance-card">
            <div class="shop-row-icon npc-avatar-tile" style="background:${NPCS[s.spouseId].color}">${NPCS[s.spouseId].name[0]}</div>
            <div class="shop-row-info">
              <strong>Menikah dengan ${NPCS[s.spouseId].name} ♥</strong>
              <span>Menikah sejak Hari ${s.weddingDay} • Pasanganmu menunggumu di rumah!</span>
            </div>
          </div>`
        : s.hasBlueFeather || s.hasBouquet
          ? `<div class="shop-row romance-card">
              <div class="shop-row-info">
                <strong>Hadiah Spesial di Tas</strong>
                <span>${s.hasBouquet ? 'Kalung Kerang (Pacaran ≥4♥)' : ''}${s.hasBouquet && s.hasBlueFeather ? ' • ' : ''}${s.hasBlueFeather ? 'Bulu Biru Karang (Menikah ≥8♥)' : ''}</span>
              </div>
            </div>`
          : '';

      const shipCard =
        s.shippedTodayCount > 0
          ? `<div class="shop-row"><div class="shop-row-info"><strong>Kotak Kirim Hari Ini: ${s.shippedTodayCount} barang</strong><span>Akan dicairkan +${s.shippedTodayValue}g saat tidur (termasuk +10%).</span></div></div>`
          : '';

      const summaryQuick = `<div class="card-grid-2">
        <div class="mini-item-card">
          <div class="shop-row-icon"><span class="icon-slot icon-sm">${UI_ICONS.bag}</span></div>
          <div class="shop-row-info"><strong>${ownedItems.length} Jenis Barang</strong><span>${seedList.reduce((acc, id) => acc + s.seeds[id], 0)} kantong bibit tersimpan</span></div>
        </div>
        <div class="mini-item-card">
          <div class="shop-row-icon"><span class="icon-slot icon-sm">${UI_ICONS.chicken}</span></div>
          <div class="shop-row-info"><strong>${s.animals.length}/6 Hewan Ternak</strong><span>Rumah Lv.${s.houseLevel} · Maks ${s.maxStamina} ST</span></div>
        </div>
      </div>`;

      this.bagContent.innerHTML =
        stats +
        `<div class="section-label">Jadwal &amp; Progres Pulau</div>` +
        festHtml +
        romBadge +
        shipCard +
        summaryQuick;

      document.getElementById('bag-open-cal')?.addEventListener('click', () => this.openCalendar());
      document.getElementById('bag-claim-fest')?.addEventListener('click', () => {
        this.engine.claimFestival();
      });
    } else if (this.activeBagTab === 'items') {
      const itemsHtml =
        `<div class="section-label">Hasil Panen, Tambang &amp; Laut (${ownedItems.length})</div>` +
        (ownedItems.length > 0
          ? `<div class="card-grid-2">` +
            ownedItems
              .map(
                (id) => `<div class="mini-item-card">
                  <div class="shop-row-icon"><span class="icon-slot icon-md">${ITEM_ICONS[id]}</span></div>
                  <div class="shop-row-info">
                    <strong>${ITEMS[id].name} <span class="qty-pill">×${s.items[id]}</span></strong>
                    <span>Jual ${getEffectiveSellPrice(id, s.day, false)}g / pcs</span>
                  </div>
                </div>`
              )
              .join('') +
            `</div>`
          : `<div class="empty-hint">Tas barang kosong — panen, tambang, selam, atau ambil hasil ternak!</div>`);

      const seedsHtml =
        `<div class="section-label">Kantong Bibit</div>` +
        (seedList.length > 0
          ? `<div class="card-grid-2">` +
            seedList
              .map(
                (id) => `<div class="mini-item-card">
                  <div class="shop-row-icon"><span class="icon-slot icon-md">${ITEM_ICONS[id]}</span></div>
                  <div class="shop-row-info">
                    <strong>${CROPS[id].name}</strong>
                    <span>Sisa ${s.seeds[id]} kantong</span>
                  </div>
                  <button type="button" class="btn-leaf" data-use-seed="${id}">Pakai</button>
                </div>`
              )
              .join('') +
            `</div>`
          : `<div class="empty-hint">Belum ada bibit tersimpan. Kunjungi Toko Bibit Sari!</div>`);

      this.bagContent.innerHTML = itemsHtml + seedsHtml;
      this.bagContent.querySelectorAll('[data-use-seed]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.engine.selectSeed((btn as HTMLButtonElement).dataset.useSeed as typeof CROP_ORDER[number]);
          this.closeModals();
        });
      });
    } else if (this.activeBagTab === 'villagers') {
      const romBanner = s.spouseId
        ? `<div class="shop-row romance-card"><div class="shop-row-icon npc-avatar-tile" style="background:${NPCS[s.spouseId].color}">${NPCS[s.spouseId].name[0]}</div><div class="shop-row-info"><strong>Menikah dengan ${NPCS[s.spouseId].name} ♥</strong><span>Sejak Hari ${s.weddingDay} • Bicara di rumah untuk bekal cinta!</span></div></div>`
        : s.hasBlueFeather || s.hasBouquet
          ? `<div class="shop-row romance-card"><div class="shop-row-info"><strong>Hadiah Spesial di Tas</strong><span>${s.hasBouquet ? 'Kalung Kerang (Pacaran ≥4♥)' : ''}${s.hasBouquet && s.hasBlueFeather ? ' • ' : ''}${s.hasBlueFeather ? 'Bulu Biru Karang (Menikah ≥8♥)' : ''}</span></div></div>`
          : '';

      this.bagContent.innerHTML =
        `<div class="section-label">Pertemanan &amp; Afeksi Warga (0–${MAX_NPC_HEARTS}♥)</div>` +
        romBanner +
        NPC_ORDER.map((id) => {
          const npc = NPCS[id];
          const hearts = s.npcHearts[id];
          const filled = Math.floor(hearts);
          const stage = getRelationshipStage(hearts, s.datingNpcId === id, s.spouseId === id);
          const badges: string[] = [];
          if (s.todayBirthdayNpc === id) badges.push('🎂 Ultah!');
          if (s.availableHeartEventNpcIds.includes(id)) badges.push('★ Event Siap!');
          const badgeText = badges.length > 0 ? `<span class="activity-badge badge-tight">${badges.join(' • ')}</span>` : '';
          return `<div class="shop-row${s.spouseId === id ? ' romance-card' : ''}">
            <div class="shop-row-icon npc-avatar-tile" style="background:${npc.color}">${npc.name[0]}</div>
            <div class="shop-row-info">
              <strong>${npc.name} · ${npc.role} <span class="rel-badge" style="color:${stage.color};background:${stage.bg};">${stage.label}</span>${badgeText}</strong>
              <span class="heart-row" style="color:${stage.color};">${'♥'.repeat(filled)}${'♡'.repeat(MAX_NPC_HEARTS - filled)} (${hearts}/${MAX_NPC_HEARTS})</span>
              <span>Suka: ${npc.favorites.map((f) => ITEMS[f].name).join(', ')}</span>
            </div>
          </div>`;
        }).join('');
    } else {
      const aniHtml =
        `<div class="section-label">Hewan Ternak di Kandang (${s.animals.length}/6)</div>` +
        (s.animals.length > 0
          ? s.animals
              .map(
                (a) => `<div class="shop-row">
                  <div class="shop-row-icon"><span class="icon-slot icon-md">${a.kind === 'chicken' ? UI_ICONS.chicken : UI_ICONS.cow}</span></div>
                  <div class="shop-row-info">
                    <strong>${a.name} · ${ANIMAL_DEFS[a.kind].name}</strong>
                    <span>${a.produceReady ? 'Hasil siap diambil hari ini!' : 'Elus & beri pakan setiap hari'} • ♥ ${a.hearts}/5</span>
                  </div>
                </div>`
              )
              .join('')
          : `<div class="empty-hint">Kandang masih kosong. Beli Ayam Pulau atau Sapi Tropis di Bengkel Budi!</div>`);
      this.bagContent.innerHTML = aniHtml;
    }
  }

  openNpcDialog(npcId: NpcId, greeting: string, activityLabel?: string): void {
    if (!this.latest) return;
    const npc = NPCS[npcId];
    const hearts = this.latest.npcHearts[npcId];
    const giftedToday = this.latest.npcGiftedDay[npcId] === this.latest.day;

    this.closeAllInnerModals();
    this.modalBackdrop.classList.remove('hidden');
    this.modalBackdrop.classList.add('dialog-mode');
    this.dialogModal.classList.remove('hidden');
    this.engine.setPaused(true);

    const stage = getRelationshipStage(hearts, this.latest.datingNpcId === npcId, this.latest.spouseId === npcId);
    this.dialogAvatar.textContent = npc.name[0];
    this.dialogAvatar.style.background = npc.color;
    this.dialogName.innerHTML = `${npc.name} <span class="rel-badge" style="color:${stage.color};background:${stage.bg};">${stage.label}</span><div class="heart-row" style="color:${stage.color};">${'♥'.repeat(Math.floor(hearts))}${'♡'.repeat(MAX_NPC_HEARTS - Math.floor(hearts))} (${hearts}/${MAX_NPC_HEARTS})</div>`;

    const giftItems = (Object.keys(this.latest.items) as ItemId[]).filter((id) => this.latest!.items[id] > 0).slice(0, 5);
    const giftBlock =
      !giftedToday && giftItems.length > 0
        ? `<div class="gift-grid">${giftItems
            .map(
              (id) => `<button type="button" class="gift-chip" data-gift="${id}">
                <span class="icon-slot icon-xs">${ITEM_ICONS[id]}</span>
                <span>Beri ${ITEMS[id].name.split(' ')[0]}</span>
              </button>`
            )
            .join('')}</div>`
        : giftedToday
          ? `<div class="dialog-note">Sudah diberi hadiah hari ini.</div>`
          : `<div class="dialog-note">Bawa item di tas untuk memberi hadiah!</div>`;

    const badge = activityLabel ? `<div class="activity-badge">${activityLabel}</div><br/>` : '';
    this.dialogText.innerHTML = `${badge}${greeting}<div class="dialog-fav">Favorit: <strong>${npc.favorites.map((f) => ITEMS[f].name).join(', ')}</strong></div>${giftBlock}`;

    const actionBtns: string[] = [];
    const zone = this.latest.zone;
    if (this.latest.spouseId === npcId && !this.latest.spouseGiftToday) {
      actionBtns.push(`<button type="button" class="btn-leaf" id="dlg-spouse-gift">Bekal Cinta (+35 ST)</button>`);
    }
    if (!this.latest.spouseId && this.latest.hasBlueFeather && hearts >= MARRIAGE_MIN_HEARTS && this.latest.houseLevel >= 3) {
      actionBtns.push(`<button type="button" class="btn-primary" id="dlg-propose">💍 Lamar (Bulu Biru!)</button>`);
    } else if (!this.latest.spouseId && !this.latest.datingNpcId && this.latest.hasBouquet && hearts >= DATING_MIN_HEARTS) {
      actionBtns.push(`<button type="button" class="btn-primary" id="dlg-confess">♥ Ajak Pacaran</button>`);
    }
    const [hhStr, mmStr] = this.latest.timeText.split(':');
    const curMins = (Number(hhStr) || 0) * 60 + (Number(mmStr) || 0);
    const festName = this.latest.currentFestival?.name ?? null;
    if (npcId === 'sari') {
      if (zone === 'sari_interior') {
        actionBtns.push(`<button type="button" class="btn-primary" id="dlg-buy">Bibit</button>`);
        actionBtns.push(`<button type="button" class="btn-leaf" id="dlg-sell">Jual</button>`);
        actionBtns.push(`<button type="button" class="btn-secondary" id="dlg-gifts">Hadiah Cinta</button>`);
      } else {
        const st = getShopOpenStatus('sari', this.latest.day, curMins, festName);
        if (st.open) {
          actionBtns.push(`<button type="button" class="btn-primary" id="dlg-enter-sari">Masuk Toko Sari</button>`);
        } else {
          this.dialogText.innerHTML += `<div class="dialog-warn">${st.reason}</div>`;
        }
      }
    } else if (npcId === 'budi') {
      if (zone === 'budi_interior') {
        actionBtns.push(`<button type="button" class="btn-primary" id="dlg-upg">Alat &amp; Rumah</button>`);
        actionBtns.push(`<button type="button" class="btn-leaf" id="dlg-mat">Kayu &amp; Batu</button>`);
        actionBtns.push(`<button type="button" class="btn-secondary" id="dlg-ani">Ternak</button>`);
        actionBtns.push(`<button type="button" class="btn-ghost" id="dlg-decor">Dekorasi</button>`);
      } else {
        const st = getShopOpenStatus('budi', this.latest.day, curMins, festName);
        if (st.open) {
          actionBtns.push(`<button type="button" class="btn-primary" id="dlg-enter-budi">Masuk Bengkel Budi</button>`);
        } else {
          this.dialogText.innerHTML += `<div class="dialog-warn">${st.reason}</div>`;
        }
      }
      if (zone === 'town') {
        actionBtns.push(`<button type="button" class="btn-secondary" id="dlg-mine">Masuk Tambang</button>`);
      }
    } else if (npcId === 'raka') {
      if (zone === 'cafe_interior') {
        actionBtns.push(`<button type="button" class="btn-primary" id="dlg-cafe">Menu Kafe Kelapa</button>`);
      } else {
        const st = getShopOpenStatus('cafe', this.latest.day, curMins, festName);
        if (st.open) {
          actionBtns.push(`<button type="button" class="btn-primary" id="dlg-enter-cafe">Masuk Kafe Kelapa</button>`);
        } else {
          this.dialogText.innerHTML += `<div class="dialog-warn">${st.reason}</div>`;
        }
      }
    } else if (npcId === 'dewi') {
      actionBtns.push(`<button type="button" class="btn-primary" id="dlg-cook-practice">Latihan Lomba Masak</button>`);
      if (zone !== 'plaza') {
        actionBtns.push(`<button type="button" class="btn-secondary" id="dlg-go-plaza">Ke Lapangan Kota</button>`);
      }
    } else if (npcId === 'nando') {
      actionBtns.push(`<button type="button" class="btn-primary" id="dlg-boat-practice">Latihan Balap Perahu</button>`);
      if (zone !== 'beach') {
        actionBtns.push(`<button type="button" class="btn-secondary" id="dlg-go-beach">Ke Tepi Pantai</button>`);
      }
    } else {
      if (zone === 'town') {
        const st = getShopOpenStatus('maya', this.latest.day, curMins, festName);
        if (st.open) {
          actionBtns.push(`<button type="button" class="btn-primary" id="dlg-enter-maya">Masuk Balai Selam</button>`);
        } else {
          this.dialogText.innerHTML += `<div class="dialog-warn">${st.reason}</div>`;
        }
        actionBtns.push(`<button type="button" class="btn-secondary" id="dlg-reef">Menyelam Karang</button>`);
      } else if (zone === 'maya_interior') {
        actionBtns.push(`<button type="button" class="btn-secondary" id="dlg-reef">Menyelam Karang</button>`);
      }
    }
    actionBtns.push(`<button type="button" class="btn-ghost" id="dlg-close">Tutup</button>`);
    this.dialogActions.innerHTML = actionBtns.join('');

    this.dialogText.querySelectorAll('[data-gift]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.engine.giftNpc(npcId, (btn as HTMLButtonElement).dataset.gift as ItemId);
      });
    });

    document.getElementById('dlg-spouse-gift')?.addEventListener('click', () => {
      this.engine.claimSpouseMorningGift();
      this.closeModals();
    });
    document.getElementById('dlg-confess')?.addEventListener('click', () => {
      this.engine.confessNpc(npcId);
    });
    document.getElementById('dlg-propose')?.addEventListener('click', () => {
      this.engine.proposeNpc(npcId);
    });
    document.getElementById('dlg-buy')?.addEventListener('click', () => this.openShop('buy'));
    document.getElementById('dlg-sell')?.addEventListener('click', () => this.openShop('sell'));
    document.getElementById('dlg-gifts')?.addEventListener('click', () => this.openShop('gifts'));
    document.getElementById('dlg-upg')?.addEventListener('click', () => this.openShop('upgrade'));
    document.getElementById('dlg-mat')?.addEventListener('click', () => this.openShop('materials'));
    document.getElementById('dlg-ani')?.addEventListener('click', () => this.openShop('animals'));
    document.getElementById('dlg-decor')?.addEventListener('click', () => this.openShop('decor'));
    document.getElementById('dlg-cafe')?.addEventListener('click', () => this.openCafe());
    document.getElementById('dlg-cook-practice')?.addEventListener('click', () => this.openFestival('cooking', true));
    document.getElementById('dlg-boat-practice')?.addEventListener('click', () => this.openFestival('boat', true));
    document.getElementById('dlg-go-plaza')?.addEventListener('click', () => {
      this.closeModals();
      this.engine.enterZone('plaza');
    });
    document.getElementById('dlg-go-beach')?.addEventListener('click', () => {
      this.closeModals();
      this.engine.enterZone('beach');
    });
    document.getElementById('dlg-enter-sari')?.addEventListener('click', () => {
      this.closeModals();
      this.engine.enterZone('sari_interior');
    });
    document.getElementById('dlg-enter-budi')?.addEventListener('click', () => {
      this.closeModals();
      this.engine.enterZone('budi_interior');
    });
    document.getElementById('dlg-enter-cafe')?.addEventListener('click', () => {
      this.closeModals();
      this.engine.enterZone('cafe_interior');
    });
    document.getElementById('dlg-enter-maya')?.addEventListener('click', () => {
      this.closeModals();
      this.engine.enterZone('maya_interior');
    });
    document.getElementById('dlg-mine')?.addEventListener('click', () => {
      this.closeModals();
      this.engine.enterZone('mine');
    });
    document.getElementById('dlg-reef')?.addEventListener('click', () => {
      this.closeModals();
      this.engine.enterZone('reef');
    });
    document.getElementById('dlg-close')!.addEventListener('click', () => this.closeModals());
  }

  openCafe(): void {
    if (!this.latest) return;
    this.closeAllInnerModals();
    this.modalBackdrop.classList.remove('hidden');
    this.cafeModal.classList.remove('hidden');
    this.engine.setPaused(true);

    this.cafeGold.textContent = `${this.latest.gold}g`;
    this.cafeStamina.textContent = `Stamina: ${Math.round(this.latest.stamina)}/${this.latest.maxStamina}`;
    this.cafeContent.innerHTML = CAFE_ITEMS.map(
      (item) => `<div class="shop-row">
        <div class="shop-row-icon"><span class="icon-slot icon-md">${UI_ICONS.cafe}</span></div>
        <div class="shop-row-info">
          <strong>${item.name}</strong>
          <span>${item.description}</span>
        </div>
        <div class="shop-row-actions">
          <button type="button" class="btn-primary" data-cafe="${item.id}">${item.price}g</button>
        </div>
      </div>`
    ).join('');
    this.cafeContent.querySelectorAll('[data-cafe]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.engine.buyCafeItem((btn as HTMLButtonElement).dataset.cafe!);
        window.setTimeout(() => this.openCafe(), 80);
      });
    });
  }

  openCalendar(): void {
    if (!this.latest) return;
    const s = this.latest;
    this.closeAllInnerModals();
    this.modalBackdrop.classList.remove('hidden');
    this.calendarModal.classList.remove('hidden');
    this.engine.setPaused(true);

    this.calTitle.textContent = `Kalender Musim ${s.seasonName}`;
    this.calTrendFoot.textContent = s.marketTrendLabel;

    const bdayNote = s.todayBirthdayNpc
      ? `<span>🎂 Ultah ${NPCS[s.todayBirthdayNpc].name} (2×♥)</span>`
      : `<span>Hari ke-${s.seasonDay} dari 14</span>`;
    const trendBanner = `<div class="trend-banner">
      <span>Tren: ${s.marketTrendLabel}</span>
      ${bdayNote}
    </div>`;

    const bdayByDay = new Map<number, { npcId: NpcId; label: string }>();
    NPC_ORDER.forEach((npcId) => {
      const b = NPC_BIRTHDAYS[npcId];
      bdayByDay.set(b.seasonDay, { npcId, label: b.label });
    });

    const cells: string[] = [];
    for (let d = 1; d <= 14; d++) {
      const fest = CALENDAR_FESTIVALS.find((f) => f.seasonDay === d);
      const bday = bdayByDay.get(d);
      const classes = ['cal-cell'];
      if (d === s.seasonDay) classes.push('today');
      if (fest) classes.push('fest');
      else if (bday) classes.push('bday');

      const tags: string[] = [];
      if (fest) tags.push(`🎉 ${fest.shortName}`);
      if (bday) tags.push(`🎂 ${NPCS[bday.npcId].name}`);
      if (d === s.seasonDay && tags.length === 0) tags.push('Hari Ini');

      cells.push(`<div class="${classes.join(' ')}" title="${fest ? fest.name : bday ? bday.label : `Hari ${d}`}">
        <span class="cal-num">${d}</span>
        ${tags.map((t) => `<span class="cal-tag">${t}</span>`).join('')}
      </div>`);
    }

    const [hhStr, mmStr] = s.timeText.split(':');
    const curMins = (Number(hhStr) || 0) * 60 + (Number(mmStr) || 0);
    const festName = s.currentFestival?.name ?? null;
    this.calTitle.textContent = `${getWeekdayName(s.day)}, ${s.seasonName} Hari ${s.seasonDay}`;

    const shopHoursHtml =
      `<div class="section-label">Jam Buka Toko &amp; Libur Mingguan</div>` +
      `<div class="shop-hours-grid">` +
      SHOP_ORDER.map((id) => {
        const def = SHOP_SCHEDULES[id];
        const st = getShopOpenStatus(id, s.day, curMins, festName);
        return `<div class="mini-item-card">
          <div class="shop-row-info">
            <strong>${def.name} <span class="status-badge ${st.open ? 'is-open' : 'is-closed'}">${st.open ? 'BUKA' : 'TUTUP'}</span></strong>
            <span>Jam ${st.hoursLabel} · Libur ${st.closedDayLabel}${def.closedOnFestival ? ' &amp; Festival' : ''}</span>
          </div>
        </div>`;
      }).join('') +
      `</div>`;

    const festListHtml =
      `<div class="section-label">Festival &amp; Minigame Musim ${s.seasonName}</div>` +
      CALENDAR_FESTIVALS.map((f) => {
        const isToday = f.seasonDay === s.seasonDay;
        const done = isToday && s.festivalClaimed;
        const best = s.minigameBest[f.kind];
        const unit = f.kind === 'fishing' ? 'cm' : f.kind === 'swim' || f.kind === 'boat' ? 'm' : 'pt';
        const bestBadge = best ? `<span class="activity-badge badge-tight">Rekor ${best}${unit}</span>` : '';
        return `<div class="shop-row${isToday ? ' fest-card' : ''}">
          <div class="shop-row-icon"><span class="icon-slot icon-md">${UI_ICONS.festival}</span></div>
          <div class="shop-row-info">
            <strong>Hari ${f.seasonDay} · ${f.name}${bestBadge}</strong>
            <span>${f.description}</span>
          </div>
          <div class="shop-row-actions">
            ${
              isToday && !done
                ? `<button type="button" class="btn-primary" id="cal-claim-fest">Ikut!</button>`
                : `<button type="button" class="btn-secondary" data-practice-fest="${f.kind}">Latihan</button>`
            }
          </div>
        </div>`;
      }).join('');

    const eventsHtml =
      `<div class="section-label">Event Hati Warga</div>` +
      NPC_HEART_EVENTS.map((ev) => {
        const npc = NPCS[ev.npcId];
        const done = s.completedEvents.includes(ev.id);
        const hearts = s.npcHearts[ev.npcId];
        const ready = !done && hearts >= ev.minHearts;
        const statusText = done
          ? 'Selesai ✓'
          : ready
            ? `Siap! (Bicara dengan ${npc.name})`
            : `Butuh ${ev.minHearts}♥ (${hearts}/${ev.minHearts})`;
        return `<div class="shop-row">
          <div class="shop-row-icon npc-avatar-tile" style="background:${npc.color}">${npc.name[0]}</div>
          <div class="shop-row-info">
            <strong>${ev.title} (${npc.name})</strong>
            <span>${statusText}</span>
          </div>
        </div>`;
      }).join('');

    const weekdaysRow = `<div class="cal-weekdays"><span>Sen</span><span>Sel</span><span>Rab</span><span>Kam</span><span>Jum</span><span>Sab</span><span>Min</span></div>`;

    this.calendarContent.innerHTML =
      trendBanner + weekdaysRow + `<div class="cal-grid">${cells.join('')}</div>` + shopHoursHtml + festListHtml + eventsHtml;

    document.getElementById('cal-claim-fest')?.addEventListener('click', () => {
      this.engine.claimFestival();
    });
    this.calendarContent.querySelectorAll('[data-practice-fest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kind = (btn as HTMLButtonElement).dataset.practiceFest as FestivalKind;
        this.openFestival(kind, true);
      });
    });
  }

  openFestival(overrideKind?: FestivalKind, isPractice = false): void {
    if (!this.latest) return;
    const s = this.latest;
    const festDef = overrideKind
      ? CALENDAR_FESTIVALS.find((f) => f.kind === overrideKind)
      : s.currentFestival;
    if (!festDef) return;
    const kind = festDef.kind;
    const intro = getMinigameIntro(kind);

    this.closeAllInnerModals();
    this.modalBackdrop.classList.remove('hidden');
    this.festivalModal.classList.remove('hidden');
    this.engine.setPaused(true);

    this.festTitle.textContent = isPractice ? `Latihan: ${festDef.name}` : festDef.name;
    this.festSubtitle.textContent = intro.title;

    let selectedItem: ItemId | undefined;
    let selectedWishId: string = LANTERN_WISHES[0].id;

    const showResult = (res: MinigameResult, summaryLine: string) => {
      const unit = res.kind === 'fishing' ? ' cm' : res.kind === 'swim' || res.kind === 'boat' ? ' m' : ' pt';
      const rowsHtml = res.rivals
        .map(
          (r, idx) => `<div class="mg-rival-row ${r.isPlayer ? 'is-player' : ''}">
            <span class="mg-rank-num">#${idx + 1}</span>
            <span class="mg-rival-dot" style="background:${r.color}"></span>
            <strong class="mg-rival-name">${r.name}</strong>
            <span class="mg-rival-score">${r.score}${unit}</span>
          </div>`
        )
        .join('');
      const bonusLine = res.itemBonus > 0 ? ` (termasuk bonus item +${res.itemBonus}${unit})` : '';

      this.festivalContent.innerHTML = `
        <div class="shop-row fest-card">
          <div class="shop-row-info">
            <strong>${res.rank}! ${res.isNewBest ? '· 🏆 Rekor Baru!' : ''}</strong>
            <span>${summaryLine}${bonusLine}</span>
          </div>
        </div>
        <div class="mg-podium">${rowsHtml}</div>
        <div class="mg-reward-note">${res.rewardText}</div>
        <div class="mg-end-actions">
          ${res.isPractice ? `<button type="button" class="btn-secondary" id="fest-retry">Main Lagi</button>` : ''}
          <button type="button" class="btn-primary btn-lg" id="fest-done-close">Tutup</button>
        </div>
      `;
      document.getElementById('fest-retry')?.addEventListener('click', () => this.openFestival(kind, true));
      document.getElementById('fest-done-close')!.addEventListener('click', () => this.closeModals());
    };

    const startMinigame = () => {
      if (this.cleanupMinigame) {
        this.cleanupMinigame();
        this.cleanupMinigame = null;
      }
      this.setMinigameLocked(true);
      this.cleanupMinigame = mountFestivalMinigame({
        container: this.festivalContent,
        kind,
        onSfx: (sfx) => this.engine.playMinigameSfx(sfx),
        onFinish: (score, summaryLine) => {
          this.cleanupMinigame = null;
          this.setMinigameLocked(false);
          const result = this.engine.finishFestivalMinigame(kind, score, {
            submittedItem: selectedItem,
            wishId: selectedWishId,
            isPractice,
          });
          showResult(result, summaryLine);
        },
      });
    };

    const best = s.minigameBest[kind];
    const bestHtml = best
      ? `<div class="activity-badge badge-tight">Rekor Terbaik: ${best}${kind === 'fishing' ? ' cm' : kind === 'swim' || kind === 'boat' ? ' m' : ' pt'}</div>`
      : '';

    let prepHtml = '';
    if (kind === 'harvest') {
      const crops = (Object.keys(s.items) as ItemId[]).filter(
        (id) => s.items[id] > 0 && ITEMS[id].category === 'crop'
      );
      if (crops.length > 0) {
        prepHtml = `<div class="section-label">${isPractice ? 'Simulasi Bonus Panen (tidak terpakai)' : 'Pilih 1 Hasil Panen (Bonus Skor Juri)'}</div>
          <div class="mg-prep-chips">
            <button type="button" class="gift-chip mg-chip-sel active" data-prep-item="">Tanpa item (+0)</button>
            ${crops
              .map((id) => {
                const b = id === 'pineapple' ? 45 : id === 'strawberry' || id === 'lettuce' ? 28 : 15;
                return `<button type="button" class="gift-chip mg-chip-sel" data-prep-item="${id}">
                  <span class="icon-slot icon-xs">${ITEM_ICONS[id]}</span>
                  <span>${ITEMS[id].name.split(' ')[0]} (+${b})</span>
                </button>`;
              })
              .join('')}
          </div>`;
      }
    } else if (kind === 'fishing') {
      const catches = (Object.keys(s.items) as ItemId[]).filter(
        (id) => s.items[id] > 0 && (ITEMS[id].category === 'fish' || ITEMS[id].category === 'sea')
      );
      if (catches.length > 0) {
        prepHtml = `<div class="section-label">${isPractice ? 'Simulasi Bonus Tangkapan (tidak terpakai)' : 'Bawa 1 Tangkapan Andalan (Bonus cm)'}</div>
          <div class="mg-prep-chips">
            <button type="button" class="gift-chip mg-chip-sel active" data-prep-item="">Tanpa item (+0)</button>
            ${catches
              .map((id) => {
                const b = id === 'fish_gold' ? 50 : id === 'fish_reef' ? 30 : 18;
                return `<button type="button" class="gift-chip mg-chip-sel" data-prep-item="${id}">
                  <span class="icon-slot icon-xs">${ITEM_ICONS[id]}</span>
                  <span>${ITEMS[id].name.split(' ')[0]} (+${b}cm)</span>
                </button>`;
              })
              .join('')}
          </div>`;
      }
    } else if (kind === 'lantern' && !isPractice) {
      prepHtml = `<div class="section-label">Pilih Harapan Lenteramu (Diperkuat Skor Harmoni!)</div>
        <div class="mg-prep-list">
          ${LANTERN_WISHES.map(
            (w, idx) => `<button type="button" class="event-choice-btn mg-wish-sel${idx === 0 ? ' active' : ''}" data-prep-wish="${w.id}">${w.label}</button>`
          ).join('')}
        </div>`;
    }

    this.festivalContent.innerHTML = `
      <div class="mg-intro-box">
        ${bestHtml}
        <p class="story-copy">${intro.rule}</p>
        ${isPractice ? `<p class="story-hint">Mode latihan — bonus harian <strong>+15g &amp; +0.1♥</strong> untuk percobaan pertama tiap hari.</p>` : ''}
      </div>
      ${prepHtml}
      <button type="button" class="btn-primary btn-lg" id="mg-start-btn">${intro.btnLabel}</button>
    `;

    this.festivalContent.querySelectorAll('[data-prep-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.festivalContent.querySelectorAll('[data-prep-item]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const val = (btn as HTMLButtonElement).dataset.prepItem;
        selectedItem = val ? (val as ItemId) : undefined;
      });
    });

    this.festivalContent.querySelectorAll('[data-prep-wish]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.festivalContent.querySelectorAll('[data-prep-wish]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectedWishId = (btn as HTMLButtonElement).dataset.prepWish!;
      });
    });

    document.getElementById('mg-start-btn')!.addEventListener('click', () => {
      this.engine.playMinigameSfx('click');
      startMinigame();
    });
  }

  openHeartEvent(ev: HeartEventDef): void {
    const npc = NPCS[ev.npcId];
    this.closeAllInnerModals();
    this.modalBackdrop.classList.remove('hidden');
    this.eventModal.classList.remove('hidden');
    this.engine.setPaused(true);

    this.eventTitle.textContent = ev.title;
    this.eventSubtitle.textContent = `${npc.name} · Event Pertemanan`;
    this.eventContent.innerHTML = `
      <p class="story-copy">${ev.prompt}</p>
      ${ev.choices
        .map(
          (ch, idx) => `<button type="button" class="event-choice-btn" data-ev-choice="${idx}">${ch.label}</button>`
        )
        .join('')}
    `;
    this.eventContent.querySelectorAll('[data-ev-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number((btn as HTMLButtonElement).dataset.evChoice);
        const outcome = this.engine.completeHeartEvent(ev.id, idx);
        this.eventContent.innerHTML = `
          <div class="shop-row fest-card">
            <div class="shop-row-info">
              <strong>${npc.name}</strong>
              <span>${outcome}</span>
            </div>
          </div>
          <button type="button" class="btn-primary btn-lg" id="ev-done-close">Tutup</button>
        `;
        document.getElementById('ev-done-close')!.addEventListener('click', () => this.closeModals());
      });
    });
  }

  openHomeStation(station: 'tv' | 'fridge' | 'kitchen' | 'cabinet'): void {
    if (!this.latest) return;
    const s = this.latest;
    this.closeAllInnerModals();
    this.modalBackdrop.classList.remove('hidden');
    this.homeModal.classList.remove('hidden');
    this.engine.setPaused(true);

    if (station === 'tv') {
      const tomorrowDay = s.day + 1;
      const tomorrowSeasonDay = ((tomorrowDay - 1) % 14) + 1;
      const tomFest = CALENDAR_FESTIVALS.find((f) => f.seasonDay === tomorrowSeasonDay);
      const tomBdayNpc = NPC_ORDER.find((id) => NPC_BIRTHDAYS[id].seasonDay === tomorrowSeasonDay);
      const tomWeather = this.engine.getTomorrowWeather();
      const tomTrend = getMarketTrendForDay(tomorrowDay, tomFest?.kind === 'market');

      this.homeTitle.textContent = 'Televisi Pulau';
      this.homeSubtitle.textContent = `Siaran Prakiraan Cuaca & Pasar • Hari ${tomorrowDay}`;
      const weatherText =
        tomWeather === 'rainy'
          ? 'Hujan Tropis — Seluruh petak kebunmu akan tersiram otomatis besok pagi!'
          : 'Cerah Berawan — Jangan lupa siapkan air siram untuk kebunmu.';
      const nextLvTip =
        s.houseLevel === 1
          ? 'Upgrade ke Lv.2 di Bengkel Budi untuk membuka <strong>Kulkas</strong> &amp; <strong>Kamar Mandi</strong> (+45 stamina gratis/hari).'
          : s.houseLevel === 2
            ? 'Upgrade ke Lv.3 di Bengkel Budi untuk membuka <strong>Dapur Masak</strong> &amp; <strong>Lemari Barang Berharga</strong>.'
            : 'Rumah Resort Karang Agung lengkap — nikmati semua fasilitas!';

      this.homeContent.innerHTML = `
        <div class="shop-row fest-card">
          <div class="item-avatar"><span class="icon-slot icon-md">${tomWeather === 'rainy' ? UI_ICONS.rain : UI_ICONS.sun}</span></div>
          <div class="shop-row-info">
            <strong>Cuaca Besok: ${tomWeather === 'rainy' ? 'Hujan Tropis' : 'Cerah'}</strong>
            <span>${weatherText}</span>
          </div>
        </div>
        <div class="shop-row">
          <div class="item-avatar"><span class="icon-slot icon-md">${UI_ICONS.coin}</span></div>
          <div class="shop-row-info">
            <strong>Tren Pasar Besok: ${tomTrend.label}</strong>
            <span>Kirim hasil lewat Kotak Kirim untuk bonus jual +10%!</span>
          </div>
        </div>
        ${
          tomFest
            ? `<div class="shop-row fest-card">
                <div class="item-avatar"><span class="icon-slot icon-md">${UI_ICONS.festival}</span></div>
                <div class="shop-row-info">
                  <strong>Besok Festival: ${tomFest.name}!</strong>
                  <span>${tomFest.description}</span>
                </div>
              </div>`
            : ''
        }
        ${
          tomBdayNpc
            ? `<div class="shop-row">
                <div class="item-avatar"><span class="icon-slot icon-md">${UI_ICONS.heart}</span></div>
                <div class="shop-row-info">
                  <strong>Ulang Tahun ${NPCS[tomBdayNpc].name} Besok!</strong>
                  <span>Siapkan hadiah favoritnya untuk bonus 2× hati pertemanan.</span>
                </div>
              </div>`
            : ''
        }
        <div class="trend-banner">${nextLvTip}</div>
      `;
      return;
    }

    if (station === 'fridge' || station === 'cabinet') {
      const isCabinet = station === 'cabinet';
      const storedMap = isCabinet ? s.cabinetItems : s.fridgeItems;
      const rareSet = new Set<ItemId>(['pearl', 'crystal', 'gold_ore', 'iron_ore', 'starfish', 'fish_gold', 'pineapple']);
      this.homeTitle.textContent = isCabinet ? 'Lemari Barang Berharga' : 'Kulkas Tropis';
      this.homeSubtitle.textContent = isCabinet
        ? 'Simpan mutiara, kristal, ikan emas & koleksi langkamu dengan aman'
        : 'Bahan di Kulkas otomatis bisa dipakai langsung saat memasak di Dapur';

      const sortIds = (ids: ItemId[]) =>
        ids.sort((a, b) => Number(rareSet.has(b)) - Number(rareSet.has(a)) || ITEMS[a].name.localeCompare(ITEMS[b].name));

      const storedIds = sortIds((Object.keys(storedMap) as ItemId[]).filter((id) => (storedMap[id] ?? 0) > 0));
      const bagIds = sortIds((Object.keys(s.items) as ItemId[]).filter((id) => (s.items[id] ?? 0) > 0));

      const storedHtml =
        storedIds.length > 0
          ? storedIds
              .map((id) => {
                const qty = storedMap[id] ?? 0;
                const badge = isCabinet && rareSet.has(id) ? `<span class="rare-pill">Langka</span>` : '';
                return `<div class="shop-row">
                  <div class="item-avatar"><span class="icon-slot icon-sm">${ITEM_ICONS[id]}</span></div>
                  <div class="shop-row-info">
                    <strong>${ITEMS[id].name} ×${qty} ${badge}</strong>
                    <span>Tersimpan di ${isCabinet ? 'Lemari' : 'Kulkas'}</span>
                  </div>
                  <div class="row-actions-inline">
                    <button type="button" class="btn-secondary" data-take-one="${id}">Ambil 1</button>
                    ${qty > 1 ? `<button type="button" class="btn-ghost" data-take-all="${id}" data-qty="${qty}">Semua</button>` : ''}
                  </div>
                </div>`;
              })
              .join('')
          : `<div class="empty-hint">Belum ada barang di dalam ${isCabinet ? 'lemari' : 'kulkas'}.</div>`;

      const bagHtml =
        bagIds.length > 0
          ? bagIds
              .map((id) => {
                const qty = s.items[id] ?? 0;
                const badge = isCabinet && rareSet.has(id) ? `<span class="rare-pill">Langka</span>` : '';
                return `<div class="shop-row">
                  <div class="item-avatar"><span class="icon-slot icon-sm">${ITEM_ICONS[id]}</span></div>
                  <div class="shop-row-info">
                    <strong>${ITEMS[id].name} ×${qty} ${badge}</strong>
                    <span>Di dalam Tas</span>
                  </div>
                  <div class="row-actions-inline">
                    <button type="button" class="btn-primary" data-store-one="${id}">Simpan 1</button>
                    ${qty > 1 ? `<button type="button" class="btn-ghost" data-store-all="${id}" data-qty="${qty}">Semua</button>` : ''}
                  </div>
                </div>`;
              })
              .join('')
          : `<div class="empty-hint">Tasmu kosong — panen, memancing, atau menambang untuk mengisi!</div>`;

      this.homeContent.innerHTML = `
        <div class="section-label">${isCabinet ? 'Koleksi di Lemari' : 'Isi Kulkas'} (${storedIds.length} jenis)</div>
        ${storedHtml}
        <div class="section-label">Simpan dari Tas (${bagIds.length} jenis)</div>
        ${bagHtml}
      `;

      const refresh = () => window.setTimeout(() => this.openHomeStation(station), 60);
      this.homeContent.querySelectorAll('[data-take-one]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.engine.takeFromStorage(station, (btn as HTMLButtonElement).dataset.takeOne as ItemId, 1);
          refresh();
        });
      });
      this.homeContent.querySelectorAll('[data-take-all]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const el = btn as HTMLButtonElement;
          this.engine.takeFromStorage(station, el.dataset.takeAll as ItemId, Number(el.dataset.qty) || 1);
          refresh();
        });
      });
      this.homeContent.querySelectorAll('[data-store-one]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.engine.storeInStorage(station, (btn as HTMLButtonElement).dataset.storeOne as ItemId, 1);
          refresh();
        });
      });
      this.homeContent.querySelectorAll('[data-store-all]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const el = btn as HTMLButtonElement;
          this.engine.storeInStorage(station, el.dataset.storeAll as ItemId, Number(el.dataset.qty) || 1);
          refresh();
        });
      });
      return;
    }

    // Kitchen cooking
    this.homeTitle.textContent = 'Dapur Resort';
    this.homeSubtitle.textContent = `Masak dari bahan Tas + Kulkas • Stamina: ${Math.round(s.stamina)}/${s.maxStamina}`;
    this.homeContent.innerHTML = COOKING_RECIPES.map((r) => {
      const entries = Object.entries(r.ingredients) as [ItemId, number][];
      const canCook = entries.every(([id, need]) => (s.items[id] ?? 0) + (s.fridgeItems[id] ?? 0) >= need);
      const ingText = entries
        .map(([id, need]) => {
          const have = (s.items[id] ?? 0) + (s.fridgeItems[id] ?? 0);
          return `<span class="ing-pill ${have >= need ? 'ok' : 'miss'}">${ITEMS[id].name.split(' ')[0]} ${have}/${need}</span>`;
        })
        .join(' ');
      return `<div class="shop-row">
        <div class="item-avatar"><span class="icon-slot icon-sm">${UI_ICONS.energy}</span></div>
        <div class="shop-row-info">
          <strong>${r.name} <span class="stamina-tag">+${r.stamina} ST</span></strong>
          <span>${ingText}</span>
        </div>
        <button type="button" class="${canCook ? 'btn-leaf' : 'btn-ghost'}" data-cook="${r.id}" ${canCook ? '' : 'disabled'}>Masak!</button>
      </div>`;
    }).join('');

    this.homeContent.querySelectorAll('[data-cook]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLButtonElement).dataset.cook!;
        if (this.engine.cookRecipe(id)) {
          window.setTimeout(() => this.openHomeStation('kitchen'), 60);
        }
      });
    });
  }

  openWedding(npcId: NpcId, vows: string): void {
    const npc = NPCS[npcId];
    const giftLabel = ROMANCE_DIALOGS[npcId].morningGiftLabel;
    this.closeAllInnerModals();
    this.modalBackdrop.classList.remove('hidden');
    this.weddingModal.classList.remove('hidden');
    this.engine.setPaused(true);

    this.weddingTitle.textContent = `Selamat Menikah dengan ${npc.name}!`;
    this.weddingSubtitle.textContent = 'Seluruh warga berkumpul merayakan di Lapangan Kota Karang';
    this.weddingBody.innerHTML = `
      <div class="wedding-vow-card">
        <strong>Janji Setia ${npc.name}</strong>
        <span>"${vows}"</span>
      </div>
      <div class="summary-line"><span>Status Hubungan</span><span class="text-rose">Pasangan Hidup (10/10♥)</span></div>
      <div class="summary-line"><span>Hati Warga Lain</span><span>+0.5♥ semua warga</span></div>
      <div class="summary-line"><span>Bekal Harian</span><span>+35 ST &amp; ${giftLabel} (bicara di rumah)</span></div>
    `;
  }

  openDaySummary(summary: DailySummary): void {
    this.closeAllInnerModals();
    this.modalBackdrop.classList.remove('hidden');
    this.summaryModal.classList.remove('hidden');
    this.engine.setPaused(true);

    this.summaryWeather.innerHTML = `<span class="icon-slot icon-lg">${summary.weather === 'rainy' ? UI_ICONS.rain : UI_ICONS.sun}</span>`;
    this.summaryTitle.textContent = `Pagi Hari ${summary.nextDay}!`;
    this.summarySubtitle.textContent = summary.festivalName
      ? `🎉 Hari ini ${summary.festivalName}! Musim ${summary.seasonName}.`
      : summary.weather === 'rainy'
        ? `Musim ${summary.seasonName} • Hujan tropis menyiram seluruh kebunmu!`
        : `Musim ${summary.seasonName} • Cuaca cerah & segar untuk bertani.`;

    const lines: string[] = [];
    if (this.latest?.spouseId) {
      const sp = NPCS[this.latest.spouseId];
      lines.push(`<div class="summary-line"><span>♥ ${sp.name}</span><span>Menunggumu dengan bekal cinta!</span></div>`);
    }
    if (summary.shipped.length > 0) {
      summary.shipped.forEach((s) => {
        lines.push(`<div class="summary-line"><span>${ITEMS[s.itemId].name} ×${s.qty}</span><span>+${s.qty * s.unitPrice}g</span></div>`);
      });
    } else {
      lines.push(`<div class="summary-line"><span>Kiriman Hari ${summary.completedDay}</span><span>0g</span></div>`);
    }
    lines.push(`<div class="summary-line"><span>Tanaman tumbuh</span><span>${summary.cropsGrown} petak</span></div>`);
    if (summary.animalsProduced > 0) {
      lines.push(`<div class="summary-line"><span>Telur / Susu siap</span><span>${summary.animalsProduced} hewan</span></div>`);
    }
    lines.push(`<div class="summary-line summary-total"><span>Total Cair</span><span>+${summary.totalEarned}g</span></div>`);
    this.summaryBody.innerHTML = lines.join('');
  }

  private setMinigameLocked(locked: boolean): void {
    this.minigameLocked = locked;
    this.btnCloseFestival.disabled = locked;
    this.btnCloseFestival.classList.toggle('hidden', locked);
  }

  closeModals(): void {
    if (this.minigameLocked) return;
    this.closeAllInnerModals();
    this.modalBackdrop.classList.add('hidden');
    this.engine.setPaused(false);
  }

  private closeAllInnerModals(): void {
    if (this.cleanupMinigame) {
      this.cleanupMinigame();
      this.cleanupMinigame = null;
    }
    this.setMinigameLocked(false);
    this.modalBackdrop.classList.remove('dialog-mode');
    this.shopModal.classList.add('hidden');
    this.bagModal.classList.add('hidden');
    this.cafeModal.classList.add('hidden');
    this.calendarModal.classList.add('hidden');
    this.festivalModal.classList.add('hidden');
    this.eventModal.classList.add('hidden');
    this.homeModal.classList.add('hidden');
    this.weddingModal.classList.add('hidden');
    this.dialogModal.classList.add('hidden');
    this.summaryModal.classList.add('hidden');
  }

  spawnPopup(text: string, sx: number, sy: number, color = '#fff7cc'): void {
    const el = document.createElement('div');
    el.className = 'world-popup';
    el.textContent = text;
    el.style.left = `${sx}px`;
    el.style.top = `${sy}px`;
    el.style.color = color;
    this.popupLayer.appendChild(el);
    window.setTimeout(() => el.remove(), 1100);
  }

  renderNpcBubbles(bubbles: { npcId: string; text: string; sx: number; sy: number }[]): void {
    if (bubbles.length === 0) {
      if (this.npcBubbleLayer.childElementCount > 0) this.npcBubbleLayer.innerHTML = '';
      return;
    }
    this.npcBubbleLayer.innerHTML = bubbles
      .map(
        (b) =>
          `<div class="npc-bubble" style="left:${Math.round(b.sx)}px;top:${Math.round(b.sy)}px">${b.text}</div>`
      )
      .join('');
  }

  showToast(message: string, kind: 'info' | 'success' | 'warn' = 'info'): void {
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.textContent = message;
    this.toastLayer.appendChild(el);
    while (this.toastLayer.children.length > 3) this.toastLayer.removeChild(this.toastLayer.firstChild!);
    window.setTimeout(() => el.remove(), 3000);
  }
}
