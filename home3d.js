// ecobiomass — home hero: brick-fireplace room, realistic fire; sawdust gathers into a briquette that flies into it.
import * as THREE from './three.module.min.js';
import { EffectComposer } from './jsm/postprocessing/EffectComposer.js';
import { RenderPass } from './jsm/postprocessing/RenderPass.js';
import { OutputPass } from './jsm/postprocessing/OutputPass.js';

const canvas = document.getElementById('hero3d');
const hero = canvas && canvas.closest('.hero');
const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function boot(){
  let renderer;
  try{ renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch(e){ hero && hero.classList.add('no-webgl'); return; }
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x120b08);
  scene.fog = new THREE.Fog(0x120b08, 12, 26);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);

  const SHOW_WINDOW = canvas.dataset.window === 'on';    // plain wall by default; data-window="on" adds the snowy window
  let seed = 5;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .9, metalness: 0 }, extra));
  function box(w, h, d, mat, x, y, z, parent = scene){
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  function canvasTex(w, h, draw){ const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

  // ---------- floor: planks ----------
  const plankGeo = new THREE.BoxGeometry(.56, .12, 9);
  const grain = canvasTex(256, 2048, (x, w, h) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
    for(let i = 0; i < 90; i++){ const gx = rnd() * w, a = .04 + rnd() * .12; x.strokeStyle = `rgba(40,20,8,${a})`; x.lineWidth = .6 + rnd() * 2.2; x.beginPath(); x.moveTo(gx, 0); for(let y = 0; y <= h; y += 64) x.lineTo(gx + Math.sin(y / (180 + rnd() * 160) + i) * (4 + rnd() * 10), y); x.stroke(); }
    for(let i = 0; i < 7; i++){ const kx = rnd() * w, ky = rnd() * h; for(let r = 3; r < 22; r += 3){ x.strokeStyle = `rgba(50,25,10,${.25 - r * .008})`; x.lineWidth = 1; x.beginPath(); x.ellipse(kx, ky, r * .6, r * 1.6, 0, 0, 7); x.stroke(); } }
    for(let y = 0; y < h; y += 512 + rnd() * 300){ x.fillStyle = 'rgba(20,10,4,.55)'; x.fillRect(0, y, w, 3); }
  });
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.anisotropy = 8;
  const plankMat = std(0xffffff, { roughness: .52, map: grain, bumpMap: grain, bumpScale: .6 });
  const planks = new THREE.InstancedMesh(plankGeo, plankMat, 24);
  const col = new THREE.Color(), mtx = new THREE.Matrix4();
  for(let i = 0; i < 24; i++){
    mtx.makeTranslation(-6.6 + i * .58, -.06, .5); planks.setMatrixAt(i, mtx);
    col.setHSL(.065 + rnd() * .015, .4 + rnd() * .1, .22 + rnd() * .07); planks.setColorAt(i, col);
  }
  planks.receiveShadow = true; scene.add(planks);

  // ---------- walls ----------
  const wallTex = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#4a3024'; x.fillRect(0, 0, w, h);
    for(let i = 0; i < w; i += 32){ x.fillStyle = 'rgba(255,220,180,.05)'; x.fillRect(i, 0, 3, h); }
    for(let i = 16; i < w; i += 32) for(let j = 16; j < h; j += 32){ x.fillStyle = 'rgba(255,215,170,.08)'; x.fillRect(i - 2, j - 2, 4, 4); }
  });
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(6, 3.5);
  const wallMat = std(0xffffff, { map: wallTex });
  box(13, 7.5, .2, wallMat, 0, 3.75, -3.1);                       // back wall
  // left wall with a window hole (window centre z=-.2, y=3, 2.4 wide, 2.8 tall)
  const lw = std(0xffffff, { map: wallTex });
  if(SHOW_WINDOW){
    box(.2, 7.5, 1.6, lw, -6.5, 3.75, -2.2);
    box(.2, 7.5, 4.6, lw, -6.5, 3.75, 3.3);
    box(.2, 1.6, 2.4, lw, -6.5, .8, -.2);
    box(.2, 3.1, 2.4, lw, -6.5, 5.95, -.2);
  }else box(.2, 7.5, 8.6, lw, -6.5, 3.75, 1.3);
  // wainscot
  const wainMat = std(0x3a2418, { roughness: .75 });
  box(13, 1.4, .12, wainMat, 0, .7, -2.96);
  box(.12, 1.4, 7.2, wainMat, -6.36, .7, .55);
  for(let x = -6; x < 6.4; x += 1.3) box(.05, 1.2, .05, std(0x2b1a11), x, .7, -2.88);
  box(13, .08, .2, std(0x5a3a26), 0, 1.42, -2.92);

  // ---------- fireplace ----------
  const brick = new THREE.BoxGeometry(.395, .182, .36);
  const brickTex = canvasTex(256, 128, (x, w, h) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
    for(let i = 0; i < 2600; i++){ const v = rnd(); x.fillStyle = v < .55 ? `rgba(60,30,20,${rnd() * .22})` : `rgba(255,235,210,${rnd() * .18})`; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2.5, 1 + rnd() * 2.5); }
    for(let i = 0; i < 18; i++){ x.fillStyle = `rgba(25,12,8,${.15 + rnd() * .25})`; x.beginPath(); x.arc(rnd() * w, rnd() * h, 1 + rnd() * 3, 0, 7); x.fill(); }
    const e = x.createLinearGradient(0, 0, 0, h); e.addColorStop(0, 'rgba(0,0,0,.25)'); e.addColorStop(.12, 'rgba(0,0,0,0)'); e.addColorStop(.88, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,.3)'); x.fillStyle = e; x.fillRect(0, 0, w, h);
  });
  const brickMat = std(0xffffff, { roughness: .93, map: brickTex, bumpMap: brickTex, bumpScale: 2.2 });
  const bricks = [];
  for(let row = 0; row < 22; row++){
    const y = .36 + row * .2, off = row % 2 ? .21 : 0;
    for(let x = -2.1 + off; x <= 2.1; x += .42){
      const inOpening = Math.abs(x) < 1.12 && y < 2.55;
      const arch = Math.abs(x) < 1.12 && y >= 2.55 && y < 2.75 && Math.abs(x) < .9;
      if(inOpening || arch) continue;
      bricks.push([x, y]);
    }
  }
  const brickInst = new THREE.InstancedMesh(brick, brickMat, bricks.length);
  bricks.forEach(([x, y], i) => {
    mtx.makeTranslation(x, y, -2.78); brickInst.setMatrixAt(i, mtx);
    const soot = Math.max(0, 1 - Math.hypot(x / 1.6, (y - 2.9) / 1.1)) * .55 + (Math.abs(x) < 1.4 && y < 2.9 ? .12 : 0);
    col.setHSL(.02 + rnd() * .03, .28 + rnd() * .14, (.25 + rnd() * .08 + (rnd() < .08 ? -.07 : 0)) * (1 - soot)); brickInst.setColorAt(i, col);
  });
  brickInst.castShadow = brickInst.receiveShadow = true; scene.add(brickInst);
  box(4.6, 4.5, .2, std(0x6b5d52, { roughness: 1 }), 0, 2.45, -2.98);             // mortar backing
  // firebox
  const fbTex = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#2a211c'; x.fillRect(0, 0, w, h); for(let i = 0; i < 4000; i++){ x.fillStyle = `rgba(0,0,0,${rnd() * .35})`; x.fillRect(rnd() * w, rnd() * h, 2, 2); } const g = x.createRadialGradient(w / 2, h, 10, w / 2, h * .7, w * .7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.85)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  box(2.3, 2.3, .6, std(0xffffff, { roughness: 1, map: fbTex }), 0, 1.4, -3.0);
  box(2.3, .1, .9, std(0x1c120d), 0, .32, -2.75);
  // stone jambs + lintel
  const stone = std(0x5f574f, { roughness: .9, map: brickTex, bumpMap: brickTex, bumpScale: 1.2 });
  box(.18, 2.3, .42, stone, -1.2, 1.45, -2.72); box(.18, 2.3, .42, stone, 1.2, 1.45, -2.72);
  box(2.58, .2, .42, stone, 0, 2.66, -2.72);
  // hearth
  box(5.2, .3, 1.3, std(0x7a7066, { roughness: .8 }), 0, .15, -2.2);
  // mantel
  box(5.4, .26, .8, std(0x5c3720, { roughness: .6 }), 0, 4.62, -2.62);
  box(5.0, .2, .5, std(0x4a2c19), 0, 4.42, -2.72);

  // garland
  const garland = new THREE.Group(); scene.add(garland);
  const garlandMat = std(0x284a31, { roughness: .8, flatShading: true });
  for(let i = 0; i < 46; i++){
    const t = i / 45, x = -2.6 + t * 5.2, y = 4.4 - Math.sin(t * Math.PI * 4) ** 2 * .22;
    for(let k = 0; k < 3; k++){ const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(.075 + rnd() * .03, 0), garlandMat); lf.position.set(x + (rnd() - .5) * .1, y + (rnd() - .5) * .07, -2.2 + (rnd() - .5) * .08); lf.rotation.set(rnd() * 3, rnd() * 3, 0); lf.castShadow = true; garland.add(lf); }
    if(i % 4 === 1){ const b = new THREE.Mesh(new THREE.SphereGeometry(.04, 12, 8), std(0xa8322a, { roughness: .35 })); b.position.set(x, y - .1, -2.14); garland.add(b); }
    if(i % 6 === 3){ const b = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 8), std(0xc89a45, { roughness: .25, metalness: .6 })); b.position.set(x, y - .1, -2.14); garland.add(b); }
  }

  // painting
  const paint = canvasTex(256, 160, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e8bd86'); g.addColorStop(1, '#c78e5a');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#f6e2a8'; x.beginPath(); x.arc(190, 52, 14, 0, 7); x.fill();
    x.fillStyle = '#6f7f5a'; x.beginPath(); x.moveTo(0, 120); for(let i = 0; i <= w; i += 8) x.lineTo(i, 105 - Math.sin(i / 30) * 22 - Math.sin(i / 11) * 6); x.lineTo(w, h); x.lineTo(0, h); x.fill();
    x.fillStyle = '#4f5f3e'; x.fillRect(0, 135, w, 25);
  });
  box(2.5, 1.6, .1, std(0xb8893f, { metalness: .3, roughness: .5 }), 0, 6.0, -2.98);
  const canvasMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.3), new THREE.MeshStandardMaterial({ map: paint, roughness: .8 }));
  canvasMesh.position.set(0, 6.0, -2.92); scene.add(canvasMesh);

  // clock + plant on the mantel
  box(.6, .6, .3, std(0x4e2f1a), .1, 5.05, -2.62);
  const face = new THREE.Mesh(new THREE.CircleGeometry(.22, 24), std(0xe9dcbf)); face.position.set(.1, 5.07, -2.46); scene.add(face);
  box(.36, .3, .36, std(0x9a5a3a), 1.3, 4.9, -2.62);
  for(let i = 0; i < 16; i++){ const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(.08 + rnd() * .04, 0), std(0x4a7a3a, { roughness: .8, flatShading: true })); lf.position.set(1.3 + (rnd() - .5) * .4, 5.12 + rnd() * .35, -2.62 + (rnd() - .5) * .35); lf.castShadow = true; scene.add(lf); }

  // candles (emissive flames)
  const candleFlames = [];
  [[-2.2, .55], [-1.85, .4], [2.25, .48]].forEach(([x, h]) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, h, 12), std(0xeadfc4, { roughness: .5 }));
    c.position.set(x, 4.75 + h / 2, -2.55); c.castShadow = true; scene.add(c);
    const f = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
    f.scale.set(1, 1.9, 1); f.position.set(x, 4.75 + h + .1, -2.55); scene.add(f); candleFlames.push(f);
  });

  // ---------- briquettes ----------
  const briqSide = canvasTex(256, 128, (x, w, h) => {
    x.fillStyle = '#211a16'; x.fillRect(0, 0, w, h);
    for(let i = 0; i < 500; i++){ x.fillStyle = rnd() < .5 ? 'rgba(10,7,6,.5)' : 'rgba(110,80,56,.25)'; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1); }
  });
  const briqEnd = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#3a2a1f'; x.fillRect(0, 0, w, h);
    for(let r = 64; r > 3; r -= 4 + rnd() * 3){ x.strokeStyle = `rgba(${120 + rnd()*40|0},${86 + rnd()*30|0},${58|0},.6)`; x.lineWidth = 1.5; x.beginPath(); x.arc(64, 64, r, 0, 7); x.stroke(); }
  });
  const crackGlow = canvasTex(256, 128, (x, w, h) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    for(let i = 0; i < 26; i++){
      let px = rnd() * w, py = rnd() * h, a = rnd() * 6.28; x.beginPath(); x.moveTo(px, py);
      for(let k = 0; k < 6; k++){ a += (rnd() - .5) * 1.2; px += Math.cos(a) * 6; py += Math.sin(a) * 6; x.lineTo(px, py); }
      x.strokeStyle = 'rgba(255,110,30,.55)'; x.lineWidth = 4; x.stroke(); x.strokeStyle = '#ffb060'; x.lineWidth = 1.2; x.stroke();
    }
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,90,20,.0)'); g.addColorStop(1, 'rgba(255,90,20,.35)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
  const briqMats = [std(0xffffff, { map: briqSide, emissive: 0xff6a1f, emissiveMap: crackGlow, emissiveIntensity: 0 }), std(0xffffff, { map: briqEnd }), std(0xffffff, { map: briqEnd })];
  function briquette(len, x, y, z, ry, rz = 0, hot = false){
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, len, 18), hot ? briqMats.map(mm => mm.clone()) : briqMats);
    m.rotation.z = Math.PI / 2 + rz; m.rotation.y = ry; m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m;
  }
  // in the fire
  const hotLogs = [briquette(1.0, -.32, .55, -2.78, .15, 0, true), briquette(1.0, .36, .55, -2.72, -.12, 0, true), briquette(1.0, .02, .86, -2.76, .05, 0, true)];
  hotLogs.forEach(l => { l.material[0].color.set(0x8a8a8a); });
  // andirons
  box(1.8, .06, .06, std(0x222222, { metalness: .6, roughness: .4 }), 0, .4, -2.55);
  // basket of briquettes (left)
  const basketTex = canvasTex(64, 64, (x) => { x.fillStyle = '#8a5a2b'; x.fillRect(0, 0, 64, 64); for(let i = 0; i < 64; i += 8){ x.fillStyle = '#6f4520'; x.fillRect(0, i, 64, 3); x.fillStyle = '#a5743c'; x.fillRect(i, 0, 2, 64); } });
  box(1.2, .8, .8, std(0xffffff, { map: basketTex }), -3.5, .4, -2.15);
  [[-3.8, -2.3], [-3.5, -2.0], [-3.2, -2.3], [-3.65, -2.15], [-3.35, -2.2]].forEach(([x, z], i) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .9, 16), briqMats);
    m.position.set(x, .75 + (i > 2 ? .15 : 0), z); m.rotation.x = (rnd() - .5) * .3; m.rotation.z = (rnd() - .5) * .3; m.castShadow = true; scene.add(m);
  });
  // bucket of Πυρόδισκοι (right)
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(.42, .36, .7, 20, 1, true), std(0x5d6a70, { metalness: .5, roughness: .45, side: THREE.DoubleSide }));
  bucket.position.set(3.4, .35, -2.1); bucket.castShadow = bucket.receiveShadow = true; scene.add(bucket);
  for(let i = 0; i < 5; i++){ const d = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .08, 16), std(0x7a5236)); d.position.set(3.4 + (rnd() - .5) * .3, .66 + i * .03, -2.1 + (rnd() - .5) * .3); d.rotation.x = (rnd() - .5) * .8; d.rotation.z = (rnd() - .5) * .8; d.castShadow = true; scene.add(d); }

  // ---------- armchair (right) ----------
  const chair = new THREE.Group(); chair.position.set(4.7, 0, .3); chair.rotation.y = -.75; scene.add(chair);
  const fabric = std(0x6d2f26, { roughness: .95 });
  box(2.0, .6, 1.8, fabric, 0, .55, 0, chair);
  box(2.0, 1.9, .4, fabric, 0, 1.4, -.75, chair);
  box(.4, 1.1, 1.8, fabric, -1.0, .95, 0, chair); box(.4, 1.1, 1.8, fabric, 1.0, .95, 0, chair);
  box(1.2, .2, 1.2, std(0x7a352b), 0, .95, .1, chair);
  const plaid = canvasTex(64, 64, (x) => { for(let i = 0; i < 8; i++) for(let j = 0; j < 8; j++){ x.fillStyle = (i + j) % 2 ? '#c8a368' : '#a8804a'; x.fillRect(i * 8, j * 8, 8, 8); } });
  box(.9, 1.6, .06, std(0xffffff, { map: plaid }), .3, 1.5, -.52, chair);
  [[-.8, -.7], [.8, -.7], [-.8, .7], [.8, .7]].forEach(([x, z]) => box(.12, .25, .12, std(0x3a2213), x, .12, z, chair));
  // mug on the arm
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .24, 16), std(0xe8e1d2, { roughness: .4 })); mug.position.set(-1.0, 1.62, .4); chair.add(mug);

  if(SHOW_WINDOW){
  // ---------- window + snowy night ----------
  const frameMat = std(0x5e3a22, { roughness: .6 });
  box(.3, .2, 2.7, frameMat, -6.35, 1.62, -.2); box(.3, .2, 2.7, frameMat, -6.35, 4.4, -.2);
  box(.3, 2.9, .18, frameMat, -6.35, 3, -1.45); box(.3, 2.9, .18, frameMat, -6.35, 3, 1.05);
  box(.2, 2.8, .1, frameMat, -6.35, 3, -.2); box(.2, .1, 2.4, frameMat, -6.35, 3, -.2);
  box(.5, .1, 2.9, std(0xe6ecf5, { roughness: .6 }), -6.2, 1.55, -.2);         // snow on sill
  const sky = canvasTex(256, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0f1a30'); g.addColorStop(.7, '#24375a'); g.addColorStop(1, '#3a4e74');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    for(let i = 0; i < 60; i++){ x.fillStyle = `rgba(220,230,255,${.3 + rnd() * .6})`; x.fillRect(rnd() * w, rnd() * h * .6, 1.5, 1.5); }
    x.fillStyle = '#efe6c6'; x.beginPath(); x.arc(70, 60, 16, 0, 7); x.fill();
    x.fillStyle = '#c9d3e3'; x.beginPath(); x.moveTo(0, 200); for(let i = 0; i <= w; i += 8) x.lineTo(i, 195 - Math.sin(i / 25) * 14); x.lineTo(w, h); x.lineTo(0, h); x.fill();
    x.fillStyle = '#1d3a33'; [[40, 196], [120, 190], [200, 198]].forEach(([tx, ty]) => { x.beginPath(); x.moveTo(tx, ty - 46); x.lineTo(tx - 16, ty); x.lineTo(tx + 16, ty); x.fill(); });
  });
  const skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshBasicMaterial({ map: sky, fog: false }));
  skyMesh.position.set(-9, 3.2, -.2); skyMesh.rotation.y = Math.PI / 2; scene.add(skyMesh);
  // curtains
  const curtainMat = std(0x7a2c27, { roughness: 1 });
  for(let i = 0; i < 4; i++){ box(.22, 4.2, .28, curtainMat, -6.15, 3.1, -1.9 + i * .1 - (i % 2) * .05); box(.22, 4.2, .28, curtainMat, -6.15, 3.1, 1.5 + i * .1 - (i % 2) * .05); }
  box(.1, .1, 4.4, std(0x3a2418), -6.1, 5.25, -.2);
  }

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight(0x6e5444, 0x0c0705, .55));
  if(SHOW_WINDOW){ const moon = new THREE.DirectionalLight(0x7d93c4, .55); moon.position.set(-12, 6, 0); moon.target.position.set(0, 0, 0); scene.add(moon, moon.target); }
  const fireLight = new THREE.PointLight(0xff9445, 15, 16, 1.6);
  fireLight.position.set(0, 1.7, -1.6);
  fireLight.castShadow = !small; fireLight.shadow.mapSize.set(1024, 1024); fireLight.shadow.bias = -.003; fireLight.shadow.radius = 7;
  scene.add(fireLight);
  const glowFill = new THREE.PointLight(0xff9a50, 3, 8, 2); glowFill.position.set(0, .9, -.6); scene.add(glowFill);

  // ---------- realistic fire: layered noise-driven flame sheets ----------
  const NOISE = `
    vec3 mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec4 mod289(vec4 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec4 permute(vec4 x){ return mod289(((x * 34.0) + 1.0) * x); }
    vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }
    float snoise(vec3 v){
      const vec2 C = vec2(1.0/6.0, 1.0/3.0); const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
      vec3 i = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx);
      vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1.0 - g; vec3 i1 = min(g.xyz, l.zxy); vec3 i2 = max(g.xyz, l.zxy);
      vec3 x1 = x0 - i1 + C.xxx; vec3 x2 = x0 - i2 + C.yyy; vec3 x3 = x0 - D.yyy;
      i = mod289(i);
      vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
      float n_ = 0.142857142857; vec3 ns = n_ * D.wyz - D.xzx;
      vec4 j = p - 49.0 * floor(p * ns.z * ns.z); vec4 x_ = floor(j * ns.z); vec4 y_ = floor(j - 7.0 * x_);
      vec4 x = x_ * ns.x + ns.yyyy; vec4 y = y_ * ns.x + ns.yyyy; vec4 h = 1.0 - abs(x) - abs(y);
      vec4 b0 = vec4(x.xy, y.xy); vec4 b1 = vec4(x.zw, y.zw);
      vec4 s0 = floor(b0) * 2.0 + 1.0; vec4 s1 = floor(b1) * 2.0 + 1.0; vec4 sh = -step(h, vec4(0.0));
      vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy; vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
      vec3 p0 = vec3(a0.xy, h.x); vec3 p1 = vec3(a0.zw, h.y); vec3 p2 = vec3(a1.xy, h.z); vec3 p3 = vec3(a1.zw, h.w);
      vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
      p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
      vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0); m = m * m;
      return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
    }
    float fbm(vec3 p){ float a = .5, s = 0.; for(int i = 0; i < 5; i++){ s += a * snoise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= .5; } return s; }`;
  const flameMat = (seed, power, tongues) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { uTime: { value: 0 }, uSeed: { value: seed }, uPower: { value: power }, uTongues: { value: tongues }, uFlare: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: NOISE + `
      uniform float uTime, uSeed, uPower, uTongues, uFlare; varying vec2 vUv;
      void main(){
        vec2 uv = vUv;
        float t = uTime;
        // rising, swirling turbulence (domain-warped fbm)
        vec3 q = vec3(uv.x * uTongues, uv.y * 1.7 - t * 1.25, t * .32 + uSeed);
        float warp = fbm(q * 1.4 + vec3(4.1, 0., 2.3));
        float n = fbm(q + vec3(warp * .6, warp * .25, 0.));
        float fine = snoise(vec3(uv.x * 9., uv.y * 6. - t * 3.2, t + uSeed)) * .12;
        // flame body: broad at the bed, breaking into tongues as it rises
        float cx = abs(uv.x - .5) * 2.;
        float h = uv.y / (.62 + uFlare * .38);
        float body = (1. - h) * 1.25 - cx * cx * (.55 + h * 1.9);
        float f = body + (n * (.62 + h * .85) + fine) * uPower;
        f = clamp(f * 1.35, 0., 1.);
        f *= smoothstep(0., .1, uv.x) * smoothstep(1., .9, uv.x) * smoothstep(0., .05, uv.y);
        // black-body colour: deep red edge → orange → yellow → white-hot core
        vec3 col = vec3(1.15, .22, .04) * smoothstep(.02, .35, f)
                 + vec3(.55, .48, .08) * smoothstep(.3, .7, f)
                 + vec3(.35, .42, .38) * smoothstep(.72, 1., f);
        float a = smoothstep(.0, .25, f);
        gl_FragColor = vec4(col * a, 0.0);
      }`
  });
  const flames = [];
  [[-2.86, 2.15, 1.3, 7.1, 2.6], [-2.74, 1.9, 1.15, 2.3, 2.2], [-2.64, 1.55, 1.0, 5.6, 3.1]].forEach(([z, w, pw, sd, tg]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.15), flameMat(sd, pw, tg));
    m.position.set(0, .46 + 2.15 / 2, z); m.renderOrder = 5; scene.add(m); flames.push(m);
  });
  // thin smoke curling up into the flue
  const smokeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: NOISE + `uniform float uTime; varying vec2 vUv;
      void main(){ vec2 uv = vUv; float n = fbm(vec3(uv.x * 3.0, uv.y * 2.2 - uTime * .35, uTime * .1));
        float cx = abs(uv.x - .5) * 2.; float m = smoothstep(.15, .6, n + .35 - cx * .9) * smoothstep(0., .35, uv.y) * smoothstep(1., .6, uv.y);
        gl_FragColor = vec4(vec3(.16, .14, .13), m * .28); }`
  });
  const smoke = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.3), smokeMat); smoke.position.set(0, 2.0, -2.9); smoke.renderOrder = 4; scene.add(smoke);
  // glowing coal bed under the logs
  const coalMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: NOISE + `uniform float uTime; varying vec2 vUv;
      void main(){ float n = fbm(vec3(vUv * vec2(9., 4.), uTime * .25)); float e = smoothstep(-.1, .55, n);
        float edge = smoothstep(0., .2, vUv.x) * smoothstep(1., .8, vUv.x) * smoothstep(0., .25, vUv.y) * smoothstep(1., .75, vUv.y);
        vec3 c = mix(vec3(.5, .06, .01), vec3(1.4, .55, .12), e); gl_FragColor = vec4(c * e * edge * .9, 0.); }`
  });
  const coals = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .7), coalMat);
  coals.rotation.x = -Math.PI / 2; coals.position.set(0, .39, -2.74); coals.scale.set(.85, 1, 1); scene.add(coals);

  // embers drifting up out of the fire
  const N = 90;
  const fGeo = new THREE.BufferGeometry();
  const fPos = new Float32Array(N * 3), fSize = new Float32Array(N), fCol = new Float32Array(N * 4);
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  fGeo.setAttribute('aSize', new THREE.BufferAttribute(fSize, 1));
  fGeo.setAttribute('aColor', new THREE.BufferAttribute(fCol, 4));
  const fMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { uScale: { value: 300 } },
    vertexShader: `attribute float aSize; attribute vec4 aColor; varying vec4 vC; uniform float uScale;
      void main(){ vC = aColor; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec4 vC; void main(){ float d = length(gl_PointCoord - .5); float a = 1.0 - smoothstep(0.0, 0.5, d); gl_FragColor = vec4(vC.rgb * a * a * vC.a, 0.0); }`
  });
  const fire = new THREE.Points(fGeo, fMat); fire.frustumCulled = false; scene.add(fire);
  const fp = Array.from({ length: N }, () => ({}));
  function spawn(p, warm){
    p.x = (rnd() - .5) * 1.6; p.z = -2.7 + (rnd() - .5) * .3; p.y = .8 + rnd() * .4;
    p.vx = (rnd() - .5) * .25; p.vy = .6 + rnd() * 1.0; p.max = 1.2 + rnd() * 1.6; p.life = warm ? rnd() * p.max : p.max;
  }
  fp.forEach(p => spawn(p, true));
  let flare = 0;
  function updateFire(dt, t){
    flames.forEach(m => { m.material.uniforms.uTime.value = t; m.material.uniforms.uFlare.value = flare; });
    smokeMat.uniforms.uTime.value = t;
    coalMat.uniforms.uTime.value = t;
    for(let i = 0; i < N; i++){
      const p = fp[i];
      p.life -= dt; if(p.life <= 0) spawn(p, false);
      const k = p.life / p.max;
      p.x += (p.vx + Math.sin(t * 3 + i) * .2) * dt; p.y += p.vy * dt * (1 + flare);
      fPos[i*3] = p.x; fPos[i*3+1] = p.y; fPos[i*3+2] = p.z;
      fSize[i] = .045 + (i % 5) * .006; fCol[i*4] = 1; fCol[i*4+1] = .45 + .35 * k; fCol[i*4+2] = .12; fCol[i*4+3] = Math.min(1, k * 2.5) * Math.min(1, (p.max - p.life) * 4);
    }
    fGeo.attributes.position.needsUpdate = true; fGeo.attributes.aSize.needsUpdate = true; fGeo.attributes.aColor.needsUpdate = true;
  }
  // soft glow sprite behind flames
  const glowTex = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,150,60,.9)'); g.addColorStop(.5, 'rgba(255,90,20,.25)'); g.addColorStop(1, 'rgba(255,60,10,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow.position.set(0, 1.25, -2.5); glow.scale.set(2.3, 2.2, 1); scene.add(glow);

  // ---------- snow outside ----------
  const SN = 260, sGeo = new THREE.BufferGeometry(), sPos = new Float32Array(SN * 3);
  const flakes = Array.from({ length: SN }, () => ({ x: -6.9 - rnd() * 1.8, y: rnd() * 6, z: -1.6 + rnd() * 2.9, s: .25 + rnd() * .45, w: rnd() * 6 }));
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const snow = new THREE.Points(sGeo, new THREE.PointsMaterial({ color: 0xeef3fb, size: .06, transparent: true, opacity: .9, fog: false }));
  snow.frustumCulled = false; if(SHOW_WINDOW) scene.add(snow);
  function updateSnow(dt){
    if(!SHOW_WINDOW) return;
    flakes.forEach((f, i) => { f.y -= f.s * dt; f.w += dt; if(f.y < 1.4){ f.y = 5.6; } sPos[i*3] = f.x; sPos[i*3+1] = f.y; sPos[i*3+2] = f.z + Math.sin(f.w) * .05; });
    sGeo.attributes.position.needsUpdate = true;
  }

  // ---------- sawdust → briquette → into the fire (repeating) ----------
  const CYCLE = 13;
  const C_WIDE = new THREE.Vector3(3.0, 2.55, -.6), C_NARROW = new THREE.Vector3(.75, 3.35, .1);   // where it forms: right of the hearth (desktop), above it (phone)
  const C = C_WIDE.clone();
  const LAND = new THREE.Vector3(.0, 1.13, -2.72);       // on top of the log stack
  const FORM_SCALE = 1.45;
  const newMats = [
    std(0xffffff, { map: briqSide, emissive: 0xff6a1f, emissiveMap: crackGlow, emissiveIntensity: 0, transparent: true, opacity: 0 }),
    std(0xffffff, { map: briqEnd, transparent: true, opacity: 0 }), std(0xffffff, { map: briqEnd, transparent: true, opacity: 0 })
  ];
  const newBriq = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, 1.0, 24), newMats);
  newBriq.castShadow = true;
  const newPivot = new THREE.Group(); newPivot.add(newBriq); newBriq.rotation.z = Math.PI / 2; scene.add(newPivot);
  // soft, narrow light from the viewer's side so the sawdust and the new briquette read clearly
  const showLight = new THREE.SpotLight(0xffd9b0, 0, 12, .16, .55, 1.0);
  showLight.position.set(5.5, 5, 7); showLight.target.position.copy(C); scene.add(showLight, showLight.target);
  // the one that went in last time, burning away
  const oldMats = newMats.map(m => m.clone());
  const oldBriq = new THREE.Mesh(newBriq.geometry, oldMats); oldBriq.rotation.z = Math.PI / 2; oldBriq.position.copy(LAND); oldBriq.rotation.y = .05; scene.add(oldBriq);

  const CHIPS = 1300;
  const chips = new THREE.InstancedMesh(new THREE.BoxGeometry(.05, .009, .11), std(0xffffff, { roughness: .8 }), CHIPS);
  chips.instanceMatrix.setUsage(THREE.DynamicDrawUsage); chips.castShadow = false;
  const chipData = [];
  for(let i = 0; i < CHIPS; i++){
    chipData.push({ r0: .3 + rnd() * .65, a0: rnd() * 6.28, y0: (rnd() - .5) * 1.1, sp: .5 + rnd() * .9, tilt: rnd() * 6.28, spin: (rnd() - .5) * 7,
                    tx: (rnd() - .5) * .96, tth: rnd() * 6.28, delay: rnd() * .25 });
    col.setHSL(.075 + rnd() * .03, .45 + rnd() * .2, .42 + rnd() * .22); chips.setColorAt(i, col);
  }
  scene.add(chips);
  const sm = (a, b, v) => { const x = Math.max(0, Math.min(1, (v - a) / (b - a))); return x * x * (3 - 2 * x); };
  const P1 = new THREE.Vector3(), tmpV = new THREE.Vector3(), qq = new THREE.Quaternion(), ee = new THREE.Euler(), ss = new THREE.Vector3();
  function updateCycle(t, dt){
    C.copy(mobile ? C_NARROW : C_WIDE); showLight.target.position.copy(C); showLight.position.set(C.x + 2.2, C.y + 2.4, C.z + 5.5);
    const c = t % CYCLE, k = Math.floor(t / CYCLE);
    const appear = sm(.2, .9, c), gather = sm(1.5, 3.4, c), solid = sm(3.2, 4.0, c), fly = sm(5.8, 7.8, c);
    // briquette position: formation → arc into the fire
    P1.set(C.x * .45, C.y + 1.3, (C.z + LAND.z) * .5);
    const u = fly, iu = 1 - u;
    const pos = tmpV.set(iu*iu*C.x + 2*iu*u*P1.x + u*u*LAND.x, iu*iu*C.y + 2*iu*u*P1.y + u*u*LAND.y, iu*iu*C.z + 2*iu*u*P1.z + u*u*LAND.z);
    newPivot.position.copy(pos).y += (1 - fly) * Math.sin(t * 1.6) * .05;
    newPivot.scale.setScalar(FORM_SCALE + (1 - FORM_SCALE) * fly);
    newPivot.rotation.set(.25 * (1 - fly), (-.6 + c * .9) * (1 - fly) + .05 * fly, .12 * (1 - fly));
    newMats.forEach(m => m.opacity = solid);
    showLight.intensity = 55 * appear * (1 - fly);
    newMats[0].emissiveIntensity = sm(7.5, 9.5, c) * (1.4 + Math.sin(t * 5) * .3);
    // fire flares when it lands, then settles
    flare = sm(7.5, 8.1, c) * (1 - sm(8.4, 12.5, c));
    // last cycle's briquette burns away while the new one forms
    const hasOld = k > 0 ? 1 : 0;
    const burnOut = sm(0, 5.0, c);
    oldMats.forEach(m => m.opacity = hasOld * (1 - burnOut));
    oldMats[0].emissiveIntensity = 1.6 + Math.sin(t * 4) * .3;
    oldBriq.position.y = LAND.y - burnOut * .12;
    oldBriq.visible = hasOld && burnOut < 1;
    // the landed one becomes "old" for the next cycle seamlessly
    newBriq.visible = solid > .001 && c < CYCLE - .05;
    // chips
    newPivot.updateMatrixWorld(true);
    const shrink = 1 - sm(3.4, 4.1, c);
    chips.visible = appear > .001 && shrink > .001;
    if(!chips.visible) return;
    for(let i = 0; i < CHIPS; i++){
      const d = chipData[i];
      const g = sm(0, 1, (gather - d.delay) / (1 - d.delay));
      const ang = d.a0 + t * d.sp;
      const r = d.r0 * (.35 + .65 * appear);
      const vx = C.x + Math.cos(ang) * r, vy = C.y + d.y0 * appear + Math.sin(t * .9 + d.a0) * .08, vz = C.z + Math.sin(ang) * r * .7;
      tmpV.set(Math.cos(d.tth) * .18, d.tx, Math.sin(d.tth) * .18).applyMatrix4(newBriq.matrixWorld);
      ee.set(d.tilt + t * d.spin * (1 - g), d.tilt * .7 + t * d.spin * .4 * (1 - g), 0); qq.setFromEuler(ee);
      ss.setScalar(Math.max(.0001, appear * shrink * 1.15));
      mtx.compose(tmpV.set(vx + (tmpV.x - vx) * g, vy + (tmpV.y - vy) * g, vz + (tmpV.z - vz) * g), qq, ss);
      chips.setMatrixAt(i, mtx);
    }
    chips.instanceMatrix.needsUpdate = true;
  }

  // ---------- post ----------
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new OutputPass());

  // ---------- camera & layout ----------
  const target = new THREE.Vector3(-.4, 2.6, -1.2);
  let mobile = false, w = 1, h = 1, mx = 0, my = 0, smx = 0, smy = 0;
  window.addEventListener('pointermove', e => { mx = e.clientX / window.innerWidth - .5; my = e.clientY / window.innerHeight - .5; }, { passive: true });
  function resize(){
    w = canvas.clientWidth; h = canvas.clientHeight; if(!w || !h) return;
    renderer.setSize(w, h, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h);
    camera.aspect = w / h; mobile = camera.aspect < .95;
    camera.fov = mobile ? 52 : 36;
    // push the room to the right on wide screens so the headline sits on calm wall
    if(mobile) camera.setViewOffset(w, h, 0, -h * .14, w, h);
    else camera.setViewOffset(w, h, -w * .07, 0, w, h);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas); resize();

  let t = 0;
  function render(dt){
    t += dt;
    smx += (mx - smx) * Math.min(1, dt * 2); smy += (my - smy) * Math.min(1, dt * 2);
    const ang = .32 + Math.sin(t * .12) * .16 + smx * .25;
    const dist = mobile ? 12.5 : 10.2;
    camera.position.set(target.x + Math.sin(ang) * dist, 3.6 + Math.sin(t * .17) * .25 - smy * .8, target.z + Math.cos(ang) * dist);
    camera.lookAt(target);

    const flick = .82 + Math.sin(t * 8.1) * .08 + Math.sin(t * 13.7) * .06 + Math.sin(t * 3.1) * .05 + Math.random() * .06;
    fireLight.intensity = 16 * flick * (1 + flare * .7); fireLight.position.x = Math.sin(t * 5) * .1;
    glowFill.intensity = 4 * flick;
    glow.material.opacity = .75 + flick * .25;
    hotLogs.forEach((l, i) => l.material[0].emissiveIntensity = 1.1 + .6 * flick + Math.sin(t * 4 + i * 2) * .25 + flare * .8);
    candleFlames.forEach((f, i) => { f.scale.y = 1.7 + Math.sin(t * 11 + i * 2) * .25; f.position.x += Math.sin(t * 9 + i) * .0004; });

    updateCycle(t, dt); updateFire(dt, t); updateSnow(dt);
    composer.render();
  }
  window.__hero3d = { step: dt => render(dt) };
  if(reduceMotion){ render(.016); return; }
  if(new URLSearchParams(location.search).has('still')){ render(.016); return; }
  let visible = true, last = performance.now();
  if('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(canvas);
  (function loop(now){
    requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if(!visible || document.hidden) return;
    render(dt);
  })(last);
}
if(canvas) boot();
