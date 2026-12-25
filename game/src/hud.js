// hud.js — compass, minimap, full map, bars, dialogue and toasts.
// The maps are drawn from the same world-data tables as the 3D world:
// roads, river, lake, landmarks and the golden quest route all match.

import { LANDMARKS, ROADS, WORLD } from './world-data.js';
import { riverCenterZ } from './terrain.js';

const $ = (id) => document.getElementById(id);
export const el = {
  questTitle: $('questTitle'), questText: $('questText'), questDist: $('questDist'),
  compassStrip: $('compassStrip'), clock: $('clock'),
  hp: $('hpFill'), st: $('stFill'), xp: $('xpFill'), lvl: $('lvlLabel'), wallet: $('wallet'),
  prompt: $('prompt'), toast: $('toast'),
  dialogue: $('dialogue'), dlgName: $('dlgName'), dlgText: $('dlgText'),
  mapOverlay: $('mapOverlay'), bag: $('bag'), bagItems: $('bagItems'),
  minimap: $('minimap'), bigmap: $('bigmap'), veil: $('startVeil'),
};

let toastTimer = 0;
export function toast(html, ms = 3400) {
  el.toast.innerHTML = html;
  el.toast.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.toast.style.display = 'none'; }, ms);
}

export function showPrompt(html) {
  if (!html) { el.prompt.style.display = 'none'; return; }
  el.prompt.innerHTML = html;
  el.prompt.style.display = 'block';
}

export function showDialogue(name, text) {
  el.dlgName.textContent = name;
  el.dlgText.textContent = text;
  el.dialogue.style.display = 'block';
}
export function hideDialogue() { el.dialogue.style.display = 'none'; }

export function updateBars(state) {
  el.hp.style.width = `${Math.max(0, state.hp / state.hpMax * 100)}%`;
  el.st.style.width = `${Math.max(0, state.stamina)}%`;
  el.xp.style.width = `${state.xp % 100}%`;
  el.lvl.textContent = `★ LV ${state.level}`;
  el.wallet.innerHTML = `🪙 ${state.coins} &nbsp; 🔥 ${state.shards} ember shards &nbsp; 🧪 ${state.potions} &nbsp; 🌿 ${state.herbs}`;
}

export function updateQuest(quest, distText) {
  el.questTitle.textContent = quest.title;
  el.questText.textContent = quest.text;
  el.questDist.textContent = distText || '';
}

const COMPASS_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export function buildCompass() {
  el.compassStrip.innerHTML = COMPASS_POINTS.concat(COMPASS_POINTS, COMPASS_POINTS)
    .map(p => `<span>${p}</span>`).join('');
}
export function updateCompass(heading) {
  // heading: radians, 0 = north (-z), clockwise positive. Each point is
  // a 95px cell; the middle copy of the strip is the one on show.
  const deg = ((heading * 180 / Math.PI) % 360 + 360) % 360;
  el.compassStrip.style.transform = `translateX(${190 - 47.5 - 8 * 95 - deg / 45 * 95}px)`;
}

