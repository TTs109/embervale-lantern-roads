// terrain.js — the valley itself: heightfield, river, lake, roads, sky.
// heightAt() is analytic and shared by rendering, physics, roads and the
// map, so feet, wheels and ribbons all agree on where the ground is.

import { LANDMARKS, ROADS, WORLD } from './world-data.js';

const THREE = window.THREE;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const gauss = (x, z, cx, cz, r) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));

// Flattened pads under the places people built, raised shoulders for the
// two hilltop landmarks, a carved river and a sunken lake.
const PADS = [
  { x: 0, z: 82, r: 52, h: 2.2 },      // Lanternfall village green
  { x: -98, z: 8, r: 34, h: 13 },      // Windmill Hill
  { x: 152, z: -152, r: 40, h: 17 },   // Lighthouse headland
  { x: -142, z: -142, r: 44, h: 15 },  // Castle Emberfall
  { x: 64, z: -74, r: 30, h: 7 },      // Stone Arch
  { x: 0, z: 190, r: 40, h: 3 },       // southern gate meadow (spawn)
];

export function riverCenterZ(x) { return -18 + Math.sin(x * 0.012) * 14 + Math.sin(x * 0.03) * 4; }

export function heightAt(x, z) {
  let h = 3.2
    + Math.sin(x * 0.016) * Math.cos(z * 0.014) * 4.6
    + Math.sin(x * 0.045 + 1.7) * Math.sin(z * 0.038) * 1.7
    + Math.sin((x + z) * 0.008) * 3.4;
  // Mountain rim: the valley wall that makes it feel enclosed and vast.
  const d = Math.max(Math.abs(x), Math.abs(z));
  h += smooth(196, 272, d) ** 1.6 * 62;
  h += gauss(x, z, -210, -190, 90) * 34 + gauss(x, z, 215, -175, 85) * 30
     + gauss(x, z, -225, 60, 80) * 24 + gauss(x, z, 225, 130, 90) * 22;
  // River carve (east–west, crossed by Ember Bridge) and Mirror Lake bowl.
  const rd = Math.abs(z - riverCenterZ(x));
  h -= smooth(17, 3, rd) * 6.5;
  h -= gauss(x, z, 138, 44, 46) * 7.5;
  h += gauss(x, z, 196, -60, 34) * 16; // Silver Falls cliff
  for (const p of PADS) {
    const t = gauss(x, z, p.x, p.z, p.r);
    h = h * (1 - t * 0.92) + p.h * (t * 0.92);
  }
  return h;
}

export const WATER_Y = 0.4;

function groundColour(x, z, h) {
  const n = Math.sin(x * 0.35) * Math.sin(z * 0.31) * 0.5 + Math.sin(x * 0.07 + z * 0.05) * 0.5;
  const c = new THREE.Color();
  if (h < WATER_Y + 0.7) c.setHex(0xd9c08a);                        // sandy shore
  else if (h > 47) c.setHex(0xe8ecf2);                              // snow caps
  else if (h > 26) c.setHex(0x8d8fa3);                              // bare rock
  else if (h > 13) c.setHex(0x7fae56);                              // high meadow
  else c.setHex(0x5da24e);                                          // valley grass
  c.offsetHSL(0, 0, n * 0.028);
  // Dry golden patches, the Embervale signature.
  const dry = gauss(x, z, -40, 120, 70) + gauss(x, z, 90, -20, 60);
  if (dry > 0.45 && h < 14) c.lerp(new THREE.Color(0xc9a94e), clamp(dry - 0.4, 0, 0.55));
  return c;
}

export function buildTerrain(scene) {
  const seg = 168, size = WORLD.size;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colours = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    const c = groundColour(x, z, h);
    colours.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  ground.receiveShadow = true;
  scene.add(ground);
  return ground;
}

