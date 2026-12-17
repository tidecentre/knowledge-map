/* TIDE Knowledge Atlas: pure logic first (testable in node), then the page. */
function buildModel(PAPERS_RAW, CONCEPTS_RAW) {
  const C = {}, order = [];
  CONCEPTS_RAW.trim().split('\n').forEach(l => {
    const [id, label, th, hot] = l.split('|');
    C[id] = { id, label, th, hot: hot === '1', papers: [], kind: th === 'X' ? 'place' : th === 'M' ? 'method' : 'concept' };
    order.push(id);
  });
  const P = PAPERS_RAW.trim().split('\n').map(l => {
    const f = l.split('|');
    const p = { id: f[0], n: f[1] === '' ? null : +f[1], era: f[2], title: f[3], tags: f[5].split(','), kw: f[6] ? f[6].split(';') : [], pages: +f[7], kind: 'paper' };
    p.url = f[4][0] === '~' ? 'https://oxford-tide.org/publication/' + f[4].slice(1) : 'https://www.oxfordtmcd.org/publication/' + f[4];
    p.series = /^W\d/.test(p.id) ? 'WP ' + p.id.slice(1) : ({ BP: 'Blue Paper', H2: 'Report', ART: 'Article', TH: 'Thesis' }[p.id] || (p.id === 'X8' || p.id === 'X9' || p.id === 'X12' ? 'Policy brief' : 'Report'));
    p.tags.forEach(t => C[t].papers.push(p));
    const cnt = {}; let best = null;
    p.tags.forEach(t => { const th = C[t].th; if (th === 'X' || th === 'M') return; cnt[th] = (cnt[th] || 0) + 1; if (!best || cnt[th] > cnt[best]) best = th; });
    p.th = best;
    return p;
  });
  const concepts = order.map(id => C[id]).filter(c => c.papers.length);
  concepts.forEach(c => {
    c.byEra = { S: 0, T: 0, I: 0, R: 0 }; c.papers.forEach(p => c.byEra[p.era]++);
    const d = c.papers.filter(p => p.n != null); c.meanN = d.length ? d.reduce((s, p) => s + p.n, 0) / d.length : 105;
  });
  return { C, P, concepts };
}
function cooc(a, b) { const s = new Set(a.papers); let k = 0; b.papers.forEach(p => { if (s.has(p)) k++; }); return k; }
/* Emergent clusters: average-link agglomerative clustering on cosine similarity of
   concept-paper incidence. No theme labels are used. */
function clusterConcepts(concepts, cut) {
  const items = concepts.filter(c => c.kind === 'concept' && c.papers.length >= 3);
  const n = items.length, sim = [];
  for (let i = 0; i < n; i++) { sim.push([]); for (let j = 0; j < n; j++) sim[i][j] = i === j ? 1 : cooc(items[i], items[j]) / Math.sqrt(items[i].papers.length * items[j].papers.length); }
  let groups = items.map((c, i) => [i]);
  const link = (A, B) => { let s = 0; A.forEach(i => B.forEach(j => s += sim[i][j])); return s / (A.length * B.length); };
  for (;;) {
    let bi = -1, bj = -1, bs = cut;
    for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) { const s = link(groups[i], groups[j]); if (s > bs) { bs = s; bi = i; bj = j; } }
    if (bi < 0) break;
    groups[bi] = groups[bi].concat(groups[bj]); groups.splice(bj, 1);
  }
  return groups.map(g => g.map(i => items[i]).sort((a, b) => b.papers.length - a.papers.length)).filter(g => g.length >= 2).sort((a, b) => b.length - a.length);
}
/* Paper-to-paper links: computed similarity, not citation. Cosine over a paper's concepts,
   each weighted by rarity (a shared rare concept counts more than a shared common one);
   places count half, methods not at all. Each paper keeps its 3 closest above the floor. */
function paperLinks(P, C, floor) {
  const N = P.length, w = t => C[t].kind === 'method' ? 0 : Math.log(N / C[t].papers.length) * (C[t].kind === 'place' ? .5 : 1);
  const norm = p => Math.sqrt(p.tags.reduce((s, t) => s + w(t) * w(t), 0)) || 1;
  const near = {}, pairs = {};
  P.forEach(p => {
    const sp = new Set(p.tags), np = norm(p);
    near[p.id] = P.filter(q => q !== p).map(q => { const sh = q.tags.filter(t => sp.has(t) && w(t) > 0); return { p: q, shared: sh.filter(t => C[t].kind === 'concept'), sim: sh.reduce((s, t) => s + w(t) * w(t), 0) / (np * norm(q)) }; })
      .filter(x => x.sim >= floor && x.shared.length >= 2).sort((a, b) => b.sim - a.sim).slice(0, 3);
    near[p.id].forEach(x => { const k = [p.id, x.p.id].sort().join('~'); pairs[k] = [p, x.p, x.sim]; });
  });
  return { near, pairs: Object.values(pairs) };
}
if (typeof module !== 'undefined') module.exports = { buildModel, clusterConcepts, cooc, paperLinks };

