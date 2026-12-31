import { ITEMS, NPCS, NPC_ORDER } from '../game/data';
import type { FestivalKind, ItemId, NpcId } from '../game/types';
import { ITEM_ICONS } from './icons';

export type MinigameSfx = 'click' | 'coin' | 'harvest' | 'water' | 'splash' | 'bite' | 'error' | 'fanfare';

export interface MinigameMountOptions {
  container: HTMLElement;
  kind: FestivalKind;
  onSfx: (sfx: MinigameSfx) => void;
  onFinish: (score: number, summaryLine: string) => void;
}

const MARKET_ITEMS: ItemId[] = [
  'turnip',
  'lettuce',
  'strawberry',
  'pineapple',
  'coconut',
  'fish_reef',
  'egg',
  'milk',
];

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getMinigameIntro(kind: FestivalKind): {
  title: string;
  rule: string;
  unit: string;
  btnLabel: string;
} {
  if (kind === 'market') {
    return {
      title: 'Pesanan Kilat Pasar (20 detik)',
      rule: 'Warga berdatangan ke kiosmu! Ketuk barang yang sesuai pesanan secepat mungkin untuk combo & skor tinggi.',
      unit: 'poin',
      btnLabel: 'Buka Kios!',
    };
  }
  if (kind === 'cooking') {
    return {
      title: 'Api Koki Tropis (24 detik)',
      rule: 'Masukkan bahan resep sesuai urutan ke panci! Setelah bahan lengkap, tekan SAJIKAN! saat api di zona emas untuk combo skor tertinggi melawan Dewi, Raka, dan Sari.',
      unit: 'poin',
      btnLabel: 'Nyalakan Kompor!',
    };
  }
  if (kind === 'harvest') {
    return {
      title: 'Panen Kilat Kebun (18 detik)',
      rule: 'Ketuk tanaman matang (Lobak, Selada, Stroberi, Nanas Emas) yang muncul di petak! Hindari batu agar combo tak putus.',
      unit: 'poin',
      btnLabel: 'Mulai Panen!',
    };
  }
  if (kind === 'swim') {
    return {
      title: 'Lomba Renang Ombak (22 detik)',
      rule: 'Tekan KAYUH! / Spasi / ketuk area air saat jarum berada di zona biru atau emas untuk dorongan ombak & jarak renang terjauh melawan Maya, Raka, dan Budi!',
      unit: 'm',
      btnLabel: 'Lompat ke Air!',
    };
  }
  if (kind === 'boat') {
    return {
      title: 'Regatta Layar Karang (22 detik)',
      rule: 'Pindah jalur (↑/↓ atau W/S atau ketuk jalur) untuk menghindari karang & menangkap tiupan angin emas! Balap jarak terjauh melawan Kapten Nando, Maya, dan Budi.',
      unit: 'm',
      btnLabel: 'Naik Perahu!',
    };
  }
  if (kind === 'fishing') {
    return {
      title: 'Tarik Pancing Dermaga (22 detik)',
      rule: 'Tekan TARIK / Spasi / ketuk area air saat pelampung melewati zona hijau atau garis emas (Ikan Koi!) untuk mencatat panjang cm.',
      unit: 'cm',
      btnLabel: 'Lempar Kail!',
    };
  }
  return {
    title: 'Irama Lentera Laut (5 Lentera)',
    rule: 'Tekan LEPAS / Spasi / ketuk langit saat cincin angin emas menyatu dengan cincin lentera agar harmoni & bonus harapan maksimal!',
    unit: 'poin',
    btnLabel: 'Nyalakan Lentera!',
  };
}

/**
 * Mounts one of the 7 Harvest Moon-style festival minigames inside `container`.
 * Returns a cleanup callback that cancels all timers, animation frames, and key listeners.
 */
export function mountFestivalMinigame(opts: MinigameMountOptions): () => void {
  if (opts.kind === 'market') return mountMarketRush(opts);
  if (opts.kind === 'cooking') return mountCookingContest(opts);
  if (opts.kind === 'harvest') return mountHarvestRush(opts);
  if (opts.kind === 'swim') return mountSwimRace(opts);
  if (opts.kind === 'boat') return mountBoatRegatta(opts);
  if (opts.kind === 'fishing') return mountFishingDerby(opts);
  return mountLanternRhythm(opts);
}

/* =========================================================================
   1. PASAR TANI PESISIR — Pesanan Kilat Pasar (20s)
   ========================================================================= */
function mountMarketRush(opts: MinigameMountOptions): () => void {
  const { container, onSfx, onFinish } = opts;
  const durationMs = 20000;
  let score = 0;
  let combo = 0;
  let served = 0;
  let currentNpc: NpcId = pick(NPC_ORDER);
  let targetItem: ItemId = pick(MARKET_ITEMS);
  let ended = false;
  const startAt = performance.now();

  const renderOrder = () => {
    const npc = NPCS[currentNpc];
    const avatarEl = container.querySelector('#mg-cust-avatar') as HTMLDivElement | null;
    const nameEl = container.querySelector('#mg-cust-name');
    const iconEl = container.querySelector('#mg-order-icon');
    const labelEl = container.querySelector('#mg-order-label');
    if (avatarEl) {
      avatarEl.style.background = npc.color;
      avatarEl.textContent = npc.name[0];
    }
    if (nameEl) nameEl.textContent = npc.name;
    if (iconEl) iconEl.innerHTML = ITEM_ICONS[targetItem];
    if (labelEl) labelEl.textContent = `Minta ${ITEMS[targetItem].name}`;
  };

  container.innerHTML = `
    <div class="mg-wrap">
      <div class="mg-hud">
        <span class="mg-stat">Skor: <strong id="mg-score">0</strong></span>
        <span class="mg-combo" id="mg-combo">Combo ×0</span>
        <span class="mg-stat">Sisa: <strong id="mg-time">20.0s</strong></span>
      </div>
      <div class="mg-timer-track"><div class="mg-timer-fill" id="mg-timer-fill"></div></div>
      <div class="mg-order-card" id="mg-order-card">
        <div class="mg-cust-avatar" id="mg-cust-avatar">S</div>
        <div class="mg-order-bubble">
          <small id="mg-cust-name">Sari</small>
          <div class="mg-order-item">
            <span class="icon-slot icon-md" id="mg-order-icon"></span>
            <strong id="mg-order-label">Minta Lobak</strong>
          </div>
        </div>
        <div class="mg-feedback" id="mg-feedback"></div>
      </div>
      <div class="mg-stall-grid">
        ${MARKET_ITEMS.map(
          (id) => `<button type="button" class="mg-stall-btn" data-mg-item="${id}">
            <span class="icon-slot icon-md">${ITEM_ICONS[id]}</span>
            <span>${ITEMS[id].name.split(' ')[0]}</span>
          </button>`
        ).join('')}
      </div>
    </div>
  `;
  renderOrder();

  const scoreEl = container.querySelector('#mg-score')!;
  const comboEl = container.querySelector('#mg-combo')!;
  const timeEl = container.querySelector('#mg-time')!;
  const fillEl = container.querySelector('#mg-timer-fill') as HTMLDivElement;
  const feedbackEl = container.querySelector('#mg-feedback')!;
  const orderCard = container.querySelector('#mg-order-card') as HTMLDivElement;

  const flash = (text: string, good: boolean) => {
    feedbackEl.textContent = text;
    feedbackEl.className = `mg-feedback show ${good ? 'good' : 'bad'}`;
    orderCard.classList.remove('pulse-good', 'pulse-bad');
    void orderCard.offsetWidth;
    orderCard.classList.add(good ? 'pulse-good' : 'pulse-bad');
  };

  container.querySelectorAll('[data-mg-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (ended) return;
      const picked = (btn as HTMLButtonElement).dataset.mgItem as ItemId;
      if (picked === targetItem) {
        combo += 1;
        served += 1;
        const pts = 15 + Math.min(combo, 5) * 3;
        score += pts;
        onSfx(combo >= 3 ? 'harvest' : 'coin');
        flash(`+${pts}!`, true);
        let nextItem = pick(MARKET_ITEMS);
        if (nextItem === targetItem) nextItem = MARKET_ITEMS[(MARKET_ITEMS.indexOf(targetItem) + 1) % MARKET_ITEMS.length];
        targetItem = nextItem;
        currentNpc = pick(NPC_ORDER);
        renderOrder();
      } else {
        combo = 0;
        score = Math.max(0, score - 5);
        onSfx('error');
        flash('-5', false);
      }
      scoreEl.textContent = `${score}`;
      comboEl.textContent = `Combo ×${combo}`;
      comboEl.classList.toggle('hot', combo >= 3);
    });
  });

  const timer = window.setInterval(() => {
    if (ended) return;
    const elapsed = performance.now() - startAt;
    const left = Math.max(0, durationMs - elapsed);
    timeEl.textContent = `${(left / 1000).toFixed(1)}s`;
    fillEl.style.width = `${(left / durationMs) * 100}%`;
    if (left <= 0) {
      ended = true;
      window.clearInterval(timer);
      onFinish(score, `${served} pesanan warga terlayani dengan cepat!`);
    }
  }, 80);

  return () => {
    ended = true;
    window.clearInterval(timer);
  };
}

