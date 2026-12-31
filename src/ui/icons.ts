import type { ItemId, ToolId } from '../game/types';

const wrap = (body: string, viewBox = '0 0 24 24') =>
  `<svg viewBox="${viewBox}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const TOOL_ICONS: Record<ToolId, string> = {
  hoe: wrap(`<path d="M5 19L15 9"/><path d="M13 5l6 6-2 2-3-3-2 2-2-2 3-3z" fill="#c9d6df" stroke="#5b6a77"/><path d="M4 20l2-2" stroke="#8a562f" stroke-width="2.6"/>`),
  water: wrap(`<path d="M4 13h10v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6z" fill="#5bd1e8" stroke="#1e798c"/><path d="M14 14l5-3v4l-5 2" stroke="#1e798c" fill="#89e5f5"/><path d="M6 13V9a3 3 0 0 1 6 0v4" stroke="#1e798c"/><path d="M20 11v2" stroke="#38b6d9"/>`),
  seed: wrap(`<path d="M6 8c0-2 2-4 6-4s6 2 6 4v10a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V8z" fill="#f7e4b5" stroke="#9e7438"/><path d="M9 13c0-2 2-3 3-3s3 1 3 3c0 2-3 3-3 3s-3-1-3-3z" fill="#5bc462" stroke="#2f853b"/>`),
  hammer: wrap(`<path d="M5 19l9-9" stroke="#8a562f" stroke-width="2.6"/><rect x="11" y="4" width="8" height="5" rx="1.5" transform="rotate(45 15 6.5)" fill="#bfc9d1" stroke="#55626d"/>`),
  axe: wrap(`<path d="M5 19l10-10" stroke="#8a562f" stroke-width="2.6"/><path d="M13 5c3 0 6 3 6 6l-4 1-3-3 1-4z" fill="#d0dae0" stroke="#55626d"/>`),
  hand: wrap(`<path d="M12 3c2 2 4 4 4 7a4 4 0 0 1-8 0c0-3 2-5 4-7z" fill="#ffe175" stroke="#b58319"/><path d="M7 14c1 3 3 5 5 5s4-2 5-5" stroke="#52a853" fill="#7be073"/>`),
  rod: wrap(`<path d="M4 20c3-8 8-14 14-16" stroke="#9a6434" stroke-width="2.4"/><path d="M18 4v11" stroke="#5aa5bf" stroke-width="1.4"/><circle cx="18" cy="17" r="2.2" fill="#ff665e" stroke="#b33934"/>`),
};

export const UI_ICONS = {
  sun: wrap(`<circle cx="12" cy="12" r="4.5" fill="#ffd154" stroke="#d98c1c"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke="#e09a24"/>`),
  rain: wrap(`<path d="M6 14h11a4 4 0 0 0 .5-7.9A5.5 5.5 0 0 0 7 7.5a3.5 3.5 0 0 0-1 6.5z" fill="#cbe3f0" stroke="#587b91"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3" stroke="#3aa5cf"/>`),
  coin: wrap(`<circle cx="12" cy="12" r="8" fill="#ffd44f" stroke="#b87d14"/><path d="M12 8v8M9.8 10.2c0-1 1-1.7 2.2-1.7s2.2.7 2.2 1.7-1 1.5-2.2 1.8-2.2.8-2.2 1.8 1 1.7 2.2 1.7 2.2-.7 2.2-1.7" stroke="#9e640b"/>`),
  energy: wrap(`<path d="M13 2L5 14h6l-1 8 9-12h-6l0-8z" fill="#6be07f" stroke="#28823c"/>`),
  bag: wrap(`<path d="M6 8h12l1 12H5L6 8z" fill="#e5b07a" stroke="#7d5127"/><path d="M9 8V6a3 3 0 0 1 6 0v2" stroke="#7d5127"/>`),
  shop: wrap(`<path d="M4 10h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9z" fill="#fff1d8" stroke="#946234"/><path d="M3 10l2-5h14l2 5" fill="#ff7363" stroke="#b54437"/><path d="M9 20v-5h6v5" fill="#82cfe0" stroke="#3b8294"/>`),
  soundOn: wrap(`<path d="M11 5L6 9H3v6h3l5 4V5z" fill="#5ec4d9" stroke="#256f80"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" stroke="#256f80"/>`),
  soundOff: wrap(`<path d="M11 5L6 9H3v6h3l5 4V5z" fill="#cbd5dc" stroke="#5f6f7b"/><path d="M16 9l5 6M21 9l-5 6" stroke="#a64b46"/>`),
  camera: wrap(`<path d="M4 8h3l2-2h6l2 2h3v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8z" fill="#eef4f7" stroke="#4d6878"/><circle cx="12" cy="13" r="3.2" fill="#63c5db" stroke="#2c6f80"/>`),
  sleep: wrap(`<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" fill="#ffd970" stroke="#b8841c"/>`),
  action: wrap(`<circle cx="12" cy="12" r="8" fill="#ffe17d" stroke="#b87e18"/><path d="M12 7v10M7 12h10" stroke="#8a5a08" stroke-width="2.4"/>`),
  home: wrap(`<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-9z" fill="#fff0d4" stroke="#9e5a3d"/><path d="M2 11l10-8 10 8" stroke="#d95f49" stroke-width="2.4"/>`),
  mine: wrap(`<path d="M4 19l4-10 4-4 4 4 4 10H4z" fill="#7c8a99" stroke="#3c4652"/><path d="M9 19v-5a3 3 0 0 1 6 0v5" fill="#2b333d" stroke="#3c4652"/>`),
  reef: wrap(`<path d="M3 16c2.5-2 4.5-2 7 0s4.5 2 7 0 3.5-2 4-1" stroke="#38c3de"/><path d="M8 14V9M12 14V6M16 14v-4" stroke="#ff758f" stroke-width="2.6"/>`),
  heart: wrap(`<path d="M12 20s-7-4.4-7-9.5A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7 3.1C19 15.6 12 20 12 20z" fill="#ff6b81" stroke="#b53349"/>`),
  festival: wrap(`<path d="M4 6h16l-8 13L4 6z" fill="#ffd44f" stroke="#b87d14"/><path d="M12 3v3M8 10l4 2 4-2" stroke="#e04d3c"/>`),
  chicken: wrap(`<ellipse cx="12" cy="14" rx="5.5" ry="5" fill="#fff8ec" stroke="#8c7a62"/><circle cx="15" cy="9" r="3" fill="#fff8ec" stroke="#8c7a62"/><path d="M18 9l3 1-3 1" fill="#ffb703" stroke="#b37f00"/><path d="M14 5l1-2 1 2" stroke="#ef476f" stroke-width="2.2"/>`),
  cow: wrap(`<rect x="5" y="10" width="14" height="8" rx="3" fill="#fff5e4" stroke="#6f4e37"/><path d="M8 10v8M13 10l3 4" stroke="#6f4e37" stroke-width="2.4"/><rect x="14" y="6" width="6" height="5" rx="2" fill="#f4a5a5" stroke="#8c5454"/>`),
  decor: wrap(`<path d="M12 3l2.2 4.8L19 10l-4.8 2.2L12 17l-2.2-4.8L5 10l4.8-2.2L12 3z" fill="#ffe175" stroke="#b8841c"/>`),
  town: wrap(`<path d="M3 20h18M5 20V10l4-3 4 3v10M13 20v-7l3-2 3 2v7" fill="#ffe7bd" stroke="#8a5a32"/><rect x="7" y="13" width="3" height="3" fill="#63c5db" stroke="#2c6f80"/>`),
  cafe: wrap(`<path d="M5 9h10v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V9z" fill="#ffd9a8" stroke="#9e5c24"/><path d="M15 10h2a2 2 0 0 1 0 4h-2" stroke="#9e5c24"/><path d="M8 5c0 1 1 1 1 2M12 5c0 1 1 1 1 2" stroke="#c97a3a"/>`),
};

