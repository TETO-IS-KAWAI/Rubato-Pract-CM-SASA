/* Per-track detail: credits, lyrics, Song DNA (samples, remixes) and harmonic-mix matches.
   Everything is fictional and derived deterministically from the catalogue. */

// Hand-written lyrics for a few tracks (original, fictional). Key: releaseId:trackIndex
const LYRICS = {
  'herring-light:0': [
    'The harbour lights are coming on at three',
    'You said the dark was just the sea',
    'Leaning in to hear what we would say',
    '',
    'Grey harbour, hold the boats in place',
    'I keep the window open for your face',
    'The ferry\'s late again, and that\'s okay',
  ],
  'herring-light:1': [
    'You keep the lamp on in the hall',
    'So I can find my way through it all',
    'Wool on the radiator, salt on the door',
    'I don\'t need much more',
  ],
  'tascam-blossom:0': [
    'Petals on the pedal board',
    'Turn it up until the window shakes',
    'Sakura, sakura, feedback in the rain',
    'Every song I write sounds the same',
    '(and I like it that way)',
  ],
  'mangwon-sunset:0': [
    '망원 시장 끝에서 너를 기다려',
    'Orange light on the plastic chairs',
    '떡볶이 냄새, 자전거 벨 소리',
    'Walk me to the river, take the long way there',
  ],
  'mangwon-sunset:2': [
    '한강 밤, the bridges are blinking slow',
    '우리 말은 줄어들고',
    'Convenience store coffee, two for one',
    'Stay until the last train\'s gone',
  ],
  'bureau-des-ombres:1': [
    'Fax de minuit, papier chaud',
    'Personne au bureau, que les néons',
    'Je t\'envoie trois mots en noir et blanc',
    'Tu les liras demain, peut-être, ou jamais',
  ],
  'compost-hymns:2': [
    'Woke up early, the dog was singing',
    'Higher than me, and better too',
    'Put him on the chorus, gave him a biscuit',
    'Now he wants royalties, what do I do',
  ],
};

const INSTRUMENTAL_FAMS = new Set(['house', 'bass', 'dnb', 'core']);
const INSTRUMENTAL_GENRES = new Set(['ambient', 'drone', 'field-recordings', 'dark-ambient', 'spiritual-jazz', 'afro-jazz', 'cosmic-jazz',
  'modal-jazz', 'free-jazz', 'post-rock', 'idm', 'lo-fi-hip-hop', 'instrumental-hip-hop', 'musique-concrete', 'tape-music', 'new-age',
  'neoclassical', 'minimalism', 'psych-cumbia', 'dub', 'lowercase', 'noise', 'harsh-noise-wall', 'modern-classical', 'kosmische', 'fourth-world']);

const PEOPLE = ['Ines Varga', 'Tomo Hirano', 'Dele Adeyemi', 'Mara Lindqvist', 'Joon Seo', 'Paloma Ruiz', 'Kofi Mensah', 'Elif Arslan',
  'Sasha Novak', 'Bea Moreau', 'Rafa Quispe', 'Yuki Mori', 'Lena Brandt', 'Omar Haddad', 'Ana Duarte', 'Wren Calloway', 'Ngozi Eze',
  'Hyejin Park', 'Matteo Ricci', 'Saoirse Byrne', 'Ilya Petrov', 'Zanele Dube', 'Kaito Ishikawa', 'Noor Rahman'];

const SAMPLE_PARTS = ['drum break', 'vocal chop', 'organ riff', 'bassline', 'field recording', 'string stab', 'guitar loop', 'synth pad', 'spoken intro'];

function _h(str, salt) { return hash01(str, salt); }
function _pick(arr, str, salt) { return arr[Math.floor(_h(str, salt) * arr.length) % arr.length]; }

const _trackCache = {};
let _allTracks = null;
function allTracks() {
  if (!_allTracks) {
    _allTracks = [];
    RELEASES.forEach(r => r.tracks.forEach((t, i) => _allTracks.push({ r, i, t })));
  }
  return _allTracks;
}

