
/* =====================================
   TT STUDIO - Customer Mini App
   App Controller + Supabase Connection
   Monthly Stars Integration
===================================== */

(() => {
  "use strict";

  /* Supabase Configuration */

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

  async function restoreAdminSession() {
    const { data: { session } } =
      await supabaseClient.auth.getSession();

    if (!session) return;

    const { data: profile } = await supabaseClient
      .from("profiles")
      .select("role, is_active")
      .eq("id", session.user.id)
      .maybeSingle();

    if (
      profile?.role === "admin" &&
      profile?.is_active === true
    ) {
      appState.isAdmin = true;

      document.getElementById(
        "owner-entry-section"
      ).hidden = false;
    }
  }
   
  /* Telegram */

  const telegram = window.Telegram?.WebApp;

  const pageNames = [
  "home",
  "companions",
  "booking",
  "customer-details",
  "matching",
  "orders",
  "order-detail",
  "profile",
  "profile-details",
  "login",
  "admin"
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

   const bookingDurationQuantities = {};
   
  function initializeTelegram() {
    if (!telegram) return;

    telegram.ready();
    telegram.expand();

    const user = telegram.initDataUnsafe?.user;

    if (user) {
      const fullName = [
        user.first_name || "",
        user.last_name || ""
      ].join(" ").trim();

      if (fullName) setWelcomeName(fullName);
    }
  }

  /* Welcome name */

  function setWelcomeName(name) {
    const welcome = document.getElementById("welcome-name");
    if (!welcome) return;

    welcome.textContent = `欢迎回来，${name} ♡`;
  }

    /* Owner Dashboard State */

  appState.isAdmin = false;

  async function adminLogin(email, password) {
    if (!supabaseClient) {
      return { success: false, message: "Supabase 尚未连接 ♡" };
    }

    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      return { success: false, message: "邮箱或密码不正确 ♡" };
    }

    const { data: profile, error: profileError } = await supabaseClient
      .from("profiles")
      .select("role, is_active")
      .eq("id", data.user.id)
      .maybeSingle();

    if (
      profileError ||
      !profile ||
      profile.role !== "admin" ||
      profile.is_active !== true
    ) {
      await supabaseClient.auth.signOut();

      return {
        success: false,
        message: "这个账号没有老板权限 ♡"
      };
    }

    appState.isAdmin = true;
     document.getElementById("owner-entry-section").hidden = false;
    navigateTo("admin");

    return { success: true };
  }
   
   /* Navigation */

  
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
    const active = button.dataset.navigate === pageName;

    button.classList.toggle("active", active);

    if (active) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  });

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

  if (pageName === "orders") {
    loadCustomerOrders();
  }
}

   
  /* Service category selection */



/* Service category selection — Inline Expansion */

const bookingSelections = {
  chat: [],
  other: [],
  game: {
    platform: "",
    name: "",
    type: ""
  },
  virtual: {
  mode: "",
  duration: "",
  quantities: {
    "1小时": 0,
    "1天": 0,
    "1星期": 0,
    "1个月": 0
  }
},
  extras: []
};

const simpleServiceOptions = {
  chat: ["打字", "语音条", "语音通话", "视频通话", "树洞"],
  other: ["哄睡", "挂睡", "叫醒", "陪看", "头像单"]
};


function getBookingDurationServices() {
  const services = [];

  bookingSelections.chat.forEach(name => {
    services.push({
      key: `chat:${name}`,
      name
    });
  });

  if (bookingSelections.game.platform && bookingSelections.game.type) {
    const game = bookingSelections.game;
    services.push({
      key: `game:${game.platform}-${game.type}`,
      name: `陪玩（${game.platform}・${game.type}）`
    });
  }

  bookingSelections.other.forEach(name => {
  services.push({
    key: `other:${name}`,
    name
  });
});

  return services;
}

function getBookingDuration(key) {
  if (!bookingDurationQuantities[key]) {
    bookingDurationQuantities[key] = {
      30: 0,
      60: 0,
      day: 0
    };
  }

  return bookingDurationQuantities[key];
}

function getBookingTotalMinutes() {
  return getBookingDurationServices().reduce((total, service) => {
    const quantity = getBookingDuration(service.key);

    return total +
  quantity[30] * 30 +
  quantity[60] * 60 +
  (quantity.day || 0) * 1440;
  }, 0);
}

function renderBookingServiceDurations() {
  const container = document.getElementById(
    "booking-service-duration-list"
  );

  if (!container) return;

  const services = getBookingDurationServices();
     const activeKeys = new Set(
    services.map(service => service.key)
  );

  Object.keys(bookingDurationQuantities).forEach(key => {
    if (!activeKeys.has(key)) {
      delete bookingDurationQuantities[key];
    }
  });

  if (services.length === 0) {
    container.innerHTML = `
      <p class="booking-duration-empty">
        请选择服务后设置时长 ♡
      </p>
    `;
    return;
  }

  container.innerHTML = services.map(service => {
    const quantity = getBookingDuration(service.key);
    if (service.key === "other:头像单") {
      return `
        <div class="booking-service-duration">
          <div class="booking-service-duration-header">
  <p class="booking-service-duration-name">头像单</p>
  <button
    type="button"
    class="booking-service-remove"
    data-remove-booking-service="${service.key}">
    ×
  </button>
</div>

          <div class="booking-hour-quantity avatar-quantity">
  <div class="avatar-quantity-info">
    <strong>选择数量</strong>
    <small>每份固定 1 天 · RM18</small>
  </div>

  <button
    type="button"
    data-service-day-change="-1"
    data-service-key="${service.key}">
    −
  </button>

  <span>${quantity.day || 0}</span>

  <button
    type="button"
    data-service-day-change="1"
    data-service-key="${service.key}">
    +
  </button>
</div>
        </div>
      `;
    }
    return `
      <div class="booking-service-duration">
        <div class="booking-service-duration-header">
  <p class="booking-service-duration-name">${service.name}</p>
  <button
    type="button"
    class="booking-service-remove"
    data-remove-booking-service="${service.key}">
    ×
  </button>
</div>


        <div class="booking-duration-choices">
          <button
            type="button"
            data-service-duration-toggle="30"
            data-service-key="${service.key}"
            class="booking-duration-button ${quantity[30] === 1 ? "selected" : ""}">
            30分钟
          </button>

          <div class="booking-hour-choice">
            <button
              type="button"
              data-service-duration-hour="1"
              data-service-key="${service.key}"
              class="booking-duration-button ${quantity[60] > 0 ? "selected" : ""}">
              1小时
            </button>

            ${quantity[60] > 0 ? `
              <div class="booking-hour-quantity">
                <button
                  type="button"
                  data-service-duration-change="-1"
                  data-service-key="${service.key}">
                  −
                </button>

                <span>${quantity[60]}</span>

                <button
                  type="button"
                  data-service-duration-change="1"
                  data-service-key="${service.key}">
                  +
                </button>
              </div>
            ` : ""}
          </div>
        </div>
      </div>
    `;
    }).join("") + `
    <p class="booking-duration-tip">
      ♡ 小贴士：30分钟和1小时可以同时选择，但是30分钟只限按一次 预约总时长会自动计算噢～
    </p>
  `;
}

   
   function updateBookingPrice() {
  const details = document.getElementById("booking-price-details");
  const totalElement = document.getElementById("booking-final-total");

  if (!details || !totalElement) return;

  const prices = {
    chat: {
      "打字": { 30: 7, 60: 13 },
      "树洞": { 30: 7, 60: 13 },
      "语音条": { 30: 10, 60: 16 },
      "语音通话": { 30: 14, 60: 22 },
      "视频通话": { 30: 20, 60: 30 }
    },
    game: {
      "端游-技术": { 30: 20, 60: 35 },
      "端游-娱乐": { 30: 14, 60: 21 },
      "手游-技术": { 30: 13, 60: 18 },
      "手游-娱乐": { 30: 10, 60: 15 }
    },
    other: {
      "哄睡": { 30: 15, 60: 20 },
      "挂睡": { 30: 5, 60: 8 },
      "叫醒": { 30: 9, 60: 14 },
      "陪看": { 30: 15, 60: 25 }
    }
  };

    const lines = [];
  let total = 0;

  function addDurationService(name, rate, durationKey) {
    if (!rate) return;

    const quantity = getBookingDuration(durationKey);
    const qty30 = quantity[30] || 0;
    const qty60 = quantity[60] || 0;

    const amount = rate[30] * qty30 + rate[60] * qty60;

    if (amount > 0) {
      const totalServiceMinutes = qty30 * 30 + qty60 * 60;
      const serviceHours = Math.floor(totalServiceMinutes / 60);
      const serviceMinutes = totalServiceMinutes % 60;

      const durationText = serviceMinutes === 0
        ? `${serviceHours}小时`
        : serviceHours === 0
          ? `${serviceMinutes}分钟`
          : `${serviceHours}小时${serviceMinutes}分钟`;

      lines.push(`<p>${name} × ${durationText}：RM${amount.toFixed(2)}</p>`);
      total += amount;
    }
  }

  bookingSelections.chat.forEach(name => {
    addDurationService(name, prices.chat[name], `chat:${name}`);
  });

  if (bookingSelections.game.platform && bookingSelections.game.type) {
    const key = `${bookingSelections.game.platform}-${bookingSelections.game.type}`;
    addDurationService(
  `陪玩（${bookingSelections.game.platform}・${bookingSelections.game.type}）`,
  prices.game[key],
  `game:${key}`
);
  }

  bookingSelections.other.forEach(name => {
  if (name === "头像单") {
    const quantity = getBookingDuration(`other:${name}`);
    const amount = (quantity.day || 0) * 18;

    if (amount > 0) {
      lines.push(`<p>头像单 × ${quantity.day}天：RM${amount.toFixed(2)}</p>`);
      total += amount;
    }
  } else {
    addDurationService(name, prices.other[name], `other:${name}`);
  }
});

  const virtualPrices = {
    "1小时": { "不买断": 30, "买断": 40 },
    "1天": { "不买断": 259, "买断": 348 },
    "1星期": { "不买断": 838, "买断": 888 },
    "1个月": { "不买断": 2179, "买断": 2388 }
  };

  if (bookingSelections.virtual.mode) {
  Object.entries(bookingSelections.virtual.quantities).forEach(
    ([duration, quantity]) => {
      if (quantity <= 0) return;

      const unitPrice = virtualPrices[duration]?.[
        bookingSelections.virtual.mode
      ];

      if (unitPrice === undefined) return;

      const amount = unitPrice * quantity;

      lines.push(
        `<p>虚拟恋人（${duration} × ${quantity}）：RM${amount.toFixed(2)}</p>`
      );

      total += amount;
    }
  );
}

  const hasVirtual = !!bookingSelections.virtual.mode;
const hasChat = bookingSelections.chat.length > 0;
const hasGame = !!bookingSelections.game.platform;

const eligibleOther = ["哄睡", "叫醒", "头像单"];

const hasEligibleOther = bookingSelections.other.some(item =>
  eligibleOther.includes(item)
);

const sweetEligible =
  !hasVirtual && (hasChat || hasGame || hasEligibleOther);

const winEligible =
  !hasVirtual && hasGame;

if (sweetEligible && bookingSelections.extras.includes("甜蜜单")) {
  lines.push("<p>甜蜜单：RM3.00</p>");
  total += 3;
}

if (winEligible && bookingSelections.extras.includes("包赢")) {
  lines.push("<p>包赢：RM10.00</p>");
  total += 10;
}

  // 夜单费用：11:30 PM 至早上 7:00 AM 前
  const bookingHour = Number(
    document.getElementById("booking-hour")?.value
  );
  const bookingMinute = Number(
    document.getElementById("booking-minute")?.value
  );
  const bookingPeriod =
    document.getElementById("booking-period")?.value;

  if (lines.length > 0 && bookingPeriod && bookingHour > 0) {
    const hour24 =
      (bookingHour % 12) + (bookingPeriod === "PM" ? 12 : 0);

    const startMinutes = hour24 * 60 + bookingMinute;

    if (startMinutes >= 1410 || startMinutes < 420) {
      lines.push("<p>夜单费用：RM5.00</p>");
      total += 5;
    }
  }
      
  if (lines.length === 0) {
    details.textContent = "请选择服务后查看价格哟～";
  } else {
    details.innerHTML = lines.join("");
  }

  totalElement.textContent = `RM${total.toFixed(2)}`;
}

