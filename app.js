import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const OWNER_EMAIL = "mdovivai467@gmail.com";
const FIRESTORE_DB_ID = "ai-studio-android-mirzavie-eb22e67a-f58a-4cb7-8f2a-0278785438cd";

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyC8gdKebG3Z6cKLzN_WrJzHbN5dx20Kvl8",
  authDomain: "gen-lang-client-0927220696.firebaseapp.com",
  projectId: "gen-lang-client-0927220696",
  storageBucket: "gen-lang-client-0927220696.firebasestorage.app",
  messagingSenderId: "350937887450",
  appId: "1:350937887450:android:4f21eb5d0a17f4ace9ebe3"
};

const app = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(app);
const db = getFirestore(app, FIRESTORE_DB_ID);

const STORAGE_LANG_KEY = "mirza_site_lang";
let currentLang = localStorage.getItem(STORAGE_LANG_KEY) === "bn" ? "bn" : "en";

const DEFAULT_PRO_FEATURES_EN = [
  "Unlimited Paired Cameras across devices",
  "24/7 Uninterrupted Live Video & Always-On Mic",
  "Crisp 720p HD & 1080p Full HD Streaming",
  "Live Screen Mirroring & Remote Touch Control",
  "Auto-Sync Photos/Videos + Direct Google Photos",
  "3 Special Access Controls + Remote Alerts"
].join("\n");

const DEFAULT_PRO_FEATURES_BN = [
  "আনলিমিটেড ক্যামেরা ফোন পেয়ারিং",
  "২৪/৭ নিরবচ্ছিন্ন লাইভ ভিডিও ও Always-On মাইক",
  "পরিষ্কার 720p HD ও 1080p ফুল HD স্ট্রিমিং",
  "লাইভ স্ক্রিন মিররিং ও রিমোট টাচ কন্ট্রোল",
  "ছবি/ভিডিও অটো-সিঙ্ক + সরাসরি Google Photos আপলোড",
  "৩টি স্পেশাল অ্যাক্সেস ও রিমোট অ্যাপ নোটিফিকেশন"
].join("\n");

const DEFAULT_FREE_FEATURES_EN = [
  "1 Paired Camera Phone",
  "360p & 480p Live Video (15 min per session)",
  "Always-On Microphone Preview (10 min per session)",
  "Local Recordings, Motion Alerts & QR Pairing"
].join("\n");

const DEFAULT_FREE_FEATURES_BN = [
  "সর্বোচ্চ ১টি ক্যামেরা ফোন পেয়ারিং",
  "360p ও 480p লাইভ ভিডিও (সেশন প্রতি ১৫ মিনিট)",
  "Always-On মাইক্রোফোন প্রিভিউ (সেশন প্রতি ১০ মিনিট)",
  "লোকাল রেকর্ডিং, মোশন অ্যালার্ট ও QR পেয়ারিং"
].join("\n");

const DEFAULT_PLANS = [
  {
    planId: "monthly",
    code: "MONTHLY",
    nameEn: "Monthly Pro",
    nameBn: "মাসিক প্রো",
    badgeEn: "FLEXIBLE",
    badgeBn: "মাসিক প্যাক",
    durationDays: 30,
    priceBdt: 149,
    priceUsd: "$1.99",
    periodEn: "/ month",
    periodBn: "/ মাস",
    featuresEn: DEFAULT_PRO_FEATURES_EN,
    featuresBn: DEFAULT_PRO_FEATURES_BN,
    featured: false,
    active: true,
    sortOrder: 1
  },
  {
    planId: "yearly",
    code: "YEARLY",
    nameEn: "Yearly Pro",
    nameBn: "বার্ষিক প্রো",
    badgeEn: "MOST POPULAR • SAVE 33%",
    badgeBn: "সর্বাধিক জনপ্রিয় • ৩৩% সাশ্রয়",
    durationDays: 365,
    priceBdt: 1199,
    priceUsd: "$14.99",
    periodEn: "/ year",
    periodBn: "/ বছর",
    featuresEn: DEFAULT_PRO_FEATURES_EN,
    featuresBn: DEFAULT_PRO_FEATURES_BN,
    featured: true,
    active: true,
    sortOrder: 2
  },
  {
    planId: "lifetime",
    code: "LIFETIME",
    nameEn: "Lifetime Pro",
    nameBn: "লাইফটাইম প্রো",
    badgeEn: "ONE-TIME UNLOCK",
    badgeBn: "আজীবন আনলক",
    durationDays: 0,
    priceBdt: 2999,
    priceUsd: "$29.99",
    periodEn: "one-time",
    periodBn: "এককালীন",
    featuresEn: DEFAULT_PRO_FEATURES_EN,
    featuresBn: DEFAULT_PRO_FEATURES_BN,
    featured: false,
    active: true,
    sortOrder: 3
  }
];

const DEFAULT_CONFIG = {
  configId: "subscription",
  approvalMode: "MANUAL",
  autoApproveMinTrxLength: 6,
  bkashNumber: "",
  nagadNumber: "",
  rocketNumber: "",
  supportEmail: OWNER_EMAIL,
  freeMaxCameras: 1,
  freeLiveMinutes: 15,
  freeMicMinutes: 10,
  freePlanTitleEn: "Free Plan",
  freePlanTitleBn: "ফ্রি প্ল্যান",
  freeFeaturesEn: DEFAULT_FREE_FEATURES_EN,
  freeFeaturesBn: DEFAULT_FREE_FEATURES_BN
};

let remotePlans = [];
let hasRemotePlans = false;
let currentConfig = { ...DEFAULT_CONFIG };
let adminRequests = [];
let adminVouchers = [];
let adminEntitlements = [];
let adminListeners = [];
let autoApprovedSessionIds = new Set();

function effectivePlans() {
  const list = hasRemotePlans && remotePlans.length > 0 ? remotePlans : DEFAULT_PLANS;
  return [...list].sort((a, b) => (a.sortOrder ?? 1) - (b.sortOrder ?? 1) || (a.priceBdt ?? 0) - (b.priceBdt ?? 0));
}

