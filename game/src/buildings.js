// buildings.js — everything people built in the valley, plus its forest.
// Houses with lit windows, a turning windmill, the lighthouse, a ruined
// castle, the stone arch, Ember Bridge, lantern posts along the road,
// and instanced pines / oaks / rocks / flowers so the world feels lived in.

import { HOUSES, LANDMARKS, ROADS } from './world-data.js';
import { heightAt, riverCenterZ, WATER_Y } from './terrain.js';

const THREE = window.THREE;
const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
const box = (w, h, d, c) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(c));
  m.castShadow = true; m.receiveShadow = true; return m;
};
const cyl = (rt, rb, h, c, seg = 12) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), lam(c));
  m.castShadow = true; m.receiveShadow = true; return m;
};

// Glowing materials registered here brighten as night falls.
export const glowMats = [];
function glowMat(colour, base = 0.9) {
  const m = new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: base });
  m.userData.base = base;
  glowMats.push(m);
  return m;
}
export function setGlow(factor) {
  for (const m of glowMats) m.opacity = Math.min(1, m.userData.base * (0.55 + factor));
}

function house(x, z, facing, wall, roof, s) {
  const g = new THREE.Group();
  const y = heightAt(x, z);
  const body = box(9 * s, 5.6 * s, 7.5 * s, wall); body.position.y = 2.8 * s; g.add(body);
  const upper = box(8.2 * s, 3.4 * s, 6.8 * s, wall); upper.position.y = 7.2 * s; g.add(upper);
  const timber = lam(0x6b4a2e);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.42 * s, 8.8 * s, 0.42 * s), timber);
    post.position.set(sx * 4.35 * s, 4.4 * s, sz * 3.6 * s); post.castShadow = true; g.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(9.2 * s, 0.45 * s, 7.7 * s), timber);
  beam.position.y = 5.6 * s; g.add(beam);
  // Steep gabled roof from a stretched, rotated prism (cone with 4 sides).
  const roofMesh = new THREE.Mesh(new THREE.ConeGeometry(7.4 * s, 4.6 * s, 4), lam(roof));
  roofMesh.position.y = 11.1 * s; roofMesh.rotation.y = Math.PI / 4;
  roofMesh.scale.set(1, 1, 0.82); roofMesh.castShadow = true; g.add(roofMesh);
  const chimney = box(1.1 * s, 3.2 * s, 1.1 * s, 0x9a8d80);
  chimney.position.set(2.6 * s, 12.4 * s, 0); g.add(chimney);
  const door = box(1.7 * s, 3.1 * s, 0.24 * s, 0x5c3d22);
  door.position.set(0, 1.55 * s, 3.82 * s); g.add(door);
  const winMat = glowMat(0xffc86e, 0.95);
  for (const [wx, wy] of [[-2.8, 3.1], [2.8, 3.1], [-2.4, 7.3], [2.4, 7.3], [0, 7.3]]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.25 * s, 1.5 * s), winMat);
    win.position.set(wx * s, wy * s, 3.86 * s); g.add(win);
    const frame = box(1.45 * s, 0.18 * s, 0.1 * s, 0x6b4a2e);
    frame.position.set(wx * s, (wy + 0.82) * s, 3.88 * s); g.add(frame);
  }
  // Flower boxes under the ground-floor windows.
  for (const wx of [-2.8, 2.8]) {
    const fb = box(1.7 * s, 0.5 * s, 0.55 * s, 0x7a4a2a);
    fb.position.set(wx * s, 2.15 * s, 4.0 * s); g.add(fb);
    for (let i = 0; i < 5; i++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 7, 6),
        lam([0xe85d75, 0xf2b84b, 0xffffff][i % 3]));
      fl.position.set((wx - 0.6 + i * 0.3) * s, 2.55 * s, 4.05 * s); g.add(fl);
    }
  }
  g.position.set(x, y - 0.25, z);
  g.rotation.y = facing;
  return g;
}

