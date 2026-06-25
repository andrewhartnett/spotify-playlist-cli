const minimist = require('minimist');
const { spotifyRequest } = require('./lib/spotifyClient');
const { getRequiredArg } = require('./lib/args');

async function showPlaylistSongs({ playlistId, limit = 20, offset = 0 }) {
  const payload = await spotifyRequest('GET', `/playlists/${playlistId}/items`, {
    query: {
      limit,
      offset
    }
  });

  const items = (payload.items || []).map((item, index) => {
    const track = item.track || item.item || {};
    const artists = (track.artists || []).map((a) => a.name).join(', ');
    return {
      index: offset + index,
      item_type: item.track ? 'track' : item.type || 'unknown',
      id: track.id,
      uri: track.uri,
      name: track.name,
      artists
    };
  });

  return {
    playlist_id: playlistId,
    total: payload.total,
    limit: payload.limit,
    offset: payload.offset,
    items
  };
}

async function main() {
  try {
    const args = minimist(process.argv.slice(2));
    const playlistId = getRequiredArg(args, 'playlistId', 'Example: --playlistId 37i9dQZF...');
    const limit = Number.parseInt(args.limit ?? 20, 10);
    const offset = Number.parseInt(args.offset ?? 0, 10);

    const result = await showPlaylistSongs({ playlistId, limit, offset });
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
  showPlaylistSongs
};