function showToast(message) {
  const toast = document.getElementById("siteToast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(window.__mirzaToastTimer);
  window.__mirzaToastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 3400);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function sanitizePlanCode(raw, fallback = "CUSTOM") {
  const clean = String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "_").slice(0, 32);
  return clean || fallback;
}

function sanitizePlanId(raw) {
  const clean = String(raw || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "_").slice(0, 64);
  return clean || `pack_${Date.now()}`;
}

function sanitizeCodeId(raw) {
  const clean = String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 32);
  return clean.length >= 4 ? clean : `MV${clean.padEnd(4, "9")}`;
}

function isOwnerAdminUser(user) {
  return Boolean(
    user &&
    user.email &&
    user.emailVerified === true &&
    user.email.trim().toLowerCase() === OWNER_EMAIL
  );
}

function applyLanguage(lang) {
  currentLang = lang === "bn" ? "bn" : "en";
  localStorage.setItem(STORAGE_LANG_KEY, currentLang);
  document.documentElement.lang = currentLang === "bn" ? "bn" : "en";

  document.querySelectorAll("[data-en][data-bn]").forEach((node) => {
    const text = node.getAttribute("data-" + currentLang);
    if (text !== null) node.textContent = text;
  });

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === currentLang);
  });

  renderPublicPricing();
  if (document.body.dataset.page === "admin") {
    renderAdminPacksList();
    renderAdminVouchersList();
    renderAdminRequestsList();
    renderAdminEntitlementsList();
  }
}

/* ========================= PUBLIC PRICING SYNC ========================= */
function renderPublicPricing() {
  const grid = document.getElementById("dynamicPricingGrid");
  if (!grid) return;

  const isBn = currentLang === "bn";
  const cfg = currentConfig || DEFAULT_CONFIG;
  const plans = effectivePlans().filter((p) => p.active !== false);

  grid.innerHTML = "";

  // 1. Free Starter Card
  const freeCard = el("div", "card pricing-card");
  const freeTop = el("div");
  freeTop.appendChild(el("span", "pill", isBn ? "স্টার্টার" : "STARTER"));
  const freeHeading = el("h3", "", isBn ? (cfg.freePlanTitleBn || "ফ্রি প্ল্যান") : (cfg.freePlanTitleEn || "Free Plan"));
  freeHeading.style.fontSize = "1.4rem";
  freeTop.appendChild(freeHeading);
  freeCard.appendChild(freeTop);

  const freePriceRow = el("div", "price-row");
  freePriceRow.appendChild(el("span", "price-main", isBn ? "৳০" : "৳0"));
  freePriceRow.appendChild(el("span", "price-alt", isBn ? "চিরদিন ফ্রি • কার্ড লাগবে না" : "Free forever • No card needed"));
  freeCard.appendChild(freePriceRow);

  const freeUl = el("ul", "check-list");
  const freeFeatureText = isBn ? (cfg.freeFeaturesBn || DEFAULT_FREE_FEATURES_BN) : (cfg.freeFeaturesEn || DEFAULT_FREE_FEATURES_EN);
  const freeLines = freeFeatureText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  if (freeLines.length === 0) {
    freeLines.push(
      isBn
        ? `${cfg.freeMaxCameras}টি ক্যামেরা • ${cfg.freeLiveMinutes} মি. লাইভ / ${cfg.freeMicMinutes} মি. মাইক`
        : `${cfg.freeMaxCameras} Camera(s) • ${cfg.freeLiveMinutes}m Live / ${cfg.freeMicMinutes}m Mic`
    );
  }
  freeLines.forEach((line) => {
    const li = el("li");
    li.appendChild(el("span", "check-ok", "✓"));
    li.appendChild(el("span", "", line));
    freeUl.appendChild(li);
  });
  freeCard.appendChild(freeUl);

  const freeBtn = el("a", "btn btn-outline", isBn ? "ফ্রি APK ডাউনলোড করুন" : "Download Free APK");
  freeBtn.href = "https://github.com/mdovivai467-web/mirzaviewer---site/releases/latest";
  freeBtn.target = "_blank";
  freeBtn.rel = "noopener";
  freeCard.appendChild(freeBtn);
  grid.appendChild(freeCard);

  // 2. Dynamic Premium Packs
  plans.forEach((plan) => {
    const card = el("div", `card pricing-card${plan.featured ? " featured" : ""}`);
    const top = el("div");
    const badgeText = (isBn ? plan.badgeBn : plan.badgeEn) || "";
    if (badgeText.trim()) {
      const badge = el("span", "badge-pro", badgeText);
      badge.style.marginBottom = "10px";
      top.appendChild(badge);
    }
    const h3 = el("h3", "", isBn ? (plan.nameBn || plan.nameEn) : (plan.nameEn || plan.nameBn));
    h3.style.fontSize = "1.4rem";
    top.appendChild(h3);
    card.appendChild(top);

    const priceRow = el("div", "price-row");
    priceRow.appendChild(el("span", "price-main", `৳${Number(plan.priceBdt || 0).toLocaleString("en-US")}`));
    priceRow.appendChild(el("span", "price-alt", `(${plan.priceUsd || "$1.99"})`));
    priceRow.appendChild(el("span", "price-alt", isBn ? (plan.periodBn || "") : (plan.periodEn || "")));
    card.appendChild(priceRow);

    const ul = el("ul", "check-list");
    const featText = isBn ? (plan.featuresBn || DEFAULT_PRO_FEATURES_BN) : (plan.featuresEn || DEFAULT_PRO_FEATURES_EN);
    featText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(0, 8).forEach((line) => {
      const li = el("li");
      li.appendChild(el("span", "check-ok", "✓"));
      li.appendChild(el("span", "", line));
      ul.appendChild(li);
    });
    card.appendChild(ul);

    const cta = el(
      "a",
      `btn ${plan.featured ? "btn-primary" : "btn-outline"}`,
      isBn ? "অ্যাপ থেকে অ্যাক্টিভেট করুন" : "Unlock in MirzaViewer App"
    );
    cta.href = "#download";
    card.appendChild(cta);
    grid.appendChild(card);
  });

  // 3. Update Comparison Table & Support Contact
  const tblFreeCams = document.getElementById("tblFreeCameras");
  const tblFreeLive = document.getElementById("tblFreeLive");
  const tblFreeMic = document.getElementById("tblFreeMic");
  if (tblFreeCams) tblFreeCams.textContent = isBn ? `সর্বোচ্চ ${cfg.freeMaxCameras}টি ক্যামেরা` : `Up to ${cfg.freeMaxCameras} Camera(s)`;
  if (tblFreeLive) tblFreeLive.textContent = isBn ? `${cfg.freeLiveMinutes} মিনিট প্রিভিউ` : `${cfg.freeLiveMinutes} min preview`;
  if (tblFreeMic) tblFreeMic.textContent = isBn ? `${cfg.freeMicMinutes} মিনিট প্রিভিউ` : `${cfg.freeMicMinutes} min preview`;

  const supportEmail = cfg.supportEmail || OWNER_EMAIL;
  const heroSup = document.getElementById("heroSupportEmailText");
  const footerSup = document.getElementById("footerSupportEmailLink");
  if (heroSup) heroSup.textContent = `Support: ${supportEmail}`;
  if (footerSup) {
    footerSup.textContent = supportEmail;
    footerSup.href = `mailto:${supportEmail}`;
  }

  // 4. Configured bKash / Nagad / Rocket Numbers
  const strip = document.getElementById("livePaymentStrip");
  if (strip) {
    const entries = [
      cfg.bkashNumber ? { label: "bKash", num: cfg.bkashNumber } : null,
      cfg.nagadNumber ? { label: "Nagad", num: cfg.nagadNumber } : null,
      cfg.rocketNumber ? { label: "Rocket", num: cfg.rocketNumber } : null
    ].filter(Boolean);

    if (entries.length === 0) {
      strip.classList.add("hidden");
    } else {
      strip.classList.remove("hidden");
      strip.innerHTML = "";
      const left = el("div");
      left.appendChild(el("strong", "", isBn ? "অফিসিয়াল পেমেন্ট নম্বর (কপি করতে ট্যাপ করুন)" : "Official Payment Numbers (Tap to Copy)"));
      strip.appendChild(left);

      const pills = el("div", "payment-pills");
      entries.forEach((item) => {
        const btn = el("button", "payment-pill", `${item.label}: ${item.num}`);
        btn.type = "button";
        btn.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(item.num);
            showToast(isBn ? `${item.label} নম্বর কপি হয়েছে: ${item.num}` : `Copied ${item.label}: ${item.num}`);
          } catch (_err) {
            showToast(`${item.label}: ${item.num}`);
          }
        });
        pills.appendChild(btn);
      });
      strip.appendChild(pills);
    }
  }
}