function renderBookingExtraOptions(container, category) {
  if (!container) {
    category = category || appState.selectedCategory;

    const card = document.querySelector(
      `#booking-category-grid [data-booking-category="${category}"]`
    );

    container = card?.querySelector(
      ".booking-category-inline-content"
    );
  }

  if (container?.classList.contains("booking-game-next")) {
    container = container.closest(
      ".booking-category-inline-content"
    );
  }

  if (!container) return;

  category = category || appState.selectedCategory;

  const oldBox = container.querySelector(
    ".booking-extra-services"
  );

  if (oldBox) oldBox.remove();

  if (category === "virtual") {
  bookingSelections.extras = [];
  return;
}
  const hasChat = bookingSelections.chat.length > 0;
  const hasGame = !!bookingSelections.game.platform;

  const eligibleOther = ["哄睡", "叫醒", "头像单"];

const hasEligibleOther = bookingSelections.other.some(item =>
  eligibleOther.includes(item)
);

const hasLockedOther = bookingSelections.other.some(item =>
  ["挂睡", "陪看"].includes(item)
);

const sweetEligible =
  (category === "chat" && hasChat) ||
  (category === "game" && hasGame) ||
  (
    category === "other" &&
    hasEligibleOther &&
    !hasLockedOther
  );

  const winEligible =
    category === "game" && hasGame;

  const eligible = [];

  if (sweetEligible) eligible.push("甜蜜单");
  if (winEligible) eligible.push("包赢");

  bookingSelections.extras =
    bookingSelections.extras.filter(item =>
      eligible.includes(item)
    );

  const box = document.createElement("div");
  box.className = "booking-extra-services";

  box.innerHTML = `
  <p class="booking-inline-subtitle">♡ 额外服务</p>

  <div class="booking-inline-options">
    <button
      type="button"
      data-booking-extra="甜蜜单"
      class="${bookingSelections.extras.includes("甜蜜单") ? "selected" : ""}"
      ${sweetEligible || bookingSelections.virtual.mode ? "" : "disabled"}
    >
      甜蜜单
    </button>

    ${category === "game" ? `
      <button
        type="button"
        data-booking-extra="包赢"
        class="${bookingSelections.extras.includes("包赢") ? "selected" : ""}"
        ${winEligible ? "" : "disabled"}
      >
        包赢
      </button>
    ` : ""}
  </div>
`;

  box.addEventListener("click", event => {
    const button = event.target.closest("[data-booking-extra]");

    if (!button || button.disabled) return;

    const name = button.dataset.bookingExtra;if (
      name === "甜蜜单" &&
      bookingSelections.virtual.mode
    ) {
      showBookingNoticeModal(
       "虚拟恋人已经有甜蜜服务啦！\n所以不用再额外加甜蜜单嗷～"
      );
      return;
    }

    if (bookingSelections.extras.includes(name)) {
      bookingSelections.extras =
        bookingSelections.extras.filter(item => item !== name);
    } else {
      bookingSelections.extras.push(name);
    }

    renderBookingExtraOptions(container, category);
    updateBookingPrice();
  });

  container.appendChild(box);
}
   
function selectCategory(category) {
  if (!categoryNames[category]) return;

  navigateTo("booking");
  openBookingCategory(category);
}

function openBookingCategory(category) {
  if (!categoryNames[category]) return;

  const grid = document.getElementById("booking-category-grid");
  if (!grid) return;

  appState.selectedCategory = category;

  grid.querySelectorAll("[data-booking-category]").forEach(card => {
    const isSelected = card.dataset.bookingCategory === category;

    card.hidden = !isSelected;
    card.classList.toggle("is-expanded", isSelected);

    if (!isSelected) return;

    let content = card.querySelector(".booking-category-inline-content");

    if (!content) {
      content = document.createElement("div");
      content.className = "booking-category-inline-content";

      content.addEventListener("click", event => {
        event.stopPropagation();
      });

      card.appendChild(content);
    }

    renderBookingCategoryContent(category, content);
  });

  grid.classList.add("has-expanded-card");

  const oldPanel = document.getElementById("booking-category-panel");
  if (oldPanel) oldPanel.hidden = true;
}

function renderBookingCategoryContent(category, container) {
  const title = categoryNames[category];

  let html = `
    <div class="booking-inline-heading">
      <span>${title} · 选择服务</span>
      <button type="button" class="booking-inline-close">收起 ×</button>
    </div>
  `;

  if (category === "chat" || category === "other") {
    html += `
      <div class="booking-inline-options">
        ${simpleServiceOptions[category].map(option => `
          <label class="booking-inline-option">
            <input
              type="checkbox"
              value="${option}"
              data-inline-service="${category}"
              ${bookingSelections[category].includes(option) ? "checked" : ""}
            >
            <span>${option}</span>
          </label>
        `).join("")}
      </div>
    `;
  }

  if (category === "game") {
    html += `
      <p class="booking-inline-subtitle">选择游戏平台</p>

      <div class="booking-inline-options">
        <button type="button"
          data-game-platform="端游"
          class="${bookingSelections.game.platform === "端游" ? "selected" : ""}">
          端游
        </button>

        <button type="button"
          data-game-platform="手游"
          class="${bookingSelections.game.platform === "手游" ? "selected" : ""}">
          手游
        </button>
      </div>

      <div class="booking-game-next"></div>
    `;
  }

  if (category === "virtual") {
    html += `
      <p class="booking-inline-subtitle">选择陪伴模式</p>

      <div class="booking-inline-options">
        <button type="button"
          data-virtual-mode="买断"
          class="${bookingSelections.virtual.mode === "买断" ? "selected" : ""}">
          买断
        </button>

        <button type="button"
          data-virtual-mode="不买断"
          class="${bookingSelections.virtual.mode === "不买断" ? "selected" : ""}">
          不买断
        </button>
      </div>

      <div class="booking-virtual-next"></div>
    `;
  }

  container.innerHTML = html;

  container.querySelector(".booking-inline-close")
    ?.addEventListener("click", closeBookingCategory);

  /* Chat and Other multi-selection */

  container.querySelectorAll("[data-inline-service]")
  .forEach(input => {
    input.addEventListener("change", () => {
             if (
        input.checked &&
        category === "chat" &&
        ["打字", "语音条"].includes(input.value) &&
        bookingSelections.virtual.mode
      ) {
        input.checked = false;
        showBookingNoticeModal("虚拟恋人已经包含打字和语音条服务啦！\n所以这两项就不用再另外选择一次嗷～");
        return;
      }
      const selected = bookingSelections[category];

      if (input.checked && !selected.includes(input.value)) {
        selected.push(input.value);
      } else if (!input.checked) {
        bookingSelections[category] =
          selected.filter(item => item !== input.value);
      }

      renderBookingExtraOptions(container, category);
      renderBookingServiceDurations();
      window.updateBookingTime();
      updateBookingPrice();
    });
  });

renderBookingExtraOptions(container, category);
   
  /* Game platform */

  container.querySelectorAll("[data-game-platform]")
  .forEach(button => {
    button.addEventListener("click", () => {
      const selectedPlatform = button.dataset.gamePlatform;

      if (bookingSelections.game.platform === selectedPlatform) {
        bookingSelections.game.platform = "";
        bookingSelections.game.name = "";
        bookingSelections.game.type = "";
      } else {
        bookingSelections.game.platform = selectedPlatform;
        bookingSelections.game.name = "";
        bookingSelections.game.type = "";
      }

      renderBookingCategoryContent(category, container);
      renderBookingExtraOptions(container, category);
      renderBookingServiceDurations();
      window.updateBookingTime();
      updateBookingPrice();
    });
  });

  if (category === "game" && bookingSelections.game.platform) {
    renderGameNext(container);
  }

  /* Virtual Lover mode */

  container.querySelectorAll("[data-virtual-mode]")
  .forEach(button => {
    button.addEventListener("click", () => {
      const selectedMode = button.dataset.virtualMode;

             if (
        bookingSelections.virtual.mode !== selectedMode &&
        bookingSelections.chat.some(name =>
          ["打字", "语音条"].includes(name)
        )
      ) {
        showBookingNoticeModal("虚拟恋人已经包含打字和语音条服务啦！\n所以这两项就不用再另外选择一次嗷～");
        return;
      }

      if (bookingSelections.virtual.mode === selectedMode) {
        bookingSelections.virtual.mode = "";
        bookingSelections.virtual.duration = "";
      } else {
        bookingSelections.virtual.mode = selectedMode;
        bookingSelections.virtual.duration = "";
      }

      renderBookingCategoryContent(category, container);
      renderBookingExtraOptions(container, category);
      updateBookingTime();
      updateBookingPrice();
    });
  });

  if (category === "virtual" && bookingSelections.virtual.mode) {
    renderVirtualNext(container);
  }
}

