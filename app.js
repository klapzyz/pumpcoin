// Pumpcoin: live block clock, browser hashing feed, the chain (Fig 1), hashpower (Fig 2), halving (Fig 3), Satoshi's share, blocks table.
const C = window.PUMPCOIN, $ = id => document.getElementById(id);
const I = C.INTERVAL * 1000;
const short = a => a ? a.slice(0, 4) + '…' + a.slice(-4) : '';
const fmt = n => !n ? '0' : n >= 100 ? n.toFixed(1) : n >= 1 ? n.toFixed(3) : n.toFixed(4);
const big = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 1 : 2) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(Math.round(n));
const ago = ms => { const s = Math.max(0, Math.floor((Date.now() - ms) / 1000)); return s < 60 ? s + 's ago' : s < 3600 ? Math.floor(s / 60) + 'm ago' : s < 86400 ? Math.floor(s / 3600) + 'h ago' : Math.floor(s / 86400) + 'd ago'; };
const hhmm = ms => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const solscan = (k, v) => `https://solscan.io/${k}/${v}`;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const live = () => !!(C.MINT && C.GENESIS && Date.now() >= C.GENESIS);
const heightNow = () => live() ? Math.floor((Date.now() - C.GENESIS) / I) : 0;
const subsidyAt = era => C.SUBSIDY0 ? Math.floor(C.SUBSIDY0 / 2 ** era) : 0;

let blocks = [], state = null, lastSeen = null;

/* ---------- links, CA, toast ---------- */
const toast = t => { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 1800); };
if (C.X) $('xlink').href = C.X; else $('xlink').hidden = true;
for (const [id, w] of [['satAddr', C.SATOSHI_WALLET], ['satAddr2', C.SATOSHI_WALLET], ['blkAddr', C.BLOCK_WALLET]]) {
  $(id).href = solscan('account', w); $(id).textContent = id === 'satAddr' ? w : short(w);
}
if (C.MINT) {
  for (const id of ['buy', 'buyTop']) $(id).href = 'https://pump.fun/coin/' + C.MINT;
  $('caTxt').textContent = short(C.MINT);
  $('ca').onclick = () => navigator.clipboard.writeText(C.MINT).then(() => toast('Contract address copied'), () => toast(C.MINT));
} else {
  for (const id of ['buy', 'buyTop']) $(id).classList.add('off');
  $('buy').textContent = 'Launching soon';
  $('ca').onclick = () => toast('The CA appears here at launch');
}

/* ---------- the clock ---------- */
const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
let prevH = null;
function tick() {
  const now = Date.now();
  if (!C.GENESIS || now < C.GENESIS) {
    $('clock').textContent = C.GENESIS ? mmss(Math.ceil((C.GENESIS - now) / 1000)) : '10:00';
    $('liveTxt').textContent = C.GENESIS ? 'Genesis in' : 'Before launch';
    $('sub').textContent = C.SUBSIDY0 ? big(C.SUBSIDY0) : '–';
    return;
  }
  const h = heightNow(), left = C.GENESIS + (h + 1) * I - now;
  $('clock').textContent = mmss(Math.ceil(left / 1000));
  $('barFill').style.width = ((1 - left / I) * 100).toFixed(2) + '%';
  $('hNext').textContent = '#' + h; $('hTop').textContent = h;
  const era = Math.floor(h / C.HALVING), toHalv = C.HALVING - (h % C.HALVING);
  $('era').textContent = era + 1;
  $('sub').textContent = C.SUBSIDY0 ? big(subsidyAt(era)) : '–';
  $('halv').textContent = toHalv + (toHalv === 1 ? ' block' : ' blocks');
  if (prevH !== null && h !== prevH) blockFound();
  prevH = h;
}
function blockFound() {
  const p = $('miner'); p.classList.remove('found'); void p.offsetWidth; p.classList.add('found');
  $('liveTxt').textContent = 'Block found';
  best = null; $('best').textContent = '–';
  setTimeout(() => { p.classList.remove('found'); $('liveTxt').textContent = 'Mining'; }, 6000);
  // the producer publishes ~10s after the mark; the site host needs up to a minute more
  for (const d of [20, 45, 70, 100, 140]) setTimeout(load, d * 1000);
}
setInterval(tick, 1000); tick();

