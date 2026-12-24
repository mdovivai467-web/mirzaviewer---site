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
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch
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
const STORAGE_THEME_KEY = "mirza_site_theme";
let currentLang = localStorage.getItem(STORAGE_LANG_KEY) === "bn" ? "bn" : "en";
let currentTheme = localStorage.getItem(STORAGE_THEME_KEY) === "light" ? "light" : "dark";
let currentUser = null;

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
  bkashMerchantUrl: "",
  nagadMerchantUrl: "",
  supportEmail: "",
  freeMaxCameras: 1,
  freeLiveMinutes: 15,
  freeMicMinutes: 10,
  freePlanTitleEn: "Free Plan",
  freePlanTitleBn: "ফ্রি প্ল্যান",
  freeFeaturesEn: DEFAULT_FREE_FEATURES_EN,
  freeFeaturesBn: DEFAULT_FREE_FEATURES_BN
};

const BDT_PER_USD = 120;

const APP_FEATURE_CATALOG = [
  { id: "unlimited_cameras", en: "Unlimited Paired Cameras across devices", bn: "আনলিমিটেড ক্যামেরা ফোন পেয়ারিং", kw: "camera unlimited pairing device multi" },
  { id: "live_video_247", en: "24/7 Uninterrupted Live Video Streaming", bn: "২৪/৭ নিরবচ্ছিন্ন লাইভ ভিডিও স্ট্রিমিং", kw: "live video 24/7 stream cctv watch" },
  { id: "always_on_mic", en: "24/7 Always-On Live Microphone Audio", bn: "২৪/৭ Always-On মাইক্রোফোন অডিও", kw: "mic microphone audio sound listen always on" },
  { id: "hd_1080p", en: "Crisp 720p HD & 1080p Full HD Video", bn: "পরিষ্কার 720p HD ও 1080p ফুল HD ভিডিও", kw: "hd 720p 1080p full hd quality resolution" },
  { id: "live_screen", en: "Real-Time Live Screen Mirroring", bn: "লাইভ স্ক্রিন মিররিং (রিয়েল-টাইম)", kw: "screen mirroring live cast display" },
  { id: "remote_touch", en: "Remote Touch & App Accessibility Control", bn: "রিমোট টাচ ও অ্যাপ কন্ট্রোল", kw: "remote touch control accessibility tap swipe" },
  { id: "talkback", en: "Two-Way Talkback Voice Intercom", bn: "টু-ওয়ে টকব্যাক (কথা বলা ও শোনা)", kw: "talkback voice speak intercom two way" },
  { id: "torch_zoom", en: "Remote Camera Flashlight & Digital Zoom", bn: "রিমোট ফ্ল্যাশলাইট ও ক্যামেরা জুম", kw: "torch flash flashlight zoom camera" },
  { id: "lens_switch", en: "Instant Front / Back Lens Switch", bn: "ফ্রন্ট ও ব্যাক ক্যামেরা সুইচ", kw: "front back lens switch flip camera" },
  { id: "motion_alerts", en: "Motion Detection & Auto Video Clips", bn: "মোশন ডিটেকশন ও অটো ভিডিও ক্লিপ", kw: "motion alert detection auto clip recording" },
  { id: "media_autosync", en: "Remote Photos & Videos Gallery Auto-Sync", bn: "রিমোট ছবি ও ভিডিও গ্যালারি অটো-সিঙ্ক", kw: "photo video gallery sync backup media files" },
  { id: "google_photos", en: "Direct Google Photos Auto-Upload", bn: "সরাসরি Google Photos অটো-আপলোড", kw: "google photos upload cloud backup" },
  { id: "special_lock_brightness", en: "Remote Screen Lock, Brightness & Sound Control", bn: "রিমোট স্ক্রিন লক, ব্রাইটনেস ও সাউন্ড কন্ট্রোল", kw: "special access lock screen brightness volume sound" },
  { id: "remote_notifications", en: "Real-Time Remote App Notifications", bn: "রিমোট অ্যাপ নোটিফিকেশন ফরওয়ার্ড", kw: "notification alert message forward" },
  { id: "cloud_recordings", en: "Cloud Recordings & Event History", bn: "ক্লাউড রেকর্ডিং ও ইভেন্ট হিস্ট্রি", kw: "recording history event cloud playback" },
  { id: "multi_viewer_grants", en: "Multi-Viewer Access & Priority Support", bn: "মাল্টি-ভিউয়ার অ্যাক্সেস ও প্রায়োরিটি সাপোর্ট", kw: "viewer grant share family support" }
];

let remotePlans = [];
let hasRemotePlans = false;
let currentConfig = { ...DEFAULT_CONFIG };
let userEntitlement = null;
let userRequests = [];
let userListeners = [];
let adminRequests = [];
let adminVouchers = [];
let adminEntitlements = [];
let adminUsers = [];
let adminUsersLoadError = false;
let adminListeners = [];
let autoApprovedSessionIds = new Set();
const STORAGE_ADMIN_TAB_KEY = "mirza_admin_active_tab";

function effectivePlans() {
  const list = hasRemotePlans && remotePlans.length > 0 ? remotePlans : DEFAULT_PLANS;
  return [...list].sort((a, b) => (a.sortOrder ?? 1) - (b.sortOrder ?? 1) || (a.priceBdt ?? 0) - (b.priceBdt ?? 0));
}

function bdtToUsdFormatted(bdt) {
  const safe = Math.max(0, Number(bdt) || 0);
  if (safe === 0) return "$0.00";
  return `$${(safe / BDT_PER_USD).toFixed(2)}`;
}

function calculateOfferBdt(mainBdt, discountPct) {
  const safeMain = Math.max(0, Math.min(1000000, Math.round(Number(mainBdt) || 0)));
  const safePct = Math.max(0, Math.min(95, Math.round(Number(discountPct) || 0)));
  if (safeMain <= 0 || safePct <= 0) return safeMain;
  return Math.max(0, Math.round((safeMain * (100 - safePct)) / 100));
}

function planOriginalBdt(plan) {
  const orig = Number(plan?.originalPriceBdt || 0);
  const price = Number(plan?.priceBdt || 0);
  return orig > price ? orig : 0;
}

function planDiscountPct(plan) {
  const orig = planOriginalBdt(plan);
  const price = Number(plan?.priceBdt || 0);
  if (orig <= price) return 0;
  const pct = Number(plan?.discountPercent || 0);
  if (pct >= 1 && pct <= 95) return pct;
  return Math.max(1, Math.min(95, Math.round(((orig - price) * 100) / orig)));
}

function sanitizedMerchantUrl(raw) {
  const clean = String(raw || "").trim().slice(0, 300);
  return /^https:\/\//i.test(clean) ? clean : "";
}

function normalizeBdPhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.startsWith("8801") && digits.length === 13) return digits.slice(2);
  if (digits.startsWith("01") && digits.length === 11) return digits;
  return digits;
}

function isValidBdPhone(raw, ownerNumbers = []) {
  const phone = normalizeBdPhone(raw);
  if (!/^01[3-9]\d{8}$/.test(phone)) return false;
  const tail = phone.slice(3);
  if (new Set(tail.split("")).size <= 2) return false;
  if (phone.endsWith("12345678") || phone.endsWith("87654321") || phone.endsWith("123456789")) return false;
  const normalizedOwners = ownerNumbers.map(normalizeBdPhone).filter(Boolean);
  if (normalizedOwners.includes(phone)) return false;
  return true;
}

