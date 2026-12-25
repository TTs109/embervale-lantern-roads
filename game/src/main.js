// main.js — Embervale game loop: third-person exploration on foot and
// by cart, the beacon quest chain, NPC dialogue, wolf combat, day/night,
// and the screenshot presets (?shot=cover|village|map|night) used to
// capture the entry's own screenshots from the running game.

import { BEACONS, HERB_SPOTS, LANDMARKS, NPCS, QUESTS, SHARD_SPOTS, WOLF_PACKS, WORLD } from './world-data.js';
import { buildRoads, buildSky, buildTerrain, buildWater, heightAt, setTimeOfDay, WATER_Y } from './terrain.js';
import { beaconTower, buildBuildings, setGlow } from './buildings.js';
import { animateBirds, animatePerson, animateStag, animateWolf, makeBirds, makeCart, makePerson, makeWolf } from './actors.js';
import { buildCompass, drawBigMap, drawMinimap, el, hideDialogue, showDialogue, showPrompt, toast, updateBag, updateBars, updateCompass, updateQuest } from './hud.js';
import { setAudioNight, sfx, startAudio } from './audio.js';

const THREE = window.THREE;
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('scene'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 1600);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

buildTerrain(scene);
const water = buildWater(scene);
const routeLine = buildRoads(scene);
const sky = buildSky(scene);
const built = buildBuildings(scene);
const birds = makeBirds(scene);

// Floating name labels so landmarks and people read at a glance.
function textSprite(text, scale = 1, colour = '#fff3d6') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 112;
  const ctx = c.getContext('2d');
  ctx.font = 'bold 52px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 10;
  ctx.fillStyle = colour;
  ctx.fillText(text, 256, 56);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.scale.set(30 * scale, 6.6 * scale, 1);
  return sprite;
}
const LABEL_SCALE = { village: 0.72, arch: 0.78, bridge: 0.9, lake: 0.9, grove: 0.9, falls: 0.9, windmill: 1.25, castle: 1.45, lighthouse: 1.45 };
for (const l of LANDMARKS) {
  const label = textSprite(`${l.icon} ${l.name}`, LABEL_SCALE[l.id] || 1);
  const lift = l.id === 'lighthouse' ? 46 : l.id === 'castle' ? 42 : l.id === 'windmill' ? 34 : 24;
  label.position.set(l.x, heightAt(l.x, l.z) + lift, l.z);
  scene.add(label);
}

// ---- Actors -------------------------------------------------------------
const hero = makePerson({ cloak: 0x2e6b8c, hat: 0x8a6a35, hero: true });
hero.group.scale.setScalar(1.18);
scene.add(hero.group);

const npcs = NPCS.map(def => {
  const person = makePerson({ cloak: def.cloak, hat: def.hat });
  person.group.position.set(def.x, heightAt(def.x, def.z), def.z);
  const label = textSprite(def.name, 0.3, '#ffe9b8');
  label.position.y = 7.1;
  person.group.add(label);
  const bang = textSprite('!', 0.5, '#ffc44d');
  bang.position.y = 8.6;
  bang.visible = def.id === 'maren';
  person.group.add(bang);
  scene.add(person.group);
  return { def, person, bang, x: def.x, z: def.z, tx: def.x, tz: def.z, wait: Math.random() * 4, heading: Math.random() * 6.3, speed: 0 };
});

const cart = makeCart();
cart.group.position.set(7.5, heightAt(7.5, 112), 112);
cart.heading = Math.PI; // facing north, ready to roll
cart.group.rotation.y = cart.heading;
scene.add(cart.group);

const wolves = [];
for (const pack of WOLF_PACKS) {
  for (let i = 0; i < pack.n; i++) {
    const w = makeWolf();
    w.homeX = pack.x + (Math.random() - 0.5) * 16;
    w.homeZ = pack.z + (Math.random() - 0.5) * 16;
    w.x = w.homeX; w.z = w.homeZ;
    w.heading = Math.random() * 6.3;
    w.group.position.set(w.x, heightAt(w.x, w.z), w.z);
    scene.add(w.group);
    wolves.push(w);
  }
}

const beacons = BEACONS.map(def => {
  const b = beaconTower(def.x, def.z);
  b.def = def; b.lit = false;
  scene.add(b.group);
  return b;
});

