// Minimal state store (Zustand/Redux-style): one immutable state object, set() merges, subscribers are notified.
(function (root) {
  function createStore(initial) {
    let state = initial; const subs = new Set();
    return {
      get: () => state,
      set(patch) { const next = typeof patch === 'function' ? patch(state) : patch; state = Object.freeze({...state, ...next}); subs.forEach(f => f(state)); },
      subscribe(f) { subs.add(f); return () => subs.delete(f); },
      // call f(value) whenever selector(state) changes
      select(selector, f) { let prev = selector(state); return this.subscribe(s => { const v = selector(s); if (v !== prev) { prev = v; f(v); } }); }
    };
  }
  root.MallStore = createStore({status: 'idle', error: null, mall: null, floors: [], stores: [], graph: null, logos: {}, reviews: null});
})(window);
