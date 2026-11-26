/* ============================================================================
   pages-kontak.js — Dashboard, Input Kontak, Daftar Kontak, Data WBP
   ============================================================================ */
'use strict';
/** Buang cache lokal data setelah aksi tulis (server punya cache berversi sendiri) */
function invalidasi() {
  try { Object.keys(localStorage).filter((k) => /^wtl_c_.*_(dash|kontak|lap|crm|wbp)/.test(k)).forEach((k) => localStorage.removeItem(k)); } catch (e) { }
  App.perbaruiBadge();
}
async function dataWbp(paksa) {
  const c = Cache.get('wbp');
  if (c && !paksa && Date.now() - c.t < 300000) return c.d;
  const r = await api('wbp.list', {});
  if (r.success) { Cache.set('wbp', r.data.rows); return r.data.rows; }
  if (c) return c.d;
  toast(r.message, 'err'); return [];
}
const opsiHub = (sel) => App.data.hubungan.map((h) => `<option ${h === sel ? 'selected' : ''}>${esc(h)}</option>`).join('');
const _charts = {};
function chartBaru(id, cfg) { if (_charts[id]) { _charts[id].destroy(); } const el = document.getElementById(id); if (!el) return null; _charts[id] = new Chart(el, cfg); return _charts[id]; }

/* ============================================================================
   DASHBOARD
   ============================================================================ */