/* =========================================================================
   2. FESTIVAL PANEN TROPIS — Panen Kilat Kebun (18s)
   ========================================================================= */
type PlotKind = 'empty' | 'turnip' | 'lettuce' | 'strawberry' | 'pineapple' | 'stone';

interface HarvestSlot {
  kind: PlotKind;
  until: number;
}

function mountHarvestRush(opts: MinigameMountOptions): () => void {
  const { container, onSfx, onFinish } = opts;
  const durationMs = 18000;
  const slots: HarvestSlot[] = Array.from({ length: 12 }, () => ({ kind: 'empty', until: 0 }));
  let score = 0;
  let combo = 0;
  let harvested = 0;
  let ended = false;
  let nextSpawnAt = performance.now() + 200;
  const startAt = performance.now();

  const ptsMap: Record<Exclude<PlotKind, 'empty'>, number> = {
    turnip: 12,
    lettuce: 18,
    strawberry: 24,
    pineapple: 38,
    stone: -10,
  };

  container.innerHTML = `
    <div class="mg-wrap">
      <div class="mg-hud">
        <span class="mg-stat">Skor: <strong id="mg-score">0</strong></span>
        <span class="mg-combo" id="mg-combo">Streak ×0</span>
        <span class="mg-stat">Sisa: <strong id="mg-time">18.0s</strong></span>
      </div>
      <div class="mg-timer-track"><div class="mg-timer-fill" id="mg-timer-fill"></div></div>
      <div class="mg-hint-row">
        <span>Lobak +12</span><span>Selada +18</span><span>Stroberi +24</span><span class="mg-gold-txt">Nanas +38</span><span class="mg-bad-txt">Batu -10</span>
      </div>
      <div class="mg-plot-grid">
        ${slots
          .map(
            (_, i) => `<button type="button" class="mg-plot-btn" data-slot="${i}" aria-label="Petak ${i + 1}">
              <span class="mg-plot-sprite" data-sprite="${i}"></span>
              <span class="mg-plot-pop" data-pop="${i}"></span>
            </button>`
          )
          .join('')}
      </div>
    </div>
  `;

  const scoreEl = container.querySelector('#mg-score')!;
  const comboEl = container.querySelector('#mg-combo')!;
  const timeEl = container.querySelector('#mg-time')!;
  const fillEl = container.querySelector('#mg-timer-fill') as HTMLDivElement;

  const syncSlot = (i: number) => {
    const btn = container.querySelector(`[data-slot="${i}"]`) as HTMLButtonElement | null;
    const spr = container.querySelector(`[data-sprite="${i}"]`);
    if (!btn || !spr) return;
    const k = slots[i].kind;
    btn.className = `mg-plot-btn ${k === 'empty' ? '' : k === 'stone' ? 'is-stone' : k === 'pineapple' ? 'is-gold' : 'is-ripe'}`;
    spr.innerHTML = k === 'empty' ? '' : ITEM_ICONS[k];
  };

  const popText = (i: number, text: string, good: boolean) => {
    const el = container.querySelector(`[data-pop="${i}"]`);
    if (!el) return;
    el.textContent = text;
    el.className = `mg-plot-pop show ${good ? 'good' : 'bad'}`;
    window.setTimeout(() => {
      if (el.textContent === text) el.className = 'mg-plot-pop';
    }, 450);
  };

  container.querySelectorAll('[data-slot]').forEach((btn) => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (ended) return;
      const idx = Number((btn as HTMLButtonElement).dataset.slot);
      const slot = slots[idx];
      if (slot.kind === 'empty') return;
      const kind = slot.kind;
      const base = ptsMap[kind];
      slot.kind = 'empty';
      slot.until = 0;
      syncSlot(idx);

      if (base > 0) {
        combo += 1;
        harvested += 1;
        const bonus = combo >= 3 ? 6 : 0;
        const gain = base + bonus;
        score += gain;
        onSfx(kind === 'pineapple' ? 'coin' : 'harvest');
        popText(idx, `+${gain}`, true);
      } else {
        combo = 0;
        score = Math.max(0, score + base);
        onSfx('error');
        popText(idx, `${base}`, false);
      }
      scoreEl.textContent = `${score}`;
      comboEl.textContent = `Streak ×${combo}`;
      comboEl.classList.toggle('hot', combo >= 3);
    });
  });

  const spawnOne = (now: number, elapsedRatio: number) => {
    const empties = slots.map((s, i) => (s.kind === 'empty' ? i : -1)).filter((i) => i >= 0);
    if (empties.length === 0) return;
    const idx = pick(empties);
    const r = Math.random();
    let kind: PlotKind = 'turnip';
    if (r < 0.16) kind = 'pineapple';
    else if (r < 0.36) kind = 'strawberry';
    else if (r < 0.56) kind = 'lettuce';
    else if (r < 0.78) kind = 'turnip';
    else kind = 'stone';
    const life = Math.max(1350, 2400 - elapsedRatio * 800);
    slots[idx] = { kind, until: now + life };
    syncSlot(idx);
  };

  const timer = window.setInterval(() => {
    if (ended) return;
    const now = performance.now();
    const elapsed = now - startAt;
    const ratio = Math.min(1, elapsed / durationMs);
    const left = Math.max(0, durationMs - elapsed);
    timeEl.textContent = `${(left / 1000).toFixed(1)}s`;
    fillEl.style.width = `${(left / durationMs) * 100}%`;

    for (let i = 0; i < slots.length; i++) {
      if (slots[i].kind !== 'empty' && now >= slots[i].until) {
        slots[i].kind = 'empty';
        slots[i].until = 0;
        syncSlot(i);
      }
    }

    if (now >= nextSpawnAt) {
      spawnOne(now, ratio);
      if (ratio > 0.45 && Math.random() < 0.45) spawnOne(now, ratio);
      nextSpawnAt = now + Math.max(380, 680 - ratio * 260);
    }

    if (left <= 0) {
      ended = true;
      window.clearInterval(timer);
      onFinish(score, `${harvested} tanaman berhasil dipanen cepat!`);
    }
  }, 70);

  return () => {
    ended = true;
    window.clearInterval(timer);
  };
}