function isInstrumental(r, i) {
  if (LYRICS[r.id + ':' + i]) return false;
  if (r.tags.includes('instrumental')) return true;
  if (r.genres.some(g => INSTRUMENTAL_GENRES.has(g))) return true;
  if (r.genres.every(g => GENRE[g] && INSTRUMENTAL_FAMS.has(GENRE[g].family))) return _h(r.id + i, 7) < .8;
  return _h(r.id + i, 7) < .2;
}

function trackInfo(r, i) {
  const key = r.id + ':' + i;
  if (_trackCache[key]) return _trackCache[key];
  const a = ARTISTS.find(x => x.id === r.artist);
  const t = r.tracks[i];
  const s = key;

  // Credits
  const credits = [{ name: a.name, roles: ['Main artist', 'Writer', 'Producer'], artist: a.id }];
  if (_h(s, 11) < .3) {
    const feat = ARTISTS[Math.floor(_h(s, 12) * ARTISTS.length)];
    if (feat.id !== a.id) credits.push({ name: feat.name, roles: ['Featured artist', 'Vocals'], artist: feat.id });
  }
  if (_h(s, 13) < .5) credits.push({ name: _pick(PEOPLE, s, 14), roles: ['Co-producer'] });
  credits.push({ name: _pick(PEOPLE, r.id, 15), roles: ['Mixing engineer'] });
  credits.push({ name: _pick(PEOPLE, r.id, 16), roles: ['Mastering engineer'] });
  if (r.tags.includes('live') || _h(s, 17) < .25) credits.push({ name: _pick(PEOPLE, s, 18), roles: ['Additional instruments'] });

  // Lyrics
  const lyrics = LYRICS[key] || null;
  const instrumental = isInstrumental(r, i);

  // Song DNA: samples another track in the catalogue
  const samples = [];
  if (_h(s, 21) < .38) {
    const pool = allTracks().filter(x => x.r.artist !== r.artist && x.r.year <= r.year);
    if (pool.length) {
      const src = pool[Math.floor(_h(s, 22) * pool.length)];
      samples.push({ rid: src.r.id, i: src.i, part: _pick(SAMPLE_PARTS, s, 23) });
    }
  }
  const remix = _h(s, 31) < .18 ? ARTISTS.filter(x => x.id !== a.id && x.genres.some(g => GENRE[g].family === GENRE[r.genres[0]].family)) : [];
  const remixBy = remix.length ? remix[Math.floor(_h(s, 32) * remix.length)] : null;

  const info = { credits, lyrics, instrumental, samples, remixBy, key: parseKey(t[2]), bpm: t[3] };
  _trackCache[key] = info;
  return info;
}

// Tracks that sample the given track
function sampledBy(rid, i) {
  return allTracks().filter(x => trackInfo(x.r, x.i).samples.some(sm => sm.rid === rid && sm.i === i));
}

// Tracks that would mix cleanly: compatible key, tempo within 4% (or half / double)
function mixesWith(rid, i, n = 5) {
  const r0 = RELEASES.find(r => r.id === rid), t0 = r0.tracks[i];
  const k0 = parseKey(t0[2]), b0 = t0[3];
  const near = b => [b, b * 2, b / 2].some(x => Math.abs(x - b0) / b0 <= .04);
  return allTracks()
    .filter(x => !(x.r.id === rid && x.i === i) && x.r.artist !== r0.artist && near(x.t[3]) && keysCompatible(k0, parseKey(x.t[2])))
    .map(x => ({ ...x, score: (parseKey(x.t[2]).r === k0.r ? 2 : 0) + (x.r.genres.some(g => r0.genres.includes(g)) ? 3 : 0) - Math.abs(x.t[3] - b0) / 20 }))
    .sort((p, q) => q.score - p.score)
    .slice(0, n);
}
