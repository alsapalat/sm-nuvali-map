{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CATS = {dine:'Restaurant',cafe:'Café & snacks',fashion:'Fashion',sports:'Sports',tech:'Gadgets & tech',beauty:'Beauty',wellness:'Health & wellness',lifestyle:'Lifestyle',home:'Home',toys:'Toys & hobbies',grocery:'Grocery',department:'Department store',services:'Services',entertainment:'Entertainment',cinema:'Cinema',events:'Events',auto:'Cars'};
const I = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const GROUPS = [
  {id:'food', name:'Food', cats:['dine'], ic:I('<path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M17 3c-2 2-2 6 0 8v10"/>')},
  {id:'coffee', name:'Coffee & snacks', cats:['cafe'], ic:I('<path d="M4 8h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z"/><path d="M17 10h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2"/>')},
  {id:'fashion', name:'Fashion', cats:['fashion'], ic:I('<path d="m8 3 4 3 4-3 4 4-3 3v11H7V10L4 7Z"/>')},
  {id:'sports', name:'Sports', cats:['sports'], ic:I('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>')},
  {id:'tech', name:'Tech', cats:['tech'], ic:I('<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>')},
  {id:'beauty', name:'Beauty & wellness', cats:['beauty','wellness'], ic:I('<path d="M12 3c3 4 6 6.5 6 10a6 6 0 0 1-12 0c0-3.5 3-6 6-10Z"/>')},
  {id:'fun', name:'Movies & fun', cats:['cinema','entertainment','toys','events'], ic:I('<rect x="3" y="6" width="18" height="13" rx="2"/><path d="m3 6 3-3M9 6l3-3M15 6l3-3"/>')},
  {id:'more', name:'Services & more', cats:['services','grocery','department','home','lifestyle','auto'], ic:I('<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>')}
];
const FEATURED = ['Uniqlo','IMAX','Toy Kingdom','Muji','Din Tai Fung','Fully Booked','Shake Shack','SM Store'];
const TONES = {dine:'#a8562f',cafe:'#7a5524',fashion:'#2b2420',sports:'#1d6b52',tech:'#0b3d91',beauty:'#a0476b',wellness:'#4f7a6a',lifestyle:'#6c5a8f',home:'#6f6a3c',toys:'#c0682a',grocery:'#3f7a3a',department:'#0b3d91',services:'#55606e',entertainment:'#7b3fa0',cinema:'#241f44',events:'#55606e',auto:'#3a3f46'};
const W = 2000, H = 1207;
let D, G, floor = 'L1', from = null, to = null, R = null, stepIx = 0, preferLift = false, adv = false, cur = 'map', mode = 'to', layout = 'grid', sfilter = null, nest = null, nestFloor = null, fsort = 'az', detS = null, qrMsg = null, pending = false, changing = false, prevTo = null;
let view = {k: 1, x: 0, y: 0};
const mem = {get(k){try{return JSON.parse(localStorage.getItem('mn-'+k))}catch(e){return null}},set(k,v){try{localStorage.setItem('mn-'+k,JSON.stringify(v))}catch(e){}}};
/* adaptive footer: collapse after 40px of downward travel past 80px, expand after 22px upward or near the top */
const DOCK_IC = {"stores": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linejoin=\"round\" stroke-linecap=\"round\" aria-hidden=\"true\"><path d=\"M4 9h16l-1.2-5H5.2Z\"/><path d=\"M5 9v11h14V9M10 20v-6h4v6\"/></svg>", "search": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linejoin=\"round\" stroke-linecap=\"round\" aria-hidden=\"true\"><circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/><path d=\"m16 16 5 5\"/></svg>", "map": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linejoin=\"round\" stroke-linecap=\"round\" aria-hidden=\"true\"><path d=\"m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z\"/><path d=\"M9 3v15M15 6v15\"/></svg>"};
const dock = $('.dock'), dockItems = $('.dock .items'), dockTog = $('.dock .tog');
let lastY = 0, dn = 0, upv = 0;
function setCompact(v) { dock.classList.toggle('compact', v); dockItems.inert = v; dockTog.tabIndex = v ? 0 : -1; dockTog.setAttribute('aria-hidden', String(!v)); }
['#vSearch', '#vStores'].forEach(id => { const el = $(id); el.addEventListener('scroll', () => {
  if (!el.classList.contains('on')) return;
  const n = Math.max(0, el.scrollTop), d = n - lastY; lastY = n;
  if (n < 25) { setCompact(false); dn = upv = 0; }
  else if (d > 0) { dn += d; upv = 0; if (dn > 40 && n > 80) setCompact(true); }
  else if (d < 0) { upv -= d; dn = 0; if (upv > 22) setCompact(false); }
}, {passive: true}); });
dockTog.onclick = () => { setCompact(false); dn = upv = 0; const a = $('.dock [aria-current=true]'); if (a) a.focus(); };
const HERO = 'assets/hero-garden.webp';
const map = $('#map'), mcard = $('#mcard'), q = $('#q');
const fl = id => D.floors.find(f => f.id === id);
const byName = n => D.stores.find(s => s.name === n && !s.partOf);
/* ---------- stores on several floors: one record with floors: [...]; each other floor is a part record
   (partOf: <id>) that keeps that floor's position for routing and its shape on the map ---------- */
const LS = () => D.stores.filter(s => !s.partOf);                       // what lists, search and counts show
const main = s => s && s.partOf ? D.stores.find(x => x.id === s.partOf) || s : s;
const spots = s => { const m = main(s); return [m, ...D.stores.filter(x => x.partOf === m.id)]; };
const onFloor = (s, f) => s.floor === f || (s.floors || []).includes(f);
const flOrder = f => D.floors.findIndex(x => x.id === f);
const sFloors = s => (s.floors || [s.floor]).slice().sort((a, b) => flOrder(a) - flOrder(b));
const flS = s => { const f = sFloors(s); return f.length > 1 ? fl(f[0]).short + '–' + fl(f[f.length - 1]).short : fl(s.floor).short; };
const flN = s => {
  const f = sFloors(s); if (f.length < 2) return fl(s.floor).name;
  const n = f.map(x => (fl(x).name.match(/^Level (\w+)$/) || [])[1]);
  if (n.every(Boolean)) return 'Levels ' + (n.length === 2 ? n.join(' and ') : n[0] + '–' + n[n.length - 1]);
  return f.map(x => fl(x).name).join(', ');
};
// shortest walk between two stores: a store on several floors is reached at whichever floor is closest
function bestRoute(a, b, opt) {
  let best = null;
  for (const x of a.partOf ? [a] : spots(a)) for (const y of spots(b)) {
    if (x.id === y.id) continue;
    const r = Nav.route(G, x, y, opt);
    // a route that keeps to the preferred connector beats a faster one that falls back
    if (r && (!best || (!!r.preferFailed - !!best.preferFailed || r.minutes - best.minutes || r.metres - best.metres) < 0)) best = r;
  }
  return best;
}
const imgSrc = f => fl(f).img;
/* ---------- reviews: one normalised record per store, one entry per source (see reviews_sync.mjs) ---------- */
// set REV_API to the reviews_sync.mjs endpoint to go live; empty = bundled sample file
const REV_API = '';
/* "Report an issue" opens a Google Form in a new tab. Paste the form's pre-filled link here (Get pre-filled link,
   answered with STORE and L1) and the store page fills in the store name and floor. A plain form link works too,
   without the prefill. While REPORT_LINK is empty, the report links stay hidden. */
const REPORT_LINK = 'https://docs.google.com/forms/d/1aFQspECdUKT5MxsoiANFqEx0ij_jRWOr9w9-fMhHgfU/viewform';
const REPORT = (() => {
  if (!REPORT_LINK) return null;
  const u = new URL(REPORT_LINK), ids = {};
  for (const [k, v] of u.searchParams) if (k.startsWith('entry.')) ids[v.trim().toUpperCase()] = k;
  u.search = '';
  return {form: u.href, store: ids.STORE, floor: ids.L1};
})();
function reportURL(s) {
  if (!REPORT) return '';
  const q = new URLSearchParams();
  if (s && (REPORT.store || REPORT.floor)) { q.set('usp', 'pp_url'); if (REPORT.store) q.set(REPORT.store, s.name); if (REPORT.floor) q.set(REPORT.floor, s.floor); }
  const qs = q.toString();
  return REPORT.form + (qs ? '?' + qs : '');
}
const reportLink = (s, label, sub) => REPORT ? `<a class="rpt" href="${esc(reportURL(s))}" target="_blank" rel="noopener">${I('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>')}<span><b>${esc(label)}</b><small>${esc(sub)}</small></span><span class="ext" aria-hidden="true">↗</span></a>` : '';
let REV = null, profS = null, rvf = 'all', ratOpen = false, rvState = 'idle', rvAnim = false;
MallStore.select(s => s.reviews, x => { REV = x; if (profS) renderProf(); });
const SRC_TONE = {google: '#4a6fa5', tripadvisor: '#2f7a5b', shoppers: '#0b3d91'};
const srcMeta = id => (REV && REV.sources[id]) || {label: id, blend: false};
// combined score: count-weighted mean of the sources allowed to blend, shrunk toward 4.0 when there are few ratings
function aggregate(r) {
  const S = r.sources.filter(s => srcMeta(s.source).blend && s.count > 0), n = S.reduce((a, s) => a + s.count, 0);
  if (!n) return null;
  const C = 10, m = 4.0, sum = S.reduce((a, s) => a + s.rating * s.count, 0);
  return {rating: (sum + C * m) / (n + C), count: n, sources: S.length};
}
const stars = v => `<span class="stars" role="img" aria-label="${v.toFixed(1)} out of 5"><i style="--p:${(v / 5 * 100).toFixed(1)}%"></i></span>`;
function openNow(hours) {
  const t = new Date(), day = t.toLocaleDateString('en-US', {weekday: 'long', timeZone: 'Asia/Manila'});
  const hm = t.toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Manila'}).split(':').map(Number);
  const line = hours.find(l => l.startsWith(day)); if (!line) return null;
  const m = line.match(/(\d+):(\d+)\s*(AM|PM)\s*[–-]\s*(\d+):(\d+)\s*(AM|PM)/); if (!m) return null;
  const mins = (a, b, c) => ((+a % 12) + (c === 'PM' ? 12 : 0)) * 60 + +b, o = mins(m[1], m[2], m[3]), c = mins(m[4], m[5], m[6]), n = hm[0] * 60 + hm[1];
  return {open: n >= o && n < c, opens: `${m[1]}:${m[2]} ${m[3]}`, closes: `${m[4]}:${m[5]} ${m[6]}`, day};
}

MallAPI.loadMall().then(() => {
  D = MallAPI.routingData(MallStore.get()); G = Nav.build(D); MallAPI.loadReviews().catch(() => {});
  const byId = id => D.stores.find(s => s.id === id);
  // every visit starts fresh: no origin, no route, map on L1 (a QR link #at-<id> still sets the origin)
  from = null; to = null; floor = 'L1'; layout = mem.get('layout') || 'grid'; preferLift = !!mem.get('preferLift'); fsort = mem.get('fsort') || 'az';
  map.innerHTML = D.floors.map(f => `<svg class="lyr" data-l="${f.id}"><g class="vp"><g class="al" transform="matrix(${f.align[0]} ${f.align[1]} ${-f.align[1]} ${f.align[0]} ${f.align[2]} ${f.align[3]})"><g class="st">${staticHTML(f.id)}</g><g class="dy"></g></g></g></svg>`).join('');
  $('#floors').innerHTML = D.floors.slice().reverse().map(f => `<button data-f="${f.id}" aria-pressed="false" title="${esc(f.name)}">${esc(f.short)}</button>`).join('');
  q.placeholder = `Search ${LS().length} stores, food, brands`;
  show('stores'); compute();
  fromHash(); addEventListener('hashchange', fromHash);
}).catch(() => { document.body.insertAdjacentHTML('beforeend', '<p style="position:fixed;top:40%;width:100%;text-align:center">Map data failed to load</p>'); });

/* ---------- logos: a store's own logo when supplied, else a monogram tile ---------- */
// Discover tiles show the whole logo; a logo that isn't square gets a blurred copy of itself filling the tile behind it
document.addEventListener('load', e => {
  const im = e.target; if (!(im instanceof HTMLImageElement) || !im.classList.contains('tfg')) return;
  const r = im.naturalWidth / im.naturalHeight || 1; im.parentElement.classList.toggle('sq', r > .9 && r < 1.11); im.parentElement.classList.add('ld');
}, true);
function logo(s) {
  if (s.logo) return `<span class="logo${s.logoAssumed ? ' as' : ''}"><img src="${esc(s.logo)}" alt=""></span>`;
  const w = s.name.replace(/[^A-Za-z0-9 &]/g, '').split(/\s+/).filter(Boolean);
  const m = w.length > 1 && !/^(the|sm)$/i.test(w[0]) ? (w[0][0] + w[1][0]) : (w[w.length > 1 ? 1 : 0] || s.name).slice(0, 2);
  return `<span class="logo${s.soon ? ' soon' : ''}" style="--t:${TONES[s.cat] || '#203c30'}" aria-hidden="true">${esc(m.charAt(0).toUpperCase() + m.slice(1).toLowerCase())}</span>`;
}
const item = s => `<li><button data-store="${s.id}">${s.soon ? `<span class="lw">${logo(s)}<span class="soonb">Soon</span></span>` : logo(s)}<span class="nm">${esc(s.name)}</span>${s.soon ? `<span class="ct sn">Opens ${esc(s.opens.replace(/^Opening soon$/, 'soon'))}</span>` : `<span class="ct">${esc(CATS[s.cat] || s.cat)}</span>`}<span class="fb">${esc(flS(s))}</span></button></li>`;
const listHTML = arr => arr.length ? `<ul class="ls ${layout}">${arr.map(item).join('')}</ul>` : `<p class="empty">No stores here yet.</p>`;
const vtHTML = () => `<button data-layout="grid" aria-pressed="${layout === 'grid'}" aria-label="Grid">${I('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>')}</button><button data-layout="list" aria-pressed="${layout === 'list'}" aria-label="List">${I('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>')}</button>`;

/* ---------- views ---------- */
function show(v) {
  cur = v;
  $$('.view').forEach(el => el.classList.remove('on'));
  ({map: $('#vMap'), search: $('#vSearch'), stores: $('#vStores')})[v].classList.add('on');
  $$('.dock [data-v]').forEach(b => b.setAttribute('aria-current', b.dataset.v === v));
  dockTog.innerHTML = DOCK_IC[v]; setCompact(false); const sv = {search: '#vSearch', stores: '#vStores'}[v]; lastY = sv ? $(sv).scrollTop : 0; dn = upv = 0;
  if (v === 'map') { renderCard(); requestAnimationFrame(() => setFloor(R ? (R.legs.find(l => l.f === floor) ? floor : R.steps[0].f) : (from || to || {floor}).floor, true)); }
  if (v === 'search') { renderSearch(); }
  if (v === 'stores') { renderHome(); renderNest(); }
}
$$('.dock [data-v]').forEach(b => b.onclick = () => { if (changing) { changing = false; pending = false; mode = 'to'; } if (b.dataset.v === 'search') { mode = mode || 'to'; } show(b.dataset.v); if (b.dataset.v === 'search') setTimeout(() => q.focus(), 30); });

/* ---------- search ---------- */
function renderSearch() {
  $$('#mode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
  $('#vt1').innerHTML = vtHTML();
  $('#askS').innerHTML = changing && mode === 'from' ? `<p class="ask"><b>Pick your new starting point.</b> Choose the store in front of you${to ? `, and we'll redo the route to ${esc(to.name)}` : ''}.${from ? ` <button class="lnk" data-keepfrom>Keep ${esc(from.name)}</button>` : ''}</p>`
    : pending && mode === 'from' ? `<p class="ask">First, <b>which store is in front of you?</b> Then we'll take you to ${esc(to ? to.name : 'your pick')}.</p>`
    : mode === 'to' && offerPrev() ? `<p class="ask"><b>Made it to ${esc(prevTo.name)}?</b> Start your next route from there instead of ${esc(from.name)}. <button class="lnk" data-useprev>Start from ${esc(prevTo.name)}</button> · <button class="lnk" data-keepprev>Still at ${esc(from.name)}</button><button class="lnk sub" data-elseprev>Somewhere else?</button></p>` : '';
  q.placeholder = mode === 'from' ? 'Which store is in front of you?' : `Search ${LS().length} stores, food, brands`;
  $('#schips').innerHTML = GROUPS.map(g => `<button class="chip" data-sf="${g.id}" aria-pressed="${sfilter === g.id}">${esc(g.name)}</button>`).join('') + `<button class="chip" data-sf="soon" aria-pressed="${sfilter === 'soon'}">Coming soon</button>`;
  let arr;
  const t = q.value.trim();
  if (t) arr = Nav.search(D, t, CATS).filter(s => !s.partOf); else arr = LS().sort((a, b) => a.name.localeCompare(b.name));
  if (sfilter === 'soon') arr = arr.filter(s => s.soon);
  else if (sfilter) { const g = GROUPS.find(x => x.id === sfilter); arr = arr.filter(s => g.cats.includes(s.cat)); }
  $('#scount').textContent = t ? `${arr.length} match${arr.length === 1 ? '' : 'es'} for “${t}”` : `${arr.length} stores, A to Z`;
  $('#sres').innerHTML = arr.length ? listHTML(arr) : `<p class="empty">No store matches “${esc(t)}”. Try a brand, or a word like coffee or shoes.</p>`;
}
q.addEventListener('input', renderSearch);
q.addEventListener('keydown', e => { if (e.key === 'Enter') { const b = $('#sres [data-store]'); if (b) openStore(b.dataset.store); } });
$('#qx').onclick = e => { e.preventDefault(); q.value = ''; renderSearch(); q.focus(); };
$('#mode').onclick = e => { const b = e.target.closest('[data-mode]'); if (b) { mode = b.dataset.mode; renderSearch(); } };
$('#schips').onclick = e => { const b = e.target.closest('[data-sf]'); if (b) { sfilter = sfilter === b.dataset.sf ? null : b.dataset.sf; renderSearch(); } };

/* ---------- stores home + nested listings ---------- */
function hour() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }
function renderHome() {
  const feat = FEATURED.map(byName).filter(Boolean);
  $('#home').innerHTML = `
  <div class="wrap">
    <header class="hd"><div><div class="kick">Mall navigator</div><div class="brand">SM Nuvali<span>.</span></div></div><div class="hdr"><span class="muted">Santa Rosa</span><button class="scan" data-scan>${I('<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 12h8"/>')}<span>Scan QR</span></button></div></header>
    <div class="phot"><img src="${HERO}" alt="Lush indoor garden under a glass roof"><div class="copy"><div class="kick">${hour()}</div><h1>Where to<br>today?</h1>
      <button class="loc" data-setfrom><span class="dot from"></span><span class="tx">${from ? 'You’re at ' + esc(from.name) + ', ' + esc(fl(from.floor).name) : 'Where are you now?'}</span><span class="go">${from ? 'Change' : 'Set'}</span></button></div></div>
    <div class="chips cchips">${GROUPS.map(g => `<button class="chip" data-group="${g.id}">${g.ic}${esc(g.name)} <small>${LS().filter(s => g.cats.includes(s.cat)).length}</small></button>`).join('')}</div>
    <h2 class="h">Discover stores</h2><p class="lede">Something for every kind of day.</p>
    <div class="dgrid">${feat.map(s => `<button class="dc" data-store="${s.id}"><span class="tile${s.logo ? ' img' : ''}${s.logoAssumed ? ' as' : ''}" style="--t:${TONES[s.cat] || '#203c30'}">${s.logo ? `<img class="tbg" src="${esc(s.logo)}" alt="" aria-hidden="true"><img class="tfg" src="${esc(s.logo)}" alt="">` : logo(s)}<span class="lvl">${esc(flN(s))}</span></span><b>${esc(s.name)}</b><small>${esc(CATS[s.cat])} · View store ↗</small></button>`).join('')}</div>
    ${D.stores.some(s => s.soon) ? `<h2 class="h">Coming soon</h2><p class="lede">New stores on the way.</p><div class="soonr">${D.stores.filter(s => s.soon).map(s => `<button class="sc2" data-store="${s.id}">${logo(s)}<b>${esc(s.name)}</b><small>Opens ${esc(s.opens.replace(/^Opening soon$/, 'soon'))} · ${esc(flS(s))}</small><p>${esc(s.blurb || '')}</p></button>`).join('')}</div>` : ''}
    <h2 class="h">By floor</h2><p class="lede">Every store, one level at a time.</p>
    <div class="flist">${D.floors.slice().reverse().map(f => { const l = LS().filter(s => onFloor(s, f.id)), pick = FEATURED.map(byName).filter(s => s && onFloor(s, f.id)).concat(l.filter(s => s.logo && !s.soon), l).filter((s, i, a) => a.indexOf(s) === i && !/^(SM Cinema|Director's Club|SM Store \(|Cafe$|Chapel|(SMX )?Trade Hall)/.test(s.name)).slice(0, 3); return `<button class="frow" data-flr="${f.id}"><i>${esc(f.short)}</i><span class="tx"><b>${esc(f.name)}</b><small>${l.length} stores · ${esc(pick.map(s => s.name).join(', '))}</small></span><span class="chev" aria-hidden="true">›</span></button>`; }).join('')}</div>
    ${reportLink(null, 'Report an issue', 'Spotted something wrong in the map or a store listing?')}
    <p class="note">Store logos belong to their owners and come from open brand-icon sets. Some logos are stand-ins until official artwork is supplied. Banner photo: “Gardens by the Bay Cloud Forest” by Mokkie, <a href="https://creativecommons.org/licenses/by-sa/4.0" target="_blank" rel="noopener">CC BY-SA 4.0</a>, via Wikimedia Commons; cropped.</p>
  </div>`;
  $('#home').hidden = !!nest;
}
function renderNest() {
  const el = $('#nest');
  if (!nest) { el.hidden = true; $('#home').hidden = false; return; }
  $('#home').hidden = true; el.hidden = false;
  let title, sub, arr, cats = null;
  if (nest.group) {
    const g = GROUPS.find(x => x.id === nest.group); title = g.name; sub = 'Stores';
    arr = LS().filter(s => g.cats.includes(s.cat));
    if (g.cats.length > 1) cats = g.cats.filter(c => arr.some(s => s.cat === c));
    if (nest.cat) { arr = arr.filter(s => s.cat === nest.cat); sub = 'Stores · ' + g.name; title = CATS[nest.cat]; }
  } else { title = fl(nest.floor).name; sub = 'Stores by floor'; arr = LS().filter(s => onFloor(s, nest.floor)); }
  if (nestFloor) arr = arr.filter(s => onFloor(s, nestFloor));
  arr.sort((a, b) => a.name.localeCompare(b.name));
  el.innerHTML = `<div class="phead perf cove"><div class="wrap" style="padding:0"><div class="crumb"><button class="back" data-back aria-label="Back">←</button><span><small>${esc(sub)}</small><b>${esc(title)}</b></span><div class="seg vt">${vtHTML()}</div></div></div></div>
   <div class="wrap${nest.floor ? ' nofb' : ''}">
   ${nest.floor ? `<div class="chips fsw" role="group" aria-label="Floor">${D.floors.slice().reverse().map(f => `<button class="chip" data-flr="${f.id}" aria-pressed="${nest.floor === f.id}">${esc(f.name)}</button>`).join('')}</div>` : ''}
   ${cats ? `<div class="chips" style="margin-top:12px">${['all', ...cats].map(c => `<button class="chip" data-sub="${c}" aria-pressed="${(nest.cat || 'all') === c}">${c === 'all' ? 'All' : esc(CATS[c])}</button>`).join('')}</div>` : ''}
   ${nest.group ? `<div class="chips" style="margin-top:${cats ? 4 : 12}px">${['all', ...D.floors.map(f => f.id)].map(f => `<button class="chip" data-nf="${f}" aria-pressed="${(nestFloor || 'all') === f}">${f === 'all' ? 'Every floor' : esc(fl(f).short)}</button>`).join('')}</div>` : ''}
   ${nest.floor ? `<div class="lrow"><p class="count">${arr.length} store${arr.length === 1 ? '' : 's'}</p><div class="seg" role="group" aria-label="Sort">${[['az', 'A to Z'], ['cat', 'By category']].map(([k, t]) => `<button data-fsort="${k}" aria-pressed="${fsort === k}">${t}</button>`).join('')}</div></div>` : `<p class="count">${arr.length} store${arr.length === 1 ? '' : 's'}</p>`}
   ${nest.floor && fsort === 'cat' ? GROUPS.map(g => { const l = arr.filter(s => g.cats.includes(s.cat)); return l.length ? `<h3 class="gh">${esc(g.name)} <small>${l.length}</small></h3>${listHTML(l)}` : ''; }).join('') + (() => { const rest = arr.filter(s => !GROUPS.some(g => g.cats.includes(s.cat))); return rest.length ? `<h3 class="gh">Other <small>${rest.length}</small></h3>${listHTML(rest)}` : ''; })() : listHTML(arr)}</div>`;
  $('#vStores').scrollTop = 0;
}

/* ---------- store detail ---------- */
function openStore(id) {
  detS = main(D.stores.find(s => s.id === id)); if (!detS) return;
  if (mode === 'from' && cur === 'search') { setFrom(detS); return; }
  openProf(detS); return;
  const isFrom = from && from.id === detS.id;
  $('#det').innerHTML = `<span class="grab"></span><div class="dh">${logo(detS)}<span><b>${esc(detS.name)}</b><small>${esc(CATS[detS.cat] || detS.cat)}</small></span></div>
   <div class="meta"><span class="f">${esc(flN(detS))}</span>${from && !isFrom ? `<span>${routeMins(detS)}</span>` : ''}${isFrom ? '<span>You are here</span>' : ''}</div>
   <div class="acts"><button class="btn p" data-goto>${isFrom ? 'Show on map' : 'Take me there'}</button><button class="btn" data-imhere>I'm in front of it</button></div>`;
  $('#det').classList.add('on'); $('#scrim').classList.add('on');
}
function openProf(s) {
  profS = s; rvf = 'all'; ratOpen = false; rvState = 'idle';
  renderProf();
  if (REV_API) fetch(`${REV_API}/reviews/${encodeURIComponent(s.id)}`).then(r => r.json()).then(x => { REV = REV ? {...x, stores: {...REV.stores, ...x.stores}} : x; if (profS === s) renderProf(); }).catch(() => {});
  const P = $('#prof'); P.scrollTop = 0; P.classList.add('on'); $('#pact').classList.add('on');
}
function closeProf() { profS = null; $('#prof').classList.remove('on'); $('#pact').classList.remove('on'); }
function reviewsHTML(r) {
  const all = r.sources.flatMap(x => x.reviews), have = r.sources.filter(x => x.reviews.length);
  const head = `<h2>Reviews${REV.sample ? '<span class="tag">Sample data</span>' : ''}</h2>`;
  if (!all.length) return head + '<p class="rvnone">No reviews yet.</p>';
  if (rvState !== 'ready') return head + `<button class="btn rvload" data-rvload ${rvState === 'loading' ? 'disabled aria-busy="true"' : ''}>${rvState === 'loading' ? '<span class="spin" aria-hidden="true"></span>Loading reviews' : `Load reviews <small>${all.length}</small>`}</button>`;
  const list = rvf === 'all' ? all : all.filter(v => v.source === rvf), anim = rvAnim; rvAnim = false;
  return head + `<div class="rvbody${anim ? ' in' : ''}"><div class="rf chips"><button class="chip" data-rvf="all" aria-pressed="${rvf === 'all'}">All ${all.length}</button>${have.map(x => `<button class="chip" data-rvf="${x.source}" aria-pressed="${rvf === x.source}">${esc(srcMeta(x.source).label)} ${x.reviews.length}</button>`).join('')}</div>
     <ul class="rv">${list.sort((a, b) => b.date.localeCompare(a.date)).map((v, i) => `<li style="--i:${Math.min(i, 8)}"><div class="rh"><span class="av">${esc(v.author.charAt(0))}</span><span><b>${esc(v.author)}</b><small>${esc(v.when)}</small></span><span class="src" style="background:${SRC_TONE[v.source] || '#55606e'}">${esc(srcMeta(v.source).label)}</span></div>${stars(v.rating)}<p>${esc(v.text)}</p></li>`).join('')}</ul>
     <p class="attr">${have.filter(x => rvf === 'all' || x.source === rvf).map(x => { const m = srcMeta(x.source); return esc(m.attribution || m.label) + (x.url ? ` · <a href="${esc(x.url)}" target="_blank" rel="noopener">See all on ${esc(m.label)}</a>` : ''); }).join('<br>')}</p></div>`;
}
// "Load reviews" stands in for a per-store reviews request; swap the timeout for a fetch when the API exists
function loadStoreReviews() {
  const s = profS, sec = $('#previews'); if (!s || !sec || rvState !== 'idle') return;
  rvState = 'loading'; sec.innerHTML = reviewsHTML(REV.stores[s.id]);
  setTimeout(() => { if (profS !== s) return; rvState = 'ready'; rvAnim = true; const el = $('#previews'); if (el) el.innerHTML = reviewsHTML(REV.stores[s.id]); }, 450);
}
function renderProf() {
  const s = profS; if (!s) return;
  const r = REV && REV.stores[s.id], tone = TONES[s.cat] || '#2b2420', isFrom = from && from.id === s.id;
  const st = r && r.hours && openNow(r.hours), ag = r && aggregate(r);
  const nearOf = p => D.stores.filter(x => x.floor === p.floor && main(x).id !== s.id && !x.partOf).map(x => ({x, d: Math.hypot(x.x - p.x, x.y - p.y)})).sort((a, b) => a.d - b.d);
  const grp = GROUPS.find(g => g.cats.includes(s.cat));
  const like = LS().filter(x => x.id !== s.id && grp && grp.cats.includes(x.cat)).sort((a, b) => (a.floor !== s.floor) - (b.floor !== s.floor) || Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y)).slice(0, 8);
  const vw = 640, vh = 340, VX = p => Math.max(0, Math.min(W - vw, p.x - vw / 2)), VY = p => Math.max(0, Math.min(H - vh, p.y - vh / 2)), SP = spots(s);
  let h = `<div class="pbar"><button class="rb" data-pback aria-label="Back">${I('<path d="M15 5l-7 7 7 7"/>')}</button><span class="tt">${esc(s.name)}</span></div>
  <div class="phero" style="--t:${tone}">${logo(s)}<h1>${esc(s.name)}</h1><div class="sub">${esc(CATS[s.cat] || s.cat)} · ${esc(flN(s))}</div>
   ${s.soon && s.blurb ? `<p class="blurb">${esc(s.blurb)}</p>` : ''}
   <div class="pchips">${s.soon ? `<span class="sn">Coming soon · ${esc(s.opens.replace(/^Opening soon$/, 'date to follow'))}</span>` : ''}${st ? `<span class="${st.open ? 'open' : 'shut'}">${st.open ? `Open · until ${st.closes}` : `Closed · opens ${st.opens}`}</span>` : ''}${ag ? `<span>★ ${ag.rating.toFixed(1)}</span>` : ''}${isFrom ? '<button class="lv here" data-here>You are here</button>' : from ? `<span class="lv">${esc(routeMins(s).replace('About ', ''))}</span>` : `<span class="lv">${esc(flS(s))}</span>`}</div></div>`;
  if (r) {
    const S = r.sources.slice().sort((a, b) => b.count - a.count);
    h += `<section class="pcard" id="pratings"><h2>Ratings${REV.sample ? '<span class="tag">Sample data</span>' : ''}</h2>
     ${ag ? `<button class="agg" data-rat aria-expanded="${ratOpen}" aria-controls="psrcs"><span class="big">${ag.rating.toFixed(1)}</span><span>${stars(ag.rating)}<small>${ag.count.toLocaleString()} ratings from ${ag.sources} source${ag.sources > 1 ? 's' : ''}</small></span><span class="chev" aria-hidden="true">${I('<path d="M6 9l6 6 6-6"/>')}</span></button>` : ''}
     <div class="fold${ratOpen || !ag ? ' open' : ''}" id="psrcs"><div><ul class="srcs">${S.map(x => { const m = srcMeta(x.source); return `<li><span class="sb" style="background:${SRC_TONE[x.source] || '#55606e'}">${esc(m.label.charAt(0))}</span><b>${esc(m.label)}</b><span class="sc">${x.rating.toFixed(1)}<small>${x.count.toLocaleString()}</small></span><span class="sbar"><i style="--p:${(x.rating / 5 * 100).toFixed(0)}%"></i></span></li>`; }).join('')}</ul>
     <p class="agnote">The combined score weighs each source by its number of ratings. Each source keeps its own score and link.</p></div></div></section>`;
  }
  if (s.soon) h += `<section class="pcard"><div class="soonnote"><i>${I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}</i><span>${s.kind === 'kiosk' ? 'This kiosk' : 'This store'} is not open yet. Hours, ratings and reviews will show here once it opens.</span></div></section>`;
  h += `<section class="pcard"><h2>Where it is${SP.length > 1 ? `<span class="tag">${SP.length} floors</span>` : ''}</h2>${SP.map((p, i) => `${i ? '<div class="pmsep"></div>' : ''}<button class="pmap" data-pmap aria-label="Show ${esc(s.name)} on the map"><svg viewBox="${VX(p)} ${VY(p)} ${vw} ${vh}" preserveAspectRatio="xMidYMid slice"><image href="${imgSrc(p.floor)}" x="0" y="0" width="${W}" height="${H}" style="filter:saturate(.12) sepia(.05) hue-rotate(40deg) brightness(1.05) contrast(.9)"/>${VECTOR_LAYERS && fl(p.floor).labels ? `<image href="${fl(p.floor).labels}" x="0" y="0" width="${W}" height="${H}"/>` : ''}${destPin(p.x, p.y, 1.6)}</svg><span class="go">Show on map</span></button>
   <div class="ploc">${esc(fl(p.floor).name)}<small>Near ${nearOf(p).slice(0, 2).map(n => esc(n.x.name)).join(' and ')}</small></div>`).join('')}</section>`;
  if (r && r.hours) {
    const day = st ? st.day : '';
    h += `<section class="pcard"><h2>Opening hours${REV.sample ? '<span class="tag">Sample data</span>' : ''}</h2><ul class="hrs">${r.hours.map(l => { const [d, t] = l.split(': '); return `<li class="${d === day ? 'today' : ''}"><span>${esc(d)}</span><span>${esc(t)}</span></li>`; }).join('')}</ul></section>`;
  }
  if (like.length) h += `<section class="pcard"><h2>More ${esc(grp.name.toLowerCase())} nearby</h2><div class="near">${like.map(x => `<button data-store="${x.id}">${logo(x)}${esc(x.name)}<small>${esc(flS(x))}</small></button>`).join('')}</div></section>`;
  if (r && !s.soon) h += `<section class="pcard" id="previews">${reviewsHTML(r)}</section>`;
  if (REPORT) h += `<section class="pcard prpt">${reportLink(s, 'Report an issue', `Wrong details for ${s.name}? Let us know.`)}</section>`;
  $('#prof').innerHTML = h;
  $('#pact').innerHTML = `<button class="btn p" data-pgo>${isFrom ? 'Show on map' : s.soon ? 'Show me where' : 'Take me there'}</button><button class="btn" data-phere ${isFrom ? 'disabled' : ''}>I'm in front of it</button>`;
}
$('#prof').addEventListener('scroll', e => e.target.classList.toggle('scrolled', e.target.scrollTop > 120), {passive: true});
$('#prof').addEventListener('click', e => {
  if (e.target.closest('[data-pback]')) closeProf();
  if (e.target.closest('[data-here]')) { askChangeFrom(); return; }
  const rt = e.target.closest('[data-rat]'); if (rt) { ratOpen = !ratOpen; rt.setAttribute('aria-expanded', ratOpen); $('#psrcs').classList.toggle('open', ratOpen); }
  if (e.target.closest('[data-rvload]')) loadStoreReviews();
  const f = e.target.closest('[data-rvf]'); if (f) { rvf = f.dataset.rvf; const y = $('#prof').scrollTop; renderProf(); $('#prof').scrollTop = y; }
  if (e.target.closest('[data-pmap]')) { const s = profS; closeProf(); to = from && from.id === s.id ? null : s; if (!from) to = s; compute(); show('map'); }
});
$('#pact').onclick = e => {
  const s = profS; if (!s) return;
  if (e.target.closest('[data-pgo]')) { closeProf(); if (from && from.id === s.id) { to = null; compute(); show('map'); return; } if (offerPrev() && main(prevTo).id !== main(s).id) { askPrev(s); return; } to = s; if (!from) { pending = true; mode = 'from'; q.value = ''; show('search'); setTimeout(() => q.focus(), 30); return; } compute(); show('map'); }
  if (e.target.closest('[data-phere]')) { closeProf(); setFrom(s); }
};
addEventListener('keydown', e => { if (e.key === 'Escape' && profS) closeProf(); });
/* ---------- after a route A→B, the next search offers B as the new starting point ---------- */
// prevTo is the last route's destination; it stays on offer until the person answers or picks a start themselves
const offerPrev = () => prevTo && from && main(prevTo).id !== main(from).id && !changing && !pending ? prevTo : null;
function usePrev() { from = prevTo; prevTo = null; if (to && main(to).id === main(from).id) to = null; compute(); }
function askPrev(dest) {
  const b = prevTo;
  $('#det').innerHTML = `<span class="grab"></span><div class="dh">${logo(b)}<span><b>Made it to ${esc(b.name)}?</b><small>${esc(fl(b.floor).name)}</small></span></div>
   <p class="chq">Start the route to ${esc(dest.name)} from ${esc(b.name)}, or from ${esc(from.name)} where you began?</p>
   <div class="acts"><button class="btn p" data-prevyes="${dest.id}">Start from ${esc(b.name)}</button><button class="btn" data-prevno="${dest.id}">From ${esc(from.name)}</button></div>
   <p class="alt"><button class="lnk sub" data-prevelse="${dest.id}">Somewhere else? Search for where you are</button></p>`;
  $('#det').classList.add('on'); $('#scrim').classList.add('on');
  setTimeout(() => $('#det [data-prevyes]').focus(), 60);
}
function routeMins(s) { const r = bestRoute(from, s, {}); return r ? `About ${r.minutes} min walk` : ''; }
function closeDet() { $('#det').classList.remove('on'); $('#scrim').classList.remove('on'); }
$('#scrim').onclick = closeDet;
$('#det').onclick = e => {
  if (e.target.closest('[data-goto]')) { closeDet(); if (from && from.id === detS.id) { to = null; compute(); show('map'); return; } to = detS; if (!from) { pending = true; mode = 'from'; q.value = ''; show('search'); setTimeout(() => q.focus(), 30); return; } compute(); show('map'); }
  if (e.target.closest('[data-imhere]')) { closeDet(); setFrom(detS); }
  if (e.target.closest('[data-chgfrom]')) { closeDet(); startChangeFrom(); }
  if (e.target.closest('[data-keep]')) closeDet();
  const pe = e.target.closest('[data-prevelse]'); if (pe) { closeDet(); prevTo = null; to = main(D.stores.find(s => s.id === pe.dataset.prevelse)); startChangeFrom(); return; }
  const py = e.target.closest('[data-prevyes]'), pn = e.target.closest('[data-prevno]');
  if (py || pn) { closeDet(); if (py) usePrev(); else prevTo = null; to = main(D.stores.find(s => s.id === (py || pn).dataset[py ? 'prevyes' : 'prevno'])); compute(); show('map'); }
};
// "You are here" (map pin, store page chip, map card): confirm, then pick a new origin in search
function askChangeFrom() {
  if (!from) { startChangeFrom(); return; }
  $('#det').innerHTML = `<span class="grab"></span><div class="dh">${logo(from)}<span><b>You're at ${esc(from.name)}</b><small>${esc(fl(from.floor).name)}</small></span></div>
   <p class="chq">Starting somewhere else? Pick the store in front of you${to ? ` and we'll redo the route to ${esc(to.name)}` : ''}.</p>
   <div class="acts"><button class="btn p" data-chgfrom>Change starting point</button><button class="btn" data-keep>Keep it</button></div>`;
  $('#det').classList.add('on'); $('#scrim').classList.add('on');
  setTimeout(() => $('#det [data-chgfrom]').focus(), 60);
}
function startChangeFrom() {
  if (profS) closeProf();
  changing = true; pending = !!to; mode = 'from'; q.value = ''; show('search'); setTimeout(() => q.focus(), 30);
}
function setFrom(s) {
  from = s; mode = 'to'; q.value = ''; prevTo = null;
  if (to && to.id === s.id) to = null;
  compute();
  if (changing) { changing = false; pending = false; show('map'); return; }
  if (pending && to) { pending = false; show('map'); } else if (cur === 'search') show('stores'); else renderHome();
}
document.addEventListener('click', e => {
  const t = e.target;
  const st = t.closest('[data-store]'); if (st) { openStore(st.dataset.store); return; }
  const lb = t.closest('[data-layout]'); if (lb) { layout = lb.dataset.layout; mem.set('layout', layout); if (cur === 'search') renderSearch(); else renderNest(); return; }
  if (t.closest('[data-group]')) { nest = {group: t.closest('[data-group]').dataset.group}; nestFloor = null; renderNest(); return; }
  if (t.closest('[data-flr]')) { nest = {floor: t.closest('[data-flr]').dataset.flr}; nestFloor = null; renderNest(); return; }
  if (t.closest('[data-back]')) { nest = null; renderNest(); return; }
  const sb = t.closest('[data-sub]'); if (sb) { nest.cat = sb.dataset.sub === 'all' ? null : sb.dataset.sub; renderNest(); return; }
  const fs = t.closest('[data-fsort]'); if (fs) { fsort = fs.dataset.fsort; mem.set('fsort', fsort); const y = $('#vStores').scrollTop; renderNest(); $('#vStores').scrollTop = y; return; }
  const nf = t.closest('[data-nf]'); if (nf) { nestFloor = nf.dataset.nf === 'all' ? null : nf.dataset.nf; renderNest(); return; }
  if (t.closest('[data-useprev]')) { usePrev(); renderSearch(); return; }
  if (t.closest('[data-elseprev]')) { prevTo = null; startChangeFrom(); return; }
  if (t.closest('[data-keepprev]')) { prevTo = null; renderSearch(); return; }
  if (t.closest('[data-keepfrom]')) { changing = false; pending = false; mode = 'to'; show('map'); return; }
  if (t.closest('[data-setfrom]')) { mode = 'from'; q.value = ''; show('search'); setTimeout(() => q.focus(), 30); return; }
  if (t.closest('[data-scan]')) { $('#qrFile').click(); return; }
});

/* ---------- map ---------- */
const A = f => fl(f).align;
const toB = (f, x, y) => { const [a, b, tx, ty] = A(f); return {x: a * x - b * y + tx, y: b * x + a * y + ty}; };
const fromB = (f, X, Y) => { const [a, b, tx, ty] = A(f), d = a * a + b * b, u = X - tx, v = Y - ty; return {x: (a * u + b * v) / d, y: (-b * u + a * v) / d}; };
const boxB = (f, bx) => { const c = [toB(f, bx.x0, bx.y0), toB(f, bx.x1, bx.y0), toB(f, bx.x0, bx.y1), toB(f, bx.x1, bx.y1)]; return {x0: Math.min(...c.map(p => p.x)), y0: Math.min(...c.map(p => p.y)), x1: Math.max(...c.map(p => p.x)), y1: Math.max(...c.map(p => p.y))}; };
function stack(f) {
  const order = D.floors.map(x => x.id), i = order.indexOf(f);
  $$('#map .lyr').forEach(l => { const j = order.indexOf(l.dataset.l); l.classList.toggle('cur', j === i); l.classList.toggle('below', j < i); l.classList.toggle('above', j > i); });
}
function pivot(prev, f) {
  let st = R && R.steps.find(s => (s.kind === 'escalator' || s.kind === 'elevator') && ((s.f === prev && s.to === f) || (s.f === f && s.to === prev)));
  const b = base();
  if (!st || !view.ready) return {x: b.w / 2, y: b.h / 2};
  const P = toB(st.f, st.x, st.y);
  return {x: view.x + P.x * view.k, y: view.y + P.y * view.k};
}
function setFloor(f, fit) {
  const prev = floor; floor = f;
  if (prev !== f) { const o = pivot(prev, f); map.style.setProperty('--ox', o.x + 'px'); map.style.setProperty('--oy', o.y + 'px'); }
  stack(f);
  if (prev !== f && cur === 'map') { const fe = $('#flash'), up = D.floors.findIndex(x => x.id === f) > D.floors.findIndex(x => x.id === prev); fe.innerHTML = `${esc(fl(f).name)}<small>${up ? 'Going up' : 'Going down'}</small>`; fe.classList.add('on'); clearTimeout(setFloor.t); setFloor.t = setTimeout(() => fe.classList.remove('on'), 1300); }
  $$('#floors button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
  $('#floorname').textContent = fl(f).name;
  if (R) renderCard();
  draw();
  if (fit) fitTo(boxB(f, routeBox(f) || (from && from.floor === f && !R ? {x0: from.x - 300, y0: from.y - 200, x1: from.x + 300, y1: from.y + 200} : {x0: 0, y0: 0, x1: W, y1: H})));
}
function draw() {
  if (!D) return;
  D.floors.forEach(F => { const g = map.querySelector(`[data-l="${F.id}"] .al .dy`); if (g) g.innerHTML = floorHTML(F.id); });
  $$('#map .unit.dest').forEach(u => u.classList.remove('dest'));
  if (to) spots(to).forEach(p => { const u = map.querySelector(`.unit[data-unit="${p.id}"]`); if (u) u.classList.add('dest'); });
  apply();
}
/* ---------- static vector layers: plan, store shapes, lifts / escalators / stairs, labels ---------- */
// Vector layers (store shapes, lift/escalator/stair symbols, label overlay) are off until the shapes are clean.
// Turn them back on here, or add ?vector=1 to the URL to preview them. Vector plans stay in floors.json as "vector".
const VECTOR_LAYERS = /[?&]vector=1\b/.test(location.search);
const PLAN_FX = 'filter:saturate(.12) sepia(.05) hue-rotate(40deg) brightness(1.05) contrast(.9)';
function escHTML(e) {
  const L = e.len, w = e.wid, x0 = -L / 2, y0 = -w / 2;
  let h = `<g class="esc" transform="translate(${e.cx} ${e.cy}) rotate(${e.ang})"><rect class="eb" x="${x0}" y="${y0}" width="${L}" height="${w}" rx="${w * .18}"/>`;
  const lanes = e.lanes && e.lanes.length ? e.lanes : [{dir: 1, go: 'up'}], lw = w / lanes.length;
  lanes.forEach((ln, i) => {
    const ya = y0 + i * lw, yc = ya + lw / 2, pad = lw * .14;
    let st = '';
    for (let x = x0 + 3; x < L / 2 - 2.5; x += 2.2) st += `M${x.toFixed(2)} ${(ya + pad).toFixed(2)}V${(ya + lw - pad).toFixed(2)}`;
    h += `<path class="es" d="${st}"/>`;
    const a = lw * .24, n = Math.max(2, Math.round(L / 22));
    for (let j = 0; j < n; j++) {
      const cx = x0 + L * (j + .5) / n, d = ln.dir < 0 ? -1 : 1;
      h += `<path class="ea ${ln.go === 'down' ? 'dn' : 'up'}" d="M${(cx - d * a * .6).toFixed(2)} ${(yc - a).toFixed(2)}L${(cx + d * a * .6).toFixed(2)} ${yc.toFixed(2)}L${(cx - d * a * .6).toFixed(2)} ${(yc + a).toFixed(2)}"/>`;
    }
    if (i) h += `<path class="ed" d="M${x0 + 1} ${ya}H${L / 2 - 1}"/>`;
  });
  return h + '</g>';
}
function stairHTML(s) {
  // spiral stair: full ring of radial treads round a newel post, with an arrow showing the climb
  const r = s.r + 1.5, r0 = r * .36, rm = (r + r0) / 2, P = (a, rr) => `${(rr * Math.cos(a)).toFixed(2)} ${(rr * Math.sin(a)).toFixed(2)}`;
  let t = '';
  for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; t += `M${P(a, r0)}L${P(a, r)}`; }
  const a0 = (s.gap || 0) * Math.PI / 180 + .5, a1 = a0 + 4.6, ah = a1 + .25;
  return `<g class="stair" transform="translate(${s.cx} ${s.cy})"><circle class="sb" r="${r}"/><circle class="sb" r="${r0}"/><path class="ss" d="${t}"/><circle class="sp" r="${r0 * .55}"/>`
    + `<path class="sa" d="M${P(a0, rm)}A${rm} ${rm} 0 1 1 ${P(a1, rm)}"/><path class="sh" d="M${P(a1 - .12, rm - r * .16)}L${P(ah, rm)}L${P(a1 - .12, rm + r * .16)}Z"/></g>`;
}
function liftHTML(t) {
  const m = Math.min(t.w, t.h), a = m * .2;
  return `<g class="lift" transform="translate(${t.cx} ${t.cy}) rotate(${t.ang})"><rect class="lb" x="${-t.w / 2}" y="${-t.h / 2}" width="${t.w}" height="${t.h}" rx="${m * .18}"/><g transform="rotate(${-t.ang})"><path class="li" d="M${-a} ${-a * .25}L0 ${-a * 1.35}L${a} ${-a * .25}ZM${-a} ${a * .25}L0 ${a * 1.35}L${a} ${a * .25}Z"/></g></g>`;
}
function entHTML(e) {
  // entrance: a bar across the doorway with a chevron pointing into the mall
  const w = e.w, a = Math.max(4, w * .22);
  return `<g class="ent" transform="translate(${e.x} ${e.y}) rotate(${e.ang})"><path class="nb" d="M${-w / 2} 0H${w / 2}"/><path class="na" d="M${-a} ${a * .2}L0 ${a * 1.2}L${a} ${a * .2}"/></g>`;
}
function staticHTML(f) {
  const F = fl(f), U = (D.units || {})[f] || [], X = (D.features || {})[f] || {}, sn = id => { const s = D.stores.find(x => x.id === id); return s ? esc(s.name) : ''; };
  let h = `<image style="${PLAN_FX}" href="${VECTOR_LAYERS && F.vector ? F.vector : imgSrc(f)}" x="0" y="0" width="${W}" height="${H}"/>`;
  if (!VECTOR_LAYERS) return h;
  h += `<g class="units">${U.map(u => `<path class="unit" data-unit="${u.id}" d="${u.d}"><title>${sn(u.id)}</title></path>`).join('')}</g>`;
  h += `<g class="feat">${(X.escalators || []).map(escHTML).join('')}${(X.stairs || []).map(stairHTML).join('')}${(X.lifts || []).map(liftHTML).join('')}${(X.entrances || []).map(entHTML).join('')}</g>`;
  if (F.labels) h += `<image class="labels" href="${F.labels}" x="0" y="0" width="${W}" height="${H}"/>`;
  return h;
}
function floorHTML(f) {
  const k = view.k * Math.hypot(A(f)[0], A(f)[1]), s = 1 / Math.sqrt(k);
  let h = '';
  if (R) {
    const sw = 11 * s;
    R.legs.filter(l => l.f === f).forEach(l => {
      const p = l.pts.map(q => q.x.toFixed(1) + ',' + q.y.toFixed(1)).join(' ');
      h += `<polyline class="route-c" points="${p}" stroke-width="${sw + 6 * s}"/><polyline class="route" points="${p}" stroke-width="${sw}"/><polyline class="flow" points="${p}" stroke-width="${sw / 3}" stroke-dasharray="${2 * s} ${18 * s}"/>`;
    });
    R.steps.forEach(st => { if (st.f === f && (st.kind === 'escalator' || st.kind === 'elevator')) h += badge(st.x, st.y, (st.up ? '\u25B2 ' : '\u25BC ') + fl(st.to).short, 'var(--sign)', '#203c30', `data-go="${st.to}"`, s); });
    const a = R.steps[0], z = R.steps[R.steps.length - 1];
    if (a.f === f) h += youPin(a.x, a.y, s);
    if (z.f === f) h += destPin(z.x, z.y, s);
    const c = R.steps[stepIx];
    if (adv && c && c.f === f && c.kind !== 'start' && c.kind !== 'end') h += `<circle cx="${c.x}" cy="${c.y}" r="${20 * s}" fill="none" stroke="var(--ink)" stroke-width="${4 * s}"/>`;
  } else {
    if (from && from.floor === f) h += youPin(from.x, from.y, s);
    if (to) spots(to).filter(p => p.floor === f).forEach(p => { h += destPin(p.x, p.y, s); });
  }
  return h;
}
function badge(x, y, t, bg, fg, attr, s) {
  const w = (t.length * 11 + 22) * s, hh = 32 * s;
  return `<g ${attr} style="cursor:pointer"><rect x="${x - w / 2}" y="${y - hh - 16 * s}" width="${w}" height="${hh}" rx="${hh / 2}" fill="${bg}"/><text x="${x}" y="${y - 16 * s - hh / 2 + 6 * s}" text-anchor="middle" font-size="${17 * s}" fill="${fg}">${esc(t)}</text></g>`;
}
function youPin(x, y, s) { return `<circle cx="${x}" cy="${y}" r="${22 * s}" fill="var(--you)" opacity=".18"/><circle cx="${x}" cy="${y}" r="${11 * s}" fill="var(--you)" stroke="var(--bg)" stroke-width="${4 * s}"/>` + badge(x, y - 6 * s, 'You are here', 'var(--you)', '#f8f7f3', 'data-here', s); }
function destPin(x, y, s) { return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 C-6 -14 -18 -22 -18 -34 A18 18 0 1 1 18 -34 C18 -22 6 -14 0 0Z" fill="var(--route)" stroke="#f8f7f3" stroke-width="3"/><circle cx="0" cy="-34" r="7" fill="#fff"/></g>`; }
function apply() { const t = `translate(${view.x} ${view.y}) scale(${view.k})`; $$('#map .vp').forEach(g => g.setAttribute('transform', t)); }
function base() { const r = map.getBoundingClientRect(); return {w: r.width, h: r.height, r}; }
function obstruct() {
  const b = base(), c = mcard.getBoundingClientRect(), d = $('.dock').getBoundingClientRect();
  const top = 70;
  if (innerWidth >= 900) return {left: mcard.childElementCount ? c.right + 8 : 0, right: 64, top, bottom: b.h - d.top + 8};
  const lowest = mcard.childElementCount ? c.top : d.top;
  return {left: 0, right: 60, top, bottom: Math.max(0, b.r.bottom - lowest + 8)};
}
function fitTo(bx) {
  const b = base(), o = obstruct(), pad = 28;
  const aw = b.w - o.left - o.right - pad * 2, ah = b.h - o.top - o.bottom - pad * 2;
  const bw = Math.max(bx.x1 - bx.x0, 200), bh = Math.max(bx.y1 - bx.y0, 150);
  const k = Math.max(0.15, Math.min(4, Math.min(aw / bw, ah / bh)));
  glide({k, x: o.left + pad + (aw - bw * k) / 2 - (bx.x0 - (bw - (bx.x1 - bx.x0)) / 2) * k, y: o.top + pad + (ah - bh * k) / 2 - (bx.y0 - (bh - (bx.y1 - bx.y0)) / 2) * k});
}
// camera glides to its new framing in step with the floor change, instead of jumping
function glide(t) {
  cancelAnimationFrame(glide.r);
  const s0 = {...view}, t0 = performance.now(), dur = matchMedia('(prefers-reduced-motion: reduce)').matches || !s0.ready ? 0 : 1000;
  view.ready = true;
  const ease = u => 1 - Math.pow(1 - u, 3);
  const step = now => {
    const u = dur ? Math.min(1, (now - t0) / dur) : 1, e = ease(u);
    // zoom in log space so scale changes feel even
    view.k = Math.exp(Math.log(s0.k) + (Math.log(t.k) - Math.log(s0.k)) * e);
    view.x = s0.x + (t.x - s0.x) * e; view.y = s0.y + (t.y - s0.y) * e;
    if (u < 1) { apply(); glide.r = requestAnimationFrame(step); } else draw();
  };
  if (dur) { draw(); glide.r = requestAnimationFrame(step); clearTimeout(glide.f); glide.f = setTimeout(() => { if (view.k !== t.k) { cancelAnimationFrame(glide.r); step(t0 + dur); } }, dur + 150); } else step(t0);
}
function zoomAt(f, cx, cy) {
  const nk = Math.max(0.15, Math.min(6, view.k * f)); f = nk / view.k;
  view.x = cx - (cx - view.x) * f; view.y = cy - (cy - view.y) * f; view.k = nk;
  apply(); clearTimeout(zoomAt.t); zoomAt.t = setTimeout(draw, 120);
}
const pts = new Map(); let last = null, moved = 0;
map.addEventListener('pointerdown', e => { cancelAnimationFrame(glide.r); map.setPointerCapture(e.pointerId); pts.set(e.pointerId, {x: e.clientX, y: e.clientY}); moved = 0; last = null; });
map.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return;
  const p = pts.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y;
  if (pts.size === 1) { view.x += dx; view.y += dy; moved += Math.abs(dx) + Math.abs(dy); apply(); }
  pts.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), r = base().r; if (last) zoomAt(d / last, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); last = d; moved += 10; }
});
map.addEventListener('pointerup', e => { if (pts.size === 1 && moved < 6) tapAt(e); pts.delete(e.pointerId); last = null; });
map.addEventListener('pointerover', e => { const u = e.target.closest && e.target.closest('.unit'); if (u && u.nextSibling) u.parentNode.appendChild(u); });
map.addEventListener('pointercancel', e => { pts.delete(e.pointerId); last = null; });
map.addEventListener('wheel', e => { e.preventDefault(); const r = base().r; zoomAt(Math.exp(-e.deltaY / 400), e.clientX - r.left, e.clientY - r.top); }, {passive: false});
$('#zin').onclick = () => { const b = base(); zoomAt(1.4, b.w / 2, b.h / 2); };
$('#zout').onclick = () => { const b = base(); zoomAt(1 / 1.4, b.w / 2, b.h / 2); };
$('#zfit').onclick = () => setFloor(floor, true);
$('#floors').onclick = e => { const b = e.target.closest('[data-f]'); if (b) setFloor(b.dataset.f, true); };
addEventListener('resize', () => { clearTimeout(fitTo.t); fitTo.t = setTimeout(() => { if (cur === 'map') setFloor(floor, true); }, 150); });
function tapAt(e) {
  const t = document.elementFromPoint(e.clientX, e.clientY), g = t && t.closest('[data-go]');
  if (g) { setFloor(g.dataset.go, true); return; }
  if (t && t.closest('[data-here]')) { askChangeFrom(); return; }
  const r = base().r, P = fromB(floor, (e.clientX - r.left - view.x) / view.k, (e.clientY - r.top - view.y) / view.k), mx = P.x, my = P.y, kk = view.k * Math.hypot(A(floor)[0], A(floor)[1]);
  if (from && from.floor === floor && Math.hypot(from.x - mx, from.y - my) * kk < 22) { askChangeFrom(); return; }
  const u = t && t.closest('[data-unit]');
  if (u) { openStore(u.dataset.unit); return; }
  let best = null;
  D.stores.filter(s => s.floor === floor).forEach(s => { const d = Math.hypot(s.x - mx, s.y - my) * kk; if (d < 30 && (!best || d < best.d)) best = {s, d}; });
  if (best) openStore(best.s.id);
}

