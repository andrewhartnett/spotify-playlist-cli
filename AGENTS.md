# Spotify Playlist Creator Agent Guide

This project exposes CLI functions so Pi coding agent can call Spotify actions directly.

## Setup

1. Create `.env` in project root.
2. Add:

```env
SPOTIFY_CLIENT_ID=your_client_id
SPOTIFY_CLIENT_SECRET=your_client_secret
SPOTIFY_REFRESH_TOKEN=your_refresh_token
SPOTIFY_REDIRECT_URI=http://127.0.0.1:8888/callback
# optional: SPOTIFY_ACCESS_TOKEN=short_lived_access_token
```

## Required Spotify scopes

Grant these when generating refresh token:

- `playlist-modify-public`
- `playlist-modify-private`
- `playlist-read-private` (recommended for reading private playlists)

## Get refresh token (one-time setup)

Spotify dashboard does **not** show refresh tokens. You must generate one by running OAuth authorization flow.

1. In Spotify Developer Dashboard, add redirect URI:
   - `http://127.0.0.1:8888/callback`
2. Run:

```bash
npm run get_refresh_token
```

3. Open printed URL, approve access.
4. Script auto-saves `SPOTIFY_REFRESH_TOKEN` into `.env`.

If you do **not** want auto-save, run:

```bash
npm run get_refresh_token -- --saveEnv false
```

Optional args:

```bash
npm run get_refresh_token -- --redirectUri http://127.0.0.1:8888/callback --scopes "playlist-modify-public playlist-modify-private playlist-read-private"
```

## Fallback auth flow (paste callback URL)

If auth command fails or token not saved:

1. Run `npm run get_refresh_token`.
2. Approve in browser.
3. Copy full callback URL from browser address bar (example: `http://127.0.0.1:8888/callback?code=...&state=...`).
4. Paste full URL to Pi coding agent.
5. Agent can exchange `code` for refresh token and write `SPOTIFY_REFRESH_TOKEN` into `.env`.

Then retry your playlist command.

## Commands

### 1) Create playlist

```bash
npm run create_playlist -- --name "Roadtrip Mix" --description "Songs for driving" --public false
```

Args:
- `--name` (required)
- `--description` (optional)
- `--public` (optional, default `false`)

### 2) Show songs on playlist

```bash
npm run show_playlist_songs -- --playlistId <playlist_id> --limit 20 --offset 0
```

Args:
- `--playlistId` (required)
- `--limit` (optional, default `20`)
- `--offset` (optional, default `0`)

### 3) Add song to playlist

```bash
npm run add_song_to_playlist -- --playlistId <playlist_id> --songUri spotify:track:4uLU6hMCjMI75M1A2tKUQC --position 0
```

Args:
- `--playlistId` (required)
- `--songUri` (required)
- `--position` (optional)

### 4) Remove song from playlist

```bash
npm run remove_song_from_playlist -- --playlistId <playlist_id> --songUri spotify:track:4uLU6hMCjMI75M1A2tKUQC
```

Args:
- `--playlistId` (required)
- `--songUri` (required)
- `--snapshotId` (optional, for concurrency-safe removal)

### 5) Search songs

```bash
npm run search_songs -- --query "Daft Punk" --limit 5 --market US
```

Args:
- `--query` (required)
- `--limit` (optional, default `10`)
- `--offset` (optional, default `0`)
- `--market` (optional, e.g. `US`)

## Output

All commands print JSON to stdout. Failures return non-zero exit code and error message.

## Notes

- Uses Spotify Web API playlist item endpoints: `/playlists/{id}/items`.
- Handles `429` with retry/backoff using `Retry-After`.
- Caches refreshed access token in `.spotify-token-cache.json`.
