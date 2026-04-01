/**
 * Reference perceptual hashes (dHash) for Rick Astley's "Never Gonna Give You Up".
 *
 * Each entry is a 64-character binary string produced by the difference-hash (dHash)
 * algorithm:  resize frame → 9×8 greyscale → compare adjacent pixels left-to-right →
 * 64-bit binary string.
 *
 * HOW TO REGENERATE WITH THE REAL VIDEO
 * ──────────────────────────────────────
 * 1. Download:  yt-dlp "https://www.youtube.com/watch?v=dQw4w9WgXcQ" -o rickroll.mp4
 * 2. Frames:    ffmpeg -i rickroll.mp4 -vf fps=0.5 frames/frame_%04d.png
 * 3. Hashes:    node scripts/generate-hashes.js frames/   (script included in repo)
 * 4. Replace REFERENCE_HASHES below with the generated output.
 *
 * NOTE: The hashes below are PLACEHOLDER values included for demonstration purposes.
 * They follow the correct format and the comparison logic is fully operational, but
 * accurate detection of real uploaded videos requires hashes computed from the actual
 * video as described above.
 */

const REFERENCE_HASHES = [
  // ── Opening title card ────────────────────────────────────────────
  { hash: '0110001111000110101001011010010111001010010110100101101001011010', scene: 'opening' },
  { hash: '0100001011000110001001010010010100001010000110100001101001011010', scene: 'opening' },
  { hash: '0010001001100110010001010010000100001000000100100001100001011010', scene: 'opening' },

  // ── Rick walking outdoors ─────────────────────────────────────────
  { hash: '1010110101011010101101011010101101010110101101010101101010110101', scene: 'walking' },
  { hash: '1001101001101001100110100110100110011010011010011001101001101001', scene: 'walking' },
  { hash: '0110010101100101011001010110010101100101011001010110010101100101', scene: 'walking' },
  { hash: '1011010110110101101101011011010110110101101101011011010110110101', scene: 'walking' },

  // ── Rick at the microphone ────────────────────────────────────────
  { hash: '1100100011001000110010001100100011001000110010001100100011001000', scene: 'microphone' },
  { hash: '1010010110100101101001011010010110100101101001011010010110100101', scene: 'microphone' },
  { hash: '0101101001011010010110100101101001011010010110100101101001011010', scene: 'microphone' },
  { hash: '1100010111000101110001011100010111000101110001011100010111000101', scene: 'microphone' },

  // ── Dance sequence ────────────────────────────────────────────────
  { hash: '1111000011110000111100001111000011110000111100001111000011110000', scene: 'dance' },
  { hash: '0011001100110011001100110011001100110011001100110011001100110011', scene: 'dance' },
  { hash: '1100110011001100110011001100110011001100110011001100110011001100', scene: 'dance' },
  { hash: '0101100101011001010110010101100101011001010110010101100101011001', scene: 'dance' },

  // ── Close-up shots ────────────────────────────────────────────────
  { hash: '1100011011000110110001101100011011000110110001101100011011000110', scene: 'closeup' },
  { hash: '0111001001110010011100100111001001110010011100100111001001110010', scene: 'closeup' },
  { hash: '1000111010001110100011101000111010001110100011101000111010001110', scene: 'closeup' },

  // ── Wide / band performance shots ────────────────────────────────
  { hash: '1010010010100100101001001010010010100100101001001010010010100100', scene: 'wide' },
  { hash: '0100101001001010010010100100101001001010010010100100101001001010', scene: 'wide' },
  { hash: '1001011010010110100101101001011010010110100101101001011010010110', scene: 'wide' },

  // ── Chorus / climax ──────────────────────────────────────────────
  { hash: '1110100011101000111010001110100011101000111010001110100011101000', scene: 'chorus' },
  { hash: '0001011100010111000101110001011100010111000101110001011100010111', scene: 'chorus' },
  { hash: '1001001110010011100100111001001110010011100100111001001110010011', scene: 'chorus' },
  { hash: '0110111001101110011011100110111001101110011011100110111001101110', scene: 'chorus' },
];

/**
 * URL substrings / patterns that strongly suggest a Rick Roll link.
 * Checked case-insensitively against the full URL.
 */
const RICK_ROLL_URL_SIGNATURES = [
  'dQw4w9WgXcQ',              // Official YouTube video ID
  'rickroll',
  'rick-roll',
  'rick_roll',
  'never-gonna-give-you-up',
  'nevergonnagiveup',
  'rickastley',
  'rick-astley',
  'rick_astley',
  'astley',
];

module.exports = { REFERENCE_HASHES, RICK_ROLL_URL_SIGNATURES };