/* Game selection content */

function renderGameNext(container) {
  const next = container.querySelector(".booking-game-next");
  if (!next) return;

  next.innerHTML = `
    <p class="booking-inline-subtitle">选择游戏</p>

    <input
      type="text"
      class="booking-inline-text-input"
      placeholder="输入游戏名称"
    >

    <p class="booking-inline-subtitle">选择陪玩类型</p>

    <div class="booking-inline-options">
      <button type="button"
        data-game-type="技术"
        class="${bookingSelections.game.type === "技术" ? "selected" : ""}">
        技术
      </button>

      <button type="button"
        data-game-type="娱乐"
        class="${bookingSelections.game.type === "娱乐" ? "selected" : ""}">
        娱乐
      </button>
    </div>
  `;

  const nameInput = next.querySelector(".booking-inline-text-input");
  nameInput.value = bookingSelections.game.name;

  nameInput.addEventListener("input", () => {
    bookingSelections.game.name = nameInput.value;
  });

  next.querySelectorAll("[data-game-type]")
  .forEach(button => {
    button.addEventListener("click", () => {
      const selectedType = button.dataset.gameType;

      if (bookingSelections.game.type === selectedType) {
        bookingSelections.game.type = "";
      } else {
        bookingSelections.game.type = selectedType;
      }

      renderGameNext(container);
      renderBookingServiceDurations();
      window.updateBookingTime();
      updateBookingPrice();
    });
  });
   renderBookingExtraOptions(next, "game");
}

/* Virtual Lover selection content */

function renderVirtualNext(container) {
  const next = container.querySelector(".booking-virtual-next");
  if (!next) return;

  const durations = ["1小时", "1天", "1星期", "1个月"];

  next.innerHTML = `
    <p class="booking-inline-subtitle">选择陪伴时长及数量</p>

    <div class="booking-virtual-duration-list">
      ${durations.map(duration => `
        <div class="booking-service-duration">
          <div class="booking-service-duration-header">
  <p class="booking-service-duration-name">${duration}</p>
  <button
    type="button"
    class="booking-service-remove"
    data-remove-virtual-duration="${duration}">
    ×
  </button>
</div>

          <div class="booking-hour-quantity">
            <button
              type="button"
              data-virtual-quantity-change="-1"
              data-virtual-duration="${duration}">
              −
            </button>

            <span>${bookingSelections.virtual.quantities[duration] || 0}</span>

            <button
              type="button"
              data-virtual-quantity-change="1"
              data-virtual-duration="${duration}">
              +
            </button>
          </div>
        </div>
      `).join("")}
    </div>
  `;

     next.querySelectorAll("[data-remove-virtual-duration]")
    .forEach(button => {
      button.addEventListener("click", () => {
        const duration = button.dataset.removeVirtualDuration;

        bookingSelections.virtual.quantities[duration] = 0;

        bookingSelections.virtual.duration =
          durations.find(item =>
            bookingSelections.virtual.quantities[item] > 0
          ) || "";

        renderVirtualNext(container);
        updateBookingTime();
        updateBookingPrice();
      });
    });
   
  next.querySelectorAll("[data-virtual-quantity-change]")
    .forEach(button => {
      button.addEventListener("click", () => {
        const duration = button.dataset.virtualDuration;
        const change = Number(button.dataset.virtualQuantityChange);

        const quantities = bookingSelections.virtual.quantities;

        quantities[duration] = Math.max(
          0,
          (quantities[duration] || 0) + change
        );

        bookingSelections.virtual.duration =
          durations.find(item => quantities[item] > 0) || "";

        renderVirtualNext(container);
        updateBookingTime();
        updateBookingPrice();
      });
    });
}
   
/* Close category */

function closeBookingCategory() {
  const grid = document.getElementById("booking-category-grid");
  if (!grid) return;

  grid.classList.remove("has-expanded-card");

  grid.querySelectorAll("[data-booking-category]").forEach(card => {
    card.hidden = false;
    card.classList.remove("is-expanded");

    const content = card.querySelector(
      ".booking-category-inline-content"
    );

    if (content) content.remove();
  });

  appState.selectedCategory = null;
}



function bindNavigation() {
  document.querySelectorAll("[data-navigate]").forEach(button => {
    button.addEventListener("click", () => {
      navigateTo(button.dataset.navigate);
    });
  });
}


let currentOrderFilter = "ongoing";

