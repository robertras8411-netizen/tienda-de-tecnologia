// Laptop 3D construida con Three.js. Cada capa es un grupo para poder separarla.
window.LaptopStage = class {
  constructor(canvas, opt = {}) {
    this.canvas = canvas; this.opt = opt;
    this.state = { lid: 1.95, explode: 0, rx: opt.rx ?? .34, ry: opt.ry ?? -.55, y: 0, s: 1, focus: -1 };
    this.drag = { x: 0, y: 0, tx: 0, ty: 0 };
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.outputEncoding = THREE.sRGBEncoding;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = opt.exposure ?? 1.1;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(28, 1, .1, 60);
    this.scene.environment = this.studio();
    const key = new THREE.DirectionalLight(0xffffff, .9); key.position.set(-3, 5, 4); this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x7a5cff, 1.1); rim.position.set(4, 2, -4); this.scene.add(rim);
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.build(); this.resize();
    this.ro = new ResizeObserver(() => { this.resize(); this.render(); }); this.ro.observe(canvas.parentElement);
    this.io = new IntersectionObserver(e => { this.on = e[0].isIntersecting; this.on && this.loop(); }); this.io.observe(canvas);
    this.still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.pointer(); this.render();
  }
  // Estudio de luz virtual: paneles luminosos que se reflejan en el metal
  studio() {
    const s = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1);
    const add = (c, i, p, sc) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.scale.set(...sc); s.add(m); };
    add(0x8f9bc4, .55, [0, 0, 0], [20, 20, 20]);
    add(0xffffff, 7, [0, 8, 1], [9, .2, 5]); add(0xdfe8ff, 5, [-8, 2, 3], [.2, 6, 5]);
    add(0x6a4dff, 5, [8, 1, -3], [.2, 5, 6]); add(0x2f6bff, 3, [0, 2, -9], [9, 3, .2]);
    const g = new THREE.PMREMGenerator(this.renderer), t = g.fromScene(s, .03).texture; g.dispose(); return t;
  }
  slab(w, d, h, rad, mat, bevel = .012) {
    const s = new THREE.Shape(), x = w / 2 - bevel, y = d / 2 - bevel, q = rad;
    s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.quadraticCurveTo(x, -y, x, -y + q); s.lineTo(x, y - q); s.quadraticCurveTo(x, y, x - q, y);
    s.lineTo(-x + q, y); s.quadraticCurveTo(-x, y, -x, y - q); s.lineTo(-x, -y + q); s.quadraticCurveTo(-x, -y, -x + q, -y);
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(h - bevel * 2, .001), bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 });
    g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0);
    return new THREE.Mesh(g, mat);
  }
  build() {
    const M = (color, metalness, roughness, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, envMapIntensity: metalness > .7 ? .62 : .16, ...extra });
    const metal = () => M(0xa3aac0, .92, .34), dark = () => M(0x10131c, .3, .55);
    const W = 3.3, D = 2.25, at = (m, x, y, z, p) => { m.position.set(x, y, z); p.add(m); return m; };
    const L = this.layers = Object.fromEntries(['lid', 'deck', 'board', 'battery', 'base'].map(k => { const g = new THREE.Group(); this.root.add(g); return [k, g]; }));

    // Carcasa inferior
    at(this.slab(W, D, .06, .16, metal()), 0, 0, 0, L.base);
    at(this.slab(W - .14, D - .14, .012, .1, dark(), .003), 0, .056, 0, L.base);
    [[-1.4, .9], [1.4, .9], [-1.4, -.9], [1.4, -.9]].forEach(([x, z]) => at(new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .03, 20), metal()), x, .07, z, L.base));

    // Batería: cuatro celdas
    [[-1.02, .72], [-.35, .66], [.35, .66], [1.02, .72]].forEach(([x, w]) => {
      at(this.slab(w - .04, .72, .035, .04, M(0x20242f, .2, .6)), x, .062, .56, L.battery);
      at(this.slab(w - .22, .1, .003, .02, M(0x2f6bff, .1, .5), .001), x, .098, .72, L.battery);
    });

    // Placa: procesador, memoria, ventiladores y tubo de calor
    at(this.slab(2.5, .92, .014, .05, M(0x123a35, .3, .5), .003), 0, .062, -.5, L.board);
    at(this.slab(.42, .42, .03, .02, M(0xd8dcea, .95, .22)), 0, .076, -.5, L.board);
    at(this.slab(.2, .2, .012, .01, dark(), .003), 0, .105, -.5, L.board);
    [.42, .56, .7].forEach(x => at(this.slab(.09, .5, .022, .008, M(0x0c0f16, .2, .4), .003), x, .076, -.42, L.board));
    [-.45, -.62].forEach(x => at(this.slab(.13, .13, .022, .008, M(0x0c0f16, .2, .4), .003), x, .076, -.32, L.board));
    const copper = M(0xd98a55, 1, .28);
    at(this.slab(2.1, .06, .016, .02, copper, .004), 0, .108, -.66, L.board);
    at(this.slab(2.1, .06, .016, .02, copper, .004), 0, .108, -.76, L.board);
    this.fans = [-1.12, 1.12].map(x => {
      const f = new THREE.Group(); at(new THREE.Mesh(new THREE.CylinderGeometry(.33, .33, .03, 40), dark()), x, .085, -.52, L.board);
      const blade = new THREE.BoxGeometry(.24, .012, .022), bm = M(0x7e88a6, .6, .4);
      for (let i = 0; i < 18; i++) { const b = new THREE.Mesh(blade, bm), a = i / 18 * Math.PI * 2; b.position.set(Math.cos(a) * .18, 0, Math.sin(a) * .18); b.rotation.y = -a + .35; f.add(b); }
      f.add(new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .02, 24), metal())); return at(f, x, .106, -.52, L.board);
    });

    // Tapa del teclado
    at(this.slab(W, D, .108, .16, metal()), 0, .062, 0, L.deck);
    at(this.slab(2.86, 1.02, .004, .05, M(0x0b0e16, .2, .7), .001), 0, .169, -.38, L.deck);
    at(this.slab(1.15, .72, .004, .05, M(0xbcc2d4, .8, .24), .001), 0, .169, .62, L.deck);
    const rows = [[14, 1], [14, 1], [13, 1.08], [12, 1.17], [11, 1.28]], keys = [];
    rows.forEach(([n, k], r) => { const u = 2.74 / n; for (let i = 0; i < n; i++) keys.push([-1.37 + u * (i + .5), -.76 + r * .165, u - .026, .138]); });
    [[-1.27, .2], [-1.05, .2], [-.83, .2], [0, 1.4], [.83, .2], [1.05, .2], [1.27, .2]].forEach(([x, w]) => keys.push([x, .065, w - .02, .138]));
    const kg = new THREE.BoxGeometry(1, 1, 1), im = new THREE.InstancedMesh(kg, M(0x1b2030, .1, .55, { emissive: 0x2b2f6e, emissiveIntensity: .15 }), keys.length), m4 = new THREE.Matrix4();
    keys.forEach(([x, z, w, d], i) => { m4.makeScale(w, .02, d); m4.setPosition(x, .182, z); im.setMatrixAt(i, m4); }); L.deck.add(im);
    at(new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, 2.5, 24), dark()), 0, .165, -D / 2 + .02, L.deck).rotation.z = Math.PI / 2;

    // Pantalla: gira sobre la bisagra; su imagen es un shader
    const hinge = this.hinge = new THREE.Group(); hinge.position.set(0, .18, -D / 2 + .02); L.lid.add(hinge);
    at(this.slab(W, D - .05, .05, .16, metal()), 0, 0, D / 2 - .02, hinge);
    at(this.slab(W - .05, D - .1, .006, .14, M(0x05060a, .1, .25), .002), 0, -.006, D / 2 - .02, hinge);
    this.uni = { t: { value: 2 }, on: { value: 1 } };
    const sm = new THREE.ShaderMaterial({ uniforms: this.uni,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 v;uniform float t,on;
        void main(){vec2 p=v*vec2(1.6,1.);float g=0.;vec3 c=mix(vec3(.015,.02,.10),vec3(.05,.07,.30),v.y);
        for(int i=0;i<6;i++){float f=float(i);
          float y=.16+f*.115+.20*sin(p.x*2.1+t*.22+f*.55)+.09*sin(p.x*4.3-t*.31+f*1.3);
          float d=p.y-y;float body=smoothstep(.0,.012,d)*smoothstep(.34,.0,d);
          vec3 k=mix(vec3(.05,.33,1.),vec3(.58,.20,1.),clamp(f/5.+.25*sin(p.x*2.+t*.2),0.,1.));
          k=mix(k,vec3(.80,.72,1.),smoothstep(.045,.0,d)*.75);
          c=mix(c,k*(.45+.55*smoothstep(.34,.0,d)),body*.82);}
        c*=.86+.22*v.y;gl_FragColor=vec4(c*on,1.);}` });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(W - .2, D - .3), sm);
    scr.rotation.x = Math.PI / 2; at(scr, 0, -.0085, D / 2 + .0, hinge);
    at(new THREE.Mesh(new THREE.CircleGeometry(.014, 16), M(0x27304a, .4, .2)), 0, -.009, D - .11, hinge).rotation.x = Math.PI / 2;

    // Sombra de contacto
    if (this.opt.shadow !== false) {
      const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 10, 128, 128, 126);
      g.addColorStop(0, 'rgba(18,22,60,.62)'); g.addColorStop(.55, 'rgba(18,22,60,.24)'); g.addColorStop(1, 'rgba(18,22,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
      this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }));
      this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.y = -.03; this.root.add(this.shadow);
    }
    this.mats = Object.values(L).map(g => { const a = []; g.traverse(o => o.material && o.material.emissive && a.push([o.material, o.material.emissive.clone(), o.material.emissiveIntensity])); return a; });
  }
  pointer() {
    const c = this.canvas; let from = null;
    c.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY, this.drag.tx, this.drag.ty]; c.setPointerCapture(e.pointerId); c.classList.add('grab'); });
    c.addEventListener('pointermove', e => { if (from) { this.drag.tx = from[2] + (e.clientX - from[0]) * .008; if (e.pointerType === 'mouse') this.drag.ty = Math.max(-.3, Math.min(.7, from[3] + (e.clientY - from[1]) * .005)); if (this.still) this.render(); } });
    ['pointerup', 'pointercancel'].forEach(k => c.addEventListener(k, () => { from = null; c.classList.remove('grab'); }));
  }
  resize() {
    const b = this.canvas.parentElement.getBoundingClientRect(); if (!b.width || !b.height) return;
    this.renderer.setSize(b.width, b.height, false); const a = this.camera.aspect = b.width / b.height;
    const fit = this.opt.fit ?? 4.6; this.camera.position.set(0, 0, Math.max(fit / a, this.opt.tall ?? 3.5) / (2 * Math.tan(14 * Math.PI / 180)));
    this.camera.updateProjectionMatrix();
  }
  render(time = 0) {
    const s = this.state, L = this.layers, e = s.explode, d = this.drag;
    d.x += (d.tx - d.x) * (this.still ? 1 : .12); d.y += (d.ty - d.y) * (this.still ? 1 : .12);
    this.hinge.rotation.x = -s.lid;
    L.base.position.y = -e * 1.75; L.battery.position.y = -e * 1.15; L.board.position.y = -e * .5; L.deck.position.y = e * .72; L.lid.position.y = e * 1.12;
    this.root.rotation.set(s.rx + d.y, s.ry + d.x, 0); this.root.scale.setScalar(s.s); this.root.position.y = (this.opt.y ?? -.62) + s.y;
    this.mats.forEach((a, i) => a.forEach(([m, c, k]) => { const f = s.focus === i; m.emissive.lerp(f ? LaptopStage.glow : c, this.still ? 1 : .12); m.emissiveIntensity += ((f ? .42 : k) - m.emissiveIntensity) * (this.still ? 1 : .12); }));
    if (!this.still) { this.uni.t.value = 2 + time / 1000; this.fans.forEach((f, i) => f.rotation.y = time * .004 * (i ? -1 : 1)); }
    this.renderer.render(this.scene, this.camera);
  }
  loop() {
    if (this.running) return; this.running = true;
    const f = t => { if (!this.on || this.paused) { this.running = false; return; } this.render(t); if (this.still) { this.running = false; return; } requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }
};
if (window.THREE) LaptopStage.glow = new THREE.Color(0x3b5bff);
