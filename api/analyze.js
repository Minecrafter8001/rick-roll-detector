/**
 * POST /api/analyze
 *
 * Body: {
 *   hashes:      string[]   – dHash binary strings (64 chars each) for sampled frames
 *   urlSource:   string?    – original video URL (used for signature matching)
 *   metadata: {
 *     duration:     number  – video duration in seconds
 *     frameCount:   number  – number of frames sampled
 *     sampleInterval: number
 *   }
 * }
 *
 * Response: {
 *   isRickRoll:     boolean
 *   confidence:     number   – 0.0 – 1.0
 *   explanation:    string
 *   framesAnalyzed: number
 *   matchRatio:     number   – fraction of frames matching reference
 *   urlMatch:       boolean  – whether the URL signature matched
 * }
 */

const { REFERENCE_HASHES, RICK_ROLL_URL_SIGNATURES } = require('./reference-hashes');

const HASH_MATCH_THRESHOLD = 12;      // Hamming distance ≤ 12 out of 64 is considered a match
const RICK_ROLL_CONFIDENCE_THRESHOLD = 0.3; // Minimum confidence to classify as Rick Roll

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

/** Compute the Hamming distance between two equal-length binary strings. */
function hammingDistance(a, b) {
  let dist = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) dist++;
  }
  return dist;
}

/**
 * Compare an array of frame hashes against the reference dataset.
 * Returns matchRatio (0–1) and avgMinDistance.
 */
function compareHashes(frameHashes) {
  if (!frameHashes || frameHashes.length === 0) {
    return { matchRatio: 0, avgMinDistance: 64 };
  }

  let matches = 0;
  let totalMinDistance = 0;

  for (const frameHash of frameHashes) {
    if (typeof frameHash !== 'string' || frameHash.length !== 64) continue;

    let minDist = 64;
    for (const ref of REFERENCE_HASHES) {
      const dist = hammingDistance(frameHash, ref.hash);
      if (dist < minDist) minDist = dist;
    }
    if (minDist <= HASH_MATCH_THRESHOLD) matches++;
    totalMinDistance += minDist;
  }

  return {
    matchRatio: matches / frameHashes.length,
    avgMinDistance: totalMinDistance / frameHashes.length,
  };
}

/**
 * Check the URL against known Rick Roll signatures.
 * Returns a confidence boost (0 = no match, 1 = certain match).
 */
function checkUrlSignature(url) {
  if (!url || typeof url !== 'string') return 0;
  const lower = url.toLowerCase();
  for (const sig of RICK_ROLL_URL_SIGNATURES) {
    if (lower.includes(sig.toLowerCase())) return 1;
  }
  return 0;
}

/** Build a human-readable explanation from detection signals. */
function buildExplanation(confidence, urlMatch, matchRatio, framesAnalyzed) {
  if (urlMatch) {
    return (
      'The video URL contains a known Rick Roll signature (e.g. the official YouTube ' +
      'video ID dQw4w9WgXcQ). This is almost certainly Rick Astley\'s ' +
      '"Never Gonna Give You Up."'
    );
  }
  if (confidence >= 0.8) {
    return (
      `High-confidence match. ${Math.round(matchRatio * 100)}% of the ${framesAnalyzed} ` +
      'sampled frames share strong visual similarity with the reference dataset for ' +
      '"Never Gonna Give You Up."'
    );
  }
  if (confidence >= 0.5) {
    return (
      `Moderate match detected. ${Math.round(matchRatio * 100)}% of ${framesAnalyzed} ` +
      'frames show visual patterns consistent with the Rick Roll music video, but ' +
      'confidence is not conclusive.'
    );
  }
  if (confidence >= 0.2) {
    return (
      `Weak match. Only ${Math.round(matchRatio * 100)}% of ${framesAnalyzed} sampled ` +
      'frames resemble reference material. The video is unlikely to be ' +
      '"Never Gonna Give You Up."'
    );
  }
  return (
    `No significant match found across ${framesAnalyzed} sampled frame(s). ` +
    'This video does not appear to be Rick Astley\'s "Never Gonna Give You Up."'
  );
}

module.exports = (req, res) => {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  const { hashes, urlSource, metadata } = req.body || {};

  if (!Array.isArray(hashes)) {
    return res.status(400).json({ error: 'Request body must include a "hashes" array.' });
  }

  // Allow empty hashes array only when a URL is provided (URL signature is sufficient signal)
  if (hashes.length === 0 && !urlSource) {
    return res.status(400).json({ error: 'No frames were extracted from the video.' });
  }

  // ── Detection signals ─────────────────────────────────────────────────────
  const urlConfidence = checkUrlSignature(urlSource);
  const { matchRatio, avgMinDistance } = compareHashes(hashes);

  // Weight URL match heavily; fall back to hash similarity
  let confidence;
  let urlMatch = false;

  if (urlConfidence === 1) {
    confidence = 0.97;
    urlMatch = true;
  } else {
    if (hashes.length === 0) {
      return res.status(400).json({ error: 'No frames were extracted from the video.' });
    }
    // Scale match ratio to confidence; very low avg distance boosts score
    const distanceBonus = Math.max(0, (32 - avgMinDistance) / 32) * 0.15;
    confidence = Math.min(matchRatio * 1.4 + distanceBonus, 1.0);
  }

  const roundedConfidence = Math.round(confidence * 100) / 100;
  const isRickRoll = roundedConfidence >= RICK_ROLL_CONFIDENCE_THRESHOLD;

  return res.status(200).json({
    isRickRoll,
    confidence: roundedConfidence,
    explanation: buildExplanation(roundedConfidence, urlMatch, matchRatio, hashes.length),
    framesAnalyzed: hashes.length,
    matchRatio: Math.round(matchRatio * 100) / 100,
    urlMatch,
  });
};
