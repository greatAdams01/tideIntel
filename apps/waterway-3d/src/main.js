import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---------------------------------------------------------------- geography
// Must match pipeline/study_area.py; the pipeline writes the mask in this bbox.
const LAT_MIN = 5.30, LAT_MAX = 5.70;
const LON_MIN = 5.50, LON_MAX = 6.00;
const M_PER_DEG = 111320;

const W = (LON_MAX - LON_MIN) * M_PER_DEG * Math.cos((LAT_MIN + LAT_MAX) / 2 * Math.PI / 180) / 1000;
const D = (LAT_MAX - LAT_MIN) * M_PER_DEG / 1000;
const HALF_W = W / 2, HALF_D = D / 2;
const VSCALE = 0.05;          // scene units per metre of elevation (50x vertical exaggeration)
const WATER_LEVEL_M = 1.2;    // river surface height above datum
const CARVE_TO_M = -7.0;      // channel bed depth below the water surface
const BASE_Y = -2.6;          // bottom of the model plinth

// public/data/ in the repo; Vite serves it at /data/ in dev and copies it to
// dist/data/ on build, so this works from a subpath deployment too.
const DATA = `${import.meta.env.BASE_URL}data/`;

// ---------------------------------------------------------------- scene
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0b171c, 90, 210);

const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 900);
const HOME_POS = new THREE.Vector3(-6, 39, 46);
const HOME_TARGET = new THREE.Vector3(0, -0.2, 1);
camera.position.copy(HOME_POS);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(HOME_TARGET);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 6;
controls.maxDistance = 190;
controls.maxPolarAngle = Math.PI / 2.06;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.22;
renderer.domElement.addEventListener('pointerdown', () => { controls.autoRotate = false; });

// sky gradient
{
  const sky = document.createElement('canvas');
  sky.width = 2; sky.height = 256;
  const ctx = sky.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0.0, '#173945');
  gradient.addColorStop(0.45, '#0e2229');
  gradient.addColorStop(1.0, '#070f13');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 2, 256);
  const tex = new THREE.CanvasTexture(sky);
  tex.colorSpace = THREE.SRGBColorSpace;
  scene.background = tex;
}

scene.add(new THREE.HemisphereLight(0xbfe2ea, 0x1b2a20, 0.72));
const sun = new THREE.DirectionalLight(0xffeccf, 2.1);
sun.position.set(-38, 52, 26);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -46;
sun.shadow.camera.right = 46;
sun.shadow.camera.top = 40;
sun.shadow.camera.bottom = -40;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 150;
sun.shadow.bias = -0.0007;
sun.shadow.normalBias = 0.02;
scene.add(sun);

// ---------------------------------------------------------------- data
const getJSON = path => fetch(path).then(r => {
  if (!r.ok) throw new Error(`${path} (${r.status})`);
  return r.json();
});
const loadImage = src => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error(`${src} is not an image`));
  img.src = src;
});

let dem, maskImg, labels;
try {
  [dem, maskImg, labels] = await Promise.all([
    getJSON(`${DATA}elevation_data.json`),
    loadImage(`${DATA}water_mask.png`),
    getJSON(`${DATA}labels.json`),
  ]);
} catch (err) {
  document.querySelector('#loading').innerHTML =
    `<div class="err">Could not load the delta data: ${err.message}<br>` +
    'If the files are missing, rebuild them with <code>py -3 pipeline/build.py</code>.</div>';
  throw err;
}

// The mask is north-up and bbox-exact: u runs west→east, v runs south→north.
const MW = maskImg.width, MH = maskImg.height;
const maskCanvas = Object.assign(document.createElement('canvas'), { width: MW, height: MH });
const maskCtx = maskCanvas.getContext('2d');
maskCtx.drawImage(maskImg, 0, 0);
const maskData = maskCtx.getImageData(0, 0, MW, MH).data;

const clamp = (v, lo, hi) => v < lo ? lo : (v > hi ? hi : v);

/** Brightest mask value in a 5x5 px neighbourhood, so channels keep their edge. */
function maskSample(u, v) {
  const cx = clamp(Math.round(u * (MW - 1)), 0, MW - 1);
  const cy = clamp(Math.round((1 - v) * (MH - 1)), 0, MH - 1);
  let peak = 0;
  for (let dy = -2; dy <= 2; dy++) {
    const y = clamp(cy + dy, 0, MH - 1);
    for (let dx = -2; dx <= 2; dx++) {
      const value = maskData[(y * MW + clamp(cx + dx, 0, MW - 1)) * 4];
      if (value > peak) peak = value;
    }
  }
  return peak / 255;
}

