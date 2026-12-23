/* Locke Lab: plataforma para crear y llevar Lockes de Pokémon con amigos.
   Datos en Firestore (ver firestore.rules). Todo lo que escribe la gente pasa por esc() antes de mostrarse. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const app = $('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const when = t => { const d = new Date(t || 0); return d.toLocaleDateString('es-ES', {day:'2-digit', month:'short'}) + ' ' + d.toLocaleTimeString('es-ES', {hour:'2-digit', minute:'2-digit'}); };
const fmt = n => (Math.round(n * 100) / 100).toLocaleString('es-ES');
const sgn = n => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n));
const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const idOf = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

/* ---------- catálogo ---------- */
const COLORS = ['#4B3FF2', '#E0475B', '#2FA36B', '#F08A24', '#1E9BD7', '#A23CC9', '#D4A20F', '#1B1F3B'];
/* icono de cada Locke: un Pokémon (número de la Pokédex) */
const ICONS = [25, 1, 4, 7, 133, 94, 6, 149, 143, 129, 130, 197, 150, 151, 248, 282, 384, 448, 445, 495, 498, 501, 571, 643, 644, 658, 778, 887];
const OLD_ICON = {'🔥': 4, '💧': 7, '🌿': 1, '⚡': 25, '🐉': 149, '👻': 94, '❄️': 144, '⭐': 133, '🏔️': 95, '🌙': 197, '💀': 105, '🎄': 25};
const iconOf = l => { const n = l?.icon | 0; return n >= 1 && n <= 1025 ? n : OLD_ICON[l?.emoji] || 25; };
const GAMES = ['Rojo / Azul / Amarillo', 'Oro / Plata / Cristal', 'Rubí / Zafiro / Esmeralda', 'Rojo Fuego / Verde Hoja', 'Diamante / Perla / Platino',
  'HeartGold / SoulSilver', 'Negro / Blanco', 'Negro 2 / Blanco 2', 'X / Y', 'Rubí Omega / Zafiro Alfa', 'Sol / Luna', 'Ultrasol / Ultraluna',
  "Let's Go Pikachu / Eevee", 'Espada / Escudo', 'Diamante Brillante / Perla Reluciente', 'Leyendas Pokémon: Arceus', 'Escarlata / Púrpura', 'Leyendas Pokémon: Z-A',
  'Radical Red', 'Pokémon Unbound', 'Emerald Kaizo', 'Renegade Platinum', 'Blaze Black 2 / Volt White 2', 'Inclement Emerald', 'Run & Bun', 'Sacred Gold / Storm Silver'];
const MODULES = [
  ['board', 'Clasificación', 'Puntos por gimnasios y combates, medallas, capturas y muertes.'],
  ['combats', 'Combates', 'Sorteo de enfrentamientos tras cada gimnasio y combates libres.'],
  ['boxes', 'Cajas', 'La caja de cada jugador con sprites, equipo y cementerio.'],
  ['trades', 'Intercambios', 'Proponer cambios de Pokémon entre jugadores o regalarlos.'],
  ['roulette', 'Ruleta', 'Ruleta de premios y castigos que se guarda en el historial.'],
  ['randomgen', 'Pokémon aleatorio', 'Generadores de Pokémon aleatorio y legendario que se desbloquean con la ruleta.'],
  ['swapwheel', 'Ruleta de cambio', 'Gira y un Pokémon de la caja de uno pasa a la de otro.'],
  ['rules', 'Normas', 'Las normas del grupo, siempre a mano.'],
  ['history', 'Historial', 'Registro de todo lo que pasa, que no se puede borrar.'],
  ['types', 'Tipos', 'Calculadora de debilidades y resistencias.']
];
const GYM_RES = [['clean', 'Sin bajas'], ['low', '1–2 bajas'], ['high', '3 o más bajas'], ['wipe', 'Wipe']];
const BASE_RULES = ['Solo puedes capturar el primer Pokémon que aparezca en cada ruta o zona.', 'Si un Pokémon se debilita, está muerto: va al cementerio y no se vuelve a usar.', 'Todos los Pokémon llevan mote.'];
const TEMPLATES = {
  amigos: {name: 'Locke por puntos', desc: 'Para un grupo: gimnasios y combates suman puntos, con ruleta, Pokémon aleatorios y ruleta de cambio.', modules: ['board', 'combats', 'boxes', 'trades', 'roulette', 'randomgen', 'swapwheel', 'rules', 'history', 'types'],
    rules: ["Combate contra otro participante: el ganador suma 1 punto. Perder no da ni quita puntos.", "Gimnasio superado sin bajas: +0,75 puntos.", "Gimnasio superado con 1 o 2 bajas: +0,5 puntos.", "Gimnasio superado con 3 o más bajas: +0,25 puntos.", "Wipe (te debilitan todo el equipo) en un gimnasio: −0,5 puntos.", "Solo puedes capturar el primer Pokémon que aparezca en cada ruta, cueva o zona.", "Si un Pokémon se debilita, está muerto: va al cementerio y no se vuelve a usar.", "Todos los Pokémon llevan mote.", "Tras completar cada gimnasio se sortean combates al azar entre los jugadores (pestaña Combates).", "El generador de Pokémon aleatorio (pestaña Ruleta: todos menos legendarios, singulares y ultraentes) solo se desbloquea cuando la ruleta te da Pokémon Random: un uso por cada vez que te toque.", "El generador legendario solo se desbloquea cuando la ruleta te da LEGENDARIO: saca un legendario, singular o ultraente al azar.", "Antes de empezar el juego, cada uno hace una tirada inicial de la ruleta.", "Cada uno sube sus Pokémon a su caja (pestaña Cajas). Los intercambios y pases se hacen desde la pestaña Intercambios.", "Ruleta de cambio: en la ruleta salen los Pokémon de la caja del que da, y el que salga pasa al que recibe.", "Cada uno registra sus gimnasios, combates y muertes en esta web el mismo día."],
    rewards: ["🍀 Inmunidad", "🎲 Pokémon Random", "🎰 Segundo giro", "🌿 Captura extra", "👥 Pareja obligatoria", "🎲 Pokémon Random", "✨ Cambio de habilidad", "🎰 Segundo giro", "🍃 Menta", "💖 Revivir un caído", "🌿 Captura extra", "🔄 Cambio obligatorio", "🎲 Pokémon Random", "😐 NADA", "🎰 Segundo giro", "🌿 Captura extra", "💖 Revivir un caído", "🍀 Inmunidad", "🎲 Pokémon Random", "👥 Pareja obligatoria", "🌿 Captura extra", "🎰 Segundo giro", "✨ Cambio de habilidad", "🔄 Cambio obligatorio", "🎲 Pokémon Random", "💖 Revivir un caído", "🌿 Captura extra", "🎰 Segundo giro", "⭐ LEGENDARIO", "🎲 Pokémon Random", "🍀 Inmunidad", "🌿 Captura extra", "🎰 Segundo giro", "👥 Pareja obligatoria", "🎲 Pokémon Random", "💖 Revivir un caído", "✨ Cambio de habilidad", "🌿 Captura extra", "🎰 Segundo giro", "🔄 Cambio obligatorio", "🎲 Pokémon Random", "😐 NADA", "🍀 Inmunidad", "🌿 Captura extra", "🎰 Segundo giro", "🍃 Menta", "💖 Revivir un caído", "🎲 Pokémon Random", "👥 Pareja obligatoria", "🌿 Captura extra", "✨ Cambio de habilidad", "🎰 Segundo giro", "🔄 Cambio obligatorio", "🎲 Pokémon Random", "💖 Revivir un caído", "🌿 Captura extra", "🎰 Segundo giro", "🍀 Inmunidad", "🎲 Pokémon Random", "👥 Pareja obligatoria", "🌿 Captura extra", "🎰 Segundo giro", "✨ Cambio de habilidad", "💖 Revivir un caído", "🎲 Pokémon Random", "🌿 Captura extra", "🔄 Cambio obligatorio", "🎰 Segundo giro", "😐 NADA", "🍃 Menta", "🎲 Pokémon Random", "🍀 Inmunidad", "🌿 Captura extra", "🎰 Segundo giro", "💖 Revivir un caído", "🎲 Pokémon Random", "✨ Cambio de habilidad", "👥 Pareja obligatoria", "🌿 Captura extra", "🎰 Segundo giro", "🔄 Cambio obligatorio", "🎲 Pokémon Random", "💖 Revivir un caído", "🌿 Captura extra", "🍃 Menta"]},
  clasico: {name: 'Nuzlocke clásico', desc: 'Las reglas de siempre, con caja, cementerio e historial.', modules: ['board', 'boxes', 'rules', 'history', 'types'],
    rules: [...BASE_RULES, 'Prohibido usar objetos de curación en combate (opcional).'], rewards: []},
  libre: {name: 'En blanco', desc: 'Empieza solo con la caja y añade lo que quieras.', modules: ['boxes', 'rules'], rules: [], rewards: []}
};
const DEF_SCORING = {pvp: 1, gym: {clean: .75, low: .5, high: .25, wipe: -.5}};
const gymList = n => Array.from({length: n}, (_, i) => `Gimnasio ${i + 1}`);

/* ---------- Pokédex ---------- */
let DEX = null;
async function loadDex() { if (!DEX) DEX = await (await fetch('dex.json?v=1')).json(); return DEX; }
const spName = n => DEX?.s[n - 1]?.[0] || `#${n}`;
const spTypes = n => (DEX?.s[n - 1]?.[2] || '').split('/').filter(Boolean);
function findSpecies(q) { if (!DEX || !q) return null; const k = idOf(q);
  const f = DEX.f[k]; if (f) return {num: f[0], types: f[1].split('/'), form: f[2]};
  const i = DEX.s.findIndex(s => idOf(s[0]) === k || idOf(s[1]) === k);
  if (i >= 0) return {num: i + 1, types: spTypes(i + 1)};
  const base = k.replace(/(mega[xy]?|gmax|alola|galar|hisui|paldea)$/, ''); const j = DEX.s.findIndex(s => idOf(s[1]) === base);
  return j >= 0 ? {num: j + 1, types: spTypes(j + 1)} : null; }
const spr = (n, px) => { const i = (n | 0) - 1; if (i < 0) return ''; return `<span class="spr" style="width:${px}px;height:${px}px;background-position:${(i % 32) / 31 * 100}% ${Math.floor(i / 32) / 32 * 100}%" role="img" aria-label="${esc(spName(n))}"></span>`; };

/* ---------- Firebase ---------- */
const cfg = window.FIREBASE_CONFIG || {};
let auth = null, db = null, FV = null;
if (cfg.projectId && window.firebase) { firebase.initializeApp(cfg); auth = firebase.auth(); db = firebase.firestore(); FV = firebase.firestore.FieldValue;
  if (cfg.emulator) { auth.useEmulator('http://127.0.0.1:9099'); db.useEmulator('127.0.0.1', 8080); } }

const S = {user: null, ready: false, lid: null, L: null, D: {}, unsub: [], myList: [], myUnsub: null, boxOwner: null, pending: null};
const me = () => S.user?.uid;
const isOwner = () => S.L && S.L.ownerId === me();
const isMember = () => S.L && (S.L.memberIds || []).includes(me());
const players = () => { const m = S.L?.members || {}; return Object.entries(m).map(([id, v]) => ({id, ...v})).sort((a, b) => (a.at || 0) - (b.at || 0)); };
const P = id => S.L?.members?.[id];
const pname = id => P(id)?.name || 'Ex-jugador';
const pchip = id => `<span class="chip"><span class="dot" style="background:${esc(P(id)?.color || '#999')}"></span>${esc(pname(id))}</span>`;
const lref = (...p) => db.doc(['lockes', S.lid, ...p].join('/'));
const lcol = c => db.collection(`lockes/${S.lid}/${c}`);
const MSGS = {};
function say(id, text, err) { MSGS[id] = {text, err, at: Date.now()}; const el = $(id); if (el) { el.textContent = text; el.classList.toggle('err', !!err); } }
const sayer = id => ({_e: false, set className(c) { this._e = /err/.test(c); }, set textContent(t) { say(id, t, this._e); }});
function restoreMsgs() { const now = Date.now(); for (const [id, m] of Object.entries(MSGS)) { if (now - m.at > 6000) { delete MSGS[id]; continue; } const el = $(id); if (el) { el.textContent = m.text; el.classList.toggle('err', !!m.err); } } }
async function addLog(t, who, d) { try { await lcol('log').doc(rid()).set({t, at: Date.now(), who, d}); } catch (e) { console.warn('log', e); } }

/* ---------- cabecera de usuario ---------- */
function renderWho() { const w = $('who');
  if (!auth) { w.innerHTML = ''; return; }
  if (!S.user) { w.innerHTML = S.ready ? '<button class="btn sm" data-act="login">Entrar con Google</button>' : ''; return; }
  const n = S.user.displayName || 'Entrenador';
  w.innerHTML = `<span class="avatar" style="background:var(--red)" aria-hidden="true">${esc(n[0] || '?')}</span><span class="hide-s">${esc(n.split(' ')[0])}</span><button class="link" data-act="logout">Salir</button>`; }
async function login() { try { await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()); } catch (e) { if (e.code !== 'auth/popup-closed-by-user') toast('No se ha podido entrar: ' + (e.message || e.code)); } }
function toast(t) { const d = $('dlg'); d.innerHTML = `<p>${esc(t)}</p><div class="row" style="justify-content:flex-end"><button class="btn sm" data-close>Vale</button></div>`; d.showModal(); }

