/**
 * Classical Hindustani Taal & Raag definitions for Lehra Studio.
 * Each Taal includes vibhag divisions, tali/khali markers, theka bols,
 * default BPM, and authentic rhythmic accent profiles.
 */

export const SCALES = [
  { id: 'C3',  label: 'C (Safed 1)',   short: 'C',  freq: 130.81 },
  { id: 'C#3', label: 'C♯ (Kali 1)',   short: 'C♯', freq: 138.59 },
  { id: 'D3',  label: 'D (Safed 2)',   short: 'D',  freq: 146.83 },
  { id: 'D#3', label: 'D♯ (Kali 2)',   short: 'D♯', freq: 155.56 },
  { id: 'E3',  label: 'E (Safed 3)',   short: 'E',  freq: 164.81 },
  { id: 'F3',  label: 'F (Safed 4)',   short: 'F',  freq: 174.61 },
  { id: 'F#3', label: 'F♯ (Kali 3)',   short: 'F♯', freq: 185.00 },
  { id: 'G3',  label: 'G (Safed 5)',   short: 'G',  freq: 196.00 },
  { id: 'G#3', label: 'G♯ (Kali 4)',   short: 'G♯', freq: 207.65 },
  { id: 'A3',  label: 'A (Safed 6)',   short: 'A',  freq: 220.00 },
  { id: 'A#3', label: 'A♯ (Kali 5)',   short: 'A♯', freq: 233.08 },
  { id: 'B3',  label: 'B (Safed 7)',   short: 'B',  freq: 246.94 },
  { id: 'C4',  label: 'C4 (High Safed 1)', short: 'C4', freq: 261.63 },
  { id: 'C#4', label: 'C♯4 (High Kali 1)', short: 'C♯4', freq: 277.18 },
  { id: 'D4',  label: 'D4 (High Safed 2)', short: 'D4', freq: 293.66 },
];

/**
 * Swara to semitone offsets relative to middle Sa (0).
 * Lower octave: suffix '_' (e.g., 'N_' = -1, 'd_' = -4)
 * Middle octave: plain ('S', 'r', 'R', 'g', 'G', 'm', 'M', 'P', 'd', 'D', 'n', 'N')
 * Upper octave: suffix "'" (e.g., "S'" = 12, "R'" = 14)
 * Rest / hold: '-'
 */
export const SWARA_SEMITONES = {
  'S_': -12, 'r_': -11, 'R_': -10, 'g_': -9, 'G_': -8, 'm_': -7, 'M_': -6,
  'P_': -5,  'd_': -4,  'D_': -3,  'n_': -2, 'N_': -1,
  'S': 0,    'r': 1,    'R': 2,    'g': 3,   'G': 4,   'm': 5,   'M': 6,
  'P': 7,    'd': 8,    'D': 9,    'n': 10,  'N': 11,
  "S'": 12,  "r'": 13,  "R'": 14,  "g'": 15, "G'": 16, "m'": 17, "M'": 18,
  "P'": 19,
};

export const SWARA_DISPLAY = {
  'S_': 'Ṣ', 'r_': 'ṛ', 'R_': 'Ṛ', 'g_': 'g̣', 'G_': 'G̣', 'm_': 'ṃ', 'M_': 'Ṃ',
  'P_': 'P̣', 'd_': 'ḍ', 'D_': 'Ḍ', 'n_': 'ṇ', 'N_': 'Ṇ',
  'S': 'Sa', 'r': 're', 'R': 'Re', 'g': 'ga', 'G': 'Ga', 'm': 'ma', 'M': 'Ma',
  'P': 'Pa', 'd': 'dha','D': 'Dha','n': 'ni', 'N': 'Ni',
  "S'": 'Ṡa', "r'": 'ṙe', "R'": 'Ṙe', "g'": 'ġa', "G'": 'Ġa', "m'": 'ṁa', "M'": 'Ṁa',
  "P'": 'Ṗa',
  '-': '—',
};