/* ---------- browser hashing feed (decorative, real sha256) ---------- */
const feed = $('feed'); let nonce = 0, best = null;
const zeros = hex => hex.match(/^0*/)[0].length;
async function sha(t) { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join(''); }
async function hashStep() {
  const h = heightNow(); let line = null;
  for (let i = 0; i < 60; i++) {
    nonce++;
    const hex = await sha(`pumpcoin|${h}|${nonce}`), z = zeros(hex);
    if (!best || z > best.z) best = { z, hex, n: nonce };
    if (i === 59 || z >= 3) { line = { hex, z, n: nonce }; if (z >= 3) break; }
  }
  const li = document.createElement('li');
  if (line.z >= 3) li.className = 'hit';
  li.innerHTML = `<span class="n">${line.n.toLocaleString()}</span><span><z>${'0'.repeat(line.z)}</z>${line.hex.slice(line.z, 52)}</span>`;
  feed.appendChild(li); while (feed.children.length > 14) feed.firstChild.remove();
  $('nonce').textContent = nonce.toLocaleString();
  $('best').innerHTML = `<span style="color:var(--btc)">${'0'.repeat(best.z)}</span>${best.hex.slice(best.z, 10 - 0)}…`;
}
if (window.crypto && crypto.subtle && !reduce) {
  let busy = false;
  setInterval(() => { if (busy || document.hidden) return; busy = true; hashStep().finally(() => busy = false); }, 140);
} else feed.innerHTML = '<li>hashing paused</li>';

/* ---------- data ---------- */
async function load() {
  try { const r = await fetch('blocks.json?' + Date.now()); blocks = r.ok ? await r.json() : []; } catch { blocks = []; }
  try { const r = await fetch('state.json?' + Date.now()); state = r.ok ? await r.json() : null; } catch { state = null; }
  if (!Array.isArray(blocks)) blocks = [];
  render();
}
const won = () => blocks.filter(b => !b.empty && !b.dry && b.miner);

function render() {
  renderChain(); renderLedger(); renderHash(); renderHalving(); renderVault(); renderTable();
}

/* Figure 1 */
function renderChain() {
  const recent = blocks.slice(-7).reverse();
  const h = heightNow();
  const parts = [`<div class="cb next"><div class="cb-h"><span><i class="pulse"></i>#${h}</span><em>mining</em></div>
    <div class="cb-row"><span>Miner</span><b>?</b></div><div class="cb-row"><span>Reward</span><b>pending</b></div><div class="cb-row"><span>Seed</span><b>at ${C.GENESIS ? hhmm(C.GENESIS + (h + 1) * I) : '–'}</b></div></div>`];
  if (!recent.length) {
    parts.push(`<div class="link"></div><div class="cb wide empty"><div class="cb-h"><span>Genesis</span><em>${C.MINT ? 'soon' : 'before launch'}</em></div>
      <div class="cb-row"><span>First block</span><b>${C.GENESIS ? hhmm(C.GENESIS + I) : '10 minutes after launch'}</b></div>
      <div class="cb-row"><span>Then</span><b>one block every 10 minutes</b></div><div class="cb-row"><span>Halving</span><b>every ${C.HALVING} blocks</b></div></div>`);
  }
  for (const b of recent) {
    parts.push('<div class="link"></div>');
    const when = ago(b.time + I);
    parts.push(b.empty
      ? `<div class="cb empty" data-h="${b.height}"><div class="cb-h"><span>#${b.height}</span><em>${when}</em></div>
          <div class="cb-row"><span>Miner</span><b>none</b></div><div class="cb-row"><span>Reward</span><b>rolls over</b></div><div class="cb-row"><span>Seed</span><b>${b.seed ? short(b.seed) : '–'}</b></div></div>`
      : `<a class="cb won" data-h="${b.height}" href="${solscan('tx', b.sig)}" target="_blank" rel="noopener"><div class="cb-h"><span>#${b.height}</span><em>${when}</em></div>
          <div class="cb-row"><span>Miner</span><b>${short(b.miner)}</b></div><div class="cb-row"><span>Reward</span><b>${fmt(b.minerSol)} SOL${b.minerTok ? ' + ' + big(b.minerTok) : ''}</b></div><div class="cb-row"><span>Seed</span><b>${short(b.seed)}</b></div></a>`);
  }
  $('chainRow').innerHTML = parts.join('');
  const top = recent[0];
  if (top && lastSeen !== null && top.height > lastSeen && !reduce) { const el = $('chainRow').querySelector(`[data-h="${top.height}"]`); el && el.classList.add('stamp'); }
  if (top) lastSeen = top.height; else lastSeen = -1;
}

