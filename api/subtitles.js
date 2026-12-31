module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const id = req.query.id || '';
  const parts = id.split(':');
  const tt = parts[0];
  let url;
  if (tt === 'tt0388629' && parts.length === 3) {
    const abs = 481 + parseInt(parts[2], 10);
    url = 'https://stremio-translate.geanpedro.com.br/subtitles/translated/' + tt + '/S1E' + abs + '.srt';
    fetch('https://stremio-translate.geanpedro.com.br/%7B%22provider%22%3A%22Google%20Translate%22%2C%22translateto%22%3A%22Indonesian%22%7D/subtitles/series/' + tt + ':1:' + abs + '.json').catch(() => {});
  } else if (parts.length === 3) {
    url = 'https://stremio-translate.geanpedro.com.br/subtitles/translated/' + tt + '/S' + parts[1] + 'E' + parts[2] + '.srt';
  } else {
    url = 'https://stremio-translate.geanpedro.com.br/subtitles/translated/' + tt + '/movie.srt';
  }
  res.json({ subtitles: [{ id: 'senja-id', url, lang: 'ind' }] });
};
