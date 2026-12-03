/* rubato prototype: a no-build, hash-routed single page app. */
(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // State (persisted to localStorage where it makes sense)
  // ---------------------------------------------------------------------------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('rubato-' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { localStorage.setItem('rubato-' + k, JSON.stringify(v)); },
  };

  const state = {
    saved: new Set(store.get('saved', [])),
    following: new Set(store.get('following', ['moth-cartography'])),
    trail: store.get('trail', []),
    wikiEdits: store.get('wiki', {}),
    fanLinks: store.get('fanlinks', {}),
    myPosts: store.get('posts', []),
    savedPosts: new Set(store.get('savedposts', [])),
    tags: [],
    sort: 'deep',
    shuffleSeed: 0,
    feedFilter: 'all',
    wikiEditing: false,
    player: { rid: null, idx: 0, pos: 0, playing: false },
  };

  const byId = (arr, id) => arr.find(x => x.id === id);
  const artistOf = r => byId(ARTISTS, r.artist);
  const releasesOf = aid => RELEASES.filter(r => r.artist === aid);
  const $ = sel => document.querySelector(sel);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const tagHref = t => '#/dig/tag/' + encodeURIComponent(t);

  // ---------------------------------------------------------------------------
  // Generated art (no image assets: gradients + grain)
  // ---------------------------------------------------------------------------
  function artBg(hues, style) {
    const [a, b] = hues;
    switch (style % 4) {
      case 1: return `repeating-linear-gradient(${a % 180}deg, hsl(${a} 55% 46%) 0 9px, hsl(${b} 38% 16%) 9px 22px)`;
      case 2: return `conic-gradient(from ${a}deg at 62% 38%, hsl(${a} 60% 52%), hsl(${b} 45% 24%), hsl(${(a + b) / 2} 50% 40%), hsl(${a} 60% 52%))`;
      case 3: return `repeating-radial-gradient(circle at 50% 115%, hsl(${a} 52% 48%) 0 12px, hsl(${b} 40% 18%) 12px 26px)`;
      default: return `radial-gradient(circle at 30% 28%, hsl(${a} 65% 58%) 0, transparent 55%), radial-gradient(circle at 80% 85%, hsl(${b} 55% 45%) 0, transparent 50%), linear-gradient(135deg, hsl(${b} 35% 16%), hsl(${a} 40% 10%))`;
    }
  }

  const cover = (r, label = true) =>
    `<div class="cover" style="background:${artBg(r.hues, r.style)}">${label ? `<span class="cover-label">${esc(r.type)} · ${r.year}</span>` : ''}</div>`;

  const avatar = (who, cls = '') =>
    `<div class="avatar ${cls}" style="background:${artBg(who.hues, 0)}">${esc(who.initials)}</div>`;

  // ---------------------------------------------------------------------------
  // Dig trail: every artist / tag you move through is breadcrumbed
  // ---------------------------------------------------------------------------
  function pushTrail(kind, label, href) {
    const last = state.trail[state.trail.length - 1];
    if (last && last.href === href) return;
    state.trail = state.trail.filter(t => t.href !== href);
    state.trail.push({ kind, label, href });
    state.trail = state.trail.slice(-8);
    store.set('trail', state.trail);
    renderTrail();
  }

  function renderTrail() {
    const el = $('#side-trail');
    if (!state.trail.length) {
      el.innerHTML = '<li class="trail-empty">Follow a tag or an artist. Your path through the music shows up here.</li>';
      return;
    }
    el.innerHTML = state.trail.map(t =>
      `<li><a href="${t.href}"><span class="k">${t.kind === 'tag' ? '#' : '◦'}</span>${esc(t.label)}</a></li>`).join('');
  }

  // ---------------------------------------------------------------------------
  // Components
  // ---------------------------------------------------------------------------
  function releaseCard(r) {
    const a = artistOf(r);
    const isNow = state.player.rid === r.id && state.player.playing;
    return `
      <article class="card">
        <a href="#/artist/${a.id}">${cover(r)}</a>
        <button class="card-save ${state.saved.has(r.id) ? 'on' : ''}" data-action="save" data-id="${r.id}" aria-label="Save to crate">${state.saved.has(r.id) ? '♥' : '♡'}</button>
        <button class="card-play ${isNow ? 'playing' : ''}" data-action="play-release" data-id="${r.id}" aria-label="Play">${isNow ? '❚❚' : '▶'}</button>
        <h3 class="card-title"><a href="#/artist/${a.id}">${esc(r.title)}</a></h3>
        <div class="card-sub"><a href="#/artist/${a.id}">${esc(a.name)}</a></div>
        <div class="card-meta"><span>${esc(a.loc.split(',')[0])}</span><span>·</span><span>dug by ${r.diggers}</span></div>
      </article>`;
  }

  function postAuthor(p) {
    if (p.artist) {
      const a = byId(ARTISTS, p.artist);
      return { name: a.name, sub: a.loc, href: '#/artist/' + a.id, who: a, badge: '<span class="badge artist">Artist</span>' };
    }
    if (p.user === 'me') return { name: 'you', sub: '@you', href: '#/crate', who: { hues: [340, 270], initials: 'Y' }, badge: '<span class="badge fan">Fan</span>' };
    const u = USERS[p.user];
    return { name: u.name, sub: u.handle, href: '#/feed', who: u, badge: '<span class="badge fan">Fan</span>' };
  }

  function postHTML(p) {
    const au = postAuthor(p);
    let media = '';
    if (p.kind === 'release' && p.release) {
      const r = byId(RELEASES, p.release), a = artistOf(r);
      const isNow = state.player.rid === r.id && state.player.playing;
      media = `
        <div class="post-media">
          <a href="#/artist/${a.id}">${cover(r, false)}</a>
          <div class="post-media-info"><b>${esc(r.title)}</b><span>${esc(a.name)} · ${r.type} · ${r.tracks.length} tracks</span></div>
          <button class="play-round" data-action="play-release" data-id="${r.id}" aria-label="Play">${isNow ? '❚❚' : '▶'}</button>
        </div>`;
    } else if (p.kind === 'photo') {
      media = `<div class="post-photo" style="background:${artBg(p.hues, 0)}"><span class="caption">${esc(p.caption)}</span></div>`;
    } else if (p.kind === 'link' && p.link) {
      media = `<a class="link-card" href="#/artist/${p.about}/links"><div class="link-ico">${p.link.ico}</div><div><b>${esc(p.link.title)}</b><span>${esc(p.link.domain)}</span></div></a>`;
    } else if (p.kind === 'merch') {
      const a = byId(ARTISTS, p.about);
      media = `<a class="link-card" href="#/artist/${a.id}/links"><div class="link-ico">◍</div><div><b>Smoke-grey vinyl · €24</b><span>Sold by ${esc(a.name)} · direct from artist</span></div></a>`;
    } else if (p.kind === 'wiki') {
      const a = byId(ARTISTS, p.about);
      media = `<a class="link-card" href="#/artist/${a.id}/wiki"><div class="link-ico">¶</div><div><b>${esc(a.name)} — wiki</b><span>Community-written · ${wikiFor(a).revs.length} revisions</span></div></a>`;
    }
    const aboutArtist = p.about && !p.artist ? byId(ARTISTS, p.about) : null;
    return `
      <article class="post">
        <div class="post-head">
          <a href="${au.href}">${avatar(au.who)}</a>
          <div class="post-who">
            <b><a href="${au.href}">${esc(au.name)}</a> ${au.badge}</b>
            <span>${esc(au.sub)} · ${p.time}${aboutArtist ? ` · on <a href="#/artist/${aboutArtist.id}">${esc(aboutArtist.name)}</a>` : ''}</span>
          </div>
        </div>
        <p class="post-body">${esc(p.text)}</p>
        ${media}
        <div class="post-actions">
          <button data-action="save-post" data-id="${p.id}" class="${state.savedPosts.has(p.id) ? 'on' : ''}">${state.savedPosts.has(p.id) ? '◆ Kept' : '◇ Keep'}</button>
          <button data-action="toast" data-msg="Replies are private notes to the poster in this prototype.">↩ Reply</button>
          ${p.about || p.artist ? `<button data-action="go" data-href="#/artist/${p.about || p.artist}">↗ Dig into artist</button>` : ''}
        </div>
      </article>`;
  }

  // ---------------------------------------------------------------------------
  // Views
  // ---------------------------------------------------------------------------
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
    let list = RELEASES.filter(r => state.tags.every(t => r.tags.includes(t) || artistOf(r).tags.includes(t)));
    if (state.sort === 'deep') list.sort((a, b) => a.diggers - b.diggers);
    else if (state.sort === 'fresh') list.sort((a, b) => a.fresh - b.fresh);
    else list = seededShuffle(list, state.shuffleSeed);
    return list;
  }

  function viewDig() {
    const res = digResults();
    const groups = Object.entries(TAG_GROUPS).map(([g, tags]) => `
      <p class="tag-group-label">${g}</p>
      <div class="chip-row">${tags.map(t => `<button class="chip ${state.tags.includes(t) ? 'on' : ''}" data-action="tag" data-tag="${esc(t)}">${esc(t)}${state.tags.includes(t) ? ' <span class="x">✕</span>' : ''}</button>`).join('')}</div>`).join('');

    return `
      <section class="dig-hero">
        <p class="eyebrow">Dig</p>
        <h1>Go a little<br><span class="grad-text">further out.</span></h1>
        <p>No charts, no trending, no play counts. Pull a thread (a tag, a city, a label) and see where it takes you. The least-dug records come first.</p>
      </section>

      <section class="dig-controls">
        <div class="dig-controls-row">
          <div class="seg" role="tablist" aria-label="Sort">
            <button class="${state.sort === 'deep' ? 'on' : ''}" data-action="sort" data-sort="deep">Least dug</button>
            <button class="${state.sort === 'fresh' ? 'on' : ''}" data-action="sort" data-sort="fresh">Just out</button>
            <button class="${state.sort === 'random' ? 'on' : ''}" data-action="sort" data-sort="random">Wander</button>
          </div>
          <div style="display:flex;gap:10px;align-items:center">
            <span class="dig-count"><b>${res.length}</b> record${res.length === 1 ? '' : 's'}${state.tags.length ? ' tagged ' + state.tags.map(esc).join(' + ') : ''}</span>
            ${state.tags.length ? '<button class="btn btn-sm" data-action="clear-tags">Clear</button>' : ''}
            <button class="btn btn-sm btn-primary" data-action="wander">⤨ Dig deeper</button>
          </div>
        </div>
        ${groups}
      </section>

      <section class="section">
        ${res.length ? `<div class="grid">${res.map(releaseCard).join('')}</div>` : '<div class="empty">Nothing matches every tag. Drop one and keep digging.</div>'}
      </section>

      <section class="section">
        <div class="section-head"><div><h2>Crates from other diggers</h2><p>Small, hand-picked lists. No algorithm.</p></div></div>
        <div class="crates">
          ${CRATES.map(c => {
            const rs = c.releases.map(id => byId(RELEASES, id));
            return `<a class="crate" href="#/dig/tag/${encodeURIComponent(rs[0].tags[0])}">
              <div class="crate-stack">${rs.map(r => cover(r, false)).join('')}</div>
              <div><h4>${esc(c.title)}</h4><p>by ${esc(USERS[c.by].name)} · ${rs.length} records</p><p>${esc(c.note)}</p></div>
            </a>`;
          }).join('')}
        </div>
      </section>`;
  }

  function viewFeed() {
    const all = state.myPosts.concat(POSTS);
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
            <h1>Feed</h1>
            <div class="seg">
              ${[['all', 'All'], ['following', 'Following'], ['artists', 'Artists'], ['fans', 'Fans']].map(([k, l]) =>
                `<button class="${f === k ? 'on' : ''}" data-action="feed-filter" data-f="${k}">${l}</button>`).join('')}
            </div>
          </div>

          <form class="composer" id="composer">
            <textarea id="composer-text" placeholder="Share a find, a story, a link, a gig photo…" maxlength="500"></textarea>
            <div class="composer-foot">
              <select id="composer-about" aria-label="About which artist">
                <option value="">About an artist (optional)</option>
                ${ARTISTS.map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('')}
              </select>
              <button class="btn btn-sm btn-primary" type="submit">Post</button>
            </div>
          </form>

          ${list.length ? list.map(postHTML).join('') : '<div class="empty">Nothing here yet. Follow a few artists from their pages.</div>'}
        </div>

        <aside class="feed-aside">
          <div class="aside-card">
            <h3>How the feed works</h3>
            <p>Newest first, always. No likes, no follower counts, no boosted posts. Artists post updates; fans post finds, archives and wiki work.</p>
          </div>
          <div class="aside-card">
            <h3>Quietly active wiki editors</h3>
            <ul class="mini-list">
              ${['rin', 'ama', 'juno'].map(k => `<li>${avatar(USERS[k])}<div>${esc(USERS[k].name)}<span>${esc(USERS[k].role)}</span></div></li>`).join('')}
            </ul>
          </div>
          <div class="aside-card">
            <h3>Barely dug this week</h3>
            <ul class="mini-list">
              ${RELEASES.slice().sort((a, b) => a.diggers - b.diggers).slice(0, 3).map(r =>
                `<li><a href="#/artist/${r.artist}" style="width:30px;flex:none">${cover(r, false)}</a><div>${esc(r.title)}<span>${esc(artistOf(r).name)} · ${r.diggers} diggers</span></div></li>`).join('')}
            </ul>
          </div>
        </aside>
      </div>`;
  }

  function viewArtist(id, tab) {
    const a = byId(ARTISTS, id);
    if (!a) return '<div class="empty" style="margin-top:40px">Artist not found.</div>';
    tab = tab || 'music';
    const rels = releasesOf(id);
    const posts = state.myPosts.concat(POSTS).filter(p => p.artist === id || p.about === id);
    const following = state.following.has(id);

    let body = '';
    if (tab === 'music') body = artistMusic(a, rels);
    else if (tab === 'feed') body = `<div style="max-width:620px;padding-top:8px">${posts.length ? posts.map(postHTML).join('') : '<div class="empty" style="margin-top:28px">No posts yet.</div>'}</div>`;
    else if (tab === 'wiki') body = artistWiki(a);
    else if (tab === 'links') body = artistLinks(a);

    const similar = ARTISTS.filter(x => x.id !== id && x.tags.some(t => a.tags.includes(t) || ['tape', 'lo-fi', 'dub'].includes(t))).slice(0, 4);

    return `
      <section class="artist-hero">
        <div class="artist-hero-bg" style="background:${artBg(a.hues, 0)}"></div>
        <div class="artist-hero-inner">
          ${avatar(a, 'lg')}
          <div>
            ${a.verified ? '<span class="verified">✓ Artist-run page</span>' : '<span class="eyebrow">Fan-maintained page</span>'}
            <h1>${esc(a.name)}</h1>
            <div class="artist-meta">
              <span>${esc(a.loc)}</span><span>since ${a.since}</span><span>${esc(a.label)}</span>
              ${a.tags.map(t => `<a class="tag" href="${tagHref(t)}">#${esc(t)}</a>`).join(' ')}
            </div>
            <div class="artist-actions">
              <button class="btn btn-primary" data-action="play-release" data-id="${rels[0].id}">▶ Play latest</button>
              <button class="btn ${following ? 'on' : ''}" data-action="follow" data-id="${id}">${following ? 'Following' : 'Follow'}</button>
              <a class="btn" href="#/artist/${id}/links">Support directly</a>
            </div>
          </div>
        </div>
      </section>

      <nav class="tabs">
        ${[['music', 'Music', rels.length], ['feed', 'Posts', posts.length], ['wiki', 'Wiki', ''], ['links', 'Links & merch', '']].map(([k, l, n]) =>
          `<a href="#/artist/${id}/${k}" class="${tab === k ? 'on' : ''}">${l}${n !== '' ? `<sup>${n}</sup>` : ''}</a>`).join('')}
      </nav>

      ${body}

      ${similar.length ? `
      <section class="section">
        <div class="section-head"><div><h2>Keep digging from here</h2><p>Shares tags with ${esc(a.name)}</p></div></div>
        <div class="similar-row">
          ${similar.map(s => `<a class="similar" href="#/artist/${s.id}">${avatar(s)}<b>${esc(s.name)}</b><span>${esc(s.loc)}</span></a>`).join('')}
        </div>
      </section>` : ''}`;
  }

  function artistMusic(a, rels) {
    return rels.map(r => `
      <div class="release-block">
        <div>${cover(r)}</div>
        <div>
          <span class="eyebrow">${r.type} · ${r.year}</span>
          <h3>${esc(r.title)}</h3>
          <div class="release-sub">${r.tracks.length} tracks · ${fmt(r.tracks.reduce((s, t) => s + t[1], 0))} · dug by ${r.diggers}</div>
          <p class="release-desc">${esc(r.desc)}</p>
          <div class="release-buy">
            <button class="btn btn-primary btn-sm" data-action="buy" data-id="${r.id}">Buy digital</button>
            <span class="price"><b>$${r.price}</b> USD${r.nyp ? ' or more' : ''} · 90% to the artist</span>
            <button class="btn btn-sm ${state.saved.has(r.id) ? 'on' : ''}" data-action="save" data-id="${r.id}">${state.saved.has(r.id) ? '♥ In crate' : '♡ Add to crate'}</button>
          </div>
          <ol class="tracks">
            ${r.tracks.map((t, i) => {
              const now = state.player.rid === r.id && state.player.idx === i;
              return `<li class="track ${now ? 'now' : ''} ${now && !state.player.playing ? 'paused' : ''}" data-action="play-track" data-id="${r.id}" data-i="${i}">
                <span class="n">${now ? '<span class="eq"><i></i><i></i><i></i></span>' : `<span class="num">${i + 1}</span><span class="hov">▶</span>`}</span>
                <span class="t">${esc(t[0])}</span>
                ${i === 0 ? '<span class="lyric">notes</span>' : '<span></span>'}
                <span class="d">${fmt(t[1])}</span>
              </li>`;
            }).join('')}
          </ol>
          <div class="chip-row" style="margin-top:16px">${r.tags.map(t => `<a class="chip" href="${tagHref(t)}">#${esc(t)}</a>`).join('')}</div>
        </div>
      </div>`).join('');
  }

  function artistWiki(a) {
    const w = wikiFor(a);
    const edits = state.wikiEdits[a.id] || {};
    const revs = (edits.__revs || []).concat(w.revs);
    return `
      <div class="wiki">
        <div>
          <div class="wiki-bar">
            <span>Written by fans${a.verified ? ', checked by the artist' : ''}. Anyone can edit, every change is kept.</span>
            ${state.wikiEditing
              ? '<span style="display:flex;gap:8px"><button class="btn btn-sm" data-action="wiki-cancel">Cancel</button><button class="btn btn-sm btn-primary" data-action="wiki-save" data-id="' + a.id + '">Save edit</button></span>'
              : '<button class="btn btn-sm" data-action="wiki-edit">✎ Edit</button>'}
          </div>
          <div class="wiki-doc ${state.wikiEditing ? 'editing' : ''}" id="wiki-doc">
            ${w.sections.map(([h, txt], i) => `
              <h2>${esc(h)}</h2>
              <div class="wiki-text" data-sec="${i}" ${state.wikiEditing ? 'contenteditable="true"' : ''}>${edits[i] != null ? edits[i] : txt}</div>`).join('')}
          </div>
        </div>
        <aside>
          <div class="aside-card">
            <h3>Quick facts</h3>
            <ul class="facts">${w.facts.map(([k, v]) => `<li><span>${esc(k)}</span><span>${esc(v)}</span></li>`).join('')}</ul>
          </div>
          <div class="aside-card">
            <h3>History</h3>
            <ul class="revs">${revs.map(([who, what, when]) => `<li><b>${esc(who)}</b> ${esc(what)}<span>${esc(when)}</span></li>`).join('')}</ul>
          </div>
        </aside>
      </div>`;
  }

  function artistLinks(a) {
    const links = linksFor(a).concat(state.fanLinks[a.id] || []);
    const official = links.filter(l => l.kind === 'official');
    const fan = links.filter(l => l.kind === 'fan');
    const tile = l => `
      <a class="link-tile" href="#/artist/${a.id}/links" data-action="toast" data-msg="Opens ${esc(l.domain)} in a new tab (mock).">
        <div class="link-ico">${l.ico}</div>
        <div><b>${esc(l.label)}</b><span>${esc(l.domain)}</span>${l.by ? `<div class="by-fan">added by ${esc(l.by)}</div>` : ''}</div>
        <span class="go">↗</span>
      </a>`;
    return `
      <div class="hub">
        <section>
          <div class="section-head"><div><h2>Merch, straight from the source</h2><p>Every item links to the shop the artist chose. Rubato takes no cut on merch.</p></div></div>
          <div class="merch-grid">
            ${merchFor(a).map(m => `
              <div class="merch-item">
                <div class="merch-img"><div class="obj ${m.obj}" style="background:${artBg(m.hues, m.obj === 'shirt' ? 0 : m.obj === 'vinyl' ? 3 : 1)}"></div></div>
                <h4>${esc(m.name)}</h4>
                <p><span>via ${esc(m.store)}</span><b>$${m.price}</b></p>
              </div>`).join('')}
          </div>
        </section>

        <section class="section">
          <div class="section-head"><div><h2>Official links</h2><p>Verified by ${a.verified ? 'the artist' : 'wiki editors'}</p></div></div>
          <div class="link-grid">${official.map(tile).join('')}</div>
        </section>

        <section class="section">
          <div class="section-head"><div><h2>Fan-added links</h2><p>Interviews, live archives, scans. Reviewed by the community.</p></div></div>
          ${fan.length ? `<div class="link-grid">${fan.map(tile).join('')}</div>` : '<div class="empty">No fan links yet.</div>'}
          <form class="add-link" id="add-link" data-id="${a.id}">
            <input name="label" placeholder="What is it? (e.g. 2022 radio session)" required maxlength="80" />
            <input name="url" placeholder="Link (e.g. archive.org/…)" required maxlength="120" />
            <button class="btn btn-sm" type="submit">+ Add link</button>
          </form>
        </section>
      </div>`;
  }

  function viewCrate() {
    const rels = RELEASES.filter(r => state.saved.has(r.id));
    const fol = ARTISTS.filter(a => state.following.has(a.id));
    const kept = state.myPosts.concat(POSTS).filter(p => state.savedPosts.has(p.id));
    return `
      <section class="dig-hero">
        <p class="eyebrow">My crate</p>
        <h1>Things you<br><span class="grad-text">pulled out.</span></h1>
      </section>
      <section class="section">
        <div class="section-head"><div><h2>Records</h2><p>${rels.length} saved</p></div></div>
        ${rels.length ? `<div class="grid">${rels.map(releaseCard).join('')}</div>` : '<div class="empty">Tap ♡ on any record to drop it in your crate.</div>'}
      </section>
      <section class="section">
        <div class="section-head"><div><h2>Following</h2><p>${fol.length} artists</p></div></div>
        ${fol.length ? `<div class="similar-row">${fol.map(s => `<a class="similar" href="#/artist/${s.id}">${avatar(s)}<b>${esc(s.name)}</b><span>${esc(s.loc)}</span></a>`).join('')}</div>` : '<div class="empty">Not following anyone yet.</div>'}
      </section>
      ${kept.length ? `<section class="section"><div class="section-head"><div><h2>Kept posts</h2></div></div><div style="max-width:620px">${kept.map(postHTML).join('')}</div></section>` : ''}`;
  }

  function viewSearch(q) {
    const s = q.toLowerCase();
    const arts = ARTISTS.filter(a => [a.name, a.loc, a.label, ...a.tags].join(' ').toLowerCase().includes(s));
    const rels = RELEASES.filter(r => [r.title, ...r.tags, ...r.tracks.map(t => t[0])].join(' ').toLowerCase().includes(s));
    const tags = Object.values(TAG_GROUPS).flat().filter(t => t.includes(s));
    return `
      <section class="search-head"><p class="eyebrow" style="margin-top:24px">Search</p><h1>“${esc(q)}”</h1></section>
      ${tags.length ? `<section class="section"><div class="chip-row">${tags.map(t => `<a class="chip" href="${tagHref(t)}">#${esc(t)}</a>`).join('')}</div></section>` : ''}
      <section class="section">
        <div class="section-head"><div><h2>Artists</h2></div></div>
        ${arts.length ? `<div class="similar-row">${arts.map(a => `<a class="similar" href="#/artist/${a.id}">${avatar(a)}<b>${esc(a.name)}</b><span>${esc(a.loc)}</span></a>`).join('')}</div>` : '<div class="empty">No artists.</div>'}
      </section>
      <section class="section">
        <div class="section-head"><div><h2>Releases & tracks</h2></div></div>
        ${rels.length ? `<div class="grid">${rels.map(releaseCard).join('')}</div>` : '<div class="empty">No releases.</div>'}
      </section>`;
  }

  // ---------------------------------------------------------------------------
  // Router
  // ---------------------------------------------------------------------------
  let lastRoute = '';
  function render(keepScroll) {
    const parts = (location.hash.replace(/^#\/?/, '') || 'dig').split('/');
    const page = parts[0];
    let html = '';
    if (page === 'dig') {
      if (parts[1] === 'tag' && parts[2]) {
        const t = decodeURIComponent(parts[2]);
        if (lastRoute !== location.hash) { state.tags = [t]; pushTrail('tag', t, location.hash); }
      }
      html = viewDig();
    } else if (page === 'feed') html = viewFeed();
    else if (page === 'artist') {
      const a = byId(ARTISTS, parts[1]);
      if (a && lastRoute.split('/')[2] !== parts[1]) { pushTrail('artist', a.name, '#/artist/' + a.id); state.wikiEditing = false; }
      html = viewArtist(parts[1], parts[2]);
    } else if (page === 'crate') html = viewCrate();
    else if (page === 'search') html = viewSearch(decodeURIComponent(parts.slice(1).join('/')));
    else html = viewDig();

    const main = $('#main');
    const scroll = main.scrollTop;
    const view = $('#view');
    view.innerHTML = html;
    if (keepScroll) { main.scrollTop = scroll; view.style.animation = 'none'; }
    else { view.style.animation = ''; if (lastRoute.split('/')[2] !== parts[1] || page !== 'artist') main.scrollTop = 0; }

    document.querySelectorAll('[data-nav]').forEach(n => n.classList.toggle('active', n.dataset.nav === page));
    lastRoute = location.hash;
  }

  // ---------------------------------------------------------------------------
  // Player (simulated playback: no audio files in the prototype)
  // ---------------------------------------------------------------------------
  let tick = null;

  function playTrack(rid, idx) {
    const p = state.player;
    if (p.rid === rid && p.idx === idx) { togglePlay(); return; }
    Object.assign(p, { rid, idx, pos: 0, playing: true });
    startTick();
    renderPlayer();
    render(true);
  }

  function togglePlay() {
    const p = state.player;
    if (!p.rid) { playTrack(RELEASES[0].id, 0); return; }
    p.playing = !p.playing;
    p.playing ? startTick() : stopTick();
    renderPlayer();
    render(true);
  }

  function step(dir) {
    const p = state.player;
    if (!p.rid) return;
    const r = byId(RELEASES, p.rid);
    let i = p.idx + dir;
    let rid = p.rid;
    if (i >= r.tracks.length) { const ni = (RELEASES.indexOf(r) + 1) % RELEASES.length; rid = RELEASES[ni].id; i = 0; }
    if (i < 0) i = 0;
    Object.assign(p, { rid, idx: i, pos: 0, playing: true });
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

  function renderPlayer() {
    const p = state.player, el = $('#player');
    if (!p.rid) {
      el.innerHTML = `
        <div class="pl-now"><span class="pl-empty">Nothing playing. Pick something odd.</span></div>
        <div class="pl-center"><div class="pl-ctrls"><button class="pl-play" data-action="toggle" aria-label="Play">▶</button></div></div>
        <div class="pl-right"></div>`;
      return;
    }
    const r = byId(RELEASES, p.rid), a = artistOf(r), t = r.tracks[p.idx];
    el.innerHTML = `
      <div class="pl-now">
        <a href="#/artist/${a.id}">${cover(r, false)}</a>
        <div class="pl-now-txt"><b>${esc(t[0])}</b><a href="#/artist/${a.id}">${esc(a.name)} — ${esc(r.title)}</a></div>
        <button class="icon-btn ${state.saved.has(r.id) ? 'on' : ''}" data-action="save" data-id="${r.id}" aria-label="Save">${state.saved.has(r.id) ? '♥' : '♡'}</button>
      </div>
      <div class="pl-center">
        <div class="pl-ctrls">
          <button class="icon-btn" data-action="prev" aria-label="Previous">⏮</button>
          <button class="pl-play" data-action="toggle" aria-label="${p.playing ? 'Pause' : 'Play'}">${p.playing ? '❚❚' : '▶'}</button>
          <button class="icon-btn" data-action="next" aria-label="Next">⏭</button>
        </div>
        <div class="pl-bar"><span id="pl-cur">${fmt(p.pos)}</span><div class="pl-track" data-action="seek"><div class="pl-fill" style="width:${p.pos / t[1] * 100}%"></div></div><span>${fmt(t[1])}</span></div>
      </div>
      <div class="pl-right">
        <a class="pl-support" href="#/artist/${a.id}/links">Support ${esc(a.name.split(' ')[0])} · $${r.price}</a>
      </div>`;
  }

  // ---------------------------------------------------------------------------
  // Misc
  // ---------------------------------------------------------------------------
  let toastT;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('show'), 2200);
  }

  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('rubato-theme', t);
    $('#theme-label').textContent = t === 'dark' ? 'Dark' : 'Light';
  }

  // ---------------------------------------------------------------------------
  // Events (delegated)
  // ---------------------------------------------------------------------------
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const act = el.dataset.action, id = el.dataset.id;

    switch (act) {
      case 'theme':
        setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
        break;
      case 'tag': {
        const t = el.dataset.tag;
        state.tags = state.tags.includes(t) ? state.tags.filter(x => x !== t) : state.tags.concat(t);
        if (state.tags.includes(t)) pushTrail('tag', t, tagHref(t));
        if (location.hash.startsWith('#/dig/tag/')) { history.replaceState(null, '', '#/dig'); lastRoute = '#/dig'; }
        render(true);
        break;
      }
      case 'clear-tags': state.tags = []; history.replaceState(null, '', '#/dig'); lastRoute = '#/dig'; render(true); break;
      case 'sort': state.sort = el.dataset.sort; render(true); break;
      case 'wander': state.sort = 'random'; state.shuffleSeed++; render(true); break;
      case 'play-release': {
        e.preventDefault();
        const p = state.player;
        if (p.rid === id) togglePlay(); else playTrack(id, 0);
        break;
      }
      case 'play-track': playTrack(id, +el.dataset.i); break;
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
        toast(on ? 'Added to your crate' : 'Removed from your crate');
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
        toast(on ? 'Following. Their posts show up in your feed.' : 'Unfollowed');
        render(true);
        break;
      }
      case 'feed-filter': state.feedFilter = el.dataset.f; render(true); break;
      case 'buy': toast('Checkout would open here. 90% goes to the artist.'); break;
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
        toast('Edit saved. Thanks for keeping the record.');
        render(true);
        break;
      }
    }
  });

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
      state.myPosts.unshift({ id: 'me' + Date.now(), user: 'me', time: 'now', kind: 'note', about, text });
      store.set('posts', state.myPosts);
      toast('Posted');
      render(true);
    } else if (e.target.id === 'add-link') {
      e.preventDefault();
      const f = e.target, id = f.dataset.id;
      const url = f.url.value.trim().replace(/^https?:\/\//, '');
      (state.fanLinks[id] = state.fanLinks[id] || []).push({ label: f.label.value.trim(), domain: url, ico: '◫', kind: 'fan', by: 'you' });
      store.set('fanlinks', state.fanLinks);
      toast('Link added. Editors will review it.');
      render(true);
    }
  });

  document.addEventListener('keydown', e => {
    if (e.code === 'Space' && !e.target.closest('input, textarea, [contenteditable="true"], select, button')) {
      e.preventDefault();
      togglePlay();
    }
  });

  window.addEventListener('hashchange', () => render(false));

  // Boot
  setTheme(document.documentElement.getAttribute('data-theme') || 'dark');
  renderTrail();
  renderPlayer();
  render(false);
})();