/* ledger, counting up */
function countTo(el, to, f) {
  const from = +el.dataset.v || 0; el.dataset.v = to;
  if (reduce || from === to) { el.textContent = f(to); return; }
  const t0 = performance.now(), d = 900;
  const step = t => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = f(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function renderLedger() {
  countTo($('sBlocks'), won().length, n => Math.round(n));
  countTo($('sPaid'), state ? state.paid || 0 : 0, fmt);
  countTo($('sMiners'), state && state.holders != null ? state.holders : 0, n => Math.round(n).toLocaleString());
  countTo($('sSat'), state ? state.satoshi || 0 : 0, fmt);
}

/* Figure 2 */
function exampleMiners() {
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 90 }, (_, i) => ['ex' + i, Math.round(4e6 * Math.pow(r(), 3) + 1e5)]).sort((a, b) => b[1] - a[1]);
}
let hpKey = '';
function renderHash() {
  const real = state && state.top && state.top.length;
  const list = real ? state.top : exampleMiners();
  const last = won().slice(-1)[0];
  const key = (real ? state.updated : 'ex') + '|' + (last ? last.height : '');
  if (key === hpKey) return; hpKey = key;
  const total = list.reduce((s, [, n]) => s + n, 0);
  $('hpBar').innerHTML = list.map(([o, n]) => `<i style="flex:${n}" class="${n / total < .004 ? 'small' : ''}${last && o === last.miner ? ' win' : ''}" title="${real ? short(o) + ' · ' : ''}${(n / total * 100).toFixed(2)}%"></i>`).join('');
  // needle: where the latest block landed (winner's stretch), or a demo spot
  let at = 0.62, cap = 'Example miners until the first block.';
  if (real && last) {
    let acc = 0; for (const [o, n] of list) { if (o === last.miner) { at = (acc + n / 2) / total; break; } acc += n; }
    cap = `Block <b>#${last.height}</b> landed on <b>${short(last.miner)}</b>, ${(last.share * 100).toFixed(2)}% hashpower.`;
  } else if (real) cap = `${list.length.toLocaleString()} miners. The needle moves when the first block lands.`;
  $('hpCap').innerHTML = cap;
  const needle = $('needle'), fig = document.querySelector('.fig-hash');
  const go = () => { needle.style.left = '0%'; requestAnimationFrame(() => requestAnimationFrame(() => needle.style.left = (at * 100).toFixed(2) + '%')); };
  if (fig.classList.contains('in')) go(); else fig._go = go;
}

/* Figure 3 */
function renderHalving() {
  const svg = $('halvSvg'); if (svg.dataset.done === String(heightNow() >= 0 && Math.floor(heightNow() / C.HALVING))) return;
  const era = Math.floor(heightNow() / C.HALVING); svg.dataset.done = String(era);
  const W = 560, H = 300, L = 56, R = 16, T = 40, B = 46, n = 6, cw = (W - L - R) / n, y = v => T + (H - T - B) * (1 - v);
  let d = `M${L} ${y(1)}`, area = `M${L} ${y(0)}`;
  for (let i = 0; i < n; i++) { const v = 1 / 2 ** i; d += ` H${L + cw * (i + 1)}`; if (i < n - 1) d += ` V${y(1 / 2 ** (i + 1))}`; area += ` L${L + cw * i} ${y(v)} L${L + cw * (i + 1)} ${y(v)}`; }
  area += ` L${L + cw * n} ${y(0)} Z`;
  const lab = v => C.SUBSIDY0 ? big(C.SUBSIDY0 * v) : (v * 100).toFixed(v < .1 ? 1 : 0) + '%';
  let g = '';
  for (const v of [1, .5, .25]) g += `<line class="gr" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 10}" y="${y(v) + 4}" text-anchor="end">${lab(v)}</text>`;
  for (let i = 0; i < n; i++) g += `<text class="${i === era ? 'lb' : ''}" x="${L + cw * i + cw / 2}" y="${H - B + 20}" text-anchor="middle">Era ${i + 1}</text><text x="${L + cw * i}" y="${H - 6}" text-anchor="middle">${i * C.HALVING}</text>`;
  const e = Math.min(era, n - 1), ev = 1 / 2 ** e;
  svg.innerHTML = `${g}<path class="area" d="${area}"/><line class="ax" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/><line class="ax" x1="${L}" x2="${L}" y1="${T}" y2="${y(0)}"/>
    <path class="st" d="${d}"/><rect class="now" x="${L + cw * e + 3}" y="${y(ev) - 5}" width="${cw - 6}" height="10" rx="2"/>
    <text x="${L}" y="14" class="lb">subsidy per block${C.SUBSIDY0 ? ' (Pumpcoin)' : ''}</text>`;
}