function attachPublicListeners() {
  onSnapshot(
    collection(db, "subscriptionPlans"),
    (snap) => {
      hasRemotePlans = true;
      remotePlans = snap.docs.map((d) => ({ ...d.data(), planId: d.data().planId || d.id }));
      renderPublicPricing();
      if (document.body.dataset.page === "admin") {
        renderAdminPacksList();
        populatePackSelects();
      }
    },
    (err) => {
      console.warn("Public plans listener:", err.message);
    }
  );

  onSnapshot(
    doc(db, "appConfig", "subscription"),
    (snap) => {
      if (snap.exists()) {
        currentConfig = { ...DEFAULT_CONFIG, ...snap.data() };
        renderPublicPricing();
        if (document.body.dataset.page === "admin") {
          fillConfigForm(currentConfig);
        }
      }
    },
    (err) => {
      console.warn("Public config listener:", err.message);
    }
  );
}

/* ========================= OWNER ADMIN CONSOLE ========================= */
function detachAdminListeners() {
  adminListeners.forEach((unsub) => {
    try {
      unsub();
    } catch (_e) {}
  });
  adminListeners = [];
}

function setApprovalModeUi(mode) {
  const isAuto = String(mode || "MANUAL").toUpperCase() === "AUTO";
  const manualBtn = document.getElementById("modeManualBtn");
  const autoBtn = document.getElementById("modeAutoBtn");
  if (manualBtn) manualBtn.classList.toggle("active", !isAuto);
  if (autoBtn) autoBtn.classList.toggle("active", isAuto);
}

function fillConfigForm(cfg) {
  setApprovalModeUi(cfg.approvalMode);
  const setVal = (id, val) => {
    const node = document.getElementById(id);
    if (node && document.activeElement !== node) node.value = val ?? "";
  };
  setVal("cfgMinTrxLen", cfg.autoApproveMinTrxLength ?? 6);
  setVal("cfgSupportEmail", cfg.supportEmail || OWNER_EMAIL);
  setVal("cfgBkash", cfg.bkashNumber || "");
  setVal("cfgNagad", cfg.nagadNumber || "");
  setVal("cfgRocket", cfg.rocketNumber || "");
  setVal("cfgFreeCams", cfg.freeMaxCameras ?? 1);
  setVal("cfgFreeLive", cfg.freeLiveMinutes ?? 15);
  setVal("cfgFreeMic", cfg.freeMicMinutes ?? 10);
  setVal("cfgFreeTitleEn", cfg.freePlanTitleEn || "Free Plan");
  setVal("cfgFreeTitleBn", cfg.freePlanTitleBn || "ফ্রি প্ল্যান");
  setVal("cfgFreeFeatEn", cfg.freeFeaturesEn || DEFAULT_FREE_FEATURES_EN);
  setVal("cfgFreeFeatBn", cfg.freeFeaturesBn || DEFAULT_FREE_FEATURES_BN);
}

