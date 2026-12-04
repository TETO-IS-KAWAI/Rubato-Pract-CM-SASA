/* rubato prototype: a no-build, hash-routed single page app. */
(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // State (persisted to localStorage where it makes sense)
  // ---------------------------------------------------------------------------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('rubato-' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('rubato-' + k, JSON.stringify(v)); } catch { /* Keep the in-memory preference. */ } },
  };

  const emptyFilter = () => ({ fams: [], genres: [], moods: [], textures: [], keys: [], keyMode: 'compatible', bpm: null, half: true });
  const PAGE = 36;

  const state = {
    saved: new Set(store.get('saved', [])),
    following: new Set(store.get('following', ['moth-cartography'])),
    trail: store.get('trail', []),
    listens: store.get('listens', []),
    playlists: store.get('playlists', []),
    queue: null,
    wikiEdits: store.get('wiki', {}),
    fanLinks: store.get('fanlinks', {}),
    myPosts: store.get('posts', []),
    savedPosts: new Set(store.get('savedposts', [])),
    f: emptyFilter(),
    digMode: store.get('digmode', 'simple'),
    fineTab: 'tree',
    gq: '',
    limit: PAGE,
    collection: store.get('collection', 'published') === 'demo' ? 'demo' : 'published',
    sort: 'deep',
    shuffleSeed: 0,
    feedFilter: 'all',
    wikiEditing: false,
    lyricEdits: store.get('lyrics', {}),
    lyricEditing: false,
    npOpen: window.innerWidth > 1280 && store.get('np', true),
    libTab: store.get('libtab', 'artists'),
    player: { rid: null, idx: 0, pos: 0, playing: false },
    streamingRecord: null,
  };

  const { translate: ui, searchText } = rubatoLocale;
  const byId = (arr, id) => arr.find(x => x.id === id);
  const aliases = { Parannoul: '파란노을', Jambinai: '잠비나이', KIRARA: '키라라', LEENALCHI: '이날치',
    'Asian Glow': '아시안 글로우', 'Balming Tiger': '바밍타이거 바밍 타이거', 'Mudd the student': '머드 더 스튜던트',
    'Omega Sapien': '오메가 사피엔', Madvillain: '매드빌런 매드빌레인', Slowdive: '슬로다이브',
    'Aphex Twin': '에이펙스 트윈', 'Boards of Canada': '보즈 오브 캐나다', Burial: '베리얼',
    'Beach House': '비치 하우스', Mitski: '미츠키', Thundercat: '썬더캣', 'Big Thief': '빅 시프 빅시프' };
  const publishedArtists = new Map();
  const publishedCounts = new Map();
  const published = publishedRecords.map(record => {
    const name = record.artist;
    const id = 'artist-' + slug(name);
    const sourceId = record.spotify || record.bandcamp;
    const hues = [FAMILY[GENRE[record.genres[0]].family].hue, Math.floor(hash01(sourceId) * 360)];
    if (!publishedArtists.has(id)) publishedArtists.set(id, {
      id, name, aliases: record.aliases || aliases[name] || '', published: true, genres: [], hues, loc: '',
      initials: name.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()
    });
    const a = publishedArtists.get(id);
    for (const genre of record.genres) {
      if (!a.genres.includes(genre)) a.genres.push(genre);
      publishedCounts.set(genre, (publishedCounts.get(genre) || 0) + 1);
    }
    return { ...record, id: (record.spotify ? 'sp-' : 'bc-') + sourceId, artist: id, hues,
      style: record.spotify ? Math.floor(hash01(sourceId) * 4) : +record.bandcamp % 4,
      year: record.date.slice(0, 4), type: 'Release', tags: record.tags || [] };
  });
  const catalogs = {
    published: { artists: [...publishedArtists.values()], releases: published },
    demo: { artists: ARTISTS, releases: RELEASES },
  };
  const catalog = () => catalogs[state.collection];
  const artistById = new Map([...catalogs.published.artists, ...ARTISTS].map(a => [a.id, a]));
  const artistOf = r => artistById.get(r.artist);
  const releasesOf = aid => catalog().releases.filter(r => r.artist === aid);
  const inPublished = () => state.collection === 'published';
  const demoGenres = GENRES.filter(g => !g.publishedOnly);
  const availableGenres = () => inPublished() ? GENRES.filter(g => publishedCounts.has(g.id)) : demoGenres;
  const $ = sel => document.querySelector(sel);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const genreHref = g => '#/dig/genre/' + g;
  const moodHref = m => '#/dig/mood/' + encodeURIComponent(m);
  const genreLink = (g, cls = 'tag', collection) => GENRE[g] ? `<a class="${cls}" href="${collection === 'published' ? '#/dig/published-genre/' + g : genreHref(g)}">${esc(ui(GENRE[g].name))}</a>` : '';
  const keyId = k => k.r + '-' + k.m;
  const keyFromId = s => { const [r, m] = s.split('-'); return { r: +r, m }; };
  const famDot = h => `<i class="dot" style="--h:${h}"></i>`;
  const relHref = r => '#/release/' + r.id;
  const trackHref = (r, i) => '#/track/' + r.id + '/' + i;
  const totalTime = r => r.tracks.reduce((s, t) => s + t[1], 0);
  const bpmRange = r => { const b = r.tracks.map(t => t[3]); const lo = Math.min(...b), hi = Math.max(...b); return lo === hi ? lo + '' : lo + '–' + hi; };
  const lyricsFor = (r, i) => state.lyricEdits[r.id + ':' + i] || trackInfo(r, i).lyrics;
  const isNow = (r, i) => state.player.rid === r.id && (i == null || state.player.idx === i);

  // ---------------------------------------------------------------------------
  // Release artwork and artist portraits
  // ---------------------------------------------------------------------------
  function artBg(hues, style) {
    const [a, b] = hues;
    switch (style % 4) {
      case 1: return `repeating-linear-gradient(${a % 180}deg, hsl(${a} 55% 46%) 0 9px, hsl(${b} 38% 16%) 9px 22px)`;
      case 2: return `radial-gradient(circle at 30% 60%, hsl(${b} 55% 72%) 0 9%, transparent 9.5%), linear-gradient(180deg, hsl(${a} 48% 50%) 0 60%, hsl(${b} 30% 18%) 60% 100%)`;
      case 3: return `repeating-radial-gradient(circle at 50% 115%, hsl(${a} 52% 48%) 0 12px, hsl(${b} 40% 18%) 12px 26px)`;
      default: return `radial-gradient(circle at 64% 42%, hsl(${a} 55% 56%) 0 27%, transparent 27.5%), hsl(${b} 28% 17%)`;
    }
  }

  // Browsers can produce different fixtures from the demo generator's seeded sort.
  // Keep known releases on their original tile and use vacant tiles for other IDs.
  const releaseSleeves = new Map(sleeveSlots);
  const occupied = new Set([...RELEASES, ...published].map(r => sleeveSlots.get(r.id)));
  let nextSleeve = 0;
  for (const r of RELEASES) {
    if (releaseSleeves.has(r.id)) continue;
    while (occupied.has(nextSleeve)) nextSleeve++;
    const capacity = 36 * Math.ceil(sleeveSlots.size / 36);
    releaseSleeves.set(r.id, nextSleeve++ % capacity);
  }
  const artworkUrl = r => r.coverUrl || (r.artwork && `https://f4.bcbits.com/img/a${r.artwork}_2.jpg`);
  const cover = (r, label = true) => {
    const url = artworkUrl(r);
    const slot = releaseSleeves.get(r.id);
    let background = artBg(r.hues, r.style);
    if (url) background = `url("${esc(url)}") center / cover, ${background}`;
    else if (slot !== undefined) {
      const sheet = Math.floor(slot / 36) + 1;
      const col = slot % 6, row = Math.floor(slot / 6) % 6;
      background = `url("images/covers/sleeves-${sheet}.webp") ${col * 20}% ${row * 20}% / 600% 600% no-repeat, ${background}`;
    }
    const alternate = r.source && !url && slot !== undefined;
    return `<div class="cover" style='background:${background}'${alternate ? ` title="${ui('Rubato alternate artwork')}"` : ''}>
      ${r.source && !url && slot === undefined ? `<span class="sleeve-name">${esc(artistOf(r).name)}<strong>${esc(r.title)}</strong></span>` : ''}
      ${label ? `<span class="cover-label">${esc(ui(r.type))} · ${r.year}</span>` : ''}</div>`;
  };

  // The four local contact sheets each contain a 6×6 grid of fictional artists.
  const demoPortraits = new Map(ARTISTS.map((artist, index) => [artist, index % 144]));
  function portraitStyle(artist) {
    const index = demoPortraits.get(artist);
    if (index === undefined) return '';
    const sheet = 'abcd'[Math.floor(index / 36)];
    const tile = index % 36;
    return `background-image:url('images/artists/${sheet}.webp');background-size:600% 600%;background-position:${(tile % 6) * 20}% ${Math.floor(tile / 6) * 20}%;`;
  }
  function avatar(who, cls = '') {
    const photo = portraitStyle(who);
    if (photo) return `<div class="avatar photo ${cls}" style="${photo}" aria-hidden="true"></div>`;
    return `<div class="avatar ${cls}" style="background:${artBg(who.hues, 0)}">${esc(who.initials)}</div>`;
  }

  // ---------------------------------------------------------------------------
  // Dig trail: every artist / genre you move through is breadcrumbed
  // ---------------------------------------------------------------------------
  function pushTrail(kind, label, href) {
    const last = state.trail[state.trail.length - 1];
    if (last && last.href === href && last.collection === state.collection) return;
    state.trail = state.trail.filter(t => t.href !== href || (t.collection && t.collection !== state.collection));
    state.trail.push({ kind, label, href, collection: state.collection });
    state.trail = state.trail.slice(-8);
    store.set('trail', state.trail);
  }

  // ---------------------------------------------------------------------------
  // Filtering
  // ---------------------------------------------------------------------------
  const hasTrackFilter = () => state.f.keys.length > 0 || !!state.f.bpm;
  const filterCount = () => { const f = state.f; return f.fams.length + f.genres.length + f.moods.length + f.textures.length + f.keys.length + (f.bpm ? 1 : 0); };

  function trackOk(t) {
    const f = state.f;
    if (f.keys.length) {
      const k = parseKey(t[2]);
      const ok = f.keys.some(s => {
        const q = keyFromId(s);
        return f.keyMode === 'exact' ? (q.r === k.r && q.m === k.m) : keysCompatible(q, k);
      });
      if (!ok) return false;
    }
    if (f.bpm) {
      const [lo, hi] = f.bpm, b = t[3];
      const inR = x => x >= lo && x <= hi;
      if (!(inR(b) || (f.half && (inR(b * 2) || inR(b / 2))))) return false;
    }
    return true;
  }

  // returns indexes of matching tracks, or null when the release is filtered out
  function matchRelease(r) {
    const f = state.f;
    if (f.fams.length || f.genres.length) {
      if (!r.genres.some(g => f.genres.includes(g) || (GENRE[g] && f.fams.includes(GENRE[g].family)))) return null;
    }
    if (f.moods.length && !f.moods.some(m => r.tags.includes(m))) return null;
    if (f.textures.length && !f.textures.some(m => r.tags.includes(m))) return null;
    const hits = [];
    r.tracks.forEach((t, i) => { if (trackOk(t)) hits.push(i); });
    return hits.length ? hits : null;
  }

  function seededShuffle(arr, seed) {
    const out = arr.slice();
    let s = seed * 9301 + 49297;
    for (let i = out.length - 1; i > 0; i--) {
      s = (s * 9301 + 49297) % 233280;
      const j = Math.floor((s / 233280) * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function digResults() {
    let list = [];
    catalog().releases.forEach(r => { const hits = matchRelease(r); if (hits) list.push({ r, hits }); });
    if (inPublished()) {
      if (state.sort === 'fresh') return list.sort((a, b) => b.r.date.localeCompare(a.r.date));
      return seededShuffle(list, state.sort === 'random' ? state.shuffleSeed + 1 : 34);
    }
    if (state.sort === 'deep') list.sort((a, b) => a.r.diggers - b.r.diggers);
    else if (state.sort === 'fresh') list.sort((a, b) => a.r.fresh - b.r.fresh);
    else if (state.sort === 'tempo') list.sort((a, b) => a.r.tracks[a.hits[0]][3] - b.r.tracks[b.hits[0]][3]);
    else list = seededShuffle(list, state.shuffleSeed + 1);
    return list;
  }

  function toggleIn(key, v) {
    const arr = state.f[key];
    const i = arr.indexOf(v);
    if (i >= 0) arr.splice(i, 1); else arr.push(v);
    state.limit = PAGE;
    return i < 0;
  }

  function leaveDigSubroute() {
    if (/^#\/dig\/.+/.test(location.hash)) { history.replaceState(null, '', '#/dig'); lastRoute = '#/dig'; }
  }

  // ---------------------------------------------------------------------------
  // Components
  // ---------------------------------------------------------------------------
  function releaseCard(r, hits) {
    const a = artistOf(r);
    if (r.source) {
      const saved = state.saved.has(r.id);
      return `<article class="card">
        <a href="${relHref(r)}" aria-label="${esc(r.title)}">${cover(r, false)}</a>
        <button class="card-save ${saved ? 'on' : ''}" data-action="save" data-id="${r.id}" aria-pressed="${saved}" aria-label="${ui("Save to crate")}">${ic(saved ? 'heart-fill' : 'heart')}</button>
        <h3 class="card-title"><a href="${relHref(r)}">${esc(r.title)}</a></h3>
        <div class="card-sub"><a href="#/artist/${a.id}">${esc(a.name)}</a></div>
        <div class="card-meta">${genreLink(r.genres[0], 'tag', 'published')}<span>·</span><span>${r.year}</span></div>
      </article>`;
    }
    const ti = hits ? hits[0] : 0;
    const t = r.tracks[ti];
    const k = parseKey(t[2]);
    const playing = isNow(r) && state.player.playing;
    return `
      <article class="card">
        <a href="${relHref(r)}" aria-label="${esc(r.title)}">${cover(r)}</a>
        <button class="card-save ${state.saved.has(r.id) ? 'on' : ''}" data-action="save" data-id="${r.id}" aria-label="${ui("Save to crate")}">${ic(state.saved.has(r.id) ? 'heart-fill' : 'heart')}</button>
        <button class="card-play ${playing ? 'playing' : ''}" data-action="play-release" data-id="${r.id}" data-i="${ti}" aria-label="${ui(playing ? 'Pause' : 'Play')}">${ic(playing ? 'pause' : 'play')}</button>
        <h3 class="card-title"><a href="${relHref(r)}">${esc(r.title)}</a></h3>
        <div class="card-sub"><a href="#/artist/${a.id}">${esc(a.name)}</a></div>
        <div class="card-meta">${genreLink(r.genres[0])}<span>·</span><span>${ui('dug by {0}', r.diggers)}</span></div>
        <div class="card-kb" title="${hasTrackFilter() ? ui('First matching track: {0}', esc(t[0])) : esc(t[0])}">
          ${hits && hasTrackFilter() ? `<span class="hit">${ui('{0}/{1} match', hits.length, r.tracks.length)}</span>` : ''}
          <span>${keyName(k)}</span><span class="cam">${camelotStr(k)}</span><span>${t[3]} BPM</span>
        </div>
      </article>`;
  }

  function postAuthor(p) {
    if (p.artist) {
      const a = byId(ARTISTS, p.artist);
      return { name: a.name, sub: a.loc, href: '#/artist/' + a.id, who: a, badge: `<span class="badge artist">${ui("Artist")}</span>` };
    }
    if (p.user === 'me') return { name: ui('you'), sub: '@you', href: '#/crate', who: { hues: [340, 270], initials: 'Y' }, badge: `<span class="badge fan">${ui("Fan")}</span>` };
    const u = USERS[p.user];
    return { name: u.name, sub: u.handle, href: '#/feed', who: u, badge: `<span class="badge fan">${ui("Fan")}</span>` };
  }

  function postHTML(p) {
    const au = postAuthor(p);
    let media = '';
    if (p.kind === 'release' && p.release) {
      const r = byId(RELEASES, p.release), a = artistOf(r);
      const playing = isNow(r) && state.player.playing;
      media = `
        <div class="post-media">
          <a href="${relHref(r)}" aria-label="${esc(r.title)}">${cover(r, false)}</a>
          <div class="post-media-info"><a href="${relHref(r)}"><b>${esc(r.title)}</b></a><span>${esc(a.name)} · ${ui(r.type)} · ${ui('{0} tracks', r.tracks.length)} · ${esc(ui(GENRE[r.genres[0]].name))}</span></div>
          <button class="play-round" data-action="play-release" data-id="${r.id}" aria-label="${ui(playing ? 'Pause' : 'Play')}">${ic(playing ? 'pause' : 'play')}</button>
        </div>`;
    } else if (p.kind === 'photo') {
      media = `<div class="post-photo" style="background:${artBg(p.hues, 0)}"><span class="caption">${esc(p.caption)}</span></div>`;
    } else if (p.kind === 'link' && p.link) {
      media = `<a class="link-card" href="#/artist/${p.about}/links"><div class="link-ico">${ic(p.link.ico)}</div><div><b>${esc(p.link.title)}</b><span>${esc(p.link.domain)}</span></div></a>`;
    } else if (p.kind === 'merch') {
      const a = byId(ARTISTS, p.about);
      media = `<a class="link-card" href="#/artist/${a.id}/links"><div class="link-ico">${ic('bag')}</div><div><b>Smoke-grey vinyl · €24</b><span>${ui('Sold by {0} · direct from artist', esc(a.name))}</span></div></a>`;
    } else if (p.kind === 'wiki') {
      const a = byId(ARTISTS, p.about);
      media = `<a class="link-card" href="#/artist/${a.id}/wiki"><div class="link-ico">${ic('doc')}</div><div><b>${esc(a.name)} — ${ui("Wiki")}</b><span>${ui('Community-written')} · ${ui('{0} revisions', wikiFor(a).revs.length)}</span></div></a>`;
    }
    const aboutArtist = p.about && !p.artist ? artistById.get(p.about) : null;
    return `
      <article class="post">
        <div class="post-head">
          <a href="${au.href}" aria-label="${esc(au.name)}">${avatar(au.who)}</a>
          <div class="post-who">
            <b><a href="${au.href}">${esc(au.name)}</a> ${au.badge}</b>
            <span>${esc(au.sub)} · <span class="caps">${esc(p.time)}</span>${aboutArtist ? ` · on <a href="#/artist/${aboutArtist.id}">${esc(aboutArtist.name)}</a>` : ''}</span>
          </div>
        </div>
        <p class="post-body">${esc(p.text)}</p>
        ${media}
        <div class="post-actions">
          <button data-action="save-post" data-id="${p.id}" class="${state.savedPosts.has(p.id) ? 'on' : ''}">${ic(state.savedPosts.has(p.id) ? 'bookmark-fill' : 'bookmark')}${ui(state.savedPosts.has(p.id) ? 'Saved' : 'Save')}</button>
          <button data-action="toast" data-msg="Replies are not part of the prototype">${ic('reply')}${ui("Reply")}</button>
          ${p.about || p.artist ? `<button data-action="go" data-href="#/artist/${p.about || p.artist}">${ic('user')}${ui("Artist")}</button>` : ''}
        </div>
      </article>`;
  }

  // ---------------------------------------------------------------------------
  // Dig: simple mode
  // ---------------------------------------------------------------------------
  const chipToggle = (k, v, label, extra = '') => {
    const on = state.f[k].includes(v);
    return `<button class="chip ${on ? 'on' : ''}" data-action="f-toggle" data-k="${k}" data-v="${esc(v)}">${extra}${esc(ui(label))}${on ? ic('close', 'x') : ''}</button>`;
  };

  function simplePanel() {
    if (inPublished()) {
      const scenes = new Set([...state.f.fams, ...state.f.genres.map(id => GENRE[id].family)]);
      const genres = availableGenres().filter(g => scenes.has(g.family));
      return `<p class="tag-group-label">${ui("Scene")}</p>
        <div class="chip-row">${FAMILIES.map(f => chipToggle('fams', f.id, f.name, famDot(f.hue))).join('')}</div>
        ${genres.length ? `<p class="tag-group-label">${ui("Genres")}</p><div class="chip-row">${genres.map(g => chipToggle('genres', g.id, g.name)).join('')}</div>` : ''}
        <button class="fine-hint" data-action="dig-mode" data-mode="fine">${ui('Browse {0} genres', publishedCounts.size)} ${ic('right')}</button>`;
    }
    return `
      <p class="tag-group-label">${ui("Scene")}</p>
      <div class="chip-row">${FAMILIES.map(f => chipToggle('fams', f.id, f.name, famDot(f.hue))).join('')}</div>
      <p class="tag-group-label">${ui("Mood")}</p>
      <div class="chip-row">${MOODS.map(m => chipToggle('moods', m, m)).join('')}</div>
      <p class="tag-group-label">${ui("Texture")}</p>
      <div class="chip-row">${TEXTURES.map(m => chipToggle('textures', m, m)).join('')}</div>
      <button class="fine-hint" data-action="dig-mode" data-mode="fine">${ui('More filters: {0} genres, key and BPM', demoGenres.length)} ${ic('right')}</button>`;
  }

  // ---------------------------------------------------------------------------
  // Dig: fine-tune mode
  // ---------------------------------------------------------------------------
  function genreTree() {
    const q = state.gq.trim().toLowerCase();
    return `
      <div class="gsearch">
        <span class="search-ico">${ic('search')}</span>
        <input id="genre-q" type="search" value="${esc(state.gq)}" placeholder="${ui('Search {0} genres', availableGenres().length)}" autocomplete="off" />
      </div>
      <div class="gtree" id="gtree">
        ${FAMILIES.map(f => {
          const famOn = state.f.fams.includes(f.id);
          const genres = inPublished() ? f.genres.filter(g => publishedCounts.has(g)) : f.demoGenres;
          const vis = genres.filter(g => !q || searchText(GENRE[g].name).toLowerCase().includes(q)).length;
          return `
          <section class="gblock ${vis ? '' : 'hidden'}" data-fam="${f.id}">
            <header>
              <button class="gfam ${famOn ? 'on' : ''}" data-action="f-toggle" data-k="fams" data-v="${f.id}" title="${ui("Select the whole scene")}">${famDot(f.hue)}${esc(ui(f.name))}</button>
              <span class="gcount">${genres.length}</span>
            </header>
            <div class="gchips">
              ${genres.map(g => {
                const G = GENRE[g];
                const on = state.f.genres.includes(g) || famOn;
                const hide = q && !searchText(G.name).toLowerCase().includes(q);
                return `<button class="gchip ${on ? 'on' : ''} ${hide ? 'hidden' : ''}" style="--h:${f.hue}" data-name="${esc(searchText(G.name).toLowerCase())}" data-action="f-toggle" data-k="genres" data-v="${g}" title="${esc(ui(G.name))}">${esc(ui(G.name))}<small>${inPublished() ? publishedCounts.get(g) : G.count}</small></button>`;
              }).join('')}
            </div>
          </section>`;
        }).join('')}
      </div>`;
  }

  // Genre map: labels placed by organic↔electronic (x) and calm↔dense (y), then relaxed so they don't overlap.
  const MAP_W = 1600, MAP_H = 1000;
  let mapCache = null;
  function mapLayout() {
    if (mapCache) return mapCache;
    const measure = document.createElement('canvas').getContext('2d');
    const family = getComputedStyle(document.body).fontFamily;
    const nodes = availableGenres().map(g => {
      const count = inPublished() ? publishedCounts.get(g.id) : g.count;
      const fs = 11 + Math.min(count, 4) * 1.4 + (g.root ? 2 : 0);
      if (measure) measure.font = `600 ${fs}px ${family}`;
      const width = measure ? measure.measureText(ui(g.name)).width : ui(g.name).length * fs;
      return { g, fs, x: 40 + g.x * (MAP_W - 80), y: 30 + (1 - g.y) * (MAP_H - 60), w: width + 12, h: fs + 8 };
    });
    for (let it = 0; it < 90; it++) {
      let moved = false;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j];
          const ox = (a.w + b.w) / 2 - Math.abs(a.x - b.x);
          const oy = (a.h + b.h) / 2 - Math.abs(a.y - b.y);
          if (ox > 0 && oy > 0) {
            moved = true;
            if (oy < ox) { const d = (oy / 2 + .5) * (a.y < b.y ? -1 : 1); a.y += d; b.y -= d; }
            else { const d = (ox / 2 + .5) * (a.x < b.x ? -1 : 1); a.x += d; b.x -= d; }
          }
        }
      }
      nodes.forEach(n => {
        n.x = Math.min(MAP_W - n.w / 2 - 6, Math.max(n.w / 2 + 6, n.x));
        n.y = Math.min(MAP_H - n.h / 2 - 6, Math.max(n.h / 2 + 6, n.y));
      });
      if (!moved) break;
    }
    mapCache = nodes;
    return nodes;
  }

  function genreMap() {
    const nodes = mapLayout();
    return `
      <div class="gmap-wrap">
        <div class="gmap" id="gmap">
          <div class="gmap-canvas" style="width:${MAP_W}px;height:${MAP_H}px">
            ${FAMILIES.map(f => `<span class="gmap-fam" style="left:${40 + f.c[0] * (MAP_W - 80)}px;top:${30 + (1 - f.c[1]) * (MAP_H - 60)}px;--h:${f.hue}">${esc(ui(f.name))}</span>`).join('')}
            ${nodes.map(n => {
              const G = n.g, h = FAMILY[G.family].hue;
              const on = state.f.genres.includes(G.id) || state.f.fams.includes(G.family);
              return `<button class="gl ${on ? 'on' : ''}" style="left:${n.x.toFixed(1)}px;top:${n.y.toFixed(1)}px;font-size:${n.fs.toFixed(1)}px;--h:${h}" data-action="f-toggle" data-k="genres" data-v="${G.id}" title="${esc(ui(G.name))} · ${ui('{0} releases', inPublished() ? publishedCounts.get(G.id) : G.count)}">${esc(ui(G.name))}</button>`;
            }).join('')}
          </div>
        </div>
        <div class="gmap-axis x"><span>${ui("Acoustic")}</span><span>${ui("Electronic")}</span></div>
        <div class="gmap-axis y"><span>${ui("Dense")}</span><span>${ui("Calm")}</span></div>
      </div>
      <p class="note">${ui("Scroll or drag around the map. Click any genre to add it to your dig. Bigger labels have more music behind them.")}</p>`;
  }

  const FIFTHS = Array.from({ length: 12 }, (_, i) => (i * 7) % 12);
  const BPM_PRESETS = [['Any', null], ['Slow 60–90', [60, 90]], ['Boom bap 85–100', [85, 100]], ['House 118–130', [118, 130]], ['Garage 130–138', [130, 138]], ['Trap / Drill 138–150', [138, 150]], ['DnB 165–178', [165, 178]], ['Core 180+', [180, 250]]];

  function keyTempo() {
    const f = state.f;
    const keyBtn = k => {
      const id = keyId(k), on = f.keys.includes(id);
      const near = !on && f.keyMode === 'compatible' && f.keys.some(s => keysCompatible(keyFromId(s), k));
      return `<button class="kbtn ${on ? 'on' : ''} ${near ? 'near' : ''}" data-action="f-toggle" data-k="keys" data-v="${id}"><b>${keyName(k)}</b><small>${camelotStr(k)}</small></button>`;
    };
    const [lo, hi] = f.bpm || [50, 250];
    return `
      <div class="kt">
        <div>
          <div class="kt-head">
            <h4>${ui("Key")}</h4>
            <div class="seg seg-sm" data-selection="key-mode">
              <button class="${f.keyMode === 'exact' ? 'on' : ''}" data-action="key-mode" data-m="exact">${ui("Exact")}</button>
              <button class="${f.keyMode === 'compatible' ? 'on' : ''}" data-action="key-mode" data-m="compatible">${ui("+ Harmonic neighbours")}</button>
            </div>
          </div>
          <p class="kt-row-label">${ui("Major")}</p>
          <div class="keygrid">${FIFTHS.map(r => keyBtn({ r, m: 'maj' })).join('')}</div>
          <p class="kt-row-label">${ui("Minor")}</p>
          <div class="keygrid">${FIFTHS.map(p => keyBtn({ r: (p + 9) % 12, m: 'min' })).join('')}</div>
          <p class="note">${ui("Ordered around the circle of fifths, with Camelot codes for DJs. “Harmonic neighbours” also finds keys that mix cleanly (±1 on the wheel, or relative major / minor).")}</p>
        </div>
        <div>
          <div class="kt-head">
            <h4>${ui("Tempo")}</h4>
            <b class="bpm-read" id="bpm-read">${f.bpm ? lo + '–' + hi + ' BPM' : ui('Any BPM')}</b>
          </div>
          <div class="range2">
            <div class="range2-track"><div class="range2-fill" id="bpm-fill" style="left:${(lo - 50) / 2}%;right:${(250 - hi) / 2}%"></div></div>
            <input type="range" min="50" max="250" step="1" value="${lo}" data-range="lo" aria-label="${ui("Minimum BPM")}" />
            <input type="range" min="50" max="250" step="1" value="${hi}" data-range="hi" aria-label="${ui("Maximum BPM")}" />
          </div>
          <div class="range2-scale"><span>50</span><span>100</span><span>150</span><span>200</span><span>250</span></div>
          <div class="chip-row" style="margin-top:14px">
            ${BPM_PRESETS.map(([l, v]) => `<button class="chip ${JSON.stringify(f.bpm) === JSON.stringify(v) ? 'on' : ''}" data-action="bpm-preset" data-v='${JSON.stringify(v)}'>${ui(l)}</button>`).join('')}
          </div>
          <label class="check"><input type="checkbox" data-action="half" ${f.half ? 'checked' : ''} /> ${ui("Count half-time and double-time (a 70 BPM trap beat also matches 140)")}</label>
        </div>
      </div>`;
  }

  function activeBar() {
    const f = state.f, items = [];
    f.fams.forEach(v => items.push(['fams', v, FAMILY[v].name, famDot(FAMILY[v].hue)]));
    f.genres.forEach(v => items.push(['genres', v, GENRE[v].name, famDot(FAMILY[GENRE[v].family].hue)]));
    f.moods.forEach(v => items.push(['moods', v, v, '']));
    f.textures.forEach(v => items.push(['textures', v, v, '']));
    f.keys.forEach(v => { const k = keyFromId(v); items.push(['keys', v, keyName(k) + (f.keyMode === 'compatible' ? ' ±' : ''), ui('Key') + ' ']); });
    if (f.bpm) items.push(['bpm', '', f.bpm[0] + '–' + f.bpm[1] + ' BPM' + (f.half ? ' (½×/2×)' : ''), '']);
    if (!items.length) return '';
    return `<div class="active-bar">
      ${items.map(([k, v, l, pre]) => `<button class="chip on" data-action="unfilter" data-k="${k}" data-v="${esc(v)}">${pre}${esc(ui(l))}${ic('close', 'x')}</button>`).join('')}
      <button class="btn btn-sm" data-action="clear-filters">${ui("Clear all")}</button>
    </div>`;
  }

  function viewDig() {
    const res = digResults();
    const shown = res.slice(0, state.limit);
    const fine = state.digMode === 'fine';
    return `
      <section class="dig-hero">
        <div class="dig-disc" aria-hidden="true"></div>
        <p class="eyebrow">${ui("Dig")}</p>
        <h1>${ui("Go a little")}<br><span class="grad-text">${ui("further out.")}</span></h1>
        <p>${inPublished() ? ui('{0} artists, {1} releases. Dig across {2} scenes.', publishedArtists.size, published.length, FAMILIES.length) : ui('{0} genres in {1} scenes. Sorted by fewest listeners first. No charts or play counts.', demoGenres.length, FAMILIES.length)}</p>
      </section>

      <section class="dig-controls">
        <div class="dig-controls-row">
          <div class="seg" data-selection="dig-mode" aria-label="${ui("Dig mode")}">
            <button class="${!fine ? 'on' : ''}" data-action="dig-mode" data-mode="simple">${ui("Simple")}</button>
            <button class="${fine ? 'on' : ''}" data-action="dig-mode" data-mode="fine">${ui("Fine-tune")}</button>
          </div>
          <div class="seg" data-selection="sort" aria-label="${ui("Sort")}">
            ${(inPublished() ? [['deep', 'Selection'], ['fresh', 'Newest'], ['random', 'Wander']] : [['deep', 'Least dug'], ['fresh', 'Just out'], ['tempo', 'Tempo'], ['random', 'Wander']]).map(([k, l]) =>
              `<button class="${state.sort === k ? 'on' : ''}" data-action="sort" data-sort="${k}">${ui(l)}</button>`).join('')}
          </div>
        </div>

        ${fine ? `
          <nav class="subtabs" data-selection="fine-tab">
            ${[['tree', 'Genre tree'], ['map', 'Genre map'], ...(!inPublished() ? [['keytempo', 'Key & tempo']] : [])].map(([k, l]) =>
              `<button class="${state.fineTab === k ? 'on' : ''}" data-action="fine-tab" data-t="${k}">${ui(l)}${k === 'keytempo' && hasTrackFilter() ? ' •' : ''}</button>`).join('')}
          </nav>
          ${state.fineTab === 'tree' ? genreTree() : state.fineTab === 'map' ? genreMap() : keyTempo()}
        ` : simplePanel()}

        ${activeBar()}
      </section>

      <section class="section" id="results">
        <div class="results-head">
          <span class="dig-count"><b>${res.length}</b> ${ui((res.length === 1 ? 'record' : 'records') + (filterCount() ? ' match' : ' in the stacks'))}${hasTrackFilter() ? ui(' · matching tracks shown first') : ''}</span>
          <button class="btn btn-sm btn-primary" data-action="wander">${ic('shuffle')}${ui("Shuffle")}</button>
        </div>
        ${res.length
          ? `<div class="grid">${shown.map(x => releaseCard(x.r, x.hits)).join('')}</div>
             ${res.length > shown.length ? `<div style="text-align:center;margin-top:28px"><button class="btn" data-action="more">${ui('Show {0} more', Math.min(PAGE, res.length - shown.length))}</button></div>` : ''}`
          : `<div class="empty">${ui("No records match these filters.")}</div>`}
      </section>

      ${!inPublished() ? `<section class="section">
        <div class="section-head"><div><h2>${ui("Crates")}</h2><p>${ui("Lists made by listeners")}</p></div></div>
        <div class="crates">
          ${CRATES.map(c => {
            const rs = c.releases.map(id => byId(RELEASES, id));
            return `<a class="crate" href="${c.link}">
              <div class="crate-stack">${rs.map(r => cover(r, false)).join('')}</div>
              <div><h4>${esc(c.title)}</h4><p>${ui('by {0} · {1} records', esc(USERS[c.by].name), rs.length)}</p><p>${esc(c.note)}</p></div>
            </a>`;
          }).join('')}
        </div>
      </section>` : ''}`;
  }

  // ---------------------------------------------------------------------------
  // Feed
  // ---------------------------------------------------------------------------
  function catalogPosts() {
    const personal = state.myPosts.filter(p => p.collection ? p.collection === state.collection :
      !p.about || publishedArtists.has(p.about) === inPublished());
    return inPublished() ? personal : personal.concat(POSTS);
  }

  function viewFeed() {
    const all = catalogPosts();
    const f = state.feedFilter;
    const list = all.filter(p =>
      f === 'all' ? true :
      f === 'artists' ? !!p.artist :
      f === 'fans' ? !p.artist :
      f === 'following' ? state.following.has(p.artist || p.about) : true);

    return `
      <div class="feed-wrap">
        <div>
          <div class="feed-head">
            <h1>${ui("Feed")}</h1>
            <div class="seg" data-selection="feed-filter">
              ${[['all', 'All'], ['following', 'Following'], ['artists', 'Artists'], ['fans', 'Fans']].map(([k, l]) =>
                `<button class="${f === k ? 'on' : ''}" data-action="feed-filter" data-f="${k}">${ui(l)}</button>`).join('')}
            </div>
          </div>

          <form class="composer" id="composer">
            <textarea id="composer-text" placeholder="${ui("Share a find, a story, a link, a gig photo…")}" maxlength="500"></textarea>
            <div class="composer-foot">
              <select id="composer-about" aria-label="${ui("About which artist")}">
                <option value="">${ui("About an artist (optional)")}</option>
              ${catalog().artists.slice().sort((a, b) => a.name.localeCompare(b.name)).map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('')}
              </select>
              <button class="btn btn-sm btn-primary" type="submit">${ui("Post")}</button>
            </div>
          </form>

          ${list.length ? list.map(postHTML).join('') : `<div class="empty">${ui("Nothing here yet. Follow a few artists from their pages.")}</div>`}
        </div>

        <aside class="feed-aside">
          <div class="aside-card">
            <h3>${ui("About the feed")}</h3>
            <p>${ui("Posts are shown newest first. There are no like counts and no promoted posts.")}</p>
          </div>
          ${!inPublished() ? `<div class="aside-card">
            <h3>${ui("Wiki editors")}</h3>
            <ul class="mini-list">
              ${['rin', 'ama', 'juno'].map(k => `<li>${avatar(USERS[k])}<div>${esc(USERS[k].name)}<span>${esc(ui(USERS[k].role))}</span></div></li>`).join('')}
            </ul>
          </div>` : ''}
          <div class="aside-card">
            <h3>${ui(inPublished() ? 'Selection' : 'Least dug')}</h3>
            <ul class="mini-list">
              ${(inPublished() ? published : RELEASES.slice().sort((a, b) => a.diggers - b.diggers)).slice(0, 4).map(r =>
                `<li><a href="#/artist/${r.artist}" style="width:30px;flex:none">${cover(r, false)}</a><div>${esc(r.title)}<span>${esc(artistOf(r).name)} · ${esc(ui(GENRE[r.genres[0]].name))}</span></div></li>`).join('')}
            </ul>
          </div>
        </aside>
      </div>`;
  }

  // ---------------------------------------------------------------------------
  // Artist page
  // ---------------------------------------------------------------------------
  function similarArtists(a, n = 6) {
    const fam = new Set(a.genres.map(g => GENRE[g].family));
    return ARTISTS.filter(x => x.id !== a.id)
      .map(x => ({ x, s: x.genres.filter(g => a.genres.includes(g)).length * 3 + x.genres.filter(g => fam.has(GENRE[g].family)).length }))
      .filter(o => o.s > 0)
      .sort((p, q) => q.s - p.s || p.x.name.localeCompare(q.x.name))
      .slice(0, n).map(o => o.x);
  }

  function viewArtist(id, tab) {
    const a = artistById.get(id);
    if (!a) return `<div class="empty" style="margin-top:40px">${ui("Artist not found.")}</div>`;
    if (a.published) return publishedArtistPage(a);
    tab = tab || 'music';
    const rels = releasesOf(id);
    const posts = state.myPosts.concat(POSTS).filter(p => p.artist === id || p.about === id);
    const following = state.following.has(id);

    let body = '';
    if (tab === 'music') body = artistMusic(a, rels);
    else if (tab === 'feed') body = `<div style="max-width:620px;padding-top:8px">${posts.length ? posts.map(postHTML).join('') : `<div class="empty" style="margin-top:28px">${ui("No posts yet.")}</div>`}</div>`;
    else if (tab === 'wiki') body = artistWiki(a);
    else if (tab === 'links') body = artistLinks(a);

    const similar = similarArtists(a);

    return `
      <section class="artist-hero">
        <div class="artist-hero-bg" style="background:${artBg(a.hues, 0)}"></div>
        <div class="artist-hero-inner">
          ${avatar(a, 'lg')}
          <div>
            ${a.verified ? `<span class="verified">${ic('check')}${ui("Verified artist")}</span>` : `<span class="eyebrow">${ui("Page maintained by fans")}</span>`}
            <h1>${esc(a.name)}</h1>
            <div class="artist-meta">
              <span>${esc(a.loc)}</span><span>${ui('since {0}', a.since)}</span><span>${esc(a.label)}</span>
            </div>
            <div class="chip-row" style="margin-top:12px">${a.genres.map(g => `<a class="chip" href="${genreHref(g)}">${famDot(FAMILY[GENRE[g].family].hue)}${esc(ui(GENRE[g].name))}</a>`).join('')}</div>
            <div class="artist-actions">
              <button class="btn btn-primary" data-action="play-release" data-id="${rels[0].id}">${ic('play')}${ui("Play")}</button>
              <button class="btn ${following ? 'on' : ''}" data-action="follow" data-id="${id}">${ui(following ? 'Following' : 'Follow')}</button>
              <a class="btn" href="#/dig/like/${id}">${ic('compass')}${ui("Similar sound")}</a>
              <a class="btn" href="#/artist/${id}/links">${ui("Support directly")}</a>
            </div>
          </div>
        </div>
      </section>

      <nav class="tabs" data-selection="artist-tab">
        ${[['music', 'Music', rels.length], ['feed', 'Posts', posts.length], ['wiki', 'Wiki', ''], ['links', 'Links & merch', '']].map(([k, l, n]) =>
          `<a href="#/artist/${id}/${k}" class="${tab === k ? 'on' : ''}">${ui(l)}${n !== '' ? `<sup>${n}</sup>` : ''}</a>`).join('')}
      </nav>

      ${body}

      ${similar.length ? `
      <section class="section">
        <div class="section-head"><div><h2>${ui("Similar artists")}</h2><p>${ui('Share genres or a scene with {0}', esc(a.name))}</p></div></div>
        <div class="similar-row">
          ${similar.map(s => `<a class="similar" href="#/artist/${s.id}">${avatar(s)}<b>${esc(s.name)}</b><span>${esc(ui(GENRE[s.genres[0]].name))} · ${esc(s.loc.split(',')[0])}</span></a>`).join('')}
        </div>
      </section>` : ''}`;
  }

  // Track list shared by artist, release and track pages. Row click plays; title opens the track page.
  function trackList(r, opts = {}) {
    return `
      <div class="track-head"><span>#</span><span>${ui("Title")}</span><span>${ui("Key")}</span><span>BPM</span><span>${ui("Time")}</span></div>
      <ol class="tracks">
        ${r.tracks.map((t, i) => {
          const now = isNow(r, i);
          const k = parseKey(t[2]);
          const info = trackInfo(r, i);
          const feat = info.credits.find(c => c.roles.includes('Featured artist'));
          return `<li class="track ${now ? 'now' : ''} ${now && !state.player.playing ? 'paused' : ''} ${opts.current === i ? 'current' : ''}" data-action="play-track" data-id="${r.id}" data-i="${i}">
            <span class="n">${now ? '<span class="eq"><i></i><i></i><i></i></span>' : `<span class="num">${i + 1}</span><span class="hov">${ic('play')}</span>`}</span>
            <span class="t"><a href="${trackHref(r, i)}">${esc(t[0])}</a>${feat ? `<small class="feat">feat. ${esc(feat.name)}</small>` : ''}${info.samples.length ? `<small class="dna-mark" title="${ui("Contains a sample")}">${ic('dna')}</small>` : ''}</span>
            <span class="kcell">${keyName(k)} <small>${camelotStr(k)}</small></span>
            <span class="d">${t[3]}</span>
            <span class="d">${fmt(t[1])}</span>
          </li>`;
        }).join('')}
      </ol>`;
  }

  function buyRow(r) {
    return `
      <div class="release-buy">
        <button class="btn btn-primary btn-sm" data-action="buy" data-id="${r.id}">${ui("Buy digital")}</button>
        <span class="price"><b>$${r.price}</b> ${ui(r.nyp ? 'USD or more · 90% to the artist' : 'USD · 90% to the artist')}</span>
        <button class="btn btn-sm ${state.saved.has(r.id) ? 'on' : ''}" data-action="save" data-id="${r.id}">${ic(state.saved.has(r.id) ? 'heart-fill' : 'heart')}${ui(state.saved.has(r.id) ? 'Saved' : 'Save')}</button>
      </div>`;
  }

  function artistMusic(a, rels) {
    return rels.map(r => {
      return `
      <div class="release-block">
        <div><a href="${relHref(r)}" aria-label="${esc(r.title)}">${cover(r)}</a></div>
        <div>
          <span class="eyebrow">${ui(r.type)} · ${r.year}</span>
          <h3><a href="${relHref(r)}">${esc(r.title)}</a></h3>
          <div class="release-sub">${ui('{0} tracks', r.tracks.length)} · ${fmt(totalTime(r))} · ${bpmRange(r)} BPM · ${ui('dug by {0}', r.diggers)} · <a class="tag" href="${relHref(r)}">${ui("Album details")}</a></div>
          <p class="release-desc">${esc(r.desc)}</p>
          ${buyRow(r)}
          ${trackList(r)}
          <div class="chip-row" style="margin-top:16px">
            ${r.genres.map(g => `<a class="chip" href="${genreHref(g)}">${famDot(FAMILY[GENRE[g].family].hue)}${esc(ui(GENRE[g].name))}</a>`).join('')}
            ${r.tags.map(t => `<a class="chip" href="${moodHref(t)}">#${esc(ui(t))}</a>`).join('')}
          </div>
        </div>
      </div>`;
    }).join('');
  }

  // ---------------------------------------------------------------------------
  // Release (album) page
  // ---------------------------------------------------------------------------
  function genreChips(r) {
    return r.genres.map(g => `<a class="chip" href="${genreHref(g)}">${famDot(FAMILY[GENRE[g].family].hue)}${esc(ui(GENRE[g].name))}</a>`).join('') +
      r.tags.map(t => `<a class="chip" href="${moodHref(t)}">#${esc(ui(t))}</a>`).join('');
  }

  function releaseCredits(r) {
    const map = new Map();
    r.tracks.forEach((_, i) => trackInfo(r, i).credits.forEach(c => {
      const e = map.get(c.name) || { name: c.name, artist: c.artist, roles: new Set(), tracks: new Set() };
      c.roles.forEach(x => e.roles.add(x)); e.tracks.add(i + 1);
      map.set(c.name, e);
    }));
    return [...map.values()];
  }

  function creditRow(c, extra = '') {
    const name = c.artist ? `<a href="#/artist/${c.artist}">${esc(c.name)}</a>` : esc(c.name);
    return `<li><b>${name}</b><span>${esc([...c.roles].map(role => ui(role)).join(' · '))}${extra}</span></li>`;
  }

  function viewRelease(id) {
    const r = byId(catalog().releases, id);
    if (!r) return `<div class="empty" style="margin-top:40px">${ui("Release not found.")}</div>`;
    if (r.source) return publishedRecordPage(r);
    const a = artistOf(r);
    const playing = isNow(r) && state.player.playing;
    const keys = [...new Set(r.tracks.map(t => keyName(parseKey(t[2]))))];
    const credits = releaseCredits(r);
    const posts = state.myPosts.concat(POSTS).filter(p => p.release === r.id);
    const more = releasesOf(a.id).filter(x => x.id !== r.id);
    const samples = r.tracks.map((_, i) => trackInfo(r, i).samples.length).reduce((s, n) => s + n, 0);
    return `
      <section class="rel-hero">
        <div class="rel-hero-bg" style="background:${artBg(r.hues, r.style)}"></div>
        <div class="rel-cover">${cover(r, false)}</div>
        <div class="rel-hero-txt">
          <span class="eyebrow">${esc(ui(r.type))}${r.type === 'Tape' ? ' · ' + ui('cassette') : ''}</span>
          <h1>${esc(r.title)}</h1>
          <div class="rel-meta">
            <a class="rel-artist" href="#/artist/${a.id}">${avatar(a)}<b>${esc(a.name)}</b></a>
            <span>${r.year}</span><span>${ui(r.tracks.length === 1 ? '{0} track' : '{0} tracks', r.tracks.length)}, ${fmt(totalTime(r))}</span><span>${esc(a.label)}</span>
          </div>
          <div class="rel-actions">
            <button class="play-big" data-action="play-release" data-id="${r.id}" aria-label="${ui(playing ? 'Pause' : 'Play')}">${ic(playing ? 'pause' : 'play')}</button>
            <button class="icon-btn lg ${state.saved.has(r.id) ? 'on' : ''}" data-action="save" data-id="${r.id}" aria-label="${ui("Save")}">${ic(state.saved.has(r.id) ? 'heart-fill' : 'heart')}</button>
            <button class="icon-btn lg" data-action="toast" data-msg="Link copied" aria-label="${ui("Share")}">${ic('share')}</button>
            <button class="btn btn-sm" data-action="buy" data-id="${r.id}">${ui('Buy · ${0}', r.price)}${r.nyp ? '+' : ''}</button>
          </div>
        </div>
      </section>

      <div class="stat-strip">
        <div><span>${ui("Tempo")}</span><b>${bpmRange(r)} BPM</b></div>
        <div><span>${ui("Keys")}</span><b>${keys.slice(0, 4).join(', ')}${keys.length > 4 ? '…' : ''}</b></div>
        <div><span>${ui("Genre")}</span><b>${r.genres.map(g => genreLink(g, '')).join(', ')}</b></div>
        <div><span>${ui("Dug by")}</span><b>${ui('{0} people', r.diggers)}</b></div>
        <div><span>${ui("Samples")}</span><b>${samples || ui('none')}</b></div>
      </div>

      <div class="rel-body">
        <div>${trackList(r)}
          <p class="note">${ic('dna')} ${ui("Contains a documented sample. Open a track for lyrics, credits and Song DNA.")}</p>
        </div>
        <aside>
          <div class="aside-card">
            <h3>${ui(r.type === 'Single' ? 'About this single' : 'About this record')}</h3>
            <p>${esc(r.desc)}</p>
            <div class="chip-row" style="margin-top:14px">${genreChips(r)}</div>
          </div>
          <div class="aside-card">
            <h3>${ui("Credits")}</h3>
            <ul class="credit-list">${credits.map(c => creditRow(c, c.tracks.size < r.tracks.length ? ` · track${c.tracks.size > 1 ? 's' : ''} ${[...c.tracks].join(', ')}` : '')).join('')}</ul>
          </div>
          <div class="aside-card">
            <h3>${ui("Formats")}</h3>
            <ul class="facts">
              <li><span>${ui("Digital (FLAC, MP3)")}</span><span>$${r.price}${r.nyp ? ' ' + ui('or more') : ''}</span></li>
              ${r.type !== 'Single' ? `<li><span>${ui(r.type === 'Tape' ? 'Cassette' : 'Vinyl')}</span><span><a class="tag" href="#/artist/${a.id}/links">${ui("Artist shop")}</a></span></li>` : ''}
            </ul>
          </div>
        </aside>
      </div>

      ${posts.length ? `<section class="section"><div class="section-head"><div><h2>${ui("Notes on this record")}</h2><p>${ui("From the artist and from fans")}</p></div></div><div style="max-width:620px">${posts.map(postHTML).join('')}</div></section>` : ''}
      ${more.length ? `<section class="section"><div class="section-head"><div><h2>${ui('More by {0}', esc(a.name))}</h2></div><a class="tag" href="#/artist/${a.id}">${ui("Artist page")}</a></div><div class="grid">${more.map(x => releaseCard(x)).join('')}</div></section>` : ''}`;
  }

  // ---------------------------------------------------------------------------
  // Track page
  // ---------------------------------------------------------------------------
  function trackRow(x, note = '') {
    const a = artistOf(x.r), k = parseKey(x.t[2]);
    const now = isNow(x.r, x.i);
    return `<li class="mini-track ${now ? 'now' : ''}" data-action="play-track" data-id="${x.r.id}" data-i="${x.i}">
      ${cover(x.r, false)}
      <div class="mt-txt"><a href="${trackHref(x.r, x.i)}"><b>${esc(x.t[0])}</b></a><span><a href="#/artist/${a.id}">${esc(a.name)}</a>${note ? ' · ' + note : ''}</span></div>
      <span class="mt-kb">${keyName(k)} · ${x.t[3]}</span>
    </li>`;
  }

  function songDNA(r, i, compact) {
    const info = trackInfo(r, i);
    const by = sampledBy(r.id, i);
    const items = [];
    info.samples.forEach(s => {
      const sr = byId(RELEASES, s.rid);
      items.push(['Samples', { r: sr, i: s.i, t: sr.tracks[s.i] }, `${s.part}, from ${sr.year}`]);
    });
    by.forEach(x => items.push(['Sampled in', x, trackInfo(x.r, x.i).samples.find(s => s.rid === r.id).part]));
    const fam = FAMILY[GENRE[r.genres[0]].family];
    const lineage = `<div class="lineage">${famDot(fam.hue)}<a href="#/dig/family/${fam.id}">${esc(ui(fam.name))}</a> › ${r.genres.map(g => genreLink(g, '')).join(' + ')}</div>`;
    if (compact) {
      return `${lineage}
        ${items.slice(0, 2).map(([label, x, note]) => `<p class="dna-line"><span>${ui(label)}</span> <a href="${trackHref(x.r, x.i)}">${esc(x.t[0])}</a> by ${esc(artistOf(x.r).name)} <small>(${esc(note)})</small></p>`).join('')}
        ${info.remixBy ? `<p class="dna-line"><span>${ui("Remixed by")}</span> <a href="#/artist/${info.remixBy.id}">${esc(info.remixBy.name)}</a></p>` : ''}
        ${!items.length && !info.remixBy ? `<p class="dna-line muted">${ui("No samples or remixes documented yet.")}</p>` : ''}`;
    }
    return `${lineage}
      ${items.length ? `<ul class="mini-tracks">${items.map(([label, x, note]) => trackRow(x, `<em>${ui(label)}</em> · ${esc(note)}`)).join('')}</ul>` : ''}
      ${info.remixBy ? `<p class="dna-line"><span>${ui("Remixed by")}</span> <a href="#/artist/${info.remixBy.id}">${esc(info.remixBy.name)}</a> <small>${ui("(fan-added link)")}</small></p>` : ''}
      ${!items.length && !info.remixBy ? `<p class="note">${ui("No samples, interpolations or remixes documented yet. Know one? Add it like a wiki edit.")}</p>` : ''}`;
  }

  function lyricsBlock(r, i, limit) {
    const info = trackInfo(r, i), lines = lyricsFor(r, i);
    if (lines) {
      const shown = limit ? lines.slice(0, limit) : lines;
      return `<div class="lyrics">${shown.map(l => l ? `<p>${esc(l)}</p>` : '<p class="gap"></p>').join('')}</div>
        ${limit && lines.length > limit ? `<a class="tag" href="${trackHref(r, i)}">${ui("Show all lyrics")}</a>` : ''}`;
    }
    if (info.instrumental) return `<p class="lyrics-empty">${ui("Instrumental")}</p>`;
    return `<p class="lyrics-empty">${ui("Nobody has transcribed this one yet.")}</p>
      ${limit ? `<a class="tag" href="${trackHref(r, i)}">${ui("Add lyrics")}</a>` : ''}`;
  }

  function viewTrack(rid, i) {
    const r = byId(catalog().releases, rid);
    i = +i || 0;
    if (!r || !r.tracks[i]) return `<div class="empty" style="margin-top:40px">${ui("Track not found.")}</div>`;
    if (r.source) return publishedRecordPage(r, i);
    const a = artistOf(r), t = r.tracks[i], info = trackInfo(r, i), k = info.key;
    const playing = isNow(r, i) && state.player.playing;
    const mixes = mixesWith(r.id, i, 6);
    const editing = state.lyricEditing;
    const lines = lyricsFor(r, i);
    return `
      <section class="rel-hero track-hero">
        <div class="rel-hero-bg" style="background:${artBg(r.hues, r.style)}"></div>
        <a class="rel-cover" href="${relHref(r)}" aria-label="${esc(r.title)}">${cover(r, false)}</a>
        <div class="rel-hero-txt">
          <span class="eyebrow">${ui('Song · {0} / {1}', i + 1, r.tracks.length)}</span>
          <h1>${esc(t[0])}</h1>
          <div class="rel-meta">
            <a class="rel-artist" href="#/artist/${a.id}">${avatar(a)}<b>${esc(a.name)}</b></a>
            <a href="${relHref(r)}">${esc(r.title)}</a><span>${r.year}</span><span>${fmt(t[1])}</span>
          </div>
          <div class="rel-actions">
            <button class="play-big" data-action="play-track" data-id="${r.id}" data-i="${i}" aria-label="${ui(playing ? 'Pause' : 'Play')}">${ic(playing ? 'pause' : 'play')}</button>
            ${playlistAddButton(r, i)}
            <button class="icon-btn lg ${state.saved.has(r.id) ? 'on' : ''}" data-action="save" data-id="${r.id}" aria-label="${ui("Save record")}">${ic(state.saved.has(r.id) ? 'heart-fill' : 'heart')}</button>
            <button class="icon-btn lg" data-action="toast" data-msg="Link copied" aria-label="${ui("Share")}">${ic('share')}</button>
          </div>
        </div>
      </section>

      <div class="stat-strip">
        <div><span>${ui("Key")}</span><b>${keyName(k)} <small>${ui(k.m === 'min' ? 'minor' : 'major')}</small></b></div>
        <div><span>Camelot</span><b>${camelotStr(k)}</b></div>
        <div><span>${ui("Tempo")}</span><b>${t[3]} BPM</b></div>
        <div><span>${ui("Length")}</span><b>${fmt(t[1])}</b></div>
        <div><span>${ui("Mood")}</span><b>${r.tags.map(x => `<a href="${moodHref(x)}">${esc(ui(x))}</a>`).join(', ')}</b></div>
      </div>

      <div class="rel-body">
        <div>
          <section>
            <div class="section-head"><div><h2>${ui("Lyrics")}</h2><p>${lines ? ui(a.verified ? 'Transcribed by fans, approved by the artist' : 'Transcribed by fans') : ''}</p></div>
              ${!info.instrumental ? (editing
                ? `<span style="display:flex;gap:8px"><button class="btn btn-sm" data-action="lyrics-cancel">${ui("Cancel")}</button><button class="btn btn-sm btn-primary" data-action="lyrics-save" data-id="${r.id}" data-i="${i}">${ui("Save")}</button></span>`
                : `<button class="btn btn-sm" data-action="lyrics-edit">${ic('edit')}${ui(lines ? 'Edit' : 'Add lyrics')}</button>`) : ''}
            </div>
            ${editing ? `<textarea class="lyrics-edit" id="lyrics-edit" placeholder="${ui("One line per line. Leave an empty line between verses.")}">${esc((lines || []).join('\n'))}</textarea>` : lyricsBlock(r, i)}
          </section>

          <section class="section">
            <div class="section-head"><div><h2>${ui("Song DNA")}</h2><p>${ui("Where this track comes from, and where it went")}</p></div></div>
            ${songDNA(r, i, false)}
          </section>

          <section class="section">
            <div class="section-head"><div><h2>${ui("Mixes well with")}</h2><p>${ui("Compatible key (Camelot ±1) and tempo within 4%, from other artists")}</p></div></div>
            ${mixes.length ? `<ul class="mini-tracks">${mixes.map(x => trackRow(x, `${camelotStr(parseKey(x.t[2]))}`)).join('')}</ul>` : `<p class="note">${ui("Nothing in the stacks fits this one yet.")}</p>`}
          </section>
        </div>

        <aside>
          <div class="aside-card">
            <h3>${ui("Credits")}</h3>
            <ul class="credit-list">${info.credits.map(c => creditRow({ ...c, roles: c.roles })).join('')}</ul>
          </div>
          <div class="aside-card">
            <h3>${ui("From")} <a href="${relHref(r)}">${esc(r.title)}</a></h3>
            <ul class="mini-list album-mini">
              ${r.tracks.map((x, j) => `<li class="${j === i ? 'current' : ''}"><span class="n">${j + 1}</span><a href="${trackHref(r, j)}">${esc(x[0])}</a><span>${fmt(x[1])}</span></li>`).join('')}
            </ul>
          </div>
          ${artistCard(a)}
        </aside>
      </div>`;
  }

  function publishedArtistPage(a) {
    const records = releasesOf(a.id).sort((p, q) => q.date.localeCompare(p.date));
    const following = state.following.has(a.id);
    const posts = state.myPosts.filter(p => p.about === a.id);
    return `<section class="artist-hero">
      <div class="artist-hero-bg" style="background:${artBg(a.hues, 0)}"></div>
      <div class="artist-hero-inner">${avatar(a, 'lg')}<div>
        <span class="eyebrow">${ui('Artist')}</span><h1>${esc(a.name)}</h1>
        <div class="chip-row">${a.genres.map(g => genreLink(g, 'chip', 'published')).join('')}</div>
        <div class="artist-actions">
          <button class="btn btn-primary" data-action="follow" data-id="${a.id}" aria-pressed="${following}">${ui(following ? 'Following' : 'Follow')}</button>
          <a class="btn" href="#/dig/like/${a.id}">${ic('compass')}${ui('Similar sound')}</a>
        </div></div></div></section>
      <section class="section"><div class="section-head"><div><h2>${ui('Discography')}</h2><p>${ui('{0} releases', records.length)}</p></div></div>
        <div class="grid">${records.map(r => releaseCard(r)).join('')}</div></section>
      ${posts.length ? `<section class="section"><h2>${ui('Feed')}</h2>${posts.map(postHTML).join('')}</section>` : ''}`;
  }

  function publishedRecordPage(r, index = null) {
    const a = artistOf(r);
    const track = index === null ? null : r.tracks[index];
    const title = track ? track[0] : r.title;
    const saved = state.saved.has(r.id);
    const date = r.date.length === 4 ? r.date : new Intl.DateTimeFormat(document.documentElement.lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(r.date + 'T00:00:00Z'));
    const service = r.spotify ? 'Spotify' : 'Bandcamp';
    const detail = track ? (track[1] == null ? '' : fmt(track[1])) : ui('{0} tracks', r.tracks.length);
    const trackUrl = track?.[2] ? new URL(track[2], r.source) : null;
    const trackServices = {
      'music.apple.com': 'Apple Music', 'www.youtube.com': 'YouTube',
      'music.amazon.com': 'Amazon Music', 'www.melon.com': ui('Melon'), 'music.bugs.co.kr': ui('Bugs'),
      'music.amazon.co.uk': 'Amazon Music', 'music.amazon.co.jp': 'Amazon Music',
      'open.spotify.com': 'Spotify',
    };
    const trackService = trackServices[trackUrl?.hostname] || service;
    return `<section class="rel-hero">
      <div class="rel-hero-bg" style="background:${artBg(r.hues, r.style)}"></div>
      <a class="rel-cover" href="${relHref(r)}" aria-label="${esc(r.title)}">${cover(r, false)}</a>
      <div class="rel-hero-txt"><span class="eyebrow">${track ? ui('Track {0} of {1}', index + 1, r.tracks.length) : ui('Release')}</span>
        <h1>${esc(title)}</h1>
        <div class="rel-meta">${track?.[3] ? `<b>${esc(track[3])}</b>` : `<a class="rel-artist" href="#/artist/${a.id}">${avatar(a)}<b>${esc(a.name)}</b></a>`}
          ${track ? `<a href="${relHref(r)}">${esc(r.title)}</a>` : ''}${detail ? `<span>${detail}</span>` : ''}</div>
        <div class="rel-actions">
          ${trackUrl ? `<a class="btn btn-primary" data-action="listen-link" data-id="${r.id}" data-i="${index}" href="${esc(trackUrl)}" target="_blank" rel="noopener noreferrer">${ic('play')}${ui('Listen on {0}', trackService)}</a>` :
            `<button class="btn btn-primary" data-action="album-player" data-id="${r.id}">${ic('play')}${ui('Album player')}</button>`}
          ${track ? playlistAddButton(r, index) : ''}
          <button class="btn" data-action="save" data-id="${r.id}" aria-pressed="${saved}">${ic(saved ? 'heart-fill' : 'heart')}${ui(saved ? 'Saved' : 'Save record')}</button>
        </div>
      </div></section>
      <div class="rel-body published-body">
        <section><div class="section-head"><h2>${ui('Tracklist')}</h2></div>
          <ol class="tracks official-tracks">${r.tracks.map(([name, seconds], i) =>
            `<li><a href="${trackHref(r,i)}" ${index === i ? 'aria-current="page"' : ''}><span>${i + 1}</span><b>${esc(name)}</b><time>${seconds == null ? '—' : fmt(seconds)}</time></a></li>`).join('')}</ol></section>
        <aside class="aside-card"><h3>${ui('Release details')}</h3>
          <dl class="edition-info"><dt>${ui(r.date.length === 4 ? 'Release year' : 'Edition date')}</dt><dd>${esc(date)}</dd><dt>${ui('Genre')}</dt><dd class="chip-row">${r.genres.map(g => genreLink(g, 'tag', 'published')).join('')}</dd>
          ${!artworkUrl(r) && sleeveSlots.has(r.id) ? `<dt>${ui('Cover art')}</dt><dd>${ui('Rubato alternate artwork')}</dd>` : ''}</dl>
          <a class="btn btn-sm" href="${esc(r.source)}" target="_blank" rel="noopener noreferrer">${service} · ${ui('Official release')}${ic('arrow')}</a>
        </aside></div>`;
  }

  function artistCard(a) {
    const following = state.following.has(a.id);
    return `
      <div class="artist-card">
        <a class="artist-card-art" href="#/artist/${a.id}" style="background:${artBg(a.hues, 0)}"><i class="portrait-banner" aria-hidden="true" style="${portraitStyle(a)}"></i><span>${ui("About the artist")}</span></a>
        <div class="artist-card-body">
          <div class="artist-card-head">
            <a href="#/artist/${a.id}"><b>${esc(a.name)}</b>${a.verified ? ` <span class="verified-dot" title="${ui("Verified artist")}">${ic('check')}</span>` : ''}</a>
            <button class="btn btn-sm ${following ? 'on' : ''}" data-action="follow" data-id="${a.id}">${ui(following ? 'Following' : 'Follow')}</button>
          </div>
          <span class="artist-card-sub">${esc(a.loc)} · ${a.genres.map(g => esc(ui(GENRE[g].name))).join(', ')}</span>
          <p>${esc(a.bio)}</p>
        </div>
      </div>`;
  }

  function artistWiki(a) {
    const w = wikiFor(a);
    const edits = state.wikiEdits[a.id] || {};
    const revs = (edits.__revs || []).concat(w.revs);
    return `
      <div class="wiki">
        <div>
          <div class="wiki-bar">
            <span>${ui(a.verified ? 'Written by fans, checked by the artist. Anyone can edit, every change is kept.' : 'Written by fans. Anyone can edit, every change is kept.')}</span>
            ${state.wikiEditing
              ? `<span style="display:flex;gap:8px"><button class="btn btn-sm" data-action="wiki-cancel">${ui("Cancel")}</button><button class="btn btn-sm btn-primary" data-action="wiki-save" data-id="` + a.id + `">${ui("Save edit")}</button></span>`
              : `<button class="btn btn-sm" data-action="wiki-edit">${ic('edit')}${ui("Edit")}</button>`}
          </div>
          <div class="wiki-doc ${state.wikiEditing ? 'editing' : ''}" id="wiki-doc">
            ${w.sections.map(([h, txt], i) => `
              <h2>${esc(ui(h))}</h2>
              <div class="wiki-text" data-sec="${i}" ${state.wikiEditing ? 'contenteditable="true"' : ''}>${edits[i] != null ? edits[i] : txt}</div>`).join('')}
          </div>
        </div>
        <aside>
          <div class="aside-card">
            <h3>${ui("Quick facts")}</h3>
            <ul class="facts">${w.facts.map(([k, v]) => `<li><span>${esc(ui(k))}</span><span>${esc(v)}</span></li>`).join('')}
              <li><span>${ui("Genres")}</span><span>${a.genres.map(g => genreLink(g)).join(', ')}</span></li></ul>
          </div>
          <div class="aside-card">
            <h3>${ui("History")}</h3>
            <ul class="revs">${revs.map(([who, what, when]) => `<li><b>${esc(who)}</b> ${esc(ui(what))}<span class="caps">${esc(when)}</span></li>`).join('')}</ul>
          </div>
        </aside>
      </div>`;
  }

  function artistLinks(a) {
    const links = linksFor(a).concat(state.fanLinks[a.id] || []);
    const official = links.filter(l => l.kind === 'official');
    const fan = links.filter(l => l.kind === 'fan');
    const tile = l => `
      <a class="link-tile" href="#/artist/${a.id}/links" data-action="toast" data-msg="${ui('Would open {0}', esc(l.domain))}">
        <div class="link-ico">${ic(l.ico)}</div>
        <div><b>${esc(l.kind === 'official' ? ui(l.label) : l.label)}</b><span>${esc(l.domain)}</span>${l.by ? `<div class="by-fan">${ui('added by {0}', esc(l.by))}</div>` : ''}</div>
        <span class="go">${ic('arrow')}</span>
      </a>`;
    return `
      <div class="hub">
        <section>
          <div class="section-head"><div><h2>${ui("Merch")}</h2><p>${ui("Links to the shop each artist chose. Rubato takes no cut.")}</p></div></div>
          <div class="merch-grid">
            ${merchFor(a).map(m => `
              <div class="merch-item">
                <div class="merch-img"><div class="obj ${m.obj}" style="background:${artBg(m.hues, m.obj === 'shirt' ? 0 : m.obj === 'vinyl' ? 3 : 1)}"></div></div>
                <h4>${esc(ui(m.name))}</h4>
                <p><span>${ui('via {0}', esc(ui(m.store)))}</span><b>$${m.price}</b></p>
              </div>`).join('')}
          </div>
        </section>

        <section class="section">
          <div class="section-head"><div><h2>${ui("Official links")}</h2><p>${ui(a.verified ? 'Verified by the artist' : 'Verified by wiki editors')}</p></div></div>
          <div class="link-grid">${official.map(tile).join('')}</div>
        </section>

        <section class="section">
          <div class="section-head"><div><h2>${ui("Fan-added links")}</h2><p>${ui("Interviews, live archives, scans. Reviewed by the community.")}</p></div></div>
          ${fan.length ? `<div class="link-grid">${fan.map(tile).join('')}</div>` : `<div class="empty">${ui("No fan links yet.")}</div>`}
          <form class="add-link" id="add-link" data-id="${a.id}">
            <input name="label" placeholder="${ui("What is it? (e.g. 2022 radio session)")}" required maxlength="80" />
            <input name="url" placeholder="${ui("Link (e.g. archive.org/…)")}" required maxlength="120" />
            <button class="btn btn-sm" type="submit">${ui("+ Add link")}</button>
          </form>
        </section>
      </div>`;
  }

  // ---------------------------------------------------------------------------
  // Crate & search
  // ---------------------------------------------------------------------------
  const playlistsHere = () => state.playlists.filter(list => list.collection === state.collection);
  const playlistById = id => byId(playlistsHere(), id);
  const dialog = $('#library-dialog');
  const containsTrack = (list, rid, i) => list.tracks.some(track => track.rid === rid && track.i === i);
  const savePlaylists = () => store.set('playlists', state.playlists);
  const playlistUrl = list => '#/crate/' + encodeURIComponent(list.id);
  let submitDialog = null;
  let dialogOpener = null;

  function showDialog(title, body, submitText, onSubmit, autofocus = '') {
    if (!dialog.open) dialogOpener = document.activeElement;
    dialog.innerHTML = `<form><header><h2 id="library-dialog-title">${esc(title)}</h2>
      <button type="button" class="icon-btn" data-dismiss aria-label="${ui('Close')}">${ic('close')}</button></header>
      <div class="dialog-body">${body}</div>
      ${submitText ? `<footer><button type="button" class="btn" data-dismiss>${ui('Cancel')}</button>
        <button class="btn btn-primary" type="submit">${ui(submitText)}</button></footer>` : ''}</form>`;
    submitDialog = onSubmit;
    if (!dialog.open) dialog.showModal();
    (autofocus && dialog.querySelector(autofocus) || dialog.querySelector('[data-dismiss]')).focus();
  }
  function closeDialog() {
    dialog.close();
    if (!dialogOpener?.isConnected && location.hash.startsWith('#/crate')) {
      document.querySelector('#view button, #view a')?.focus({preventScroll:true});
    }
  }
  dialog.addEventListener('click', e => {
    if (e.target.closest('[data-dismiss]') || e.target === dialog) closeDialog();
  });
  dialog.addEventListener('submit', e => {
    e.preventDefault();
    if (submitDialog) submitDialog(e.target);
  });

  function resetDialog() {
    showDialog(ui('Clear history'), `<label class="reset-option"><input type="radio" name="scope" value="history" checked>
      <span><b>${ui('History only')}</b><small>${ui('Clears activity in both Real and Demo. Your playlists and saved records stay in your crate.')}</small></span></label>
      <label class="reset-option"><input type="radio" name="scope" value="all">
      <span><b>${ui('All Rubato data on this device')}</b><small>${ui('Also deletes playlists, saved records, follows, posts, edits and preferences. This cannot be undone.')}</small></span></label>`,
      'Clear history', form => {
        if (form.elements.scope.value === 'all') {
          try {
            for (const key of Object.keys(localStorage)) {
              if (key.startsWith('rubato-')) localStorage.removeItem(key);
            }
          } catch { /* Reload also clears session-only state. */ }
          history.replaceState(null, '', '#/dig');
          location.reload();
          return;
        }
        state.trail = [];
        state.listens = [];
        store.set('trail', []);
        store.set('listens', []);
        render(true);
        closeDialog();
        toast('History cleared');
      }, '[name="scope"]:checked');
    dialog.querySelector('form').addEventListener('change', e => {
      e.currentTarget.querySelector('[type="submit"]').textContent = ui(e.currentTarget.elements.scope.value === 'all' ? 'Clear all data' : 'Clear history');
    });
  }

  function nameDialog(list, track) {
    const title = list ? 'Rename playlist' : 'Create playlist';
    showDialog(ui(title), `<label class="dialog-field">${ui('Playlist name')}
      <input name="playlistName" maxlength="80" required autocomplete="off" value="${esc(list?.name || '')}"></label>`,
      title, form => {
        const input = form.elements.playlistName;
        const name = input.value.trim();
        if (!name) { input.setCustomValidity(ui('Name your playlist.')); input.reportValidity(); return; }
        if (list) list.name = name;
        else {
          list = {id: crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(36)).join('-'), name, collection: state.collection, tracks: track ? [track] : []};
          state.playlists.unshift(list);
        }
        savePlaylists();
        closeDialog();
        if (!track) location.hash = playlistUrl(list);
        render(true);
        if (track) toast('Added to playlist');
      }, '[name="playlistName"]');
    const input = dialog.querySelector('[name="playlistName"]');
    input.addEventListener('input', () => input.setCustomValidity(''));
    input.select();
  }

  function playlistAddButton(r, i) {
    return `<button class="btn" data-action="pick-playlist" data-id="${r.id}" data-i="${i}">${ic('plus')}${ui('Add to playlist')}</button>`;
  }
  function picker(rid, i) {
    const r = byId(catalog().releases, rid);
    if (!r?.tracks[i]) return;
    const lists = playlistsHere();
    if (!lists.length) { nameDialog(null, {rid, i}); return; }
    showDialog(ui('Add to playlist'), `<p class="dialog-note">${esc(r.tracks[i][0])} · ${esc(artistOf(r).name)}</p>
      <div class="dialog-list">${lists.map(list => {
        const added = containsTrack(list, rid, i);
        return `<button type="button" class="library-row" data-list="${esc(list.id)}" ${added ? 'disabled' : ''}>
          ${ic(added ? 'check' : 'library')}<span><b>${esc(list.name)}</b><small>${added ? ui('Already added') : ui('{0} tracks', list.tracks.length)}</small></span></button>`;
      }).join('')}</div><button type="button" class="btn" data-new>${ic('plus')}${ui('New playlist')}</button>`);
    dialog.querySelector('[data-new]').onclick = () => nameDialog(null, {rid, i});
    for (const button of dialog.querySelectorAll('[data-list]')) button.onclick = () => {
      const list = playlistById(button.dataset.list);
      if (!list || containsTrack(list, rid, i)) return;
      list.tracks.push({rid, i});
      savePlaylists();
      closeDialog();
      render(true);
      toast('Added to playlist');
    };
  }
  function searchTracks(list) {
    showDialog(ui('Add tracks'), `<label class="dialog-field">${ui('Search by track or artist')}
      <input type="search" name="trackQuery" autocomplete="off"></label><div class="dialog-list" id="playlist-results"></div>`,
      null, null, '[name="trackQuery"]');
    const input = dialog.querySelector('input');
    const results = dialog.querySelector('#playlist-results');
    const all = catalog().releases.flatMap(r => {
      const artist = artistOf(r);
      return r.tracks.map((t, i) => ({r, i, name:t[0], artist:t[3] && r.source ? t[3] : artist.name,
        search:[t[0], artist.name, artist.aliases, r.source ? t[3] : '', r.title].join(' ').toLowerCase()}));
    });
    function filter() {
      const words = input.value.trim().toLowerCase().split(/\s+/);
      const rows = all.filter(t => words.every(word => t.search.includes(word))).slice(0,50);
      results.innerHTML = rows.map(({r, i, name, artist}) => {
        const added = containsTrack(list, r.id, i);
        return `<button type="button" class="library-row" data-id="${r.id}" data-i="${i}" ${added ? 'disabled' : ''}>
          ${cover(r, false)}<span><b>${esc(name)}</b><small>${esc(artist)}</small></span>${ic(added ? 'check' : 'plus')}</button>`;
      }).join('') || `<p class="dialog-note">${ui('No matching tracks')}</p>`;
    }
    input.oninput = filter;
    results.onclick = e => {
      const btn = e.target.closest('button[data-id]');
      if (!btn || btn.disabled) return;
      const rid = btn.dataset.id, i = +btn.dataset.i;
      if (containsTrack(list, rid, i)) return;
      list.tracks.push({rid, i});
      savePlaylists();
      btn.disabled = true;
      btn.lastElementChild.outerHTML = ic('check');
      render(true);
    };
    filter();
  }

  function rememberListen(rid, i, kind) {
    state.listens = [{rid, i, kind, collection:state.collection},
      ...state.listens.filter(x => x.collection !== state.collection || x.rid !== rid || x.i !== i || x.kind !== kind)].slice(0,60);
    store.set('listens', state.listens);
  }
  function listeningSection() {
    const recent = state.listens.filter(x => x.collection === state.collection);
    const rows = recent.map(x => {
      const r = byId(catalog().releases, x.rid);
      if (!r || (x.i !== null && !r.tracks[x.i])) return '';
      const title = x.i === null ? r.title : r.tracks[x.i][0];
      const label = x.kind === 'album' ? 'Opened album player' : x.kind === 'link' ? 'Opened track link' : 'Demo playback';
      return `<a class="library-row" href="${x.i === null ? relHref(r) : trackHref(r,x.i)}">${cover(r,false)}
        <span><b>${esc(title)}</b><small>${esc(artistOf(r).name)} · ${ui(label)}</small></span></a>`;
    }).join('');
    return `<section class="section"><div class="section-head"><h2>${ui('Recently listened')}</h2></div>
      ${rows ? `<div class="activity-list">${rows}</div>` : `<div class="empty">${ui('Your listening activity appears here.')}</div>`}</section>`;
  }
  function playlistsSection() {
    const lists = playlistsHere();
    return `<section class="section"><div class="section-head"><h2>${ui('Playlists')}</h2>
      <button class="btn btn-sm" data-action="playlist-new">${ic('plus')}${ui('New playlist')}</button></div>
      ${lists.length ? `<div class="playlist-shelf">${lists.map(list => {
        const r = byId(catalog().releases, list.tracks[0]?.rid);
        return `<a class="library-row" href="${playlistUrl(list)}">${r ? cover(r,false) : `<i class="list-tile">${ic('library')}</i>`}
          <span><b>${esc(list.name)}</b><small>${ui('{0} tracks',list.tracks.length)}</small></span></a>`;
      }).join('')}</div>` : `<div class="empty">${ui('No playlists yet.')}</div>`}</section>`;
  }
  function recommendationSection(list) {
    if (!list.tracks.length) return '';
    const choices = recommendPlaylistTracks(list, catalog().releases);
    return `<section class="section recommendations" id="playlist-recommendations">
      <div class="section-head"><div><h2 tabindex="-1">${ui('Recommended tracks')}</h2>
      <p>${ui('Based on the tracks in this playlist.')}</p></div>
      ${choices.length ? `<button class="btn btn-sm" data-action="recommend-add-all" data-id="${esc(list.id)}">${ic('plus')}${ui('Add all {0}', choices.length)}</button>` : ''}</div>
      ${choices.length ? `<ul>${choices.map(({r, i, reason}) => {
        const t = r.tracks[i];
        const why = ui(reason.label, ui(reason.value));
        return `<li class="recommended-track"><a class="library-row" href="${trackHref(r,i)}">${cover(r,false)}
          <span><b>${esc(t[0])}</b><small>${esc((r.source && t[3]) || artistOf(r).name)}</small><small class="match-reason">${esc(why)}</small></span></a>
          <button class="btn btn-sm" data-action="recommend-add" data-id="${esc(list.id)}" data-rid="${r.id}" data-i="${i}"
            aria-label="${esc(ui('Add {0} to playlist', t[0]))}">${ic('plus')}${ui('Add track')}</button></li>`;
      }).join('')}</ul>` : `<p class="empty">${ui('No more matches for these tracks. Try adding another artist or genre.')}</p>`}
      </section>`;
  }
  function addRecommendations(button) {
    const list = playlistById(button.dataset.id);
    if (!list) return;
    const buttons = button.dataset.action === 'recommend-add' ? [button] :
      button.closest('.recommendations').querySelectorAll('[data-action="recommend-add"]');
    let added = 0;
    for (const item of buttons) {
      const rid = item.dataset.rid, i = Number(item.dataset.i);
      if (!byId(catalog().releases, rid)?.tracks[i] || containsTrack(list, rid, i)) continue;
      list.tracks.push({rid, i});
      added++;
    }
    if (!added) return;
    savePlaylists();
    const restoreFocus = document.activeElement === button;
    const sectionTop = button.closest('.recommendations').getBoundingClientRect().top;
    render(true);
    const section = $('.recommendations');
    if (section) $('#main').scrollTop += section.getBoundingClientRect().top - sectionTop;
    if (restoreFocus) {
      const next = $('.recommendations [data-action="' + button.dataset.action + '"]') || $('.recommendations h2');
      next?.focus({preventScroll:true});
    }
    toast(ui('Added {0} to this playlist', added));
  }

  function viewPlaylist(list) {
    const rows = list.tracks.map(({rid,i}, n) => {
      const r = byId(catalog().releases, rid);
      if (!r?.tracks[i]) return '';
      const t = r.tracks[i];
      const play = r.source ? (t[2] ? `<a class="icon-btn" data-action="listen-link" data-id="${rid}" data-i="${i}" href="${esc(new URL(t[2],r.source))}" target="_blank" rel="noopener noreferrer" aria-label="${ui('Play')}">${ic('play')}</a>` :
        `<button class="icon-btn" data-action="album-player" data-id="${rid}" aria-label="${ui('Album player')}">${ic('play')}</button>`) :
        `<button class="icon-btn" data-action="playlist-play" data-id="${list.id}" data-n="${n}" aria-label="${ui(isNow(r,i) && state.player.playing ? 'Pause':'Play')}">${ic(isNow(r,i) && state.player.playing ? 'pause':'play')}</button>`;
      return `<li class="playlist-track">${play}<a class="library-row" href="${trackHref(r,i)}">${cover(r,false)}
        <span><b>${esc(t[0])}</b><small>${esc((r.source && t[3]) || artistOf(r).name)}</small></span></a>
        <button class="icon-btn" data-action="playlist-remove" data-id="${list.id}" data-n="${n}" aria-label="${ui('Remove from playlist')}" title="${ui('Remove from playlist')}">${ic('close')}</button></li>`;
    }).join('');
    return `<section class="page-head playlist-head"><a href="#/crate" class="tag">${ui('Back to crate')}</a>
      <h1>${esc(list.name)}</h1><p>${ui('{0} tracks', list.tracks.length)}</p>
      <div class="rel-actions">${!inPublished() && rows ? `<button class="btn btn-primary" data-action="playlist-play" data-start data-id="${list.id}" data-n="0">${ic('play')}${ui('Play playlist')}</button>` : ''}
      <button class="btn" data-action="playlist-search" data-id="${list.id}">${ic('plus')}${ui('Add tracks')}</button>
      ${rows ? `<button class="btn" data-action="recommend-show">${ui('Recommended tracks')}</button>` : ''}
      <button class="btn" data-action="playlist-rename" data-id="${list.id}">${ui('Rename playlist')}</button>
      <button class="btn" data-action="playlist-delete" data-id="${list.id}">${ui('Delete playlist')}</button></div></section>
      ${rows ? `<ol class="playlist-tracks">${rows}</ol>` : `<div class="empty">${ui('Add your first track.')}</div>`}
      ${recommendationSection(list)}`;
  }

  function viewCrate() {
    const rels = catalog().releases.filter(r => state.saved.has(r.id));
    const fol = catalog().artists.filter(a => state.following.has(a.id));
    const kept = catalogPosts().filter(p => state.savedPosts.has(p.id));
    return `
      <section class="page-head">
        <h1>${ui("Your crate")}</h1>
      </section>
      ${playlistsSection()}
      ${listeningSection()}
      <section class="section">
        <div class="section-head"><div><h2>${ui("Records")}</h2><p>${ui('{0} saved', rels.length)}</p></div></div>
        ${rels.length ? `<div class="grid">${rels.map(r => releaseCard(r)).join('')}</div>` : `<div class="empty">${ui("Records you save appear here.")}</div>`}
      </section>
      <section class="section">
        <div class="section-head"><div><h2>${ui("Following")}</h2><p>${ui('{0} artists', fol.length)}</p></div></div>
        ${fol.length ? `<div class="similar-row">${fol.map(s => `<a class="similar" href="#/artist/${s.id}">${avatar(s)}<b>${esc(s.name)}</b><span>${esc(s.loc)}</span></a>`).join('')}</div>` : `<div class="empty">${ui("Not following anyone yet.")}</div>`}
      </section>
      ${kept.length ? `<section class="section"><div class="section-head"><div><h2>${ui("Kept posts")}</h2></div></div><div style="max-width:620px">${kept.map(postHTML).join('')}</div></section>` : ''}`;
  }

  function viewSearch(q) {
    const s = q.trim().toLowerCase();
    const gnames = a => a.genres.map(g => searchText(GENRE[g].name) + ' ' + searchText(FAMILY[GENRE[g].family].name)).join(' ');
    const arts = catalog().artists.filter(a => [a.name, a.aliases, a.loc, a.label, gnames(a)].join(' ').toLowerCase().includes(s));
    const rels = catalog().releases.filter(r => [r.title, artistOf(r).name, artistOf(r).aliases, ...r.tags.map(searchText), gnames(r), ...r.tracks.map(t => t[0])].join(' ').toLowerCase().includes(s));
    const songs = s ? catalog().releases.flatMap(r => {
      const artist = artistOf(r);
      const artistMatches = [artist.name, artist.aliases].join(' ').toLowerCase().includes(s);
      return r.tracks.flatMap((track, i) => {
        const name = track[0], performer = (r.source && track[3]) || artist.name;
        return artistMatches || [name, performer].join(' ').toLowerCase().includes(s) ? [{ r, i, name, performer }] : [];
      });
    })
      .sort((a, b) => Number(b.name.toLowerCase() === s) - Number(a.name.toLowerCase() === s)).slice(0, 24) : [];
    const available = availableGenres();
    const genres = available.filter(g => searchText(g.name).toLowerCase().includes(s));
    const fams = FAMILIES.filter(f => available.some(g => g.family === f.id) && searchText(f.name).toLowerCase().includes(s));
    return `
      <section class="search-head"><p class="eyebrow" style="margin-top:24px">${ui("Search")}</p><h1>“${esc(q)}”</h1></section>
      ${genres.length || fams.length ? `<section class="section">
        <div class="section-head"><div><h2>${ui("Genres")}</h2><p>${ui("Opens Dig filtered to that genre")}</p></div></div>
        <div class="chip-row">
          ${fams.map(f => `<a class="chip" href="#/dig/family/${f.id}">${famDot(f.hue)}${esc(ui(f.name))}${ui(' (all)')}</a>`).join('')}
          ${genres.map(g => `<a class="chip" href="${genreHref(g.id)}">${famDot(FAMILY[g.family].hue)}${esc(ui(g.name))}</a>`).join('')}
        </div></section>` : ''}
      <section class="section">
        <div class="section-head"><div><h2>${ui("Artists")}</h2><p>${ui("“Dig in this style” finds records sharing their genres")}</p></div></div>
        ${arts.length ? `<div class="artist-results">${arts.slice(0, 24).map(a => `
          <div class="artist-row">
            <a href="#/artist/${a.id}" aria-label="${esc(a.name)}">${avatar(a)}</a>
            <div class="artist-row-txt"><a href="#/artist/${a.id}"><b>${esc(a.name)}</b></a><span>${a.loc ? esc(a.loc) + ' · ' : ''}${a.genres.map(g => esc(ui(GENRE[g].name))).join(', ')}</span></div>
            <a class="btn btn-sm" href="#/dig/like/${a.id}">${ic('compass')}${ui("Similar sound")}</a>
          </div>`).join('')}</div>` : `<div class="empty">${ui("No artists.")}</div>`}
      </section>
      <section class="section">
        ${songs.length ? `<div class="section-head"><h2>${ui('Tracks')}</h2></div><ul class="tracks official-tracks song-results">${songs.map(({r, i, name, performer}) =>
          `<li><a href="${trackHref(r,i)}">${ic('disc')}<b>${esc(name)}<small>${esc(performer)} · ${esc(r.title)}</small></b><time>${r.tracks[i][1] == null ? '—' : fmt(r.tracks[i][1])}</time></a></li>`).join('')}</ul>` : ''}
        <div class="section-head"><div><h2>${ui("Releases & tracks")}</h2></div></div>
        ${rels.length ? `<div class="grid">${rels.slice(0, 36).map(r => releaseCard(r)).join('')}</div>` : `<div class="empty">${ui("No releases.")}</div>`}
      </section>`;
  }

  // ---------------------------------------------------------------------------
  // Router
  // ---------------------------------------------------------------------------
  let lastRoute = '';
  function routeAvailable([page, kind, value]) {
    if (page === 'artist') return catalog().artists.some(a => a.id === kind);
    if (page === 'release' || page === 'track') return catalog().releases.some(r => r.id === kind);
    if (page !== 'dig') return true;
    if (kind === 'like') return catalog().artists.some(a => a.id === value);
    if (kind === 'mood') return !inPublished();
    if (kind === 'published-genre' && !inPublished()) return false;
    if (kind === 'genre' || kind === 'published-genre') return availableGenres().some(g => g.id === value);
    return true;
  }

  function applyDigRoute(kind, val) {
    state.f = emptyFilter();
    state.limit = PAGE;
    if (kind === 'published-genre') kind = 'genre';
    if (kind === 'genre' && GENRE[val]) { state.f.genres = [val]; pushTrail('tag', GENRE[val].name, location.hash); }
    else if (kind === 'family' && FAMILY[val]) { state.f.fams = [val]; pushTrail('tag', FAMILY[val].name, location.hash); }
    else if (kind === 'mood') {
      (MOODS.includes(val) ? state.f.moods : state.f.textures).push(val);
      pushTrail('tag', val, location.hash);
    } else if (kind === 'like') {
      const a = artistById.get(val);
      if (a) {
        state.f.genres = a.genres.slice();
        state.digMode = 'fine'; state.fineTab = 'tree';
        pushTrail('tag', 'like ' + a.name, location.hash);
      }
    }
  }

  function selectCollection(collection) {
    if (!Object.hasOwn(catalogs, collection) || state.collection === collection) return;
    const draft = $('#composer-text')?.value;
    state.queue = null;
    state.collection = collection;
    store.set('collection', collection);
    state.f = emptyFilter();
    state.limit = PAGE;
    state.sort = 'deep';
    state.fineTab = 'tree';
    state.gq = '';
    mapCache = null;
    stopTick();
    Object.assign(state.player, { rid: null, idx: 0, pos: 0, playing: false });
    state.streamingRecord = null;
    leaveDigSubroute();
    renderPlayer();
    render(false);
    if (draft) $('#composer-text').value = draft;
  }

  function render(keepScroll) {
    const finishNavigation = !keepScroll && rubatoInteractions.captureGroups([
      $('.nav[data-selection]'), $('.tabbar[data-selection]'), $('.tabs[data-selection]')
    ]);
    let parts = (location.hash.replace(/^#\/?/, '') || 'dig').split('/');
    if (!routeAvailable(parts)) {
      history.replaceState(null, '', '#/dig');
      parts = ['dig'];
    }
    if (parts[0] === 'crate' && parts[1] && !playlistById(parts[1])) {
      history.replaceState(null, '', '#/crate');
      parts = ['crate'];
    }
    const page = parts[0];
    let html = '';
    if (page === 'dig') {
      if (parts[1] && parts[2] && lastRoute !== location.hash) applyDigRoute(parts[1], decodeURIComponent(parts[2]));
      html = viewDig();
    } else if (page === 'feed') html = viewFeed();
    else if (page === 'artist') {
      const a = artistById.get(parts[1]);
      if (a && lastRoute.split('/')[2] !== parts[1]) { pushTrail('artist', a.name, '#/artist/' + a.id); state.wikiEditing = false; }
      html = viewArtist(parts[1], parts[2]);
    } else if (page === 'release') {
      const r = byId(catalog().releases, parts[1]);
      if (r && lastRoute !== location.hash) pushTrail('release', r.title, location.hash);
      html = viewRelease(parts[1]);
    } else if (page === 'track') {
      if (lastRoute !== location.hash) state.lyricEditing = false;
      html = viewTrack(parts[1], parts[2]);
    } else if (page === 'crate') html = parts[1] && playlistById(parts[1]) ? viewPlaylist(playlistById(parts[1])) : viewCrate();
    else if (page === 'search') html = viewSearch(decodeURIComponent(parts.slice(1).join('/')));
    else html = viewDig();

    const main = $('#main');
    const scroll = main.scrollTop;
    const gmap = $('#gmap');
    const mapScroll = gmap ? [gmap.scrollLeft, gmap.scrollTop] : null;
    const view = $('#view');
    view.innerHTML = html;
    if (keepScroll) {
      main.scrollTop = scroll;
      const g2 = $('#gmap');
      if (g2 && mapScroll) { g2.scrollLeft = mapScroll[0]; g2.scrollTop = mapScroll[1]; }
    } else {
      if (view.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        view.animate([{ opacity: 0.75, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], {
          duration: 230, easing: 'cubic-bezier(.22,.61,.36,1)'
        });
      }
      if (lastRoute.split('/')[2] !== parts[1] || page !== 'artist') main.scrollTop = 0;
    }
    const g3 = $('#gmap');
    if (g3 && !(keepScroll && mapScroll)) { g3.scrollLeft = (MAP_W - g3.clientWidth) / 2; g3.scrollTop = (MAP_H - g3.clientHeight) / 2; }

    document.querySelectorAll('[data-nav]').forEach(n => {
      n.classList.toggle('active', n.dataset.nav === page);
      if (n.dataset.nav === page) n.setAttribute('aria-current', 'page');
      else n.removeAttribute('aria-current');
    });
    if (finishNavigation) finishNavigation();
    lastRoute = location.hash;
    renderLibrary();
    renderNP();
  }

  // ---------------------------------------------------------------------------
  // Left sidebar: library (followed artists, saved records, dig trail)
  // ---------------------------------------------------------------------------
  function renderLibrary() {
    const el = $('#side-lib');
    if (!el) return;
    const tab = state.libTab;
    let rows = '';
    if (tab === 'artists') {
      const list = catalog().artists.filter(a => state.following.has(a.id));
      rows = list.length ? list.map(a => `
        <li><a class="lib-row ${location.hash.startsWith('#/artist/' + a.id) ? 'here' : ''}" href="#/artist/${a.id}">${avatar(a)}
          <span><b>${esc(a.name)}</b><small>${ui('Artist · {0}', esc(ui(GENRE[a.genres[0]].name)))}</small></span>
          ${state.player.rid && artistOf(byId(RELEASES, state.player.rid)).id === a.id && state.player.playing ? '<span class="eq"><i></i><i></i><i></i></span>' : ''}</a></li>`).join('')
        : `<li class="trail-empty">${ui("Artists you follow appear here.")}</li>`;
    } else if (tab === 'records') {
      const list = catalog().releases.filter(r => state.saved.has(r.id));
      rows = list.length ? list.map(r => `
        <li><a class="lib-row sq ${location.hash === relHref(r) ? 'here' : ''}" href="${relHref(r)}">${cover(r, false)}
          <span><b>${esc(r.title)}</b><small>${esc(ui(r.type))} · ${esc(artistOf(r).name)}</small></span>
          ${isNow(r) && state.player.playing ? '<span class="eq"><i></i><i></i><i></i></span>' : ''}</a></li>`).join('')
        : `<li class="trail-empty">${ui("Records you save appear here.")}</li>`;
    } else {
      const trail = state.trail.filter(t => t.collection ? t.collection === state.collection : routeAvailable(t.href.slice(2).split('/')));
      rows = trail.length ? `<ol class="trail">${trail.map(t =>
        `<li><a href="${t.href}"><span class="k">${t.kind === 'tag' ? '#' : ''}</span>${esc(t.kind === 'tag' ? ui(t.label) : t.label)}</a></li>`).join('')}</ol>`
        : `<li class="trail-empty">${ui("Genres and artists you visit are listed here.")}</li>`;
    }
    const scroll = el.querySelector('.lib-list') ? el.querySelector('.lib-list').scrollTop : 0;
    el.innerHTML = `
      <div class="lib-head"><p class="lib-title">${ui("Your library")}</p></div>
      <div class="lib-tabs" data-selection="library">
        ${[['artists', 'Artists'], ['records', 'Records'], ['trail', 'Trail']].map(([k, l]) =>
          `<button class="chip ${tab === k ? 'on' : ''}" data-action="lib-tab" data-t="${k}">${ui(l)}</button>`).join('')}
      </div>
      <ul class="lib-list">${rows}</ul>`;
    el.querySelector('.lib-list').scrollTop = scroll;
  }

  // ---------------------------------------------------------------------------
  // Right panel: now playing (artwork, Song DNA, lyrics, artist, credits, next up)
  // ---------------------------------------------------------------------------
  function nextOf(p) {
    if (state.queue) {
      const next = queuedTrack(p, 1);
      return next && {r: byId(RELEASES,next.rid), i:next.i};
    }
    const r = byId(RELEASES, p.rid);
    if (p.idx + 1 < r.tracks.length) return { r, i: p.idx + 1 };
    const nr = RELEASES[(RELEASES.indexOf(r) + 1) % RELEASES.length];
    return { r: nr, i: 0 };
  }

  function renderNP() {
    const el = $('#np');
    document.querySelector('.app').classList.toggle('np-open', state.npOpen);
    const btn = $('#np-btn');
    if (btn) btn.classList.toggle('on', state.npOpen);
    if (!state.npOpen) { el.innerHTML = ''; return; }
    const scroll = el.scrollTop;
    const p = state.player;
    if (state.streamingRecord || (!p.rid && inPublished())) {
      const record = state.streamingRecord || published[0];
      el.innerHTML = `<div class="np-head"><b>${ui(state.streamingRecord ? 'Album player' : 'Selection')}</b><button class="icon-btn" data-action="np-toggle" aria-label="${ui('Close panel')}">${ic('close')}</button></div>
        <div class="np-empty">${releaseCard(record)}</div>`;
      return;
    }
    if (!p.rid) {
      const pickR = RELEASES.slice().sort((a, b) => a.diggers - b.diggers)[0];
      el.innerHTML = `
        <div class="np-head"><b>${ui("Now playing")}</b><button class="icon-btn" data-action="np-toggle" aria-label="${ui("Close panel")}">${ic('close')}</button></div>
        <div class="np-empty">
          <p>${ui("Nothing is playing. Start a track to see its lyrics, credits and Song DNA here.")}</p>
          <p class="eyebrow" style="margin-top:22px">${ui("Least dug")}</p>
          <ul class="mini-tracks">${trackRow({ r: pickR, i: 0, t: pickR.tracks[0] }, ui('{0} diggers', pickR.diggers))}</ul>
        </div>`;
      return;
    }
    const r = byId(RELEASES, p.rid), a = artistOf(r), t = r.tracks[p.idx], info = trackInfo(r, p.idx), k = info.key;
    const nx = nextOf(p);
    const credits = info.credits;
    el.innerHTML = `
      <div class="np-head">
        <a href="${relHref(r)}" title="${ui("Open album")}"><b>${esc(r.title)}</b></a>
        <span>
          <a class="icon-btn" href="${trackHref(r, p.idx)}" title="${ui("Open song page")}" aria-label="${ui("Open song page")}">${ic('expand')}</a>
          <button class="icon-btn" data-action="np-toggle" aria-label="${ui("Close panel")}">${ic('close')}</button>
        </span>
      </div>
      <a class="np-art" href="${relHref(r)}" aria-label="${esc(r.title)}">${cover(r, false)}</a>
      <div class="np-title">
        <div><a href="${trackHref(r, p.idx)}"><h3>${esc(t[0])}</h3></a><a class="np-artist" href="#/artist/${a.id}">${esc(a.name)}</a></div>
        <span>
          <button class="icon-btn" data-action="toast" data-msg="Link copied" aria-label="${ui("Share")}">${ic('share')}</button>
          <button class="icon-btn ${state.saved.has(r.id) ? 'on' : ''}" data-action="save" data-id="${r.id}" aria-label="${ui("Save")}">${ic(state.saved.has(r.id) ? 'heart-fill' : 'heart')}</button>
        </span>
      </div>

      <section class="np-card">
        <div class="np-card-head"><h4>${ui("Song DNA")}</h4><a class="tag" href="${trackHref(r, p.idx)}">${ui("Show all")}</a></div>
        <div class="np-kb"><span><b>${keyName(k)}</b> ${ui(k.m === 'min' ? 'minor' : 'major')}</span><span><b>${camelotStr(k)}</b> Camelot</span><span><b>${t[3]}</b> BPM</span></div>
        ${songDNA(r, p.idx, true)}
      </section>

      <section class="np-card">
        <div class="np-card-head"><h4>${ui("Lyrics")}</h4>${lyricsFor(r, p.idx) ? `<a class="tag" href="${trackHref(r, p.idx)}">${ui("Show all")}</a>` : ''}</div>
        ${lyricsBlock(r, p.idx, 5)}
      </section>

      ${artistCard(a)}

      <section class="np-card">
        <div class="np-card-head"><h4>${ui("Credits")}</h4><a class="tag" href="${trackHref(r, p.idx)}">${ui("Show all")}</a></div>
        <ul class="credit-list">${credits.slice(0, 3).map(c => creditRow(c)).join('')}</ul>
      </section>

      <section class="np-card">
        <div class="np-card-head"><h4>${ui("Next up")}</h4></div>
        ${nx ? `<ul class="mini-tracks">${trackRow({ r: nx.r, i: nx.i, t: nx.r.tracks[nx.i] })}</ul>` : '<span>—</span>'}
      </section>`;
    el.scrollTop = scroll;
  }

  // ---------------------------------------------------------------------------
  // Player (simulated playback: no audio files in the prototype)
  // ---------------------------------------------------------------------------
  let tick = null;

  function playTrack(rid, idx, queue = null, restart = false) {
    state.queue = queue;
    state.streamingRecord = null;
    const p = state.player;
    if (!restart && p.rid === rid && p.idx === idx) { togglePlay(); return; }
    Object.assign(p, { rid, idx, pos: 0, playing: true });
    rememberListen(rid, idx, 'demo');
    startTick();
    renderPlayer();
    render(true);
  }

  function togglePlay() {
    const p = state.player;
    if (!p.rid && inPublished()) { openAlbumPlayer(published[0]); return; }
    if (!p.rid) { playTrack(RELEASES[0].id, 0); return; }
    p.playing = !p.playing;
    if (p.playing) rememberListen(p.rid, p.idx, 'demo');
    p.playing ? startTick() : stopTick();
    renderPlayer();
    render(true);
  }

  function queuedTrack(p, dir) {
    const items = state.queue.tracks;
    const n = items.findIndex(t => t.rid === p.rid && t.i === p.idx);
    return items[Math.max(0, n + dir)];
  }
  function step(dir) {
    const p = state.player;
    if (!p.rid) return;
    const r = byId(RELEASES, p.rid);
    if (state.queue) {
      const next = queuedTrack(p, dir);
      if (!next) {
        p.playing = false;
        p.pos = 0;
        stopTick();
        renderPlayer();
        render(true);
        return;
      }
      Object.assign(p, {rid:next.rid, idx:next.i, pos:0, playing:true});
      rememberListen(next.rid, next.i, 'demo');
      startTick();
      renderPlayer();
      render(true);
      return;
    }
    let i = p.idx + dir;
    let rid = p.rid;
    if (i >= r.tracks.length) { const ni = (RELEASES.indexOf(r) + 1) % RELEASES.length; rid = RELEASES[ni].id; i = 0; }
    if (i < 0) i = 0;
    Object.assign(p, { rid, idx: i, pos: 0, playing: true });
    rememberListen(rid, i, 'demo');
    startTick();
    renderPlayer();
    render(true);
  }

  function startTick() {
    stopTick();
    tick = setInterval(() => {
      const p = state.player;
      const dur = byId(RELEASES, p.rid).tracks[p.idx][1];
      p.pos += 1;
      if (p.pos >= dur) { step(1); return; }
      updateProgress();
    }, 1000);
  }
  function stopTick() { clearInterval(tick); tick = null; }

  function updateProgress() {
    const p = state.player;
    if (!p.rid) return;
    const dur = byId(RELEASES, p.rid).tracks[p.idx][1];
    const fill = $('.pl-fill'), cur = $('#pl-cur');
    if (fill) fill.style.width = (p.pos / dur * 100) + '%';
    if (cur) cur.textContent = fmt(p.pos);
  }

  function openAlbumPlayer(record) {
    stopTick();
    Object.assign(state.player, { rid: null, idx: 0, pos: 0, playing: false });
    state.queue = null;
    state.streamingRecord = record;
    rememberListen(record.id, null, 'album');
    renderPlayer();
    render(true);
    $('#player iframe')?.focus();
  }

  function renderPlayer() {
    const p = state.player, el = $('#player');
    const record = state.streamingRecord;
    el.classList.toggle('official-player', !!record);
    el.classList.toggle('spotify-player', !!record?.spotify);
    if (record) {
      // Keep the embed mounted while navigating, saving, or changing the UI language.
      if (el.dataset.releaseId !== record.id) {
        const service = record.spotify ? 'Spotify' : 'Bandcamp';
        const playerUrl = record.spotify ? `https://open.spotify.com/embed/album/${record.spotify}` :
          `https://bandcamp.com/EmbeddedPlayer/album=${record.bandcamp}/size=small/bgcol=333333/linkcol=ffffff/transparent=true/`;
        el.innerHTML = `<iframe title="${service} · ${esc(record.title)}" src="${playerUrl}" allow="autoplay; encrypted-media"></iframe>
          <a class="btn btn-sm" href="${esc(record.source)}" target="_blank" rel="noopener noreferrer">${service} ${ic('arrow')}</a>
          <button class="icon-btn" data-action="close-album-player">${ic('close')}</button>`;
        el.dataset.releaseId = record.id;
      }
      el.querySelector('button').setAttribute('aria-label', ui('Close player'));
      return;
    }
    delete el.dataset.releaseId;
    if (!p.rid) {
      el.innerHTML = `
        <div class="pl-now"><span class="pl-empty">${ui("Nothing playing")}</span></div>
        <div class="pl-center"><div class="pl-ctrls"><button class="pl-play" data-action="toggle" aria-label="${ui("Play")}">${ic('play')}</button></div></div>
        <div class="pl-right">${npButton()}</div>`;
      return;
    }
    const r = byId(RELEASES, p.rid), a = artistOf(r), t = r.tracks[p.idx], k = parseKey(t[2]);
    el.innerHTML = `
      <div class="pl-now">
        <a href="${relHref(r)}" aria-label="${esc(r.title)}">${cover(r, false)}</a>
        <div class="pl-now-txt"><a class="pl-song" href="${trackHref(r, p.idx)}"><b>${esc(t[0])}</b></a><a href="#/artist/${a.id}">${esc(a.name)}</a> · <a href="${relHref(r)}">${esc(r.title)}</a></div>
        <button class="icon-btn ${state.saved.has(r.id) ? 'on' : ''}" data-action="save" data-id="${r.id}" aria-label="${ui("Save")}">${ic(state.saved.has(r.id) ? 'heart-fill' : 'heart')}</button>
      </div>
      <div class="pl-center">
        <div class="pl-ctrls">
          <button class="icon-btn" data-action="prev" aria-label="${ui("Previous")}">${ic('prev')}</button>
          <button class="pl-play" data-action="toggle" aria-label="${ui(p.playing ? 'Pause' : 'Play')}">${ic(p.playing ? 'pause' : 'play')}</button>
          <button class="icon-btn" data-action="next" aria-label="${ui("Next")}">${ic('next')}</button>
        </div>
        <div class="pl-bar"><span id="pl-cur">${fmt(p.pos)}</span><div class="pl-track" data-action="seek"><div class="pl-fill" style="width:${p.pos / t[1] * 100}%"></div></div><span>${fmt(t[1])}</span></div>
      </div>
      <div class="pl-right">
        <span class="pl-kb">${keyName(k)} · ${camelotStr(k)} · ${t[3]} BPM</span>
        <a class="pl-support" href="#/artist/${a.id}/links">${ui('Support · ${0}', r.price)}</a>
        ${npButton()}
      </div>`;
  }

  function npButton() {
    return `<button class="icon-btn ${state.npOpen ? 'on' : ''}" id="np-btn" data-action="np-toggle" title="${ui("Now playing panel")}" aria-label="${ui("Toggle now playing panel")}">${ic('panel')}</button>`;
  }

  // ---------------------------------------------------------------------------
  // Misc
  // ---------------------------------------------------------------------------
  let toastT;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = ui(msg);
    t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('show'), 2200);
  }

  function localizeShell() {
    document.querySelectorAll('[data-ui]').forEach(node => { node.textContent = ui(node.dataset.ui); });
    for (const attr of ['aria-label', 'title', 'placeholder']) {
      document.querySelectorAll('[data-ui-' + attr + ']').forEach(node => {
        node.setAttribute(attr, ui(node.getAttribute('data-ui-' + attr)));
      });
    }
    languageMenu.sync();
    settingsMenu.sync();
  }

  function changeLanguage(language) {
    if (!['ko', 'en'].includes(language) || language === document.documentElement.lang) return;
    // Route rendering replaces these controls. Keep any unpublished edits in memory.
    const fields = [...document.querySelectorAll('#composer-text, #composer-about, #lyrics-edit, #add-link input')];
    const drafts = fields.map(field => [field.id ? '#' + field.id : '#add-link [name="' + field.name + '"]', field.value]);
    const wiki = [...document.querySelectorAll('.wiki-text[contenteditable="true"]')].map(node => node.innerHTML);
    document.documentElement.lang = language;
    mapCache = null;
    try { localStorage.setItem('rubato-language', language); } catch { /* Session-only setting. */ }
    localizeShell();
    renderPlayer();
    render(true);
    drafts.forEach(([selector, value]) => { const field = $(selector); if (field) field.value = value; });
    document.querySelectorAll('.wiki-text[contenteditable="true"]').forEach((node, i) => { node.innerHTML = wiki[i]; });
    $('#toast').classList.remove('show');
  }

  function setTheme(t, persist = true) {
    document.documentElement.setAttribute('data-theme', t);
    if (persist) {
      try { localStorage.setItem('rubato-theme', t); } catch { /* Session-only theme. */ }
    }
    document.querySelectorAll('.theme-label').forEach(n => { n.textContent = t === 'dark' ? 'Light mode' : 'Dark mode'; });
  }

  // ---------------------------------------------------------------------------
  // Events (delegated)
  // ---------------------------------------------------------------------------
  let dragged = false;

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    if (dragged && el.closest('#gmap')) { dragged = false; return; }
    // a link inside a clickable row (e.g. a track title) navigates instead of triggering the row
    const link = e.target.closest('a[href]');
    if (link && link !== el && el.contains(link)) return;
    const act = el.dataset.action, id = el.dataset.id;
    const finishButton = rubatoInteractions.afterButtonAction(el);

    switch (act) {
      case 'reset-data': resetDialog(); break;
      case 'playlist-new': nameDialog(null, null); break;
      case 'pick-playlist': picker(id, +el.dataset.i); break;
      case 'playlist-search': searchTracks(playlistById(id)); break;
      case 'recommend-show': {
        const heading = $('.recommendations h2');
        heading?.focus({preventScroll:true});
        heading?.scrollIntoView({block:'start', behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
        break;
      }
      case 'recommend-add':
      case 'recommend-add-all': addRecommendations(el); break;
      case 'playlist-rename': nameDialog(playlistById(id), null); break;
      case 'playlist-remove': {
        const list = playlistById(id);
        list.tracks.splice(+el.dataset.n, 1);
        savePlaylists();
        if (state.queue?.id === id && !containsTrack(list, state.player.rid, state.player.idx)) state.queue = null;
        render(true);
        break;
      }
      case 'playlist-delete': {
        const list = playlistById(id);
        showDialog(ui('Delete playlist'), '<p>' + esc(ui('Delete “{0}”?', list.name)) + '</p>', 'Delete playlist', () => {
          state.playlists = state.playlists.filter(x => x.id !== id);
          if (state.queue?.id === id) state.queue = null;
          savePlaylists();
          closeDialog();
          location.hash = '#/crate';
        });
        break;
      }
      case 'playlist-play': {
        const list = playlistById(id);
        const t = list.tracks[+el.dataset.n];
        playTrack(t.rid, t.i, list, el.hasAttribute('data-start') || state.queue !== list);
        break;
      }
      case 'listen-link':
        rememberListen(id, +el.dataset.i, 'link');
        break;
      case 'np-toggle':
        state.npOpen = !state.npOpen; store.set('np', state.npOpen);
        renderNP();
        break;
      case 'lib-tab': state.libTab = el.dataset.t; store.set('libtab', state.libTab); renderLibrary(); break;
      case 'lyrics-edit': state.lyricEditing = true; render(true); break;
      case 'lyrics-cancel': state.lyricEditing = false; render(true); break;
      case 'lyrics-save': {
        const txt = $('#lyrics-edit').value.replace(/\s+$/, '');
        const key = id + ':' + el.dataset.i;
        if (txt) state.lyricEdits[key] = txt.split('\n'); else delete state.lyricEdits[key];
        store.set('lyrics', state.lyricEdits);
        state.lyricEditing = false;
        toast('Lyrics saved');
        render(true);
        break;
      }
      case 'theme':
        setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
        break;
      case 'dig-mode': state.digMode = el.dataset.mode; store.set('digmode', state.digMode); render(true); break;
      case 'fine-tab': state.fineTab = el.dataset.t; render(true); break;
      case 'f-toggle': {
        const k = el.dataset.k, v = el.dataset.v;
        // a genre inside a selected scene: un-select the scene, keep its other genres
        if (inPublished() && state.digMode === 'simple' && k === 'genres' && state.f.fams.includes(GENRE[v].family)) {
          state.f.fams = state.f.fams.filter(fam => fam !== GENRE[v].family);
          toggleIn(k, v);
          pushTrail('tag', GENRE[v].name, genreHref(v));
        } else if (k === 'genres' && GENRE[v] && state.f.fams.includes(GENRE[v].family)) {
          const fam = GENRE[v].family;
          state.f.fams = state.f.fams.filter(x => x !== fam);
          const members = inPublished() ? FAMILY[fam].genres.filter(g => publishedCounts.has(g)) : FAMILY[fam].demoGenres;
          members.forEach(g => { if (g !== v && !state.f.genres.includes(g)) state.f.genres.push(g); });
          state.limit = PAGE;
        } else {
          const added = toggleIn(k, v);
          if (added && k === 'genres') pushTrail('tag', GENRE[v].name, genreHref(v));
          if (added && k === 'fams') { state.f.genres = state.f.genres.filter(g => GENRE[g].family !== v); pushTrail('tag', FAMILY[v].name, '#/dig/family/' + v); }
          if (added && (k === 'moods' || k === 'textures')) pushTrail('tag', v, moodHref(v));
        }
        leaveDigSubroute();
        render(true);
        break;
      }
      case 'unfilter': {
        const k = el.dataset.k;
        if (k === 'bpm') state.f.bpm = null; else toggleIn(k, el.dataset.v);
        leaveDigSubroute();
        render(true);
        break;
      }
      case 'clear-filters': state.f = emptyFilter(); state.limit = PAGE; leaveDigSubroute(); render(true); break;
      case 'key-mode': state.f.keyMode = el.dataset.m; render(true); break;
      case 'bpm-preset': state.f.bpm = JSON.parse(el.dataset.v); state.limit = PAGE; render(true); break;
      case 'half': state.f.half = el.checked; render(true); break;
      case 'more': state.limit += PAGE; render(true); break;
      case 'sort': state.sort = el.dataset.sort; render(true); break;
      case 'wander': state.sort = 'random'; state.shuffleSeed++; render(true); break;
      case 'play-release': {
        state.queue = null;
        e.preventDefault();
        const p = state.player;
        if (p.rid === id) togglePlay(); else playTrack(id, +(el.dataset.i || 0));
        break;
      }
      case 'play-track': playTrack(id, +el.dataset.i); break;
      case 'album-player': openAlbumPlayer(byId(published, id)); break;
      case 'close-album-player':
        state.streamingRecord = null; renderPlayer(); renderNP(); break;
      case 'toggle': togglePlay(); break;
      case 'next': step(1); break;
      case 'prev': step(-1); break;
      case 'seek': {
        const p = state.player;
        if (!p.rid) break;
        const rect = el.getBoundingClientRect();
        p.pos = Math.floor((e.clientX - rect.left) / rect.width * byId(RELEASES, p.rid).tracks[p.idx][1]);
        updateProgress();
        break;
      }
      case 'save': {
        e.preventDefault();
        const on = !state.saved.has(id);
        on ? state.saved.add(id) : state.saved.delete(id);
        store.set('saved', [...state.saved]);
        toast(on ? 'Saved to your crate' : 'Removed from your crate');
        renderPlayer(); render(true);
        break;
      }
      case 'save-post': {
        const on = !state.savedPosts.has(id);
        on ? state.savedPosts.add(id) : state.savedPosts.delete(id);
        store.set('savedposts', [...state.savedPosts]);
        render(true);
        break;
      }
      case 'follow': {
        const on = !state.following.has(id);
        on ? state.following.add(id) : state.following.delete(id);
        store.set('following', [...state.following]);
        toast(on ? 'Following' : 'Unfollowed');
        render(true);
        break;
      }
      case 'feed-filter': state.feedFilter = el.dataset.f; render(true); break;
      case 'buy': toast('Checkout is not part of the prototype'); break;
      case 'go': location.hash = el.dataset.href; break;
      case 'toast': e.preventDefault(); toast(el.dataset.msg); break;
      case 'wiki-edit': state.wikiEditing = true; render(true); break;
      case 'wiki-cancel': state.wikiEditing = false; render(true); break;
      case 'wiki-save': {
        const edits = state.wikiEdits[id] || {};
        document.querySelectorAll('#wiki-doc .wiki-text').forEach(n => { edits[n.dataset.sec] = n.innerHTML; });
        edits.__revs = [['you', 'Edited the page', 'just now']].concat(edits.__revs || []);
        state.wikiEdits[id] = edits;
        store.set('wiki', state.wikiEdits);
        state.wikiEditing = false;
        toast('Edit saved');
        render(true);
        break;
      }
    }
    finishButton();
  });

  // Live inputs that must not re-render while you type / drag
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'genre-q') {
      state.gq = t.value;
      const q = t.value.trim().toLowerCase();
      document.querySelectorAll('#gtree .gblock').forEach(b => {
        let vis = 0;
        b.querySelectorAll('.gchip').forEach(c => { const show = !q || c.dataset.name.includes(q); c.classList.toggle('hidden', !show); if (show) vis++; });
        b.classList.toggle('hidden', !vis);
      });
    } else if (t.dataset.range) {
      const [loEl, hiEl] = document.querySelectorAll('.range2 input');
      let lo = +loEl.value, hi = +hiEl.value;
      if (lo > hi) { if (t.dataset.range === 'lo') { lo = hi; loEl.value = lo; } else { hi = lo; hiEl.value = hi; } }
      state.f.bpm = (lo === 50 && hi === 250) ? null : [lo, hi];
      $('#bpm-read').textContent = state.f.bpm ? lo + '–' + hi + ' BPM' : ui('Any BPM');
      const fill = $('#bpm-fill');
      fill.style.left = (lo - 50) / 2 + '%'; fill.style.right = (250 - hi) / 2 + '%';
    }
  });
  document.addEventListener('change', e => {
    if (e.target.dataset && e.target.dataset.range) { state.limit = PAGE; render(true); }
  });

  // Drag to pan the genre map
  let pan = null;
  document.addEventListener('pointerdown', e => {
    const m = e.target.closest('#gmap');
    if (!m || e.button !== 0) return;
    pan = { m, x: e.clientX, y: e.clientY, sl: m.scrollLeft, st: m.scrollTop };
    dragged = false;
  });
  document.addEventListener('pointermove', e => {
    if (!pan) return;
    const dx = e.clientX - pan.x, dy = e.clientY - pan.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) { dragged = true; pan.m.classList.add('panning'); }
    if (dragged) { pan.m.scrollLeft = pan.sl - dx; pan.m.scrollTop = pan.st - dy; }
  });
  document.addEventListener('pointerup', () => { if (pan) pan.m.classList.remove('panning'); pan = null; setTimeout(() => { dragged = false; }, 0); });

  document.addEventListener('submit', e => {
    if (e.target.id === 'search-form') {
      e.preventDefault();
      const q = $('#search-input').value.trim();
      if (q) location.hash = '#/search/' + encodeURIComponent(q);
    } else if (e.target.id === 'composer') {
      e.preventDefault();
      const text = $('#composer-text').value.trim();
      if (!text) return;
      const about = $('#composer-about').value || undefined;
      state.myPosts.unshift({ id: 'me' + Date.now(), user: 'me', time: 'now', kind: 'note', collection: state.collection, about, text });
      store.set('posts', state.myPosts);
      toast('Posted');
      render(true);
    } else if (e.target.id === 'add-link') {
      e.preventDefault();
      const f = e.target, id = f.dataset.id;
      const url = f.url.value.trim().replace(/^https?:\/\//, '');
      (state.fanLinks[id] = state.fanLinks[id] || []).push({ label: f.label.value.trim(), domain: url, ico: 'archive', kind: 'fan', by: 'you' });
      store.set('fanlinks', state.fanLinks);
      toast('Link added');
      render(true);
    }
  });

  document.addEventListener('keydown', e => {
    if (!dialog.open && !state.streamingRecord && e.code === 'Space' && !e.target.closest('input, textarea, [contenteditable="true"], select, button, a[href]')) {
      e.preventDefault();
      togglePlay();
    }
  });

  window.addEventListener('hashchange', () => {
    if (dialog.open) closeDialog();
    // on narrow screens the panel is an overlay: get it out of the way after following a link
    if (window.innerWidth <= 1280) state.npOpen = false;
    render(false);
  });

  window.addEventListener('storage', e => {
    if (!['rubato-playlists', 'rubato-listens', 'rubato-trail'].includes(e.key)) return;
    const key = e.key.slice(7);
    state[key] = store.get(key, []);
    if (key === 'playlists') {
      if (dialog.open) closeDialog();
      if (state.queue) state.queue = playlistById(state.queue.id) || null;
    }
    render(true);
  });

  // Boot
  const languageMenu = rubatoInteractions.choiceMenu('language', () => document.documentElement.lang, changeLanguage);
  const settingsMenu = rubatoInteractions.choiceMenu('settings', () => state.collection, selectCollection);
  localizeShell();
  setTheme(document.documentElement.getAttribute('data-theme') || 'dark', false);
  renderPlayer();
  render(false);
})();
