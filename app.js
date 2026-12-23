'use strict';
/* Steinwerk 2.0 – LEGO-Sets erfassen, Teile abhaken, Anleitungen finden, Geräte abgleichen */
(() => {
const VERSION = '2.1';
const RB = 'https://rebrickable.com/api/v3/lego';
const S = { key: '', sets: {}, themes: {}, tomb: {}, gh: '', gist: '', lastSync: 0 };
const UI = { view: 'sets', key: 'sets', lastTab: 'sets', cur: null, dtab: 'parts', scroll: {},
  filt: { q: '', st: '', sort: 'near' }, pf: { q: '', miss: false, spare: false, sort: 'color' },
  sq: '', mscope: 'open', mItems: [], searchRes: [], sheet: false,
  photo: { mode: 'parts', busy: false, res: null, err: '', prev: '' } };
let db = null, SV = 0; // SV: Strukturversion für den Teile-Index
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fmt = n => (+n || 0).toLocaleString('de-DE');
const enc = encodeURIComponent;

/* ---------- Symbole ---------- */
const sv = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const I = {
  brick: sv('<path d="M3 10h18v8.5A1.5 1.5 0 0 1 19.5 20h-15A1.5 1.5 0 0 1 3 18.5z"/><rect x="5.5" y="6" width="4.5" height="4" rx="1"/><rect x="14" y="6" width="4.5" height="4" rx="1"/>'),
  camera: sv('<path d="M3.5 8.5a2 2 0 0 1 2-2h2.2l1.6-2.2h5.4l1.6 2.2h2.2a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.7"/>'),
  search: sv('<circle cx="10.5" cy="10.5" r="6.2"/><path d="m15.2 15.2 5 5"/>'),
  list: sv('<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.5" cy="6.5" r=".9"/><circle cx="4.5" cy="12" r=".9"/><circle cx="4.5" cy="17.5" r=".9"/>'),
  gear: sv('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  plus: sv('<path d="M12 5v14M5 12h14"/>'),
  back: sv('<path d="M15 5l-7 7 7 7"/>'),
  chevd: sv('<path d="M7 10l5 5 5-5"/>'),
  check: sv('<path d="M6 12.5l4 4 8-9"/>'),
  cloud: sv('<path d="M7 18.5h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.4 10.6 3.9 3.9 0 0 0 7 18.5z"/>'),
  book: sv('<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM13 4h5.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H13z"/>'),
  link: sv('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  key: sv('<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2 2M14 9l1.5 1.5"/>'),
  lock: sv('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  down: sv('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
  up: sv('<path d="M12 15V4M7 9l5-5 5 5M5 20h14"/>'),
  reload: sv('<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/>'),
  globe: sv('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5z"/>'),
  info: sv('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>'),
  phone: sv('<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>'),
  checks: sv('<path d="M4 12.5l3.5 3.5L14 9M11 15.5l1 1L20 8"/>'),
};
const chev = '<svg class="chev" viewBox="0 0 8 14" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ico = (i, c) => `<span class="ico" style="--c:${c}">${I[i]}</span>`;

/* ---------- Bilder (Vorschaubilder sparen Datenvolumen) ---------- */
function thumb(u, size) {
  if (!u || !/cdn\.rebrickable\.com\/media\//.test(u) || /\/thumbs\//.test(u)) return u;
  const ext = /\.png($|\?)/i.test(u) ? 'png' : 'jpg';
  return u.replace('/media/', '/media/thumbs/') + `/${size}p.${ext}`;
}
const img = (u, size = '250x250') => u ? `<img src="${esc(thumb(u, size))}" data-full="${esc(u)}" alt="" loading="lazy" decoding="async">` : '<span class="noimg"></span>';
document.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && t.dataset.full && t.src !== t.dataset.full) t.src = t.dataset.full; }, true);
const dot = rgb => `<span class="dot" style="background:#${esc(rgb)}"></span>`;

/* ---------- Speicher (IndexedDB) ---------- */
function openDB() { return new Promise(res => { try { const r = indexedDB.open('steinwerk', 1); r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('sets', { keyPath: 'set_num' }); d.createObjectStore('meta'); }; r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch (e) { res(null); } }); }
const reqP = r => new Promise(res => { r.onsuccess = () => res(r.result); r.onerror = () => res(undefined); });
const getAll = () => db ? reqP(db.transaction('sets').objectStore('sets').getAll()) : Promise.resolve([]);
async function getMetas(keys) { if (!db) return {}; const st = db.transaction('meta').objectStore('meta'); const v = await Promise.all(keys.map(k => reqP(st.get(k)))); return Object.fromEntries(keys.map((k, i) => [k, v[i]])); }
function putMeta(k, v) { if (db) db.transaction('meta', 'readwrite').objectStore('meta').put(v, k); }
function putSet(s) { if (db) db.transaction('sets', 'readwrite').objectStore('sets').put(s); }
function delSet(n) { if (db) db.transaction('sets', 'readwrite').objectStore('sets').delete(n); }
const dirty = new Set(); let svT;
function save(s) { s.u = Math.max(Date.now(), (s.u || 0) + 1); dirty.add(s.set_num); clearTimeout(svT); svT = setTimeout(flush, 400); schedSync(); }
function flush() { if (!db || !dirty.size) { dirty.clear(); return; } const st = db.transaction('sets', 'readwrite').objectStore('sets'); for (const n of dirty) if (S.sets[n]) st.put(S.sets[n]); dirty.clear(); }
addEventListener('pagehide', flush);

/* ---------- Rebrickable-API ---------- */
let queue = Promise.resolve(), last = 0;
function api(path) { const p = queue.then(() => call(path)); queue = p.catch(() => {}); return p; }
async function call(path) {
  if (!S.key) throw new Error('Kein Rebrickable-Schlüssel – bitte unter „Einstellungen“ eintragen.');
  let url = path.startsWith('http') ? path : RB + path;
  if (!/[?&]key=/.test(url)) url += (url.includes('?') ? '&' : '?') + 'key=' + enc(S.key);
  for (let a = 0; a < 4; a++) {
    const w = last + 1050 - Date.now(); if (w > 0) await sleep(w); last = Date.now();
    let r; try { r = await fetch(url); } catch (e) { throw new Error('Keine Verbindung zu Rebrickable – Internet prüfen.'); }
    if (r.status === 429) { await sleep(2500 * (a + 1)); continue; }
    if (r.status === 404) throw new Error('nicht gefunden');
    if (r.status === 401 || r.status === 403) throw new Error('Rebrickable-Schlüssel ungültig');
    if (!r.ok) throw new Error('Serverfehler ' + r.status);
    return r.json();
  }
  throw new Error('Zu viele Anfragen – bitte kurz warten.');
}
function norm(raw) { let s = String(raw).trim().replace(/\s+/g, ''); if (!s) return ''; if (!/-\d+$/.test(s)) s += '-1'; return s; }
async function fetchSet(num) {
  const e = enc(num);
  const s = await api(`/sets/${e}/`);
  const rows = []; let url = `/sets/${e}/parts/?page_size=1000&inc_minifig_parts=1`;
  while (url) { const d = await api(url); rows.push(...d.results); url = d.next; }
  let theme = S.themes[s.theme_id];
  if (!theme && s.theme_id) { try { theme = (await api(`/themes/${s.theme_id}/`)).name; S.themes[s.theme_id] = theme; putMeta('themes', S.themes); } catch (_) {} }
  const m = new Map();
  for (const r of rows) {
    const k = r.part.part_num + '|' + r.color.id + '|' + (r.is_spare ? 1 : 0);
    if (m.has(k)) { m.get(k).qty += r.quantity; continue; }
    const ce = r.color.external_ids && r.color.external_ids.BrickLink, pe = r.part.external_ids && r.part.external_ids.BrickLink;
    m.set(k, { k, pn: r.part.part_num, name: r.part.name, img: r.part.part_img_url || '', url: r.part.part_url || '', cid: r.color.id, cname: r.color.name, rgb: r.color.rgb || 'cccccc', qty: r.quantity, spare: !!r.is_spare, blp: pe && pe[0] || '', blc: ce && ce.ext_ids && ce.ext_ids.length ? ce.ext_ids[0] : null });
  }
  return { set_num: s.set_num, name: s.name, year: s.year, num_parts: s.num_parts, img: s.set_img_url || '', url: s.set_url || '', theme: theme || '', parts: [...m.values()] };
}

/* ---------- Abgleich über privaten GitHub-Gist ---------- */
const GF = 'steinwerk-sync.json'; let syncing = false, syncAgain = false, syncT, syncErr = '';
function schedSync() { if (!S.gh) return; clearTimeout(syncT); syncT = setTimeout(() => sync(), 3000); }
const syncText = () => !S.gh ? 'Aus' : syncing ? 'Läuft …' : syncErr ? 'Fehler' : S.lastSync ? new Date(S.lastSync).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'Noch nie';
function syncBadge() {
  const b = $('#syncb'); if (b) b.className = 'nbb syncb ' + (syncing ? 'run' : syncErr ? 'err' : S.lastSync ? 'ok' : '');
  const t = $('#syncst'); if (t) t.textContent = syncText();
  const e = $('#syncerr'); if (e) { e.textContent = syncErr; e.hidden = !syncErr; }
}
async function gh(path, opt = {}) {
  let r; try { r = await fetch('https://api.github.com' + path, { ...opt, cache: 'no-store', headers: { Authorization: 'Bearer ' + S.gh, Accept: 'application/vnd.github+json', ...(opt.body ? { 'Content-Type': 'application/json' } : {}) } }); } catch (_) { throw new Error('GitHub nicht erreichbar – offline?'); }
  if (r.status === 401) throw new Error('GitHub-Schlüssel ungültig oder abgelaufen');
  if (r.status === 403 || r.status === 404) throw new Error('GitHub verweigert den Zugriff – hat der Schlüssel das Recht „gist“?');
  if (!r.ok) throw new Error('GitHub-Fehler ' + r.status); return r.json();
}
async function readRemote(retry) {
  if (!S.gist) { const l = await gh('/gists?per_page=100'); const g = l.find(x => x.files && x.files[GF]); if (g) { S.gist = g.id; putMeta('gist', g.id); } }
  if (!S.gist) { const g = await gh('/gists', { method: 'POST', body: JSON.stringify({ description: 'Steinwerk Sync (nicht löschen)', public: false, files: { [GF]: { content: JSON.stringify({ v: 1, sets: {} }) } } }) }); S.gist = g.id; putMeta('gist', g.id); return { v: 1, sets: {} }; }
  let g; try { g = await gh('/gists/' + S.gist); } catch (e) { if (/verweigert/.test(e.message) && !retry) { S.gist = ''; putMeta('gist', ''); return readRemote(true); } throw e; }
  const f = g.files[GF]; if (!f) return { v: 1, sets: {} };
  let txt = f.content; if (f.truncated) { const r = await fetch(f.raw_url, { cache: 'no-store' }); txt = await r.text(); }
  try { const d = JSON.parse(txt); d.sets = d.sets || {}; return d; } catch (_) { return { v: 1, sets: {} }; }
}
const pick = s => ({ u: s.u || s.added || 1, name: s.name, status: s.status, manual: s.manual, note: s.note, link: s.link, added: s.added, have: s.have });
async function sync(first) {
  if (!S.gh) return; if (syncing) { syncAgain = true; return; }
  syncing = true; syncErr = ''; syncBadge(); let changed = false;
  try {
    flush(); const R = await readRemote(); let dirtyR = false; const toFetch = [];
    const keyU = (await getMetas(['keyU'])).keyU || 0;
    if (R.rb && R.rb.u > keyU && R.rb.key !== S.key) { S.key = R.rb.key; putMeta('key', S.key); putMeta('keyU', R.rb.u); changed = true; }
    else if (S.key && (!R.rb || keyU > R.rb.u)) { R.rb = { key: S.key, u: keyU || Date.now() }; dirtyR = true; }
    const nums = new Set([...Object.keys(R.sets), ...Object.keys(S.sets), ...Object.keys(S.tomb)]);
    for (const n of nums) {
      const r = R.sets[n], l = S.sets[n], lu = l ? (l.u || l.added || 1) : (S.tomb[n] || 0), ru = r ? r.u : 0;
      if (ru > lu) {
        if (r.del) { if (l) { delete S.sets[n]; delSet(n); changed = true; SV++; } S.tomb[n] = ru; }
        else if (l) { Object.assign(l, { status: r.status, manual: r.manual, note: r.note || '', link: r.link || '', have: r.have || {}, u: r.u }); putSet(l); changed = true; }
        else toFetch.push(n);
      } else if (lu > ru) { R.sets[n] = l ? pick(l) : { del: true, u: lu }; dirtyR = true; }
    }
    putMeta('tomb', S.tomb);
    if (dirtyR) { R.v = 1; R.updated = Date.now(); await gh('/gists/' + S.gist, { method: 'PATCH', body: JSON.stringify({ files: { [GF]: { content: JSON.stringify(R) } } }) }); }
    if (changed) rerender();
    if (toFetch.length && S.key) {
      let i = 0;
      for (const n of toFetch) {
        i++; setBusy(`Übernehme Set ${i} von ${toFetch.length} …`); const r = R.sets[n];
        try { const d = await fetchSet(n); const s = { ...d, status: r.status || 'offen', manual: r.manual !== false, note: r.note || '', link: r.link || '', have: r.have || {}, added: r.added || Date.now(), u: r.u }; if (!S.sets[n] || S.sets[n].u < r.u) { S.sets[n] = s; putSet(s); SV++; rerender(); } } catch (e) { toast(n + ': ' + e.message, true); }
      }
      setBusy('');
    }
    S.lastSync = Date.now(); putMeta('lastSync', S.lastSync);
    if (first && toFetch.length) toast(toFetch.length + ' Sets von deinen anderen Geräten übernommen');
  } catch (e) { syncErr = e.message; if (first || UI.view === 'einstellungen') toast('Abgleich: ' + e.message, true); }
  syncing = false; syncBadge();
  if (syncAgain) { syncAgain = false; schedSync(); }
}
addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(); else flush(); });
setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 60000);

