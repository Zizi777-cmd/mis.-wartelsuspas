/* ============================================================================
   pages-admin.js — Pengaturan (Pengguna, Pejabat TTD, Identitas, Import, Sistem),
   Profil Saya, Log Aktivitas
   ============================================================================ */
'use strict';
Pages.pengaturan = {
  tab: 'pengguna',
  async render(el, q, gen) {
    if (q.tab) this.tab = q.tab;
    const tabs = [['pengguna', 'group', 'Pengguna'], ['pejabat', 'draw', 'Pejabat Penanda Tangan'], ['identitas', 'account_balance', 'Identitas Laporan'], ['import', 'move_down', 'Import Data Lama'], ['sistem', 'monitor_heart', 'Status Sistem']];
    el.innerHTML = `<div class="ph"><div><h1>Pengaturan</h1><p>Kelola akun petugas, pejabat penanda tangan, kop laporan, import data, dan status sistem.</p></div></div>
      <div class="seg mb" id="pTab">${tabs.map(([k, i, l]) => `<button data-t="${k}" class="${this.tab === k ? 'on' : ''}">${ic(i)}${l}</button>`).join('')}</div><div id="pBody"></div>`;
    $('#pTab').onclick = (e) => { const b = e.target.closest('button'); if (b) { this.tab = b.dataset.t; $$('#pTab button').forEach((x) => x.classList.toggle('on', x === b)); this.isi(gen); } };
    this.isi(gen);
  },
  isi(gen) {
    // ganti elemen wadah agar pendengar event dari tab sebelumnya tidak terbawa
    const lama = $('#pBody'), baru = lama.cloneNode(false); lama.replaceWith(baru);
    const f = { pengguna: TabPengguna, pejabat: TabPejabat, identitas: TabIdentitas, import: TabImport, sistem: TabSistem }[this.tab]; f(baru, gen);
  }
};