const nLat = dem.lats.length, nLon = dem.lons.length;
function elevationAt(lat, lon) {
  const fy = clamp((lat - LAT_MIN) / (LAT_MAX - LAT_MIN), 0, 1) * (nLat - 1);
  const fx = clamp((lon - LON_MIN) / (LON_MAX - LON_MIN), 0, 1) * (nLon - 1);
  const y0 = Math.floor(fy), x0 = Math.floor(fx);
  const y1 = Math.min(nLat - 1, y0 + 1), x1 = Math.min(nLon - 1, x0 + 1);
  const ty = fy - y0, tx = fx - x0;
  const e = dem.elevations;
  return (e[y0][x0] * (1 - tx) + e[y0][x1] * tx) * (1 - ty) +
         (e[y1][x0] * (1 - tx) + e[y1][x1] * tx) * ty;
}

const lonToX = lon => (lon - (LON_MIN + LON_MAX) / 2) / (LON_MAX - LON_MIN) * W;
const latToZ = lat => -(lat - (LAT_MIN + LAT_MAX) / 2) / (LAT_MAX - LAT_MIN) * D;

// ---------------------------------------------------------------- terrain
const NX = 620, NZ = 500;
const geo = new THREE.PlaneGeometry(W, D, NX, NZ);
geo.rotateX(-Math.PI / 2);
const pos = geo.attributes.position;
const count = pos.count;
const colors = new Float32Array(count * 3);

const PALETTE = {
  mangrove: new THREE.Color(0x24402c),
  wetland:  new THREE.Color(0x355c37),
  lowland:  new THREE.Color(0x4a6c3c),
  upland:   new THREE.Color(0x7c7c4e),
  mud:      new THREE.Color(0x3d3826),
  bed:      new THREE.Color(0x12251f),
};
const tmpColor = new THREE.Color();

// Height bands: mangrove flats, then freshwater wetland, lowland forest, upland.
const RAMP = [
  [1.5, PALETTE.mangrove], [3, PALETTE.wetland],
  [6, PALETTE.lowland], [11, PALETTE.upland],
];

/** Ground colour from elevation and channel coverage; never allocates. */
function groundColor(elev) {
  let from = PALETTE.mangrove, fromAt = 0;
  for (const [at, color] of RAMP) {
    if (elev < at) return tmpColor.copy(from).lerp(color, (elev - fromAt) / (at - fromAt));
    from = color; fromAt = at;
  }
  return tmpColor.copy(from);
}

function terrainColor(elev, mask, jitter) {
  if (mask > 0.55) {
    tmpColor.copy(PALETTE.bed);
  } else {
    groundColor(elev);
    if (mask > 0.04) tmpColor.lerp(PALETTE.mud, Math.min(0.65, mask * 1.6));
  }
  return tmpColor.offsetHSL(0, 0, jitter);
}

for (let i = 0; i < count; i++) {
  const x = pos.getX(i), z = pos.getZ(i);
  const u = (x + HALF_W) / W;
  const v = 1 - (z + HALF_D) / D;            // 0 south, 1 north
  const elev = elevationAt(LAT_MIN + v * (LAT_MAX - LAT_MIN), LON_MIN + u * (LON_MAX - LON_MIN));
  const mask = maskSample(u, v);

  // Channel coverage pulls ground down to the bed; the rest keeps its relief.
  pos.setY(i, (elev * (1 - mask) + CARVE_TO_M * mask) * VSCALE);

  const jitter = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453 % 1 * 0.014;
  const c = terrainColor(elev, mask, jitter);
  colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
}
geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
geo.computeVertexNormals();

const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.95, metalness: 0.0,
}));
terrain.castShadow = true;
terrain.receiveShadow = true;
scene.add(terrain);

// plinth: a skirt from the terrain rim down to a flat base
{
  const stride = NX + 1;
  const rim = [];
  for (let j = 0; j <= NX; j++) rim.push(j);                          // south, west→east
  for (let i = 1; i <= NZ; i++) rim.push(i * stride + NX);            // east, south→north
  for (let j = NX - 1; j >= 0; j--) rim.push(NZ * stride + j);        // north, east→west
  for (let i = NZ - 1; i >= 0; i--) rim.push(i * stride);             // west, north→south
  rim.push(rim[0]);

  const verts = new Float32Array((rim.length - 1) * 6 * 3);
  const put = (i, p, y) => {
    verts[i++] = pos.getX(p); verts[i++] = y; verts[i++] = pos.getZ(p);
    return i;
  };
  let p = 0;
  for (let k = 0; k < rim.length - 1; k++) {
    const a = rim[k], b = rim[k + 1], ya = pos.getY(a), yb = pos.getY(b);
    p = put(p, a, ya); p = put(p, b, yb); p = put(p, b, BASE_Y);
    p = put(p, a, ya); p = put(p, b, BASE_Y); p = put(p, a, BASE_Y);
  }
  const skirtGeo = new THREE.BufferGeometry();
  skirtGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  skirtGeo.computeVertexNormals();
  const skirt = new THREE.Mesh(skirtGeo, new THREE.MeshStandardMaterial({
    color: 0x0d1a1b, roughness: 1, metalness: 0, side: THREE.DoubleSide,
  }));
  skirt.receiveShadow = true;
  scene.add(skirt);
}

