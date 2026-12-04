/* Genre taxonomy for Rubato.
   Families hold sub-genres. Each genre gets:
   - a typical BPM range (family default unless overridden)
   - a position on the genre map: x = organic → electronic, y = calm → dense / intense
*/

const FAMILIES = [
  { id: 'hiphop', name: 'Hip-hop & R&B', hue: 278, c: [0.50, 0.50], bpm: [70, 100],
    g: 'Hip-hop|Trap|Drill|UK Drill|Jersey Drill|Brooklyn Drill|Jerk|Boom Bap|Jazz Rap|Abstract Hip-hop|R&B|Alt R&B|Lazy|Rage|Bounce|2000s Hip-hop|Digicore|Lo-fi Hip-hop|New Jack Swing|Hyper Bounce|Miami Bass|Plugg|Pluggnb|New Jazz|Phonk|Drift Phonk|Memphis Rap|Cloud Rap|Emo Rap|Grime|G-funk|Crunk|Chopped & Screwed|Sigilkore|Detroit Trap|Underground Rap|Glitch Hop|Instrumental Hip-hop|Conscious Hip-hop|Horrorcore|Trap Soul' },
  { id: 'house', name: 'House, Techno & Garage', hue: 22, c: [0.80, 0.52], bpm: [118, 130],
    g: 'House|Big Room|Techno|Trance|Electro|Tropical House|Deep House|Witch House|Psytrance|Slap House|Tech House|Future House|Future Bounce|Bass House|Melbourne Bounce|French House|Complextro|Progressive House|Hardstyle|UK Garage|Future Garage|Speed Garage|2-step|Acid House|Minimal Techno|Dub Techno|Hard Techno|Afro House|Amapiano|Ghetto House|Jersey Club|Baltimore Club|Footwork|Italo Disco|Nu Disco|Eurodance|Hi-NRG|Gqom|Microhouse|Lo-fi House|Breaks|Hard Trance|Goa Trance|Electroclash' },
  { id: 'bass', name: 'Dubstep & Bass', hue: 352, c: [0.86, 0.78], bpm: [140, 150],
    g: 'Dubstep|Glitch Hop (Bass)|Midtempo|Brostep|Riddim|Melodic Dubstep|Future Riddim|Tearout|Color Bass|UK Bass|Hybrid Trap|Neo Dubstep|Deep Dubstep|Deathstep|Wave|Trap EDM|Briddim|Experimental Bass|Lo-fi Dubstep|Grime Bass' },
  { id: 'dnb', name: 'Drum & Bass', hue: 150, c: [0.70, 0.84], bpm: [168, 178],
    g: 'Drum & Bass|Jungle|Footwork Jungle|Neurofunk|Liquid Funk|Neurohop|Jump Up|Halftime|Darkstep|Atmospheric DnB|Drumfunk|Autonomic|Techstep|Dancefloor DnB|Minimal DnB|Rollers|Ragga Jungle|Crossbreed' },
  { id: 'electronic', name: 'Electronic & Future', hue: 248, c: [0.74, 0.30], bpm: [90, 160],
    g: 'Electronic|Indietronica|Future Bass|Kawaii Future Bass|Botanica|Ambient|IDM|Glitch|Chillwave|Vaporwave|Synthwave|Darksynth|Future Funk|Electro Swing|Downtempo|Trip-hop|Wonky|Chiptune|Bitpop|Nightcore|Hyperpop|Glitchcore|Drain|Leftfield|Folktronica|Ambient Techno|Deconstructed Club|Bubblegum Bass|Liquid Future Bass|Electropop|Neurocore Ambient|Progressive Electronic' },
  { id: 'core', name: 'Core & Hardcore', hue: 322, c: [0.92, 0.94], bpm: [160, 200],
    g: 'Hardcore|Dubcore|Breakcore|Happy Hardcore|Future Core|Artcore|Techcore|Hi-tech|Dariacore|Frenchcore|Speedcore|Gabber|Uptempo|J-core|Mashcore|Splittercore|Terrorcore|Hardcore Breaks|UK Hardcore|Freeform|Digital Hardcore|Rhythm Game Core' },
  { id: 'rock', name: 'Indie, Rock & Gaze', hue: 205, c: [0.28, 0.62], bpm: [80, 150],
    g: 'Shoegaze|Slowcore|Dream Pop|Post-rock|Math Rock|Midwest Emo|Noise Pop|Jangle Pop|Post-punk|Coldwave|Darkwave|Minimal Synth|Krautrock|Noise Rock|Blackgaze|Emo|Screamo|Indie Rock|Bedroom Pop|Garage Rock|Surf Rock|Psych Rock|Space Rock|Punk|Hardcore Punk|Grunge|Nu Gaze|Sadcore|Lo-fi Indie|Twee Pop|Art Rock|Post-hardcore|Doom Metal|Sludge|Black Metal|Mathcore' },
  { id: 'jazz', name: 'Jazz, Soul & Funk', hue: 36, c: [0.18, 0.42], bpm: [80, 130],
    g: 'Spiritual Jazz|Afro-jazz|Free Jazz|Jazz Fusion|Nu Jazz|Neo-soul|City Pop|Funk|Boogie|Quiet Storm|Soul|J-fusion|Shibuya-kei|Acid Jazz|Broken Beat|UK Jazz|Modal Jazz|Ethio-jazz|Cosmic Jazz|Gospel|Northern Soul|Psychedelic Soul|Bossa Nova|Jazz-funk' },
  { id: 'folk', name: 'Folk, Ambient & Experimental', hue: 92, c: [0.14, 0.14], bpm: [60, 120],
    g: 'Freak Folk|Anti-folk|Chamber Folk|Field Recordings|Drone|Dark Ambient|Musique Concrète|Lowercase|Tape Music|New Age|Neoclassical|Minimalism|Sound Collage|Plunderphonics|Hauntology|American Primitivism|Psych Folk|Indie Folk|Slowcore Folk|Noise|Harsh Noise Wall|Modern Classical|Kosmische|Fourth World' },
  { id: 'world', name: 'Latin, Afro & Global', hue: 168, c: [0.38, 0.40], bpm: [90, 130],
    g: 'Psych Cumbia|Cumbia|Dub|Roots Reggae|Dancehall|Reggaeton|Baile Funk|Funk Carioca|Dembow|Afrobeats|Afrobeat|Highlife|Kuduro|Tropicália|Raï|Gnawa|Chicha|Guaracha|Champeta|Soca|Zouk|Afro-psych|Anatolian Rock|Shangaan Electro|Singeli|Kizomba' },
  { id: 'pop', name: 'Pop & Art Pop', hue: 300, c: [0.52, 0.24], bpm: [90, 130],
    g: 'K-indie|Art Pop|Synth-pop|Indie Pop|Alt Pop|Sophisti-pop|J-pop|Mandopop Indie|Hypnagogic Pop|Chamber Pop|Baroque Pop|Dark Pop|Bedroom R&B|Yacht Rock|Kayōkyoku|Europop|Dance-pop|Sunshine Pop' },
];

