/* Mock data for the Rubato prototype. Every artist, release and user here is fictional.
   Genres are ids from js/genres.js. Tracks are [title, seconds, key, bpm]. */

const ARTISTS = [
  {
    id: 'moth-cartography', name: 'Moth Cartography', initials: 'MC',
    loc: 'Tbilisi, Georgia', since: 2019, hues: [350, 275], verified: true,
    genres: ['ambient', 'field-recordings', 'drone'],
    bio: 'One-person project of sound recordist Nino Abashidze. Long-form tape pieces built from night-bus recordings, sulphur baths and a broken Soviet organ.',
    label: 'Self-released / Lantern Tapes',
  },
  {
    id: 'saltwater-choir', name: 'Saltwater Choir', initials: 'SC',
    loc: 'Reykjavík, Iceland', since: 2016, hues: [205, 265], verified: true,
    genres: ['slowcore', 'dream-pop', 'sadcore'],
    bio: 'A four-piece that records in a converted herring factory. Songs move at walking pace and rarely rise above a murmur.',
    label: 'Grá Records',
  },
  {
    id: 'hanami-static', name: 'Kiyo & the Hanami Static', initials: 'KH',
    loc: 'Osaka, Japan', since: 2021, hues: [330, 15], verified: false,
    genres: ['shoegaze', 'noise-pop', 'nu-gaze'],
    bio: 'Bedroom shoegaze from Osaka. Every release so far was tracked on a single Tascam 488 bought at a recycle shop in Nipponbashi.',
    label: 'Self-released',
  },
  {
    id: 'dusk-municipal', name: 'Dusk Municipal', initials: 'DM',
    loc: 'Lagos, Nigeria', since: 2018, hues: [28, 300], verified: true,
    genres: ['spiritual-jazz', 'afro-jazz', 'cosmic-jazz'],
    bio: 'Seven-piece ensemble playing long, modal jams in a Yaba rehearsal room. Live recordings, no overdubs, one take per side.',
    label: 'Ọ̀sán Sound',
  },
  {
    id: 'velvet-bureau', name: 'Velvet Bureau', initials: 'VB',
    loc: 'Lyon, France', since: 2017, hues: [255, 345], verified: true,
    genres: ['coldwave', 'minimal-synth', 'darkwave'],
    bio: 'Drum machines, a Korg MS-20 and lyrics half-spoken in French. Cold on the surface, strangely tender underneath.',
    label: 'Bureau Disques',
  },
  {
    id: 'pale-orchard', name: 'Pale Orchard', initials: 'PO',
    loc: 'Portland, US', since: 2014, hues: [95, 30], verified: false,
    genres: ['freak-folk', 'anti-folk', 'psych-folk'],
    bio: 'Banjo loops, porch reverb and songs about municipal compost. Prolific, mostly cassette-only.',
    label: 'Self-released',
  },
  {
    id: 'ondo', name: 'ONDO 온도', initials: '온',
    loc: 'Seoul, Korea', since: 2020, hues: [12, 285], verified: true,
    genres: ['city-pop', 'neo-soul', 'k-indie'],
    bio: 'Producer-singer duo from Mangwon-dong mixing late-80s Seoul ballads with warm neo-soul grooves. Sings in Korean and English.',
    label: 'Self-released',
  },
  {
    id: 'cerro-bruma', name: 'Cerro Bruma', initials: 'CB',
    loc: 'Valparaíso, Chile', since: 2015, hues: [170, 340], verified: false,
    genres: ['psych-cumbia', 'dub', 'chicha'],
    bio: 'Psychedelic cumbia played through tape echo. Formed by two ex-sailors and a church organist on the hills of Cerro Alegre.',
    label: 'Niebla Discos',
  },
];

