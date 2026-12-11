'use strict';

/* =========================================================
   La Previa — Sistema interno de bar & bolsa de tragos
   100% frontend. Persistencia en localStorage.
   ========================================================= */

const STORAGE_KEY = 'laPrevia.state.v1';
const CATEGORIES = ['Tragos', 'Alcohol', 'Cócteles', 'Fernet', 'Cerveza'];
const CAT_ICON = { Tragos: '🥃', Alcohol: '🍾', 'Cócteles': '🍸', Fernet: '🥤', Cerveza: '🍺' };
const DEFAULT_MARKET = { stepPct: 0.5, stepAmount: 1000, minVolume: 10, maxMultiplier: 2 };
const HISTORY_POINTS = 30;

const fmtMoney = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
const fmtTime = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit' });
const money = (n) => fmtMoney.format(Math.round(n || 0));
const pct = (n) => `${(n || 0).toFixed(1).replace('.', ',')}%`;
const $ = (sel, root = document) => root.querySelector(sel);
let idCounter = 0;
const uid = () => `${Date.now().toString(36)}${(idCounter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');

/* ---------------- Datos de demo ---------------- */

function seedProducts() {
  // [nombre, categoría, precio base, stock, stock mínimo, peso de demanda en la demo]
  const raw = [
    ['Gin Tonic', 'Tragos', 7000, 60, 12, 6],
    ['Campari con naranja', 'Tragos', 6500, 50, 10, 3],
    ['Vodka con speed', 'Tragos', 7000, 45, 10, 4],
    ['Shot de tequila', 'Alcohol', 4000, 80, 15, 5],
    ['Shot de Jägermeister', 'Alcohol', 4500, 60, 12, 2],
    ['Botella de vodka', 'Alcohol', 45000, 8, 3, 0.4],
    ['Mojito', 'Cócteles', 8000, 40, 10, 3],
    ['Caipirinha', 'Cócteles', 7500, 40, 10, 2],
    ['Daiquiri de frutilla', 'Cócteles', 8000, 30, 8, 1],
    ['Fernet con coca', 'Fernet', 6000, 120, 20, 10],
    ['Jarra de fernet', 'Fernet', 15000, 30, 6, 3],
    ['Pinta rubia', 'Cerveza', 4500, 100, 20, 8],
    ['Pinta IPA', 'Cerveza', 5500, 70, 15, 3],
    ['Lata de cerveza', 'Cerveza', 3500, 14, 15, 2],
  ];
  return raw.map(([name, category, basePrice, stock, minStock, weight]) => ({
    id: uid(), name, category, basePrice,
    minPrice: Math.max(500, Math.round((basePrice * 0.7) / 500) * 500),
    stock, minStock,
    price: basePrice, prevPrice: basePrice, history: [basePrice],
    _w: weight,
  }));
}

function seedSongs() {
  const now = Date.now();
  return [
    ['De música ligera', 'Soda Stereo', 7, 'Mesa 4'],
    ['Muchachos', 'La Mosca', 5, ''],
    ['Fanático', 'Lali', 4, 'Cumple de Juli'],
    ['Tusa', 'Karol G', 3, ''],
    ['Lamento boliviano', 'Enanitos Verdes', 2, 'Barra'],
  ].map(([title, artist, votes, by], i) => ({
    id: uid(), title, artist, by, votes, played: false, ts: now - (60 - i * 8) * 60000, playedTs: null,
  }));
}

function seedPolla() {
  const now = Date.now();
  const final = { id: uid(), home: 'Boca', away: 'River', kickoff: now - 150 * 60000, prize: 'Un fernet con coca', status: 'finalizado', homeGoals: 2, awayGoals: 1 };
  const open = { id: uid(), home: 'Argentina', away: 'Colombia', kickoff: now + 90 * 60000, prize: 'Una jarra de fernet', status: 'abierto', homeGoals: null, awayGoals: null };
  const predictions = [
    [final, 'Mesa 4', 2, 1], [final, 'Juli', 1, 1], [final, 'Andrés', 3, 1], [final, 'Caro', 0, 2],
    [open, 'Mesa 4', 2, 0], [open, 'Andrés', 1, 1], [open, 'Caro', 1, 2],
  ].map(([m, name, home, away], i) => ({ id: uid(), matchId: m.id, name, home, away, ts: now - (140 - i * 10) * 60000 }));
  return { matches: [final, open], predictions };
}

function seedState() {
  const polla = seedPolla();
  const st = {
    version: 1, products: seedProducts(), sales: [], songs: seedSongs(), market: { ...DEFAULT_MARKET },
    matches: polla.matches, predictions: polla.predictions,
  };
  // Simula la primera parte de la noche para que la bolsa tenga movimiento.
  const totalW = st.products.reduce((a, p) => a + p._w, 0);
  const pick = () => {
    let r = Math.random() * totalW;
    for (const p of st.products) { r -= p._w; if (r <= 0) return p; }
    return st.products[0];
  };
  let t = Date.now() - 150 * 60000;
  for (let i = 0; i < 34; i++) {
    t += (2 + Math.random() * 3) * 60000;
    const p = pick();
    const qty = Math.min(p.stock, 1 + Math.floor(Math.random() * 3));
    if (qty > 0) recordSale(st, [{ productId: p.id, qty }], t);
  }
  st.products.forEach((p) => delete p._w);
  return st;
}

/* ---------------- Persistencia ---------------- */

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const st = JSON.parse(raw);
      if (st && Array.isArray(st.products)) {
        st.sales = Array.isArray(st.sales) ? st.sales : [];
        st.songs = Array.isArray(st.songs) ? st.songs : [];
        st.market = { ...DEFAULT_MARKET, ...(st.market || {}) };
        if (!Array.isArray(st.matches)) Object.assign(st, seedPolla()); // datos guardados antes de existir Apuestas
        st.predictions = Array.isArray(st.predictions) ? st.predictions : [];
        st.products.forEach((p) => {
          p.price ??= p.basePrice; p.prevPrice ??= p.price;
          if (!Array.isArray(p.history) || !p.history.length) p.history = [p.price];
        });
        return st;
      }
    }
  } catch (err) {
    console.warn('No se pudo leer el estado guardado:', err);
  }
  return seedState();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    toast('No se pudo guardar en este navegador (almacenamiento bloqueado o lleno).', 'err');
  }
}

/* ---------------- Motor de la bolsa ---------------- */

function unitsSold(st = state) {
  const units = {};
  for (const sale of st.sales) for (const it of sale.items) units[it.productId] = (units[it.productId] || 0) + it.qty;
  return units;
}

function marketSnapshot(st = state) {
  const units = unitsSold(st);
  const total = st.products.reduce((a, p) => a + (units[p.id] || 0), 0);
  const fair = st.products.length ? 100 / st.products.length : 0;
  const open = total >= st.market.minVolume;
  return { units, total, fair, open };
}

/**
 * Regla: la cuota de cada producto (unidades propias / unidades totales) se compara
 * con la cuota "justa" (100% / cantidad de productos). Por cada `stepPct` % por encima,
 * el precio sube `stepAmount`; por cada `stepPct` % por debajo, baja lo mismo.
 * Siempre entre el piso del producto y el techo (precio base × maxMultiplier).
 */
function computePrice(p, snap, m) {
  if (!snap.open || !snap.total) return p.basePrice;
  const share = ((snap.units[p.id] || 0) / snap.total) * 100;
  const raw = (share - snap.fair) / m.stepPct;
  const steps = Math.trunc(raw + Math.sign(raw) * 1e-9);
  const ceiling = Math.round(p.basePrice * m.maxMultiplier);
  return Math.min(ceiling, Math.max(p.minPrice, p.basePrice + steps * m.stepAmount));
}

function recalcPrices(st = state) {
  const snap = marketSnapshot(st);
  for (const p of st.products) {
    const next = computePrice(p, snap, st.market);
    p.prevPrice = p.price;
    p.price = next;
    p.history = [...(p.history || []), next].slice(-HISTORY_POINTS);
  }
}

function recordSale(st, items, ts = Date.now()) {
  const lines = items.map(({ productId, qty }) => {
    const p = st.products.find((x) => x.id === productId);
    return { productId, name: p.name, category: p.category, qty, unitPrice: p.price };
  });
  for (const l of lines) st.products.find((x) => x.id === l.productId).stock -= l.qty;
  const sale = { id: uid(), ts, items: lines, total: lines.reduce((a, l) => a + l.qty * l.unitPrice, 0) };
  st.sales.push(sale);
  recalcPrices(st);
  return sale;
}

/* ---------------- Estado de UI ---------------- */

let state = loadState();
const ui = {
  tab: 'ventas',
  cat: 'Todas',
  cart: [], // { productId, qty }
  editingId: null,
  songQuery: '',
  lastTicker: '',
};

const product = (id) => state.products.find((p) => p.id === id);
const cartQty = (id) => ui.cart.find((c) => c.productId === id)?.qty || 0;
const nightTotal = () => state.sales.reduce((a, s) => a + s.total, 0);
const trendOf = (p) => (p.price > p.basePrice ? 'up' : p.price < p.basePrice ? 'down' : 'flat');
const arrowOf = (p) => (p.price > p.prevPrice ? '▲' : p.price < p.prevPrice ? '▼' : '•');

/* ---------------- Mejor y peor bebida (como en la bolsa) ---------------- */

// La "mejor bebida" es la más vendida (la que más sube); la "peor", la menos vendida (la que más baja).
function bestWorst(snap = marketSnapshot()) {
  if (!state.products.length) return null;
  const ranked = state.products
    .map((p) => ({ p, u: snap.units[p.id] || 0 }))
    .sort((a, b) => b.u - a.u || b.p.price / b.p.basePrice - a.p.price / a.p.basePrice);
  const best = ranked[0];
  const minU = ranked[ranked.length - 1].u;
  const ties = ranked.filter((r) => r.u === minU).sort((a, b) => a.p.price / a.p.basePrice - b.p.price / b.p.basePrice);
  return { best, worst: ties[0], worstTies: ties.length - 1, snap };
}

function podiumCard(kind, r, snap, extra = '') {
  const p = r.p;
  const diff = p.price - p.basePrice;
  const diffPct = (diff / p.basePrice) * 100;
  const share = snap.total ? (r.u / snap.total) * 100 : 0;
  const t = kind === 'best' ? 'up' : 'down';
  const sign = diff > 0 ? '+' : diff < 0 ? '−' : '±';
  return `<div class="pod ${kind}">
    <div class="pod-tag">${kind === 'best' ? '🚀 Mayor alza · mejor bebida' : '🧊 Mayor baja · peor bebida'}</div>
    <div class="pod-ticker">${esc(p.name.toUpperCase())}</div>
    <div class="pod-price ${trendOf(p)}">${money(p.price)} <span>${t === 'up' ? '▲' : '▼'}</span></div>
    <div class="pod-change ${trendOf(p)}">${sign}${money(Math.abs(diff))} (${sign}${pct(Math.abs(diffPct))}) vs. base ${money(p.basePrice)}</div>
    <div class="${trendOf(p)}">${sparkline(p.history)}</div>
    <div class="pod-meta"><span>${r.u} vendidos</span><span>Cuota ${pct(share)}</span></div>
    <div class="pod-why">${kind === 'best' ? 'Es la más pedida: <b class="up">cuesta más</b>.' : `Es la menos pedida: <b class="down">cuesta menos</b>.${extra}`}</div>
  </div>`;
}

function podiumHTML() {
  const bw = bestWorst();
  if (!bw) return '<p class="empty">No hay productos cargados.</p>';
  const { best, worst, worstTies, snap } = bw;
  const m = state.market;
  const status = !snap.total
    ? '<p class="pod-note">Todavía no hay ventas: todas las bebidas cotizan a su precio base.</p>'
    : !snap.open
      ? `<p class="pod-note">🔔 Mercado en apertura: los precios empiezan a moverse a las ${m.minVolume} unidades vendidas (${snap.total}/${m.minVolume}).</p>`
      : '';
  const tieNote = worstTies > 0 ? ` <span class="muted">(empatada con ${worstTies} más)</span>` : '';
  return `${status}<div class="podium">
    ${podiumCard('best', best, snap)}
    <div class="pod-rule">
      <div><b class="up">▲ Más se vende</b><br>más cuesta</div>
      <div class="pod-vs">VS</div>
      <div><b class="down">▼ Menos se vende</b><br>menos cuesta</div>
      <small>Cada ${String(m.stepPct).replace('.', ',')}% de cuota por encima o por debajo de la media (${pct(snap.fair)}) mueve el precio ${money(m.stepAmount)}.</small>
    </div>
    ${podiumCard('worst', worst, snap, tieNote)}
  </div>`;
}

/* ---------------- Apuestas: polla futbolera ---------------- */
// Sin dinero: los clientes pronostican, suman puntos y el premio es un trago de la casa.
const POINTS_EXACT = 3;  // acertó el resultado exacto
const POINTS_RESULT = 1; // acertó ganador o empate

const match = (id) => state.matches.find((m) => m.id === id);
const predsOf = (id) => state.predictions.filter((p) => p.matchId === id);
const fmtKick = new Intl.DateTimeFormat('es-AR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const STATUS_LABEL = { abierto: 'Pronósticos abiertos', cerrado: 'Pronósticos cerrados', finalizado: 'Finalizado' };

function predPoints(m, p) {
  if (m.status !== 'finalizado') return null;
  if (p.home === m.homeGoals && p.away === m.awayGoals) return POINTS_EXACT;
  return Math.sign(p.home - p.away) === Math.sign(m.homeGoals - m.awayGoals) ? POINTS_RESULT : 0;
}

function pollaRanking() {
  const rows = new Map();
  for (const m of state.matches) {
    if (m.status !== 'finalizado') continue;
    for (const p of predsOf(m.id)) {
      const key = norm(p.name);
      const r = rows.get(key) || { name: p.name, points: 0, exact: 0, played: 0 };
      const pts = predPoints(m, p);
      r.points += pts; r.played++; if (pts === POINTS_EXACT) r.exact++;
      rows.set(key, r);
    }
  }
  return [...rows.values()].sort((a, b) => b.points - a.points || b.exact - a.exact || a.name.localeCompare(b.name));
}

/* ---------------- Render ---------------- */

function renderAll() {
  renderHeader();
  renderTicker();
  if (ui.tab === 'ventas') renderVentas();
  if (ui.tab === 'admin') renderAdmin();
  if (ui.tab === 'bolsa') renderBolsa();
  if (ui.tab === 'apuestas') renderApuestas();
  if (ui.tab === 'musica') renderMusica();
}

function renderHeader() {
  $('#hdr-total').textContent = money(nightTotal());
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === ui.tab));
  document.querySelectorAll('.tab-panel').forEach((s) => { s.hidden = s.id !== `tab-${ui.tab}`; });
}

function renderTicker() {
  const items = state.products.map((p) => {
    const t = trendOf(p);
    const diff = ((p.price - p.basePrice) / p.basePrice) * 100;
    const sign = diff > 0 ? '+' : '';
    return `<span class="ticker-item"><b>${esc(p.name.toUpperCase())}</b><span class="${t}">${money(p.price)} ${t === 'up' ? '▲' : t === 'down' ? '▼' : '•'} ${sign}${pct(diff)}</span></span>`;
  }).join('');
  if (items === ui.lastTicker) return; // evita reiniciar la animación sin cambios
  ui.lastTicker = items;
  const track = $('#ticker');
  track.innerHTML = items + items;
  track.style.setProperty('--ticker-dur', `${Math.max(25, state.products.length * 4)}s`);
}

/* ----- Ventas ----- */

function renderVentas() {
  const cats = ['Todas', ...CATEGORIES];
  $('#cat-filter').innerHTML = cats.map((c) =>
    `<button class="chip ${ui.cat === c ? 'active' : ''}" data-action="filter-cat" data-cat="${esc(c)}">${c === 'Todas' ? '' : CAT_ICON[c] + ' '}${esc(c)}</button>`
  ).join('');

  const list = state.products.filter((p) => ui.cat === 'Todas' || p.category === ui.cat);
  $('#product-grid').innerHTML = list.length ? list.map((p) => {
    const inCart = cartQty(p.id);
    const avail = p.stock - inCart;
    const low = p.stock <= p.minStock;
    return `<button class="product-card" data-action="add-to-cart" data-id="${p.id}" ${avail <= 0 ? 'disabled' : ''}>
      <span class="pc-cat">${CAT_ICON[p.category] || ''} ${esc(p.category)}</span>
      <span class="pc-name">${esc(p.name)}</span>
      <span class="pc-price ${trendOf(p)}">${money(p.price)} <small>${arrowOf(p)}</small></span>
      <span class="pc-stock ${low ? 'low' : ''}">${p.stock <= 0 ? 'Sin stock' : `Stock: ${p.stock}${low ? ' ⚠️' : ''}`}${inCart ? ` · en orden: ${inCart}` : ''}</span>
    </button>`;
  }).join('') : '<p class="empty">No hay productos en esta categoría.</p>';

  // Carrito
  ui.cart = ui.cart.filter((c) => product(c.productId));
  $('#cart-items').innerHTML = ui.cart.length ? ui.cart.map((c) => {
    const p = product(c.productId);
    return `<div class="cart-item">
      <div><div class="ci-name">${esc(p.name)}</div><div class="ci-sub">${money(p.price)} c/u</div></div>
      <div class="ci-total">${money(p.price * c.qty)}</div>
      <div class="qty" style="grid-column:1/-1">
        <button class="icon-btn" data-action="cart-dec" data-id="${p.id}" aria-label="Quitar uno">−</button>
        <span>${c.qty}</span>
        <button class="icon-btn" data-action="cart-inc" data-id="${p.id}" aria-label="Agregar uno" ${c.qty >= p.stock ? 'disabled' : ''}>+</button>
        <button class="icon-btn" data-action="cart-remove" data-id="${p.id}" aria-label="Eliminar">✕</button>
      </div>
    </div>`;
  }).join('') : '<p class="empty">Tocá un producto para agregarlo a la orden.</p>';
  const cartTotal = ui.cart.reduce((a, c) => a + product(c.productId).price * c.qty, 0);
  $('#cart-total').textContent = money(cartTotal);
  $('#btn-checkout').disabled = !ui.cart.length;

  // Historial
  const rows = [];
  state.sales.slice().reverse().forEach((s) => {
    const ticket = s.id.slice(-5).toUpperCase();
    s.items.forEach((it) => rows.push(`<tr>
      <td>${fmtTime.format(s.ts)}</td><td class="muted">#${ticket}</td><td>${esc(it.name)}</td>
      <td class="num">${it.qty}</td><td class="num">${money(it.unitPrice)}</td><td class="num">${money(it.unitPrice * it.qty)}</td>
    </tr>`));
  });
  $('#history-body').innerHTML = rows.join('') || '<tr><td colspan="6" class="empty">Todavía no hay ventas esta noche.</td></tr>';
  $('#history-summary').textContent = `${state.sales.length} tickets · ${money(nightTotal())}`;
}

/* ----- Admin ----- */

function renderAdmin() {
  const snap = marketSnapshot();
  const revenue = nightTotal();
  const tickets = state.sales.length;
  const top = state.products.slice().sort((a, b) => (snap.units[b.id] || 0) - (snap.units[a.id] || 0))[0];
  const low = state.products.filter((p) => p.stock <= p.minStock);
  const queue = state.songs.filter((s) => !s.played).length;

  $('#metrics').innerHTML = [
    ['Ingresos de la noche', money(revenue), `${tickets} tickets`],
    ['Unidades vendidas', snap.total, `${state.products.length} productos en carta`],
    ['Ticket promedio', money(tickets ? revenue / tickets : 0), ''],
    ['Más vendido', top && snap.units[top.id] ? esc(top.name) : '—', top && snap.units[top.id] ? `${snap.units[top.id]} u.` : ''],
    ['Bajo stock', low.length, low.length ? 'requieren reposición' : 'todo en orden'],
    ['Temas en cola', queue, ''],
  ].map(([k, v, sub]) => `<div class="metric"><small>${k}</small><strong>${v}</strong><span class="m-sub">${sub}</span></div>`).join('');

  $('#low-stock').innerHTML = low.length ? `<div class="alert"><b>⚠️ Stock bajo:</b><ul>${
    low.map((p) => `<li>${esc(p.name)} — quedan <b>${p.stock}</b> (mínimo ${p.minStock})</li>`).join('')
  }</ul></div>` : '';

  fillProductForm();

  const mf = $('#market-form');
  for (const k of Object.keys(DEFAULT_MARKET)) if (document.activeElement !== mf[k]) mf[k].value = state.market[k];

  const sorted = state.products.slice().sort((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || a.name.localeCompare(b.name));
  $('#inventory-body').innerHTML = sorted.map((p) => {
    const status = p.stock <= 0 ? '<span class="badge out">Sin stock</span>' : p.stock <= p.minStock ? '<span class="badge low">Stock bajo</span>' : '<span class="badge ok">OK</span>';
    return `<tr class="${p.stock <= p.minStock ? 'row-low' : ''}">
      <td><b>${esc(p.name)}</b></td><td>${CAT_ICON[p.category] || ''} ${esc(p.category)}</td>
      <td class="num">${money(p.basePrice)}</td><td class="num">${money(p.minPrice)}</td>
      <td class="num ${trendOf(p)}">${money(p.price)}</td>
      <td class="num">${p.stock} <span class="muted">/ mín ${p.minStock}</span></td>
      <td>${status}</td>
      <td class="actions">
        <button class="btn sm" data-action="restock" data-id="${p.id}">+ Reponer</button>
        <button class="btn sm" data-action="edit-product" data-id="${p.id}">Editar</button>
        <button class="btn sm danger" data-action="delete-product" data-id="${p.id}">Eliminar</button>
      </td>
    </tr>`;
  }).join('') || '<tr><td colspan="8" class="empty">No hay productos. Agregá uno con el formulario.</td></tr>';
  $('#inventory-summary').textContent = `${state.products.length} productos · ${state.products.reduce((a, p) => a + p.stock, 0)} unidades en stock`;
}

function fillProductForm() {
  const f = $('#product-form');
  const editing = ui.editingId && product(ui.editingId);
  if (ui.editingId && !editing) ui.editingId = null;
  $('#form-title').textContent = editing ? `Editar: ${editing.name}` : 'Nuevo producto';
  $('#btn-save-product').textContent = editing ? 'Guardar cambios' : 'Agregar producto';
  $('#btn-cancel-edit').hidden = !editing;
  if (f.dataset.filledFor === (ui.editingId || 'new')) return; // no pisar lo que se está escribiendo
  f.dataset.filledFor = ui.editingId || 'new';
  if (editing) {
    f.name.value = editing.name; f.category.value = editing.category;
    f.basePrice.value = editing.basePrice; f.minPrice.value = editing.minPrice;
    f.stock.value = editing.stock; f.minStock.value = editing.minStock;
  } else {
    f.reset();
    f.category.value = CATEGORIES[0];
  }
}

/* ----- Bolsa ----- */

function sparkline(hist) {
  const h = hist && hist.length > 1 ? hist : [hist?.[0] ?? 0, hist?.[0] ?? 0];
  const w = 120, hh = 34;
  const min = Math.min(...h), max = Math.max(...h), r = max - min;
  const pts = h.map((v, i) => `${((i / (h.length - 1)) * w).toFixed(1)},${(r ? hh - 3 - ((v - min) / r) * (hh - 6) : hh / 2).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${hh}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
}

