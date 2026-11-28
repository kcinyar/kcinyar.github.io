// Shared helpers for intake + admin pages (and parsed the same way by the archive script).
var WO = (function () {
  function parseReport(m) {
    // m: ntfy message object {id,time,title,message,priority,tags,attachment}
    var text = m.message || "";
    var lines = text.split("\n");
    var r = { ntfyId: m.id, time: m.time, title: m.title || "", priority: m.priority || 3,
      location: "", name: "", ref: "", severity: (m.priority >= 5 ? "urgent" : "routine"),
      description: "", photoUrl: m.attachment ? m.attachment.url : null,
      photoName: m.attachment ? m.attachment.name : null };
    var desc = [];
    lines.forEach(function (ln) {
      var mm;
      if ((mm = ln.match(/^Location: (.*)$/))) r.location = mm[1];
      else if ((mm = ln.match(/^Reported by: (.*)$/))) r.name = mm[1];
      else if ((mm = ln.match(/^Ref: (.*)$/))) r.ref = mm[1].trim();
      else if ((mm = ln.match(/^Severity: (.*)$/))) r.severity = /urgent/i.test(mm[1]) ? "urgent" : "routine";
      else if (/^Photo: /.test(ln)) {}
      else desc.push(ln);
    });
    r.description = desc.join("\n").trim();
    if (!r.ref) r.ref = "N-" + m.id;
    return r;
  }
  function b64u(buf) { var s = "", b = new Uint8Array(buf); for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64u(str) { str = str.replace(/-/g, "+").replace(/_/g, "/"); while (str.length % 4) str += "="; var s = atob(str), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
  return { parseReport: parseReport, b64u: b64u, unb64u: unb64u };
})();
if (typeof module !== "undefined") module.exports = WO;
