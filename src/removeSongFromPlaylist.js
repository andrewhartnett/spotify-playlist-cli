const minimist = require('minimist');
const { spotifyRequest } = require('./lib/spotifyClient');
const { getRequiredArg } = require('./lib/args');

async function removeSongFromPlaylist({ playlistId, songUri, snapshotId }) {
  const body = {
    items: [{ uri: songUri }]
  };

  if (snapshotId) {
    body.snapshot_id = snapshotId;
  }

  const payload = await spotifyRequest('DELETE', `/playlists/${playlistId}/items`, { body });

  return {
    playlist_id: playlistId,
    removed_uri: songUri,
    snapshot_id: payload.snapshot_id
  };
}

async function main() {
  try {
    const args = minimist(process.argv.slice(2));
    const playlistId = getRequiredArg(args, 'playlistId', 'Example: --playlistId 37i9dQZF...');
    const songUri = getRequiredArg(args, 'songUri', 'Example: --songUri spotify:track:4uLU6hMCjMI75M1A2tKUQC');
    const snapshotId = args.snapshotId;

    const result = await removeSongFromPlaylist({ playlistId, songUri, snapshotId });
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
  removeSongFromPlaylist
};
