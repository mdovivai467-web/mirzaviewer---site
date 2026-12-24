import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const FIRESTORE_DB_ID = "ai-studio-android-mirzavie-eb22e67a-f58a-4cb7-8f2a-0278785438cd";
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyC8gdKebG3Z6cKLzN_WrJzHbN5dx20Kvl8",
  authDomain: "gen-lang-client-0927220696.firebaseapp.com",
  projectId: "gen-lang-client-0927220696",
  storageBucket: "gen-lang-client-0927220696.firebasestorage.app",
  messagingSenderId: "350937887450",
  appId: "1:350937887450:android:4f21eb5d0a17f4ace9ebe3"
};

const STUN_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun.cloudflare.com:3478" },
  { urls: "stun:stun1.l.google.com:19302" }
];

const app = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(app);
const db = getFirestore(app, FIRESTORE_DB_ID);

const STORAGE_LANG_KEY = "mirza_site_lang";
const STORAGE_THEME_KEY = "mirza_site_theme";
const STORAGE_WEB_DEVICE_ID = "mirza_web_device_id";

let currentLang = localStorage.getItem(STORAGE_LANG_KEY) === "bn" ? "bn" : "en";
let currentTheme = localStorage.getItem(STORAGE_THEME_KEY) === "light" ? "light" : "dark";
let currentUser = null;
let platformFilter = "ALL";
let stageMode = "SCREEN";
let captureKeyboard = false;

let ownedDevices = [];
let sharedDevices = [];
let pendingPairings = [];
let activeEntry = null; // { ownerUid, cameraId, isOwner, data, grant }
let peerConnection = null;
let dataChannel = null;
let activeSessionId = null;
let seqCounter = 1;
let pendingConfirmFn = null;
let lastMouseMoveTs = 0;

let unsubOwned = null;
let unsubLinks = null;
let unsubPairings = null;
let unsubActiveCmds = null;
let unsubActiveFiles = null;
let unsubSignaling = null;
let unsubCandidates = null;
let unsubActiveDoc = null;
let unsubActiveGrant = null;

function getWebDeviceId() {
  let id = localStorage.getItem(STORAGE_WEB_DEVICE_ID);
  if (!id || !/^[a-zA-Z0-9_-]{8,64}$/.test(id)) {
    id = "web_" + crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    localStorage.setItem(STORAGE_WEB_DEVICE_ID, id);
  }
  return id;
}

function el(id) {
  return document.getElementById(id);
}

function t(en, bn) {
  return currentLang === "bn" ? bn : en;
}

function showToast(msg) {
  const toast = el("siteToast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function setFeedback(targetId, msg, isErr = false) {
  const box = el(targetId);
  if (!box) return;
  box.textContent = msg;
  box.className = "form-feedback " + (isErr ? "err" : "ok");
  box.classList.remove("hidden");
}

function applyTheme(theme) {
  currentTheme = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", currentTheme);
  localStorage.setItem(STORAGE_THEME_KEY, currentTheme);
  const btn = el("themeToggleBtn");
  if (btn) btn.innerHTML = currentTheme === "light" ? "&#127769;" : "&#9728;&#65039;";
}

function applyLang(lang) {
  currentLang = lang === "bn" ? "bn" : "en";
  localStorage.setItem(STORAGE_LANG_KEY, currentLang);
  document.querySelectorAll(".lang-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.lang === currentLang);
  });
  document.querySelectorAll("[data-en][data-bn]").forEach((node) => {
    node.textContent = currentLang === "bn" ? node.dataset.bn : node.dataset.en;
  });
  updateCaptureKeyButton();
  renderDeviceGrid();
  renderPendingApprovals();
  if (activeEntry) renderPermissions();
}

function updateCaptureKeyButton() {
  const btn = el("captureKeyboardBtn");
  if (!btn) return;
  btn.textContent = captureKeyboard
    ? t("⌨ Capture Keys: ON", "⌨ কীবোর্ড: চালু")
    : t("⌨ Capture Keys: OFF", "⌨ কীবোর্ড: বন্ধ");
  btn.classList.toggle("btn-primary", captureKeyboard);
  btn.classList.toggle("btn-outline", !captureKeyboard);
}

function formatPlatform(platform) {
  return String(platform || "ANDROID").toUpperCase() === "WINDOWS" ? "WINDOWS" : "ANDROID";
}

function esc(value) {
  const div = document.createElement("div");
  div.textContent = String(value ?? "");
  return div.innerHTML;
}

function canUse(entry, permKey) {
  if (!entry) return false;
  if (entry.isOwner) return true;
  const g = entry.grant;
  if (!g || g.revoked === true || g.approved === false || g.canViewLive === false) return false;
  if (permKey === "canListenMic") return g.canListenMic !== false;
  return g[permKey] === true;
}

function clearSubscriptions() {
  [unsubOwned, unsubLinks, unsubPairings].forEach((u) => {
    if (typeof u === "function") u();
  });
  unsubOwned = unsubLinks = unsubPairings = null;
}

function clearActiveSessionListeners() {
  [unsubActiveCmds, unsubActiveFiles, unsubSignaling, unsubCandidates, unsubActiveDoc, unsubActiveGrant].forEach((u) => {
    if (typeof u === "function") u();
  });
  unsubActiveCmds = unsubActiveFiles = unsubSignaling = unsubCandidates = unsubActiveDoc = unsubActiveGrant = null;
}

