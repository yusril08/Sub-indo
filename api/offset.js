// Proxy subtitle dengan geser timestamp.
// Dipakai untuk judul yang subtitle Indonesianya maju/mundur tetap
// terhadap versi film yang diputar (mis. Azkaban maju ~1 detik).
// File sumber tidak disalin ke repo; digeser saat disajikan.
function shiftSrt(text, offsetMs) {
  return text.replace(
    /(\d{2}):(\d{2}):(\d{2}),(\d{3})(\s*-->\s*)(\d{2}):(\d{2}):(\d{2}),(\d{3})/g,
    (m, h1, m1, s1, ms1, arrow, h2, m2, s2, ms2) => {
      const fmt = (h, mi, s, ms) => {
        let t = ((+h * 60 + +mi) * 60 + +s) * 1000 + +ms + offsetMs;
        if (t < 0) t = 0;
        const pad = (n, w) => String(n).padStart(w, '0');
        return pad(Math.floor(t / 3600000), 2) + ':' +
          pad(Math.floor(t / 60000) % 60, 2) + ':' +
          pad(Math.floor(t / 1000) % 60, 2) + ',' +
          pad(t % 1000, 3);
      };
      return fmt(h1, m1, s1, ms1) + arrow + fmt(h2, m2, s2, ms2);
    }
  );
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const src = req.query.src || '';
  const offsetMs = parseInt(req.query.ms, 10) || 0;
  if (!/^https:\/\//.test(src)) {
    res.status(400).send('src harus URL https');
    return;
  }
  try {
    const r = await fetch(src, {
      headers: { 'User-Agent': 'SubIndoSenja/1.3.2' },
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const text = await r.text();
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800');
    res.send(shiftSrt(text, offsetMs));
  } catch (e) {
    res.status(502).send('gagal mengambil subtitle sumber');
  }
};
