// actors.js — everyone who moves: the lantern-bearer you play, the
// villagers, the rideable road cart, dusk wolves and circling birds.
// Characters are built from primitives with swinging limbs, cloaks and
// hats, so they read clearly at screenshot distance.

const THREE = window.THREE;
const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
function part(geo, colour, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, lam(colour));
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

// A cloaked traveller: hood, face, cloak cone, arms, legs, belt, satchel.
// The player variant carries a glowing lantern and a sword.
export function makePerson({ cloak = 0x3f6b8c, hat = 0x8a6a35, skin = 0xf2c49b, hero = false } = {}) {
  const g = new THREE.Group();
  const cloakMesh = part(new THREE.ConeGeometry(1.05, 3.1, 12), cloak, 0, 2.15, 0);
  g.add(cloakMesh);
  const torso = part(new THREE.CylinderGeometry(0.52, 0.72, 1.5, 10), cloak, 0, 3.35, 0);
  g.add(torso);
  const belt = part(new THREE.CylinderGeometry(0.66, 0.7, 0.34, 10), 0x5c3d22, 0, 2.85, 0);
  g.add(belt);
  const buckle = part(new THREE.BoxGeometry(0.34, 0.26, 0.12), 0xf2b84b, 0, 2.85, 0.68);
  g.add(buckle);
  const head = part(new THREE.SphereGeometry(0.56, 14, 12), skin, 0, 4.55, 0);
  g.add(head);
  const hood = part(new THREE.ConeGeometry(0.78, 1.35, 12), cloak, 0, 5.05, -0.08);
  g.add(hood);
  const brim = part(new THREE.CylinderGeometry(0.92, 0.98, 0.16, 14), hat, 0, 4.92, 0);
  g.add(brim);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x22242c }));
    eye.position.set(s * 0.2, 4.62, 0.52);
    g.add(eye);
  }
  const scarf = part(new THREE.TorusGeometry(0.5, 0.2, 8, 14), hero ? 0xc23b2e : hat, 0, 4.08, 0);
  scarf.rotation.x = Math.PI / 2;
  g.add(scarf);
  const satchel = part(new THREE.BoxGeometry(0.85, 0.95, 0.42), 0x8a6a42, -0.82, 2.7, -0.15);
  g.add(satchel);

  const arms = {}, legs = {};
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.68, 3.85, 0);
    const sleeve = part(new THREE.CylinderGeometry(0.21, 0.27, 1.55, 8), cloak, 0, -0.72, 0);
    const hand = part(new THREE.SphereGeometry(0.24, 9, 8), skin, 0, -1.55, 0);
    arm.add(sleeve, hand);
    arm.rotation.z = s * 0.16;
    g.add(arm);
    arms[s < 0 ? 'L' : 'R'] = arm;
    const leg = new THREE.Group();
    leg.position.set(s * 0.34, 1.55, 0);
    const trouser = part(new THREE.CylinderGeometry(0.26, 0.3, 1.35, 8), 0x4a4038, 0, -0.62, 0);
    const boot = part(new THREE.BoxGeometry(0.44, 0.34, 0.78), 0x3a2c1e, 0, -1.36, 0.14);
    leg.add(trouser, boot);
    g.add(leg);
    legs[s < 0 ? 'L' : 'R'] = leg;
  }

  let lantern = null, sword = null;
  if (hero) {
    lantern = new THREE.Group();
    const cage = part(new THREE.BoxGeometry(0.52, 0.68, 0.52), 0x2e3542, 0, 0, 0);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffc86e }));
    const capTop = part(new THREE.ConeGeometry(0.46, 0.4, 4), 0x2e3542, 0, 0.52, 0);
    capTop.rotation.y = Math.PI / 4;
    const light = new THREE.PointLight(0xffb84d, 26, 30, 1.7);
    lantern.add(cage, flame, capTop, light);
    lantern.position.set(0, -1.85, 0.25);
    arms.L.add(lantern);
    sword = new THREE.Group();
    const blade = part(new THREE.BoxGeometry(0.09, 2.3, 0.3), 0xd8e2ee, 0, 1.45, 0);
    blade.material = new THREE.MeshPhongMaterial({ color: 0xd8e2ee, shininess: 160, specular: 0xffffff });
    const tip = part(new THREE.ConeGeometry(0.17, 0.55, 4), 0xd8e2ee, 0, 2.85, 0);
    const guard = part(new THREE.BoxGeometry(0.16, 0.16, 0.95), 0xf2b84b, 0, 0.28, 0);
    const grip = part(new THREE.CylinderGeometry(0.11, 0.11, 0.55, 8), 0x5c3d22, 0, 0, 0);
    sword.add(blade, tip, guard, grip);
    sword.position.set(0, -1.6, 0.1);
    sword.rotation.x = 0.5;
    arms.R.add(sword);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { group: g, arms, legs, cloakMesh, lantern, sword, phase: Math.random() * 6 };
}