/* ---------- Logik ---------- */
const PC = new WeakMap();
function prog(s) {
  const c = PC.get(s); if (c && c.u === s.u && c.h === s.have && c.p === s.parts) return c.v;
  let n = 0, h = 0; for (const p of s.parts) { if (p.spare) continue; n += p.qty; h += Math.min(s.have[p.k] || 0, p.qty); }
  const v = { n, h, pct: n ? Math.floor(h / n * 100) : 0 }; PC.set(s, { u: s.u, h: s.have, p: s.parts, v }); return v;
}
const base = n => n.replace(/-\d+$/, '');
const legoUrl = s => `https://www.lego.com/de-de/service/building-instructions/${enc(base(s.set_num))}`;
const stLabel = { offen: 'Offen', arbeit: 'In Arbeit', komplett: 'Komplett' };
// Suche: „2x4 rot“ findet „Brick 2 x 4“ in „Red“
const DE = { rot: 'red', blau: 'blue', gelb: 'yellow', 'grün': 'green', gruen: 'green', schwarz: 'black', 'weiß': 'white', weiss: 'white', grau: 'gray', hellgrau: 'light bluish gray|light gray', dunkelgrau: 'dark bluish gray|dark gray', braun: 'brown', lila: 'purple', violett: 'purple|violet', rosa: 'pink', pink: 'pink', orange: 'orange', transparent: 'trans', durchsichtig: 'trans', beige: 'tan', silber: 'silver', gold: 'gold',
  stein: 'brick', platte: 'plate', fliese: 'tile', scharnier: 'hinge', rad: 'wheel', reifen: 'tire|tyre', felge: 'wheel', fenster: 'window', 'tür': 'door', tuer: 'door', rund: 'round', 'schräg': 'slope', schraeg: 'slope', dachstein: 'slope', achse: 'axle', zahnrad: 'gear', figur: 'minifig', kopf: 'head', beine: 'legs', bein: 'leg', haare: 'hair', helm: 'helmet', zaun: 'fence', baum: 'tree', pflanze: 'plant', bogen: 'arch', kegel: 'cone', zylinder: 'cylinder', winkel: 'bracket', halter: 'holder|clip', lampe: 'lamp', antenne: 'antenna', grundplatte: 'baseplate', 'säule': 'support|column', 'flügel': 'wing', 'glied': 'link', kette: 'chain', ventil: 'valve' };
