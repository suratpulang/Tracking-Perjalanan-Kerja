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

  return { parseInvite, validUrl, validKode, csvText, dur };
});