function renderBolsa() {
  const m = state.market;
  const snap = marketSnapshot();
  $('#market-rule').textContent = `Por cada ${String(m.stepPct).replace('.', ',')}% de cuota de ventas por encima de la media (${pct(snap.fair)}) el precio sube ${money(m.stepAmount)}; por debajo, baja hasta el piso.`;
  $('#market-status').innerHTML = snap.open ? '' :
    `<div class="market-banner">🔔 Mercado en apertura: los precios se mueven a partir de ${m.minVolume} unidades vendidas (${snap.total}/${m.minVolume}).</div>`;
  $('#bolsa-podium').innerHTML = podiumHTML().replace(/<p class="pod-note">[\s\S]*?<\/p>/, ''); // el aviso ya está arriba

  const sorted = state.products.slice().sort((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || a.name.localeCompare(b.name));
  $('#board').innerHTML = sorted.map((p) => {
    const t = trendOf(p);
    const diff = p.price - p.basePrice;
    const diffPct = (diff / p.basePrice) * 100;
    const share = snap.total ? ((snap.units[p.id] || 0) / snap.total) * 100 : 0;
    const moved = p.price !== p.prevPrice;
    return `<div class="stock-card ${t} ${moved ? 'moved' : ''}">
      <div class="sc-top"><span class="sc-name">${esc(p.name)}</span><span class="sc-cat">${CAT_ICON[p.category] || ''} ${esc(p.category)}</span></div>
      <div class="sc-price ${t}">${money(p.price)}</div>
      <div class="sc-change ${t}">${arrowOf(p)} ${diff >= 0 ? '+' : '−'}${money(Math.abs(diff))} (${diff >= 0 ? '+' : '−'}${pct(Math.abs(diffPct))}) vs. base</div>
      <div class="${t}">${sparkline(p.history)}</div>
      <div class="sc-meta"><span>Cuota ${pct(share)}</span><span>${snap.units[p.id] || 0} vendidos</span></div>
    </div>`;
  }).join('') || '<p class="empty">No hay productos cargados.</p>';

  const ranked = state.products.map((p) => ({ p, u: snap.units[p.id] || 0 }));
  const maxU = Math.max(1, ...ranked.map((r) => r.u));
  const li = ({ p, u }) => `<li><div><b>${esc(p.name)}</b><div class="bar"><i style="width:${(u / maxU) * 100}%"></i></div></div><span class="r-units">${u} u. · ${money(p.price)}</span></li>`;
  $('#rank-top').innerHTML = ranked.slice().sort((a, b) => b.u - a.u).slice(0, 5).map(li).join('');
  $('#rank-low').innerHTML = ranked.slice().sort((a, b) => a.u - b.u).slice(0, 5).map(li).join('');
}

/* ----- Música ----- */

/* ----- Apuestas ----- */

function renderApuestas() {
  $('#apuestas-podium').innerHTML = podiumHTML();

  // Formulario de pronóstico: solo partidos abiertos
  const open = state.matches.filter((m) => m.status === 'abierto').sort((a, b) => a.kickoff - b.kickoff);
  const sel = $('#pred-match');
  const prev = sel.value;
  sel.innerHTML = open.length
    ? open.map((m) => `<option value="${m.id}">${esc(m.home)} vs ${esc(m.away)} · ${fmtKick.format(m.kickoff)}</option>`).join('')
    : '<option value="">No hay partidos abiertos</option>';
  if (open.some((m) => m.id === prev)) sel.value = prev;
  const cur = match(sel.value);
  $('#pred-home-label').textContent = cur ? `Goles ${cur.home}` : 'Goles local';
  $('#pred-away-label').textContent = cur ? `Goles ${cur.away}` : 'Goles visitante';
  $('#btn-pred').disabled = !open.length;

  // Partidos: abiertos primero, después cerrados, después finalizados
  const order = { abierto: 0, cerrado: 1, finalizado: 2 };
  const list = state.matches.slice().sort((a, b) => order[a.status] - order[b.status] || a.kickoff - b.kickoff);
  $('#match-list').innerHTML = list.map((m) => {
    const preds = predsOf(m.id).slice();
    const done = m.status === 'finalizado';
    if (done) preds.sort((a, b) => predPoints(m, b) - predPoints(m, a) || a.ts - b.ts);
    else preds.sort((a, b) => a.ts - b.ts);
    const top = done && preds.length ? Math.max(...preds.map((p) => predPoints(m, p))) : 0;
    const winners = done && top > 0 ? preds.filter((p) => predPoints(m, p) === top) : [];
    const badge = m.status === 'abierto' ? 'ok' : m.status === 'cerrado' ? 'low' : 'done';
    const rows = preds.map((p) => {
      const pts = predPoints(m, p);
      const win = winners.includes(p);
      return `<tr class="${win ? 'row-win' : ''}">
        <td>${win ? '🏆 ' : ''}${esc(p.name)}</td>
        <td class="num">${p.home} - ${p.away}</td>
        <td class="num">${pts === null ? '—' : `<b class="${pts ? 'up' : 'muted'}">${pts} pt${pts === 1 ? '' : 's'}</b>`}</td>
        <td class="actions">${done ? '' : `<button class="icon-btn" data-action="delete-pred" data-id="${p.id}" aria-label="Borrar pronóstico de ${esc(p.name)}">✕</button>`}</td>
      </tr>`;
    }).join('');
    const resultForm = m.status === 'cerrado' ? `<div class="result-form">
        <label>${esc(m.home)}<input type="number" min="0" max="30" class="rh" value="${m.homeGoals ?? ''}" inputmode="numeric"></label>
        <span>-</span>
        <label>${esc(m.away)}<input type="number" min="0" max="30" class="ra" value="${m.awayGoals ?? ''}" inputmode="numeric"></label>
        <button class="btn primary sm" data-action="finish-match" data-id="${m.id}">Cargar resultado</button>
      </div>` : '';
    const buttons = {
      abierto: `<button class="btn sm warn" data-action="close-match" data-id="${m.id}">⏱ Cerrar pronósticos</button>`,
      cerrado: `<button class="btn sm" data-action="reopen-match" data-id="${m.id}">Reabrir pronósticos</button>`,
      finalizado: `<button class="btn sm" data-action="edit-result" data-id="${m.id}">Corregir resultado</button>`,
    }[m.status];
    return `<article class="match ${m.status}">
      <div class="match-head">
        <div>
          <div class="match-teams">${esc(m.home)} <span class="match-score">${done ? `${m.homeGoals} - ${m.awayGoals}` : 'vs'}</span> ${esc(m.away)}</div>
          <div class="muted">${fmtKick.format(m.kickoff)} · Premio: ${esc(m.prize || '—')} · ${preds.length} pronóstico${preds.length === 1 ? '' : 's'}</div>
        </div>
        <span class="badge ${badge}">${STATUS_LABEL[m.status]}</span>
      </div>
      ${done ? `<div class="match-winner">${winners.length
        ? `🏆 ${winners.length > 1 ? 'Ganan' : 'Gana'} <b>${winners.map((w) => esc(w.name)).join(', ')}</b> con ${top} pt${top === 1 ? '' : 's'} → ${esc(m.prize || 'premio de la casa')}`
        : 'Nadie acertó: el premio queda para el próximo partido.'}</div>` : ''}
      ${preds.length ? `<div class="table-wrap"><table class="table compact"><thead><tr><th>Cliente</th><th class="num">Pronóstico</th><th class="num">Puntos</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`
        : '<p class="empty">Todavía no hay pronósticos.</p>'}
      ${resultForm}
      <div class="match-actions">${buttons}<button class="btn sm danger" data-action="delete-match" data-id="${m.id}">Eliminar</button></div>
    </article>`;
  }).join('') || '<p class="empty">No hay partidos cargados. Creá uno con el formulario.</p>';

  const ranking = pollaRanking();
  $('#polla-ranking').innerHTML = ranking.length
    ? ranking.slice(0, 10).map((r) => `<li><div><b>${esc(r.name)}</b><div class="muted">${r.played} partido${r.played === 1 ? '' : 's'} · ${r.exact} exacto${r.exact === 1 ? '' : 's'}</div></div><span class="r-units"><b>${r.points}</b> pts</span></li>`).join('')
    : '<p class="empty">El ranking aparece cuando termine el primer partido.</p>';
}

function renderMusica() {
  const q = norm(ui.songQuery);
  const match = (s) => !q || norm(`${s.title} ${s.artist} ${s.by}`).includes(q);
  const queue = state.songs.filter((s) => !s.played).sort((a, b) => b.votes - a.votes || a.ts - b.ts);
  const played = state.songs.filter((s) => s.played).sort((a, b) => b.playedTs - a.playedTs);

  $('#song-queue').innerHTML = queue.map((s, i) => !match(s) ? '' : `<li class="song ${i === 0 ? 'next' : ''}">
    <span class="pos">${i + 1}</span>
    <div><div class="s-title">${esc(s.title)}${i === 0 ? '<span class="tag-next">PRÓXIMA</span>' : ''}</div>
      <div class="s-meta">${esc(s.artist)}${s.by ? ` · pedido por ${esc(s.by)}` : ''} · ${fmtTime.format(s.ts)}</div></div>
    <div class="s-actions">
      <span class="votes">❤️ ${s.votes}</span>
      <button class="btn sm" data-action="vote" data-id="${s.id}">+1</button>
      <button class="btn sm" data-action="mark-played" data-id="${s.id}" title="Marcar como reproducida">✓ Sonó</button>
      <button class="icon-btn" data-action="delete-song" data-id="${s.id}" aria-label="Eliminar">✕</button>
    </div>
  </li>`).join('') || `<p class="empty">${q ? 'Ningún tema de la cola coincide con la búsqueda.' : 'La cola está vacía. ¡Pedí el primer tema!'}</p>`;

  const pl = played.filter(match);
  $('#song-played').innerHTML = pl.map((s) => `<li class="song">
    <span class="pos">♪</span>
    <div><div class="s-title">${esc(s.title)}</div><div class="s-meta">${esc(s.artist)} · sonó ${fmtTime.format(s.playedTs)} · ❤️ ${s.votes}</div></div>
    <div class="s-actions"><button class="btn sm" data-action="requeue" data-id="${s.id}">Volver a la cola</button></div>
  </li>`).join('') || '<p class="empty">Todavía no sonó ningún pedido.</p>';
}

/* ---------------- Acciones ---------------- */

function commit(msg, kind) {
  saveState();
  renderAll();
  if (msg) toast(msg, kind);
}

function setTab(tab) {
  if (!['ventas', 'admin', 'bolsa', 'apuestas', 'musica'].includes(tab)) tab = 'ventas';
  ui.tab = tab;
  if (location.hash !== `#${tab}`) history.replaceState(null, '', `#${tab}`);
  renderAll();
}

const actions = {
  tab: (el) => setTab(el.dataset.tab),
  'filter-cat': (el) => { ui.cat = el.dataset.cat; renderVentas(); },

  'add-to-cart': (el) => {
    const p = product(el.dataset.id);
    if (!p) return;
    const line = ui.cart.find((c) => c.productId === p.id);
    if ((line?.qty || 0) >= p.stock) return toast(`No hay más stock de ${p.name}.`, 'warn');
    if (line) line.qty++; else ui.cart.push({ productId: p.id, qty: 1 });
    renderVentas();
  },
  'cart-inc': (el) => actions['add-to-cart'](el),
  'cart-dec': (el) => {
    const line = ui.cart.find((c) => c.productId === el.dataset.id);
    if (!line) return;
    line.qty--;
    if (line.qty <= 0) ui.cart = ui.cart.filter((c) => c !== line);
    renderVentas();
  },
  'cart-remove': (el) => { ui.cart = ui.cart.filter((c) => c.productId !== el.dataset.id); renderVentas(); },
  'clear-cart': () => { ui.cart = []; renderVentas(); },

  checkout: () => {
    if (!ui.cart.length) return;
    for (const c of ui.cart) {
      const p = product(c.productId);
      if (!p || p.stock < c.qty) return toast(`Stock insuficiente de ${p ? p.name : 'un producto'}.`, 'err');
    }
    const before = new Set(state.products.filter((p) => p.stock <= p.minStock).map((p) => p.id));
    const sale = recordSale(state, ui.cart);
    ui.cart = [];
    commit(`✅ Venta cobrada: ${money(sale.total)}`, 'ok');
    state.products
      .filter((p) => p.stock <= p.minStock && !before.has(p.id))
      .forEach((p) => toast(`⚠️ ${p.name} quedó con stock bajo (${p.stock}).`, 'warn'));
  },

  'edit-product': (el) => {
    ui.editingId = el.dataset.id;
    renderAdmin();
    $('#product-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
    $('#product-form').name.focus({ preventScroll: true });
  },
  'cancel-edit': () => { ui.editingId = null; renderAdmin(); },
  'delete-product': (el) => {
    const p = product(el.dataset.id);
    if (!p || !confirm(`¿Eliminar "${p.name}" del catálogo? Las ventas ya registradas se conservan en el historial.`)) return;
    state.products = state.products.filter((x) => x.id !== p.id);
    ui.cart = ui.cart.filter((c) => c.productId !== p.id);
    if (ui.editingId === p.id) ui.editingId = null;
    recalcPrices();
    commit(`Producto eliminado: ${p.name}`);
  },
  restock: (el) => {
    const p = product(el.dataset.id);
    if (!p) return;
    const ans = prompt(`¿Cuántas unidades de "${p.name}" ingresan?`, '10');
    if (ans === null) return;
    const n = parseInt(ans, 10);
    if (!Number.isFinite(n) || n <= 0) return toast('Ingresá una cantidad válida.', 'err');
    p.stock += n;
    commit(`Reposición: +${n} ${p.name} (stock ${p.stock})`, 'ok');
  },

  'reset-night': () => {
    if (!confirm('¿Reiniciar la noche? Se borran las ventas, la cola de canciones y las apuestas (partidos y pronósticos), y los precios vuelven al base. El stock y el catálogo se mantienen.')) return;
    state.sales = [];
    state.songs = [];
    state.matches = [];
    state.predictions = [];
    state.products.forEach((p) => { p.price = p.basePrice; p.prevPrice = p.basePrice; p.history = [p.basePrice]; });
    ui.cart = [];
    commit('🌙 Noche reiniciada.', 'ok');
  },
  'reset-demo': () => {
    if (!confirm('¿Restaurar la demo? Se reemplaza TODO (catálogo, stock, ventas, canciones y reglas) por los datos de ejemplo.')) return;
    state = seedState();
    ui.cart = []; ui.editingId = null;
    $('#product-form').dataset.filledFor = '';
    commit('Demo restaurada.', 'ok');
  },

  /* ----- Apuestas ----- */
  'close-match': (el) => {
    const m = match(el.dataset.id);
    if (!m) return;
    m.status = 'cerrado';
    commit(`⏱ Pronósticos cerrados: ${m.home} vs ${m.away}. Cargá el resultado cuando termine.`);
  },
  'reopen-match': (el) => {
    const m = match(el.dataset.id);
    if (!m) return;
    m.status = 'abierto';
    commit(`Pronósticos abiertos de nuevo: ${m.home} vs ${m.away}`);
  },
  'edit-result': (el) => {
    const m = match(el.dataset.id);
    if (!m) return;
    m.status = 'cerrado'; // vuelve a mostrar el formulario con el resultado cargado
    commit();
  },
  'finish-match': (el) => {
    const m = match(el.dataset.id);
    if (!m) return;
    const card = el.closest('.match');
    const h = card.querySelector('.rh').value;
    const a = card.querySelector('.ra').value;
    const hg = Number(h), ag = Number(a);
    if (h === '' || a === '' || !Number.isInteger(hg) || !Number.isInteger(ag) || hg < 0 || ag < 0) {
      return toast('Cargá los goles de los dos equipos (números enteros).', 'err');
    }
    Object.assign(m, { homeGoals: hg, awayGoals: ag, status: 'finalizado' });
    const preds = predsOf(m.id);
    const top = preds.length ? Math.max(...preds.map((p) => predPoints(m, p))) : 0;
    const winners = top > 0 ? preds.filter((p) => predPoints(m, p) === top).map((p) => p.name) : [];
    commit(winners.length
      ? `🏆 ${m.home} ${hg} - ${ag} ${m.away}. ${winners.length > 1 ? 'Ganan' : 'Gana'}: ${winners.join(', ')}`
      : `Final: ${m.home} ${hg} - ${ag} ${m.away}. Nadie acertó.`, 'ok');
  },
  'delete-match': (el) => {
    const m = match(el.dataset.id);
    const n = m ? predsOf(m.id).length : 0;
    if (!m || !confirm(`¿Eliminar ${m.home} vs ${m.away}${n ? ` y sus ${n} pronósticos` : ''}?`)) return;
    state.matches = state.matches.filter((x) => x !== m);
    state.predictions = state.predictions.filter((p) => p.matchId !== m.id);
    commit('Partido eliminado.');
  },
  'delete-pred': (el) => {
    const p = state.predictions.find((x) => x.id === el.dataset.id);
    if (!p || !confirm(`¿Borrar el pronóstico de ${p.name}?`)) return;
    state.predictions = state.predictions.filter((x) => x !== p);
    commit();
  },

  fullscreen: () => {
    const el = $('#tab-bolsa');
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.().catch(() => toast('El navegador no permitió pantalla completa.', 'warn'));
  },

  vote: (el) => {
    const s = state.songs.find((x) => x.id === el.dataset.id);
    if (!s) return;
    s.votes++;
    commit();
  },
  'mark-played': (el) => {
    const s = state.songs.find((x) => x.id === el.dataset.id);
    if (!s) return;
    s.played = true; s.playedTs = Date.now();
    commit(`🎶 Sonó: ${s.title}`);
  },
  requeue: (el) => {
    const s = state.songs.find((x) => x.id === el.dataset.id);
    if (!s) return;
    s.played = false; s.playedTs = null; s.ts = Date.now();
    commit(`De vuelta a la cola: ${s.title}`);
  },
  'delete-song': (el) => {
    const s = state.songs.find((x) => x.id === el.dataset.id);
    if (!s || !confirm(`¿Quitar "${s.title}" de la cola?`)) return;
    state.songs = state.songs.filter((x) => x !== s);
    commit();
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.action];
  if (fn) { e.preventDefault(); fn(el, e); }
});

$('#product-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  const data = {
    name: f.name.value.trim(),
    category: f.category.value,
    basePrice: Math.round(Number(f.basePrice.value)),
    minPrice: Math.round(Number(f.minPrice.value)),
    stock: Math.max(0, Math.round(Number(f.stock.value))),
    minStock: Math.max(0, Math.round(Number(f.minStock.value))),
  };
  if (!data.name) return toast('El nombre es obligatorio.', 'err');
  if (!(data.basePrice > 0)) return toast('El precio base debe ser mayor a 0.', 'err');
  if (data.minPrice > data.basePrice) return toast('El precio piso no puede superar al precio base.', 'err');
  const dup = state.products.find((p) => norm(p.name) === norm(data.name) && p.id !== ui.editingId);
  if (dup) return toast(`Ya existe un producto llamado "${dup.name}".`, 'err');

  if (ui.editingId) {
    Object.assign(product(ui.editingId), data);
    ui.editingId = null;
    f.dataset.filledFor = '';
    recalcPrices();
    commit(`Producto actualizado: ${data.name}`, 'ok');
  } else {
    state.products.push({ id: uid(), ...data, price: data.basePrice, prevPrice: data.basePrice, history: [data.basePrice] });
    f.dataset.filledFor = '';
    recalcPrices();
    commit(`Producto agregado: ${data.name}`, 'ok');
  }
});