/* ---------- rutas ---------- */
function parse() { const p = location.hash.replace(/^#\/?/, '').split('/'); return {p0: p[0] || '', p1: p[1] || '', p2: p[2] || ''}; }
function stopLocke() { if (typeof linkStop === 'function') linkStop(); S.unsub.forEach(f => f()); S.unsub = []; S.lid = null; S.L = null; S.D = {}; S.boxOwner = null; }
async function route() {
  if (!auth) { app.innerHTML = `<section class="wrap empty"><h2>Falta configurar Firebase</h2><p class="note">Rellena <code>firebase-config.js</code> con los datos de tu proyecto (mira el README).</p></section>`; return; }
  if (!S.ready) { app.innerHTML = '<p class="wrap note" style="padding:40px 20px">Cargando…</p>'; return; }
  const {p0, p1, p2} = parse();
  if (p0 === 'l' && p1) { if (S.lid !== p1) openLocke(p1); else renderLocke(p2); return; }
  stopLocke();
  if (p0 === 'unirse') return renderJoin(p1.toUpperCase());
  if (!S.user) return renderLanding();
  if (p0 === 'nuevo') return renderCreate();
  return renderHome();
}
addEventListener('hashchange', route);

/* ---------- portada ---------- */
const PB = (c, px) => `<svg width="${px}" height="${px}" style="color:${c}" aria-hidden="true"><use href="#pb"/></svg>`;
function podium(list) { const n = Math.min(4, list.length); if (!n) return ''; const ord = n === 1 ? [0] : [1, 0, 2, 3].slice(0, n);
  const H = [190, 140, 105, 70], COL = ['#ffcb05', '#c0c8dc', '#d38b4a', '#5a6890'];
  return `<div class="podium">${ord.map(k => { const p = list[k]; return `<div class="step"><svg class="ball" style="color:${esc(safeColor(p.color))}" aria-hidden="true"><use href="#pb"/></svg><div class="nm">${esc(p.name)}</div><div class="pt">${fmt(p.pts || 0)} pts</div><div class="blk" style="height:${H[k]}px;background:${COL[k]}"><b>${k + 1}</b></div></div>`; }).join('')}</div>`; }
function renderLanding(invite) {
  const demo = [[390, 'Chispas', 14, 1], [418, 'Burbuja', 17, 1], [396, 'Pío', 20, 1], [387, 'Tortu', 15, 0], [399, 'Bidoof', 11, 0], [403, 'Rayo', 0, 0], [427, 'Orejitas', 9, 0], [436, 'Bronce', 16, 0]];
  app.innerHTML = `<section class="hero land">
    <div class="wrap hero-in">
      <div class="hero-txt">
        <h1>Un Nuzlocke, varios entrenadores, una sola clasificación.</h1>
        <div class="dlgbox"><p>${invite ? 'Te han invitado a un Locke. Entra con tu cuenta de Google para unirte a la partida.' : 'Crea un Locke de cualquier juego, pasa el código a tu grupo y apuntad cada gimnasio, combate, captura y muerte.'}</p><span class="dlg-more" aria-hidden="true">▼</span></div>
        <div class="row"><button class="btn pri" data-act="login">Entrar con Google</button><span class="note">Gratis. Solo se guarda tu nombre visible.</span></div>
      </div>
      <figure class="preview" aria-label="Ejemplo de una caja del PC">
        <div class="pcbox"><div class="boxhead"><b>Caja de Lucía</b><span class="bh-n">8 / 30</span></div><div class="box">${demo.map(([n, k, lv, t], i) => `<div class="slot${lv ? '' : ' dead'}${t ? ' team' : ''}"><span class="no">${i + 1}</span>${t ? '<span class="flag eq">EQ</span>' : ''}${spr(n, 64)}<b>${k}</b></div>`).join('')}${Array.from({length: 4}, (_, i) => `<div class="slot empty"><span class="no">${i + 9}</span></div>`).join('')}</div></div>
        <figcaption><span><b>Lucía</b> 6,75</span><span><b>Marcos</b> 5,5</span><span><b>Aitana</b> 4</span><span><b>Pau</b> 2,25</span></figcaption>
      </figure>
    </div></section>
  <section class="band"><div class="wrap">
    <ol class="steps">
      <li><h3>Crea el Locke</h3><p>Elige el juego, las normas y qué secciones quieres. Hay packs listos: Hardlocke, Randomlocke, Soul Link…</p></li>
      <li><h3>Invita a tu grupo</h3><p>Les pasas un enlace o un código de seis letras. Entran con su cuenta de Google.</p></li>
      <li><h3>Jugad y apuntad</h3><p>Gimnasios, combates entre vosotros, capturas y muertes. La clasificación se calcula sola.</p></li>
    </ol>
  </div></section>
  <section class="band alt"><div class="wrap two">
    <div><h2>Lo que puede llevar tu Locke</h2><p class="note" style="max-width:46ch;margin-top:10px">Cada Locke activa solo lo que usa. Se puede cambiar en cualquier momento desde sus ajustes.</p></div>
    <dl class="feats">${MODULES.map(([, n, d]) => `<div><dt>${n}</dt><dd>${d}</dd></div>`).join('')}</dl>
  </div></section>`; }

/* ---------- mis Lockes ---------- */
function watchMine() { if (S.myUnsub) S.myUnsub(); S.myList = null;
  S.myUnsub = db.collection('lockes').where('memberIds', 'array-contains', me()).onSnapshot(s => { S.myList = s.docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)); if (parse().p0 === '') renderHome(); },
    e => { S.myList = []; console.warn(e); if (parse().p0 === '') renderHome(); }); }
function renderHome() {
  const L = S.myList;
  app.innerHTML = `<section class="wrap view">
    <div class="row" style="justify-content:space-between"><h2>Tus Lockes</h2><div class="row"><button class="btn" data-act="joinask">Unirme con un código</button><a class="btn pri" href="#/nuevo">Crear un Locke</a></div></div>
    ${L === null ? '<p class="note">Cargando…</p>' : L.length ? `<div class="lockes">${L.map(l => `<a class="lk" style="--c:${esc(safeColor(l.color))}" href="#/l/${esc(l.id)}"><span class="e" aria-hidden="true">${spr(iconOf(l), 64)}</span><h3>${esc(l.name)}</h3><div class="note">${esc(l.game || '')}</div><div class="note">${Object.keys(l.members || {}).length} jugadores${l.ownerId === me() ? ', lo creaste tú' : ''}</div></a>`).join('')}</div>`
      : `<div class="card empty" style="margin-top:20px"><h3>Aún no estás en ningún Locke</h3><p class="note">Crea uno para tu grupo o, si un amigo ya lo ha creado, pídele el código de invitación.</p><div class="row" style="justify-content:center;margin-top:12px"><a class="btn pri" href="#/nuevo">Crear un Locke</a><button class="btn" data-act="joinask">Tengo un código</button></div></div>`}
  </section>`; }
const safeColor = c => /^#[0-9a-fA-F]{6}$/.test(c || '') ? c : '#4B3FF2';
function askJoin() { const d = $('dlg');
  d.innerHTML = `<h3>Unirme a un Locke</h3><label class="f" for="jc">Código de invitación</label><input id="jc" maxlength="8" autocomplete="off" style="text-transform:uppercase"><div class="msg" id="jcMsg"></div>
  <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn sm" data-close>Cancelar</button><button class="btn sm pri" id="jcGo">Seguir</button></div>`;
  d.showModal(); $('jcGo').onclick = () => { const c = $('jc').value.trim().toUpperCase(); if (!/^[A-Z0-9]{6}$/.test(c)) { say('jcMsg', 'El código tiene 6 letras y números.'); return; } d.close(); location.hash = '#/unirse/' + c; }; }

/* ---------- unirse ---------- */
async function renderJoin(code) {
  if (!S.user) { renderLanding(true); return; }
  app.innerHTML = '<p class="wrap note" style="padding:40px 20px">Buscando el Locke…</p>';
  let lid; try { const s = await db.doc('joinCodes/' + code).get(); lid = s.exists && s.data().lid; } catch (e) { lid = null; }
  if (!lid) { app.innerHTML = `<section class="wrap view"><div class="card empty"><h3>Ese código no existe</h3><p class="note">Puede que lo hayan cambiado. Pide a quien creó el Locke el código nuevo.</p><a class="btn" href="#/">Volver</a></div></section>`; return; }
  if ((S.myList || []).some(l => l.id === lid)) { location.hash = '#/l/' + lid; return; }
  const n = (S.user.displayName || '').split(' ')[0];
  app.innerHTML = `<section class="wrap view" style="max-width:560px"><div class="card"><h2>Unirte al Locke</h2><p class="note">Elige cómo te verán los demás.</p>
    <label class="f" for="jName">Tu nombre en el Locke</label><input id="jName" maxlength="24" value="${esc(n)}">
    <label class="f">Tu color</label><div class="swatches" id="jCol">${COLORS.map((c, i) => `<button type="button" style="background:${c}" data-c="${c}" aria-pressed="${i === 1}" aria-label="Color ${i + 1}"></button>`).join('')}</div>
    <div class="msg" id="jMsg"></div><div class="row" style="margin-top:16px"><button class="btn pri" id="jGo">Unirme</button><a class="btn" href="#/">Cancelar</a></div></div></section>`;
  swatchPick('jCol');
  $('jGo').onclick = async () => { const name = $('jName').value.trim().slice(0, 24); if (!name) { say('jMsg', 'Escribe un nombre.'); return; }
    const color = $('jCol').querySelector('[aria-pressed=true]')?.dataset.c || COLORS[1]; $('jGo').disabled = true;
    try { await db.doc('lockes/' + lid).update({[`members.${me()}`]: {name, color, role: 'player', at: Date.now()}, memberIds: FV.arrayUnion(me()), joinWith: code, updatedAt: Date.now()});
      location.hash = '#/l/' + lid; setTimeout(() => { if (S.lid === lid) addLog('join', [me()], {name}); }, 1500);
    } catch (e) { $('jGo').disabled = false; say('jMsg', 'No se ha podido unir (puede que el Locke esté lleno o el código haya cambiado).'); } }; }
function swatchPick(id) { $(id).addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; $(id).querySelectorAll('[data-c]').forEach(x => x.setAttribute('aria-pressed', x === b)); }); }

/* ---------- packs de reglas ---------- */
const PACKS = [
  {id: 'nuzlocke', cat: 'Base', name: 'Nuzlocke clásico', desc: 'Las dos reglas de siempre, más los motes.', rules: [
    'Solo puedes capturar el primer Pokémon que aparezca en cada ruta, cueva o zona.', 'Si un Pokémon se debilita, está muerto: va al cementerio y no se vuelve a usar.', 'Todos los Pokémon llevan mote.',
    'Cláusula de repetidos: si el primer Pokémon de una zona es una especie (o evolución) que ya tienes, puedes buscar otro.', 'Cláusula de variocolor: un Pokémon variocolor se puede capturar siempre, aunque no sea el primero.']},
  {id: 'hard', cat: 'Dificultad', name: 'Hardlocke', desc: 'Nuzlocke sin red: ni objetos en combate ni margen de error.', rules: [
    'Prohibido usar objetos de curación en combate (pociones, revivir, bayas que uses tú). Fuera de combate sí.', 'Combates en modo Fijo: no cambias de Pokémon cuando el rival debilita al tuyo.',
    'Límite de nivel: ningún Pokémon del equipo puede pasar el nivel del Pokémon más alto del próximo líder.', 'Prohibido comprar objetos de curación: solo los que encuentres.', 'Si pierdes un combate de gimnasio, la partida termina (game over).']},
  {id: 'random', cat: 'Variante', name: 'Randomlocke', desc: 'Para juegos aleatorizados: nadie sabe qué va a salir.', rules: [
    'El juego se juega aleatorizado (Pokémon salvajes, de entrenadores y, si se quiere, habilidades y movimientos).', 'Se aplican las reglas Nuzlocke: primer Pokémon de cada zona y los debilitados mueren.',
    'Si el primer Pokémon de una zona es legendario, puedes elegir capturarlo o pasar al siguiente encuentro.', 'El inicial se elige al azar: el primero de los tres que te ofrezca el juego aleatorizado.', 'Prohibido mirar los datos de aleatorización (registro del randomizer) durante la partida.']},
  {id: 'pro', cat: 'Dificultad', name: 'Prolocke', desc: 'Locke competitivo: niveles, objetos y combates como en un torneo.', rules: [
    'Límite de nivel estricto en cada gimnasio: el nivel del as del líder. Si lo pasas, no puedes usar ese Pokémon contra él.', 'Prohibido usar objetos en combate y prohibido el Exp. Compartido.',
    'Combates en modo Fijo y sin cambiar de equipo en la Calle Victoria ni en la Liga.', 'Cláusula de sueño: no puedes dormir a más de un Pokémon del rival a la vez.', 'Prohibido repetir especie en el equipo.',
    'Los combates entre jugadores se juegan con los equipos exportados a Showdown, a nivel 50, sin legendarios.']},
  {id: 'wed', cat: 'Variante', name: 'Wedlocke', desc: 'Cada Pokémon tiene pareja, y luchan juntos.', rules: [
    'Los Pokémon se emparejan en parejas macho y hembra en cuanto se capturan.', 'En cada combate solo pueden luchar las dos mitades de una misma pareja.', 'Si uno de la pareja muere, el otro queda viudo y solo puede luchar con una nueva pareja.']},
  {id: 'mono', cat: 'Variante', name: 'Monolocke', desc: 'Todo el equipo de un solo tipo.', rules: [
    'Antes de empezar, cada jugador elige (o sortea en la ruleta) un tipo.', 'Solo puedes usar en combate Pokémon que tengan ese tipo (aunque sea el segundo tipo).', 'Las capturas de otros tipos van a la caja y solo sirven para intercambiar con los demás.']},
  {id: 'soul', cat: 'Para parejas', name: 'Soul Link', desc: 'Para parejas de jugadores: vuestros Pokémon están unidos.', rules: [
    'Los jugadores van en parejas. Lo que capture cada uno en una zona queda unido al Pokémon que capture el otro en la misma zona.', 'Si un Pokémon muere, su pareja del otro jugador también muere.',
    'Los dos Pokémon unidos tienen que estar a la vez en el equipo o a la vez en la caja.', 'No se puede repetir tipo principal entre los Pokémon de un mismo equipo.']},
  {id: 'wonder', cat: 'Variante', name: 'Wonderlocke', desc: 'Lo que capturas, lo cambias a ciegas.', rules: [
    'Cada Pokémon que captures se cambia en el Intercambio Prodigioso (o con otro jugador, al azar con la ruleta de cambio) antes de usarlo.', 'Te quedas lo que recibas, sea lo que sea.', 'Si recibes un Pokémon de nivel muy superior al límite del próximo gimnasio, no lo puedes usar hasta pasar ese gimnasio.'],
    modules: ['swapwheel']},
  {id: 'egg', cat: 'Para grupos', name: 'Egglocke', desc: 'Cada captura se cambia por un huevo misterioso.', rules: [
    'Cada jugador prepara huevos para los demás antes de empezar.', 'Cada vez que capturas un Pokémon, lo cambias por un huevo de otro jugador (al azar).', 'El Pokémon que salga del huevo sustituye a la captura.']},
  {id: 'genlocke', cat: 'Larga duración', name: 'Genlocke', desc: 'Una cadena de juegos: los supervivientes pasan al siguiente.', rules: [
    'Se juegan varios juegos seguidos, uno de cada generación.', 'Al terminar un juego, los Pokémon vivos del equipo final pasan al siguiente juego (con PKHeX o Pokémon Bank).', 'Los que pasan empiezan a nivel 5 como "veteranos" y solo se pueden usar a partir del segundo gimnasio.']},
  {id: 'roulette', cat: 'Para grupos', name: 'Ruletalocke', desc: 'La ruleta manda: premios y castigos tras cada gimnasio.', rules: [
    'Tras cada gimnasio, cada jugador gira la ruleta y cumple lo que salga.', 'Los castigos se cumplen hasta el siguiente gimnasio.', 'Si la ruleta te da otro giro, giras otra vez y te quedas con los dos resultados.'],
    modules: ['roulette', 'randomgen'], rewards: ['😈 Sin objetos hasta el próximo gimnasio', '🙈 Juega el próximo combate sin mirar debilidades', '⛔ Tu mejor Pokémon descansa un gimnasio', '🔄 Cambia un Pokémon con otro jugador', '🎁 Elige un castigo para otro', '🍬 Caramelo raro gratis']},
  {id: 'nocenter', cat: 'Original de Locke Lab', name: 'Sin Centros Pokémon', desc: 'Curarse cuesta caro: nada de Centros Pokémon.', rules: [
    'Prohibido usar los Centros Pokémon. Solo te curas con objetos o con las camas que te ofrezca el juego.', 'Se permite curarse en el Centro una sola vez justo antes de la Liga.']},
  {id: 'chaos', cat: 'Original de Locke Lab', name: 'Caoslocke', desc: 'El grupo decide tus castigos.', rules: [
    'Al empezar cada ruta, otro jugador elige qué Pokémon de tu equipo no puedes usar en ella.', 'El último de la clasificación tras cada gimnasio elige una norma extra para el primero hasta el siguiente gimnasio.', 'Cada vez que pierdes un combate entre jugadores, el ganador elige un Pokémon de tu caja y pasa al cementerio.']}
];
function packsHTML() { return `<fieldset><legend>Packs de reglas</legend><p class="note" style="margin:0 0 10px">Pulsa un pack para añadir sus normas a las de abajo (las que ya tengas no se repiten). Luego puedes quitar o cambiar las que quieras.</p>
  <div class="mods" id="bPacks">${PACKS.map(p => `<button type="button" class="pack" data-pack="${p.id}"><span class="pk-cat">${p.cat}</span><b>${p.name}</b><small>${p.desc}</small><small class="pk-st"></small></button>`).join('')}</div></fieldset>`; }
