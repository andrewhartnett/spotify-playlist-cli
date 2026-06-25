# spotify-playlist-creator

Small Node CLI toolkit for Spotify playlist operations.

## Install

```bash
npm install
```

## Env

Create `.env`:

```env
SPOTIFY_CLIENT_ID=...
SPOTIFY_CLIENT_SECRET=...
SPOTIFY_REFRESH_TOKEN=...
SPOTIFY_REDIRECT_URI=http://127.0.0.1:8888/callback
```

## Get refresh token (required once)

Spotify dashboard does not provide a refresh token. Generate it:

1. Add redirect URI in Spotify app settings: `http://127.0.0.1:8888/callback`
2. Run:

```bash
npm run get_refresh_token
```

3. Open URL from terminal, approve.
4. Script auto-saves `SPOTIFY_REFRESH_TOKEN` into `.env`.

If token save fails, run fallback:
- Copy full callback URL from browser (`http://127.0.0.1:8888/callback?code=...&state=...`)
- Paste URL to Pi coding agent
- Agent can exchange code and write `SPOTIFY_REFRESH_TOKEN` to `.env`

## Available commands

- `npm run get_refresh_token`
- `npm run create_playlist -- --name "My Playlist" --public false`
- `npm run show_playlist_songs -- --playlistId <id>`
- `npm run add_song_to_playlist -- --playlistId <id> --songUri spotify:track:<id>`
- `npm run remove_song_from_playlist -- --playlistId <id> --songUri spotify:track:<id>`
- `npm run search_songs -- --query "artist or song"`

See `AGENTS.md` for full usage and arguments.