// Ember shards and moonherbs: glowing pickups along the route.
function pickup(x, z, colour, kind) {
  const g = new THREE.Group();
  const y = heightAt(x, z);
  const gem = new THREE.Mesh(
    kind === 'shard' ? new THREE.OctahedronGeometry(0.85) : new THREE.ConeGeometry(0.7, 1.7, 7),
    new THREE.MeshBasicMaterial({ color: colour }),
  );
  gem.position.y = 2.0;
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.55, 12, 10),
    new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.position.y = 2.0;
  const light = new THREE.PointLight(colour, 9, 15, 1.8);
  light.position.y = 2.2;
  g.add(gem, halo, light);
  g.position.set(x, y, z);
  scene.add(g);
  return { group: g, gem, halo, x, z, kind, taken: false, phase: Math.random() * 6 };
}
const pickups = [
  ...SHARD_SPOTS.map(([x, z]) => pickup(x, z, 0xff8c3a, 'shard')),
  ...HERB_SPOTS.map(([x, z]) => pickup(x, z, 0x7fe8a8, 'herb')),
];

// Drifting ember motes over the whole valley.
const moteCount = 420;
const moteGeo = new THREE.BufferGeometry();
const motePos = new Float32Array(moteCount * 3);
for (let i = 0; i < moteCount; i++) {
  const x = Math.random() * 480 - 240, z = Math.random() * 480 - 240;
  motePos.set([x, heightAt(x, z) + 1 + Math.random() * 9, z], i * 3);
}
moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
  color: 0xffc86e, size: 0.32, transparent: true, opacity: 0.7,
  blending: THREE.AdditiveBlending, depthWrite: false,
}));
scene.add(motes);

// Quest marker: a pillar of light and a bobbing diamond at the target.
const marker = new THREE.Group();
const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.5, 34, 14, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xffc44d, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
pillar.position.y = 17;
const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(1.5),
  new THREE.MeshBasicMaterial({ color: 0xffd76e }));
diamond.position.y = 9;
marker.add(pillar, diamond);
scene.add(marker);

// ---- Game state ---------------------------------------------------------
const state = {
  x: 0, z: 168, y: 0, vy: 0, heading: Math.PI, speed: 0,
  hp: 100, hpMax: 100, stamina: 100, xp: 12, level: 1,
  coins: 24, shards: 0, herbs: 0, potions: 2,
  quest: 0, beaconsLit: 0, driving: false, started: false,
  dayT: 0.1, dayTarget: 0.1, swing: 0, hurtCd: 0, target: QUESTS[0].target,
};
state.y = heightAt(state.x, state.z);

let camYaw = Math.PI, camPitch = 0.34, camDist = 21;
const keys = {};
let dialogue = null; // {npc, lines, index, onDone}

const DIALOGUES = {
  maren: [
    'Ah, a lantern-bearer on the road at last. Look north, child — the three beacons have gone dark, and the wolves know it.',
    'Gather five ember shards along the Lantern Road. They fell where the old lanterns stood, and they still remember the flame.',
    'Then climb to each beacon — Windmill Hill, the Stone Arch, the Lighthouse — and wake them. The cart by the green is Tobin\'s; he will not mind. Much.',
  ],
  tobin: ['That cart? Ember-stag pulls her, I just hold the reins and look handsome.', 'Press E by the bench and she is yours. W and S for go and whoa, A and D to steer. Mind the bridge rails!'],
  sella: ['Moonherb glows green along the road — pick it, it mends more than pride.', 'If the wolves nip you, press Q for an ember tonic. Tastes of cinnamon and courage.'],
  bram: ['Windmill turns, beacon sleeps. That is the way of it since the Dimming.', 'Light my beacon and I will bake you a loaf shaped like the valley.'],
  wren: ['I keep the lighthouse, though lately it keeps only darkness.', 'Bring embers up the headland road and we shall give the ships — and the stars — something to steer by.'],
  pip: ['I fish Mirror Lake every day. The fish tell me secrets. Mostly wet ones.', 'Race you to the Stone Arch! …You have a cart? That is cheating. Glorious cheating.'],
};