// ---------------------------------------------------------------- water surface
// Colour and alpha come straight from the mask: brighter = deeper = darker blue.
const waterCanvas = Object.assign(document.createElement('canvas'), { width: MW, height: MH });
{
  const ctx = waterCanvas.getContext('2d');
  const img = ctx.createImageData(MW, MH);
  const shallow = new THREE.Color(0x4e93a2);
  const deep = new THREE.Color(0x0a2b40);
  const c = new THREE.Color();
  for (let i = 0; i < MW * MH; i++) {
    const m = maskData[i * 4] / 255;
    c.copy(shallow).lerp(deep, Math.min(1, m * 1.05));
    img.data[i * 4] = c.r * 255;
    img.data[i * 4 + 1] = c.g * 255;
    img.data[i * 4 + 2] = c.b * 255;
    img.data[i * 4 + 3] = clamp((m - 0.12) / 0.55, 0, 1) * 255;
  }
  ctx.putImageData(img, 0, 0);
}
const waterTex = new THREE.CanvasTexture(waterCanvas);
waterTex.colorSpace = THREE.SRGBColorSpace;
waterTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

// procedural ripple normals, tiled across the water plane
const ripple = (() => {
  const S = 256;
  const canvas = Object.assign(document.createElement('canvas'), { width: S, height: S });
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = Math.cos((x / S) * Math.PI * 8) * 0.45 + Math.cos((x / S) * Math.PI * 22 + y * 0.05) * 0.18;
      const dy = Math.cos((y / S) * Math.PI * 6) * 0.45 + Math.sin((y / S) * Math.PI * 19 - x * 0.05) * 0.18;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * S + x) * 4;
      img.data[i] = (dx / len * 0.5 + 0.5) * 255;
      img.data[i + 1] = (dy / len * 0.5 + 0.5) * 255;
      img.data[i + 2] = (1 / len * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(26, 21);
  return tex;
})();

const water = new THREE.Mesh(
  new THREE.PlaneGeometry(W, D),
  new THREE.MeshStandardMaterial({
    map: waterTex,
    normalMap: ripple,
    normalScale: new THREE.Vector2(0.22, 0.22),
    transparent: true,
    depthWrite: false,
    roughness: 0.2,
    metalness: 0.1,
    side: THREE.DoubleSide,
  })
);
water.rotation.x = -Math.PI / 2;
water.position.y = WATER_LEVEL_M * VSCALE;
water.renderOrder = 2;
scene.add(water);

// ---------------------------------------------------------------- labels
const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';
function makeLabel(text, { color = '#f2f8f8', bg = 'rgba(6,16,20,0.55)', scale = 5.4 } = {}) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: 128 });
  const ctx = canvas.getContext('2d');
  ctx.font = `600 54px ${FONT}`;
  const width = Math.min(504, ctx.measureText(text).width + 52);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect((512 - width) / 2, 30, width, 68, 14);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 65);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, transparent: true, depthTest: false, depthWrite: false,
  }));
  sprite.scale.set(scale, scale * 0.25, 1);
  sprite.renderOrder = 10;
  return sprite;
}

function placeLabel(sprite, lon, lat, lift) {
  const ground = Math.max(elevationAt(lat, lon), WATER_LEVEL_M) * VSCALE;
  sprite.position.set(lonToX(lon), ground + 0.6 + lift, latToZ(lat));
  scene.add(sprite);
}

for (const town of labels.towns) {
  placeLabel(makeLabel(town.name, { scale: 5.8, bg: 'rgba(8,20,24,0.72)' }), town.lon, town.lat, 0.35);
}
for (const river of labels.rivers) {
  placeLabel(makeLabel(river.name, { scale: 4.3, bg: 'rgba(6,16,20,0.38)', color: '#bfe6ea' }),
             river.lon, river.lat, 0.25);
}

// ---------------------------------------------------------------- scale bar
const scaleBar = document.getElementById('scaleBar');
const scaleLabel = document.getElementById('scaleLabel');
const NICE = [1, 2, 5, 10, 20, 50];
const barStart = new THREE.Vector3();
const barEnd = new THREE.Vector3();
function updateScale() {
  // Project a 1 km east-west segment to get px per km.
  barStart.set(0, 0, 0).project(camera);
  barEnd.set(1, 0, 0).project(camera);
  const halfPx = Math.abs(barEnd.x - barStart.x) * innerWidth / 2;
  if (!isFinite(halfPx) || halfPx < 0.0001) return;
  let km = NICE[0];
  for (const n of NICE) if (n * halfPx <= 170) km = n;
  scaleBar.style.width = Math.round(km * halfPx) + 'px';
  scaleLabel.textContent = km + ' km';
}

// ---------------------------------------------------------------- resize / loop
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

document.getElementById('reset').addEventListener('click', () => {
  camera.position.copy(HOME_POS);
  controls.target.copy(HOME_TARGET);
  controls.autoRotate = true;
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  ripple.offset.set(t * 0.012, t * 0.008);
  controls.update();
  renderer.render(scene, camera);
  updateScale();
}
animate();

requestAnimationFrame(() => document.getElementById('loading').classList.add('done'));
