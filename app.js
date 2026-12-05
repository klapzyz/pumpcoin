// Pumpcoin site: live countdown to the next block, the chain, stats, hashpower check, block table.
const C = window.PUMPCOIN, $ = id => document.getElementById(id);
const short = a => a ? a.slice(0, 4) + '…' + a.slice(-4) : '';
const fmt = n => n >= 100 ? n.toFixed(1) : n >= 1 ? n.toFixed(3) : n.toFixed(4);
const ago = ms => { const s = Math.floor((Date.now() - ms) / 1000); return s < 60 ? s + 's ago' : s < 3600 ? Math.floor(s / 60) + 'm ago' : Math.floor(s / 3600) + 'h ago'; };
const solscan = (k, v) => `https://solscan.io/${k}/${v}`;
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let blocks = [], state = null;

// links
if (C.X) $('xlink').href = C.X; else $('xlink').hidden = true;
$('satAddr').href = solscan('account', C.SATOSHI_WALLET); $('satAddr').textContent = 'Satoshi wallet · ' + C.SATOSHI_WALLET;
$('blkAddr').href = solscan('account', C.BLOCK_WALLET); $('blkAddr').textContent = short(C.BLOCK_WALLET);
if (C.MINT) {
  $('buy').href = 'https://pump.fun/coin/' + C.MINT;
  $('ca').classList.remove('soon'); $('ca').href = 'https://dexscreener.com/solana/' + C.MINT; $('caTxt').textContent = short(C.MINT);
} else { $('buy').textContent = 'Launching soon'; $('buy').classList.add('off'); }

/* ---------- countdown ---------- */
const live = () => C.MINT && C.GENESIS && Date.now() >= C.GENESIS;
function tick() {
  const I = C.INTERVAL * 1000, now = Date.now();
  if (!C.GENESIS) { $('clock').textContent = '--:--'; return; }
  if (now < C.GENESIS) {
    const s = Math.ceil((C.GENESIS - now) / 1000);
    $('clock').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    $('hNext').textContent = '#0'; return;
  }
  const h = Math.floor((now - C.GENESIS) / I), left = C.GENESIS + (h + 1) * I - now, s = Math.ceil(left / 1000);
  $('clock').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  $('barFill').style.width = ((1 - left / I) * 100).toFixed(2) + '%';
  $('hNext').textContent = '#' + h;
  $('era').textContent = Math.floor(h / C.HALVING) + 1;
  const toHalv = C.HALVING - (h % C.HALVING);
  $('halv').textContent = toHalv + ' block' + (toHalv === 1 ? '' : 's');
}
setInterval(tick, 1000); tick();

/* ---------- data ---------- */
async function load() {
  try { blocks = await (await fetch('blocks.json?' + Date.now())).json(); } catch { blocks = []; }
  try { state = await (await fetch('state.json?' + Date.now())).json(); } catch { state = null; }
  render();
}
function render() {
  const mined = blocks.filter(b => !b.empty);
  // chain strip
  const recent = blocks.slice(-8).reverse();
  let h = `<div class="blk next"><span class="h">#${live() ? Math.floor((Date.now() - C.GENESIS) / (C.INTERVAL * 1000)) : 0}</span><span class="r">Mining…</span><span class="m">next block</span></div>`;
  if (!recent.length) h += `<div class="blk genesis empty"><span class="h">Genesis</span><span class="r">${C.MINT ? 'First block soon' : 'Launching soon'}</span><span class="m">Blocks appear here every 10 minutes</span></div>`;
  for (const b of recent) {
    h += b.empty
      ? `<div class="blk empty"><span class="h">#${b.height}</span><span class="r">Empty</span><span class="m">rolls over · ${ago(b.time + C.INTERVAL * 1000)}</span></div>`
      : `<a class="blk" href="${solscan('tx', b.sig)}" target="_blank" rel="noopener"><span class="h">#${b.height}</span><span class="r">${fmt(b.minerSol)} <i>SOL</i></span><span class="m">${short(b.miner)} · ${ago(b.time + C.INTERVAL * 1000)}</span></a>`;
  }
  $('chain').innerHTML = h;
  // stats
  $('sBlocks').textContent = mined.length;
  $('sPaid').innerHTML = `${fmt(state ? state.paid : 0)} <i>SOL</i>`;
  $('sMiners').textContent = state && state.holders != null ? state.holders : 0;
  $('sSat').innerHTML = `${fmt(state ? state.satoshi : 0)} <i>SOL</i>`;
  // table
  $('bcount').textContent = blocks.length ? `${blocks.length} blocks · ${mined.length} with a reward` : 'The first block lands 10 minutes after launch.';
  const rows = blocks.slice(-50).reverse().map(b => b.empty
    ? `<div class="tr"><span>#${b.height}</span><span class="e">${new Date(b.time + C.INTERVAL * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span><span class="e">Empty block, reward rolls over</span><span class="e">–</span><span class="e">–</span><span class="e">–</span><span></span></div>`
    : `<div class="tr"><span>#${b.height}</span><span>${new Date(b.time + C.INTERVAL * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span><span class="mn"><a href="${solscan('account', b.miner)}" target="_blank" rel="noopener">${short(b.miner)}</a></span><span>${(b.share * 100).toFixed(2)}%</span><span>${fmt(b.minerSol)} SOL</span><span>${fmt(b.satoshiSol)} SOL</span><span><a href="${solscan('tx', b.sig)}" target="_blank" rel="noopener">tx ↗</a></span></div>`).join('');
  $('btable').innerHTML = blocks.length
    ? `<div class="tr th"><span>Height</span><span>Time</span><span>Miner</span><span>Hashpower</span><span>Reward</span><span>Satoshi</span><span></span></div>${rows}`
    : `<div class="empty-t">No blocks yet. Once Pumpcoin is live, a block is mined every 10 minutes and shows up here.</div>`;
}
load(); setInterval(load, 30000);

/* ---------- hashpower check ---------- */
$('cform').addEventListener('submit', e => {
  e.preventDefault();
  const a = $('caddr').value.trim(), out = $('cres');
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a)) { out.textContent = "That doesn't look like a Solana address."; return; }
  if (!state || !state.top || !state.top.length) { out.textContent = 'Miner list appears after the first block.'; return; }
  const total = state.top.reduce((s, [, n]) => s + n, 0), me = state.top.find(([o]) => o === a);
  const wins = blocks.filter(b => b.miner === a);
  if (!me) { out.innerHTML = `Not mining yet. Hold at least ${C.MIN_HOLD.toLocaleString()} Pumpcoin to start.`; return; }
  const pct = me[1] / total * 100, perDay = 144 * pct / 100;
  out.innerHTML = `You're mining with <b>${pct.toFixed(2)}%</b> hashpower, about <b>${perDay.toFixed(1)}</b> blocks a day on average. Blocks won so far: <b>${wins.length}</b>.`;
});
