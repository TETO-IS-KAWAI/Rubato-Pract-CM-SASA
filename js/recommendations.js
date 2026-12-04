/* Rank tracks using only the selected playlist and its catalog. */
function recommendPlaylistTracks(list, releases, limit = 5) {
  if (limit <= 0 || !list.tracks.length) return [];
  const genreCounts = new Map(), familyCounts = new Map(), artistCounts = new Map(), tagCounts = new Map(), tempoCounts = new Map();
  const knownSongs = new Set(), knownLinks = new Set(), knownReleases = new Set();
  const byId = new Map(releases.map(r => [r.id, r]));
  const families = r => [...new Set(r.genres.map(g => GENRE[g]?.family).filter(Boolean))];
  const performer = (r, t) => r.source && t[3] ? 'artist-' + (slug(t[3]) || t[3]) : r.artist;
  const songKey = (r, t) => (performer(r,t) + '\n' + t[0]).normalize('NFKC').trim().toLowerCase();
  const trackLink = (r, t) => r.source && t[2] ? new URL(t[2], r.source).href : '';
  const bump = (map, key) => map.set(key, (map.get(key) || 0) + 1);
  for (const {rid, i} of list.tracks) {
    const r = byId.get(rid), t = r?.tracks[i];
    if (!t) continue;
    knownSongs.add(songKey(r,t));
    const link = trackLink(r,t);
    if (link) knownLinks.add(link);
    knownReleases.add(r.id);
    r.genres.forEach(g => bump(genreCounts, g));
    families(r).forEach(f => bump(familyCounts, f));
    bump(artistCounts, r.artist);
    (r.tags || []).forEach(tag => bump(tagCounts, tag));
    if (!r.source && Number.isFinite(t[3])) bump(tempoCounts, Math.round(t[3] / 8));
  }
  if (!knownSongs.size) return [];

  function bestMatch(values, counts) {
    let key = null, hits = 0;
    for (const value of values) {
      const count = counts.get(value) || 0;
      if (count > hits) { key = value; hits = count; }
    }
    return {key, hits};
  }
  const candidates = [];
  for (const r of releases) {
    const genre = bestMatch(r.genres, genreCounts);
    const family = bestMatch(families(r), familyCounts);
    const artistHits = artistCounts.get(r.artist) || 0;
    if (!genre.hits && !artistHits && !family.hits) continue;
    const tag = bestMatch(r.tags || [], tagCounts);
    // Specific subgenres outweigh a broad scene; mood and tempo refine ties.
    const affinity = 7 * genre.hits + 2 * family.hits + 3 * artistHits + tag.hits;
    const reason = genre.key ? {label:'Shared genre · {0}', value:GENRE[genre.key].name} :
      artistHits ? {label:'Artist in your playlist', value:''} : {label:'Shared scene · {0}', value:FAMILY[family.key].name};
    r.tracks.forEach((t, i) => {
      const key = songKey(r,t), link = trackLink(r,t);
      if (knownSongs.has(key) || (link && knownLinks.has(link))) return;
      const bin = !r.source && Number.isFinite(t[3]) ? Math.round(t[3] / 8) : null;
      const tempo = bin === null ? 0 : (tempoCounts.get(bin) || 0) + .5 * ((tempoCounts.get(bin-1) || 0) + (tempoCounts.get(bin+1) || 0));
      const score = (affinity + tempo) * (knownReleases.has(r.id) ? .78 : 1);
      candidates.push({r, i, key, link, reason, score, tie:hash01(list.id + ':' + r.id + ':' + i)});
    });
  }
  candidates.sort((a,b) => b.score - a.score || a.tie - b.tie);
  const selected = [], artists = new Set(), albums = new Set();
  // Give distinct artists a turn, then admit other albums and deeper cuts.
  for (const distinct of ['artist', 'album', 'track']) {
    for (const item of candidates) {
      if (knownSongs.has(item.key) || (item.link && knownLinks.has(item.link))) continue;
      if (distinct === 'artist' && artists.has(item.r.artist)) continue;
      if (distinct === 'album' && albums.has(item.r.id)) continue;
      selected.push(item);
      knownSongs.add(item.key);
      if (item.link) knownLinks.add(item.link);
      artists.add(item.r.artist);
      albums.add(item.r.id);
      if (selected.length === limit) return selected;
    }
  }
  return selected;
 }