function gainXp(n) {
  state.xp += n;
  const lvl = 1 + Math.floor(state.xp / 100);
  if (lvl > state.level) {
    state.level = lvl;
    state.hpMax += 12; state.hp = state.hpMax;
    toast(`★ Level ${lvl}! The road makes you stronger.`);
    sfx('quest');
  }
}

function setQuest(i) {
  state.quest = i;
  state.target = QUESTS[i].target;
  updateQuest(QUESTS[i], '');
  for (const n of npcs) n.bang.visible = (i === 0 || i === 3) && n.def.id === 'maren';
  if (state.target) {
    marker.visible = true;
    marker.position.set(state.target.x, heightAt(state.target.x, state.target.z), state.target.z);
  } else marker.visible = false;
}

function advanceQuest(toastHtml) {
  sfx('quest');
  if (toastHtml) toast(toastHtml, 4600);
  setQuest(Math.min(state.quest + 1, QUESTS.length - 1));
  gainXp(45);
}

// ---- Input --------------------------------------------------------------
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyM') {
    const open = el.mapOverlay.style.display !== 'flex';
    el.mapOverlay.style.display = open ? 'flex' : 'none';
    if (open) drawBigMap(mapState());
  }
  if (e.code === 'KeyI') {
    const open = el.bag.style.display !== 'block';
    el.bag.style.display = open ? 'block' : 'none';
    updateBag(state);
  }
  if (e.code === 'KeyN') {
    state.dayTarget = state.dayTarget > 0.5 ? 0.1 : 1;
    toast(state.dayTarget > 0.5 ? '🌙 Night falls over Embervale…' : '☀ Golden hour returns…');
  }
  if (e.code === 'KeyQ' && state.potions > 0 && state.hp < state.hpMax) {
    state.potions--; state.hp = Math.min(state.hpMax, state.hp + 45);
    toast('🧪 Ember tonic: +45 life'); sfx('pickup');
  }
  if (e.code === 'Space') e.preventDefault();
  if (e.code === 'KeyE') interact();
});
addEventListener('keyup', (e) => { keys[e.code] = false; });

let dragging = false, lastMX = 0, lastMY = 0, dragMoved = 0;
const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', (e) => { dragging = true; dragMoved = 0; lastMX = e.clientX; lastMY = e.clientY; });
addEventListener('pointerup', (e) => {
  if (dragging && dragMoved < 6 && state.started && !dialogue && e.target === canvas) swingSword();
  dragging = false;
});
addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastMX, dy = e.clientY - lastMY;
  lastMX = e.clientX; lastMY = e.clientY;
  dragMoved += Math.abs(dx) + Math.abs(dy);
  camYaw -= dx * 0.0052;
  camPitch = Math.max(0.06, Math.min(1.15, camPitch + dy * 0.004));
});
addEventListener('wheel', (e) => {
  camDist = Math.max(11, Math.min(38, camDist + Math.sign(e.deltaY) * 2.4));
}, { passive: true });

el.veil.addEventListener('click', () => {
  state.started = true;
  el.veil.style.display = 'none';
  startAudio();
  toast('✦ Speak with Elder Maren in Lanternfall — follow the golden route', 4800);
});

function swingSword() {
  if (state.swing > 0 || state.driving) return;
  state.swing = 0.34;
  sfx('swing');
  const fx = Math.sin(state.heading), fz = Math.cos(state.heading);
  for (const w of wolves) {
    if (w.hp <= 0) continue;
    const dx = w.x - state.x, dz = w.z - state.z;
    const d = Math.hypot(dx, dz);
    if (d < 5.2 && (dx * fx + dz * fz) / (d || 1) > 0.25) {
      w.hp--;
      w.vx = dx / d * 13; w.vz = dz / d * 13;
      sfx('hit');
      if (w.hp <= 0) {
        w.group.rotation.z = Math.PI / 2;
        w.group.position.y = heightAt(w.x, w.z) + 0.6;
        state.coins += 8; gainXp(26);
        toast('🐺 Wolf driven off! +8 coins'); sfx('coin');
        setTimeout(() => { // the pack returns, warier, after a while
          w.hp = 3; w.x = w.homeX; w.z = w.homeZ; w.group.rotation.z = 0;
        }, 45000);
      }
    }
  }
}

