const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../perjalanan.js');

const URL1 = 'https://script.google.com/macros/s/AKfyc-uji_123/exec';

test('parseInvite: tautan undangan #sync=url~kode', () => {
  assert.deepEqual(P.parseInvite('#sync=' + encodeURIComponent(URL1) + '~kodeuji123456'), { url: URL1, kode: 'kodeuji123456' });
  assert.deepEqual(P.parseInvite('#sync=' + URL1 + '~kodeuji123456'), { url: URL1, kode: 'kodeuji123456' });
  assert.equal(P.parseInvite(''), null);
  assert.equal(P.parseInvite('#lain=1'), null);
  assert.equal(P.parseInvite('#sync=https://contoh.com/exec~kodeuji123456'), null);
  assert.equal(P.parseInvite('#sync=' + URL1 + '~pendek'), null);
});

test('validUrl dan validKode', () => {
  assert.equal(P.validUrl(URL1), true);
  assert.equal(P.validUrl('http://script.google.com/macros/s/x/exec'), false);
  assert.equal(P.validUrl('https://script.google.com/macros/s/x/dev'), false);
  assert.equal(P.validUrl('https://script.google.com.jahat.id/macros/s/x/exec'), false);
  assert.equal(P.validKode('abcDEF_12-34'), true);
  assert.equal(P.validKode('abc'), false);
  assert.equal(P.validKode('a'.repeat(65)), false);
  assert.equal(P.validKode('kode dengan spasi'), false);
});

test('csvText: urutan tanggal naik, BOM, pemisah, kutip', () => {
  const trips = [
    { id: 'b', cat: 'pulang', date: '2026-12-12', veh: 'mobil', op: '', t0: '', t1: '16:35', t2: '17:28', note: 'hujan "deras"' },
    { id: 'a', cat: 'berangkat', date: '2026-12-12', veh: 'bus', op: 'Jaya Utama', t0: '06:20', t1: '06:30', t2: '07:40', note: '' },
    { id: 'c', cat: 'berangkat', date: '2026-12-13', veh: 'mobil', op: '', t0: '', t1: '23:50', t2: '00:20', note: '' },
  ];
  const s = P.csvText(trips, ';');
  const lines = s.split('\r\n');
  assert.equal(s.charCodeAt(0), 0xfeff);
  assert.equal(lines[0].slice(1), '"tanggal";"kategori";"kendaraan";"perusahaan_bus";"jam_bus_datang";"jam_naik";"jam_sampai";"durasi_menit";"catatan"');
  assert.equal(lines[1], '"2026-12-12";"berangkat";"bus";"Jaya Utama";"06:20";"06:30";"07:40";"70";""');
  assert.equal(lines[2], '"2026-12-12";"pulang";"mobil";"";"";"16:35";"17:28";"53";"hujan ""deras"""');
  assert.equal(lines[3].split(';')[7], '"30"');
  assert.equal(P.csvText(trips, ',').split('\r\n')[1].split(',').length, 9);
});

test('fuelCalc: jarak dari isi sebelumnya, konsumsi km/L, terbaru dulu', () => {
  const list = [
    { id: 'b3', dt: '2026-12-12T08:05', f: 'Pertamax', c: 150000, p: 12500, l: 12, km: 44290 },
    { id: 'b1', dt: '2026-12-01T07:40', f: 'Pertalite', c: 100000, p: 10000, l: 10, km: 44000 },
    { id: 'b2', dt: '2026-12-06T17:30', f: 'Pertalite', c: 120000, p: 10000, l: 12, km: 44150 },
  ];
  const r = P.fuelCalc(list);
  assert.deepEqual(r.map(h => h.id), ['b3', 'b2', 'b1']);
  assert.equal(r[2].j, 0);
  assert.equal(r[2].e, 0);
  assert.equal(r[1].j, 150);
  assert.equal(r[1].e, 12.5);
  assert.equal(r[0].j, 140);
  assert.ok(Math.abs(r[0].e - 140 / 12) < 1e-9);
  const s = P.fuelStats(r);
  assert.ok(Math.abs(s.kl - 290 / 24) < 1e-9);
  assert.ok(Math.abs(s.pk - 270000 / 290) < 1e-9);
  assert.deepEqual(P.fuelStats([]), { kl: null, pk: null });
});