async function ensureWebProfile(user) {
  const userRef = doc(db, "users", user.uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) {
    await setDoc(userRef, {
      userId: user.uid,
      displayName: (user.displayName || "MirzaViewer User").slice(0, 80),
      email: (user.email || "").slice(0, 160),
      preferredLanguage: currentLang,
      retentionDays: 7,
      cloudStorageUsedBytes: 0,
      cloudStorageLimitBytes: 536870912,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  }
}

function bindUserListeners(uid) {
  clearSubscriptions();

  unsubOwned = onSnapshot(
    collection(db, "users", uid, "cameras"),
    (snap) => {
      ownedDevices = snap.docs.map((d) => ({
        ownerUid: uid,
        cameraId: d.id,
        isOwner: true,
        data: d.data(),
        grant: null
      }));
      renderDeviceGrid();
    },
    (err) => showToast("Devices load error: " + err.message)
  );

  unsubLinks = onSnapshot(
    query(collection(db, "users", uid, "viewerLinks"), where("revoked", "==", false)),
    async (snap) => {
      const results = [];
      for (const linkDoc of snap.docs) {
        const link = linkDoc.data();
        if (!link.ownerUid || !link.cameraId) continue;
        try {
          const [camSnap, grantSnap] = await Promise.all([
            getDoc(doc(db, "users", link.ownerUid, "cameras", link.cameraId)),
            getDoc(doc(db, "users", link.ownerUid, "cameras", link.cameraId, "grants", uid))
          ]);
          if (camSnap.exists() && grantSnap.exists() && grantSnap.data().revoked !== true) {
            results.push({
              ownerUid: link.ownerUid,
              cameraId: link.cameraId,
              isOwner: false,
              data: camSnap.data(),
              grant: grantSnap.data()
            });
          }
        } catch {
          // Revoked or inaccessible shared device skipped cleanly
        }
      }
      sharedDevices = results;
      renderDeviceGrid();
    }
  );

  unsubPairings = onSnapshot(
    query(collection(db, "users", uid, "pairingRequests"), where("status", "==", "AWAITING_APPROVAL")),
    (snap) => {
      pendingPairings = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderPendingApprovals();
    }
  );
}

function getAllEntries() {
  const seen = new Set();
  const out = [];
  for (const item of [...ownedDevices, ...sharedDevices]) {
    const key = `${item.ownerUid}__${item.cameraId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

function renderPendingApprovals() {
  const card = el("consoleApprovalsCard");
  const list = el("consoleApprovalsList");
  const pill = el("consolePendingCountPill");
  if (!card || !list) return;

  if (pendingPairings.length === 0) {
    card.classList.add("hidden");
    if (pill) pill.classList.add("hidden");
    list.innerHTML = "";
    return;
  }

  card.classList.remove("hidden");
  if (pill) {
    pill.textContent = `${pendingPairings.length} ${t("pending approval", "অনুমোদন বাকি")}`;
    pill.classList.remove("hidden");
  }

  list.innerHTML = pendingPairings.map((req) => {
    const plat = esc(req.viewerPlatform || "ANDROID");
    return `
      <div class="admin-row-card" data-req-id="${esc(req.id)}">
        <div style="flex:1;min-width:220px;">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <strong>${esc(req.viewerDeviceName || "New Device")}</strong>
            <span class="badge-status info">${plat}</span>
            <span class="badge-status warning">${t("REQUESTING", "অনুরোধ")} → ${esc(req.cameraName || req.cameraId)}</span>
          </div>
          <p style="font-size:0.84rem;color:var(--text-muted);margin-top:4px;">${esc(req.viewerEmail || req.viewerUid || "")}</p>
          <div class="checkbox-row" style="margin-top:8px;gap:12px;">
            <label class="checkbox-label"><input type="checkbox" data-perm="canRemoteScreen" checked /> ${t("Screen", "স্ক্রিন")}</label>
            <label class="checkbox-label"><input type="checkbox" data-perm="canControlMouseKeyboard" /> ${t("Mouse/Keys", "মাউস/কীবোর্ড")}</label>
            <label class="checkbox-label"><input type="checkbox" data-perm="canListenMic" checked /> ${t("Mic/Cam", "মাইক/ক্যামেরা")}</label>
            <label class="checkbox-label"><input type="checkbox" data-perm="canReadFiles" /> ${t("Files", "ফাইল")}</label>
            <label class="checkbox-label"><input type="checkbox" data-perm="canControlAudio" /> ${t("Audio", "অডিও")}</label>
            <label class="checkbox-label"><input type="checkbox" data-perm="canSystemPower" /> ${t("Lock/Restart", "লক/রিস্টার্ট")}</label>
          </div>
        </div>
        <div class="admin-row-actions">
          <button type="button" class="btn btn-emerald btn-sm" data-approve-req="${esc(req.id)}">${t("Approve", "অনুমোদন")}</button>
          <button type="button" class="btn btn-crimson btn-sm" data-reject-req="${esc(req.id)}">${t("Reject", "বাতিল")}</button>
        </div>
      </div>
    `;
  }).join("");

  list.querySelectorAll("[data-approve-req]").forEach((btn) => {
    btn.addEventListener("click", () => handleApprovalDecision(btn.dataset.approveReq, true));
  });
  list.querySelectorAll("[data-reject-req]").forEach((btn) => {
    btn.addEventListener("click", () => handleApprovalDecision(btn.dataset.rejectReq, false));
  });
}

async function handleApprovalDecision(requestId, approve) {
  if (!currentUser) return;
  const req = pendingPairings.find((p) => p.id === requestId);
  if (!req) return;
  const row = document.querySelector(`[data-req-id="${requestId}"]`);
  const getPerm = (name) => Boolean(row?.querySelector(`[data-perm="${name}"]`)?.checked);

  try {
    if (approve) {
      if (!req.viewerUid) throw new Error("Missing viewer UID");
      const canScreen = getPerm("canRemoteScreen");
      const canMK = getPerm("canControlMouseKeyboard");
      const grantData = {
        userId: currentUser.uid,
        cameraId: req.cameraId,
        cameraName: (req.cameraName || "Device").slice(0, 80),
        viewerUid: req.viewerUid,
        viewerEmail: (req.viewerEmail || "").slice(0, 160),
        viewerPlatform: ["ANDROID", "WINDOWS", "WEB"].includes(req.viewerPlatform) ? req.viewerPlatform : "ANDROID",
        viewerDeviceId: (req.viewerDeviceId || "viewer").slice(0, 128),
        viewerDeviceName: (req.viewerDeviceName || "Viewer").slice(0, 80),
        canViewLive: true,
        canControlCamera: true,
        canReadNotifications: true,
        canReadFiles: getPerm("canReadFiles"),
        canRemoteScreen: canScreen,
        canRemoteControl: canScreen || canMK,
        canListenMic: getPerm("canListenMic"),
        canControlMouseKeyboard: canMK,
        canSystemPower: getPerm("canSystemPower"),
        canControlAudio: getPerm("canControlAudio"),
        approved: true,
        revoked: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      await setDoc(doc(db, "users", currentUser.uid, "cameras", req.cameraId, "grants", req.viewerUid), grantData);
      await updateDoc(doc(db, "users", currentUser.uid, "pairingRequests", requestId), {
        status: "APPROVED",
        updatedAt: serverTimestamp()
      });
      showToast(t("Device approved successfully!", "ডিভাইস সফলভাবে অনুমোদিত হয়েছে!"));
    } else {
      await updateDoc(doc(db, "users", currentUser.uid, "pairingRequests", requestId), {
        status: "REJECTED",
        updatedAt: serverTimestamp()
      });
      showToast(t("Pairing request rejected.", "অনুরোধ বাতিল করা হয়েছে।"));
    }
  } catch (err) {
    showToast("Error: " + err.message);
  }
}

function renderDeviceGrid() {
  const grid = el("consoleDeviceGrid");
  const empty = el("consoleEmptyState");
  if (!grid || !empty) return;

  const filtered = getAllEntries().filter((e) => {
    const p = formatPlatform(e.data?.platform);
    return platformFilter === "ALL" || p === platformFilter;
  });

  if (filtered.length === 0) {
    grid.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }

  empty.classList.add("hidden");
  grid.innerHTML = filtered.map((entry) => {
    const d = entry.data || {};
    const plat = formatPlatform(d.platform);
    const isWin = plat === "WINDOWS";
    const online = d.online === true;
    const osLabel = d.osVersion || (isWin ? "Windows 10/11" : "Android");
    const subInfo = isWin
      ? `${d.monitorCount || 1} ${t("Monitor(s)", "মনিটর")} • ${d.systemMuted ? t("Muted", "মিউট") : (d.systemVolumePercent ?? 0) + "%"}`
      : `${d.batteryPercent >= 0 ? d.batteryPercent + "% " + t("Battery", "ব্যাটারি") : "—"} • ${d.resolution || "720p"}`;

    return `
      <div class="card console-device-card">
        <div class="console-device-head">
          <div class="console-platform-icon ${isWin ? "win" : "and"}" aria-hidden="true">${isWin ? "&#128187;" : "&#128241;"}</div>
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:1.05rem;">${esc(d.cameraName || entry.cameraId)}</strong>
              <span class="badge-status ${online ? "success" : "danger"}">${online ? t("ONLINE", "অনলাইন") : t("OFFLINE", "অফলাইন")}</span>
            </div>
            <div style="font-size:0.82rem;color:var(--text-muted);margin-top:2px;">
              ${esc(plat)} • ${esc(osLabel)} ${entry.isOwner ? "• " + t("Owned", "নিজের") : "• " + t("Shared", "শেয়ার করা")}
            </div>
          </div>
        </div>
        <div class="console-device-meta">${esc(subInfo)}</div>
        <div class="console-device-actions">
          <button type="button" class="btn btn-primary btn-sm" data-open-device="${esc(entry.ownerUid)}__${esc(entry.cameraId)}">
            ${t("Open Console", "কনসোল খুলুন")} →
          </button>
        </div>
      </div>
    `;
  }).join("");

  grid.querySelectorAll("[data-open-device]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [ownerUid, cameraId] = btn.dataset.openDevice.split("__");
      const found = getAllEntries().find((e) => e.ownerUid === ownerUid && e.cameraId === cameraId);
      if (found) openDeviceConsole(found);
    });
  });
}

function openDeviceConsole(entry) {
  disconnectSession();
  clearActiveSessionListeners();
  activeEntry = entry;
  stageMode = "SCREEN";
  captureKeyboard = false;
  updateCaptureKeyButton();

  el("consoleRosterView").classList.add("hidden");
  el("consoleTheaterView").classList.remove("hidden");
  el("consoleActionFeedback").classList.add("hidden");

  syncActiveDeviceUI();
  bindActiveDeviceListeners();
  updateStageTabUI();
}

function syncActiveDeviceUI() {
  if (!activeEntry) return;
  const d = activeEntry.data || {};
  const isWin = formatPlatform(d.platform) === "WINDOWS";

  el("activeDeviceName").textContent = d.cameraName || activeEntry.cameraId;
  const platBadge = el("activeDevicePlatformBadge");
  platBadge.textContent = isWin ? "WINDOWS PC" : "ANDROID";
  platBadge.className = "badge-status " + (isWin ? "info" : "success");

  const stateBadge = el("activeSessionStateBadge");
  stateBadge.textContent = d.online ? (d.connectionState || "ONLINE") : "OFFLINE";
  stateBadge.className = "badge-status " + (d.online ? "success" : "danger");

  el("activeDeviceMeta").textContent = isWin
    ? `${d.osVersion || "Windows 10/11"} • ${d.screenWidth || 0}×${d.screenHeight || 0} • ${d.monitorCount || 1} monitor(s)`
    : `${d.osVersion || "Android"} • Battery ${d.batteryPercent ?? "—"}% • ${d.resolution || "720p"}`;

  el("pcControlsCard").classList.toggle("hidden", !isWin);
  el("androidControlsCard").classList.toggle("hidden", isWin);
  el("captureKeyboardBtn").classList.toggle("hidden", !isWin);
  el("filesPathRow").classList.toggle("hidden", !isWin);

  const monSel = el("sessionMonitorSelect");
  const monCount = Number(d.monitorCount || 1);
  if (isWin && monCount > 1) {
    monSel.classList.remove("hidden");
    monSel.innerHTML = Array.from({ length: monCount }, (_, i) => `<option value="${i}" ${i === (d.activeMonitorIndex || 0) ? "selected" : ""}>Display ${i + 1}</option>`).join("");
  } else {
    monSel.classList.add("hidden");
  }

  const vol = Number(d.systemVolumePercent ?? 50);
  el("pcVolumeSlider").value = String(vol);
  el("pcVolumeValue").textContent = d.systemMuted ? t("Muted", "মিউট") : `${vol}%`;

  renderPermissions();
}

function renderPermissions() {
  const box = el("sessionPermissionsList");
  if (!box || !activeEntry) return;
  const items = [
    ["Live View", canUse(activeEntry, "canViewLive")],
    ["Screen View", canUse(activeEntry, "canRemoteScreen")],
    ["Mouse & Keyboard", canUse(activeEntry, "canControlMouseKeyboard")],
    ["Mic / Audio", canUse(activeEntry, "canListenMic")],
    ["Files", canUse(activeEntry, "canReadFiles")],
    ["System Volume", canUse(activeEntry, "canControlAudio")],
    ["Lock / Restart", canUse(activeEntry, "canSystemPower")]
  ];
  box.innerHTML = items.map(([label, ok]) =>
    `<span class="badge-status ${ok ? "success" : "danger"}">${ok ? "✓" : "✕"} ${label}</span>`
  ).join("");
}

function bindActiveDeviceListeners() {
  if (!activeEntry) return;
  const { ownerUid, cameraId, isOwner } = activeEntry;

  unsubActiveDoc = onSnapshot(doc(db, "users", ownerUid, "cameras", cameraId), (snap) => {
    if (!snap.exists() || !activeEntry) return;
    activeEntry.data = snap.data();
    syncActiveDeviceUI();
  });

  if (!isOwner && currentUser) {
    unsubActiveGrant = onSnapshot(doc(db, "users", ownerUid, "cameras", cameraId, "grants", currentUser.uid), (snap) => {
      if (!activeEntry) return;
      activeEntry.grant = snap.exists() ? snap.data() : null;
      if (!activeEntry.grant || activeEntry.grant.revoked === true) {
        showToast(t("Access revoked by device owner.", "মালিক অ্যাক্সেস বাতিল করেছেন।"));
        disconnectSession();
        returnToRoster();
      } else {
        renderPermissions();
      }
    });
  }

  unsubActiveCmds = onSnapshot(
    query(collection(db, "users", ownerUid, "cameras", cameraId, "commands"), orderBy("createdAt", "desc"), limit(8)),
    (snap) => {
      const logEl = el("consoleCommandLog");
      if (!logEl) return;
      if (snap.empty) {
        logEl.innerHTML = `<p style="font-size:0.82rem;color:var(--text-muted);">${t("No commands yet.", "কোনো কমান্ড নেই।")}</p>`;
        return;
      }
      logEl.innerHTML = snap.docs.map((docSnap) => {
        const c = docSnap.data();
        const cls = c.status === "APPLIED" ? "success" : c.status === "FAILED" ? "danger" : "warning";
        return `
          <div class="console-log-item">
            <div>
              <strong>${esc(c.action)}</strong>
              ${c.resultMessage ? `<div style="font-size:0.78rem;color:var(--text-muted);">${esc(c.resultMessage)}</div>` : ""}
            </div>
            <span class="badge-status ${cls}">${esc(c.status)}</span>
          </div>
        `;
      }).join("");
    },
    () => {}
  );

  unsubActiveFiles = onSnapshot(
    query(collection(db, "users", ownerUid, "cameras", cameraId, "sharedFiles"), orderBy("dateAddedMs", "desc"), limit(40)),
    (snap) => {
      renderFilesList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    () => {
      const list = el("remoteFilesList");
      if (list) {
        list.innerHTML = `<p style="font-size:0.86rem;color:var(--text-muted);">${t("File access is not granted or sharing is disabled on this device.", "এই ডিভাইসে ফাইল অ্যাক্সেস চালু নেই বা অনুমোদন দেওয়া হয়নি।")}</p>`;
      }
    }
  );
}

function renderFilesList(files) {
  const list = el("remoteFilesList");
  if (!list) return;
  if (!files || files.length === 0) {
    list.innerHTML = `<p style="font-size:0.86rem;color:var(--text-muted);">${t("No shared files listed yet. Click Sync List to request an update from the host.", "এখনো কোনো ফাইল নেই। Sync List-এ ক্লিক করুন।")}</p>`;
    return;
  }
  list.innerHTML = files.map((f) => {
    const kb = Math.max(1, Math.round((f.sizeBytes || 0) / 1024));
    return `
      <div class="admin-row-card">
        <div>
          <strong>${esc(f.fileName || "file")}</strong>
          <div style="font-size:0.8rem;color:var(--text-muted);">${esc(f.mediaType || "FILE")} • ${kb} KB • ${esc(f.relativePath || "")}</div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-req-file="${esc(f.id)}">${t("Request", "অনুরোধ")}</button>
      </div>
    `;
  }).join("");

  list.querySelectorAll("[data-req-file]").forEach((btn) => {
    btn.addEventListener("click", () => sendRemoteCommand("REQUEST_SHARED_FILE", btn.dataset.reqFile));
  });
}

function returnToRoster() {
  disconnectSession();
  clearActiveSessionListeners();
  activeEntry = null;
  el("consoleTheaterView").classList.add("hidden");
  el("consoleRosterView").classList.remove("hidden");
}

function updateStageTabUI() {
  document.querySelectorAll("[data-stage-mode]").forEach((b) => {
    b.classList.toggle("active", b.dataset.stageMode === stageMode);
  });
  const isFiles = stageMode === "FILES";
  el("videoStageBox").classList.toggle("hidden", isFiles);
  el("filesStageBox").classList.toggle("hidden", !isFiles);
}

async function sendRemoteCommand(action, payload = "") {
  if (!activeEntry || !currentUser) return;
  try {
    const docData = {
      userId: activeEntry.ownerUid,
      requestedByUid: currentUser.uid,
      action,
      status: "PENDING",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    if (payload) docData.payload = String(payload).slice(0, 256);

    await addDoc(
      collection(db, "users", activeEntry.ownerUid, "cameras", activeEntry.cameraId, "commands"),
      docData
    );
    setFeedback("consoleActionFeedback", `${t("Sent", "পাঠানো হয়েছে")}: ${action}`, false);
  } catch (err) {
    setFeedback("consoleActionFeedback", `${t("Denied or failed", "অনুমোদন নেই বা ব্যর্থ")}: ${err.message}`, true);
  }
}

function sendDataChannelAction(actionType, extras = {}) {
  if (!dataChannel || dataChannel.readyState !== "open" || !activeEntry || !activeSessionId) return false;
  const payload = {
    type: "CMD",
    sessionId: activeSessionId,
    commandId: "web_" + crypto.randomUUID().replace(/-/g, "").slice(0, 14),
    targetDeviceId: activeEntry.data?.deviceId || activeEntry.cameraId,
    actionType,
    sequenceNumber: seqCounter++,
    timestampMs: Date.now(),
    ...extras
  };
  try {
    dataChannel.send(JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

async function connectLiveSession() {
  if (!activeEntry || !currentUser) return;
  disconnectSession();

  const { ownerUid, cameraId } = activeEntry;
  const quality = el("sessionQualitySelect").value || "720p";
  el("videoStatusHeadline").textContent = t("Connecting via WebRTC...", "WebRTC-তে কানেক্ট হচ্ছে...");
  el("videoStatusSub").textContent = t("Waiting for host device offer SDP...", "হোস্ট ডিভাইসের SDP অফারের জন্য অপেক্ষা করা হচ্ছে...");
  el("connectSessionBtn").classList.add("hidden");
  el("disconnectSessionBtn").classList.remove("hidden");

  await sendRemoteCommand(stageMode === "SCREEN" ? "REMOTE_SCREEN_REQUEST" : "CHECK_STATUS", quality);

  // Listen for latest OFFERED signaling session created by host
  const sessionPrefix = stageMode === "SCREEN" ? "screenp2p_" : "";
  unsubSignaling = onSnapshot(
    query(
      collection(db, "users", ownerUid, "cameras", cameraId, "signaling"),
      orderBy("updatedAt", "desc"),
      limit(5)
    ),
    async (snap) => {
      if (peerConnection) return;
      const target = snap.docs.find((d) => {
        const s = d.data();
        const prefixOk = !sessionPrefix || d.id.startsWith(sessionPrefix);
        return prefixOk && s.status === "OFFERED" && s.offerSdp;
      });
      if (!target) return;
      await acceptOffer(target.id, target.data());
    },
    (err) => {
      el("videoStatusHeadline").textContent = t("Signaling error", "সিগনালিং ত্রুটি");
      el("videoStatusSub").textContent = err.message;
    }
  );
}

async function acceptOffer(sessionId, sessionData) {
  if (!activeEntry || !currentUser) return;
  const { ownerUid, cameraId } = activeEntry;
  activeSessionId = sessionId;
  seqCounter = 1;

  peerConnection = new RTCPeerConnection({ iceServers: STUN_SERVERS });

  peerConnection.ontrack = (event) => {
    const videoEl = el("remoteVideoEl");
    if (videoEl && event.streams && event.streams[0]) {
      videoEl.srcObject = event.streams[0];
      el("videoOverlayHint").classList.add("hidden");
    }
  };

  peerConnection.ondatachannel = (event) => {
    dataChannel = event.channel;
    const pill = el("dcStatusPill");
    if (pill) {
      pill.classList.remove("hidden");
      pill.textContent = `DataChannel: ${dataChannel.label} (connecting)`;
    }
    dataChannel.onopen = () => {
      if (pill) pill.textContent = `DataChannel: ${dataChannel.label} (LIVE)`;
    };
    dataChannel.onclose = () => {
      if (pill) pill.textContent = "DataChannel: closed";
    };
    dataChannel.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.type === "DIR_LIST" && Array.isArray(msg.entries)) {
          renderPcDirectoryEntries(msg.entries);
        } else if (msg.type === "ACK" && !msg.success && msg.message) {
          setFeedback("consoleActionFeedback", msg.message, true);
        }
      } catch {
        // Ignore malformed packet
      }
    };
  };

  peerConnection.onicecandidate = async (event) => {
    if (!event.candidate || !currentUser) return;
    try {
      await addDoc(
        collection(db, "users", ownerUid, "cameras", cameraId, "signaling", sessionId, "iceCandidates"),
        {
          userId: ownerUid,
          authorUid: currentUser.uid,
          senderRole: "VIEWER",
          sdpMid: event.candidate.sdpMid || "0",
          sdpMLineIndex: event.candidate.sdpMLineIndex ?? 0,
          sdp: event.candidate.candidate.slice(0, 2048),
          createdAt: serverTimestamp()
        }
      );
    } catch {
      // Non-fatal candidate write failure
    }
  };

  peerConnection.onconnectionstatechange = () => {
    const state = peerConnection?.connectionState || "closed";
    const badge = el("activeSessionStateBadge");
    if (badge) {
      badge.textContent = state.toUpperCase();
      badge.className = "badge-status " + (state === "connected" ? "success" : state === "failed" ? "danger" : "warning");
    }
    if (state === "failed" || state === "closed") {
      el("videoOverlayHint").classList.remove("hidden");
    }
  };

  await peerConnection.setRemoteDescription({ type: "offer", sdp: sessionData.offerSdp });
  const answer = await peerConnection.createAnswer();
  await peerConnection.setLocalDescription(answer);

  await updateDoc(doc(db, "users", ownerUid, "cameras", cameraId, "signaling", sessionId), {
    answerSdp: answer.sdp,
    viewerUid: currentUser.uid,
    status: "ANSWERED",
    updatedAt: serverTimestamp()
  });

  unsubCandidates = onSnapshot(
    collection(db, "users", ownerUid, "cameras", cameraId, "signaling", sessionId, "iceCandidates"),
    (snap) => {
      snap.docChanges().forEach((chg) => {
        if (chg.type !== "added") return;
        const c = chg.doc.data();
        if (c.senderRole !== "CAMERA" || !c.sdp || !peerConnection) return;
        peerConnection.addIceCandidate({
          candidate: c.sdp,
          sdpMid: c.sdpMid,
          sdpMLineIndex: c.sdpMLineIndex
        }).catch(() => {});
      });
    }
  );
}

function renderPcDirectoryEntries(entries) {
  const list = el("remoteFilesList");
  if (!list) return;
  if (entries.length === 0) {
    list.innerHTML = `<p style="font-size:0.86rem;color:var(--text-muted);">${t("Folder is empty.", "ফোল্ডারটি খালি।")}</p>`;
    return;
  }
  list.innerHTML = entries.map((item) => `
    <div class="admin-row-card">
      <div>
        <strong>${item.isDir ? "&#128193;" : "&#128196;"} ${esc(item.name)}</strong>
        <div style="font-size:0.8rem;color:var(--text-muted);">${item.isDir ? t("Folder", "ফোল্ডার") : Math.max(1, Math.round((item.sizeBytes || 0) / 1024)) + " KB"}</div>
      </div>
      ${item.isDir ? `<button type="button" class="btn btn-outline btn-sm" data-open-subpath="${esc(item.relPath)}">${t("Open", "খুলুন")}</button>` : ""}
    </div>
  `).join("");
  list.querySelectorAll("[data-open-subpath]").forEach((btn) => {
    btn.addEventListener("click", () => {
      el("pcPathInput").value = btn.dataset.openSubpath;
      sendRemoteCommand("LIST_DIRECTORY", btn.dataset.openSubpath);
    });
  });
}

function disconnectSession() {
  if (typeof unsubSignaling === "function") unsubSignaling();
  if (typeof unsubCandidates === "function") unsubCandidates();
  unsubSignaling = unsubCandidates = null;

  try { dataChannel?.close(); } catch {}
  try { peerConnection?.close(); } catch {}
  dataChannel = null;
  peerConnection = null;
  activeSessionId = null;

  const videoEl = el("remoteVideoEl");
  if (videoEl) videoEl.srcObject = null;
  el("videoOverlayHint")?.classList.remove("hidden");
  el("dcStatusPill")?.classList.add("hidden");
  el("connectSessionBtn")?.classList.remove("hidden");
  el("disconnectSessionBtn")?.classList.add("hidden");
}

function normalizedCoords(evt) {
  const video = el("remoteVideoEl");
  if (!video) return null;
  const rect = video.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  const x = Math.min(1, Math.max(0, (evt.clientX - rect.left) / rect.width));
  const y = Math.min(1, Math.max(0, (evt.clientY - rect.top) / rect.height));
  return { x, y };
}

function bindVideoInputHandlers() {
  const box = el("videoStageBox");
  if (!box) return;

  box.addEventListener("contextmenu", (e) => {
    if (dataChannel?.readyState === "open") e.preventDefault();
  });

  box.addEventListener("mousemove", (e) => {
    if (!activeEntry || formatPlatform(activeEntry.data?.platform) !== "WINDOWS") return;
    if (!canUse(activeEntry, "canControlMouseKeyboard")) return;
    const now = performance.now();
    if (now - lastMouseMoveTs < 28) return;
    lastMouseMoveTs = now;
    const c = normalizedCoords(e);
    if (c) sendDataChannelAction("MOUSE_MOVE", { x: c.x, y: c.y });
  });

  box.addEventListener("click", (e) => {
    if (!activeEntry) return;
    const c = normalizedCoords(e);
    if (!c) return;
    const isWin = formatPlatform(activeEntry.data?.platform) === "WINDOWS";
    if (isWin) {
      if (!canUse(activeEntry, "canControlMouseKeyboard")) return;
      sendDataChannelAction("MOUSE_CLICK", { x: c.x, y: c.y, mouseButton: "LEFT" });
    } else {
      if (!canUse(activeEntry, "canRemoteControl")) return;
      sendDataChannelAction("TAP", { x: c.x, y: c.y });
    }
  });

  box.addEventListener("mousedown", (e) => {
    if (!activeEntry || e.button !== 2) return;
    if (formatPlatform(activeEntry.data?.platform) !== "WINDOWS") return;
    if (!canUse(activeEntry, "canControlMouseKeyboard")) return;
    const c = normalizedCoords(e);
    if (c) sendDataChannelAction("MOUSE_CLICK", { x: c.x, y: c.y, mouseButton: "RIGHT" });
  });

  box.addEventListener("wheel", (e) => {
    if (!activeEntry || !dataChannel || dataChannel.readyState !== "open") return;
    e.preventDefault();
    const isWin = formatPlatform(activeEntry.data?.platform) === "WINDOWS";
    sendDataChannelAction(isWin ? "MOUSE_SCROLL" : "SCROLL", {
      scrollDeltaX: e.deltaX / 120,
      scrollDeltaY: -e.deltaY / 120
    });
  }, { passive: false });

  window.addEventListener("keydown", (e) => {
    if (!captureKeyboard || !activeEntry || dataChannel?.readyState !== "open") return;
    if (formatPlatform(activeEntry.data?.platform) !== "WINDOWS") return;
    if (!canUse(activeEntry, "canControlMouseKeyboard")) return;
    e.preventDefault();
    const mods = [];
    if (e.ctrlKey) mods.push("CTRL");
    if (e.altKey) mods.push("ALT");
    if (e.shiftKey) mods.push("SHIFT");
    if (e.metaKey) mods.push("WIN");
    sendDataChannelAction("KEY_DOWN", { keyCode: e.key, modifiers: mods.join("+") });
  });
}

function captureLocalSnapshot() {
  const video = el("remoteVideoEl");
  if (!video || !video.videoWidth || !video.videoHeight) {
    if (activeEntry && formatPlatform(activeEntry.data?.platform) === "WINDOWS") {
      sendRemoteCommand("CAPTURE_PC_SCREENSHOT");
    } else {
      sendRemoteCommand("TAKE_SCREENSHOT");
    }
    return;
  }
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0);
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = `mirzaviewer_${Date.now()}.png`;
  a.click();
  showToast(t("Screenshot saved!", "স্ক্রিনশট সেভ হয়েছে!"));
}

function openConfirmModal(title, text, onConfirm) {
  el("confirmModalTitle").textContent = title;
  el("confirmModalText").textContent = text;
  pendingConfirmFn = onConfirm;
  el("confirmActionModal").classList.remove("hidden");
}

function closeConfirmModal() {
  pendingConfirmFn = null;
  el("confirmActionModal").classList.add("hidden");
}

async function submitPairingCode(e) {
  e.preventDefault();
  if (!currentUser) return;
  const code = (el("pairCodeInput").value || "").trim().toUpperCase();
  const label = (el("pairDeviceLabelInput").value || "MirzaViewer Web Console").trim().slice(0, 80);

  if (!/^[A-HJ-NP-Z2-9]{8}$/.test(code)) {
    setFeedback("pairModalFeedback", t("Enter a valid 8-character pairing code.", "সঠিক ৮-অক্ষরের পেয়ারিং কোড দিন।"), true);
    return;
  }

  try {
    const codeSnap = await getDoc(doc(db, "pairingCodes", code));
    if (!codeSnap.exists()) {
      setFeedback("pairModalFeedback", t("Pairing code not found or expired.", "পেয়ারিং কোড পাওয়া যায়নি বা মেয়াদ শেষ।"), true);
      return;
    }
    const info = codeSnap.data();
    await updateDoc(doc(db, "users", info.userId, "pairingRequests", info.requestId), {
      viewerUid: currentUser.uid,
      viewerEmail: (currentUser.email || "").slice(0, 160),
      viewerDeviceId: getWebDeviceId(),
      viewerDeviceName: label,
      viewerPlatform: "WEB",
      submittedToken: info.token,
      status: "AWAITING_APPROVAL",
      updatedAt: serverTimestamp()
    });
    setFeedback("pairModalFeedback", t("Request sent! Please approve it on the host phone or PC.", "অনুরোধ পাঠানো হয়েছে! হোস্ট ফোন বা পিসি থেকে অনুমোদন করুন।"), false);
    el("pairCodeInput").value = "";
  } catch (err) {
    setFeedback("pairModalFeedback", err.message, true);
  }
}

function bindEvents() {
  el("themeToggleBtn")?.addEventListener("click", () => applyTheme(currentTheme === "light" ? "dark" : "light"));
  document.querySelectorAll(".lang-btn").forEach((b) => b.addEventListener("click", () => applyLang(b.dataset.lang)));
  el("mobileMenuBtn")?.addEventListener("click", () => el("navLinks")?.classList.toggle("open"));

  el("consoleGoogleSignInBtn")?.addEventListener("click", async () => {
    try {
      el("consoleAuthError").classList.add("hidden");
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (err) {
      const box = el("consoleAuthError");
      box.textContent = err.message;
      box.classList.remove("hidden");
    }
  });

  el("consoleTopSignOutBtn")?.addEventListener("click", async () => {
    disconnectSession();
    clearActiveSessionListeners();
    clearSubscriptions();
    await signOut(auth);
  });

  document.querySelectorAll("[data-platform-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      platformFilter = btn.dataset.platformFilter;
      document.querySelectorAll("[data-platform-filter]").forEach((b) => b.classList.toggle("active", b === btn));
      renderDeviceGrid();
    });
  });

  document.querySelectorAll("[data-stage-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      stageMode = btn.dataset.stageMode;
      updateStageTabUI();
    });
  });

  el("backToRosterBtn")?.addEventListener("click", returnToRoster);
  el("refreshDevicesBtn")?.addEventListener("click", () => {
    renderDeviceGrid();
    showToast(t("Devices synced.", "ডিভাইস রিফ্রেশ হয়েছে।"));
  });
  el("connectSessionBtn")?.addEventListener("click", connectLiveSession);
  el("disconnectSessionBtn")?.addEventListener("click", disconnectSession);
  el("takeSnapshotBtn")?.addEventListener("click", captureLocalSnapshot);

  el("captureKeyboardBtn")?.addEventListener("click", () => {
    captureKeyboard = !captureKeyboard;
    updateCaptureKeyButton();
    showToast(captureKeyboard ? t("Keyboard capture enabled", "কীবোর্ড ক্যাপচার চালু") : t("Keyboard capture disabled", "কীবোর্ড ক্যাপচার বন্ধ"));
  });

  el("sessionQualitySelect")?.addEventListener("change", (e) => {
    sendDataChannelAction("SET_QUALITY", { qualityPreset: e.target.value });
    sendRemoteCommand("REMOTE_SCREEN_QUALITY", e.target.value);
  });

  el("sessionMonitorSelect")?.addEventListener("change", (e) => {
    sendRemoteCommand("SWITCH_MONITOR", e.target.value);
  });

  el("pcVolumeSlider")?.addEventListener("input", (e) => {
    el("pcVolumeValue").textContent = `${e.target.value}%`;
  });
  el("pcApplyVolumeBtn")?.addEventListener("click", () => sendRemoteCommand("SET_SYSTEM_VOLUME", el("pcVolumeSlider").value));
  el("pcToggleMuteBtn")?.addEventListener("click", () => sendRemoteCommand("TOGGLE_SYSTEM_MUTE"));
  el("pcWebcamStartBtn")?.addEventListener("click", () => sendRemoteCommand("WEBCAM_START"));
  el("pcWebcamStopBtn")?.addEventListener("click", () => sendRemoteCommand("WEBCAM_STOP"));
  el("pcSendTextBtn")?.addEventListener("click", () => {
    const val = (el("pcTypeTextInput").value || "").trim();
    if (!val) return;
    if (sendDataChannelAction("TEXT_TYPE", { text: val })) {
      el("pcTypeTextInput").value = "";
      showToast(t("Text sent to PC", "পিসিতে টেক্সট পাঠানো হয়েছে"));
    } else {
      setFeedback("consoleActionFeedback", t("Connect Live screen first to type text.", "টেক্সট পাঠাতে আগে লাইভ কানেক্ট করুন।"), true);
    }
  });

  document.querySelectorAll("[data-hotkey]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sendDataChannelAction("KEY_COMBO", { keyCode: btn.dataset.hotkey });
    });
  });

  el("pcLockBtn")?.addEventListener("click", () => sendRemoteCommand("LOCK_DEVICE"));
  el("pcRestartBtn")?.addEventListener("click", () => {
    openConfirmModal(
      t("Restart Remote PC?", "রিমোট পিসি রিস্টার্ট করবেন?"),
      t("The Windows PC will immediately restart and disconnect active sessions.", "Windows পিসিটি রিস্টার্ট হয়ে যাবে এবং সেশন বিচ্ছিন্ন হবে।"),
      () => sendRemoteCommand("RESTART_DEVICE")
    );
  });

  document.querySelectorAll("[data-cam-action]").forEach((btn) => {
    btn.addEventListener("click", () => sendRemoteCommand(btn.dataset.camAction));
  });
  document.querySelectorAll("[data-nav-action]").forEach((btn) => {
    btn.addEventListener("click", () => sendDataChannelAction(btn.dataset.navAction));
  });

  el("refreshFilesBtn")?.addEventListener("click", () => {
    if (!activeEntry) return;
    const isWin = formatPlatform(activeEntry.data?.platform) === "WINDOWS";
    sendRemoteCommand(isWin ? "LIST_DIRECTORY" : "SYNC_FILE_CATALOG", isWin ? (el("pcPathInput").value || "") : "");
  });
  el("browsePcPathBtn")?.addEventListener("click", () => {
    sendRemoteCommand("LIST_DIRECTORY", (el("pcPathInput").value || "").trim());
  });

  const openPair = () => {
    el("pairModalFeedback").classList.add("hidden");
    el("pairModal").classList.remove("hidden");
  };
  el("openPairModalBtn")?.addEventListener("click", openPair);
  el("emptyPairBtn")?.addEventListener("click", openPair);
  el("closePairModalBtn")?.addEventListener("click", () => el("pairModal").classList.add("hidden"));
  el("cancelPairModalBtn")?.addEventListener("click", () => el("pairModal").classList.add("hidden"));
  el("pairSubmitForm")?.addEventListener("submit", submitPairingCode);

  el("confirmCancelBtn")?.addEventListener("click", closeConfirmModal);
  el("confirmProceedBtn")?.addEventListener("click", () => {
    const fn = pendingConfirmFn;
    closeConfirmModal();
    if (fn) fn();
  });

  bindVideoInputHandlers();
}

applyTheme(currentTheme);
applyLang(currentLang);
bindEvents();

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  if (!user) {
    el("consoleAuthGate").classList.remove("hidden");
    el("consoleMain").classList.add("hidden");
    el("consoleTopSignOutBtn").classList.add("hidden");
    clearSubscriptions();
    clearActiveSessionListeners();
    disconnectSession();
    return;
  }

  el("consoleAuthGate").classList.add("hidden");
  el("consoleMain").classList.remove("hidden");
  el("consoleTopSignOutBtn").classList.remove("hidden");
  el("consoleUserEmail").textContent = user.email || "";
  el("consoleWelcomeTitle").textContent = user.displayName ? `${user.displayName}'s Devices` : "My Remote Devices";

  try {
    await ensureWebProfile(user);
  } catch {
    // Non-fatal profile bootstrap failure
  }
  bindUserListeners(user.uid);
});
