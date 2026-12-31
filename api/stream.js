module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const id = req.query.id || '';
  const type = req.query.type || 'series';
  try {
    const r = await fetch(
      'https://nuvio-provider-three.vercel.app/stremio/providers=dutamovie,lk21/stream/' +
        type + '/' + id + '.json',
      { signal: AbortSignal.timeout(15000) }
    );
    const data = await r.json();
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    res.json(data);
  } catch (e) {
    res.json({ streams: [] });
  }
};