async function loadCustomerOrders() {
  const container = document.getElementById("customer-orders");
  if (!container || !supabaseClient) return;

  container.textContent = "正在整理你的订单 ♡";

  const { data: { session }, error: sessionError } =
    await supabaseClient.auth.getSession();

  if (sessionError || !session) {
    container.textContent = "请先登录，才能查看订单记录哦 ♡";
    return;
  }

  const [bookingResult, refundResult] = await Promise.all([
    supabaseClient
      .from("bookings")
      .select("*")
      .eq("customer_id", session.user.id)
      .order("created_at", { ascending: false }),

    supabaseClient
      .from("refunds")
      .select("booking_id")
      .eq("status", "completed")
  ]);

  if (bookingResult.error) {
    console.error("读取订单失败：", bookingResult.error);
    container.textContent = "订单读取失败，请稍后再试 ♡";
    return;
  }

  if (refundResult.error) {
    console.error("读取退款记录失败：", refundResult.error);
    container.textContent = "退款记录读取失败，请稍后再试 ♡";
    return;
  }

  const bookings = bookingResult.data || [];
  const refundedIds = new Set(
    (refundResult.data || []).map(item => item.booking_id)
  );

  let filteredOrders = [];

  switch (currentOrderFilter) {
    case "ongoing":
      filteredOrders = bookings.filter(order =>
  ["pending", "matching", "waiting_customer", "confirmed", "in_progress"]
    .includes(order.status)
);
      break;

    case "completed":
      filteredOrders = bookings.filter(
        order => order.status === "completed"
      );
      break;

    case "cancelled":
      filteredOrders = bookings.filter(
        order => order.status === "cancelled"
      );
      break;

    case "refunded":
      filteredOrders = bookings.filter(
        order => refundedIds.has(order.id)
      );
      break;

    case "saved":
      filteredOrders = bookings.filter(
        order => order.is_saved === true
      );
      break;
  }

  container.replaceChildren();

  if (filteredOrders.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "这里暂时还没有订单记录哦～";
    container.appendChild(empty);
    return;
  }

    filteredOrders.forEach(order => {
    const card = document.createElement("div");
    card.className = "customer-order-card";

    const top = document.createElement("div");
    top.className = "customer-order-top";

    const number = document.createElement("p");
    number.className = "customer-order-number";
    number.textContent = `订单编号：${order.order_number || "-"}`;

    const detailButton = document.createElement("button");
    detailButton.type = "button";
    detailButton.className = "customer-order-detail-btn";
    detailButton.textContent = "查看详情 →";
    detailButton.addEventListener("click", () => {
      showOrderDetail(order);
    });

    top.append(number, detailButton);

    const time = document.createElement("p");
    time.className = "customer-order-time";
    time.textContent = order.start_time
      ? new Date(order.start_time).toLocaleString("zh-MY")
      : "预约时间：未设置";

    const amount = document.createElement("p");
    amount.className = "customer-order-amount";
    amount.textContent = `订单金额：RM ${Number(order.total_amount || 0).toFixed(2)}`;

    card.append(top, time, amount);
    container.appendChild(card);
  });
}

   
async function showOrderDetail(order) {
  const panel = document.getElementById("order-detail-content");
  if (!panel) return;

  navigateTo("order-detail");
  panel.replaceChildren();

  const loading = document.createElement("p");
  loading.textContent = "正在整理这份订单 ♡";
  panel.appendChild(loading);

  const [itemsResult, addonsResult] = await Promise.all([
    supabaseClient
      .from("booking_items")
      .select("*")
      .eq("booking_id", order.id),

    supabaseClient
      .from("booking_addons")
      .select("*")
      .eq("booking_id", order.id)
  ]);

  let companion = null;

  if (order.requested_companion_id) {
    const result = await supabaseClient
      .from("companions")
      .select("display_name")
      .eq("id", order.requested_companion_id)
      .maybeSingle();

    companion = result.data;
  }

  panel.replaceChildren();

  const report = document.createElement("div");
  report.className = "order-detail-report";
  panel.appendChild(report);

  const title = document.createElement("h2");
  title.textContent = "订单详情";
  report.appendChild(title);

  function money(value) {
    return `RM ${Number(value || 0).toFixed(2)}`;
  }

  function addLine(label, value, className = "") {
    if (value === null || value === undefined || value === "") return;

    const row = document.createElement("div");
    row.className = `order-detail-line ${className}`;

    const name = document.createElement("span");
    name.textContent = label;

    const content = document.createElement("strong");
    content.textContent = value;

    row.append(name, content);
    report.appendChild(row);
  }

  function formatDate(date) {
    return new Date(date).toLocaleDateString("zh-MY");
  }

  function formatTime(date) {
    return new Date(date).toLocaleTimeString("zh-MY", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    });
  }

  // 订单基本资料
  addLine("订单编号", order.order_number);

  // 预约日期与时间合并显示
  if (order.start_time) {
    let appointmentText = formatDate(order.start_time)
      + " · " + formatTime(order.start_time);

    if (order.end_time) {
      const sameDate =
        new Date(order.start_time).toDateString() ===
        new Date(order.end_time).toDateString();

      appointmentText += sameDate
        ? " – " + formatTime(order.end_time)
        : " – " + formatDate(order.end_time)
          + " · " + formatTime(order.end_time);
    }

    addLine("预约时间", appointmentText);
  }

  // 陪陪资料
  addLine(
    "陪陪昵称",
    companion?.display_name || "等待工作室安排"
  );

  // 只在有对应资料时显示
  if (order.game_name) {
    addLine("游戏名称", order.game_name);
  }

  if (order.game_mode) {
    addLine("游戏模式", order.game_mode);
  }

  if (order.virtual_partner_type) {
    addLine("虚拟恋人类型", order.virtual_partner_type);
  }

  if (order.virtual_partner_duration) {
    addLine("虚拟恋人期限", order.virtual_partner_duration);
  }

  if (order.virtual_partner_type || order.virtual_partner_duration) {
    addLine("买断", order.buyout ? "是" : "否");
  }

  // 消费项目
  const items = itemsResult.data || [];
  const addons = addonsResult.data || [];

  if (items.length > 0 || addons.length > 0) {
    const itemHeading = document.createElement("h3");
    itemHeading.className = "order-detail-list-title";
    itemHeading.textContent = "消费明细";
    report.appendChild(itemHeading);
  }

  items.forEach(item => {
    const itemBox = document.createElement("div");
    itemBox.className = "order-detail-item";

    const itemName = document.createElement("strong");
    itemName.textContent = item.service_name;

    const itemInfo = document.createElement("p");
    itemInfo.textContent =
      `${item.duration_minutes}分钟 × ${item.quantity}份`;

    const itemPrice = document.createElement("p");
    itemPrice.textContent =
      `${money(item.unit_price)} × ${item.quantity} = ${money(item.subtotal)}`;

    itemBox.append(itemName, itemInfo, itemPrice);
    report.appendChild(itemBox);
  });

  // 额外服务
  addons.forEach(addon => {
    const addonBox = document.createElement("div");
    addonBox.className = "order-detail-item";

    const addonName = document.createElement("strong");
    addonName.textContent = addon.addon_name;

    const addonPrice = document.createElement("p");
    addonPrice.textContent = money(addon.price);

    addonBox.append(addonName, addonPrice);
    report.appendChild(addonBox);
  });

  // 夜间附加费：有收取才显示
  if (Number(order.night_charge || 0) > 0) {
    addLine("夜间附加费", money(order.night_charge));
  }

  // 订单总额
  const total = document.createElement("div");
  total.className = "order-detail-total";

  const totalLabel = document.createElement("span");
  totalLabel.textContent = "订单总额";

  const totalAmount = document.createElement("strong");
  totalAmount.textContent = money(order.total_amount);

  total.append(totalLabel, totalAmount);
  report.appendChild(total);


     // 电子订单说明与客服联系
  const footer = document.createElement("div");
  footer.className = "order-detail-footer";

  const notice = document.createElement("p");
  notice.textContent =
    "以上资料为系统自动生成的电子订单记录，如有任何疑问，请";

  const contact = document.createElement("a");
  contact.className = "order-detail-contact";
  contact.textContent = "联系客服";
  contact.href = "https://t.me/ttstudio14";
  contact.target = "_blank";
  contact.rel = "noopener noreferrer";

  notice.appendChild(contact);
  footer.appendChild(notice);
  report.appendChild(footer);
   
  window.scrollTo({ top: 0, behavior: "smooth" });
}

   
function bindOrderStatusFilters() {
  const filter = document.getElementById("order-status-filter");
  if (!filter) return;

  filter.querySelectorAll("[data-order-filter]").forEach(button => {
    button.addEventListener("click", () => {
      currentOrderFilter = button.dataset.orderFilter;

      filter.querySelectorAll("[data-order-filter]").forEach(item => {
        item.classList.toggle("active", item === button);
      });

      loadCustomerOrders();
    });
  });
}

   
function bindCategoryButtons() {
  document.querySelectorAll("[data-category]").forEach(button => {
    button.addEventListener("click", () => {
      selectCategory(button.dataset.category);
    });
  });
}

function bindBookingCategoryButtons() {
  document.querySelectorAll("[data-booking-category]").forEach(button => {
    button.addEventListener("click", () => {
      openBookingCategory(button.dataset.bookingCategory);
    });
  });
}

  /* Monthly Stars - Date helpers */

  function getCurrentMonthRange() {
    const now = new Date();

    const start = new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    );

    const end = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      1
    );

    function formatDate(date) {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");

      return `${year}-${month}-${day}`;
    }

    return {
      start: formatDate(start),
      end: formatDate(end)
    };
  }

  /* Monthly Stars - Empty state */

  function showStarsMessage(message) {
    const container = document.getElementById(
      "monthly-stars-list"
    );

    if (!container) return;

    const paragraph = document.createElement("p");
    paragraph.className = "empty-state";
    paragraph.textContent = message;

    container.replaceChildren(paragraph);
  }

  /* Monthly Stars - Cream flower placeholder */

  function createStarPlaceholder() {
    const placeholder = document.createElement("div");

    placeholder.className = "star-photo-placeholder";
    placeholder.setAttribute(
      "aria-label",
      "奶油油画风格花朵"
    );

    const flower = document.createElement("span");
    flower.className = "cream-flower-illustration";

    placeholder.appendChild(flower);

    return placeholder;
  }

  /* Monthly Stars - Crown Polaroid */

  
/* Monthly Stars - Crayon Crown Polaroid */

function createStarCard(star, rank) {
  const card = document.createElement("article");
  card.className = "star-card";
  card.dataset.rank = String(rank);

  /* Crayon crown with number inside */

  const rankLabel = document.createElement("div");
  rankLabel.className = "star-rank";
  rankLabel.setAttribute("aria-label", `第${rank}名`);

  rankLabel.innerHTML = `
    <svg viewBox="0 0 60 54" aria-hidden="true">
      <defs>
        <filter id="crayonTexture${rank}" x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".055"
            numOctaves="2"
            seed="${rank + 3}"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="1.5"
          />
        </filter>
      </defs>

      <!-- Soft crayon crown -->
      <path
        d="M9 17
           Q7 12 12 13
           L21 22
           L27 7
           Q30 3 33 8
           L39 22
           L49 13
           Q54 11 52 18
           L47 42
           Q30 47 12 42 Z"
        fill="#F8DEA0"
        stroke="#D8AD72"
        stroke-width="3.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        filter="url(#crayonTexture${rank})"
      />

      <!-- Crayon strokes -->
      <path
        d="M12 18 L21 27 M29 10 L30 23 M49 18 L40 27
           M15 39 Q30 43 45 39"
        fill="none"
        stroke="#E8BE80"
        stroke-width="2.5"
        stroke-linecap="round"
        opacity=".7"
      />

      <path
        d="M11 16 Q9 13 13 14 M28 8 Q31 5 33 9"
        fill="none"
        stroke="#FFF0C8"
        stroke-width="2"
        stroke-linecap="round"
      />

      <!-- Number inside the crown -->
      <text
        x="30"
        y="36"
        text-anchor="middle"
        font-family="Nunito, sans-serif"
        font-size="19"
        font-weight="900"
        fill="#94704D"
      >${rank}</text>
    </svg>
  `;

  /* Photo frame: 3:4 */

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

  /* Name */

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


  /* Monthly Stars - Load from Supabase */

  async function loadMonthlyStars() {
    const container = document.getElementById(
      "monthly-stars-list"
    );

    if (!container) return;

    if (!supabaseClient) {
      showStarsMessage("Supabase 尚未连接，请检查设置 ♡");
      return;
    }

    const { start, end } = getCurrentMonthRange();

    container.innerHTML = `
      <p class="empty-state">
        正在寻找本月闪闪发光的小明星… ♡
      </p>
    `;

    try {
      const { data, error } = await supabaseClient
        .from("monthly_stars")
        .select(
          "display_name, description, image_url, sort_order, month"
        )
        .eq("is_active", true)
        .gte("month", start)
        .lt("month", end)
        .order("sort_order", { ascending: true })
        .limit(3);

      if (error) {
        console.error("Monthly stars loading failed:", error);

        showStarsMessage(
          `小明星读取失败 ♡ 错误代码：${error.code || "无"}`
        );

        return;
      }

      let sortedStars;

      /* Temporary preview when no real records exist */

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
          .sort(
            (a, b) =>
              Number(a.sort_order) - Number(b.sort_order)
          )
          .slice(0, 3);
      }

      /* Visual order: 2nd, 1st, 3rd */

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

            // 清除旧内容，放入三位陪陪照片
      container.replaceChildren(fragment);

      // 加入 ALLURE PRIVÉ 玫瑰金排行榜装饰框
      const rankingOverlay = document.createElement("img");
      rankingOverlay.className = "monthly-stars-overlay";
      rankingOverlay.src = "./A4A3451B-F407-4B95-B856-143895B20E00.png";
      rankingOverlay.alt = "ALLURE PRIVÉ Monthly Stars Ranking";
      rankingOverlay.setAttribute("aria-hidden", "true");
      rankingOverlay.draggable = false;

      // 装饰框放在照片上方
      container.appendChild(rankingOverlay);

      console.info("TT STUDIO Monthly Stars loaded.");

    } catch (error) {
      console.error("Monthly stars error:", error);

      showStarsMessage(
        "小明星暂时无法显示，请稍后再试 ♡"
      );
    }
  }



