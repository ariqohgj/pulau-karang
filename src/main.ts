import './style.css';
import { GameEngine } from './game/engine';
import { HudController } from './ui/hud';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;

let hud: HudController;

const engine = new GameEngine(canvas, {
  onHudUpdate: (snapshot) => hud?.update(snapshot),
  onPopup: (text, x, y, color) => hud?.spawnPopup(text, x, y, color),
  onToast: (message, kind) => hud?.showToast(message, kind),
  onOpenShop: (tab) => hud?.openShop(tab),
  onOpenNpcDialog: (npcId, text, activityLabel) => hud?.openNpcDialog(npcId, text, activityLabel),
  onNpcBubbles: (bubbles) => hud?.renderNpcBubbles(bubbles),
  onOpenCafe: () => hud?.openCafe(),
  onOpenFestival: (overrideKind, isPractice) => hud?.openFestival(overrideKind, isPractice),
  onOpenHeartEvent: (ev) => hud?.openHeartEvent(ev),
  onOpenHomeStation: (station) => hud?.openHomeStation(station),
  onOpenWedding: (npcId, vows) => hud?.openWedding(npcId, vows),
  onDaySummary: (summary) => hud?.openDaySummary(summary),
});

hud = new HudController(engine);
