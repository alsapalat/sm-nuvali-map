// Routing engine: builds one walkable graph across all floors and turns a path into wayfinding steps.
(function (root) {
  const WALK = 1.2;           // metres per second
  const ESC_S = 30, LIFT_S = 50, LIFT_PER_FLOOR = 8;

  function build(D) {
    const M = D.scale_m_per_px;
    const order = D.floors.map(f => f.id);
    const N = new Map();                       // id -> {id,f,x,y,kind,ref}
    const adj = new Map();                     // id -> [{to,w,esc,lift}]
    const add = (id, f, x, y, kind, ref) => { if (!N.has(id)) { N.set(id, { id, f, x, y, kind, ref }); adj.set(id, []); } return id; };
    const link = (a, b, w, extra) => { adj.get(a).push(Object.assign({ to: b, w }, extra)); adj.get(b).push(Object.assign({ to: a, w }, extra)); };
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const walk = (a, b) => dist(N.get(a), N.get(b)) * M / WALK;

    // things to attach to corridors
    const att = [];
    D.stores.forEach(s => att.push({ id: 'S:' + s.id, f: s.floor, x: s.x, y: s.y, kind: 'store', ref: s }));
    D.connectors.forEach(c => c.stops.forEach(([f, x, y]) => att.push({ id: 'C:' + c.id + ':' + f, f, x, y, kind: 'conn', ref: c })));

    for (const f of order) {
      const nodes = D.nodes[f], edges = D.edges[f];
      for (const k in nodes) add(f + ':' + k, f, nodes[k][0], nodes[k][1], 'corr');
      const splits = edges.map(() => []);
      att.filter(a => a.f === f).forEach(a => {
        let best = null;
        edges.forEach(([p, q], i) => {
          const [ax, ay] = nodes[p], [bx, by] = nodes[q];
          const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
          const t = Math.max(0, Math.min(1, ((a.x - ax) * dx + (a.y - ay) * dy) / L));
          const px = ax + t * dx, py = ay + t * dy, d = Math.hypot(px - a.x, py - a.y);
          if (!best || d < best.d) best = { i, t, px, py, d };
        });
        add(a.id, f, a.x, a.y, a.kind, a.ref);
        const door = add('D:' + a.id, f, best.px, best.py, 'door', a.ref);
        N.get(a.id).door = door;
        splits[best.i].push({ t: best.t, id: door });
      });
      edges.forEach(([p, q], i) => {
        const chain = [f + ':' + p, ...splits[i].sort((u, v) => u.t - v.t).map(s => s.id), f + ':' + q];
        for (let j = 1; j < chain.length; j++) link(chain[j - 1], chain[j], walk(chain[j - 1], chain[j]));
      });
      att.filter(a => a.f === f).forEach(a => link(a.id, N.get(a.id).door, walk(a.id, N.get(a.id).door)));
    }
    // vertical links
    D.connectors.forEach(c => {
      const ids = c.stops.map(([f]) => 'C:' + c.id + ':' + f);
      if (c.type === 'escalator') {
        for (let j = 1; j < ids.length; j++) link(ids[j - 1], ids[j], ESC_S, { esc: true, conn: c });
      } else {
        for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) {
          const df = Math.abs(order.indexOf(c.stops[a][0]) - order.indexOf(c.stops[b][0]));
          link(ids[a], ids[b], LIFT_S + LIFT_PER_FLOOR * df, { lift: true, conn: c });
        }
      }
    });
    return { D, N, adj, order, M };
  }

  function route(G, fromStore, toStore, opts) {
    opts = opts || {};
    const avoid = opts.any ? null : (opts.stepFree || opts.prefer === 'elevator') ? 'esc' : 'lift';
    const src = 'S:' + fromStore.id, dst = 'S:' + toStore.id;
    const dist = new Map([[src, 0]]), prev = new Map(), done = new Set();
    const open = [src];
    while (open.length) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (dist.get(open[i]) < dist.get(open[bi])) bi = i;
      const u = open.splice(bi, 1)[0];
      if (done.has(u)) continue; done.add(u);
      if (u === dst) break;
      for (const e of G.adj.get(u)) {
        // prefer 'escalator' (default): skip lifts; prefer 'elevator' (or legacy stepFree): skip escalators
        if (avoid === 'esc' && e.esc) continue;
        if (avoid === 'lift' && e.lift) continue;
        // a store node is only a start or end, never a shortcut
        if (G.N.get(e.to).kind === 'store' && e.to !== dst) continue;
        const nd = dist.get(u) + e.w;
        if (nd < (dist.has(e.to) ? dist.get(e.to) : Infinity)) { dist.set(e.to, nd); prev.set(e.to, { u, e }); open.push(e.to); }
      }
    }
    if (!dist.has(dst)) {
      // the preferred connector can't make the trip on its own: fall back to whatever works
      if (avoid) { const r = route(G, fromStore, toStore, { any: true }); if (r) { r.preferFailed = true; r.stepFreeFailed = avoid === 'esc'; } return r; }
      return null;
    }
    const path = [], via = [];
    for (let v = dst; v; v = prev.get(v) && prev.get(v).u) { path.unshift(v); via.unshift(prev.get(v) ? prev.get(v).e : null); }
    return describe(G, path, via, fromStore, toStore, dist.get(dst));
  }

  const ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  function turn(d1, d2) { let a = d2 - d1; while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; } // + = right (y down)
  function turnWord(a) {
    const g = Math.abs(a) * 180 / Math.PI;
    if (g < 28) return null;
    const side = a > 0 ? 'right' : 'left';
    if (g < 60) return 'bear ' + side;
    if (g > 150) return 'turn around';
    return 'turn ' + side;
  }

  function describe(G, path, via, from, to, secs) {
    const N = G.N, M = G.M;
    const fl = id => G.D.floors.find(f => f.id === id);
    // split into legs per floor
    const legs = []; let cur = null;
    path.forEach((id, i) => {
      const n = N.get(id);
      if (!cur || cur.f !== n.f) { cur = { f: n.f, pts: [], ids: [], enter: via[i] }; legs.push(cur); }
      cur.pts.push({ x: n.x, y: n.y }); cur.ids.push(id);
    });
    const storesOn = f => G.D.stores.filter(s => s.floor === f && !s.soon && s.id !== from.id && s.id !== to.id);
    const landmark = (f, p, maxd) => {
      let best = null; for (const s of storesOn(f)) { const d = Math.hypot(s.x - p.x, s.y - p.y); if (d < (maxd || 140) && (!best || d < best.d)) best = { s, d }; }
      return best && best.s.name;
    };
    const metres = px => Math.max(5, Math.round(px * M / 5) * 5);
    const steps = []; let totalPx = 0;

    legs.forEach((leg, li) => {
      // simplify: drop near-collinear points and tiny hops
      // walk from door to door: drop the stub into the shop / lift / escalator at each end
      let raw = leg.pts.slice();
      const kindAt = i => N.get(leg.ids[i]).kind;
      if (raw.length > 2 && kindAt(0) !== 'corr' && kindAt(0) !== 'door') raw.shift();
      if (raw.length > 2 && kindAt(leg.ids.length - 1) !== 'corr' && kindAt(leg.ids.length - 1) !== 'door') raw.pop();
      const s = [raw[0]];
      for (let i = 1; i < raw.length - 1; i++) {
        const a = s[s.length - 1], b = raw[i], c = raw[i + 1];
        if (Math.hypot(b.x - a.x, b.y - a.y) < 10) continue;
        if (Math.abs(turn(ang(a, b), ang(b, c))) * 180 / Math.PI < 28) continue;
        s.push(b);
      }
      s.push(raw[raw.length - 1]);
      for (let i = 1; i < leg.pts.length; i++) totalPx += Math.hypot(leg.pts[i].x - leg.pts[i - 1].x, leg.pts[i].y - leg.pts[i - 1].y);
      const floor = fl(leg.f);
      const last = li === legs.length - 1;

      // opening instruction for this leg
      if (li === 0) {
        const pin = N.get(path[0]), door = N.get(N.get(path[0]).door);
        let txt = 'Start in front of ' + from.name;
        if (s.length > 1) {
          const out = ang(pin, door), first = ang(s[0], s[1]);
          const w = turnWord(turn(out, first));
          txt += w ? ', with the shop behind you, ' + w.replace('bear', 'go slightly') : ', with the shop behind you, walk straight ahead';
        }
        steps.push({ f: leg.f, x: pin.x, y: pin.y, kind: 'start', text: txt, sub: floor.name });
      } else {
        const c = leg.enter.conn;
        const lm = s.length > 1 && landmark(leg.f, s[1], 260);
        steps.push({ f: leg.f, x: s[0].x, y: s[0].y, kind: 'arrive-floor', text: 'Step off at ' + floor.name + (lm ? ' and head toward ' + lm : ''), sub: c.name });
      }
      // walking turns
      let run = 0;
      for (let i = 1; i < s.length; i++) {
        run += Math.hypot(s[i].x - s[i - 1].x, s[i].y - s[i - 1].y);
        if (i < s.length - 1) {
          const w = turnWord(turn(ang(s[i - 1], s[i]), ang(s[i], s[i + 1])));
          if (!w) continue;
          const lm = landmark(leg.f, s[i]) || landmark(leg.f, s[i], 240);
          steps.push({ f: leg.f, x: s[i].x, y: s[i].y, kind: w.includes('left') ? 'left' : w.includes('right') ? 'right' : 'straight',
            text: cap(w) + (lm ? ' at ' + lm : ''), sub: 'after ' + metres(run) + ' m' });
          run = 0;
        }
      }
      const end = s[s.length - 1];
      if (!last) {
        const nxt = legs[li + 1], c = nxt.enter.conn, up = G.order.indexOf(nxt.f) > G.order.indexOf(leg.f);
        steps.push({ f: leg.f, x: end.x, y: end.y, kind: c.type, to: nxt.f, up,
          text: 'Take the ' + c.name.replace(/ (Escalator|Elevator)$/, '') + ' ' + (c.type === 'elevator' ? 'elevator' : 'escalator') + ' ' + (up ? 'up' : 'down') + ' to ' + fl(nxt.f).name,
          sub: (run > 8 ? 'in ' + metres(run) + ' m' : 'right here') });
      } else {
        const door = N.get(N.get(path[path.length - 1]).door), pin = N.get(path[path.length - 1]);
        // which side: direction of travel just before the door vs. store pin
        const prevPt = s.length > 1 ? s[s.length - 2] : N.get(path[0]);
        const d1 = ang(prevPt, door), d2 = ang(door, pin);
        const t = turn(d1, d2), side = Math.abs(t) < 0.35 ? 'straight ahead' : (t > 0 ? 'on your right' : 'on your left');
        steps.push({ f: leg.f, x: pin.x, y: pin.y, kind: 'end', text: to.name + ' is ' + side, sub: run > 8 ? 'in ' + metres(run) + ' m' : 'you are there' });
      }
    });
    return { legs, steps, metres: Math.round(totalPx * M), minutes: Math.max(1, Math.round(secs / 60)), floors: [...new Set(legs.map(l => l.f))] };
  }
  const cap = s => s[0].toUpperCase() + s.slice(1);

  // search: name prefix > word prefix > substring > category > loose letters
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, '');
  function search(D, q, catNames) {
    q = norm(q).trim(); if (!q) return [];
    const out = [];
    for (const s of D.stores) {
      const n = norm(s.name), c = norm(((catNames && catNames[s.cat]) || s.cat) + (s.soon ? ' coming soon new opening' : ''));
      let sc = 0;
      if (n.startsWith(q)) sc = 100; else if (n.split(' ').some(w => w.startsWith(q))) sc = 80;
      else if (n.replace(/ /g, '').includes(q.replace(/ /g, ''))) sc = 60; else if (c.startsWith(q) || c.split(' ').some(w => w.startsWith(q)) || c.includes(' ' + q)) sc = 40;
      else { let i = 0; for (const ch of n) if (ch === q[i]) i++; if (i === q.length && q.length > 2) sc = 20; }
      if (sc) out.push({ s, sc: sc - n.length / 100 });
    }
    return out.sort((a, b) => b.sc - a.sc).map(o => o.s);
  }

  const api = { build, route, search, norm };
  if (typeof module !== 'undefined') module.exports = api; else root.Nav = api;
})(this);