// Walk-cycle animator: swing limbs, bob, lean into speed. `speed` is
// world units/second; 0 settles to a gentle idle sway.
export function animatePerson(p, dt, speed, t) {
  p.phase += dt * (2.2 + speed * 1.55);
  const amp = Math.min(1, speed / 7) * 0.85;
  const s = Math.sin(p.phase);
  p.arms.L.rotation.x = s * amp - 0.12;
  p.arms.R.rotation.x = -s * amp - 0.12;
  p.legs.L.rotation.x = -s * amp * 1.05;
  p.legs.R.rotation.x = s * amp * 1.05;
  p.group.position.y += Math.abs(Math.cos(p.phase)) * amp * 0.16;
  p.group.rotation.x = amp * 0.07 + Math.sin(t * 1.7 + p.phase) * 0.012;
  if (p.lantern) p.lantern.rotation.x = Math.sin(p.phase - 0.7) * amp * 0.5;
}

// The road cart: wooden bed, big spoked wheels, hay bales, lanterns and
// a patient ember-stag to pull it. Drive it with WASD once seated.
export function makeCart() {
  const g = new THREE.Group();
  const bed = part(new THREE.BoxGeometry(3.6, 0.5, 5.6), 0x8a6a42, 0, 1.85, 0);
  g.add(bed);
  for (const s of [-1, 1]) {
    const side = part(new THREE.BoxGeometry(0.28, 1.5, 5.6), 0xa07a4a, s * 1.72, 2.75, 0);
    g.add(side);
    const railTop = part(new THREE.BoxGeometry(0.4, 0.3, 5.8), 0x6b4a2e, s * 1.72, 3.6, 0);
    g.add(railTop);
  }
  const back = part(new THREE.BoxGeometry(3.6, 1.5, 0.28), 0xa07a4a, 0, 2.75, -2.72);
  g.add(back);
  const bench = part(new THREE.BoxGeometry(3.4, 0.35, 1.1), 0x6b4a2e, 0, 3.15, 2.15);
  g.add(bench);
  const benchBack = part(new THREE.BoxGeometry(3.4, 1.2, 0.28), 0x7a5a36, 0, 3.8, 1.68);
  g.add(benchBack);
  for (let i = 0; i < 3; i++) {
    const hay = part(new THREE.CylinderGeometry(0.95, 0.95, 1.7, 12), 0xe3c26a, -0.9 + i * 0.95, 3.0, -1.5 + (i % 2) * 0.8);
    hay.rotation.z = Math.PI / 2;
    g.add(hay);
  }
  const crate = part(new THREE.BoxGeometry(1.3, 1.3, 1.3), 0x9a7a4e, 1.0, 2.85, -0.2);
  g.add(crate);
  const barrel = part(new THREE.CylinderGeometry(0.62, 0.62, 1.5, 12), 0x7a5a36, -1.05, 2.95, 0.4);
  g.add(barrel);

  const wheels = [];
  for (const s of [-1, 1]) {
    const wheel = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.2, 9, 22), lam(0x6b4a2e));
    rim.castShadow = true;
    wheel.add(rim);
    for (let i = 0; i < 6; i++) {
      const spoke = part(new THREE.BoxGeometry(0.18, 2.75, 0.18), 0x8a6a42, 0, 0, 0);
      spoke.rotation.z = i * Math.PI / 6;
      wheel.add(spoke);
    }
    const hub = part(new THREE.CylinderGeometry(0.42, 0.42, 0.55, 10), 0x5c3d22, 0, 0, 0);
    hub.rotation.x = Math.PI / 2;
    wheel.add(hub);
    wheel.position.set(s * 2.05, 1.5, -0.7);
    wheel.rotation.y = Math.PI / 2;
    g.add(wheel);
    wheels.push(wheel);
  }
  for (const s of [-1, 1]) {
    const shaft = part(new THREE.CylinderGeometry(0.13, 0.13, 5.4, 8), 0x6b4a2e, s * 1.15, 2.1, 5.2);
    shaft.rotation.x = Math.PI / 2 - 0.1;
    g.add(shaft);
    const lampPost = part(new THREE.CylinderGeometry(0.1, 0.1, 2.6, 7), 0x3a3f4a, s * 1.85, 4.4, 2.6);
    g.add(lampPost);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffc86e }));
    lamp.position.set(s * 1.85, 5.85, 2.6);
    g.add(lamp);
  }
  const stag = makeStag();
  stag.group.position.set(0, 0, 8.6);
  g.add(stag.group);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { group: g, wheels, stag, speed: 0, heading: Math.PI };
}