// Typical BPM overrides (lo, hi)
const BPM_OVERRIDE = {
  trap: [130, 160], drill: [138, 146], 'uk-drill': [138, 145], 'jersey-drill': [140, 155], 'brooklyn-drill': [140, 148],
  jerk: [140, 160], rage: [140, 170], plugg: [140, 160], pluggnb: [140, 160], 'new-jazz': [140, 165], digicore: [140, 175],
  'hyper-bounce': [150, 170], bounce: [98, 110], 'miami-bass': [125, 140], phonk: [120, 140], 'drift-phonk': [120, 145],
  'memphis-rap': [70, 90], 'lo-fi-hip-hop': [70, 90], 'jazz-rap': [85, 95], 'boom-bap': [85, 95], 'r-b': [60, 100],
  'alt-r-b': [60, 100], 'trap-soul': [60, 80], grime: [138, 142], 'g-funk': [90, 100], crunk: [70, 80], lazy: [70, 90],
  techno: [125, 140], 'hard-techno': [140, 160], trance: [132, 140], psytrance: [138, 148], 'goa-trance': [135, 148],
  'hard-trance': [140, 150], 'big-room': [126, 130], electro: [120, 135], 'tropical-house': [100, 115], 'deep-house': [118, 124],
  'slap-house': [120, 126], 'future-bounce': [126, 128], 'melbourne-bounce': [126, 130], hardstyle: [150, 160],
  'uk-garage': [130, 138], 'speed-garage': [130, 138], '2-step': [130, 138], 'future-garage': [130, 140], amapiano: [110, 115],
  'afro-house': [118, 124], 'jersey-club': [130, 145], 'baltimore-club': [125, 135], footwork: [155, 165], gqom: [120, 128],
  'italo-disco': [110, 125], 'nu-disco': [110, 124], eurodance: [135, 145], 'hi-nrg': [125, 135], 'dub-techno': [118, 126],
  'witch-house': [60, 80], 'lo-fi-house': [115, 125], breaks: [125, 135], midtempo: [95, 110], 'glitch-hop-bass': [100, 110],
  wave: [130, 150], 'hybrid-trap': [140, 150], 'trap-edm': [140, 150], jungle: [160, 175], 'ragga-jungle': [160, 170],
  neurohop: [85, 110], halftime: [170, 175], 'footwork-jungle': [160, 170], ambient: [60, 100], idm: [90, 170],
  'future-bass': [140, 160], 'kawaii-future-bass': [150, 170], 'liquid-future-bass': [140, 160], botanica: [100, 140],
  chillwave: [80, 110], vaporwave: [60, 100], synthwave: [80, 118], darksynth: [100, 130], 'future-funk': [110, 125],
  'electro-swing': [120, 130], downtempo: [80, 110], 'trip-hop': [70, 100], wonky: [80, 100], chiptune: [120, 180],
  nightcore: [160, 180], hyperpop: [140, 180], glitchcore: [140, 180], drain: [60, 80], 'bubblegum-bass': [130, 160],
  'deconstructed-club': [90, 150], 'ambient-techno': [110, 125], dariacore: [160, 200], breakcore: [160, 200],
  frenchcore: [190, 220], speedcore: [220, 250], gabber: [160, 200], uptempo: [190, 220], 'j-core': [170, 200],
  artcore: [170, 200], 'hi-tech': [180, 200], 'future-core': [160, 180], dubcore: [150, 175], techcore: [170, 190],
  terrorcore: [200, 240], 'happy-hardcore': [165, 180], 'uk-hardcore': [165, 175], freeform: [170, 180],
  slowcore: [55, 85], sadcore: [55, 85], shoegaze: [90, 140], 'math-rock': [120, 170], punk: [150, 200],
  'hardcore-punk': [160, 220], 'doom-metal': [50, 80], sludge: [60, 90], 'black-metal': [140, 200], mathcore: [130, 200],
  screamo: [150, 200], 'post-rock': [70, 130], 'dream-pop': [80, 120], coldwave: [110, 130], darkwave: [100, 130],
  'minimal-synth': [100, 130], 'city-pop': [95, 120], 'neo-soul': [70, 95], 'quiet-storm': [60, 85], 'bossa-nova': [110, 140],
  drone: [50, 70], 'field-recordings': [50, 70], 'dark-ambient': [50, 70], 'harsh-noise-wall': [50, 70], noise: [60, 140],
  reggaeton: [88, 100], dembow: [110, 120], 'baile-funk': [125, 135], 'funk-carioca': [125, 135], dancehall: [90, 105],
  dub: [70, 90], 'roots-reggae': [70, 90], kuduro: [130, 140], singeli: [180, 200], 'shangaan-electro': [180, 190],
  guaracha: [125, 135], soca: [150, 165], kizomba: [85, 95], 'psych-cumbia': [90, 105], cumbia: [85, 100],
};