Pages.dashboard = {
  st: { per: 'bulan', dari: '', sampai: '', mode: '' },
  rentang() {
    const s = this.st, hari = Fmt.ymd();
    if (s.per === 'hari') return { dari: hari, sampai: hari };
    if (s.per === 'minggu') { const d = new Date(); const dow = (d.getDay() + 6) % 7; return { dari: Fmt.addDays(hari, -dow), sampai: hari }; }
    if (s.per === 'rentang' && s.dari && s.sampai) return { dari: s.dari, sampai: s.sampai };
    return { dari: hari.slice(0, 8) + '01', sampai: hari };
  },
  async render(el, q, gen) {
    const upt = App.set('NAMA_UPT');
    el.innerHTML = `<div class="ph"><div><h1>Dashboard Pemantauan Wartelsuspas</h1><p>${upt ? esc(upt) + ' — ' : ''}Capaian unduh aplikasi &amp; verifikasi keluarga WBP.</p></div>
      <div class="ph-act">${Sesi.boleh('Admin', 'Petugas') ? `<a class="btn" href="#/input">${ic('person_add')}Input Kontak</a>` : ''}<a class="btn sec" href="#/laporan">${ic('description')}Laporan</a></div></div>
      <div class="card mb"><div class="card-b row" style="padding:12px 16px">
        <div class="seg" id="dSeg">${[['hari', 'Hari Ini'], ['minggu', 'Minggu Ini'], ['bulan', 'Bulan Ini'], ['rentang', 'Rentang Tanggal']].map(([k, l]) => `<button data-p="${k}" class="${this.st.per === k ? 'on' : ''}">${l}</button>`).join('')}</div>
        <div class="row ${this.st.per === 'rentang' ? '' : 'hidden'}" id="dRg"><input type="date" class="in sm" id="dDari" value="${this.st.dari}" style="width:150px"><span>s/d</span><input type="date" class="in sm" id="dSampai" value="${this.st.sampai}" style="width:150px"><button class="btn sm" id="dTerap">Terapkan</button></div>
        <span class="sp"></span><span id="dInfo" style="font-size:12px;color:var(--text-2)"></span>
        <button class="btn ghost sm" id="dSegar" title="Ambil data terbaru dari server">${ic('refresh')}Segarkan</button></div></div>
      <div id="dBody">${this.kerangka()}</div>`;
    $('#dSeg').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; this.st.per = b.dataset.p; if (b.dataset.p === 'rentang') { $('#dRg').classList.remove('hidden'); $$('#dSeg button').forEach((x) => x.classList.toggle('on', x === b)); return; } this.render(el, q, gen); };
    $('#dTerap').onclick = () => { this.st.dari = $('#dDari').value; this.st.sampai = $('#dSampai').value; if (!this.st.dari || !this.st.sampai) { toast('Isi kedua tanggal.', 'warn'); return; } this.muat(gen); };
    $('#dSegar').onclick = (e) => sibuk(e.currentTarget, () => this.muat(gen, true));
    await this.muat(gen);
  },
  kerangka() {
    return `<div class="grid g4">${'<div class="card kpi"><div class="skel" style="width:60%"></div><div class="skel" style="height:34px;width:40%"></div><div class="skel"></div></div>'.repeat(4)}</div>
      <div class="grid g-73 mt"><div class="card card-b"><div class="skel" style="height:260px"></div></div><div class="card card-b"><div class="skel" style="height:260px"></div></div></div>`;
  },
  async muat(gen, fresh) {
    const rg = this.rentang(), key = 'dash_' + rg.dari + '_' + rg.sampai + '_' + (this.st.mode || '');
    const c = Cache.get(key);
    if (c && !fresh) this.tampil(c.d, gen);
    if (c && !fresh && Date.now() - c.t < 30000) return;
    const r = await api('dashboard', Object.assign({}, rg, { mode: this.st.mode, _fresh: !!fresh }));
    if (!App.aktif(gen)) return;
    if (!r.success) { if (!c) $('#dBody').innerHTML = kosong('Gagal memuat dashboard', r.message, 'cloud_off'); else toast(r.message, 'err'); return; }
    Cache.set(key, r.data); this.tampil(r.data, gen);
    if (fresh) App.perbaruiBadge();
  },
  async tampil(d, gen) {
    const k = d.kini, tg = d.target, persenU = k.persenUnduh, persenV = k.persenVerif;
    const delta = (a, b) => { const x = a - b; return x === 0 ? `<span>sama dgn periode lalu</span>` : `<span class="${x > 0 ? 'up' : 'down'}">${ic(x > 0 ? 'trending_up' : 'trending_down')} ${x > 0 ? '+' : ''}${Fmt.n(x)}</span> <span>vs periode lalu</span>`; };
    $('#dInfo').textContent = 'Periode: ' + Fmt.rentang(d.periode.dari, d.periode.sampai);
    $('#dBody').innerHTML = `<div class="grid g4">
      <div class="card kpi klik" data-go="#/kontak"><div class="t"><div><div class="lbl">Total Kontak Terdata</div><div class="val"><b>${Fmt.n(k.total)}</b><span style="font-size:12px;color:var(--text-2)">kontak</span></div></div><div class="ic">${ic('contacts')}</div></div>
        <div class="ft"><span><b class="up">+${Fmt.n(k.baru)}</b> baru di periode ini</span><span>${Fmt.n(d.total.wbp)} WBP</span></div></div>
      <div class="card kpi klik" data-go="#/kontak?unduh=Belum"><div class="t"><div><div class="lbl">Capaian Unduh Aplikasi</div><div class="val"><b>${Fmt.n(k.sudahUnduh)}</b><span class="pill ${persenU >= tg ? 'ok' : 'warn'}">${Fmt.pct(persenU)}</span></div></div><div class="ic">${ic('install_mobile')}</div></div>
        <div><div class="bar"><i style="width:${Math.min(100, persenU)}%"></i><span class="tgt" style="left:${Math.min(99, tg)}%" title="Target ${tg}%"></span></div>
        <div class="ft" style="margin-top:6px"><span>Target: ${tg}%</span><span class="down">${Fmt.n(k.belumUnduh)} Belum Unduh</span></div></div></div>
      <div class="card kpi klik" data-go="#/kontak?verif=Belum"><div class="t"><div><div class="lbl">Verifikasi Keluarga</div><div class="val"><b>${Fmt.n(k.sudahVerif)}</b><span class="pill soft">${Fmt.pct(persenV)}</span></div></div><div class="ic">${ic('verified_user')}</div></div>
        <div><div class="bar navy"><i style="width:${Math.min(100, persenV)}%"></i></div>
        <div class="ft" style="margin-top:6px"><span class="up">${Fmt.n(k.sudahVerif)} Terverifikasi</span><span style="color:#b45309;font-weight:600">${Fmt.n(k.belumVerif)} Belum</span></div></div></div>
      <div class="card kpi"><div class="t"><div><div class="lbl">Aktivitas Periode Ini</div><div class="val"><b>${Fmt.n(k.unduhBaru)}</b><span style="font-size:12px;color:var(--text-2)">unduh · ${Fmt.n(k.verifBaru)} verifikasi</span></div></div><div class="ic">${ic('bolt')}</div></div>
        <div class="ft">${delta(k.baru, d.lalu.baru)}</div></div></div>
      <div class="grid g-73 mt">
        <div class="card"><div class="card-h"><div><h3>Tren ${d.mode === 'harian' ? 'Harian' : d.mode === 'mingguan' ? 'Mingguan' : 'Bulanan'}</h3><p>Kontak baru, unduh aplikasi baru, dan verifikasi baru</p></div>
          <div class="seg" id="dMode">${['harian', 'mingguan', 'bulanan'].map((m) => `<button data-m="${m}" class="${d.mode === m ? 'on' : ''}">${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}</div></div>
          <div class="card-b" style="padding-top:0"><div class="chart-box"><canvas id="cTren"></canvas></div></div></div>
        <div class="card"><div class="card-h"><div><h3>Komposisi Status</h3><p>Seluruh kontak s/d akhir periode</p></div></div>
          <div class="card-b" style="padding-top:0;display:flex;flex-direction:column;gap:18px">
            <div class="donut-wrap"><div class="chart-box"><canvas id="cU"></canvas></div><div class="legend"><b style="color:var(--primary)">Unduh Aplikasi</b><span><i style="background:#2E7D32"></i>Sudah: ${Fmt.n(k.sudahUnduh)}</span><span><i style="background:#F59E0B"></i>Belum: ${Fmt.n(k.belumUnduh)}</span></div></div>
            <div class="donut-wrap"><div class="chart-box"><canvas id="cV"></canvas></div><div class="legend"><b style="color:var(--primary)">Verifikasi Keluarga</b><span><i style="background:#0B2545"></i>Sudah: ${Fmt.n(k.sudahVerif)}</span><span><i style="background:#F59E0B"></i>Belum: ${Fmt.n(k.belumVerif)}</span></div></div>
          </div></div></div>
      <div class="grid g-73 mt">
        <div class="card"><div class="card-h"><div><h3>Belum Verifikasi Terbaru</h3><p>Kontak terbaru yang perlu diverifikasi petugas</p></div><a class="linkbtn" href="#/kontak?verif=Belum">Lihat semua ${ic('arrow_forward')}</a></div>
          <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nama Keluarga</th><th>WBP</th><th>No HP</th><th class="c">Unduh</th>${Sesi.boleh('Admin', 'Petugas') ? '<th></th>' : ''}</tr></thead>
          <tbody>${d.belumVerifTerbaru.length ? d.belumVerifTerbaru.map((x) => `<tr><td><b>${esc(x.nama)}</b><span class="sub">${esc(x.hub)} · ${Fmt.tgl(x.tgl)}</span></td><td>${esc(x.wbp)}<span class="sub">${esc(x.reg)}</span></td><td class="mono">${Fmt.hp(x.hp)}</td><td class="c">${pillStatus(x.unduh)}</td>${Sesi.boleh('Admin', 'Petugas') ? `<td class="aksi"><button class="btn gold xs" data-verif="${x.hp}">${ic('verified')}Verifikasi</button></td>` : ''}</tr>`).join('') : `<tr><td colspan="5">${kosong('Semua kontak sudah terverifikasi', 'Tidak ada pekerjaan tertunda.', 'task_alt')}</td></tr>`}</tbody></table></div></div>
        <div class="card"><div class="card-h"><div><h3>Sebaran Hubungan</h3><p>Dari seluruh kontak terdaftar</p></div></div><div class="card-b hbar" style="padding-top:0">${this.hbar(d.hubungan)}</div></div></div>`;
    $$('[data-go]', $('#dBody')).forEach((c) => c.onclick = () => { location.hash = c.dataset.go; });
    $('#dMode').onclick = (e) => { const b = e.target.closest('button'); if (b) { this.st.mode = b.dataset.m; this.muat(gen); } };
    $$('[data-verif]').forEach((b) => b.onclick = () => sibuk(b, async () => {
      const r = await api('kontak.status', { hps: [b.dataset.verif], jenis: 'verif', nilai: 'Sudah' });
      if (pesanHasil(r)) { invalidasi(); this.muat(gen, true); }
    }));
    try {
      await Lib.chart(); if (!App.aktif(gen)) return;
      Chart.defaults.font.family = 'Inter, system-ui, sans-serif'; Chart.defaults.color = '#44474e';
      const lbl = d.tren.map((t) => d.mode === 'bulanan' ? BULAN[+t.dari.slice(5, 7) - 1].slice(0, 3) + ' ' + t.dari.slice(2, 4) : d.mode === 'mingguan' ? Fmt.tgl(t.dari, false).replace(/ \d{4}$/, '') + '–' + Fmt.tgl(t.sampai, false).replace(/ \d{4}$/, '') : Fmt.tgl(t.dari, false).replace(/ \d{4}$/, ''));
      const ds = (label, key, color) => ({ label, data: d.tren.map((t) => t[key]), borderColor: color, backgroundColor: color + '22', tension: .25, cubicInterpolationMode: 'monotone', fill: key === 'baru', pointRadius: d.tren.length > 40 ? 0 : 3, borderWidth: 2 });
      chartBaru('cTren', { type: 'line', data: { labels: lbl, datasets: [ds('Kontak Baru', 'baru', '#0B2545'), ds('Unduh Baru', 'unduh', '#2E7D32'), ds('Verifikasi Baru', 'verif', '#C9A227')] },
        options: { maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, usePointStyle: true } } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#eef2f8' } }, x: { grid: { display: false } } } } });
      const donut = (id, a, b, ca) => chartBaru(id, { type: 'doughnut', data: { labels: ['Sudah', 'Belum'], datasets: [{ data: [a, b], backgroundColor: [ca, '#F59E0B'], borderWidth: 0 }] }, options: { cutout: '68%', maintainAspectRatio: false, plugins: { legend: { display: false } } } });
      donut('cU', k.sudahUnduh, k.belumUnduh, '#2E7D32'); donut('cV', k.sudahVerif, k.belumVerif, '#0B2545');
    } catch (e) { $$('.chart-box').forEach((b) => { b.innerHTML = `<div class="empty" style="padding:20px">${esc(e.message)}</div>`; }); }
  },
  hbar(h) {
    const tot = Object.values(h).reduce((a, b) => a + b, 0) || 1;
    const items = Object.keys(h).sort((a, b) => h[b] - h[a]);
    if (!items.length) return kosong('Belum ada data', '', 'bar_chart');
    return items.map((k) => `<div class="it"><div class="t"><span>${esc(k)}</span><b>${Fmt.n(h[k])} <span style="color:var(--text-2);font-weight:500">(${Math.round(h[k] / tot * 100)}%)</span></b></div><div class="bar navy"><i style="width:${h[k] / tot * 100}%"></i></div></div>`).join('');
  }
};

/* ============================================================================
   INPUT KONTAK
   ============================================================================ */
Pages.input = {
  async render(el, q, gen) {
    this.wbp = null; this.dup = null;
    el.innerHTML = `<div class="ph"><div><a class="back" href="#/kontak">${ic('arrow_back')}Kembali ke Daftar Kontak</a>
        <h1>Pendaftaran Kontak Keluarga WBP</h1><p>Pendataan nomor telepon keluarga WBP, status unduh aplikasi Wartelsuspas, dan verifikasi keluarga.</p></div>
        <div class="row"><span class="pill soft">${ic('add_circle')}Mode Tambah Baru</span><span class="pill info">${ic('sync_saved_locally')}Validasi Otomatis</span></div></div>
      <form class="card" id="fK" novalidate style="overflow:visible">
        <div class="sect"><div class="sec-h"><div class="l"><div class="sec-no">01</div><div><h2>Data Warga Binaan (WBP)</h2><p>Pilih WBP yang akan dihubungi / menghubungi keluarga</p></div></div>
          <button type="button" class="linkbtn" id="kWbpBaru">${ic('person_add')}Tambah WBP Baru</button></div>
          <div id="kWbpPilih"></div></div>
        <div class="sect"><div class="sec-h"><div class="l"><div class="sec-no">02</div><div><h2>Data Identitas Keluarga WBP</h2><p>Kerabat yang didaftarkan untuk layanan komunikasi Wartelsuspas</p></div></div></div>
          <div class="grid g2">
            <div class="f"><label>Nama Lengkap Keluarga <span class="req">*</span></label><div class="in-ic">${ic('person')}<input class="in" id="kNama" maxlength="120" placeholder="Contoh: Siti Aminah" autocomplete="off"></div><span class="hint">Sesuai KTP</span></div>
            <div class="f"><label>Hubungan dengan WBP <span class="req">*</span></label><div class="in-ic">${ic('family_restroom')}<select class="in" id="kHub"><option value="">— Pilih hubungan —</option>${opsiHub('')}</select></div></div>
            <div class="f"><label><span>Nomor HP / WhatsApp <span class="req">*</span></span><span class="kanan" style="color:var(--secondary);font-weight:600">${ic('shield')} Cek nomor ganda aktif</span></label>
              <div class="in-pre" id="kHpBox"><span class="pre">${ic('call')}+62</span><input id="kHp" inputmode="tel" placeholder="812-4490-1123" autocomplete="off"></div><span class="hint" id="kHpHint">Boleh diketik 08…, 62…, atau +62…; disimpan otomatis sebagai 628…</span></div>
            <div class="f"><label>Email <span style="font-weight:400;color:var(--muted)">(opsional)</span></label><div class="in-ic">${ic('mail')}<input class="in" id="kEmail" type="email" maxlength="120" placeholder="nama@email.com"></div></div>
          </div>
          <div id="kDup"></div></div>
        <div class="sect"><div class="sec-h"><div class="l"><div class="sec-no">03</div><div><h2>Status Awal &amp; Verifikasi</h2><p>Status unduh aplikasi dan verifikasi keluarga (bawaan: Belum)</p></div></div></div>
          <div class="grid g2">
            <div class="stat-box"><div class="h"><span>${ic('smartphone')} Status Unduh Aplikasi Wartelsuspas</span></div><div class="radio-cards">
              <label class="rc belum"><input type="radio" name="kU" value="Belum" checked><span class="t">Belum Unduh ${ic('pending')}</span><small>Bawaan saat pendaftaran</small></label>
              <label class="rc sudah"><input type="radio" name="kU" value="Sudah"><span class="t">Sudah Unduh ${ic('check_circle')}</span><small>Terpasang di HP keluarga</small></label></div></div>
            <div class="stat-box"><div class="h"><span>${ic('verified')} Status Verifikasi Keluarga</span></div><div class="radio-cards">
              <label class="rc belum"><input type="radio" name="kV" value="Belum" checked><span class="t">Belum Verifikasi ${ic('hourglass_empty')}</span><small>Menunggu pemeriksaan KTP/KK</small></label>
              <label class="rc sudah"><input type="radio" name="kV" value="Sudah"><span class="t">Terverifikasi ${ic('verified_user')}</span><small>Dokumen sudah dicek petugas</small></label></div></div>
          </div>
          <div class="f"><label>Catatan / Keterangan <span style="font-weight:400;color:var(--muted)">(opsional)</span></label><textarea class="in" id="kKet" rows="3" maxlength="500" placeholder="Misal: kendala perangkat keluarga, permintaan khusus…"></textarea></div></div>
        <div class="modal-f" style="padding:16px 24px;border-radius:0 0 12px 12px">
          <a class="btn ghost" href="#/kontak">Batal</a>
          <div class="row"><button type="button" class="btn sec" id="kLagi">${ic('add')}Simpan &amp; Tambah Lagi</button><button type="submit" class="btn prim" id="kSimpan">${ic('save')}Simpan Data Kontak</button></div></div>
      </form>`;
    this.form = $('#fK');
    const list = await dataWbp();
    if (!App.aktif(gen)) return;
    this.daftar = list;
    const awal = q.reg ? list.find((w) => w.reg === q.reg) : null;
    this.tampilWbp(awal);
    $('#kWbpBaru').onclick = () => modalWbp(null, (w) => { this.daftar.push(w); this.tampilWbp(w); });
    const cek = debounce(() => this.cekHp(), 450);
    $('#kHp').addEventListener('input', () => { this.dup = null; $('#kHpBox').classList.remove('bad'); cek(); });
    this.form.onsubmit = (e) => { e.preventDefault(); this.simpan($('#kSimpan'), false); };
    $('#kLagi').onclick = (e) => this.simpan(e.currentTarget, true);
  },
  tampilWbp(w) {
    const box = $('#kWbpPilih'); this.wbp = w || null;
    if (w) {
      box.innerHTML = `<div class="wbp-card"><div class="l"><div class="wbp-ava">${esc(Fmt.inisial(w.nama))}</div><div style="min-width:0">
        <div class="row"><b>${esc(w.nama)}</b><span class="reg">${esc(w.reg)}</span><span class="pill ok">● ${esc(w.status || 'Aktif')}</span></div>
        <span style="font-size:12px;color:var(--text-2)">${ic('group')} ${Fmt.n(w.kontak || 0)} kontak keluarga terdaftar</span></div></div>
        <button type="button" class="btn sec sm" id="kGanti">${ic('swap_horiz')}Ganti WBP</button></div>`;
      $('#kGanti').onclick = () => this.tampilWbp(null);
      return;
    }
    box.innerHTML = `<div class="combo"><div class="in-ic">${ic('search')}<input class="in" id="kCari" placeholder="Ketik nama WBP atau No. Registrasi…" autocomplete="off"></div><div class="combo-list hidden" id="kList"></div></div>
      <span class="hint" style="font-size:12px;color:var(--muted)">${Fmt.n(this.daftar.filter((x) => x.status === 'Aktif').length)} WBP aktif. WBP berstatus Bebas/Pindah tidak ditampilkan.</span>`;
    pasangCombo($('#kCari'), $('#kList'), () => this.daftar.filter((x) => x.status === 'Aktif'), (x) => this.tampilWbp(x));
  },
  async cekHp() {
    const v = $('#kHp').value, hint = $('#kHpHint'), box = $('#kDup');
    if (!v.trim()) { hint.textContent = 'Boleh diketik 08…, 62…, atau +62…'; box.innerHTML = ''; return; }
    if (!hpValid(v)) { hint.innerHTML = `<span style="color:var(--err)">Nomor belum valid (10–14 digit, diawali 08/62/+62).</span>`; box.innerHTML = ''; return; }
    hint.textContent = 'Memeriksa nomor…';
    const r = await api('kontak.cek', { hp: v });
    if ($('#kHp').value !== v) return;
    if (!r.success) { hint.textContent = ''; return; }
    if (r.data.ada) {
      this.dup = r.data.kontak; $('#kHpBox').classList.add('bad');
      hint.innerHTML = `<span style="color:var(--err)">Nomor sudah terdaftar.</span>`;
      box.innerHTML = `<div class="banner warn mt">${ic('warning')}<div style="flex:1"><div class="row"><b>Peringatan: Nomor Ganda / Sudah Terdaftar</b><span class="pill warn">DUPLIKAT</span></div>
        Nomor <b class="mono">${Fmt.hp(r.data.hp)}</b> sudah tercatat atas nama <b>${esc(this.dup.nama)}</b> (${esc(this.dup.hub)}) untuk WBP <b>${esc(this.dup.wbp)} (${esc(this.dup.reg)})</b>.
        <div class="row" style="margin-top:8px"><button type="button" class="btn sec xs" id="kLihatDup">${ic('visibility')}Lihat / Ubah Kontak Terdaftar</button></div></div></div>`;
      $('#kLihatDup').onclick = () => drawerKontak(this.dup, () => { });
    } else { hint.innerHTML = `<span style="color:var(--ok)">${ic('check_circle')} Nomor tersedia — akan disimpan sebagai ${r.data.hp}</span>`; box.innerHTML = ''; }
  },
  async simpan(btn, lagi) {
    const f = { reg: this.wbp && this.wbp.reg, nama: $('#kNama').value.trim(), hub: $('#kHub').value, hp: $('#kHp').value, email: $('#kEmail').value.trim(), unduh: $('input[name=kU]:checked').value, verif: $('input[name=kV]:checked').value, ket: $('#kKet').value.trim() };
    $$('.in.bad', this.form).forEach((x) => x.classList.remove('bad'));
    if (!f.reg) { toast('Pilih WBP terlebih dahulu.', 'warn'); const c = $('#kCari'); if (c) { c.classList.add('bad'); c.focus(); } return; }
    if (!f.nama) { $('#kNama').classList.add('bad'); $('#kNama').focus(); toast('Nama keluarga wajib diisi.', 'warn'); return; }
    if (!f.hub) { $('#kHub').classList.add('bad'); toast('Pilih hubungan dengan WBP.', 'warn'); return; }
    if (!hpValid(f.hp)) { $('#kHpBox').classList.add('bad'); $('#kHp').focus(); toast('Nomor HP tidak valid.', 'warn'); return; }
    if (this.dup) { toast('Nomor sudah terdaftar. Gunakan nomor lain atau ubah kontak yang ada.', 'err'); return; }
    await sibuk(btn, async () => {
      const r = await api('kontak.save', f);
      if (!r.success) { if (r.code === 'DUPLIKAT') this.cekHp(); toast(r.message, 'err'); return; }
      toast(r.message, 'ok'); invalidasi();
      const w = this.daftar.find((x) => x.reg === f.reg); if (w) w.kontak = (w.kontak || 0) + 1;
      if (lagi) {
        ['kNama', 'kHp', 'kEmail', 'kKet'].forEach((id) => { $('#' + id).value = ''; });
        $('#kHub').value = ''; $('input[name=kU][value=Belum]').checked = true; $('input[name=kV][value=Belum]').checked = true;
        $('#kDup').innerHTML = ''; $('#kHpHint').textContent = 'Kontak tersimpan. Lanjutkan kontak keluarga berikutnya untuk WBP yang sama.';
        this.tampilWbp(w || this.wbp); $('#kNama').focus();
      } else location.hash = '#/kontak';
    });
  }
};
/** Combobox pencarian WBP (keyboard: ↑ ↓ Enter) */
function pasangCombo(input, list, sumber, pilih) {
  let hl = 0, hasil = [];
  const gambar = () => {
    const q = input.value.trim().toLowerCase();
    hasil = sumber().filter((w) => !q || w.nama.toLowerCase().includes(q) || w.reg.toLowerCase().includes(q)).slice(0, 40);
    list.classList.remove('hidden');
    list.innerHTML = hasil.length ? hasil.map((w, i) => `<button type="button" data-i="${i}" class="${i === hl ? 'hl' : ''}"><span class="reg">${esc(w.reg)}</span><span style="flex:1">${esc(w.nama)}</span><span style="font-size:11px;color:var(--text-2)">${w.kontak || 0} kontak</span></button>`).join('')
      : `<div class="none">Tidak ditemukan. Gunakan "Tambah WBP Baru".</div>`;
  };
  input.addEventListener('input', () => { hl = 0; gambar(); });
  input.addEventListener('focus', gambar);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { hl = Math.min(hl + 1, hasil.length - 1); gambar(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { hl = Math.max(hl - 1, 0); gambar(); e.preventDefault(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (hasil[hl]) pilih(hasil[hl]); }
    else if (e.key === 'Escape') list.classList.add('hidden');
  });
  list.addEventListener('mousedown', (e) => { const b = e.target.closest('button[data-i]'); if (b) { e.preventDefault(); pilih(hasil[+b.dataset.i]); } });
  input.addEventListener('blur', () => setTimeout(() => list.classList.add('hidden'), 150));
}

/* ============================================================================
   DAFTAR KONTAK
   ============================================================================ */
Pages.kontak = {
  st: { q: '', unduh: '', verif: '', hub: '', dari: '', sampai: '', halaman: 1, per: 25, urut: 'baru' },
  pilih: new Set(),
  async render(el, q, gen) {
    if (q.unduh !== undefined || q.verif !== undefined) Object.assign(this.st, { q: '', unduh: q.unduh || '', verif: q.verif || '', hub: '', dari: '', sampai: '', halaman: 1 });
    this.pilih = new Set(); this.gen = gen;
    const s = this.st, bisa = Sesi.boleh('Admin', 'Petugas');
    el.innerHTML = `<div class="ph"><div><h1>Daftar Kontak Keluarga WBP</h1><p>Cari, saring, dan perbarui status unduh aplikasi & verifikasi keluarga.</p></div>
      <div class="ph-act"><button class="btn sec" id="kxEkspor">${ic('table_view')}Ekspor Excel</button>${bisa ? `<a class="btn prim" href="#/input">${ic('person_add')}Input Kontak</a>` : ''}</div></div>
      <div class="card" style="overflow:hidden">
        <div class="filterbar">
          <div class="in-ic">${ic('search')}<input class="in" id="kxQ" placeholder="Cari nama keluarga / nama WBP / No. Reg / No HP…" value="${esc(s.q)}"></div>
          <select class="in" id="kxU"><option value="">Semua status unduh</option><option ${s.unduh === 'Sudah' ? 'selected' : ''} value="Sudah">Sudah Unduh</option><option ${s.unduh === 'Belum' ? 'selected' : ''} value="Belum">Belum Unduh</option></select>
          <select class="in" id="kxV"><option value="">Semua status verifikasi</option><option ${s.verif === 'Sudah' ? 'selected' : ''} value="Sudah">Terverifikasi</option><option ${s.verif === 'Belum' ? 'selected' : ''} value="Belum">Belum Verifikasi</option></select>
          <select class="in" id="kxH"><option value="">Semua hubungan</option>${opsiHub(s.hub)}</select>
          <input type="date" class="in" id="kxD" value="${s.dari}" title="Tanggal daftar dari"><input type="date" class="in" id="kxS" value="${s.sampai}" title="Tanggal daftar sampai">
          <button class="btn ghost sm" id="kxReset">${ic('filter_alt_off')}Reset</button></div>
        <div id="kxBulk"></div>
        <div class="tbl-wrap mobile-cards"><table class="tbl"><thead><tr>${bisa ? '<th style="width:36px"><input type="checkbox" class="check" id="kxAll" title="Pilih semua di halaman ini"></th>' : ''}
          <th>Tgl Daftar</th><th>WBP</th><th>Nama Keluarga</th><th>Hubungan</th><th>No HP</th><th class="c">Unduh</th><th class="c">Verifikasi</th><th class="aksi">Aksi</th></tr></thead>
          <tbody id="kxBody">${skelRows(6, bisa ? 9 : 8)}</tbody></table><div class="mcards" id="kxCards"></div></div>
        <div id="kxPager"></div></div>`;
    const ubah = () => { s.q = $('#kxQ').value.trim(); s.halaman = 1; this.muat(); };
    $('#kxQ').addEventListener('input', debounce(() => { s.q = $('#kxQ').value.trim(); ubah(); }, 350));
    [['kxU', 'unduh'], ['kxV', 'verif'], ['kxH', 'hub'], ['kxD', 'dari'], ['kxS', 'sampai']].forEach(([id, k]) => $('#' + id).onchange = () => { s[k] = $('#' + id).value; ubah(); });
    $('#kxReset').onclick = () => { Object.assign(s, { q: '', unduh: '', verif: '', hub: '', dari: '', sampai: '', halaman: 1 }); history.replaceState(null, '', '#/kontak'); this.render(el, {}, gen); };
    $('#kxEkspor').onclick = (e) => sibuk(e.currentTarget, () => this.ekspor());
    if (bisa) $('#kxAll').onchange = (e) => { this.data.rows.forEach((r) => e.target.checked ? this.pilih.add(r.hp) : this.pilih.delete(r.hp)); this.gambar(); };
    await this.muat();
  },
  query() { const s = this.st; return { q: s.q, unduh: s.unduh, verif: s.verif, hub: s.hub, dari: s.dari, sampai: s.sampai, halaman: s.halaman, per: s.per, urut: s.urut }; },
  async muat() {
    const gen = this.gen, q = this.query(), key = 'kontak_' + JSON.stringify(q);
    const c = Cache.get(key);
    if (c) { this.data = c.d; this.gambar(); }
    if (c && Date.now() - c.t < 15000) return;
    const r = await api('kontak.list', q);
    if (!App.aktif(gen) || JSON.stringify(this.query()) !== JSON.stringify(q)) return;
    if (!r.success) { if (!c) $('#kxBody').innerHTML = `<tr><td colspan="9">${kosong('Gagal memuat', r.message, 'cloud_off')}</td></tr>`; return; }
    Cache.set(key, r.data); this.data = r.data; this.gambar();
  },
  gambar() {
    const d = this.data, bisa = Sesi.boleh('Admin', 'Petugas'), admin = Sesi.boleh('Admin');
    if (!d) return;
    const baris = d.rows.map((x) => `<tr data-hp="${x.hp}" class="${this.pilih.has(x.hp) ? 'sel' : ''}">
      ${bisa ? `<td><input type="checkbox" class="check" data-c="${x.hp}" ${this.pilih.has(x.hp) ? 'checked' : ''}></td>` : ''}
      <td class="tnum" style="white-space:nowrap">${Fmt.tgl(x.tgl)}</td>
      <td><b>${esc(x.wbp)}</b><span class="sub">${esc(x.reg)}</span></td><td><b style="font-weight:600">${esc(x.nama)}</b>${x.ket ? `<span class="sub" style="font-weight:400" title="${esc(x.ket)}">${esc(x.ket.slice(0, 40))}${x.ket.length > 40 ? '…' : ''}</span>` : ''}</td>
      <td>${esc(x.hub)}</td><td style="white-space:nowrap"><span class="mono">${Fmt.hp(x.hp)}</span> ${x.wa ? pillWA(x.wa) : ''}</td>
      <td class="c">${pillStatus(x.unduh)}</td><td class="c">${pillStatus(x.verif, 'verif')}</td>
      <td class="aksi">${bisa ? `${x.unduh !== 'Sudah' ? `<button class="btn sec icon" data-a="unduh" title="Tandai Sudah Unduh">${ic('install_mobile')}</button>` : ''}${x.verif !== 'Sudah' ? `<button class="btn gold icon" data-a="verif" title="Tandai Terverifikasi">${ic('verified')}</button>` : ''}` : ''}
        <button class="btn ghost icon" data-a="buka" title="${bisa ? 'Ubah' : 'Detail'}">${ic(bisa ? 'edit' : 'visibility')}</button>${admin ? `<button class="btn ghost icon" data-a="hapus" title="Hapus" style="color:var(--err)">${ic('delete')}</button>` : ''}</td></tr>`).join('');
    $('#kxBody').innerHTML = baris || `<tr><td colspan="9">${kosong('Tidak ada kontak', 'Ubah kata kunci atau filter.', 'person_search')}</td></tr>`;
    $('#kxCards').innerHTML = d.rows.map((x) => `<div class="mcard ${this.pilih.has(x.hp) ? 'sel' : ''}" data-hp="${x.hp}">
      <div class="top"><div><b style="color:var(--primary)">${esc(x.nama)}</b> <span class="pill soft">${esc(x.hub)}</span><div style="font-size:12px;color:var(--text-2);margin-top:2px">WBP: ${esc(x.wbp)} (${esc(x.reg)})</div></div>${bisa ? `<input type="checkbox" class="check" data-c="${x.hp}" ${this.pilih.has(x.hp) ? 'checked' : ''}>` : ''}</div>
      <div class="row"><span class="mono">${Fmt.hp(x.hp)}</span>${x.wa ? pillWA(x.wa) : ''}<span style="font-size:11px;color:var(--text-2)">${Fmt.tgl(x.tgl)}</span></div>
      <div class="row">${pillStatus(x.unduh)}${pillStatus(x.verif, 'verif')}</div>
      <div class="acts">${bisa ? `<button class="btn ${x.unduh === 'Sudah' ? 'sec' : 'ok'}" data-a="unduh" ${x.unduh === 'Sudah' ? 'disabled' : ''}>${ic('install_mobile')}Sudah Unduh</button><button class="btn ${x.verif === 'Sudah' ? 'sec' : ''}" data-a="verif" ${x.verif === 'Sudah' ? 'disabled' : ''}>${ic('verified')}Verifikasi</button>` : '<span></span><span></span>'}<button class="btn sec icon" data-a="buka" style="width:44px">${ic('more_vert')}</button></div></div>`).join('') || kosong('Tidak ada kontak', '', 'person_search');
    const pg = $('#kxPager'); pg.innerHTML = '';
    const p = pager(d.total, d.halaman, d.per, (h) => { this.st.halaman = h; this.muat(); window.scrollTo(0, 0); });
    p.insertAdjacentHTML('afterbegin', `<span class="row"><select class="in sm" id="kxPer" style="width:auto">${[25, 50, 100].map((n) => `<option ${n === d.per ? 'selected' : ''}>${n}</option>`).join('')}</select> per halaman · <b class="up">${Fmt.n(d.ringkas.sudahUnduh)}</b> sudah unduh · <b style="color:var(--navy)">${Fmt.n(d.ringkas.sudahVerif)}</b> terverifikasi</span>`);
    pg.appendChild(p);
    $('#kxPer').onchange = (e) => { this.st.per = +e.target.value; this.st.halaman = 1; this.muat(); };
    const cont = $('#kxBody').closest('.card');
    cont.onclick = (e) => this.klik(e);
    cont.onchange = (e) => { const c = e.target.closest('[data-c]'); if (c) { c.checked ? this.pilih.add(c.dataset.c) : this.pilih.delete(c.dataset.c); this.gambarBulk(); c.closest('tr,.mcard').classList.toggle('sel', c.checked); } };
    this.gambarBulk();
  },
  gambarBulk() {
    const n = this.pilih.size, box = $('#kxBulk');
    if (!n) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="bulkbar"><b>${n} dipilih</b><span class="sp"></span>
      <button class="btn sm" data-b="unduh">${ic('install_mobile')}Tandai Sudah Unduh</button><button class="btn sm" data-b="verif">${ic('verified')}Tandai Terverifikasi</button>
      <button class="btn sm" data-b="belum">${ic('undo')}Set ke Belum…</button>${Sesi.boleh('Admin') ? `<button class="btn sm merah" data-b="hapus">${ic('delete')}Hapus</button>` : ''}<button class="btn sm" data-b="batal">${ic('close')}</button></div>`;
    box.onclick = async (e) => {
      const b = e.target.closest('[data-b]'); if (!b) return;
      const hps = [...this.pilih];
      if (b.dataset.b === 'batal') { this.pilih.clear(); this.gambar(); return; }
      if (b.dataset.b === 'hapus') return this.hapus(hps);
      if (b.dataset.b === 'belum') {
        const m = modal({ title: 'Kembalikan status ke Belum', icon: 'undo', body: `<p style="margin:0">${n} kontak dipilih. Status mana yang dikembalikan ke <b>Belum</b>?</p>`, foot: `<button class="btn ghost" data-x>Batal</button><div class="row"><button class="btn sec" data-j="unduh">Status Unduh</button><button class="btn sec" data-j="verif">Status Verifikasi</button></div>` });
        m.$$('[data-j]').forEach((x) => x.onclick = () => { m.close(); this.ubahStatus(hps, x.dataset.j, 'Belum'); });
        return;
      }
      if (!(await konfirmasi(`Tandai <b>${n} kontak</b> sebagai <b>${b.dataset.b === 'unduh' ? 'Sudah Unduh' : 'Terverifikasi'}</b>?`))) return;
      this.ubahStatus(hps, b.dataset.b, 'Sudah');
    };
  },
  async ubahStatus(hps, jenis, nilai) {
    // optimistic UI: ubah tampilan dulu, kembalikan bila gagal
    const lama = JSON.stringify(this.data);
    this.data.rows.forEach((r) => { if (hps.includes(r.hp)) r[jenis] = nilai; });
    this.pilih.clear(); this.gambar();
    const r = await api('kontak.status', { hps, jenis, nilai });
    if (!pesanHasil(r)) { this.data = JSON.parse(lama); this.gambar(); return; }
    invalidasi(); this.muat();
  },
  async hapus(hps) {
    if (!(await konfirmasi(`Hapus <b>${hps.length} kontak</b> secara permanen? Tindakan ini tidak dapat dibatalkan.`, { bahaya: true, ya: 'Ya, Hapus', judul: 'Hapus Kontak' }))) return;
    const r = await api('kontak.hapus', { hps });
    if (pesanHasil(r)) { this.pilih.clear(); invalidasi(); this.muat(); }
  },
  klik(e) {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const hp = b.closest('[data-hp]').dataset.hp, x = this.data.rows.find((r) => r.hp === hp);
    if (b.dataset.a === 'unduh') this.ubahStatus([hp], 'unduh', 'Sudah');
    else if (b.dataset.a === 'verif') this.ubahStatus([hp], 'verif', 'Sudah');
    else if (b.dataset.a === 'hapus') this.hapus([hp]);
    else drawerKontak(x, () => { invalidasi(); this.muat(); });
  },
  async ekspor() {
    const q = Object.assign(this.query(), { semua: true });
    const r = await api('kontak.list', q);
    if (!r.success) { toast(r.message, 'err'); return; }
    const ExcelJS = await Lib.excel();
    const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Daftar Kontak');
    ws.columns = [{ header: 'No', width: 6 }, { header: 'Tgl Daftar', width: 17 }, { header: 'No Reg WBP', width: 16 }, { header: 'Nama WBP', width: 26 }, { header: 'Nama Keluarga', width: 26 }, { header: 'Hubungan', width: 11 }, { header: 'No HP', width: 16 }, { header: 'Status Unduh', width: 13 }, { header: 'Tgl Unduh', width: 17 }, { header: 'Status Verifikasi', width: 15 }, { header: 'Tgl Verifikasi', width: 17 }, { header: 'Diverifikasi Oleh', width: 15 }, { header: 'Email', width: 22 }, { header: 'Status WA', width: 14 }, { header: 'Keterangan', width: 30 }];
    r.data.rows.forEach((x, i) => ws.addRow([i + 1, x.tgl, x.reg, x.wbp, x.nama, x.hub, Fmt.hp(x.hp).replace(/-/g, ''), x.unduh, x.tglUnduh, x.verif, x.tglVerif, x.verifOleh, x.email, x.wa, x.ket]));
    ws.getColumn(7).numFmt = '@';
    ws.getRow(1).eachCell((c) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B2545' } }; });
    ws.views = [{ state: 'frozen', ySplit: 1 }]; ws.autoFilter = { from: 'A1', to: 'O1' };
    unduhBlob(new Blob([await wb.xlsx.writeBuffer()]), `Daftar-Kontak-${Fmt.ymd()}.xlsx`);
    toast(`${Fmt.n(r.data.total)} kontak diekspor.`, 'ok');
  }
};