// Autocompleta el piso al 70% del base si está vacío.
$('#product-form').basePrice.addEventListener('change', (e) => {
  const f = e.target.form;
  if (!f.minPrice.value && Number(e.target.value) > 0) f.minPrice.value = Math.round((Number(e.target.value) * 0.7) / 500) * 500;
});

$('#market-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  const m = {
    stepPct: Number(f.stepPct.value),
    stepAmount: Math.round(Number(f.stepAmount.value)),
    minVolume: Math.max(0, Math.round(Number(f.minVolume.value))),
    maxMultiplier: Number(f.maxMultiplier.value),
  };
  if (!(m.stepPct > 0) || !(m.stepAmount >= 0) || !(m.maxMultiplier >= 1)) return toast('Revisá los valores de las reglas.', 'err');
  state.market = m;
  f.querySelectorAll('input').forEach((i) => i.blur());
  recalcPrices();
  commit('Reglas de la bolsa actualizadas.', 'ok');
});

$('#song-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  const title = f.title.value.trim();
  const artist = f.artist.value.trim();
  const by = f.by.value.trim();
  if (!title || !artist) return;
  const existing = state.songs.find((s) => norm(s.title) === norm(title) && norm(s.artist) === norm(artist));
  if (existing && !existing.played) {
    existing.votes++;
    f.reset();
    return commit(`"${existing.title}" ya estaba en la cola: +1 voto (${existing.votes}).`, 'ok');
  }
  if (existing && existing.played) {
    if (!confirm(`"${existing.title}" ya sonó esta noche. ¿Volver a ponerla en la cola?`)) return;
    Object.assign(existing, { played: false, playedTs: null, ts: Date.now(), votes: existing.votes + 1 });
  } else {
    state.songs.push({ id: uid(), title, artist, by, votes: 1, played: false, ts: Date.now(), playedTs: null });
  }
  f.reset();
  f.title.focus();
  commit(`🎵 Sumado a la cola: ${title}`, 'ok');
});