const slug = s => s.toLowerCase().replace(/&/g, '-').replace(/[()]/g, '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// deterministic hash → 0..1
function hash01(str, salt = 0) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}

const GENRES = [];
const GENRE = {};
const releaseGenres = {
  pop: ['K-pop'],
  rock: ['Thrash Metal', 'Pop Punk', 'Pop Rock', 'Nu Metal'],
  jazz: ['Blues'],
  electronic: ['Big Beat'],
  folk: ['Film Score', 'Orchestral', 'Folk Pop', 'Game Soundtrack'],
  world: ['Son Cubano'],
};
FAMILIES.forEach(f => {
  f.genres = [];
  const original = f.g.split('|');
  f.demoGenres = original.map(slug);
  original.concat(releaseGenres[f.id] || []).forEach((name, i) => {
    const id = slug(name);
    const bpm = BPM_OVERRIDE[id] || f.bpm;
    // place around the family centre, nudged by typical tempo (faster = denser)
    const tempoPull = ((bpm[0] + bpm[1]) / 2 - 120) / 400;
    const x = Math.min(.97, Math.max(.03, f.c[0] + (hash01(id, 1) - .5) * .30));
    const y = Math.min(.97, Math.max(.03, f.c[1] + (hash01(id, 2) - .5) * .26 + tempoPull));
    const g = { id, name, family: f.id, bpm, x, y, root: i === 0, publishedOnly: i >= original.length };
    GENRES.push(g); GENRE[id] = g; f.genres.push(id);
  });
});
const FAMILY = Object.fromEntries(FAMILIES.map(f => [f.id, f]));

// Simple-mode descriptors (not genres)
const MOODS = ['night', 'winter', 'sunlit', 'melancholic', 'euphoric', 'hazy', 'aggressive', 'tender', 'nostalgic', 'hypnotic'];
const TEXTURES = ['tape', 'lo-fi', 'live', 'bedroom', 'analog', 'glitchy', 'vocal chops', 'instrumental', 'raw', 'lush'];

// ---------------------------------------------------------------------------
// Keys & Camelot
// ---------------------------------------------------------------------------
const NOTE_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const NOTE_PARSE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };

// key = { r: 0-11, m: 'maj' | 'min' }
function parseKey(s) {
  const minor = s.endsWith('m');
  return { r: NOTE_PARSE[minor ? s.slice(0, -1) : s], m: minor ? 'min' : 'maj' };
}
function keyName(k) { return NOTE_NAMES[k.r] + (k.m === 'min' ? 'm' : ''); }
function camelot(k) {
  const pos = (k.r * 7) % 12; // position on the circle of fifths
  return k.m === 'min' ? { n: ((pos + 4) % 12) + 1, l: 'A' } : { n: ((pos + 7) % 12) + 1, l: 'B' };
}
function camelotStr(k) { const c = camelot(k); return c.n + c.l; }
function keysCompatible(a, b) {
  const ca = camelot(a), cb = camelot(b);
  if (ca.n === cb.n) return true; // same key or relative major/minor
  if (ca.l !== cb.l) return false;
  const d = Math.abs(ca.n - cb.n);
  return d === 1 || d === 11;
}