/** Drawer ubah / detail kontak (dipakai Daftar Kontak, Input, Dashboard) */
async function drawerKontak(x, onSimpan) {
  const bisa = Sesi.boleh('Admin', 'Petugas'), admin = Sesi.boleh('Admin');
  const audit = `<div class="note">${ic('history')}<div>Didaftarkan <b>${Fmt.tgl(x.tgl)}</b> oleh <b>${esc(x.input || '—')}</b>${x.tglUnduh ? ` · Unduh: ${Fmt.tgl(x.tglUnduh)}` : ''}${x.tglVerif ? ` · Diverifikasi ${Fmt.tgl(x.tglVerif)} oleh <b>${esc(x.verifOleh || '—')}</b>` : ''} · Terakhir diubah ${Fmt.tgl(x.ubah)}</div></div>`;
  if (!bisa) {
    drawer({ title: x.nama, sub: 'Detail kontak keluarga', icon: 'contact_phone', body: `<dl class="kv"><dt>WBP</dt><dd>${esc(x.wbp)} (${esc(x.reg)})</dd><dt>Hubungan</dt><dd>${esc(x.hub)}</dd><dt>No HP</dt><dd class="mono">${Fmt.hp(x.hp)} ${x.wa ? pillWA(x.wa) : ''}</dd><dt>Email</dt><dd>${esc(x.email || '—')}</dd><dt>Unduh aplikasi</dt><dd>${pillStatus(x.unduh)}</dd><dt>Verifikasi</dt><dd>${pillStatus(x.verif, 'verif')}</dd><dt>Keterangan</dt><dd>${esc(x.ket || '—')}</dd></dl>${audit}` });
    return;
  }
  const wbp = await dataWbp();
  const d = drawer({
    title: 'Ubah Kontak Keluarga', sub: x.nama + ' · ' + Fmt.hp(x.hp), icon: 'edit',
    body: `<div class="f"><label>WBP <span class="req">*</span></label><select class="in" id="eReg">${wbp.filter((w) => w.status === 'Aktif' || w.reg === x.reg).map((w) => `<option value="${esc(w.reg)}" ${w.reg === x.reg ? 'selected' : ''}>${esc(w.nama)} — ${esc(w.reg)}</option>`).join('')}</select></div>
      <div class="f"><label>Nama Keluarga <span class="req">*</span></label><input class="in" id="eNama" value="${esc(x.nama)}" maxlength="120"></div>
      <div class="grid g2"><div class="f"><label>Hubungan <span class="req">*</span></label><select class="in" id="eHub">${opsiHub(x.hub)}</select></div>
        <div class="f"><label>No HP / WhatsApp <span class="req">*</span></label><input class="in mono" id="eHp" value="${Fmt.hp(x.hp)}" inputmode="tel"></div></div>
      <div class="f"><label>Email</label><input class="in" id="eEmail" value="${esc(x.email)}" type="email"></div>
      <div class="grid g2"><div class="f"><label>Status Unduh</label><div class="radio-cards"><label class="rc belum"><input type="radio" name="eU" value="Belum" ${x.unduh !== 'Sudah' ? 'checked' : ''}><span class="t">Belum</span></label><label class="rc sudah"><input type="radio" name="eU" value="Sudah" ${x.unduh === 'Sudah' ? 'checked' : ''}><span class="t">Sudah</span></label></div></div>
        <div class="f"><label>Status Verifikasi</label><div class="radio-cards"><label class="rc belum"><input type="radio" name="eV" value="Belum" ${x.verif !== 'Sudah' ? 'checked' : ''}><span class="t">Belum</span></label><label class="rc sudah"><input type="radio" name="eV" value="Sudah" ${x.verif === 'Sudah' ? 'checked' : ''}><span class="t">Sudah</span></label></div></div></div>
      <div class="f"><label>Keterangan</label><textarea class="in" id="eKet" rows="3" maxlength="500">${esc(x.ket)}</textarea></div>${audit}`,
    foot: `${admin ? `<button class="btn danger-o" id="eHapus">${ic('delete')}Hapus</button>` : '<span></span>'}<div class="row"><button class="btn ghost" data-x>Batal</button><button class="btn prim" id="eSimpan">${ic('save')}Simpan Perubahan</button></div>`
  });
  d.$('#eSimpan').onclick = (e) => sibuk(e.currentTarget, async () => {
    const f = { hpLama: x.hp, reg: d.$('#eReg').value, nama: d.$('#eNama').value.trim(), hub: d.$('#eHub').value, hp: d.$('#eHp').value, email: d.$('#eEmail').value.trim(), unduh: d.$('input[name=eU]:checked').value, verif: d.$('input[name=eV]:checked').value, ket: d.$('#eKet').value.trim() };
    if (!f.nama || !hpValid(f.hp)) { toast('Nama dan nomor HP yang valid wajib diisi.', 'warn'); return; }
    const r = await api('kontak.save', f);
    if (pesanHasil(r)) { d.close(); onSimpan && onSimpan(); }
  });
  if (admin) d.$('#eHapus').onclick = async () => {
    if (!(await konfirmasi(`Hapus kontak <b>${esc(x.nama)}</b> (${Fmt.hp(x.hp)})?`, { bahaya: true, ya: 'Ya, Hapus' }))) return;
    const r = await api('kontak.hapus', { hps: [x.hp] });
    if (pesanHasil(r)) { d.close(); onSimpan && onSimpan(); }
  };
}