function tokens(q) {
  q = String(q || '').toLowerCase().trim(); const t = [];
  q = q.replace(/(\d+)\s*x\s*(\d+)(?:\s*x\s*(\d+))?/g, (m, a, b, c) => { t.push(a + ' x ' + b + (c ? ' x ' + c : '')); return ' '; });
  for (const w of q.split(/\s+/)) if (w) t.push(w); return t;
}
const tokMatch = (pn, hay, tk) => tk.every(w => pn.startsWith(w) || hay.includes(w) || (DE[w] && DE[w].split('|').some(x => hay.includes(x))));
let PIX = null, PIXv = -1;
function partIndex() {
  if (PIX && PIXv === SV) return PIX; PIX = [];
  for (const s of Object.values(S.sets)) for (const x of s.parts) { if (x.spare) continue; PIX.push({ s, x, pn: x.pn.toLowerCase(), hay: (x.name + ' ' + x.cname).toLowerCase() }); }
  PIXv = SV; return PIX;
}

/* ---------- Oberflächen-Helfer ---------- */
function toast(m, err) { const t = $('#hud'); t.textContent = m; t.className = 'hud show' + (err ? ' err' : ''); clearTimeout(t._t); t._t = setTimeout(() => t.className = 'hud' + (err ? ' err' : ''), err ? 5000 : 2600); }
function setBusy(m) { const b = $('#act'); if (!m) { b.hidden = true; return; } b.hidden = false; $('#actt').textContent = m; }
function dl(name, text, type) { const b = new Blob([text], { type }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); }
function ask(title, msg, label) {
  return new Promise(res => {
    const m = $('#modal');
    m.innerHTML = `<div class="ov" data-r="0"></div><div class="as" role="alertdialog" aria-label="${esc(title)}"><div class="asg"><div class="ast"><b>${esc(title)}</b>${esc(msg)}</div><button class="asb red" data-r="1">${esc(label)}</button></div><button class="asb can" data-r="0">Abbrechen</button></div>`;
    m.onclick = e => { const t = e.target.closest('[data-r]'); if (!t) return; m.onclick = null; m.innerHTML = ''; res(t.dataset.r === '1'); };
    $('.asb.can', m).focus();
  });
}
function zoom(src) { if (!src) return; const z = document.createElement('div'); z.className = 'zoom'; z.innerHTML = `<img src="${esc(src)}" alt="">`; z.onclick = () => z.remove(); document.body.append(z); }
const seg = (act, opts, cur) => `<div class="seg" role="group">${opts.map(([k, l]) => `<button data-act="${act}" data-v="${esc(k)}" aria-pressed="${String(cur) === String(k)}">${esc(l)}</button>`).join('')}</div>`;
function segSet(btn) { for (const b of btn.parentElement.children) b.setAttribute('aria-pressed', String(b === btn)); }
const menu = (id, opts, cur, label) => `<label class="menu"><span>${esc(label)}</span> <b>${esc((opts.find(o => o[0] === cur) || opts[0])[1])}</b>${I.chevd}<select id="${id}" aria-label="${esc(label)}">${opts.map(([k, l]) => `<option value="${esc(k)}"${k === cur ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
function nav(t, o = {}) {
  return `<header class="nb${o.large === false ? ' inl' : ''}"><div class="nbi"><div class="nbl">${o.left || ''}</div><div class="nbt">${esc(t)}</div><div class="nbr">${o.right || ''}</div></div></header>${o.large === false ? '' : `<h1 class="lt">${esc(t)}</h1>`}`;
}

/* ---------- Schrittweises Rendern langer Listen ---------- */
const CK = {}, CHUNK = 60;
function chunk(id, items, row, empty) { CK[id] = { items, row, n: 0 }; const el = $('#' + id); if (!el) return; el.innerHTML = items.length ? '' : (empty || ''); moreOnce(id); nearCheck(id); }
function moreOnce(id) {
  const c = CK[id], el = $('#' + id); if (!c || !el) return false;
  const e = Math.min(c.items.length, c.n + CHUNK); if (e <= c.n) return false;
  el.insertAdjacentHTML('beforeend', c.items.slice(c.n, e).map(c.row).join('')); c.n = e; return true;
}
function nearCheck(id) { const sn = $('#' + id + '-more'); if (!sn) return; requestAnimationFrame(() => { if (sn.isConnected && sn.getBoundingClientRect().top < innerHeight + 800 && moreOnce(id)) nearCheck(id); }); }
const IO = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { moreOnce(e.target.dataset.for); nearCheck(e.target.dataset.for); } }, { rootMargin: '800px' });
function fillTo(y) { let g = 0; while (document.documentElement.scrollHeight < y + innerHeight && g++ < 60) { let any = false; for (const id in CK) if (moreOnce(id)) any = true; if (!any) break; } scrollTo(0, y); }

/* ---------- Ansicht: Meine Sets ---------- */
const SORTS = [['near', 'Fast fertig zuerst'], ['pct', 'Fortschritt'], ['num', 'Setnummer'], ['name', 'Name'], ['year', 'Jahr'], ['theme', 'Thema'], ['added', 'Zuletzt erfasst']];
function vSets() {
  const all = Object.values(S.sets);
  const left = S.gh ? `<a class="nbb syncb" id="syncb" href="#einstellungen" aria-label="Abgleich-Status">${I.cloud}</a>` : '';
  const right = S.key ? `<button class="nbb" data-act="addsheet" aria-label="Set hinzufügen">${I.plus}</button>` : '';
  const h = nav('Meine Sets', { left, right }) + '<div class="wrap"><img class="banner" src="steinwerk-header.svg" alt="Steinwerk – Sets erfassen, Teile finden, alles wieder aufbauen" width="1200" height="400" decoding="async"></div>';
  if (!S.key && !all.length) return h + `<section class="wrap"><div class="empty">${I.brick}<h2>Los geht's in zwei Minuten</h2>
    <ol class="steps"><li>Kostenloses Konto bei <a href="https://rebrickable.com/signup/" target="_blank" rel="noopener">rebrickable.com</a> anlegen.</li>
    <li>Unter <a href="https://rebrickable.com/api/" target="_blank" rel="noopener">rebrickable.com/api</a> „Generate new API key“ wählen.</li>
    <li>Schlüssel unter <b>Einstellungen</b> eintragen.</li></ol>
    <a class="btn fill" href="#einstellungen">Zu den Einstellungen</a>
    <p class="foot">Du nutzt Steinwerk schon auf einem anderen Gerät oder unter einer anderen Adresse? Trag in den Einstellungen deinen GitHub-Schlüssel ein – dann kommen Sammlung und Rebrickable-Schlüssel automatisch.</p></div></section>`;
  if (!all.length) return h + `<section class="wrap"><div class="empty">${I.brick}<h2>Noch keine Sets</h2><p>Tippe auf <b>+</b> und gib die Nummer vom Karton oder von der Anleitung ein.</p>
    <button class="btn fill" data-act="addsheet">Set hinzufügen</button>
    <p class="foot">Neues Gerät oder neue Adresse? Unter <a href="#einstellungen">Einstellungen</a> den GitHub-Schlüssel eintragen oder eine Sicherung einspielen.</p></div></section>`;
  let tot = 0, hv = 0, done = 0; for (const s of all) { const p = prog(s); tot += p.n; hv += p.h; if (p.pct === 100 || s.status === 'komplett') done++; }
  return h + `<section class="wrap">
  <div class="tiles"><div class="tile"><b>${fmt(all.length)}</b><span>Sets</span></div><div class="tile"><b>${fmt(done)}</b><span>komplett</span></div><div class="tile"><b>${tot ? Math.floor(hv / tot * 100) : 0} %</b><span>Teile gefunden</span></div><div class="tile"><b>${fmt(tot - hv)}</b><span>Teile fehlen</span></div></div>
  <label class="sf">${I.search}<input id="fq" type="search" placeholder="Nummer, Name, Thema, Jahr" value="${esc(UI.filt.q)}" autocomplete="off" enterkeyhint="search"></label>
  ${seg('fst', [['', 'Alle'], ['offen', 'Offen'], ['arbeit', 'In Arbeit'], ['komplett', 'Komplett']], UI.filt.st)}
  <div class="lh"><span id="setcount"></span>${menu('fso', SORTS, UI.filt.sort, 'Sortieren:')}</div>
  <div class="group list" id="setlist"></div><div class="more" id="setlist-more" data-for="setlist"></div></section>`;
}
function setsFiltered() {
  const tk = tokens(UI.filt.q);
  const l = Object.values(S.sets).filter(s => (!UI.filt.st || s.status === UI.filt.st) && (!tk.length || tk.every(w => (s.set_num + ' ' + s.name + ' ' + s.theme + ' ' + s.year).toLowerCase().includes(w))));
  const P = new Map(l.map(s => [s.set_num, prog(s).pct]));
  const near = n => { const p = P.get(n); return p === 100 ? -1 : p; };
  const so = { near: (a, b) => near(b.set_num) - near(a.set_num), pct: (a, b) => P.get(b.set_num) - P.get(a.set_num), num: (a, b) => a.set_num.localeCompare(b.set_num, 'de', { numeric: true }), name: (a, b) => a.name.localeCompare(b.name, 'de'), year: (a, b) => a.year - b.year, added: (a, b) => b.added - a.added, theme: (a, b) => (a.theme || '').localeCompare(b.theme || '', 'de') };
  return l.sort(so[UI.filt.sort] || so.near);
}
function setCell(s) {
  const p = prog(s);
  return `<a class="cell sc-cell" href="#set/${enc(s.set_num)}"><span class="th">${img(s.img)}</span>
  <span class="ct"><span class="t1">${esc(s.name)}</span><span class="t2">${esc(s.set_num)} · ${s.year}${s.theme ? ' · ' + esc(s.theme) : ''}${s.status !== 'offen' ? ` · <span class="st ${s.status}">${stLabel[s.status]}</span>` : ''}</span>
  <span class="bar${p.pct === 100 ? ' ok' : ''}"><i style="width:${p.pct}%"></i></span></span><span class="pc">${p.pct} %</span>${chev}</a>`;
}
function fillSets() { const l = setsFiltered(); const c = $('#setcount'); if (c) c.textContent = l.length === 1 ? '1 Set' : fmt(l.length) + ' Sets'; chunk('setlist', l, setCell, '<div class="cell muted">Kein Set passt zur Suche.</div>'); }