function windmill(x, z) {
  const g = new THREE.Group();
  const y = heightAt(x, z);
  const tower = cyl(4.6, 6.4, 21, 0xf0e3c8, 14); tower.position.y = 10.5; g.add(tower);
  const band = cyl(5.15, 5.5, 1.4, 0xb5502e, 14); band.position.y = 15.5; g.add(band);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(5.6, 5.4, 14), lam(0x8c4a2f));
  cap.position.y = 23.6; cap.castShadow = true; g.add(cap);
  const door = box(2.2, 3.8, 0.3, 0x5c3d22); door.position.set(0, 1.9, 6.1); g.add(door);
  const winMat = glowMat(0xffc86e);
  for (const wy of [8, 13, 18.5]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.6), winMat);
    win.position.set(0, wy, 5.15 - wy * 0.045); g.add(win);
  }
  const sails = new THREE.Group();
  sails.position.set(0, 20.5, 5.4);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    const spar = box(0.42, 15.5, 0.42, 0x6b4a2e); spar.position.y = 7.4; arm.add(spar);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 11.5),
      new THREE.MeshLambertMaterial({ color: 0xf7ecd2, side: THREE.DoubleSide }));
    cloth.position.set(2.0, 8.6, 0.1); cloth.castShadow = true; arm.add(cloth);
    arm.rotation.z = i * Math.PI / 2 + 0.4;
    sails.add(arm);
  }
  const hub = cyl(1.0, 1.0, 1.6, 0x8c4a2f, 10);
  hub.rotation.x = Math.PI / 2; sails.add(hub);
  g.add(sails);
  g.position.set(x, y - 0.3, z);
  g.rotation.y = 0.65; // sails face the village and the spawn road
  return { group: g, sails };
}

function lighthouse(x, z) {
  const g = new THREE.Group();
  const y = heightAt(x, z);
  const stripes = [0xf4efe4, 0xc23b2e, 0xf4efe4, 0xc23b2e, 0xf4efe4];
  stripes.forEach((c, i) => {
    const seg = cyl(3.6 - i * 0.34, 3.95 - i * 0.34, 6.4, c, 16);
    seg.position.y = 3.2 + i * 6.4; g.add(seg);
  });
  const gallery = cyl(3.5, 3.5, 0.9, 0x3a3f4a, 16); gallery.position.y = 32.4; g.add(gallery);
  const lampMat = glowMat(0xffe9a8, 0.35);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 3.6, 12), lampMat);
  lamp.position.y = 34.6; g.add(lamp);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(3.1, 3.4, 14), lam(0x2e3542));
  cap.position.y = 38.1; cap.castShadow = true; g.add(cap);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe9a8, transparent: true, opacity: 0.0,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(9, 95, 18, 1, true), beamMat);
  beam.rotation.z = Math.PI / 2;
  beam.position.x = -47;
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 34.6;
  beamPivot.add(beam);
  g.add(beamPivot);
  const door = box(2.0, 3.6, 0.3, 0x3a2c1e); door.position.set(0, 1.8, 3.95); g.add(door);
  g.position.set(x, y - 0.3, z);
  return { group: g, lampMat, beamMat, beamPivot, lampY: y + 34.6 };
}