// Ember-stag: russet body, cream belly, branching antlers with ember tips.
export function makeStag() {
  const g = new THREE.Group();
  const body = part(new THREE.SphereGeometry(1.55, 14, 11), 0xa8643a, 0, 2.9, 0);
  body.scale.set(0.82, 0.9, 1.55);
  g.add(body);
  const belly = part(new THREE.SphereGeometry(1.3, 12, 10), 0xe8d3ae, 0, 2.55, 0.15);
  belly.scale.set(0.78, 0.8, 1.45);
  g.add(belly);
  const neck = part(new THREE.CylinderGeometry(0.5, 0.78, 1.9, 10), 0xa8643a, 0, 4.15, 1.95);
  neck.rotation.x = -0.55;
  g.add(neck);
  const head = part(new THREE.SphereGeometry(0.72, 13, 11), 0xb5723f, 0, 5.05, 2.75);
  head.scale.set(0.82, 0.9, 1.25);
  g.add(head);
  const muzzle = part(new THREE.SphereGeometry(0.42, 10, 8), 0xe8d3ae, 0, 4.82, 3.55);
  g.add(muzzle);
  const nose = part(new THREE.SphereGeometry(0.2, 8, 7), 0x3a2c22, 0, 4.95, 3.92);
  g.add(nose);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x22242c }));
    eye.position.set(s * 0.42, 5.25, 3.25);
    g.add(eye);
    const ear = part(new THREE.ConeGeometry(0.3, 0.95, 8), 0xa8643a, s * 0.72, 5.45, 2.45);
    ear.rotation.z = -s * 0.9;
    g.add(ear);
    // Branching antler: main beam plus three tines, ember-lit tips.
    const antler = new THREE.Group();
    antler.position.set(s * 0.4, 5.65, 2.5);
    const beam = part(new THREE.CylinderGeometry(0.09, 0.16, 2.6, 7), 0xd9c8a8, s * 0.55, 1.15, -0.35);
    beam.rotation.z = -s * 0.42; beam.rotation.x = 0.28;
    antler.add(beam);
    for (let i = 0; i < 3; i++) {
      const tine = part(new THREE.CylinderGeometry(0.05, 0.1, 1.15 - i * 0.18, 6), 0xd9c8a8,
        s * (0.35 + i * 0.42), 0.75 + i * 0.62, -0.1 - i * 0.24);
      tine.rotation.z = -s * 0.25; tine.rotation.x = -0.5;
      antler.add(tine);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 7),
        new THREE.MeshBasicMaterial({ color: 0xffb84d }));
      tip.position.set(s * (0.5 + i * 0.42), 1.28 + i * 0.62, 0.18 - i * 0.24);
      antler.add(tip);
    }
    g.add(antler);
  }
  const legs = [];
  for (const [lx, lz] of [[-0.62, 1.55], [0.62, 1.55], [-0.62, -1.55], [0.62, -1.55]]) {
    const leg = new THREE.Group();
    leg.position.set(lx, 2.35, lz);
    const upper = part(new THREE.CylinderGeometry(0.3, 0.2, 1.6, 8), 0xa8643a, 0, -0.75, 0);
    const lower = part(new THREE.CylinderGeometry(0.17, 0.14, 1.35, 8), 0x8f5530, 0, -2.0, 0);
    const hoof = part(new THREE.BoxGeometry(0.36, 0.3, 0.5), 0x3a2c22, 0, -2.72, 0.08);
    leg.add(upper, lower, hoof);
    g.add(leg);
    legs.push(leg);
  }
  const tail = part(new THREE.ConeGeometry(0.34, 1.15, 8), 0xe8d3ae, 0, 3.5, -2.45);
  tail.rotation.x = 0.7;
  g.add(tail);
  const harness = part(new THREE.TorusGeometry(1.28, 0.16, 8, 18), 0xc23b2e, 0, 3.0, 1.35);
  harness.scale.set(0.85, 1, 1);
  g.add(harness);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8),
    new THREE.MeshPhongMaterial({ color: 0xf2b84b, shininess: 180 }));
  bell.position.set(0, 1.85, 1.5);
  g.add(bell);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { group: g, legs, phase: 0 };
}