$('#song-search').addEventListener('input', (e) => { ui.songQuery = e.target.value; renderMusica(); });

/* ----- Formularios de Apuestas ----- */
function defaultKickoff() {
  // Próxima hora en punto, en formato de <input type="datetime-local">
  const d = new Date(Date.now() + 60 * 60000);
  d.setMinutes(0, 0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}
$('#match-form').kickoff.value = defaultKickoff();

$('#match-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  const home = f.home.value.trim();
  const away = f.away.value.trim();
  const kickoff = new Date(f.kickoff.value).getTime();
  if (!home || !away) return toast('Completá los dos equipos.', 'err');
  if (norm(home) === norm(away)) return toast('Los equipos tienen que ser distintos.', 'err');
  if (!Number.isFinite(kickoff)) return toast('Elegí fecha y hora del partido.', 'err');
  state.matches.push({ id: uid(), home, away, kickoff, prize: f.prize.value.trim(), status: 'abierto', homeGoals: null, awayGoals: null });
  f.home.value = ''; f.away.value = '';
  f.kickoff.value = defaultKickoff();
  commit(`⚽ Partido creado: ${home} vs ${away}. Ya se pueden cargar pronósticos.`, 'ok');
});

$('#pred-match').addEventListener('change', () => renderApuestas());