export const ITEM_ICONS: Record<ItemId, string> = {
  turnip: wrap(`<circle cx="12" cy="14" r="5.5" fill="#f7ece4" stroke="#b5768a"/><path d="M9 9l3-4 3 4" fill="#5bc462" stroke="#2f853b"/>`),
  lettuce: wrap(`<circle cx="12" cy="13" r="6" fill="#7be073" stroke="#378f46"/><path d="M9 12c1-2 5-2 6 0M9 15c1.5 1.5 4.5 1.5 6 0" stroke="#378f46"/>`),
  strawberry: wrap(`<path d="M12 20c-4-2-6.5-5.5-6.5-9a4 4 0 0 1 6.5-2.6A4 4 0 0 1 18.5 11c0 3.5-2.5 7-6.5 9z" fill="#f25063" stroke="#a62a3a"/><path d="M9 7l3-3 3 3" stroke="#3b9445" fill="#58bd60"/>`),
  pineapple: wrap(`<ellipse cx="12" cy="15" rx="5" ry="6" fill="#f7c439" stroke="#b37f10"/><path d="M9 9l3-5 3 5M7 10l5-2 5 2" stroke="#2f8c44" fill="#55b85e"/><path d="M9 13l6 4M15 13l-6 4" stroke="#c98e14" stroke-width="1.4"/>`),
  wood: wrap(`<rect x="4" y="10" width="16" height="5" rx="2" fill="#ba804e" stroke="#704726"/><path d="M9 10l2-4 2 4" fill="#9c673b" stroke="#704726"/>`),
  stone: wrap(`<path d="M6 17l-1-5 4-5h6l4 5-2 5H6z" fill="#b4bec7" stroke="#5b6975"/>`),
  shell: wrap(`<path d="M12 19l-7-7a7 7 0 0 1 14 0l-7 7z" fill="#ffb8ce" stroke="#b55d7b"/><path d="M12 19v-11M12 19l-4-9M12 19l4-9" stroke="#cf7391" stroke-width="1.4"/>`),
  coconut: wrap(`<circle cx="12" cy="13" r="6.5" fill="#99c74c" stroke="#517021"/><path d="M10 6h4" stroke="#4c6b1f" stroke-width="2.6"/>`),
  fish_reef: wrap(`<path d="M4 12s4-5 10-5c3 0 5 2 6 5-1 3-3 5-6 5-6 0-10-5-10-5z" fill="#52d6d0" stroke="#1e7d79"/><path d="M4 12l-2-3v6l2-3z" fill="#41bdb8" stroke="#1e7d79"/><circle cx="16" cy="11" r="1" fill="#1b3a3a"/>`),
  fish_gold: wrap(`<path d="M4 12s4-5 10-5c3 0 5 2 6 5-1 3-3 5-6 5-6 0-10-5-10-5z" fill="#ffac4d" stroke="#ad5f0d"/><path d="M4 12l-2-3v6l2-3z" fill="#ff8f33" stroke="#ad5f0d"/><circle cx="16" cy="11" r="1" fill="#3a2008"/>`),
  shrimp: wrap(`<path d="M7 16c-1-5 3-10 9-9 2 0 3 2 2 4-1 2-4 2-6 1" stroke="#cf5346" fill="#ff8c7a" stroke-width="2.2"/><path d="M18 7l3-1M18 9l3 1" stroke="#b34237" stroke-width="1.4"/>`),
  egg: wrap(`<path d="M12 4c-3.5 0-6 5.2-6 9.5a6 6 0 0 0 12 0C18 9.2 15.5 4 12 4z" fill="#fff3dc" stroke="#b59467"/>`),
  milk: wrap(`<path d="M9 5h6l1 4v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9l1-4z" fill="#edf7ff" stroke="#5b89a6"/><path d="M8 12h8" stroke="#58b0de" stroke-width="2.4"/>`),
  iron_ore: wrap(`<path d="M5 17l2-7 5-4 5 4 2 7-7 2-7-2z" fill="#9fb0c2" stroke="#475569"/>`),
  gold_ore: wrap(`<path d="M5 17l2-7 5-4 5 4 2 7-7 2-7-2z" fill="#ffd44f" stroke="#a67208"/>`),
  crystal: wrap(`<path d="M12 3l6 7-6 11L6 10l6-7z" fill="#6bf0e6" stroke="#18878a"/><path d="M12 3v18M6 10h12" stroke="#c7fff9" stroke-width="1.4"/>`),
  kelp: wrap(`<path d="M8 20c2-5-2-8 1-14M13 20c2-4-1-9 2-15M17 20c1-4-1-6 1-11" stroke="#2fb573" stroke-width="2.6"/>`),
  pearl: wrap(`<circle cx="12" cy="12" r="6.5" fill="#fff8fa" stroke="#9ec0cf"/><path d="M9 9.5a3 3 0 0 1 3-1.5" stroke="#7fe4ff" stroke-width="2"/>`),
  starfish: wrap(`<path d="M12 3l2.6 5.6 6.2.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.2-.8L12 3z" fill="#ff8298" stroke="#b53b54"/>`),
};
