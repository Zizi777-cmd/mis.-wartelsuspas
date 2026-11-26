/* ============================================================================
   core.js — API (fetch ke GAS), cache lokal (SWR), batch otomatis, UI dasar
   ============================================================================ */
'use strict';
const VERSI_FE = '1.0.0';
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const esc = (v) => String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, cls) => `<span class="ms${cls ? ' ' + cls : ''}" aria-hidden="true">${n}</span>`;
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- Format ---------- */
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const Fmt = {
  n: (x) => Number(x || 0).toLocaleString('id-ID'),
  pct: (x) => (Math.round(Number(x || 0) * 10) / 10).toLocaleString('id-ID') + '%',
  hp: (v) => { // 6281234567890 → 0812-3456-7890
    const s = String(v || '').replace(/\D/g, ''); if (!s) return '';
    const l = s.startsWith('62') ? '0' + s.slice(2) : s;
    return l.length > 8 ? l.slice(0, 4) + '-' + l.slice(4, 8) + '-' + l.slice(8) : l;
  },
  hp62: (v) => { let s = String(v || '').replace(/\D/g, ''); if (!s) return ''; if (s.startsWith('62')) return s; if (s.startsWith('0')) return '62' + s.slice(1); if (s.startsWith('8')) return '62' + s; return s; },
  tgl: (s, jam) => { // 'yyyy-MM-dd HH:mm' → '10 Nov 2026 14:05'
    if (!s) return '—'; const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/); if (!m) return esc(s);
    return `${+m[3]} ${BULAN[+m[2] - 1].slice(0, 3)} ${m[1]}${jam !== false && m[4] ? ' ' + m[4] + ':' + m[5] : ''}`;
  },
  tglPanjang: (s) => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${+m[3]} ${BULAN[+m[2] - 1]} ${m[1]}` : ''; },
  ymd: (d) => { d = d || new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; },
  addDays: (ymd, n) => { const [y, m, d] = ymd.split('-').map(Number); return Fmt.ymd(new Date(y, m - 1, d + n)); },
  inisial: (n) => String(n || '?').replace(/[^A-Za-z ]/g, ' ').trim().split(/\s+/).slice(0, 2).map((x) => x[0] || '').join('').toUpperCase() || '?',
  rentang: (a, b) => (a === b ? Fmt.tglPanjang(a) : `${Fmt.tglPanjang(a)} s/d ${Fmt.tglPanjang(b)}`)
};
const hpValid = (v) => /^628\d{7,11}$/.test(Fmt.hp62(v));

/* ---------- Penyimpanan lokal (aman bila localStorage tidak tersedia) ---------- */
const LS = {
  get(k, def) { try { const v = localStorage.getItem(k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } }
};
/** Cache SWR per pengguna: tampilkan dulu dari lokal, segarkan di belakang */
const Cache = {
  k(key) { return 'wtl_c_' + ((Sesi.me && Sesi.me.username) || '-') + '_' + key; },
  get(key) { return LS.get(this.k(key), null); },
  set(key, data) { if (!LS.set(this.k(key), { t: Date.now(), d: data })) this.bersih(); },
  segar(key, ms) { const c = this.get(key); return c && Date.now() - c.t < ms; },
  bersih() { try { Object.keys(localStorage).filter((k) => k.startsWith('wtl_c_')).forEach((k) => localStorage.removeItem(k)); } catch (e) { } }
};

/* ---------- Sesi ---------- */
const Sesi = {
  token: '', exp: 0, me: null,
  muat() { const s = LS.get('wtl_sesi', null); if (s && s.exp > Date.now()) Object.assign(this, s); return !!this.token; },
  simpan(token, exp, me) { Object.assign(this, { token, exp, me }); LS.set('wtl_sesi', { token, exp, me }); },
  hapus() { this.token = ''; this.exp = 0; this.me = null; LS.del('wtl_sesi'); },
  peran() { return (this.me && this.me.peran) || ''; },
  boleh(...r) { return r.indexOf(this.peran()) > -1; }
};

/* ---------- Pengukur performa (ketik Perf.table() di console) ---------- */
const Perf = {
  log: [],
  catat(a, total, server, cached) { this.log.push({ aksi: a, total, server, net: total - (server || 0), cache: cached ? '✓' : '' }); if (this.log.length > 200) this.log.shift(); },
  table() { console.table(this.log.slice(-40)); },
  summary() { const m = {}; this.log.forEach((x) => { (m[x.aksi] = m[x.aksi] || []).push(x.total); }); console.table(Object.keys(m).map((k) => ({ aksi: k, n: m[k].length, rata2_ms: Math.round(m[k].reduce((a, b) => a + b, 0) / m[k].length) }))); }
};

/* ---------- API ---------- */
const READ = /^(boot|dashboard|kontak\.(list|get|cek)|wbp\.list|laporan|rekap\.list|pejabat\.list|pengguna\.list|log\.list|crm\.(list|stats|detail)|notif\.(config|queue)|wa\.(audience|blastList)|sistem\.status)$/;
const _inflight = {}; let _writeEpoch = 0;
function gasUrl() { return (window.APP_CONFIG && window.APP_CONFIG.GAS_URL) || ''; }
function konfigSiap() { const u = gasUrl(); return /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(u) && !/GANTI|XXXX/.test(u); }

async function apiRun(action, data, opts) {
  opts = opts || {};
  if (!konfigSiap()) return { success: false, message: 'Konfigurasi belum lengkap: isi GAS_URL di js/config.js.' };
  const t0 = performance.now(), ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), opts.timeout || 60000);
  let res;
  try {
    const r = await fetch(gasUrl(), {
      method: 'POST', redirect: 'follow', signal: ctl.signal,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },        // text/plain = tanpa preflight CORS
      body: JSON.stringify({ action, token: Sesi.token, data: data || {} })
    });
    res = await r.json();
  } catch (e) {
    res = { success: false, message: e.name === 'AbortError' ? 'Server terlalu lama merespons. Periksa koneksi lalu coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.', offline: true };
  } finally { clearTimeout(to); }
  Perf.catat(action, Math.round(performance.now() - t0), res.ms, res.cached);
  if (res && res.code === 'AUTH' && action !== 'auth.login') { setTimeout(() => App.keluar('Sesi berakhir. Silakan masuk kembali.'), 0); }
  if (res && res.nq) Drain.jadwal();
  return res;
}
/** Panggil aksi. Baca yang identik & bersamaan digabung (dedupe); tulis menaikkan epoch. */
function api(action, data, opts) {
  if (!READ.test(action)) { _writeEpoch++; return apiRun(action, data, opts); }
  const k = _writeEpoch + '|' + action + '|' + Sesi.token + '|' + JSON.stringify(data || {});
  if (_inflight[k]) return _inflight[k];
  const p = apiRun(action, data, opts);
  _inflight[k] = p; p.finally(() => delete _inflight[k]);
  return p;
}
/** Penggabung batch otomatis: beberapa apiQ() dalam satu tik → 1 permintaan 'batch' */
const Batcher = {
  q: null,
  add(action, data) {
    return new Promise((res) => {
      if (!this.q) { this.q = []; setTimeout(() => this.flush(), 0); }
      this.q.push({ action, data: data || {}, res });
    });
  },
  async flush() {
    const q = this.q; this.q = null;
    if (q.length === 1) { q[0].res(await api(q[0].action, q[0].data)); return; }
    for (let i = 0; i < q.length; i += 10) {
      const part = q.slice(i, i + 10);
      const r = await api('batch', { calls: part.map((x) => ({ action: x.action, data: x.data })) });
      part.forEach((x, j) => x.res(r.success ? r.data.results[j] : r));
    }
  }
};
const apiQ = (action, data) => Batcher.add(action, data);

/** Antrean notifikasi: setelah aksi yang menambah antrean, minta server mengirim segera */
const Drain = {
  t: null, n: 0,
  jadwal() { clearTimeout(this.t); this.t = setTimeout(() => this.jalan(), 400); },
  async jalan() { const r = await apiRun('notif.drain', {}); if (r.success && r.data && r.data.info === 'diproses' && ++this.n < 3) this.jadwal(); else this.n = 0; }
};
/** Pemanasan server (cold start) — GET no-cors, maks 1x/4 menit */
function warmUp(scope) {
  if (!konfigSiap()) return;
  const k = 'wtl_warm_' + scope, t = Number(sessionStorage.getItem(k) || 0);
  if (Date.now() - t < 240000) return;
  try { sessionStorage.setItem(k, String(Date.now())); } catch (e) { }
  fetch(gasUrl() + '?w=' + scope, { mode: 'no-cors' }).catch(() => { });
}

/* ---------- Pustaka eksternal (dimuat saat dibutuhkan) ---------- */
const LIB = {
  chart: 'https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js',
  excel: 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js',
  jspdf: 'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js',
  autotable: 'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.4/dist/jspdf.plugin.autotable.min.js'
};
const _libs = {};
function muatScript(url) {
  if (_libs[url]) return _libs[url];
  _libs[url] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = url; s.async = true;
    s.onload = res; s.onerror = () => { delete _libs[url]; rej(new Error('Gagal memuat pustaka. Periksa koneksi internet.')); };
    document.head.appendChild(s);
  });
  return _libs[url];
}
const Lib = {
  chart: () => muatScript(LIB.chart).then(() => window.Chart),
  excel: () => muatScript(LIB.excel).then(() => window.ExcelJS),
  pdf: () => muatScript(LIB.jspdf).then(() => muatScript(LIB.autotable)).then(() => window.jspdf.jsPDF)
};
const _gbr = {};
function gambarDataUrl(src) {
  if (_gbr[src]) return _gbr[src];
  _gbr[src] = new Promise((res) => {
    const img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d').drawImage(img, 0, 0); try { res(c.toDataURL('image/jpeg', 0.92)); } catch (e) { res(null); } };
    img.onerror = () => res(null); img.src = src;
  });
  return _gbr[src];
}
function unduhBlob(blob, nama) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

/* ---------- UI: toast, modal, konfirmasi, drawer ---------- */
function toast(msg, type) {
  const box = $('#toasts'); if (!box) return;
  const ikon = { ok: 'check_circle', err: 'error', warn: 'warning' }[type] || 'info';
  const el = document.createElement('div'); el.className = 'toast ' + (type || '');
  el.innerHTML = ic(ikon) + `<div>${esc(msg)}</div>`;
  box.appendChild(el);
  setTimeout(() => { el.style.transition = 'opacity .3s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, type === 'err' ? 6000 : 3500);
}
function modal(o) {
  const ov = document.createElement('div'); ov.className = 'overlay';
  ov.innerHTML = `<div class="modal ${o.size || ''}" role="dialog" aria-modal="true">
    <div class="modal-h ${o.navy ? 'navy' : ''}"><div class="l">${o.icon ? `<div class="mic">${ic(o.icon)}</div>` : ''}<div><h3>${esc(o.title || '')}</h3>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</div></div>
      <button class="x" data-x title="Tutup">${ic('close')}</button></div>
    <div class="modal-b">${o.body || ''}</div>${o.foot ? `<div class="modal-f">${o.foot}</div>` : ''}</div>`;
  const close = () => { ov.remove(); document.removeEventListener('keydown', onKey); if (o.onClose) o.onClose(); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  ov.addEventListener('click', (e) => { if (e.target === ov && !o.sticky) close(); if (e.target.closest('[data-x]')) close(); });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(ov);
  const m = { el: ov, close, $: (s) => $(s, ov), $$: (s) => $$(s, ov) };
  if (o.onOpen) o.onOpen(m);
  const f = $('input:not([type=hidden]):not([disabled]),select,textarea', ov); if (f && !o.noFocus) setTimeout(() => f.focus(), 60);
  return m;
}
function konfirmasi(pesan, o) {
  o = o || {};
  return new Promise((res) => {
    let jawab = false;
    const m = modal({
      title: o.judul || 'Konfirmasi', icon: o.icon || (o.bahaya ? 'warning' : 'help'), noFocus: true,
      body: `<div style="font-size:14px;line-height:22px">${pesan}</div>`,
      foot: `<button class="btn ghost" data-x>Batal</button><button class="btn ${o.bahaya ? 'danger' : ''}" data-ya>${esc(o.ya || 'Ya, lanjutkan')}</button>`,
      onClose: () => res(jawab)
    });
    m.$('[data-ya]').onclick = () => { jawab = true; m.close(); };
  });
}
function drawer(o) {
  const ov = document.createElement('div'); ov.className = 'drawer-ov';
  const dr = document.createElement('aside'); dr.className = 'drawer';
  dr.innerHTML = `<div class="modal-h navy"><div class="l"><div class="mic">${ic(o.icon || 'edit')}</div><div><h3>${esc(o.title)}</h3>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</div></div><button class="x" data-x>${ic('close')}</button></div>
    <div class="modal-b">${o.body || ''}</div>${o.foot ? `<div class="modal-f">${o.foot}</div>` : ''}`;
  const close = () => { ov.remove(); dr.remove(); };
  ov.onclick = close; dr.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) close(); });
  document.body.append(ov, dr);
  const d = { el: dr, close, $: (s) => $(s, dr), $$: (s) => $$(s, dr) };
  if (o.onOpen) o.onOpen(d);
  return d;
}
/** Tombol sibuk saat menunggu server */
async function sibuk(btn, fn) {
  if (!btn) return fn();
  btn.classList.add('loading'); btn.disabled = true;
  try { return await fn(); } finally { btn.classList.remove('loading'); btn.disabled = false; }
}
function pesanHasil(r, okMsg) { if (r.success) { toast(r.message || okMsg || 'Berhasil.', 'ok'); return true; } toast(r.message || 'Terjadi kesalahan.', 'err'); return false; }

/* ---------- Komponen kecil ---------- */
const pillStatus = (v, jenis) => {
  const ok = v === 'Sudah';
  if (jenis === 'verif') return ok ? `<span class="pill ok">${ic('verified_user')}Terverifikasi</span>` : `<span class="pill warn">${ic('hourglass_top')}Belum Verifikasi</span>`;
  return ok ? `<span class="pill ok">${ic('check_circle')}Sudah Unduh</span>` : `<span class="pill warn">${ic('pending')}Belum Unduh</span>`;
};
const pillWA = (s) => s === 'Terdaftar' ? `<span class="pill ok" title="Terdaftar WhatsApp">✓ WA</span>` : s === 'Tidak Terdaftar' ? `<span class="pill err" title="Bukan nomor WhatsApp">✕ WA</span>` : `<span class="pill slate" title="Belum dicek">? WA</span>`;
function pager(total, hal, per, onGo) {
  const n = Math.max(1, Math.ceil(total / per)); const d = document.createElement('div'); d.className = 'pager';
  const a = Math.max(1, hal - 2), b = Math.min(n, a + 4), btns = [];
  btns.push(`<button data-p="${hal - 1}" ${hal <= 1 ? 'disabled' : ''} title="Sebelumnya">‹</button>`);
  for (let i = a; i <= b; i++) btns.push(`<button data-p="${i}" class="${i === hal ? 'on' : ''}">${i}</button>`);
  btns.push(`<button data-p="${hal + 1}" ${hal >= n ? 'disabled' : ''} title="Berikutnya">›</button>`);
  d.innerHTML = `<span>Menampilkan ${total ? Fmt.n((hal - 1) * per + 1) : 0}–${Fmt.n(Math.min(total, hal * per))} dari ${Fmt.n(total)} data</span><div class="pg">${btns.join('')}</div>`;
  d.addEventListener('click', (e) => { const b2 = e.target.closest('button[data-p]'); if (b2 && !b2.disabled) onGo(Number(b2.dataset.p)); });
  return d;
}
const skelRows = (n, cols) => Array.from({ length: n }, () => `<tr>${Array.from({ length: cols }, () => '<td><div class="skel"></div></td>').join('')}</tr>`).join('');
const kosong = (judul, teks, ikon) => `<div class="empty">${ic(ikon || 'inbox')}<b>${esc(judul)}</b>${esc(teks || '')}</div>`;