// Nearest thing E can act on, or null. Drives both the prompt and E.
function nearestInteractable() {
  if (state.driving) return { kind: 'exit-cart', label: '<b>E</b> — hop off the cart' };
  let best = null, bestD = 7.5;
  for (const n of npcs) {
    const d = Math.hypot(n.x - state.x, n.z - state.z);
    if (d < bestD) { bestD = d; best = { kind: 'npc', npc: n, label: `<b>E</b> — talk to ${n.def.name}` }; }
  }
  const cartD = Math.hypot(cart.group.position.x - state.x, cart.group.position.z - state.z);
  if (cartD < 9 && cartD < bestD + 2) best = { kind: 'cart', label: '<b>E</b> — ride the ember-stag cart' };
  for (const b of beacons) {
    if (b.lit) continue;
    const d = Math.hypot(b.def.x - state.x, b.def.z - state.z);
    if (d < 9) best = { kind: 'beacon', beacon: b, label: state.shards > 0
      ? `<b>E</b> — light the ${b.def.name} (🔥 ${state.shards})`
      : `${b.def.name} is cold — bring an ember shard 🔥` };
  }
  return best;
}

function interact() {
  if (!state.started) return;
  if (dialogue) {
    dialogue.index++;
    if (dialogue.index >= dialogue.lines.length) {
      const done = dialogue.onDone;
      dialogue = null;
      hideDialogue();
      if (done) done();
    } else {
      showDialogue(dialogue.npc.def.name, dialogue.lines[dialogue.index]);
    }
    return;
  }
  const it = nearestInteractable();
  if (!it) return;
  if (it.kind === 'exit-cart') {
    state.driving = false;
    state.x = cart.group.position.x + Math.cos(cart.heading) * 4.5;
    state.z = cart.group.position.z - Math.sin(cart.heading) * 4.5;
    state.y = heightAt(state.x, state.z);
    toast('You hop down. The stag snorts, pleased with itself.');
  } else if (it.kind === 'cart') {
    state.driving = true;
    camDist = Math.max(camDist, 26);
    toast('🛒 <b>W/S</b> drive · <b>A/D</b> steer · <b>E</b> hop off — the valley is yours', 4200);
    sfx('pickup');
  } else if (it.kind === 'npc') {
    const n = it.npc;
    n.heading = Math.atan2(state.x - n.x, state.z - n.z);
    let onDone = null;
    if (n.def.id === 'maren' && state.quest === 0) {
      onDone = () => advanceQuest('✦ New quest: <b>Embers on the Road</b> — gather 5 ember shards 🔥');
    } else if (n.def.id === 'maren' && state.quest === 3) {
      onDone = () => {
        state.coins += 60; gainXp(80);
        advanceQuest('🏮 <b>Keeper of the Lantern Roads!</b> +60 coins — the valley burns bright because of you.');
        state.dayTarget = 1;
      };
    }
    dialogue = { npc: n, lines: DIALOGUES[n.def.id] || ['Fine road, this.'], index: 0, onDone };
    showDialogue(n.def.name, dialogue.lines[0]);
  } else if (it.kind === 'beacon') {
    const b = it.beacon;
    if (state.shards <= 0) { toast('You need an ember shard to wake this beacon 🔥'); return; }
    state.shards--;
    b.lit = true;
    state.beaconsLit++;
    b.fireMat.opacity = 0.95;
    b.light.intensity = 90;
    sfx('beacon');
    gainXp(55);
    if (b.def.id === 'beacon-light') {
      built.lighthouse.lampMat.opacity = 1;
      built.lighthouse.beamMat.opacity = 0.16;
    }
    if (state.beaconsLit >= 3 && state.quest === 2) {
      advanceQuest('🔥🔥🔥 <b>All three beacons burn!</b> Return to Elder Maren in Lanternfall.');
    } else {
      toast(`🔥 ${b.def.name} lit! (${state.beaconsLit} of 3 beacons)`, 4200);
      const next = beacons.find(x => !x.lit);
      if (next && state.quest === 2) {
        state.target = { x: next.def.x, z: next.def.z, name: next.def.name };
        marker.position.set(next.def.x, heightAt(next.def.x, next.def.z), next.def.z);
      }
    }
  }
}