/* Customer Login / Register Switch */

function bindCustomerAuthSwitch() {
  const loginSection = document.getElementById("customer-login-section");
  const registerSection = document.getElementById("customer-register-section");

  document.getElementById("show-register-btn")?.addEventListener("click", () => {
    loginSection.hidden = true;
    registerSection.hidden = false;
  });

  document.getElementById("show-login-btn")?.addEventListener("click", () => {
    registerSection.hidden = true;
    loginSection.hidden = false;
  });
}

/* Open Customer Profile Details */

function bindCustomerProfileDetails() {
  const entry = document.querySelector(".profile-edit-label");
  const saveButton = document.getElementById("save-customer-profile");

  entry?.addEventListener("click", async () => {
    await loadCustomerProfile();
    navigateTo("profile-details");
  });

  saveButton?.addEventListener("click", async () => {
    if (!supabaseClient) return;

    const {
      data: { user },
      error: userError
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      alert("请先登录再保存资料哦 ♡");
      return;
    }

    const displayName = document
      .getElementById("profile-detail-name")
      .value.trim();

    const birthday =
      document.getElementById("profile-detail-birthday").value || null;

    if (!displayName) {
      alert("昵称不能为空哦 ♡");
      return;
    }

    const { error } = await supabaseClient
      .from("profiles")
      .update({
        display_name: displayName,
        birthday: birthday
      })
      .eq("id", user.id);

    if (error) {
      console.error("Profile save failed:", error);
      alert("保存失败，请稍后再试。");
      return;
    }

    await loadCustomerProfile();
    alert("个人资料保存成功啦 ♡");
  });
}
   
   /* Customer Username / Password Authentication */

function bindCustomerAuthForms() {
  const loginForm = document.getElementById("customer-login-form");
  const registerForm = document.getElementById("customer-register-form");

  const loginMessage = document.getElementById("customer-login-message");
  const registerMessage = document.getElementById("customer-register-message");

  const loginEmail = username =>
    `${username.toLowerCase()}@ttstudio-mini-app.pages.dev`;

  loginForm?.addEventListener("submit", async event => {
    event.preventDefault();

    if (!supabaseClient) return;

    const username = document.getElementById(
      "customer-login-username"
    ).value.trim();

    const password = document.getElementById(
      "customer-login-password"
    ).value;

    loginMessage.textContent = "正在登录...";

    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: loginEmail(username),
      password
    });

    if (error) {
      loginMessage.textContent = "账号或密码不正确，请再试一次 ♡";
      return;
    }

    const { data: profile } = await supabaseClient
      .from("profiles")
      .select("role, is_active")
      .eq("id", data.user.id)
      .maybeSingle();

    if (!profile || profile.role !== "customer" || !profile.is_active) {
      await supabaseClient.auth.signOut();
      loginMessage.textContent = "这个账号暂时不能使用顾客入口 ♡";
      return;
    }

    await loadCustomerProfile();
    navigateTo("home");
  });

  registerForm?.addEventListener("submit", async event => {
    event.preventDefault();

    if (!supabaseClient) return;

    const username = document.getElementById(
      "customer-register-username"
    ).value.trim();

    const password = document.getElementById(
      "customer-register-password"
    ).value;

    const confirmPassword = document.getElementById(
      "customer-register-confirm"
    ).value;

    if (!/^[a-zA-Z0-9._-]{3,20}$/.test(username)) {
      registerMessage.textContent =
        "Username 只能使用 3–20 位英文字母、数字或 . _ -";
      return;
    }

    if (password.length < 6) {
      registerMessage.textContent = "密码至少需要 6 个字符 ♡";
      return;
    }

    if (password !== confirmPassword) {
      registerMessage.textContent = "两次输入的密码不一样哦 ♡";
      return;
    }

    registerMessage.textContent = "正在创建账号...";

    const { data, error } = await supabaseClient.auth.signUp({
      email: loginEmail(username),
      password,
      options: {
        data: {
          username,
          full_name: username
        }
      }
    });

    if (error) {
      registerMessage.textContent =
        "注册失败，Username 可能已经被使用了 ♡";
      return;
    }

    if (!data.session) {
      registerMessage.textContent =
        "账号已建立，请返回登录页面登录 ♡";
      return;
    }

    await loadCustomerProfile();
    navigateTo("home");
  });
}
   
/* Customer Profile - Load Google Account */

async function loadCustomerProfile() {
  if (!supabaseClient) return;

  const {
    data: { session },
    error: sessionError
  } = await supabaseClient.auth.getSession();

  if (sessionError || !session?.user) return;

  const user = session.user;
  const metadata = user.user_metadata || {};

  /* Read existing customer profile */

  const { data: profile, error } = await supabaseClient
  .from("profiles")
  .select("display_name, avatar_url, points_balance, birthday")
  .eq("id", user.id)
  .maybeSingle();

  if (error) {
    console.error("Customer profile loading failed:", error);
  }

  /* Name */

  const customerName =
    profile?.display_name ||
    metadata.full_name ||
    metadata.name ||
    user.email?.split("@")[0] ||
    "板板";

  const nameContainer = document.getElementById("customer-profile");

  if (nameContainer) {
    nameContainer.textContent = customerName;
  }

  /* Fill Profile Details */

  const detailName = document.getElementById("profile-detail-name");
  const detailBirthday = document.getElementById("profile-detail-birthday");

  if (detailName) {
    detailName.value = profile?.display_name || "";
  }

  if (detailBirthday) {
    detailBirthday.value = profile?.birthday || "";
  }
   
  /* Avatar */

  const avatarUrl =
    profile?.avatar_url ||
    metadata.avatar_url ||
    metadata.picture;

  const avatarContainer = document.getElementById("customer-avatar");

  if (avatarContainer && avatarUrl) {
    const image = document.createElement("img");

    image.src = avatarUrl;
    image.alt = "会员头像";
    image.referrerPolicy = "no-referrer";

    image.onerror = () => {
      avatarContainer.textContent = "♡";
    };

    avatarContainer.replaceChildren(image);
  }

  // 登录成功后显示个人资料区域
  const profileInfoSection =
    document.getElementById("profile-info-section");

  if (profileInfoSection) {
    profileInfoSection.hidden = false;
  }

  /* Points */

  
const points = Number(profile?.points_balance || 0);

const levels = [
  { level: 1, title: "踢踢小团子", points: 0 },
  { level: 2, title: "踢踢软糖", points: 100 },
  { level: 3, title: "踢踢汽水", points: 250 },
  { level: 4, title: "踢踢旅人", points: 450 },
  { level: 5, title: "踢踢居民", points: 700 },
  { level: 6, title: "踢踢房客", points: 1000 },
  { level: 7, title: "踢踢收藏家", points: 1400 },
  { level: 8, title: "踢踢守护者", points: 1900 },
  { level: 9, title: "踢踢限定VIP", points: 2500 },
  { level: 10, title: "踢踢宇宙居民", points: 3500 }
];

const currentIndex = levels.reduce(
  (result, item, index) =>
    points >= item.points ? index : result,
  0
);

const currentLevel = levels[currentIndex];
const nextLevel = levels[currentIndex + 1];

const levelElement = document.getElementById("customer-level");
const titleElement = document.getElementById("customer-level-title");
const pointsElement = document.getElementById("customer-points");
const currentLabel = document.getElementById("customer-current-level-label");
const nextLabel = document.getElementById("customer-next-level");
const progressFill = document.getElementById("customer-growth-progress-fill");

if (levelElement) {
  levelElement.textContent = `LV ${currentLevel.level}`;
}

if (titleElement) {
  titleElement.textContent = currentLevel.title;
}

if (pointsElement) {
  pointsElement.textContent = `${points} 积分`;
}

if (currentLabel) {
  currentLabel.textContent = `Lv${currentLevel.level}`;
}

if (nextLevel) {
  const needed = nextLevel.points - points;
  const range = nextLevel.points - currentLevel.points;
  const progress = Math.min(
    100,
    Math.max(0, ((points - currentLevel.points) / range) * 100)
  );

  if (nextLabel) {
    nextLabel.textContent = `距离下一级还差 ${needed} 积分`;
  }

  if (progressFill) {
    progressFill.style.width = `${progress}%`;
  }
} else {
  if (nextLabel) {
    nextLabel.textContent = "已达到最高等级 ♡";
  }

  if (progressFill) {
    progressFill.style.width = "100%";
  }
}


  /* Hide login entry after successful login */

  const accountEntry = document.getElementById(
    "customer-account-entry"
  );

  if (accountEntry) {
    accountEntry.hidden = true;
  }
}

   
/* Customer Google Login */

function bindGoogleLogin() {
  const button = document.getElementById("google-login-btn");

  if (!button) return;

  button.addEventListener("click", async () => {
    if (!supabaseClient) return;

    const { error } = await supabaseClient.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin + "/"
      }
    });

    if (error) {
      const message = document.getElementById(
        "customer-login-message"
      );

      if (message) {
        message.textContent = "Google 登录暂时失败，请稍后再试 ♡";
      }
    }
  });
}

   
  /* Owner Login Form */

  function bindAdminLogin() {
    const form = document.getElementById("admin-login-form");
    const message = document.getElementById("admin-login-message");

    if (!form) return;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const email = document.getElementById("admin-email").value.trim();
      const password = document.getElementById("admin-password").value;

      message.textContent = "正在进入暗门，请稍等……";

      const result = await adminLogin(email, password);

      message.textContent = result.success
        ? "欢迎神秘大人登录成功 ♡"
        : result.message;
    });
  }