function wirePacks(sync) { const st = () => { const have = new Set(lines($('bRules').value, 500, 300)); document.querySelectorAll('#bPacks [data-pack]').forEach(b => { const p = PACKS.find(x => x.id === b.dataset.pack), on = p.rules.every(r => have.has(r)); b.setAttribute('aria-pressed', on); b.querySelector('.pk-st').textContent = on ? '✓ Añadido' : ''; }); };
  $('bPacks').addEventListener('click', e => { const b = e.target.closest('[data-pack]'); if (!b) return; const p = PACKS.find(x => x.id === b.dataset.pack);
    const cur = lines($('bRules').value, 500, 300), have = new Set(cur), on = p.rules.every(r => have.has(r));
    if (on) $('bRules').value = cur.filter(r => !p.rules.includes(r)).join('\n');
    else { $('bRules').value = [...cur, ...p.rules.filter(r => !have.has(r))].join('\n');
      (p.modules || []).forEach(m => { const c = document.querySelector(`#bMods [data-mod=${m}]`); if (c) c.checked = true; });
      if (p.rewards) { const rw = lines($('bRewards').value, 500, 60), h = new Set(rw); $('bRewards').value = [...rw, ...p.rewards.filter(r => !h.has(r))].join('\n'); }
      if (p.id === 'random' && !/random|aleator/i.test($('bGame').value)) $('bGame').value = ($('bGame').value ? $('bGame').value + ' ' : '') + '(aleatorizado)'; }
    sync(); st(); });
  $('bRules').addEventListener('input', st); st(); }

/* ---------- constructor (crear y ajustes) ---------- */
function builderHTML(L, creating) {
  const mods = L.modules || {}; const sc = L.scoring || DEF_SCORING;
  return `<form class="builder" id="bForm" novalidate>
  ${creating ? `<fieldset><legend>Punto de partida</legend><div class="tpl" id="bTpl">${Object.entries(TEMPLATES).map(([k, t], i) => `<button type="button" data-tpl="${k}" aria-pressed="${i === 0}"><b>${t.name}</b><span class="note">${t.desc}</span></button>`).join('')}</div></fieldset>` : ''}
  <fieldset><legend>Lo básico</legend>
    <div class="grid2"><div><label class="f" for="bName">Nombre del Locke</label><input id="bName" maxlength="40" required value="${esc(L.name || '')}" placeholder="Locke de los martes"></div>
    <div><label class="f" for="bGame">Juego</label><input id="bGame" list="gameList" maxlength="60" value="${esc(L.game || '')}" placeholder="Elige de la lista o escribe cualquiera"><datalist id="gameList">${GAMES.map(g => `<option value="${esc(g)}">`).join('')}</datalist></div></div>
    <label class="f" id="bIconL">Icono</label><div class="icons" id="bEmoji" role="group" aria-labelledby="bIconL">${(() => { const cur = iconOf(L), list = ICONS.includes(cur) ? ICONS : [cur, ...ICONS]; return list.map(n => `<button type="button" data-c="${n}" aria-pressed="${n === cur}" title="${esc(spName(n))}">${spr(n, 40)}</button>`).join(''); })()}</div>
    <div class="row" style="margin-top:8px"><input id="bIconQ" placeholder="Otro Pokémon: escribe su nombre" style="max-width:280px" aria-label="Buscar otro Pokémon para el icono"><span class="note" id="bIconMsg"></span></div>
    <label class="f">Color</label><div class="swatches" id="bColor">${COLORS.map(c => `<button type="button" data-c="${c}" style="background:${c}" aria-pressed="${safeColor(L.color) === c}" aria-label="Color"></button>`).join('')}</div>
    <label class="check" style="margin-top:10px"><input type="checkbox" id="bPublic" ${L.public ? 'checked' : ''}> Cualquiera con el enlace puede verlo (sin poder tocar nada)</label>
  </fieldset>
  <fieldset><legend>Qué lleva tu Locke</legend><div class="mods" id="bMods">${MODULES.map(([k, n, d]) => `<label><input type="checkbox" data-mod="${k}" ${mods[k] ? 'checked' : ''}><span><b>${n}</b><small>${d}</small></span></label>`).join('')}</div></fieldset>
  <fieldset id="bScoreSet"><legend>Puntos</legend><p class="note">Cuánto suma (o resta) cada resultado. Usa decimales con punto o coma.</p>
    <div class="grid2">${GYM_RES.map(([k, n]) => `<div><label class="f" for="bs_${k}">Gimnasio: ${n}</label><input id="bs_${k}" inputmode="decimal" value="${sc.gym?.[k] ?? DEF_SCORING.gym[k]}"></div>`).join('')}
    <div><label class="f" for="bs_pvp">Ganar un combate entre jugadores</label><input id="bs_pvp" inputmode="decimal" value="${sc.pvp ?? 1}"></div></div>
    <label class="f" for="bGyms">Gimnasios y combates importantes (uno por línea)</label><textarea id="bGyms" style="min-height:100px">${esc((L.gyms || gymList(8)).join('\n'))}</textarea></fieldset>
  ${packsHTML()}
  <fieldset><legend>Normas</legend><label class="f" for="bRules">Una por línea</label><textarea id="bRules">${esc((L.rules || []).join('\n'))}</textarea></fieldset>
  <fieldset id="bRewSet"><legend>Ruleta</legend><label class="f" for="bRewards">Premios y castigos, uno por línea (empieza con un emoji si quieres)</label><textarea id="bRewards">${esc((L.rewards || []).join('\n'))}</textarea></fieldset>
  <div class="msg" id="bMsg"></div>
  <div class="row" style="margin-top:12px"><button class="btn pri" id="bSave">${creating ? 'Crear Locke' : 'Guardar cambios'}</button>${creating ? '<a class="btn" href="#/">Cancelar</a>' : ''}</div>
  </form>`; }
const lines = (v, max, len) => v.split('\n').map(x => x.trim()).filter(Boolean).slice(0, max).map(x => x.slice(0, len));
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? Math.max(-99, Math.min(99, n)) : 0; };
function readBuilder() { const pick = id => $(id).querySelector('[aria-pressed=true]')?.dataset.c;
  const modules = {}; document.querySelectorAll('#bMods [data-mod]').forEach(c => modules[c.dataset.mod] = c.checked);
  const gyms = lines($('bGyms').value, 30, 40);
  return {name: $('bName').value.trim().slice(0, 40), game: $('bGame').value.trim().slice(0, 60), icon: +pick('bEmoji') || 25, color: pick('bColor') || COLORS[0], public: $('bPublic').checked, modules,
    scoring: {pvp: num($('bs_pvp').value), gym: Object.fromEntries(GYM_RES.map(([k]) => [k, num($('bs_' + k).value)]))},
    gyms: gyms.length ? gyms : gymList(8), rules: lines($('bRules').value, 150, 300), rewards: lines($('bRewards').value, 200, 60)}; }
function wireBuilder() { ['bEmoji', 'bColor'].forEach(swatchPick);
  loadDex().then(() => $('bEmoji')?.querySelectorAll('[data-c]').forEach(b => { b.title = spName(+b.dataset.c); b.firstElementChild?.setAttribute('aria-label', spName(+b.dataset.c)); }));
  const q = $('bIconQ'); if (q) q.addEventListener('change', async () => { await loadDex(); const f = findSpecies(q.value.trim()); const m = $('bIconMsg');
    if (!f) { m.textContent = q.value.trim() ? 'No encuentro ese Pokémon.' : ''; return; }
    let b = $('bEmoji').querySelector(`[data-c="${f.num}"]`);
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.dataset.c = f.num; b.title = spName(f.num); b.innerHTML = spr(f.num, 40); $('bEmoji').prepend(b); }
    b.click(); m.textContent = spName(f.num); q.value = ''; });
  const sync = () => { const m = id => document.querySelector(`#bMods [data-mod=${id}]`)?.checked; $('bScoreSet').classList.toggle('hidden', !m('board') && !m('combats')); $('bRewSet').classList.toggle('hidden', !m('roulette')); };
  $('bMods').addEventListener('change', sync); sync(); wirePacks(sync); return sync; }
function renderCreate() {
  const t = TEMPLATES.amigos;
  app.innerHTML = `<section class="wrap view" style="max-width:860px"><h2>Crear un Locke</h2><p class="note" style="margin:6px 0 20px">Todo esto se puede cambiar después desde los ajustes del Locke.</p><div class="card">${builderHTML({modules: Object.fromEntries(t.modules.map(m => [m, true])), rules: t.rules, rewards: t.rewards, gyms: gymList(8), color: COLORS[0]}, true)}</div></section>`;
  const sync = wireBuilder();
  $('bTpl').addEventListener('click', e => { const b = e.target.closest('[data-tpl]'); if (!b) return; const T = TEMPLATES[b.dataset.tpl];
    $('bTpl').querySelectorAll('[data-tpl]').forEach(x => x.setAttribute('aria-pressed', x === b));
    document.querySelectorAll('#bMods [data-mod]').forEach(c => c.checked = T.modules.includes(c.dataset.mod));
    $('bRules').value = T.rules.join('\n'); $('bRewards').value = T.rewards.join('\n'); sync(); $('bRules').dispatchEvent(new Event('input')); });
  $('bForm').addEventListener('submit', async e => { e.preventDefault(); const v = readBuilder(), msg = sayer('bMsg');
    if (!v.name) { msg.textContent = 'Ponle un nombre al Locke.'; msg.className = 'msg err'; $('bName').focus(); return; }
    $('bSave').disabled = true; msg.className = 'msg'; msg.textContent = 'Creando…';
    const ref = db.collection('lockes').doc(), code = newCode(), uid = me(), now = Date.now();
    const myName = (S.user.displayName || 'Entrenador').split(' ')[0].slice(0, 24);
    try {
      await ref.set({...v, ownerId: uid, memberIds: [uid], members: {[uid]: {name: myName, color: v.color, role: 'owner', at: now}}, createdAt: now, updatedAt: now});
      await db.doc('joinCodes/' + code).set({lid: ref.id, at: now});
      await db.doc(`lockes/${ref.id}/private/join`).set({code});
      location.hash = '#/l/' + ref.id + '/ajustes';
      setTimeout(() => addLog('create', [uid], {name: v.name}), 1200);
    } catch (err) { console.error(err); $('bSave').disabled = false; msg.className = 'msg err'; msg.textContent = 'No se ha podido crear el Locke. Inténtalo otra vez.'; } }); }
const newCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', u = new Uint32Array(6); crypto.getRandomValues(u); return [...u].map(x => A[x % A.length]).join(''); };

/* ---------- abrir un Locke ---------- */
const SUBS = ['events', 'mons', 'draws', 'spins', 'trades', 'log'];
function openLocke(lid) { stopLocke(); S.lid = lid; app.innerHTML = '<p class="wrap note" style="padding:40px 20px">Abriendo el Locke…</p>';
  S.unsub.push(db.doc('lockes/' + lid).onSnapshot(s => {
    if (!s.exists) { app.innerHTML = `<section class="wrap view"><div class="card empty"><h3>Este Locke ya no existe</h3><a class="btn" href="#/">Volver a tus Lockes</a></div></section>`; return; }
    const first = !S.L; S.L = {id: s.id, ...s.data()};
    if (first) subscribeAll(); renderLocke(parse().p2);
  }, e => { app.innerHTML = `<section class="wrap view"><div class="card empty"><h3>No puedes ver este Locke</h3><p class="note">${S.user ? 'Es privado y no estás dentro. Si tienes un código de invitación, úsalo para unirte.' : 'Entra con tu cuenta para verlo.'}</p><div class="row" style="justify-content:center;margin-top:12px">${S.user ? '<button class="btn" data-act="joinask">Tengo un código</button>' : '<button class="btn pri" data-act="login">Entrar con Google</button>'}<a class="btn" href="#/">Volver</a></div></div></section>`; })); }
