'use strict';

/* =========================================================
   La Previa · página inicial
   ✏️  Editá estos datos con la información real del bar.
   ========================================================= */
const CONFIG = {
  // Número de WhatsApp con código de país (Colombia = 57). Puede llevar +, espacios o guiones.
  whatsapp: '+57 317 064 6587',
  // Usuario de Instagram sin @. Mientras esté vacío, no se muestra en la página.
  instagram: '',
  direccion: 'Cra. 28 #53-09b, Teusaquillo, Bogotá',
  horarios: 'De 3 p. m. a 2 a. m.',
  // Hora de cierre (0-23). Hasta esa hora, la madrugada cuenta como la noche anterior
  // para la etiqueta "HOY" de las promos.
  horaCierre: 2,
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- Datos de contacto ---------- */
const WA = String(CONFIG.whatsapp).replace(/\D/g, ''); // solo dígitos, como lo pide wa.me

function formatPhone(num) {
  // Celular de Colombia: 573170646587 → +57 317 064 6587
  const co = /^57(3\d{2})(\d{3})(\d{4})$/.exec(num);
  if (co) return `+57 ${co[1]} ${co[2]} ${co[3]}`;
  // Buenos Aires: 5491112345678 → +54 9 11 1234-5678
  const ba = /^549?(11)(\d{4})(\d{4})$/.exec(num);
  if (ba) return `+54 ${num.startsWith('549') ? '9 ' : ''}11 ${ba[2]}-${ba[3]}`;
  return `+${num}`;
}

const texts = {
  direccion: CONFIG.direccion,
  horarios: CONFIG.horarios,
  whatsappTexto: formatPhone(WA),
  instagramTexto: `@${CONFIG.instagram}`,
};
const hrefs = {
  whatsapp: `https://wa.me/${WA}`,
  instagram: `https://www.instagram.com/${encodeURIComponent(CONFIG.instagram)}/`,
  maps: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONFIG.direccion)}`,
};
$$('[data-config]').forEach((el) => { el.textContent = texts[el.dataset.config] ?? ''; });
$$('[data-config-href]').forEach((el) => { el.href = hrefs[el.dataset.configHref] ?? '#'; });
if (!CONFIG.instagram) $('[data-config-href="instagram"]')?.closest('.info-item')?.remove();

/* ---------- Reserva por WhatsApp ---------- */
const form = $('#reserve-form');
const now = new Date();
const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
form.fecha.min = isoLocal(now);
form.fecha.value = isoLocal(now);

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const [y, mo, d] = form.fecha.value.split('-');
  const partido = form.partido.value.trim();
  const lineas = [
    '¡Hola La Previa! Quiero reservar una mesa ⚽',
    `• Nombre: ${form.nombre.value.trim()}`,
    `• Personas: ${form.personas.value}`,
    `• Fecha: ${d}/${mo}/${y}`,
  ];
  if (partido) lineas.push(`• Partido: ${partido}`);
  const url = `https://wa.me/${WA}?text=${encodeURIComponent(lineas.join('\n'))}`;

  // En celular vamos directo (abre la app de WhatsApp, también desde el navegador de Instagram).
  // En compu probamos una pestaña nueva y, si el navegador la bloquea, vamos en la misma.
  if (window.matchMedia('(pointer: coarse)').matches) { location.href = url; return; }
  const win = window.open(url, '_blank');
  if (win) win.opener = null;
  else location.href = url;
});

/* ---------- Etiqueta "HOY" en las promos del día ---------- */
// Día "del bar": la madrugada hasta la hora de cierre cuenta como la noche anterior.
const diaBar = new Date(now.getTime() - (now.getHours() < CONFIG.horaCierre ? 24 * 3600e3 : 0));
const dow = String(diaBar.getDay()); // 0 = domingo
$$('.promo[data-days]').forEach((card) => {
  const days = card.dataset.days.split(',');
  // Solo destacamos las promos que no valen todos los días.
  if (days.length < 7 && days.includes(dow)) {
    const b = document.createElement('span');
    b.className = 'badge-hoy';
    b.textContent = 'HOY';
    card.prepend(b);
  }
});

/* ---------- Ticker de promos sin cortes ---------- */
function buildTicker() {
  const track = $('#ticker-track');
  const group = track.querySelector('.ticker-group');
  // Limpia lo generado antes (por ejemplo, al rotar el celular).
  track.querySelectorAll('.ticker-group[aria-hidden]').forEach((g) => g.remove());
  group.querySelectorAll('.dup').forEach((n) => n.remove());
  const originals = [...group.children];
  // Cada grupo tiene que ser al menos tan ancho como la pantalla (TV del bar incluida).
  let guard = 0;
  while (group.scrollWidth < window.innerWidth && guard++ < 10) {
    originals.forEach((n) => {
      const c = n.cloneNode(true);
      c.classList.add('dup');
      c.setAttribute('aria-hidden', 'true');
      group.appendChild(c);
    });
  }
  const copy = group.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  track.appendChild(copy);
  // Velocidad constante (~70 px/s) sin importar el ancho.
  track.style.setProperty('--ticker-dur', `${Math.round(group.scrollWidth / 70)}s`);
}
buildTicker();
let resizeT;
let lastW = window.innerWidth;
window.addEventListener('resize', () => {
  if (window.innerWidth === lastW) return; // en celular, mostrar/ocultar la barra del navegador no cuenta
  lastW = window.innerWidth;
  clearTimeout(resizeT);
  resizeT = setTimeout(buildTicker, 200);
});
document.fonts?.ready.then(buildTicker); // la tipografía cambia el ancho del texto

/* ---------- Nav: fondo al scrollear, menú móvil, desplegable, sección activa ---------- */
const nav = $('#nav');
const toggle = $('#nav-toggle');
const links = $('#nav-links');
const sysToggle = $('#sys-toggle');
const sysMenu = $('#sys-menu');

const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 20);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

const menuOpen = () => toggle.getAttribute('aria-expanded') === 'true';
const sysOpen = () => sysToggle.getAttribute('aria-expanded') === 'true';

/* Menú desplegable "Sistema" (Ventas, Admin, Bolsa, Música) */
function setSys(open) {
  sysToggle.setAttribute('aria-expanded', String(open));
  sysMenu.classList.toggle('open', open);
}
sysToggle.addEventListener('click', (e) => {
  e.stopPropagation();
  setSys(!sysOpen());
});
document.addEventListener('click', (e) => {
  if (!menuOpen() && !e.target.closest('#sys-dropdown')) setSys(false);
});

/* Menú de celular (☰) */
function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  links.classList.toggle('open', open);
  nav.classList.toggle('menu-open', open);
  setSys(open); // en celular, al abrir el menú se ven directo las 4 pestañas del sistema
}
toggle.addEventListener('click', () => setMenu(!menuOpen()));
links.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (menuOpen()) {
    const inside = links.contains(document.activeElement);
    setMenu(false);
    if (inside) toggle.focus();
  } else if (sysOpen()) {
    const inside = sysMenu.contains(document.activeElement);
    setSys(false);
    if (inside || document.activeElement === sysToggle) sysToggle.focus();
  }
});

if ('IntersectionObserver' in window) {
  const navLinks = $$('.nav-links > a[href^="#"]:not(.btn)');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${en.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach((s) => io.observe(s));
}

$('#year').textContent = now.getFullYear();