const RELEASES = [
  {
    id: 'sulphur-hours', artist: 'moth-cartography', title: 'Sulphur Hours', year: 2026, type: 'LP',
    hues: [350, 275], style: 0, price: 9, nyp: true, diggers: 41, fresh: 1,
    genres: ['ambient', 'field-recordings'], tags: ['tape', 'night', 'hypnotic'],
    desc: 'Four long pieces recorded between 2am and 5am in Abanotubani. Steam, water and a choir rehearsing two streets away.',
    tracks: [['Abanotubani, 2:14am', 642, 'Dm', 62], ['Steam Organ', 488, 'F', 70], ['Night Bus 61', 721, 'Am', 66], ['Choir Through a Wall', 534, 'Gm', 58]],
  },
  {
    id: 'lantern-tapes-vol2', artist: 'moth-cartography', title: 'Lantern Tapes Vol. 2', year: 2024, type: 'Tape',
    hues: [40, 330], style: 3, price: 7, nyp: false, diggers: 18, fresh: 7,
    genres: ['drone', 'ambient'], tags: ['tape', 'analog', 'hypnotic'],
    desc: 'Edition of 60 cassettes. Side B is a single 22-minute drone.',
    tracks: [['Kerosene', 312, 'Em', 60], ['Lantern I', 410, 'E', 55], ['Lantern II', 1320, 'Bm', 52]],
  },
  {
    id: 'herring-light', artist: 'saltwater-choir', title: 'Herring Light', year: 2025, type: 'LP',
    hues: [205, 265], style: 2, price: 10, nyp: false, diggers: 96, fresh: 3,
    genres: ['slowcore', 'dream-pop'], tags: ['winter', 'melancholic', 'live'],
    desc: 'Recorded across one dark February. Mostly first takes, the room heater audible on every song.',
    tracks: [['Grey Harbour', 301, 'D', 68], ['You Keep the Lamp On', 254, 'Bm', 72], ['Ferry Times', 343, 'G', 64], ['Salt in the Wool', 276, 'Em', 70], ['Four Hours of Daylight', 412, 'A', 60]],
  },
  {
    id: 'tascam-blossom', artist: 'hanami-static', title: 'Tascam Blossom', year: 2026, type: 'EP',
    hues: [330, 15], style: 1, price: 5, nyp: true, diggers: 12, fresh: 0,
    genres: ['shoegaze', 'noise-pop'], tags: ['bedroom', 'tape', 'euphoric'],
    desc: 'Five songs, eight tracks of tape, one very loud fuzz pedal.',
    tracks: [['Sakura Feedback', 214, 'E', 124], ['Nipponbashi', 188, 'C#m', 132], ['Recycle Shop Love', 233, 'A', 118], ['Pink Static', 251, 'F#m', 128], ['Last Train Loop', 302, 'B', 110]],
  },
  {
    id: 'yaba-sessions', artist: 'dusk-municipal', title: 'The Yaba Sessions', year: 2025, type: 'LP',
    hues: [28, 300], style: 0, price: 12, nyp: false, diggers: 73, fresh: 4,
    genres: ['spiritual-jazz', 'afro-jazz'], tags: ['live', 'hypnotic', 'raw'],
    desc: 'Two sides, two jams, one evening in August. Mixed straight to a stereo pair.',
    tracks: [['Side A: Ìmọ́lẹ̀ (Light)', 1104, 'Dm', 96], ['Side B: Harmattan Prayer', 1248, 'Fm', 88]],
  },
  {
    id: 'bureau-des-ombres', artist: 'velvet-bureau', title: 'Bureau des Ombres', year: 2024, type: 'LP',
    hues: [255, 345], style: 1, price: 9, nyp: false, diggers: 58, fresh: 8,
    genres: ['coldwave', 'minimal-synth'], tags: ['night', 'analog', 'melancholic'],
    desc: 'Nine songs for empty offices after hours.',
    tracks: [['Ombres', 224, 'Am', 118], ['Fax de minuit', 251, 'Em', 124], ['Les Néons', 198, 'Cm', 120], ['Ascenseur', 266, 'Gm', 112], ['Dernier métro', 289, 'Dm', 116]],
  },
  {
    id: 'compost-hymns', artist: 'pale-orchard', title: 'Compost Hymns', year: 2026, type: 'Tape',
    hues: [95, 30], style: 3, price: 6, nyp: true, diggers: 9, fresh: 2,
    genres: ['freak-folk', 'anti-folk'], tags: ['lo-fi', 'sunlit', 'raw'],
    desc: 'Recorded on the porch over three weekends. Neighbour\'s dog sings backing vocals on track 3.',
    tracks: [['Hymn for the Bin', 176, 'G', 96], ['Worm Gospel', 203, 'C', 88], ['Dog on the Chorus', 159, 'D', 104], ['Municipal Pick-up', 241, 'Em', 92]],
  },
  {
    id: 'mangwon-sunset', artist: 'ondo', title: 'Mangwon Sunset', year: 2025, type: 'EP',
    hues: [12, 285], style: 2, price: 7, nyp: false, diggers: 64, fresh: 5,
    genres: ['city-pop', 'neo-soul'], tags: ['sunlit', 'nostalgic', 'lush'],
    desc: 'Five songs for the walk from Mangwon market to the Han river.',
    tracks: [['망원 (Mangwon)', 233, 'Eb', 104], ['Riverside Drive', 248, 'Bb', 112], ['한강 밤 (Han River Night)', 271, 'Cm', 86], ['Cassette Love', 219, 'Ab', 98], ['Last Bus Home', 256, 'Fm', 82]],
  },
  {
    id: 'niebla-dub', artist: 'cerro-bruma', title: 'Niebla Dub', year: 2023, type: 'LP',
    hues: [170, 340], style: 0, price: 8, nyp: true, diggers: 27, fresh: 10,
    genres: ['psych-cumbia', 'dub'], tags: ['hazy', 'analog', 'tape'],
    desc: 'Cumbia rhythms dissolving into fog. Every echo is a real Roland Space Echo, slightly broken.',
    tracks: [['Cerro Alegre', 296, 'Am', 96], ['Niebla', 344, 'Em', 84], ['Ascensor Dub', 318, 'Dm', 78], ['Puerto Sin Barcos', 402, 'Gm', 92]],
  },
  {
    id: 'organ-for-sailors', artist: 'cerro-bruma', title: 'Órgano para Marineros', year: 2026, type: 'Single',
    hues: [190, 20], style: 2, price: 2, nyp: true, diggers: 6, fresh: 0,
    genres: ['psych-cumbia', 'chicha'], tags: ['hazy', 'live'],
    desc: 'A new single recorded in the church where our organist plays on Sundays.',
    tracks: [['Órgano para Marineros', 287, 'F', 100], ['Órgano (dub)', 301, 'F', 100]],
  },
];

