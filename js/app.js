{
const $ = id => document.getElementById(id), P = PRODUCTS, by = id => P.find(p => p.id === id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const usd = n => '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const svg = i => `<svg aria-hidden="true"><use href="#i-${i}"/></svg>`;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, G = window.gsap && !calm ? gsap : null;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const FREE = 150, SHIP = 6, IVA = .15, PAGE = 8;

let cart = load('nodica-cart', {}), favs = load('nodica-favs', []);
for (const k in cart) if (!by(k)) delete cart[k];
favs = favs.filter(by);
const f = { cat: '', brand: '', q: '', sort: 'rel', fav: false, n: PAGE };

/* ---------- Catálogo ---------- */
const all = [{ id: '', name: 'Todo' }, ...CATS];
$('tabs').innerHTML = all.map(c => `<button data-cat="${c.id}">${c.name}</button>`).join('');
$('fcats').innerHTML = CATS.map(c => `<li><a href="#catalogo" data-cat="${c.id}">${c.name}</a></li>`).join('');
$('cats').innerHTML = CATS.map(c => `<button data-cat="${c.id}" data-go><i><img src="img/${c.img}.webp" alt="" style="object-position:${c.pos || '50% 50%'};${c.zoom ? `transform:scale(${c.zoom});transform-origin:${c.pos}` : ''}"></i><span><b>${c.name}</b>${c.note}</span></button>`).join('');
$('marcas').innerHTML = [...new Set(P.map(p => p.brand))].filter(b => b !== 'Genérico').map(b => `<button data-brand="${b}">${b}</button>`).join('');

$('grid').innerHTML = P.map(p => `<article class="card" data-id="${p.id}" data-flip-id="${p.id}">
  <button class="pic ${p.cover ? 'cover' : ''}" data-ver="${p.id}" aria-label="Ver ${esc(p.name)}"><img src="img/${p.img}.webp" alt="${esc(p.name)}" loading="lazy" width="760" height="620"></button>
  <span class="tag">${p.tag}</span><button class="ic fav" data-fav="${p.id}" aria-label="Guardar ${esc(p.name)} en favoritos">${svg('heart')}</button>
  <h3><button data-ver="${p.id}">${esc(p.name)}</button></h3><p>${esc(p.line)}</p>
  <div class="buy"><strong>${usd(p.price)}</strong><button class="btn dark" data-add="${p.id}" aria-label="Agregar ${esc(p.name)} al carrito">Agregar</button></div></article>`).join('');
const cards = Object.fromEntries([...$('grid').children].map(c => [c.dataset.id, c]));

function found() {
  const w = norm(f.q).split(/\s+/).filter(Boolean);
  const r = P.filter(p => (!f.cat || p.cat.includes(f.cat)) && (!f.brand || p.brand === f.brand) && (!f.fav || favs.includes(p.id)) &&
    (!w.length || (t => w.every(x => t.includes(x)))(norm([p.brand, p.name, p.tag, p.line, p.cat.map(c => CATS.find(k => k.id === c).name), ...Object.values(p.specs)].join(' ')))));
  return f.sort === 'rel' ? r : r.sort({ asc: (a, b) => a.price - b.price, desc: (a, b) => b.price - a.price, az: (a, b) => a.name.localeCompare(b.name) }[f.sort]);
}
function show(animate = true) {
  const r = found(), vis = r.slice(0, f.n), move = animate && G && window.Flip, st = move && Flip.getState('.card');
  P.forEach(p => cards[p.id].hidden = !vis.includes(p));
  $('grid').append(...vis.map(p => cards[p.id]));
  $('cuenta').textContent = `${r.length} ${r.length === 1 ? 'producto' : 'productos'}${f.brand ? ' de ' + f.brand : ''}${f.fav ? ' en favoritos' : ''}`;
  $('vacio').hidden = r.length > 0;
  const noFav = f.fav && !favs.length;
  $('vtit').textContent = noFav ? 'Aún no tienes favoritos' : 'No encontramos ese producto';
  $('vtxt').textContent = noFav ? 'Toca el corazón de un producto para guardarlo aquí.' : 'Prueba con otra palabra o quita los filtros.';
  $('limpiar').textContent = noFav ? 'Ver todo el catálogo' : 'Quitar filtros';
  $('mas').hidden = r.length <= f.n;
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === f.cat));
  document.querySelectorAll('#marcas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.brand === f.brand));
  $('bfav').setAttribute('aria-pressed', f.fav);
  if (move) Flip.from(st, { duration: .45, ease: 'power2.out', absolute: false, onEnter: e => G.fromTo(e, { scale: .94 }, { scale: 1, duration: .35, clearProps: 'transform' }), onComplete: () => window.ScrollTrigger && ScrollTrigger.refresh() });
  else window.ScrollTrigger && ScrollTrigger.refresh();
}
const go = () => $('catalogo').scrollIntoView();
const set = (o, jump) => { Object.assign(f, { n: PAGE }, o); $('buscar').value = f.q; show(!jump); jump && go(); };

/* ---------- Carrito y favoritos ---------- */
const count = () => Object.values(cart).reduce((a, b) => a + b, 0);
const sub = () => Object.entries(cart).reduce((a, [k, n]) => a + by(k).price * n, 0);
const ship = () => sub() >= FREE ? 0 : SHIP;
function paint() {
  const n = count(), s = sub(), left = FREE - s;
  $('ncart').hidden = !n; $('ncart').textContent = n; $('bcart').setAttribute('aria-label', `Abrir carrito, ${n} productos`);
  $('nfav').hidden = !favs.length; $('nfav').textContent = favs.length;
  document.querySelectorAll('[data-fav]').forEach(b => b.setAttribute('aria-pressed', favs.includes(b.dataset.fav)));
  $('ship').hidden = $('sum').hidden = !n;
  $('ship').innerHTML = `${left > 0 ? `Te faltan <b>${usd(left)}</b> para el envío gratis` : '<b>Tienes envío gratis</b>'}<div class="bar"><i style="width:${Math.min(100, s / FREE * 100)}%"></i></div>`;
  $('lines').innerHTML = n ? Object.entries(cart).map(([k, q]) => { const p = by(k); return `<div class="ln"><img src="img/${p.img}.webp" alt=""><div><b>${esc(p.name)}</b><div class="qty"><button data-less="${k}" aria-label="Quitar uno">−</button><span>${q}</span><button data-more="${k}" aria-label="Agregar uno">+</button></div></div><strong>${usd(p.price * q)}</strong></div>`; }).join('')
    : '<div class="void"><p>Tu carrito está vacío.</p><button class="btn dark" data-close data-shop>Ver catálogo</button></div>';
  const t = s + ship();
  $('sum').innerHTML = `<p><span>Subtotal</span><span>${usd(s)}</span></p><p><span>Envío</span><span>${ship() ? usd(SHIP) : 'Gratis'}</span></p><p><span>IVA 15 % incluido en productos</span><span>${usd(+(s - s / (1 + IVA)).toFixed(2))}</span></p><p class="tot"><span>Total</span><span>${usd(t)}</span></p><button class="btn dark full" id="bpay">Continuar con la entrega</button>`;
  save('nodica-cart', cart); save('nodica-favs', favs);
}
let tt; const toast = m => { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 2200); };
function add(id, src) {
  cart[id] = (cart[id] || 0) + 1; paint(); toast(`${by(id).name} está en tu carrito`);
  if (!G || !src || src.closest('dialog')) return;
  // La foto vuela hasta el carrito
  const a = src.getBoundingClientRect(), b = $('bcart').getBoundingClientRect(), i = new Image(); i.src = src.src; i.className = 'fly';
  Object.assign(i.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' }); document.body.append(i);
  G.timeline({ onComplete: () => i.remove() })
    .to(i, { x: b.left + 22 - a.left - a.width / 2, duration: .7, ease: 'power1.in' }, 0)
    .to(i, { y: b.top + 22 - a.top - a.height / 2, duration: .7, ease: 'power2.out' }, 0)
    .to(i, { scale: .08, rotation: 14, duration: .7, ease: 'power2.in' }, 0)
    .fromTo('#bcart svg', { scale: 1 }, { scale: 1.35, duration: .14, yoyo: true, repeat: 1 }, .66);
}
function view(id) {
  const p = by(id);
  $('prod').innerHTML = `<div class="pv"><img class="${p.cover ? 'cover' : ''}" src="img/${p.img}.webp" alt="${esc(p.name)}"><div><button class="ic" data-close aria-label="Cerrar">${svg('x')}</button>${p.brand === 'Genérico' ? '' : `<p class="br">${p.brand}</p>`}<h2>${esc(p.name)}</h2><strong>${usd(p.price)}</strong><dl>${Object.entries(p.specs).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}<div><dt>Envío</dt><dd>${p.price >= FREE ? 'Gratis' : usd(SHIP)}</dd></div></dl><button class="btn dark full" data-add="${id}">Agregar al carrito</button></div></div>`;
  $('dprod').showModal();
}

/* ---------- Eventos ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-cat],[data-brand],[data-ver],[data-add],[data-fav],[data-less],[data-more],[data-close],[data-q],[data-part]');
  if (e.target.tagName === 'DIALOG') return e.target.close();
  if (e.target.id === 'bpay') { $('dcart').close(); $('fpay').hidden = false; $('ok').hidden = true; $('tpay').textContent = 'Datos de entrega'; return $('dpay').showModal(); }
  if (!t) return; const d = t.dataset;
  if ('cat' in d) { const tab = t.parentElement.id === 'tabs'; if (!tab) e.preventDefault(); set({ cat: d.cat, ...(tab ? {} : { brand: '', q: '', fav: false }) }, !tab); }
  else if (d.brand) set({ brand: f.brand === d.brand ? '' : d.brand, cat: '', q: '', fav: false }, true);
  else if (d.q) { e.preventDefault(); set({ q: d.q, cat: d.in || '', brand: '', fav: false }, true); }
  else if (d.ver) view(d.ver);
  else if (d.add) { add(d.add, t.closest('.card')?.querySelector('img')); if (t.closest('dialog')) { $('dprod').close(); $('dcart').showModal(); } }
  else if (d.fav) { const on = favs.includes(d.fav); favs = on ? favs.filter(x => x !== d.fav) : [...favs, d.fav]; paint(); toast(on ? 'Quitado de favoritos' : 'Guardado en favoritos'); if (f.fav) show(); }
  else if (d.more || d.less) { const k = d.more || d.less, up = !!d.more; cart[k] += up ? 1 : -1; if (!cart[k]) delete cart[k]; paint(); (document.querySelector(`[data-${up ? 'more' : 'less'}="${k}"]`) || $('dcart').querySelector('[data-close]')).focus(); }
  else if (d.part) toPart(+d.part);
  else if ('close' in d) { t.closest('dialog').close(); 'shop' in d && go(); }
});
$('bcart').onclick = () => $('dcart').showModal();
$('bfav').onclick = () => set({ fav: !f.fav, cat: '', brand: '', q: '' }, true);
$('buscar').oninput = e => { f.q = e.target.value; f.n = PAGE; if (f.q) { f.cat = f.brand = ''; f.fav = false; } show(false); };
$('fbuscar').onsubmit = e => { e.preventDefault(); go(); };
$('orden').onchange = e => { f.sort = e.target.value; show(); };
$('mas').onclick = () => { f.n += PAGE; show(); };
$('limpiar').onclick = () => set({ cat: '', brand: '', q: '', fav: false });
const menu = o => { $('nav').classList.toggle('open', o); $('bmenu').setAttribute('aria-expanded', o); };
$('bmenu').onclick = () => menu(!$('nav').classList.contains('open'));
$('nav').onclick = e => e.target.tagName === 'A' && menu(false);
$('fnews').onsubmit = e => { e.preventDefault(); const ok = /^\S+@\S+\.\S+$/.test($('correo').value.trim()); $('mnews').textContent = ok ? 'Listo. En la tienda real recibirías un correo para confirmar.' : 'Escribe un correo completo, como nombre@correo.com.'; if (ok) $('correo').value = ''; };
$('fpay').oninput = e => { e.target.removeAttribute('aria-invalid'); $('perr').textContent = ''; };
$('fpay').onsubmit = e => {
  e.preventDefault(); let first;
  for (const [i, ok] of [['pnombre', v => v.trim().length > 2], ['ptel', v => v.replace(/\D/g, '').length >= 7], ['pdir', v => v.trim().length > 4]]) { const el = $(i), g = ok(el.value); el.setAttribute('aria-invalid', !g); if (!g && !first) first = el; }
  $('perr').textContent = first ? { pnombre: 'Escribe tu nombre y apellido.', ptel: 'Escribe un teléfono de al menos 7 dígitos.', pdir: 'Escribe la dirección de entrega.' }[first.id] : '';
  if (first) return first.focus();
  const pago = document.querySelector('[name=pago]:checked').value, rows = Object.entries(cart).map(([k, n]) => [`${n} × ${by(k).name}`, usd(by(k).price * n)]);
  rows.push(['Envío', ship() ? usd(SHIP) : 'Gratis'], ['Total', usd(sub() + ship())]);
  const text = `Pedido Nódica (demostración)\n${rows.map(r => r.join(': ')).join('\n')}\nEntrega: ${$('pnombre').value}, ${$('pdir').value}, ${$('pciudad').value}\nPago: ${pago}`;
  $('fpay').hidden = true; $('ok').hidden = false; $('tpay').textContent = 'Pedido registrado';
  $('ok').innerHTML = `<p>Gracias, ${esc($('pnombre').value.trim().split(' ')[0])}. Esta es una demostración, así que no se cobró nada.</p><ul>${rows.map(r => `<li><span>${esc(r[0])}</span><b>${r[1]}</b></li>`).join('')}</ul><p>Entrega en ${esc($('pdir').value)}, ${esc($('pciudad').value)}. ${pago}.</p><div class="row"><button class="btn dark" id="bcopy">Copiar resumen</button><button class="btn line" data-close>Seguir comprando</button></div>`;
  $('bcopy').onclick = () => navigator.clipboard.writeText(text).then(() => toast('Resumen copiado'), () => toast('No se pudo copiar'));
  cart = {}; paint(); $('fpay').reset();
};

/* ---------- Laptop por dentro ---------- */
const PARTS = [
  ['Pantalla', 'Es lo que miras todo el día. OLED da más contraste, y 144 Hz hacen más fluidos los juegos.', 'Ver laptops OLED', 'oled', 'laptops'],
  ['Teclado', 'Revisa que tenga distribución en español y teclas retroiluminadas si trabajas de noche.', 'Ver teclados', 'teclado mecanico', 'accesorios'],
  ['Procesador y memoria', 'El procesador marca la velocidad y la RAM cuántas tareas aguanta a la vez. Los ventiladores evitan que baje el ritmo.', 'Ver laptops potentes', '144', 'laptops'],
  ['Batería', 'Compara su capacidad en Wh. A igual consumo, más Wh significan más horas lejos del enchufe.', 'Ver laptops para viajar', 'viaje', 'laptops'],
  ['Carcasa', 'El metal pesa un poco más que el plástico, pero resiste mejor y ayuda a disipar el calor.', 'Ver todas las laptops', 'laptops', 'laptops'],
];
$('partes').innerHTML = PARTS.map(([n, t, l, q, c], i) => `<li><button data-part="${i}"><b>${n}</b></button><div>${t}<br><a href="#catalogo" data-q="${q}" data-in="${c || ''}">${l}</a></div></li>`).join('');
let hero, inner, cur = -2;
const focus = i => { if (i === cur) return; cur = i; [...$('partes').children].forEach((l, k) => { l.classList.toggle('on', k === Math.max(0, i)); l.firstChild.setAttribute('aria-expanded', k === Math.max(0, i)); }); if (inner) { inner.state.focus = i; calm && inner.render(); } };
const START = .3, part = p => p < START * .8 ? -1 : Math.min(4, Math.floor((p - START * .8) / (1 - START * .8) * 5));
function toPart(i) {
  if (!G) return focus(i);
  const s = $('por-dentro'), top = s.getBoundingClientRect().top + scrollY, len = s.offsetHeight - innerHeight;
  scrollTo({ top: top + len * (START * .8 + (i + .5) / 5 * (1 - START * .8)), behavior: 'smooth' });
}

function scenes() {
  try {
    hero = new LaptopStage($('c1'), { fit: 4.9, tall: 3.5, y: -.72 });
    inner = new LaptopStage($('c2'), { fit: 4.5, tall: 6.7, y: -.85, shadow: false, exposure: 1.25, rx: .4, ry: -.6 });
  } catch (err) {
    document.querySelectorAll('.stage canvas,#nota').forEach(c => c.hidden = true); document.querySelectorAll('.fallback').forEach(i => i.hidden = false); hero = inner = null;
  }
  if (!G) { if (inner) { Object.assign(inner.state, { explode: 1, lid: 1.75 }); inner.render(); } return; }
  G.registerPlugin(ScrollTrigger, Flip);
  if (hero) {
    G.from(hero.state, { lid: .5, ry: -1.25, duration: 1.9, ease: 'power3.out' });
    const roll = { v: 0 }; let base = null;
    G.to(roll, { v: 1, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .6 }, onUpdate: () => { hero.root.parent && (hero.drag.tx += (roll.v - (base ?? 0)) * 1.1); base = roll.v; } });
  }
  if (inner) {
    Object.assign(inner.state, { s: 1.3, y: .1 });
    G.timeline({ scrollTrigger: { trigger: '.inside', start: 'top top', end: 'bottom bottom', scrub: .5, onUpdate: s => focus(part(s.progress)) } })
      .to(inner.state, { explode: 1, lid: 1.7, rx: .44, s: 1, y: 0, duration: START, ease: 'power1.inOut' }, 0)
      .to(inner.state, { ry: .55, duration: 1, ease: 'none' }, 0);
  } else ScrollTrigger.create({ trigger: '.inside', start: 'top top', end: 'bottom bottom', onUpdate: s => focus(part(s.progress)) });
  // Profundidad en fotos: se mueven un poco más lento que la página
  document.querySelectorAll('.cats i,.promo img').forEach(el => G.fromTo(el, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  // Inclinación 3D de la foto al pasar el mouse
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) document.querySelectorAll('.pic').forEach(b => {
    const i = b.firstElementChild, x = G.quickTo(i, 'rotationY', { duration: .4 }), y = G.quickTo(i, 'rotationX', { duration: .4 }), s = G.quickTo(i, 'scale', { duration: .4 });
    b.onpointermove = e => { const r = b.getBoundingClientRect(); x(((e.clientX - r.left) / r.width - .5) * 22); y(((e.clientY - r.top) / r.height - .5) * -18); s(1.06); };
    b.onpointerleave = () => { x(0); y(0); s(1); };
  });
  addEventListener('load', () => ScrollTrigger.refresh());
}

/* ---------- Inicio ---------- */
const FIELDS = ['correo', 'pnombre', 'ptel', 'pciudad', 'pdir'];
function start(d = {}) {
  d.f && Object.assign(f, d.f); d.v && FIELDS.forEach((k, i) => { if (d.v[i]) $(k).value = d.v[i]; });
  $('buscar').value = f.q; $('orden').value = f.sort;
  show(false); paint(); focus(-1); scenes();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ f, v: FIELDS.map(k => $(k).value) }));
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}