function hasRepeatingOrSequentialPattern(trx) {
  if (new Set(trx.split("")).size <= 3) return true;
  if (/(.)\1{3,}/.test(trx)) return true;
  const blocked = ["TEST", "FAKE", "RANDOM", "DEMO", "SAMPLE", "ADMIN", "FREE", "QWERTY", "ASDF", "NULL", "NONE", "XXXX", "0000", "1111"];
  if (blocked.some((w) => trx.includes(w))) return true;
  const seqs = ["0123456789", "9876543210", "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "ZYXWVUTSRQPONMLKJIHGFEDCBA"];
  for (let i = 0; i <= trx.length - 6; i++) {
    const slice = trx.slice(i, i + 6);
    if (seqs.some((s) => s.includes(slice))) return true;
  }
  return false;
}

function validatePaymentSubmission({ method, trxId, senderPhone, minTrxLength = 6, ownerNumbers = [], existingTrxSet = new Set() }) {
  const m = String(method || "BKASH").trim().toUpperCase();
  const phone = normalizeBdPhone(senderPhone);
  const trx = String(trxId || "").trim().toUpperCase().replace(/\s+/g, "");
  const reqMin = Math.max(6, Math.min(32, parseInt(minTrxLength, 10) || 6));

  if (["BKASH", "NAGAD", "ROCKET"].includes(m)) {
    if (!isValidBdPhone(phone, ownerNumbers)) {
      return {
        isValid: false,
        phone,
        trx,
        reasonEn: "Invalid or dummy BD sender number (enter real 11-digit 013-019 number)",
        reasonBn: "সঠিক ১১ ডিজিটের বাংলাদেশি সেন্ডার নম্বর (013-019) দিন (ভুয়া/নিজের নম্বর গ্রহণযোগ্য নয়)"
      };
    }
  }

  if (trx.length < reqMin || !/^[A-Z0-9]+$/.test(trx)) {
    return {
      isValid: false,
      phone,
      trx,
      reasonEn: `TrxID must be at least ${reqMin} letters/digits with no spaces`,
      reasonBn: `TrxID কমপক্ষে ${reqMin} অক্ষরের (ইংরেজি অক্ষর ও সংখ্যা) হতে হবে`
    };
  }

  if (phone && (trx === phone || trx.includes(phone))) {
    return {
      isValid: false,
      phone,
      trx,
      reasonEn: "TrxID cannot be your phone number",
      reasonBn: "ফোন নম্বর TrxID হিসেবে দেওয়া যাবে না"
    };
  }

  if (hasRepeatingOrSequentialPattern(trx)) {
    return {
      isValid: false,
      phone,
      trx,
      reasonEn: "Fake or repeating/sequential TrxID detected",
      reasonBn: "ভুয়া বা আনুমানিক TrxID গ্রহণযোগ্য নয়"
    };
  }

  const letters = (trx.match(/[A-Z]/g) || []).length;
  const digits = (trx.match(/[0-9]/g) || []).length;

  if (m === "BKASH" && (trx.length < 8 || trx.length > 12 || letters < 2 || digits < 2)) {
    return {
      isValid: false,
      phone,
      trx,
      reasonEn: "Invalid bKash TrxID (8-12 chars with both letters & digits, e.g. BL9K38XP12)",
      reasonBn: "সঠিক bKash TrxID দিন (৮-১২ অক্ষরের অক্ষর ও সংখ্যা মিশ্রিত, যেমন BL9K38XP12)"
    };
  }
  if (m === "NAGAD" && (trx.length < 8 || trx.length > 14 || digits < 2)) {
    return {
      isValid: false,
      phone,
      trx,
      reasonEn: "Invalid Nagad TrxID (must be 8-14 chars with digits)",
      reasonBn: "সঠিক Nagad TrxID দিন (৮-১৪ অক্ষরের হতে হবে)"
    };
  }
  if (m === "ROCKET" && (trx.length < 8 || trx.length > 16 || digits < 4)) {
    return {
      isValid: false,
      phone,
      trx,
      reasonEn: "Invalid Rocket TrxID (must be 8-16 chars with digits)",
      reasonBn: "সঠিক Rocket TrxID দিন (৮-১৬ অক্ষরের হতে হবে)"
    };
  }

  if (existingTrxSet.has(trx)) {
    return {
      isValid: false,
      phone,
      trx,
      reasonEn: "Duplicate TrxID already used",
      reasonBn: "এই TrxID আগেই ব্যবহার করা হয়েছে"
    };
  }

  return {
    isValid: true,
    phone,
    trx,
    reasonEn: "Verified format & unique TrxID",
    reasonBn: "সঠিক নম্বর ও ইউনিক TrxID যাচাই সম্পন্ন"
  };
}

function setFormFeedback(elementId, success, text) {
  const box = document.getElementById(elementId);
  if (!box) return;
  if (!text) {
    box.classList.add("hidden");
    box.textContent = "";
    return;
  }
  box.className = `form-feedback ${success ? "ok" : "err"}`;
  box.textContent = text;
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
  return clean;
}

function isOwnerAdminUser(user) {
  return Boolean(
    user &&
    user.email &&
    user.emailVerified === true &&
    user.email.trim().toLowerCase() === OWNER_EMAIL
  );
}

/* ========================= THEME & LANGUAGE ========================= */
function applyTheme(theme) {
  currentTheme = theme === "light" ? "light" : "dark";
  localStorage.setItem(STORAGE_THEME_KEY, currentTheme);
  document.documentElement.setAttribute("data-theme", currentTheme);

  const btn = document.getElementById("themeToggleBtn");
  if (btn) {
    btn.textContent = currentTheme === "light" ? "🌙" : "☀️";
    btn.title = currentTheme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode";
    btn.setAttribute("aria-label", btn.title);
  }
}

function updateTopNavAuthUi(user) {
  const isBn = currentLang === "bn";
  const topLoginBtn = document.getElementById("topLoginBtn");
  const navLinks = document.getElementById("navLinks");

  if (topLoginBtn) {
    if (!user) {
      topLoginBtn.textContent = isBn ? "লগইন" : "Login";
      topLoginBtn.classList.add("btn-primary");
      topLoginBtn.classList.remove("btn-outline");
    } else {
      const label = (user.displayName || user.email || "Account").split(" ")[0].slice(0, 14);
      topLoginBtn.textContent = label;
      topLoginBtn.classList.remove("btn-primary");
      topLoginBtn.classList.add("btn-outline");
    }
  }

  // Strictly show Admin Panel nav link ONLY when verified owner is signed in
  if (navLinks) {
    let adminNav = document.getElementById("navAdminLink");
    if (isOwnerAdminUser(user)) {
      if (!adminNav) {
        adminNav = document.createElement("a");
        adminNav.id = "navAdminLink";
        adminNav.href = "admin.html";
        adminNav.className = "nav-admin-link";
        if (document.body.dataset.page === "admin") {
          adminNav.classList.add("active-link");
        }
        adminNav.setAttribute("data-en", "Admin Panel");
        adminNav.setAttribute("data-bn", "অ্যাডমিন প্যানেল");
        navLinks.appendChild(adminNav);
      }
      adminNav.textContent = isBn ? "অ্যাডমিন প্যানেল" : "Admin Panel";
    } else if (adminNav) {
      adminNav.remove();
    }
  }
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

  updateTopNavAuthUi(currentUser);
  renderPublicPricing();

  if (document.body.dataset.page === "account") {
    populateAccountPlanSelect();
    renderAccountStatus();
    renderUserRequestsList();
    updateMerchantPayCta();
  }
  if (document.body.dataset.page === "admin") {
    renderAdminPacksList();
    renderPackFeatureChips();
    renderAdminVouchersList();
    renderAdminRequestsList();
    renderAdminEntitlementsList();
    renderAdminUserDirectories();
    updateAdminNavCounts();
  }
}

/* ========================= PUBLIC PRICING SYNC ========================= */
function renderPublicPricing() {
  const isBn = currentLang === "bn";
  const cfg = currentConfig || DEFAULT_CONFIG;

  const grid = document.getElementById("dynamicPricingGrid");
  if (grid) {
    const plans = effectivePlans().filter((p) => p.active !== false);
    grid.innerHTML = "";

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
    freeBtn.href = "download.html";
    freeCard.appendChild(freeBtn);
    grid.appendChild(freeCard);

    plans.forEach((plan) => {
      const card = el("div", `card pricing-card${plan.featured ? " featured" : ""}`);
      const top = el("div");
      const badgeRow = el("div");
      badgeRow.style.display = "flex";
      badgeRow.style.flexWrap = "wrap";
      badgeRow.style.gap = "6px";
      badgeRow.style.marginBottom = "10px";

      const badgeText = (isBn ? plan.badgeBn : plan.badgeEn) || "";
      if (badgeText.trim()) {
        badgeRow.appendChild(el("span", "badge-pro", badgeText));
      }
      const discPct = planDiscountPct(plan);
      if (discPct > 0) {
        badgeRow.appendChild(el("span", "discount-badge", isBn ? `${discPct}% ছাড়` : `${discPct}% OFF`));
      }
      if (badgeRow.childNodes.length > 0) {
        top.appendChild(badgeRow);
      }

      const h3 = el("h3", "", isBn ? (plan.nameBn || plan.nameEn) : (plan.nameEn || plan.nameBn));
      h3.style.fontSize = "1.4rem";
      top.appendChild(h3);
      card.appendChild(top);

      const priceRow = el("div", "price-row");
      const origBdt = planOriginalBdt(plan);
      if (origBdt > 0) {
        priceRow.appendChild(el("span", "price-strike", `৳${origBdt.toLocaleString("en-US")}`));
      }
      priceRow.appendChild(el("span", "price-main", `৳${Number(plan.priceBdt || 0).toLocaleString("en-US")}`));
      priceRow.appendChild(el("span", "price-alt", `(${plan.priceUsd || bdtToUsdFormatted(plan.priceBdt)})`));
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
        isBn ? "অ্যাকাউন্ট থেকে অ্যাক্টিভেট করুন" : "Unlock via Account / App"
      );
      cta.href = "account.html";
      card.appendChild(cta);
      grid.appendChild(card);
    });
  }

  const tblFreeCams = document.getElementById("tblFreeCameras");
  const tblFreeLive = document.getElementById("tblFreeLive");
  const tblFreeMic = document.getElementById("tblFreeMic");
  if (tblFreeCams) tblFreeCams.textContent = isBn ? `সর্বোচ্চ ${cfg.freeMaxCameras}টি ক্যামেরা` : `Up to ${cfg.freeMaxCameras} Camera(s)`;
  if (tblFreeLive) tblFreeLive.textContent = isBn ? `${cfg.freeLiveMinutes} মিনিট প্রিভিউ` : `${cfg.freeLiveMinutes} min preview`;
  if (tblFreeMic) tblFreeMic.textContent = isBn ? `${cfg.freeMicMinutes} মিনিট প্রিভিউ` : `${cfg.freeMicMinutes} min preview`;

  const strip = document.getElementById("livePaymentStrip");
  if (strip) {
    const entries = [
      cfg.bkashNumber ? { label: "bKash", num: cfg.bkashNumber } : null,
      cfg.nagadNumber ? { label: "Nagad", num: cfg.nagadNumber } : null,
      cfg.rocketNumber ? { label: "Rocket", num: cfg.rocketNumber } : null
    ].filter(Boolean);
    const bkashUrl = sanitizedMerchantUrl(cfg.bkashMerchantUrl);
    const nagadUrl = sanitizedMerchantUrl(cfg.nagadMerchantUrl);

    if (entries.length === 0 && !bkashUrl && !nagadUrl) {
      strip.classList.add("hidden");
    } else {
      strip.classList.remove("hidden");
      strip.innerHTML = "";
      const left = el("div");
      left.appendChild(el("strong", "", isBn ? "অফিসিয়াল পেমেন্ট নম্বর / মার্চেন্ট পেজ" : "Official Payment Numbers & Merchant Checkout"));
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
      if (bkashUrl) {
        const a = el("a", "payment-pill", isBn ? "bKash মার্চেন্ট পেজ ↗" : "bKash Merchant Page ↗");
        a.href = bkashUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        pills.appendChild(a);
      }
      if (nagadUrl) {
        const a = el("a", "payment-pill", isBn ? "Nagad মার্চেন্ট পেজ ↗" : "Nagad Merchant Page ↗");
        a.href = nagadUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        pills.appendChild(a);
      }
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
      if (document.body.dataset.page === "account") {
        populateAccountPlanSelect();
      }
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
        if (document.body.dataset.page === "account") {
          updateMerchantPayCta();
        }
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

/* ========================= USER ACCOUNT PORTAL (account.html) ========================= */
function detachUserListeners() {
  userListeners.forEach((unsub) => {
    try {
      unsub();
    } catch (_e) {}
  });
  userListeners = [];
}

function populateAccountPlanSelect() {
  const select = document.getElementById("userPlanSelect");
  if (!select) return;
  const isBn = currentLang === "bn";
  const plans = effectivePlans().filter((p) => p.active !== false);
  const prev = select.value;
  select.innerHTML = "";
  plans.forEach((p) => {
    const opt = document.createElement("option");
    opt.value = p.planId;
    const disc = planDiscountPct(p);
    const discStr = disc > 0 ? (isBn ? ` (${disc}% ছাড়)` : ` (${disc}% OFF)`) : "";
    opt.textContent = `${isBn ? (p.nameBn || p.nameEn) : p.nameEn} — ৳${p.priceBdt} (${p.priceUsd})${discStr}`;
    select.appendChild(opt);
  });
  if (prev && plans.some((p) => p.planId === prev)) {
    select.value = prev;
  }
}

function updateMerchantPayCta() {
  const methodEl = document.getElementById("userPayMethod");
  const row = document.getElementById("merchantPayBtnRow");
  const btn = document.getElementById("merchantPayBtn");
  const phoneLabel = document.getElementById("userSenderPhoneLabel");
  if (!methodEl) return;
  const isBn = currentLang === "bn";
  const method = methodEl.value;
  const url = method === "BKASH"
    ? sanitizedMerchantUrl(currentConfig.bkashMerchantUrl)
    : method === "NAGAD"
      ? sanitizedMerchantUrl(currentConfig.nagadMerchantUrl)
      : "";

  if (row && btn) {
    if (url) {
      row.classList.remove("hidden");
      btn.href = url;
      btn.textContent = isBn
        ? (method === "BKASH" ? "bKash মার্চেন্ট পেমেন্ট পেজ খুলুন ↗" : "Nagad মার্চেন্ট পেমেন্ট পেজ খুলুন ↗")
        : (method === "BKASH" ? "Open bKash Merchant Checkout ↗" : "Open Nagad Merchant Checkout ↗");
    } else {
      row.classList.add("hidden");
      btn.href = "#";
    }
  }

  if (phoneLabel) {
    const required = ["BKASH", "NAGAD", "ROCKET"].includes(method);
    phoneLabel.textContent = required
      ? (isBn ? "প্রেরকের নম্বর (আবশ্যক, ১১ ডিজিট)" : "Sender Number (Required, 013-019)")
      : (isBn ? "প্রেরকের নম্বর (ঐচ্ছিক)" : "Sender Number (Optional)");
  }
}

function renderAccountStatus() {
  const badge = document.getElementById("userPlanBadge");
  const details = document.getElementById("userPlanDetails");
  if (!badge || !details) return;

  const isBn = currentLang === "bn";
  const now = Date.now();
  const ent = userEntitlement;
  const isPro = Boolean(
    ent &&
    ent.active === true &&
    ent.planTier === "PREMIUM" &&
    (Number(ent.expiresAtEpochMs || 0) === 0 || Number(ent.expiresAtEpochMs) > now)
  );

  badge.className = `badge-status ${isPro ? "ok" : "info"}`;
  if (isPro) {
    badge.textContent = `${ent.planName || ent.planCycle || "PREMIUM"} ACTIVE`;
    const exp = Number(ent.expiresAtEpochMs || 0);
    details.textContent = exp <= 0
      ? (isBn ? "লাইফটাইম প্রিমিয়াম অ্যাক্সেস সক্রিয় রয়েছে।" : "Lifetime Premium access is active on your account.")
      : (isBn
        ? `মেয়াদ: ${new Date(exp).toLocaleDateString()} পর্যন্ত সক্রিয়।`
        : `Active until ${new Date(exp).toLocaleDateString()}.`);
  } else {
    badge.textContent = isBn ? "ফ্রি প্ল্যান" : "FREE PLAN";
    details.textContent = isBn
      ? "বর্তমানে ফ্রি প্ল্যান সক্রিয়। প্রিমিয়াম নিতে নিচের ভাউচার কোড বা TrxID সাবমিট করুন।"
      : "Currently on Free Plan. Redeem a voucher code or submit a TrxID below to upgrade.";
  }
}

function renderUserRequestsList() {
  const container = document.getElementById("userRequestsList");
  if (!container) return;
  const isBn = currentLang === "bn";
  container.innerHTML = "";

  if (userRequests.length === 0) {
    container.appendChild(el("p", "", isBn ? "এখনো কোনো আপগ্রেড রিকোয়েস্ট পাঠানো হয়নি।" : "No upgrade requests submitted yet.")).style.color = "var(--text-muted)";
    return;
  }

  userRequests.forEach((req) => {
    const row = el("div", "admin-row-card");
    const info = el("div");
    const title = el("strong", "", `${req.planName || req.requestedCycle} • ${req.paymentMethod} `);
    const cls = req.status === "APPROVED" ? "ok" : req.status === "REJECTED" ? "danger" : "warn";
    title.appendChild(el("span", `badge-status ${cls}`, req.status));
    info.appendChild(title);

    const sub = el("div", "", `Trx: ${req.transactionId}${req.adminNote ? ` • ${req.adminNote}` : ""}`);
    sub.style.color = "var(--text-muted)";
    sub.style.fontSize = "0.85rem";
    info.appendChild(sub);
    row.appendChild(info);
    container.appendChild(row);
  });
}

function startUserAccountStreams(user) {
  detachUserListeners();

  userListeners.push(
    onSnapshot(doc(db, "entitlements", user.uid), (snap) => {
      userEntitlement = snap.exists() ? snap.data() : null;
      renderAccountStatus();
    })
  );

  userListeners.push(
    onSnapshot(
      query(collection(db, "upgradeRequests"), where("userId", "==", user.uid)),
      (snap) => {
        userRequests = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        renderUserRequestsList();
      }
    )
  );
}

function bindAccountPageEvents() {
  const loginBtn = document.getElementById("accountGoogleLoginBtn");
  const logoutBtn = document.getElementById("accountLogoutBtn");
  const authErrorBox = document.getElementById("accountAuthError");
  const loginCard = document.getElementById("accountLoginCard");
  const portal = document.getElementById("accountPortal");
  const ownerCard = document.getElementById("ownerShortcutCard");
  const emailEl = document.getElementById("accountUserEmail");
  const nameEl = document.getElementById("accountUserName");
  const uidEl = document.getElementById("accountUserUid");

  loginBtn?.addEventListener("click", async () => {
    authErrorBox?.classList.add("hidden");
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      if (authErrorBox) {
        authErrorBox.classList.remove("hidden");
        if (err.code === "auth/unauthorized-domain") {
          authErrorBox.textContent = "Domain not authorized in Firebase Authentication settings.";
        } else {
          authErrorBox.textContent = err.message || "Google Sign-In failed.";
        }
      }
    }
  });

  logoutBtn?.addEventListener("click", async () => {
    detachUserListeners();
    await signOut(auth);
  });

  document.getElementById("copyUidBtn")?.addEventListener("click", async () => {
    if (!currentUser) return;
    try {
      await navigator.clipboard.writeText(currentUser.uid);
      showToast(currentLang === "bn" ? "আপনার UID কপি হয়েছে" : "Copied your Account UID");
    } catch (_e) {
      showToast(currentUser.uid);
    }
  });

  document.getElementById("userPayMethod")?.addEventListener("change", () => {
    updateMerchantPayCta();
    const method = document.getElementById("userPayMethod")?.value;
    const url = method === "BKASH"
      ? sanitizedMerchantUrl(currentConfig.bkashMerchantUrl)
      : method === "NAGAD"
        ? sanitizedMerchantUrl(currentConfig.nagadMerchantUrl)
        : "";
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  });

  document.getElementById("userVoucherForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    const isBn = currentLang === "bn";
    const code = sanitizeCodeId(document.getElementById("userVoucherInput").value);
    if (code.length < 4) {
      const msg = isBn ? "সঠিক ভাউচার কোড লিখুন (কমপক্ষে ৪ অক্ষর)।" : "Enter a valid voucher code (min 4 characters).";
      setFormFeedback("userVoucherFeedback", false, msg);
      showToast(msg);
      return;
    }

    try {
      const codeRef = doc(db, "activationCodes", code);
      let codeSnap;
      try {
        codeSnap = await getDocFromServer(codeRef);
      } catch (_err) {
        codeSnap = await getDoc(codeRef);
      }
      if (!codeSnap.exists()) {
        const msg = isBn ? "ভাউচার কোড পাওয়া যায়নি।" : "Voucher code not found.";
        setFormFeedback("userVoucherFeedback", false, msg);
        showToast(msg);
        return;
      }
      const c = codeSnap.data();
      if (!c.active || Number(c.usedCount || 0) >= Number(c.maxUses || 1)) {
        const msg = isBn ? "এই কোডের মেয়াদ বা ব্যবহার সংখ্যা শেষ হয়ে গেছে।" : "This voucher code is inactive or fully used.";
        setFormFeedback("userVoucherFeedback", false, msg);
        showToast(msg);
        return;
      }

      const days = Math.max(0, parseInt(c.durationDays ?? 30, 10) || 0);
      const expiresAtEpochMs = days <= 0 ? 0 : (Date.now() + days * 86400000 - 60000);
      const entRef = doc(db, "entitlements", currentUser.uid);
      let entSnap;
      try {
        entSnap = await getDocFromServer(entRef);
      } catch (_err) {
        entSnap = await getDoc(entRef);
      }

      const batch = writeBatch(db);
      batch.update(codeRef, {
        usedCount: Number(c.usedCount || 0) + 1,
        lastRedeemedByUid: currentUser.uid,
        updatedAt: serverTimestamp()
      });

      if (entSnap.exists()) {
        batch.update(entRef, {
          email: (currentUser.email || "").slice(0, 160),
          planTier: "PREMIUM",
          planCycle: sanitizePlanCode(c.planCode, "MONTHLY"),
          planName: String(c.planName || c.planCode).slice(0, 80),
          active: true,
          expiresAtEpochMs,
          activatedByCode: code,
          note: "Redeemed via web account",
          updatedAt: serverTimestamp()
        });
      } else {
        batch.set(entRef, {
          userId: currentUser.uid,
          email: (currentUser.email || "").slice(0, 160),
          planTier: "PREMIUM",
          planCycle: sanitizePlanCode(c.planCode, "MONTHLY"),
          planName: String(c.planName || c.planCode).slice(0, 80),
          active: true,
          expiresAtEpochMs,
          activatedByCode: code,
          note: "Redeemed via web account",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      await batch.commit();
      document.getElementById("userVoucherInput").value = "";
      const okMsg = isBn ? "অভিনন্দন! Premium চালু হয়েছে।" : "Success! Premium unlocked on your account.";
      setFormFeedback("userVoucherFeedback", true, okMsg);
      showToast(okMsg);
    } catch (err) {
      setFormFeedback("userVoucherFeedback", false, err.message);
      showToast(err.message);
    }
  });

  document.getElementById("userUpgradeForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    const isBn = currentLang === "bn";
    const plans = effectivePlans();
    const chosen = plans.find((p) => p.planId === document.getElementById("userPlanSelect").value) || plans[0];
    if (!chosen) return;

    const method = document.getElementById("userPayMethod").value || "BKASH";
    const rawTrxId = document.getElementById("userTrxId").value;
    const rawSenderPhone = document.getElementById("userSenderPhone").value;
    const myUsed = new Set(userRequests.map((r) => String(r.transactionId || "").trim().toUpperCase().replace(/\s+/g, "")).filter(Boolean));
    const check = validatePaymentSubmission({
      method,
      trxId: rawTrxId,
      senderPhone: rawSenderPhone,
      minTrxLength: currentConfig.autoApproveMinTrxLength ?? 6,
      ownerNumbers: [currentConfig.bkashNumber, currentConfig.nagadNumber, currentConfig.rocketNumber],
      existingTrxSet: myUsed
    });

    if (!check.isValid) {
      const errMsg = isBn ? check.reasonBn : check.reasonEn;
      setFormFeedback("userUpgradeFeedback", false, errMsg);
      showToast(errMsg);
      return;
    }

    try {
      await addDoc(collection(db, "upgradeRequests"), {
        userId: currentUser.uid,
        userEmail: (currentUser.email || "").slice(0, 160),
        userDisplayName: (currentUser.displayName || currentUser.email || "User").slice(0, 80),
        requestedCycle: sanitizePlanCode(chosen.code, "MONTHLY"),
        planId: chosen.planId,
        planName: String(chosen.nameEn || chosen.code).slice(0, 80),
        durationDays: Math.max(0, parseInt(chosen.durationDays ?? 30, 10) || 0),
        paymentMethod: method,
        transactionId: check.trx,
        senderPhone: check.phone,
        amountLabel: `৳${chosen.priceBdt} (${chosen.priceUsd})`,
        status: "PENDING",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      document.getElementById("userTrxId").value = "";
      document.getElementById("userSenderPhone").value = "";
      const okMsg = isBn ? "পেমেন্ট রিকোয়েস্ট সফলভাবে পাঠানো হয়েছে!" : "Upgrade request submitted! Check status below.";
      setFormFeedback("userUpgradeFeedback", true, okMsg);
      showToast(okMsg);
    } catch (err) {
      setFormFeedback("userUpgradeFeedback", false, err.message);
      showToast(err.message);
    }
  });

  onAuthStateChanged(auth, (user) => {
    if (!user) {
      detachUserListeners();
      userEntitlement = null;
      userRequests = [];
      loginCard?.classList.remove("hidden");
      portal?.classList.add("hidden");
      ownerCard?.classList.add("hidden");
      return;
    }

    loginCard?.classList.add("hidden");
    portal?.classList.remove("hidden");
    if (nameEl) nameEl.textContent = user.displayName || "MirzaViewer Member";
    if (emailEl) emailEl.textContent = user.email || "";
    if (uidEl) uidEl.textContent = `UID: ${user.uid}`;

    if (isOwnerAdminUser(user)) {
      ownerCard?.classList.remove("hidden");
    } else {
      ownerCard?.classList.add("hidden");
    }

    populateAccountPlanSelect();
    updateMerchantPayCta();
    ensureWebUserProfile(user);
    startUserAccountStreams(user);
  });
}

async function ensureWebUserProfile(user) {
  if (!user || !user.uid) return;
  try {
    const userRef = doc(db, "users", user.uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const displayName = String(user.displayName || user.email?.split("@")[0] || "MirzaViewer User").trim().slice(0, 80) || "MirzaViewer User";
      await setDoc(userRef, {
        userId: user.uid,
        displayName,
        email: String(user.email || "").trim().slice(0, 160),
        preferredLanguage: currentLang === "bn" ? "bn" : "en",
        retentionDays: 7,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  } catch (err) {
    console.warn("ensureWebUserProfile:", err?.message || err);
  }
}

/* ========================= OWNER ADMIN CONSOLE (admin.html) ========================= */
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
  setVal("cfgBkashMerchantUrl", cfg.bkashMerchantUrl || "");
  setVal("cfgNagadMerchantUrl", cfg.nagadMerchantUrl || "");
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

function updatePackDiscountPreview() {
  const preview = document.getElementById("packDiscountPreview");
  const mainEl = document.getElementById("packMainBdt");
  const pctEl = document.getElementById("packDiscountPct");
  const offerEl = document.getElementById("packPriceBdt");
  const usdEl = document.getElementById("packPriceUsd");
  if (!preview || !mainEl || !pctEl || !offerEl || !usdEl) return;

  const mainVal = Math.max(0, parseInt(mainEl.value || "0", 10) || 0);
  const pctVal = Math.max(0, Math.min(95, parseInt(pctEl.value || "0", 10) || 0));
  const offerVal = Math.max(0, parseInt(offerEl.value || "0", 10) || 0);
  const isBn = currentLang === "bn";

  if (pctVal > 0 && mainVal > offerVal) {
    preview.classList.remove("hidden");
    preview.textContent = isBn
      ? `অফার প্রিভিউ: ৳${mainVal} থেকে ${pctVal}% ছাড় → অফার প্রাইস ৳${offerVal} (${usdEl.value})`
      : `Discount Preview: ৳${mainVal} → ${pctVal}% OFF → Offer ৳${offerVal} (${usdEl.value})`;
  } else {
    preview.classList.add("hidden");
    preview.textContent = "";
  }
}

function renderPackFeatureChips() {
  const container = document.getElementById("packFeatureChips");
  const searchEl = document.getElementById("packFeatureSearch");
  const enArea = document.getElementById("packFeaturesEn");
  const bnArea = document.getElementById("packFeaturesBn");
  if (!container || !enArea || !bnArea) return;

  const isBn = currentLang === "bn";
  const q = String(searchEl?.value || "").trim().toLowerCase();
  const enLines = enArea.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const bnLines = bnArea.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const enSet = new Set(enLines.map((s) => s.toLowerCase()));
  const bnSet = new Set(bnLines.map((s) => s.toLowerCase()));

  const filtered = q
    ? APP_FEATURE_CATALOG.filter(
        (f) => f.en.toLowerCase().includes(q) || f.bn.toLowerCase().includes(q) || f.kw.includes(q)
      )
    : APP_FEATURE_CATALOG;

  container.innerHTML = "";
  filtered.forEach((item) => {
    const selected = enSet.has(item.en.toLowerCase()) || bnSet.has(item.bn.toLowerCase());
    const chip = el("button", `feature-chip${selected ? " selected" : ""}`, `${selected ? "✓ " : "+ "}${isBn ? item.bn : item.en}`);
    chip.type = "button";
    chip.addEventListener("click", () => {
      const nextEn = enArea.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      const nextBn = bnArea.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      const exists = nextEn.some((s) => s.toLowerCase() === item.en.toLowerCase()) ||
        nextBn.some((s) => s.toLowerCase() === item.bn.toLowerCase());
      if (exists) {
        enArea.value = nextEn.filter((s) => s.toLowerCase() !== item.en.toLowerCase()).join("\n");
        bnArea.value = nextBn.filter((s) => s.toLowerCase() !== item.bn.toLowerCase()).join("\n");
      } else {
        nextEn.push(item.en);
        nextBn.push(item.bn);
        enArea.value = nextEn.join("\n");
        bnArea.value = nextBn.join("\n");
      }
      renderPackFeatureChips();
    });
    container.appendChild(chip);
  });
}

function loadPackIntoForm(plan) {
  const isNew = !plan;
  const searchEl = document.getElementById("packFeatureSearch");
  if (searchEl) searchEl.value = "";
  document.getElementById("packPlanId").value = isNew ? "" : plan.planId;
  document.getElementById("packCode").value = isNew ? "WEEKLY_7D" : (plan.code || "CUSTOM");
  document.getElementById("packNameEn").value = isNew ? "Weekly Pro" : (plan.nameEn || "");
  document.getElementById("packNameBn").value = isNew ? "সাপ্তাহিক প্রো" : (plan.nameBn || "");
  const offerBdt = isNew ? 60 : Number(plan.priceBdt ?? 149);
  const origBdt = isNew ? 60 : (planOriginalBdt(plan) || offerBdt);
  const discPct = isNew ? 0 : planDiscountPct(plan);
  document.getElementById("packMainBdt").value = origBdt;
  document.getElementById("packDiscountPct").value = discPct;
  document.getElementById("packPriceBdt").value = offerBdt;
  document.getElementById("packPriceUsd").value = isNew ? bdtToUsdFormatted(60) : (plan.priceUsd || bdtToUsdFormatted(offerBdt));
  document.getElementById("packDays").value = isNew ? 7 : Number(plan.durationDays ?? 30);
  document.getElementById("packPeriodEn").value = isNew ? "/ 7 days" : (plan.periodEn || "/ month");
  document.getElementById("packPeriodBn").value = isNew ? "/ ৭ দিন" : (plan.periodBn || "/ মাস");
  document.getElementById("packSortOrder").value = isNew ? (effectivePlans().length + 1) : Number(plan.sortOrder ?? 1);
  document.getElementById("packBadgeEn").value = isNew ? "NEW PACK" : (plan.badgeEn || "");
  document.getElementById("packBadgeBn").value = isNew ? "নতুন প্যাক" : (plan.badgeBn || "");
  document.getElementById("packFeaturesEn").value = isNew ? "" : (plan.featuresEn || DEFAULT_PRO_FEATURES_EN);
  document.getElementById("packFeaturesBn").value = isNew ? "" : (plan.featuresBn || DEFAULT_PRO_FEATURES_BN);
  document.getElementById("packActive").checked = isNew ? true : plan.active !== false;
  document.getElementById("packFeatured").checked = isNew ? false : Boolean(plan.featured);
  updatePackDiscountPreview();
  renderPackFeatureChips();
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
    const disc = planDiscountPct(plan);
    if (disc > 0) {
      title.appendChild(document.createTextNode(" "));
      title.appendChild(el("span", "discount-badge", `${disc}% OFF`));
    }
    info.appendChild(title);

    const orig = planOriginalBdt(plan);
    const origPrefix = orig > 0 ? `৳${orig} → ` : "";
    const sub = el("div", "", `${origPrefix}৳${plan.priceBdt} (${plan.priceUsd}) • ${plan.durationDays <= 0 ? "Lifetime" : `${plan.durationDays}d`} • ID: ${plan.planId}`);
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
    const used = Number(v.usedCount || 0);
    const maxUses = Math.max(1, Number(v.maxUses || 1));
    const remaining = Math.max(0, maxUses - used);
    const exhausted = used >= maxUses;

    const title = el("strong", "", `${v.code} • ${v.planName} `);
    const badgeCls = exhausted ? "danger" : v.active ? "ok" : "warn";
    const badgeLbl = exhausted ? (isBn ? "শেষ" : "EXHAUSTED") : v.active ? (isBn ? "সক্রিয়" : "ACTIVE") : (isBn ? "বন্ধ" : "PAUSED");
    title.appendChild(el("span", `badge-status ${badgeCls}`, badgeLbl));
    info.appendChild(title);

    const subText = isBn
      ? `ব্যবহৃত: ${used}/${maxUses} জন • বাকি: ${remaining} জন • ${v.durationDays <= 0 ? "Lifetime" : `${v.durationDays} দিন`}${v.note ? ` • ${v.note}` : ""}`
      : `Used: ${used}/${maxUses} • Remaining: ${remaining} • ${v.durationDays <= 0 ? "Lifetime" : `${v.durationDays}d`}${v.note ? ` • ${v.note}` : ""}`;
    const sub = el("div", "", subText);
    sub.style.color = "var(--text-muted)";
    sub.style.fontSize = "0.86rem";
    info.appendChild(sub);
    row.appendChild(info);

    const actions = el("div", "admin-row-actions");
    const copyBtn = el("button", "btn btn-outline btn-sm", isBn ? "কপি" : "Copy");
    copyBtn.type = "button";
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(v.code);
        showToast(isBn ? `কপি হয়েছে: ${v.code}` : `Copied ${v.code}`);
      } catch (_e) {
        showToast(v.code);
      }
    });
    actions.appendChild(copyBtn);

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
  const minLen = Math.max(6, Math.min(32, parseInt(currentConfig.autoApproveMinTrxLength ?? 6, 10) || 6));
  const ownerNums = [currentConfig.bkashNumber, currentConfig.nagadNumber, currentConfig.rocketNumber];
  const usedTrxSet = new Set(
    adminRequests
      .filter((r) => r.status === "APPROVED")
      .map((r) => String(r.transactionId || "").trim().toUpperCase().replace(/\s+/g, ""))
      .filter(Boolean)
  );

  adminRequests
    .filter((r) => r.status === "PENDING" && !autoApprovedSessionIds.has(r.id))
    .sort((a, b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0))
    .forEach(async (req) => {
      autoApprovedSessionIds.add(req.id);
      const check = validatePaymentSubmission({
        method: req.paymentMethod,
        trxId: req.transactionId,
        senderPhone: req.senderPhone,
        minTrxLength: minLen,
        ownerNumbers: ownerNums,
        existingTrxSet: usedTrxSet
      });

      try {
        if (check.isValid) {
          usedTrxSet.add(check.trx);
          await reviewUpgradeRequest(req, true, "Auto-approved (Verified format & unique TrxID)");
          showToast(`Auto-approved ${req.userEmail || req.userId}`);
        } else {
          await reviewUpgradeRequest(req, false, `Auto-rejected: ${check.reasonEn}`);
          showToast(`Auto-rejected invalid request (${req.transactionId})`);
        }
      } catch (err) {
        autoApprovedSessionIds.delete(req.id);
        console.warn("Web auto-verify failed:", err.message);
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

    if (req.adminNote) {
      const noteEl = el("div", "", req.adminNote);
      noteEl.style.color = req.status === "REJECTED" ? "var(--danger-text)" : "var(--text-muted)";
      noteEl.style.fontSize = "0.8rem";
      info.appendChild(noteEl);
    }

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

function setActiveAdminSection(sectionId) {
  const panels = document.querySelectorAll("[data-admin-panel]");
  const navBtns = document.querySelectorAll("[data-admin-target]");
  if (panels.length === 0) return;

  const valid = Array.from(panels).some((p) => p.dataset.adminPanel === sectionId);
  const target = valid ? sectionId : "section-config";

  panels.forEach((panel) => {
    panel.classList.toggle("hidden", panel.dataset.adminPanel !== target);
  });
  navBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.adminTarget === target);
  });

  try {
    sessionStorage.setItem(STORAGE_ADMIN_TAB_KEY, target);
  } catch (_e) {}
}

function getMergedUsersDirectory() {
  const now = Date.now();
  const map = new Map();

  const ensureEntry = (uid) => {
    const cleanUid = String(uid || "").trim();
    if (!cleanUid) return null;
    if (!map.has(cleanUid)) {
      map.set(cleanUid, {
        uid: cleanUid,
        email: "",
        displayName: "",
        createdSec: 0,
        updatedSec: 0,
        ent: null,
        isPremiumActive: false,
        isExpired: false,
        statusKind: "FREE"
      });
    }
    return map.get(cleanUid);
  };

  adminUsers.forEach((u) => {
    const entry = ensureEntry(u.userId || u.id);
    if (!entry) return;
    if (u.email) entry.email = String(u.email).trim();
    if (u.displayName) entry.displayName = String(u.displayName).trim();
    entry.createdSec = Math.max(entry.createdSec, Number(u.createdAt?.seconds || 0));
    entry.updatedSec = Math.max(entry.updatedSec, Number(u.updatedAt?.seconds || 0));
  });

  adminEntitlements.forEach((ent) => {
    const entry = ensureEntry(ent.userId);
    if (!entry) return;
    if (!entry.email && ent.email) entry.email = String(ent.email).trim();
    entry.ent = ent;
    entry.updatedSec = Math.max(entry.updatedSec, Number(ent.updatedAt?.seconds || 0));
  });

  adminRequests.forEach((req) => {
    const entry = ensureEntry(req.userId);
    if (!entry) return;
    if (!entry.email && req.userEmail) entry.email = String(req.userEmail).trim();
    if (!entry.displayName && req.userDisplayName) entry.displayName = String(req.userDisplayName).trim();
    entry.createdSec = Math.max(entry.createdSec, Number(req.createdAt?.seconds || 0));
  });

  const list = Array.from(map.values()).map((entry) => {
    const ent = entry.ent;
    const exp = Number(ent?.expiresAtEpochMs || 0);
    const isPremiumActive = Boolean(
      ent &&
      ent.active === true &&
      ent.planTier === "PREMIUM" &&
      (exp === 0 || exp > now)
    );
    const isExpired = Boolean(!isPremiumActive && ent && ent.planTier === "PREMIUM" && exp > 0 && exp <= now);
    const statusKind = isPremiumActive ? "ACTIVE" : isExpired ? "EXPIRED" : "FREE";
    return {
      ...entry,
      isPremiumActive,
      isExpired,
      statusKind
    };
  });

  list.sort((a, b) => {
    const rank = { ACTIVE: 0, EXPIRED: 1, FREE: 2 };
    if (rank[a.statusKind] !== rank[b.statusKind]) return rank[a.statusKind] - rank[b.statusKind];
    if (b.updatedSec !== a.updatedSec) return b.updatedSec - a.updatedSec;
    if (b.createdSec !== a.createdSec) return b.createdSec - a.createdSec;
    return (a.email || a.uid).localeCompare(b.email || b.uid);
  });

  return list;
}

function updateAdminNavCounts() {
  const dir = getMergedUsersDirectory();
  const activeCount = dir.filter((u) => u.isPremiumActive).length;
  const inactiveCount = dir.length - activeCount;
  const pendingReqCount = adminRequests.filter((r) => r.status === "PENDING").length;

  const setBadge = (id, count, alert = false) => {
    const node = document.getElementById(id);
    if (!node) return;
    node.textContent = String(count);
    node.classList.toggle("has-alert", Boolean(alert && count > 0));
  };

  setBadge("navCountPacks", effectivePlans().length);
  setBadge("navCountVouchers", adminVouchers.length);
  setBadge("navCountRequests", pendingReqCount > 0 ? pendingReqCount : adminRequests.length, pendingReqCount > 0);
  setBadge("navCountUsersAll", dir.length);
  setBadge("navCountUsersActive", activeCount);
  setBadge("navCountUsersInactive", inactiveCount);
}

function renderDirectoryListInto(containerId, items, emptyEn, emptyBn) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const isBn = currentLang === "bn";
  container.innerHTML = "";

  if (adminUsersLoadError && adminUsers.length === 0 && containerId === "adminUsersAllList") {
    const notice = el(
      "div",
      "badge-status warn",
      isBn
        ? "নোট: শুধুমাত্র পেমেন্ট/প্রো অ্যাকাউন্টগুলো দেখাচ্ছে — সব ফ্রি ইউজার দেখতে Firestore rules ডিপ্লয় প্রয়োজন।"
        : "Note: Showing users from entitlements & requests — deploy updated Firestore rules to include every Free app profile."
    );
    notice.style.padding = "10px 14px";
    notice.style.borderRadius = "12px";
    container.appendChild(notice);
  }

  if (items.length === 0) {
    const emptyEl = el("p", "", isBn ? emptyBn : emptyEn);
    emptyEl.style.color = "var(--text-muted)";
    container.appendChild(emptyEl);
    return;
  }

  items.forEach((u) => {
    const row = el("div", "admin-row-card");
    const info = el("div");
    const primaryLabel = u.displayName && u.email
      ? `${u.displayName} (${u.email})`
      : (u.email || u.displayName || u.uid);

    const title = el("strong", "", `${primaryLabel} `);
    const badgeCls = u.statusKind === "ACTIVE" ? "ok" : u.statusKind === "EXPIRED" ? "danger" : "info";
    const badgeText = u.statusKind === "ACTIVE"
      ? (isBn ? "PRO সক্রিয়" : "PRO ACTIVE")
      : u.statusKind === "EXPIRED"
        ? (isBn ? "মেয়াদ শেষ" : "EXPIRED")
        : (isBn ? "ফ্রি" : "FREE");
    title.appendChild(el("span", `badge-status ${badgeCls}`, badgeText));
    info.appendChild(title);

    const ent = u.ent;
    const exp = Number(ent?.expiresAtEpochMs || 0);
    let planSummary = isBn ? "ফ্রি প্ল্যান (প্রিমিয়াম নেই)" : "Free Plan (No active Premium)";
    if (u.isPremiumActive && ent) {
      const expStr = exp <= 0
        ? (isBn ? "লাইফটাইম" : "Lifetime")
        : `${isBn ? "মেয়াদ:" : "Expires:"} ${new Date(exp).toLocaleDateString()}`;
      planSummary = `${ent.planName || ent.planCycle || "PREMIUM"} • ${expStr}`;
    } else if (u.isExpired && ent) {
      planSummary = `${ent.planName || ent.planCycle || "PREMIUM"} • ${isBn ? "মেয়াদ শেষ:" : "Expired:"} ${new Date(exp).toLocaleDateString()}`;
    }

    const sub1 = el("div", "", planSummary);
    sub1.style.color = "var(--text-muted)";
    sub1.style.fontSize = "0.86rem";
    info.appendChild(sub1);

    const sub2 = el("div", "", `UID: ${u.uid}${ent?.activatedByCode ? ` • Voucher: ${ent.activatedByCode}` : ""}${ent?.note ? ` • ${ent.note}` : ""}`);
    sub2.style.color = "var(--text-muted)";
    sub2.style.fontSize = "0.8rem";
    info.appendChild(sub2);
    row.appendChild(info);

    const actions = el("div", "admin-row-actions");

    const copyBtn = el("button", "btn btn-outline btn-sm", isBn ? "UID কপি" : "Copy UID");
    copyBtn.type = "button";
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(u.uid);
        showToast(isBn ? `UID কপি হয়েছে: ${u.uid}` : `Copied UID: ${u.uid}`);
      } catch (_e) {
        showToast(u.uid);
      }
    });
    actions.appendChild(copyBtn);

    const manageBtn = el("button", "btn btn-primary btn-sm", u.isPremiumActive ? (isBn ? "প্যাক পরিবর্তন" : "Edit Plan") : (isBn ? "Premium দিন" : "Activate Pro"));
    manageBtn.type = "button";
    manageBtn.addEventListener("click", () => {
      const uidEl = document.getElementById("directUid");
      const emailEl = document.getElementById("directEmail");
      if (uidEl) uidEl.value = u.uid;
      if (emailEl) emailEl.value = u.email || "";
      setActiveAdminSection("section-direct");
      document.getElementById("directUidForm")?.scrollIntoView({ behavior: "smooth" });
    });
    actions.appendChild(manageBtn);

    if (u.isPremiumActive) {
      const revokeBtn = el("button", "btn btn-crimson btn-sm", isBn ? "বাতিল" : "Revoke");
      revokeBtn.type = "button";
      revokeBtn.addEventListener("click", async () => {
        try {
          await grantEntitlementToUser(u.uid, u.email, false, "FREE", "Free Plan", 0, "Revoked by Owner");
          showToast(isBn ? `${u.email || u.uid}-কে Free করা হয়েছে` : `Revoked ${u.email || u.uid}`);
        } catch (err) {
          showToast(err.message);
        }
      });
      actions.appendChild(revokeBtn);
    }

    row.appendChild(actions);
    container.appendChild(row);
  });
}

function renderAdminUserDirectories() {
  const dir = getMergedUsersDirectory();
  const activeUsers = dir.filter((u) => u.isPremiumActive);
  const inactiveUsers = dir.filter((u) => !u.isPremiumActive);
  const isBn = currentLang === "bn";

  const summaryStrip = document.getElementById("usersAllSummaryStrip");
  if (summaryStrip) {
    summaryStrip.innerHTML = "";
    summaryStrip.appendChild(el("span", "admin-stat-pill", isBn ? `মোট ইউজার: ${dir.length}` : `Total Users: ${dir.length}`));
    summaryStrip.appendChild(el("span", "admin-stat-pill", isBn ? `সক্রিয় প্রিমিয়াম: ${activeUsers.length}` : `Active Premium: ${activeUsers.length}`));
    summaryStrip.appendChild(el("span", "admin-stat-pill", isBn ? `ফ্রি / নন-অ্যাক্টিভ: ${inactiveUsers.length}` : `Not Active / Free: ${inactiveUsers.length}`));
  }

  const filterList = (list, searchInputId) => {
    const q = String(document.getElementById(searchInputId)?.value || "").trim().toLowerCase();
    if (!q) return list;
    return list.filter((u) =>
      u.uid.toLowerCase().includes(q) ||
      (u.email && u.email.toLowerCase().includes(q)) ||
      (u.displayName && u.displayName.toLowerCase().includes(q)) ||
      (u.ent?.planName && String(u.ent.planName).toLowerCase().includes(q)) ||
      (u.ent?.planCycle && String(u.ent.planCycle).toLowerCase().includes(q))
    );
  };

  renderDirectoryListInto(
    "adminUsersAllList",
    filterList(dir, "usersAllSearch"),
    "No users found.",
    "কোনো ইউজার পাওয়া যায়নি।"
  );
  renderDirectoryListInto(
    "adminUsersActiveList",
    filterList(activeUsers, "usersActiveSearch"),
    "No active Premium plan users yet.",
    "বর্তমানে কোনো সক্রিয় প্রিমিয়াম ইউজার নেই।"
  );
  renderDirectoryListInto(
    "adminUsersInactiveList",
    filterList(inactiveUsers, "usersInactiveSearch"),
    "No Free / inactive users found.",
    "কোনো ফ্রি বা নন-অ্যাক্টিভ ইউজার পাওয়া যায়নি।"
  );
  updateAdminNavCounts();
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
      renderAdminUserDirectories();
      maybeRunWebAutoApproval();
    })
  );

  adminListeners.push(
    onSnapshot(collection(db, "activationCodes"), (snap) => {
      adminVouchers = snap.docs
        .map((d) => ({ ...d.data(), code: d.data().code || d.id }))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      renderAdminVouchersList();
      updateAdminNavCounts();
    })
  );

  adminListeners.push(
    onSnapshot(collection(db, "entitlements"), (snap) => {
      adminEntitlements = snap.docs
        .map((d) => ({ ...d.data(), userId: d.data().userId || d.id }))
        .sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));
      renderAdminEntitlementsList();
      renderAdminUserDirectories();
    })
  );

  adminListeners.push(
    onSnapshot(
      collection(db, "users"),
      (snap) => {
        adminUsersLoadError = false;
        adminUsers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        renderAdminUserDirectories();
      },
      (err) => {
        adminUsersLoadError = true;
        console.warn("Admin users list listener:", err?.message || err);
        renderAdminUserDirectories();
      }
    )
  );
}

