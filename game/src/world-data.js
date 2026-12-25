// world-data.js — every named place, road and quest beat in Embervale.
// One source of truth: terrain flattening, map drawing, quest markers and
// compass labels all read these tables, so the map always matches the world.

export const WORLD = { size: 560, bound: 258 };

export const LANDMARKS = [
  { id: 'village',    name: 'Lanternfall Village', x: 0,    z: 82,   icon: '🏠', label: 'Lanternfall' },
  { id: 'windmill',   name: 'Windmill Hill',       x: -98,  z: 8,    icon: '🌀', label: 'Windmill' },
  { id: 'bridge',     name: 'Ember Bridge',        x: 14,   z: -18,  icon: '🌉', label: 'Ember Bridge' },
  { id: 'arch',       name: 'The Stone Arch',      x: 64,   z: -74,  icon: '⛩', label: 'Stone Arch' },
  { id: 'lake',       name: 'Mirror Lake',         x: 138,  z: 44,   icon: '💧', label: 'Mirror Lake' },
  { id: 'lighthouse', name: 'Beacon Lighthouse',   x: 152,  z: -152, icon: '🗼', label: 'Lighthouse' },
  { id: 'castle',     name: 'Castle Emberfall',    x: -142, z: -142, icon: '🏰', label: 'Castle Ruin' },
  { id: 'grove',      name: 'Whisper Grove',       x: -70,  z: 150,  icon: '🌲', label: 'Whisper Grove' },
  { id: 'falls',      name: 'Silver Falls',        x: 196,  z: -60,  icon: '🌊', label: 'Silver Falls' },
];

// The Lantern Road: one golden route the player can walk end to end,
// with two spurs. Roads are drawn as ribbons that hug the terrain.
export const ROADS = [
  { name: 'Lantern Road', width: 7, points: [[0,196],[2,150],[0,112],[0,82],[4,48],[10,12],[14,-18],[26,-46],[64,-74],[104,-108],[152,-152]] },
  { name: 'Windmill Spur', width: 5, points: [[4,48],[-34,34],[-68,18],[-98,8]] },
  { name: 'Castle Spur', width: 5, points: [[26,-46],[-30,-72],[-86,-108],[-142,-142]] },
  { name: 'Lake Spur', width: 5, points: [[4,48],[52,52],[98,48],[128,44]] },
];

export const HOUSES = [
  // x, z, facing (radians), wall colour, roof colour, scale
  [-16, 70, 0.5, 0xf3e2c2, 0xb5502e, 1.15], [16, 68, -0.5, 0xf7ead0, 0x8c4a2f, 1.0],
  [-22, 92, 1.2, 0xeed9b8, 0xa03d2a, 0.95], [22, 94, -1.1, 0xf3e2c2, 0xc05a30, 1.2],
  [-13, 46, 0.2, 0xf7ead0, 0x7d5a34, 0.9],  [15, 44, -0.3, 0xeed9b8, 0xb5502e, 1.05],
  [-30, 78, 1.5, 0xf3e2c2, 0x8c4a2f, 0.85], [31, 80, -1.5, 0xf7ead0, 0xa03d2a, 0.9],
  [58, 58, -0.8, 0xf3e2c2, 0xb5502e, 0.9],  [-58, 30, 0.9, 0xeed9b8, 0x7d5a34, 0.85],
  [112, 30, -1.2, 0xf7ead0, 0xc05a30, 0.95], [-120, -96, 0.7, 0xe8dcc4, 0x6b5a4a, 0.9],
];

export const NPCS = [
  { id: 'maren', name: 'Elder Maren', role: 'Village elder', x: 3, z: 76, cloak: 0x7a3b5e, hat: 0x4a2a44, wander: 7 },
  { id: 'tobin', name: 'Tobin the Carter', role: 'Cart driver', x: 9, z: 104, cloak: 0x3f6b4f, hat: 0x8a6a35, wander: 5 },
  { id: 'sella', name: 'Sella', role: 'Herbalist', x: -14, z: 60, cloak: 0x2e7d8c, hat: 0xd9b45c, wander: 9 },
  { id: ' Bram'.trim(), name: 'Bram', role: 'Windmill keeper', x: -92, z: 14, cloak: 0xa8642c, hat: 0x5c4630, wander: 8 },
  { id: 'wren', name: 'Wren', role: 'Lighthouse keeper', x: 146, z: -146, cloak: 0x35507a, hat: 0xc23b2e, wander: 6 },
  { id: 'pip', name: 'Pip', role: 'Fisher kid', x: 122, z: 52, cloak: 0xc2a13b, hat: 0x3f6b4f, wander: 10 },
];

export const BEACONS = [
  { id: 'beacon-windmill', name: 'Windmill Beacon', x: -106, z: -2 },
  { id: 'beacon-arch', name: 'Arch Beacon', x: 72, z: -82 },
  { id: 'beacon-light', name: 'Lighthouse Beacon', x: 152, z: -152 },
];

export const SHARD_SPOTS = [
  [6, 34], [-40, 26], [18, -34], [48, -60], [92, -96], [-72, -88], [116, 40], [-108, -4],
];

export const HERB_SPOTS = [
  [-10, 56], [26, 60], [-46, 96], [70, 30], [120, 66], [-84, 44], [40, -28], [-30, -60],
];

export const WOLF_PACKS = [
  { x: -52, z: -52, n: 3 }, { x: 88, z: -52, n: 3 }, { x: -118, z: -118, n: 2 }, { x: 60, z: 118, n: 2 },
];

export const QUESTS = [
  { title: 'The Dimming', text: 'Speak with Elder Maren in Lanternfall village.', target: { x: 3, z: 76, name: 'Elder Maren' } },
  { title: 'Embers on the Road', text: 'Gather 5 ember shards scattered along the Lantern Road.', target: { x: 18, z: -34, name: 'Ember shards' } },
  { title: 'Three Beacons', text: 'Carry the embers out and relight the three beacons: Windmill, Stone Arch, Lighthouse.', target: { x: -106, z: -2, name: 'Windmill Beacon' } },
  { title: 'The Road Home', text: 'Return to Elder Maren and tell her the valley burns bright again.', target: { x: 3, z: 76, name: 'Elder Maren' } },
  { title: 'Keeper of the Lantern Roads', text: 'The valley is lit. Roam free: ride the cart, fish Mirror Lake, climb to Castle Emberfall.', target: null },
];