function castle(x, z) {
  const g = new THREE.Group();
  const y = heightAt(x, z);
  const stone = 0x9aa0ad, dark = 0x7c828f;
  const keep = box(20, 26, 18, stone); keep.position.y = 13; g.add(keep);
  const keepTop = box(21.5, 2.2, 19.5, dark); keepTop.position.y = 26.8; g.add(keepTop);
  for (let i = 0; i < 7; i++) { // crenellations, a few knocked away
    if (i === 3) continue;
    const c = box(2.2, 2.6, 1.2, stone);
    c.position.set(-9 + i * 3, 29.2, 8.9); g.add(c);
  }
  const towers = [[-15, -12, 34], [15, -12, 28], [-15, 12, 24], [15, 12, 31]];
  for (const [tx, tz, th] of towers) {
    const t = cyl(4.6, 5.4, th, stone, 14); t.position.set(tx, th / 2, tz); g.add(t);
    const rim = cyl(5.3, 5.3, 1.8, dark, 14); rim.position.set(tx, th + 0.6, tz); g.add(rim);
    if (th > 29) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(5.2, 9, 14), lam(0x35507a));
      spire.position.set(tx, th + 5.8, tz); spire.castShadow = true; g.add(spire);
    }
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.2), glowMat(0xffc86e, 0.8));
    win.position.set(tx, th - 6, tz + 4.85); g.add(win);
  }
  for (const [wx, wz, rot] of [[0, -12, 0], [0, 12, 0], [-15, 0, Math.PI / 2], [15, 0, Math.PI / 2]]) {
    const wall = box(26, 13, 3, stone);
    wall.position.set(wx, 6.5, wz); wall.rotation.y = rot; g.add(wall);
  }
  const gate = box(6, 9, 1, 0x2c2c34); gate.position.set(0, 4.5, 13.6); g.add(gate);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 8),
    new THREE.MeshLambertMaterial({ color: 0xc23b2e, side: THREE.DoubleSide }));
  banner.position.set(0, 19, 9.3); g.add(banner);
  const emblem = new THREE.Mesh(new THREE.CircleGeometry(1.5, 16), glowMat(0xffc44d, 0.9));
  emblem.position.set(0, 20.5, 9.42); g.add(emblem);
  // Rubble: the ruin reads as a ruin.
  for (let i = 0; i < 14; i++) {
    const r = box(1 + Math.random() * 2.4, 0.8 + Math.random() * 1.4, 1 + Math.random() * 2, dark);
    const a = Math.random() * Math.PI * 2, d = 20 + Math.random() * 13;
    r.position.set(Math.cos(a) * d, 0.5, Math.sin(a) * d);
    r.rotation.set(Math.random() * 0.5, Math.random() * 3, Math.random() * 0.4);
    g.add(r);
  }
  g.position.set(x, y - 0.4, z);
  g.rotation.y = 0.5;
  return { group: g, banner };
}

function stoneArch(x, z) {
  const g = new THREE.Group();
  const y = heightAt(x, z);
  for (const s of [-1, 1]) {
    const leg = box(4.6, 17, 5.2, 0xa8a294);
    leg.position.set(s * 7.6, 8.5, 0); leg.rotation.z = -s * 0.07; g.add(leg);
    const foot = box(6.4, 2.4, 7, 0x8f8a7c); foot.position.set(s * 7.9, 1.1, 0); g.add(foot);
  }
  const lintel = box(21, 4.4, 5.6, 0xb2ac9c); lintel.position.y = 18.6; g.add(lintel);
  const key = box(3.2, 5.6, 6.0, 0xc9c2ae); key.position.y = 18.2; g.add(key);
  const rune = new THREE.Mesh(new THREE.CircleGeometry(1.7, 20), glowMat(0xffc44d, 0.95));
  rune.position.set(0, 18.4, 3.05); g.add(rune);
  for (let i = 0; i < 9; i++) { // mossy fallen blocks
    const r = box(1 + Math.random() * 2, 0.9, 1 + Math.random() * 1.6, 0x97917f);
    r.position.set(Math.random() * 26 - 13, 0.45, Math.random() * 12 - 6);
    r.rotation.y = Math.random() * 3; g.add(r);
  }
  g.position.set(x, y - 0.3, z);
  g.rotation.y = -0.72; // the road passes beneath it
  return g;
}

function emberBridge(x, z) {
  const g = new THREE.Group();
  const deckY = 5.4;
  const deck = box(10, 1.1, 44, 0x9a8d7c); deck.position.y = deckY; g.add(deck);
  for (const s of [-1, 1]) {
    const rail = box(0.8, 1.5, 44, 0xb2a48e); rail.position.set(s * 4.7, deckY + 1.2, 0); g.add(rail);
    for (let i = -4; i <= 4; i++) {
      const post = box(0.55, 2.1, 0.55, 0x8f8271);
      post.position.set(s * 4.7, deckY + 0.9, i * 5.2); g.add(post);
    }
    const arch = new THREE.Mesh(new THREE.TorusGeometry(10.5, 1.5, 8, 18, Math.PI), lam(0x8f8271));
    arch.position.set(s * 4.2, deckY - 0.4, 0);
    arch.rotation.y = Math.PI / 2; arch.castShadow = true; g.add(arch);
  }
  for (const s of [-1, 1]) {
    const pier = box(8.5, 7, 4, 0x8f8271); pier.position.set(0, 1.6, s * 12); g.add(pier);
  }
  g.position.set(x, 0, z);
  return { group: g, deckY: deckY + 0.55 };
}