if (typeof document !== 'undefined') (function () {
  const M = buildModel(PAPERS_RAW, CONCEPTS_RAW), C = M.C, P = M.P;
  const topicConcepts = M.concepts.filter(c => c.kind === 'concept'), places = M.concepts.filter(c => c.kind === 'place');
  const clusters = clusterConcepts(M.concepts, 0.15), PL = paperLinks(P, C, 0.5);
  const themeKeys = ['L', 'F', 'G', 'P', 'D', 'V', 'E'];
  const GROUPS = {
    themes: themeKeys.map(k => ({ key: 'T_' + k, label: THEMES[k].label, concepts: topicConcepts.filter(c => c.th === k) })),
    clusters: clusters.map((g, i) => { const s = g.slice().sort((x, y) => y.papers.length - x.papers.length); return { key: 'K_' + i, label: s[0].label, note: 'A computed set, not an editorial choice: these ' + g.length + ' concepts tend to appear in the same papers. It is named after its most used concept' + (s[1] ? '; next come ' + s.slice(1, 3).map(c => c.label).join(' and ') : '') + '.', concepts: g }; }),
    places: [{ key: 'PLACES', label: 'Countries', concepts: places }],
    lenses: [
      ['N_sec', 'Economic statecraft and industrial policy', 'How states steer and guard supply, technology and investment in a contested world.', ['ip', 'geopol', 'natres', 'linkage', 'tt', 'trade', 'fdi'], ['ip', 'geopol']],
      ['N_ai', 'AI and automation', 'Artificial intelligence and robots: who builds them, what they run on, and what they change.', ['ai', 'robots', 'startups', 'digital', 'energy'], ['ai', 'robots']],
      ['N_min', 'Critical minerals and resources', 'Who captures the value of mining: resource nationalism, local content and industrial policy.', ['natres', 'linkage', 'ip', 'fossil'], ['natres']],
      ['N_reg', 'Regional and allied coordination', 'Industrial policy made between countries, not only within them.', ['regional', 'ip', 'instit', 'gvc'], ['regional']],
      ['N_green', 'Green industrial development', 'Building industry out of the energy transition.', ['green', 'ip', 'ev', 'cdr', 'h2', 'window', 'fiscal'], ['green', 'cdr', 'h2']],
      ['N_inv', 'Global investment and technology', 'What foreign firms bring, what stays behind, and on whose terms.', ['fdi', 'ofdi', 'tt', 'spill', 'linkage', 'upgrading']]
    ].map(([key, label, note, ids, core]) => ({ key, label, note, min: 2, core: core ? core.map(i => C[i]) : null, concepts: ids.map(i => C[i]).filter(c => c && c.papers.length) }))
  };
  const eraHas = (c, e) => c.papers.some(p => p.era === e);
  const DOORS = [
    { key: 'D_new', label: 'New with the TIDE series', note: 'Concepts that appear only in papers from WP 90 onward.', concepts: topicConcepts.filter(c => c.papers.every(p => p.era === 'I')) },
    { key: 'D_bridge', label: 'Present in all three series', note: 'Concepts found in Lall Programme, TMCD and TIDE papers alike.', concepts: topicConcepts.filter(c => eraHas(c, 'S') && eraHas(c, 'T') && eraHas(c, 'I')) }
  ];
  const groupByKey = {}; Object.values(GROUPS).concat([DOORS]).forEach(gs => gs.forEach(g => { g.kind = 'group'; g.id = g.key; groupByKey[g.key] = g; }));
  const nodeById = Object.assign({}, groupByKey); M.concepts.forEach(c => nodeById[c.id] = c); P.forEach(p => nodeById[p.id] = p);
  const state = { view: location.hash === '#blocks' ? 'blocks' : 'network', mode: 'lenses', open: null, t: 104, playing: false, pp: false, eras: { S: true, T: true, I: true, R: true }, q: '', sel: null, hover: null };
  const $ = id => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d'), stage = cv.parentElement;
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const INK = css('--ink'), MUTE = css('--mute'), BG = css('--bg'), PLATE = css('--plate'), EDGE = css('--edge'), GREEN = css('--green');
  const SANS = css('--sans');
  const eraOn = p => state.eras[p.era];
  const papersOf = n => { if (n.kind !== 'group') return n.papers.filter(eraOn); if (n.core) return [...new Set(n.core.flatMap(c => c.papers))].filter(eraOn); const k = new Map(); n.concepts.forEach(c => c.papers.forEach(p => k.set(p, (k.get(p) || 0) + 1))); return [...k.keys()].filter(p => k.get(p) >= (n.min || 1) && eraOn(p)); };
  const inTime = p => state.t >= 104 || (p.n != null && p.n <= state.t);
  const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anim = new Map(); let raf = 0;
  const eraCounts = ps => { const o = { S: 0, T: 0, I: 0, R: 0 }; ps.forEach(p => o[p.era]++); return o; };
  function matches(n) {
    const q = state.q.trim().toLowerCase(); if (!q) return false;
    if (n.kind === 'paper') return (n.title + ' ' + n.series + ' ' + n.kw.join(' ')).toLowerCase().includes(q);
    if (n.kind === 'group') return n.label.toLowerCase().includes(q) || n.concepts.some(matches);
    return n.label.toLowerCase().includes(q) || n.papers.some(matches);
  }
  const rgba = (hex, a) => 'rgba(' + [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',') + ',' + a + ')';
  let W = 0, H = 0, dpr = 1;

  /* ---------- blocks: one plate, a few clean boxes ---------- */
  let B = null, BDY = 0, measuring = false;
  function blockItems() {
    if (state.mode === 'places') return places.filter(c => c.papers.length >= 2).sort((a, b) => b.papers.length - a.papers.length).slice(0, 20);
    if (state.open) return groupByKey[state.open].concepts.slice().sort((a, b) => b.papers.length - a.papers.length);
    return GROUPS[state.mode];
  }
  function layoutBlocks() {
    const nodes = blockItems(), n = nodes.length, cols = n <= 7 ? n : Math.min(10, Math.ceil(n / 2)), rows = Math.ceil(n / cols);
    const CELL = rows > 1 ? 25 : 22, FOOT = 13, PX = cols * CELL, PY = rows * CELL, HMAX = Math.min(rows > 1 ? 105 : 135, H * .22);
    const a = Math.min((W - 250) / ((PX + PY) * .866), (H - HMAX - 160) / ((PX + PY) * .5), 13);
    const ox = (W - (PX + PY) * .866 * a) / 2 + PY * .866 * a - 50, oy = HMAX + 120;
    const pr = (x, y, z) => [ox + (x - y) * .866 * a, oy + (x + y) * .5 * a - (z || 0)];
    const og = state.mode !== 'places' && state.open && groupByKey[state.open], within = og && og.key[0] === 'N' ? new Set(papersOf(og)) : null;
    const items = nodes.map((node, i) => { const all = papersOf(node).filter(p => !within || within.has(p)), ps = all.filter(inTime); return { node, ps, row: Math.floor(i / cols), below: rows === 2 && Math.floor(i / cols) === 1, full: all.length, cnt: eraCounts(ps), total: ps.length, x: (i % cols) * CELL + (CELL - FOOT) / 2, y: Math.floor(i / cols) * CELL + (CELL - FOOT) / 2 }; });
    const max = Math.max(1, ...items.map(i => i.full));
    items.forEach(it => { it.fh = it.full ? Math.max(7, it.full / max * HMAX) : 0; it.h = it.total ? Math.max(7, it.total / max * HMAX) : 0; it.cx = it.x + FOOT / 2; it.cy = it.y + FOOT / 2; });
    B = { items, pr, a, PX, PY, FOOT, cols, rows, byId: Object.fromEntries(items.map(i => [i.node.id, i])) };
  }
  const path = pts => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; };
  function wrap(t, maxW, font) { ctx.font = font; const out = []; let line = ''; t.split(' ').forEach(w => { if (line && ctx.measureText(line + ' ' + w).width > maxW) { out.push(line); line = w; } else line = line ? line + ' ' + w : w; }); out.push(line); return out.slice(0, 3); }
  function drawBlocks() {
    layoutBlocks(); const { items, pr, a, PX, PY, FOOT } = B, f = state.hover || state.sel, q = state.q.trim();
    let moving = false; items.forEach(it => { const k = it.node.id; let c = anim.has(k) ? anim.get(k) : 0; const d = it.h - c; if (measuring) { it.h = c; return; } if (Math.abs(d) < .5 || REDUCED) c = it.h; else { c += d * .17; moving = true; } anim.set(k, c); it.h = c; });
    // the plate, with thickness and a soft ground shadow
    ctx.save(); ctx.shadowColor = 'rgba(0,33,71,.3)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 24; ctx.fillStyle = PLATE; ctx.fill(path([pr(-3, -3), pr(PX + 3, -3), pr(PX + 3, PY + 3), pr(-3, PY + 3)])); ctx.restore();
    const T = 9; ctx.lineWidth = .9; ctx.strokeStyle = EDGE;
    [[[pr(PX + 3, -3), pr(PX + 3, PY + 3), pr(PX + 3, PY + 3, -T), pr(PX + 3, -3, -T)], '#B3C0CF'], [[pr(-3, PY + 3), pr(PX + 3, PY + 3), pr(PX + 3, PY + 3, -T), pr(-3, PY + 3, -T)], '#D9E0E8'], [[pr(-3, -3), pr(PX + 3, -3), pr(PX + 3, PY + 3), pr(-3, PY + 3)], PLATE]].forEach(([pts, fill]) => { const p = path(pts); ctx.fillStyle = fill; ctx.fill(p); ctx.stroke(p); });
    ctx.strokeStyle = rgba('#002147', .14); ctx.lineWidth = .8; const CL = PX / B.cols;
    for (let i = 1; i < B.cols; i++) { const p0 = pr(i * CL, -3), p1 = pr(i * CL, PY + 3); ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke(); }
    for (let i = 0; i <= B.rows; i++) { const yy = i === 0 ? CL * .18 : i === B.rows ? PY - CL * .18 : i * CL, p0 = pr(-3, yy), p1 = pr(PX + 3, yy); ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke(); }
    // connectors on the plate: which boxes share papers
    const conn = [];
    if (f && B.byId[f.id] && f.kind !== 'paper') items.forEach(it => { if (it.node === f) return; const fs = new Set(papersOf(f)), k = it.ps.filter(p => fs.has(p)).length; if (k >= 2) conn.push([B.byId[f.id], it, k / Math.sqrt(fs.size * it.total)]); });
    conn.sort((x, y) => y[2] - x[2]).slice(0, 6).forEach(([A, Z, s]) => { const p0 = pr(A.cx, A.cy), p1 = pr(Z.cx, Z.cy); ctx.strokeStyle = rgba('#002147', .85); ctx.lineWidth = 1 + s * 5; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke(); Z.linked = true; });
    const linked = new Set(conn.sort((x, y) => y[2] - x[2]).slice(0, 6).map(c => c[1].node.id));
    // cast shadows first, then boxes back to front
    const order = items.slice().sort((p, r) => (p.x + p.y) - (r.x + r.y));
    ctx.save(); ctx.filter = 'blur(6px)'; ctx.fillStyle = 'rgba(0,33,71,.26)';
    order.forEach(it => { const d = 2 + it.h / a * .45; ctx.fill(path([pr(it.x + 1, it.y + FOOT), pr(it.x + FOOT, it.y + FOOT), pr(it.x + FOOT + d, it.y + FOOT + d * .6), pr(it.x + d + 1, it.y + FOOT + d * .6)])); ctx.fill(path([pr(it.x + FOOT, it.y + 1), pr(it.x + FOOT + d, it.y + d * .6 + 1), pr(it.x + FOOT + d, it.y + FOOT + d * .6), pr(it.x + FOOT, it.y + FOOT)])); });
    ctx.restore();
    const labels = [];
    order.forEach(it => {
      const n = it.node, on = !q || matches(n), dim = (q && !on) || (f && f.kind !== 'paper' && B.byId[f.id] && n !== f && !linked.has(n.id)), al = dim ? .28 : it.total ? 1 : .4, hot = n === f || n === state.sel;
      const x0 = it.x, y0 = it.y, x1 = it.x + FOOT, y1 = it.y + FOOT; let z = n === state.hover && it.total ? 4 : 0;
      ctx.globalAlpha = al;
      const bands = ['S', 'T', 'I', 'R'].filter(e => it.cnt[e]).map(e => [e, it.cnt[e] / it.total * it.h]); if (!bands.length && it.h > 1) bands.push(['S', it.h]);
      bands.forEach(([e, bh]) => {
        const col = ERAS[e].color;
        const right = path([pr(x1, y0, z + bh), pr(x1, y1, z + bh), pr(x1, y1, z), pr(x1, y0, z)]), left = path([pr(x0, y1, z + bh), pr(x1, y1, z + bh), pr(x1, y1, z), pr(x0, y1, z)]);
        ctx.fillStyle = col; ctx.fill(right); ctx.fill(left); ctx.fillStyle = rgba('#002147', e === 'I' ? 0 : .14); ctx.fill(right); if (e === 'I') { ctx.fillStyle = rgba('#FFFFFF', .1); ctx.fill(left); }
        ctx.strokeStyle = e === 'I' ? '#FFFFFF' : '#002147'; ctx.lineWidth = .9; ctx.stroke(right); ctx.stroke(left); z += bh;
      });
      const top = path([pr(x0, y0, z), pr(x1, y0, z), pr(x1, y1, z), pr(x0, y1, z)]);
      const g = FOOT * .22, inset = path([pr(x0 + g, y0 + g, z), pr(x1 - g, y0 + g, z), pr(x1 - g, y1 - g, z), pr(x0 + g, y1 - g, z)]);
      ctx.fillStyle = '#002147'; ctx.fill(top); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = .9; ctx.stroke(top); if (hot) { ctx.fillStyle = '#FFFFFF'; ctx.fill(inset); } ctx.lineWidth = 1; ctx.stroke(inset);
      ctx.globalAlpha = 1;
      it.hit = path([pr(x0, y0, z), pr(x1, y0, z), pr(x1, y0, 0), pr(x1, y1, 0), pr(x0, y1, 0), pr(x0, y1, z)]);
      const c = pr(it.cx, it.cy, z), cf = pr(it.cx, it.cy, Math.max(it.fh, it.h)); labels.push([it, c[0], cf[1], al, c[1]]);
    });
    ctx.textAlign = 'center';
    const capW = FOOT * 1.732 * a, capH = FOOT * .5 * a, placed = labels.map(([it, x, y]) => ({ x, w: capW, top: y - capH, bot: y + capH })); let minTop = 1e9;
    labels.filter(l => !l[0].below).sort((p, r) => r[2] - p[2]).forEach(([it, bx, y, al, yb]) => { let x = bx;
      const n = it.node, big = n.kind === 'group', font = 'italic 500 ' + (big ? 20 : 15.5) + 'px ' + SANS, lines = wrap(n.label, big ? 190 : 140, font), lh = big ? 22 : 17;
      const one = !big; if (one) lines[lines.length - 1] += '  ' + it.total;
      const sub = one ? '' : big ? (n.key[0] === 'K' ? (n.concepts.length > 1 ? 'with ' + (n.concepts.length - 1) + ' related concept' + (n.concepts.length > 2 ? 's' : '') + ' · ' : '') : n.concepts.length + ' concepts · ') + it.total + ' papers' : it.total + (it.total === 1 ? ' paper' : ' papers');
      ctx.font = font; let w = Math.max(...lines.map(l => ctx.measureText(l).width)); ctx.font = (big ? 13.5 : 12.5) + 'px ' + SANS; w = Math.max(w, ctx.measureText(sub).width) + 14;
      const hgt = lines.length * lh + (one ? 4 : 18); let bot = y - capH - 6, moved = 0; x = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, x));
      const hits = () => placed.some(r => Math.abs(r.x - x) < (r.w + w) / 2 && bot > r.top && bot - hgt < r.bot);
      while (hits() && moved < 240) { bot -= 6; moved += 6; }
      placed.push({ x, w, top: bot - hgt, bot }); minTop = Math.min(minTop, bot - hgt);
      ctx.save(); ctx.globalAlpha = al;
      if (yb - bot > capH + 12) { ctx.strokeStyle = rgba('#002147', .7); ctx.lineWidth = .9; ctx.beginPath(); ctx.moveTo(x, bot + 3); ctx.lineTo(bx, yb); ctx.stroke(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(bx, yb, 2.4, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = rgba('#F2F4F7', .92);
      let ty = bot - hgt + lh + 1; ctx.font = font; ctx.fillStyle = INK; lines.forEach(l => { ctx.strokeText(l, x, ty); ctx.fillText(l, x, ty); ty += lh; });
      ctx.font = (big ? 13.5 : 12.5) + 'px ' + SANS; ctx.fillStyle = MUTE; if (sub) { ctx.strokeText(sub, x, ty); ctx.fillText(sub, x, ty); } ctx.restore();
    });
    // two rows: the front row is labelled below the plate, so its leaders never cross the back row
    let maxBot = 0; const placedB = [];
    labels.filter(l => l[0].below).sort((p, r) => (p[0].x - p[0].y) - (r[0].x - r[0].y)).forEach(([it, bx, y, al]) => {
      const n = it.node, big = n.kind === 'group', font = 'italic 500 ' + (big ? 20 : 15.5) + 'px ' + SANS, lines = wrap(n.label, big ? 190 : 140, font), lh = big ? 22 : 17;
      if (!big) lines[lines.length - 1] += '  ' + it.total;
      const sub = big ? (n.key[0] === 'K' ? (n.concepts.length > 1 ? 'with ' + (n.concepts.length - 1) + ' related concept' + (n.concepts.length > 2 ? 's' : '') + ' · ' : '') : n.concepts.length + ' concepts · ') + it.total + ' papers' : '';
      ctx.font = font; let w = Math.max(...lines.map(l => ctx.measureText(l).width)); ctx.font = '13.5px ' + SANS; w = Math.max(w, ctx.measureText(sub).width) + 14;
      const hgt = lines.length * lh + (sub ? 18 : 4), d = it.cx - it.cy, xe = d + PY + 3, edge = xe <= PX + 3 ? pr(xe, PY + 3, -9)[1] : pr(PX + 3, PX + 3 - d, -9)[1];
      const x = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, bx)); let top = edge + 12 + w * .29, moved = 0;
      const hits = () => placedB.some(r => Math.abs(r.x - x) < (r.w + w) / 2 && top < r.bot && top + hgt > r.top);
      while (hits() && moved < 240) { top += 6; moved += 6; }
      placedB.push({ x, w, top, bot: top + hgt + 4 }); maxBot = Math.max(maxBot, top + hgt);
      const base = pr(it.x + FOOT, it.y + FOOT);
      ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = rgba('#002147', .7); ctx.lineWidth = .9; ctx.beginPath(); ctx.moveTo(bx, base[1]); ctx.lineTo(x, top - 2); ctx.stroke(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(bx, base[1], 2.4, 0, 7); ctx.fill(); ctx.stroke();
      ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = rgba('#F2F4F7', .92);
      let ty = top + lh - 3; ctx.font = font; ctx.fillStyle = INK; lines.forEach(l => { ctx.strokeText(l, x, ty); ctx.fillText(l, x, ty); ty += lh; });
      if (sub) { ctx.font = '13.5px ' + SANS; ctx.fillStyle = MUTE; ctx.strokeText(sub, x, ty); ctx.fillText(sub, x, ty); } ctx.restore();
    });
    // leader caption in the right margin, as on a drawing
    B.minTop = minTop; B.bottom = Math.max(pr(PX + 3, PY + 3, -9)[1] + 34, maxBot + 14);
    const tx = 2, c = [0, H - 62 - BDY], g = state.open && groupByKey[state.open];
    ctx.textAlign = 'left'; ctx.font = 'italic 500 17px ' + SANS; ctx.fillStyle = INK; ctx.fillText((state.mode === 'places' ? 'Countries' : g ? g.label : state.mode === 'themes' ? 'Seven research fields' : state.mode === 'lenses' ? 'Six policy debates' : clusters.length + ' sets of concepts used together').slice(0, 44), tx, c[1] - 3);
    ctx.font = '13px ' + SANS; ctx.fillStyle = MUTE; ctx.fillText(g || state.mode === 'places' ? items.length + (state.mode === 'places' ? ' countries with two or more documents' : ' concepts') : state.mode === 'lenses' ? new Set(GROUPS.lenses.flatMap(x => x.concepts)).size + ' concepts, ' + new Set(GROUPS.lenses.flatMap(x => papersOf(x))).size + ' of ' + P.filter(eraOn).length + ' documents' : topicConcepts.length + ' concepts, ' + P.filter(eraOn).length + ' documents', tx, c[1] + 15);
    ctx.fillText('height: documents', tx, c[1] + 32); ctx.fillText('bands: series, oldest lowest', tx, c[1] + 49);
    if (moving && !measuring && !raf) raf = requestAnimationFrame(() => { raf = 0; draw(); });
  }

  /* ---------- network ---------- */
  let seed = 7; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const anchors = {}; themeKeys.forEach((k, i) => { const an = i / themeKeys.length * Math.PI * 2 - Math.PI / 2; anchors[k] = [Math.cos(an) * 300, Math.sin(an) * 300]; });
  topicConcepts.forEach(c => { c.x = anchors[c.th][0] + (rnd() - .5) * 240; c.y = anchors[c.th][1] + (rnd() - .5) * 240; c.vx = c.vy = 0; });
  P.forEach(p => { let x = 0, y = 0, k = 0; p.tags.forEach(t => { if (C[t].kind === 'concept') { x += C[t].x; y += C[t].y; k++; } }); p.x = x / (k || 1) + (rnd() - .5) * 60; p.y = y / (k || 1) + (rnd() - .5) * 60; p.vx = p.vy = 0; });
  let simNodes = [], simLinks = [], dragNode = null, heat = 0; const cam = { x: 0, y: 0, k: 1 };
  function rebuildSim() { simNodes = topicConcepts.concat(P.filter(eraOn)); const on = new Set(simNodes.map(n => n.id)); simLinks = []; P.forEach(p => { if (on.has(p.id)) p.tags.forEach(t => { if (on.has(t)) simLinks.push([p, C[t]]); }); }); }
  function tick(alpha) {
    const N = simNodes.length;
    for (let i = 0; i < N; i++) { const p = simNodes[i]; for (let j = i + 1; j < N; j++) { const r = simNodes[j]; let dx = p.x - r.x, dy = p.y - r.y, d2 = dx * dx + dy * dy + 40; if (d2 > 90000 && !(p.kind !== 'paper' && r.kind !== 'paper' && d2 < 250000)) continue; const cc = p.kind !== 'paper' && r.kind !== 'paper'; const k = (p.kind === 'paper' && r.kind === 'paper' ? 950 : cc ? 8000 : 2600) * alpha / d2, d = Math.sqrt(d2); dx = dx / d * k; dy = dy / d * k; p.vx += dx; p.vy += dy; r.vx -= dx; r.vy -= dy; } }
    simLinks.forEach(([p, r]) => { const dx = r.x - p.x, dy = r.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1, fo = (d - 105) * .04 * alpha, fx = dx / d * fo, fy = dy / d * fo; p.vx += fx; p.vy += fy; r.vx -= fx; r.vy -= fy; });
    simNodes.forEach(n => { if (n === dragNode) { n.vx = n.vy = 0; return; } n.vx -= n.x * .0028 * alpha; n.vy -= n.y * .0055 * alpha; n.vx *= .82; n.vy *= .82; n.x += n.vx; n.y += n.vy; });
  }
  rebuildSim(); for (let i = 0; i < 600; i++) tick(Math.max(.15, 1 - i / 600));
  const rOf = n => n.kind === 'paper' ? 3.4 : 4 + Math.sqrt(n.papers.length) * 1.8;
  function neighbours(n) { const s = new Set([n.id]); if (n.kind === 'paper') { n.tags.forEach(t => s.add(t)); PL.near[n.id].forEach(x => s.add(x.p.id)); } else if (n.kind === 'concept') n.papers.forEach(p => s.add(p.id)); return s; }
  let netVis = () => true;
  function drawNetwork() {
    const f = state.hover || state.sel, fs = f && f.kind !== 'group' && f.kind !== 'place' ? neighbours(f) : null, q = state.q.trim();
    const sx = n => n.x * cam.k + cam.x, sy = n => n.y * cam.k + cam.y;
    // the time handle builds the network in order: a paper appears at its number, a concept when its first paper does
    const all = state.t >= 104, tc = new Map(); if (!all) simNodes.forEach(n => { if (n.kind !== 'paper') tc.set(n, n.papers.filter(inTime).length); });
    const vis = n => all || (n.kind === 'paper' ? inTime(n) : tc.get(n) > 0), rT = n => all || n.kind === 'paper' ? rOf(n) : 4 + Math.sqrt(tc.get(n)) * 1.8;
    const newest = all ? null : P.filter(p => p.n != null && p.n <= state.t).sort((x, y) => y.n - x.n)[0];
    netVis = vis; const thr = all ? 8 : Math.min(13, Math.max(3, [...tc.values()].sort((x, y) => y - x)[2] || 3));
    simLinks.forEach(([p, r]) => { if (!vis(p) || !vis(r)) return; const on = fs && fs.has(p.id) && fs.has(r.id) && (p === f || r === f); ctx.globalAlpha = on ? .9 : fs ? .03 : state.pp ? .05 : .09; ctx.strokeStyle = INK; ctx.lineWidth = on ? 1.3 : .6; ctx.beginPath(); ctx.moveTo(sx(p), sy(p)); ctx.lineTo(sx(r), sy(r)); ctx.stroke(); });
    ctx.setLineDash([5, 4]); ctx.strokeStyle = INK;
    (state.pp ? PL.pairs : f && f.kind === 'paper' ? PL.near[f.id].map(x => [f, x.p, x.sim]) : []).forEach(([p, r, s]) => { if (!eraOn(p) || !eraOn(r) || !vis(p) || !vis(r)) return; ctx.globalAlpha = !fs || p === f || r === f ? .8 : .05; ctx.lineWidth = .6 + s * 1.6; ctx.beginPath(); ctx.moveTo(sx(p), sy(p)); ctx.lineTo(sx(r), sy(r)); ctx.stroke(); });
    ctx.setLineDash([]);
    const labels = [];
    simNodes.forEach(n => {
      if (!vis(n)) return;
      const x = sx(n), y = sy(n), r = rT(n) * Math.max(.75, Math.min(1.5, cam.k)), on = (!fs || fs.has(n.id)) && (!q || matches(n) || (fs && fs.has(n.id)));
      ctx.globalAlpha = on ? 1 : .14;
      if (n.kind === 'paper') { ctx.fillStyle = ERAS[n.era].color; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.strokeStyle = INK; ctx.lineWidth = .7; ctx.strokeRect(x - r, y - r, r * 2, r * 2); if (n === newest) { ctx.lineWidth = 1.6; ctx.strokeRect(x - r - 4, y - r - 4, r * 2 + 8, r * 2 + 8); if (!fs) labels.push([n.series, x, y - r - 9, '500 12px ' + SANS, true]); } if (fs && fs.has(n.id) && (fs.size < 16 || n === f)) labels.push([n.series, x, y - r - 5, '500 12px ' + SANS, on]); }
      else { ctx.fillStyle = BG; ctx.strokeStyle = INK; ctx.lineWidth = n === f ? 2 : 1.1; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = n === f ? INK : '#FFFFFF'; ctx.fill(); ctx.stroke(); if ((on && (cam.k > 1.45 || (all ? n.papers.length : tc.get(n)) >= thr || (fs && fs.has(n.id)) || (q && matches(n)))) || n === state.sel) labels.push([n.label, x, y - r - 5, (n === f ? 'italic 500 ' : 'italic ') + '13.5px ' + SANS, on, n === f || n === state.sel || !!(q && matches(n)), r, n.papers.length]); }
    });
    ctx.textAlign = 'center';
    labels.sort((a, b) => (b[5] ? 1 : 0) - (a[5] ? 1 : 0) || (b[7] || 999) - (a[7] || 999));
    const placed = [], hit = a => a[0] < 2 || a[2] > W - 2 || a[1] < 2 || a[3] > H - 2 || placed.some(b => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
    labels.forEach(([t, x, y, font, on, pri, r]) => { ctx.font = font; const w = ctx.measureText(t).width + 6, h = 15; let box = [x - w / 2, y - h + 3, x + w / 2, y + 3];
      if (hit(box)) { let ok = false; if (r != null) { const y2 = y + 2 * r + 19, b2 = [x - w / 2, y2 - h + 3, x + w / 2, y2 + 3]; if (!hit(b2)) { box = b2; y = y2; ok = true; } } if (!ok && !pri) return; }
      placed.push(box); ctx.globalAlpha = on ? 1 : .25; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = BG; ctx.strokeText(t, x, y); ctx.fillStyle = INK; ctx.fillText(t, x, y); });
    ctx.globalAlpha = 1;
  }
  function fit() {
    dpr = window.devicePixelRatio || 1; W = Math.max(300, stage.getBoundingClientRect().width); H = Math.max(460, Math.min(620, window.innerHeight - 220));
    stage.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    const tall = W < H; if (tall !== !!fit.rot) { fit.rot = tall; topicConcepts.concat(P).forEach(n => { const t = n.x; n.x = n.y; n.y = t; }); }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; simNodes.forEach(n => { x0 = Math.min(x0, n.x); x1 = Math.max(x1, n.x); y0 = Math.min(y0, n.y); y1 = Math.max(y1, n.y); });
    cam.k = Math.min((W - (W < 600 ? 24 : 150)) / (x1 - x0), (H - 60) / (y1 - y0), 1.6); cam.x = W / 2 - (x0 + x1) / 2 * cam.k; cam.y = H / 2 - (y0 + y1) / 2 * cam.k; draw();
  }
  let L = null; const isLocal = () => state.sel && state.sel.kind === 'paper';
  function drawLocal(p) {
    // Two tidy columns of concepts either side of the paper, closest papers in a row beneath: nothing can collide.
    const cs = p.tags.map(t => C[t]).filter(c => c.kind !== 'method'), near = PL.near[p.id].filter(x => eraOn(x.p)), items = [];
    const top = 100, bottom = near.length ? 150 : 50, colH = Math.max(120, H - top - bottom), cx = W / 2, cy = top + colH / 2, rx = Math.max(70, Math.min(W / 2 - 215, 240));
    const fitText = (t, max) => { if (ctx.measureText(t).width <= max) return t; while (t.length > 4 && ctx.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; };
    ctx.textAlign = 'left'; ctx.fillStyle = MUTE; ctx.font = '15px ' + SANS; ctx.fillText('The neighbourhood of ' + p.series, 2, 62);
    const left = cs.filter((c, i) => i % 2 === 0), right = cs.filter((c, i) => i % 2 === 1);
    [[left, -1], [right, 1]].forEach(([col, side]) => { const gap = col.length > 1 ? Math.min(46, colH / (col.length - 1)) : 0, y0 = cy - gap * (col.length - 1) / 2; col.forEach((c, i) => items.push({ node: c, x: cx + side * rx, y: y0 + i * gap, side, r: 5 + Math.sqrt(c.papers.length) * 1.5 })); });
    const slot = Math.min(250, (W - 20) / Math.max(1, near.length));
    near.forEach((x, i) => items.push({ node: x.p, x: cx + (i - (near.length - 1) / 2) * slot, y: H - bottom + 34, r: 8, shared: x.shared, w: slot - 26 }));
    items.forEach(it => { ctx.strokeStyle = rgba('#002147', it.node === state.hover ? .9 : .4); ctx.lineWidth = it.node === state.hover ? 1.6 : .9; ctx.setLineDash(it.node.kind === 'paper' ? [5, 4] : []); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(it.x, it.y); ctx.stroke(); });
    ctx.setLineDash([]);
    ctx.save(); ctx.shadowColor = 'rgba(0,33,71,.3)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6; ctx.fillStyle = '#002147'; ctx.fillRect(cx - 17, cy - 17, 34, 34); ctx.restore();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1; ctx.strokeRect(cx - 10, cy - 10, 20, 20);
    ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.font = 'italic 500 17px ' + SANS; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeStyle = '#FFFFFF'; ctx.strokeText(p.series, cx, cy - 26); ctx.fillText(p.series, cx, cy - 26);
    items.forEach(it => {
      const n = it.node, hot = n === state.hover;
      if (n.kind === 'paper') {
        ctx.fillStyle = ERAS[n.era].color; ctx.strokeStyle = INK; ctx.lineWidth = hot ? 2 : 1; ctx.fillRect(it.x - 8, it.y - 8, 16, 16); ctx.strokeRect(it.x - 8, it.y - 8, 16, 16);
        ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.font = 'italic 500 15px ' + SANS; ctx.fillText(n.series, it.x, it.y + 27);
        const tl = wrap(n.title, it.w, '14px ' + SANS); ctx.font = '14px ' + SANS; tl.slice(0, 2).forEach((l, i) => ctx.fillText(i === 1 && tl.length > 2 ? fitText(l + ' ' + tl[2], it.w) : l, it.x, it.y + 45 + i * 17));
        ctx.fillStyle = MUTE; ctx.font = 'italic 13px ' + SANS; ctx.fillText(fitText('shares ' + it.shared.map(t => C[t].label).join(', '), it.w), it.x, it.y + 47 + Math.min(2, tl.length) * 17);
      } else {
        ctx.fillStyle = n.kind === 'place' ? '#D9E0E8' : '#FFFFFF'; ctx.strokeStyle = INK; ctx.lineWidth = hot ? 2 : 1; ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, 7); ctx.fill(); ctx.stroke();
        ctx.textAlign = it.side < 0 ? 'right' : 'left'; const lx = it.x + it.side * (it.r + 10), avail = (it.side < 0 ? lx : W - lx) - 4, others = n.papers.length - 1;
        ctx.fillStyle = INK; ctx.font = (hot ? 'italic 500 ' : 'italic ') + '15.5px ' + SANS; ctx.fillText(fitText(n.label, avail), lx, it.y - 1);
        ctx.fillStyle = MUTE; ctx.font = '12.5px ' + SANS; ctx.fillText(others ? others + ' other ' + (others === 1 ? 'paper' : 'papers') : 'only this paper', lx, it.y + 15);
      }
    });
    if (!near.length) { ctx.textAlign = 'center'; ctx.fillStyle = MUTE; ctx.font = 'italic 15px ' + SANS; ctx.fillText('No other paper shares enough of its concepts to count as close.', cx, H - 18); }
    L = { items };
  }
  function drawBlocksFitted() {
    // Measure first: labels are placed for the full heights, then the whole drawing is moved down, and the sheet grown, until nothing is cut.
    measuring = true; BDY = 0; drawBlocks(); measuring = false;
    BDY = Math.max(0, 40 - B.minTop); const need = Math.ceil(B.bottom + BDY + 8);
    if (need > H + 1) { H = need; stage.style.height = H + 'px'; cv.height = H * dpr; cv.style.height = H + 'px'; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.save(); ctx.translate(0, BDY); drawBlocks(); ctx.restore();
  }
  const narrow = () => W < 560;
  function drawList() {
    // Phones: the landscape as a tappable list of bars, one per box, split by series.
    const el = $('mlist');
    if (isLocal()) { el.innerHTML = '<p class="small">The concepts this paper uses and the papers closest to it are listed just below.</p>'; return; }
    measuring = true; layoutBlocks(); measuring = false; const max = Math.max(1, ...B.items.map(i => i.full));
    el.innerHTML = B.items.map(it => { const n = it.node, big = n.kind === 'group', sub = big ? n.concepts.length + ' concepts · ' + it.total + ' papers' : it.total + (it.total === 1 ? ' paper' : ' papers');
      return `<button type="button" class="mrow" data-id="${n.id}"><b>${esc(n.label)}</b><span>${sub}</span><div class="mbar" style="width:${Math.max(4, it.full / max * 100).toFixed(1)}%">${['S', 'T', 'I', 'R'].map(e => it.cnt[e] ? `<i style="width:${(it.cnt[e] / it.full * 100).toFixed(1)}%;background:${ERAS[e].color}"></i>` : '').join('')}</div></button>`; }).join('');
  }
  function draw() {
    const list = narrow() && (state.view === 'blocks' || isLocal());
    cv.hidden = list; $('mlist').hidden = !list;
    if (list) { stage.style.height = 'auto'; drawList(); return; }
    if (stage.style.height === 'auto') { stage.style.height = H + 'px'; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); isLocal() ? drawLocal(state.sel) : state.view === 'blocks' ? drawBlocksFitted() : drawNetwork();
  }
  function loop() { if (heat > 0 && state.view === 'network' && !isLocal()) { tick(Math.max(.12, heat)); heat -= .012; draw(); } requestAnimationFrame(loop); }

  /* ---------- pointer ---------- */
  function pick(mx, my) {
    if (isLocal()) { let b = null, bd = 1e9; (L ? L.items : []).forEach(it => { const d = Math.hypot(mx - it.x, my - it.y); if (d < Math.max(22, it.r + 10) && d < bd) { bd = d; b = it.node; } }); return b; }
    if (state.view === 'blocks') { if (!B) return null; let best = null; B.items.slice().sort((p, r) => (p.x + p.y) - (r.x + r.y)).forEach(it => { ctx.setTransform(1, 0, 0, 1, 0, 0); if (it.hit && ctx.isPointInPath(it.hit, mx, my - BDY)) best = it.node; }); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return best; }
    let best = null, bd = 1e9; simNodes.forEach(n => { if (!netVis(n)) return; const d = Math.hypot(mx - (n.x * cam.k + cam.x), my - (n.y * cam.k + cam.y)), r = rOf(n) * Math.max(.75, Math.min(1.5, cam.k)) + 5; if (d < r && d - r < bd) { bd = d - r; best = n; } }); return best;
  }
  let down = null, moved = false; const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { const [x, y] = pos(e); down = { x, y, cx: cam.x, cy: cam.y }; moved = false; dragNode = state.view === 'network' && !isLocal() ? pick(x, y) : null; if (state.view === 'network' && !isLocal()) cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    const [x, y] = pos(e);
    if (pinch) return; if (down) { if (Math.hypot(x - down.x, y - down.y) > 4) moved = true; if (state.view === 'network' && !isLocal() && moved) { if (dragNode) { dragNode.x = (x - cam.x) / cam.k; dragNode.y = (y - cam.y) / cam.k; heat = .5; } else { cam.x = down.cx + x - down.x; cam.y = down.cy + y - down.y; } draw(); } return; }
    const n = pick(x, y); if (n !== state.hover) { state.hover = n; cv.style.cursor = n ? 'pointer' : state.view === 'network' && !isLocal() ? 'grab' : 'default'; hintFor(n); draw(); }
  });
  cv.addEventListener('pointerup', e => { const [x, y] = pos(e); if (!moved) { const n = pick(x, y); if (n || (state.view === 'network' && !isLocal())) select(n); } down = null; dragNode = null; });
  cv.addEventListener('pointerleave', () => { if (state.hover) { state.hover = null; hintFor(null); draw(); } });
  function zoom(fz, px, py) { if (px == null) { px = W / 2; py = H / 2; } const k = Math.max(.35, Math.min(4, cam.k * fz)); if (k === cam.k) return false; cam.x = px - (px - cam.x) * k / cam.k; cam.y = py - (py - cam.y) * k / cam.k; cam.k = k; draw(); return true; }
  const zoomable = () => state.view === 'network' && !isLocal();
  // wheel and trackpad pinch zoom at the cursor; at either limit the page scrolls as usual
  cv.addEventListener('wheel', e => { if (!zoomable()) return; const [x, y] = pos(e), d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY; if (zoom(Math.exp(-d * (e.ctrlKey ? .01 : .0015)), x, y) || e.ctrlKey) e.preventDefault(); }, { passive: false });
  cv.addEventListener('dblclick', e => { if (!zoomable()) return; const [x, y] = pos(e); if (!pick(x, y)) zoom(e.shiftKey ? .6 : 1.6, x, y); });
  // two-finger pinch on touch screens
  let pinch = null;
  const tpt = e => { const r = cv.getBoundingClientRect(), a = e.touches[0], b = e.touches[1]; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top }; };
  cv.addEventListener('touchstart', e => { if (zoomable() && e.touches.length === 2) { e.preventDefault(); pinch = tpt(e); down = null; dragNode = null; moved = true; } }, { passive: false });
  cv.addEventListener('touchmove', e => { if (!pinch || e.touches.length !== 2) return; e.preventDefault(); const t = tpt(e); cam.x += t.x - pinch.x; cam.y += t.y - pinch.y; zoom(t.d / pinch.d, t.x, t.y); pinch = t; draw(); }, { passive: false });
  cv.addEventListener('touchend', () => { pinch = null; }); cv.addEventListener('touchcancel', () => { pinch = null; });
  $('zin').addEventListener('click', () => zoom(1.25)); $('zout').addEventListener('click', () => zoom(.8));

  /* ---------- a drawing for every paper, made from its own concepts ---------- */
  function glyph(cvs, p) {
    const g = cvs.getContext('2d'), d = window.devicePixelRatio || 1, w = cvs.clientWidth || 150, h = cvs.clientHeight || 110; cvs.width = w * d; cvs.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
    const cs = p.tags.map(t => C[t]).filter(c => c.kind === 'concept').slice(0, 9), cols = cs.length <= 4 ? 2 : 3, rows = Math.max(1, Math.ceil(cs.length / cols)), CELL = 10, F = 6.4, PXg = cols * CELL, PYg = rows * CELL;
    const a2 = Math.min((w - 16) / ((PXg + PYg) * .866), (h - 46) / ((PXg + PYg) * .5)), ox = (w - (PXg + PYg) * .866 * a2) / 2 + PYg * .866 * a2, oy = 38;
    const q = (x, y, z) => [ox + (x - y) * .866 * a2, oy + (x + y) * .5 * a2 - (z || 0)];
    const poly = (pts, fill, stroke) => { g.beginPath(); pts.forEach((v, i) => i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = .8; g.stroke(); } };
    poly([q(PXg, 0), q(PXg, PYg), q(PXg, PYg, -4), q(PXg, 0, -4)], '#B3C0CF', '#002147'); poly([q(0, PYg), q(PXg, PYg), q(PXg, PYg, -4), q(0, PYg, -4)], '#D9E0E8', '#002147'); poly([q(0, 0), q(PXg, 0), q(PXg, PYg), q(0, PYg)], '#FFFFFF', '#002147');
    cs.map((c, i) => ({ c, i, x: (i % cols) * CELL + (CELL - F) / 2, y: Math.floor(i / cols) * CELL + (CELL - F) / 2 })).sort((m, n) => (m.x + m.y) - (n.x + n.y)).forEach(({ c, i, x, y }) => {
      const z = 4 + Math.sqrt(c.papers.length) * 4.2, lead = i === 0, x1 = x + F, y1 = y + F;
      poly([q(x1, y, z), q(x1, y1, z), q(x1, y1), q(x1, y)], lead ? '#14325A' : '#8496AC', lead ? '#FFFFFF' : '#002147'); poly([q(x, y1, z), q(x1, y1, z), q(x1, y1), q(x, y1)], lead ? '#002147' : '#B3C0CF', lead ? '#FFFFFF' : '#002147'); poly([q(x, y, z), q(x1, y, z), q(x1, y1, z), q(x, y1, z)], lead ? '#002147' : '#FFFFFF', lead ? '#FFFFFF' : '#002147');
    });
  }
  const paintGlyphs = root => root.querySelectorAll('canvas[data-glyph]').forEach(c => glyph(c, nodeById[c.dataset.glyph]));
  /* ---------- the time scrubber ---------- */
  function timeLabel() {
    const t = Math.round(state.t), el = $('tlabel');
    if (t >= 104) { el.innerHTML = '<b>All ' + P.length + ' documents</b><span>Drag the handle, or press play, to watch eighteen years of work arrive.</span>'; return; }
    const era = t <= 35 ? 'S' : t <= 89 ? 'T' : 'I', cur = P.filter(p => p.n != null && p.n <= t).sort((x, y) => y.n - x.n)[0];
    el.innerHTML = '<b>Up to WP ' + t + ' · ' + ERAS[era].short + '</b><span>' + (cur ? esc(cur.series + '. ' + cur.title) : '') + '</span>';
  }
  function setTime(t) { state.t = t; $('time').value = Math.round(t); timeLabel(); draw(); }
  let playT0 = 0;
  function play(on) {
    state.playing = on; $('play').textContent = on ? 'Pause' : 'Play'; $('play').setAttribute('aria-pressed', on);
    if (!on) return; if (state.t >= 104) state.t = 1; playT0 = performance.now() - (state.t - 1) / 103 * 11000;
    const step = now => { if (!state.playing) return; const t = 1 + (now - playT0) / 11000 * 103; if (t >= 104) { setTime(104); play(false); return; } setTime(t); requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  /* ---------- reading panel ---------- */
  const chip = n => `<button class="chip" data-id="${n.id}">${esc(n.label)} <i>${n.kind === 'group' ? n.concepts.length : n.papers.length}</i></button>`;
  const paperRow = (p, extra) => `<li><button class="row" data-id="${p.id}"><span class="sq" style="background:${ERAS[p.era].color}"></span><b>${esc(p.series)}</b> ${esc(p.title)}${extra ? `<small>${extra}</small>` : ''}</button></li>`;
  const eraBar = ps => { const c = eraCounts(ps); return `<div class="erabar">${['S', 'T', 'I'].map(e => { const tot = P.filter(p => p.era === e).length; return `<div><span>${ERAS[e].short}</span><div class="bar"><div style="width:${Math.round(c[e] / tot * 100)}%;background:${ERAS[e].color}"></div></div><em>${c[e]} of ${tot}</em></div>`; }).join('')}</div>`; };
  function overview() {
    const tc = topicConcepts, by = c => eraCounts(c.papers), inAll = tc.filter(c => { const b = by(c); return b.S && b.T && b.I; }).sort((a, b) => b.papers.length - a.papers.length);
    const fresh = tc.filter(c => by(c).I === c.papers.length), quiet = tc.filter(c => c.papers.length >= 5 && !by(c).I).sort((a, b) => b.papers.length - a.papers.length);
    return `<p class="eyebrow">Reading notes</p><h2>What the corpus says</h2>
    <dl class="stats"><div><dt>${P.length}</dt><dd>documents</dd></div><div><dt>${P.reduce((s, p) => s + p.pages, 0).toLocaleString()}</dt><dd>pages read</dd></div><div><dt>${tc.length}</dt><dd>concepts</dd></div><div><dt>${PL.pairs.length}</dt><dd>paper pairs</dd></div></dl>
    <p class="serif">Papers are linked to the concepts they discuss in depth. ${state.view === 'network' ? 'Click a circle or a square to open it.' : 'Click a box to open it.'}</p>
    <h3>Concepts by research field</h3><div class="acc">${GROUPS.themes.map(g => { const cs = g.concepts.slice().sort((a, b) => b.papers.length - a.papers.length || a.label.localeCompare(b.label)); return `<details><summary><b>${esc(g.label)}</b><em>${cs.length} concepts · ${papersOf(g).length} documents</em></summary><div class="chips">${cs.map(chip).join('')}</div><button type="button" class="more" data-id="${g.id}">Open this field in the landscape</button></details>`; }).join('')}</div>`;
  }
  function renderPanel() {
    const n = state.sel, el = $('panel'); let h;
    const q = state.q.trim();
    if (!n && q.length >= 2) {
      const cs = M.concepts.filter(c => c.label.toLowerCase().includes(q.toLowerCase())), ps = P.filter(p => matches(p));
      h = `<p class="eyebrow">Search</p><h2>${cs.length + ps.length} results for "${esc(q)}"</h2>${cs.length ? `<h3>Concepts and countries</h3><div class="chips">${cs.map(chip).join('')}</div>` : ''}${ps.length ? `<h3>Documents</h3><ul class="plist">${ps.slice(0, 30).map(p => paperRow(p)).join('')}</ul>` : ''}${!cs.length && !ps.length ? '<p class="small">Nothing matches. The search covers titles, concept names and distinctive phrases.</p>' : ''}`;
    } else if (!n) h = overview();
    else if (n.kind === 'paper') {
      const cs = n.tags.map(t => C[t]), near = PL.near[n.id];
      h = `<button class="back" data-id="">Overview</button><canvas class="glyph" data-glyph="${n.id}" aria-hidden="true"></canvas><p class="eyebrow"><span class="sq" style="background:${ERAS[n.era].color}"></span>${esc(n.series)} · ${esc(ERAS[n.era].label)}${n.n == null ? ' · undated' : ''}</p><h2>${esc(n.title)}</h2>
      <p><a href="${n.url}" target="_blank" rel="noopener">Open the source page</a></p><p class="small">${n.pages ? n.pages + ' PDF pages read for tagging.' : 'No PDF could be read for this item. It is tagged from its title and abstract only.'}</p>
      <h3>Concepts</h3><div class="chips">${cs.filter(c => c.kind === 'concept').map(chip).join('') || '<span class="small">None passed the threshold.</span>'}</div>
      <h3>Countries</h3><div class="chips">${cs.filter(c => c.kind === 'place').map(chip).join('') || '<span class="small">None passed the threshold.</span>'}</div>
      ${cs.some(c => c.kind === 'method') ? `<h3>Methods</h3><div class="chips">${cs.filter(c => c.kind === 'method').map(chip).join('')}</div>` : ''}
      <h3>Closest papers</h3>${near.length ? `<p class="small">Computed from shared concepts, rare ones weighted more. Not citations.</p><ul class="plist">${near.map(x => paperRow(x.p, 'shares ' + x.shared.map(t => esc(C[t].label)).join(', '))).join('')}</ul>` : '<p class="small">No other paper shares enough of its concepts.</p>'}
      ${n.kw.length ? `<h3>Distinctive phrases in the full text</h3><p class="serif"><i>${n.kw.map(esc).join(' · ')}</i></p>` : ''}`;
    } else if (n.kind === 'group') {
      const ps = papersOf(n);
      h = `<button class="back" data-id="">Overview</button><p class="eyebrow">${n.key[0] === 'T' ? 'Research field · editorial grouping' : n.key[0] === 'K' ? 'Concepts used together · computed from shared papers' : n.key[0] === 'N' ? 'Policy debate' : n.key[0] === 'D' ? 'Computed from the series' : 'Places'}</p><h2>${esc(n.label)}</h2>${n.note ? `<p class="serif">${esc(n.note)}</p>` : ''}<p class="small">${n.core ? ps.length + ' documents are tagged with ' + n.core.map(c => esc(c.label.toLowerCase())).join(' or ') + '. The boxes show what else those documents use.' : ps.length + ' documents use at least ' + (n.min === 2 ? 'two' : 'one') + ' of its ' + n.concepts.length + ' concepts.' + (n.key[0] === 'N' ? ' The boxes count only those documents.' : '')}${n.key[0] === 'N' ? ' An editorial grouping, set in December 2026.' : ''}</p>${eraBar(ps)}<h3>Inside this box</h3><div class="chips">${n.concepts.slice().sort((a, b) => b.papers.length - a.papers.length).map(c => n.key[0] === 'N' ? `<button class="chip" data-id="${c.id}">${esc(c.label)} <i>${c.papers.filter(p => ps.includes(p)).length}</i></button>` : chip(c)).join('')}</div>${n.note ? `<h3>Documents</h3><ul class="plist">${ps.slice().sort((a, b) => (b.n || 0) - (a.n || 0)).map(p => paperRow(p)).join('')}</ul>` : ''}`;
    } else {
      const co = topicConcepts.filter(c => c !== n && c !== n.base).map(c => [c, cooc(n, c)]).filter(x => x[1] >= 2).sort((a, b) => b[1] / Math.sqrt(b[0].papers.length) - a[1] / Math.sqrt(a[0].papers.length)).slice(0, 8);
      h = `<button class="back" data-id="">Overview</button><p class="eyebrow">${n.kind === 'author' ? 'Cited author · counted from reference lists' : n.kind === 'slice' ? 'Concept in one series · ' + esc(THEMES[n.th].label) : n.kind === 'place' ? 'Place' : n.kind === 'method' ? 'Method' : 'Concept · ' + esc(THEMES[n.th].label)}${n.hot ? ' · <span class="hot">live debate</span>' : ''}</p><h2>${esc(n.label)}</h2>
      <p class="small">${n.kind === 'author' ? 'Cited in ' + n.papers.length + ' of ' + P.length + ' documents.' : n.kind === 'slice' ? n.papers.length + ' of the ' + P.filter(p => p.era === n.era).length + ' documents in this series. <button class="back" data-id="' + n.base.id + '">See it across all series</button>' : n.papers.length + ' of ' + P.length + ' documents.'}</p>${eraBar(n.papers)}${co.length ? `<h3>${n.kind === 'author' ? 'What the citing papers are about' : 'Travels with'}</h3><div class="chips">${co.map(x => chip(x[0])).join('')}</div>` : ''}
      ${(() => { const byN = (a, b) => (b.n || 0) - (a.n || 0), g = n.kind === 'concept' && state.view === 'blocks' && state.open && state.open[0] === 'N' && groupByKey[state.open]; if (g && g.concepts.includes(n)) { const set = new Set(papersOf(g)), inn = n.papers.filter(p => set.has(p)).sort(byN), out = n.papers.filter(p => !set.has(p)).sort(byN); if (out.length) return `<h3>In ${esc(g.label)}</h3><p class="small">${inn.length} of this concept's ${n.papers.length} documents belong to this theme.</p><ul class="plist">${inn.map(p => paperRow(p)).join('')}</ul><h3>Elsewhere</h3><p class="small">These use the concept but are not part of the theme.</p><ul class="plist">${out.map(p => paperRow(p)).join('')}</ul>`; } const d = n.papers.filter(p => p.n != null).sort((a, b) => a.n - b.n); if (d.length < 7) return `<h3>Documents</h3><ul class="plist">${n.papers.slice().sort((a, b) => (b.n || 0) - (a.n || 0)).map(p => paperRow(p)).join('')}</ul>`; const first = d.slice(0, 3), last = d.slice(-3).reverse(), rest = n.papers.filter(p => !first.includes(p) && !last.includes(p)).sort((a, b) => (b.n || 0) - (a.n || 0)); return `<h3>Latest</h3><ul class="plist">${last.map(p => paperRow(p)).join('')}</ul><h3>Foundations</h3><p class="small">The earliest papers in the series to use it.</p><ul class="plist">${first.map(p => paperRow(p)).join('')}</ul><h3>In between</h3><ul class="plist">${rest.map(p => paperRow(p)).join('')}</ul>`; })()}`;
    }
    el.innerHTML = h; el.scrollTop = 0; paintGlyphs(el);
  }
  function crumbs() {
    const g = state.open && groupByKey[state.open];
    $('crumbs').innerHTML = isLocal() ? '<button type="button" data-back="1">Back to the drawing</button>' : state.view !== 'blocks' ? '' : `<button type="button" data-up="1"${g ? '' : ' disabled'}>${state.mode === 'places' ? 'Countries' : state.mode === 'clusters' ? 'All sets' : state.mode === 'lenses' ? 'All policy debates' : 'All research fields'}</button>${g ? `<span>›</span><b>${esc(g.label)}</b>` : state.mode === 'places' ? '' : ''}`;
  }
  function select(n) {
    if (n && n.kind === 'group' && n.key !== 'PLACES') { state.open = n.key; state.hover = null; state.mode = n.key[0] === 'T' ? 'themes' : n.key[0] === 'K' ? 'clusters' : 'lenses'; syncMode(); }
    if (n && n.kind === 'paper' && state.sel && state.sel.kind !== 'paper') state.prev = state.sel; if (!n || n.kind !== 'paper') state.prev = null;
    if (n && n.kind === 'concept' && state.view === 'blocks') { const cur = state.open && groupByKey[state.open]; if (state.mode === 'places' || !cur || !cur.concepts.includes(n)) { if (state.mode !== 'clusters' || n.cluster == null) { state.mode = 'themes'; state.open = 'T_' + n.th; } else state.open = 'K_' + n.cluster; syncMode(); } }
    if (n && n.kind === 'place' && state.view === 'blocks') { state.mode = 'places'; state.open = null; syncMode(); }
    if (state.playing) play(false); if (n && state.t < 104) { state.t = 104; $('time').value = 104; timeLabel(); }
    state.sel = n || null; state.hover = null; renderPanel(); crumbs(); chrome(); hintFor(null); setHash(); draw();
  }
  clusters.forEach((g, i) => g.forEach(c => { c.cluster = i; }));
  $('panel').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) select(nodeById[b.dataset.id] || null); });
  $('crumbs').addEventListener('click', e => { if (e.target.closest('[data-back]')) { select(state.prev || null); return; } if (e.target.closest('[data-up]')) { if (state.mode === 'places') state.mode = 'themes'; state.open = null; state.sel = null; syncMode(); renderPanel(); crumbs(); draw(); } });

  /* ---------- controls ---------- */
  const MODE_NOTE = { lenses: 'Six current policy debates. A paper can belong to several of them.', themes: 'Seven fields of research. Each concept belongs to exactly one.', clusters: 'Concepts that tend to appear in the same papers. These sets are computed, not chosen by anyone.', places: 'The countries a paper discusses at length.' };
  function syncMode() { document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === state.mode)); const mn = $('modenote'); if (mn) { let tx = MODE_NOTE[state.mode] || ''; if (state.mode === 'lenses') { const u = new Set(GROUPS.lenses.flatMap(g => papersOf(g))); tx = 'Six debates in today\'s policy discussion, covering ' + u.size + ' of the ' + P.filter(eraOn).length + ' documents. A paper can belong to several of them; the others are under Research fields.'; } mn.textContent = tx; mn.hidden = state.view !== 'blocks' || isLocal(); } }
  const hid = n => 'n-' + n.id.replace(/_/g, '-');
  const fromHash = () => { const h = location.hash.slice(1); if (h.slice(0, 2) !== 'n-') return null; return Object.values(nodeById).find(n => hid(n) === h) || null; };
  function setHash() { try { history.replaceState(null, '', '#' + (state.sel ? hid(state.sel) : state.view)); } catch (e) { } }
  function chrome() { const loc = isLocal(); $('zoom').hidden = loc || state.view === 'blocks'; $('pp-wrap').hidden = loc || state.view === 'blocks'; $('modes').hidden = state.view !== 'blocks'; if ($('modenote')) $('modenote').hidden = state.view !== 'blocks' || loc; $('scrub').hidden = loc; $('figno').textContent = loc ? 'Fig. 3' : state.view === 'blocks' ? 'Fig. 1' : 'Fig. 2'; }
  const HINTS = { blocks: 'Each box is a group of concepts. Its height counts the documents that use it, and its bands show which series they come from, oldest lowest. Select a box to open it. Hover to see which other boxes share its papers.', network: 'Squares are papers, circles are concepts, sized by how many papers use them. Drag to pan. Scroll, pinch or double-click to zoom. Press play to watch it build, paper by paper.', local: 'One paper and everything one step away: the concepts and places it uses on either side, the papers most like it below. Select any of them to move there.' };
  function hintFor(n) {
    let t = narrow() && (isLocal() || state.view === 'blocks') ? 'Each bar is a group of concepts. Its length counts the documents that use it, and its shades show which series they come from. Tap a bar to open it.' : HINTS[isLocal() ? 'local' : state.view];
    if (n && n.kind === 'paper') t = n.series + '. ' + n.title + '.';
    else if (n && n.kind === 'group') t = n.label + '. ' + (n.note || n.concepts.length + ' concepts used by ' + papersOf(n).length + ' documents.');
    else if (n) { const c = eraCounts(n.papers), co = topicConcepts.filter(x => x !== n).map(x => [x, cooc(n, x)]).filter(x => x[1] >= 2).sort((a, b) => b[1] / Math.sqrt(b[0].papers.length) - a[1] / Math.sqrt(a[0].papers.length)).slice(0, 2).map(x => x[0].label); t = n.label + '. ' + n.papers.length + ' documents: ' + c.S + ' Lall Programme, ' + c.T + ' TMCD, ' + c.I + ' TIDE.' + (co.length ? ' Most often with ' + co.join(' and ') + '.' : ''); }
    $('hint').textContent = t;
  }
  function setView(v) {
    state.view = v; document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v));
    if (isLocal()) { state.sel = null; renderPanel(); } else if (!state.sel) renderPanel();
    chrome(); hintFor(null); cv.style.cursor = v === 'blocks' ? 'default' : 'grab'; setHash(); crumbs(); fit(); hintFor(null);
  }
  document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  syncMode();
  document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { state.mode = b.dataset.mode; state.open = null; state.sel = null; syncMode(); renderPanel(); crumbs(); draw(); }));
  $('f-pp').addEventListener('change', e => { state.pp = e.target.checked; draw(); });
  document.querySelectorAll('[data-era]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.era; state.eras[k] = !state.eras[k]; b.setAttribute('aria-pressed', state.eras[k]); rebuildSim(); heat = 1; syncMode(); draw(); }));
  $('q').addEventListener('input', e => { state.q = e.target.value; if (!state.sel) renderPanel(); draw(); });
  window.addEventListener('resize', fit); window.addEventListener('hashchange', () => { const n = fromHash(); if (n) { if (n !== state.sel) select(n); } else setView(location.hash === '#blocks' ? 'blocks' : 'network'); });
  const toFigure = () => (narrow() && state.sel ? $('panel') : $('figure')).scrollIntoView({ block: 'start', behavior: REDUCED ? 'auto' : 'smooth' });
  $('mlist').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) { const n = nodeById[b.dataset.id]; select(n); if (n.kind !== 'group') toFigure(); } });
  const latest = P.filter(p => p.era === 'I').sort((x, y) => y.n - x.n).slice(0, 6);
  $('latest').innerHTML = latest.map(p => `<li><button type="button" class="card" data-id="${p.id}"><canvas class="glyph" data-glyph="${p.id}" aria-hidden="true"></canvas><span class="eyebrow">${esc(p.series)} · ${esc(ERAS[p.era].label)}</span><strong>${esc(p.title)}</strong><em>${p.tags.map(t => C[t]).filter(c => c.kind === 'concept').slice(0, 3).map(c => esc(c.label)).join(' · ')}</em></button></li>`).join('');
  paintGlyphs($('latest'));
  $('latest').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) { select(nodeById[b.dataset.id]); toFigure(); } });
  $('lucky').addEventListener('click', () => { select(P[Math.floor(Math.random() * P.length)]); toFigure(); });
  $('time').addEventListener('input', e => { if (state.playing) play(false); if (state.open || state.sel) { state.sel = null; renderPanel(); } setTime(+e.target.value); });
  $('play').addEventListener('click', () => { if (state.sel) select(null); play(!state.playing); });
  /* ---------- lineage and grid sections ---------- */
  const AUTH = [
    ['Sanjaya Lall', '1,2,3,4,5,9,10,11,16,17,18,22,23,24,25,27,28,29,32,33,34,35,36,37,47,48,52,54,62,64,67,69,70,71,72,74,76,98,X39,X96,103'], ['Richard Nelson', '2,3,5,9,15,17,19,20,21,22,24,25,29,33,35,37,44,45,47,48,52,54,60,61,62,64,65,66,67,74,88,98,99'], ['Cohen & Levinthal', 'TH,5,15,16,19,21,22,29,31,36,37,45,47,48,52,54,58,62,67,68,70,71,72,75,X39,103'], ['Xiaolan Fu', 'BP,TH,23,27,30,35,41,47,65,67,68,74,79,80,84,89,91,93,94,95,96,97,98,99,X96'], ['Keith Pavitt', '5,7,9,17,20,22,24,25,27,28,29,36,37,47,48,52,61,62,72,98'], ['Elhanan Helpman', '3,7,8,15,16,28,31,33,35,38,47,53,54,62,67,68,70,72,78,80'], ['Dani Rodrik', '2,5,9,22,29,32,33,36,48,64,68,78,80,93,96,97,99,X96,102'], ['Beata Javorcik', '13,15,16,22,31,33,35,38,53,62,67,68,69,74,76,79,80,97,103'], ['Linsu Kim', '1,9,19,20,22,24,26,28,29,35,36,37,48,52,54,58,74,98,X96'], ['Christopher Freeman', '1,9,17,20,22,24,25,29,33,37,45,47,48,54,61,65,66,71,93'], ['Luc Soete', '1,20,22,24,27,29,33,37,41,45,47,48,62,65,66,67,68,X96,103'], ['Martin Bell', '5,9,20,22,26,27,28,29,36,37,47,48,52,62,65,66,72,98'], ['David Mowery', '7,17,19,25,28,29,37,44,45,48,52,54,58,61,62,64,67,71'], ['John Dunning', '4,21,24,27,34,35,36,38,39,42,44,49,50,69,74,76,103'], ['Ann Harrison', '13,15,16,22,28,30,31,35,38,57,68,70,74,76,96,103'], ['Michael Porter', '3,5,7,8,20,24,28,30,37,45,52,58,61,67,81,X96'], ['Giovanni Dosi', '1,2,9,17,20,22,24,29,33,37,48,52,61,62,65,66'], ['David Audretsch', '3,7,15,19,21,24,28,38,52,56,57,58,64,67,74'], ['Alice Amsden', '9,24,27,29,48,65,70,93,96,98,99,X96,103'], ['Ha-Joon Chang', 'H2,2,23,80,92,93,96,98,99,X96,102,103'], ['Mariana Mazzucato', '79,91,93,94,96,98,102'], ['Roberta Rabellotti', '74,80,93,94,96,103'], ['Antonio Andreoni', '80,93,96,98,102'], ['Rasmus Lema', '93,94,96,103'], ['Amir Lebdioui', '91,94,99,102']
  ].map(([label, ids], i) => { const a = { id: 'A_' + i, kind: 'author', label, papers: ids.split(',').map(x => P.find(p => p.id === (/^\d/.test(x) ? 'W' + x : x))).filter(Boolean) }; nodeById[a.id] = a; return a; });
  (function () {
    AUTH.forEach(a => { a.tide = a.papers.filter(p => p.era === 'I').length; const n = a.papers.length;
      a.cs = topicConcepts.map(c => { const k = c.papers.filter(p => a.papers.includes(p)).length; return { c, k, lift: (k / n) / (c.papers.length / P.length) }; }).filter(x => x.k >= Math.max(2, Math.ceil(n * .2)) && x.lift >= 1.4).sort((x, y) => y.lift * Math.sqrt(y.k) - x.lift * Math.sqrt(x.k)).slice(0, 2); });
    const cs = [...new Set(AUTH.flatMap(a => a.cs.map(x => x.c)))].sort((x, y) => themeKeys.indexOf(x.th) - themeKeys.indexOf(y.th) || y.papers.length - x.papers.length);
    const LW = 1240, LH = Math.max(AUTH.length * 40, cs.length * 34) + 60, ya = i => 52 + i * (LH - 76) / (AUTH.length - 1), yc = i => 52 + i * (LH - 76) / (cs.length - 1); let o = '';
    AUTH.forEach((a, i) => { a.cs.forEach(x => { const y2 = yc(cs.indexOf(x.c)); o += `<path class="lk" data-a="${a.id}" data-c="${x.c.id}" d="M446 ${ya(i)}C598 ${ya(i)} 590 ${y2} 750 ${y2}" fill="none" stroke="#002147" stroke-width="${(.6 + x.k * .22).toFixed(1)}" opacity=".45"/>`; });
      const BS = Math.min(5.6, 188 / Math.max(...AUTH.map(x => x.papers.length))), bw = a.papers.length * BS, tw = a.tide * BS, y = ya(i);
      o += `<g class="clk" data-id="${a.id}" tabindex="0" role="button"><rect x="20" y="${y - 16}" width="${200 + bw}" height="32" fill="transparent"/><text x="196" y="${y + 5}" text-anchor="end" style="font-size:16px">${esc(a.label)}</text><rect x="208" y="${y - 9}" width="${bw}" height="18" fill="#B3C0CF" stroke="#002147" stroke-width=".8"/><rect x="${208 + bw - tw}" y="${y - 9}" width="${tw}" height="18" fill="#002147"/></g><text x="${214 + bw}" y="${y + 5}" class="s">${a.papers.length}</text>`; });
    cs.forEach((c, i) => { const y = yc(i); o += `<g class="clk" data-id="${c.id}" tabindex="0" role="button"><rect x="750" y="${y - 13}" width="284" height="26" fill="#fff" stroke="#002147"/><text x="760" y="${y + 5}" class="i" style="font-size:15px">${esc(c.label)}</text></g><text x="1046" y="${y + 5}" class="s">${esc(THEMES[c.th].label)}</text>`; });
    if (window.innerWidth < 700) $('lineage').innerHTML = '<ul class="alist">' + AUTH.map(a => `<li><button type="button" class="clk" data-id="${a.id}"><b>${esc(a.label)}</b><span>${a.papers.length} papers${a.tide ? ', ' + a.tide + ' since WP 90' : ''}</span><div class="mbar" style="width:${(a.papers.length / Math.max(...AUTH.map(x => x.papers.length)) * 100).toFixed(0)}%"><i style="width:${((a.papers.length - a.tide) / a.papers.length * 100).toFixed(0)}%;background:#B3C0CF"></i><i style="width:${(a.tide / a.papers.length * 100).toFixed(0)}%;background:#002147"></i></div><em>${a.cs.map(x => esc(x.c.label)).join(' · ')}</em></button></li>`).join('') + '</ul>';
    else $('lineage').innerHTML = `<svg viewBox="0 0 ${LW} ${LH}" role="img" aria-label="Most cited authors and the concepts of the papers that cite them"><text x="208" y="20" class="s i">Papers in the series that cite the author (navy: WP 90 onward)</text><text x="750" y="20" class="s i">Concepts those papers use far more than the series average</text>${o}</svg>`;
    const tot = { S: 0, T: 0, I: 0 }; P.forEach(p => { if (tot[p.era] != null) tot[p.era]++; });
    $('grid').innerHTML = themeKeys.map(k => `<div class="blk"><h3>${esc(THEMES[k].label)}</h3><div class="hd"><span></span><b>Lall Programme</b><b>TMCD</b><b>TIDE</b></div>${topicConcepts.filter(c => c.th === k).sort((a, b) => b.papers.length - a.papers.length).map(c => `<div class="rw"><button type="button" class="nm" data-id="${c.id}">${esc(c.label)}</button>${['S', 'T', 'I'].map(e => { const ps = c.papers.filter(p => p.era === e), n = ps.length, sh = n / tot[e], al = Math.min(1, sh / .3), st = `background:rgba(0,33,71,${al.toFixed(2)});color:${al > .5 ? '#fff' : '#002147'}`; if (!n) return '<i class="cl"></i>'; const z = { id: 'Z_' + c.id + '_' + e, kind: 'slice', th: c.th, base: c, era: e, label: c.label + ', ' + ERAS[e].label, papers: ps }; nodeById[z.id] = z; return `<button type="button" class="cl" data-id="${z.id}" style="${st}" aria-label="${esc(c.label)}: ${n} ${n === 1 ? 'paper' : 'papers'} in the ${esc(ERAS[e].label)}">${Math.round(sh * 100)}</button>`; }).join('')}</div>`).join('')}</div>`).join('');
    const go = e => { const b = e.target.closest('[data-id]'); if (b && nodeById[b.dataset.id]) { if (state.view !== 'blocks') setView('blocks'); select(nodeById[b.dataset.id]); toFigure(); } };
    // hovering or focusing a name or a concept box turns its connections black and fades the rest
    // the link under the pointer is the nearest one within 9px, so crossing lines do not steal the hover
    let linkPts = null; const nearLink = e => { const svg = $('lineage').querySelector('svg'); if (!svg || e.clientX == null) return null;
      if (!linkPts) linkPts = [...svg.querySelectorAll('path.lk')].map(pt => { const L = pt.getTotalLength(), a = []; for (let s = 0; s <= L; s += 5) { const q = pt.getPointAtLength(s); a.push(q.x, q.y); } return { pt, a }; });
      const m = svg.getScreenCTM(); if (!m) return null; const x = (e.clientX - m.e) / m.a, y = (e.clientY - m.f) / m.d; if (x < 440 || x > 756) return null;
      let best = null, bd = 81; linkPts.forEach(o => { for (let k = 0; k < o.a.length; k += 2) { const dx = o.a[k] - x, dy = o.a[k + 1] - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = o.pt; } } }); return best; };
    const lin = $('lineage'), hl = e => { const g = e.target.closest('g.clk'), ln = g ? null : nearLink(e), svg = lin.querySelector('svg'); if (!svg) return; svg.querySelectorAll('.on').forEach(x => x.classList.remove('on')); if ((!g && !ln) || e.type === 'mouseleave' || e.type === 'focusout') { svg.classList.remove('hl'); return; }
      if (ln) { svg.querySelectorAll('path.lk').forEach(pt => { if (pt.dataset.a === ln.dataset.a && pt.dataset.c === ln.dataset.c) pt.classList.add('on'); }); svg.querySelectorAll('g.clk').forEach(x => { if (x.dataset.id === ln.dataset.a || x.dataset.id === ln.dataset.c) x.classList.add('on'); }); svg.classList.add('hl'); return; }
      const id = g.dataset.id, isA = id.startsWith('A_'), ends = new Set([id]); svg.querySelectorAll('path.lk').forEach(pt => { if ((isA ? pt.dataset.a : pt.dataset.c) === id) { pt.classList.add('on'); ends.add(isA ? pt.dataset.c : pt.dataset.a); pt.parentNode.insertBefore(pt, svg.querySelector('g.clk')); } });
      svg.querySelectorAll('g.clk').forEach(x => { if (ends.has(x.dataset.id)) x.classList.add('on'); }); svg.classList.add('hl'); };
    lin.addEventListener('mouseover', hl); lin.addEventListener('mousemove', e => { if (!e.target.closest('g.clk')) hl(e); }); lin.addEventListener('mouseleave', hl); lin.addEventListener('focusin', hl); lin.addEventListener('focusout', hl);
    $('lineage').addEventListener('click', go); $('grid').addEventListener('click', go); $('lineage').addEventListener('keydown', e => { if (e.key === 'Enter') go(e); });
  })();
  const n0 = fromHash(); renderPanel(); setView(state.view); timeLabel(); if (n0) select(n0); loop();
  if (!n0 && !REDUCED && state.view === 'blocks' && 'IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); setTimeout(() => { if (!state.sel && !state.open && state.t >= 104) play(true); }, 500); } }, { threshold: .5 }); io.observe(stage); }
  window.addEventListener('resize', () => { paintGlyphs(document); setTimeout(() => hintFor(state.hover || null), 60); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
})();
