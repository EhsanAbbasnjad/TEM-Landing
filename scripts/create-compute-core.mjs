import { writeFile } from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// GLTFExporter uses FileReader to assemble the binary in the browser.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
};

const model = new THREE.Scene();
model.name = 'TEM compute module';
const surfaces = new Map();

function finish(name, color, metalness, roughness, emissive = 0x000000) {
  const material = new THREE.MeshStandardMaterial({ name, color, metalness, roughness, emissive });
  surfaces.set(material, []);
  return material;
}

const housing = finish('Graphite housing', 0x102028, .52, .43);
const anodized = finish('Blue anodized aluminum', 0x2a4d64, .77, .31);
const steel = finish('Brushed nickel', 0x698595, .77, .28);
const board = finish('Midnight solder mask', 0x081b27, .33, .45);
const mask = finish('Solder mask markings', 0x346071, .35, .50);
const terminal = finish('Satin terminals', 0x2f7290, .66, .32);
const ceramic = finish('Ceramic package', 0x152634, .18, .38);
const silicon = finish('Sapphire die', 0x16416a, .62, .29, 0x062442);
const routing = finish('Cyan traces', 0x1d6b8c, .57, .41, 0x061d29);
const emitter = finish('Optical ports', 0x54c8e8, .36, .30, 0x2398c6);

function register(material, geometry, x, y, z) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  flat.deleteAttribute('uv');
  flat.translate(x, y, z);
  surfaces.get(material).push(flat);
}

function block(material, width, height, depth, x, y, z) {
  register(material, new THREE.BoxGeometry(width, height, depth), x, y, z);
}

function plate(material, width, height, cut, depth, z, bevel = .008) {
  const x = width / 2;
  const y = height / 2;
  const shape = new THREE.Shape(
    [[-x + cut, -y], [x - cut, -y], [x, -y + cut], [x, y - cut], [x - cut, y], [-x + cut, y], [-x, y - cut], [-x, -y + cut]]
      .map(([px, py]) => new THREE.Vector2(px, py))
  );
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1
  });
  register(material, geometry, 0, 0, z);
}

function disc(material, radius, depth, x, y, z, sides = 12) {
  const geometry = new THREE.CylinderGeometry(radius, radius, depth, sides);
  geometry.rotateX(Math.PI / 2);
  register(material, geometry, x, y, z);
}

function trace(material, vertices, z, width) {
  for (let i = 1; i < vertices.length; i++) {
    const [x0, y0] = vertices[i - 1];
    const [x1, y1] = vertices[i];
    const length = Math.hypot(x1 - x0, y1 - y0);
    const geometry = new THREE.PlaneGeometry(length + width, width);
    geometry.rotateZ(Math.atan2(y1 - y0, x1 - x0));
    register(material, geometry, (x0 + x1) / 2, (y0 + y1) / 2, z);
  }
}

// Stacked PCB and enclosure with recessed cooling fins and a connector at the front.
plate(housing, 2.03, 1.49, .15, .108, -.204, .028);
plate(anodized, 2.01, 1.47, .148, .023, -.089, .014);
plate(board, 1.965, 1.42, .14, .044, -.06, .009);
block(housing, 1.17, .08, .069, 0, -.73, -.141);
block(steel, 1.11, .047, .012, 0, -.775, -.121);
block(ceramic, 1.058, .009, .034, 0, -.78, -.126);

for (let pin = -15; pin <= 15; pin++) {
  block(terminal, .013, .010, .013, pin * .032, -.786, -.123);
}
for (const x of [-.810, -.755, -.700]) {
  block(terminal, .036, .015, .034, x, -.721, -.118);
  block(emitter, .020, .008, .016, x, -.730, -.117);
}

for (const side of [-1, 1]) {
  for (let fin = -8; fin <= 8; fin++) {
    block(anodized, .050, .010, .071, side * 1.011, fin * .060, -.143);
  }
  for (const y of [-.54, .54]) {
    disc(anodized, .067, .015, side * .843, y, -.009);
    disc(housing, .047, .005, side * .843, y, .000);
    disc(steel, .035, .006, side * .843, y, .004);
    trace(ceramic, [[side * .843 - .014, y - .010], [side * .843 + .014, y + .010]], .0075, .006);
  }
}

