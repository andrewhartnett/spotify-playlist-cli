const minimist = require('minimist');
const { spotifyRequest } = require('./lib/spotifyClient');
const { getRequiredArg } = require('./lib/args');

async function addSongToPlaylist({ playlistId, songUri, position }) {
  const body = {
    uris: [songUri]
  };

  if (position !== undefined && position !== null) {
    body.position = position;
  }

  const payload = await spotifyRequest('POST', `/playlists/${playlistId}/items`, { body });

  return {
    playlist_id: playlistId,
    added_uri: songUri,
    snapshot_id: payload.snapshot_id
  };
}

async function main() {
  try {
    const args = minimist(process.argv.slice(2));
    const playlistId = getRequiredArg(args, 'playlistId', 'Example: --playlistId 37i9dQZF...');
    const songUri = getRequiredArg(args, 'songUri', 'Example: --songUri spotify:track:4uLU6hMCjMI75M1A2tKUQC');
    const position = args.position !== undefined ? Number.parseInt(args.position, 10) : undefined;

    const result = await addSongToPlaylist({ playlistId, songUri, position });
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
  addSongToPlaylist
};
