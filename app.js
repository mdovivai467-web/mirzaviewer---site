(function () {
  const STORAGE_LANG_KEY = "mirza_site_lang";
  const DEFAULT_LANG = "en";

  const PRICING = {
    monthly: {
      bdt: "৳149",
      usd: "$1.99",
      enPeriod: "/ month",
      bnPeriod: "/ মাস"
    },
    yearly: {
      bdt: "৳1,199",
      usd: "$14.99",
      enPeriod: "/ year (Save 33%)",
      bnPeriod: "/ বছর (৩৩% সাশ্রয়)"
    },
    lifetime: {
      bdt: "৳2,999",
      usd: "$29.99",
      enPeriod: "one-time",
      bnPeriod: "এককালীন"
    }
  };

  let currentLang = localStorage.getItem(STORAGE_LANG_KEY) === "bn" ? "bn" : DEFAULT_LANG;
  let currentCycle = "monthly";

  function applyLanguage(lang) {
    currentLang = lang === "bn" ? "bn" : "en";
    localStorage.setItem(STORAGE_LANG_KEY, currentLang);
    document.documentElement.lang = currentLang === "bn" ? "bn" : "en";

    document.querySelectorAll("[data-en][data-bn]").forEach((el) => {
      const text = el.getAttribute("data-" + currentLang);
      if (text !== null) {
        el.textContent = text;
      }
    });

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lang === currentLang);
    });

    renderPricing();
  }

  function renderPricing() {
    const priceMain = document.getElementById("proPriceMain");
    const priceAlt = document.getElementById("proPriceAlt");
    const pricePeriod = document.getElementById("proPricePeriod");
    const cycleInfo = PRICING[currentCycle] || PRICING.monthly;

    if (priceMain) priceMain.textContent = cycleInfo.bdt;
    if (priceAlt) priceAlt.textContent = "(" + cycleInfo.usd + ")";
    if (pricePeriod) {
      pricePeriod.textContent = currentLang === "bn" ? cycleInfo.bnPeriod : cycleInfo.enPeriod;
    }

    document.querySelectorAll(".cycle-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.cycle === currentCycle);
    });
  }

  function showToast(message) {
    const toast = document.getElementById("siteToast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(window.__mirzaToastTimer);
    window.__mirzaToastTimer = setTimeout(() => {
      toast.classList.remove("show");
    }, 3200);
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => applyLanguage(btn.dataset.lang));
    });

    document.querySelectorAll(".cycle-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentCycle = btn.dataset.cycle || "monthly";
        renderPricing();
      });
    });

    const menuBtn = document.getElementById("mobileMenuBtn");
    const navLinks = document.getElementById("navLinks");
    if (menuBtn && navLinks) {
      menuBtn.addEventListener("click", () => {
        navLinks.classList.toggle("open");
      });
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
        const email = "mdovivai467@gmail.com";
        try {
          await navigator.clipboard.writeText(email);
          showToast(
            currentLang === "bn"
              ? "সাপোর্ট ইমেইল কপি হয়েছে: " + email
              : "Copied support email: " + email
          );
        } catch (_err) {
          showToast(email);
        }
      });
    }

    const downloadButtons = document.querySelectorAll("[data-apk-download]");
    downloadButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        showToast(
          currentLang === "bn"
            ? "GitHub Releases থেকে সর্বশেষ MirzaViewer APK ডাউনলোড পেজ খোলা হচ্ছে..."
            : "Opening latest MirzaViewer APK release on GitHub..."
        );
      });
    });

    applyLanguage(currentLang);
  });
})();
