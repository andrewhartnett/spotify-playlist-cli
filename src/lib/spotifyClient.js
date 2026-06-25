const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const TOKEN_CACHE_PATH = path.resolve(process.cwd(), '.spotify-token-cache.json');

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

function parseIntSafe(value, fallback) {
  const n = Number.parseInt(value, 10);
  return Number.isNaN(n) ? fallback : n;
}

function readTokenCache() {
  try {
    if (!fs.existsSync(TOKEN_CACHE_PATH)) return null;
    return JSON.parse(fs.readFileSync(TOKEN_CACHE_PATH, 'utf8'));
  } catch {
    return null;
  }
}

function writeTokenCache(cache) {
  fs.writeFileSync(TOKEN_CACHE_PATH, JSON.stringify(cache, null, 2));
}

function nowEpochSec() {
  return Math.floor(Date.now() / 1000);
}

async function refreshAccessToken() {
  const clientId = requireEnv('SPOTIFY_CLIENT_ID');
  const clientSecret = requireEnv('SPOTIFY_CLIENT_SECRET');
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN;

  if (!refreshToken) {
    throw new Error(
      'Missing SPOTIFY_REFRESH_TOKEN. Playlist operations require user token. Put refresh token in .env.'
    );
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken
  });

  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(`Token refresh failed (${response.status}): ${JSON.stringify(payload)}`);
  }

  const accessToken = payload.access_token;
  const expiresIn = parseIntSafe(payload.expires_in, 3600);

  writeTokenCache({
    access_token: accessToken,
    expires_at: nowEpochSec() + Math.max(60, expiresIn - 30)
  });

  return accessToken;
}

async function getAccessToken() {
  if (process.env.SPOTIFY_ACCESS_TOKEN) return process.env.SPOTIFY_ACCESS_TOKEN;

  const cache = readTokenCache();
  if (cache && cache.access_token && cache.expires_at > nowEpochSec()) {
    return cache.access_token;
  }

  return refreshAccessToken();
}

async function spotifyRequest(method, endpoint, { query, body } = {}, retry = 0) {
  const accessToken = await getAccessToken();
  const url = new URL(`https://api.spotify.com/v1${endpoint}`);

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value));
      }
    });
  }

  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined
  });

  if (response.status === 429 && retry < 3) {
    const retryAfter = parseIntSafe(response.headers.get('retry-after'), 2);
    await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000));
    return spotifyRequest(method, endpoint, { query, body }, retry + 1);
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(`Spotify API error ${response.status}: ${JSON.stringify(data)}`);
  }

  return data;
}

module.exports = {
  spotifyRequest,
  getAccessToken
};
