const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const minimist = require('minimist');
const dotenv = require('dotenv');

dotenv.config();

function requireEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

function parseRedirectUri(redirectUri) {
  const u = new URL(redirectUri);
  return {
    hostname: u.hostname,
    port: Number(u.port || (u.protocol === 'https:' ? 443 : 80)),
    path: u.pathname
  };
}

async function exchangeCodeForToken({ code, redirectUri }) {
  const clientId = requireEnv('SPOTIFY_CLIENT_ID');
  const clientSecret = requireEnv('SPOTIFY_CLIENT_SECRET');

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri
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
    throw new Error(`Token exchange failed (${response.status}): ${JSON.stringify(payload)}`);
  }

  return payload;
}

async function getRefreshToken({ redirectUri, scopes }) {
  const clientId = requireEnv('SPOTIFY_CLIENT_ID');
  const state = crypto.randomBytes(16).toString('hex');

  const authorizeUrl = new URL('https://accounts.spotify.com/authorize');
  authorizeUrl.searchParams.set('response_type', 'code');
  authorizeUrl.searchParams.set('client_id', clientId);
  authorizeUrl.searchParams.set('scope', scopes.join(' '));
  authorizeUrl.searchParams.set('redirect_uri', redirectUri);
  authorizeUrl.searchParams.set('state', state);

  const { hostname, port, path } = parseRedirectUri(redirectUri);

  const code = await new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url, `http://${req.headers.host}`);

      if (reqUrl.pathname !== path) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }

      const returnedState = reqUrl.searchParams.get('state');
      const err = reqUrl.searchParams.get('error');
      const authCode = reqUrl.searchParams.get('code');

      if (err) {
        res.statusCode = 400;
        res.end(`Authorization failed: ${err}`);
        server.close(() => reject(new Error(`Authorization failed: ${err}`)));
        return;
      }

      if (returnedState !== state) {
        res.statusCode = 400;
        res.end('State mismatch');
        server.close(() => reject(new Error('State mismatch')));
        return;
      }

      if (!authCode) {
        res.statusCode = 400;
        res.end('No code returned');
        server.close(() => reject(new Error('No code returned')));
        return;
      }

      res.statusCode = 200;
      res.end('Authorization complete. Return to terminal.');
      server.close(() => resolve(authCode));
    });

    server.listen(port, hostname, () => {
      console.log('\nOpen this URL in browser and approve access:\n');
      console.log(authorizeUrl.toString());
      console.log(`\nWaiting for callback on ${redirectUri} ...`);
    });

    server.on('error', (error) => reject(error));
  });

  const tokenPayload = await exchangeCodeForToken({ code, redirectUri });

  return {
    access_token: tokenPayload.access_token,
    refresh_token: tokenPayload.refresh_token,
    expires_in: tokenPayload.expires_in,
    scope: tokenPayload.scope,
    token_type: tokenPayload.token_type
  };
}

function upsertEnvValue(envPath, key, value) {
  const line = `${key}=${value}`;
  if (!fs.existsSync(envPath)) {
    fs.writeFileSync(envPath, `${line}\n`);
    return;
  }

  const raw = fs.readFileSync(envPath, 'utf8');
  if (new RegExp(`^${key}=`, 'm').test(raw)) {
    const next = raw.replace(new RegExp(`^${key}=.*$`, 'm'), line);
    fs.writeFileSync(envPath, next.endsWith('\n') ? next : `${next}\n`);
    return;
  }

  const sep = raw.endsWith('\n') ? '' : '\n';
  fs.writeFileSync(envPath, `${raw}${sep}${line}\n`);
}

async function main() {
  try {
    const args = minimist(process.argv.slice(2));
    const redirectUri = args.redirectUri || process.env.SPOTIFY_REDIRECT_URI || 'http://127.0.0.1:8888/callback';
    const scopes = (args.scopes || 'playlist-modify-public playlist-modify-private playlist-read-private')
      .split(/[\s,]+/)
      .filter(Boolean);
    const saveEnv = String(args.saveEnv ?? 'true').toLowerCase() !== 'false';

    const result = await getRefreshToken({ redirectUri, scopes });

    if (saveEnv) {
      const envPath = path.resolve(process.cwd(), '.env');
      upsertEnvValue(envPath, 'SPOTIFY_REFRESH_TOKEN', result.refresh_token);
      console.log(`\nSaved SPOTIFY_REFRESH_TOKEN to ${envPath}`);
    }

    console.log('\nSuccess. Refresh token:\n');
    console.log(`SPOTIFY_REFRESH_TOKEN=${result.refresh_token}`);
    console.log('\nToken response:\n');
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
  getRefreshToken
};