test('fuelCalc: km yang tidak naik tidak dihitung', () => {
  const r = P.fuelCalc([
    { id: 'a', dt: '2026-12-01T07:00', f: 'Pertalite', c: 100000, p: 10000, l: 10, km: 5000 },
    { id: 'b', dt: '2026-12-05T07:00', f: 'Pertalite', c: 100000, p: 10000, l: 10, km: 5000 },
  ]);
  assert.equal(r[0].j, 0);
  assert.equal(r[0].e, 0);
});

test('csvFuel: kolom, urutan naik, desimal koma bila pemisah titik koma', () => {
  const list = [
    { id: 'b2', dt: '2026-12-06T17:30', f: 'Pertalite', c: 120000, p: 10000, l: 12, km: 44150 },
    { id: 'b1', dt: '2026-12-01T07:40', f: 'Pertalite', c: 100000, p: 10000, l: 10, km: 44000 },
    { id: 'b3', dt: '2026-12-12T08:05', f: 'Pertamax', c: 150000, p: 12500, l: 12, km: 44290 },
  ];
  const lines = P.csvFuel(list, ';').split('\r\n');
  assert.equal(lines[0].slice(1), '"tanggal";"jam";"jenis";"harga_per_liter";"biaya";"liter";"km";"jarak_km";"km_per_liter"');
  assert.equal(lines[1], '"2026-12-01";"07:40";"Pertalite";"10000";"100000";"10";"44000";"";""');
  assert.equal(lines[2], '"2026-12-06";"17:30";"Pertalite";"10000";"120000";"12";"44150";"150";"12,5"');
  assert.equal(lines[3].split(';')[8], '"11,67"');
  assert.equal(P.csvFuel(list, ',').split('\r\n')[3].split(',')[8], '"11.67"');
});

test('syncKey: beda alamat/kode → beda kunci penyimpanan, sama → sama', () => {
  const a = P.syncKey(URL1, 'kodeuji123456'), b = P.syncKey(URL1, 'kodelain12345');
  assert.match(a, /^pk-[a-z0-9]+$/);
  assert.notEqual(a, b);
  assert.equal(a, P.syncKey(URL1, 'kodeuji123456'));
  assert.notEqual(a, P.syncKey(URL1.replace('uji', 'ujx'), 'kodeuji123456'));
});

test('cleanTrips: buang baris rusak, semua kolom jadi teks', () => {
  const l = P.cleanTrips([
    { id: 'a', cat: 'pulang', date: '2026-12-12', veh: 'mobil', t1: '16:00', t2: '17:00', note: 'ok', x: 1 },
    { id: 'b', date: 'bukan-tanggal' }, null, { date: '2026-12-12' }, { id: 7, date: '2026-12-12' },
  ]);
  assert.deepEqual(l.map(t => t.id), ['a']);
  assert.deepEqual(l[0], { id: 'a', cat: 'pulang', date: '2026-12-12', veh: 'mobil', op: '', t0: '', t1: '16:00', t2: '17:00', note: 'ok' });
});

test('cleanFuel: buang baris rusak, angka jadi angka', () => {
  const l = P.cleanFuel([
    { id: 'b1', dt: '2026-12-01T07:40', f: 'Pertalite', c: '100000', p: 10000, l: 10, km: '44000', x: '<b>' },
    { id: 'b2', dt: '2026-12-01', f: 'Pertalite', c: 1, p: 1, l: 1, km: 1 }, null,
    { id: 'b3', dt: '2026-12-01T07:40', f: 'Pertalite', c: 'abc', p: 1, l: 1, km: 1 },
    { id: 4, dt: '2026-12-01T07:40', f: 'x', c: 1, p: 1, l: 1, km: 1 },
  ]);
  assert.deepEqual(l, [{ id: 'b1', dt: '2026-12-01T07:40', f: 'Pertalite', c: 100000, p: 10000, l: 10, km: 44000 }]);
});
