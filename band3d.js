// ecobiomass — Products header band: sawdust gathers into an Easy-Break briquette, which then snaps along its score lines.
import * as THREE from './three.module.min.js';

const canvas = document.getElementById('band3d');
const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function boot(){
  let renderer;
  try{ renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch(e){ return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, .1, 50);
  camera.position.set(0, .2, 8);

  let seed = 17;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sm = (a, b, v) => { const x = Math.max(0, Math.min(1, (v - a) / (b - a))); return x * x * (3 - 2 * x); };
  function cv(w, h, draw){ const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
  function tex(c, srgb = true){ const t = new THREE.CanvasTexture(c); if(srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }

  // briquette surface
  const sideMap = tex(cv(1024, 512, (x, w, h) => {
    x.fillStyle = '#231b16'; x.fillRect(0, 0, w, h);
    for(let i = 0; i < 2400; i++){ const v = rnd(); x.fillStyle = v < .5 ? `rgba(10,8,6,${.2 + rnd() * .3})` : `rgba(${80 + rnd() * 40 | 0},${58 + rnd() * 30 | 0},${42 + rnd() * 20 | 0},${.08 + rnd() * .14})`; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 9, 1 + rnd() * 5, rnd() * 3, 0, 7); x.fill(); }
    for(let i = 0; i < 1400; i++){ const px = rnd() * w, py = rnd() * h; x.strokeStyle = rnd() < .35 ? `rgba(150,112,78,${.12 + rnd() * .25})` : `rgba(8,6,5,${.25 + rnd() * .3})`; x.lineWidth = .6 + rnd() * 1.4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - .5) * 4, py + 6 + rnd() * 26); x.stroke(); }
  }));
  const capMap = tex(cv(512, 512, (x, w) => {
    x.fillStyle = '#3a2a1f'; x.fillRect(0, 0, w, w);
    for(let r = w / 2; r > 6; r -= 3 + rnd() * 5){ x.strokeStyle = `rgba(${90 + 60 * rnd() | 0},${62 + 40 * rnd() | 0},${40 + 25 * rnd() | 0},${.35 + rnd() * .4})`; x.lineWidth = 1 + rnd() * 3; x.beginPath(); x.arc(w / 2, w / 2, r, 0, 7); x.stroke(); }
    const e = x.createRadialGradient(w / 2, w / 2, w * .3, w / 2, w / 2, w * .5); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(10,7,5,.85)'); x.fillStyle = e; x.fillRect(0, 0, w, w);
  }));
  const R = .38, L = 2.4;
  const sideMat = new THREE.MeshStandardMaterial({ map: sideMap, bumpMap: sideMap, bumpScale: 1.4, roughness: .9, transparent: true, opacity: 0 });
  const capMat = new THREE.MeshStandardMaterial({ map: capMap, roughness: .95, transparent: true, opacity: 0 });
  const pivot = new THREE.Group(); scene.add(pivot);
  const spin = new THREE.Group(); pivot.add(spin);
  // three segments, butted together: the thin seams are the score lines
  const SEG = L / 3, GAP = .022;
  const segs = [];
  for(let k = 0; k < 3; k++){
    const geo = new THREE.CylinderGeometry(R, R, SEG - GAP, 72);
    const uv = geo.attributes.uv;                                   // one continuous surface across the pieces
    for(let i = 0; i < uv.count; i++) uv.setY(i, (k + uv.getY(i)) / 3);
    const piece = new THREE.Group();
    const m = new THREE.Mesh(geo, [sideMat, capMat, capMat]); m.rotation.z = Math.PI / 2; piece.add(m);
    piece.position.x = (k - 1) * SEG; piece.userData.home = piece.position.x;
    spin.add(piece); segs.push(piece);
  }

  // sawdust
  const CH = 1100;
  const chips = new THREE.InstancedMesh(new THREE.BoxGeometry(.05, .009, .1), new THREE.MeshStandardMaterial({ roughness: .8 }), CH);
  chips.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const col = new THREE.Color(), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const D = [];
  for(let i = 0; i < CH; i++){
    D.push({ r0: .7 + rnd() * 1.1, a0: rnd() * 6.28, y0: (rnd() - .5) * 1.1, sp: .5 + rnd() * .8, tilt: rnd() * 6.28, spin: (rnd() - .5) * 8, tx: (rnd() - .5) * (L - .05), th: rnd() * 6.28, delay: rnd() * .3 });
    col.setHSL(.075 + rnd() * .03, .45 + rnd() * .2, .36 + rnd() * .2); chips.setColorAt(i, col);
  }
  spin.add(chips);

  // light: warm key, ember rim from below
  scene.add(new THREE.HemisphereLight(0xa88a70, 0x140a06, 1.3));
  const key = new THREE.DirectionalLight(0xfff0dc, 3.4); key.position.set(-3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff8a3a, 3.6); rim.position.set(3, -1.2, -2.5); scene.add(rim);

  let mobile = false;
  function resize(){
    const w = canvas.clientWidth, h = canvas.clientHeight; if(!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; mobile = camera.aspect < 1.6;
    camera.fov = mobile ? 40 : 28; camera.updateProjectionMatrix();
    const halfW = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z * camera.aspect;
    if(mobile){ pivot.position.set(halfW * .3, -.45, 0); pivot.scale.setScalar(.8); }
    else{ pivot.position.set(Math.min(halfW * .42, 3.4), -.05, 0); pivot.scale.setScalar(1.3); }
  }
  new ResizeObserver(resize).observe(canvas); resize();

  let t = 0;
  function render(dt){
    t += dt;
    const appear = sm(0, .6, t), gather = sm(.9, 2.6, t), solid = sm(2.4, 3.1, t), shrink = 1 - sm(2.7, 3.3, t);
    sideMat.opacity = capMat.opacity = solid;
    // a beat after it is whole, it snaps at the score lines
    const snap = sm(4.3, 5.0, t);
    segs.forEach((p, k) => {
      const dir = k - 1;
      p.position.x = p.userData.home + dir * snap * .42;
      p.position.y = (k === 1 ? .05 : -.03) * snap;
      p.rotation.set(dir * snap * .18, 0, (k === 1 ? .06 : -dir * .1) * snap);
    });
    pivot.rotation.set(.2 + Math.sin(t * .5) * .03, -.35 + Math.sin(t * .3) * .25, .08);
    spin.rotation.x = t * .25 * (1 - .6 * sm(4.3, 5.0, t));
    pivot.position.y += Math.sin(t * 1.1) * .0008;
    chips.visible = shrink > .002;
    if(chips.visible){
      for(let i = 0; i < CH; i++){
        const d = D[i];
        const g = sm(0, 1, (gather - d.delay) / (1 - d.delay));
        const a = d.a0 + t * d.sp, r = d.r0 * (.4 + .6 * appear);
        const sx = Math.cos(a) * r * 1.5, sy = d.y0 + Math.sin(a) * r * .5, sz = Math.sin(a) * r * .7;   // spin space (x is the long axis)
        const tx = d.tx, ty = Math.cos(d.th) * (R + .01), tz = Math.sin(d.th) * (R + .01);
        v.set(sx + (tx - sx) * g, sy + (ty - sy) * g, sz + (tz - sz) * g);
        e3.set(d.tilt + t * d.spin * (1 - g), d.tilt * .6 + t * d.spin * .5 * (1 - g), 0); q.setFromEuler(e3);
        sc.setScalar(Math.max(.0001, appear * shrink));
        mtx.compose(v, q, sc); chips.setMatrixAt(i, mtx);
      }
      chips.instanceMatrix.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }
  window.__band3d = { step: dt => render(dt), restart: () => { t = 0; } };
  if(reduceMotion){ t = 4; render(.016); return; }
  if(new URLSearchParams(location.search).has('still')) return;
  // play from the start every time the Products page is opened
  let visible = false, last = performance.now();
  new IntersectionObserver(es => { const now = es[0].isIntersecting; if(now && !visible) t = 0; visible = now; }).observe(canvas);
  (function loop(now){
    requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if(!visible || document.hidden) return;
    render(dt);
  })(last);
}
if(canvas) boot();