/* ---------- Blatt: Set hinzufügen ---------- */
function resTiles() {
  return UI.searchRes.map(r => `<div class="rt"><button class="rim" data-act="zoom" data-src="${esc(r.set_img_url || '')}">${img(r.set_img_url, '500x500')}</button>
  <div class="rtt"><b>${esc(r.set_num)}</b> ${esc(r.name)}<span>${r.year} · ${fmt(r.num_parts)} Teile</span></div>
  ${S.sets[r.set_num] ? `<span class="done">✓ Erfasst</span>` : `<button class="pill" data-act="addone-set" data-n="${esc(r.set_num)}">Hinzufügen</button>`}</div>`).join('');
}
function openSheet() {
  UI.sheet = true; document.body.classList.add('lock');
  $('#layer').innerHTML = `<div class="ov" data-act="closesheet"></div><div class="sheet" role="dialog" aria-label="Set hinzufügen">
  <div class="sh-h"><span></span><b>Set hinzufügen</b><button class="nbb txt" data-act="closesheet">Fertig</button></div><div class="sh-b">
  <p class="gh">Setnummer</p><div class="group"><div class="cell"><input class="ci" id="nums" placeholder="z. B. 6080, 10305, 8880-1" autocomplete="off" autocapitalize="off" enterkeyhint="go"><button class="pill" data-act="add">Hinzufügen</button></div></div>
  <p class="foot">Mehrere Nummern mit Komma trennen. Die Nummer steht auf Karton und Anleitung.</p>
  <p class="gh">Nach Name suchen</p><label class="sf">${I.search}<input id="sq" type="search" placeholder="z. B. Burg, Galaxy Explorer" autocomplete="off" enterkeyhint="search"></label>
  <div class="rgrid" id="res">${resTiles()}</div></div></div>`;
  setTimeout(() => { const n = $('#nums'); if (n && matchMedia('(pointer:fine)').matches) n.focus(); }, 320);
}
function closeSheet() { UI.sheet = false; document.body.classList.remove('lock'); $('#layer').innerHTML = ''; }
let findSeq = 0;
async function findSets(q) {
  q = q.trim(); if (q.length < 2) return; const my = ++findSeq; setBusy('Suche „' + q + '“ …');
  try { const d = await api(`/sets/?search=${enc(q)}&page_size=24&ordering=-year`); if (my !== findSeq) return; UI.searchRes = d.results; if (!d.results.length) toast('Nichts gefunden'); }
  catch (e) { toast(e.message, true); }
  if (my === findSeq) setBusy('');
  const r = $('#res'); if (r) r.innerHTML = resTiles();
}
async function addSets(list) {
  let added = 0;
  for (const raw of list) {
    const num = norm(raw); if (!num) continue;
    if (S.sets[num]) { toast(num + ' ist schon erfasst'); continue; }
    setBusy(`Lade ${num} …`);
    try {
      const d = await fetchSet(num); const s = { ...d, status: 'offen', manual: true, note: '', link: '', have: {}, added: Date.now(), u: Date.now() };
      S.sets[s.set_num] = s; putSet(s); delete S.tomb[s.set_num]; putMeta('tomb', S.tomb); SV++; added++; schedSync();
      toast(`${s.set_num} „${s.name}“ erfasst – ${fmt(s.parts.length)} Teilepositionen`);
      const r = $('#res'); if (r) r.innerHTML = resTiles();
      if (UI.view === 'sets') render(scrollY);
    } catch (e) { toast(num + ': ' + e.message, true); }
  }
  setBusy('');
  return added;
}