$('#pred-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  const m = match(f.match.value);
  if (!m || m.status !== 'abierto') return toast('Ese partido ya no acepta pronósticos.', 'err');
  const name = f.name.value.trim();
  const home = Number(f.home.value), away = Number(f.away.value);
  if (!name) return toast('Poné el nombre del cliente o la mesa.', 'err');
  if (f.home.value === '' || f.away.value === '' || !Number.isInteger(home) || !Number.isInteger(away) || home < 0 || away < 0) {
    return toast('Cargá los goles de los dos equipos (números enteros).', 'err');
  }
  const existing = state.predictions.find((p) => p.matchId === m.id && norm(p.name) === norm(name));
  if (existing) {
    Object.assign(existing, { home, away, ts: Date.now() });
    commit(`✏️ Se actualizó el pronóstico de ${existing.name}: ${m.home} ${home} - ${away} ${m.away}`, 'ok');
  } else {
    state.predictions.push({ id: uid(), matchId: m.id, name, home, away, ts: Date.now() });
    commit(`🎯 Pronóstico de ${name}: ${m.home} ${home} - ${away} ${m.away}`, 'ok');
  }
  f.name.value = ''; f.home.value = ''; f.away.value = '';
  f.name.focus();
});

// Sincroniza entre pestañas (ej: caja en una pestaña y la bolsa proyectada en otra).
window.addEventListener('storage', (e) => {
  if (e.key !== STORAGE_KEY) return;
  state = loadState();
  renderAll();
});

window.addEventListener('hashchange', () => setTab(location.hash.slice(1)));

/* ---------------- Utilidades ---------------- */

function toast(msg, kind = '') {
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

function tickClock() {
  $('#hdr-clock').textContent = fmtTime.format(Date.now());
}

/* ---------------- Inicio ---------------- */

$('#category-select').innerHTML = CATEGORIES.map((c) => `<option value="${esc(c)}">${CAT_ICON[c]} ${esc(c)}</option>`).join('');
saveState();
tickClock();
setInterval(tickClock, 15000);
setTab(location.hash.slice(1) || 'ventas');
