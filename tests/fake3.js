(function () {
  const init = window.__FAKE;
  const calls = []; window.__calls = calls;
  const db = JSON.parse(JSON.stringify(init.tables)); window.__db = db;
  const me = init.user;
  let nid = 1000; const uid = () => "id" + (nid++);
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const friendOf = (id) => db.friendships.some((f) => (f.user_id === me.id && f.friend_id === id) || (f.friend_id === me.id && f.user_id === id));

  function builder(table) {
    const q = { f: [], op: "select", payload: null, single: null, order: null, limit: null, head: false };
    const run = () => new Promise((resolve) => setTimeout(() => {
      const rows = db[table] || (db[table] = []);
      const hit = rows.filter((r) => q.f.every((fn) => fn(r)));
      calls.push({ type: "db", table, op: q.op, payload: q.payload });
      const out = (d, count) => {
        let data = clone(d);
        if (q.single === "one") return data.length === 1 ? { data: data[0], error: null } : { data: null, error: { message: "Row not found" } };
        if (q.single === "maybe") return { data: data[0] || null, error: null };
        return { data: q.head ? null : data, error: null, count };
      };
      if (q.op === "select") {
        let d = hit.slice();
        if (q.order) d.sort((a, b) => (a[q.order[0]] > b[q.order[0]] ? 1 : -1) * (q.order[1] ? 1 : -1));
        if (q.limit) d = d.slice(0, q.limit);
        return resolve(out(d, hit.length));
      }
      if (q.op === "insert") {
        const row = Object.assign({ id: uid(), created_at: new Date().toISOString() }, q.payload);
        if (table === "stories") row.expires_at = new Date(Date.now() + 86400000).toISOString(); // the real DB trigger does this
        if (table === "likes" && rows.some((r) => r.video_id === row.video_id && r.user_id === row.user_id)) return resolve({ data: null, error: { code: "23505", message: "duplicate" } });
        rows.push(row); return resolve(out([row]));
      }
      if (q.op === "update") { hit.forEach((r) => Object.assign(r, q.payload)); return resolve(out(hit)); }
      if (q.op === "delete") { db[table] = rows.filter((r) => !hit.includes(r)); return resolve(out(hit)); }
    }, 3));
    const b = {
      select(c, o) { if (o && o.head) q.head = true; return b; },
      insert(p) { q.op = "insert"; q.payload = p; return b; },
      update(p) { q.op = "update"; q.payload = p; return b; },
      delete() { q.op = "delete"; return b; },
      eq(c, v) { q.f.push((r) => r[c] === v); return b; },
      in(c, vs) { q.f.push((r) => vs.includes(r[c])); return b; },
      is(c, v) { q.f.push((r) => (r[c] === undefined || r[c] === null) === (v === null)); return b; },
      gt(c, v) { q.f.push((r) => r[c] > v); return b; },
      or(s) { const parts = s.split(",").map((p) => p.split(".")); q.f.push((r) => parts.some((p) => String(r[p[0]]) === p[2])); return b; },
      order(c, o) { q.order = [c, !(o && o.ascending === false)]; return b; },
      limit(n) { q.limit = n; return b; },
      single() { q.single = "one"; return b; },
      maybeSingle() { q.single = "maybe"; return b; },
      then(res, rej) { return run().then(res, rej); }
    };
    return b;
  }

  let session = { user: me };
  const client = {
    auth: {
      getSession: async () => ({ data: { session }, error: null }),
      getUser: async () => ({ data: { user: session && session.user }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: {} } }),
      signOut: async () => { session = null; calls.push({ type: "signOut" }); return { error: null }; }
    },
    rpc: async (name, args) => {
      calls.push({ type: "rpc", name, args });
      if (name === "get_cards") return { data: db.profiles.filter((p) => args.ids.includes(p.user_id)).map((p) => {
        const ok = p.user_id === me.id || friendOf(p.user_id);
        return { user_id: p.user_id, username: p.username, display_name: ok ? p.display_name : null, avatar_path: ok ? p.avatar_path : null };
      }), error: null };
      if (name === "search_users") return { data: db.profiles.filter((p) => p.user_id !== me.id && p.username.includes(args.q)).map((p) => ({ user_id: p.user_id, username: p.username, relation: friendOf(p.user_id) ? "friends" : "none", request_id: null })), error: null };
      if (name === "send_friend_request") { db.friend_requests.push({ id: uid(), sender_id: me.id, receiver_id: args.target, status: "pending" }); return { data: "x", error: null }; }
      if (name === "respond_friend_request") {
        const r = db.friend_requests.find((x) => x.id === args.request_id);
        r.status = args.accept ? "accepted" : "declined";
        if (args.accept) db.friendships.push({ user_id: r.sender_id, friend_id: r.receiver_id });
        return { data: null, error: null };
      }
      if (name === "remove_friend") {
        db.friendships = db.friendships.filter((f) => !((f.user_id === args.other) || (f.friend_id === args.other)));
        db.messages = db.messages.filter((m) => m.sender_id !== args.other && m.receiver_id !== args.other);
        return { data: null, error: null };
      }
      if (name === "username_available") return { data: true, error: null };
      return { data: null, error: { message: "no rpc " + name } };
    },
    from: (t) => builder(t),
    storage: { from: (bucket) => ({
      upload: async (path, file, o) => { calls.push({ type: "upload", bucket, path, contentType: o && o.contentType }); return { data: { path }, error: null }; },
      remove: async (paths) => { calls.push({ type: "remove", bucket, paths }); return { error: null }; },
      createSignedUrl: async (path, s, o) => { calls.push({ type: "sign", bucket, path, dl: !!(o && o.download) });
        return { data: { signedUrl: "data:image/svg+xml;utf8," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='200' height='120'><rect width='200' height='120' fill='#4ade80'/></svg>") }, error: null }; },
      getPublicUrl: (p) => { calls.push({ type: "PUBLIC_URL_USED", p }); return { data: { publicUrl: "x" } }; }
    }) }
  };
  window.supabase = { createClient: () => client };
})();