function bindAdminPageEvents() {
  const logoutBtn = document.getElementById("adminLogoutBtn");
  const dashboard = document.getElementById("adminDashboard");
  const emailLabel = document.getElementById("adminSignedInEmail");

  document.querySelectorAll("[data-admin-target]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setActiveAdminSection(btn.dataset.adminTarget);
      document.querySelector(".admin-main-pane")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  ["usersAllSearch", "usersActiveSearch", "usersInactiveSearch"].forEach((id) => {
    document.getElementById(id)?.addEventListener("input", renderAdminUserDirectories);
  });

  let initialTab = "section-config";
  try {
    initialTab = sessionStorage.getItem(STORAGE_ADMIN_TAB_KEY) || "section-config";
  } catch (_e) {}
  setActiveAdminSection(initialTab);

  logoutBtn?.addEventListener("click", async () => {
    detachAdminListeners();
    await signOut(auth);
    window.location.replace("account.html");
  });

  document.getElementById("modeManualBtn")?.addEventListener("click", () => setApprovalModeUi("MANUAL"));
  document.getElementById("modeAutoBtn")?.addEventListener("click", () => setApprovalModeUi("AUTO"));

  onAuthStateChanged(auth, (user) => {
    // Strictly redirect non-owners or unauthenticated visitors without exposing admin UI or owner email
    if (!user || !isOwnerAdminUser(user)) {
      detachAdminListeners();
      window.location.replace("account.html");
      return;
    }

    dashboard?.classList.remove("hidden");
    if (emailLabel) emailLabel.textContent = user.email;

    fillConfigForm(currentConfig);
    populatePackSelects();
    renderAdminPacksList();
    renderAdminUserDirectories();
    startAdminDashboardStreams();
  });

  document.getElementById("configForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const isAuto = document.getElementById("modeAutoBtn")?.classList.contains("active");
    const minLen = Math.max(6, Math.min(32, parseInt(document.getElementById("cfgMinTrxLen").value || "6", 10) || 6));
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
      bkashMerchantUrl: sanitizedMerchantUrl(document.getElementById("cfgBkashMerchantUrl")?.value),
      nagadMerchantUrl: sanitizedMerchantUrl(document.getElementById("cfgNagadMerchantUrl")?.value),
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

  // Pack Editor live calculators & searchable feature picker
  const recalcPackPricing = () => {
    const mainVal = Math.max(0, Math.min(1000000, parseInt(document.getElementById("packMainBdt")?.value || "0", 10) || 0));
    const pctVal = Math.max(0, Math.min(95, parseInt(document.getElementById("packDiscountPct")?.value || "0", 10) || 0));
    const offerVal = calculateOfferBdt(mainVal, pctVal);
    const offerEl = document.getElementById("packPriceBdt");
    const usdEl = document.getElementById("packPriceUsd");
    const badgeEnEl = document.getElementById("packBadgeEn");
    const badgeBnEl = document.getElementById("packBadgeBn");
    if (offerEl) offerEl.value = offerVal;
    if (usdEl) usdEl.value = bdtToUsdFormatted(offerVal);
    if (pctVal > 0 && badgeEnEl && (!badgeEnEl.value.trim() || badgeEnEl.value.trim().endsWith("% OFF"))) {
      badgeEnEl.value = `${pctVal}% OFF`;
      if (badgeBnEl) badgeBnEl.value = `${pctVal}% ছাড়`;
    }
    updatePackDiscountPreview();
  };
  document.getElementById("packMainBdt")?.addEventListener("input", recalcPackPricing);
  document.getElementById("packDiscountPct")?.addEventListener("input", recalcPackPricing);
  document.getElementById("packPriceBdt")?.addEventListener("input", () => {
    const offerVal = Math.max(0, Math.min(1000000, parseInt(document.getElementById("packPriceBdt")?.value || "0", 10) || 0));
    const usdEl = document.getElementById("packPriceUsd");
    if (usdEl) usdEl.value = bdtToUsdFormatted(offerVal);
    updatePackDiscountPreview();
  });
  document.getElementById("packFeatureSearch")?.addEventListener("input", renderPackFeatureChips);
  document.getElementById("packFeaturesEn")?.addEventListener("input", renderPackFeatureChips);
  document.getElementById("packFeaturesBn")?.addEventListener("input", renderPackFeatureChips);

  document.getElementById("newPackBtn")?.addEventListener("click", () => {
    loadPackIntoForm(null);
    document.getElementById("packEditorForm")?.scrollIntoView({ behavior: "smooth" });
  });

  document.getElementById("resetPackFormBtn")?.addEventListener("click", () => loadPackIntoForm(null));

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
    const mainBdt = Math.max(0, Math.min(1000000, parseInt(document.getElementById("packMainBdt")?.value || String(priceBdt), 10) || 0));
    const discountPct = Math.max(0, Math.min(95, parseInt(document.getElementById("packDiscountPct")?.value || "0", 10) || 0));
    const effectiveOrigBdt = (discountPct > 0 && mainBdt > priceBdt) ? mainBdt : 0;
    const effectiveDiscPct = effectiveOrigBdt > priceBdt ? discountPct : 0;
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
      originalPriceBdt: effectiveOrigBdt,
      discountPercent: effectiveDiscPct,
      priceUsd: (document.getElementById("packPriceUsd").value.trim() || bdtToUsdFormatted(priceBdt)).slice(0, 24),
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

  // Quick voucher quantity & max uses chip selectors
  document.querySelectorAll("#voucherQtyChips .qty-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#voucherQtyChips .qty-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      const qtyInput = document.getElementById("voucherQty");
      if (qtyInput) qtyInput.value = chip.dataset.qty || "1";
    });
  });

  document.querySelectorAll("#voucherUsesChips .qty-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#voucherUsesChips .qty-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      const usesInput = document.getElementById("voucherMaxUses");
      if (usesInput) usesInput.value = chip.dataset.uses || "1";
    });
  });

  document.getElementById("autoGenVoucherBtn")?.addEventListener("click", async () => {
    const plans = effectivePlans();
    const selectedId = document.getElementById("voucherPlanSelect").value;
    const chosen = plans.find((p) => p.planId === selectedId) || plans[0];
    if (!chosen) return;

    const qty = Math.max(1, Math.min(50, parseInt(document.getElementById("voucherQty")?.value || "1", 10) || 1));
    const maxUses = Math.max(1, Math.min(10000, parseInt(document.getElementById("voucherMaxUses").value || "1", 10) || 1));
    const rawPrefix = document.getElementById("voucherCode").value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    const prefix = rawPrefix || `MV${chosen.code.replace(/[^A-Z0-9]/g, "").slice(0, 3) || "PRO"}`;
    const note = document.getElementById("voucherNote").value.trim().slice(0, 160);
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    const codeSet = new Set();
    while (codeSet.size < qty) {
      let suffix = "";
      for (let i = 0; i < 6; i++) {
        suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
      }
      codeSet.add(`${prefix}${suffix}`);
    }

    try {
      const batch = writeBatch(db);
      codeSet.forEach((code) => {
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
        batch.set(doc(db, "activationCodes", code), docData);
      });
      await batch.commit();
      document.getElementById("voucherCode").value = "";
      document.getElementById("voucherNote").value = "";
      showToast(`Generated ${codeSet.size} voucher code(s) for ${chosen.nameEn}`);
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("voucherForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const plans = effectivePlans();
    const selectedId = document.getElementById("voucherPlanSelect").value;
    const chosen = plans.find((p) => p.planId === selectedId) || plans[0];
    if (!chosen) return;

    const rawCode = document.getElementById("voucherCode").value.trim();
    const clean = sanitizeCodeId(rawCode || `MV${chosen.code.slice(0, 3)}${Math.floor(1000 + Math.random() * 9000)}`);
    const code = clean.length >= 4 ? clean : `MV${clean.padEnd(4, "9")}`;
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
  applyTheme(currentTheme);

  document.getElementById("themeToggleBtn")?.addEventListener("click", () => {
    applyTheme(currentTheme === "light" ? "dark" : "light");
  });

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

  document.querySelectorAll("[data-apk-download]").forEach((btn) => {
    btn.addEventListener("click", () => {
      showToast(
        currentLang === "bn"
          ? "সর্বশেষ MirzaViewer APK ডাউনলোড শুরু হচ্ছে..."
          : "Starting latest MirzaViewer APK download..."
      );
    });
  });

  document.querySelectorAll("[data-win-download]").forEach((btn) => {
    btn.addEventListener("click", () => {
      showToast(
        currentLang === "bn"
          ? "সর্বশেষ MirzaViewer Windows (.exe) ডাউনলোড শুরু হচ্ছে..."
          : "Starting latest MirzaViewer Windows (.exe) download..."
      );
    });
  });

  onAuthStateChanged(auth, (user) => {
    currentUser = user;
    updateTopNavAuthUi(user);
  });

  applyLanguage(currentLang);
  attachPublicListeners();

  if (document.body.dataset.page === "account") {
    bindAccountPageEvents();
  }
  if (document.body.dataset.page === "admin") {
    loadPackIntoForm(null);
    bindAdminPageEvents();
  }
});