export function buildWater(scene) {
  const mat = new THREE.MeshPhongMaterial({
    color: 0x2e8fb8, transparent: true, opacity: 0.78, shininess: 220,
    specular: 0xbfeaff,
  });
  const lake = new THREE.Mesh(new THREE.CircleGeometry(52, 40), mat);
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(138, WATER_Y, 44);
  scene.add(lake);
  // River: a ribbon following the carved channel.
  const pts = [];
  for (let x = -272; x <= 272; x += 8) pts.push(new THREE.Vector3(x, WATER_Y, riverCenterZ(x)));
  const river = ribbon(pts, 15, mat, 0);
  scene.add(river);
  return { lake, river, mat };
}

// A flat ribbon through points, lifted `lift` above the terrain (or at a
// fixed height when lift is null). Used for roads and the river surface.
export function ribbon(points, width, material, lift = 0.14) {
  const verts = [], idx = [];
  points.forEach((p, i) => {
    const q = points[Math.min(i + 1, points.length - 1)];
    const o = points[Math.max(i - 1, 0)];
    let dx = q.x - o.x, dz = q.z - o.z;
    const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
    const px = -dz * width / 2, pz = dx * width / 2;
    for (const s of [-1, 1]) {
      const x = p.x + px * s, z = p.z + pz * s;
      verts.push(x, lift === null ? p.y : heightAt(x, z) + lift, z);
    }
    if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

function catmull(points, samplesPerSpan = 14) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  return curve.getPoints(points.length * samplesPerSpan);
}

export function buildRoads(scene) {
  const dirt = new THREE.MeshLambertMaterial({ color: 0xc7a468 });
  const edge = new THREE.MeshLambertMaterial({ color: 0xa8834f });
  for (const road of ROADS) {
    const pts = catmull(road.points);
    scene.add(ribbon(pts, road.width + 1.6, edge, 0.09));
    scene.add(ribbon(pts, road.width, dirt, 0.16));
  }
  // The golden quest route: a glowing dashed line down the Lantern Road,
  // visible from the first screenshot and honest about where to go.
  const main = catmull(ROADS[0].points, 10);
  const glowPts = main.map(p => new THREE.Vector3(p.x, heightAt(p.x, p.z) + 0.55, p.z));
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(glowPts),
    new THREE.LineDashedMaterial({ color: 0xffc44d, dashSize: 3.2, gapSize: 2.4, transparent: true, opacity: 0.95 }),
  );
  line.computeLineDistances();
  scene.add(line);
  return line;
}

// Sky dome, sun, moon, stars and drifting clouds; setTimeOfDay lerps the
// whole rig between golden hour and lantern-lit night.
export function buildSky(scene) {
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x2f6fc4) },
      mid: { value: new THREE.Color(0x9fc8e8) },
      low: { value: new THREE.Color(0xffd9a3) },
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 low;
      void main(){ float h = normalize(vP).y;
        vec3 c = h > 0.18 ? mix(mid, top, smoothstep(0.18, 0.65, h)) : mix(low, mid, smoothstep(-0.08, 0.18, h));
        gl_FragColor = vec4(c, 1.0); }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(760, 24, 14), skyMat));

  const sun = new THREE.DirectionalLight(0xffd9a3, 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -95; sun.shadow.camera.right = 95;
  sun.shadow.camera.top = 95; sun.shadow.camera.bottom = -95;
  sun.shadow.camera.far = 520; sun.shadow.bias = -0.0006;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xbfe0ff, 0x6a7a4a, 0.85);
  scene.add(hemi);
  const amb = new THREE.AmbientLight(0xffe8c8, 0.28);
  scene.add(amb);
  scene.fog = new THREE.Fog(0xd8c9a8, 280, 820);

  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(17, 18, 18),
    new THREE.MeshBasicMaterial({ color: 0xffe9a8, fog: false }));
  scene.add(sunBall);
  const moonBall = new THREE.Mesh(new THREE.SphereGeometry(11, 18, 18),
    new THREE.MeshBasicMaterial({ color: 0xe8eeff, fog: false, transparent: true, opacity: 0 }));
  scene.add(moonBall);

  const starGeo = new THREE.BufferGeometry();
  const starPos = [];
  for (let i = 0; i < 900; i++) {
    const a = Math.random() * Math.PI * 2, e = Math.acos(Math.random() * 0.92);
    starPos.push(Math.cos(a) * Math.sin(e) * 720, Math.cos(e) * 720 + 30, Math.sin(a) * Math.sin(e) * 720);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
    color: 0xffffff, size: 2.1, sizeAttenuation: false, transparent: true, opacity: 0, fog: false,
  }));
  scene.add(stars);

  const clouds = new THREE.Group();
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.88, fog: false });
  for (let i = 0; i < 26; i++) {
    const cloud = new THREE.Group();
    const puffs = 3 + Math.floor(Math.random() * 3);
    for (let j = 0; j < puffs; j++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(9 + Math.random() * 11, 10, 8), cloudMat);
      s.position.set(j * 13 - puffs * 6, Math.random() * 4, Math.random() * 9 - 4);
      s.scale.y = 0.42;
      cloud.add(s);
    }
    cloud.position.set(Math.random() * 760 - 380, 118 + Math.random() * 46, Math.random() * 760 - 380);
    clouds.add(cloud);
  }
  scene.add(clouds);
  return { skyMat, sun, hemi, amb, sunBall, moonBall, stars, clouds };
}