const USERS = {
  rin: { name: 'rin', handle: '@rin.digs', hues: [300, 20], initials: 'R', role: 'Wiki editor · 214 edits' },
  tomas: { name: 'Tomás', handle: '@tomas_vinilo', hues: [180, 330], initials: 'T', role: 'Crate digger' },
  ama: { name: 'Ama K.', handle: '@ama.k', hues: [40, 280], initials: 'A', role: 'Lagos live archivist' },
  juno: { name: 'juno', handle: '@juno.tapes', hues: [220, 350], initials: 'J', role: 'Cassette collector' },
  mika: { name: 'Mika', handle: '@mika_kissa', hues: [340, 260], initials: 'M', role: 'Osaka · record café' },
};

// Feed posts. author: { artist: id } or { user: key }
const POSTS = [
  {
    id: 'p1', artist: 'moth-cartography', time: '2h', kind: 'release', release: 'sulphur-hours',
    text: 'Sulphur Hours is out. Four pieces, all recorded between 2 and 5am around the baths in Abanotubani.\nThe tape run (40 copies) ships from Tbilisi next week. Thank you for listening slowly.',
  },
  {
    id: 'p2', user: 'rin', time: '5h', kind: 'wiki', about: 'moth-cartography',
    text: 'Added a "Recording locations" section to the Moth Cartography wiki, with a map of every bath, bus line and courtyard mentioned in the track titles. Corrections welcome.',
  },
  {
    id: 'p3', artist: 'dusk-municipal', time: '9h', kind: 'photo', hues: [28, 300],
    caption: 'Yaba · rehearsal room · 23:40',
    text: 'Last night ran three hours over. Somewhere in the middle of it there is a new record.',
  },
  {
    id: 'p4', user: 'mika', time: '1d', kind: 'release', release: 'tascam-blossom', about: 'hanami-static',
    text: 'Found this through a flyer in our café bathroom. Kiyo recorded the whole thing on a Tascam 488 from a recycle shop two streets from us. Twelve people have dug it so far. Be the thirteenth.',
  },
  {
    id: 'p5', user: 'ama', time: '1d', kind: 'link', about: 'dusk-municipal',
    link: { title: 'Full 2024 set at Freedom Park (fan recording)', domain: 'archive.org', ico: 'archive' },
    text: 'Uploaded my soundboard recording of Dusk Municipal at Freedom Park last year, with the band\'s blessing. Linked it on their Rubato page too.',
  },
  {
    id: 'p6', artist: 'velvet-bureau', time: '2d', kind: 'merch', about: 'velvet-bureau',
    text: 'Second pressing of Bureau des Ombres on smoke-grey vinyl. 150 copies, sold direct from our own shop. Rubato links straight to it, no middleman fee.',
  },
  {
    id: 'p7', user: 'tomas', time: '3d', kind: 'release', release: 'niebla-dub', about: 'cerro-bruma',
    text: 'If you like your cumbia slowed down and drowned in echo, start here. Then go listen to the new single, recorded in an actual church.',
  },
  {
    id: 'p8', artist: 'ondo', time: '4d', kind: 'note', about: 'ondo',
    text: '망원 시장에서 한강까지 걸어가는 15분짜리 플레이리스트를 만들었어요. A 15-minute walk from Mangwon market to the river: our crate is on our page now.',
  },
  {
    id: 'p9', user: 'juno', time: '5d', kind: 'release', release: 'compost-hymns', about: 'pale-orchard',
    text: 'Nine people have this tape. The dog on track 3 deserves a writing credit.',
  },
];

