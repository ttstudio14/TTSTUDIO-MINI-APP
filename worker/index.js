// TT STUDIO Worker deployment

// =====================================================
// TTSTUDIO MINI APP
// CLOUDFLARE WORKER BACKEND
// VERSION 1
// =====================================================

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
};

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...JSON_HEADERS,
      ...extraHeaders,
    },
  });
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  const allowedOrigin = env.APP_ORIGIN;

  if (!allowedOrigin || origin !== allowedOrigin) {
    return {};
  }

  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

function hexToBytes(hex) {
  if (!/^[0-9a-f]{64}$/i.test(hex)) {
    throw new Error("Invalid hash");
  }

  const bytes = new Uint8Array(32);

  for (let i = 0; i < 32; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }

  return bytes;
}

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function hmacSha256(keyBytes, message) {
  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(message)
  );

  return new Uint8Array(signature);
}

function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;

  let result = 0;

  for (let i = 0; i < a.length; i++) {
    result |= a[i] ^ b[i];
  }

  return result === 0;
}

// Verify Telegram Mini App initData
async function verifyTelegramInitData(initData, botToken) {
  if (!initData || !botToken) {
    throw new Error("Missing authentication data");
  }

  if (initData.length > 12000) {
    throw new Error("Authentication data too large");
  }

  const params = new URLSearchParams(initData);
  const receivedHash = params.get("hash");

  if (!receivedHash) {
    throw new Error("Missing Telegram hash");
  }

  const data = [];

  for (const [key, value] of params.entries()) {
    if (key !== "hash" && key !== "signature") {
      data.push([key, value]);
    }
  }

  data.sort((a, b) => a[0].localeCompare(b[0]));

  const dataCheckString = data
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  // Telegram official WebAppData HMAC verification
  const secretKey = await hmacSha256(
  new TextEncoder().encode("WebAppData"),
  botToken
);

  const calculatedHash = await hmacSha256(
    secretKey,
    dataCheckString
  );

  const expectedHash = hexToBytes(receivedHash);

  if (!constantTimeEqual(calculatedHash, expectedHash)) {
    throw new Error("Telegram signature verification failed");
  }

  const authDate = Number(params.get("auth_date"));
  const now = Math.floor(Date.now() / 1000);

  if (
    !Number.isSafeInteger(authDate) ||
    authDate <= 0 ||
    authDate > now + 30 ||
    now - authDate > 86400
  ) {
    throw new Error("Telegram login has expired");
  }

  const userText = params.get("user");

  if (!userText) {
    throw new Error("Missing Telegram user");
  }

  const user = JSON.parse(userText);

  if (
    !user ||
    !Number.isSafeInteger(user.id) ||
    user.id <= 0
  ) {
    throw new Error("Invalid Telegram user");
  }

  return {
    telegram_id: String(user.id),
    telegram_username: user.username || null,
    first_name: user.first_name || "",
    last_name: user.last_name || "",
    photo_url: user.photo_url || null,
    auth_date: authDate,
  };
}

// Telegram authentication endpoint
async function handleTelegramAuth(request, env) {
  if (request.method !== "POST") {
    return json({ success: false, message: "Method not allowed" }, 405);
  }

  if (!env.TELEGRAM_BOT_TOKEN) {
    return json({ success: false, message: "Server configuration incomplete" }, 503);
  }

  let body;

  try {
    body = await request.json();
  } catch {
    return json({ success: false, message: "Invalid request body" }, 400);
  }

  try {
    const user = await verifyTelegramInitData(
      body.initData,
      env.TELEGRAM_BOT_TOKEN
    );

    return json({
      success: true,
      message: "Telegram identity verified",
      user,
    });
  } catch {
    return json({
      success: false,
      message: "Telegram authentication failed",
    }, 401);
  }
}

// Telegram Bot webhook endpoint
async function handleTelegramWebhook(request, env) {
  if (request.method !== "POST") {
    return json({ success: false, message: "Method not allowed" }, 405);
  }

  const receivedSecret = request.headers.get(
    "X-Telegram-Bot-Api-Secret-Token"
  );

  if (
    !env.TELEGRAM_WEBHOOK_SECRET ||
    !receivedSecret ||
    receivedSecret !== env.TELEGRAM_WEBHOOK_SECRET
  ) {
    return json({ success: false, message: "Unauthorized" }, 401);
  }

  let update;

  try {
    update = await request.json();
  } catch {
    return json({ success: false, message: "Invalid webhook body" }, 400);
  }

  // Order notifications and Bot commands will be added
  // in the next backend implementation stage.
  // Do not trust user-supplied role or permission fields.

  return json({
    success: true,
    received: Boolean(update && typeof update === "object"),
  });
}

// Main request router
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);

    if (request.method === "OPTIONS") {
      if (!cors["Access-Control-Allow-Origin"]) {
        return json({ success: false, message: "Origin not allowed" }, 403);
      }

      return new Response(null, {
        status: 204,
        headers: cors,
      });
    }

    if (url.pathname === "/api/health" && request.method === "GET") {
      return json({
        success: true,
        studio: "TTSTUDIO",
        service: "Mini App Backend",
        version: "1.0.0",
      });
    }

    if (url.pathname === "/api/auth/telegram") {
      const response = await handleTelegramAuth(request, env);

      return new Response(response.body, {
        status: response.status,
        headers: {
          ...Object.fromEntries(response.headers),
          ...cors,
        },
      });
    }

    if (url.pathname === "/api/telegram/webhook") {
      return handleTelegramWebhook(request, env);
    }

    return json({
      success: false,
      message: "Endpoint not found",
    }, 404);
  },
};