const DAY = {
  top: new THREE.Color(0x2f6fc4), mid: new THREE.Color(0x9fc8e8), low: new THREE.Color(0xffd9a3),
  fog: new THREE.Color(0xd8c9a8), sun: new THREE.Color(0xffd9a3), sunI: 2.5, hemiI: 0.85, ambI: 0.28,
};
const NIGHT = {
  top: new THREE.Color(0x0a1430), mid: new THREE.Color(0x1c2c52), low: new THREE.Color(0x3a3a5e),
  fog: new THREE.Color(0x16203c), sun: new THREE.Color(0x9db8ff), sunI: 0.55, hemiI: 0.3, ambI: 0.14,
};

// t: 0 = golden hour, 1 = full night. Returns the lantern glow factor.
export function setTimeOfDay(rig, scene, t, focus) {
  const mixC = (a, b) => a.clone().lerp(b, t);
  rig.skyMat.uniforms.top.value = mixC(DAY.top, NIGHT.top);
  rig.skyMat.uniforms.mid.value = mixC(DAY.mid, NIGHT.mid);
  rig.skyMat.uniforms.low.value = mixC(DAY.low, NIGHT.low);
  scene.fog.color = mixC(DAY.fog, NIGHT.fog);
  rig.sun.color = mixC(DAY.sun, NIGHT.sun);
  rig.sun.intensity = DAY.sunI + (NIGHT.sunI - DAY.sunI) * t;
  rig.hemi.intensity = DAY.hemiI + (NIGHT.hemiI - DAY.hemiI) * t;
  rig.amb.intensity = DAY.ambI + (NIGHT.ambI - DAY.ambI) * t;
  const ang = 0.62 + t * 2.5; // sun sinks west, moon rises east
  const sx = Math.cos(ang) * 420, sy = Math.sin(ang) * 330 + 26, sz = -150;
  rig.sun.position.set(focus.x + sx * 0.55, Math.max(sy, 60), focus.z + sz * 0.55);
  rig.sun.target.position.copy(focus);
  rig.sunBall.position.set(focus.x + sx, sy, focus.z + sz);
  rig.sunBall.material.opacity = 1 - t;
  rig.sunBall.material.transparent = true;
  rig.moonBall.position.set(focus.x - sx * 0.8, 240 + t * 90, focus.z - 190);
  rig.moonBall.material.opacity = t;
  rig.stars.material.opacity = t * 0.95;
  return 0.35 + t * 0.65; // lanterns always glow a little at golden hour
}

export function landmarkAt(id) { return LANDMARKS.find(l => l.id === id); }