// Ground height with the bridge deck honoured when crossing the river.
function groundAt(x, z, currentY) {
  let g = heightAt(x, z);
  if (x > 8.6 && x < 19.4 && z > -41 && z < 5 && currentY > built.bridgeDeckY - 2.6) {
    g = Math.max(g, built.bridgeDeckY);
  }
  return g;
}

function mapState() {
  return {
    x: state.x, z: state.z,
    heading: Math.atan2(Math.sin(state.heading), -Math.cos(state.heading)),
    target: state.target,
  };
}

// ---- Per-frame updates --------------------------------------------------
function updatePlayer(dt) {
  if (state.driving) { updateCart(dt); return; }
  const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const strafe = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const sprinting = (keys.ShiftLeft || keys.ShiftRight) && state.stamina > 1 && fwd !== 0;
  const inWater = state.y < WATER_Y + 0.4 && groundAt(state.x, state.z, state.y) < WATER_Y;
  let speed = sprinting ? 15.5 : 8.6;
  if (inWater) speed *= 0.45;
  if (dialogue) { state.speed = 0; }
  else if (fwd !== 0 || strafe !== 0) {
    const moveYaw = camYaw + Math.atan2(strafe, fwd);
    let turn = moveYaw - state.heading;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    state.heading += turn * Math.min(1, dt * 11);
    state.x += Math.sin(moveYaw) * speed * dt;
    state.z += Math.cos(moveYaw) * speed * dt;
    state.speed = speed;
    if (sprinting) state.stamina = Math.max(0, state.stamina - dt * 17);
  } else state.speed = 0;
  if (!sprinting) state.stamina = Math.min(100, state.stamina + dt * 13);

  const bound = WORLD.bound;
  state.x = Math.max(-bound, Math.min(bound, state.x));
  state.z = Math.max(-bound, Math.min(bound, state.z));
  const ground = groundAt(state.x, state.z, state.y);
  if (keys.Space && state.y <= ground + 0.05 && !dialogue) { state.vy = 10.5; sfx('jump'); }
  state.vy -= 27 * dt;
  state.y += state.vy * dt;
  const floor = inWater ? WATER_Y - 0.7 : ground;
  if (state.y < floor) { state.y = floor; state.vy = 0; }

  hero.group.position.set(state.x, state.y, state.z);
  hero.group.rotation.y = state.heading;
  animatePerson(hero, dt, state.speed, perfT);
  if (state.swing > 0) {
    state.swing -= dt;
    const k = 1 - state.swing / 0.34;
    hero.arms.R.rotation.x = -2.4 * Math.sin(k * Math.PI);
    hero.arms.R.rotation.z = -0.9 * Math.sin(k * Math.PI);
  } else hero.arms.R.rotation.z = 0.16;
}

function updateCart(dt) {
  const throttle = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const steer = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
  cart.speed += throttle * 15 * dt;
  cart.speed -= cart.speed * (throttle === 0 ? 0.55 : 0.16) * dt;
  cart.speed = Math.max(-9, Math.min(27, cart.speed));
  if (Math.abs(cart.speed) > 0.4) {
    cart.heading += steer * dt * 0.85 * Math.sign(cart.speed) * Math.min(1, Math.abs(cart.speed) / 9);
  }
  const p = cart.group.position;
  p.x += Math.sin(cart.heading) * cart.speed * dt;
  p.z += Math.cos(cart.heading) * cart.speed * dt;
  p.x = Math.max(-WORLD.bound, Math.min(WORLD.bound, p.x));
  p.z = Math.max(-WORLD.bound, Math.min(WORLD.bound, p.z));
  const gy = groundAt(p.x, p.z, p.y + 2);
  p.y += (gy - p.y) * Math.min(1, dt * 7);
  cart.group.rotation.y = cart.heading;
  const ahead = groundAt(p.x + Math.sin(cart.heading) * 6, p.z + Math.cos(cart.heading) * 6, p.y + 2);
  cart.group.rotation.x = Math.atan2(p.y - ahead, 6) * 0.8;
  for (const w of cart.wheels) w.rotation.x += cart.speed * dt / 1.45;
  animateStag(cart.stag, dt, cart.speed);
  // Seat the hero on the bench, lantern in hand.
  const bx = p.x + Math.sin(cart.heading) * 2.15, bz = p.z + Math.cos(cart.heading) * 2.15;
  state.x = bx; state.z = bz; state.y = p.y + 3.35;
  state.heading = cart.heading;
  state.speed = Math.abs(cart.speed);
  hero.group.position.set(bx, state.y, bz);
  hero.group.rotation.y = cart.heading;
  hero.legs.L.rotation.x = -1.25; hero.legs.R.rotation.x = -1.25;
  hero.arms.L.rotation.x = -0.75; hero.arms.R.rotation.x = -0.75;
  state.stamina = Math.min(100, state.stamina + dt * 16);
}

