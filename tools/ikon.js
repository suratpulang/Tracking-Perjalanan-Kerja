// Membuat icon-192.png dan icon-512.png (latar oranye, jalan dan penanda lokasi). Tanpa pustaka: PNG ditulis dengan zlib.
const fs = require('fs'), zlib = require('zlib'), path = require('path');
function crc(buf) { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } c = 0xffffffff; for (const b of buf) c = t[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); }
function png(N) {
  const px = (x, y) => {
    const u = x / N, v = y / N;
    let col = [245, 158, 11];
    // jalan: trapesium gelap dari bawah ke tengah
    const w = 0.08 + (v - 0.45) * 0.55;
    if (v > 0.45 && Math.abs(u - 0.5) < w) col = [26, 18, 0];
    // garis putus-putus tengah jalan
    if (v > 0.5 && Math.abs(u - 0.5) < 0.012 + (v - 0.5) * 0.02 && Math.floor(v * 14) % 2 === 0) col = [255, 241, 207];
    // penanda lokasi: lingkaran + ekor
    const dx = u - 0.5, dy = v - 0.3, r = Math.hypot(dx, dy);
    const tail = v > 0.3 && v < 0.5 && Math.abs(dx) < (0.5 - v) * 0.75;
    if (r < 0.16 || tail) col = [26, 18, 0];
    if (r < 0.065) col = [245, 158, 11];
    return col;
  };
  const raw = Buffer.alloc((N * 3 + 1) * N);
  for (let y = 0; y < N; y++) { raw[y * (N * 3 + 1)] = 0; for (let x = 0; x < N; x++) { const c = px(x + 0.5, y + 0.5); raw.set(c, y * (N * 3 + 1) + 1 + x * 3); } }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(N, 0); ih.writeUInt32BE(N, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
for (const n of [192, 512]) fs.writeFileSync(path.join(__dirname, '..', 'icon-' + n + '.png'), png(n));
console.log('ikon dibuat');