/* =====================================
   TT STUDIO — Booking Duration & Time
===================================== */

function initializeBookingTime() {
  const quantities = {
    30: 0,
    60: 1
  };

  const quantity30 = document.getElementById("quantity-30");
  const quantity60 = document.getElementById("quantity-60");
  const totalDuration = document.getElementById("booking-total-duration");
  const endTime = document.getElementById("booking-end-time");

  const hourInput = document.getElementById("booking-hour");
  const minuteInput = document.getElementById("booking-minute");
  const periodInput = document.getElementById("booking-period");

  if (
    !quantity30 ||
    !quantity60 ||
    !totalDuration ||
    !endTime ||
    !hourInput ||
    !minuteInput ||
    !periodInput
  ) return;

  function formatTime(totalMinutes) {
    const minutesInDay = 24 * 60;
    const time = ((totalMinutes % minutesInDay) + minutesInDay) % minutesInDay;

    const hour24 = Math.floor(time / 60);
    const minute = time % 60;

    const period = hour24 >= 12 ? "PM" : "AM";
    const hour12 = hour24 % 12 || 12;

    return `${hour12}:${String(minute).padStart(2, "0")} ${period}`;
  }

  function updateBookingTime() {
    const totalMinutes =
      quantities[30] * 30 +
      quantities[60] * 60;

    quantity30.textContent = quantities[30];
    quantity60.textContent = quantities[60];

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    totalDuration.textContent =
      minutes === 0
        ? `${hours} 小时`
        : hours === 0
          ? `${minutes} 分钟`
          : `${hours} 小时 ${minutes} 分钟`;

    const hour = Number(hourInput.value);
    const minute = Number(minuteInput.value);
    const period = periodInput.value;

    if (!hourInput.value || totalMinutes === 0) {
      endTime.textContent = "--:-- --";
      return;
    }

    let startHour = hour % 12;

    if (period === "PM") {
      startHour += 12;
    }

    const startMinutes = startHour * 60 + minute;
    endTime.textContent = formatTime(startMinutes + totalMinutes);
  }

  document.querySelectorAll(
    "#page-booking [data-duration][data-change]"
  ).forEach(button => {
    button.addEventListener("click", () => {
      const duration = Number(button.dataset.duration);
      const change = Number(button.dataset.change);

      const nextValue = quantities[duration] + change;

      if (nextValue < 0) return;

      const otherDuration = duration === 30 ? 60 : 30;

      if (nextValue === 0 && quantities[otherDuration] === 0) {
        return;
      }

      quantities[duration] = nextValue;
      updateBookingTime();
    });
  });

  [hourInput, minuteInput, periodInput].forEach(input => {
    input.addEventListener("change", updateBookingTime);
  });

  updateBookingTime();
}


function initializeBookingTime() {
  const totalDuration = document.getElementById("booking-total-duration");
  const endTime = document.getElementById("booking-end-time");
  const durationList = document.getElementById("booking-service-duration-list");

  const dateInput = document.getElementById("booking-date");
  const hourInput = document.getElementById("booking-hour");
  const minuteInput = document.getElementById("booking-minute");
  const periodInput = document.getElementById("booking-period");
  const form = document.getElementById("booking-form");

  if (
    !durationList || !totalDuration ||
    !endTime || !dateInput || !hourInput ||
    !minuteInput || !periodInput || !form
  ) return;

  // 马来西亚当地时间
  function getMalaysiaTime() {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kuala_Lumpur",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).formatToParts(new Date());

    const data = {};
    parts.forEach(part => data[part.type] = part.value);

    return {
      date: `${data.year}-${data.month}-${data.day}`,
      minutes: Number(data.hour) * 60 + Number(data.minute)
    };
  }

  // 分钟改为 00–59
  minuteInput.innerHTML = "";

  for (let i = 0; i < 60; i++) {
    const option = document.createElement("option");
    option.value = String(i).padStart(2, "0");
    option.textContent = String(i).padStart(2, "0");
    minuteInput.appendChild(option);
  }

  function getSelectedTime() {
    let hour = Number(hourInput.value) % 12;

    if (periodInput.value === "PM") hour += 12;

    return hour * 60 + Number(minuteInput.value);
  }

  function updateAvailableTimes() {
    const now = getMalaysiaTime();
    dateInput.min = now.date;

    const selectedDate = dateInput.value;

    // 过去日期不能选择
    if (selectedDate && selectedDate < now.date) {
      dateInput.value = now.date;
    }

    const isToday = dateInput.value === now.date;

    // 更新小时可选状态
    Array.from(hourInput.options).forEach(option => {
      if (!option.value) return;

      const hour = Number(option.value) % 12;
      const hour24 = periodInput.value === "PM"
        ? hour + 12
        : hour;

      const hourEnd = hour24 * 60 + 59;

      option.disabled = isToday && hourEnd <= now.minutes;
    });

    // 如果当前小时已经过去，自动选下一个可选小时
    const selectedHourOption = hourInput.selectedOptions[0];

    if (selectedHourOption && selectedHourOption.disabled) {
      const nextHour = Array.from(hourInput.options)
        .find(option => option.value && !option.disabled);

      if (nextHour) hourInput.value = nextHour.value;
    }

    // 更新分钟可选状态
    Array.from(minuteInput.options).forEach(option => {
      const minute = getSelectedTime() -
        Number(minuteInput.value) +
        Number(option.value);

      option.disabled =
        isToday && minute <= now.minutes;
    });

    // 如果选中的分钟已经过去，自动跳到下一个可选分钟
    const selectedMinuteOption = minuteInput.selectedOptions[0];

    if (selectedMinuteOption && selectedMinuteOption.disabled) {
      const nextMinute = Array.from(minuteInput.options)
        .find(option => !option.disabled);

      if (nextMinute) {
        minuteInput.value = nextMinute.value;
      }
    }
  }

  function formatTime(totalMinutes) {
    const time = ((totalMinutes % 1440) + 1440) % 1440;
    const hour24 = Math.floor(time / 60);
    const minute = time % 60;
    const period = hour24 >= 12 ? "PM" : "AM";
    const hour12 = hour24 % 12 || 12;

    return `${hour12}:${String(minute).padStart(2, "0")} ${period}`;
  }

  function updateBookingTime() {
  const virtualMinutes = {
    "1小时": 60,
    "1天": 1440,
    "1星期": 10080,
    "1个月": 43200
  };

  const virtualTotalMinutes = Object.entries(
    bookingSelections.virtual.quantities
  ).reduce((total, [duration, quantity]) => {
    return total + virtualMinutes[duration] * quantity;
  }, 0);

  const totalMinutes =
  virtualTotalMinutes + getBookingTotalMinutes();
    const hours = Math.floor(totalMinutes / 60);
const minutes = totalMinutes % 60;

totalDuration.textContent =
  minutes === 0
    ? `${hours}小时`
    : hours === 0
      ? `${minutes}分钟`
      : `${hours}小时${minutes}分钟`;

    if (!hourInput.value || totalMinutes === 0) {
      endTime.textContent = "--:-- --";
      return;
    }

    endTime.textContent = formatTime(
      getSelectedTime() + totalMinutes
    );
  }
  window.updateBookingTime = updateBookingTime;
   
   // 每项服务独立选择时长
  durationList.addEventListener("click", event => {
         const removeButton = event.target.closest(
      "[data-remove-booking-service]"
    );

    if (removeButton) {
      const key = removeButton.dataset.removeBookingService;

      if (key.startsWith("chat:")) {
        const name = key.replace("chat:", "");
        bookingSelections.chat =
          bookingSelections.chat.filter(item => item !== name);
      }

      if (key.startsWith("other:")) {
        const name = key.replace("other:", "");
        bookingSelections.other =
          bookingSelections.other.filter(item => item !== name);
      }

      if (key.startsWith("game:")) {
        bookingSelections.game.platform = "";
        bookingSelections.game.name = "";
        bookingSelections.game.type = "";
      }

      delete bookingDurationQuantities[key];

      if (!bookingSelections.game.platform) {
        bookingSelections.extras =
          bookingSelections.extras.filter(item => item !== "包赢");
      }

      const hasSweetEligible =
        bookingSelections.chat.length > 0 ||
        !!bookingSelections.game.platform ||
        bookingSelections.other.some(item =>
          ["哄睡", "叫醒", "头像单"].includes(item)
        );

      if (!hasSweetEligible) {
        bookingSelections.extras =
          bookingSelections.extras.filter(item => item !== "甜蜜单");
      }

      renderBookingServiceDurations();
      updateBookingTime();
      updateBookingPrice();

      if (appState.selectedCategory) {
        openBookingCategory(appState.selectedCategory);
      }

      return;
    }
    
    const toggleButton = event.target.closest(
      "[data-service-duration-toggle]"
    );

    const hourButton = event.target.closest(
      "[data-service-duration-hour]"
    );

    const dayChangeButton = event.target.closest(
  "[data-service-day-change]"
    );

    const changeButton = event.target.closest(
      "[data-service-duration-change]"
    );

    const button = toggleButton || hourButton || changeButton || dayChangeButton;

    if (!button) return;

    const key = button.dataset.serviceKey;
    const quantity = getBookingDuration(key);

    if (toggleButton) {
      quantity[30] = quantity[30] === 1 ? 0 : 1;
    }
    if (hourButton && quantity[60] === 0) {
      quantity[60] = 1;
    }
    if (changeButton) {
      const change = Number(changeButton.dataset.serviceDurationChange);
      quantity[60] = Math.max(0, quantity[60] + change);
    }

     if (dayChangeButton) {
  const change = Number(dayChangeButton.dataset.serviceDayChange);
  quantity.day = Math.max(0, (quantity.day || 0) + change);
}

    renderBookingServiceDurations();
    updateBookingTime();
    updateBookingPrice();
  });

  // 日期、小时、分钟、AM/PM 改变时重新检查
  [dateInput, hourInput, minuteInput, periodInput].forEach(input => {
    input.addEventListener("change", () => {
      updateAvailableTimes();
      updateBookingTime();
      updateBookingPrice();
    });
  });

  // 提交时再次检查，防止预约过去的时间
  form.addEventListener("submit", event => {
     
    updateAvailableTimes();

    const now = getMalaysiaTime();
    const invalid =
      !dateInput.value ||
      !hourInput.value ||
      !minuteInput.value ||
      !periodInput.value ||
      dateInput.value < now.date ||
      (
        dateInput.value === now.date &&
        getSelectedTime() <= now.minutes
      );

    if (invalid) {
      event.preventDefault();
      event.stopImmediatePropagation();

      alert("哎呀！这个时间已经过去啦，请重新选择未来的预约时间 ♡");
    }
  }, true);

  updateAvailableTimes();
  renderBookingServiceDurations();
  updateBookingTime();
}

   
/* =========================================
   Booking Date & Time Validation
   Malaysia Time — UTC+8
========================================= */