function updateNpcs(dt) {
  for (const n of npcs) {
    if (dialogue && dialogue.npc === n) { n.speed = 0; }
    else {
      n.wait -= dt;
      const dx = n.tx - n.x, dz = n.tz - n.z;
      const d = Math.hypot(dx, dz);
      if (d < 1.2) {
        n.speed = 0;
        if (n.wait <= 0) {
          n.tx = n.def.x + (Math.random() - 0.5) * 2 * n.def.wander;
          n.tz = n.def.z + (Math.random() - 0.5) * 2 * n.def.wander;
          n.wait = 2 + Math.random() * 5;
        }
      } else {
        n.speed = 2.6;
        n.heading = Math.atan2(dx, dz);
        n.x += dx / d * n.speed * dt;
        n.z += dz / d * n.speed * dt;
      }
    }
    n.person.group.position.set(n.x, heightAt(n.x, n.z), n.z);
    n.person.group.rotation.y = n.heading;
    animatePerson(n.person, dt, n.speed, perfT);
    if (n.bang.visible) n.bang.position.y = 8.6 + Math.sin(perfT * 3.2) * 0.35;
  }
}

function updateWolves(dt) {
  for (const w of wolves) {
    if (w.hp <= 0) continue;
    w.cooldown -= dt;
    const dx = state.x - w.x, dz = state.z - w.z;
    const d = Math.hypot(dx, dz);
    let speed = 0;
    if (d < 30 && !state.driving) {
      w.heading = Math.atan2(dx, dz);
      speed = d > 3.4 ? 10.5 : 0;
      if (d <= 3.6 && w.cooldown <= 0 && state.hurtCd <= 0) {
        w.cooldown = 1.15;
        state.hurtCd = 0.55;
        state.hp -= 9;
        sfx('hurt');
        toast('🐺 A dusk wolf nips you! Click to swing your sword', 2200);
        if (state.hp <= 0) {
          state.hp = state.hpMax * 0.6;
          state.x = 0; state.z = 96; state.y = heightAt(0, 96);
          toast('🏮 You wake by the village well, lantern still lit. The road forgives.', 4600);
        }
      }
    } else {
      const hx = w.homeX - w.x, hz = w.homeZ - w.z;
      const hd = Math.hypot(hx, hz);
      if (hd > 4) { w.heading = Math.atan2(hx, hz); speed = 4.2; }
      else if (Math.random() < dt * 0.14) w.heading += (Math.random() - 0.5) * 2.2;
      else speed = 1.6;
    }
    w.x += (Math.sin(w.heading) * speed + w.vx) * dt;
    w.z += (Math.cos(w.heading) * speed + w.vz) * dt;
    w.vx *= Math.pow(0.02, dt); w.vz *= Math.pow(0.02, dt);
    w.group.position.set(w.x, heightAt(w.x, w.z), w.z);
    w.group.rotation.y = w.heading;
    animateWolf(w, dt, speed);
  }
  state.hurtCd -= dt;
}

function updatePickups(dt) {
  for (const p of pickups) {
    if (p.taken) continue;
    p.gem.rotation.y += dt * 2.4;
    p.gem.position.y = 2.0 + Math.sin(perfT * 2.6 + p.phase) * 0.42;
    p.halo.position.y = p.gem.position.y;
    const d = Math.hypot(p.x - state.x, p.z - state.z);
    if (d < 3.6 && state.started) {
      p.taken = true;
      p.group.visible = false;
      if (p.kind === 'shard') {
        state.shards++;
        sfx('pickup'); gainXp(18);
        if (state.quest === 1 && state.shards >= 5) {
          advanceQuest('🔥 <b>Five embers gathered!</b> Now relight the three beacons.');
        } else toast(`🔥 Ember shard gathered (${Math.min(state.shards, 5)} of 5 for the beacons)`);
      } else {
        state.herbs++;
        state.hp = Math.min(state.hpMax, state.hp + 14);
        sfx('pickup'); gainXp(10);
        toast('🌿 Moonherb: +14 life, and it smells of rain');
      }
      updateBag(state);
    }
  }
}

