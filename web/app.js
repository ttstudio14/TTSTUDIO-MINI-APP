
/* =====================================
   TT STUDIO - Customer Mini App
   App Controller + Supabase Connection
   Monthly Stars Integration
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
     Monthly Stars - Date helpers
  ===================================== */

  function getCurrentMonthRange() {
    const now = new Date();

    const year = now.getFullYear();
    const month = now.getMonth();

    const start = new Date(year, month, 1);
    const end = new Date(year, month + 1, 1);

    function formatDate(date) {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, "0");
      const d = String(date.getDate()).padStart(2, "0");

      return `${y}-${m}-${d}`;
    }

    return {
      start: formatDate(start),
      end: formatDate(end)
    };
  }

  /* =====================================
     Monthly Stars - Empty state
  ===================================== */

  function showStarsMessage(message) {
    const container =
      document.getElementById("monthly-stars-list");

    if (!container) return;

    const paragraph = document.createElement("p");

    paragraph.className = "empty-state";
    paragraph.textContent = message;

    container.replaceChildren(paragraph);
  }

  /* =====================================
     Monthly Stars - Photo placeholder
  ===================================== */

  function createStarPlaceholder() {
    const placeholder = document.createElement("div");

    placeholder.className = "star-photo-placeholder";
    placeholder.textContent = "🌷";

    return placeholder;
  }

  /* =====================================
     Monthly Stars - Create Polaroid
  ===================================== */

  function createStarCard(star, rank) {
    const card = document.createElement("article");

    card.className = "star-card";
    card.dataset.rank = String(rank);

    const rankLabel = document.createElement("div");

    rankLabel.className = "star-rank";
    rankLabel.textContent = `👑 第${rank}名`;

    const photoFrame = document.createElement("div");

    photoFrame.className = "star-photo-frame";

    const imageUrl =
      typeof star.image_url === "string"
        ? star.image_url.trim()
        : "";

    if (imageUrl) {
      const image = document.createElement("img");

      image.src = imageUrl;
      image.alt = star.display_name || "本月小明星";
      image.loading = "lazy";
      image.decoding = "async";

      image.addEventListener("error", () => {
        image.replaceWith(createStarPlaceholder());
      }, { once: true });

      photoFrame.appendChild(image);
    } else {
      photoFrame.appendChild(createStarPlaceholder());
    }

    const name = document.createElement("span");

    name.className = "star-name";
    name.textContent = star.display_name || "小明星";

    card.appendChild(rankLabel);
    card.appendChild(photoFrame);
    card.appendChild(name);

    if (star.description) {
      card.title = star.description;
    }

    return card;
  }

  /* =====================================
     Monthly Stars - Load from Supabase
  ===================================== */

  async function loadMonthlyStars() {
    const container =
      document.getElementById("monthly-stars-list");

    if (!container) return;

    if (!supabaseClient) {
      showStarsMessage("小明星名单准备中～");
      return;
    }

    const { start, end } = getCurrentMonthRange();

try {
  console.log("Supabase URL:", SUPABASE_URL);
  console.log("Supabase client:", !!supabaseClient);
  console.log("Monthly stars date range:", start, end);

  const { data, error } = await supabaseClient
    .from("monthly_stars")
    .select("display_name, description, image_url, sort_order, month")
    .eq("is_active", true)
    .gte("month", start)
    .lt("month", end)
    .order("sort_order", { ascending: true })
    .limit(3);

      if (error) {
        console.error("Monthly stars loading failed:", {
  message: error.message,
  details: error.details,
  hint: error.hint,
  code: error.code
});

        showStarsMessage(
          "小明星资料暂时无法读取，请稍后再试 ♡"
        );

        return;
      }

      if (!data || data.length === 0) {
        showStarsMessage("本月小明星名单准备中～");
        return;
      }

      const sortedStars = [...data].sort((a, b) => {
        return Number(a.sort_order) - Number(b.sort_order);
      }).slice(0, 3);

      // 视觉顺序：第二名、第一名、第三名
      const visualOrder = [
        sortedStars[1],
        sortedStars[0],
        sortedStars[2]
      ].filter(Boolean);

      const fragment = document.createDocumentFragment();

      visualOrder.forEach((star) => {
        const rank = sortedStars.indexOf(star) + 1;

        fragment.appendChild(
          createStarCard(star, rank)
        );
      });

      container.replaceChildren(fragment);

      console.info("TT STUDIO Monthly Stars loaded.");

    } catch (error) {
      console.error("Monthly stars error:", error);

      showStarsMessage(
        "小明星资料暂时无法读取，请稍后再试 ♡"
      );
    }
  }

  /* =====================================
     App startup
  ===================================== */

  function startApp() {
    initializeSupabase();
    initializeTelegram();
    bindNavigation();
    bindCategoryButtons();

    loadMonthlyStars();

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

    refreshMonthlyStars: loadMonthlyStars,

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
