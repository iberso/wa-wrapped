// Animasi 3D latar (Three.js). Tiap gelembung chat = "pesan"; warna = pemilik pesan.
//  - Jumlah gelembung per warna mengikuti porsi pesan tiap orang.
//  - Slide dengan angka hitung naik: gelembung "hujan" masuk dari atas.
//  - Slide terakhir: gelembung meledak keluar lalu balik lagi.
//  - Kamera bergeser pelan tiap pindah slide (efek parallax).
// Kalau Three.js gagal dimuat (offline), semua fungsi diam saja dan story tetap jalan.
(function () {
  if (typeof THREE === 'undefined') return;

  const COLORS = [0x25d366, 0x34b7f1, 0xffd23f, 0xff6b4a, 0xff8fb8, 0x9b7bff];
  const COUNT = 18;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);

  let renderer, scene, cam, geo, canvas, parent;
  let bubbles = [], camT = { x: 0, y: 0 }, run = 0, W = 0, H = 0;

  // Bentuk gelembung chat: kotak membulat + ekor kecil di kiri bawah
  function makeGeo() {
    const w = 1.7, h = 1, r = .32, x = -w / 2, y = -h / 2, s = new THREE.Shape();
    s.moveTo(x + .35, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + .4); s.lineTo(x - .3, y - .12); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2, curveSegments: 6 });
    g.center();
    return g;
  }

  function init() {
    if (renderer) return;
    parent = document.getElementById('frame');
    canvas = document.createElement('canvas');
    canvas.className = 'gl';
    parent.insertBefore(canvas, parent.firstChild);
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true }); // biar bisa ikut ke gambar share
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    scene = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(50, 1, .1, 60);
    cam.position.set(0, 0, 12);
    scene.add(new THREE.AmbientLight(0xffffff, .75));
    const sun = new THREE.DirectionalLight(0xffffff, .9);
    sun.position.set(3, 5, 8);
    scene.add(sun);
    geo = makeGeo();
    window.addEventListener('resize', () => { if (run) resize(); });
  }

  function resize() {
    const r = parent.getBoundingClientRect();
    W = r.width; H = r.height;
    if (!W || !H) return;
    renderer.setSize(W, H, false);
    cam.aspect = W / H;
    cam.updateProjectionMatrix();
  }

  // Warna dibagi sesuai porsi pesan: 5 orang teratas + sisanya
  function pickColors(people) {
    const total = people.reduce((a, p) => a + p.n, 0) || 1;
    const w = people.slice(0, 5).map(p => p.n / total);
    w.push(Math.max(0, 1 - w.reduce((a, b) => a + b, 0)));
    return () => {
      let x = Math.random(), i = 0;
      while (i < w.length - 1 && x > w[i]) x -= w[i++];
      return COLORS[i];
    };
  }

  function build(people) {
    bubbles.forEach(b => { scene.remove(b.mesh); b.mesh.material.dispose(); });
    bubbles = [];
    const color = pickColors(people);
    const halfH = Math.tan(25 * Math.PI / 180) * 12, halfW = halfH * (W / H || .5);
    for (let i = 0; i < COUNT; i++) {
      const mat = new THREE.MeshLambertMaterial({ color: color(), transparent: true, opacity: .22, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, mat);
      const s = rnd(.4, .85);
      mesh.scale.set(s * (i % 2 ? 1 : -1), s, s); // bergantian: pesan masuk / keluar
      scene.add(mesh);
      bubbles.push({
        mesh, ph: rnd(0, 6.28), sp: rnd(.4, .9),
        hx: rnd(-1.5, 1.5) * halfW, hy: rnd(-1.4, 1.4) * halfH, hz: rnd(-10, -1),
        d: new THREE.Vector3(), v: new THREE.Vector3(), ax: 0, ay: 0, vx: 0, vy: 0,
      });
    }
  }

  function frame(id, last, t) {
    if (id !== run) return;
    const dt = Math.min(.05, (t - last) / 1000), time = t / 1000;
    cam.position.x += (camT.x - cam.position.x) * Math.min(1, dt * 2);
    cam.position.y += (camT.y - cam.position.y) * Math.min(1, dt * 2);
    cam.lookAt(0, 0, 0);
    draw(dt, time);
    requestAnimationFrame(n => frame(id, t, n));
  }

  function draw(dt, time) {
    for (const b of bubbles) {
      // pegas: tarik balik ke posisi asal setelah "hujan" atau "ledakan"
      b.v.addScaledVector(b.d, -5 * dt).addScaledVector(b.v, -2.2 * dt);
      b.d.addScaledVector(b.v, dt);
      b.ax += b.vx * dt; b.vx *= 1 - 2 * dt;
      b.ay += b.vy * dt; b.vy *= 1 - 2 * dt;
      b.mesh.position.set(
        b.hx + b.d.x + Math.sin(time * b.sp + b.ph) * .25,
        b.hy + b.d.y + Math.cos(time * b.sp * .8 + b.ph) * .3,
        b.hz + b.d.z);
      b.mesh.rotation.set(Math.sin(time * .3 + b.ph) * .3 + b.ax, Math.sin(time * .4 + b.ph) * .7 + b.ay, Math.sin(time * .2 + b.ph) * .15);
    }
    renderer.render(scene, cam);
  }

  window.Scene3D = {
    start(S) {
      try {
        init();
        parent.insertBefore(canvas, parent.firstChild);
        resize();
        build(S.people);
        camT = { x: 0, y: 0 }; cam.position.set(0, 0, 12);
        const id = ++run;
        if (reduce) { draw(0, 0); return; }
        requestAnimationFrame(t => frame(id, t, t));
      } catch (e) { console.warn('Animasi 3D dimatikan:', e); run++; }
    },
    stop() { run++; },
    // rain = slide dengan angka hitung naik; last = slide terakhir
    slide(i, n, rain) {
      if (!run || reduce) return;
      camT = { x: Math.sin(i * 1.1) * 1.6, y: Math.cos(i * .8) * 2 };
      if (i === n - 1) {
        for (const b of bubbles) {
          b.v.set(rnd(-1, 1), rnd(-1, 1), rnd(-.3, 1)).normalize().multiplyScalar(rnd(8, 18));
          b.vx = rnd(-10, 10); b.vy = rnd(-10, 10);
        }
      } else if (rain) {
        for (const b of bubbles) { b.d.set(rnd(-1, 1), rnd(7, 16), 0); b.v.set(0, 0, 0); b.vy = rnd(-4, 4); }
      }
    },
  };
})();