// ---- Map painting -------------------------------------------------------
function paintMap(ctx, size, view) {
  // view: {cx, cz, scale} world centre and px per world unit.
  const px = (x) => size / 2 + (x - view.cx) * view.scale;
  const pz = (z) => size / 2 + (z - view.cz) * view.scale;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.1, size / 2, size / 2, size * 0.72);
  grad.addColorStop(0, '#7fae56'); grad.addColorStop(0.75, '#5d8a48'); grad.addColorStop(1, '#4a6b52');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  // Mountain rim shading.
  ctx.strokeStyle = 'rgba(120,124,140,0.85)';
  ctx.lineWidth = size * 0.055;
  ctx.strokeRect(px(-238), pz(-238), 476 * view.scale, 476 * view.scale);
  // Mirror Lake and the river.
  ctx.fillStyle = '#3d9bc4';
  ctx.beginPath(); ctx.ellipse(px(138), pz(44), 50 * view.scale, 42 * view.scale, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3d9bc4';
  ctx.lineWidth = Math.max(2, 13 * view.scale);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = -260; x <= 260; x += 10) {
    const X = px(x), Y = pz(riverCenterZ(x));
    if (x === -260) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
  }
  ctx.stroke();
  // Forest speckle.
  ctx.fillStyle = 'rgba(38,92,52,0.55)';
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 260; i++) {
    const x = rand() * 500 - 250, z = rand() * 500 - 250;
    ctx.beginPath(); ctx.arc(px(x), pz(z), Math.max(1.4, 3.4 * view.scale), 0, Math.PI * 2); ctx.fill();
  }
  // Roads, then the golden quest route on top of the Lantern Road.
  for (const road of ROADS) {
    ctx.strokeStyle = '#d9bc82';
    ctx.lineWidth = Math.max(1.6, road.width * view.scale * 0.8);
    ctx.beginPath();
    road.points.forEach(([x, z], i) => { if (i === 0) ctx.moveTo(px(x), pz(z)); else ctx.lineTo(px(x), pz(z)); });
    ctx.stroke();
  }
  ctx.strokeStyle = '#ffc44d';
  ctx.lineWidth = Math.max(1.4, 2.2 * view.scale);
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ROADS[0].points.forEach(([x, z], i) => { if (i === 0) ctx.moveTo(px(x), pz(z)); else ctx.lineTo(px(x), pz(z)); });
  ctx.stroke();
  ctx.setLineDash([]);
  return { px, pz };
}

export function drawMinimap(state) {
  const ctx = el.minimap.getContext('2d');
  const size = el.minimap.width;
  ctx.save();
  ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); ctx.clip();
  const { px, pz } = paintMap(ctx, size, { cx: state.x, cz: state.z, scale: size / 240 });
  for (const l of LANDMARKS) {
    ctx.font = '15px serif'; ctx.textAlign = 'center';
    ctx.fillText(l.icon, px(l.x), pz(l.z) + 5);
  }
  if (state.target) {
    ctx.fillStyle = '#ffc44d';
    ctx.font = 'bold 19px serif'; ctx.textAlign = 'center';
    ctx.fillText('◆', px(state.target.x), pz(state.target.z) + 6);
  }
  // Player arrow, rotated to heading (north up).
  ctx.translate(size / 2, size / 2);
  ctx.rotate(state.heading);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#b5502e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 3.5); ctx.lineTo(-7, 8); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function drawBigMap(state) {
  const ctx = el.bigmap.getContext('2d');
  const size = el.bigmap.width;
  const { px, pz } = paintMap(ctx, size, { cx: 0, cz: 0, scale: size / (WORLD.size * 0.96) });
  for (const l of LANDMARKS) {
    ctx.font = '24px serif'; ctx.textAlign = 'center';
    ctx.fillText(l.icon, px(l.x), pz(l.z) + 7);
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillStyle = '#fff7e6';
    ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 4;
    ctx.fillText(l.label, px(l.x), pz(l.z) + 27);
    ctx.shadowBlur = 0;
  }
  if (state.target) {
    ctx.strokeStyle = '#ffc44d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(px(state.target.x), pz(state.target.z), 17, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffc44d'; ctx.font = 'bold 22px serif'; ctx.textAlign = 'center';
    ctx.fillText('◆', px(state.target.x), pz(state.target.z) + 8);
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(state.target.name, px(state.target.x), pz(state.target.z) - 24);
  }
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#b5502e'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(px(state.x), pz(state.z), 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff7e6'; ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 4;
  ctx.fillText('YOU', px(state.x), pz(state.z) - 14);
  ctx.shadowBlur = 0;
  // Compass rose.
  ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('N ↑', size - 42, 34);
}

export function updateBag(state) {
  el.bagItems.innerHTML =
    `🔥 Ember shards × ${state.shards}<br>` +
    `🌿 Moonherb × ${state.herbs}<br>` +
    `🧪 Ember tonic × ${state.potions}<br>` +
    `🪙 Coins × ${state.coins}<br>` +
    `🗡 Lantern sword<br>🏮 Road lantern`;
}
