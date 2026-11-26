/* ============================================================================
   pages-laporan.js — Laporan harian/mingguan/bulanan + Dialog Penanda Tangan
   Ekspor Excel (ExcelJS, dapat diedit) & PDF (jsPDF + AutoTable) dibuat di browser
   ============================================================================ */
'use strict';
const LBL_MODE = { harian: 'Harian', mingguan: 'Mingguan', bulanan: 'Bulanan' };
function labelBaris(r, mode) {
  if (mode === 'bulanan') return BULAN[+r.dari.slice(5, 7) - 1] + ' ' + r.dari.slice(0, 4);
  if (mode === 'mingguan') { const a = Fmt.tgl(r.dari, false), b = Fmt.tgl(r.sampai, false); return a.slice(-4) === b.slice(-4) ? a.slice(0, -5) + ' – ' + b : a + ' – ' + b; }
  return Fmt.tgl(r.dari, false);
}
function zonaLabel() { const o = -new Date().getTimezoneOffset() / 60; return o === 9 ? 'WIT' : o === 8 ? 'WITA' : o === 7 ? 'WIB' : 'GMT' + (o >= 0 ? '+' : '') + o; }
function cetakWaktu() { const d = new Date(); return `${Fmt.tgl(Fmt.ymd(d), false)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} ${zonaLabel()}`; }
function totalRekap(rows) {
  const t = { baru: 0, unduhBaru: 0, verifBaru: 0 }; rows.forEach((r) => { t.baru += r.baru; t.unduhBaru += r.unduhBaru; t.verifBaru += r.verifBaru; });
  return Object.assign(t, rows.length ? rows[rows.length - 1] : {}, { baru: t.baru, unduhBaru: t.unduhBaru, verifBaru: t.verifBaru });
}

