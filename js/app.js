/* ============================================================================
   app.js — kerangka aplikasi: login, sidebar/topbar, navigasi bawah (HP), router
   ============================================================================ */
'use strict';
const Pages = {};
const MENU = [
  { grup: 'Navigasi Utama' },
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', roles: ['Admin', 'Petugas', 'Pimpinan'] },
  { id: 'input', label: 'Input Kontak', icon: 'person_add', roles: ['Admin', 'Petugas'] },
  { id: 'kontak', label: 'Daftar Kontak', icon: 'contact_phone', roles: ['Admin', 'Petugas', 'Pimpinan'], badge: 'belumVerifikasi' },
  { id: 'wbp', label: 'Data WBP', icon: 'badge', roles: ['Admin', 'Petugas', 'Pimpinan'] },
  { id: 'laporan', label: 'Laporan', icon: 'description', roles: ['Admin', 'Petugas', 'Pimpinan'] },
  { grup: 'Komunikasi' },
  { id: 'wa', label: 'WhatsApp & Notifikasi', icon: 'forum', roles: ['Admin'] },
  { id: 'crm', label: 'CRM Kontak', icon: 'groups', roles: ['Admin', 'Petugas', 'Pimpinan'] },
  { grup: 'Sistem' },
  { id: 'log', label: 'Log Aktivitas', icon: 'history', roles: ['Admin', 'Pimpinan'] },
  { id: 'pengaturan', label: 'Pengaturan', icon: 'settings', roles: ['Admin'] },
  { id: 'profil', label: 'Profil Saya', icon: 'account_circle', roles: ['Admin', 'Petugas', 'Pimpinan'], tersembunyi: true }
];