/* ---------- route + map card ---------- */
const ICON = {
  left: I('<path d="M17 20v-7a4 4 0 0 0-4-4H5"/><path d="M9 5 5 9l4 4"/>'), right: I('<path d="M7 20v-7a4 4 0 0 1 4-4h8"/><path d="m15 5 4 4-4 4"/>'),
  straight: I('<path d="M12 20V5"/><path d="m7 10 5-5 5 5"/>'), start: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" fill="currentColor"/></svg>',
  end: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 22s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12Zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/></svg>',
  escalator: I('<path d="M3 19h4l9-11h5"/><path d="M3 15h2l9-11"/>'), elevator: I('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="m9 9 3-3 3 3M9 15l3 3 3-3"/>')
};
ICON['arrive-floor'] = ICON.straight;
function compute() {
  R = null; stepIx = 0;
  if (from && to && main(from).id !== main(to).id) R = bestRoute(from, to, { prefer: preferLift ? 'elevator' : 'escalator' });
  if (R) prevTo = main(to);
  $$('#floors button').forEach(b => b.classList.toggle('on-route', !!R && R.floors.includes(b.dataset.f)));
  if (R) floor = R.steps[0].f; else if (from) floor = from.floor;
  if (cur === 'map') { renderCard(); setFloor(floor, true); }
}
function renderCard() {
  let h = '';
  if (qrMsg === 'bad') h += `<p class="hint" style="margin:0 0 8px"><b>That QR code isn't one of ours.</b> Scan the code on a store's sign, or set where you are by name.</p>`;
  if (R) {
    h += `<div class="trip"><button class="tripbtn" data-store="${to.id}"><span class="dot from"></span><span class="tn">${esc(from.name)}</span><span class="arr">→</span><span class="dot to"></span><span class="tn">${esc(to.name)}</span></button><button class="endr" data-end aria-label="End route">×</button></div>`;
    h += `<div class="sumrow"><span class="sum"><b>${R.minutes} min</b><span>${R.metres} m</span></span><div class="journey">${R.legs.map((l, i) => (i ? `<span class="via" title="${esc(l.enter.conn.name)}">${ICON[l.enter.conn.type]}</span>` : '') + `<button class="fp" data-fp="${l.f}" aria-current="${l.f === floor}">${esc(fl(l.f).short)}</button>`).join('')}</div></div>`;
    const nx = R.steps.find(s => (s.kind === 'escalator' || s.kind === 'elevator') && s.f === floor);
    h += `<p class="hint">${nx ? `Follow the line to the green tag, then take the ${esc(nx.kind)} ${nx.up ? 'up' : 'down'} to ${esc(fl(nx.to).short)}.` : `Follow the line to ${esc(to.name)}.`}</p>`;
    h += `<div class="prefrow"><button class="chip lift" id="sf" role="switch" aria-checked="${preferLift}" aria-pressed="${preferLift}">${ICON.elevator}Prefer elevator</button><small>${preferLift ? 'For strollers and wheelchairs' : 'Using escalators'}</small></div>`;
    if (R.preferFailed) h += `<p class="hint">${preferLift ? 'No elevator reaches this part of the mall, so this route uses an escalator.' : 'No escalator connects these floors here, so this route uses an elevator.'}</p>`;
    h += `<button class="adv" id="adv" aria-expanded="${adv}">${adv ? 'Hide' : 'Show'} step-by-step<span>${adv ? '−' : '+'}</span></button>`;
    if (adv) {
      h += `<ol class="steps">${R.steps.map((s, i) => `<li data-step="${i}" aria-current="${i === stepIx}"><span class="ic ${s.kind === 'escalator' || s.kind === 'elevator' ? 'lv' : s.kind === 'end' ? 'end' : ''}">${ICON[s.kind] || ICON.straight}</span><span><span class="t">${esc(s.text)}</span><br><span class="s">${esc(s.sub)}</span></span></li>`).join('')}</ol>`;
    }
  } else if (from) {
    h += `<div class="here"><span class="dot from"></span><span class="tx"><b>${qrMsg && qrMsg.id === from.id ? 'Scanned: you’re at ' : 'You’re at '}${esc(from.name)}</b><small>${esc(fl(from.floor).name)}. Where would you like to go? <button class="lnk" data-here>Not here?</button></small></span><button class="btn p" data-findto>Find a store</button></div>`;
  } else {
    h += `<div class="here"><span class="tx"><b>Where are you now?</b><small>Pick the store in front of you to start.</small></span><button class="btn p" data-setfrom>Set</button></div>`;
  }
  mcard.innerHTML = h;
}
mcard.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('#adv')) { adv = !adv; renderCard(); draw(); return; }
  if (t.closest('#sf')) { preferLift = !preferLift; mem.set('preferLift', preferLift); compute(); return; }
  if (t.closest('[data-end]')) { to = null; adv = false; compute(); return; }
  const fp = t.closest('[data-fp]'); if (fp) { setFloor(fp.dataset.fp, true); return; }
  if (t.closest('[data-here]')) { askChangeFrom(); return; }
  if (t.closest('[data-findto]')) { mode = 'to'; show('search'); setTimeout(() => q.focus(), 30); return; }
  const li = t.closest('[data-step]'); if (li) { stepIx = +li.dataset.step; const s = R.steps[stepIx]; if (s.f !== floor) setFloor(s.f, false); const b = base(), o = obstruct(); const P = toB(s.f, s.x, s.y); view.k = Math.max(view.k, 1); view.x = o.left + (b.w - o.left - o.right) / 2 - P.x * view.k; view.y = o.top + (b.h - o.top - o.bottom) / 2 - P.y * view.k; renderCard(); draw(); }
});
function routeBox(f) {
  if (!R) return null;
  const p = R.legs.filter(l => l.f === f).flatMap(l => l.pts); if (!p.length) return null;
  const xs = p.map(q => q.x), ys = p.map(q => q.y);
  return {x0: Math.min(...xs) - 60, y0: Math.min(...ys) - 90, x1: Math.max(...xs) + 60, y1: Math.max(...ys) + 40};
}

