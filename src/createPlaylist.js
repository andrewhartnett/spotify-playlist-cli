const minimist = require('minimist');
const { spotifyRequest } = require('./lib/spotifyClient');
const { getRequiredArg, toBool } = require('./lib/args');

async function createPlaylist({ name, description = '', isPublic = false }) {
  const me = await spotifyRequest('GET', '/me');

  const payload = await spotifyRequest('POST', '/me/playlists', {
    body: {
      name,
      description,
      public: isPublic
    }
  });

  return {
    user_id: me.id,
    playlist_id: payload.id,
    playlist_name: payload.name,
    public: payload.public,
    snapshot_id: payload.snapshot_id,
    url: payload.external_urls?.spotify
  };
}

async function main() {
  try {
    const args = minimist(process.argv.slice(2));
    const name = getRequiredArg(args, 'name', 'Example: --name "Roadtrip Mix"');
    const description = args.description || '';
    const isPublic = toBool(args.public, false);

    const result = await createPlaylist({ name, description, isPublic });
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
  createPlaylist
};