/* =========================================================================
   3. LOMBA MANCING DERMAGA — Tarik Pancing Timing Gauge (Canvas, 22s)
   ========================================================================= */
function mountFishingDerby(opts: MinigameMountOptions): () => void {
  const { container, onSfx, onFinish } = opts;
  const durationMs = 22000;
  let score = 0;
  const catches: string[] = [];
  let ended = false;
  let rafId = 0;
  let pauseUntil = 0;
  let feedbackText = 'Tekan TARIK saat pelampung di zona hijau/emas!';
  let feedbackColor = '#1f4f42';

  // Gauge state (0..1)
  let bobber = 0.1;
  let bobberDir = 1;
  let bobberSpeed = 0.85;
  let zoneCenter = 0.55;
  let zoneHalf = 0.16;
  let goldHalf = 0.055;
  let zoneDriftPhase = 0;
  let wavePhase = 0;
  const startAt = performance.now();
  let lastFrame = startAt;

  container.innerHTML = `
    <div class="mg-wrap">
      <div class="mg-hud">
        <span class="mg-stat">Total: <strong id="mg-score">0 cm</strong></span>
        <span class="mg-stat">Ikan: <strong id="mg-count">0</strong></span>
        <span class="mg-stat">Sisa: <strong id="mg-time">22.0s</strong></span>
      </div>
      <div class="mg-timer-track"><div class="mg-timer-fill" id="mg-timer-fill"></div></div>
      <canvas id="mg-fish-canvas" class="mg-canvas" width="460" height="165"></canvas>
      <div class="mg-status-line" id="mg-fish-status">${feedbackText}</div>
      <div class="mg-catch-log" id="mg-catch-log"></div>
      <button type="button" class="btn-primary btn-lg mg-action-btn" id="mg-strike-btn">TARIK! (Spasi / Tap)</button>
    </div>
  `;

  const canvas = container.querySelector('#mg-fish-canvas') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const scoreEl = container.querySelector('#mg-score')!;
  const countEl = container.querySelector('#mg-count')!;
  const timeEl = container.querySelector('#mg-time')!;
  const fillEl = container.querySelector('#mg-timer-fill') as HTMLDivElement;
  const statusEl = container.querySelector('#mg-fish-status') as HTMLDivElement;
  const logEl = container.querySelector('#mg-catch-log')!;
  const strikeBtn = container.querySelector('#mg-strike-btn') as HTMLButtonElement;

  const randomizeTarget = () => {
    zoneCenter = 0.22 + Math.random() * 0.56;
    zoneHalf = Math.max(0.11, 0.17 - catches.length * 0.01);
    bobberSpeed = Math.min(1.55, 0.85 + catches.length * 0.11);
  };

  const doStrike = () => {
    const now = performance.now();
    if (ended || now < pauseUntil) return;
    const dist = Math.abs(bobber - zoneCenter);
    if (dist <= goldHalf) {
      const cm = randInt(56, 84);
      score += cm;
      catches.push(`Koi ${cm}cm`);
      feedbackText = `SEMPURNA! Ikan Koi Laut (${cm} cm)!`;
      feedbackColor = '#b36b00';
      onSfx('coin');
      pauseUntil = now + 380;
      randomizeTarget();
    } else if (dist <= zoneHalf) {
      const cm = randInt(28, 44);
      score += cm;
      catches.push(`Karang ${cm}cm`);
      feedbackText = `Mantap! Ikan Karang (${cm} cm)!`;
      feedbackColor = '#1e7e46';
      onSfx('bite');
      pauseUntil = now + 340;
      randomizeTarget();
    } else if (dist <= zoneHalf + 0.07) {
      const cm = randInt(12, 18);
      score += cm;
      catches.push(`Udang ${cm}cm`);
      feedbackText = `Dapat Udang Pasir (${cm} cm)!`;
      feedbackColor = '#316a82';
      onSfx('splash');
      pauseUntil = now + 380;
    } else {
      feedbackText = 'Lepas! Tali nyaris tersangkut...';
      feedbackColor = '#b03a2e';
      onSfx('error');
      pauseUntil = now + 480;
    }
    scoreEl.textContent = `${score} cm`;
    countEl.textContent = `${catches.length}`;
    statusEl.textContent = feedbackText;
    statusEl.style.color = feedbackColor;
    logEl.innerHTML = catches.slice(-4).map((c) => `<span class="mg-pill">${c}</span>`).join('');
  };

  strikeBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    doStrike();
  });
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    doStrike();
  });
  const onKey = (e: KeyboardEvent) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      doStrike();
    }
  };
  window.addEventListener('keydown', onKey);

  const draw = (now: number) => {
    if (ended) return;
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    wavePhase += dt * 3;

    const elapsed = now - startAt;
    const left = Math.max(0, durationMs - elapsed);
    timeEl.textContent = `${(left / 1000).toFixed(1)}s`;
    fillEl.style.width = `${(left / durationMs) * 100}%`;

    if (now >= pauseUntil) {
      bobber += bobberDir * bobberSpeed * dt;
      if (bobber >= 0.96) {
        bobber = 0.96;
        bobberDir = -1;
      } else if (bobber <= 0.04) {
        bobber = 0.04;
        bobberDir = 1;
      }
      if (catches.length >= 2) {
        zoneDriftPhase += dt * (1.2 + Math.min(1, catches.length * 0.12));
        zoneCenter = Math.max(0.2, Math.min(0.8, zoneCenter + Math.sin(zoneDriftPhase) * dt * 0.12));
      }
    }

    const w = canvas.width;
    const h = canvas.height;
    // Ocean backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#5fd1e5');
    grad.addColorStop(0.55, '#259ab8');
    grad.addColorStop(1, '#125e7a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Gentle sunlit wave crests
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 3; row++) {
      ctx.beginPath();
      const baseY = 30 + row * 48;
      for (let x = 0; x <= w; x += 20) {
        const y = baseY + Math.sin(x * 0.03 + wavePhase + row) * 4;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Tension gauge bar
    const padX = 24;
    const barW = w - padX * 2;
    const barY = 72;
    const barH = 32;
    ctx.fillStyle = 'rgba(10, 44, 60, 0.58)';
    ctx.beginPath();
    ctx.roundRect(padX, barY, barW, barH, 16);
    ctx.fill();

    // Emerald target zone
    const zLeft = padX + (zoneCenter - zoneHalf) * barW;
    const zW = zoneHalf * 2 * barW;
    ctx.fillStyle = '#38c172';
    ctx.beginPath();
    ctx.roundRect(zLeft, barY + 3, zW, barH - 6, 12);
    ctx.fill();

    // Golden Koi sweet spot
    const gLeft = padX + (zoneCenter - goldHalf) * barW;
    const gW = goldHalf * 2 * barW;
    ctx.fillStyle = '#ffd44f';
    ctx.beginPath();
    ctx.roundRect(gLeft, barY + 3, gW, barH - 6, 8);
    ctx.fill();

    // Fish icon swimming inside target zone
    const fx = padX + zoneCenter * barW;
    ctx.fillStyle = '#fff9df';
    ctx.beginPath();
    ctx.ellipse(fx, 44 + Math.sin(wavePhase * 1.4) * 3, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx - 14, 44 + Math.sin(wavePhase * 1.4) * 3);
    ctx.lineTo(fx - 25, 36 + Math.sin(wavePhase * 1.4) * 3);
    ctx.lineTo(fx - 25, 52 + Math.sin(wavePhase * 1.4) * 3);
    ctx.closePath();
    ctx.fill();

    // Moving bobber marker
    const bx = padX + bobber * barW;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx - 3, barY - 8, 6, barH + 16);
    ctx.beginPath();
    ctx.arc(bx, barY - 8, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#ff5a4f';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#fffdf6';
    ctx.stroke();

    // Labels
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ZONA EMAS = KOI LAUT (56–84 cm)', w / 2, 136);

    if (left <= 0) {
      ended = true;
      window.removeEventListener('keydown', onKey);
      onFinish(score, catches.length > 0 ? `${catches.length} tangkapan (${score} cm total)!` : 'Belum ada ikan tersangkut.');
      return;
    }
    rafId = window.requestAnimationFrame(draw);
  };

  rafId = window.requestAnimationFrame(draw);

  return () => {
    ended = true;
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKey);
  };
}