function populatePackSelects() {
  const plans = effectivePlans();
  ["voucherPlanSelect", "directPlanSelect"].forEach((selectId) => {
    const select = document.getElementById(selectId);
    if (!select) return;
    const prev = select.value;
    select.innerHTML = "";
    plans.forEach((p) => {
      const opt = document.createElement("option");
      opt.value = p.planId;
      opt.textContent = `${p.nameEn} (${p.code} • ৳${p.priceBdt})`;
      select.appendChild(opt);
    });
    if (prev && plans.some((p) => p.planId === prev)) {
      select.value = prev;
    }
  });
}

function loadPackIntoForm(plan) {
  const isNew = !plan;
  document.getElementById("packPlanId").value = isNew ? "" : plan.planId;
  document.getElementById("packCode").value = isNew ? "WEEKLY_7D" : (plan.code || "CUSTOM");
  document.getElementById("packNameEn").value = isNew ? "Weekly Pro" : (plan.nameEn || "");
  document.getElementById("packNameBn").value = isNew ? "সাপ্তাহিক প্রো" : (plan.nameBn || "");
  document.getElementById("packPriceBdt").value = isNew ? 59 : Number(plan.priceBdt ?? 149);
  document.getElementById("packPriceUsd").value = isNew ? "$0.79" : (plan.priceUsd || "$1.99");
  document.getElementById("packDays").value = isNew ? 7 : Number(plan.durationDays ?? 30);
  document.getElementById("packPeriodEn").value = isNew ? "/ 7 days" : (plan.periodEn || "/ month");
  document.getElementById("packPeriodBn").value = isNew ? "/ ৭ দিন" : (plan.periodBn || "/ মাস");
  document.getElementById("packSortOrder").value = isNew ? (effectivePlans().length + 1) : Number(plan.sortOrder ?? 1);
  document.getElementById("packBadgeEn").value = isNew ? "NEW PACK" : (plan.badgeEn || "");
  document.getElementById("packBadgeBn").value = isNew ? "নতুন প্যাক" : (plan.badgeBn || "");
  document.getElementById("packFeaturesEn").value = isNew ? DEFAULT_PRO_FEATURES_EN : (plan.featuresEn || DEFAULT_PRO_FEATURES_EN);
  document.getElementById("packFeaturesBn").value = isNew ? DEFAULT_PRO_FEATURES_BN : (plan.featuresBn || DEFAULT_PRO_FEATURES_BN);
  document.getElementById("packActive").checked = isNew ? true : plan.active !== false;
  document.getElementById("packFeatured").checked = isNew ? false : Boolean(plan.featured);
}

function renderAdminPacksList() {
  const container = document.getElementById("adminPacksList");
  if (!container) return;
  const isBn = currentLang === "bn";
  const plans = effectivePlans();
  container.innerHTML = "";

  if (!hasRemotePlans || remotePlans.length === 0) {
    const notice = el("div", "badge-status warn", isBn
      ? "ক্লাউডে এখনো কাস্টম প্যাক সেভ করা হয়নি (ডিফল্ট প্যাক দেখাচ্ছে) — 'Seed Default Packs' বা 'Save Pack' চাপুন।"
      : "Showing built-in defaults — click 'Seed Default Packs' or edit & save any pack to store in cloud.");
    notice.style.padding = "10px 14px";
    notice.style.borderRadius = "12px";
    container.appendChild(notice);
  }

  plans.forEach((plan) => {
    const row = el("div", "admin-row-card");
    const info = el("div");
    const title = el("strong", "", `${isBn ? plan.nameBn : plan.nameEn} (${plan.code}) `);
    const status = el("span", `badge-status ${plan.active !== false ? "ok" : "warn"}`, plan.active !== false ? "ACTIVE" : "HIDDEN");
    title.appendChild(status);
    info.appendChild(title);

    const sub = el("div", "", `৳${plan.priceBdt} (${plan.priceUsd}) • ${plan.durationDays <= 0 ? "Lifetime" : `${plan.durationDays}d`} • ID: ${plan.planId}`);
    sub.style.color = "var(--text-muted)";
    sub.style.fontSize = "0.86rem";
    info.appendChild(sub);
    row.appendChild(info);

    const actions = el("div", "admin-row-actions");
    const editBtn = el("button", "btn btn-outline btn-sm", isBn ? "এডিট" : "Edit");
    editBtn.type = "button";
    editBtn.addEventListener("click", () => {
      loadPackIntoForm(plan);
      document.getElementById("packEditorForm")?.scrollIntoView({ behavior: "smooth" });
    });
    actions.appendChild(editBtn);

    if (hasRemotePlans && remotePlans.some((r) => r.planId === plan.planId)) {
      const delBtn = el("button", "btn btn-crimson btn-sm", isBn ? "মুছুন" : "Delete");
      delBtn.type = "button";
      delBtn.addEventListener("click", async () => {
        try {
          await deleteDoc(doc(db, "subscriptionPlans", plan.planId));
          showToast(`Deleted pack ${plan.planId}`);
        } catch (err) {
          showToast(err.message);
        }
      });
      actions.appendChild(delBtn);
    }

    row.appendChild(actions);
    container.appendChild(row);
  });
}

