'use strict';
const WHATSAPP_NUMBER = ''; // Configurar solo con un número autorizado para contacto público.
const $ = id => document.getElementById(id);
const menuBtn = $('menuBtn'), nav = $('navLinks');
function setMenu(open) {
  nav.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
}
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
nav.querySelectorAll('a,button').forEach(item => item.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); } });
document.addEventListener('click', e => { if (!e.target.closest('.nav')) setMenu(false); });
$('year').textContent = new Date().getFullYear();
const device = $('device'), service = $('service'), mode = $('mode'), details = $('details');
// Catálogo de mantenimiento de consolas compartido con Nova.
window.DescoConsoleModels = Object.freeze([{"id":"ps4-fat","label":"PS4 FAT","price":650},{"id":"ps4-slim","label":"PS4 Slim","price":600},{"id":"ps4-pro","label":"PS4 Pro","price":800},{"id":"xbox-one-s","label":"Xbox One S","price":600},{"id":"xbox-one-x","label":"Xbox One X","price":700},{"id":"xbox-series-s","label":"Xbox Series S","price":650},{"id":"xbox-series-x","label":"Xbox Series X","price":800}]);
const consoleModelPrices = Object.fromEntries(window.DescoConsoleModels.map(({id,price})=>[id,price]));
const prices = {
  maintenance:{pc:500,laptop:600,console:null,build:500,...consoleModelPrices}, windows:{pc:500,laptop:500,console:null,build:500}, office:{pc:350,laptop:350,console:null,build:350}, autocad:{pc:650,laptop:650,console:null,build:650},
  upgrade:{pc:500,laptop:500,console:null,build:500}, clone:{pc:500,laptop:550,console:null,build:500},
  boot:{pc:500,laptop:550,console:null,build:500}, gaming:{pc:500,laptop:550,console:null,build:500},
  build:{pc:700,laptop:null,console:null,build:700}, obs:{pc:700,laptop:700,console:null,build:700},
  fresh:{pc:650,laptop:null,console:null,build:650}, ready:{pc:1000,laptop:null,console:null,build:1000},
  streamer:{pc:700,laptop:700,console:null,build:700}
};
const physical = new Set(['maintenance','upgrade','clone','boot','build','fresh','ready']);
const licenseRequired = new Set(['office','autocad']);
const quotePrice = () => window.DescoShared.lookup(device.selectedOptions[0]?.textContent||'',service.selectedOptions[0]?.textContent||'')?.price ?? null;
const money = value => value == null ? 'Requiere revisión' : `${window.DescoShared.lookup(device.selectedOptions[0]?.textContent||'',service.selectedOptions[0]?.textContent||'')?.fixed ? '' : 'Aprox. desde '}$${value.toLocaleString('es-MX')} MXN`;
function message() {
  return ['Hola, quiero solicitar una cotización en DescoTech.', '',
    'Equipo: ' + device.selectedOptions[0].textContent,
    'Servicio: ' + (service.selectedOptions[0]?.textContent||'No disponible'),
    'Modalidad: ' + mode.selectedOptions[0].textContent,
    'Estimado inicial: ' + money(quotePrice()),
    licenseRequired.has(service.value) ? 'Licencia: no incluida; se requiere licencia válida del cliente o cotización aparte.' : '',
    'Detalles: ' + (details.value.trim() || 'Sin detalles adicionales.'), '',
    'Entiendo que el precio final se confirma después del diagnóstico.'].join('\n');
}
function update() {
  const requiresLocal = physical.has(service.value);
  mode.querySelector('[value="remote"]').disabled = requiresLocal;
  if (requiresLocal) mode.value = 'local';
  $('estimate').textContent = money(quotePrice());
  $('whatsappBtn').hidden = !WHATSAPP_NUMBER;
  if (WHATSAPP_NUMBER) $('whatsappBtn').href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message())}`;
  if (!$('quoteResult').hidden) $('quoteText').value = message();
}
let toastTimer;
function showToast(text) {
  $('toast').textContent = text; $('toast').classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('show'), 3200);
}
[device, service, mode, details].forEach(el => el.addEventListener('input', () => {
  update();
  $('quoteStatus').textContent = 'Todavía no se ha enviado nada. No se compra ni reemplaza ninguna pieza sin tu autorización.';
}));
$('quoteForm').addEventListener('submit', async e => {
  e.preventDefault(); update();
  const text = message();
  $('quoteText').value = text; $('quoteResult').hidden = false;
  try {
    await navigator.clipboard.writeText(text);
    $('quoteStatus').textContent = 'Solicitud copiada. Pégala en tu app de mensajería para enviarla.';
    showToast('Solicitud copiada.');
  } catch {
    $('quoteText').focus(); $('quoteText').select();
    $('quoteStatus').textContent = 'Selecciona y copia el texto de tu solicitud. Todavía no se ha enviado.';
    showToast('Tu solicitud está lista para copiar.');
  }
});
const packageServices = {'PC Fresh':'fresh', 'Gamer Ready':'ready', 'Streamer Setup':'streamer'};
document.querySelectorAll('.selectPackage').forEach(btn => btn.addEventListener('click', () => {
  const name = btn.dataset.package;
  device.value = 'pc'; refreshServices(); service.value = packageServices[name];
  update(); $('quoteStatus').textContent = `Seleccionaste ${name}. Puedes agregar detalles antes de generar tu solicitud.`;
  $('cotizador').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  service.focus({preventScroll:true});
}));
update();
// One-time reveals only. No scroll listeners or continuous animations.
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('isVisible'); observer.unobserve(entry.target); }
  }), {threshold:0.06});
  document.querySelectorAll('.serviceCard,.package,.galleryCard').forEach(el => {
    el.classList.add('revealReady','revealPending'); observer.observe(el);
  });
}

$('sendQuoteNova').addEventListener('click',()=>{const d=device.selectedOptions[0]?.textContent||'',s=service.selectedOptions[0]?.textContent||'';if(!window.DescoShared.lookup(d,s)){showToast('Selecciona un servicio disponible.');return}window.DescoNova?.startFromQuote({device:window.DescoShared.dev(d),service:window.DescoShared.lookup(d,s).service,price:quotePrice(),details:details.value.trim()})});
const S=window.DescoShared;
const initialOptions=[...service.querySelectorAll('option')].map(o=>({id:o.value,label:o.textContent}));
function refreshServices(){const previous=service.value;const d=S.dev(device.selectedOptions[0]?.textContent||'');service.replaceChildren();S.rows().filter(r=>r.device===d).forEach(r=>{const o=document.createElement('option');o.value=initialOptions.find(x=>x.label===r.service)?.id||r.service;o.textContent=r.service;service.append(o)});if([...service.options].some(o=>o.value===previous))service.value=previous;service.disabled=!service.options.length;$('sendQuoteNova').disabled=!service.options.length;update()}
device.addEventListener('change',refreshServices);
function renderPrices(){const cards=[...document.querySelectorAll('.serviceCard')];const defs=[['PC','Mantenimiento / limpieza'],['Laptop','Mantenimiento / limpieza'],['PC','Windows / formateo / configuración'],['PC','Instalación de Office / Microsoft 365'],['PC','Instalación de AutoCAD / software especializado'],['PC','Instalar SSD / RAM / GPU'],['PC','Clonar disco'],['PC','No inicia / falla de Windows'],['PC','Optimización gaming'],['PC','Ensamblaje completo de equipo'],['PC','Asesoría de cómputo']];defs.forEach(([d,s],i)=>{const row=S.lookup(d,s);const card=cards[i];if(!card)return;card.hidden=!row;if(row)card.querySelector('strong').textContent=row.price===null?'Previa cotización':(row.fixed?'':'Aprox. desde ')+'$'+row.price+' MXN'});const consoleCard=cards[11];if(consoleCard){const divs=consoleCard.querySelectorAll('div');[...divs].slice(0,2).forEach((div,i)=>{div.replaceChildren();S.rows().filter(r=>r.service==='Mantenimiento de consola'&&r.device.startsWith(i?'Xbox':'PS4')).forEach(r=>{const p=document.createElement('p');p.textContent=r.device+': '+(r.price===null?'Previa cotización':'$'+r.price+' MXN');div.append(p)})})}document.querySelectorAll('.package').forEach(card=>{const h=card.querySelector('h3')?.textContent;const r=S.lookup('PC','Paquete '+h);if(h&&r){const p=card.querySelector('.price');if(p)p.textContent=r.price===null?'Previa cotización':'$'+r.price+' MXN'}else if(h)card.hidden=true})}
$('sendQuoteNova').disabled=true;
S.catalog().then(()=>{refreshServices();renderPrices()}).catch(()=>{$('estimate').textContent='Catálogo temporalmente no disponible';$('sendQuoteNova').disabled=true;document.querySelectorAll('.serviceCard strong,.package .price').forEach(n=>{n.textContent='Consulta disponibilidad'});document.querySelectorAll('.serviceCard').forEach(n=>{if(n.querySelector('h3')?.textContent==='Mantenimiento de consolas')n.querySelectorAll('div').forEach(d=>d.replaceChildren())})});
let agendaStart=S.today();
async function renderAgenda(){const grid=$('publicAgenda');grid.textContent='Consultando disponibilidad…';$('agendaPrev').disabled=agendaStart<=S.today();$('agendaRange').textContent=S.format(agendaStart)+' – '+S.format(S.shift(agendaStart,27));try{const rows=await S.agenda(agendaStart,S.shift(agendaStart,27));grid.replaceChildren();rows.forEach(r=>{const b=document.createElement('button');b.type='button';b.className='agendaDay '+(r.blocked?'locked':r.remaining?'available':'busy');b.textContent=S.format(r.day)+' · '+(r.blocked?'🔒 Cerrado':r.remaining?r.remaining+' cupo(s)':'Ocupado');b.disabled=r.blocked||!r.remaining;b.addEventListener('click',()=>window.DescoNova?.startFromDay(r.day));grid.append(b)})}catch{grid.textContent='No se pudo consultar la disponibilidad. Inténtalo otra vez.'}}
$('agendaPrev').addEventListener('click',()=>{agendaStart=S.shift(agendaStart,-28);if(agendaStart<S.today())agendaStart=S.today();renderAgenda()});$('agendaNext').addEventListener('click',()=>{if(S.shift(agendaStart,55)>S.shift(S.today(),365))return;agendaStart=S.shift(agendaStart,28);renderAgenda()});renderAgenda();

window.addEventListener('descotech:booked',renderAgenda);
