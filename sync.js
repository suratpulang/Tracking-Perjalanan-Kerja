/* Klien Google Sheets keluarga (Apps Script) dengan antrean: tulis lokal dulu, kirim saat bisa.
   GET ?kode&since -> {ok, now, rows:[[koleksi,id,json,diperbarui]]}; POST {kode, ops:[{c,id,d}]} (d:null = hapus). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Sync = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const BATCH = 150;

  function create({ url, kode, fetch: f, storage, key = 'dm' }) {
    const doFetch = f || (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null);
    const load = (k, def) => { try { const v = storage && storage.getItem(key + '-' + k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
    const save = (k, v) => { try { storage && storage.setItem(key + '-' + k, JSON.stringify(v)); } catch (e) { /* penyimpanan penuh/tidak ada: tetap jalan */ } };

    let tree = load('tree', {}), queue = load('queue', []), since = load('since', 0);
    const status = { ok: true, at: load('at', null), error: null };
    let inFlight = null, rerun = false;

    const k = (c, id) => c + '|' + id;
    function apply(c, id, d) {
      const col = tree[c] = tree[c] || {};
      if (d == null) delete col[id]; else col[id] = d;
    }
    function persist() { save('tree', tree); save('queue', queue); save('since', since); save('at', status.at); }

    async function call(opts, qs) {
      let r, txt, j;
      try { r = await doFetch(url + (qs || ''), opts); txt = await r.text(); }
      catch (e) { throw new Error('tidak terhubung ke Google Sheets'); }
      try { j = JSON.parse(txt); }
      catch (e) { throw new Error('balasan bukan data (cek deployment Apps Script)'); }
      if (!j || !j.ok) throw new Error(j && j.error === 'kode' ? 'kode tidak cocok dengan skrip Sheets' : ((j && j.error) || 'galat Sheets'));
      return j;
    }
    const fail = e => { status.ok = false; status.error = e.message; return { ok: false, error: e.message }; };
    const good = () => { status.ok = true; status.error = null; status.at = Date.now(); };

    async function pull() {
      try {
        const j = await call({}, '?kode=' + encodeURIComponent(kode) + '&since=' + Math.max(0, since - 4000));
        (j.rows || []).forEach(row => {
          const [c, id, json] = row;
          let d = null;
          if (json) { try { d = JSON.parse(json); } catch (e) { return; } }
          const qi = queue.findIndex(o => o.c === c && o.id === id);
          if (qi >= 0) {
            const q = queue[qi].d;
            // Perjalanan yang sudah selesai di perangkat lain menang atas versi lama yang belum terkirim.
            if (c === 'trips' && d && d.t2 && q && !q.t2) queue.splice(qi, 1);
            else return; // perubahan lokal lebih baru, tunggu terkirim
          }
          apply(c, id, d);
        });
        if (typeof j.now === 'number') since = j.now;
        good(); persist();
        return { ok: true };
      } catch (e) { persist(); return fail(e); }
    }

    async function sendAll() {
      while (queue.length) {
        const batch = queue.slice(0, BATCH);
        await call({ method: 'POST', body: JSON.stringify({ kode, ops: batch.map(o => ({ c: o.c, id: o.id, d: o.d })) }) });
        queue = queue.filter(o => !batch.includes(o)); // op yang diganti selama pengiriman tetap antre
        persist();
      }
    }

    function flush() {
      if (inFlight) { rerun = true; return inFlight; }
      inFlight = (async () => {
        let res;
        try {
          do { rerun = false; await sendAll(); } while (rerun && queue.length);
          good(); persist(); res = { ok: true };
        } catch (e) { res = fail(e); }
        inFlight = null;
        return res;
      })();
      return inFlight;
    }

    function put(c, id, d) {
      apply(c, id, d);
      queue = queue.filter(o => k(o.c, o.id) !== k(c, id));
      queue.push({ c, id, d: d == null ? null : d });
      persist();
      return flush();
    }

    return {
      pull, flush, put,
      list: c => Object.values(tree[c] || {}),
      pending: () => queue.length,
      queued: c => queue.filter(o => o.c === c).map(o => o.id),
      get status() { return status; },
    };
  }

  return { create };
});