function renderAdminVouchersList() {
  const container = document.getElementById("adminVouchersList");
  if (!container) return;
  const isBn = currentLang === "bn";
  container.innerHTML = "";

  if (adminVouchers.length === 0) {
    container.appendChild(el("p", "", isBn ? "এখনো কোনো ভাউচার কোড তৈরি করা হয়নি।" : "No voucher codes created yet.")).style.color = "var(--text-muted)";
    return;
  }

  adminVouchers.forEach((v) => {
    const row = el("div", "admin-row-card");
    const info = el("div");
    const title = el("strong", "", `${v.code} • ${v.planName} `);
    title.appendChild(el("span", `badge-status ${v.active ? "ok" : "warn"}`, v.active ? "ACTIVE" : "PAUSED"));
    info.appendChild(title);

    const subText = `Uses: ${v.usedCount}/${v.maxUses} • ${v.durationDays <= 0 ? "Lifetime" : `${v.durationDays}d`}${v.note ? ` • ${v.note}` : ""}`;
    const sub = el("div", "", subText);
    sub.style.color = "var(--text-muted)";
    sub.style.fontSize = "0.86rem";
    info.appendChild(sub);
    row.appendChild(info);

    const actions = el("div", "admin-row-actions");
    const toggleBtn = el("button", "btn btn-outline btn-sm", v.active ? (isBn ? "বন্ধ" : "Pause") : (isBn ? "চালু" : "Enable"));
    toggleBtn.type = "button";
    toggleBtn.addEventListener("click", async () => {
      try {
        await updateDoc(doc(db, "activationCodes", v.code), {
          active: !v.active,
          updatedAt: serverTimestamp()
        });
        showToast(`${v.code} ${!v.active ? "enabled" : "paused"}`);
      } catch (err) {
        showToast(err.message);
      }
    });
    actions.appendChild(toggleBtn);

    const delBtn = el("button", "btn btn-crimson btn-sm", isBn ? "মুছুন" : "Delete");
    delBtn.type = "button";
    delBtn.addEventListener("click", async () => {
      try {
        await deleteDoc(doc(db, "activationCodes", v.code));
        showToast(`Deleted code ${v.code}`);
      } catch (err) {
        showToast(err.message);
      }
    });
    actions.appendChild(delBtn);

    row.appendChild(actions);
    container.appendChild(row);
  });
}

