const minimist = require('minimist');
const { spotifyRequest } = require('./lib/spotifyClient');
const { getRequiredArg } = require('./lib/args');

async function searchSongs({ query, limit = 10, offset = 0, market }) {
  const payload = await spotifyRequest('GET', '/search', {
    query: {
      q: query,
      type: 'track',
      limit,
      offset,
      market
    }
  });

  const tracks = payload.tracks || {};
  const items = (tracks.items || []).map((track) => ({
    id: track.id,
    uri: track.uri,
    name: track.name,
    artists: (track.artists || []).map((a) => a.name).join(', '),
    album: track.album?.name,
    preview_url: track.preview_url,
    external_url: track.external_urls?.spotify
  }));

  return {
    query,
    total: tracks.total,
    limit: tracks.limit,
    offset: tracks.offset,
    items
  };
}

async function main() {
  try {
    const args = minimist(process.argv.slice(2));
    const query = getRequiredArg(args, 'query', 'Example: --query "Daft Punk"');
    const limit = Number.parseInt(args.limit ?? 10, 10);
    const offset = Number.parseInt(args.offset ?? 0, 10);
    const market = args.market;

    const result = await searchSongs({ query, limit, offset, market });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  searchSongs
};