// Fan-written wiki pages
const WIKI = {
  'moth-cartography': {
    sections: [
      ['Overview', 'Moth Cartography is the recording name of Tbilisi-based sound recordist <b>Nino Abashidze</b>. The project began in 2019 as a way to "map the city by ear at night" and has since grown into a catalogue of long-form tape pieces.'],
      ['Sound', 'Pieces usually start from a single field recording (sulphur bath vents, the night bus, rehearsing choirs) that is slowed, looped on cassette and layered with a detuned Soviet-era Vermona organ. Often filed under <a href="#/dig/genre/drone">drone</a> and <a href="#/dig/genre/field-recordings">field recordings</a>, though Abashidze cites Georgian polyphony as the bigger influence.'],
      ['Recording locations', 'Abanotubani bath district · Night bus route 61 · A courtyard on Kote Afkhazi street · The choir hall of a school in Sololaki (heard through the wall on "Choir Through a Wall").'],
      ['Trivia', 'Every cassette J-card is hand-stamped with a moth the artist carves from an eraser. The Lantern Tapes series is numbered, but volume 1 was never released.'],
    ],
    facts: [['Real name', 'Nino Abashidze'], ['Active', '2019 – present'], ['Based in', 'Tbilisi, GE'], ['Gear', 'Tascam DR-40, Vermona organ, Walkman WM-D6C'], ['Labels', 'Lantern Tapes (own)']],
    revs: [['rin', 'Added "Recording locations"', '5h ago'], ['juno', 'Fixed tape edition sizes', '3d ago'], ['Moth Cartography', 'Artist confirmed gear list', '1w ago'], ['tomas', 'Created page', 'Mar 2025']],
  },
};

function wikiFor(artist) {
  if (WIKI[artist.id]) return WIKI[artist.id];
  return {
    sections: [
      ['Overview', artist.bio],
      ['Sound', 'Usually filed under ' + artist.genres.map(g => '<a href="#/dig/genre/' + g + '">' + GENRE[g].name + '</a>').join(', ') + '. This section needs a fan who knows the records well. Press <b>Edit</b> to start it.'],
      ['Trivia', 'Nothing here yet.'],
    ],
    facts: [['Active', artist.since + ' – present'], ['Based in', artist.loc], ['Label', artist.label]],
    revs: [['rin', 'Created page from artist bio', '2w ago']],
  };
}

function linksFor(artist) {
  const s = artist.id.replace(/-/g, '');
  const base = [
    { label: 'Official site', domain: s + '.com', ico: 'globe', kind: 'official' },
    { label: 'Bandcamp', domain: s + '.bandcamp.com', ico: 'disc', kind: 'official' },
    { label: 'Instagram', domain: 'instagram.com/' + s, ico: 'camera', kind: 'official' },
    { label: 'Label page', domain: (artist.label.toLowerCase().replace(/[^a-z]/g, '') || 'label') + '.net', ico: 'tag', kind: 'official' },
    { label: 'Tour dates', domain: 'songkick.com', ico: 'calendar', kind: 'official' },
  ];
  const fan = {
    'moth-cartography': [{ label: 'Interview, Night Map zine #4', domain: 'nightmapzine.org', ico: 'archive', kind: 'fan', by: 'rin' }],
    'dusk-municipal': [{ label: 'Freedom Park 2024 (soundboard)', domain: 'archive.org', ico: 'archive', kind: 'fan', by: 'ama' }],
    'hanami-static': [{ label: 'Flyer scan & café gig photos', domain: 'mika-kissa.jp', ico: 'archive', kind: 'fan', by: 'mika' }],
  }[artist.id] || [];
  return base.concat(fan);
}

function merchFor(artist) {
  const [a, b] = artist.hues;
  return [
    { name: 'Vinyl LP', price: 24, store: 'Bandcamp', obj: 'vinyl', hues: [a, b] },
    { name: 'Cassette (ltd.)', price: 9, store: 'Own shop', obj: 'tape', hues: [b, a] },
    { name: 'Tour shirt', price: 22, store: 'Big Cartel', obj: 'shirt', hues: [a, a + 40] },
    { name: 'Risograph print', price: 14, store: 'Own shop', obj: 'print', hues: [b, b + 60] },
  ];
}

// Fan crates (curated lists)
const CRATES = [
  { id: 'c1', title: 'Night-bus listening', by: 'rin', releases: ['sulphur-hours', 'herring-light', 'bureau-des-ombres'], note: 'For the last ride home.', link: '#/dig/mood/night' },
  { id: 'c2', title: 'Tape echo & salt air', by: 'tomas', releases: ['niebla-dub', 'organ-for-sailors', 'compost-hymns'], note: 'Port towns, broken machines.', link: '#/dig/genre/dub' },
  { id: 'c3', title: 'Under 20 diggers', by: 'juno', releases: ['tascam-blossom', 'compost-hymns', 'lantern-tapes-vol2'], note: 'Barely anyone has found these yet.', link: '#/dig' },
];