function initializeBookingDateTimeValidation() {
  const form = document.getElementById("booking-form");
  const dateInput = document.getElementById("booking-date");
  const hourInput = document.getElementById("booking-hour");
  const minuteInput = document.getElementById("booking-minute");
  const periodInput = document.getElementById("booking-period");

  if (!form || !dateInput || !hourInput || !minuteInput || !periodInput) {
    return;
  }

  function getMalaysiaTime() {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kuala_Lumpur",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).formatToParts(new Date());

    const result = {};

    parts.forEach(part => {
      result[part.type] = part.value;
    });

    return {
      date: `${result.year}-${result.month}-${result.day}`,
      minutes: Number(result.hour) * 60 + Number(result.minute)
    };
  }

  function isBookingTimeValid() {
    const now = getMalaysiaTime();

    // 不允许选择过去的日期
    dateInput.min = now.date;

    const selectedDate = dateInput.value;
    const selectedHour = Number(hourInput.value);
    const selectedMinute = Number(minuteInput.value);

    if (!selectedDate || !hourInput.value || !minuteInput.value || !periodInput.value) {
      return true;
    }

    if (selectedDate < now.date) {
      return false;
    }

    // 把 12 小时制转换成 24 小时制
    let hour24 = selectedHour % 12;

    if (periodInput.value === "PM") {
      hour24 += 12;
    }

    const selectedTime = hour24 * 60 + selectedMinute;

    // 今天不能预约已经过去或当前这一分钟的时间
    if (selectedDate === now.date && selectedTime <= now.minutes) {
      return false;
    }

    return true;
  }

  // 页面打开时，限制最早可选日期
  dateInput.min = getMalaysiaTime().date;

  // 提交订单前再次检查，防止预约过去的时间
  form.addEventListener("submit", function(event) {
    if (!isBookingTimeValid()) {
      event.preventDefault();
      event.stopImmediatePropagation();

      alert("哎呀！这个预约时间已经过去啦～请重新选择一个未来的时间 ♡");
    }
  }, true);
}


function showBookingSuccessModal({
  orderNumber,
  items,
  durationMinutes,
  startTime,
  virtualDuration
}) {
  const escapeText = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);

  const serviceNames = [
    ...new Set(items.map(item => item.service_name).filter(Boolean))
  ];

  const serviceText = serviceNames.join("、");

  const hours = Math.floor(durationMinutes / 60);
  const minutes = durationMinutes % 60;

  const virtualItems = items.filter(item =>
  item.service_name?.startsWith("虚拟恋人（")
);

const durationText = virtualItems.length > 0
  ? virtualItems.map(item => {
      const match = item.service_name.match(/虚拟恋人（(.+?)・/);
      return match
        ? `${match[1]} × ${item.quantity}`
        : "";
    }).filter(Boolean).join("、")
  : (minutes === 0
      ? `${hours}小时`
      : hours === 0
        ? `${minutes}分钟`
        : `${hours}小时${minutes}分钟`);;

  const appointmentText = new Intl.DateTimeFormat("zh-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  }).format(startTime);

  document.getElementById("booking-success-modal")?.remove();

  const modal = document.createElement("div");
  modal.id = "booking-success-modal";
  modal.className = "booking-success-overlay";

  modal.innerHTML = `
    <div class="booking-success-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-success-title">

      <div class="booking-success-header">

        <svg class="booking-success-check"
          viewBox="0 0 48 48"
          aria-hidden="true">
          <circle cx="24" cy="24" r="20"
            fill="none"
            stroke="#EFAFC3"
            stroke-width="3"/>
          <path d="M14 24 L21 31 L34 17"
            fill="none"
            stroke="#EFAFC3"
            stroke-width="3.5"
            stroke-linecap="round"
            stroke-linejoin="round"/>
        </svg>

        <h2 id="booking-success-title">
          预约提交成功啦 ♡
        </h2>

        <p>
          请耐心等待你的陪陪到来，我们会尽快为你安排哦！
        </p>
      </div>

      <div class="booking-success-divider"></div>

      <h3>请核对你的预约单子 ♡</h3>

      <div class="booking-success-info">

        <div class="booking-success-row">
          <span>订单编号</span>
          <strong class="booking-success-order-number">
            ${escapeText(orderNumber)}
          </strong>
        </div>

        <div class="booking-success-row">
          <span>预约服务</span>
          <strong>${escapeText(serviceText)}</strong>
        </div>

        <div class="booking-success-row">
          <span>预约时长</span>
          <strong>${escapeText(durationText)}</strong>
        </div>

        <div class="booking-success-row">
          <span>预约时间</span>
          <strong>${escapeText(appointmentText)}</strong>
        </div>

        <div class="booking-success-row">
          <span>陪陪安排</span>
          <strong>工作室安排中</strong>
        </div>

      </div>

      <p class="booking-success-reminder">
        请确认以上预约单子是否正确，如有问题请
        <a href="https://t.me/ttstudio14"
          target="_blank"
          rel="noopener noreferrer">
          联系客服
        </a>
        ♡
      </p>

      <p class="booking-success-thanks">
        谢谢你的预约与支持！
      </p>

      <button type="button"
        class="booking-success-close">
        我知道啦！
      </button>

    </div>
  `;

  document.body.appendChild(modal);

  modal.querySelector(".booking-success-close")
    .addEventListener("click", () => {
      modal.remove();
    });
}


function showBookingNoticeModal(message) {
  document.getElementById("booking-notice-modal")?.remove();

  const modal = document.createElement("div");
  modal.id = "booking-notice-modal";
  modal.className = "booking-notice-overlay";

  modal.innerHTML = `
    <div class="booking-notice-card"
      role="dialog"
      aria-modal="true"
      aria-label="小提醒">

      <div class="booking-notice-art">
        <img
      src="./assets/996E1825-F1BF-443F-A9C5-9E41304BFF71.png"
          alt="TT STUDIO 奶油油画风熊熊举牌"
        />

        <div class="booking-notice-copy">
          <h2>小提醒哦～♡</h2>
          <p class="booking-notice-message"></p>
        </div>
              <button type="button" class="booking-notice-close">
          <img
            src="./assets/notice-wood-button-transparent.png"
            alt="我知道啦！"
          />
        </button>
      </div>

    </div>
  `;

  modal.querySelector(".booking-notice-message").textContent = message;

  document.body.appendChild(modal);

    function closeNotice() {
    modal.remove();
  }

  modal.querySelector(".booking-notice-close")
     .addEventListener("click", closeNotice);
}
   