export const RAAGS = [
  {
    id: 'yaman',
    name: 'Yaman',
    thaat: 'Kalyan',
    mood: 'Serene & bright (evening)',
    droneNote: 7, // Pa
    // Canonical ascending/descending palette for melodic fallback
    scale: ['N_', 'R', 'G', 'M', 'D', 'N', "S'", 'P', 'S'],
    // Hand-crafted authentic lehra phrases per beat count (1-indexed matras)
    // Each entry can be a single swara string or an array of subdivisions within that matra
    phrases: {
      16: ['S', 'G', 'M', 'P', 'D', 'N', "S'", 'N', 'D', 'P', 'M', 'G', 'R', 'G', 'R', 'N_'],
      12: ['S', 'G', 'M', 'P', 'D', 'N', "S'", 'N', 'D', 'P', 'M', 'R'],
      10: ['N_', 'R', 'G', 'M', 'P', 'D', 'P', 'M', 'G', 'R'],
      7:  ['N_', 'R', 'G', 'M', 'P', 'G', 'R'],
      8:  ['S', 'G', 'M', 'P', 'D', 'P', 'G', 'R'],
      6:  ['S', 'G', 'M', 'P', 'G', 'R'],
      14: ['N_', 'R', 'G', 'M', 'P', 'D', 'N', "S'", 'N', 'D', 'P', 'M', 'G', 'R'],
      9:  ['N_', 'R', 'G', 'M', 'P', 'M', 'G', 'R', 'S'],
    },
  },
  {
    id: 'bhairavi',
    name: 'Bhairavi',
    thaat: 'Bhairavi',
    mood: 'Classic tabla-solo soul',
    droneNote: 7, // Pa
    scale: ['S', 'r', 'g', 'm', 'P', 'd', 'n', "S'"],
    phrases: {
      16: ['S', 'g', 'm', 'd', 'P', 'm', 'g', 'r', 'S', 'r', 'g', 'm', 'P', 'm', 'g', 'r'],
      12: ['S', 'g', 'm', 'P', 'd', 'P', 'm', 'g', 'r', 'g', 'r', 'S'],
      10: ['S', 'r', 'g', 'm', 'P', 'm', 'g', 'r', 'g', 'r'],
      7:  ['S', 'g', 'm', 'P', 'm', 'g', 'r'],
      8:  ['S', 'g', 'm', 'P', 'd', 'P', 'g', 'r'],
      6:  ['S', 'g', 'm', 'P', 'g', 'r'],
      14: ['S', 'r', 'g', 'm', 'P', 'd', 'n', "S'", 'n', 'd', 'P', 'm', 'g', 'r'],
      9:  ['S', 'g', 'm', 'P', 'd', 'P', 'm', 'g', 'r'],
    },
  },
  {
    id: 'bhairav',
    name: 'Bhairav',
    thaat: 'Bhairav',
    mood: 'Stately & devotional (dawn)',
    droneNote: 7, // Pa
    scale: ['S', 'r', 'G', 'm', 'P', 'd', 'N', "S'"],
    phrases: {
      16: ['S', 'G', 'm', 'P', 'd', 'P', 'm', 'G', 'm', 'r', 'S', 'r', 'G', 'm', 'G', 'r'],
      12: ['S', 'G', 'm', 'P', 'd', 'P', 'm', 'G', 'm', 'r', 'G', 'r'],
      10: ['S', 'G', 'm', 'P', 'd', 'P', 'm', 'G', 'm', 'r'],
      7:  ['S', 'G', 'm', 'P', 'm', 'G', 'r'],
      8:  ['S', 'G', 'm', 'P', 'd', 'P', 'G', 'r'],
      6:  ['S', 'G', 'm', 'P', 'G', 'r'],
      14: ['S', 'r', 'G', 'm', 'P', 'd', 'N', 'd', 'P', 'm', 'G', 'm', 'G', 'r'],
      9:  ['S', 'G', 'm', 'P', 'd', 'P', 'm', 'G', 'r'],
    },
  },
  {
    id: 'malkauns',
    name: 'Malkauns',
    thaat: 'Bhairavi',
    mood: 'Deep & meditative (midnight)',
    droneNote: 5, // Ma
    scale: ['S', 'g', 'm', 'd', 'n', "S'"],
    phrases: {
      16: ['S', 'g', 'm', 'd', 'n', "S'", 'n', 'd', 'm', 'g', 'm', 'g', 'S', 'n_', 'S', 'g'],
      12: ['S', 'g', 'm', 'd', 'n', "S'", 'n', 'd', 'm', 'g', 'm', 'n_'],
      10: ['S', 'g', 'm', 'd', 'n', 'd', 'm', 'g', 'm', 'n_'],
      7:  ['S', 'g', 'm', 'd', 'm', 'g', 'n_'],
      8:  ['S', 'g', 'm', 'd', 'n', 'd', 'g', 'n_'],
      6:  ['S', 'g', 'm', 'd', 'g', 'n_'],
      14: ['S', 'g', 'm', 'd', 'n', "S'", 'n', 'd', 'm', 'd', 'm', 'g', 'S', 'n_'],
      9:  ['S', 'g', 'm', 'd', 'n', 'd', 'm', 'g', 'n_'],
    },
  },
  {
    id: 'bageshri',
    name: 'Bageshri',
    thaat: 'Kafi',
    mood: 'Graceful & lyrical (night)',
    droneNote: 5, // Ma
    scale: ['S', 'g', 'm', 'D', 'n', "S'"],
    phrases: {
      16: ['S', 'n_', 'D_', 'n_', 'S', 'g', 'm', 'D', 'n', 'D', 'm', 'g', 'R', 'g', 'm', 'g'],
      12: ['S', 'g', 'm', 'D', 'n', 'D', 'm', 'g', 'R', 'S', 'n_', 'D_'],
      10: ['S', 'g', 'm', 'D', 'n', 'D', 'm', 'g', 'R', 'n_'],
      7:  ['S', 'g', 'm', 'D', 'm', 'g', 'R'],
      8:  ['S', 'g', 'm', 'D', 'n', 'D', 'g', 'R'],
      6:  ['S', 'g', 'm', 'D', 'm', 'R'],
      14: ['S', 'n_', 'D_', 'S', 'g', 'm', 'D', 'n', "S'", 'n', 'D', 'm', 'g', 'R'],
      9:  ['S', 'g', 'm', 'D', 'n', 'D', 'm', 'g', 'R'],
    },
  },
  {
    id: 'bhimpalasi',
    name: 'Bhimpalasi',
    thaat: 'Kafi',
    mood: 'Soulful & nostalgic (afternoon)',
    droneNote: 7, // Pa
    scale: ['n_', 'S', 'g', 'm', 'P', 'n', "S'", 'D', 'R'],
    phrases: {
      16: ['S', 'g', 'm', 'P', 'n', "S'", 'n', 'D', 'P', 'm', 'g', 'm', 'g', 'R', 'S', 'n_'],
      12: ['S', 'g', 'm', 'P', 'n', 'D', 'P', 'm', 'g', 'R', 'S', 'n_'],
      10: ['S', 'g', 'm', 'P', 'n', 'D', 'P', 'm', 'g', 'R'],
      7:  ['n_', 'S', 'g', 'm', 'P', 'g', 'R'],
      8:  ['S', 'g', 'm', 'P', 'm', 'g', 'R', 'n_'],
      6:  ['S', 'g', 'm', 'P', 'g', 'R'],
      14: ['S', 'g', 'm', 'P', 'n', "S'", 'n', 'D', 'P', 'm', 'g', 'm', 'g', 'R'],
      9:  ['S', 'g', 'm', 'P', 'D', 'P', 'm', 'g', 'R'],
    },
  },
  {
    id: 'shivranjani',
    name: 'Shivranjani',
    thaat: 'Kafi',
    mood: 'Expressive & evocative',
    droneNote: 7, // Pa
    scale: ['S', 'R', 'g', 'P', 'D', "S'"],
    phrases: {
      16: ['S', 'R', 'g', 'P', 'D', "S'", 'D', 'P', 'g', 'P', 'g', 'R', 'S', 'D_', 'S', 'R'],
      12: ['S', 'R', 'g', 'P', 'D', "S'", 'D', 'P', 'g', 'R', 'S', 'D_'],
      10: ['S', 'R', 'g', 'P', 'D', 'P', 'g', 'R', 'S', 'D_'],
      7:  ['S', 'R', 'g', 'P', 'g', 'R', 'D_'],
      8:  ['S', 'R', 'g', 'P', 'D', 'P', 'g', 'R'],
      6:  ['S', 'R', 'g', 'P', 'g', 'R'],
      14: ['S', 'R', 'g', 'P', 'D', "S'", 'D', 'P', 'D', 'P', 'g', 'R', 'S', 'D_'],
      9:  ['S', 'R', 'g', 'P', 'D', 'P', 'g', 'R', 'D_'],
    },
  },
];

