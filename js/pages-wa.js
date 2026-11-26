/* ============================================================================
   pages-wa.js — WhatsApp & Notifikasi (Blast · Antrean · Konfigurasi) + CRM Kontak
   ============================================================================ */
'use strict';
const VARS_BLAST = ['nama', 'wbp', 'hub', 'upt', 'linkUnduh'];
function isiVars(tpl, v) { return String(tpl || '').replace(/\{(\w+)\}/g, (m, k) => (v[k] === undefined || v[k] === null ? '' : String(v[k]))); }
function waFormat(s) { return esc(s).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/_([^_\n]+)_/g, '<i>$1</i>'); }

Pages.wa = {
  tab: 'blast', preset: null,
  render(el, q, gen) {
    if (q.tab) this.tab = q.tab;
    el.innerHTML = `<div class="ph"><div><h1>WhatsApp &amp; Notifikasi</h1><p>Blast WhatsApp per batch (anti-banned), antrean pengiriman, dan saklar notifikasi otomatis.</p></div></div>
      <div class="seg mb" id="waTab">${[['blast', 'campaign', 'Blast WhatsApp'], ['antrean', 'outbox', 'Antrean & Riwayat'], ['konfig', 'tune', 'Konfigurasi']].map(([k, i, l]) => `<button data-t="${k}" class="${this.tab === k ? 'on' : ''}">${ic(i)}${l}</button>`).join('')}</div><div id="waBody"></div>`;
    $('#waTab').onclick = (e) => { const b = e.target.closest('button'); if (b) { this.tab = b.dataset.t; $$('#waTab button').forEach((x) => x.classList.toggle('on', x === b)); this.isi(gen); } };
    this.isi(gen);
  },
  isi(gen) { clearInterval(this._poll); const lama = $('#waBody'), baru = lama.cloneNode(false); lama.replaceWith(baru); ({ blast: () => this.blast(gen), antrean: () => this.antrean(gen), konfig: () => this.konfig(gen) })[this.tab](); },

  /* ---------------- Tab 1: Blast ---------------- */
  async blast(gen) {
    const box = $('#waBody'), cfgC = Cache.get('waCfg');
    this.pen = []; this.ukuran = (cfgC && cfgC.d.batchDefault) || 20;
    box.innerHTML = `<div id="waAktif"></div><div class="grid g2" style="align-items:start">
      <div class="card"><div class="card-h"><div><h3>1. Pilih Sasaran</h3><p>Sumber penerima & filter</p></div></div><div class="card-b" style="padding-top:0;display:flex;flex-direction:column;gap:12px">
        <div class="grid g2"><div class="f"><label>Sumber</label><select class="in" id="bSum"><option value="kontak">Kontak keluarga WBP</option><option value="crm">CRM Kontak (semua segmen)</option><option value="manual">Tempel manual</option></select></div>
          <div class="f" data-s="kontak"><label>Status unduh</label><select class="in" id="bU"><option value="">Semua</option><option value="Belum" selected>Belum Unduh</option><option value="Sudah">Sudah Unduh</option></select></div>
          <div class="f" data-s="kontak"><label>Status verifikasi</label><select class="in" id="bV"><option value="">Semua</option><option>Belum</option><option>Sudah</option></select></div>
          <div class="f" data-s="kontak"><label>Hubungan</label><select class="in" id="bH"><option value="">Semua</option>${opsiHub('')}</select></div>
          <div class="f hidden" data-s="crm"><label>Segmen</label><select class="in" id="bSeg"><option value="">Semua</option><option>Keluarga WBP</option><option>Petugas</option><option>Kontak Lain</option></select></div>
          <div class="f hidden" data-s="crm"><label>Tag</label><input class="in" id="bTag" placeholder="opsional"></div>
          <div class="f" data-s="kontak crm"><label>Status WA</label><select class="in" id="bW"><option value="">Semua</option><option>Terdaftar</option><option>Tidak Terdaftar</option><option>Belum Dicek</option></select></div></div>
        <div class="f hidden" data-s="manual"><label>Satu nomor per baris: <span class="mono">0812…|Nama</span></label><textarea class="in mono" id="bMan" rows="5" placeholder="081244901123|Siti Aminah"></textarea></div>
        <div class="row"><button class="btn sec" id="bMuat">${ic('group_add')}Muat Penerima</button><button class="btn ghost" id="bDet" disabled>${ic('mobile_friendly')}Deteksi Nomor WA</button></div>
        <div id="bRing"></div><div id="bTbl"></div></div></div>
      <div class="card"><div class="card-h"><div><h3>2. Tulis Pesan</h3><p>Variabel diganti otomatis per penerima</p></div></div><div class="card-b" style="padding-top:0;display:flex;flex-direction:column;gap:12px">
        <div class="f"><label>Judul internal</label><input class="in" id="bJudul" placeholder="Mis. Pengingat unduh aplikasi — November" maxlength="100"></div>
        <div class="vars">${VARS_BLAST.map((v) => `<button type="button" data-v="${v}">{${v}}</button>`).join('')}</div>
        <textarea class="in" id="bPesan" rows="7" maxlength="3000">Yth. Bapak/Ibu {nama},\nAnda terdaftar sebagai keluarga WBP *{wbp}* di layanan Wartelsuspas {upt}.\n\nSilakan unduh aplikasi Wartelsuspas agar dapat menerima panggilan: {linkUnduh}\n\nTerima kasih.</textarea>
        <div class="wa-bg"><div style="font-size:11px;color:#667;margin-bottom:6px">Pratinjau (penerima pertama)</div><div class="wa-preview" id="bPrev"></div></div>
        <h3 style="margin:6px 0 0;font-size:15px;color:var(--primary)">3. Ukuran Batch &amp; Jeda</h3>
        <div class="row"><div class="seg" id="bBatch">${[10, 20, 50].map((n) => `<button data-n="${n}" class="${n === this.ukuran ? 'on' : ''}">${n} / batch</button>`).join('')}</div>
          <div class="f" style="width:150px"><input class="in sm" id="bJeda" value="${esc((cfgC && cfgC.d.jeda) || '5')}" title="Jeda antarpesan (detik), boleh acak 3-8"></div><span style="font-size:12px;color:var(--text-2)">detik jeda</span></div>
        <div class="note">${ic('shield')}<div>Tips anti-banned: mulai batch 10, jeda acak ≥ 5 detik (mis. <span class="mono">5-10</span>), pakai nomor "hangat". Server tetap mengirim 1 batch/menit walau halaman ditutup.</div></div>
        <div id="bEst" style="font-size:13px;color:var(--text-2)"></div>
        <button class="btn prim block" id="bGo" disabled>${ic('rocket_launch')}Mulai Blast</button></div></div></div>
      <div class="card mt"><div class="card-h"><h3>Riwayat Blast</h3><button class="btn ghost sm" id="bRefresh">${ic('refresh')}</button></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>Judul</th><th class="c">Batch · Jeda</th><th>Progres</th><th class="c">Status</th><th class="aksi"></th></tr></thead><tbody id="bRiwayat">${skelRows(3, 6)}</tbody></table></div></div>`;
    const sum = () => { const v = $('#bSum').value; $$('[data-s]', box).forEach((x) => x.classList.toggle('hidden', x.dataset.s.split(' ').indexOf(v) === -1)); };
    $('#bSum').onchange = sum; sum();
    $('#bMuat').onclick = (e) => sibuk(e.currentTarget, () => this.muatPenerima());
    $('#bDet').onclick = (e) => sibuk(e.currentTarget, () => this.deteksi(e.currentTarget));
    $$('.vars button', box).forEach((b) => b.onclick = () => { const t = $('#bPesan'), s = t.selectionStart; t.value = t.value.slice(0, s) + '{' + b.dataset.v + '}' + t.value.slice(t.selectionEnd); t.focus(); this.prev(); });
    $('#bPesan').oninput = () => this.prev();
    $('#bJeda').oninput = () => this.est();
    $('#bBatch').onclick = (e) => { const b = e.target.closest('button'); if (b) { this.ukuran = +b.dataset.n; $$('#bBatch button').forEach((x) => x.classList.toggle('on', x === b)); this.est(); } };
    $('#bGo').onclick = (e) => this.mulai(e.currentTarget, gen);
    $('#bRefresh').onclick = () => this.riwayat(gen);
    if (this.preset) { $('#bSum').value = 'manual'; sum(); $('#bMan').value = this.preset.map((p) => Fmt.hp(p.hp).replace(/-/g, '') + '|' + p.nama).join('\n'); const pr = this.preset; this.preset = null; await this.muatPenerima(pr); }
    this.prev(); this.riwayat(gen);
  },
  async muatPenerima(presetVars) {
    const d = { sumber: $('#bSum').value, unduh: $('#bU').value, verif: $('#bV').value, hub: $('#bH').value, segmen: $('#bSeg').value, tag: $('#bTag').value.trim(), statusWA: $('#bW').value, manual: $('#bMan').value };
    const r = await api('wa.audience', d);
    if (!r.success) { toast(r.message, 'err'); return; }
    this.pen = r.data.rows.map((x) => Object.assign(x, { pilih: x.valid && !x.ganda && !x.optOut }));
    if (presetVars) this.pen.forEach((x) => { const p = presetVars.find((y) => Fmt.hp62(y.hp) === x.hp); if (p && p.vars) x.vars = Object.assign({}, x.vars, p.vars); });
    this.ring = r.data.ringkas; this.gambarPenerima();
  },
  gambarPenerima() {
    const R = this.ring, n = this.pen.filter((x) => x.pilih).length;
    $('#bRing').innerHTML = `<div class="row"><span class="chip">Total <span class="n">${Fmt.n(R.total)}</span></span><span class="chip">Valid <span class="n">${Fmt.n(R.valid)}</span></span><span class="chip">Tidak valid <span class="n">${Fmt.n(R.tidakValid)}</span></span><span class="chip">Ganda <span class="n">${Fmt.n(R.ganda)}</span></span><span class="chip">Opt-out <span class="n">${Fmt.n(R.optOut)}</span></span><span class="chip">✓ WA <span class="n">${Fmt.n(R.terdaftarWA)}</span></span></div>
      <label class="check mt"><input type="checkbox" id="bHanyaWA">Kirim hanya ke nomor terdeteksi WhatsApp</label>`;
    $('#bHanyaWA').onchange = (e) => { this.pen.forEach((x) => { if (x.valid && !x.ganda && !x.optOut) x.pilih = !e.target.checked || x.statusWA === 'Terdaftar'; }); this.gambarPenerima(); };
    const tampil = this.pen.slice(0, 300);
    $('#bTbl').innerHTML = `<div class="tbl-wrap" style="max-height:340px;border:1px solid var(--line);border-radius:10px"><table class="tbl"><thead><tr><th><input type="checkbox" class="check" id="bAll" ${n ? 'checked' : ''}></th><th>Nama</th><th>Nomor</th><th class="c">WA</th></tr></thead>
      <tbody>${tampil.map((x, i) => `<tr class="${!x.valid || x.ganda || x.optOut ? 'redup' : ''}"><td><input type="checkbox" class="check" data-i="${i}" ${x.pilih ? 'checked' : ''} ${!x.valid || x.ganda || x.optOut ? 'disabled' : ''}></td><td>${esc(x.nama || '—')}${x.optOut ? ' <span class="pill err">opt-out</span>' : x.ganda ? ' <span class="pill slate">ganda</span>' : !x.valid ? ' <span class="pill err">tidak valid</span>' : ''}</td><td class="mono">${Fmt.hp(x.hp)}</td><td class="c">${pillWA(x.statusWA)}</td></tr>`).join('')}</tbody></table></div>
      ${this.pen.length > 300 ? `<div class="hint" style="font-size:12px;color:var(--muted)">Menampilkan 300 dari ${Fmt.n(this.pen.length)} penerima (semua tetap ikut dikirim).</div>` : ''}`;
    $('#bAll').onchange = (e) => { this.pen.forEach((x) => { if (x.valid && !x.ganda && !x.optOut) x.pilih = e.target.checked; }); this.gambarPenerima(); };
    $('#bTbl').onchange = (e) => { const c = e.target.closest('[data-i]'); if (c) { this.pen[+c.dataset.i].pilih = c.checked; this.est(); } };
    $('#bDet').disabled = !this.pen.some((x) => x.valid && !x.statusWA);
    this.prev(); this.est();
  },
  async deteksi(btn) {
    const nomor = this.pen.filter((x) => x.valid && !x.ganda && !x.statusWA).map((x) => x.hp);
    if (!nomor.length) { toast('Semua nomor sudah dicek.', 'ok'); return; }
    for (let i = 0; i < nomor.length; i += 50) {
      btn.lastChild.textContent = ` Mengecek ${Math.min(i + 50, nomor.length)}/${nomor.length}`;
      const r = await api('wa.validate', { nomor: nomor.slice(i, i + 50) });
      if (!r.success) { toast(r.message, 'err'); break; }
      this.pen.forEach((x) => { if (r.data.hasil[x.hp]) x.statusWA = r.data.hasil[x.hp]; });
    }
    btn.lastChild.textContent = 'Deteksi Nomor WA';
    this.ring.terdaftarWA = this.pen.filter((x) => x.statusWA === 'Terdaftar').length;
    this.gambarPenerima(); invalidasi();
  },
  prev() {
    const p = this.pen.find((x) => x.pilih) || { vars: { nama: 'Siti Aminah', wbp: 'Hendro Prasetyo', hub: 'Istri' } };
    const v = Object.assign({ upt: App.set('NAMA_UPT'), linkUnduh: App.set('LINK_UNDUH_APP') || '(tautan unduh)' }, p.vars || {});
    $('#bPrev').innerHTML = waFormat(isiVars($('#bPesan').value, v)) || '<i style="color:#889">Pesan kosong</i>';
  },
  jedaRata() { const m = String($('#bJeda').value).match(/^(\d+)(?:-(\d+))?$/); return m ? (m[2] ? (+m[1] + +m[2]) / 2 : +m[1]) : 5; },
  est() {
    const n = this.pen.filter((x) => x.pilih).length, b = Math.ceil(n / this.ukuran);
    const menit = Math.max(b, Math.ceil(n * this.jedaRata() / 60));
    $('#bEst').innerHTML = n ? `<b style="color:var(--primary)">${Fmt.n(n)} penerima</b> → ${Fmt.n(b)} batch × ${this.ukuran} · perkiraan ±${Fmt.n(menit)} menit` : 'Muat penerima terlebih dahulu.';
    const g = $('#bGo'); g.disabled = !n; g.innerHTML = `${ic('rocket_launch')}Mulai Blast (${Fmt.n(n)} nomor)`;
  },
  async mulai(btn, gen) {
    const pen = this.pen.filter((x) => x.pilih), judul = $('#bJudul').value.trim(), pesan = $('#bPesan').value;
    if (!judul) { toast('Isi judul internal blast.', 'warn'); $('#bJudul').focus(); return; }
    if (!(await konfirmasi(`Kirim blast <b>${esc(judul)}</b> ke <b>${Fmt.n(pen.length)} nomor</b> dengan batch ${this.ukuran} dan jeda ${esc($('#bJeda').value)} detik?`, { ya: 'Mulai Blast', icon: 'rocket_launch' }))) return;
    const sasaran = $('#bSum').selectedOptions[0].textContent + ($('#bSum').value === 'kontak' ? ` (${[$('#bU').value && 'Unduh ' + $('#bU').value, $('#bV').value && 'Verif ' + $('#bV').value, $('#bH').value].filter(Boolean).join(', ') || 'semua'})` : '');
    await sibuk(btn, async () => {
      const r = await api('wa.blastCreate', { judul, pesan, ukuranBatch: this.ukuran, jeda: $('#bJeda').value.trim(), sasaran, penerima: pen.map((x) => ({ hp: x.hp, nama: x.nama, vars: x.vars })) });
      if (!pesanHasil(r)) return;
      this.blastAktif = r.data.blastId; this.riwayat(gen);
    });
  },
  async riwayat(gen) {
    const r = await api('wa.blastList', {});
    if (!App.aktif(gen) || !$('#bRiwayat')) return;
    if (!r.success) { toast(r.message, 'err'); return; }
    const rows = r.data.rows;
    $('#bRiwayat').innerHTML = rows.map((b) => `<tr><td style="white-space:nowrap">${Fmt.tgl(b.Tanggal)}</td><td><b>${esc(b.Judul)}</b><span class="sub" style="text-transform:none;font-weight:400;letter-spacing:0">${esc(b.Sasaran || '')} · oleh ${esc(b.DibuatOleh)}</span></td><td class="c">${b.UkuranBatch} · ${esc(b.JedaDetik)} dtk</td>
      <td style="min-width:160px"><div class="bar"><i style="width:${b.persen}%"></i></div><span style="font-size:11px;color:var(--text-2)">${Fmt.n(b.Terkirim)} terkirim · ${Fmt.n(b.Gagal)} gagal · ${Fmt.n(b.sisa)} sisa</span></td>
      <td class="c"><span class="pill ${b.Status === 'Selesai' ? 'ok' : b.Status === 'Berjalan' ? 'info' : 'slate'}">${esc(b.Status)}</span></td><td class="aksi">${b.Status === 'Berjalan' ? `<button class="btn sec xs" data-b="${b.BlastID}" data-a="pantau">${ic('monitoring')}Pantau</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="6">${kosong('Belum ada blast', '', 'campaign')}</td></tr>`;
    $('#bRiwayat').onclick = (e) => { const b = e.target.closest('[data-b]'); if (b) { this.blastAktif = b.dataset.b; this.pantau(rows.find((x) => x.BlastID === b.dataset.b), gen); } };
    const aktif = rows.find((x) => x.BlastID === this.blastAktif) || rows.find((x) => x.Status === 'Berjalan');
    if (aktif) this.pantau(aktif, gen); else $('#waAktif').innerHTML = '';
  },
  pantau(b, gen) {
    this.blastAktif = b.BlastID; clearInterval(this._poll);
    const g = () => {
      $('#waAktif').innerHTML = `<div class="prog mb" style="border-color:var(--gold)"><div class="row"><b style="color:var(--primary)">${ic('campaign')} ${esc(b.Judul)}</b><span class="pill ${b.Status === 'Selesai' ? 'ok' : b.Status === 'Berjalan' ? 'info' : 'slate'}">${esc(b.Status)}</span><span class="sp"></span><span style="font-size:12px;color:var(--text-2)">Batch ${b.UkuranBatch} · jeda ${esc(b.JedaDetik)} dtk</span></div>
        <div class="bar" style="height:12px"><i style="width:${b.persen}%"></i></div>
        <div class="row" style="font-size:13px"><span class="up">${Fmt.n(b.Terkirim)} terkirim</span><span class="down">${Fmt.n(b.Gagal)} gagal</span><span>${Fmt.n(b.sisa)} sisa dari ${Fmt.n(b.Total)}</span><span class="sp"></span>
          ${b.Status === 'Berjalan' ? `<label class="switch"><input type="checkbox" id="bAuto" ${this.auto ? 'checked' : ''}><span class="sw"></span>Otomatis <span id="bCd" class="mono"></span></label><button class="btn sm" id="bNext">${ic('skip_next')}Kirim Batch Berikutnya Sekarang</button><button class="btn danger-o sm" id="bStop">${ic('stop_circle')}Hentikan</button>` : ''}</div>
        ${b.Status === 'Berjalan' ? `<div style="font-size:11px;color:var(--text-2)">Server tetap mengirim 1 batch per menit walau halaman ini ditutup.</div>` : ''}</div>`;
      if (b.Status !== 'Berjalan') return;
      $('#bNext').onclick = (e) => sibuk(e.currentTarget, async () => { const r = await api('wa.blastProcess', { blastId: b.BlastID }); if (r.success && r.data.rows[0]) { b = r.data.rows[0]; g(); } else toast(r.message, 'err'); });
      $('#bStop').onclick = async () => { if (!(await konfirmasi('Hentikan blast ini? Pesan yang belum terkirim dibatalkan.', { bahaya: true, ya: 'Hentikan' }))) return; const r = await api('wa.blastStop', { blastId: b.BlastID }); if (pesanHasil(r)) this.riwayat(gen); };
      $('#bAuto').onchange = (e) => { this.auto = e.target.checked; this.hitung = this.jedaAuto(b); };
    };
    this.hitung = this.jedaAuto(b); g();
    let tik = 0;
    this._poll = setInterval(async () => {
      if (!App.aktif(gen) || !$('#waAktif')) { clearInterval(this._poll); return; }
      if (document.visibilityState !== 'visible' || b.Status !== 'Berjalan') return;
      tik++;
      if (this.auto) {
        this.hitung--; const cd = $('#bCd'); if (cd) cd.textContent = this.hitung + ' dtk';
        if (this.hitung <= 0) { this.hitung = this.jedaAuto(b); const r = await api('wa.blastProcess', { blastId: b.BlastID }); if (r.success && r.data.rows[0]) { b = r.data.rows[0]; g(); } return; }
      }
      if (tik % 15 === 0) { const r = await api('wa.blastList', { blastId: b.BlastID }); if (r.success && r.data.rows[0]) { b = r.data.rows[0]; g(); if (b.Status !== 'Berjalan') this.riwayat(gen); } }
    }, 1000);
  },
  jedaAuto(b) { const m = String(b.JedaDetik).match(/^(\d+)(?:-(\d+))?$/); const j = m ? (m[2] ? (+m[1] + +m[2]) / 2 : +m[1]) : 5; return Math.max(30, Math.round(b.UkuranBatch * j)); },

  /* ---------------- Tab 2: Antrean ---------------- */
  async antrean(gen) {
    const box = $('#waBody'), st = this.qst = this.qst || { status: '', kanal: '' };
    box.innerHTML = `<div class="grid g4" id="qKpi"></div><div class="card mt" style="overflow:hidden"><div class="filterbar">
      <select class="in" id="qS"><option value="">Semua status</option>${['Antri', 'Terkirim', 'Gagal', 'Batal'].map((s) => `<option ${st.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <select class="in" id="qK"><option value="">Semua kanal</option><option ${st.kanal === 'WA' ? 'selected' : ''}>WA</option><option ${st.kanal === 'EMAIL' ? 'selected' : ''}>EMAIL</option></select><span class="sp"></span>
      <button class="btn sec sm" id="qProses">${ic('send')}Proses Sekarang</button><button class="btn sec sm" id="qUlang">${ic('replay')}Ulangi yang Gagal</button></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu</th><th class="c">Kanal</th><th>Tujuan</th><th>Event</th><th>Pesan</th><th>Status</th></tr></thead><tbody id="qBody">${skelRows(6, 6)}</tbody></table></div></div>`;
    const muat = async () => {
      const r = await api('notif.queue', st);
      if (!App.aktif(gen) || !$('#qBody')) return;
      if (!r.success) { toast(r.message, 'err'); return; }
      const R = r.data.ringkas;
      $('#qKpi').innerHTML = [['Menunggu', R.Antri, 'schedule_send', 'info'], ['Terkirim', R.Terkirim, 'done_all', 'ok'], ['Gagal', R.Gagal, 'error', 'err'], ['Dibatalkan', R.Batal, 'block', 'slate']].map(([l, n, i, c]) => `<div class="card kpi"><div class="t"><div><div class="lbl">${l}</div><div class="val"><b>${Fmt.n(n || 0)}</b></div></div><div class="ic"><span class="pill ${c}" style="height:auto;padding:6px">${ic(i)}</span></div></div></div>`).join('');
      $('#qBody').innerHTML = r.data.rows.map((x) => `<tr><td class="mono" style="white-space:nowrap;font-size:12px">${esc(x.dikirim || x.dibuat)}</td><td class="c"><span class="pill ${x.kanal === 'WA' ? 'ok' : 'info'}">${esc(x.kanal)}</span></td><td><span class="mono">${x.kanal === 'WA' ? Fmt.hp(x.tujuan) : esc(x.tujuan)}</span><span class="sub" style="text-transform:none;letter-spacing:0;font-weight:400">${esc(x.nama)}</span></td>
        <td style="font-size:12px">${esc(x.event)}${x.blast ? `<span class="sub">${esc(x.blast)}</span>` : ''}</td><td style="max-width:340px;font-size:12px;color:var(--text-2)">${esc(x.pesan)}</td>
        <td><span class="pill ${x.status === 'Terkirim' ? 'ok' : x.status === 'Gagal' ? 'err' : x.status === 'Antri' ? 'info' : 'slate'}">${esc(x.status)}</span>${x.respon ? `<span class="sub" style="text-transform:none;letter-spacing:0;font-weight:400">${esc(x.respon)} (${x.percobaan}x)</span>` : ''}</td></tr>`).join('') || `<tr><td colspan="6">${kosong('Antrean kosong', 'Belum ada notifikasi.', 'outbox')}</td></tr>`;
    };
    $('#qS').onchange = () => { st.status = $('#qS').value; muat(); }; $('#qK').onchange = () => { st.kanal = $('#qK').value; muat(); };
    $('#qProses').onclick = (e) => sibuk(e.currentTarget, async () => { const r = await api('notif.processNow', {}); if (r.success) toast(`Diproses: ${r.data.terkirim} terkirim, ${r.data.gagal} gagal${r.data.info && r.data.info !== 'diproses' ? ' (' + r.data.info + ')' : ''}.`, 'ok'); muat(); });
    $('#qUlang').onclick = (e) => sibuk(e.currentTarget, async () => { const r = await api('notif.retry', {}); pesanHasil(r); muat(); });
    muat();
  },

  /* ---------------- Tab 3: Konfigurasi ---------------- */
  async konfig(gen) {
    const box = $('#waBody');
    box.innerHTML = `<div class="card card-b"><div class="skel" style="height:200px"></div></div>`;
    const r = await api('notif.config', {});
    if (!App.aktif(gen)) return;
    if (!r.success) { box.innerHTML = kosong('Gagal memuat konfigurasi', r.message, 'error'); return; }
    const c = r.data; Cache.set('waCfg', c); this.matriks = JSON.parse(JSON.stringify(c.matriks));
    box.innerHTML = `<div class="grid g2" style="align-items:start">
      <div class="card"><div class="card-h"><h3>${ic('chat')} WhatsApp (Fonnte)</h3><label class="switch"><input type="checkbox" id="cWa" ${c.waAktif ? 'checked' : ''}><span class="sw"></span><span id="cWaL">${c.waAktif ? 'AKTIF' : 'NONAKTIF'}</span></label></div>
        <div class="card-b" style="padding-top:0;display:flex;flex-direction:column;gap:12px">
          <div class="f"><label>Token Fonnte <span style="font-weight:400;color:var(--muted)">${c.tokenAda ? '(tersimpan: ' + esc(c.tokenSamar) + ')' : '(belum diisi)'}</span></label><input class="in mono" id="cTok" type="password" autocomplete="off" placeholder="${c.tokenAda ? 'Kosongkan bila tidak diubah' : 'Tempel token dari fonnte.com → Device'}"><span class="hint">Disimpan di Script Properties (tidak di spreadsheet), tampil tersamar. ${c.tokenAda ? '<button class="linkbtn" id="cTokDel" style="color:var(--err)">Hapus token</button>' : ''}</span></div>
          <div class="row"><button class="btn sec sm" id="cDev">${ic('cell_tower')}Cek Perangkat</button><span id="cDevR" style="font-size:12px"></span></div>
          <div class="row"><input class="in sm" id="cTesNo" placeholder="0812… nomor tes" style="width:180px"><button class="btn sec sm" id="cTes">${ic('send')}Kirim Tes WA</button></div>
          <div class="grid g2"><div class="f"><label>Batch default</label><select class="in" id="cBatch">${[10, 20, 50].map((n) => `<option ${n === c.batchDefault ? 'selected' : ''}>${n}</option>`).join('')}</select></div><div class="f"><label>Jeda antarpesan (detik)</label><input class="in" id="cJeda" value="${esc(c.jeda)}" placeholder="5 atau 3-8"></div></div>
          <label class="switch"><input type="checkbox" id="cDet" ${c.deteksiOtomatis ? 'checked' : ''}><span class="sw"></span>Cek otomatis nomor kontak baru terdaftar WA (±10 menit)</label>
          <div class="f"><label>Tautan unduh aplikasi Wartelsuspas <span class="mono">{linkUnduh}</span></label><input class="in" id="cLink" value="${esc(c.linkUnduh)}" placeholder="https://…"></div></div></div>
      <div class="card"><div class="card-h"><h3>${ic('mail')} Email</h3><label class="switch"><input type="checkbox" id="cEm" ${c.emailAktif ? 'checked' : ''}><span class="sw"></span><span id="cEmL">${c.emailAktif ? 'AKTIF' : 'NONAKTIF'}</span></label></div>
        <div class="card-b" style="padding-top:0;display:flex;flex-direction:column;gap:12px">
          <div class="note">${ic('info')}<div>Sisa kuota email hari ini: <b>${Fmt.n(c.emailSisa)}</b> (akun Gmail biasa ±100/hari, Workspace ±1.500/hari).</div></div>
          <div class="f"><label>Nama pengirim</label><input class="in" id="cNama" value="${esc(c.namaPengirim)}"></div>
          <div class="row"><input class="in sm" id="cTesEm" placeholder="email tujuan tes" style="width:220px"><button class="btn sec sm" id="cTesE">${ic('send')}Kirim Tes Email</button></div>
          <div class="f"><label>URL aplikasi <span class="mono">{link}</span></label><input class="in" id="cUrl" value="${esc(c.appUrl)}"><span class="hint">Terisi otomatis saat Admin login.</span></div>
          <div class="note">${ic('schedule')}<div>Pekerja antrean (trigger 1 menit): ${c.triggerAktif ? '<b class="up">aktif</b>' : c.keepWarm ? '<b class="down">belum terpasang — akan dipasang saat Anda menyimpan dengan saklar aktif</b>' : '<b>sengaja dimatikan</b> (pakai tombol "Proses Sekarang")'}</div></div></div></div></div>
      <div class="card mt"><div class="card-h"><div><h3>Matriks Notifikasi Otomatis</h3><p>Pilih kejadian & kanal yang dikirim otomatis. Saklar utama di atas harus aktif.</p></div></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kejadian</th><th>Penerima</th><th class="c">WhatsApp</th><th class="c">Email</th><th class="aksi"></th></tr></thead><tbody id="cMat"></tbody></table></div></div>
      <div class="row mt" style="justify-content:flex-end"><button class="btn prim" id="cSimpan">${ic('save')}Simpan Konfigurasi</button></div>`;
    const lbl = () => { $('#cWaL').textContent = $('#cWa').checked ? 'AKTIF' : 'NONAKTIF'; $('#cEmL').textContent = $('#cEm').checked ? 'AKTIF' : 'NONAKTIF'; this.gambarMatriks(); };
    $('#cWa').onchange = lbl; $('#cEm').onchange = lbl; this.gambarMatriks();
    $('#cDev').onclick = (e) => sibuk(e.currentTarget, async () => { const x = await api('wa.device', {}); const d = x.data || {}; $('#cDevR').innerHTML = d.status !== false && d.device ? `<span class="pill ${d.device_status === 'connect' ? 'ok' : 'err'}">${esc(d.device_status)}</span> ${esc(d.device)} · ${esc(d.package || '')} · kuota ${esc(d.quota || '-')}` : `<span class="pill err">${esc(d.reason || x.message || 'Gagal')}</span>`; });
    $('#cTes').onclick = (e) => sibuk(e.currentTarget, async () => pesanHasil(await api('wa.test', { nomor: $('#cTesNo').value })));
    $('#cTesE').onclick = (e) => sibuk(e.currentTarget, async () => pesanHasil(await api('email.test', { email: $('#cTesEm').value })));
    if ($('#cTokDel')) $('#cTokDel').onclick = async () => { if (await konfirmasi('Hapus token Fonnte? WhatsApp otomatis nonaktif.', { bahaya: true, ya: 'Hapus' })) { const x = await api('notif.configSave', { token: '__HAPUS__', waAktif: false }); if (pesanHasil(x, 'Token dihapus.')) this.konfig(gen); } };
    $('#cSimpan').onclick = (e) => sibuk(e.currentTarget, async () => {
      const d = { token: $('#cTok').value.trim(), waAktif: $('#cWa').checked, emailAktif: $('#cEm').checked, batchDefault: +$('#cBatch').value, jeda: $('#cJeda').value.trim(), deteksiOtomatis: $('#cDet').checked, namaPengirim: $('#cNama').value.trim(), appUrl: $('#cUrl').value.trim(), linkUnduh: $('#cLink').value.trim(), matriks: this.matriks };
      const x = await api('notif.configSave', d);
      if (pesanHasil(x, 'Konfigurasi notifikasi tersimpan.')) { LS.del(Cache.k('boot')); App.data.pengaturan.LINK_UNDUH_APP = d.linkUnduh; this.konfig(gen); }
    });
  },
  gambarMatriks() {
    const waOn = $('#cWa').checked, emOn = $('#cEm').checked;
    $('#cMat').innerHTML = this.matriks.map((m, i) => `<tr><td><b>${esc(m.label)}</b><span class="sub">${esc(m.kode)}</span></td><td style="font-size:12px">${esc(m.sasaran)}</td>
      <td class="c"><label class="switch"><input type="checkbox" data-m="${i}" data-k="wa" ${m.wa ? 'checked' : ''} ${waOn ? '' : 'disabled'}><span class="sw"></span></label></td>
      <td class="c"><label class="switch"><input type="checkbox" data-m="${i}" data-k="email" ${m.email ? 'checked' : ''} ${emOn ? '' : 'disabled'}><span class="sw"></span></label></td>
      <td class="aksi"><button class="btn ghost xs" data-e="${i}">${ic('edit')}Ubah Pesan</button></td></tr><tr class="hidden" id="mx${i}"><td colspan="5" style="background:var(--s-low)">
        <div class="grid g2"><div style="display:flex;flex-direction:column;gap:8px"><div class="f"><label>Subjek email</label><input class="in sm" data-t="${i}" data-f="subjek" value="${esc(m.subjek)}"></div>
          <div class="f"><label>Isi pesan</label><textarea class="in" rows="7" data-t="${i}" data-f="pesan">${esc(m.pesan)}</textarea></div>
          <div class="vars">${m.vars.map((v) => `<button type="button" data-ins="${i}" data-v="${v}">{${v}}</button>`).join('')}</div>
          <div><button class="btn ghost xs" data-reset="${i}">${ic('restart_alt')}Kembalikan bawaan</button></div></div>
          <div class="wa-bg"><div class="wa-preview" id="mp${i}"></div></div></div></td></tr>`).join('');
    const prev = (i) => { const m = this.matriks[i], p = $('#mp' + i); if (p) p.innerHTML = waFormat(isiVars(m.pesan, { nama: 'Siti Aminah', wbp: 'Hendro Prasetyo', upt: App.set('NAMA_UPT'), linkUnduh: App.set('LINK_UNDUH_APP') || '(tautan)', tanggal: Fmt.addDays(Fmt.ymd(), -1), baru: 12, unduhBaru: 9, verifBaru: 7, total: 524, persenUnduh: 81.7, persenVerif: 88.2, belumVerif: 62, link: App.set('APP_URL') })); };
    this.matriks.forEach((m, i) => prev(i));
    const tb = $('#cMat');
    tb.onchange = (e) => { const x = e.target.closest('[data-m]'); if (x) this.matriks[+x.dataset.m][x.dataset.k] = x.checked; };
    tb.oninput = (e) => { const x = e.target.closest('[data-t]'); if (x) { this.matriks[+x.dataset.t][x.dataset.f] = x.value; prev(+x.dataset.t); } };
    tb.onclick = (e) => {
      const ed = e.target.closest('[data-e]'); if (ed) { $('#mx' + ed.dataset.e).classList.toggle('hidden'); return; }
      const ins = e.target.closest('[data-ins]'); if (ins) { const i = +ins.dataset.ins, t = $(`textarea[data-t="${i}"]`); const s = t.selectionStart; t.value = t.value.slice(0, s) + '{' + ins.dataset.v + '}' + t.value.slice(t.selectionEnd); this.matriks[i].pesan = t.value; prev(i); return; }
      const rs = e.target.closest('[data-reset]'); if (rs) { const i = +rs.dataset.reset, m = this.matriks[i]; m.pesan = m.pesanDefault; m.subjek = m.subjekDefault; $(`textarea[data-t="${i}"]`).value = m.pesan; $(`input[data-t="${i}"]`).value = m.subjek; prev(i); }
    };
  }
};

/* ============================================================================
   CRM KONTAK
   ============================================================================ */
Pages.crm = {
  st: { cari: '', segmen: '', statusWA: '', emailValid: '', optOut: '', duplikat: false, masalah: false, tag: '', halaman: 1 },
  pilih: new Set(),
  async render(el, q, gen) {
    this.gen = gen; this.pilih = new Set();
    const s = this.st, bisa = Sesi.boleh('Admin', 'Petugas');
    el.innerHTML = `<div class="ph"><div><h1>CRM Kontak</h1><p>Satu layar untuk memantau Nama · Email · WhatsApp seluruh kontak (keluarga WBP & petugas), status WA, opt-out, dan riwayat dihubungi.</p></div>
      <div class="ph-act">${bisa ? `<button class="btn sec" id="cSync">${ic('sync')}Sinkron Sekarang</button><button class="btn sec" id="cImp">${ic('upload')}Import CSV</button><button class="btn sec" id="cDup">${ic('join')}Periksa Duplikat</button>` : ''}${Sesi.boleh('Admin', 'Pimpinan') ? `<button class="btn sec" id="cEks">${ic('download')}Ekspor</button>` : ''}</div></div>
      <div class="grid g3" id="cKpi" style="grid-template-columns:repeat(6,minmax(0,1fr))"></div>
      <div class="row mt" id="cSeg"></div>
      <div class="card mt" style="overflow:hidden"><div class="filterbar"><div class="in-ic">${ic('search')}<input class="in" id="cQ" placeholder="Cari nama / email / nomor…" value="${esc(s.cari)}"></div>
        <select class="in" id="cW"><option value="">Semua status WA</option>${['Terdaftar', 'Tidak Terdaftar', 'Belum Dicek'].map((x) => `<option ${s.statusWA === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
        <select class="in" id="cE"><option value="">Semua email</option><option value="YA" ${s.emailValid === 'YA' ? 'selected' : ''}>Email valid</option><option value="TIDAK" ${s.emailValid === 'TIDAK' ? 'selected' : ''}>Tanpa/tidak valid</option></select>
        <input class="in" id="cT" placeholder="Tag" value="${esc(s.tag)}" style="min-width:110px;width:120px">
        <label class="check"><input type="checkbox" id="cM" ${s.masalah ? 'checked' : ''}>Bermasalah</label><button class="btn ghost sm" id="cR">${ic('filter_alt_off')}Reset</button></div>
        <div id="cBulk"></div>
        <div class="tbl-wrap mobile-cards"><table class="tbl"><thead><tr>${bisa ? '<th><input type="checkbox" class="check" id="cAll"></th>' : ''}<th>Kontak</th><th>Email</th><th>WhatsApp</th><th>Tag</th><th>Terakhir Dihubungi</th><th class="c">Pesan</th><th class="aksi"></th></tr></thead><tbody id="cBody">${skelRows(6, 8)}</tbody></table><div class="mcards" id="cCards"></div></div><div id="cPager"></div></div>`;
    const ubah = () => { s.cari = $('#cQ').value.trim(); s.halaman = 1; this.muat(); };
    $('#cQ').addEventListener('input', debounce(() => { s.cari = $('#cQ').value.trim(); ubah(); }, 350));
    $('#cW').onchange = () => { s.statusWA = $('#cW').value; ubah(); }; $('#cE').onchange = () => { s.emailValid = $('#cE').value; ubah(); };
    $('#cT').addEventListener('input', debounce(() => { s.tag = $('#cT').value.trim(); ubah(); }, 400)); $('#cM').onchange = () => { s.masalah = $('#cM').checked; ubah(); };
    $('#cR').onclick = () => { Object.assign(s, { cari: '', segmen: '', statusWA: '', emailValid: '', optOut: '', duplikat: false, masalah: false, tag: '', halaman: 1 }); this.render(el, q, gen); };
    if (bisa) {
      $('#cSync').onclick = (e) => sibuk(e.currentTarget, async () => { const r = await api('crm.sync', {}); if (pesanHasil(r)) { invalidasi(); this.muat(true); } });
      $('#cImp').onclick = () => this.impor(); $('#cDup').onclick = () => this.duplikat();
      $('#cAll').onchange = (e) => { (this.data ? this.data.rows : []).forEach((r) => e.target.checked ? this.pilih.add(r.id) : this.pilih.delete(r.id)); this.gambar(); };
    }
    if ($('#cEks')) $('#cEks').onclick = (e) => sibuk(e.currentTarget, () => this.ekspor([]));
    await this.muat();
  },
  async muat(fresh) {
    const gen = this.gen, q = Object.assign({}, this.st, { per: 50, _fresh: !!fresh });
    const [r, s] = await Promise.all([apiQ('crm.list', q), apiQ('crm.stats', { _fresh: !!fresh })]);
    if (!App.aktif(gen)) return;
    if (!r.success) { $('#cBody').innerHTML = `<tr><td colspan="8">${kosong('Gagal memuat', r.message, 'cloud_off')}</td></tr>`; return; }
    this.data = r.data; if (s.success) this.stats = s.data;
    if (!r.data.total && !r.data.syncTerakhir && Sesi.boleh('Admin', 'Petugas') && !this._autoSync) { this._autoSync = true; const x = await api('crm.sync', {}); if (x.success) return this.muat(true); }
    this.gambar();
  },
  gambar() {
    const d = this.data, S = this.stats || {}, st = this.st, bisa = Sesi.boleh('Admin', 'Petugas');
    const kpi = [['Total Kontak', S.total, 'contacts', {}], ['WA Terverifikasi', S.terdaftarWA, 'mark_chat_read', { statusWA: 'Terdaftar' }], ['Email Valid', S.emailValid, 'alternate_email', { emailValid: 'YA' }], ['Belum Dicek WA', S.belumCekWA, 'help', { statusWA: 'Belum Dicek' }], ['Opt-out', S.optOut, 'do_not_disturb_on', { optOut: 'YA' }], ['Duplikat', S.duplikat, 'content_copy', { duplikat: true }]];
    $('#cKpi').innerHTML = kpi.map(([l, n, i, f], k) => `<div class="card kpi klik" data-k="${k}"><div class="t"><div><div class="lbl">${l}</div><div class="val"><b style="font-size:24px">${Fmt.n(n || 0)}</b></div></div><div class="ic">${ic(i)}</div></div></div>`).join('');
    $('#cKpi').onclick = (e) => { const c = e.target.closest('[data-k]'); if (!c) return; Object.assign(st, { statusWA: '', emailValid: '', optOut: '', duplikat: false, halaman: 1 }, kpi[+c.dataset.k][3]); $('#cW').value = st.statusWA; $('#cE').value = st.emailValid; this.muat(); };
    const seg = d.facet.segmen;
    $('#cSeg').innerHTML = `<button class="chip ${!st.segmen ? 'on' : ''}" data-sg="">Semua <span class="n">${Fmt.n(Object.values(seg).reduce((a, b) => a + b, 0))}</span></button>` + Object.keys(seg).map((k) => `<button class="chip ${st.segmen === k ? 'on' : ''}" data-sg="${esc(k)}">${esc(k)} <span class="n">${Fmt.n(seg[k])}</span></button>`).join('') + `<span class="sp"></span><span style="font-size:12px;color:var(--text-2)">${d.syncTerakhir ? 'Sinkron terakhir: ' + Fmt.tgl(d.syncTerakhir) : 'Belum pernah disinkron'}${st.duplikat ? ' · <b>filter: duplikat</b>' : ''}${st.optOut ? ' · <b>filter: opt-out</b>' : ''}</span>`;
    $('#cSeg').onclick = (e) => { const c = e.target.closest('[data-sg]'); if (c) { st.segmen = c.dataset.sg; st.halaman = 1; this.muat(); } };
    const emailCell = (x) => x.email ? `${esc(x.email)} ${x.emailValid === 'YA' ? `<span style="color:var(--ok)">${ic('check_circle')}</span>` : `<span style="color:var(--warn)">${ic('warning')}</span>`}` : '<span style="color:var(--muted)">—</span>';
    const waCell = (x) => x.wa ? `<span class="mono">${Fmt.hp(x.wa)}</span> ${x.hpValid ? pillWA(x.statusWA) : '<span class="pill err">tidak valid</span>'} ${x.hpValid ? `<a href="https://wa.me/${x.wa}" target="_blank" rel="noopener" title="Buka WhatsApp" style="color:#059669">${ic('open_in_new')}</a>` : ''}` : '<span style="color:var(--muted)">—</span>';
    $('#cBody').innerHTML = d.rows.map((x) => `<tr data-id="${x.id}" class="${!x.hpValid || x.duplikat || x.emailValid === 'TIDAK' ? 'kuning' : ''} ${this.pilih.has(x.id) ? 'sel' : ''}">${bisa ? `<td><input type="checkbox" class="check" data-c="${x.id}" ${this.pilih.has(x.id) ? 'checked' : ''}></td>` : ''}
      <td><span class="row" style="gap:10px;flex-wrap:nowrap"><span class="avatar" style="width:32px;height:32px;font-size:11px">${esc(Fmt.inisial(x.nama))}</span><span><b>${esc(x.nama)}</b>${x.optOut ? ' <span class="pill err">opt-out</span>' : ''}${x.duplikat ? ' <span class="pill warn">duplikat</span>' : ''}<span class="sub"><span class="pill soft" style="height:18px">${esc(x.segmen)}</span> ${x.info && x.info.Nama_WBP ? 'WBP: ' + esc(x.info.Nama_WBP) : x.info && x.info.Peran ? esc(x.info.Peran) : ''}</span></span></span></td>
      <td style="font-size:12px">${emailCell(x)}</td><td style="white-space:nowrap">${waCell(x)}</td><td>${x.tag ? x.tag.split(',').map((t) => `<span class="pill gold" style="height:20px">${esc(t)}</span>`).join(' ') : ''}</td>
      <td style="font-size:12px;white-space:nowrap">${x.terakhir ? Fmt.tgl(x.terakhir) : '—'}</td><td class="c">${Fmt.n(x.jumlah)}</td><td class="aksi"><button class="btn ghost xs" data-d="${x.id}">${ic('open_in_full')}Detail</button></td></tr>`).join('') || `<tr><td colspan="8">${kosong('Tidak ada kontak', 'Ubah filter atau klik Sinkron Sekarang.', 'groups')}</td></tr>`;
    $('#cCards').innerHTML = d.rows.map((x) => `<div class="mcard ${this.pilih.has(x.id) ? 'sel' : ''}" data-id="${x.id}"><div class="top"><div><b style="color:var(--primary)">${esc(x.nama)}</b> <span class="pill soft">${esc(x.segmen)}</span>${x.optOut ? ' <span class="pill err">opt-out</span>' : ''}</div>${bisa ? `<input type="checkbox" class="check" data-c="${x.id}" ${this.pilih.has(x.id) ? 'checked' : ''}>` : ''}</div>
      <div style="font-size:12px">${emailCell(x)}</div><div>${waCell(x)}</div><div class="row" style="font-size:12px;color:var(--text-2)">${Fmt.n(x.jumlah)} pesan · ${x.terakhir ? Fmt.tgl(x.terakhir) : 'belum dihubungi'}</div><button class="btn sec" data-d="${x.id}">${ic('open_in_full')}Detail</button></div>`).join('');
    const pg = $('#cPager'); pg.innerHTML = ''; pg.appendChild(pager(d.total, d.halaman, d.per, (h) => { st.halaman = h; this.muat(); }));
    const card = $('#cBody').closest('.card');
    card.onclick = (e) => { const b = e.target.closest('[data-d]'); if (b) this.detail(b.dataset.d); };
    card.onchange = (e) => { const c = e.target.closest('[data-c]'); if (c) { c.checked ? this.pilih.add(c.dataset.c) : this.pilih.delete(c.dataset.c); this.bulk(); } };
    this.bulk();
  },
  bulk() {
    const n = this.pilih.size, box = $('#cBulk');
    if (!n) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="bulkbar"><b>${n} dipilih</b><span class="sp"></span><button class="btn sm" data-b="deteksi">${ic('mobile_friendly')}Deteksi WA</button><button class="btn sm" data-b="tag">${ic('sell')}Beri Tag</button>
      ${Sesi.boleh('Admin') ? `<button class="btn sm" data-b="blast">${ic('campaign')}Blast ke Terpilih</button>` : ''}<button class="btn sm" data-b="optout">${ic('do_not_disturb_on')}Opt-out</button><button class="btn sm" data-b="optin">${ic('check')}Opt-in</button>
      ${Sesi.boleh('Admin', 'Pimpinan') ? `<button class="btn sm" data-b="ekspor">${ic('download')}Ekspor</button>` : ''}<button class="btn sm" data-b="batal">${ic('close')}</button></div>`;
    box.onclick = async (e) => {
      const b = e.target.closest('[data-b]'); if (!b) return;
      const ids = [...this.pilih], rows = this.data.rows.filter((x) => this.pilih.has(x.id));
      const a = b.dataset.b;
      if (a === 'batal') { this.pilih.clear(); this.gambar(); return; }
      if (a === 'ekspor') return sibuk(b, () => this.ekspor(ids));
      if (a === 'blast') { Pages.wa.preset = rows.filter((x) => x.hpValid && !x.optOut).map((x) => ({ hp: x.wa, nama: x.nama, vars: { nama: x.nama, wbp: (x.info && x.info.Nama_WBP) || '', hub: (x.info && x.info.Hubungan) || '' } })); Pages.wa.tab = 'blast'; location.hash = '#/wa'; return; }
      if (a === 'deteksi') return sibuk(b, async () => { const nomor = rows.filter((x) => x.hpValid).map((x) => x.wa); for (let i = 0; i < nomor.length; i += 50) { const r = await api('wa.validate', { nomor: nomor.slice(i, i + 50) }); if (!r.success) { toast(r.message, 'err'); return; } } toast('Deteksi WA selesai.', 'ok'); this.muat(true); });
      const jalan = async (nilai) => { const r = await api('crm.bulk', { ids, aksi: a, nilai }); if (pesanHasil(r)) { this.pilih.clear(); this.muat(true); } };
      if (a === 'tag') {
        const m = modal({ title: 'Beri Tag', icon: 'sell', body: `<div class="f"><label>Nama tag</label><input class="in" id="tgN" placeholder="Mis. Prioritas" maxlength="30"></div>`, foot: `<button class="btn ghost" data-x>Batal</button><div class="row"><button class="btn sec" id="tgUn">Hapus Tag Ini</button><button class="btn prim" id="tgOk">Beri Tag</button></div>` });
        m.$('#tgOk').onclick = () => { const v = m.$('#tgN').value.trim(); if (v) { m.close(); jalan(v); } };
        m.$('#tgUn').onclick = () => { const v = m.$('#tgN').value.trim(); if (v) { m.close(); api('crm.bulk', { ids, aksi: 'untag', nilai: v }).then((r) => { if (pesanHasil(r)) { this.pilih.clear(); this.muat(true); } }); } };
        return;
      }
      jalan('');
    };
  },
  async detail(id) {
    const r = await api('crm.detail', { kontakId: id });
    if (!r.success) { toast(r.message, 'err'); return; }
    const k = r.data.kontak, bisa = Sesi.boleh('Admin', 'Petugas'), info = k.info || {};
    const d = drawer({
      title: k.nama, sub: k.segmen + ' · ' + k.id, icon: 'person',
      body: `<div class="row">${k.wa ? `<a class="btn ok sm" href="https://wa.me/${k.wa}" target="_blank" rel="noopener">${ic('chat')}WhatsApp</a>` : ''}${k.email ? `<a class="btn sec sm" href="mailto:${esc(k.email)}">${ic('mail')}Email</a>` : ''}${k.wa ? `<button class="btn ghost sm" id="dCopy">${ic('content_copy')}Salin nomor</button>` : ''}</div>
        <dl class="kv"><dt>WhatsApp</dt><dd class="mono">${k.wa ? Fmt.hp(k.wa) : '—'} ${pillWA(k.statusWA)}</dd><dt>Email</dt><dd>${esc(k.email || '—')}</dd><dt>Sumber</dt><dd>${esc(k.sumber)}${k.sumber === 'keluarga' ? ' — <a href="#/kontak" id="dKe">ubah di Daftar Kontak</a>' : ''}</dd>
          ${Object.keys(info).map((f) => `<dt>${esc(f.replace(/_/g, ' '))}</dt><dd>${esc(info[f])}</dd>`).join('')}<dt>Jumlah pesan</dt><dd>${Fmt.n(k.jumlah)} · terakhir ${k.terakhir ? Fmt.tgl(k.terakhir) : '—'}</dd></dl>
        ${bisa ? `<div class="f"><label>Tag (pisahkan koma)</label><input class="in" id="dTag" value="${esc(k.tag)}"></div><div class="f"><label>Catatan</label><textarea class="in" id="dCat" rows="3">${esc(k.catatan)}</textarea></div>
        <label class="switch"><input type="checkbox" id="dOpt" ${k.optOut ? 'checked' : ''}><span class="sw"></span>Opt-out (tidak menerima blast)</label>
        ${k.sumber === 'manual' ? `<div class="grid g2"><div class="f"><label>Nama</label><input class="in" id="dNama" value="${esc(k.nama)}"></div><div class="f"><label>No WA</label><input class="in" id="dWa" value="${esc(Fmt.hp(k.wa))}"></div></div><div class="f"><label>Email</label><input class="in" id="dEm" value="${esc(k.email)}"></div>` : ''}
        <div class="row"><button class="btn prim sm" id="dSimpan">${ic('save')}Simpan</button></div>
        <div class="card" style="padding:12px;display:flex;flex-direction:column;gap:8px"><b style="font-size:13px;color:var(--primary)">Catat Interaksi</b><div class="row"><select class="in sm" id="dKanal" style="width:auto">${['Telepon', 'WA Manual', 'Kunjungan', 'Catatan'].map((x) => `<option>${x}</option>`).join('')}</select><input class="in sm" id="dRing" placeholder="Ringkasan…" style="flex:1"><button class="btn sm" id="dCatat">${ic('add')}</button></div></div>` : ''}
        <div><b style="font-size:13px;color:var(--primary)">Riwayat</b><div class="timeline mt">${r.data.timeline.map((t) => `<div class="it"><span class="d">${ic(t.jenis === 'pesan' ? (t.kanal === 'WA' ? 'chat' : 'mail') : 'edit_note')}</span><div><b>${esc(t.kanal)}</b> · ${Fmt.tgl(t.waktu)} ${t.status ? `<span class="pill ${t.status === 'Terkirim' ? 'ok' : t.status === 'Gagal' ? 'err' : 'slate'}">${esc(t.status)}</span>` : ''}<div style="color:var(--text-2)">${esc(t.ringkasan)}</div><span style="font-size:11px;color:var(--muted)">${esc(t.oleh || '')}</span></div></div>`).join('') || '<span style="color:var(--muted);font-size:12px">Belum ada riwayat.</span>'}</div></div>`
    });
    if (d.$('#dCopy')) d.$('#dCopy').onclick = () => navigator.clipboard && navigator.clipboard.writeText(Fmt.hp(k.wa).replace(/-/g, '')).then(() => toast('Nomor disalin.', 'ok'));
    if (d.$('#dKe')) d.$('#dKe').onclick = () => { Object.assign(Pages.kontak.st, { q: k.wa, unduh: '', verif: '', hub: '', dari: '', sampai: '', halaman: 1 }); d.close(); };
    if (!bisa) return;
    d.$('#dSimpan').onclick = (e) => sibuk(e.currentTarget, async () => {
      const p = { kontakId: k.id, tag: d.$('#dTag').value, catatan: d.$('#dCat').value, optOut: d.$('#dOpt').checked };
      if (d.$('#dNama')) Object.assign(p, { nama: d.$('#dNama').value, wa: d.$('#dWa').value, email: d.$('#dEm').value });
      if (pesanHasil(await api('crm.save', p))) { d.close(); this.muat(true); }
    });
    d.$('#dCatat').onclick = (e) => sibuk(e.currentTarget, async () => { if (pesanHasil(await api('crm.interaksi', { kontakId: k.id, kanal: d.$('#dKanal').value, ringkasan: d.$('#dRing').value }))) { d.close(); this.detail(id); } });
  },
  async ekspor(ids) {
    const r = await api('crm.export', Object.assign({}, this.st, { ids }));
    if (!r.success) { toast(r.message, 'err'); return; }
    const ExcelJS = await Lib.excel(), wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('CRM Kontak');
    const kol = Object.keys(r.data.rows[0] || { ID: '' });
    ws.columns = kol.map((k) => ({ header: k, key: k, width: Math.max(12, k.length + 4) }));
    r.data.rows.forEach((x) => ws.addRow(x));
    ws.getRow(1).eachCell((c) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B2545' } }; });
    const wcol = kol.indexOf('WhatsApp') + 1; if (wcol) ws.getColumn(wcol).numFmt = '@';
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: kol.length } }; ws.views = [{ state: 'frozen', ySplit: 1 }];
    unduhBlob(new Blob([await wb.xlsx.writeBuffer()]), `CRM-Kontak-${Fmt.ymd()}.xlsx`);
    toast(`${Fmt.n(r.data.rows.length)} kontak diekspor.`, 'ok');
  },
  impor() {
    const m = modal({
      title: 'Import Kontak ke CRM', icon: 'upload', size: 'md',
      body: `<div class="note">${ic('info')}<div>Untuk kontak di luar data keluarga WBP (mis. mitra, kuasa hukum). Tempel CSV/Excel: <span class="mono">nama;email;wa;segmen;tag</span>. Nomor/email yang sudah ada dilewati.</div></div>
        <textarea class="in mono" id="iTx" rows="8" placeholder="nama;email;wa;segmen;tag&#10;Dr. Hendra Gunawan;hendra@law.id;081122334455;Kuasa Hukum;Mitra"></textarea><div id="iRes"></div>`,
      foot: `<button class="btn ghost" data-x>Batal</button><div class="row"><button class="btn sec" id="iCek">Pratinjau</button><button class="btn prim" id="iGo" disabled>Import</button></div>`
    });
    const parse = () => m.$('#iTx').value.split(/\r?\n/).map((l) => l.split(/;|\t|,/).map((x) => x.trim())).filter((p) => p.length >= 2 && !/^nama$/i.test(p[0])).map((p) => ({ nama: p[0], email: p[1], wa: p[2], segmen: p[3], tag: p[4] }));
    m.$('#iCek').onclick = (e) => sibuk(e.currentTarget, async () => { const r = await api('crm.import', { rows: parse(), dryRun: true }); if (!r.success) { toast(r.message, 'err'); return; } m.$('#iRes').innerHTML = `<div class="banner info">${ic('fact_check')}<div>${r.data.ditambah} akan ditambahkan · ${r.data.dilewati} sudah ada · ${r.data.tidakValid} tidak valid</div></div>`; m.$('#iGo').disabled = !r.data.ditambah; });
    m.$('#iGo').onclick = (e) => sibuk(e.currentTarget, async () => { if (pesanHasil(await api('crm.import', { rows: parse() }))) { m.close(); this.muat(true); } });
  },
  async duplikat() {
    const st = Object.assign({}, this.st, { duplikat: true, per: 200, halaman: 1 });
    const r = await api('crm.list', st);
    if (!r.success) { toast(r.message, 'err'); return; }
    const grup = {};
    r.data.rows.forEach((k) => { const key = k.wa || k.email; (grup[key] = grup[key] || []).push(k); });
    const daftar = Object.keys(grup).filter((g) => grup[g].length > 1);
    const m = modal({
      title: 'Periksa Duplikat', icon: 'join', size: 'md',
      body: daftar.length ? daftar.map((g, i) => `<div class="card" style="padding:12px"><div class="row"><b class="mono">${esc(Fmt.hp(g) || g)}</b><span class="pill warn">${grup[g].length} kontak</span><span class="sp"></span><button class="btn sec xs" data-g="${i}">${ic('merge')}Gabungkan ke yang pertama</button></div>
        ${grup[g].map((k) => `<div style="font-size:12px;margin-top:4px">• <b>${esc(k.nama)}</b> — ${esc(k.segmen)} (${esc(k.id)})</div>`).join('')}</div>`).join('') : kosong('Tidak ada duplikat', 'Semua nomor & email unik.', 'task_alt')
    });
    m.el.onclick = async (e) => {
      const b = e.target.closest('[data-g]'); if (!b) return;
      const g = grup[daftar[+b.dataset.g]];
      const x = await api('crm.merge', { utama: g[0].id, gabung: g.slice(1).map((k) => k.id) });
      if (pesanHasil(x)) { b.disabled = true; b.textContent = 'Digabung'; this.muat(true); }
    };
  }
};