function updateCamera(dt) {
  if (!state.driving && !dragging && state.speed > 2) {
    // Gently settle behind the direction of travel.
    let turn = state.heading - camYaw;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    camYaw += turn * dt * 0.55;
  }
  if (state.driving && !dragging) {
    let turn = cart.heading - camYaw;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    camYaw += turn * dt * 1.6;
  }
  const focus = new THREE.Vector3(state.x, state.y + 4.6, state.z);
  const cx = focus.x - Math.sin(camYaw) * Math.cos(camPitch) * camDist;
  const cz = focus.z - Math.cos(camYaw) * Math.cos(camPitch) * camDist;
  const cy = focus.y + Math.sin(camPitch) * camDist;
  const floorY = heightAt(cx, cz) + 2.2;
  camera.position.set(cx, Math.max(cy, floorY), cz);
  camera.lookAt(focus.x + Math.sin(camYaw) * 7, focus.y + 1.2, focus.z + Math.cos(camYaw) * 7);
}

// ---- Screenshot presets: real states of the running game ---------------
function applyShotPreset() {
  if (!SHOT) return;
  state.started = true;
  el.veil.style.display = 'none';
  if (SHOT === 'cover') {
    // On the Lantern Road south of the village, cart alongside, the whole
    // valley ahead: village, windmill, bridge, arch, castle, lighthouse.
    state.x = -4; state.z = 126; state.heading = Math.PI + 0.32;
    cart.group.position.set(8, heightAt(8, 115), 115);
    cart.heading = Math.PI - 0.3; cart.group.rotation.y = cart.heading;
    camYaw = Math.PI + 0.06; camPitch = 0.33; camDist = 27;
    state.dayT = state.dayTarget = 0.08;
  } else if (SHOT === 'village') {
    state.x = -4.5; state.z = 94; state.heading = Math.PI - 0.45;
    setQuest(0);
    const maren = npcs[0];
    maren.x = 1.5; maren.z = 86; maren.heading = Math.atan2(state.x - 1.5, state.z - 86);
    state.target = { x: 1.5, z: 86, name: 'Elder Maren' };
    marker.position.set(1.5, heightAt(1.5, 86), 86);
    dialogue = { npc: maren, lines: DIALOGUES.maren, index: 0, onDone: null };
    showDialogue('Elder Maren', DIALOGUES.maren[0]);
    camYaw = Math.PI + 0.28; camPitch = 0.3; camDist = 20;
    state.dayT = state.dayTarget = 0.12;
  } else if (SHOT === 'map') {
    state.x = 14; state.z = -18; state.heading = Math.PI;
    state.shards = 5; state.level = 3; state.xp = 214; state.coins = 86;
    setQuest(2);
    el.mapOverlay.style.display = 'flex';
    camYaw = Math.PI; camPitch = 0.4; camDist = 26;
    state.dayT = state.dayTarget = 0.1;
    setTimeout(() => drawBigMap(mapState()), 60);
  } else if (SHOT === 'night') {
    // Riding into the lit Stone Arch beacon under a starry sky.
    state.x = 43; state.z = -47; state.heading = Math.atan2(64 - 43, -74 + 47);
    state.shards = 2; state.level = 4; state.xp = 330; state.coins = 118;
    setQuest(2);
    const arch = beacons[1];
    arch.lit = true; arch.fireMat.opacity = 0.95; arch.light.intensity = 90;
    state.beaconsLit = 1;
    state.target = { x: 152, z: -152, name: 'Lighthouse Beacon' };
    marker.position.set(152, heightAt(152, -152), -152);
    cart.group.position.set(51, heightAt(51, -40), -40);
    cart.heading = state.heading - 0.25; cart.group.rotation.y = cart.heading;
    camYaw = state.heading - 0.3; camPitch = 0.27; camDist = 30;
    state.dayT = state.dayTarget = 1;
  }
  state.y = groundAt(state.x, state.z, heightAt(state.x, state.z) + 3);
  hero.group.position.set(state.x, state.y, state.z);
  hero.group.rotation.y = state.heading;
}

