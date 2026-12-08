// table.js — the geometry of the NEON NIGHTS table.
// Everything is plain data: wall segments, bumper spots, ramp paths,
// drop targets, rollover stars, flipper pivots and the drain.
// Canvas is 760 x 940, y points down. Angles are radians, measured
// from the +x axis, positive clockwise (screen coordinates).
export const TABLE_W = 760;
export const TABLE_H = 940;
export const DRAIN_Y = 928;

// Points along an elliptical arc, as wall segments. Used for the
// rounded top of the table so the ball can roll around the curve.
export function arcSegments(cx, cy, rx, ry, a0, a1, count, restitution = 0.3) {
  const segments = [];
  let prev = null;
  for (let i = 0; i <= count; i += 1) {
    const a = a0 + ((a1 - a0) * i) / count;
    const point = { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) };
    if (prev) {
      segments.push({ x1: prev.x, y1: prev.y, x2: point.x, y2: point.y, restitution });
    }
    prev = point;
  }
  return segments;
}

// The fixed walls: top arc, side walls, plunger-lane divider and the
// two lower return lanes that guide the ball back to the flippers.
export function buildWalls() {
  const walls = [];

  // Rounded top: ellipse centre (380, 150), from the left wall over
  // the top to the right wall. Angles run PI -> 2*PI (upper half).
  walls.push(...arcSegments(380, 150, 330, 110, Math.PI, 2 * Math.PI, 18));

  // Side walls.
  walls.push({ x1: 50, y1: 150, x2: 50, y2: 760, restitution: 0.3 });
  walls.push({ x1: 710, y1: 150, x2: 710, y2: 760, restitution: 0.3 });

  // Plunger lane divider: keeps the lane separate from the playfield
  // below the top arc, so a launched ball can only leave over the top.
  walls.push({ x1: 660, y1: 150, x2: 660, y2: 740, restitution: 0.3 });

  // Lower return lanes: diagonals that roll the ball to the flippers.
  // The right one starts at the plunger-lane divider (x=660), NOT at
  // the right wall: starting it at the wall would lay it straight
  // across the plunger lane and block every launch.
  walls.push({ x1: 50, y1: 760, x2: 255, y2: 848, restitution: 0.25 });
  walls.push({ x1: 660, y1: 760, x2: 505, y2: 848, restitution: 0.25 });

  return walls;
}

// Slingshot wedges above the flippers: two faces each, the outer face
// kicks the ball back into play. There is deliberately NO back face:
// a closing segment would form a pocket with the return lane below
// it, and a ball could wedge in there forever (found by playtest:
// a ball sat at (157, 792) for 200 s farming slingshot points).
export function buildSlingshots() {
  return [
    {
      side: 'left',
      segments: [
        { x1: 170, y1: 700, x2: 250, y2: 750, restitution: 0.6 },
        { x1: 250, y1: 750, x2: 170, y2: 760, restitution: 0.6 },
      ],
      points: [
        { x: 170, y: 700 },
        { x: 250, y: 750 },
        { x: 170, y: 760 },
      ],
    },
    {
      side: 'right',
      segments: [
        { x1: 590, y1: 700, x2: 510, y2: 750, restitution: 0.6 },
        { x1: 510, y1: 750, x2: 590, y2: 760, restitution: 0.6 },
      ],
      points: [
        { x: 590, y: 700 },
        { x: 510, y: 750 },
        { x: 590, y: 760 },
      ],
    },
  ];
}

// The plunger lane: the ball waits here and is launched up the lane.
export const PLUNGER = {
  x: 685,
  restY: 878,
  laneLeft: 660,
  laneRight: 710,
  minPower: 950,
  maxPower: 2150,
};

// Flipper pivots and swing. Rest angle points down-inwards, active
// angle points up-inwards; the flipper snaps between them.
export const FLIPPER_DEFS = {
  left: {
    side: 'left',
    pivot: { x: 270, y: 852 },
    length: 100,
    restAngle: (32 * Math.PI) / 180,
    activeAngle: (-28 * Math.PI) / 180,
  },
  right: {
    side: 'right',
    pivot: { x: 490, y: 852 },
    length: 100,
    restAngle: (148 * Math.PI) / 180,
    activeAngle: (208 * Math.PI) / 180,
  },
};

// The three pop bumpers.
export const BUMPER_DEFS = [
  { id: 'bumper-top', x: 380, y: 185, r: 30 },
  { id: 'bumper-left', x: 270, y: 290, r: 30 },
  { id: 'bumper-right', x: 490, y: 290, r: 30 },
];

// Rollover stars across the top: light all three for a bonus.
export const ROLLOVER_DEFS = [
  { id: 'roll-a', x: 230, y: 150, r: 16 },
  { id: 'roll-b', x: 380, y: 128, r: 16 },
  { id: 'roll-c', x: 530, y: 150, r: 16 },
];

// The four drop targets spelling N-E-O-N, mid-table.
export const TARGET_DEFS = [
  { id: 'target-n', letter: 'N', x: 250, y: 540 },
  { id: 'target-e', letter: 'E', x: 320, y: 540 },
  { id: 'target-o', letter: 'O', x: 440, y: 540 },
  { id: 'target-n2', letter: 'N', x: 510, y: 540 },
];
export const TARGET_W = 46;
export const TARGET_H = 24;

// Ramp paths: the ball is carried along the polyline when it enters
// a ramp gate moving up fast enough. Each path ends above the bumpers
// so the released ball drops back into play.
export const RAMP_DEFS = [
  {
    id: 'ramp-left',
    gate: { x: 150, y: 470, r: 26 },
    points: [
      { x: 150, y: 470 },
      { x: 118, y: 380 },
      { x: 108, y: 260 },
      { x: 150, y: 150 },
      { x: 260, y: 98 },
      { x: 380, y: 88 },
      { x: 430, y: 108 },
    ],
    releaseVelocity: { x: 320, y: 260 },
  },
  {
    id: 'ramp-right',
    gate: { x: 610, y: 470, r: 26 },
    points: [
      { x: 610, y: 470 },
      { x: 642, y: 380 },
      { x: 652, y: 260 },
      { x: 610, y: 150 },
      { x: 500, y: 98 },
      { x: 380, y: 88 },
      { x: 330, y: 108 },
    ],
    releaseVelocity: { x: -320, y: 260 },
  },
];

// The skill-shot gate: a full-power launch that reaches this sensor
// before touching anything else scores the skill shot.
export const SKILL_GATE = { x: 180, y: 140, r: 42 };
