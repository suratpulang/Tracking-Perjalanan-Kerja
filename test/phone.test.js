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
