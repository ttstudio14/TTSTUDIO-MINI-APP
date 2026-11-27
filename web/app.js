
/* =====================================
   TT STUDIO - Customer Mini App
   App Controller + Supabase Connection
===================================== */

(() => {
  "use strict";

  /* =====================================
     Supabase Configuration
  ===================================== */

  const SUPABASE_URL =
    "https://gnhkkbbwdagvjjlgadtc.supabase.co";

  const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_Dx-Bk8oL9vABhvIAIAMTEA_CUuP4Yj9";

  let supabaseClient = null;

  function initializeSupabase() {
    if (!window.supabase?.createClient) {
      console.error("Supabase SDK is not available.");
      return;
    }

    try {
      supabaseClient = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
      );

      console.info("TT STUDIO Supabase connected.");
    } catch (error) {
      console.error("Supabase initialization failed:", error);
    }
  }

  /* =====================================
     Telegram
  ===================================== */

  const telegram = window.Telegram?.WebApp;

  const pageNames = [
    "home",
    "companions",
    "booking",
    "orders",
    "profile"
  ];

  const categoryNames = {
    chat: "陪聊",
    game: "陪玩",
    virtual: "虚拟恋人",
    other: "其他服务"
  };

  const appState = {
    currentPage: "home",
    selectedCategory: null
  };

  /* =====================================
     Telegram initialization
  ===================================== */

  function initializeTelegram() {
    if (!telegram) {
      console.info("Telegram WebApp SDK is not available.");
      return;
    }

    telegram.ready();
    telegram.expand();

    const user = telegram.initDataUnsafe?.user;

    if (user) {
      const firstName = user.first_name || "";
      const lastName = user.last_name || "";
      const fullName = `${firstName} ${lastName}`.trim();

      if (fullName) {
        setWelcomeName(fullName);
      }
    }
  }

  /* =====================================
     Welcome name
  ===================================== */

  function setWelcomeName(name) {
    const welcome = document.getElementById("welcome-name");

    if (!welcome) return;

    welcome.textContent = `欢迎回来，${name} ♡`;
  }

  /* =====================================
     Page navigation
  ===================================== */

  function navigateTo(pageName) {
    if (!pageNames.includes(pageName)) {
      console.warn("Unknown page:", pageName);
      return;
    }

    appState.currentPage = pageName;

    document.querySelectorAll(".page").forEach((page) => {
      page.classList.toggle(
        "active",
        page.id === `page-${pageName}`
      );
    });

    document.querySelectorAll(".nav-item").forEach((button) => {
      const isActive =
        button.dataset.navigate === pageName;

      button.classList.toggle("active", isActive);

      if (isActive) {
        button.setAttribute("aria-current", "page");
      } else {
        button.removeAttribute("aria-current");
      }
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  /* =====================================
     Service category selection
  ===================================== */

  function selectCategory(category) {
    if (!categoryNames[category]) return;

    appState.selectedCategory = category;

    const selectedServices =
      document.getElementById("booking-selected-services");

    if (selectedServices) {
      selectedServices.textContent =
        `已选择服务分类：${categoryNames[category]}`;
    }

    navigateTo("booking");
  }

  /* =====================================
     Navigation button events
  ===================================== */

  function bindNavigation() {
    document.querySelectorAll("[data-navigate]").forEach((button) => {
      button.addEventListener("click", () => {
        navigateTo(button.dataset.navigate);
      });
    });
  }

  /* =====================================
     Homepage service category events
  ===================================== */

  function bindCategoryButtons() {
    document.querySelectorAll("[data-category]").forEach((button) => {
      button.addEventListener("click", () => {
        selectCategory(button.dataset.category);
      });
    });
  }

  /* =====================================
     App startup
  ===================================== */

  function startApp() {
    initializeSupabase();
    initializeTelegram();
    bindNavigation();
    bindCategoryButtons();
    navigateTo("home");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startApp);
  } else {
    startApp();
  }

  /* =====================================
     Public app interface
  ===================================== */

  window.TTStudio = {
    navigateTo,

    selectCategory,

    getSupabase() {
      return supabaseClient;
    },

    getState() {
      return {
        currentPage: appState.currentPage,
        selectedCategory: appState.selectedCategory
      };
    }
  };

})();