export function animateStag(stag, dt, speed) {
  stag.phase += dt * (1.6 + Math.abs(speed) * 0.85);
  const amp = Math.min(1, Math.abs(speed) / 14) * 0.62;
  const s = Math.sin(stag.phase);
  stag.legs[0].rotation.x = s * amp;
  stag.legs[3].rotation.x = s * amp;
  stag.legs[1].rotation.x = -s * amp;
  stag.legs[2].rotation.x = -s * amp;
  stag.group.position.y = Math.abs(Math.cos(stag.phase)) * amp * 0.35;
}

// Dusk wolf: grey body, glowing amber eyes. Prowls its pack ground and
// lunges when the lantern-bearer strays close.
export function makeWolf() {
  const g = new THREE.Group();
  const body = part(new THREE.SphereGeometry(1.05, 12, 10), 0x5a606e, 0, 1.55, 0);
  body.scale.set(0.78, 0.85, 1.5);
  g.add(body);
  const head = part(new THREE.SphereGeometry(0.58, 11, 9), 0x666e7e, 0, 2.15, 1.55);
  g.add(head);
  const snout = part(new THREE.ConeGeometry(0.34, 1.0, 8), 0x4c525f, 0, 1.98, 2.25);
  snout.rotation.x = Math.PI / 2;
  g.add(snout);
  for (const s of [-1, 1]) {
    const ear = part(new THREE.ConeGeometry(0.22, 0.62, 7), 0x4c525f, s * 0.34, 2.78, 1.4);
    g.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffb84d }));
    eye.position.set(s * 0.26, 2.3, 2.02);
    g.add(eye);
  }
  const legs = [];
  for (const [lx, lz] of [[-0.42, 0.95], [0.42, 0.95], [-0.42, -0.95], [0.42, -0.95]]) {
    const leg = new THREE.Group();
    leg.position.set(lx, 1.15, lz);
    leg.add(part(new THREE.CylinderGeometry(0.17, 0.13, 1.25, 7), 0x4c525f, 0, -0.58, 0));
    g.add(leg);
    legs.push(leg);
  }
  const tail = part(new THREE.ConeGeometry(0.3, 1.5, 8), 0x666e7e, 0, 1.9, -1.75);
  tail.rotation.x = -0.9;
  g.add(tail);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { group: g, legs, phase: Math.random() * 6, hp: 3, state: 'prowl', vx: 0, vz: 0, cooldown: 0 };
}

export function animateWolf(w, dt, speed) {
  w.phase += dt * (2.4 + speed * 1.3);
  const amp = Math.min(1, speed / 8) * 0.7;
  const s = Math.sin(w.phase);
  w.legs[0].rotation.x = s * amp; w.legs[3].rotation.x = s * amp;
  w.legs[1].rotation.x = -s * amp; w.legs[2].rotation.x = -s * amp;
}

// Birds: two triangles and a body, wheeling over the lake and castle.
export function makeBirds(scene, count = 22) {
  const birds = [];
  const mat = new THREE.MeshBasicMaterial({ color: 0x2e3542, side: THREE.DoubleSide });
  for (let i = 0; i < count; i++) {
    const b = new THREE.Group();
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.85), mat);
      wing.position.x = s * 1.3;
      const pivot = new THREE.Group();
      pivot.add(wing);
      b.add(pivot);
      if (s < 0) b.userData.wingL = pivot; else b.userData.wingR = pivot;
    }
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 7), mat);
    body.scale.set(0.8, 0.8, 1.9);
    b.add(body);
    b.userData.orbit = {
      cx: [138, -142, 0][i % 3], cz: [44, -142, 40][i % 3],
      r: 42 + Math.random() * 55, h: 52 + Math.random() * 34,
      speed: 0.05 + Math.random() * 0.05, phase: Math.random() * Math.PI * 2,
    };
    scene.add(b);
    birds.push(b);
  }
  return birds;
}

export function animateBirds(birds, t) {
  for (const b of birds) {
    const o = b.userData.orbit;
    const a = o.phase + t * o.speed;
    b.position.set(o.cx + Math.cos(a) * o.r, o.h + Math.sin(t * 0.7 + o.phase) * 3, o.cz + Math.sin(a) * o.r);
    b.rotation.y = -a;
    const flap = Math.sin(t * 9 + o.phase * 7) * 0.65;
    b.userData.wingL.rotation.z = flap;
    b.userData.wingR.rotation.z = -flap;
  }
}