/* ---------------- Pengguna ---------------- */
async function TabPengguna(box, gen) {
  box.innerHTML = `<div class="card" style="overflow:hidden"><div class="card-h"><div><h3>Akun Pengguna</h3><p>Admin: akses penuh · Petugas: input & ubah status · Pimpinan: lihat & unduh laporan</p></div><button class="btn prim" id="uBaru">${ic('person_add')}Tambah Pengguna</button></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Username</th><th>Nama / NIP</th><th>Jabatan</th><th class="c">Peran</th><th class="c">Status</th><th>Terakhir Login</th><th class="aksi">Aksi</th></tr></thead><tbody id="uBody">${skelRows(3, 7)}</tbody></table></div></div>`;
  const muat = async () => {
    const r = await api('pengguna.list', {});
    if (!App.aktif(gen)) return;
    if (!r.success) { toast(r.message, 'err'); return; }
    const rows = r.data.rows;
    $('#uBody').innerHTML = rows.map((u) => `<tr><td class="mono"><b>${esc(u.username)}</b>${u.terkunci ? ' <span class="pill err">Terkunci</span>' : ''}</td><td><b style="font-weight:600">${esc(u.nama)}</b><span class="sub">${u.nip ? 'NIP. ' + esc(u.nip) : 'Tanpa NIP'}</span></td><td>${esc(u.jabatan || '—')}</td>
      <td class="c"><span class="pill ${u.peran === 'Admin' ? 'navy' : u.peran === 'Pimpinan' ? 'gold' : 'soft'}">${esc(u.peran)}</span></td><td class="c"><span class="pill ${u.aktif === 'YA' ? 'ok' : 'slate'}">${u.aktif === 'YA' ? 'Aktif' : 'Nonaktif'}</span></td>
      <td style="white-space:nowrap">${Fmt.tgl(u.login)}</td><td class="aksi"><button class="btn ghost xs" data-u="${esc(u.username)}" data-a="ubah">${ic('edit')}Ubah</button><button class="btn ghost xs" data-u="${esc(u.username)}" data-a="reset">${ic('key')}Reset Sandi</button></td></tr>`).join('');
    $('#uBody').onclick = (e) => { const b = e.target.closest('[data-u]'); if (!b) return; const u = rows.find((x) => x.username === b.dataset.u); b.dataset.a === 'ubah' ? form(u) : reset(u); };
  };
  const form = (u) => {
    const m = modal({
      title: u ? 'Ubah Pengguna' : 'Tambah Pengguna', icon: u ? 'manage_accounts' : 'person_add', size: 'md',
      body: `<div class="grid g2"><div class="f"><label>Username <span class="req">*</span></label><input class="in mono" id="fu" value="${esc(u ? u.username : '')}" ${u ? 'disabled' : ''} placeholder="huruf kecil, mis. budi.s"></div>
        <div class="f"><label>Peran <span class="req">*</span></label><select class="in" id="fp">${['Petugas', 'Admin', 'Pimpinan'].map((p) => `<option ${u && u.peran === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div></div>
        <div class="f"><label>Nama Lengkap &amp; Gelar <span class="req">*</span></label><input class="in" id="fn" value="${esc(u ? u.nama : '')}"></div>
        <div class="grid g2"><div class="f"><label>NIP (18 digit)</label><input class="in mono" id="fnip" value="${esc(u ? u.nip : '')}" maxlength="22" placeholder="kosongkan bila non-PNS"></div><div class="f"><label>Jabatan</label><input class="in" id="fj" value="${esc(u ? u.jabatan : '')}" placeholder="Petugas Wartelsuspas"></div></div>
        <div class="grid g2"><div class="f"><label>No HP (untuk notifikasi rekap)</label><input class="in" id="fhp" value="${esc(u && u.hp ? Fmt.hp(u.hp) : '')}"></div><div class="f"><label>Email</label><input class="in" id="fe" value="${esc(u ? u.email : '')}"></div></div>
        ${u ? `<label class="switch"><input type="checkbox" id="fa" ${u.aktif === 'YA' ? 'checked' : ''}><span class="sw"></span>Akun aktif</label>` : `<div class="f"><label>Kata sandi awal</label><input class="in" id="fs" placeholder="Kosongkan = dibuat otomatis"><span class="hint">Pengguna wajib menggantinya saat login pertama.</span></div>`}`,
      foot: `<button class="btn ghost" data-x>Batal</button><button class="btn prim" id="fok">${ic('save')}Simpan</button>`
    });
    m.$('#fok').onclick = (e) => sibuk(e.currentTarget, async () => {
      const d = { baru: !u, username: m.$('#fu').value.trim().toLowerCase(), peran: m.$('#fp').value, nama: m.$('#fn').value.trim(), nip: m.$('#fnip').value.replace(/\s/g, ''), jabatan: m.$('#fj').value.trim(), hp: m.$('#fhp').value, email: m.$('#fe').value.trim(), aktif: u ? (m.$('#fa').checked ? 'YA' : 'TIDAK') : 'YA', sandi: u ? '' : m.$('#fs').value };
      if (d.nip && !/^\d{18}$/.test(d.nip)) { toast('NIP harus 18 digit angka.', 'err'); return; }
      const r = await api('pengguna.save', d);
      if (!pesanHasil(r)) return;
      m.close(); muat();
      if (r.data && r.data.sandiAwal) tampilSandi(d.username, r.data.sandiAwal);
    });
  };
  const reset = async (u) => {
    if (!(await konfirmasi(`Reset kata sandi <b>${esc(u.username)}</b>? Semua sesi aktif pengguna ini akan dikeluarkan.`, { ya: 'Reset Sandi', icon: 'key' }))) return;
    const r = await api('pengguna.resetSandi', { username: u.username });
    if (r.success) { tampilSandi(u.username, r.data.sandi); muat(); } else toast(r.message, 'err');
  };
  $('#uBaru').onclick = () => form(null);
  muat();
}
function tampilSandi(u, s) {
  const m = modal({ title: 'Kata Sandi Sementara', icon: 'key', noFocus: true, body: `<div class="banner warn">${ic('visibility_off')}<div><b>Hanya tampil sekali</b>Sampaikan langsung ke pengguna. Pengguna wajib menggantinya saat login pertama.</div></div>
    <dl class="kv"><dt>Username</dt><dd class="mono">${esc(u)}</dd><dt>Kata sandi</dt><dd class="mono" style="font-size:18px;letter-spacing:.05em">${esc(s)}</dd></dl>`,
    foot: `<span></span><div class="row"><button class="btn sec" id="cp">${ic('content_copy')}Salin</button><button class="btn" data-x>Selesai</button></div>` });
  m.$('#cp').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(`Username: ${u}\nKata sandi sementara: ${s}`).then(() => toast('Disalin.', 'ok')); };
}

/* ---------------- Pejabat TTD ---------------- */
async function TabPejabat(box, gen) {
  const gambar = (rows) => {
    box.innerHTML = `<div class="card"><div class="card-h"><div><h3>Pejabat Penanda Tangan Laporan</h3><p>Pejabat <b>Default</b> posisi Kanan otomatis tampil di kolom "Mengetahui". Pejabat lama dinonaktifkan, bukan dihapus.</p></div><button class="btn prim" id="pjBaru">${ic('add')}Tambah Pejabat</button></div>
      <div class="card-b grid g2" style="padding-top:0">${rows.map((p) => `<div class="card" style="padding:16px;${p.def ? 'border:1.5px solid var(--gold)' : ''};${p.aktif ? '' : 'opacity:.55'}">
        <div class="row" style="justify-content:space-between"><span class="pill ${p.posisi === 'Kanan' ? 'navy' : 'soft'}">${p.posisi === 'Kanan' ? 'Kanan · Mengetahui' : 'Kiri · Dibuat oleh'}</span>${p.def ? `<span class="pill gold">${ic('star', 'fill')}Default</span>` : ''}${!p.aktif ? '<span class="pill slate">Nonaktif</span>' : ''}</div>
        <div style="margin-top:10px;font-size:12px;color:var(--text-2)">${esc(p.jabatan)}</div><div style="font-weight:700;font-size:15px;color:var(--primary)">${esc(p.nama)}</div>
        <div class="mono" style="color:var(--text-2)">${p.nip ? 'NIP. ' + esc(p.nip) : 'Tanpa NIP'}${p.pangkat ? ' · ' + esc(p.pangkat) : ''}</div>
        <div class="row" style="margin-top:10px"><button class="btn sec xs" data-k="${esc(p.kode)}" data-a="ubah">${ic('edit')}Ubah</button>${!p.def && p.aktif ? `<button class="btn ghost xs" data-k="${esc(p.kode)}" data-a="def">${ic('star')}Jadikan Default</button>` : ''}</div></div>`).join('') || kosong('Belum ada pejabat', '', 'draw')}</div></div>`;
    $('#pjBaru').onclick = () => form(null);
    box.onclick = async (e) => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const p = rows.find((x) => x.kode === b.dataset.k);
      if (b.dataset.a === 'ubah') form(p);
      else { const r = await api('pejabat.save', Object.assign({}, p, { def: true })); if (pesanHasil(r)) { App.data.pejabat = r.data.rows; gambar(r.data.rows); } }
    };
  };
  const form = (p) => {
    const m = modal({
      title: p ? 'Ubah Pejabat' : 'Tambah Pejabat', icon: 'draw', size: 'md',
      body: `<div class="grid g2"><div class="f"><label>Posisi</label><select class="in" id="jPos"><option value="Kanan" ${!p || p.posisi === 'Kanan' ? 'selected' : ''}>Kanan — Mengetahui</option><option value="Kiri" ${p && p.posisi === 'Kiri' ? 'selected' : ''}>Kiri — Dibuat oleh</option></select></div><div class="f"><label>Label di atas jabatan</label><input class="in" id="jLbl" value="${esc(p ? p.label : 'Mengetahui,')}"></div></div>
        <div class="f"><label>Jabatan <span class="req">*</span></label><input class="in" id="jJab" value="${esc(p ? p.jabatan : '')}" placeholder="Kepala Seksi Bimbingan Narapidana/Anak Didik"></div>
        <div class="f"><label>Nama lengkap &amp; gelar <span class="req">*</span></label><input class="in" id="jNama" value="${esc(p ? p.nama : '')}"></div>
        <div class="grid g2"><div class="f"><label>NIP (18 digit)</label><input class="in mono" id="jNip" value="${esc(p ? p.nip : '')}" placeholder="kosongkan bila non-PNS"></div><div class="f"><label>Pangkat / Golongan</label><input class="in" id="jPkt" value="${esc(p ? p.pangkat : '')}" placeholder="Pembina (IV/a)"></div></div>
        <div class="row"><label class="switch"><input type="checkbox" id="jDef" ${p && p.def ? 'checked' : ''}><span class="sw"></span>Jadikan default</label><label class="switch"><input type="checkbox" id="jAkt" ${!p || p.aktif ? 'checked' : ''}><span class="sw"></span>Aktif</label></div>
        <div class="ttd-prev" id="jPrev"></div>`,
      foot: `<button class="btn ghost" data-x>Batal</button><button class="btn prim" id="jOk">${ic('save')}Simpan</button>`
    });
    const baca = () => ({ kode: p ? p.kode : '', posisi: m.$('#jPos').value, label: m.$('#jLbl').value.trim(), jabatan: m.$('#jJab').value.trim(), nama: m.$('#jNama').value.trim(), nip: m.$('#jNip').value.replace(/\s/g, ''), pangkat: m.$('#jPkt').value.trim(), def: m.$('#jDef').checked, aktif: m.$('#jAkt').checked });
    const prev = () => { const x = baca(); m.$('#jPrev').innerHTML = htmlTtd({ tempat: (App.set('KOTA_TTD') || 'Kota') + ', ' + Fmt.tglPanjang(Fmt.ymd()), tampilKiri: x.posisi === 'Kiri', kiri: x, kanan: x.posisi === 'Kanan' ? x : { label: '', jabatan: '', nama: '' } }); };
    m.el.addEventListener('input', prev); m.el.addEventListener('change', prev); prev();
    m.$('#jPos').addEventListener('change', () => { const l = m.$('#jLbl'); if (/^(Mengetahui|Dibuat oleh),?$/.test(l.value)) l.value = m.$('#jPos').value === 'Kanan' ? 'Mengetahui,' : 'Dibuat oleh,'; prev(); });
    m.$('#jOk').onclick = (e) => sibuk(e.currentTarget, async () => {
      const d = baca();
      if (d.nip && !/^\d{18}$/.test(d.nip)) { toast('NIP harus 18 digit angka.', 'err'); return; }
      const r = await api('pejabat.save', d);
      if (pesanHasil(r)) { m.close(); App.data.pejabat = r.data.rows; LS.del(Cache.k('boot')); gambar(r.data.rows); }
    });
  };
  box.innerHTML = `<div class="card card-b"><div class="skel" style="height:120px"></div></div>`;
  const r = await api('pejabat.list', {});
  if (!App.aktif(gen)) return;
  if (r.success) { App.data.pejabat = r.data.rows; gambar(r.data.rows); } else box.innerHTML = kosong('Gagal memuat', r.message, 'error');
}

/* ---------------- Identitas Laporan ---------------- */
function TabIdentitas(box) {
  const p = App.data.pengaturan;
  const fld = (k, l, ph, hint) => `<div class="f"><label>${l}</label><input class="in" data-k="${k}" value="${esc(p[k] || '')}" placeholder="${esc(ph || '')}">${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
  box.innerHTML = `<div class="grid g-73"><div class="card"><div class="card-h"><div><h3>Identitas UPT &amp; Kop Laporan</h3><p>Tampil di sidebar, kop PDF/Excel, dan blok tanda tangan</p></div></div><div class="card-b" style="display:flex;flex-direction:column;gap:14px;padding-top:0">
      ${fld('NAMA_UPT', 'Nama UPT <span class="req">*</span>', 'Lembaga Pemasyarakatan Kelas IIA Jayapura')}${fld('KOP_1', 'Kop baris 1', 'KEMENTERIAN IMIGRASI DAN PEMASYARAKATAN REPUBLIK INDONESIA')}${fld('KOP_2', 'Kop baris 2', 'DIREKTORAT JENDERAL PEMASYARAKATAN')}${fld('KOP_3', 'Kop baris 3', 'KANTOR WILAYAH …', 'Boleh dikosongkan.')}${fld('ALAMAT_UPT', 'Alamat & telepon', 'Jl. … Telp. …')}
      <div class="grid g2">${fld('KOTA_TTD', 'Kota pada tanda tangan', 'Jayapura')}${fld('TARGET_UNDUH', 'Target capaian unduh (%)', '80')}</div>
      ${fld('LINK_UNDUH_APP', 'Tautan unduh aplikasi Wartelsuspas', 'https://play.google.com/…', 'Dipakai di pesan WhatsApp {linkUnduh}.')}
      <label class="switch"><input type="checkbox" id="iKiri" ${p.TAMPILKAN_TTD_KIRI !== 'TIDAK' ? 'checked' : ''}><span class="sw"></span>Tampilkan kolom "Dibuat oleh" di laporan</label>
      <div><button class="btn prim" id="iSimpan">${ic('save')}Simpan Identitas</button></div></div></div>
    <div class="card"><div class="card-h"><h3>Pratinjau Kop</h3></div><div class="card-b" style="padding-top:0"><div class="doc" style="padding:18px;box-shadow:none;border:1px solid var(--line)" id="iPrev"></div></div></div></div>`;
  const prev = () => { const tmp = Object.assign({}, App.data.pengaturan); $$('[data-k]', box).forEach((x) => { tmp[x.dataset.k] = x.value; }); const simpan = App.data.pengaturan; App.data.pengaturan = tmp; $('#iPrev').innerHTML = Pages.laporan.htmlKop(); App.data.pengaturan = simpan; };
  box.addEventListener('input', prev); prev();
  $('#iSimpan').onclick = (e) => sibuk(e.currentTarget, async () => {
    const nilai = { TAMPILKAN_TTD_KIRI: $('#iKiri').checked ? 'YA' : 'TIDAK' };
    $$('[data-k]', box).forEach((x) => { nilai[x.dataset.k] = x.value.trim(); });
    if (!nilai.NAMA_UPT) { toast('Nama UPT wajib diisi.', 'warn'); return; }
    const r = await api('pengaturan.save', { nilai });
    if (pesanHasil(r)) { Object.assign(App.data.pengaturan, r.data.pengaturan); LS.del(Cache.k('boot')); App.segarkanShell(); }
  });
}

/* ---------------- Import Data Lama (gas-migrasi-database) ---------------- */
function TabImport(box) {
  box.innerHTML = `<div class="banner info mb">${ic('shield')}<div><b>Aman diulang &amp; data lama tidak diubah</b>Sumber hanya dibaca. Kunci data = <b>No HP</b> (kontak) dan <b>No. Registrasi</b> (WBP), sehingga import ulang tidak membuat data dobel. Status "Sudah" tidak pernah diturunkan. Jalankan <b>Pindai</b> dulu, lalu <b>Jalankan Import</b>. Ulangi tepat sebelum pindah penuh (delta sync).</div></div>
    <div class="grid g2">
    <div class="card"><div class="card-h"><div><h3>${ic('table_chart')} Dari file Excel / CSV</h3><p>Cocok untuk data lama yang tersimpan di Excel</p></div><button class="btn ghost sm" id="mTpl">${ic('download')}Template</button></div>
      <div class="card-b" style="padding-top:0;display:flex;flex-direction:column;gap:12px">
        <div class="f"><label>Berkas (.xlsx / .csv)</label><input type="file" class="in" id="mFile" accept=".xlsx,.csv" style="padding-top:8px"></div>
        <div class="grid g2"><div class="f"><label>Lembar (sheet)</label><select class="in" id="mSheet" disabled></select></div><div class="f"><label>Impor sebagai</label><select class="in" id="mTarget"><option value="Kontak">Kontak keluarga</option><option value="WBP">Data WBP</option></select></div></div>
        <label class="check"><input type="checkbox" id="mTimpa">Timpa nama/hubungan/email yang sudah ada</label>
        <div class="row"><button class="btn sec" id="mCekF" disabled>${ic('preview')}Pindai (Dry-run)</button><button class="btn prim" id="mGoF" disabled>${ic('upload')}Jalankan Import</button></div>
        <div id="mHasilF"></div></div></div>
    <div class="card"><div class="card-h"><div><h3>${ic('cloud')} Dari Google Spreadsheet lama</h3><p>Spreadsheet harus bisa dibuka oleh akun pemilik Apps Script</p></div></div>
      <div class="card-b" style="padding-top:0;display:flex;flex-direction:column;gap:12px">
        <div class="f"><label>URL atau ID spreadsheet lama</label><input class="in" id="mUrl" placeholder="https://docs.google.com/spreadsheets/d/…/edit"></div>
        <div><button class="btn sec" id="mScan">${ic('search')}Baca Daftar Sheet</button></div>
        <div id="mSheets"></div></div></div></div>`;
  let berkas = null;
  const lapHtml = (lap, warn, dry) => `<div class="banner ${dry ? 'info' : 'ok'} mt">${ic(dry ? 'fact_check' : 'task_alt')}<div style="flex:1"><b>${dry ? 'Hasil pindai — belum ada data yang ditulis' : 'Import selesai'}</b>
    <table class="tbl" style="margin-top:6px;background:#fff;border-radius:8px;overflow:hidden"><thead><tr><th>Data</th><th class="c">Di sumber</th><th class="c">Ditambah</th><th class="c">Diperbarui</th><th class="c">Dilewati</th><th class="c">Tidak valid</th></tr></thead>
    <tbody>${Object.keys(lap).map((k) => `<tr><td>${esc(k)}</td><td class="c">${Fmt.n(lap[k].sumber)}</td><td class="c up">${Fmt.n(lap[k].ditambah)}</td><td class="c">${Fmt.n(lap[k].diperbarui)}</td><td class="c">${Fmt.n(lap[k].dilewati)}</td><td class="c" style="color:var(--err)">${Fmt.n(lap[k].tidakValid)}</td></tr>`).join('')}</tbody></table>
    ${warn && warn.length ? `<ul style="margin:8px 0 0;padding-left:18px;font-size:12px">${warn.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}</div></div>`;
  // ---- file
  $('#mTpl').onclick = async () => {
    const ExcelJS = await Lib.excel(), wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Kontak');
    ws.columns = ['Tanggal Daftar', 'No Reg WBP', 'Nama WBP', 'Nama Keluarga', 'Hubungan', 'No HP', 'Email', 'Status Unduh', 'Status Verifikasi', 'Keterangan'].map((h) => ({ header: h, width: 18 }));
    ws.addRow(['2026-11-01', 'BI.304/2023', 'Hendro Prasetyo', 'Siti Aminah', 'Istri', '081244901123', '', 'Sudah', 'Belum', '']);
    ws.getColumn(6).numFmt = '@'; ws.getRow(1).font = { bold: true };
    const w2 = wb.addWorksheet('WBP'); w2.columns = ['No Reg WBP', 'Nama WBP', 'Status'].map((h) => ({ header: h, width: 22 })); w2.addRow(['BI.304/2023', 'Hendro Prasetyo', 'Aktif']); w2.getRow(1).font = { bold: true };
    unduhBlob(new Blob([await wb.xlsx.writeBuffer()]), 'Template-Import-Wartelsuspas.xlsx');
  };
  $('#mFile').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { berkas = await bacaBerkas(f); } catch (err) { toast('Berkas tidak bisa dibaca: ' + err.message, 'err'); return; }
    const sel = $('#mSheet'); sel.innerHTML = berkas.map((s, i) => `<option value="${i}">${esc(s.nama)} (${Fmt.n(s.rows.length)} baris)</option>`).join(''); sel.disabled = false;
    const tebak = () => { const s = berkas[+sel.value]; const h = Object.keys(s.rows[0] || {}).join(' ').toLowerCase(); $('#mTarget').value = /hp|wa|telepon|nomor/.test(h) ? 'Kontak' : 'WBP'; };
    sel.onchange = tebak; tebak();
    $('#mCekF').disabled = false; $('#mGoF').disabled = true; $('#mHasilF').innerHTML = '';
  };
  const kirim = async (dry, btn) => {
    const s = berkas[+$('#mSheet').value], target = $('#mTarget').value, timpa = $('#mTimpa').checked;
    if (!s.rows.length) { toast('Lembar kosong.', 'warn'); return; }
    const tot = { sumber: 0, ditambah: 0, diperbarui: 0, dilewati: 0, tidakValid: 0 }, warn = [];
    for (let i = 0; i < s.rows.length; i += 1000) {
      $('#mHasilF').innerHTML = `<div class="note mt">${ic('hourglass_top')}<div>Memproses baris ${Fmt.n(i + 1)}–${Fmt.n(Math.min(i + 1000, s.rows.length))} dari ${Fmt.n(s.rows.length)}…</div></div>`;
      const r = await api('migrasi.baris', { target, rows: s.rows.slice(i, i + 1000), dryRun: dry, timpa }, { timeout: 300000 });
      if (!r.success) { toast(r.message, 'err'); return; }
      Object.keys(tot).forEach((k) => { tot[k] += r.data.laporan[k] || 0; });
      r.data.peringatan.forEach((w) => { if (warn.length < 30 && warn.indexOf(w) === -1) warn.push(w); });
      if (i === 0 && r.data.peta) warn.unshift('Kolom terbaca: ' + r.data.peta.map((p) => `${p.dari} → ${p.kolom}`).join(', '));
    }
    $('#mHasilF').innerHTML = lapHtml({ [s.nama + ' → ' + target]: tot }, warn, dry);
    if (dry) $('#mGoF').disabled = !(tot.ditambah || tot.diperbarui); else { invalidasi(); LS.del(Cache.k('wbp')); }
  };
  $('#mCekF').onclick = (e) => sibuk(e.currentTarget, () => kirim(true, e.currentTarget));
  $('#mGoF').onclick = async (e) => { if (await konfirmasi('Jalankan import ke database sekarang?', { ya: 'Jalankan Import' })) sibuk(e.currentTarget, () => kirim(false, e.currentTarget)); };
  // ---- spreadsheet lama
  $('#mScan').onclick = (e) => sibuk(e.currentTarget, async () => {
    const r = await api('migrasi.sheets', { sumber: $('#mUrl').value.trim() }, { timeout: 120000 });
    if (!r.success) { toast(r.message, 'err'); return; }
    const s = r.data.sheets;
    $('#mSheets').innerHTML = `<div class="note">${ic('description')}<div>Sumber: <b>${esc(r.data.sumber.nama)}</b> — pilih tujuan tiap sheet.</div></div>
      <table class="tbl mt"><thead><tr><th>Sheet</th><th class="c">Baris</th><th>Impor sebagai</th></tr></thead><tbody>${s.map((x, i) => `<tr><td><b>${esc(x.nama)}</b><span class="sub" style="font-weight:400;text-transform:none;letter-spacing:0">${x.peta.length ? esc(x.peta.map((p) => p.dari + '→' + p.kolom).join(', ')) : 'kolom tidak dikenali'}</span></td><td class="c">${Fmt.n(x.baris)}</td>
      <td><select class="in sm" data-s="${i}"><option value="">— Lewati —</option>${['Kontak', 'WBP', 'Pejabat_TTD', 'Pengaturan'].map((t) => `<option ${x.tebak === t ? 'selected' : ''}>${t}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table>
      <label class="check mt"><input type="checkbox" id="mTimpa2">Timpa nama/hubungan/email yang sudah ada</label>
      <div class="row mt"><button class="btn sec" id="mCekS">${ic('preview')}Pindai (Dry-run)</button><button class="btn prim" id="mGoS" disabled>${ic('upload')}Jalankan Import</button></div><div id="mHasilS"></div>`;
    const peta = () => $$('#mSheets select[data-s]').filter((x) => x.value).map((x) => ({ sheet: s[+x.dataset.s].nama, target: x.value }));
    const jalan = async (dry, btn) => {
      const pt = peta(); if (!pt.length) { toast('Pilih minimal satu sheet.', 'warn'); return; }
      const r2 = await api('migrasi.jalankan', { sumber: $('#mUrl').value.trim(), peta: pt, dryRun: dry, timpa: $('#mTimpa2').checked }, { timeout: 330000 });
      if (!r2.success) { toast(r2.message, 'err'); return; }
      $('#mHasilS').innerHTML = lapHtml(r2.data.laporan, r2.data.peringatan, dry);
      if (dry) $('#mGoS').disabled = false; else { invalidasi(); LS.del(Cache.k('wbp')); toast('Import selesai.', 'ok'); }
    };
    $('#mCekS').onclick = (ev) => sibuk(ev.currentTarget, () => jalan(true));
    $('#mGoS').onclick = async (ev) => { if (await konfirmasi('Jalankan import dari spreadsheet lama sekarang?', { ya: 'Jalankan Import' })) sibuk(ev.currentTarget, () => jalan(false)); };
  });
}
/** Baca .xlsx (ExcelJS) atau .csv → [{nama, rows:[{header:nilai}]}] */
async function bacaBerkas(f) {
  const buf = await f.arrayBuffer();
  const val = (v) => {
    if (v === null || v === undefined) return '';
    if (v instanceof Date) { const d = new Date(v.getTime() + v.getTimezoneOffset() * 60000); return Fmt.ymd(d) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
    if (typeof v === 'object') return v.text || (v.richText ? v.richText.map((x) => x.text).join('') : v.result !== undefined ? val(v.result) : '');
    return String(v);
  };
  if (/\.csv$/i.test(f.name)) {
    const txt = new TextDecoder('utf-8').decode(buf).replace(/^﻿/, '');
    const sep = (txt.split('\n')[0].match(/;/g) || []).length > (txt.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
    const baris = txt.split(/\r?\n/).filter((l) => l.trim()).map((l) => { const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === sep && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map((x) => x.trim()); });
    const h = baris[0] || [];
    return [{ nama: f.name, rows: baris.slice(1).map((r) => { const o = {}; h.forEach((k, i) => { if (k) o[k] = r[i] || ''; }); return o; }) }];
  }
  const ExcelJS = await Lib.excel(), wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  return wb.worksheets.map((ws) => {
    let hRow = 1; // cari baris judul (baris pertama yang berisi ≥2 teks)
    for (let r = 1; r <= Math.min(10, ws.rowCount); r++) { const v = ws.getRow(r).values.filter((x) => typeof x === 'string' && x.trim()); if (v.length >= 2) { hRow = r; break; } }
    const head = []; ws.getRow(hRow).eachCell({ includeEmpty: true }, (c, i) => { head[i] = val(c.value).trim(); });
    const rows = [];
    for (let r = hRow + 1; r <= ws.rowCount; r++) {
      const row = ws.getRow(r), o = {}; let isi = false;
      head.forEach((h, i) => { if (!h) return; const v = val(row.getCell(i).value).trim(); o[h] = v; if (v) isi = true; });
      if (isi) rows.push(o);
    }
    return { nama: ws.name, rows };
  });
}

/* ---------------- Status Sistem ---------------- */
async function TabSistem(box, gen) {
  box.innerHTML = `<div class="card card-b"><div class="skel" style="height:140px"></div></div>`;
  const r = await api('sistem.status', {});
  if (!App.aktif(gen)) return;
  if (!r.success) { box.innerHTML = kosong('Gagal memuat', r.message, 'error'); return; }
  const s = r.data, ada = (f) => s.trigger.indexOf(f) > -1;
  box.innerHTML = `<div class="grid g2"><div class="card"><div class="card-h"><h3>Status Server</h3><span class="pill ok">v${esc(s.versi)}</span></div><div class="card-b" style="padding-top:0"><dl class="kv">
      <dt>Data kontak</dt><dd>${Fmt.n(s.baris.kontak)} baris</dd><dt>Data WBP</dt><dd>${Fmt.n(s.baris.wbp)} baris</dd><dt>Zona waktu</dt><dd>${esc(s.zona)}</dd>
      <dt>Trigger rekap harian</dt><dd>${ada('rekapHarian') ? '<span class="pill ok">Aktif</span>' : '<span class="pill err">Tidak ada</span>'}</dd>
      <dt>Pekerja 1 menit</dt><dd>${ada('prosesAntrianNotif') ? '<span class="pill ok">Aktif</span>' : s.keepWarm ? '<span class="pill err">Tidak ada</span>' : '<span class="pill slate">Sengaja dimatikan</span>'} <span style="font-weight:400;font-size:12px;color:var(--text-2)">(antrean notifikasi + pemanas cache)</span></dd>
      <dt>Pemanasan terakhir</dt><dd>${s.warm ? esc(s.warm.at) + ' (' + esc(s.warm.scope) + ')' : '—'}</dd><dt>Script Properties</dt><dd>${s.propsKB} KB dari ±500 KB</dd><dt>Sisa kuota email hari ini</dt><dd>${Fmt.n(s.emailSisa)}</dd><dt>Versi frontend</dt><dd>${VERSI_FE}</dd></dl></div></div>
    <div class="card"><div class="card-h"><h3>Tindakan</h3></div><div class="card-b" style="padding-top:0;display:flex;flex-direction:column;gap:12px">
      <div class="row"><button class="btn sec" id="sRekap">${ic('event_repeat')}Isi Rekap Harian Sekarang</button><span class="hint" style="font-size:12px;color:var(--text-2)">Mengisi sheet Rekap_Harian untuk hari yang terlewat.</span></div>
      <div class="row"><button class="btn sec" id="sCrm">${ic('sync')}Sinkron CRM Sekarang</button></div>
      <div class="note">${ic('terminal')}<div>Fungsi di editor Apps Script: <span class="mono">setupAppEnvironment</span> (aman diulang), <span class="mono">resetSandiAdmin</span>, <span class="mono">matikanKeepWarm</span> / <span class="mono">nyalakanKeepWarm</span>, <span class="mono">rotasiSecretSesi</span>, <span class="mono">cekPerforma</span>.</div></div>
      <div class="note">${ic('speed')}<div>Ketik <span class="mono">Perf.table()</span> di Console browser (F12) untuk melihat waktu respons server per aksi.</div></div></div></div></div>`;
  $('#sRekap').onclick = (e) => sibuk(e.currentTarget, async () => { const x = await api('rekap.jalankan', {}); pesanHasil(x, x.success ? `Rekap diisi: ${x.data.ditambah} hari (s/d ${x.data.sampai}).` : ''); });
  $('#sCrm').onclick = (e) => sibuk(e.currentTarget, async () => { const x = await api('crm.sync', {}); pesanHasil(x); });
}

/* ============================================================================
   PROFIL SAYA
   ============================================================================ */
Pages.profil = {
  render(el) {
    const me = Sesi.me || {};
    el.innerHTML = `<div class="ph"><div><h1>Profil Saya</h1><p>Nama, NIP, dan jabatan Anda dipakai pada kolom "Dibuat oleh" di laporan.</p></div></div>
      <div class="card"><div class="sect"><div class="row"><span class="avatar" style="width:56px;height:56px;font-size:20px">${esc(Fmt.inisial(me.nama))}</span><div><b style="font-size:17px;color:var(--primary)">${esc(me.nama || me.username)}</b><div class="row" style="margin-top:4px"><span class="mono">${esc(me.username)}</span><span class="pill ${me.peran === 'Admin' ? 'navy' : me.peran === 'Pimpinan' ? 'gold' : 'soft'}">${esc(me.peran)}</span></div></div></div>
        <div class="f"><label>Nama Lengkap &amp; Gelar <span class="req">*</span></label><input class="in" id="prN" value="${esc(me.nama)}"></div>
        <div class="grid g2"><div class="f"><label>NIP (18 digit)</label><input class="in mono" id="prNip" value="${esc(me.nip)}" placeholder="kosongkan bila non-PNS"></div><div class="f"><label>Jabatan</label><input class="in" id="prJ" value="${esc(me.jabatan)}"></div></div>
        <div class="grid g2"><div class="f"><label>No HP</label><input class="in" id="prHp" value="${esc(me.hp ? Fmt.hp(me.hp) : '')}"></div><div class="f"><label>Email</label><input class="in" id="prE" value="${esc(me.email)}"></div></div>
        <div><button class="btn prim" id="prOk">${ic('save')}Simpan Profil</button></div></div></div>
      <div class="card"><div class="sect"><div class="sec-h"><div class="l"><div class="sec-no">${ic('key')}</div><div><h2>Ganti Kata Sandi</h2><p>Minimal 8 karakter, berisi huruf dan angka. Perangkat lain akan otomatis keluar.</p></div></div></div>
        <div class="grid g3"><div class="f"><label>Sandi lama</label><input class="in" type="password" id="gp1" autocomplete="current-password"></div><div class="f"><label>Sandi baru</label><input class="in" type="password" id="gp2" autocomplete="new-password"></div><div class="f"><label>Ulangi sandi baru</label><input class="in" type="password" id="gp3" autocomplete="new-password"></div></div>
        <div><button class="btn sec" id="gpOk">${ic('lock_reset')}Ganti Kata Sandi</button></div></div></div>`;
    $('#prOk').onclick = (e) => sibuk(e.currentTarget, async () => {
      const d = { nama: $('#prN').value.trim(), nip: $('#prNip').value.replace(/\s/g, ''), jabatan: $('#prJ').value.trim(), hp: $('#prHp').value, email: $('#prE').value.trim() };
      if (d.nip && !/^\d{18}$/.test(d.nip)) { toast('NIP harus 18 digit angka.', 'err'); return; }
      const r = await api('profil.save', d);
      if (pesanHasil(r)) { Sesi.simpan(Sesi.token, Sesi.exp, Object.assign({}, Sesi.me, r.data.me)); LS.del(Cache.k('boot')); App.shell(); App.buka(); }
    });
    $('#gpOk').onclick = (e) => sibuk(e.currentTarget, async () => {
      if ($('#gp2').value !== $('#gp3').value) { toast('Ulangan sandi baru tidak sama.', 'err'); return; }
      const r = await api('auth.gantiSandi', { lama: $('#gp1').value, baru: $('#gp2').value });
      if (pesanHasil(r)) { Sesi.simpan(r.data.token, r.data.exp, Sesi.me); ['gp1', 'gp2', 'gp3'].forEach((id) => { $('#' + id).value = ''; }); }
    });
  }
};

/* ============================================================================
   LOG AKTIVITAS
   ============================================================================ */
Pages.log = {
  st: { q: '', aksi: '', dari: '', sampai: '', halaman: 1 },
  async render(el, q, gen) {
    const s = this.st, aksi = ['Login', 'Login Gagal', 'Tambah Kontak', 'Ubah Kontak', 'Ubah Status', 'Hapus Kontak', 'Tambah WBP', 'Ubah WBP', 'Impor WBP', 'Unduh Laporan', 'Ubah Pejabat TTD', 'Ubah Pengaturan', 'Tambah Pengguna', 'Ubah Pengguna', 'Reset Sandi', 'Ganti Sandi', 'Ubah Profil', 'Import Data', 'Import Excel', 'Blast WA', 'Hentikan Blast', 'Ubah Konfigurasi Notifikasi', 'Sinkron CRM', 'Ekspor CRM'];
    el.innerHTML = `<div class="ph"><div><h1>Log Aktivitas</h1><p>Jejak audit: siapa melakukan apa dan kapan. Kata sandi &amp; token tidak pernah dicatat.</p></div></div>
      <div class="card" style="overflow:hidden"><div class="filterbar"><div class="in-ic">${ic('search')}<input class="in" id="lgQ" placeholder="Cari pengguna / No HP / detail…" value="${esc(s.q)}"></div>
        <select class="in" id="lgA"><option value="">Semua aksi</option>${aksi.map((a) => `<option ${s.aksi === a ? 'selected' : ''}>${a}</option>`).join('')}</select>
        <input type="date" class="in" id="lgD" value="${s.dari}"><input type="date" class="in" id="lgS" value="${s.sampai}"></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>No HP</th><th>Detail</th></tr></thead><tbody id="lgBody">${skelRows(8, 5)}</tbody></table></div><div id="lgPager"></div></div>`;
    const muat = async () => {
      const r = await api('log.list', { q: s.q, aksi: s.aksi, dari: s.dari, sampai: s.sampai, halaman: s.halaman, per: 50 });
      if (!App.aktif(gen)) return;
      if (!r.success) { toast(r.message, 'err'); return; }
      const warna = (a) => /Hapus|Gagal|Hentikan/.test(a) ? 'err' : /Tambah|Import|Impor/.test(a) ? 'ok' : /Login/.test(a) ? 'slate' : /Unduh|Pejabat/.test(a) ? 'gold' : /Status/.test(a) ? 'soft' : 'info';
      $('#lgBody').innerHTML = r.data.rows.map((x) => `<tr><td class="mono" style="white-space:nowrap;color:var(--text-2)">${esc(x.waktu)}</td><td><span class="row" style="gap:6px"><span class="avatar" style="width:24px;height:24px;font-size:10px">${esc(Fmt.inisial(x.user))}</span>${esc(x.user)}</span></td><td><span class="pill ${warna(x.aksi)}">${esc(x.aksi)}</span></td><td class="mono">${x.hp ? Fmt.hp(x.hp) : ''}</td><td style="max-width:520px">${esc(x.detail).replace(/→/g, '<b style="color:var(--navy)">→</b>')}</td></tr>`).join('') || `<tr><td colspan="5">${kosong('Tidak ada log', '', 'history')}</td></tr>`;
      const pg = $('#lgPager'); pg.innerHTML = ''; pg.appendChild(pager(r.data.total, r.data.halaman, r.data.per, (h) => { s.halaman = h; muat(); }));
    };
    $('#lgQ').addEventListener('input', debounce(() => { s.q = $('#lgQ').value.trim(); s.halaman = 1; muat(); }, 400));
    [['lgA', 'aksi'], ['lgD', 'dari'], ['lgS', 'sampai']].forEach(([id, k]) => $('#' + id).onchange = () => { s[k] = $('#' + id).value; s.halaman = 1; muat(); });
    muat();
  }
};