const App = {
  data: { pengaturan: {}, pejabat: [], badge: {}, hubungan: ['Istri', 'Suami', 'Anak', 'Ayah', 'Ibu', 'Saudara', 'Lainnya'] },
  gen: 0, rute: '',

  async mulai() {
    if (!konfigSiap()) { this.layarKonfig(); return; }
    if (!Sesi.muat()) { this.layarLogin(); return; }
    const c = Cache.get('boot');
    if (c) this.terapkanBoot(c.d);
    this.shell();
    this.buka();
    const r = await api('boot');
    if (r.success) { Cache.set('boot', r.data); this.terapkanBoot(r.data); this.segarkanShell(); }
    else if (!r.offline && r.code !== 'AUTH') toast(r.message, 'err');
    if (LS.get('wtl_wajib_ganti', false)) this.wajibGantiSandi();
  },
  terapkanBoot(d) {
    Object.assign(this.data, { pengaturan: d.pengaturan || {}, pejabat: d.pejabat || [], badge: d.badge || {}, hubungan: d.hubungan || this.data.hubungan });
    if (d.me) { Sesi.me = Object.assign({}, Sesi.me, d.me); LS.set('wtl_sesi', { token: Sesi.token, exp: Sesi.exp, me: Sesi.me }); }
  },
  set(k) { return this.data.pengaturan[k] || ''; },
  menuBoleh() { return MENU.filter((m) => !m.grup && m.roles.indexOf(Sesi.peran()) > -1); },
  aktif(gen) { return gen === this.gen; },

  /* ---------------- Layar konfigurasi belum lengkap ---------------- */
  layarKonfig() {
    $('#root').innerHTML = `<div class="login"><div class="login-l"><div><div class="login-logos"><img src="assets/logo-kementerian.jpg" alt=""><img src="assets/logo-pas.jpg" alt=""></div>
      <h1>WARTELSUSPAS</h1><div class="gold-line"></div></div></div>
      <div class="login-r"><div class="login-card"><h2>Konfigurasi belum lengkap</h2>
      <div class="banner warn">${ic('settings')}<div><b>GAS_URL belum diisi</b>Buka berkas <span class="mono">js/config.js</span>, tempel URL Web App Apps Script (berakhiran <span class="mono">/exec</span>), lalu unggah ulang ke GitHub.</div></div></div></div></div>`;
  },

  /* ---------------- Login ---------------- */
  layarLogin(pesan) {
    warmUp('pub');
    $('#root').innerHTML = `<div class="login">
      <div class="login-l"><div>
        <div class="login-logos"><img src="assets/logo-kementerian.jpg" alt="Logo Kementerian Imigrasi dan Pemasyarakatan"><img src="assets/logo-pas.jpg" alt="Logo Pemasyarakatan"></div>
        <h1>WARTELSUSPAS</h1><div class="gold-line"></div>
        <p>Pendataan Kontak Keluarga WBP — pemantauan unduh aplikasi & verifikasi keluarga, rekap harian, mingguan, dan bulanan.</p></div>
        <div class="foot" style="color:var(--on-navy);font-size:12px">${esc(LS.get('wtl_upt', '') || 'Direktorat Jenderal Pemasyarakatan')}</div></div>
      <div class="login-r"><form class="login-card" id="fLogin" autocomplete="on">
        <div><h2>Masuk</h2><div style="color:var(--text-2);font-size:13px;margin-top:4px">Gunakan akun yang diberikan Admin.</div></div>
        <div id="loginMsg">${pesan ? `<div class="banner info">${ic('info')}<div>${esc(pesan)}</div></div>` : ''}</div>
        <div class="f"><label for="lu">Username</label><div class="in-ic">${ic('person')}<input class="in" id="lu" name="username" autocomplete="username" autocapitalize="none" required></div></div>
        <div class="f"><label for="lp">Kata Sandi</label><div class="in-ic">${ic('lock')}<input class="in" id="lp" name="password" type="password" autocomplete="current-password" required>
          <button type="button" class="btn ghost icon tail" id="lpEye" title="Tampilkan sandi" style="height:26px;width:30px">${ic('visibility')}</button></div></div>
        <button class="btn block prim" type="submit" id="lBtn">${ic('login')}MASUK</button>
        <div class="cap">Akun dikunci 15 menit setelah 5x gagal masuk.</div>
      </form></div></div>`;
    $('#lpEye').onclick = () => { const p = $('#lp'); p.type = p.type === 'password' ? 'text' : 'password'; };
    $('#fLogin').onsubmit = async (e) => {
      e.preventDefault();
      const btn = $('#lBtn');
      await sibuk(btn, async () => {
        const r = await api('auth.login', { username: $('#lu').value.trim(), password: $('#lp').value, appUrl: location.origin + location.pathname });
        if (!r.success) { $('#loginMsg').innerHTML = `<div class="banner err">${ic('error')}<div>${esc(r.message)}</div></div>`; $('#lp').select(); return; }
        Sesi.simpan(r.data.token, r.data.exp, r.data.me);
        LS.set('wtl_wajib_ganti', !!r.data.mustChange);
        location.hash = '#/dashboard';
        this.mulai();
      });
    };
    setTimeout(() => $('#lu') && $('#lu').focus(), 50);
  },
  keluar(pesan) {
    Sesi.hapus(); Cache.bersih(); LS.del('wtl_wajib_ganti');
    this.layarLogin(pesan);
  },

  /* ---------------- Kerangka (sidebar + topbar + navigasi bawah) ---------------- */
  shell() {
    const p = this.data.pengaturan, me = Sesi.me || {};
    if (p.NAMA_UPT) LS.set('wtl_upt', p.NAMA_UPT);
    let nav = '', grup = '';
    MENU.forEach((m) => {
      if (m.grup) { grup = m.grup; return; }
      if (m.roles.indexOf(Sesi.peran()) === -1 || m.tersembunyi) return;
      if (grup) { nav += `<div class="nav-cap" style="margin-top:10px">${esc(grup)}</div>`; grup = ''; }
      nav += `<a href="#/${m.id}" data-r="${m.id}">${ic(m.icon)}<span>${esc(m.label)}</span>${m.badge ? `<span class="badge" data-badge="${m.badge}" hidden></span>` : ''}</a>`;
    });
    const bottom = this.menuBawah();
    $('#root').innerHTML = `<div id="app-shell">
      <aside class="sidebar"><div style="display:flex;flex-direction:column;min-height:0">
        <div class="brand"><img src="assets/logo-kementerian.jpg" alt=""><div><b>WARTELSUSPAS</b><small id="sbUpt">${esc(p.NAMA_UPT || '')}</small></div></div>
        <nav class="nav">${nav}</nav></div>
        <div class="side-foot"><div class="side-status"><span>${ic('verified_user', 'fill')} Sistem Aktif v${VERSI_FE}</span><span class="dot"></span></div>
          <button class="keluar" id="btnKeluar">${ic('logout')}<span>Keluar</span></button></div></aside>
      <header class="topbar"><div class="crumb"><img class="m-logo" src="assets/logo-kementerian.jpg" alt="" style="display:none"><span>Dashboard</span><span class="sep">/</span><b id="tbJudul">…</b></div>
        <div class="top-r"><span class="role-pill"><i></i>${esc(me.peran || '')}</span><span class="sep" style="width:1px;height:20px;background:var(--s-highest)"></span>
          <button class="me" id="btnMe" title="Profil saya"><span class="avatar">${esc(Fmt.inisial(me.nama))}</span><span class="who"><b>${esc(me.nama || me.username || '')}</b><small>${me.nip ? 'NIP. ' + esc(me.nip) : esc(me.jabatan || me.username || '')}</small></span>${ic('expand_more', 'hide-m')}</button></div></header>
      <main class="main"><div class="wrap" id="page"></div></main>
      <nav class="bottom-nav">${bottom}</nav></div>`;
    $('#btnKeluar').onclick = async () => { if (await konfirmasi('Keluar dari aplikasi?', { ya: 'Keluar', icon: 'logout' })) this.keluar('Anda telah keluar.'); };
    $('#btnMe').onclick = () => { location.hash = '#/profil'; };
    $$('.bottom-nav a[data-lain]').forEach((a) => a.onclick = (e) => { e.preventDefault(); this.menuLainnya(); });
    this.segarkanBadge();
  },
  menuBawah() {
    const ids = ['dashboard', Sesi.boleh('Admin', 'Petugas') ? 'input' : 'crm', 'kontak', 'laporan'];
    const L = { dashboard: 'Beranda', input: 'Input', kontak: 'Kontak', laporan: 'Laporan', crm: 'CRM' };
    return ids.map((id) => { const m = MENU.find((x) => x.id === id); return `<a href="#/${id}" data-r="${id}">${ic(m.icon)}<span>${L[id]}</span>${m.badge ? `<span class="badge" data-badge="${m.badge}" hidden></span>` : ''}</a>`; }).join('')
      + `<a href="#" data-lain>${ic('menu')}<span>Lainnya</span></a>`;
  },
  menuLainnya() {
    const ids = ['dashboard', 'input', 'kontak', 'laporan'];
    const items = this.menuBoleh().filter((m) => ids.indexOf(m.id) === -1 || (m.id === 'input' && !Sesi.boleh('Admin', 'Petugas')));
    const m = modal({
      title: 'Menu Lainnya', icon: 'apps', noFocus: true,
      body: `<div class="grid g2" style="grid-template-columns:1fr 1fr">${items.map((x) => `<a class="btn sec" style="height:56px;justify-content:flex-start" href="#/${x.id}">${ic(x.icon)}${esc(x.label)}</a>`).join('')}
        <button class="btn danger-o" style="height:56px;justify-content:flex-start" data-keluar>${ic('logout')}Keluar</button></div>`
    });
    m.$$('a').forEach((a) => a.addEventListener('click', () => m.close()));
    m.$('[data-keluar]').onclick = () => { m.close(); this.keluar('Anda telah keluar.'); };
  },
  segarkanShell() {
    const sb = $('#sbUpt'); if (sb) sb.textContent = this.set('NAMA_UPT');
    this.segarkanBadge();
  },
  segarkanBadge() {
    $$('[data-badge]').forEach((b) => { const n = this.data.badge[b.dataset.badge] || 0; b.textContent = n > 999 ? '999+' : n; b.hidden = !n; });
  },
  async perbaruiBadge() {
    const r = await api('boot');
    if (r.success) { Cache.set('boot', r.data); this.terapkanBoot(r.data); this.segarkanBadge(); }
  },

  /* ---------------- Router ---------------- */
  buka() {
    const h = location.hash.replace(/^#\/?/, '');
    const [id, qs] = h.split('?');
    const boleh = this.menuBoleh().map((m) => m.id);
    const rute = boleh.indexOf(id) > -1 ? id : 'dashboard';
    if (rute !== id) { history.replaceState(null, '', '#/' + rute); }
    const q = {}; (qs || '').split('&').filter(Boolean).forEach((p) => { const [k, v] = p.split('='); q[decodeURIComponent(k)] = decodeURIComponent(v || ''); });
    this.rute = rute; const gen = ++this.gen;
    const m = MENU.find((x) => x.id === rute);
    $$('.nav a, .bottom-nav a').forEach((a) => a.classList.toggle('aktif', a.dataset.r === rute));
    const tb = $('#tbJudul'); if (tb) tb.textContent = m.label;
    document.title = m.label + ' — WARTELSUSPAS';
    const el = $('#page'); if (!el) return;
    el.className = 'wrap' + (rute === 'input' || rute === 'profil' ? ' narrow' : '');
    el.innerHTML = '';
    window.scrollTo(0, 0);
    const pg = Pages[rute];
    if (!pg) { el.innerHTML = kosong('Halaman belum tersedia', '', 'construction'); return; }
    Promise.resolve(pg.render(el, q, gen)).catch((e) => { console.error(e); if (this.aktif(gen)) el.innerHTML = kosong('Terjadi kesalahan', e.message, 'error'); });
  },

  /* ---------------- Wajib ganti sandi (akun baru / reset) ---------------- */
  wajibGantiSandi() {
    const m = modal({
      title: 'Ganti Kata Sandi Sementara', sub: 'Wajib sebelum melanjutkan', icon: 'key', navy: true, sticky: true,
      body: `<div class="banner warn">${ic('shield')}<div>Akun Anda memakai kata sandi sementara. Buat kata sandi baru (min. 8 karakter, huruf + angka).</div></div>
        <div class="f"><label>Kata sandi sementara</label><input class="in" type="password" id="gs1" autocomplete="current-password"></div>
        <div class="f"><label>Kata sandi baru</label><input class="in" type="password" id="gs2" autocomplete="new-password"></div>
        <div class="f"><label>Ulangi kata sandi baru</label><input class="in" type="password" id="gs3" autocomplete="new-password"></div>`,
      foot: `<span></span><button class="btn" id="gsBtn">${ic('save')}Simpan Kata Sandi</button>`
    });
    m.el.querySelector('[data-x]').style.display = 'none';
    m.$('#gsBtn').onclick = (e) => sibuk(e.currentTarget, async () => {
      const a = m.$('#gs2').value, b = m.$('#gs3').value;
      if (a !== b) { toast('Ulangan kata sandi tidak sama.', 'err'); return; }
      const r = await api('auth.gantiSandi', { lama: m.$('#gs1').value, baru: a });
      if (pesanHasil(r)) { Sesi.simpan(r.data.token, r.data.exp, Sesi.me); LS.del('wtl_wajib_ganti'); m.close(); }
    });
  }
};

document.addEventListener('DOMContentLoaded', () => {
  window.addEventListener('hashchange', () => { if (Sesi.token && $('#page')) App.buka(); });
  App.mulai();
});
