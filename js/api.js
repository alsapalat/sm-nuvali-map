// Data layer: fetches the JSON "API" in data/ and loads it into MallStore.
// Point BASE at a real endpoint later; the shapes stay the same.
(function (root) {
  const BASE = 'data/';
  const get = name => fetch(BASE + name + '.json', {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error(name + ': HTTP ' + r.status); return r.json(); });
  async function loadMall() {
    MallStore.set({status: 'loading'});
    try {
      const [mall, floors, stores, soon, graph, logos] = await Promise.all(['mall', 'floors', 'stores', 'coming-soon', 'graph', 'logos'].map(get));
      // vector map extras (optional): store shapes and drawn lifts / escalators / stairs
      const [units, features] = await Promise.all(['units', 'features'].map(n => get(n).catch(() => ({}))));
      // a logos.json entry is a path, or {src, source} where source "assumed" marks a guessed or generated logo
      const all = stores.concat(soon).map(s => { const l = logos[s.id]; if (!l) return s; return typeof l === 'string' ? {...s, logo: l} : {...s, logo: l.src, logoAssumed: l.source === 'assumed'}; });
      MallStore.set({status: 'ready', mall, floors, stores: all, graph, logos, units, features});
    } catch (e) { MallStore.set({status: 'error', error: e.message}); throw e; }
  }
  const loadReviews = () => get('reviews').then(reviews => { MallStore.set({reviews}); return reviews; });
  // shape the routing engine (js/nav.js) expects
  const routingData = s => ({scale_m_per_px: s.mall.scale_m_per_px, floors: s.floors, stores: s.stores, ...s.graph, units: s.units || {}, features: s.features || {}});
  root.MallAPI = {loadMall, loadReviews, routingData};
})(window);