function lanternPost(x, z) {
  const g = new THREE.Group();
  const y = heightAt(x, z);
  const post = cyl(0.16, 0.22, 4.6, 0x3a3f4a, 8); post.position.y = 2.3; g.add(post);
  const cage = box(0.85, 1.1, 0.85, 0x2e3542); cage.position.y = 5.0; g.add(cage);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), glowMat(0xffb84d, 1));
  flame.position.y = 5.0; g.add(flame);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.7, 4), lam(0x2e3542));
  cap.position.y = 5.9; cap.rotation.y = Math.PI / 4; g.add(cap);
  g.position.set(x, y, z);
  return g;
}

function beaconTower(x, z) {
  const g = new THREE.Group();
  const y = heightAt(x, z);
  const base = cyl(2.5, 3.4, 3, 0x8f8a7c, 10); base.position.y = 1.5; g.add(base);
  const shaft = cyl(1.1, 1.7, 8.5, 0xa8a294, 10); shaft.position.y = 7; g.add(shaft);
  const bowl = cyl(2.3, 1.2, 1.6, 0x4a4038, 12); bowl.position.y = 12; g.add(bowl);
  const fireMat = glowMat(0xff8c3a, 0.12);
  const fire = new THREE.Mesh(new THREE.ConeGeometry(1.7, 4.6, 10), fireMat);
  fire.position.y = 15; g.add(fire);
  const core = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.1, 10), glowMat(0xffd76e, 0.12));
  core.position.y = 14.6; g.add(core);
  const light = new THREE.PointLight(0xff9a4d, 0, 46, 1.6);
  light.position.y = 15.4; g.add(light);
  g.position.set(x, y - 0.2, z);
  return { group: g, fire, core, fireMat, light, x, z, y: y + 15 };
}