/* ---------- Ansicht: Set-Detail ---------- */
function vSet() {
  const s = S.sets[UI.cur], p = prog(s);
  const left = `<button class="nbb back" data-act="back">${I.back}<span>${UI.lastTab === 'sets' ? 'Sets' : 'Zurück'}</span></button>`;
  const right = `<a class="nbb" href="${legoUrl(s)}" target="_blank" rel="noopener" aria-label="Bauanleitung bei LEGO">${I.book}</a>`;
  return nav(s.name, { left, right, large: false }) + `<section class="wrap">
  <div class="hero"><button class="him" data-act="zoom" data-src="${esc(s.img)}">${s.img ? `<img src="${esc(thumb(s.img, '500x500'))}" data-full="${esc(s.img)}" alt="" decoding="async">` : ''}</button>
   <div class="hti"><span class="num">${esc(s.set_num)}</span><h1>${esc(s.name)}</h1><p>${s.year}${s.theme ? ' · ' + esc(s.theme) : ''} · ${fmt(s.num_parts)} Teile</p></div></div>
  <div class="group prog"><div class="pr-top"><span class="big" id="pp">${p.pct} %</span><span class="t2" id="pt">${fmt(p.h)} von ${fmt(p.n)} Teilen · ${fmt(p.n - p.h)} fehlen</span></div><div class="bar${p.pct === 100 ? ' ok' : ''}" id="pbar"><i style="width:${p.pct}%"></i></div></div>
  <a class="btn fill wide" href="${legoUrl(s)}" target="_blank" rel="noopener">${I.book} Bauanleitung bei LEGO</a>
  ${seg('dtab', [['parts', 'Teile'], ['info', 'Infos & Quellen']], UI.dtab)}
  ${UI.dtab === 'parts' ? partsSec(s) : infoSec(s)}</section>`;
}
const PSORTS = [['color', 'Farbe'], ['part', 'Teilenummer'], ['name', 'Name'], ['miss', 'Fehlend zuerst']];
function partsSec(s) {
  return `<label class="sf">${I.search}<input id="pq" type="search" placeholder="Teil suchen, z. B. 2x4 rot" value="${esc(UI.pf.q)}" autocomplete="off" enterkeyhint="search"></label>
  ${seg('pmiss', [['0', 'Alle Teile'], ['1', 'Nur fehlende']], UI.pf.miss ? '1' : '0')}
  <div class="lh"><span id="pcount"></span>${menu('pso', PSORTS, UI.pf.sort, 'Sortieren:')}</div>
  <div class="group list parts" id="plist"></div><div class="more" id="plist-more" data-for="plist"></div>
  <div class="group"><label class="cell"><span class="ct">Ersatzteile anzeigen</span><input type="checkbox" class="sw" id="psp"${UI.pf.spare ? ' checked' : ''}></label></div>
  <p class="foot">Teiledaten und -bilder: Rebrickable. Minifiguren sind in Einzelteile aufgelöst. Bild antippen für die Großansicht.</p>`;
}
function infoSec(s) {
  const lk = (href, i, c, t) => `<a class="cell ind" href="${esc(href)}" target="_blank" rel="noopener">${ico(i, c)}<span class="ct">${t}</span>${chev}</a>`;
  return `<p class="gh">Status</p>${seg('setst', Object.entries(stLabel), s.status)}
  <p class="gh">Anleitung</p><div class="group">
   <label class="cell ind">${ico('book', '#ff9500')}<span class="ct">Papieranleitung vorhanden</span><input type="checkbox" class="sw" data-f="manual"${s.manual ? ' checked' : ''}></label>
   <div class="cell ind">${ico('link', '#007aff')}<input class="ci" data-f="link" type="url" value="${esc(s.link)}" placeholder="Eigener Link (PDF oder Webseite)" autocomplete="off"></div></div>
  <p class="gh">Notiz</p><div class="group"><textarea class="ta" data-f="note" rows="3" placeholder="z. B. Kiste 3, Minifiguren fehlen">${esc(s.note)}</textarea></div>
  <p class="gh">Quellen</p><div class="group">
   ${lk(legoUrl(s), 'book', '#ffcc00', 'LEGO Bauanleitungen')}
   ${lk('https://brickset.com/sets/' + s.set_num, 'globe', '#5856d6', 'Brickset')}
   ${lk(s.url || 'https://rebrickable.com/sets/' + s.set_num + '/', 'globe', '#34c759', 'Rebrickable')}
   ${lk('https://www.bricklink.com/v2/catalog/catalogitem.page?S=' + s.set_num + '#T=I', 'globe', '#ff3b30', 'BrickLink')}
   ${s.link ? lk(s.link, 'link', '#007aff', 'Eigene Anleitung') : ''}</div>
  <div class="group">
   <button class="cell act" data-act="allhave">Alle Teile als vorhanden markieren</button>
   <button class="cell act" data-act="missof">Fehlteile dieses Sets anzeigen</button>
   <button class="cell act" data-act="reload">Katalogdaten neu laden</button></div>
  <div class="group"><button class="cell red" data-act="reset">Zählung zurücksetzen</button><button class="cell red" data-act="del">Set löschen</button></div>`;
}
function partsFiltered(s) {
  const tk = tokens(UI.pf.q), pf = UI.pf;
  const l = s.parts.filter(x => (pf.spare || !x.spare) && (!pf.miss || (s.have[x.k] || 0) < x.qty) && (!tk.length || tokMatch(x.pn.toLowerCase(), (x.name + ' ' + x.cname).toLowerCase(), tk)));
  const so = { color: (a, b) => a.cname.localeCompare(b.cname) || a.name.localeCompare(b.name), part: (a, b) => a.pn.localeCompare(b.pn, 'de', { numeric: true }), miss: (a, b) => (b.qty - (s.have[b.k] || 0)) - (a.qty - (s.have[a.k] || 0)), name: (a, b) => a.name.localeCompare(b.name) };
  return l.sort(so[pf.sort] || so.color);
}
function prow(s, x) {
  const h = s.have[x.k] || 0, ok = h >= x.qty;
  return `<div class="cell pcell${ok ? ' ok' : ''}" data-k="${esc(x.k)}"><button class="pth" data-act="zoom" data-src="${esc(x.img)}" aria-label="Bild vergrößern">${img(x.img)}</button>
  <div class="ct"><div class="t1">${esc(x.name)}</div><div class="t2">${dot(x.rgb)}${esc(x.cname)} · ${esc(x.pn)}${x.spare ? ' · Ersatz' : ''}</div></div>
  <div class="stp"><button data-act="dec" aria-label="weniger">−</button><input type="number" min="0" inputmode="numeric" value="${h}" data-act="setq" aria-label="vorhanden"><span class="of">/${x.qty}</span><button data-act="inc" aria-label="mehr">+</button></div>
  <button class="ck${ok ? ' on' : ''}" data-act="full" aria-label="vollständig">${I.check}</button></div>`;
}
function fillParts() { const s = S.sets[UI.cur]; if (!s || !$('#plist')) return; const l = partsFiltered(s); const c = $('#pcount'); if (c) c.textContent = fmt(l.length) + ' Positionen'; chunk('plist', l, x => prow(s, x), '<div class="cell muted">Keine Teile für diese Auswahl.</div>'); }
function updProg() {
  const s = S.sets[UI.cur]; if (!s) return; const p = prog(s);
  const pp = $('#pp'); if (pp) { pp.textContent = p.pct + ' %'; $('#pt').textContent = `${fmt(p.h)} von ${fmt(p.n)} Teilen · ${fmt(p.n - p.h)} fehlen`; const b = $('#pbar'); b.classList.toggle('ok', p.pct === 100); b.firstElementChild.style.width = p.pct + '%'; }
  if (p.pct === 100 && s.status !== 'komplett') { s.status = 'komplett'; save(s); toast('Alle Teile da – viel Spaß beim Bauen!'); }
  else if (p.pct < 100 && p.h > 0 && s.status === 'offen') { s.status = 'arbeit'; save(s); }
}
function updRow(s, x) {
  const r = $(`.pcell[data-k="${CSS.escape(x.k)}"]`); if (!r) return; const h = s.have[x.k] || 0, ok = h >= x.qty;
  const inp = $('input', r); if (document.activeElement !== inp) inp.value = h; r.classList.toggle('ok', ok); $('.ck', r).classList.toggle('on', ok);
}
function setHave(k, val) {
  const s = S.sets[UI.cur]; const x = s && s.parts.find(p => p.k === k); if (!x) return;
  val = Math.max(0, Math.min(999, val | 0)); if (val) s.have[k] = val; else delete s.have[k];
  save(s); updRow(s, x); updProg();
}