// ---- Main loop ----------------------------------------------------------
let perfT = 0;
let last = performance.now();
let hudTick = 0;
buildCompass();
setQuest(0);
applyShotPreset();
updateBars(state);
updateBag(state);

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  perfT += dt;

  // Slow day cycle: golden hour drifts to night and back unless toggled.
  if (!SHOT) {
    state.dayTarget += dt * 0.0042;
    if (state.dayTarget > 1.25) state.dayTarget = -0.25;
  }
  const dayGoal = Math.max(0, Math.min(1, state.dayTarget));
  state.dayT += (dayGoal - state.dayT) * Math.min(1, dt * (SHOT ? 8 : 0.35));
  const glow = setTimeOfDay(sky, scene, state.dayT, hero.group.position);
  setGlow(glow);
  setAudioNight(state.dayT);
  el.clock.textContent = state.dayT < 0.35 ? '☀ Golden Hour' : state.dayT < 0.75 ? '🌇 Dusk' : '🌙 Lantern Night';
  built.lighthouse.beamPivot.rotation.y = perfT * 0.45;
  if (beacons[2].lit) built.lighthouse.beamMat.opacity = 0.05 + state.dayT * 0.15;

  built.windmillSails.rotation.z = perfT * 0.55;
  built.castleBanner.rotation.y = Math.sin(perfT * 1.8) * 0.22;
  built.fallMat.opacity = 0.62 + Math.sin(perfT * 6) * 0.1;
  water.mat.opacity = 0.74 + Math.sin(perfT * 1.4) * 0.05;
  routeLine.material.opacity = 0.72 + Math.sin(perfT * 2.6) * 0.26;
  motes.rotation.y = perfT * 0.004;
  motes.position.y = Math.sin(perfT * 0.5) * 0.7;
  animateBirds(birds, perfT);
  for (const cloud of sky.clouds.children) {
    cloud.position.x += dt * 1.7;
    if (cloud.position.x > 420) cloud.position.x = -420;
  }
  for (const b of beacons) {
    if (b.lit) {
      const flicker = 1 + Math.sin(perfT * 11 + b.def.x) * 0.13;
      b.fire.scale.set(flicker, 1 + Math.sin(perfT * 9.3 + b.def.z) * 0.2, flicker);
      b.core.scale.copy(b.fire.scale);
      b.light.intensity = 82 + Math.sin(perfT * 12.7 + b.def.x) * 16;
    }
  }
  diamond.rotation.y = perfT * 2.2;
  diamond.position.y = 9 + Math.sin(perfT * 2.4) * 0.9;
  pillar.material.opacity = 0.15 + Math.sin(perfT * 2.4) * 0.06;

  if (state.started) {
    updatePlayer(dt);
    updateNpcs(dt);
    updateWolves(dt);
    updatePickups(dt);
  } else {
    // Title-screen idle: hero waits on the road, valley alive behind.
    hero.group.position.set(state.x, state.y, state.z);
    hero.group.rotation.y = state.heading;
    animatePerson(hero, dt, 0, perfT);
    updateNpcs(dt);
  }
  updateCamera(dt);

  hudTick -= dt;
  if (hudTick <= 0) {
    hudTick = 0.12;
    updateBars(state);
    updateCompass(Math.atan2(Math.sin(camYaw), -Math.cos(camYaw)));
    drawMinimap(mapState());
    if (el.mapOverlay.style.display === 'flex' && SHOT !== 'map') drawBigMap(mapState());
    if (state.target) {
      const d = Math.round(Math.hypot(state.target.x - state.x, state.target.z - state.z));
      el.questDist.textContent = `◆ ${state.target.name} · ${d} m`;
    } else el.questDist.textContent = '';
    if (state.started && !dialogue) {
      const it = nearestInteractable();
      showPrompt(it ? it.label : '');
    } else showPrompt('');
  }
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);

// Exposed for local play-testing and screenshot capture.
window.__embervale = { state, cart, beacons, setQuest, interact, THREE, scene, camera };