/* Satoshi's share */
function renderVault() {
  $('satBal').textContent = fmt(state ? state.satoshi || 0 : 0);
  $('satTok').textContent = state && state.satoshiTok ? '+ ' + big(state.satoshiTok) + ' Pumpcoin' : '';
}

/* §5 table */
function renderTable() {
  const m = won();
  $('bcount').textContent = blocks.length ? `${blocks.length} blocks · ${m.length} paid out` : '';
  if (!blocks.length) { $('btable').innerHTML = `<tbody><tr><td class="none">No blocks yet. Once Pumpcoin is live, a block is found every ten minutes and is written here, with its seed and its payout transaction.</td></tr></tbody>`; return; }
  const rows = blocks.slice(-60).reverse().map(b => b.empty
    ? `<tr class="e"><td>#${b.height}</td><td>${hhmm(b.time + I)}</td><td>empty, rolls over</td><td class="r">–</td><td class="r">–</td><td class="r">–</td><td class="r">–</td><td>${b.seed ? short(b.seed) : '–'}</td><td></td></tr>`
    : `<tr><td>#${b.height}</td><td>${hhmm(b.time + I)}</td><td><a href="${solscan('account', b.miner)}" target="_blank" rel="noopener">${short(b.miner)}</a></td><td class="r">${(b.share * 100).toFixed(2)}%</td><td class="r">${fmt(b.minerSol)} SOL</td><td class="r">${b.minerTok ? big(b.minerTok) : '–'}</td><td class="r">${fmt(b.satoshiSol)} SOL</td><td>${short(b.seed)}</td><td><a href="${solscan('tx', b.sig)}" target="_blank" rel="noopener">tx ↗</a></td></tr>`).join('');
  $('btable').innerHTML = `<thead><tr><th>Height</th><th>Found</th><th>Miner</th><th class="r">Hashpower</th><th class="r">Reward</th><th class="r">Subsidy</th><th class="r">Satoshi</th><th>Seed</th><th></th></tr></thead><tbody>${rows}</tbody>`;
}

load(); setInterval(load, 30000);
setInterval(() => { if (blocks.length) renderChain(); }, 30000);

/* ---------- Am I mining? ---------- */
$('cform').addEventListener('submit', e => {
  e.preventDefault();
  const a = $('caddr').value.trim(), out = $('cres');
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a)) { out.textContent = "That doesn't look like a Solana address."; return; }
  if (!state || !state.top || !state.top.length) { out.textContent = 'The miner list appears once the first block is found.'; return; }
  const total = state.top.reduce((s, [, n]) => s + n, 0), me = state.top.find(([o]) => o === a);
  const mine = won().filter(b => b.miner === a), earned = mine.reduce((s, b) => s + b.minerSol, 0);
  if (!me) { out.innerHTML = `Not mining yet. Hold at least <b>${C.MIN_HOLD.toLocaleString()}</b> Pumpcoin to start. (Only the top 300 miners are listed here.)`; return; }
  const pct = me[1] / total * 100;
  out.innerHTML = `You're mining with <b>${pct.toFixed(2)}%</b> hashpower, about <b>${(144 * pct / 100).toFixed(1)}</b> blocks a day on average. Blocks found: <b>${mine.length}</b>${mine.length ? `, ${fmt(earned)} SOL earned` : ''}.`;
});

/* ---------- scroll reveals ---------- */
const io = new IntersectionObserver(es => es.forEach(en => {
  if (!en.isIntersecting) return;
  en.target.classList.add('in'); io.unobserve(en.target);
  if (en.target._go) { en.target._go(); en.target._go = null; }
}), { threshold: .25 });
document.querySelectorAll('.sec,.satoshi,.ledger,.fig-chain,.blocks,.fig-hash,.fig-halv').forEach(el => {
  if (!el.classList.contains('fig-hash') && !el.classList.contains('fig-halv')) el.classList.add('io');
  io.observe(el);
});