/* ---------- Ansicht: Fotoerkennung (Brickognize) ---------- */
async function shrink(f) { try { const im = await createImageBitmap(f); const sc = Math.min(1, 1280 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return await new Promise(r => c.toBlob(b => r(b || f), 'image/jpeg', .88)); } catch (_) { return f; } }
async function recognize(files) {
  const P = UI.photo;
  files = [...files].filter(f => f.type.startsWith('image/')).slice(0, 4); if (!files.length) return;
  if (P.prev) URL.revokeObjectURL(P.prev);
  Object.assign(P, { busy: true, err: '', res: null, prev: URL.createObjectURL(files[0]) }); renderPhoto();
  try {
    const fd = new FormData(); for (const f of files) fd.append('query_image', await shrink(f), 'foto.jpg');
    const ep = { auto: '', parts: 'parts/', sets: 'sets/', figs: 'figs/' }[P.mode];
    let r; try { r = await fetch('https://api.brickognize.com/predict/' + ep, { method: 'POST', body: fd }); } catch (_) { throw new Error('Der Erkennungsdienst ist nicht erreichbar. Alternativ das Foto direkt auf brickognize.com hochladen.'); }
    if (!r.ok) throw new Error('Erkennung fehlgeschlagen (Fehler ' + r.status + '). Anderes Foto oder anderen Modus probieren.');
    P.res = ((await r.json()).items || []).slice(0, 6);
  } catch (e) { P.err = e.message; }
  P.busy = false; renderPhoto();
}
function ownMatches(id) { const out = []; for (const e of partIndex()) if (e.x.pn === id || e.x.blp === id) out.push({ s: e.s, x: e.x, have: e.s.have[e.x.k] || 0 }); return out.sort((a, b) => (b.x.qty - b.have) - (a.x.qty - a.have)); }
function predHtml(it) {
  const sc = Math.round((it.score || 0) * 100), ext = (it.external_sites || []).map(e => `<a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.name)}</a>`).join(' · ');
  let rows = '';
  if (it.type === 'part') {
    const m = ownMatches(String(it.id));
    rows = m.length ? m.slice(0, 30).map(o => `<div class="cell sub"><span class="ct"><a class="t1" href="#set/${enc(o.s.set_num)}">${esc(o.s.set_num)} ${esc(o.s.name)}</a><span class="t2">${dot(o.x.rgb)}${esc(o.x.cname)} · ${o.have}/${o.x.qty}</span></span>${o.have < o.x.qty ? `<button class="pill" data-act="plus1" data-n="${esc(o.s.set_num)}" data-k="${esc(o.x.k)}">+1 hier</button>` : '<span class="done">✓ voll</span>'}</div>`).join('')
      : '<div class="cell muted">Kommt in keinem deiner Sets vor.</div>';
  } else if (it.type === 'set') {
    const n = norm(it.id);
    rows = `<div class="cell">${S.sets[n] ? `<a class="pill" href="#set/${enc(n)}">Set öffnen</a>` : `<button class="pill" data-act="addone-set" data-n="${esc(n)}">In meine Sets</button>`}<a class="pill" href="${legoUrl({ set_num: n })}" target="_blank" rel="noopener">Anleitung</a></div>`;
  }
  return `<div class="group hit"><div class="cell hd"><button class="pth" data-act="zoom" data-src="${esc(it.img_url || '')}">${img(it.img_url)}</button>
  <div class="ct"><div class="t2"><span class="score ${sc >= 75 ? '' : sc >= 45 ? 'mid' : 'lo'}">${sc} %</span>${esc({ part: 'Teil', set: 'Set', fig: 'Minifigur' }[it.type] || it.type || '')}${it.category ? ' · ' + esc(it.category) : ''}</div>
  <div class="t1" style="white-space:normal">${esc(it.name)}</div><div class="t2">Nr. ${esc(it.id)}${ext ? ' · ' + ext : ''}</div></div></div>${rows}</div>`;
}
function photoRes() {
  const P = UI.photo; if (!P.prev) return '';
  return `<div class="group"><div class="phimg"><img src="${esc(P.prev)}" alt="Dein Foto"></div>${P.busy ? '<div class="cell muted"><span class="spin"></span> Erkenne …</div>' : P.err ? `<div class="cell red">${esc(P.err)}</div>` : P.res && !P.res.length ? '<div class="cell muted">Nichts erkannt – anderes Foto oder anderen Modus probieren.</div>' : ''}</div>
  ${P.res && P.res.length ? `<p class="gh">Treffer</p>${P.res.map(predHtml).join('')}<p class="foot" style="margin-top:-12px">Erkennung: brickognize.com. Prozent = Sicherheit der Erkennung. Die Farbe erkennt der Dienst nicht zuverlässig – deshalb siehst du alle Farbvarianten aus deinen Sets.</p>` : ''}`;
}
function renderPhoto() { const r = $('#pres'); if (r) r.innerHTML = photoRes(); }
function vPhoto() {
  const P = UI.photo;
  const tips = { parts: 'Teil einzeln auf hellen, einfarbigen Untergrund legen und schräg von oben fotografieren. Zwei Fotos aus verschiedenen Blickwinkeln verbessern das Ergebnis.', sets: 'Funktioniert mit Karton, Anleitung oder (teil)aufgebautem Modell. Je mehr typische Teile schon stehen, desto besser.', figs: 'Minifigur frontal und gut ausgeleuchtet fotografieren.', auto: 'Brickognize entscheidet selbst, ob Teil, Set oder Minifigur.' };
  return nav('Foto erkennen') + `<section class="wrap">
  ${seg('pmode', [['parts', 'Teil'], ['sets', 'Set/Modell'], ['figs', 'Minifigur'], ['auto', 'Auto']], P.mode)}
  <button class="drop" id="drop" data-act="pick">${I.camera}<b>Foto aufnehmen</b><span>oder Bild auswählen, hierher ziehen oder einfügen · bis zu 4 Ansichten</span></button>
  <p class="foot" id="ptip">${tips[P.mode]}</p><div id="pres">${photoRes()}</div></section>`;
}

/* ---------- Ansicht: Teilesuche ---------- */
function vSearch() {
  return nav('Teilesuche') + `<section class="wrap"><label class="sf">${I.search}<input id="sqi" type="search" placeholder="Teilenummer, Name oder Farbe" value="${esc(UI.sq)}" autocomplete="off" enterkeyhint="search"></label>
  <p class="foot" style="margin-top:0">Einzelteil in die Hand nehmen und Nummer (steht klein auf vielen Steinen) oder Name und Farbe eingeben, z. B. „3001“, „2x4 rot“, „Scharnier“. Kein Ergebnis? Dann hilft „Foto erkennen“.</p>
  <div id="sres"></div></section>`;
}
function doSearch() {
  const el = $('#sres'); if (!el) return; const tk = tokens(UI.sq);
  if (!tk.length || UI.sq.trim().length < 2) { el.innerHTML = ''; return; }
  const g = new Map();
  for (const e of partIndex()) {
    if (!tokMatch(e.pn, e.hay, tk)) continue;
    const k = e.x.pn + '|' + e.x.cid; if (!g.has(k)) g.set(k, { x: e.x, sets: [] }); g.get(k).sets.push({ s: e.s, x: e.x });
  }
  const missOf = o => Math.max(0, o.x.qty - (o.s.have[o.x.k] || 0));
  const arr = [...g.values()].map(v => ({ ...v, miss: v.sets.reduce((t, o) => t + missOf(o), 0) })).sort((a, b) => b.miss - a.miss).slice(0, 80);
  el.innerHTML = arr.length ? arr.map(({ x, sets, miss }) => `<div class="group hit"><div class="cell hd"><button class="pth" data-act="zoom" data-src="${esc(x.img)}">${img(x.img)}</button><div class="ct"><div class="t1">${esc(x.name)}</div><div class="t2">${dot(x.rgb)}${esc(x.cname)} · ${esc(x.pn)} · ${miss ? 'noch ' + miss + ' gesucht' : 'überall vollständig'}</div></div></div>
   ${sets.sort((a, b) => missOf(b) - missOf(a)).map(o => { const h = o.s.have[o.x.k] || 0; return `<div class="cell sub"><span class="ct"><a class="t1" href="#set/${enc(o.s.set_num)}">${esc(o.s.set_num)} ${esc(o.s.name)}</a><span class="t2">${h} von ${o.x.qty}</span></span>${h < o.x.qty ? `<button class="pill" data-act="plus1" data-n="${esc(o.s.set_num)}" data-k="${esc(o.x.k)}">+1 hier</button>` : '<span class="done">✓ voll</span>'}</div>`; }).join('')}</div>`).join('')
    : '<div class="group"><div class="cell muted">Kein erfasstes Set braucht dieses Teil.</div></div>';
}

/* ---------- Ansicht: Fehlteile ---------- */
function missItems() {
  let sets = Object.values(S.sets); const sc = UI.mscope;
  if (sc === 'open') sets = sets.filter(s => s.status !== 'komplett'); else if (sc === 'arbeit') sets = sets.filter(s => s.status === 'arbeit'); else if (sc !== 'all') sets = sets.filter(s => s.set_num === sc);
  const m = new Map();
  for (const s of sets) for (const x of s.parts) {
    if (x.spare) continue; const d = x.qty - (s.have[x.k] || 0); if (d <= 0) continue;
    const k = x.pn + '|' + x.cid; if (!m.has(k)) m.set(k, { ...x, miss: 0, in: [] }); const o = m.get(k); o.miss += d; o.in.push(s.set_num);
  }
  return [...m.values()].sort((a, b) => b.miss - a.miss);
}
const mrow = x => `<div class="cell pcell"><button class="pth" data-act="zoom" data-src="${esc(x.img)}">${img(x.img)}</button><div class="ct"><div class="t1">${esc(x.name)}</div><div class="t2">${dot(x.rgb)}${esc(x.cname)} · ${esc(x.pn)}</div><div class="t3">${x.in.map(esc).join(', ')}</div></div><span class="cnt">${x.miss}×</span></div>`;
function vMissing() {
  if (UI.mscope.includes('-') && !S.sets[UI.mscope]) UI.mscope = 'open';
  const it = UI.mItems = missItems(), tot = it.reduce((t, i) => t + i.miss, 0), dis = it.length ? '' : ' disabled';
  const opts = [['open', 'Alle nicht kompletten Sets'], ['arbeit', 'Nur Sets „In Arbeit“'], ['all', 'Alle Sets'], ...Object.values(S.sets).sort((a, b) => a.set_num.localeCompare(b.set_num, 'de', { numeric: true })).map(s => [s.set_num, s.set_num + ' ' + s.name])];
  const curL = (opts.find(o => o[0] === UI.mscope) || opts[0])[1];
  return nav('Fehlteile') + `<section class="wrap">
  <div class="group"><label class="cell mcell"><span class="ct">Auswahl</span><span class="val">${esc(curL)}</span>${chev}<select id="msc" aria-label="Auswahl">${opts.map(([k, l]) => `<option value="${esc(k)}"${k === UI.mscope ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label></div>
  <div class="tiles two"><div class="tile"><b>${fmt(tot)}</b><span>Teile fehlen</span></div><div class="tile"><b>${fmt(it.length)}</b><span>Positionen</span></div></div>
  <p class="gh">Nachbestellen</p><div class="group">
   <button class="cell act ind" data-act="xbl"${dis}>${ico('down', '#ff3b30')}<span class="ct">BrickLink Wanted List (XML)</span></button>
   <button class="cell act ind" data-act="xrb"${dis}>${ico('down', '#34c759')}<span class="ct">Rebrickable-Teileliste (CSV)</span></button>
   <button class="cell act ind" data-act="xcp"${dis}>${ico('list', '#8e8e93')}<span class="ct">Liste kopieren</span></button></div>
  <p class="foot">BrickLink: Wanted → Upload. Rebrickable: Meine Teile → Teileliste importieren.</p>
  ${it.length ? '<p class="gh">Liste</p><div class="group list parts" id="mlist"></div><div class="more" id="mlist-more" data-for="mlist"></div>' : `<div class="empty">${I.checks}<h2>Nichts fehlt</h2><p>Für diese Auswahl sind alle Teile gefunden.</p></div>`}</section>`;
}

/* ---------- Ansicht: Einstellungen ---------- */
function vSettings() {
  const n = Object.keys(S.sets).length;
  return nav('Einstellungen') + `<section class="wrap">
  <p class="gh">Rebrickable</p><div class="group">
   <div class="cell ind">${ico('key', '#ff9500')}<input class="ci" id="key" type="password" value="${esc(S.key)}" placeholder="API-Schlüssel" autocomplete="off" autocapitalize="off"></div>
   <button class="cell act" data-act="savekey">Speichern und testen</button></div>
  <p class="foot">Kostenlos: Konto auf <a href="https://rebrickable.com/signup/" target="_blank" rel="noopener">rebrickable.com</a> anlegen, dann unter <a href="https://rebrickable.com/api/" target="_blank" rel="noopener">rebrickable.com/api</a> „Generate new API key“.</p>
  <p class="gh">Geräte abgleichen</p><div class="group">
   <div class="cell ind">${ico('cloud', '#007aff')}<span class="ct">Letzter Abgleich</span><span class="val" id="syncst">${syncText()}</span></div>
   <div class="cell red" id="syncerr"${syncErr ? '' : ' hidden'}>${esc(syncErr)}</div>
   <div class="cell ind">${ico('lock', '#8e8e93')}<input class="ci" id="ghk" type="password" value="${esc(S.gh)}" placeholder="GitHub-Schlüssel (ghp_…)" autocomplete="off" autocapitalize="off"></div>
   <button class="cell act" data-act="ghsave">${S.gh ? 'Schlüssel speichern' : 'Verbinden'}</button>
   ${S.gh ? '<button class="cell act" data-act="ghsync">Jetzt abgleichen</button><button class="cell red" data-act="ghoff">Abgleich trennen</button>' : ''}</div>
  <p class="foot">Hält PC, Mac und iPhone auf demselben Stand – über eine private Datei (Gist) in deinem GitHub-Konto. <a href="https://github.com/settings/tokens/new?scopes=gist&description=Steinwerk" target="_blank" rel="noopener">Schlüssel bei GitHub erzeugen</a> (Häkchen „gist“ ist gesetzt, „No expiration“ wählen) und auf jedem Gerät denselben eintragen. Der Rebrickable-Schlüssel kommt dann automatisch mit.</p>
  <p class="gh">Daten</p><div class="group">
   <div class="cell ind">${ico('brick', '#ffcc00')}<span class="ct">Erfasste Sets</span><span class="val">${fmt(n)}</span></div>
   <button class="cell act ind" data-act="exp"${n ? '' : ' disabled'}>${ico('down', '#34c759')}<span class="ct">Sicherung herunterladen</span></button>
   <button class="cell act ind" data-act="imp">${ico('up', '#5856d6')}<span class="ct">Sicherung einspielen</span></button></div>
  <p class="foot">Die Sammlung liegt im Speicher dieses Browsers und gehört zu dieser Internetadresse. Nach einem Adresswechsel oder auf einem neuen Gerät ist sie mit dem Abgleich oder einer Sicherung sofort wieder da.</p>
  <p class="gh">App</p><div class="group">
   <div class="cell ind">${ico('phone', '#34c759')}<span class="ct">Als App installieren</span></div>
   <div class="cell ind">${ico('info', '#8e8e93')}<span class="ct">Version</span><span class="val">${VERSION}</span></div></div>
  <p class="foot">iPhone/iPad: in Safari „Teilen → Zum Home-Bildschirm“. Android: „⋮ → App installieren“. Mac/PC: in Chrome oder Edge das Installieren-Symbol in der Adressleiste.<br><br>Daten: Rebrickable (Sets, Teile, Bilder) · Brickognize (Fotoerkennung) · Anleitungen bei LEGO, Brickset und Rebrickable. LEGO® ist eine Marke der LEGO Gruppe; Steinwerk ist ein privates, inoffizielles Werkzeug.</p></section>`;
}

/* ---------- Navigation ---------- */
const TABS = [['sets', 'Sets', 'brick'], ['foto', 'Foto', 'camera'], ['suche', 'Suche', 'search'], ['fehlteile', 'Fehlteile', 'list'], ['einstellungen', 'Einstellungen', 'gear']];
const VIEWS = { sets: [vSets, fillSets], set: [vSet, fillParts], foto: [vPhoto], suche: [vSearch, doSearch], fehlteile: [vMissing, () => chunk('mlist', UI.mItems, mrow)], einstellungen: [vSettings] };
function render(keepY) {
  for (const k in CK) delete CK[k];
  const [html, after] = VIEWS[UI.view] || VIEWS.sets;
  $('#app').innerHTML = html(); document.body.dataset.view = UI.view;
  const tab = UI.view === 'set' ? UI.lastTab : UI.view;
  for (const a of $$('#tabbar a')) { const on = a.dataset.tab === tab; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  if (after) after();
  for (const sn of $$('[data-for]')) IO.observe(sn);
  syncBadge(); onScroll();
  if (keepY != null) fillTo(keepY);
}
function rerender() {
  const a = document.activeElement;
  if (a && a.closest && a.closest('#app') && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
  render(scrollY);
}
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  UI.scroll[UI.key] = scrollY;
  if (h.startsWith('set/')) {
    const n = h.slice(4);
    if (!S.sets[n]) { location.replace('#' + UI.lastTab); return; }
    if (UI.cur !== n) { UI.cur = n; UI.pf.q = ''; UI.dtab = 'parts'; }
    UI.view = 'set'; UI.key = 'set:' + n;
  } else {
    UI.view = TABS.some(t => t[0] === h) ? h : 'sets'; UI.key = UI.view; UI.lastTab = UI.view;
  }
  if (UI.sheet) closeSheet();
  document.title = UI.view === 'set' ? S.sets[UI.cur].name + ' – Steinwerk' : 'Steinwerk';
  const y = UI.view !== 'set' ? UI.scroll[UI.key] : 0;
  render(); if (y) fillTo(y); else scrollTo(0, 0);
}
let scT = 0;
function onScroll() { if (scT) return; scT = requestAnimationFrame(() => { scT = 0; document.body.classList.toggle('sc', scrollY > (UI.view === 'set' ? 0 : 36)); }); }
addEventListener('scroll', onScroll, { passive: true });

/* ---------- Ereignisse ---------- */
const deb = {}; const debounce = (k, fn, ms) => { clearTimeout(deb[k]); deb[k] = setTimeout(fn, ms); };
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-act]'); if (!t || t.disabled) return; const a = t.dataset.act, s = S.sets[UI.cur];
  switch (a) {
    case 'back': location.hash = '#' + UI.lastTab; return;
    case 'addsheet': openSheet(); return;
    case 'closesheet': closeSheet(); return;
    case 'zoom': zoom(t.dataset.src); return;
    case 'fst': UI.filt.st = t.dataset.v; segSet(t); fillSets(); return;
    case 'dtab': UI.dtab = t.dataset.v; render(scrollY); return;
    case 'pmiss': UI.pf.miss = t.dataset.v === '1'; segSet(t); fillParts(); return;
    case 'setst': if (s) { s.status = t.dataset.v; save(s); segSet(t); } return;
    case 'pmode': UI.photo.mode = t.dataset.v; render(); return;
    case 'pick': $('#phf').click(); return;
    case 'add': { const i = $('#nums'); const v = i.value; i.value = ''; await addSets(v.split(/[,;\n]+/)); return; }
    case 'addone-set': t.disabled = true; await addSets([t.dataset.n]); if (UI.view === 'foto') renderPhoto(); return;
  }
  if (['dec', 'inc', 'full'].includes(a) && s) {
    const k = t.closest('.pcell').dataset.k, x = s.parts.find(p => p.k === k), h = s.have[k] || 0;
    setHave(k, a === 'dec' ? h - 1 : a === 'inc' ? h + 1 : (h >= x.qty ? 0 : x.qty)); return;
  }
  if (a === 'allhave' && s) { for (const x of s.parts) s.have[x.k] = x.qty; save(s); updProg(); render(scrollY); toast('Alle Teile als vorhanden markiert'); return; }
  if (a === 'missof' && s) { UI.mscope = s.set_num; location.hash = '#fehlteile'; return; }
  if (a === 'reset' && s) { if (await ask('Zählung zurücksetzen?', 'Alle gezählten Teile von „' + s.name + '“ werden auf 0 gesetzt.', 'Zurücksetzen')) { s.have = {}; s.status = 'offen'; save(s); render(scrollY); } return; }
  if (a === 'del' && s) { if (await ask('Set löschen?', '„' + s.name + '“ und deine Zählung werden auf allen Geräten entfernt.', 'Set löschen')) { const n = s.set_num; delete S.sets[n]; delSet(n); S.tomb[n] = Date.now(); putMeta('tomb', S.tomb); SV++; schedSync(); location.hash = '#' + UI.lastTab; toast('Set gelöscht'); } return; }
  if (a === 'reload' && s) { t.disabled = true; setBusy('Lade Katalogdaten …'); try { const d = await fetchSet(s.set_num); Object.assign(s, d); SV++; save(s); render(scrollY); toast('Katalogdaten aktualisiert – deine Zählung bleibt erhalten'); } catch (err) { toast(err.message, true); t.disabled = false; } setBusy(''); return; }
  if (a === 'plus1') {
    const o = S.sets[t.dataset.n], x = o && o.parts.find(p => p.k === t.dataset.k); if (!x) return;
    o.have[x.k] = Math.min(x.qty, (o.have[x.k] || 0) + 1); if (o.status === 'offen') o.status = 'arbeit'; save(o);
    toast(`+1 in ${o.set_num} „${o.name}“`); if (UI.view === 'suche') doSearch(); else if (UI.view === 'foto') renderPhoto(); return;
  }
  if (a === 'xbl' || a === 'xrb' || a === 'xcp') {
    const it = UI.mItems, tag = UI.mscope.replace(/[^\w-]/g, '');
    if (a === 'xbl') { dl(`fehlteile-${tag}.xml`, '<INVENTORY>\n' + it.map(i => `<ITEM><ITEMTYPE>P</ITEMTYPE><ITEMID>${esc(i.blp || i.pn)}</ITEMID>${i.blc != null ? `<COLOR>${i.blc}</COLOR>` : ''}<MINQTY>${i.miss}</MINQTY></ITEM>`).join('\n') + '\n</INVENTORY>\n', 'application/xml'); toast('XML gespeichert – bei BrickLink unter „Wanted → Upload“ einfügen'); }
    else if (a === 'xrb') { dl(`fehlteile-${tag}.csv`, 'Part,Color,Quantity\n' + it.map(i => `${i.pn},${i.cid},${i.miss}`).join('\n') + '\n', 'text/csv'); toast('CSV gespeichert – bei Rebrickable importierbar'); }
    else { const txt = it.map(i => `${i.miss}× ${i.pn} ${i.name} (${i.cname})`).join('\n'); try { await navigator.clipboard.writeText(txt); toast('Liste kopiert'); } catch (_) { toast('Kopieren nicht möglich – bitte Export nutzen', true); } }
    return;
  }
  if (a === 'ghsave') { S.gh = $('#ghk').value.trim(); putMeta('gh', S.gh); S.gist = ''; putMeta('gist', ''); syncErr = ''; if (S.gh) { toast('Verbinde mit GitHub …'); await sync(true); if (!syncErr) toast('Verbunden – Abgleich aktiv'); } render(scrollY); return; }
  if (a === 'ghsync') { await sync(true); if (!syncErr) toast('Abgeglichen'); return; }
  if (a === 'ghoff') { if (!await ask('Abgleich trennen?', 'Die Daten bleiben auf diesem Gerät und im GitHub-Konto erhalten.', 'Trennen')) return; S.gh = ''; putMeta('gh', ''); S.gist = ''; putMeta('gist', ''); syncErr = ''; render(scrollY); toast('Abgleich getrennt'); return; }
  if (a === 'savekey') { S.key = $('#key').value.trim(); putMeta('key', S.key); putMeta('keyU', Date.now()); schedSync(); if (!S.key) { toast('Schlüssel entfernt'); return; } t.disabled = true; try { await api('/colors/?page_size=1'); toast('Schlüssel funktioniert – leg los!'); } catch (err) { toast(err.message, true); } t.disabled = false; return; }
  if (a === 'exp') { flush(); dl(`steinwerk-sicherung-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ app: 'steinwerk', v: 1, sets: Object.values(S.sets) }), 'application/json'); return; }
  if (a === 'imp') { $('#imp').click(); return; }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('.zoom')) $('.zoom').remove(); else if (UI.sheet) closeSheet(); return; }
  if (e.key !== 'Enter') return; const id = e.target.id;
  if (id === 'nums') { e.preventDefault(); $('[data-act=add]').click(); }
  if (id === 'sq') { e.preventDefault(); clearTimeout(deb.sq); findSets(e.target.value); e.target.blur(); }
  if (e.target.type === 'search' && id !== 'sq') e.target.blur();
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'fq') debounce('fq', () => { UI.filt.q = t.value; fillSets(); }, 120);
  else if (t.id === 'pq') debounce('pq', () => { UI.pf.q = t.value; fillParts(); }, 120);
  else if (t.id === 'sqi') debounce('sqi', () => { UI.sq = t.value; doSearch(); }, 150);
  else if (t.id === 'sq') debounce('sq', () => findSets(t.value), 700);
});
document.addEventListener('change', e => {
  const t = e.target, s = S.sets[UI.cur];
  if (t.dataset.act === 'setq' && s) { setHave(t.closest('.pcell').dataset.k, +t.value); return; }
  if (t.dataset.f && s) { s[t.dataset.f] = t.type === 'checkbox' ? t.checked : t.value.trim(); save(s); if (t.dataset.f === 'link') render(scrollY); return; }
  const lbl = () => { const b = t.parentElement.querySelector('b,.val'); if (b) b.textContent = t.selectedOptions[0].text; };
  if (t.id === 'fso') { UI.filt.sort = t.value; lbl(); fillSets(); }
  else if (t.id === 'pso') { UI.pf.sort = t.value; lbl(); fillParts(); }
  else if (t.id === 'psp') { UI.pf.spare = t.checked; fillParts(); }
  else if (t.id === 'msc') { UI.mscope = t.value; render(); }
});
$('#phf').addEventListener('change', e => { recognize(e.target.files); e.target.value = ''; });
document.addEventListener('dragover', e => { const d = e.target.closest && e.target.closest('#drop'); if (!d) return; e.preventDefault(); d.classList.add('over'); });
document.addEventListener('dragleave', e => { const d = e.target.closest && e.target.closest('#drop'); if (d) d.classList.remove('over'); });
document.addEventListener('drop', e => { const d = e.target.closest && e.target.closest('#drop'); if (!d) return; e.preventDefault(); d.classList.remove('over'); recognize(e.dataTransfer.files); });
document.addEventListener('paste', e => { if (UI.view !== 'foto') return; const f = [...(e.clipboardData?.files || [])]; if (f.length) recognize(f); });
$('#imp').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try { const d = JSON.parse(await f.text()); if (!Array.isArray(d.sets)) throw 0; let c = 0; for (const s of d.sets) { if (!s.set_num || !Array.isArray(s.parts)) continue; s.have = s.have || {}; s.u = Date.now(); S.sets[s.set_num] = s; putSet(s); delete S.tomb[s.set_num]; c++; } putMeta('tomb', S.tomb); SV++; schedSync(); toast(fmt(c) + ' Sets eingespielt'); render(scrollY); }
  catch (_) { toast('Datei ist keine gültige Steinwerk-Sicherung', true); }
  e.target.value = '';
});

/* ---------- Start ---------- */
(async () => {
  $('#tabbar').innerHTML = TABS.map(([k, l, i]) => `<a href="#${k}" data-tab="${k}">${I[i]}<span>${l}</span></a>`).join('');
  db = await openDB();
  const m = await getMetas(['key', 'themes', 'tomb', 'gh', 'gist', 'lastSync']);
  Object.assign(S, { key: m.key || '', themes: m.themes || {}, tomb: m.tomb || {}, gh: m.gh || '', gist: m.gist || '', lastSync: m.lastSync || 0 });
  for (const s of await getAll()) S.sets[s.set_num] = s;
  if (!db) toast('Browser-Speicher nicht verfügbar – bitte Sicherung oder Abgleich nutzen.', true);
  addEventListener('hashchange', route); route();
  if (S.gh) sync(true);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
})();