Pages.laporan = {
  st: { jenis: 'bulanan', tgl: '', bulan: '', dari: '', sampai: '', mode: '', unduh: '', verif: '', hub: '', cakupan: 'periode', tab: 'rekap' },
  periode() {
    const s = this.st, hari = Fmt.ymd();
    if (s.jenis === 'harian') { const t = s.tgl || hari; return { dari: t, sampai: t, mode: s.mode || 'harian' }; }
    if (s.jenis === 'mingguan') { const t = s.tgl || hari; const [y, m, d] = t.split('-').map(Number); const dow = (new Date(y, m - 1, d).getDay() + 6) % 7; const a = Fmt.addDays(t, -dow); return { dari: a, sampai: Fmt.addDays(a, 6), mode: s.mode || 'harian' }; }
    if (s.jenis === 'bulanan') { const b = s.bulan || hari.slice(0, 7); const [y, m] = b.split('-').map(Number); return { dari: b + '-01', sampai: Fmt.ymd(new Date(y, m, 0)), mode: s.mode || 'mingguan' }; }
    const a = s.dari || Fmt.addDays(hari, -29), b = s.sampai || hari;
    const n = (new Date(b) - new Date(a)) / 864e5;
    return { dari: a, sampai: b, mode: s.mode || (n > 92 ? 'bulanan' : n > 31 ? 'mingguan' : 'harian') };
  },
  async render(el, q, gen) {
    const s = this.st, hari = Fmt.ymd();
    el.innerHTML = `<div class="ph"><div><h1>Laporan Rekapitulasi Wartelsuspas</h1><p>Rekap pendaftaran kontak, unduh aplikasi, dan verifikasi keluarga — siap ditandatangani pejabat berwenang.</p></div>
      <div class="ph-act"><button class="btn gold" id="lXls">${ic('table_view')}Unduh Excel</button><button class="btn prim" id="lPdf">${ic('picture_as_pdf')}Unduh PDF</button></div></div>
      <div class="card mb"><div class="card-b" style="display:flex;flex-direction:column;gap:14px">
        <div class="row"><div class="seg" id="lJenis">${[['harian', 'Harian', 'today'], ['mingguan', 'Mingguan', 'date_range'], ['bulanan', 'Bulanan', 'calendar_month'], ['rentang', 'Rentang Tanggal', 'event_note']].map(([k, l, i]) => `<button data-j="${k}" class="${s.jenis === k ? 'on' : ''}">${ic(i)}${l}</button>`).join('')}</div>
          <span class="sp"></span><span id="lPer" style="font-weight:600;color:var(--primary)"></span></div>
        <div class="grid g4" style="align-items:end">
          <div class="f ${s.jenis === 'harian' || s.jenis === 'mingguan' ? '' : 'hidden'}" id="lfTgl"><label>${s.jenis === 'mingguan' ? 'Tanggal dalam pekan' : 'Tanggal'}</label><input type="date" class="in" id="lTgl" value="${s.tgl || hari}"></div>
          <div class="f ${s.jenis === 'bulanan' ? '' : 'hidden'}"><label>Bulan</label><input type="month" class="in" id="lBln" value="${s.bulan || hari.slice(0, 7)}"></div>
          <div class="f ${s.jenis === 'rentang' ? '' : 'hidden'}"><label>Dari</label><input type="date" class="in" id="lDari" value="${s.dari || Fmt.addDays(hari, -29)}"></div>
          <div class="f ${s.jenis === 'rentang' ? '' : 'hidden'}"><label>Sampai</label><input type="date" class="in" id="lSampai" value="${s.sampai || hari}"></div>
          <div class="f"><label>Baris rekap per</label><select class="in" id="lMode"><option value="">Otomatis</option>${Object.keys(LBL_MODE).map((k) => `<option value="${k}" ${s.mode === k ? 'selected' : ''}>${LBL_MODE[k].replace('an', '')}</option>`).join('')}</select></div>
        </div>
        <div class="grid g4" style="align-items:end">
          <div class="f"><label>Status Unduh (detail)</label><select class="in" id="lU"><option value="">Semua</option><option ${s.unduh === 'Sudah' ? 'selected' : ''}>Sudah</option><option ${s.unduh === 'Belum' ? 'selected' : ''}>Belum</option></select></div>
          <div class="f"><label>Status Verifikasi (detail)</label><select class="in" id="lV"><option value="">Semua</option><option ${s.verif === 'Sudah' ? 'selected' : ''}>Sudah</option><option ${s.verif === 'Belum' ? 'selected' : ''}>Belum</option></select></div>
          <div class="f"><label>Cakupan detail</label><select class="in" id="lCak"><option value="periode">Terdaftar dalam periode</option><option value="semua" ${s.cakupan === 'semua' ? 'selected' : ''}>Semua kontak s/d akhir periode</option></select></div>
          <button class="btn" id="lGo">${ic('search')}Tampilkan</button></div></div></div>
      <div id="lBody"><div class="grid g4">${'<div class="card kpi"><div class="skel"></div><div class="skel" style="height:30px;width:50%"></div></div>'.repeat(4)}</div></div>`;
    $('#lJenis').onclick = (e) => { const b = e.target.closest('button'); if (b) { this.bacaForm(); s.jenis = b.dataset.j; s.mode = ''; this.render(el, q, gen); } };
    $('#lGo').onclick = (e) => { this.bacaForm(); sibuk(e.currentTarget, () => this.muat(gen)); };
    $('#lXls').onclick = () => this.dialogTtd('xlsx');
    $('#lPdf').onclick = () => this.dialogTtd('pdf');
    await this.muat(gen);
  },
  bacaForm() {
    const s = this.st, v = (id) => { const x = $('#' + id); return x ? x.value : ''; };
    Object.assign(s, { tgl: v('lTgl'), bulan: v('lBln'), dari: v('lDari'), sampai: v('lSampai'), mode: v('lMode'), unduh: v('lU'), verif: v('lV'), cakupan: v('lCak') || 'periode' });
  },
  async muat(gen) {
    const p = this.periode(), s = this.st;
    const q = { dari: p.dari, sampai: p.sampai, mode: p.mode, unduh: s.unduh, verif: s.verif, cakupan: s.cakupan };
    $('#lPer').textContent = 'Periode: ' + Fmt.rentang(p.dari, p.sampai);
    const r = await api('laporan', q);
    if (!App.aktif(gen)) return;
    if (!r.success) { $('#lBody').innerHTML = kosong('Gagal memuat laporan', r.message, 'cloud_off'); return; }
    this.d = r.data; this.tampil();
  },
  tampil() {
    const d = this.d, k = d.ringkas, s = this.st;
    $('#lBody').innerHTML = `<div class="grid g4">
      <div class="card kpi"><div class="lbl">Kontak Baru (periode)</div><div class="val"><b>${Fmt.n(k.baru)}</b></div><div class="ft"><span>Total s/d akhir periode: <b>${Fmt.n(k.total)}</b></span></div></div>
      <div class="card kpi"><div class="lbl">Capaian Unduh</div><div class="val"><b>${Fmt.n(k.sudahUnduh)}</b><span class="pill ok">${Fmt.pct(k.persenUnduh)}</span></div><div class="bar"><i style="width:${k.persenUnduh}%"></i></div><div class="ft"><span class="up">+${Fmt.n(k.unduhBaru)} dalam periode</span><span class="down">${Fmt.n(k.belumUnduh)} belum</span></div></div>
      <div class="card kpi"><div class="lbl">Verifikasi Keluarga</div><div class="val"><b>${Fmt.n(k.sudahVerif)}</b><span class="pill soft">${Fmt.pct(k.persenVerif)}</span></div><div class="bar navy"><i style="width:${k.persenVerif}%"></i></div><div class="ft"><span class="up">+${Fmt.n(k.verifBaru)} dalam periode</span><span style="color:#b45309;font-weight:600">${Fmt.n(k.belumVerif)} belum</span></div></div>
      <div class="card kpi"><div class="lbl">Baris Detail</div><div class="val"><b>${Fmt.n(d.detail.length)}</b><span style="font-size:12px;color:var(--text-2)">kontak</span></div><div class="ft"><span>${d.cakupan === 'semua' ? 'Semua kontak s/d akhir periode' : 'Terdaftar dalam periode'}</span></div></div></div>
      <div class="mt"><div class="seg" id="lTab">${[['rekap', 'calendar_view_week', 'Tabel Rekapitulasi ' + LBL_MODE[d.mode]], ['detail', 'table_rows', 'Rincian Kontak (' + Fmt.n(d.detail.length) + ')'], ['dok', 'article', 'Pratinjau Dokumen Ber-kop & TTD']].map(([k2, i, l]) => `<button data-t="${k2}" class="${s.tab === k2 ? 'on' : ''}">${ic(i)}${l}</button>`).join('')}</div></div>
      <div class="mt" id="lTabBody"></div>`;
    $('#lTab').onclick = (e) => { const b = e.target.closest('button'); if (b) { s.tab = b.dataset.t; $$('#lTab button').forEach((x) => x.classList.toggle('on', x === b)); this.tab(); } };
    this.tab();
  },
  tab() {
    const d = this.d, box = $('#lTabBody'), t = totalRekap(d.rekap);
    if (this.st.tab === 'rekap') {
      box.innerHTML = `<div class="card" style="overflow:hidden"><div class="card-h"><div><h3>Rekapitulasi ${LBL_MODE[d.mode]} Pendaftaran &amp; Verifikasi</h3><p>Periode ${Fmt.rentang(d.periode.dari, d.periode.sampai)} · kolom "Total" = posisi kumulatif di akhir baris</p></div><span class="pill soft">${d.rekap.length} baris</span></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Periode</th><th class="c">Kontak Baru</th><th class="c">Unduh Baru</th><th class="c">Verifikasi Baru</th><th class="c">Total Kontak</th><th class="c">Sudah Unduh</th><th class="c">Belum Unduh</th><th class="c">Terverifikasi</th><th class="c">Belum Verif.</th><th class="c">% Unduh</th><th class="c">% Verif.</th></tr></thead>
        <tbody>${d.rekap.map((r) => `<tr><td style="white-space:nowrap"><b style="font-weight:600">${labelBaris(r, d.mode)}</b></td><td class="c"><b>${Fmt.n(r.baru)}</b></td><td class="c up">+${Fmt.n(r.unduhBaru)}</td><td class="c" style="color:var(--navy);font-weight:600">+${Fmt.n(r.verifBaru)}</td><td class="c">${Fmt.n(r.total)}</td><td class="c">${Fmt.n(r.sudahUnduh)}</td><td class="c" style="color:#b45309">${Fmt.n(r.belumUnduh)}</td><td class="c">${Fmt.n(r.sudahVerif)}</td><td class="c" style="color:#b45309">${Fmt.n(r.belumVerif)}</td><td class="c"><span class="pill ok">${Fmt.pct(r.persenUnduh)}</span></td><td class="c"><span class="pill soft">${Fmt.pct(r.persenVerif)}</span></td></tr>`).join('')}</tbody>
        <tfoot><tr><td>TOTAL PERIODE</td><td class="c">${Fmt.n(t.baru)}</td><td class="c">${Fmt.n(t.unduhBaru)}</td><td class="c">${Fmt.n(t.verifBaru)}</td><td class="c">${Fmt.n(t.total)}</td><td class="c">${Fmt.n(t.sudahUnduh)}</td><td class="c">${Fmt.n(t.belumUnduh)}</td><td class="c">${Fmt.n(t.sudahVerif)}</td><td class="c">${Fmt.n(t.belumVerif)}</td><td class="c">${Fmt.pct(t.persenUnduh)}</td><td class="c">${Fmt.pct(t.persenVerif)}</td></tr></tfoot></table></div></div>`;
    } else if (this.st.tab === 'detail') {
      const n = 300, rows = d.detail.slice(0, n);
      box.innerHTML = `<div class="card" style="overflow:hidden"><div class="card-h"><div><h3>Rincian Kontak Keluarga</h3><p>${d.detail.length > n ? `Menampilkan ${n} dari ${Fmt.n(d.detail.length)} baris — semua baris ikut di file Excel/PDF.` : Fmt.n(d.detail.length) + ' baris'}</p></div></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>No</th><th>Tgl Daftar</th><th>WBP</th><th>Nama Keluarga</th><th>Hubungan</th><th>No HP</th><th class="c">Unduh</th><th class="c">Verifikasi</th></tr></thead>
        <tbody>${rows.map((x, i) => `<tr><td>${i + 1}</td><td style="white-space:nowrap">${Fmt.tgl(x.tgl)}</td><td><b>${esc(x.wbp)}</b><span class="sub">${esc(x.reg)}</span></td><td>${esc(x.nama)}</td><td>${esc(x.hub)}</td><td class="mono">${Fmt.hp(x.hp)}</td><td class="c">${pillStatus(x.unduh)}</td><td class="c">${pillStatus(x.verif, 'verif')}</td></tr>`).join('') || `<tr><td colspan="8">${kosong('Tidak ada kontak dalam cakupan ini', '', 'inbox')}</td></tr>`}</tbody></table></div></div>`;
    } else {
      const ttd = this.ttdBawaan();
      box.innerHTML = `<div class="row mb"><span class="note" style="flex:1">${ic('info')}<span>Pratinjau ini memakai penanda tangan bawaan. Ubah nama/NIP di dialog <b>Unduh PDF / Excel</b>.</span></span><button class="btn sec" onclick="window.print()">${ic('print')}Cetak Halaman Ini</button></div>
        <div class="doc">${this.htmlKop()}<h4>Laporan Pendataan Kontak Keluarga WBP (Wartelsuspas)</h4><div class="per">Periode: ${Fmt.rentang(d.periode.dari, d.periode.sampai)}</div>
        ${this.htmlRingkas()}
        <table><thead><tr><th>Periode</th><th>Kontak Baru</th><th>Unduh Baru</th><th>Verif. Baru</th><th>Total</th><th>Sudah Unduh</th><th>Terverifikasi</th><th>% Unduh</th><th>% Verif.</th></tr></thead>
        <tbody>${d.rekap.map((r) => `<tr><td>${labelBaris(r, d.mode)}</td><td style="text-align:center">${r.baru}</td><td style="text-align:center">${r.unduhBaru}</td><td style="text-align:center">${r.verifBaru}</td><td style="text-align:center">${r.total}</td><td style="text-align:center">${r.sudahUnduh}</td><td style="text-align:center">${r.sudahVerif}</td><td style="text-align:center">${Fmt.pct(r.persenUnduh)}</td><td style="text-align:center">${Fmt.pct(r.persenVerif)}</td></tr>`).join('')}</tbody>
        <tfoot><tr style="font-weight:700;background:#e9eef7"><td>JUMLAH</td><td style="text-align:center">${t.baru}</td><td style="text-align:center">${t.unduhBaru}</td><td style="text-align:center">${t.verifBaru}</td><td style="text-align:center">${t.total}</td><td style="text-align:center">${t.sudahUnduh}</td><td style="text-align:center">${t.sudahVerif}</td><td style="text-align:center">${Fmt.pct(t.persenUnduh)}</td><td style="text-align:center">${Fmt.pct(t.persenVerif)}</td></tr></tfoot></table>
        ${htmlTtd(ttd)}<div style="margin-top:22px;padding-top:8px;border-top:1px solid #ccc;display:flex;justify-content:space-between;font-size:10px;color:#666;font-family:Arial"><span>Sistem Informasi WARTELSUSPAS</span><span>Dicetak: ${cetakWaktu()}</span></div></div>`;
    }
  },
  htmlKop() {
    const p = App.data.pengaturan;
    return `<div class="kop"><img src="assets/logo-kementerian.jpg" alt=""><div>${p.KOP_1 ? `<div class="k1">${esc(p.KOP_1)}</div>` : ''}${p.KOP_2 ? `<div class="k2">${esc(p.KOP_2)}</div>` : ''}${p.KOP_3 ? `<div class="k3">${esc(p.KOP_3)}</div>` : ''}<div class="k4">${esc((p.NAMA_UPT || '').toUpperCase())}</div>${p.ALAMAT_UPT ? `<div class="k5">${esc(p.ALAMAT_UPT)}</div>` : ''}</div><div></div></div><div class="kop-line"></div>`;
  },
  htmlRingkas() {
    const k = this.d.ringkas;
    return `<table style="width:60%"><tbody><tr><td>Kontak baru dalam periode</td><td style="text-align:right"><b>${Fmt.n(k.baru)}</b></td></tr><tr><td>Unduh aplikasi baru / Verifikasi baru</td><td style="text-align:right"><b>${Fmt.n(k.unduhBaru)} / ${Fmt.n(k.verifBaru)}</b></td></tr>
      <tr><td>Total kontak s/d ${Fmt.tglPanjang(this.d.periode.sampai)}</td><td style="text-align:right"><b>${Fmt.n(k.total)}</b></td></tr><tr><td>Sudah unduh aplikasi</td><td style="text-align:right"><b>${Fmt.n(k.sudahUnduh)} (${Fmt.pct(k.persenUnduh)})</b></td></tr><tr><td>Keluarga terverifikasi</td><td style="text-align:right"><b>${Fmt.n(k.sudahVerif)} (${Fmt.pct(k.persenVerif)})</b></td></tr></tbody></table>`;
  },
  ttdBawaan() {
    const p = App.data.pengaturan, pj = App.data.pejabat.filter((x) => x.aktif);
    const kanan = pj.find((x) => x.posisi === 'Kanan' && x.def) || pj.find((x) => x.posisi === 'Kanan') || { label: 'Mengetahui,', jabatan: 'Kepala Seksi ……', nama: '……………………', nip: '', pangkat: '' };
    const kiriDef = pj.find((x) => x.posisi === 'Kiri' && x.def), me = Sesi.me || {};
    const kiri = kiriDef ? Object.assign({}, kiriDef) : { label: 'Dibuat oleh,', jabatan: me.jabatan || 'Petugas Wartelsuspas', nama: me.nama || '', nip: me.nip || '', pangkat: '' };
    return { tempat: `${p.KOTA_TTD || ''}, ${Fmt.tglPanjang(Fmt.ymd())}`, tampilKiri: p.TAMPILKAN_TTD_KIRI !== 'TIDAK', kiri, kanan: Object.assign({}, kanan) };
  },

  /* ---------------- Dialog Penanda Tangan (F-06) ---------------- */
  dialogTtd(format) {
    if (!this.d) { toast('Tampilkan laporan terlebih dahulu.', 'warn'); return; }
    const t = this.ttdBawaan(), d = this.d, admin = Sesi.boleh('Admin');
    const kananList = App.data.pejabat.filter((x) => x.aktif && x.posisi === 'Kanan');
    const inp = (id, v, ph, cls) => `<input class="in sm ${cls || ''}" id="${id}" value="${esc(v || '')}" placeholder="${esc(ph || '')}">`;
    const m = modal({
      title: 'Pengesahan & Pejabat Penanda Tangan Laporan', sub: 'Periksa / sesuaikan penanda tangan sebelum mencetak PDF atau mengekspor Excel', icon: 'draw', navy: true, size: 'lg',
      body: `<div class="row" style="padding:10px 12px;border-radius:10px;background:var(--s-low);border:1px solid var(--line-2)">${ic('description')}<span style="font-size:12px;color:var(--text-2)">Berkas:</span><b style="font-size:13px">Laporan ${LBL_MODE[d.mode] === 'Bulanan' ? '' : ''}Periode ${Fmt.rentang(d.periode.dari, d.periode.sampai)} (${format === 'pdf' ? 'PDF' : 'Excel .xlsx'})</b><span class="sp"></span><span class="pill gold">F-06</span></div>
        <div class="f"><label>${ic('manage_accounts')} Pilih dari daftar pejabat berwenang</label><select class="in" id="tPilih">${kananList.map((x) => `<option value="${esc(x.kode)}" ${x.kode === t.kanan.kode ? 'selected' : ''}>${esc(x.nama)} — ${esc(x.jabatan)}${x.def ? ' (Default)' : ''}</option>`).join('')}<option value="">Input pejabat lain (manual)</option></select></div>
        <div class="grid g2">
          <div class="ttd-col"><div class="h"><span>${ic('badge')} Dibuat oleh (kiri)</span><label class="check"><input type="checkbox" id="tKiriOn" ${t.tampilKiri ? 'checked' : ''}>Tampilkan</label></div>
            <div class="grid g2" style="gap:8px"><div class="f"><label>Label</label>${inp('tKLbl', t.kiri.label)}</div><div class="f"><label>Jabatan</label>${inp('tKJab', t.kiri.jabatan)}</div></div>
            <div class="f"><label>Nama petugas</label>${inp('tKNama', t.kiri.nama)}</div>
            <div class="grid g2" style="gap:8px"><div class="f"><label>NIP (18 digit)</label>${inp('tKNip', t.kiri.nip, 'kosongkan bila non-PNS', 'mono')}</div><div class="f"><label>Pangkat/Gol.</label>${inp('tKPkt', t.kiri.pangkat)}</div></div></div>
          <div class="ttd-col"><div class="h"><span>${ic('verified_user')} Mengetahui (pejabat berwenang)</span><span class="pill soft">Penanggung jawab</span></div>
            <div class="f"><label>Kota &amp; tanggal pengesahan</label>${inp('tTempat', t.tempat)}</div>
            <div class="grid g2" style="gap:8px"><div class="f"><label>Label</label>${inp('tRLbl', t.kanan.label)}</div><div class="f"><label>Jabatan</label>${inp('tRJab', t.kanan.jabatan)}</div></div>
            <div class="f"><label>Nama lengkap &amp; gelar</label>${inp('tRNama', t.kanan.nama)}</div>
            <div class="grid g2" style="gap:8px"><div class="f"><label>NIP (18 digit)</label>${inp('tRNip', t.kanan.nip, 'kosongkan bila non-PNS', 'mono')}</div><div class="f"><label>Pangkat/Gol.</label>${inp('tRPkt', t.kanan.pangkat)}</div></div></div></div>
        <div class="f"><div class="lbl-f"><span>${ic('visibility')} Pratinjau blok tanda tangan</span><span style="font-weight:400;color:var(--muted)">Sesuai tata letak dokumen</span></div><div class="ttd-prev" id="tPrev"></div></div>
        <div class="row">${format === 'pdf' ? `<label class="check"><input type="checkbox" id="tDetail" ${d.detail.length <= 2000 ? 'checked' : ''}>Sertakan tabel rincian kontak (${Fmt.n(d.detail.length)} baris)</label>` : `<span class="note" style="padding:6px 10px">${ic('info')}<span>Excel berisi 2 lembar: <b>Laporan</b> (rekap + TTD) dan <b>Rincian Kontak</b> (filter aktif). Semua sel dapat diedit.</span></span>`}
          ${admin ? `<label class="check"><input type="checkbox" id="tDef">Simpan pejabat "Mengetahui" ini sebagai default</label>` : ''}</div>
        <div class="banner warn">${ic('shield')}<div><b>Catatan</b>Perubahan Nama &amp; NIP di dialog ini hanya berlaku untuk berkas ini, tercatat di Log Aktivitas, dan tidak mengubah data induk pejabat${admin ? ' (kecuali dicentang "Simpan sebagai default")' : ''}.</div></div>`,
      foot: `<button class="btn ghost" data-x>Batal</button><div class="row"><button class="btn sec" id="tXls">${ic('table_view')}Ekspor Excel (.xlsx) dengan TTD Ini</button><button class="btn prim" id="tPdf">${ic('print')}Cetak &amp; Unduh PDF</button></div>`
    });
    const baca = () => ({
      tempat: m.$('#tTempat').value.trim(), tampilKiri: m.$('#tKiriOn').checked,
      kiri: { label: m.$('#tKLbl').value.trim(), jabatan: m.$('#tKJab').value.trim(), nama: m.$('#tKNama').value.trim(), nip: m.$('#tKNip').value.replace(/\s/g, ''), pangkat: m.$('#tKPkt').value.trim() },
      kanan: { label: m.$('#tRLbl').value.trim(), jabatan: m.$('#tRJab').value.trim(), nama: m.$('#tRNama').value.trim(), nip: m.$('#tRNip').value.replace(/\s/g, ''), pangkat: m.$('#tRPkt').value.trim() }
    });
    const prev = () => { m.$('#tPrev').innerHTML = htmlTtd(baca()); };
    m.el.addEventListener('input', prev); m.$('#tKiriOn').onchange = prev; prev();
    m.$('#tPilih').onchange = (e) => {
      const p = App.data.pejabat.find((x) => x.kode === e.target.value) || { label: 'Mengetahui,', jabatan: '', nama: '', nip: '', pangkat: '' };
      m.$('#tRLbl').value = p.label; m.$('#tRJab').value = p.jabatan; m.$('#tRNama').value = p.nama; m.$('#tRNip').value = p.nip; m.$('#tRPkt').value = p.pangkat;
      if (!p.nama) m.$('#tRNama').focus(); prev();
    };
    const jalan = async (fmt, btn) => {
      const ttd = baca();
      for (const [sisi, x] of [['Mengetahui', ttd.kanan], ['Dibuat oleh', ttd.tampilKiri ? ttd.kiri : null]]) {
        if (!x) continue;
        if (!x.nama) { toast(`Nama penanda tangan "${sisi}" wajib diisi.`, 'warn'); return; }
        if (x.nip && !/^\d{18}$/.test(x.nip)) { toast(`NIP "${sisi}" harus 18 digit angka (atau kosongkan bila non-PNS).`, 'err'); return; }
      }
      await sibuk(btn, async () => {
        if (admin && m.$('#tDef') && m.$('#tDef').checked) {
          const kode = m.$('#tPilih').value;
          const r = await api('pejabat.save', { kode, posisi: 'Kanan', label: ttd.kanan.label, jabatan: ttd.kanan.jabatan, nama: ttd.kanan.nama, nip: ttd.kanan.nip, pangkat: ttd.kanan.pangkat, def: true, aktif: true });
          if (r.success) { App.data.pejabat = r.data.rows; LS.del(Cache.k('boot')); toast('Pejabat default diperbarui.', 'ok'); } else toast(r.message, 'err');
        }
        try {
          if (fmt === 'pdf') await this.buatPdf(ttd, m.$('#tDetail') && m.$('#tDetail').checked);
          else await this.buatXlsx(ttd);
          api('laporan.catatUnduh', { format: fmt, dari: d.periode.dari, sampai: d.periode.sampai, ttd: { kanan: ttd.kanan, kiri: ttd.tampilKiri ? ttd.kiri : null } });
          m.close();
        } catch (e) { console.error(e); toast('Gagal membuat berkas: ' + e.message, 'err'); }
      });
    };
    m.$('#tXls').onclick = (e) => jalan('xlsx', e.currentTarget);
    m.$('#tPdf').onclick = (e) => jalan('pdf', e.currentTarget);
    if (format === 'xlsx') { m.$('#tXls').classList.add('prim'); m.$('#tPdf').classList.replace('prim', 'sec'); }
  },

  /* ---------------- PDF (A4 portrait, margin dinas 20/25/20/20 mm) ---------------- */
  async buatPdf(ttd, sertaDetail) {
    const jsPDF = await Lib.pdf(), d = this.d, p = App.data.pengaturan, t = totalRekap(d.rekap);
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    const L = 25, R = 190, W = R - L, CX = L + W / 2;
    const logo = await gambarDataUrl('assets/logo-kementerian.jpg');
    let y = 18;
    if (logo) doc.addImage(logo, 'JPEG', L, y - 2, 22, 22);
    const baris = [[p.KOP_1, 'bold', 10.5], [p.KOP_2, 'bold', 10.5], [p.KOP_3, 'bold', 10.5], [(p.NAMA_UPT || '').toUpperCase(), 'bold', 12.5], [p.ALAMAT_UPT, 'normal', 8.5]].filter((x) => x[0]);
    baris.forEach(([txt, st, sz]) => { doc.setFont('times', st); doc.setFontSize(sz); doc.splitTextToSize(String(txt), W - 26).forEach((ln) => { doc.text(ln, CX + 11, y + 2, { align: 'center' }); y += sz * 0.45; }); });
    y = Math.max(y + 1, 42);
    doc.setDrawColor(0); doc.setLineWidth(0.8); doc.line(L, y, R, y); doc.setDrawColor(201, 162, 39); doc.setLineWidth(0.35); doc.line(L, y + 1.2, R, y + 1.2);
    y += 8; doc.setTextColor(0);
    doc.setFont('times', 'bold'); doc.setFontSize(11.5);
    const judul = 'LAPORAN PENDATAAN KONTAK KELUARGA WBP (WARTELSUSPAS)';
    doc.text(judul, CX, y, { align: 'center' }); const jw = doc.getTextWidth(judul); doc.setLineWidth(0.25); doc.setDrawColor(0); doc.line(CX - jw / 2, y + 0.8, CX + jw / 2, y + 0.8);
    y += 5; doc.setFont('times', 'normal'); doc.setFontSize(10); doc.text('Periode: ' + Fmt.rentang(d.periode.dari, d.periode.sampai), CX, y, { align: 'center' });
    y += 6;
    const head = { fillColor: [11, 37, 69], textColor: 255, fontStyle: 'bold', halign: 'center', valign: 'middle' };
    const st = { font: 'helvetica', fontSize: 8.5, cellPadding: 1.6, lineColor: [150, 150, 150], lineWidth: 0.15, textColor: 20 };
    const k = d.ringkas;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.text('A. Ringkasan', L, y); y += 2;
    doc.autoTable({ startY: y, margin: { left: L, right: 20 }, tableWidth: 110, theme: 'grid', styles: st, headStyles: head, columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
      head: [['Uraian', 'Jumlah']], body: [['Kontak baru dalam periode', Fmt.n(k.baru)], ['Unduh aplikasi baru dalam periode', Fmt.n(k.unduhBaru)], ['Verifikasi baru dalam periode', Fmt.n(k.verifBaru)], ['Total kontak s/d akhir periode', Fmt.n(k.total)], ['Sudah unduh aplikasi', Fmt.n(k.sudahUnduh) + ' (' + Fmt.pct(k.persenUnduh) + ')'], ['Belum unduh aplikasi', Fmt.n(k.belumUnduh)], ['Keluarga terverifikasi', Fmt.n(k.sudahVerif) + ' (' + Fmt.pct(k.persenVerif) + ')'], ['Belum verifikasi', Fmt.n(k.belumVerif)]] });
    y = doc.lastAutoTable.finalY + 6;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.text('B. Rekapitulasi ' + LBL_MODE[d.mode], L, y); y += 2;
    doc.autoTable({ startY: y, margin: { left: L, right: 20, top: 20, bottom: 22 }, theme: 'grid', styles: Object.assign({}, st, { fontSize: 7.6, halign: 'center' }), headStyles: Object.assign({}, head, { fontSize: 7.2 }), columnStyles: { 0: { halign: 'left', cellWidth: 30 } },
      head: [['Periode', 'Kontak Baru', 'Unduh Baru', 'Verif. Baru', 'Total Kontak', 'Sudah Unduh', 'Belum Unduh', 'Terverif.', 'Belum Verif.', '% Unduh', '% Verif.']],
      body: d.rekap.map((r) => [labelBaris(r, d.mode), r.baru, r.unduhBaru, r.verifBaru, r.total, r.sudahUnduh, r.belumUnduh, r.sudahVerif, r.belumVerif, Fmt.pct(r.persenUnduh), Fmt.pct(r.persenVerif)]),
      foot: [['JUMLAH', t.baru, t.unduhBaru, t.verifBaru, t.total, t.sudahUnduh, t.belumUnduh, t.sudahVerif, t.belumVerif, Fmt.pct(t.persenUnduh), Fmt.pct(t.persenVerif)]],
      footStyles: { fillColor: [229, 238, 255], textColor: [0, 16, 38], fontStyle: 'bold', halign: 'center' }, showFoot: 'lastPage' });
    y = doc.lastAutoTable.finalY + 6;
    if (sertaDetail && d.detail.length) {
      if (y > 250) { doc.addPage(); y = 22; }
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.text('C. Rincian Kontak Keluarga (' + (d.cakupan === 'semua' ? 'semua kontak s/d akhir periode' : 'terdaftar dalam periode') + ')', L, y); y += 2;
      doc.autoTable({ startY: y, margin: { left: L, right: 20, top: 20, bottom: 22 }, theme: 'grid', styles: Object.assign({}, st, { fontSize: 6.8, cellPadding: 1.1 }), headStyles: Object.assign({}, head, { fontSize: 6.8 }), columnStyles: { 0: { halign: 'center', cellWidth: 8 }, 7: { halign: 'center' }, 8: { halign: 'center' } },
        head: [['No', 'Tgl Daftar', 'No. Reg', 'Nama WBP', 'Nama Keluarga', 'Hubungan', 'No HP', 'Unduh', 'Verifikasi']],
        body: d.detail.map((x, i) => [i + 1, x.tgl.slice(0, 10), x.reg, x.wbp, x.nama, x.hub, Fmt.hp(x.hp), x.unduh, x.verif]) });
      y = doc.lastAutoTable.finalY + 6;
    }
    // Blok TTD — dipindah utuh ke halaman berikut bila tidak cukup ruang
    const tinggi = 58;
    if (y + tinggi > 297 - 22) { doc.addPage(); y = 26; }
    y += 4;
    const kolom = (x, cx, adaTempat) => {
      let yy = y; doc.setFont('times', 'normal'); doc.setFontSize(10.5); doc.setTextColor(0);
      if (adaTempat) doc.text(ttd.tempat, cx, yy, { align: 'center' });
      yy += 5; doc.text(x.label || '', cx, yy, { align: 'center' });
      doc.splitTextToSize(x.jabatan || '', 74).forEach((ln) => { yy += 4.6; doc.text(ln, cx, yy, { align: 'center' }); });
      yy = Math.max(yy, y + 14) + 24;
      doc.setFont('times', 'bold'); doc.text(x.nama || '', cx, yy, { align: 'center' }); const w = doc.getTextWidth(x.nama || ''); doc.setLineWidth(0.25); doc.line(cx - w / 2, yy + 0.8, cx + w / 2, yy + 0.8);
      doc.setFont('times', 'normal');
      if (x.pangkat) { yy += 4.6; doc.text(x.pangkat, cx, yy, { align: 'center' }); }
      if (x.nip) { yy += 4.6; doc.text('NIP. ' + x.nip, cx, yy, { align: 'center' }); }
    };
    if (ttd.tampilKiri) kolom(ttd.kiri, L + W / 4, false);
    kolom(ttd.kanan, L + W * 3 / 4, true);
    // Kaki halaman
    const n = doc.internal.getNumberOfPages(), me = Sesi.me || {};
    for (let i = 1; i <= n; i++) {
      doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(110);
      doc.text(`Dicetak oleh: ${me.nama || me.username || ''} · ${cetakWaktu()} · Sistem Informasi WARTELSUSPAS`, L, 289);
      doc.text(`Hal. ${i} dari ${n}`, R, 289, { align: 'right' });
    }
    doc.save(`Laporan-Wartelsuspas-${d.periode.dari}_sd_${d.periode.sampai}.pdf`);
    toast('PDF laporan berhasil dibuat.', 'ok');
  },

  /* ---------------- Excel (.xlsx, dapat diedit) ---------------- */
  async buatXlsx(ttd) {
    const ExcelJS = await Lib.excel(), d = this.d, p = App.data.pengaturan, t = totalRekap(d.rekap);
    const wb = new ExcelJS.Workbook(); wb.creator = 'Wartelsuspas'; wb.created = new Date();
    const logo = await gambarDataUrl('assets/logo-kementerian.jpg');
    const logoId = logo ? wb.addImage({ base64: logo, extension: 'jpeg' }) : null;
    const NAVY = 'FF0B2545', tipis = { style: 'thin', color: { argb: 'FF9AA3AE' } }, kotak = { top: tipis, left: tipis, bottom: tipis, right: tipis };
    const kop = (ws, nCol) => {
      const L = String.fromCharCode(64 + nCol);
      const brs = [[p.KOP_1, 12], [p.KOP_2, 11], [p.KOP_3, 11], [(p.NAMA_UPT || '').toUpperCase(), 14], [p.ALAMAT_UPT, 9]].filter((x) => x[0]);
      brs.forEach(([txt, sz], i) => { const r = i + 1; ws.mergeCells(`B${r}:${L}${r}`); const c = ws.getCell(`B${r}`); c.value = txt; c.font = { name: 'Times New Roman', bold: sz > 9, size: sz }; c.alignment = { horizontal: 'center', vertical: 'middle' }; });
      const last = brs.length;
      for (let c = 1; c <= nCol; c++) ws.getRow(last).getCell(c).border = { bottom: { style: 'double', color: { argb: 'FF000000' } } };
      if (logoId !== null) ws.addImage(logoId, { tl: { col: 0.15, row: 0.1 }, ext: { width: 64, height: 64 } });
      return last + 2;
    };
    const judul = (ws, r, nCol, teks, sub) => {
      const L = String.fromCharCode(64 + nCol);
      ws.mergeCells(`A${r}:${L}${r}`); Object.assign(ws.getCell(`A${r}`), { value: teks }); ws.getCell(`A${r}`).font = { name: 'Times New Roman', bold: true, size: 12, underline: true }; ws.getCell(`A${r}`).alignment = { horizontal: 'center' };
      ws.mergeCells(`A${r + 1}:${L}${r + 1}`); ws.getCell(`A${r + 1}`).value = sub; ws.getCell(`A${r + 1}`).alignment = { horizontal: 'center' }; ws.getCell(`A${r + 1}`).font = { name: 'Times New Roman', size: 10 };
      return r + 3;
    };
    const header = (row) => row.eachCell((c) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 9 }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; c.border = kotak; });
    const blokTtd = (ws, r, nCol) => {
      const half = Math.floor(nCol / 2), Lk = (a, b) => `${String.fromCharCode(64 + a)}${r}:${String.fromCharCode(64 + b)}${r}`;
      const tulis = (a, b, v, f) => { ws.mergeCells(Lk(a, b)); const c = ws.getCell(`${String.fromCharCode(64 + a)}${r}`); c.value = v; c.alignment = { horizontal: 'center', wrapText: true }; c.font = Object.assign({ name: 'Times New Roman', size: 11 }, f || {}); };
      const kiri = ttd.tampilKiri ? ttd.kiri : null, kn = ttd.kanan;
      const baris = [[null, ttd.tempat], [kiri && kiri.label, kn.label], [kiri && kiri.jabatan, kn.jabatan], ['', ''], ['', ''], ['', ''], ['', ''], [kiri && kiri.nama, kn.nama, { bold: true, underline: true }], [kiri && kiri.pangkat, kn.pangkat], [kiri && kiri.nip ? 'NIP. ' + kiri.nip : '', kn.nip ? 'NIP. ' + kn.nip : '']];
      baris.forEach(([a, b, f]) => { if (kiri) tulis(1, half, a || '', f); tulis(half + 1, nCol, b || '', f); r++; });
      return r;
    };
    // Lembar 1: Laporan
    const ws = wb.addWorksheet('Laporan', { pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.98, right: 0.79, top: 0.79, bottom: 0.79, header: 0.3, footer: 0.3 } } });
    ws.columns = [{ width: 24 }].concat(Array.from({ length: 10 }, () => ({ width: 11 })));
    let r = kop(ws, 11);
    r = judul(ws, r, 11, 'LAPORAN PENDATAAN KONTAK KELUARGA WBP (WARTELSUSPAS)', 'Periode: ' + Fmt.rentang(d.periode.dari, d.periode.sampai));
    ws.getCell(`A${r}`).value = 'A. Ringkasan'; ws.getCell(`A${r}`).font = { bold: true }; r++;
    const k = d.ringkas;
    [['Kontak baru dalam periode', k.baru], ['Unduh aplikasi baru dalam periode', k.unduhBaru], ['Verifikasi baru dalam periode', k.verifBaru], ['Total kontak s/d akhir periode', k.total], ['Sudah unduh aplikasi', k.sudahUnduh], ['Belum unduh aplikasi', k.belumUnduh], ['Keluarga terverifikasi', k.sudahVerif], ['Belum verifikasi', k.belumVerif], ['Capaian unduh (%)', k.persenUnduh / 100], ['Capaian verifikasi (%)', k.persenVerif / 100]].forEach(([a, b]) => {
      ws.mergeCells(`A${r}:D${r}`); ws.getCell(`A${r}`).value = a; ws.getCell(`E${r}`).value = b; ws.getCell(`A${r}`).border = kotak; ws.getCell(`E${r}`).border = kotak; ws.getCell(`E${r}`).font = { bold: true };
      if (b < 1 && /%/.test(a)) ws.getCell(`E${r}`).numFmt = '0.0%'; r++;
    });
    r++; ws.getCell(`A${r}`).value = 'B. Rekapitulasi ' + LBL_MODE[d.mode]; ws.getCell(`A${r}`).font = { bold: true }; r++;
    const hRow = ws.getRow(r); hRow.values = ['Periode', 'Kontak Baru', 'Unduh Baru', 'Verifikasi Baru', 'Total Kontak', 'Sudah Unduh', 'Belum Unduh', 'Terverifikasi', 'Belum Verif.', '% Unduh', '% Verif.']; hRow.height = 30; header(hRow); r++;
    d.rekap.forEach((x) => { const row = ws.getRow(r++); row.values = [labelBaris(x, d.mode), x.baru, x.unduhBaru, x.verifBaru, x.total, x.sudahUnduh, x.belumUnduh, x.sudahVerif, x.belumVerif, x.persenUnduh / 100, x.persenVerif / 100]; row.eachCell((c) => { c.border = kotak; }); row.getCell(10).numFmt = '0.0%'; row.getCell(11).numFmt = '0.0%'; });
    const fr = ws.getRow(r++); fr.values = ['JUMLAH', t.baru, t.unduhBaru, t.verifBaru, t.total, t.sudahUnduh, t.belumUnduh, t.sudahVerif, t.belumVerif, (t.persenUnduh || 0) / 100, (t.persenVerif || 0) / 100];
    fr.eachCell((c) => { c.border = kotak; c.font = { bold: true }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5EEFF' } }; }); fr.getCell(10).numFmt = '0.0%'; fr.getCell(11).numFmt = '0.0%';
    r += 2; blokTtd(ws, r, 11);
    // Lembar 2: Rincian Kontak (filter Excel aktif)
    const w2 = wb.addWorksheet('Rincian Kontak', { pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    w2.columns = [6, 17, 15, 24, 24, 11, 16, 12, 17, 13, 17, 14, 24, 30].map((w) => ({ width: w }));
    let r2 = kop(w2, 14);
    r2 = judul(w2, r2, 14, 'RINCIAN KONTAK KELUARGA WBP', 'Periode: ' + Fmt.rentang(d.periode.dari, d.periode.sampai) + ' · ' + (d.cakupan === 'semua' ? 'semua kontak s/d akhir periode' : 'terdaftar dalam periode'));
    const h2 = w2.getRow(r2); h2.values = ['No', 'Tgl Daftar', 'No. Reg WBP', 'Nama WBP', 'Nama Keluarga', 'Hubungan', 'No HP', 'Status Unduh', 'Tgl Unduh', 'Status Verifikasi', 'Tgl Verifikasi', 'Diverifikasi Oleh', 'Email', 'Keterangan']; header(h2);
    const awal = r2; r2++;
    d.detail.forEach((x, i) => { const row = w2.getRow(r2++); row.values = [i + 1, x.tgl, x.reg, x.wbp, x.nama, x.hub, Fmt.hp(x.hp).replace(/-/g, ''), x.unduh, x.tglUnduh, x.verif, x.tglVerif, x.verifOleh, x.email, x.ket]; row.eachCell({ includeEmpty: true }, (c) => { c.border = kotak; }); row.getCell(7).numFmt = '@'; });
    w2.autoFilter = { from: { row: awal, column: 1 }, to: { row: Math.max(awal, r2 - 1), column: 14 } };
    w2.views = [{ state: 'frozen', ySplit: awal }];
    blokTtd(w2, r2 + 2, 14);
    unduhBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `Laporan-Wartelsuspas-${d.periode.dari}_sd_${d.periode.sampai}.xlsx`);
    toast('Excel laporan berhasil dibuat (dapat diedit).', 'ok');
  }
};
/** HTML blok tanda tangan (pratinjau & dokumen) */
function htmlTtd(t) {
  const kol = (x, tempat) => `<div><div>${tempat ? esc(t.tempat) : '&nbsp;'}</div><div>${esc(x.label)}</div><div style="font-weight:600">${esc(x.jabatan)}</div><div class="sp-ttd">[ Ruang tanda tangan${tempat ? ' &amp; cap dinas' : ''} ]</div><div class="nm">${esc(x.nama) || '&nbsp;'}</div>${x.pangkat ? `<div>${esc(x.pangkat)}</div>` : ''}${x.nip ? `<div>NIP. ${esc(x.nip)}</div>` : ''}</div>`;
  return `<div class="ttd">${t.tampilKiri ? kol(t.kiri, false) : '<div></div>'}${kol(t.kanan, true)}</div>`;
}