// Deterministic scatter so the forest is the same every visit (and in
// every screenshot), kept off roads, water and building pads.
function mulberry(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const roadPts = ROADS.flatMap(r => r.points);
function clearOf(x, z, pad) {
  if (heightAt(x, z) < WATER_Y + 0.9) return false;
  if (Math.abs(z - riverCenterZ(x)) < 13) return false;
  for (const [rx, rz] of roadPts) if ((x - rx) ** 2 + (z - rz) ** 2 < pad * pad) return false;
  for (const l of LANDMARKS) if ((x - l.x) ** 2 + (z - l.z) ** 2 < (pad + 9) ** 2 && l.id !== 'grove') return false;
  for (const [hx, hz] of HOUSES) if ((x - hx) ** 2 + (z - hz) ** 2 < 15 ** 2) return false;
  return true;
}

function forest(scene) {
  const rand = mulberry(20261224);
  const spots = [];
  let guard = 0;
  while (spots.length < 620 && guard++ < 9000) {
    const x = rand() * 520 - 260, z = rand() * 520 - 260;
    const h = heightAt(x, z);
    if (h > 30 || !clearOf(x, z, 15)) continue;
    // Denser in the grove and along the valley walls, sparse on meadows.
    const grove = Math.exp(-((x + 70) ** 2 + (z - 150) ** 2) / 5200);
    if (rand() > 0.34 + grove * 0.8 + Math.max(0, h - 12) * 0.03) continue;
    spots.push([x, z, h]);
  }
  const dummy = new THREE.Object3D();
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.5, 3.4, 7), lam(0x6b4a2e), spots.length);
  const pine = new THREE.InstancedMesh(new THREE.ConeGeometry(2.6, 8.5, 8), lam(0x2f6b3a), spots.length);
  const pineTop = new THREE.InstancedMesh(new THREE.ConeGeometry(1.7, 5.6, 8), lam(0x3a7d46), spots.length);
  const oak = new THREE.InstancedMesh(new THREE.SphereGeometry(3.3, 10, 8), lam(0x4c8a3f), spots.length);
  let pi = 0, oi = 0;
  const colour = new THREE.Color();
  spots.forEach(([x, z, h], i) => {
    const s = 0.62 + rand() * 0.62;
    dummy.position.set(x, h + 1.6 * s, z); dummy.scale.setScalar(s);
    dummy.rotation.y = rand() * Math.PI * 2; dummy.updateMatrix();
    trunk.setMatrixAt(i, dummy.matrix);
    if (rand() < 0.68) {
      dummy.position.y = h + (3.4 + 4.0) * s; dummy.updateMatrix();
      pine.setMatrixAt(pi, dummy.matrix);
      pine.setColorAt(pi, colour.setHSL(0.36 + rand() * 0.05, 0.45, 0.26 + rand() * 0.1));
      dummy.position.y = h + (3.4 + 8.2) * s; dummy.updateMatrix();
      pineTop.setMatrixAt(pi, dummy.matrix);
      pineTop.setColorAt(pi, colour.setHSL(0.35 + rand() * 0.05, 0.48, 0.3 + rand() * 0.1));
      pi++;
    } else {
      dummy.position.y = h + 6.4 * s; dummy.scale.set(s, s * 0.86, s); dummy.updateMatrix();
      oak.setMatrixAt(oi, dummy.matrix);
      oak.setColorAt(oi, colour.setHSL(0.26 + rand() * 0.09, 0.5, 0.3 + rand() * 0.12));
      oi++;
    }
  });
  pine.count = pi; pineTop.count = pi; oak.count = oi;
  for (const m of [trunk, pine, pineTop, oak]) { m.castShadow = true; scene.add(m); }

  // Rocks and wildflowers for ground-level detail.
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.1, 0), lam(0x8d929e), 190);
  let ri = 0; guard = 0;
  while (ri < 190 && guard++ < 3000) {
    const x = rand() * 520 - 260, z = rand() * 520 - 260, h = heightAt(x, z);
    if (h < WATER_Y || !clearOf(x, z, 9)) continue;
    dummy.position.set(x, h + 0.2, z);
    dummy.scale.set(0.5 + rand() * 1.7, 0.4 + rand(), 0.5 + rand() * 1.7);
    dummy.rotation.set(rand(), rand() * 3, rand()); dummy.updateMatrix();
    rocks.setMatrixAt(ri++, dummy.matrix);
  }
  rocks.count = ri; rocks.castShadow = true; scene.add(rocks);

  const flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 7, 6), lam(0xffffff), 900);
  let fi = 0; guard = 0;
  while (fi < 900 && guard++ < 6000) {
    const x = rand() * 480 - 240, z = rand() * 480 - 240, h = heightAt(x, z);
    if (h < WATER_Y + 0.8 || h > 16 || !clearOf(x, z, 6)) continue;
    dummy.position.set(x, h + 0.42, z); dummy.scale.setScalar(0.7 + rand());
    dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
    flowers.setMatrixAt(fi, dummy.matrix);
    flowers.setColorAt(fi, colour.setHex([0xe85d75, 0xf2b84b, 0xffffff, 0xb388ff, 0xff8c5a][fi % 5]));
    fi++;
  }
  flowers.count = fi; scene.add(flowers);
  return spots.length;
}

function waterfall(scene) {
  const g = new THREE.Group();
  const x = 196, z = -60;
  const cliff = box(26, 34, 18, 0x8d929e);
  cliff.position.set(x + 8, heightAt(x, z) + 8, z); cliff.rotation.y = 0.4; g.add(cliff);
  const fallMat = new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.72 });
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(7, 30), fallMat);
  fall.position.set(x - 4, heightAt(x, z) + 6, z + 3); fall.rotation.y = -0.5; g.add(fall);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(13, 24),
    new THREE.MeshPhongMaterial({ color: 0x2e8fb8, transparent: true, opacity: 0.8, shininess: 200 }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(x - 12, WATER_Y + 0.15, z + 6); g.add(pool);
  scene.add(g);
  return fallMat;
}