function subscribeAll() { for (const c of SUBS) { S.D[c] = [];
    S.unsub.push(lcol(c).onSnapshot(s => { S.D[c] = s.docs.map(d => ({_id: d.id, ...d.data()})); renderLocke(parse().p2, true); }, e => console.warn(c, e))); }
  if (S.user) S.unsub.push(db.collection(`lockes/${S.lid}/monsPriv`).where('owner', '==', me()).onSnapshot(s => { S.D.priv = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); }, () => {})); }

const TABS = [['', 'Inicio'], ['clasificacion', 'Clasificación', 'board'], ['combates', 'Combates', 'combats'], ['cajas', 'Cajas', 'boxes'], ['intercambios', 'Intercambios', 'trades'], ['ruleta', 'Ruleta', 'roulette'], ['normas', 'Normas', 'rules'], ['historial', 'Historial', 'history'], ['tipos', 'Tipos', 'types'], ['ajustes', 'Ajustes']];
function renderLocke(tab, fromData) {
  const L = S.L; if (!L) return;
  if (fromData && document.activeElement && app.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return; // no pisar lo que se está escribiendo
  if (fromData && tab === 'ajustes') return;
  if (fromData && (($('wheelCv') && S.spinning) || ($('wheel2') && S.spinning2))) return;
  const tabs = TABS.filter(t => !t[2] || L.modules?.[t[2]]).filter(t => t[0] !== 'ajustes' || isMember());
  if (!tabs.some(t => t[0] === tab)) tab = '';
  document.documentElement.style.setProperty('--acc', safeColor(L.color));
  const st = standings();
  app.innerHTML = `<section class="hero lhero"><div class="wrap hero-in">
      <div class="hero-txt"><div class="lk-emoji" aria-hidden="true">${spr(iconOf(L), 72)}</div><h1>${L.modules?.board && st[0]?.pts > 0 ? esc(st[0].name) + ' lidera el Locke' : esc(L.name)}</h1>
        <dl class="meta">${L.modules?.board && st[0]?.pts > 0 ? `<div><dt>Locke</dt><dd>${esc(L.name)}</dd></div>` : ''}<div><dt>Juego</dt><dd>${esc(L.game || 'Sin elegir')}</dd></div><div><dt>Jugadores</dt><dd>${players().length}</dd></div>${isMember() ? '' : '<div><dt>Modo</dt><dd>Solo mirar</dd></div>'}</dl>
        ${isOwner() ? `<button class="btn sm gold" data-act="invite">Invitar</button>` : ''}
        ${L.modules?.board ? '' : `<div class="who-list">${players().map(p => `<span class="chip"><span class="dot" style="background:${esc(safeColor(p.color))}"></span>${esc(p.name)}</span>`).join('')}</div>`}</div>
      ${L.modules?.board ? podium(st) : ''}</div></section>
    <nav class="tabs" aria-label="Secciones del Locke"><div class="wrap">${tabs.map(([k, n]) => `<a href="#/l/${esc(L.id)}${k ? '/' + k : ''}" ${k === tab ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</div></nav>
    <section class="wrap"><div class="view" id="tab"></div></section>`;
  const T = $('tab');
  ({'': vHome, clasificacion: vBoard, combates: vCombats, cajas: vBoxes, intercambios: vTrades, ruleta: vRoulette, normas: vRules, historial: vHistory, tipos: vTypes, ajustes: vSettings})[tab](T);
  restoreMsgs();
}

/* ---------- puntos ---------- */
function calc() { const r = {}, sc = S.L?.scoring || DEF_SCORING; players().forEach(p => r[p.id] = {pts: 0, w: 0, l: 0, gyms: new Set(), caught: 0, dead: 0});
  for (const e of S.D.events || []) {
    if (e.type === 'pvp') { if (r[e.winner]) { r[e.winner].pts += +sc.pvp || 0; r[e.winner].w++; } if (r[e.loser]) r[e.loser].l++; }
    else if (e.type === 'gym' && r[e.player]) { r[e.player].pts += +(sc.gym?.[e.result]) || 0; if (e.result !== 'wipe') r[e.player].gyms.add(e.gym); } }
  for (const m of S.D.mons || []) { if (r[m.catcher]) r[m.catcher].caught++; if (m.dead && r[m.owner]) r[m.owner].dead++; }
  return r; }
function standings() { const c = calc(); return players().map(p => ({...p, ...c[p.id]})).sort((a, b) => (b.pts - a.pts) || (b.gyms.size - a.gyms.size) || (a.dead - b.dead)); }

/* ---------- inicio ---------- */
function vHome(T) { const L = S.L, st = standings(), last = [...(S.D.log || [])].sort((a, b) => b.at - a.at).slice(0, 8);
  T.innerHTML = `<div class="cols"><div>
    ${L.modules?.board ? `<div class="card"><h3>Cómo va</h3><ol style="margin:10px 0 0;padding-left:22px">${st.map(p => `<li style="padding:4px 0"><b>${esc(p.name)}</b>: ${fmt(p.pts)} puntos, ${p.gyms.size} medallas, ${p.dead} muertes</li>`).join('')}</ol></div>` : ''}
    <div class="card"><h3>Últimos movimientos</h3>${last.length ? `<ul class="log">${last.map(logLi).join('')}</ul>` : '<p class="note">Todavía no ha pasado nada. Empieza añadiendo tus Pokémon en Cajas.</p>'}</div>
  </div><div>
    ${isOwner() && players().length < 2 ? `<div class="card"><h3>Invita a tu grupo</h3><p class="note">Pásales el enlace de invitación. Entran con Google y aparecen aquí.</p><button class="btn gold" data-act="invite" style="margin-top:10px">Ver enlace de invitación</button></div>` : ''}
    ${L.modules?.rules && (L.rules || []).length ? `<div class="card"><h3>Normas</h3><ol style="margin:10px 0 0;padding-left:22px">${L.rules.slice(0, 5).map(r => `<li style="padding:3px 0">${esc(r)}</li>`).join('')}</ol>${L.rules.length > 5 ? `<a href="#/l/${esc(L.id)}/normas">Ver todas</a>` : ''}</div>` : ''}
  </div></div>`; }

/* ---------- clasificación ---------- */
function vBoard(T) { const L = S.L, st = standings(), N = (L.gyms || []).length, sc = L.scoring || DEF_SCORING;
  const ev = [...(S.D.events || [])].sort((a, b) => b.at - a.at).slice(0, 30);
  const tile = (v, t) => `<div><b class="${v < 0 ? 'neg' : ''}">${sgn(v) || '0'}</b>${t}</div>`;
  T.innerHTML = `<h2>Clasificación</h2><div class="scoring">${tile(+sc.pvp || 0, 'Ganar un combate a otro')}${tile(0, 'Perder un combate')}${GYM_RES.map(([k, n]) => tile(+sc.gym?.[k] || 0, k === 'wipe' ? 'Wipe en gimnasio' : 'Gimnasio ' + n.toLowerCase().replace('sin', 'sin').replace(/^(\d)/, 'con $1'))).join('')}</div><div class="cols"><div class="card"><h3>Tabla</h3><div style="overflow-x:auto"><table><thead><tr><th>#</th><th>Jugador</th><th class="hide-s">Medallas</th><th class="n" title="Victorias–derrotas">Combates</th><th class="n">Capturas</th><th class="n">Muertes</th><th class="n">Puntos</th></tr></thead><tbody>
    ${st.map((p, i) => `<tr><td>${i + 1}</td><td>${pchip(p.id)}</td><td class="hide-s"><div class="badges" aria-label="${p.gyms.size} de ${N}">${Array.from({length: N}, (_, k) => `<i class="${p.gyms.has(k) ? 'on' : ''}" title="${esc(L.gyms[k])}"></i>`).join('')}</div></td><td class="n">${p.w}–${p.l}</td><td class="n">${p.caught}</td><td class="n">${p.dead}</td><td class="n pts">${fmt(p.pts)}</td></tr>`).join('')}</tbody></table></div>
    <p class="note" style="margin-top:10px">Capturas y muertes se cuentan solas con las cajas. Los combates entre jugadores se apuntan en Combates.</p>
    <h3 style="margin-top:20px">Últimos resultados</h3><ul class="log">${ev.length ? ev.map(e => evLi(e, sc)).join('') : '<li class="note">Sin resultados todavía.</li>'}</ul></div>
    ${isMember() ? `<div class="card"><h3>Apuntar un gimnasio</h3>
      <label class="f" for="gWho">Jugador</label><select id="gWho" ${isOwner() ? '' : 'disabled'}>${players().map(p => `<option value="${esc(p.id)}" ${p.id === me() ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
      <label class="f" for="gGym">Gimnasio</label><select id="gGym">${(L.gyms || []).map((g, i) => `<option value="${i}">${esc(g)}</option>`).join('')}</select>
      <label class="f" for="gRes">Resultado</label><select id="gRes">${GYM_RES.map(([k, n]) => `<option value="${k}">${n} (${sgn(+sc.gym?.[k] || 0)})</option>`).join('')}</select>
      <div class="msg" id="gMsg"></div><button class="btn pri" id="gGo" style="margin-top:8px">Apuntar</button></div>` : ''}</div>`;
  $('gGo')?.addEventListener('click', async () => { const player = $('gWho').value, gym = +$('gGym').value, result = $('gRes').value;
    if ((S.D.events || []).some(e => e.type === 'gym' && e.player === player && e.gym === gym)) { say('gMsg', 'Ese gimnasio ya está apuntado para ese jugador (bórralo abajo si te equivocaste).'); return; }
    $('gGo').disabled = true; const at = Date.now();
    try { await lcol('events').doc(rid()).set({type: 'gym', player, gym, result, by: me(), at}); addLog('gym', [player], {gym: L.gyms[gym], result}); say('gMsg', 'Apuntado.'); } catch (e) { say('gMsg', 'No se ha podido guardar.'); }
    $('gGo').disabled = false; });
  T.querySelectorAll('[data-delev]').forEach(b => b.onclick = async () => { if (b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = '¿Seguro?'; return; } try { await lcol('events').doc(b.dataset.delev).delete(); } catch (e) { b.textContent = 'Error'; } }); }
function evLi(e, sc) { const L = S.L; let txt, pts;
  if (e.type === 'pvp') { txt = `<b>${esc(pname(e.winner))}</b> gana a ${esc(pname(e.loser))}${e.gymDraw != null ? ', sorteo de ' + esc(L.gyms?.[e.gymDraw] || '') : ''}`; pts = +sc.pvp || 0; }
  else { txt = `<b>${esc(pname(e.player))}</b> en ${esc(L.gyms?.[e.gym] || 'Gimnasio')}: ${(GYM_RES.find(r => r[0] === e.result)?.[1] || '').toLowerCase()}`; pts = +sc.gym?.[e.result] || 0; }
  const can = isOwner() || e.by === me();
  return `<li><span class="${pts < 0 ? 'minus' : 'plus'}">${sgn(pts)}</span><span class="txt">${txt}</span><time>${when(e.at)}</time>${can ? `<button class="link" data-delev="${esc(e._id)}">Borrar</button>` : ''}</li>`; }

/* ---------- combates ---------- */
const drawRes = (g, k) => (S.D.events || []).find(e => e.type === 'pvp' && e.gymDraw === g && e.match === k);
function drawMatches(g) { const d = (S.D.draws || []).find(x => x._id === 'g' + g); if (!d) return null; const M = (d.matches || []).map(m => [m.a, m.b]);
  if (d.round2 && M.length === 2) { const r = [0, 1].map(k => drawRes(g, k)); if (r[0] && r[1]) M.push([r[0].winner, r[1].winner], [r[0].loser, r[1].loser]); } return {d, M}; }
function vCombats(T) { const L = S.L, n = players().length;
  T.innerHTML = `<p class="note" style="max-width:70ch;margin:0 0 16px">Tras cada gimnasio se sortean enfrentamientos al azar entre los jugadores. Con 4 jugadores hay segunda ronda: los ganadores entre sí y los perdedores entre sí. Pulsa en el ganador de cada combate y suma sus puntos solo.</p>
  ${n < 2 ? '<div class="card empty"><h3>Hacen falta al menos 2 jugadores</h3><p class="note">Invita a tu grupo para sortear combates.</p></div>' : `<div class="draws">${(L.gyms || []).map((g, i) => { const D = drawMatches(i);
    if (!D) return `<div class="card"><h3>${esc(g)}</h3><p class="note">Sin sortear.</p>${isMember() ? `<button class="btn sm" data-draw="${i}">Sortear</button>` : ''}</div>`;
    return `<div class="card"><h3>${esc(g)}</h3>${D.M.map((m, k) => { const ev = drawRes(i, k); return `${k === 2 ? '<p class="note" style="margin:12px 0 0"><b>Segunda ronda</b></p>' : ''}<div class="match"><div class="note">${['Combate 1', 'Combate 2', 'Final de ganadores', 'Combate de perdedores'][k] || 'Combate ' + (k + 1)}</div>
      <div class="vs">${m.map((p, x) => `<button data-win="${i}|${k}|${x}" class="${ev && ev.winner === p ? 'win' : ''}" ${ev || !isMember() ? 'disabled' : ''}>${esc(pname(p))}</button>`).join('<i>vs</i>')}</div></div>`; }).join('')}
      ${D.d.rest ? `<p class="note" style="margin-top:8px">Descansa: ${esc(pname(D.d.rest))}</p>` : ''}${isOwner() ? `<button class="link" data-draw="${i}" style="margin-top:8px">Repetir sorteo</button>` : ''}</div>`; }).join('')}</div>
    ${isMember() ? `<div class="card" style="margin-top:24px;max-width:560px"><h3>Combate libre</h3><p class="note">Para un combate fuera del sorteo.</p><div class="grid2"><div><label class="f" for="fW">Gana</label><select id="fW">${players().map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></div><div><label class="f" for="fL">Pierde</label><select id="fL">${players().map((p, i) => `<option value="${esc(p.id)}" ${i === 1 ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div></div><div class="msg" id="fMsg"></div><button class="btn pri" id="fGo">Apuntar combate</button></div>` : ''}`}`;
  T.onclick = async e => { const b = e.target.closest('button'); if (!b || !isMember()) return;
    if (b.dataset.draw != null) { const g = +b.dataset.draw; if (drawMatches(g) && b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = '¿Seguro? Pulsa otra vez'; return; }
      const ids = players().map(p => p.id); for (let i = ids.length - 1; i > 0; i--) { const u = new Uint32Array(1); crypto.getRandomValues(u); const j = u[0] % (i + 1); [ids[i], ids[j]] = [ids[j], ids[i]]; }
      const matches = []; for (let i = 0; i + 1 < ids.length; i += 2) matches.push({a: ids[i], b: ids[i + 1]});
      const d = {matches, rest: ids.length % 2 ? ids[ids.length - 1] : null, round2: ids.length === 4, by: me(), at: Date.now()};
      try { await lcol('draws').doc('g' + g).set(d); addLog('draw', ids, {gym: S.L.gyms[g], matches: matches.map(m => pname(m.a) + ' vs ' + pname(m.b)).join(' · ')}); } catch (x) { toast('No se ha podido sortear.'); } }
    else if (b.dataset.win) { const [g, k, x] = b.dataset.win.split('|').map(Number), m = drawMatches(g)?.M[k]; if (!m) return;
      if (b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = `¿Gana ${pname(m[x])}?`; return; }
      await pvp(m[x], m[1 - x], {gymDraw: g, match: k}); }
    else if (b.id === 'fGo') { const w = $('fW').value, l = $('fL').value; if (w === l) { say('fMsg', 'Elige dos jugadores distintos.'); return; } await pvp(w, l, {}); say('fMsg', 'Apuntado.'); } }; }
async function pvp(winner, loser, extra) { try { await lcol('events').doc(rid()).set({type: 'pvp', winner, loser, ...extra, by: me(), at: Date.now()}); addLog('pvp', [winner, loser], {winner: pname(winner), loser: pname(loser)}); } catch (e) { toast('No se ha podido guardar el combate.'); } }

/* ---------- cajas ---------- */
const ownMons = id => (S.D.mons || []).filter(m => m.owner === id).sort((a, b) => (a.dead - b.dead) || ((a.slot || 0) - (b.slot || 0)));
const isGen5 = () => /negro|blanco|black|white|\bbw2?\b|b2w2|blaze|volt|boundless/i.test(S.L?.game || '');
function showdownText(m) { const priv = m.owner === me() ? S.D.priv?.[m._id]?.text : ''; if (priv) return priv;
  const sp = DEX?.s[m.sp - 1]?.[1] || spName(m.sp); return [(m.nick ? `${m.nick} (${sp})` : sp), `Level: ${m.lv | 0}`, m.shiny ? 'Shiny: Yes' : ''].filter(Boolean).join('\n'); }
function vBoxes(T) { const ids = players().map(p => p.id); if (!S.boxOwner || !ids.includes(S.boxOwner)) S.boxOwner = ids.includes(me()) ? me() : ids[0];
  const o = S.boxOwner, L = ownMons(o), alive = L.filter(m => !m.dead), dead = L.filter(m => m.dead), mine = o === me() || isOwner();
  const pages = Math.max(1, Math.ceil(alive.length / 30)); S.boxPage = Math.min(S.boxPage || 0, pages - 1); const pg = S.boxPage;
  const cells = Array.from({length: 30}, (_, k) => { const m = alive[pg * 30 + k]; return m ? slotHTML(m, pg * 30 + k + 1) : `<div class="slot empty"><span class="no">${pg * 30 + k + 1}</span></div>`; }).join('');
  T.innerHTML = `<h2>Cajas PC</h2><p class="note" style="margin:8px 0 16px;max-width:70ch">Cada Pokémon ocupa un hueco numerado de su caja. EQ marca a los del equipo. Los demás ven la especie, el mote y el nivel; los ataques y objetos solo los ves tú.</p>
    <div class="owners" role="group" aria-label="Caja de">${players().map(p => `<button data-owner="${esc(p.id)}" aria-pressed="${p.id === o}">${esc(p.name)} (${ownMons(p.id).filter(m => !m.dead).length})</button>`).join('')}</div>
    <div class="cols"><div>
      <div class="pcbox"><div class="boxhead"><button id="boxPrev" aria-label="Caja anterior" ${pg ? '' : 'disabled'}>◀</button><b>Caja ${pg + 1}</b><button id="boxNext" aria-label="Caja siguiente" ${pg < pages - 1 ? '' : 'disabled'}>▶</button></div><div class="box">${cells}</div></div>
      <p class="note" style="margin-top:10px">${alive.length} vivos, ${dead.length} en el cementerio${alive.filter(m => m.team).length ? ', ' + alive.filter(m => m.team).length + ' en el equipo' : ''}</p>
      ${dead.length ? `<div class="pcbox grave" style="margin-top:20px"><div class="boxhead"><b>Cementerio</b><span class="note" style="color:#123;padding:0 8px">${dead.length}</span></div><div class="box">${dead.map(m => slotHTML(m)).join('')}</div></div>` : ''}</div>
    <div>
    ${mine ? `${isGen5() && o === me() ? `<div class="card"><h3>Tu partida</h3><p class="note" style="margin:0 0 12px">Vincula el <code>.sav</code> de tu emulador (melonDS, DeSmuME…) y tu equipo y las cajas del PC aparecen aquí. En Chrome o Edge de ordenador se actualiza sola cada vez que guardas. Solo se lee el archivo: nunca se modifica.</p>
        <div id="savLink"></div><input type="file" id="savFile" accept=".sav,.dsv" class="hidden"><div class="msg" id="savMsg" role="status"></div></div>` : ''}
      <div class="card"><h3>Añadir un Pokémon</h3>
      <label class="f" for="mSp">Especie</label><input id="mSp" list="dexList" autocomplete="off" placeholder="Escribe: Pikachu, Charmander…"><datalist id="dexList"></datalist>
      <div class="grid2"><div><label class="f" for="mNick">Mote</label><input id="mNick" maxlength="20"></div><div><label class="f" for="mLv">Nivel</label><input id="mLv" type="number" min="1" max="100" value="5"></div></div>
      <label class="f" for="mWhere">Dónde lo capturaste</label><input id="mWhere" maxlength="40" placeholder="Ruta 1">
      <label class="check"><input type="checkbox" id="mShiny"> Variocolor</label><label class="check"><input type="checkbox" id="mTeam"> En el equipo</label>
      <div class="msg" id="mMsg"></div><button class="btn pri" id="mAdd">Añadir a la caja</button></div>
      <div class="card"><h3>Pegar desde Showdown</h3><p class="note">Pega uno o varios Pokémon exportados de Showdown o de PKHeX (copiar como texto de Showdown).</p><textarea id="mSd" spellcheck="false" placeholder="Garchomp @ Choice Scarf&#10;Ability: Rough Skin&#10;Level: 50&#10;- Earthquake"></textarea><div class="msg" id="mSdMsg"></div><button class="btn pri" id="mSdGo" style="width:100%">Añadir a la caja</button></div>` : ''}
      <div class="card"><h3>Exportar a Showdown</h3><p class="note" style="margin:0 0 10px">Copia los Pokémon en formato Showdown. En <a href="https://play.pokemonshowdown.com/teambuilder" target="_blank" rel="noopener">el Teambuilder</a>: New Team → Import from text.</p>
        <select id="exWhat" aria-label="Qué exportar"><option value="team">El equipo (o los 6 primeros)</option><option value="box">Toda la caja</option></select>
        <textarea id="exText" readonly spellcheck="false" style="min-height:140px;margin-top:8px"></textarea><div class="row" style="margin-top:8px"><button class="btn ice" id="exCopy">Copiar</button></div><div class="msg" id="exMsg"></div></div>
    </div></div>`;
  T.querySelector('.owners').onclick = e => { const b = e.target.closest('[data-owner]'); if (b) { S.boxOwner = b.dataset.owner; S.boxPage = 0; vBoxes(T); } };
  $('boxPrev').onclick = () => { S.boxPage = pg - 1; vBoxes(T); }; $('boxNext').onclick = () => { S.boxPage = pg + 1; vBoxes(T); };
  T.querySelectorAll('[data-mon]').forEach(b => b.onclick = () => monDialog(b.dataset.mon));
  const ex = () => { const team = alive.filter(m => m.team), list = $('exWhat').value === 'team' ? (team.length ? team : alive).slice(0, 6) : alive; $('exText').value = list.map(showdownText).join('\n\n'); };
  loadDex().then(ex); $('exWhat').onchange = ex;
  $('exCopy').onclick = async () => { try { await navigator.clipboard.writeText($('exText').value); say('exMsg', 'Copiado.'); } catch (e) { $('exText').select(); say('exMsg', 'Cópialo a mano (Ctrl+C).'); } };
  if (!mine) return;
  $('savFile')?.addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importSav(f, o); });
  renderLinkState(); linkResume();
  loadDex().then(() => { const dl = $('dexList'); if (dl && !dl.children.length) dl.innerHTML = DEX.s.map(s => `<option value="${esc(s[0])}">`).join(''); });
  $('mAdd').onclick = async () => { await loadDex(); const sp = findSpecies($('mSp').value), msg = sayer('mMsg'); if (!sp) { msg.textContent = 'No encuentro esa especie. Elige un nombre de la lista.'; return; }
    const m = {owner: o, catcher: o, sp: sp.num, form: sp.form || '', nick: $('mNick').value.trim().slice(0, 20), lv: Math.max(1, Math.min(100, +$('mLv').value || 1)), where: $('mWhere').value.trim().slice(0, 40), shiny: $('mShiny').checked, team: $('mTeam').checked, dead: false, slot: Date.now(), by: me(), at: Date.now()};
    try { await lcol('mons').doc(rid()).set(m); addLog('catch', [o], {sp: spName(sp.num), nick: m.nick, where: m.where}); msg.textContent = `${m.nick || spName(sp.num)} añadido.`; } catch (e) { msg.textContent = 'No se ha podido guardar.'; } };
  $('mSdGo').onclick = async () => { await loadDex(); const sets = parseShowdown($('mSd').value), msg = sayer('mSdMsg'); if (!sets.length) { msg.textContent = 'No encuentro ningún Pokémon en el texto.'; return; }
    let ok = 0, bad = [];
    for (const s of sets.slice(0, 30)) { const sp = findSpecies(s.species); if (!sp) { bad.push(s.species); continue; } const id = rid(), now = Date.now();
      try { await lcol('mons').doc(id).set({owner: o, catcher: o, sp: sp.num, form: sp.form || '', nick: s.nick.slice(0, 20), lv: s.level, where: '', shiny: s.shiny, team: true, dead: false, slot: now + ok, by: me(), at: now});
        if (o === me()) await db.doc(`lockes/${S.lid}/monsPriv/${id}`).set({owner: me(), text: s.text.slice(0, 1500)}); ok++; addLog('catch', [o], {sp: spName(sp.num), nick: s.nick, where: 'Showdown'}); } catch (e) { bad.push(s.species); } }
    msg.textContent = `${ok} añadidos.` + (bad.length ? ` No reconozco: ${bad.join(', ')}.` : ''); }; }
let SAVMD = null;
/* partida vinculada: en Chrome/Edge de ordenador se elige el .sav una vez y la caja se actualiza sola cada vez que guardas */
const LINK = {h: null, last: 0, timer: null, busy: false, lid: null, name: ''};
const hdb = () => new Promise((ok, ko) => { const r = indexedDB.open('lockelab-sav', 1); r.onupgradeneeded = () => r.result.createObjectStore('h'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const hput = async (k, v) => { const d = await hdb(); return new Promise(ok => { const t = d.transaction('h', 'readwrite'); v ? t.objectStore('h').put(v, k) : t.objectStore('h').delete(k); t.oncomplete = ok; }); };
const hget = async k => { const d = await hdb(); return new Promise(ok => { const q = d.transaction('h').objectStore('h').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); }); };
const linkKey = () => `${S.lid}:${me()}`;
function linkStop() { clearInterval(LINK.timer); LINK.timer = null; LINK.h = null; LINK.lid = null; }
async function linkTick() { if (!LINK.h || LINK.busy || LINK.lid !== S.lid) return; LINK.busy = true;
  try { const f = await LINK.h.getFile(); if (f.lastModified !== LINK.last) { const first = !LINK.last; LINK.last = f.lastModified; await importSav(new Uint8Array(await f.arrayBuffer()), me(), !first); } }
  catch (e) { linkStop(); say('savMsg', 'Se ha perdido el acceso a la partida. Pulsa «Vincular partida» otra vez.', 1); renderLinkState(); }
  LINK.busy = false; }
async function linkStart(h) { LINK.h = h; LINK.name = h.name; LINK.lid = S.lid; LINK.last = 0; clearInterval(LINK.timer); renderLinkState(); await linkTick(); if (LINK.h) LINK.timer = setInterval(linkTick, 4000); renderLinkState(); }
async function linkConnect() { if (!window.showOpenFilePicker) { say('savMsg', 'Este navegador no deja vincular el archivo. Hace falta Chrome o Edge en un ordenador. Mientras, usa «Subir el .sav».', 1); return; }
  const saved = await hget(linkKey()).catch(() => null);
  if (saved && !LINK.h) { try { if (await saved.requestPermission({mode: 'read'}) === 'granted') return linkStart(saved); } catch (e) {} }
  try { const [h] = await showOpenFilePicker({types: [{description: 'Partida de Pokémon', accept: {'application/octet-stream': ['.sav', '.dsv']}}]}); await hput(linkKey(), h).catch(() => {}); linkStart(h); }
  catch (e) { if (e.name !== 'AbortError') say('savMsg', 'No se ha podido abrir el archivo.', 1); } }
async function linkForget() { linkStop(); await hput(linkKey(), null).catch(() => {}); say('savMsg', 'Partida desvinculada. Tu caja se queda como estaba.'); renderLinkState(); }
async function linkResume() { if (!window.showOpenFilePicker || LINK.h || !S.lid || !me()) return; const h = await hget(linkKey()).catch(() => null); if (!h) return;
  try { if (await h.queryPermission({mode: 'read'}) === 'granted') linkStart(h); else { LINK.name = h.name; LINK.pending = true; renderLinkState(); } } catch (e) {} }
function renderLinkState() { const el = $('savLink'); if (!el) return; const on = LINK.h && LINK.lid === S.lid;
  el.innerHTML = on ? `<p class="linked"><span class="pulse" aria-hidden="true"></span>Vinculada a <b>${esc(LINK.name)}</b>. Se actualiza sola cuando guardas en el juego, mientras esta pestaña esté abierta.</p><button class="btn sm" data-act="savforget">Desvincular</button>`
    : `${LINK.pending && LINK.name ? `<p class="note">Tienes vinculada <b>${esc(LINK.name)}</b>. Pulsa para reanudar la actualización automática.</p>` : ''}<div class="row"><button class="btn pri" data-act="savlink">${LINK.pending ? 'Reanudar' : 'Vincular partida'}</button><label class="link" for="savFile" style="cursor:pointer">o subir el .sav una vez</label></div>`; }

async function importSav(file, owner, quiet) { const msg = sayer('savMsg'); if (!quiet) msg.textContent = 'Leyendo la partida…';
  try { if (!window.Sav5) await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'sav5.js?v=1'; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
    if (!SAVMD) SAVMD = await (await fetch('sav5.json?v=1')).json(); await loadDex();
    const r = Sav5.parse(file instanceof Uint8Array ? file : new Uint8Array(await file.arrayBuffer()), SAVMD);
    const list = [...r.party.map((m, i) => ({...m, team: true, ord: i})), ...r.boxes.map(m => ({...m, team: false, ord: 6 + (m.box - 1) * 30 + m.pos - 1}))].filter(m => !m.egg);
    const have = Object.fromEntries(ownMons(owner).filter(m => m.pid).map(m => [m.pid, m]));
    let added = 0, upd = 0, skip = 0; const base = Date.now();
    for (const s of list) { if (!s.num) { skip++; continue; } const old = have[s.pid];
      const doc = {owner, catcher: old?.catcher || owner, sp: s.num, form: '', nick: (s.nick || '').slice(0, 20), lv: s.level, where: old?.where || '', shiny: s.shiny, team: s.team, dead: old?.dead || false, deathWhere: old?.deathWhere || '', pid: s.pid, slot: s.ord, by: me(), at: old?.at || base, fromSav: true};
      const id = old?._id || rid();
      if (old && old.lv === doc.lv && old.nick === doc.nick && old.team === doc.team && old.sp === doc.sp && old.slot === doc.slot) continue;
      await lcol('mons').doc(id).set(doc); if (owner === me()) await db.doc(`lockes/${S.lid}/monsPriv/${id}`).set({owner: me(), text: s.sdText.slice(0, 1500)});
      if (old) upd++; else { added++; addLog('catch', [owner], {sp: spName(s.num), nick: doc.nick, where: 'partida .sav'}); } }
    if (quiet && !added && !upd) return; msg.textContent = (quiet ? `Actualizada a las ${new Date().toLocaleTimeString('es-ES', {hour: '2-digit', minute: '2-digit'})}: ` : '') + `Partida cargada: ${added} nuevos, ${upd} actualizados.` + (skip ? ` ${skip} no se reconocen (Pokémon que no existen en el juego original): añádelos a mano.` : '');
  } catch (e) { console.warn(e); msg.className = 'msg err'; msg.textContent = e.message || 'No se ha podido leer la partida.'; } }
function slotHTML(m, n) { return `<button class="slot${m.dead ? ' dead' : ''}${m.team && !m.dead ? ' team' : ''}" data-mon="${esc(m._id)}" aria-label="${esc((m.nick || spName(m.sp)) + ', ' + spName(m.sp) + ', nivel ' + (m.lv | 0))}">${n ? `<span class="no">${n}</span>` : ''}${m.team && !m.dead ? '<span class="flag eq" title="En el equipo">EQ</span>' : ''}${m.shiny ? '<span class="flag sh" title="Variocolor">★</span>' : ''}${spr(m.sp, 64)}<b>${esc(m.nick || spName(m.sp))}</b><small>${m.dead ? '✝ ' + esc(m.deathWhere || 'Caído') : 'Nv. ' + (m.lv | 0)}</small></button>`; }
function parseShowdown(text) { const out = [];
  for (const block of String(text || '').replace(/\r/g, '').split(/\n\s*\n/)) { const L = block.split('\n').map(x => x.trim()).filter(Boolean); if (!L.length) continue;
    let head = L[0].split(' @ ')[0].replace(/\((M|F)\)\s*$/, '').trim(), nick = '', species = head; const m = head.match(/^(.*)\(([^()]+)\)\s*$/); if (m) { nick = m[1].trim(); species = m[2].trim(); }
    const lv = +((L.find(x => /^Level:/i.test(x)) || '').replace(/\D/g, '')) || 100, shiny = L.some(x => /^Shiny:\s*Yes/i.test(x));
    if (species) out.push({nick, species, level: Math.min(100, lv), shiny, text: L.join('\n')}); } return out; }
function monDialog(id) { const m = (S.D.mons || []).find(x => x._id === id); if (!m) return; const d = $('dlg'), mine = m.owner === me() || isOwner(), priv = S.D.priv?.[id];
  loadDex().then(() => {
    d.innerHTML = `<div class="row" style="align-items:center">${spr(m.sp, 96)}<div><h3>${esc(m.nick || spName(m.sp))}</h3><div class="note">${esc(spName(m.sp))}${m.form ? ' (' + esc(m.form) + ')' : ''} · Nv. ${m.lv | 0}${m.shiny ? ', variocolor' : ''}</div><div class="types" style="margin-top:6px">${spTypes(m.sp).map(t => `<span class="ty" style="background:${TC[t]}">${TES[t]}</span>`).join('')}</div></div></div>
    <p class="note">De ${esc(pname(m.owner))}${m.catcher !== m.owner ? ' (lo capturó ' + esc(pname(m.catcher)) + ')' : ''}${m.where ? ' · ' + esc(m.where) : ''}${m.dead ? ' · ✝ ' + esc(m.deathWhere || 'caído') : ''}</p>
    ${priv?.text && m.owner === me() ? `<details><summary>Datos de Showdown (solo los ves tú)</summary><pre style="white-space:pre-wrap;font-size:13px">${esc(priv.text)}</pre></details>` : ''}
    ${mine ? `<div class="grid2"><div><label class="f" for="eNick">Mote</label><input id="eNick" maxlength="20" value="${esc(m.nick || '')}"></div><div><label class="f" for="eLv">Nivel</label><input id="eLv" type="number" min="1" max="100" value="${m.lv | 0}"></div></div>
      <label class="check"><input type="checkbox" id="eTeam" ${m.team ? 'checked' : ''}> En el equipo</label>
      <label class="check"><input type="checkbox" id="eDead" ${m.dead ? 'checked' : ''}> Ha muerto (va al cementerio)</label>
      <div id="eDeadBox" class="${m.dead ? '' : 'hidden'}"><label class="f" for="eDW">Dónde o contra quién cayó</label><input id="eDW" maxlength="40" value="${esc(m.deathWhere || '')}"></div>` : ''}
    <div class="msg" id="eMsg"></div><div class="row" style="justify-content:space-between;margin-top:14px">${mine ? '<button class="btn sm danger" id="eDel">Quitar de la caja</button>' : '<span></span>'}<div class="row"><button class="btn sm" data-close>Cerrar</button>${mine ? '<button class="btn sm pri" id="eSave">Guardar</button>' : ''}</div></div>`;
    d.showModal(); if (!mine) return;
    $('eDead').onchange = () => $('eDeadBox').classList.toggle('hidden', !$('eDead').checked);
    $('eSave').onclick = async () => { const n = {...strip(m), nick: $('eNick').value.trim().slice(0, 20), lv: Math.max(1, Math.min(100, +$('eLv').value || 1)), team: $('eTeam').checked, dead: $('eDead').checked, deathWhere: $('eDead').checked ? $('eDW').value.trim().slice(0, 40) : ''};
      try { await lcol('mons').doc(id).set(n); if (n.dead && !m.dead) addLog('death', [m.owner], {sp: spName(m.sp), nick: n.nick, where: n.deathWhere}); d.close(); } catch (e) { say('eMsg', 'No se ha podido guardar.'); } };
    $('eDel').onclick = async () => { const b = $('eDel'); if (b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = '¿Seguro? No cuenta como muerte'; return; }
      try { await lcol('mons').doc(id).delete(); d.close(); } catch (e) { say('eMsg', 'No se ha podido quitar.'); } }; }); }
const strip = o => { const r = {...o}; delete r._id; return r; };

/* ---------- intercambios ---------- */
const monLabel = m => `${m.nick || spName(m.sp)} (${spName(m.sp)})`;
const alive = id => ownMons(id).filter(m => !m.dead);
function vTrades(T) { const others = players().filter(p => p.id !== me());
  const tr = [...(S.D.trades || [])].sort((a, b) => b.at - a.at), pend = tr.filter(t => t.status === 'pending'), done = tr.filter(t => t.status === 'done').slice(0, 40);
  const sel = (id, list) => `<select id="${id}">${list.map(m => `<option value="${esc(m._id)}">${esc(monLabel(m))}</option>`).join('') || '<option value="">(caja vacía)</option>'}</select>`;
  const pSel = (id, list, s) => `<select id="${id}">${list.map(p => `<option value="${esc(p.id)}" ${p.id === s ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>`;
  loadDex().then(() => {
  T.innerHTML = `<h2>Intercambios</h2><p class="note" style="margin:8px 0 20px;max-width:70ch">Pasa un Pokémon a otro entrenador o proponle un intercambio. El Pokémon cambia de caja al momento.</p>
    ${isMember() && others.length ? `<div class="draws">
      <div class="card"><h3>Pasar un Pokémon</h3><label class="f" for="gMon">Tu Pokémon</label>${sel('gMon', alive(me()))}<label class="f" for="gTo">Para</label>${pSel('gTo', others)}<button class="btn pri" id="gfGo" style="margin-top:14px;width:100%">Pasar</button><div class="msg" id="gfMsg"></div></div>
      <div class="card"><h3>Proponer intercambio</h3><label class="f" for="tMine">Das</label>${sel('tMine', alive(me()))}<label class="f" for="tTo">Con</label>${pSel('tTo', others)}<label class="f" for="tTheirs">Recibes</label><select id="tTheirs"></select><button class="btn ice" id="tGo" style="margin-top:14px;width:100%">Proponer</button><div class="msg" id="tMsg"></div></div>
      <div class="card"><h3>Propuestas</h3><ul class="log">${pend.length ? pend.map(t => `<li><span class="txt"><b>${esc(pname(t.from))}</b> da ${esc(t.aL)} a <b>${esc(pname(t.to))}</b> por ${esc(t.bL)}</span>
        ${t.to === me() || isOwner() ? `<button class="btn sm pri" data-tr="acc" data-id="${esc(t._id)}">Aceptar</button><button class="btn sm" data-tr="rej" data-id="${esc(t._id)}">Rechazar</button>` : ''}${t.from === me() ? `<button class="link" data-tr="can" data-id="${esc(t._id)}">Cancelar</button>` : ''}</li>`).join('') : '<li class="note">No hay propuestas.</li>'}</ul></div></div>` : ''}
    ${S.L.modules?.swapwheel && players().length > 1 ? `<h2 style="margin-top:40px">Ruleta de cambio</h2><p class="note" style="margin:8px 0 20px;max-width:70ch">En la ruleta salen los Pokémon de la caja del que da. El que salga pasa a la caja del que recibe.</p>
      <div class="cols"><div style="display:flex;flex-direction:column;align-items:center"><div class="wheel"><canvas id="wheel2" aria-label="Ruleta de cambio"></canvas><div class="pointer"></div><div class="hub"><button id="spin2" ${isMember() ? '' : 'disabled'}>GIRAR</button></div></div><div id="res2" aria-live="polite" style="text-align:center"></div></div>
      <div class="card"><div class="grid2"><div><label class="f" for="cGiver">Da</label>${pSel('cGiver', players(), S.cGiver || players()[0].id)}</div><div><label class="f" for="cTarget">Recibe</label>${pSel('cTarget', players(), S.cTarget || players()[1].id)}</div></div>
        <label class="check" style="margin-top:8px"><input type="checkbox" id="cOnly" ${S.cOnly ? 'checked' : ''}> Solo los del equipo</label><div class="msg" id="cInfo"></div></div></div>` : ''}
    <div class="card" style="margin-top:28px"><h3>Historial de intercambios</h3><ul class="log">${done.length ? done.map(t => `<li><span class="txt">${t.type === 'gift' ? `<b>${esc(pname(t.from))}</b> pasa ${esc(t.aL)} a <b>${esc(pname(t.to))}</b>` : t.type === 'wheel' ? `Ruleta de cambio: ${esc(t.aL)} pasa de <b>${esc(pname(t.from))}</b> a <b>${esc(pname(t.to))}</b>` : `<b>${esc(pname(t.from))}</b> y <b>${esc(pname(t.to))}</b> cambian ${esc(t.aL)} ⇄ ${esc(t.bL)}`}</span><time>${when(t.doneAt || t.at)}</time></li>`).join('') : '<li class="note">Aún no hay intercambios.</li>'}</ul></div>`;
  const fill = () => { const s = $('tTheirs'); if (s) s.innerHTML = alive($('tTo').value).map(m => `<option value="${esc(m._id)}">${esc(monLabel(m))}</option>`).join('') || '<option value="">(caja vacía)</option>'; };
  if ($('tTo')) { fill(); $('tTo').onchange = fill; }
  $('tGo')?.addEventListener('click', async () => { const a = S.D.mons.find(m => m._id === $('tMine').value), b = S.D.mons.find(m => m._id === $('tTheirs').value), msg = sayer('tMsg');
    if (!a || !b) { msg.textContent = 'Los dos tenéis que tener algún Pokémon vivo.'; return; }
    if (pend.some(t => t.a === a._id && t.b === b._id)) { msg.textContent = 'Esa propuesta ya está enviada.'; return; }
    $('tGo').disabled = true; try { await lcol('trades').doc(rid()).set({type: 'trade', from: me(), to: b.owner, a: a._id, b: b._id, aL: monLabel(a), bL: monLabel(b), status: 'pending', at: Date.now()}); msg.textContent = 'Propuesta enviada.'; } catch (e) { msg.textContent = 'No se ha podido enviar.'; } });
  $('gfGo')?.addEventListener('click', async () => { const m = S.D.mons.find(x => x._id === $('gMon').value), to = $('gTo').value, b = $('gfGo'); if (!m) return;
    if (b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = `¿Pasar ${m.nick || spName(m.sp)} a ${pname(to)}?`; return; }
    b.disabled = true; try { await moveMon(m, to); await lcol('trades').doc(rid()).set({type: 'gift', from: me(), to, a: m._id, aL: monLabel(m), status: 'done', at: Date.now(), doneAt: Date.now()}); addLog('trade', [me(), to], {txt: `${pname(me())} pasa ${monLabel(m)} a ${pname(to)}`}); say('gfMsg', 'Hecho.'); } catch (e) { say('gfMsg', 'No se ha podido pasar.', 1); } });
  T.querySelectorAll('[data-tr]').forEach(b => b.onclick = async () => { const t = S.D.trades.find(x => x._id === b.dataset.id); if (!t) return; b.disabled = true;
    try { if (b.dataset.tr === 'acc') { const a = S.D.mons.find(m => m._id === t.a), c = S.D.mons.find(m => m._id === t.b);
        if (!a || !c || a.owner !== t.from || c.owner !== t.to || a.dead || c.dead) { await lcol('trades').doc(t._id).set({...strip(t), status: 'void'}); toast('Uno de los dos Pokémon ya no está disponible: se anula la propuesta.'); return; }
        await lcol('trades').doc(t._id).set({...strip(t), status: 'done', doneAt: Date.now()}); await moveMon(a, t.to); await moveMon(c, t.from);
        addLog('trade', [t.from, t.to], {txt: `${pname(t.from)} y ${pname(t.to)} cambian ${t.aL} ⇄ ${t.bL}`}); }
      else await lcol('trades').doc(t._id).set({...strip(t), status: b.dataset.tr === 'rej' ? 'rejected' : 'cancelled'}); } catch (e) { toast('No se ha podido hacer.'); } });
  if ($('wheel2')) swapWheel(); }); }
async function moveMon(m, to) { const cur = S.D.mons.find(x => x._id === m._id) || m; await lcol('mons').doc(m._id).set({...strip(cur), owner: to, team: false, pid: cur.pid || null, slot: Date.now()}); }
function swapWheel() { const cv = $('wheel2');
  const pool = () => alive($('cGiver').value).filter(m => !$('cOnly').checked || m.team);
  const info = () => { const g = $('cGiver').value, t = $('cTarget').value, L = pool(); S.cGiver = g; S.cTarget = t; S.cOnly = $('cOnly').checked;
    say('cInfo', g === t ? 'Elige dos entrenadores distintos.' : L.length < 1 ? `${pname(g)} no tiene Pokémon ${$('cOnly').checked ? 'en el equipo' : 'vivos'}.` : `${L.length} Pokémon en la ruleta.`, g === t || !L.length);
    if (!S.spinning2) paintWheel(cv, L.length ? L.map(m => m.nick || spName(m.sp)) : ['—'], S.rot2 || 0, L.map(m => m.sp)); };
  ['cGiver', 'cTarget', 'cOnly'].forEach(id => $(id).onchange = info); requestAnimationFrame(info);
  $('spin2').onclick = () => { const L = pool(), g = $('cGiver').value, t = $('cTarget').value; if (S.spinning2 || g === t || !L.length) return info();
    const n = L.length, a = 2 * Math.PI / n, u = new Uint32Array(1); crypto.getRandomValues(u); const i = u[0] % n, labels = L.map(m => m.nick || spName(m.sp)), nums = L.map(m => m.sp);
    let start = S.rot2 || 0, target = -Math.PI / 2 - (i + .5) * a; while (target > start - 2 * Math.PI * 5) target -= 2 * Math.PI;
    const dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 10 : 4200, t0 = performance.now(); S.spinning2 = true; $('spin2').disabled = true;
    (function f(now) { const k = Math.min(1, (now - t0) / dur); S.rot2 = start + (target - start) * (1 - (1 - k) ** 4); paintWheel(cv, labels, S.rot2, nums); if (k < 1) return requestAnimationFrame(f);
      S.spinning2 = false; const m = L[i];
      moveMon(m, t).then(() => lcol('trades').doc(rid()).set({type: 'wheel', from: g, to: t, a: m._id, aL: monLabel(m), status: 'done', by: me(), at: Date.now(), doneAt: Date.now()}))
        .then(() => { addLog('trade', [g, t], {txt: `Ruleta de cambio: ${monLabel(m)} pasa de ${pname(g)} a ${pname(t)}`}); S.prize2 = {text: `${monLabel(m)} → ${pname(t)}`, at: Date.now()}; const r = $('res2'); if (r) r.innerHTML = `<div class="prize">${esc(S.prize2.text)}</div>`; })
        .catch(() => toast('No se ha podido hacer el cambio.')); })(t0); };
  if (S.prize2 && Date.now() - S.prize2.at < 120000) $('res2').innerHTML = `<div class="prize">${esc(S.prize2.text)}</div>`; }

/* ---------- ruleta ---------- */
const SEG = ['#e8392b', '#ffcb05', '#1f8a55', '#5fd0ff', '#ffffff', '#a07bff', '#f08a24', '#2a3863'];
let rot = 0; const SHEET = new Image(); SHEET.src = 'sprites.png';
function paintWheel(cv, L, r = rot, nums) { const w = cv.clientWidth; if (!w) return; const d = devicePixelRatio || 1; cv.width = cv.height = w * d; const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
  const n = L.length, a = 2 * Math.PI / n, R = w / 2; c.clearRect(0, 0, w, w); c.beginPath(); c.arc(R, R, R - 2, 0, 7); c.fillStyle = '#000'; c.fill();
  const cell = SHEET.complete && SHEET.naturalWidth ? SHEET.naturalWidth / 32 : 0;
  for (let i = 0; i < n; i++) { const s = r + i * a, col = SEG[i % SEG.length]; c.beginPath(); c.moveTo(R, R); c.arc(R, R, R - 7, s, s + a); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = '#000'; c.lineWidth = 2; c.stroke();
    c.save(); c.translate(R, R); c.rotate(s + a / 2); c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = ['#ffcb05', '#ffffff', '#5fd0ff'].includes(col) ? '#111' : '#fff';
    const sz = nums && cell ? Math.min(64, R * a * .8, R * .34) : 0;
    c.font = `700 ${Math.max(10, Math.min(16, R / 14, R * a * .5))}px Rubik,sans-serif`; let t = L[i]; while (c.measureText(t).width > R * (sz ? .42 : .62) && t.length > 3) t = t.slice(0, -2) + '…'; c.fillText(t, R - 16 - (sz ? sz + 4 : 0), 0);
    if (sz >= 12 && nums[i] > 0) { const k = nums[i] - 1; c.imageSmoothingEnabled = false; c.drawImage(SHEET, (k % 32) * cell, Math.floor(k / 32) * cell, cell, cell, R - 14 - sz, -sz / 2, sz, sz); }
    c.restore(); } }
SHEET.onload = () => { const a = $('wheel2'); if (a && !S.spinning2) a.dispatchEvent(new Event('repaint')); };
const GENS = {gen: {test: x => /pok[eé]mon (random|aleatorio)/i.test(x || ''), title: 'Pokémon aleatorio', ico: 137, lock: 'Bloqueado: se desbloquea cuando la ruleta te da 🎲 Pokémon Random.', btn: '🎲 Generar Pokémon'},
  leg: {test: x => /legendario/i.test(x || ''), title: 'Pokémon legendario', ico: 493, lock: 'Bloqueado: se desbloquea cuando la ruleta te da ⭐ LEGENDARIO.', btn: '🌈 Generar legendario'}};
// los Pokémon generados se guardan junto a las tiradas (colección spins) con «kind»
const randoms = () => (S.D.spins || []).filter(x => x.kind);
const tokens = k => (S.D.spins || []).filter(s => !s.kind && s.who === me() && GENS[k].test(s.reward)).length - randoms().filter(r => r.who === me() && r.kind === k).length;
function vRoulette(T) { const L = S.L.rewards || [], last = (S.D.spins || []).filter(x => !x.kind).sort((a, b) => b.at - a.at).slice(0, 20), gens = S.L.modules?.randomgen;
  if (L.length < 2) { T.innerHTML = `<div class="card empty"><h3>La ruleta está vacía</h3><p class="note">${isOwner() ? 'Añade al menos 2 premios o castigos en Ajustes.' : 'Quien creó el Locke tiene que añadir premios en Ajustes.'}</p></div>`; return; }
  const genCard = k => { const G = GENS[k], n = isMember() ? tokens(k) : 0, R = randoms().filter(r => r.kind === k).sort((a, b) => b.at - a.at).slice(0, 8);
    return `<div class="card"><h3 class="ico-h">${spr(G.ico, 40)}${G.title}</h3><p class="note">${n > 0 ? `¡Desbloqueado! Te quedan ${n} ${n === 1 ? 'uso' : 'usos'}.` : G.lock}</p><button class="btn ${k === 'leg' ? 'gold' : 'pri'}" data-gen="${k}" ${n > 0 ? '' : 'disabled'}>${G.btn}</button>
      <div id="gOut-${k}" aria-live="polite" style="margin-top:10px">${S.genOut?.[k] && Date.now() - S.genOut[k].at < 120000 ? genHTML(S.genOut[k].num) : ''}</div>
      ${R.length ? `<ul class="log" style="margin-top:8px">${R.map(r => `<li>${spr(r.num, 32)}<span class="txt"><b>${esc(pname(r.who))}</b>: ${esc(spName(r.num))}</span><time>${when(r.at)}</time></li>`).join('')}</ul>` : ''}</div>`; };
  loadDex().then(() => {
  T.innerHTML = `<h2>Ruleta</h2><div class="cols" style="margin-top:16px"><div style="display:flex;flex-direction:column;align-items:center"><div class="wheel"><canvas id="wheelCv" aria-label="Ruleta"></canvas><div class="pointer"></div><div class="hub"><button id="spin" ${isMember() ? '' : 'disabled'}>GIRAR</button></div></div><div id="spinRes" aria-live="polite" style="text-align:center">${S.prize && Date.now() - S.prize.at < 120000 ? `<div class="prize">${esc(S.prize.text)}</div>` : ''}</div></div>
    <div>${gens ? genCard('gen') + genCard('leg') : ''}<div class="card"><h3>Últimas tiradas</h3><ul class="log">${last.length ? last.map(s => `<li><span class="txt"><b>${esc(pname(s.who))}</b>: ${esc(s.reward)}</span><time>${when(s.at)}</time></li>`).join('') : '<li class="note">Nadie ha girado todavía.</li>'}</ul></div></div></div>`;
  const cv = $('wheelCv'); requestAnimationFrame(() => paintWheel(cv, L));
  T.querySelectorAll('[data-gen]').forEach(b => b.onclick = () => genRandom(b.dataset.gen, b));
  $('spin').onclick = () => { if (S.spinning) return; const n = L.length, a = 2 * Math.PI / n, u = new Uint32Array(1); crypto.getRandomValues(u); const i = u[0] % n;
    let target = -Math.PI / 2 - (i + .5) * a; while (target > rot - 2 * Math.PI * 5) target -= 2 * Math.PI;
    const start = rot, dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 10 : 4200, t0 = performance.now(); S.spinning = true; $('spin').disabled = true; $('spinRes').innerHTML = '<p class="note">Girando…</p>';
    (function f(now) { const t = Math.min(1, (now - t0) / dur); rot = start + (target - start) * (1 - (1 - t) ** 4); paintWheel(cv, L); if (t < 1) return requestAnimationFrame(f);
      S.spinning = false; S.prize = {text: L[i], at: Date.now()}; $('spin').disabled = false; $('spinRes').innerHTML = `<div class="prize">${esc(L[i])}</div>`;
      lcol('spins').doc(rid()).set({who: me(), reward: L[i], at: Date.now()}).then(() => addLog('spin', [me()], {reward: L[i]})).catch(() => {}); })(t0); }; }); }
const genHTML = num => `<div class="row" style="align-items:center">${spr(num, 72)}<div><div class="note">#${num}</div><div class="prize" style="margin:0">${esc(spName(num))}</div></div></div>`;
async function genRandom(k, b) { if (tokens(k) <= 0) return; b.disabled = true; await loadDex();
  const leg = new Set(DEX.leg), pool = k === 'leg' ? DEX.leg : DEX.s.map((_, i) => i + 1).filter(n => !leg.has(n)), u = new Uint32Array(1); crypto.getRandomValues(u); const num = pool[u[0] % pool.length];
  try { await lcol('spins').doc(rid()).set({who: me(), kind: k, num, at: Date.now()}); S.genOut = {...S.genOut, [k]: {num, at: Date.now()}}; addLog('random', [me()], {sp: spName(num), kind: k}); const o = $('gOut-' + k); if (o) o.innerHTML = genHTML(num); }
  catch (e) { b.disabled = false; toast('No se ha podido generar.'); } }

/* ---------- normas e historial ---------- */
function vRules(T) { const L = S.L.rules || []; T.innerHTML = `<div class="card" style="max-width:760px"><h3>Normas de ${esc(S.L.name)}</h3>${L.length ? `<ol style="padding-left:22px;margin:12px 0 0">${L.map(r => `<li style="padding:6px 0">${esc(r)}</li>`).join('')}</ol>` : '<p class="note">Sin normas todavía.</p>'}${isOwner() ? `<p style="margin-top:14px"><a href="#/l/${esc(S.L.id)}/ajustes">Editar normas</a></p>` : ''}</div>`; }
const LOGTAG = {create: ['Creado', '#4B3FF2'], join: ['Entra', '#1E9BD7'], gym: ['Gimnasio', '#2FA36B'], pvp: ['Combate', '#E0475B'], draw: ['Sorteo', '#A23CC9'], spin: ['Ruleta', '#D4A20F'], catch: ['Captura', '#2FA36B'], death: ['Muerte', '#1B1F3B'], trade: ['Intercambio', '#F08A24'], random: ['Aleatorio', '#a07bff'], leave: ['Sale', '#4A5078']};
function logText(x) { const d = x.d || {}, N = id => esc(pname(id));
  switch (x.t) { case 'create': return `Se crea el Locke «${esc(d.name)}»`; case 'join': return `${esc(d.name)} entra en el Locke`; case 'leave': return `${esc(d.name)} sale del Locke`;
    case 'gym': return `${N(x.who[0])} en ${esc(d.gym)}: ${(GYM_RES.find(r => r[0] === d.result)?.[1] || '').toLowerCase()}`; case 'pvp': return `${esc(d.winner)} gana a ${esc(d.loser)}`;
    case 'draw': return `Sorteo de ${esc(d.gym)}: ${esc(d.matches)}`; case 'spin': return `${N(x.who[0])} gira la ruleta: ${esc(d.reward)}`;
    case 'catch': return `${N(x.who[0])} captura ${esc(d.nick ? d.nick + ' (' + d.sp + ')' : d.sp)}${d.where ? ' en ' + esc(d.where) : ''}`; case 'death': return `✝ Muere ${esc(d.nick || d.sp)} de ${N(x.who[0])}${d.where ? ' · ' + esc(d.where) : ''}`;
    case 'trade': return esc(d.txt); case 'random': return `${N(x.who[0])} genera ${d.kind === 'leg' ? 'un legendario' : 'un Pokémon aleatorio'}: ${esc(d.sp)}`; default: return esc(x.t); } }
const logLi = x => { const [n, c] = LOGTAG[x.t] || [x.t, '#4A5078']; return `<li><span class="tag" style="background:${c}">${n}</span><span class="txt">${logText(x)}</span><time>${when(x.at)}</time></li>`; };
function vHistory(T) { const all = [...(S.D.log || [])].sort((a, b) => b.at - a.at), f = S.hf || {t: '', w: ''};
  const L = all.filter(x => (!f.t || x.t === f.t) && (!f.w || (x.who || []).includes(f.w)));
  const ps = players(), h2h = {}; for (const e of S.D.events || []) if (e.type === 'pvp') { const k = e.winner + '>' + e.loser; h2h[k] = (h2h[k] || 0) + 1; }
  T.innerHTML = `<h2>Historial</h2><p class="note" style="margin:8px 0 20px">Todo lo que ha pasado en el Locke, con fecha y entrenador. No se puede borrar.</p>
    ${S.L.modules?.combats && ps.length > 1 ? `<div class="card" style="margin-bottom:20px"><h3>Quién gana a quién</h3><p class="note" style="margin:0 0 10px">Victorias de la fila contra la columna.</p><div style="overflow-x:auto"><table><thead><tr><th></th>${ps.map(p => `<th class="n">${esc(p.name)}</th>`).join('')}</tr></thead><tbody>${ps.map(a => `<tr><td>${pchip(a.id)}</td>${ps.map(b => `<td class="n">${a.id === b.id ? '—' : h2h[a.id + '>' + b.id] || 0}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>` : ''}
    <div class="row" style="margin-bottom:14px"><select id="hType" aria-label="Tipo de registro" style="width:auto"><option value="">Todo</option>${Object.entries(LOGTAG).map(([k, [n]]) => `<option value="${k}" ${f.t === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <select id="hWho" aria-label="Entrenador" style="width:auto"><option value="">Todos</option>${ps.map(p => `<option value="${esc(p.id)}" ${f.w === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select><span class="note">${L.length} registros</span></div>
    <div class="card"><ul class="log" style="max-height:none">${L.length ? L.slice(0, 400).map(logLi).join('') : '<li class="note">Nada por aquí.</li>'}</ul></div>`;
  $('hType').onchange = $('hWho').onchange = () => { S.hf = {t: $('hType').value, w: $('hWho').value}; vHistory(T); }; }

/* ---------- tipos ---------- */
const TY = ['normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'];
const TES = {normal: 'Normal', fire: 'Fuego', water: 'Agua', electric: 'Eléctrico', grass: 'Planta', ice: 'Hielo', fighting: 'Lucha', poison: 'Veneno', ground: 'Tierra', flying: 'Volador', psychic: 'Psíquico', bug: 'Bicho', rock: 'Roca', ghost: 'Fantasma', dragon: 'Dragón', dark: 'Siniestro', steel: 'Acero', fairy: 'Hada'};
const TC = {normal: '#9FA19F', fire: '#E62829', water: '#2980EF', electric: '#D9B300', grass: '#3FA129', ice: '#3DCEF3', fighting: '#FF8000', poison: '#9141CB', ground: '#915121', flying: '#81B9EF', psychic: '#EF4179', bug: '#91A119', rock: '#AFA981', ghost: '#704170', dragon: '#5060E1', dark: '#624D4E', steel: '#60A1B8', fairy: '#EF70EF'};
// atacante -> {defensor: multiplicador} (tabla moderna)
const CH = {normal: {rock: .5, ghost: 0, steel: .5}, fire: {fire: .5, water: .5, grass: 2, ice: 2, bug: 2, rock: .5, dragon: .5, steel: 2}, water: {fire: 2, water: .5, grass: .5, ground: 2, rock: 2, dragon: .5},
  electric: {water: 2, electric: .5, grass: .5, ground: 0, flying: 2, dragon: .5}, grass: {fire: .5, water: 2, grass: .5, poison: .5, ground: 2, flying: .5, bug: .5, rock: 2, dragon: .5, steel: .5},
  ice: {fire: .5, water: .5, grass: 2, ice: .5, ground: 2, flying: 2, dragon: 2, steel: .5}, fighting: {normal: 2, ice: 2, poison: .5, flying: .5, psychic: .5, bug: .5, rock: 2, ghost: 0, dark: 2, steel: 2, fairy: .5},
  poison: {grass: 2, poison: .5, ground: .5, rock: .5, ghost: .5, steel: 0, fairy: 2}, ground: {fire: 2, electric: 2, grass: .5, poison: 2, flying: 0, bug: .5, rock: 2, steel: 2},
  flying: {electric: .5, grass: 2, fighting: 2, bug: 2, rock: .5, steel: .5}, psychic: {fighting: 2, poison: 2, psychic: .5, dark: 0, steel: .5},
  bug: {fire: .5, grass: 2, fighting: .5, poison: .5, flying: .5, psychic: 2, ghost: .5, dark: 2, steel: .5, fairy: .5}, rock: {fire: 2, ice: 2, fighting: .5, ground: .5, flying: 2, bug: 2, steel: .5},
  ghost: {normal: 0, psychic: 2, ghost: 2, dark: .5}, dragon: {dragon: 2, steel: .5, fairy: 0}, dark: {fighting: .5, psychic: 2, ghost: 2, dark: .5, fairy: .5},
  steel: {fire: .5, water: .5, electric: .5, ice: 2, rock: 2, steel: .5, fairy: 2}, fairy: {fire: .5, fighting: 2, poison: .5, dragon: 2, dark: 2, steel: .5}};
const eff = (atk, defs) => defs.reduce((m, d) => m * (CH[atk][d] ?? 1), 1);
let tySel = ['grass', 'poison'];
function vTypes(T) {
  const groups = [[4, 'Le hacen ×4'], [2, 'Le hacen ×2'], [.5, 'Le hacen ×½'], [.25, 'Le hacen ×¼'], [0, 'No le afectan']];
  T.innerHTML = `<div class="cols"><div class="card"><h3>Elige uno o dos tipos</h3><div class="types" id="tyPick" style="margin-top:10px">${TY.map(t => `<button class="ty" style="background:${TC[t]}" data-t="${t}" aria-pressed="${tySel.includes(t)}">${TES[t]}</button>`).join('')}</div>
    <form id="tyForm" class="row" style="margin-top:16px"><input id="tyMon" list="dexList2" placeholder="O busca un Pokémon" style="flex:1"><datalist id="dexList2"></datalist><button class="btn sm">Buscar</button></form><div class="msg" id="tyMsg"></div></div>
    <div class="card eff"><h3>Defensa: ${tySel.map(t => TES[t]).join(' / ') || '—'}</h3>${tySel.length ? groups.map(([v, n]) => { const L = TY.filter(a => eff(a, tySel) === v); return L.length ? `<h3 style="font-size:16px">${n}</h3><div class="types">${L.map(a => `<span class="ty" style="background:${TC[a]}">${TES[a]}</span>`).join('')}</div>` : ''; }).join('') : '<p class="note">Elige un tipo.</p>'}</div></div>`;
  $('tyPick').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t; tySel = tySel.includes(t) ? tySel.filter(x => x !== t) : [...tySel, t].slice(-2); vTypes(T); };
  loadDex().then(() => { const dl = $('dexList2'); if (dl) dl.innerHTML = DEX.s.map(s => `<option value="${esc(s[0])}">`).join(''); });
  $('tyForm').onsubmit = async e => { e.preventDefault(); await loadDex(); const sp = findSpecies($('tyMon').value); if (!sp) { say('tyMsg', 'No encuentro ese Pokémon.'); return; } tySel = sp.types.slice(0, 2); vTypes(T); say('tyMsg', spName(sp.num)); }; }

/* ---------- ajustes ---------- */
function vSettings(T) { const L = S.L, mi = P(me()) || {};
  T.innerHTML = `${isOwner() ? `<div class="card"><h2>Ajustes del Locke</h2><p class="note" style="margin:6px 0 18px">Cambia lo que quieras: los cambios se ven al momento para todos.</p>${builderHTML(L, false)}</div>
    <div class="card"><h3>Jugadores</h3><ul class="log">${players().map(p => `<li>${pchip(p.id)}<span class="txt note">${p.role === 'owner' ? 'creador' : 'jugador'}</span>${p.id !== me() ? `<button class="link" data-kick="${esc(p.id)}">Quitar del Locke</button>` : ''}</li>`).join('')}</ul>
      <div class="row" style="margin-top:12px"><button class="btn gold" data-act="invite">Invitar</button></div></div>
    <div class="card" style="border-color:var(--red)"><h3>Borrar el Locke</h3><p class="note">Desaparece para todos y no se puede recuperar. Escribe el nombre del Locke para confirmarlo.</p><div class="row" style="margin-top:10px"><input id="delName" placeholder="${esc(L.name)}" style="flex:1"><button class="btn danger" id="delGo">Borrar para siempre</button></div><div class="msg" id="delMsg"></div></div>` : ''}
    <div class="card" style="max-width:560px"><h3>Tu perfil en este Locke</h3><label class="f" for="pName">Nombre</label><input id="pName" maxlength="24" value="${esc(mi.name || '')}">
      <label class="f">Color</label><div class="swatches" id="pCol">${COLORS.map(c => `<button type="button" data-c="${c}" style="background:${c}" aria-pressed="${safeColor(mi.color) === c}" aria-label="Color"></button>`).join('')}</div>
      <div class="msg" id="pMsg"></div><div class="row" style="margin-top:12px"><button class="btn pri" id="pSave">Guardar perfil</button>${isOwner() ? '' : '<button class="btn danger" id="pLeave">Salir del Locke</button>'}</div></div>`;
  swatchPick('pCol');
  $('pSave').onclick = async () => { const name = $('pName').value.trim().slice(0, 24); if (!name) { say('pMsg', 'Escribe un nombre.'); return; }
    try { await lref().update({[`members.${me()}`]: {...mi, name, color: $('pCol').querySelector('[aria-pressed=true]')?.dataset.c || mi.color}}); say('pMsg', 'Guardado.'); } catch (e) { say('pMsg', 'No se ha podido guardar.'); } };
  $('pLeave')?.addEventListener('click', async () => { const b = $('pLeave'); if (b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = '¿Seguro? Pulsa otra vez'; return; }
    try { await addLog('leave', [me()], {name: mi.name}); await lref().update({[`members.${me()}`]: FV.delete(), memberIds: FV.arrayRemove(me()), updatedAt: Date.now()}); location.hash = '#/'; } catch (e) { say('pMsg', 'No se ha podido salir.'); } });
  if (!isOwner()) return;
  wireBuilder();
  $('bForm').addEventListener('submit', async e => { e.preventDefault(); const v = readBuilder(), msg = sayer('bMsg'); if (!v.name) { msg.textContent = 'El Locke necesita un nombre.'; return; }
    $('bSave').disabled = true; try { await lref().update({...v, updatedAt: Date.now()}); msg.className = 'msg'; msg.textContent = 'Cambios guardados.'; } catch (err) { msg.className = 'msg err'; msg.textContent = 'No se han podido guardar los cambios.'; } $('bSave').disabled = false; });
  T.querySelectorAll('[data-kick]').forEach(b => b.onclick = async () => { const id = b.dataset.kick; if (b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = `¿Quitar a ${pname(id)}?`; return; }
    try { await addLog('leave', [id], {name: pname(id)}); await lref().update({[`members.${id}`]: FV.delete(), memberIds: FV.arrayRemove(id), updatedAt: Date.now()}); } catch (e) { toast('No se ha podido quitar.'); } });
  $('delGo').onclick = async () => { if ($('delName').value.trim() !== L.name) { say('delMsg', 'El nombre no coincide.'); return; }
    try { const j = await lref('private', 'join').get(); if (j.exists) await db.doc('joinCodes/' + j.data().code).delete().catch(() => {}); await lref().delete(); location.hash = '#/'; } catch (e) { say('delMsg', 'No se ha podido borrar.'); } }; }

/* ---------- invitar ---------- */
async function invite() { const d = $('dlg'); d.innerHTML = '<p class="note">Cargando…</p>'; d.showModal();
  let code = ''; try { const j = await lref('private', 'join').get(); code = j.exists ? j.data().code : ''; } catch (e) {}
  const url = code ? location.origin + location.pathname + '#/unirse/' + code : '';
  d.innerHTML = `<h3>Invitar a ${esc(S.L.name)}</h3><p class="note">Pásales este enlace. Entran con su cuenta de Google y aparecen en el Locke.</p>
    ${code ? `<p style="margin:14px 0"><span class="code">${code}</span></p><input id="invUrl" readonly value="${esc(url)}"><div class="row" style="margin-top:10px"><button class="btn sm pri" id="invCopy">Copiar enlace</button><button class="btn sm" id="invNew">Cambiar el código</button></div><p class="note">Cambiar el código hace que el enlace anterior deje de servir.</p>` : '<p class="msg err">No encuentro el código de invitación.</p><button class="btn sm" id="invNew">Crear un código</button>'}
    <div class="msg" id="invMsg"></div><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn sm" data-close>Cerrar</button></div>`;
  $('invCopy')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(url); say('invMsg', 'Enlace copiado.'); } catch (e) { $('invUrl').select(); say('invMsg', 'Cópialo a mano.'); } });
  $('invNew').onclick = async () => { const c = newCode(); try { await db.doc('joinCodes/' + c).set({lid: S.lid, at: Date.now()}); await lref('private', 'join').set({code: c}); if (code) await db.doc('joinCodes/' + code).delete().catch(() => {}); invite(); } catch (e) { say('invMsg', 'No se ha podido cambiar.'); } }; }

/* ---------- clics globales ---------- */
document.addEventListener('click', e => { const a = e.target.closest('[data-act],[data-close]'); if (!a) return;
  if (a.hasAttribute('data-close')) { a.closest('dialog')?.close(); return; }
  ({login, logout: () => { linkStop(); auth.signOut().then(() => location.hash = '#/'); }, joinask: askJoin, invite, savlink: linkConnect, savforget: linkForget})[a.dataset.act]?.(); });

if (auth) auth.onAuthStateChanged(u => { S.user = u; S.ready = true; renderWho(); if (u) watchMine(); else { S.myUnsub?.(); S.myList = []; } stopLocke(); route(); });
else route();
window.LockeLab = {parseShowdown, findSpecies, loadDex, calc};
})();
