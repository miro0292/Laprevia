'use strict';

/* =========================================================
   La Previa · página inicial
   ✏️  Editá estos datos con la información real del bar.
   ========================================================= */
const CONFIG = {
  // Número de WhatsApp con código de país y de área, sin "+", espacios ni guiones.
  // Ej. Buenos Aires: 54 9 11 1234-5678  →  '5491112345678'
  whatsapp: '5491100000000',
  instagram: 'lapreviabar',
  direccion: 'Tu dirección, Ciudad',
  horarios: 'Martes a domingo · 18 a 3 h',
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- Datos de contacto ---------- */
function formatPhone(num) {
  // 5491112345678 → +54 9 11 1234-5678 (formato argentino; si no coincide, se muestra tal cual)
  const m = /^54(9)?(11|\d{3})(\d{3,4})(\d{4})$/.exec(num);
  return m ? `+54 ${m[1] ? '9 ' : ''}${m[2]} ${m[3]}-${m[4]}` : `+${num}`;
}

const texts = {
  direccion: CONFIG.direccion,
  horarios: CONFIG.horarios,
  whatsappTexto: formatPhone(CONFIG.whatsapp),
  instagramTexto: `@${CONFIG.instagram}`,
};
const hrefs = {
  whatsapp: `https://wa.me/${CONFIG.whatsapp}`,
  instagram: `https://www.instagram.com/${encodeURIComponent(CONFIG.instagram)}/`,
  maps: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONFIG.direccion)}`,
};
$$('[data-config]').forEach((el) => { el.textContent = texts[el.dataset.config] ?? ''; });
$$('[data-config-href]').forEach((el) => { el.href = hrefs[el.dataset.configHref] ?? '#'; });

/* ---------- Reserva por WhatsApp ---------- */
const form = $('#reserve-form');
const today = new Date();
const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
form.fecha.min = isoLocal(today);
form.fecha.value = isoLocal(today);

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const nombre = form.nombre.value.trim();
  const personas = form.personas.value;
  const [y, mo, d] = form.fecha.value.split('-');
  const partido = form.partido.value.trim();
  const lineas = [
    '¡Hola La Previa! Quiero reservar una mesa ⚽',
    `• Nombre: ${nombre}`,
    `• Personas: ${personas}`,
    `• Fecha: ${d}/${mo}/${y}`,
  ];
  if (partido) lineas.push(`• Partido: ${partido}`);
  const url = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(lineas.join('\n'))}`;
  window.open(url, '_blank', 'noopener');
});

/* ---------- Badge "HOY" en las promos del día ---------- */
const dow = String(today.getDay()); // 0 = domingo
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

/* ---------- Nav: fondo al scrollear, menú móvil, sección activa ---------- */
const nav = $('#nav');
const toggle = $('#nav-toggle');
const links = $('#nav-links');

const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 20);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  links.classList.toggle('open', open);
  nav.classList.toggle('menu-open', open);
}
toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
links.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

if ('IntersectionObserver' in window) {
  const navLinks = $$('.nav-links a[href^="#"]:not(.btn)');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${en.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach((s) => io.observe(s));
}

$('#year').textContent = today.getFullYear();