/* ---------- QR entry: #at-<store id> sets where you are ---------- */
function fromHash() {
  const h = location.hash.slice(1), m = h.match(/^at-([A-Z0-9]+-\d+)$/);
  if (m) { const s = D.stores.find(x => x.id === m[1]); if (s) { from = s; to = null; prevTo = null; qrMsg = s; compute(); show('map'); } return; }
  demo(h);
}
$('#qrFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return; e.target.value = '';
  try {
    if (!window.jsQR) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
    const img = await createImageBitmap(f), c = document.createElement('canvas'), k = Math.min(1, 1200 / Math.max(img.width, img.height));
    c.width = img.width * k; c.height = img.height * k; const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height);
    const res = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height), m = res && res.data.match(/at-([A-Z0-9]+-\d+)/);
    if (m && D.stores.find(s => s.id === m[1])) { location.hash = 'at-' + m[1]; fromHash(); } else { qrMsg = 'bad'; show('map'); }
  } catch (err) { qrMsg = 'bad'; show('map'); }
});
// preset states for the proposal's phone frames
function demo(h) {
  const U = byName('Uniqlo'), X = byName('IMAX');
  if (h === 'demo-stores') { from = U; to = null; compute(); show('stores'); }
  if (h === 'demo-floorcat') { from = U; nest = {floor: 'L1'}; fsort = 'cat'; layout = 'list'; show('stores'); }
  if (h === 'demo-soon') { from = U; to = null; compute(); show('stores'); setTimeout(() => { $('#vStores').scrollTop = 360; }, 300); }
  if (h === 'demo-soonsearch') { from = U; mode = 'to'; layout = 'list'; show('search'); q.value = 'coming soon'; renderSearch(); }
  if (h === 'demo-soonprof') { from = U; to = null; compute(); show('stores'); openStore('L1-901'); }
  if (h === 'demo-cat') { from = U; nest = {group: 'food'}; show('stores'); }
  if (h === 'demo-search') { from = U; mode = 'to'; layout = 'grid'; show('search'); q.value = 'co'; renderSearch(); }
  if (h === 'demo-list') { from = U; mode = 'to'; layout = 'list'; sfilter = 'coffee'; show('search'); }
  if (h === 'demo-profile') { from = U; to = null; compute(); show('stores'); openStore(byName('Din Tai Fung').id); }
  if (h === 'demo-reviews') { from = U; to = null; compute(); show('stores'); openStore(byName('Din Tai Fung').id); rvState = 'ready'; renderProf(); setTimeout(() => { const P = $('#prof'); P.scrollTop = $('#previews').offsetTop - 70; P.classList.add('scrolled'); }, 400); }
  if (h === 'demo-detail') { from = U; to = null; compute(); show('stores'); openStore(byName('Din Tai Fung').id); }
  if (h === 'demo-route') { from = U; to = X; compute(); show('map'); }
  if (h === 'demo-trans') { from = U; to = X; compute(); show('map'); setTimeout(() => setFloor('L3', true), 1200); }
  const mid = h.match(/^demo-mid(\d+)$/);
  if (mid) { from = U; to = X; compute(); show('map'); setTimeout(() => { setFloor('L3', false); const p = +mid[1] / 100; const L = l => map.querySelector('[data-l="' + l + '"]'); $$('#map .lyr').forEach(l => l.style.transition = 'none'); L('L1').style.cssText += ';opacity:' + Math.min(1, 1.6 * (1 - p)) + ';transform:scale(' + (1 - .03 * p) + ')'; L('L3').style.cssText += ';opacity:' + Math.min(1, 1.6 * p) + ';transform:scale(' + (1 + .03 * (1 - p)) + ')'; $('#flash').classList.add('on'); }, 300); }
  if (h === 'demo-steps') { from = U; to = X; adv = true; compute(); show('map'); }
}
}
