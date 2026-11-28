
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
   Monthly Stars - Cream Oil Painting Flower
===================================== */

function createStarPlaceholder() {
  const placeholder = document.createElement("div");
  placeholder.className = "star-photo-placeholder";
  placeholder.setAttribute("aria-label", "奶油油画风格花朵");

  const flower = document.createElement("span");
  flower.className = "cream-flower-illustration";

  placeholder.appendChild(flower);

  return placeholder;
}

/* =====================================
   Monthly Stars - Cream Crown Polaroid
===================================== */

function createStarCard(star, rank) {
  const card = document.createElement("article");

  card.className = "star-card";
  card.dataset.rank = String(rank);

  const rankLabel = document.createElement("div");
  rankLabel.className = "star-rank";
  rankLabel.setAttribute("aria-label", `第${rank}名`);

  rankLabel.innerHTML = `
    <svg viewBox="0 0 48 44" aria-hidden="true">
      <defs>
        <linearGradient id="crownCream${rank}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFF2CB"/>
          <stop offset="55%" stop-color="#E8C98F"/>
          <stop offset="100%" stop-color="#C9A875"/>
        </linearGradient>
      </defs>
      <path
        d="M7 13 L16 21 L24 5 L32 21 L41 13 L37 34 L11 34 Z"
        fill="url(#crownCream${rank})"
        stroke="#C4A16D"
        stroke-width="1.5"
        stroke-linejoin="round"
      />
      <path
        d="M12 29 Q24 33 36 29"
        fill="none"
        stroke="#FFF8E9"
        stroke-width="2"
        opacity=".8"
      />
      <circle cx="7" cy="11" r="3" fill="#F8E5B7"/>
      <circle cx="24" cy="4" r="3" fill="#F8E5B7"/>
      <circle cx="41" cy="11" r="3" fill="#F8E5B7"/>
    </svg>
    <span class="star-rank-number">${rank}</span>
  `;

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
  const container = document.getElementById("monthly-stars-list");

  if (!container) return;

  if (!supabaseClient) {
    showStarsMessage("Supabase 尚未连接，请检查设置 ♡");
    return;
  }

  const { start, end } = getCurrentMonthRange();

  container.innerHTML = `
    <p class="empty-state">正在寻找本月闪闪发光的小明星… ♡</p>
  `;

  try {
    const { data, error } = await supabaseClient
      .from("monthly_stars")
      .select("display_name, description, image_url, sort_order, month")
      .eq("is_active", true)
      .gte("month", start)
      .lt("month", end)
      .order("sort_order", { ascending: true })
      .limit(3);

    if (error) {
      console.error("Monthly stars loading failed:", error);

      showStarsMessage(
        `小明星读取失败 ♡\n错误代码：${error.code || "无"}\n原因：${error.message || "未知错误"}`
      );

      return;
    }

    let sortedStars;

    /* 没有真实资料时，显示临时预览卡片 */
    if (!data || data.length === 0) {
      sortedStars = [
        {
          display_name: "陪陪昵称",
          image_url: "",
          description: "第一名预览",
          sort_order: 1
        },
        {
          display_name: "陪陪昵称",
          image_url: "",
          description: "第二名预览",
          sort_order: 2
        },
        {
          display_name: "陪陪昵称",
          image_url: "",
          description: "第三名预览",
          sort_order: 3
        }
      ];

      console.info("Showing temporary Monthly Stars preview.");
    } else {
      sortedStars = [...data]
        .sort((a, b) => Number(a.sort_order) - Number(b.sort_order))
        .slice(0, 3);
    }

    /* 排列：第二名、第一名、第三名 */
    const visualOrder = [
      sortedStars[1],
      sortedStars[0],
      sortedStars[2]
    ].filter(Boolean);

    const fragment = document.createDocumentFragment();

    visualOrder.forEach((star) => {
      const rank = sortedStars.indexOf(star) + 1;

      fragment.appendChild(createStarCard(star, rank));
    });

    container.replaceChildren(fragment);

    console.info("TT STUDIO Monthly Stars loaded.");

  } catch (error) {
    console.error("Monthly stars error:", error);

    showStarsMessage(
      `小明星读取失败 ♡\n原因：${error.message || "连接发生未知错误"}`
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



/* =========================================
   TT STUDIO — Cream Oil Painting Stars V6
========================================= */

/* 左上角皇冠徽章 */
#monthly-stars-list .star-rank {
  position: absolute;
  z-index: 6;
  top: -12px;
  left: -10px;
  width: 42px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  transform: rotate(-9deg);
  color: #98744c;
  font-size: 12px;
  text-shadow: none;
}

#monthly-stars-list .star-rank svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  filter: drop-shadow(0 2px 3px rgba(130, 99, 60, .18));
}

#monthly-stars-list .star-rank-number {
  position: relative;
  z-index: 1;
  margin-top: 10px;
  color: #896943;
  font-family: Georgia, serif;
  font-size: 13px;
  font-weight: 900;
}

/* 奶油油画花朵占位背景 */
#monthly-stars-list .star-photo-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-height: 100px;
  overflow: hidden;
  background:
    radial-gradient(ellipse at 20% 20%, #fff8e9, transparent 40%),
    linear-gradient(145deg, #f7e8dc, #eee7e9 55%, #f4ead7);
}

/* 手绘感花朵 */
#monthly-stars-list .cream-flower-illustration {
  position: relative;
  width: 58px;
  height: 58px;
  border-radius: 50%;
  background:
    radial-gradient(ellipse 10px 17px at 50% 19%, #f4cfc5 0 70%, transparent 75%),
    radial-gradient(ellipse 10px 17px at 50% 81%, #f4cfc5 0 70%, transparent 75%),
    radial-gradient(ellipse 17px 10px at 19% 50%, #f7d9c8 0 70%, transparent 75%),
    radial-gradient(ellipse 17px 10px at 81% 50%, #f7d9c8 0 70%, transparent 75%),
    radial-gradient(ellipse 12px 16px at 27% 27%, #eed0d9 0 70%, transparent 75%),
    radial-gradient(ellipse 12px 16px at 73% 73%, #eed0d9 0 70%, transparent 75%),
    radial-gradient(circle at 50% 50%, #e6bd78 0 15%, #f7e5b9 17% 23%, transparent 25%);
  filter: drop-shadow(0 3px 4px rgba(157, 119, 102, .15));
}

@media (max-width: 480px) {
  #monthly-stars-list .star-rank {
    width: 36px;
    height: 36px;
    top: -10px;
    left: -8px;
  }

  #monthly-stars-list .star-rank-number {
    font-size: 11px;
  }

  #monthly-stars-list .cream-flower-illustration {
    width: 48px;
    height: 48px;
  }
}