async function grantEntitlementToUser(targetUid, targetEmail, active, planCode, planName, durationDays, note) {
  const cleanUid = String(targetUid || "").trim();
  if (!cleanUid) throw new Error("Target UID is required");

  const resolvedTier = active ? "PREMIUM" : "FREE";
  const resolvedCode = active ? sanitizePlanCode(planCode, "MONTHLY") : "FREE";
  const resolvedDays = Math.max(0, Math.min(3650, parseInt(durationDays ?? 30, 10) || 0));
  const expiresAtEpochMs = (!active || resolvedCode === "LIFETIME" || resolvedDays <= 0)
    ? 0
    : Date.now() + resolvedDays * 86400000;

  const entRef = doc(db, "entitlements", cleanUid);
  const existing = await getDoc(entRef);
  if (existing.exists()) {
    const updates = {
      planTier: resolvedTier,
      planCycle: resolvedCode,
      active: Boolean(active),
      expiresAtEpochMs,
      activatedByEmail: OWNER_EMAIL,
      updatedAt: serverTimestamp()
    };
    if (planName) updates.planName = String(planName).slice(0, 80);
    if (targetEmail) updates.email = String(targetEmail).trim().slice(0, 160);
    if (note) updates.note = String(note).trim().slice(0, 240);
    await updateDoc(entRef, updates);
  } else {
    const payload = {
      userId: cleanUid,
      planTier: resolvedTier,
      planCycle: resolvedCode,
      active: Boolean(active),
      expiresAtEpochMs,
      activatedByEmail: OWNER_EMAIL,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    if (targetEmail && String(targetEmail).trim()) payload.email = String(targetEmail).trim().slice(0, 160);
    if (planName && String(planName).trim()) payload.planName = String(planName).trim().slice(0, 80);
    if (note && String(note).trim()) payload.note = String(note).trim().slice(0, 240);
    await setDoc(entRef, payload);
  }
}

async function reviewUpgradeRequest(req, approve, noteOverride) {
  const days = Number.isFinite(Number(req.durationDays))
    ? Number(req.durationDays)
    : (req.requestedCycle === "LIFETIME" ? 0 : req.requestedCycle === "YEARLY" ? 365 : 30);

  if (approve) {
    await grantEntitlementToUser(
      req.userId,
      req.userEmail,
      true,
      req.requestedCycle || "MONTHLY",
      req.planName || req.requestedCycle || "MONTHLY",
      days,
      noteOverride || `Approved ${req.paymentMethod} Trx: ${req.transactionId}`
    );
  }

  const reqUpdates = {
    status: approve ? "APPROVED" : "REJECTED",
    updatedAt: serverTimestamp()
  };
  const cleanNote = String(noteOverride || "").trim().slice(0, 200);
  if (cleanNote) reqUpdates.adminNote = cleanNote;
  await updateDoc(doc(db, "upgradeRequests", req.id), reqUpdates);
}

function maybeRunWebAutoApproval() {
  if (String(currentConfig.approvalMode).toUpperCase() !== "AUTO") return;
  const minLen = Math.max(3, Math.min(32, parseInt(currentConfig.autoApproveMinTrxLength ?? 6, 10) || 6));

  adminRequests
    .filter((r) => r.status === "PENDING" && String(r.transactionId || "").trim().length >= minLen && !autoApprovedSessionIds.has(r.id))
    .forEach(async (req) => {
      autoApprovedSessionIds.add(req.id);
      try {
        await reviewUpgradeRequest(req, true, "Auto-approved (Web AUTO mode)");
        showToast(`Auto-approved ${req.userEmail || req.userId}`);
      } catch (err) {
        autoApprovedSessionIds.delete(req.id);
        console.warn("Web auto-approve failed:", err.message);
      }
    });
}

function renderAdminRequestsList() {
  const container = document.getElementById("adminRequestsList");
  const summary = document.getElementById("adminPendingSummary");
  if (!container) return;
  const isBn = currentLang === "bn";
  const pendingCount = adminRequests.filter((r) => r.status === "PENDING").length;
  if (summary) {
    summary.textContent = isBn
      ? `${pendingCount}টি পেন্ডিং রিকোয়েস্ট রয়েছে (${currentConfig.approvalMode} মোড)`
      : `${pendingCount} Pending Request(s) • Current mode: ${currentConfig.approvalMode}`;
  }

  container.innerHTML = "";
  if (adminRequests.length === 0) {
    container.appendChild(el("p", "", isBn ? "এখনো কোনো পেমেন্ট রিকোয়েস্ট আসেনি।" : "No payment requests yet.")).style.color = "var(--text-muted)";
    return;
  }

  adminRequests.forEach((req) => {
    const row = el("div", "admin-row-card");
    const info = el("div");
    const title = el("strong", "", `${req.userDisplayName || "User"} (${req.userEmail || req.userId}) `);
    const badgeClass = req.status === "APPROVED" ? "ok" : req.status === "REJECTED" ? "danger" : "warn";
    title.appendChild(el("span", `badge-status ${badgeClass}`, req.status));
    info.appendChild(title);

    const line1 = el("div", "", `${req.planName || req.requestedCycle} • ${req.paymentMethod} • Trx: ${req.transactionId}${req.senderPhone ? ` • ${req.senderPhone}` : ""}`);
    line1.style.color = "var(--text-muted)";
    line1.style.fontSize = "0.86rem";
    info.appendChild(line1);

    const line2 = el("div", "", `UID: ${req.userId}`);
    line2.style.color = "var(--text-muted)";
    line2.style.fontSize = "0.8rem";
    info.appendChild(line2);
    row.appendChild(info);

    if (req.status === "PENDING") {
      const actions = el("div", "admin-row-actions");
      const approveBtn = el("button", "btn btn-emerald btn-sm", isBn ? "অ্যাপ্রুভ" : "Approve");
      approveBtn.type = "button";
      approveBtn.addEventListener("click", async () => {
        try {
          await reviewUpgradeRequest(req, true);
          showToast(`Approved ${req.userEmail || req.userId}`);
        } catch (err) {
          showToast(err.message);
        }
      });
      actions.appendChild(approveBtn);

      const rejectBtn = el("button", "btn btn-crimson btn-sm", isBn ? "রিজেক্ট" : "Reject");
      rejectBtn.type = "button";
      rejectBtn.addEventListener("click", async () => {
        try {
          await reviewUpgradeRequest(req, false, "Verification failed");
          showToast(`Rejected request ${req.id}`);
        } catch (err) {
          showToast(err.message);
        }
      });
      actions.appendChild(rejectBtn);
      row.appendChild(actions);
    }

    container.appendChild(row);
  });
}

function renderAdminEntitlementsList() {
  const container = document.getElementById("adminEntitlementsList");
  if (!container) return;
  const isBn = currentLang === "bn";
  container.innerHTML = "";

  if (adminEntitlements.length === 0) {
    container.appendChild(el("p", "", isBn ? "এখনো কোনো ইউজার প্ল্যান তালিকা নেই।" : "No provisioned user entitlements yet.")).style.color = "var(--text-muted)";
    return;
  }

  adminEntitlements.forEach((ent) => {
    const row = el("div", "admin-row-card");
    const info = el("div");
    const title = el("strong", "", `${ent.email || ent.userId} `);
    title.appendChild(el("span", `badge-status ${ent.active ? "ok" : "warn"}`, ent.active ? "PRO ACTIVE" : "FREE"));
    info.appendChild(title);

    const sub = el("div", "", `${ent.planTier} (${ent.planName || ent.planCycle}) • UID: ${ent.userId}`);
    sub.style.color = "var(--text-muted)";
    sub.style.fontSize = "0.84rem";
    info.appendChild(sub);
    row.appendChild(info);

    if (ent.active) {
      const actions = el("div", "admin-row-actions");
      const revokeBtn = el("button", "btn btn-crimson btn-sm", isBn ? "বাতিল" : "Revoke");
      revokeBtn.type = "button";
      revokeBtn.addEventListener("click", async () => {
        try {
          await grantEntitlementToUser(ent.userId, ent.email, false, "FREE", "Free Plan", 0, "Revoked by Owner");
          showToast(`Revoked ${ent.email || ent.userId}`);
        } catch (err) {
          showToast(err.message);
        }
      });
      actions.appendChild(revokeBtn);
      row.appendChild(actions);
    }

    container.appendChild(row);
  });
}

function startAdminDashboardStreams() {
  detachAdminListeners();

  adminListeners.push(
    onSnapshot(collection(db, "upgradeRequests"), (snap) => {
      const rank = { PENDING: 0, APPROVED: 1, REJECTED: 2 };
      adminRequests = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (rank[a.status] ?? 3) - (rank[b.status] ?? 3) || ((b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
      renderAdminRequestsList();
      maybeRunWebAutoApproval();
    })
  );

  adminListeners.push(
    onSnapshot(collection(db, "activationCodes"), (snap) => {
      adminVouchers = snap.docs
        .map((d) => ({ ...d.data(), code: d.data().code || d.id }))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      renderAdminVouchersList();
    })
  );

  adminListeners.push(
    onSnapshot(collection(db, "entitlements"), (snap) => {
      adminEntitlements = snap.docs
        .map((d) => ({ ...d.data(), userId: d.data().userId || d.id }))
        .sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));
      renderAdminEntitlementsList();
    })
  );
}

function bindAdminPageEvents() {
  const loginBtn = document.getElementById("adminGoogleLoginBtn");
  const deniedSignOutBtn = document.getElementById("adminDeniedSignOutBtn");
  const logoutBtn = document.getElementById("adminLogoutBtn");
  const authErrorBox = document.getElementById("adminAuthError");
  const authGate = document.getElementById("adminAuthGate");
  const dashboard = document.getElementById("adminDashboard");
  const emailLabel = document.getElementById("adminSignedInEmail");

  if (loginBtn) {
    loginBtn.addEventListener("click", async () => {
      authErrorBox?.classList.add("hidden");
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      try {
        await signInWithPopup(auth, provider);
      } catch (err) {
        if (authErrorBox) {
          authErrorBox.classList.remove("hidden");
          if (err.code === "auth/unauthorized-domain") {
            authErrorBox.textContent = "Domain not authorized yet in Firebase Auth! Add mdovivai467-web.github.io in Firebase Console → Authentication → Settings → Authorized domains.";
          } else {
            authErrorBox.textContent = err.message || "Google Sign-In failed.";
          }
        }
      }
    });
  }

  const doSignOut = async () => {
    detachAdminListeners();
    await signOut(auth);
  };
  deniedSignOutBtn?.addEventListener("click", doSignOut);
  logoutBtn?.addEventListener("click", doSignOut);

  let selectedApprovalMode = "MANUAL";
  document.getElementById("modeManualBtn")?.addEventListener("click", () => {
    selectedApprovalMode = "MANUAL";
    setApprovalModeUi("MANUAL");
  });
  document.getElementById("modeAutoBtn")?.addEventListener("click", () => {
    selectedApprovalMode = "AUTO";
    setApprovalModeUi("AUTO");
  });

  onAuthStateChanged(auth, (user) => {
    if (!user) {
      detachAdminListeners();
      authGate?.classList.remove("hidden");
      dashboard?.classList.add("hidden");
      deniedSignOutBtn?.classList.add("hidden");
      return;
    }

    if (!isOwnerAdminUser(user)) {
      detachAdminListeners();
      authGate?.classList.remove("hidden");
      dashboard?.classList.add("hidden");
      deniedSignOutBtn?.classList.remove("hidden");
      if (authErrorBox) {
        authErrorBox.classList.remove("hidden");
        authErrorBox.textContent = `Access denied for ${user.email || user.uid}. Only verified owner ${OWNER_EMAIL} is allowed.`;
      }
      return;
    }

    authErrorBox?.classList.add("hidden");
    authGate?.classList.add("hidden");
    dashboard?.classList.remove("hidden");
    if (emailLabel) emailLabel.textContent = user.email;

    selectedApprovalMode = currentConfig.approvalMode || "MANUAL";
    fillConfigForm(currentConfig);
    populatePackSelects();
    renderAdminPacksList();
    startAdminDashboardStreams();
  });

  // Config Save
  document.getElementById("configForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const isAuto = document.getElementById("modeAutoBtn")?.classList.contains("active");
    const minLen = Math.max(3, Math.min(32, parseInt(document.getElementById("cfgMinTrxLen").value || "6", 10) || 6));
    const freeCams = Math.max(1, Math.min(10, parseInt(document.getElementById("cfgFreeCams").value || "1", 10) || 1));
    const freeLive = Math.max(1, Math.min(240, parseInt(document.getElementById("cfgFreeLive").value || "15", 10) || 15));
    const freeMic = Math.max(1, Math.min(240, parseInt(document.getElementById("cfgFreeMic").value || "10", 10) || 10));

    const data = {
      configId: "subscription",
      approvalMode: isAuto ? "AUTO" : "MANUAL",
      autoApproveMinTrxLength: minLen,
      bkashNumber: document.getElementById("cfgBkash").value.trim().slice(0, 32),
      nagadNumber: document.getElementById("cfgNagad").value.trim().slice(0, 32),
      rocketNumber: document.getElementById("cfgRocket").value.trim().slice(0, 32),
      supportEmail: (document.getElementById("cfgSupportEmail").value.trim() || OWNER_EMAIL).slice(0, 160),
      freeMaxCameras: freeCams,
      freeLiveMinutes: freeLive,
      freeMicMinutes: freeMic,
      freePlanTitleEn: (document.getElementById("cfgFreeTitleEn").value.trim() || "Free Plan").slice(0, 60),
      freePlanTitleBn: (document.getElementById("cfgFreeTitleBn").value.trim() || "ফ্রি প্ল্যান").slice(0, 60),
      freeFeaturesEn: document.getElementById("cfgFreeFeatEn").value.trim().slice(0, 1200),
      freeFeaturesBn: document.getElementById("cfgFreeFeatBn").value.trim().slice(0, 1200),
      updatedByEmail: OWNER_EMAIL,
      updatedAt: serverTimestamp()
    };

    try {
      const ref = doc(db, "appConfig", "subscription");
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, data);
      } else {
        await setDoc(ref, { ...data, createdAt: serverTimestamp() });
      }
      showToast(`Settings saved (${data.approvalMode} mode)`);
    } catch (err) {
      showToast(err.message);
    }
  });

  // Pack Editor
  document.getElementById("newPackBtn")?.addEventListener("click", () => {
    loadPackIntoForm(null);
    document.getElementById("packEditorForm")?.scrollIntoView({ behavior: "smooth" });
  });

  document.getElementById("resetPackFormBtn")?.addEventListener("click", () => {
    loadPackIntoForm(null);
  });

  document.getElementById("seedDefaultsBtn")?.addEventListener("click", async () => {
    try {
      for (const plan of DEFAULT_PLANS) {
        const ref = doc(db, "subscriptionPlans", plan.planId);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const { planId: _omit, ...updatable } = plan;
          await updateDoc(ref, { ...updatable, updatedAt: serverTimestamp() });
        } else {
          await setDoc(ref, { ...plan, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        }
      }
      showToast("Synced Monthly / Yearly / Lifetime defaults to cloud");
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("packEditorForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const rawId = document.getElementById("packPlanId").value.trim();
    const planId = sanitizePlanId(rawId || `pack_${Date.now()}`);
    const days = Math.max(0, Math.min(3650, parseInt(document.getElementById("packDays").value || "30", 10) || 0));
    const priceBdt = Math.max(0, Math.min(1000000, parseInt(document.getElementById("packPriceBdt").value || "149", 10) || 0));
    const sortOrder = Math.max(0, Math.min(1000, parseInt(document.getElementById("packSortOrder").value || "1", 10) || 1));
    const nameEn = (document.getElementById("packNameEn").value.trim() || "Premium Pack").slice(0, 60);
    const nameBn = (document.getElementById("packNameBn").value.trim() || nameEn).slice(0, 60);

    const fields = {
      code: sanitizePlanCode(document.getElementById("packCode").value, "CUSTOM"),
      nameEn,
      nameBn,
      badgeEn: document.getElementById("packBadgeEn").value.trim().slice(0, 40),
      badgeBn: document.getElementById("packBadgeBn").value.trim().slice(0, 40),
      durationDays: days,
      priceBdt,
      priceUsd: (document.getElementById("packPriceUsd").value.trim() || "$1.99").slice(0, 24),
      periodEn: (document.getElementById("packPeriodEn").value.trim() || (days <= 0 ? "one-time" : `/ ${days} days`)).slice(0, 40),
      periodBn: (document.getElementById("packPeriodBn").value.trim() || (days <= 0 ? "এককালীন" : `/ ${days} দিন`)).slice(0, 40),
      featuresEn: document.getElementById("packFeaturesEn").value.trim().slice(0, 1200),
      featuresBn: document.getElementById("packFeaturesBn").value.trim().slice(0, 1200),
      featured: Boolean(document.getElementById("packFeatured").checked),
      active: Boolean(document.getElementById("packActive").checked),
      sortOrder,
      updatedAt: serverTimestamp()
    };

    try {
      const ref = doc(db, "subscriptionPlans", planId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, fields);
      } else {
        await setDoc(ref, { planId, ...fields, createdAt: serverTimestamp() });
      }
      showToast(`Saved pack: ${nameEn} (৳${priceBdt})`);
      loadPackIntoForm(null);
    } catch (err) {
      showToast(err.message);
    }
  });

  // Voucher Creator
  document.getElementById("voucherForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const plans = effectivePlans();
    const selectedId = document.getElementById("voucherPlanSelect").value;
    const chosen = plans.find((p) => p.planId === selectedId) || plans[0];
    if (!chosen) return;

    const rawCode = document.getElementById("voucherCode").value.trim();
    const code = sanitizeCodeId(rawCode || `MV${chosen.code.slice(0, 3)}${Math.floor(1000 + Math.random() * 9000)}`);
    const maxUses = Math.max(1, Math.min(10000, parseInt(document.getElementById("voucherMaxUses").value || "1", 10) || 1));
    const note = document.getElementById("voucherNote").value.trim().slice(0, 160);

    const docData = {
      code,
      planCode: sanitizePlanCode(chosen.code, "MONTHLY"),
      planName: String(chosen.nameEn || chosen.code).slice(0, 60),
      durationDays: Math.max(0, Math.min(3650, parseInt(chosen.durationDays ?? 30, 10) || 0)),
      maxUses,
      usedCount: 0,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    if (note) docData.note = note;

    try {
      await setDoc(doc(db, "activationCodes", code), docData);
      document.getElementById("voucherCode").value = "";
      document.getElementById("voucherNote").value = "";
      showToast(`Created voucher code: ${code}`);
    } catch (err) {
      showToast(err.message);
    }
  });

  // Direct UID Grant / Revoke
  document.getElementById("directUidForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const uid = document.getElementById("directUid").value.trim();
    const email = document.getElementById("directEmail").value.trim();
    const note = document.getElementById("directNote").value.trim();
    const plans = effectivePlans();
    const chosen = plans.find((p) => p.planId === document.getElementById("directPlanSelect").value) || plans[0];
    if (!uid || !chosen) return;

    try {
      await grantEntitlementToUser(uid, email, true, chosen.code, chosen.nameEn, chosen.durationDays, note || "Activated via Web Admin");
      showToast(`Activated ${chosen.nameEn} for ${uid}`);
      document.getElementById("directUid").value = "";
      document.getElementById("directEmail").value = "";
      document.getElementById("directNote").value = "";
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("directRevokeBtn")?.addEventListener("click", async () => {
    const uid = document.getElementById("directUid").value.trim();
    const email = document.getElementById("directEmail").value.trim();
    if (!uid) {
      showToast("Enter Target User UID first");
      return;
    }
    try {
      await grantEntitlementToUser(uid, email, false, "FREE", "Free Plan", 0, "Revoked via Web Admin");
      showToast(`Reverted ${uid} to Free`);
    } catch (err) {
      showToast(err.message);
    }
  });
}

/* ========================= SHARED INIT ========================= */
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyLanguage(btn.dataset.lang));
  });

  const menuBtn = document.getElementById("mobileMenuBtn");
  const navLinks = document.getElementById("navLinks");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => navLinks.classList.toggle("open"));
    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => navLinks.classList.remove("open"));
    });
  }

  document.querySelectorAll(".faq-q").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      if (item) item.classList.toggle("open");
    });
  });

  const copySupportBtn = document.getElementById("copySupportEmailBtn");
  if (copySupportBtn) {
    copySupportBtn.addEventListener("click", async () => {
      const email = currentConfig.supportEmail || OWNER_EMAIL;
      try {
        await navigator.clipboard.writeText(email);
        showToast(currentLang === "bn" ? `সাপোর্ট ইমেইল কপি হয়েছে: ${email}` : `Copied support email: ${email}`);
      } catch (_err) {
        showToast(email);
      }
    });
  }

  document.querySelectorAll("[data-apk-download]").forEach((btn) => {
    btn.addEventListener("click", () => {
      showToast(
        currentLang === "bn"
          ? "GitHub Releases থেকে সর্বশেষ MirzaViewer APK ডাউনলোড পেজ খোলা হচ্ছে..."
          : "Opening latest MirzaViewer APK release on GitHub..."
      );
    });
  });

  applyLanguage(currentLang);
  attachPublicListeners();
  if (document.body.dataset.page === "admin") {
    loadPackIntoForm(null);
    bindAdminPageEvents();
  }
});
