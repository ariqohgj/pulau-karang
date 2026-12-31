import * as THREE from 'three';
import type { DecorationId } from './types';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CircleCollider {
  x: number;
  z: number;
  r: number;
}

function boxFromCenter(cx: number, cz: number, w: number, d: number): BoxCollider {
  return {
    minX: cx - w / 2,
    maxX: cx + w / 2,
    minZ: cz - d / 2,
    maxZ: cz + d / 2,
  };
}

export const PLAYER_RADIUS = 0.4;

export const ISLAND_BOX_COLLIDERS: BoxCollider[] = [
  // Cottage core walls + porch rear (stops cleanly at porch front edge ~z=-5.6)
  boxFromCenter(0, -8.1, 5.65, 4.2),
  // Barn ("Kandang Ternak" rotated ~90° at -12.4, -0.4)
  boxFromCenter(-12.4, -0.4, 2.75, 3.95),
  // Pasture wooden fences
  boxFromCenter(-11.5, 4.5, 5.6, 0.28),
  boxFromCenter(-14.2, 2.75, 0.28, 3.7),
  // Animal Feed Trough
  boxFromCenter(-9.5, 0.6, 1.38, 0.8),
  // Shipping Bin ("Kotak Kirim")
  boxFromCenter(6.2, -4.4, 1.5, 1.18),
  // East Bridge signpost
  boxFromCenter(12.2, -0.75, 0.55, 0.55),
];

export const ISLAND_CIRCLE_COLLIDERS: CircleCollider[] = [
  // Stone Wishing Well
  { x: -6.2, z: -4.4, r: 1.08 },
  // North-West Scenic Rock
  { x: -9.6, z: -7.0, r: 1.05 },
  // Swaying Palm Tree trunks
  { x: -14.6, z: -5.8, r: 0.36 },
  { x: -13.0, z: 8.2, r: 0.36 },
  { x: 13.4, z: -6.2, r: 0.36 },
  { x: 13.8, z: 6.8, r: 0.36 },
  { x: -6.2, z: -10.8, r: 0.36 },
  { x: 7.2, z: -9.8, r: 0.36 },
  { x: 13.6, z: -2.6, r: 0.36 },
];

export function getHouseUpgradeColliders(houseLevel: number): BoxCollider[] {
  const out: BoxCollider[] = [];
  if (houseLevel >= 2) {
    // East side wing on cottage
    out.push(boxFromCenter(3.4, -8.1, 1.85, 3.25));
  }
  if (houseLevel >= 3) {
    // West grand tower on cottage
    out.push(boxFromCenter(-3.2, -8.4, 2.15, 2.15));
  }
  return out;
}

export function getDecorationColliders(owned: DecorationId[]): { boxes: BoxCollider[]; circles: CircleCollider[] } {
  const boxes: BoxCollider[] = [];
  const circles: CircleCollider[] = [];
  for (const id of owned) {
    if (id === 'lotus_pond') circles.push({ x: -8.2, z: -5.0, r: 1.15 });
    else if (id === 'turtle_statue') circles.push({ x: -3.2, z: 9.2, r: 0.65 });
    else if (id === 'bench') boxes.push(boxFromCenter(3.4, -4.4, 1.65, 0.72));
    else if (id === 'palm_hammock') boxes.push(boxFromCenter(7.8, 8.6, 2.15, 0.96));
    else if (id === 'tiki_lantern') {
      circles.push({ x: -2.95, z: 7.9, r: 0.24 });
      circles.push({ x: 2.95, z: 7.9, r: 0.24 });
    }
    // flower_arch stays open in the center so players can walk right beneath it!
  }
  return { boxes, circles };
}

