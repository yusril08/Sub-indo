// Sub Indo Senja - subtitle Indonesia.
// One Piece: klien (Stremio/Nuvio) memakai penomoran season TVDB/Cinemeta,
// sedangkan sumber subtitle memakai nomor episode absolut (S1E<abs>).
// Tabel di bawah: episode absolut pertama tiap season TVDB.
// Sumber: pemetaan TVDB One Piece (anime-lists) + verifikasi Cinemeta
// (S14E3 = 484, S15E1 = 517, S15E20 = 536).
const OP_SEASON_START = {
  1: 1, 2: 9, 3: 31, 4: 48, 5: 61, 6: 70, 7: 92, 8: 131, 9: 144,
  10: 196, 11: 227, 12: 326, 13: 382, 14: 482, 15: 517, 16: 579,
  17: 629, 18: 747, 19: 780, 20: 878, 21: 892, 22: 1086, 23: 1156,
};

// Episode yang SRT Indonesianya di-host sendiri karena server terjemahan
// otomatis tidak punya sumbernya (404). File ada di /subs/.
const OP_LOCAL_SRT = {
  483: '/subs/op483-id.srt',
  486: '/subs/op486-id.srt',
};

// Offset timestamp per judul (ms, positif = subtitle dimundurkan).
const SUB_OFFSET_MS = {};

// Judul dengan endpoint retime khusus.
// tt0304141 Azkaban: satu-satunya subtitle Indonesia native timing-nya
// Extended Version, sedangkan clip teatrikal (2:21:42) butuh timing
// teatrikal; teks Indonesia yang sama di-retime di api/retime-azkaban.js.
const SUB_RETIME = {
  tt0304141: '/api/retime-azkaban',
};

// Film dengan kandidat subtitle Indonesia teatrikal yang dipin manual,
// karena kandidat pertama OpenSubtitles timing-nya salah versi.
// tt0417741 Half-Blood Prince: kandidat pertama PAL (drift s.d. 5m41d),
//   pin id 3609080 (1448 cue, dialog terakhir 2:23:05 = teatrikal).
// tt0926084 Deathly Hallows Part 1: kandidat pertama 16-67 dtk terlalu
//   awal, pin id 5735149 (1277 cue, dialog terakhir 2:12:01).
// tt1201607 Deathly Hallows Part 2: kandidat pertama 47-79 dtk terlalu
//   awal + cue jarang (530), pin id 6470058 (926 cue, epilog lengkap
//   s.d. 1:57:20).
const SUB_PINNED = {
  tt0417741: 'https://subs5.strem.io/en/download/subencoding-stremio-utf8/src-api/file/1952244954',
  tt0926084: 'https://subs5.strem.io/en/download/subencoding-stremio-utf8/src-api/file/1954313161',
  tt1201607: 'https://subs5.strem.io/en/download/subencoding-stremio-utf8/src-api/file/1955052395',
  tt21357150: 'https://subs5.strem.io/en/download/subencoding-stremio-utf8/src-api/file/1962825099',
};

const TRANSLATE_CFG = encodeURIComponent(
  JSON.stringify({ provider: 'Google Translate', translateto: 'Indonesian' })
);

function opAbsolute(season, episode) {
  if (!season || !episode) return null;
  // Sebagian klien mengirim nomor absolut sebagai S1E<abs>.
  if (season === 1 && episode > 8) return episode;
  const start = OP_SEASON_START[season];
  if (!start) return null;
  return start + episode - 1;
}

async function fetchJson(url) {
  const r = await fetch(url, {
    headers: { 'User-Agent': 'SubIndoSenja/1.3.1' },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const id = req.query.id || '';
  const parts = id.split(':');
  const tt = parts[0];
  let url;

  if (tt === 'tt0388629' && parts.length === 3) {
    const abs = opAbsolute(parseInt(parts[1], 10), parseInt(parts[2], 10));
    if (abs && OP_LOCAL_SRT[abs]) {
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      url = 'https://' + host + OP_LOCAL_SRT[abs];
    } else if (abs) {
      // 1) Subtitle Indonesia asli dari OpenSubtitles (mis. Bstation) bila ada.
      try {
        const data = await fetchJson(
          'https://opensubtitles-v3.strem.io/subtitles/series/' + tt + ':1:' + abs + '.json'
        );
        const ind = (data.subtitles || []).find((s) => s.lang === 'ind' && s.url);
        if (ind) url = ind.url;
      } catch (e) { /* lanjut ke terjemahan otomatis */ }
      // 2) Terjemahan otomatis geanpn; picu pembuatan bila belum ada.
      if (!url) {
        url = 'https://stremio-translate.geanpedro.com.br/subtitles/translated/' +
          tt + '/S1E' + abs + '.srt';
        fetch('https://stremio-translate.geanpedro.com.br/' + TRANSLATE_CFG +
          '/subtitles/series/' + tt + ':1:' + abs + '.json',
          { signal: AbortSignal.timeout(5000) }).catch(() => {});
      }
    }
  }

  if (!url && parts.length === 3) {
    url = 'https://stremio-translate.geanpedro.com.br/subtitles/translated/' +
      tt + '/S' + parts[1] + 'E' + parts[2] + '.srt';
    fetch('https://stremio-translate.geanpedro.com.br/' + TRANSLATE_CFG +
      '/subtitles/series/' + id + '.json',
      { signal: AbortSignal.timeout(5000) }).catch(() => {});
  } else if (!url) {
    // Film: subtitle Indonesia asli dari OpenSubtitles bila ada.
    // (Jalur terjemahan otomatis untuk film tidak pernah dipicu
    // pembuatannya, jadi file-nya bisa berisi bahasa lain.)
    // Kandidat yang dipin manual menang atas kandidat pertama.
    if (SUB_PINNED[tt]) url = SUB_PINNED[tt];
    if (!url) {
      try {
        const data = await fetchJson(
          'https://opensubtitles-v3.strem.io/subtitles/movie/' + tt + '.json'
        );
        const ind = (data.subtitles || []).find((s) => s.lang === 'ind' && s.url);
        if (ind) url = ind.url;
      } catch (e) { /* lanjut ke terjemahan otomatis */ }
    }
    if (!url) {
      url = 'https://stremio-translate.geanpedro.com.br/subtitles/translated/' +
        tt + '/movie.srt';
      fetch('https://stremio-translate.geanpedro.com.br/' + TRANSLATE_CFG +
        '/subtitles/movie/' + tt + '.json',
        { signal: AbortSignal.timeout(5000) }).catch(() => {});
    }
  }

  if (SUB_RETIME[tt] && parts.length === 1) {
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    url = 'https://' + host + SUB_RETIME[tt];
  } else if (url && SUB_OFFSET_MS[tt]) {
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    url = 'https://' + host + '/api/offset?ms=' + SUB_OFFSET_MS[tt] +
      '&src=' + encodeURIComponent(url);
  }

  res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
  res.json({ subtitles: [{ id: 'senja-id', url, lang: 'ind' }] });
};
