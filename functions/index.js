const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const crypto = require("crypto");
initializeApp();
const db = getFirestore();
const sha = (t) => crypto.createHash("sha256").update(t).digest("hex");
exports.getPublicRepair = onCall(async (req) => {
  const token = req.data && req.data.token;
  if (!token) throw new HttpsError("invalid-argument", "Token fehlt");
  const snap = await db.collectionGroup("repairs").where("tokenHash", "==", sha(token)).limit(1).get();
  if (snap.empty) throw new HttpsError("not-found", "Nicht gefunden");
  const doc = snap.docs[0];
  const r = doc.data();
  if (r.tokenActive === false) throw new HttpsError("permission-denied", "Deaktiviert");
  const wsId = doc.ref.parent.parent.id;
  const wsSnap = await db.doc("workspaces/" + wsId).get();
  const ws = wsSnap.exists ? wsSnap.data() : {};
  let history = [];
  try { const hs = await doc.ref.collection("history").get(); history = hs.docs.map((d) => { const h = d.data(); return { status: h.status, date: h.date, note: h.publicNote || "" }; }); } catch (e) {}
  return { repair: { nr: r.nr, device: r.device, brand: r.brand, status: r.status, fault: r.fault, due: r.due, priceEstimate: r.priceEstimate ?? null, priceFinal: r.priceFinal ?? null }, history, workshop: { name: ws.name || "", accent: ws.accent || "#2563eb", phone: ws.phone || "", email: ws.email || "", address: ws.address || "", logoText: ws.logoText || "", hideBranding: !!ws.hideBranding } };
});