/**
 * Taal definitions.
 * markers: array of same length as beats; values: 'X' (Sam), 'T' (Tali), '0' (Khali), '.' (regular)
 * vibhagLabels: symbol displayed at start of each vibhag (e.g. 'X', '2', '0', '3')
 */
export const TAALS = [
  {
    id: 'teental',
    name: 'Teental',
    devanagari: 'तीनताल',
    beats: 16,
    vibhags: [4, 4, 4, 4],
    vibhagLabels: ['X', '2', '0', '3'],
    defaultBpm: 140,
    minBpm: 30,
    maxBpm: 360,
    usage: 'Most common Hindustani cycle; solo tabla & khayal',
    bols: ['Dha', 'Dhin', 'Dhin', 'Dha', 'Dha', 'Dhin', 'Dhin', 'Dha', 'Dha', 'Tin', 'Tin', 'Ta', 'Ta', 'Dhin', 'Dhin', 'Dha'],
  },
  {
    id: 'jhaptaal',
    name: 'Jhaptaal',
    devanagari: 'झपताल',
    beats: 10,
    vibhags: [2, 3, 2, 3],
    vibhagLabels: ['X', '2', '0', '3'],
    defaultBpm: 120,
    minBpm: 30,
    maxBpm: 320,
    usage: 'Asymmetric concert taal; expressive solo repertoire',
    bols: ['Dhi', 'Na', 'Dhi', 'Dhi', 'Na', 'Ti', 'Na', 'Dhi', 'Dhi', 'Na'],
  },
  {
    id: 'ektaal',
    name: 'Ektaal',
    devanagari: 'एकताल',
    beats: 12,
    vibhags: [2, 2, 2, 2, 2, 2],
    vibhagLabels: ['X', '0', '2', '0', '3', '4'],
    defaultBpm: 110,
    minBpm: 20,
    maxBpm: 340,
    usage: 'Versatile 12-beat cycle from ati-vilambit to drut',
    bols: ['Dhin', 'Dhin', 'DhaGe', 'TiraKita', 'Tu', 'Na', 'Kat', 'Ta', 'DhaGe', 'TiraKita', 'Dhi', 'Na'],
  },
  {
    id: 'rupak',
    name: 'Rupak',
    devanagari: 'रूपक',
    beats: 7,
    vibhags: [3, 2, 2],
    vibhagLabels: ['0', '2', '3'],
    defaultBpm: 120,
    minBpm: 30,
    maxBpm: 300,
    usage: 'Unique 7-beat taal beginning on Khali (wave)',
    bols: ['Tin', 'Tin', 'Na', 'Dhin', 'Na', 'Dhin', 'Na'],
    startsOnKhali: true,
  },
  {
    id: 'keherwa',
    name: 'Keherwa',
    devanagari: 'कहरवा',
    beats: 8,
    vibhags: [4, 4],
    vibhagLabels: ['X', '0'],
    defaultBpm: 130,
    minBpm: 40,
    maxBpm: 320,
    usage: 'Vibrant 8-beat light-classical, bhajan & folk taal',
    bols: ['Dha', 'Ge', 'Na', 'Ti', 'Na', 'Ka', 'Dhi', 'Na'],
  },
  {
    id: 'dadra',
    name: 'Dadra',
    devanagari: 'दादरा',
    beats: 6,
    vibhags: [3, 3],
    vibhagLabels: ['X', '0'],
    defaultBpm: 120,
    minBpm: 40,
    maxBpm: 300,
    usage: 'Graceful 6-beat cycle for thumri, ghazal & folk',
    bols: ['Dha', 'Dhi', 'Na', 'Dha', 'Tu', 'Na'],
  },
  {
    id: 'deepchandi',
    name: 'Deepchandi',
    devanagari: 'दीपचंदी',
    beats: 14,
    vibhags: [3, 4, 3, 4],
    vibhagLabels: ['X', '2', '0', '3'],
    defaultBpm: 100,
    minBpm: 30,
    maxBpm: 260,
    usage: 'Lilting 14-beat cycle for thumri & semi-classical',
    bols: ['Dha', 'Dhin', '-', 'Dha', 'Dha', 'Tin', '-', 'Ta', 'Tin', '-', 'Dha', 'Dha', 'Dhin', '-'],
  },
  {
    id: 'dhamar',
    name: 'Dhamar',
    devanagari: 'धमार',
    beats: 14,
    vibhags: [5, 2, 3, 4],
    vibhagLabels: ['X', '2', '0', '3'],
    defaultBpm: 108,
    minBpm: 30,
    maxBpm: 280,
    usage: 'Majestic 14-beat pakhawaj & dhrupad-dhamar cycle',
    bols: ['Ka', 'Dhi', 'Ta', 'Dhi', 'Ta', 'Dha', '-', 'Ga', 'Di', 'Na', 'Di', 'Na', 'Ta', '-'],
  },
  {
    id: 'adachautaal',
    name: 'Ada Chautaal',
    devanagari: 'आड़ा चौताल',
    beats: 14,
    vibhags: [2, 2, 2, 2, 2, 2, 2],
    vibhagLabels: ['X', '2', '0', '3', '0', '4', '0'],
    defaultBpm: 104,
    minBpm: 25,
    maxBpm: 260,
    usage: 'Rhythmic 14-beat classical taal with brisk off-beats',
    bols: ['Dhin', 'TiraKita', 'Dhi', 'Na', 'Tu', 'Na', 'Kat', 'Ta', 'TiraKita', 'Dhi', 'Na', 'Dhi', 'Dhi', 'Na'],
  },
  {
    id: 'matta',
    name: 'Matta Taal',
    devanagari: 'मत्त ताल',
    beats: 9,
    vibhags: [2, 2, 2, 3],
    vibhagLabels: ['X', '2', '0', '3'],
    defaultBpm: 112,
    minBpm: 30,
    maxBpm: 280,
    usage: 'Intricate 9-beat taal popular in modern tabla solos',
    bols: ['Dha', 'Ge', 'Dhi', 'Na', 'Ti', 'Na', 'Ka', 'Dhi', 'Na'],
  },
];