/* ============================================================================
   DATA WBP
   ============================================================================ */
function modalWbp(w, onOk) {
  const m = modal({
    title: w ? 'Ubah Data WBP' : 'Tambah WBP Baru', icon: 'badge',
    body: `<div class="f"><label>No. Registrasi WBP <span class="req">*</span></label><input class="in mono" id="wReg" value="${esc(w ? w.reg : '')}" placeholder="Contoh: BI.304/2023" maxlength="60"></div>
      <div class="f"><label>Nama WBP <span class="req">*</span></label><input class="in" id="wNama" value="${esc(w ? w.nama : '')}" maxlength="120"></div>
      <div class="f"><label>Status</label><select class="in" id="wSt">${['Aktif', 'Bebas', 'Pindah'].map((s) => `<option ${w && w.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select><span class="hint">WBP Bebas/Pindah tidak muncul di pilihan input kontak baru.</span></div>
      ${w ? `<div class="note">${ic('info')}<div>Mengubah No. Reg / nama juga memperbarui ${Fmt.n(w.kontak || 0)} kontak keluarga yang terkait.</div></div>` : ''}`,
    foot: `<button class="btn ghost" data-x>Batal</button><button class="btn prim" id="wOk">${ic('save')}Simpan</button>`
  });
  m.$('#wOk').onclick = (e) => sibuk(e.currentTarget, async () => {
    const f = { regLama: w ? w.reg : '', reg: m.$('#wReg').value.trim(), nama: m.$('#wNama').value.trim(), status: m.$('#wSt').value };
    if (!f.reg || !f.nama) { toast('No. Registrasi dan Nama wajib diisi.', 'warn'); return; }
    const r = await api('wbp.save', f);
    if (pesanHasil(r)) { m.close(); LS.del(Cache.k('wbp')); invalidasi(); onOk && onOk({ reg: r.data.reg, nama: f.nama, status: f.status, kontak: w ? w.kontak : 0 }); }
  });
}
Pages.wbp = {
  st: { q: '', status: '', hal: 1 },
  async render(el, q, gen) {
    const bisa = Sesi.boleh('Admin', 'Petugas');
    el.innerHTML = `<div class="ph"><div><h1>Data WBP</h1><p>Daftar Warga Binaan sebagai acuan pendataan kontak keluarga.</p></div>
      <div class="ph-act">${bisa ? `<button class="btn sec" id="wImp">${ic('upload_file')}Impor dari Excel</button><button class="btn prim" id="wBaru">${ic('person_add')}Tambah WBP</button>` : ''}</div></div>
      <div class="card" style="overflow:hidden"><div class="filterbar"><div class="in-ic">${ic('search')}<input class="in" id="wQ" placeholder="Cari No. Reg / Nama WBP…" value="${esc(this.st.q)}"></div>
        <select class="in" id="wS"><option value="">Semua status</option>${['Aktif', 'Bebas', 'Pindah'].map((s) => `<option ${this.st.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>No. Registrasi</th><th>Nama WBP</th><th class="c">Status</th><th class="c">Kontak Keluarga</th><th class="aksi">Aksi</th></tr></thead><tbody id="wBody">${skelRows(6, 5)}</tbody></table></div><div id="wPager"></div></div>`;
    if (bisa) { $('#wBaru').onclick = () => modalWbp(null, () => this.muat(gen, true)); $('#wImp').onclick = () => this.impor(gen); }
    $('#wQ').addEventListener('input', debounce(() => { this.st.q = $('#wQ').value.trim().toLowerCase(); this.st.hal = 1; this.gambar(); }, 250));
    $('#wS').onchange = () => { this.st.status = $('#wS').value; this.st.hal = 1; this.gambar(); };
    $('#wBody').closest('.card').onclick = (e) => {
      const b = e.target.closest('[data-w]'); if (!b) return;
      const w = this.rows.find((x) => x.reg === b.dataset.w);
      if (b.dataset.a === 'ubah') modalWbp(w, () => this.muat(gen, true));
      if (b.dataset.a === 'lihat') { Object.assign(Pages.kontak.st, { q: w.reg, unduh: '', verif: '', hub: '', dari: '', sampai: '', halaman: 1 }); location.hash = '#/kontak'; }
    };
    await this.muat(gen);
  },
  async muat(gen, paksa) { this.rows = await dataWbp(paksa); if (App.aktif(gen)) this.gambar(); },
  gambar() {
    const s = this.st, bisa = Sesi.boleh('Admin', 'Petugas');
    const rows = (this.rows || []).filter((w) => (!s.status || w.status === s.status) && (!s.q || w.nama.toLowerCase().includes(s.q) || w.reg.toLowerCase().includes(s.q)));
    const per = 50, hal = Math.min(s.hal, Math.max(1, Math.ceil(rows.length / per)));
    $('#wBody').innerHTML = rows.slice((hal - 1) * per, hal * per).map((w) => `<tr><td><span class="reg">${esc(w.reg)}</span></td><td><b>${esc(w.nama)}</b></td>
      <td class="c"><span class="pill ${w.status === 'Aktif' ? 'ok' : w.status === 'Pindah' ? 'info' : 'slate'}">${esc(w.status)}</span></td><td class="c"><span class="pill soft">${Fmt.n(w.kontak)}</span></td>
      <td class="aksi">${bisa && w.status === 'Aktif' ? `<a class="btn sec xs" href="#/input?reg=${encodeURIComponent(w.reg)}">${ic('person_add')}Kontak</a>` : ''} <button class="btn ghost xs" data-w="${esc(w.reg)}" data-a="lihat">${ic('list')}Lihat</button>
      ${bisa ? `<button class="btn ghost icon" data-w="${esc(w.reg)}" data-a="ubah" title="Ubah">${ic('edit')}</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="5">${kosong('Belum ada data WBP', bisa ? 'Tambahkan WBP atau impor dari Excel.' : '', 'badge')}</td></tr>`;
    const pg = $('#wPager'); pg.innerHTML = ''; pg.appendChild(pager(rows.length, hal, per, (h) => { this.st.hal = h; this.gambar(); }));
  },
  impor(gen) {
    const m = modal({
      title: 'Impor Data WBP dari Excel', icon: 'upload_file', size: 'md',
      body: `<div class="note">${ic('info')}<div>Salin 2–3 kolom dari Excel (<b>No. Reg</b>, <b>Nama WBP</b>, <b>Status</b> opsional) lalu tempel di bawah. Baris judul akan dilewati otomatis. No. Reg yang sudah ada tidak ditimpa.</div></div>
        <textarea class="in mono" id="iTxt" rows="9" placeholder="BI.304/2023	Hendro Prasetyo	Aktif&#10;BI.0491/2022	Rudi Hermawan"></textarea><div id="iPrev"></div>`,
      foot: `<button class="btn ghost" data-x>Batal</button><div class="row"><button class="btn sec" id="iCek">${ic('preview')}Pratinjau</button><button class="btn prim" id="iGo" disabled>${ic('upload')}Impor</button></div>`
    });
    const parse = () => m.$('#iTxt').value.split(/\r?\n/).map((l) => l.split(/\t|;|\|/).map((x) => x.trim())).filter((p) => p[0] && p[1] && !/^no\.?\s*reg|registrasi/i.test(p[0])).map((p) => ({ reg: p[0], nama: p[1], status: p[2] || 'Aktif' }));
    m.$('#iCek').onclick = (e) => sibuk(e.currentTarget, async () => {
      const rows = parse(); if (!rows.length) { toast('Tidak ada baris yang terbaca.', 'warn'); return; }
      const r = await api('wbp.import', { rows, dryRun: true });
      if (!r.success) { toast(r.message, 'err'); return; }
      m.$('#iPrev').innerHTML = `<div class="banner info">${ic('fact_check')}<div><b>${rows.length} baris terbaca</b>${Fmt.n(r.data.ditambah)} akan ditambahkan · ${Fmt.n(r.data.dilewati)} sudah ada · ${Fmt.n(r.data.tidakValid)} tidak valid</div></div>`;
      m.$('#iGo').disabled = !r.data.ditambah;
    });
    m.$('#iGo').onclick = (e) => sibuk(e.currentTarget, async () => {
      const r = await api('wbp.import', { rows: parse() });
      if (pesanHasil(r)) { m.close(); LS.del(Cache.k('wbp')); this.muat(gen, true); }
    });
  }
};