// Village dressing: market stalls, well, fences, hay cart parking, banners.
function villageDressing(scene) {
  const g = new THREE.Group();
  const stallCols = [0xc23b2e, 0x2e7d8c, 0xd9a441];
  [[-9, 88, 0.4], [10, 90, -0.4], [-11, 74, 1.1]].forEach(([x, z, rot], i) => {
    const stall = new THREE.Group();
    const counter = box(5.4, 1.5, 2.6, 0x8a6a42); counter.position.y = 1.0; stall.add(counter);
    for (const sx of [-2.4, 2.4]) for (const sz of [-1.1, 1.1]) {
      const post = cyl(0.13, 0.13, 4.4, 0x6b4a2e, 7); post.position.set(sx, 2.2, sz); stall.add(post);
    }
    const canopy = box(6.2, 0.28, 3.6, stallCols[i]); canopy.position.y = 4.5; canopy.rotation.z = 0.08; stall.add(canopy);
    for (let j = 0; j < 7; j++) {
      const good = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 7),
        lam([0xe85d3a, 0xf2b84b, 0x7fae56][j % 3]));
      good.position.set(-2.1 + j * 0.7, 2.05, 0.4); stall.add(good);
    }
    stall.position.set(x, heightAt(x, z), z); stall.rotation.y = rot;
    g.add(stall);
  });
  const well = new THREE.Group();
  const ring = cyl(2.0, 2.2, 1.6, 0x9a8d7c, 12); ring.position.y = 0.8; well.add(ring);
  for (const sx of [-1.9, 1.9]) { const p = cyl(0.16, 0.16, 4.6, 0x6b4a2e, 7); p.position.set(sx, 2.3, 0); well.add(p); }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.1, 1.9, 4), lam(0xb5502e));
  roof.position.y = 5.4; roof.rotation.y = Math.PI / 4; roof.castShadow = true; well.add(roof);
  well.position.set(0, heightAt(0, 82), 82);
  g.add(well);
  // Bunting across the green.
  const buntCols = [0xc23b2e, 0xf2b84b, 0x2e7d8c, 0xe85d75];
  for (const [x1, z1, x2, z2] of [[-16, 70, 16, 68], [-13, 46, 15, 44]]) {
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t;
      const y = heightAt(x, z) + 10.5 - Math.sin(t * Math.PI) * 2.2;
      const flag = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 3), lam(buntCols[i % 4]));
      flag.position.set(x, y, z); flag.rotation.x = Math.PI; g.add(flag);
    }
  }
  scene.add(g);
}

export function buildBuildings(scene) {
  for (const [x, z, facing, wall, roof, s] of HOUSES) scene.add(house(x, z, facing, wall, roof, s));
  villageDressing(scene);
  const wm = windmill(-98, 8); scene.add(wm.group);
  const lh = lighthouse(152, -152); scene.add(lh.group);
  const ca = castle(-142, -142); scene.add(ca.group);
  scene.add(stoneArch(64, -74));
  const bridge = emberBridge(14, -18); scene.add(bridge.group);
  const fallMat = waterfall(scene);
  // Lantern posts marching down every road: the Lantern Roads themselves.
  let lanterns = 0;
  for (const road of ROADS) {
    const curve = new THREE.CatmullRomCurve3(road.points.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const pts = curve.getPoints(road.points.length * 16);
    pts.forEach((p, i) => {
      if (i % 13 !== 6) return;
      const q = pts[Math.min(i + 1, pts.length - 1)];
      let dx = q.x - p.x, dz = q.z - p.z; const len = Math.hypot(dx, dz) || 1;
      const side = (lanterns % 2 === 0) ? 1 : -1;
      const x = p.x + (-dz / len) * (road.width / 2 + 1.6) * side;
      const z = p.z + (dx / len) * (road.width / 2 + 1.6) * side;
      if (Math.abs(z - riverCenterZ(x)) < 9) return; // not in the river
      scene.add(lanternPost(x, z));
      lanterns++;
    });
  }
  const trees = forest(scene);
  return { windmillSails: wm.sails, lighthouse: lh, castleBanner: ca.banner, bridgeDeckY: bridge.deckY, fallMat, trees, lanterns };
}

export { beaconTower };
