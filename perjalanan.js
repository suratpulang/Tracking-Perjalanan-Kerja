/* Bantuan murni untuk aplikasi perjalanan HP: tautan undangan Sheets dan isi CSV. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Perjalanan = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const validUrl = u => /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(String(u || ''));
  const validKode = k => /^[A-Za-z0-9_-]{12,64}$/.test(String(k || ''));

  // "#sync=<url>~<kode>" → {url, kode} atau null bila tidak sah.
  function parseInvite(hash) {
    const m = String(hash || '').match(/^#?sync=(.+)~([^~]+)$/);
    if (!m) return null;
    let url = m[1];
    try { url = decodeURIComponent(url); } catch (e) { return null; }
    const kode = m[2];
    return validUrl(url) && validKode(kode) ? { url, kode } : null;
  }

  const toMin = s => { const a = String(s || '').split(':').map(Number); return a.length === 2 && !a.some(isNaN) ? a[0] * 60 + a[1] : null; };
  function dur(a, b) { const x = toMin(a), y = toMin(b); if (x == null || y == null) return null; let d = y - x; if (d < 0) d += 1440; return d; }

  function csvText(trips, sep) {
    sep = sep || ';';
    const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
    const key = t => t.date + (t.t1 || t.t0 || '');
    const rows = [['tanggal', 'kategori', 'kendaraan', 'perusahaan_bus', 'jam_bus_datang', 'jam_naik', 'jam_sampai', 'durasi_menit', 'catatan']];
    trips.slice().sort((a, b) => key(a).localeCompare(key(b))).forEach(t => {
      const d = dur(t.t1, t.t2);
      rows.push([t.date, t.cat, t.veh, t.op || '', t.t0 || '', t.t1, t.t2, d == null ? '' : d, t.note]);
    });
    return '﻿' + rows.map(r => r.map(q).join(sep)).join('\r\n');
  }

  // BBM: tiap isi {id, dt:'YYYY-MM-DDTHH:MM', f:jenis, c:biaya, p:harga/L saat itu, l:liter, km}.
  // Jarak = selisih km dari isi sebelumnya; konsumsi = jarak ÷ liter isi ini (tangki diisi penuh). Hasil: terbaru dulu.
  function fuelCalc(list) {
    const a = (list || []).slice().sort((x, y) => String(x.dt).localeCompare(String(y.dt)));
    let pv = null;
    const out = a.map(h => {
      const j = pv && h.km > pv.km ? h.km - pv.km : 0;
      pv = h;
      return Object.assign({}, h, { j, e: j && h.l ? j / h.l : 0 });
    });
    return out.reverse();
  }
  function fuelStats(rows) {
    const w = (rows || []).filter(h => h.e > 0);
    const D = w.reduce((a, h) => a + h.j, 0), L = w.reduce((a, h) => a + h.l, 0), C = w.reduce((a, h) => a + h.c, 0);
    return { kl: w.length ? D / L : null, pk: w.length ? C / D : null };
  }
  function csvFuel(list, sep) {
    sep = sep || ';';
    const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
    const dec = x => { const r = Math.round(x * 100) / 100; return sep === ';' ? String(r).replace('.', ',') : String(r); };
    const rows = [['tanggal', 'jam', 'jenis', 'harga_per_liter', 'biaya', 'liter', 'km', 'jarak_km', 'km_per_liter']];
    fuelCalc(list).reverse().forEach(h => rows.push([h.dt.slice(0, 10), h.dt.slice(11), h.f, h.p, h.c, dec(h.l), h.km, h.j || '', h.e ? dec(h.e) : '']));
    return '﻿' + rows.map(r => r.map(q).join(sep)).join('\r\n');
  }

  return { parseInvite, validUrl, validKode, csvText, dur, fuelCalc, fuelStats, csvFuel };
});