async function submitCustomerBooking(event) {
  event.preventDefault();

  if (!supabaseClient) {
    alert("系统连接暂时有问题，请稍后再试 ♡");
    return;
  }

  const button = document.getElementById("customer-details-submit");
  if (button?.disabled) return;

  const {
    data: { session },
    error: sessionError
  } = await supabaseClient.auth.getSession();

  if (sessionError || !session?.user) {
    alert("请先登录，才能提交预约哦 ♡");
    navigateTo("login");
    return;
  }

  const date = document.getElementById("booking-date")?.value;
  const hour = Number(document.getElementById("booking-hour")?.value);
  const minute = Number(document.getElementById("booking-minute")?.value);
  const period = document.getElementById("booking-period")?.value;

 if (
  !date ||
  !hour ||
  !period ||
  !Number.isInteger(minute) ||
  minute < 0 ||
  minute > 59
) {
  alert("请检查预约日期和时间哦 ♡");
  return;
}

  const hour24 = (hour % 12) + (period === "PM" ? 12 : 0);
  const startTime = new Date(
    `${date}T${String(hour24).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+08:00`
  );

  if (Number.isNaN(startTime.getTime()) || startTime <= new Date()) {
    alert("请选择一个未来的预约时间哦 ♡");
    return;
  }

  const durationServices = getBookingDurationServices();

  const hasMissingDuration = durationServices.some(service => {
    const quantity = getBookingDuration(service.key);
    return quantity[30] === 0 &&
       quantity[60] === 0 &&
       (service.key !== "other:头像单" || !quantity.day);
  });

  if (hasMissingDuration) {
    alert("请先为每项预约服务设置时长哦 ♡");
    return;
  }

  const normalDuration = getBookingTotalMinutes();

  const items = [];
  let subtotal = 0;
  let addonTotal = 0;

    function addItem(name, duration, quantity, price, isAddon = false) {
    if (!quantity || !price) return;

    const amount = quantity * price;

    items.push({
      service_id: null,
      service_name: name,
      duration_minutes: duration,
      quantity,
      unit_price: price,
      subtotal: amount
    });

    if (isAddon) {
      addonTotal += amount;
    } else {
      subtotal += amount;
    }
  }

  function addDurationService(name, rates, durationKey) {
    if (!rates) return;

    const quantity = getBookingDuration(durationKey);

    addItem(name, 30, quantity[30], rates[30]);
    addItem(name, 60, quantity[60], rates[60]);
  }

  const chatPrices = {
    "打字": {30: 7, 60: 13},
    "树洞": {30: 7, 60: 13},
    "语音条": {30: 10, 60: 16},
    "语音通话": {30: 14, 60: 22},
    "视频通话": {30: 20, 60: 30}
  };

  const gamePrices = {
    "端游-技术": {30: 20, 60: 35},
    "端游-娱乐": {30: 14, 60: 21},
    "手游-技术": {30: 13, 60: 18},
    "手游-娱乐": {30: 10, 60: 15}
  };

  const otherPrices = {
    "哄睡": {30: 15, 60: 20},
    "挂睡": {30: 5, 60: 8},
    "叫醒": {30: 9, 60: 14},
    "陪看": {30: 15, 60: 25}
  };

    bookingSelections.chat.forEach(name => {
    addDurationService(
      name,
      chatPrices[name],
      `chat:${name}`
    );
  });

  if (bookingSelections.game.platform) {
    const game = bookingSelections.game;

    if (!game.name.trim() || !game.type) {
      alert("请填写游戏名称，并选择陪玩类型哦 ♡");
      return;
    }

    const gameKey = `${game.platform}-${game.type}`;

    addDurationService(
      `陪玩（${game.platform}・${game.type}）- ${game.name.trim()}`,
      gamePrices[gameKey],
      `game:${gameKey}`
    );
  }

  bookingSelections.other.forEach(name => {
    if (name === "头像单") {
  const quantity = getBookingDuration(`other:${name}`);
  addItem("头像单", 1440, quantity.day || 0, 18);
    } else {
      addDurationService(
        name,
        otherPrices[name],
        `other:${name}`
      );
    }
  });

  const virtualPrices = {
    "1小时": {"不买断": 30, "买断": 40},
    "1天": {"不买断": 259, "买断": 348},
    "1星期": {"不买断": 838, "买断": 888},
    "1个月": {"不买断": 2179, "买断": 2388}
  };

  const virtualMinutes = {
    "1小时": 60,
    "1天": 1440,
    "1星期": 10080,
    "1个月": 43200
  };

  if (bookingSelections.virtual.mode) {
  const mode = bookingSelections.virtual.mode;
  const quantities = bookingSelections.virtual.quantities;

  const hasVirtualQuantity = Object.values(quantities)
    .some(quantity => quantity > 0);

  if (!hasVirtualQuantity) {
    alert("请先选择虚拟恋人的陪伴时长和数量哦！");
    return;
  }

  Object.entries(quantities).forEach(([duration, quantity]) => {
    if (quantity <= 0) return;

    addItem(
      `虚拟恋人（${duration}・${mode}）`,
      virtualMinutes[duration],
      quantity,
      virtualPrices[duration][mode]
    );
  });
}

  if (items.length === 0) {
    alert("请先选择至少一项服务！");
    return;
  }

  const hasVirtual = !!bookingSelections.virtual.mode;
  const hasChat = bookingSelections.chat.length > 0;
  const hasGame = !!bookingSelections.game.platform;

  const eligibleOther = bookingSelections.other.some(name =>
    ["哄睡", "叫醒", "头像单"].includes(name)
  );

  const lockedOther = bookingSelections.other.some(name =>
    ["挂睡", "陪看"].includes(name)
  );

  const sweetEligible =
    !hasVirtual &&
    !lockedOther &&
    (hasChat || hasGame || eligibleOther);

  const winEligible = !hasVirtual && hasGame;

  if (
    bookingSelections.extras.includes("甜蜜单") &&
    sweetEligible
  ) {
        addItem("甜蜜单", 0, 1, 3, true);
  }

  if (
    bookingSelections.extras.includes("包赢") &&
    winEligible
  ) {
        addItem("包赢", 0, 1, 10, true);
  }

  const startMinutes = hour24 * 60 + minute;
  const nightCharge =
    startMinutes >= 1410 || startMinutes < 420
      ? 5
      : 0;

  const virtualTotalMinutes = Object.entries(
  bookingSelections.virtual.quantities
).reduce((total, [duration, quantity]) => {
  return total + (virtualMinutes[duration] || 0) * quantity;
}, 0);

const durationMinutes = virtualTotalMinutes + normalDuration;

  if (!durationMinutes || durationMinutes <= 0) {
    alert("请确认预约时长！");
    return;
  }

  const endTime = new Date(
    startTime.getTime() + durationMinutes * 60000
  );


    const customerName =
    document.getElementById("customer-details-name")?.value.trim() || "";

  const contactMethod =
    document.getElementById("customer-details-platform")?.value || "";

  const contactValue =
    contactMethod === "telegram"
      ? document.getElementById("customer-details-telegram-username")?.value.trim()
      : document.getElementById("customer-details-instagram-username")?.value.trim();

  const detailNotes =
    document.getElementById("customer-details-notes")?.value.trim() || "";

  const bookingPayload = {
    customer_id: session.user.id,
    customer_name: customerName,
    contact_method: contactMethod,
    contact_value: contactValue,
    channel: "studio_dispatch",
    companion_gender_preference: "any",
    start_time: startTime.toISOString(),
    end_time: endTime.toISOString(),
    customer_notes: [
      document.getElementById("booking-customer-notes")?.value.trim(),
      detailNotes
    ].filter(Boolean).join("\n"),
    game_name: bookingSelections.game.name || null,
    game_mode: bookingSelections.game.type || null,
    virtual_partner_type: bookingSelections.virtual.mode || null,
    virtual_partner_duration: bookingSelections.virtual.mode
      ? Object.entries(bookingSelections.virtual.quantities)
          .filter(([duration, quantity]) => quantity > 0)
          .map(([duration, quantity]) => `${duration} × ${quantity}`)
          .join("、")
      : null,
    buyout: bookingSelections.virtual.mode === "买断",
    subtotal,
    tier_surcharge: 0,
    night_charge: items.length > 0 ? nightCharge : 0,
    addon_total: addonTotal,
    discount_amount: 0,
    total_amount: subtotal + addonTotal + nightCharge
  };

  if (button) {
    button.disabled = true;
    button.textContent = "正在提交预约…";
  }

  try {
    const { data: bookingId, error } = await supabaseClient.rpc(
      "create_customer_booking_request",
      {
        p_booking: bookingPayload,
        p_items: items
      }
    );

    if (error) throw error;

const { data: savedBooking, error: fetchError } =
  await supabaseClient
    .from("bookings")
    .select("order_number")
    .eq("id", bookingId)
    .single();

if (fetchError) throw fetchError;

document.getElementById("matching-order-number").textContent =
  `订单编号：${savedBooking.order_number || "申请处理中……"}`;

document.getElementById("matching-status-title").textContent =
  "正在寻找合适的陪陪";

document.getElementById("matching-status-message").textContent =
  "订单申请已提交，请稍候……";

navigateTo("matching");
  } catch (error) {
    console.error("预约提交失败：", error);
    alert("预约提交失败了，请稍后再试 ♡");
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = "继续";
    }
  }
}

function initializeCustomerDetails() {
  const platform = document.getElementById("customer-details-platform");
  const telegram = document.getElementById("customer-details-telegram");
  const instagram = document.getElementById("customer-details-instagram");
  const telegramInput = document.getElementById("customer-details-telegram-username");
  const instagramInput = document.getElementById("customer-details-instagram-username");

  if (!platform) return;

  function updatePlatformFields() {
    const isTelegram = platform.value === "telegram";
    const isInstagram = platform.value === "instagram";

    telegram.hidden = !isTelegram;
    instagram.hidden = !isInstagram;

    telegramInput.required = isTelegram;
    instagramInput.required = isInstagram;

    if (!isTelegram) telegramInput.value = "";
    if (!isInstagram) instagramInput.value = "";
  }

  platform.addEventListener("change", updatePlatformFields);
  updatePlatformFields();
}

async function handleCustomerDetailsSubmit(event) {
  event.preventDefault();

  const name = document.getElementById("customer-details-name").value.trim();
  const platform = document.getElementById("customer-details-platform").value;

  const telegram = document.getElementById("customer-details-telegram-username").value.trim();
  const instagram = document.getElementById("customer-details-instagram-username").value.trim();

  if (!name) {
    alert("请填写老板昵称哦");
    return;
  }

  if (!platform) {
    alert("请选择联系平台哦");
    return;
  }

  if (platform === "telegram" && !telegram) {
    alert("请填写 Telegram Username 哦");
    return;
  }

  if (platform === "instagram" && !instagram) {
    alert("请填写 Instagram Username 哦");
    return;
  }

  await submitCustomerBooking(event);
}
   
     /* App startup */

  function startApp() {
    initializeSupabase();
    loadCustomerProfile();
    restoreAdminSession();
    initializeTelegram();
    bindNavigation();
    initializeCustomerDetails();
   document.getElementById("customer-details-form")
  ?.addEventListener("submit", handleCustomerDetailsSubmit);
    bindCategoryButtons();
    bindBookingCategoryButtons();
    initializeBookingTime();
    updateBookingPrice();
    document.getElementById("booking-form")
  ?.addEventListener("submit", (event) => {
    event.preventDefault();

    if (getBookingDurationServices().length === 0) {
      alert("请先选择预约服务哈～");
      return;
    }

    if (getBookingDurationServices().some(service => {
      const quantity = getBookingDuration(service.key);
      return !quantity[30] && !quantity[60] &&
        (service.key !== "other:头像单" || !quantity.day);
    })) {
      alert("请先选择每项服务的时长");
      return;
    }

    navigateTo("customer-details");
  });
    bindAdminLogin();
    bindGoogleLogin();
    bindCustomerAuthSwitch();
    bindCustomerAuthForms();
    bindCustomerProfileDetails();
    bindOrderStatusFilters();

    loadMonthlyStars();

    navigateTo("home");

    if (new URLSearchParams(window.location.search).get("admin") === "1") {
      navigateTo("admin");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      startApp,
      { once: true }
    );
  } else {
    startApp();
  }

  /* Public app interface */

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