export const TOWN_BOX_COLLIDERS: BoxCollider[] = [
  // Toko Bibit Sari (centered at -6.8, -5.2)
  boxFromCenter(-6.8, -5.2, 5.3, 3.9),
  // Bengkel & Peternakan Budi (centered at 7.2, -5.2) + anvil + hay bale
  boxFromCenter(7.2, -5.2, 5.1, 3.7),
  boxFromCenter(5.3, -2.9, 0.92, 0.58),
  boxFromCenter(9.1, -2.95, 1.18, 0.78),
  // Mine Cliff Arch (back cliff solid + flanking rock pillars; doorway approachable)
  boxFromCenter(0, -9.35, 6.8, 3.3),
  boxFromCenter(-1.12, -7.38, 0.45, 0.48),
  boxFromCenter(1.12, -7.38, 0.45, 0.48),
  // Kafe Kelapa (hut + outdoor serving counter)
  boxFromCenter(7.2, 5.4, 4.5, 3.3),
  boxFromCenter(4.6, 4.25, 2.7, 1.0),
  // Balai Selam Maya (shifted cleanly west to -10.0, 6.0 so dive pier at x=-7.0 is wide open!)
  boxFromCenter(-10.0, 6.0, 4.3, 3.2),
  // Wooden plaza benches
  boxFromCenter(-2.6, 4.1, 1.56, 0.62),
  boxFromCenter(2.6, 4.1, 1.56, 0.62),
];

export const TOWN_CIRCLE_COLLIDERS: CircleCollider[] = [
  // Central Fountain ("Alun-alun Karang")
  { x: 0, z: 0.5, r: 1.85 },
  // Kafe Kelapa outdoor umbrella table
  { x: 3.6, z: 6.05, r: 0.6 },
  // Streetlamp posts
  { x: -4.2, z: -1.2, r: 0.2 },
  { x: 4.2, z: -1.2, r: 0.2 },
  { x: -4.2, z: 3.2, r: 0.2 },
  { x: 4.2, z: 3.2, r: 0.2 },
  { x: -10.8, z: 2.4, r: 0.2 },
  // Shop props (Budi barrel & Sari produce crates)
  { x: 4.3, z: -3.9, r: 0.36 },
  { x: -8.8, z: -3.05, r: 0.42 },
  { x: -4.8, z: -3.05, r: 0.42 },
  // Palm tree trunks
  { x: -12.2, z: -6.2, r: 0.36 },
  { x: 12.4, z: -5.8, r: 0.36 },
  { x: 12.2, z: 6.2, r: 0.36 },
  { x: -12.0, z: 6.8, r: 0.36 },
  { x: 10.8, z: -0.2, r: 0.36 },
  { x: -2.2, z: 7.1, r: 0.36 },
];

export function resolveCircleCollider(pos: THREE.Vector3, playerR: number, c: CircleCollider): void {
  const dx = pos.x - c.x;
  const dz = pos.z - c.z;
  const minDist = playerR + c.r;
  const distSq = dx * dx + dz * dz;
  if (distSq >= minDist * minDist) return;
  if (distSq < 1e-6) {
    pos.z = c.z + minDist;
    return;
  }
  const dist = Math.sqrt(distSq);
  const scale = minDist / dist;
  pos.x = c.x + dx * scale;
  pos.z = c.z + dz * scale;
}

export function resolveBoxCollider(pos: THREE.Vector3, playerR: number, b: BoxCollider): void {
  const closestX = THREE.MathUtils.clamp(pos.x, b.minX, b.maxX);
  const closestZ = THREE.MathUtils.clamp(pos.z, b.minZ, b.maxZ);
  const dx = pos.x - closestX;
  const dz = pos.z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= playerR * playerR) return;

  if (distSq > 1e-6) {
    // Player center is outside the box — push smoothly out along normal (smooth wall sliding!)
    const dist = Math.sqrt(distSq);
    const push = playerR - dist;
    pos.x += (dx / dist) * push;
    pos.z += (dz / dist) * push;
    return;
  }

  // Player center is strictly inside the box — eject toward nearest face
  const left = Math.abs(pos.x - b.minX);
  const right = Math.abs(b.maxX - pos.x);
  const top = Math.abs(pos.z - b.minZ);
  const bottom = Math.abs(b.maxZ - pos.z);
  const m = Math.min(left, right, top, bottom);
  if (m === left) pos.x = b.minX - playerR;
  else if (m === right) pos.x = b.maxX + playerR;
  else if (m === top) pos.z = b.minZ - playerR;
  else pos.z = b.maxZ + playerR;
}

export function resolveAllColliders(
  pos: THREE.Vector3,
  playerR: number,
  boxes: readonly BoxCollider[],
  circles: readonly CircleCollider[],
  iterations = 2
): void {
  for (let i = 0; i < iterations; i++) {
    for (const b of boxes) resolveBoxCollider(pos, playerR, b);
    for (const c of circles) resolveCircleCollider(pos, playerR, c);
  }
}
