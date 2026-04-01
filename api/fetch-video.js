/**
 * GET /api/fetch-video?url=<encoded-url>
 *
 * Validates a remote video URL and checks for Rick Roll signatures in the URL itself.
 * Fetches only the response headers (HEAD request) to verify content-type and
 * accessibility without downloading the full video.
 *
 * Response: {
 *   ok:          boolean  – URL is reachable and appears to be a video
 *   contentType: string   – content-type header reported by the server
 *   contentLength: number – file size in bytes (-1 if unknown)
 *   urlMatch:    boolean  – URL contains a known Rick Roll signature
 *   error:       string?  – present only on failure
 * }
 */

const { RICK_ROLL_URL_SIGNATURES } = require('./reference-hashes');

const ALLOWED_CONTENT_TYPE_PREFIXES = ['video/', 'application/octet-stream'];
const FETCH_TIMEOUT_MS = 8000;

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function checkUrlSignature(url) {
  const lower = url.toLowerCase();
  for (const sig of RICK_ROLL_URL_SIGNATURES) {
    if (lower.includes(sig.toLowerCase())) return true;
  }
  return false;
}

function isValidHttpsUrl(str) {
  try {
    const u = new URL(str);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

module.exports = async (req, res) => {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed. Use GET.' });
  }

  const rawUrl = req.query && req.query.url;
  if (!rawUrl) {
    return res.status(400).json({ error: 'Missing "url" query parameter.' });
  }

  let targetUrl;
  try {
    targetUrl = decodeURIComponent(rawUrl);
  } catch {
    return res.status(400).json({ error: 'Invalid URL encoding.' });
  }

  if (!isValidHttpsUrl(targetUrl)) {
    return res.status(400).json({ error: 'URL must start with http:// or https://.' });
  }

  const urlMatch = checkUrlSignature(targetUrl);

  // Perform a HEAD request to validate the URL without downloading content
  let contentType = '';
  let contentLength = -1;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    const headRes = await fetch(targetUrl, {
      method: 'HEAD',
      signal: controller.signal,
      headers: { 'User-Agent': 'RickRollDetector/1.0' },
    });
    clearTimeout(timer);

    contentType = headRes.headers.get('content-type') || '';
    const cl = headRes.headers.get('content-length');
    contentLength = cl ? parseInt(cl, 10) : -1;

    if (!headRes.ok) {
      return res.status(200).json({
        ok: false,
        contentType,
        contentLength,
        urlMatch,
        error: `Server returned HTTP ${headRes.status} ${headRes.statusText}`,
      });
    }

    const isVideo = ALLOWED_CONTENT_TYPE_PREFIXES.some((prefix) =>
      contentType.startsWith(prefix)
    );

    if (!isVideo) {
      return res.status(200).json({
        ok: false,
        contentType,
        contentLength,
        urlMatch,
        error: `URL does not appear to be a video file (content-type: ${contentType || 'unknown'}).`,
      });
    }

    return res.status(200).json({ ok: true, contentType, contentLength, urlMatch });
  } catch (err) {
    if (err.name === 'AbortError') {
      return res.status(200).json({
        ok: false,
        contentType: '',
        contentLength: -1,
        urlMatch,
        error: 'Request timed out. The URL may be inaccessible or too slow.',
      });
    }
    return res.status(200).json({
      ok: false,
      contentType: '',
      contentLength: -1,
      urlMatch,
      error: `Could not reach the URL: ${err.message}`,
    });
  }
};