/**
 * Returns metadata for every beat (0-indexed) in a Taal:
 * { index, matra, vibhagIndex, beatInVibhag, vibhagLabel, isVibhagStart, type }
 * type: 'sam' | 'tali' | 'khali' | 'beat'
 */
export function buildBeatMap(taal) {
  const map = [];
  let beatIdx = 0;
  taal.vibhags.forEach((len, vIdx) => {
    const label = taal.vibhagLabels[vIdx] || '';
    for (let j = 0; j < len; j++) {
      const isStart = j === 0;
      let type = 'beat';
      if (beatIdx === 0) {
        type = taal.startsOnKhali ? 'khali' : 'sam';
      } else if (isStart) {
        type = label === '0' ? 'khali' : 'tali';
      }
      map.push({
        index: beatIdx,
        matra: beatIdx + 1,
        vibhagIndex: vIdx,
        beatInVibhag: j,
        vibhagLabel: isStart ? label : '',
        isVibhagStart: isStart,
        isSam: beatIdx === 0,
        type,
        bol: taal.bols[beatIdx] || '',
      });
      beatIdx++;
    }
  });
  return map;
}

/**
 * Returns the swara sequence (length === taal.beats) for a given Taal and Raag.
 */
export function getLehraPhrase(raag, taal) {
  if (raag.phrases[taal.beats]) {
    return raag.phrases[taal.beats];
  }
  const len = taal.beats;
  const src = raag.phrases[16] || raag.scale;
  const out = [];
  for (let i = 0; i < len; i++) {
    out.push(src[Math.floor((i / len) * src.length)]);
  }
  out[0] = 'S';
  return out;
}

/**
 * Human-readable Hindustani Laya label for a BPM.
 */
export function getLayaName(bpm) {
  if (bpm < 45) return 'Ati Vilambit';
  if (bpm < 80) return 'Vilambit';
  if (bpm < 150) return 'Madhya';
  if (bpm < 240) return 'Drut';
  return 'Ati Drut';
}

export function swaraToFreq(swara, rootFreq, fineCents = 0) {
  if (!swara || swara === '-') return null;
  const semis = SWARA_SEMITONES[swara];
  if (semis === undefined) return null;
  return rootFreq * Math.pow(2, (semis + fineCents / 100) / 12);
}
