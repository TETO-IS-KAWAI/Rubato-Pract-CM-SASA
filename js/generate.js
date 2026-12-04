/* Fills the catalogue so every genre in js/genres.js has music behind it.
   Deterministic (seeded), so the same fictional artists appear on every load. */
(function () {
  let seed = 20261203;
  const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = a => a[Math.floor(rnd() * a.length)];
  const int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
  const cap = s => s.replace(/(^|\s)\S/g, c => c.toUpperCase());

  const A = ['velour', 'static', 'paper', 'hollow', 'neon', 'glass', 'copper', 'quiet', 'lunar', 'satellite', 'sodium', 'feral', 'pale', 'midnight', 'rust', 'chrome', 'saint', 'silver', 'cobalt', 'tender', 'petal', 'ghost', 'vapor', 'basement', 'polar', 'juniper', 'ember', 'low', 'soft', 'concrete', 'marble', 'citrus', 'velvet', 'iron', 'violet'];
  const B = ['tunnel', 'orchard', 'kids', 'ritual', 'signal', 'hearts', 'garden', 'machine', 'parish', 'arcade', 'weather', 'engine', 'mirage', 'bloom', 'harbor', 'archive', 'club', 'fever', 'saints', 'room', 'season', 'atlas', 'motel', 'theory', 'district', 'commune', 'relay', 'hotel', 'ensemble', 'collective'];
  const SYL = ['ka', 'ze', 'ri', 'vo', 'xu', 'mi', 'no', 'ra', 'ty', 'lo', 'sa', 'ki', 'yu', 'na', 'zo', 'fe', 'ju', 'ni'];
  const W = ['after', 'hours', 'blue', 'static', 'rain', 'halo', 'night', 'drive', 'signal', 'glass', 'heart', 'tide', 'ghost', 'pulse', 'smoke', 'mirror', 'dust', 'echo', 'river', 'satellite', 'velvet', 'fever', 'lowlight', 'concrete', 'bloom', 'faded', 'loop', 'pressure', 'orbit', 'cold', 'gold', 'sugar', 'metro', 'skyline', 'phase', 'cloud', 'shiver', 'lantern', 'wire', 'basement', 'sunday', 'summer', 'reverie', 'circuit', 'petals', 'hollow', 'motion', 'arcade', 'tunnel', 'dawn'];
  const CITIES = ['Berlin, Germany', 'Bristol, UK', 'Manchester, UK', 'Leeds, UK', 'Glasgow, UK', 'Atlanta, US', 'Detroit, US', 'Chicago, US', 'Memphis, US', 'New Orleans, US', 'Brooklyn, US', 'Oakland, US', 'Montréal, Canada', 'Toronto, Canada', 'Mexico City, Mexico', 'Bogotá, Colombia', 'São Paulo, Brazil', 'Rio de Janeiro, Brazil', 'Lima, Peru', 'Buenos Aires, Argentina', 'Johannesburg, South Africa', 'Durban, South Africa', 'Accra, Ghana', 'Dar es Salaam, Tanzania', 'Kampala, Uganda', 'Lisbon, Portugal', 'Rotterdam, Netherlands', 'Gent, Belgium', 'Copenhagen, Denmark', 'Warsaw, Poland', 'Kyiv, Ukraine', 'Istanbul, Türkiye', 'Tokyo, Japan', 'Fukuoka, Japan', 'Seoul, Korea', 'Busan, Korea', 'Taipei, Taiwan', 'Manila, Philippines', 'Jakarta, Indonesia', 'Melbourne, Australia', 'Wellington, New Zealand', 'Helsinki, Finland', 'Marseille, France', 'Milan, Italy'];
  const LABELS = ['Self-released', 'Self-released', 'Self-released', 'Low Orbit Tapes', 'Small Hours', 'Pressure Valve', 'Club Ghost', 'Soft Static', 'Dirt Floor', 'Margin Records', 'Halftone', 'Night Ferry', 'Pocket Universe'];
  const LOWERCASE_FAMS = ['hiphop', 'core', 'electronic', 'bass'];

  function artistName(fam) {
    if (LOWERCASE_FAMS.includes(fam) && rnd() < .55) {
      const pre = pick(['', '', 'lil ', 'yung ', 'dj ', '']);
      const core = Array.from({ length: int(2, 3) }, () => pick(SYL)).join('');
      const suf = pick(['', '', 'x', '999', '!', '.exe', '']);
      return pre + core + suf;
    }
    return cap(pick(A) + ' ' + pick(B));
  }
  const title = fam => {
    const t = Array.from({ length: int(1, 3) }, () => pick(W)).join(' ');
    return LOWERCASE_FAMS.includes(fam) && rnd() < .5 ? t : cap(t);
  };

  const usedIds = new Set(ARTISTS.map(a => a.id));

  FAMILIES.forEach(f => {
    // shuffle the family's genres and hand them out in groups of 2–3
    const list = f.demoGenres.slice().sort(() => rnd() - .5);
    while (list.length) {
      const own = list.splice(0, int(2, 3));
      let name = artistName(f.id);
      let id = slug(name) || 'artist';
      while (usedIds.has(id)) id += '-' + int(2, 9);
      usedIds.add(id);
      const hue = (f.hue + int(-25, 25) + 360) % 360;
      const hues = [hue, (hue + int(50, 120)) % 360];
      const words = name.split(' ').filter(Boolean);
      const artist = {
        id, name, hues,
        initials: (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase(),
        loc: pick(CITIES), since: int(2009, 2024), verified: rnd() < .45,
        genres: own,
        label: pick(LABELS),
        bio: '',
      };
      artist.bio = `${name} makes ${own.map(g => GENRE[g].name).join(', ').replace(/, ([^,]*)$/, ' and $1')} out of ${artist.loc.split(',')[0]}. Active since ${artist.since}.`;
      ARTISTS.push(artist);

      const nRel = rnd() < .45 ? 2 : 1;
      for (let k = 0; k < nRel; k++) {
        const g0 = own[k % own.length];
        const rg = k === 0 ? own.slice() : [g0];
        const bpmR = GENRE[g0].bpm;
        const type = pick(['LP', 'EP', 'EP', 'Single', 'Tape', 'LP']);
        const n = type === 'Single' ? int(1, 2) : type === 'EP' ? int(3, 5) : int(5, 8);
        const baseKey = { r: int(0, 11), m: rnd() < .62 ? 'min' : 'maj' };
        const tracks = Array.from({ length: n }, (_, i) => {
          const k2 = rnd() < .5 ? baseKey : { r: int(0, 11), m: rnd() < .6 ? 'min' : 'maj' };
          return [title(f.id), int(110, 330) + (f.id === 'folk' ? int(60, 500) : 0), keyName(k2).replace('♯', '#').replace('♭', 'b'), int(bpmR[0], bpmR[1])];
        });
        const rTitle = title(f.id);
        RELEASES.push({
          id: id + '-' + slug(rTitle).slice(0, 24) + '-' + k,
          artist: id, title: rTitle, year: int(2019, 2026), type,
          hues: k ? [hues[1], hues[0]] : hues, style: int(0, 3),
          price: type === 'Single' ? 2 : type === 'EP' ? int(4, 7) : int(7, 12), nyp: rnd() < .5,
          diggers: Math.floor(rnd() * rnd() * 380) + 2, fresh: int(0, 40),
          genres: rg, tags: [pick(MOODS), pick(TEXTURES)],
          desc: `${type === 'Single' ? 'A single' : 'A ' + type} of ${GENRE[g0].name.toLowerCase()} around ${bpmR[0]}–${bpmR[1]} BPM.`,
          tracks,
        });
      }
    }
  });

  // genre → number of releases (used for map label size)
  GENRES.forEach(g => { g.count = 0; });
  RELEASES.forEach(r => r.genres.forEach(g => { if (GENRE[g]) GENRE[g].count++; }));
})();
