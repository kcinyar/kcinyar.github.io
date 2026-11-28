// Public config. Nothing here lets anyone read stored records or change their status.
var WO_CONFIG = {
  notifyTopic: "fisher-wo-ed46b10a1eb6b044",   // ntfy.sh topic Nicholas subscribes to (new reports)
  adminTopic: "fisher-wo-adm-98684ef131aa557956e3",     // ntfy.sh topic for encrypted admin actions (ack/assign/note/close)
  ntfy: "https://ntfy.sh",
  email: "nickray7975@gmail.com",       // email backup for each report (ntfy.sh email relay)
  adminUrl: "https://kcinyar.github.io/admin.html",
  archiveBase: "https://raw.githubusercontent.com/kcinyar/kcinyar.github.io/main/data/",
  publicKey: { kty: "EC", crv: "P-256", x: "Px-G8oqquk1KC6HxkPjkHv4_1N98OnVC3rN3XJKRw-w", y: "pk5x6u5Qy1UazxMKWVZCmQUUWOZLqCNXLTKmRoGSsNo" }
};
if (typeof window !== "undefined") window.WO_CONFIG = WO_CONFIG;
if (typeof module !== "undefined") module.exports = WO_CONFIG;
