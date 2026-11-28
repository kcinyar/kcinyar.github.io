// Runs in GitHub Actions on a schedule. Copies new ntfy.sh messages into data/ before
// ntfy.sh's cache expires (12 h for messages, 3 h for photos). Reports and photos are
// encrypted with Nicholas's PUBLIC key, so the files in this public repo are unreadable
// without the admin key. Admin actions arrive already encrypted and are copied as-is.
const fs = require("fs");
const path = require("path");
const { webcrypto: crypto } = require("crypto");
const C = require("../config.js");
const DATA = path.join(__dirname, "..", "data");
const b64u = (b) => Buffer.from(b).toString("base64url");
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8")); } catch { return d; } };
const writeJson = (f, v) => fs.writeFileSync(path.join(DATA, f), JSON.stringify(v, null, 1) + "\n");

async function poll(topic) {
  const r = await fetch(`${C.ntfy}/${topic}/json?poll=1&since=all`);
  if (!r.ok) throw new Error(`poll ${topic}: ${r.status}`);
  return (await r.text()).split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((m) => m.event === "message");
}
async function sealer() {
  const pub = await crypto.subtle.importKey("jwk", C.publicKey, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const eph = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "ECDH", public: pub }, eph.privateKey, 256);
  const key = await crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", bits), "AES-GCM", false, ["encrypt"]);
  const epk = await crypto.subtle.exportKey("jwk", eph.publicKey);
  return {
    epk: { x: epk.x, y: epk.y },
    seal: async (bytes) => { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, bytes); return { iv: b64u(iv), ct: b64u(ct) }; },
  };
}

(async () => {
  fs.mkdirSync(path.join(DATA, "photos"), { recursive: true });
  const records = readJson("records.json", []);
  const events = readJson("events.json", []);
  const seenR = new Set(records.map((r) => r.id));
  const seenE = new Set(events.map((e) => e.id));
  let changed = 0;

  for (const m of await poll(C.notifyTopic)) {
    if (seenR.has(m.id)) continue;
    const s = await sealer();
    const plain = { id: m.id, time: m.time, title: m.title, message: m.message, priority: m.priority, tags: m.tags,
      attachment: m.attachment ? { name: m.attachment.name, type: m.attachment.type } : null };
    let photo = null;
    if (m.attachment && m.attachment.url) {
      try {
        const pr = await fetch(m.attachment.url);
        if (pr.ok) {
          const sealed = await s.seal(new Uint8Array(await pr.arrayBuffer()));
          fs.writeFileSync(path.join(DATA, "photos", `${m.id}.json`), JSON.stringify(sealed));
          photo = `photos/${m.id}.json`;
        } else plain.photoError = `download ${pr.status}`;
      } catch (e) { plain.photoError = String(e); }
    }
    records.push({ id: m.id, time: m.time, epk: s.epk, ...(await s.seal(new TextEncoder().encode(JSON.stringify(plain)))), photo });
    changed++;
  }
  for (const m of await poll(C.adminTopic)) {
    if (seenE.has(m.id)) continue;
    events.push({ id: m.id, time: m.time, message: m.message });
    changed++;
  }
  if (changed) {
    records.sort((a, b) => a.time - b.time);
    events.sort((a, b) => a.time - b.time);
    writeJson("records.json", records);
    writeJson("events.json", events);
  }
  // Heartbeat once a day so GitHub keeps the schedule alive (it pauses after 60 idle days).
  const meta = readJson("meta.json", {});
  const today = new Date().toISOString().slice(0, 10);
  if (changed || meta.heartbeat !== today) {
    meta.heartbeat = today; meta.lastChange = changed ? Math.floor(Date.now() / 1000) : meta.lastChange || null;
    meta.records = records.length; meta.events = events.length;
    writeJson("meta.json", meta);
  }
  console.log(`archived ${changed} new message(s); totals: ${records.length} reports, ${events.length} admin events`);
})().catch((e) => { console.error(e); process.exit(1); });