/* =========================================================================
   4. FESTIVAL LENTERA LAUT — Irama Lentera Malam (Canvas, 5 Lentera)
   ========================================================================= */
function mountLanternRhythm(opts: MinigameMountOptions): () => void {
  const { container, onSfx, onFinish } = opts;
  const totalLanterns = 5;
  let released = 0;
  let score = 0;
  let ended = false;
  let rafId = 0;
  let ringProgress = 0; // 0 (wide) -> 1 (collapsed); sweet spot near 0.62
  const targetRatio = 0.62;
  let speed = 0.56;
  let pauseUntil = 0;
  let stars = Array.from({ length: 28 }, () => ({
    x: Math.random() * 460,
    y: Math.random() * 130,
    r: 0.8 + Math.random() * 1.5,
    p: Math.random() * Math.PI * 2,
  }));
  const skyLanterns: { x: number; y: number; vy: number; sway: number; color: string }[] = [];
  let finishTimer: number | null = null;
  let t = 0;
  let lastFrame = performance.now();

  container.innerHTML = `
    <div class="mg-wrap">
      <div class="mg-hud">
        <span class="mg-stat">Harmoni: <strong id="mg-score">0</strong></span>
        <span class="mg-stat">Lentera: <strong id="mg-count">1 / ${totalLanterns}</strong></span>
        <span class="mg-stat" id="mg-lantern-msg">Ikuti irama angin!</span>
      </div>
      <canvas id="mg-lantern-canvas" class="mg-canvas" width="460" height="205"></canvas>
      <button type="button" class="btn-primary btn-lg mg-action-btn" id="mg-release-btn">LEPAS LENTERA! (Spasi / Tap)</button>
    </div>
  `;

  const canvas = container.querySelector('#mg-lantern-canvas') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const scoreEl = container.querySelector('#mg-score')!;
  const countEl = container.querySelector('#mg-count')!;
  const msgEl = container.querySelector('#mg-lantern-msg')!;
  const releaseBtn = container.querySelector('#mg-release-btn') as HTMLButtonElement;

  const releaseOne = () => {
    const now = performance.now();
    if (ended || now < pauseUntil || released >= totalLanterns) return;
    const diff = Math.abs(ringProgress - targetRatio);
    let pts = 10;
    let label = 'Tenang (+10)';
    let color = '#ffd996';
    if (diff <= 0.11) {
      pts = 30;
      label = 'SEMPURNA! (+30)';
      color = '#ffe159';
      onSfx('coin');
    } else if (diff <= 0.24) {
      pts = 20;
      label = 'Bagus! (+20)';
      color = '#ffbc5a';
      onSfx('harvest');
    } else {
      onSfx('water');
    }
    score += pts;
    released += 1;
    skyLanterns.push({
      x: 230 + (Math.random() - 0.5) * 40,
      y: 122,
      vy: 28 + Math.random() * 14,
      sway: Math.random() * 6,
      color,
    });
    scoreEl.textContent = `${score}`;
    msgEl.textContent = label;
    ringProgress = 0;
    speed = 0.56 + released * 0.06;
    pauseUntil = now + 260;

    if (released >= totalLanterns) {
      countEl.textContent = `${totalLanterns} / ${totalLanterns}`;
      releaseBtn.disabled = true;
      finishTimer = window.setTimeout(() => {
        if (ended) return;
        ended = true;
        window.removeEventListener('keydown', onKey);
        onFinish(score, `5 lentera bersinar dengan harmoni ${score}/150!`);
      }, 650);
    } else {
      countEl.textContent = `${released + 1} / ${totalLanterns}`;
    }
  };

  releaseBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    releaseOne();
  });
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    releaseOne();
  });
  const onKey = (e: KeyboardEvent) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      releaseOne();
    }
  };
  window.addEventListener('keydown', onKey);

  const draw = (now: number) => {
    if (ended) return;
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    t += dt;

    if (released < totalLanterns && now >= pauseUntil) {
      ringProgress += dt * speed;
      if (ringProgress > 1.05) ringProgress = 0;
    }

    const w = canvas.width;
    const h = canvas.height;

    // Moonlit tropical night sky
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0f203d');
    sky.addColorStop(0.68, '#1a4263');
    sky.addColorStop(1, '#12314a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Stars
    stars.forEach((s) => {
      const a = 0.45 + 0.55 * Math.sin(t * 2.5 + s.p);
      ctx.fillStyle = `rgba(255, 248, 214, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Moon
    ctx.fillStyle = '#fff5cf';
    ctx.beginPath();
    ctx.arc(385, 42, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#112442';
    ctx.beginPath();
    ctx.arc(393, 38, 16, 0, Math.PI * 2);
    ctx.fill();

    // Ocean band
    ctx.fillStyle = '#144c69';
    ctx.fillRect(0, 152, w, h - 152);
    ctx.strokeStyle = 'rgba(255, 238, 180, 0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const y = 160 + i * 11;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + Math.sin(t * 2 + i) * 2);
      ctx.stroke();
    }

    // Floating released lanterns
    skyLanterns.forEach((l) => {
      l.y -= l.vy * dt;
      const lx = l.x + Math.sin(t * 1.8 + l.sway) * 14;
      const glow = ctx.createRadialGradient(lx, l.y, 2, lx, l.y, 26);
      glow.addColorStop(0, 'rgba(255, 224, 120, 0.85)');
      glow.addColorStop(1, 'rgba(255, 190, 60, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, l.y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = l.color;
      ctx.beginPath();
      ctx.roundRect(lx - 8, l.y - 10, 16, 20, 5);
      ctx.fill();
    });

    // Active rhythm lantern
    if (released < totalLanterns) {
      const cx = w / 2;
      const cy = 114;
      const targetR = 30;
      const outerR = Math.max(10, (1 - ringProgress) * 76);

      // Glow aura
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 44);
      g.addColorStop(0, 'rgba(255, 220, 110, 0.65)');
      g.addColorStop(1, 'rgba(255, 180, 60, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, 44, 0, Math.PI * 2);
      ctx.fill();

      // Target sweet-spot ring
      ctx.strokeStyle = 'rgba(255, 250, 220, 0.85)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, targetR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Shrinking wind ring
      const diff = Math.abs(ringProgress - targetRatio);
      ctx.strokeStyle = diff <= 0.11 ? '#ffe159' : diff <= 0.24 ? '#72efdd' : 'rgba(255, 200, 120, 0.78)';
      ctx.lineWidth = diff <= 0.11 ? 5 : 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.stroke();

      // Lantern body
      ctx.fillStyle = '#ffcb57';
      ctx.beginPath();
      ctx.roundRect(cx - 13, cy - 17, 26, 34, 8);
      ctx.fill();
      ctx.strokeStyle = '#995300';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff3b8';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    rafId = window.requestAnimationFrame(draw);
  };

  rafId = window.requestAnimationFrame(draw);

  return () => {
    ended = true;
    if (finishTimer !== null) window.clearTimeout(finishTimer);
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKey);
  };
}

/* =========================================================================
   5. FESTIVAL RENANG PANTAI — Lomba Renang Ombak (22s, Canvas)
   ========================================================================= */
function mountSwimRace(opts: MinigameMountOptions): () => void {
  const { container, onSfx, onFinish } = opts;
  const durationMs = 22000;
  let ended = false;
  let rafId = 0;
  let finishTimer: number | null = null;
  const startTime = performance.now();
  let lastFrame = startTime;

  // Player & 3 rival swimmers (distance in meters)
  let playerDist = 0;
  let playerSpeed = 2.6;
  let playerSplash = 0;
  let combo = 0;
  let breath = 100;
  let lastFeedback = 'Tekan KAYUH! saat jarum di zona biru/emas';
  let feedbackColor = '#ffe999';
  let feedbackTtl = 0;
  let needlePos = 0.5;
  let needleDir = 1;

  const rivals = [
    { name: 'Maya', dist: 0, base: 4.9, wave: 1.1, color: '#24a8c2' },
    { name: 'Raka', dist: 0, base: 4.35, wave: 0.9, color: '#e67e22' },
    { name: 'Budi', dist: 0, base: 3.9, wave: 0.75, color: '#4ea854' },
  ];

  container.innerHTML = `
    <div class="mg-wrap">
      <div class="mg-hud-row">
        <span class="mg-pill" id="sw-time">⏱ 22.0d</span>
        <span class="mg-pill" id="sw-dist">0 m</span>
        <span class="mg-pill" id="sw-pos">Posisi #1</span>
        <span class="mg-pill" id="sw-combo">Napas 100%</span>
      </div>
      <canvas class="mg-canvas" id="sw-canvas" width="560" height="245"></canvas>
      <div style="display:flex;gap:8px;align-items:center;">
        <button type="button" class="btn-primary btn-lg" id="sw-stroke-btn" style="flex:1;">KAYUH! (Spasi)</button>
      </div>
    </div>
  `;

  const canvas = container.querySelector('#sw-canvas') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const elTime = container.querySelector('#sw-time') as HTMLElement;
  const elDist = container.querySelector('#sw-dist') as HTMLElement;
  const elPos = container.querySelector('#sw-pos') as HTMLElement;
  const elCombo = container.querySelector('#sw-combo') as HTMLElement;
  const btnStroke = container.querySelector('#sw-stroke-btn') as HTMLButtonElement;

  const doStroke = () => {
    if (ended) return;
    const centerDist = Math.abs(needlePos - 0.5);
    if (centerDist <= 0.085) {
      combo += 1;
      const boost = 5.4 + Math.min(2.6, combo * 0.45);
      playerSpeed = Math.max(playerSpeed, boost + 1.8);
      playerDist += 2.6 + Math.min(2.2, combo * 0.25);
      playerSplash = 1.0;
      breath = Math.min(100, breath + 8);
      lastFeedback = `OMBAK EMAS! +Dorongan ×${combo}`;
      feedbackColor = '#ffe159';
      feedbackTtl = 0.85;
      onSfx('coin');
    } else if (centerDist <= 0.22) {
      combo += 1;
      playerSpeed = Math.max(playerSpeed, 5.2 + Math.min(1.6, combo * 0.25));
      playerDist += 1.65;
      playerSplash = 0.7;
      breath = Math.min(100, breath + 2);
      lastFeedback = 'Kayuhan Bagus!';
      feedbackColor = '#8ef5d4';
      feedbackTtl = 0.65;
      onSfx('splash');
    } else {
      combo = 0;
      breath = Math.max(12, breath - 18);
      playerSpeed = Math.max(1.8, playerSpeed - 1.4);
      lastFeedback = 'Meleset! Tunggu zona biru/emas';
      feedbackColor = '#ff9a9a';
      feedbackTtl = 0.7;
      onSfx('error');
    }
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      doStroke();
    }
  };
  window.addEventListener('keydown', onKey);
  btnStroke.addEventListener('click', doStroke);
  canvas.addEventListener('pointerdown', doStroke);

  const finishRace = () => {
    if (ended) return;
    ended = true;
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKey);
    const meters = Math.round(playerDist);
    onSfx('fanfare');
    finishTimer = window.setTimeout(() => {
      onFinish(meters, `Jarak renangmu: ${meters} m dalam 22 detik!`);
    }, 180);
  };

  const draw = (now: number) => {
    if (ended) return;
    const dt = Math.min(0.14, (now - lastFrame) / 1000);
    lastFrame = now;
    const elapsedMs = now - startTime;
    const leftMs = Math.max(0, durationMs - elapsedMs);

    // Move needle back and forth smoothly (speeds up gently as race nears finish!)
    const nSpeed = 0.92 + Math.min(0.55, elapsedMs / 42000);
    needlePos += needleDir * nSpeed * dt;
    if (needlePos >= 1) {
      needlePos = 1;
      needleDir = -1;
    } else if (needlePos <= 0) {
      needlePos = 0;
      needleDir = 1;
    }

    // Update swimmers
    const fatigueFactor = 0.55 + 0.45 * (breath / 100);
    playerDist += playerSpeed * fatigueFactor * dt;
    playerSpeed = THREE_LERP(playerSpeed, 2.35, dt * 1.45);
    breath = Math.min(100, breath + dt * 11);
    playerSplash = Math.max(0, playerSplash - dt * 2.2);
    if (feedbackTtl > 0) feedbackTtl -= dt;

    rivals.forEach((r, idx) => {
      const surge = Math.sin(elapsedMs * 0.002 + idx * 2.1) * r.wave;
      r.dist += Math.max(2.1, r.base + surge) * dt;
    });

    const rank = 1 + rivals.filter((r) => r.dist > playerDist).length;
    elTime.textContent = `⏱ ${(leftMs / 1000).toFixed(1)}d`;
    elDist.textContent = `${Math.round(playerDist)} m`;
    elPos.textContent = `Posisi #${rank}`;
    elCombo.textContent = `Napas ${Math.round(breath)}%`;

    const w = canvas.width;
    const h = canvas.height;
    // Ocean gradient
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#19a3c4');
    bg.addColorStop(0.75, '#118ab2');
    bg.addColorStop(1, '#0d688a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle moving wave streaks
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const wy = 24 + i * 24;
      const ox = -((elapsedMs * 0.08 + i * 70) % (w + 100)) + w + 50;
      ctx.beginPath();
      ctx.moveTo(ox, wy);
      ctx.lineTo(ox - 58, wy);
      ctx.stroke();
    }

    // 4 swimming lanes (camera tracks leading edge smoothly)
    const maxDist = Math.max(45, playerDist + 12, ...rivals.map((r) => r.dist + 10));
    const minDist = Math.max(0, maxDist - 52);
    const laneTop = 18;
    const laneH = 40;

    const lanes = [
      { label: 'Kamu', dist: playerDist, color: '#ffe159', splash: playerSplash, isPlayer: true },
      ...rivals.map((r) => ({ label: r.name, dist: r.dist, color: r.color, splash: 0.35, isPlayer: false })),
    ];

    lanes.forEach((ln, idx) => {
      const y = laneTop + idx * laneH;
      // Lane rope separator
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(0, y + laneH);
      ctx.lineTo(w, y + laneH);
      ctx.stroke();
      ctx.setLineDash([]);

      const norm = (ln.dist - minDist) / Math.max(1, maxDist - minDist);
      const sx = 64 + Math.max(0, Math.min(1, norm)) * (w - 110);
      const sy = y + laneH * 0.5 + Math.sin(elapsedMs * 0.012 + idx) * 2.5;

      // Splash wake trail
      ctx.fillStyle = `rgba(255,255,255,${ln.isPlayer ? 0.38 + ln.splash * 0.45 : 0.28})`;
      ctx.beginPath();
      ctx.ellipse(sx - 18, sy, 14 + ln.splash * 12, 6 + ln.splash * 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Swimmer head/cap + lane name
      ctx.fillStyle = ln.color;
      ctx.beginPath();
      ctx.arc(sx, sy, ln.isPlayer ? 11 : 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = ln.isPlayer ? 'bold 12px sans-serif' : '600 11px sans-serif';
      ctx.fillText(ln.label, 10, sy + 4);
    });

    // Bottom rhythm timing bar
    const barX = 48;
    const barY = 202;
    const barW = w - 96;
    const barH = 22;
    ctx.fillStyle = 'rgba(5, 36, 54, 0.72)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 11);
    ctx.fill();

    // Blue good zone
    ctx.fillStyle = '#48cae4';
    ctx.fillRect(barX + barW * 0.28, barY + 3, barW * 0.44, barH - 6);
    // Gold sweet-spot zone
    ctx.fillStyle = '#ffe159';
    ctx.fillRect(barX + barW * 0.415, barY + 2, barW * 0.17, barH - 4);

    // Moving needle
    const nx = barX + needlePos * barW;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(nx - 5, barY - 4, 10, barH + 8, 5);
    ctx.fill();
    ctx.strokeStyle = '#143c52';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Feedback caption
    ctx.fillStyle = feedbackColor;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(feedbackTtl > 0 ? lastFeedback : 'Ketuk di zona biru / emas!', w / 2, 193);
    ctx.textAlign = 'left';

    if (leftMs <= 0) {
      finishRace();
      return;
    }
    rafId = window.requestAnimationFrame(draw);
  };

  const THREE_LERP = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, t);

  rafId = window.requestAnimationFrame(draw);

  return () => {
    ended = true;
    if (finishTimer !== null) window.clearTimeout(finishTimer);
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKey);
  };
}

/* =========================================================================
   6. FESTIVAL MEMASAK KARANG — Api Koki Tropis (24s)
   ========================================================================= */
function mountCookingContest(opts: MinigameMountOptions): () => void {
  const { container, onSfx, onFinish } = opts;
  const durationMs = 24000;
  const pool: ItemId[] = ['egg', 'milk', 'turnip', 'lettuce', 'strawberry', 'pineapple', 'coconut', 'fish_reef'];
  let ended = false;
  let score = 0;
  let dishes = 0;
  let combo = 0;
  let heatPos = 0.5;
  let heatDir = 1;
  let finishTimer: number | null = null;
  let rafId = 0;
  const startTime = performance.now();
  let lastFrame = startTime;

  let recipe: ItemId[] = [];
  let stepIdx = 0;

  const rollRecipe = () => {
    const len = 3 + (dishes >= 2 ? 1 : 0);
    recipe = [];
    for (let i = 0; i < len; i++) {
      recipe.push(pick(pool));
    }
    stepIdx = 0;
    renderOrder();
  };

  container.innerHTML = `
    <div class="mg-wrap">
      <div class="mg-hud-row">
        <span class="mg-pill" id="ck-time">⏱ 24.0d</span>
        <span class="mg-pill" id="ck-score">0 pt</span>
        <span class="mg-pill" id="ck-dishes">0 Hidangan</span>
        <span class="mg-pill" id="ck-combo">Combo ×0</span>
      </div>
      <div class="mg-order-box" id="ck-order" style="text-align:center;padding:10px;border-radius:12px;background:#fff4df;border:1.5px solid #e6c697;"></div>
      <div class="mg-stall-grid" id="ck-grid"></div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        <div style="position:relative;height:18px;border-radius:999px;background:#3a2417;overflow:hidden;">
          <div style="position:absolute;left:36%;width:28%;top:0;bottom:0;background:linear-gradient(90deg,#ffbe0b,#ffe159,#ffbe0b);"></div>
          <div id="ck-needle" style="position:absolute;top:0;bottom:0;width:8px;margin-left:-4px;border-radius:4px;background:#fff;box-shadow:0 0 6px #fff;left:50%;"></div>
        </div>
        <button type="button" class="btn-leaf btn-lg" id="ck-serve" disabled>SAJIKAN! (Lengkapi Bahan)</button>
      </div>
    </div>
  `;

  const elTime = container.querySelector('#ck-time') as HTMLElement;
  const elScore = container.querySelector('#ck-score') as HTMLElement;
  const elDishes = container.querySelector('#ck-dishes') as HTMLElement;
  const elCombo = container.querySelector('#ck-combo') as HTMLElement;
  const elOrder = container.querySelector('#ck-order') as HTMLElement;
  const elGrid = container.querySelector('#ck-grid') as HTMLElement;
  const elNeedle = container.querySelector('#ck-needle') as HTMLDivElement;
  const btnServe = container.querySelector('#ck-serve') as HTMLButtonElement;

  const renderOrder = () => {
    const ready = stepIdx >= recipe.length;
    elOrder.innerHTML = ready
      ? `<strong style="color:#216e3a;">Bahan lengkap! Tekan SAJIKAN! pas di api emas!</strong>`
      : `<div style="font-size:0.75rem;color:#826243;margin-bottom:4px;">Masukkan berurutan (${stepIdx}/${recipe.length}):</div>
         <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
           ${recipe
             .map((id, i) => {
               const done = i < stepIdx;
               const cur = i === stepIdx;
               return `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;font-size:0.78rem;font-weight:700;${
                 done
                   ? 'background:#dcfce7;color:#166534;opacity:0.65;text-decoration:line-through;'
                   : cur
                     ? 'background:#ffefc2;color:#7a4408;border:2px solid #f59e0b;'
                     : 'background:#f5ede0;color:#6e5239;'
               }"><span class="icon-slot icon-xs">${ITEM_ICONS[id]}</span>${ITEMS[id].name.split(' ')[0]}</span>`;
             })
             .join('')}
         </div>`;
    btnServe.disabled = !ready;
    btnServe.textContent = ready ? 'SAJIKAN! (Spasi)' : 'SAJIKAN! (Lengkapi Bahan)';
  };

  elGrid.innerHTML = pool
    .map(
      (id) => `<button type="button" class="mg-stall-btn" data-ck-item="${id}">
        <span class="icon-slot icon-sm">${ITEM_ICONS[id]}</span>
        <span>${ITEMS[id].name.split(' ')[0]}</span>
      </button>`
    )
    .join('');

  elGrid.querySelectorAll('[data-ck-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (ended || stepIdx >= recipe.length) return;
      const picked = (btn as HTMLButtonElement).dataset.ckItem as ItemId;
      if (picked === recipe[stepIdx]) {
        stepIdx += 1;
        score += 14 + Math.min(12, combo * 2);
        onSfx('click');
      } else {
        combo = 0;
        score = Math.max(0, score - 5);
        onSfx('error');
      }
      renderOrder();
    });
  });

  const doServe = () => {
    if (ended || stepIdx < recipe.length) return;
    const dist = Math.abs(heatPos - 0.5);
    dishes += 1;
    if (dist <= 0.15) {
      combo += 1;
      score += 55 + combo * 10;
      onSfx('coin');
    } else if (dist <= 0.28) {
      combo += 1;
      score += 32 + combo * 5;
      onSfx('harvest');
    } else {
      combo = 0;
      score += 18;
      onSfx('error');
    }
    rollRecipe();
  };

  btnServe.addEventListener('click', doServe);
  const onKey = (e: KeyboardEvent) => {
    if (e.code === 'Space' && stepIdx >= recipe.length) {
      e.preventDefault();
      doServe();
    }
  };
  window.addEventListener('keydown', onKey);

  rollRecipe();

  const finishCooking = () => {
    if (ended) return;
    ended = true;
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKey);
    onSfx('fanfare');
    finishTimer = window.setTimeout(() => {
      onFinish(score, `${dishes} hidangan selesai dengan skor ${score} pt!`);
    }, 180);
  };

  const tick = (now: number) => {
    if (ended) return;
    const dt = Math.min(0.14, (now - lastFrame) / 1000);
    lastFrame = now;
    const leftMs = Math.max(0, durationMs - (now - startTime));

    heatPos += heatDir * (1.05 + Math.min(0.45, dishes * 0.08)) * dt;
    if (heatPos >= 1) {
      heatPos = 1;
      heatDir = -1;
    } else if (heatPos <= 0) {
      heatPos = 0;
      heatDir = 1;
    }

    elNeedle.style.left = `${(heatPos * 100).toFixed(1)}%`;
    elTime.textContent = `⏱ ${(leftMs / 1000).toFixed(1)}d`;
    elScore.textContent = `${score} pt`;
    elDishes.textContent = `${dishes} Hidangan`;
    elCombo.textContent = `Combo ×${combo}`;

    if (leftMs <= 0) {
      finishCooking();
      return;
    }
    rafId = window.requestAnimationFrame(tick);
  };

  rafId = window.requestAnimationFrame(tick);

  return () => {
    ended = true;
    if (finishTimer !== null) window.clearTimeout(finishTimer);
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKey);
  };
}

/* =========================================================================
   7. BALAP PERAHU LAYAR — Regatta Layar Karang (22s, Canvas)
   ========================================================================= */
function mountBoatRegatta(opts: MinigameMountOptions): () => void {
  const { container, onSfx, onFinish } = opts;
  const durationMs = 22000;
  let ended = false;
  let rafId = 0;
  let finishTimer: number | null = null;
  const startTime = performance.now();
  let lastFrame = startTime;

  let lane = 1; // 0, 1, 2
  let boatY = 1;
  let speed = 5.4;
  let distance = 0;
  let boostTtl = 0;
  let hitTtl = 0;
  let spawnTimer = 0.65;
  let windCaught = 0;
  let rocksHit = 0;

  interface Hazard {
    x: number;
    lane: number;
    kind: 'rock' | 'wind';
    done: boolean;
  }
  const hazards: Hazard[] = [];

  container.innerHTML = `
    <div class="mg-wrap">
      <div class="mg-hud-row">
        <span class="mg-pill" id="bt-time">⏱ 22.0d</span>
        <span class="mg-pill" id="bt-dist">0 m</span>
        <span class="mg-pill" id="bt-wind">🌬 0</span>
        <span class="mg-pill" id="bt-spd">Kecepatan 100%</span>
      </div>
      <canvas class="mg-canvas" id="bt-canvas" width="560" height="230"></canvas>
      <div style="display:flex;gap:8px;">
        <button type="button" class="btn-secondary" id="bt-up" style="flex:1;">↑ Atas</button>
        <button type="button" class="btn-secondary" id="bt-down" style="flex:1;">↓ Bawah</button>
      </div>
    </div>
  `;

  const canvas = container.querySelector('#bt-canvas') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const elTime = container.querySelector('#bt-time') as HTMLElement;
  const elDist = container.querySelector('#bt-dist') as HTMLElement;
  const elWind = container.querySelector('#bt-wind') as HTMLElement;
  const elSpd = container.querySelector('#bt-spd') as HTMLElement;

  const setLane = (next: number) => {
    lane = Math.max(0, Math.min(2, next));
  };
  container.querySelector('#bt-up')!.addEventListener('click', () => setLane(lane - 1));
  container.querySelector('#bt-down')!.addEventListener('click', () => setLane(lane + 1));
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const relY = (e.clientY - rect.top) / rect.height;
    setLane(Math.min(2, Math.max(0, Math.floor(relY * 3))));
  });

  const onKey = (e: KeyboardEvent) => {
    if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      setLane(lane - 1);
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      e.preventDefault();
      setLane(lane + 1);
    }
  };
  window.addEventListener('keydown', onKey);

  const finishBoat = () => {
    if (ended) return;
    ended = true;
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKey);
    const meters = Math.round(distance);
    onSfx('fanfare');
    finishTimer = window.setTimeout(() => {
      onFinish(meters, `Berlayar ${meters} m (${windCaught} angin emas, ${rocksHit} karang)!`);
    }, 180);
  };

  const laneToY = (l: number) => 42 + l * 72;

  const draw = (now: number) => {
    if (ended) return;
    const dt = Math.min(0.14, (now - lastFrame) / 1000);
    lastFrame = now;
    const elapsedMs = now - startTime;
    const leftMs = Math.max(0, durationMs - elapsedMs);

    if (boostTtl > 0) boostTtl = Math.max(0, boostTtl - dt);
    if (hitTtl > 0) hitTtl = Math.max(0, hitTtl - dt);

    const targetSpd = boostTtl > 0 ? 9.2 : hitTtl > 0 ? 2.4 : 5.6;
    speed += (targetSpd - speed) * Math.min(1, dt * 6);
    distance += speed * dt;
    boatY += (lane - boatY) * Math.min(1, dt * 13);

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnTimer = 0.72 + Math.random() * 0.35;
      const isWind = Math.random() < 0.42;
      const hLane = randInt(0, 2);
      hazards.push({ x: canvas.width + 40, lane: hLane, kind: isWind ? 'wind' : 'rock', done: false });
      if (!isWind && Math.random() < 0.45) {
        const other = (hLane + randInt(1, 2)) % 3;
        hazards.push({ x: canvas.width + 130, lane: other, kind: 'wind', done: false });
      }
    }

    const boatX = 112;
    const scrollPx = speed * 48 * dt;
    for (let i = hazards.length - 1; i >= 0; i--) {
      const hz = hazards[i];
      hz.x -= scrollPx;
      if (!hz.done && Math.abs(hz.x - boatX) < 30 && Math.abs(hz.lane - boatY) < 0.48) {
        hz.done = true;
        if (hz.kind === 'wind') {
          windCaught += 1;
          boostTtl = 1.65;
          distance += 3.5;
          onSfx('coin');
        } else {
          rocksHit += 1;
          hitTtl = 1.1;
          boostTtl = 0;
          onSfx('error');
        }
      }
      if (hz.x < -50 || hz.done) hazards.splice(i, 1);
    }

    elTime.textContent = `⏱ ${(leftMs / 1000).toFixed(1)}d`;
    elDist.textContent = `${Math.round(distance)} m`;
    elWind.textContent = `🌬 ${windCaught}`;
    elSpd.textContent = `Kecepatan ${Math.round((speed / 5.6) * 100)}%`;

    const w = canvas.width;
    const h = canvas.height;
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#22b3d1');
    bg.addColorStop(1, '#0e6f91');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 3 ocean race lanes
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.setLineDash([12, 10]);
    ctx.lineWidth = 2;
    [78, 150].forEach((ly) => {
      ctx.beginPath();
      ctx.moveTo(0, ly);
      ctx.lineTo(w, ly);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Moving sparkle streaks
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    for (let i = 0; i < 6; i++) {
      const sx = w - ((elapsedMs * 0.28 + i * 110) % (w + 80));
      const sy = 20 + i * 36;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 44, sy);
      ctx.stroke();
    }

    // Draw rocks & golden wind rings
    hazards.forEach((hz) => {
      const py = laneToY(hz.lane);
      if (hz.kind === 'rock') {
        ctx.fillStyle = '#5c6670';
        ctx.beginPath();
        ctx.ellipse(hz.x, py, 20, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8b959e';
        ctx.beginPath();
        ctx.ellipse(hz.x - 4, py - 4, 11, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#ffe159';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(hz.x, py, 16 + Math.sin(elapsedMs * 0.012) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,235,120,0.4)';
        ctx.fill();
      }
    });

    // Player outrigger sailboat
    const by = laneToY(boatY) + Math.sin(elapsedMs * 0.012) * 2.5;
    if (boostTtl > 0) {
      ctx.fillStyle = 'rgba(255,230,120,0.45)';
      ctx.beginPath();
      ctx.ellipse(boatX - 24, by, 26, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = hitTtl > 0 ? '#ff6b6b' : '#b86b35';
    ctx.beginPath();
    ctx.moveTo(boatX + 26, by);
    ctx.lineTo(boatX - 18, by - 13);
    ctx.lineTo(boatX - 22, by);
    ctx.lineTo(boatX - 18, by + 13);
    ctx.closePath();
    ctx.fill();
    // White triangular sail
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.moveTo(boatX - 2, by - 18);
    ctx.lineTo(boatX + 18, by - 2);
    ctx.lineTo(boatX - 4, by + 4);
    ctx.closePath();
    ctx.fill();

    if (leftMs <= 0) {
      finishBoat();
      return;
    }
    rafId = window.requestAnimationFrame(draw);
  };

  rafId = window.requestAnimationFrame(draw);

  return () => {
    ended = true;
    if (finishTimer !== null) window.clearTimeout(finishTimer);
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKey);
  };
}