// The silicon die is recessed in a metal package with exposed perimeter contacts.
plate(ceramic, .99, .82, .061, .073, -.005, .012);
plate(anodized, .858, .693, .059, .037, .081, .012);
plate(housing, .772, .610, .053, .012, .130, .006);
plate(silicon, .713, .550, .047, .015, .147, .007);

for (const side of [-1, 1]) {
  for (let pin = -8; pin <= 8; pin++) {
    block(steel, .068, .013, .013, side * .487, pin * .042, .027);
    block(steel, .013, .068, .013, pin * .047, side * .401, .027);
  }

  for (let lane = -5; lane <= 5; lane++) {
    const inner = lane * .053;
    const outer = lane * .071;
    const endpoint = .768 + (Math.abs(lane) % 3) * .043;
    trace(routing, [[side * .516, inner], [side * .59, inner],
      [side * (.59 + Math.abs(outer - inner)), outer], [side * endpoint, outer]], -.006, .006);
    disc(terminal, .009, .003, side * endpoint, outer, -.005, 6);
  }

  for (let lane = -6; lane <= 6; lane++) {
    const x = lane * .056;
    const y = side * (.56 + (Math.abs(lane) % 4) * .026);
    trace(routing, [[x, side * .430], [x, side * .485], [x * 1.15, side * .512], [x * 1.15, y]], -.006, .005);
    disc(terminal, .007, .003, x * 1.15, y, -.005, 6);
  }

  for (let i = 0; i < 6; i++) {
    const x = side * (.501 + i * .041);
    block(steel, .033, .037, .010, x, side * .526, -.007);
    block(i % 3 ? ceramic : terminal, .014, .037, .014, x, side * .526, .000);
  }
  block(ceramic, .126, .105, .035, side * .691, -side * .480, .005);
  for (let contact = -2; contact <= 2; contact++) {
    block(steel, .011, .134, .011, side * .691 + contact * .021, -side * .480, -.006);
  }
  trace(mask, [[side * .862, -.400], [side * .925, -.337], [side * .925, .337], [side * .862, .400]], -.006, .006);
}

const dieFace = .1695;
for (const side of [-1, 1]) {
  trace(terminal, [[-.301, side * .190], [-.301, side * .220], [-.271, side * .241],
    [.271, side * .241], [.301, side * .220], [.301, side * .190]], dieFace, .006);
  for (let lane = 0; lane < 7; lane++) {
    const y = -.107 + lane * .035;
    for (const half of [-1, 1]) {
      trace(lane % 3 ? routing : terminal, [[side * .072, y + half * .007], [side * .253, y + half * .007]],
        dieFace, .004);
    }
    trace(routing, [[side * .253, y - .007], [side * .268, y], [side * .253, y + .007]], dieFace, .005);
  }
}

trace(terminal, [[0, -.193], [0, .138]], dieFace, .006);
for (let i = 0; i < 3; i++) {
  const x = (i - 1) * .203;
  const port = new THREE.Object3D();
  port.name = ['signal-left', 'signal-center', 'signal-right'][i];
  port.position.set(x, .155, .201);
  model.add(port);
  disc(steel, .034, .013, x, .155, .176);
  disc(emitter, .020, .011, x, .155, .185);
  trace(emitter, [[x - .021, -.192], [x + .021, -.192]], dieFace, .005);
}

for (const [material, geometries] of surfaces) {
  const mesh = new THREE.Mesh(mergeVertices(mergeGeometries(geometries)), material);
  mesh.name = material.name;
  model.add(mesh);
}

const binary = await new GLTFExporter().parseAsync(model, { binary: true });
await writeFile(new URL('../public/art/tem-compute-core.glb', import.meta.url), Buffer.from(binary));
