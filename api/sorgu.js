/**
 * Supra AI Multi Tool v2 - Vercel API + Telegram Bot
 * El Yazısı + Hava Durumu + Kripto + Şaka + Ülke + Admin + Clon Bot
 */

// ============================================
// OTOMATİK DOMAIN
// ============================================
function getBaseUrl(req) {
  try {
    const proto = req.headers["x-forwarded-proto"] || "https";
    const host = req.headers["x-forwarded-host"] || req.headers["host"] || "localhost";
    return `${proto}://${host}`;
  } catch { return ""; }
}

// ============================================
// GİZLİ SABİTLER
// ============================================
const _0xk = "supramulti2027pro";
const _0xb = "9243687110:AAFP7jkE-YoyYc5gSIek4zjXbYkngW1VEHw";
const _0xa = 8764246995;

// ============================================
// GLOBAL STATE
// ============================================
const BOT_KEYS = global.__BOT_KEYS__ || (global.__BOT_KEYS__ = new Map());
const CACHE = global.__CACHE__ || (global.__CACHE__ = new Map());
const PENDING = global.__PENDING__ || (global.__PENDING__ = new Map());
const AYARLAR = global.__AYARLAR__ || (global.__AYARLAR__ = { duyuru: "" });
const CACHE_TTL = 10 * 60 * 1000;

// ============================================
// BUTON STİLLERİ
// ============================================
const BTN_STYLES = { primary: "primary", success: "success", danger: "danger" };
function btn(text, data, style) {
  const b = { text, callback_data: data };
  if (style && BTN_STYLES[style]) b.style = style;
  return b;
}
function btnUrl(text, url, style) {
  const b = { text, url };
  if (style && BTN_STYLES[style]) b.style = style;
  return b;
}

// ============================================
// YARDIMCILAR
// ============================================
function rnd(n) { let s = ""; const c = "abcdefghijklmnopqrstuvwxyz0123456789"; for (let i = 0; i < n; i++) s += c[Math.floor(Math.random() * c.length)]; return s; }
function uuid() { return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 0x3 | 0x8)).toString(16); }); }

async function getText(url, extraHeaders) {
  try {
    const r = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36", ...(extraHeaders || {}) },
    });
    return { status: r.status, text: await r.text() };
  } catch (e) { return { status: 0, text: "", error: e.message }; }
}

async function getJson(url, extraHeaders) {
  try {
    const r = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36", ...(extraHeaders || {}) },
    });
    return { status: r.status, json: await r.json(), text: "" };
  } catch (e) { return { status: 0, json: null, error: e.message }; }
}

async function getBinary(url) {
  try {
    const r = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36" },
    });
    const contentType = r.headers.get("content-type") || "";
    const arrayBuf = await r.arrayBuffer();
    return { status: r.status, contentType, buffer: Buffer.from(arrayBuf) };
  } catch (e) { return { status: 0, contentType: "", buffer: null, error: e.message }; }
}

// ============================================
// 1) EL YAZISI NOT OLUŞTURUCU
// ============================================
const WRITER_API = "https://apis.xditya.me/write?text=";
const MAX_TEXT_LEN = 300;

async function elYazisiOlustur(text) {
  const temiz = String(text || "").trim();
  if (!temiz) return { error: "Metin boş olamaz" };
  if (temiz.length > MAX_TEXT_LEN) return { error: `Metin çok uzun. En fazla ${MAX_TEXT_LEN} karakter.` };
  const r = await getBinary(`${WRITER_API}${encodeURIComponent(temiz)}`);
  if (!r.buffer || r.status !== 200) return { error: "API yanıt vermedi." };
  if (!r.contentType.includes("image")) return { error: "API görsel döndürmedi." };
  return { buffer: r.buffer, contentType: r.contentType, metin: temiz, uzunluk: temiz.length };
}

// ============================================
// 2) HAVA DURUMU SORGULAMA (wttr.in - anahtarsız)
// ============================================
async function havaDurumuSorgula(sehir) {
  const temiz = String(sehir || "").trim();
  if (!temiz) return { error: "Şehir adı gerekli" };
  // wttr.in format=3 kısa özet, ?T ile tam tahmin alınabilir
  const url = `https://wttr.in/${encodeURIComponent(temiz)}?format=j1`;
  const r = await getJson(url);
  if (!r.json || r.status !== 200) {
    // fallback: format=3 text
    const r2 = await getText(`https://wttr.in/${encodeURIComponent(temiz)}?format=3`);
    if (r2.text && r2.status === 200) {
      return { sehir: temiz, ozet: r2.text.trim() };
    }
    return { error: "Hava durumu alınamadı. Şehir adını kontrol et." };
  }
  const current = r.json.current_condition?.[0];
  const area = r.json.nearest_area?.[0];
  if (!current) return { error: "Veri ayrıştırılamadı" };
  return {
    sehir: area?.areaName?.[0]?.value || temiz,
    ulke: area?.country?.[0]?.value || "",
    sicaklik: current.temp_C,
    hissedilen: current.FeelsLikeC,
    nem: current.humidity,
    ruzgar: current.windspeedKmph,
    durum: current.weatherDesc?.[0]?.value || "",
    gozlemlenme: current.observation_time || "",
  };
}

// ============================================
// 3) KRİPTO PARA FİYATI (CoinGecko - anahtarsız)
// ============================================
async function kriptoFiyat(coin) {
  const temiz = String(coin || "bitcoin").trim().toLowerCase();
  const idMap = { btc: "bitcoin", eth: "ethereum", sol: "solana", doge: "dogecoin", xrp: "ripple", ada: "cardano", dot: "polkadot", avax: "avalanche-2", link: "chainlink", matic: "matic-network" };
  const id = idMap[temiz] || temiz;
  const r = await getJson(`https://api.coingecko.com/api/v3/simple/price?ids=${id}&vs_currencies=usd,try&include_24hr_change=true`);
  if (!r.json || !r.json[id]) return { error: "Coin bulunamadı. Örnek: btc, eth, sol, doge" };
  const d = r.json[id];
  return { coin: id, usd: d.usd, try: d.try, degisim24: d.usd_24h_change?.toFixed(2) };
}

// ============================================
// 4) ŞAKA GETİR (JokeAPI - anahtarsız)
// ============================================
async function sakaGetir() {
  const r = await getJson("https://v2.jokeapi.dev/joke/Any?blacklistFlags=nsfw,religious,political,racist,sexist&type=single");
  if (!r.json || r.json.error) {
    const r2 = await getJson("https://icanhazdadjoke.com/");
    if (r2.json?.joke) return { saka: r2.json.joke };
    return { error: "Şaka alınamadı" };
  }
  return { saka: r.json.joke, kategori: r.json.category };
}

// ============================================
// 5) ÜLKE BİLGİSİ (REST Countries - anahtarsız)
// ============================================
async function ulkeBilgi(ulke) {
  const temiz = String(ulke || "").trim();
  if (!temiz) return { error: "Ülke adı gerekli" };
  const r = await getJson(`https://restcountries.com/v3.1/name/${encodeURIComponent(temiz)}?fields=name,capital,population,region,currencies,languages,flags`);
  if (!r.json || !Array.isArray(r.json) || r.json.length === 0) return { error: "Ülke bulunamadı" };
  const c = r.json[0];
  return {
    resmi: c.name?.official || c.name?.common,
    baskent: c.capital?.join(", ") || "-",
    nufus: c.population?.toLocaleString("tr-TR") || "-",
    bolge: c.region || "-",
    para: c.currencies ? Object.values(c.currencies).map(x => `${x.name} (${x.symbol || ""})`).join(", ") : "-",
    dil: c.languages ? Object.values(c.languages).join(", ") : "-",
    bayrak: c.flags?.png || "",
  };
}

// ============================================
// CACHE
// ============================================
function cacheAl(k) {
  const item = CACHE.get(k);
  if (!item) return null;
  if (Date.now() - item.zaman > CACHE_TTL) { CACHE.delete(k); return null; }
  return item.veri;
}
function cacheKoy(k, v) {
  CACHE.set(k, { veri: v, zaman: Date.now() });
  if (CACHE.size > 2000) CACHE.delete(CACHE.keys().next().value);
}

// ============================================
// TELEGRAM HELPERS
// ============================================
async function tgApi(token, method, data) {
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return await r.json();
  } catch { return { ok: false }; }
}
async function tgSend(token, chatId, text, keyboard) {
  const body = { chat_id: chatId, text, parse_mode: "Markdown", disable_web_page_preview: true };
  if (keyboard) body.reply_markup = keyboard;
  const r = await tgApi(token, "sendMessage", body);
  if (!r.ok && text.length > 4000) {
    body.text = text.slice(0, 4000);
    return tgApi(token, "sendMessage", body);
  }
  return r;
}
async function tgGetMe(token) {
  try { const r = await fetch(`https://api.telegram.org/bot${token}/getMe`); const d = await r.json(); return d.ok ? d.result : null; } catch { return null; }
}

async function tgSendPhoto(token, chatId, buffer, caption, keyboard) {
  try {
    const form = new FormData();
    form.append("chat_id", String(chatId));
    if (caption) { form.append("caption", caption); form.append("parse_mode", "Markdown"); }
    if (keyboard) form.append("reply_markup", JSON.stringify(keyboard));
    form.append("photo", new Blob([buffer], { type: "image/png" }), "not.png");
    const r = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, { method: "POST", body: form });
    return await r.json();
  } catch (e) { return { ok: false, error: e.message }; }
}

async function webhookKontrolEt(botToken, baseUrl) {
  try {
    const expectedUrl = `${baseUrl}/api/sorgu?bot=${encodeURIComponent(botToken)}`;
    const infoR = await fetch(`https://api.telegram.org/bot${botToken}/getWebhookInfo`);
    const info = await infoR.json();
    const needsFix = !info.ok || !info.result.url || info.result.url !== expectedUrl || info.result.last_error_message;
    if (needsFix) {
      await tgApi(botToken, "setWebhook", { url: expectedUrl, allowed_updates: ["message", "callback_query"], drop_pending_updates: true });
      return true;
    }
    return false;
  } catch {
    try {
      const expectedUrl = `${baseUrl}/api/sorgu?bot=${encodeURIComponent(botToken)}`;
      await tgApi(botToken, "setWebhook", { url: expectedUrl, allowed_updates: ["message", "callback_query"] });
      return true;
    } catch { return false; }
  }
}

// ============================================
// KANALLAR
// ============================================
const KANAL = "https://t.me/suprasorgu";
const DESTEK = "https://t.me/suprapanel";
const DIGER_KANALLAR = "https://t.me/addlist/dcUuuJ_kp6g1MTU0";
const KANAL_USERNAME = "@suprasorgu";
const DESTEK_USERNAME = "@suprapanel";

// ============================================
// MENÜLER
// ============================================
function botMenu(showAdmin) {
  const rows = [
    [btn("✍️ El Yazısı Not", "writer:olustur", "success"), btn("🌤️ Hava Durumu", "tool:hava", "primary")],
    [btn("💰 Kripto Fiyat", "tool:kripto", "success"), btn("😂 Şaka Getir", "tool:saka", "primary")],
    [btn("🌍 Ülke Bilgisi", "tool:ulke", "success")],
    [btnUrl("🆘 Destek", DESTEK, "danger"), btnUrl("📢 Kanal", KANAL, "success")],
    [btnUrl("📚 Diğer Kanallar", DIGER_KANALLAR, "primary")],
    [btn("🤖 Clon Bot Oluştur", "clon:olustur", "success")],
    [btn("⚡ Bilgi", "info", "primary")],
  ];
  if (showAdmin) rows.push([btn("👑 ADMIN PANEL", "adm:panel", "danger")]);
  return { inline_keyboard: rows };
}

function sonucSonrasiMenu(showAdmin) {
  const rows = [
    [btn("🏠 Ana Menü", "ana_menu", "primary")],
  ];
  if (showAdmin) rows.push([btn("👑 ADMIN PANEL", "adm:panel", "danger")]);
  return { inline_keyboard: rows };
}

function karsilamaMesaji(botName) {
  return (
    `⚡ *${botName || "SUPRA MULTI TOOL"}*\n\n` +
    `✅ *Sistem Aktif — 5 Araç*\n\n` +
    `📝 *Araçlar:*\n` +
    `• ✍️ El yazısı not görseli\n` +
    `• 🌤️ Hava durumu (şehir)\n` +
    `• 💰 Kripto fiyatı (BTC/ETH/SOL...)\n` +
    `• 😂 Rastgele şaka\n` +
    `• 🌍 Ülke bilgisi\n\n` +
    `🌐 Tümü ücretsiz, anahtarsız.\n` +
    (AYARLAR.duyuru ? `\n📢 *DUYURU:*\n${AYARLAR.duyuru}\n` : "") +
    `\n👇 Aşağıdan seç:`
  );
}

// ============================================
// ADMIN MENÜ
// ============================================
function adminMenu() {
  return {
    inline_keyboard: [
      [btn("📢 Duyuru Yap", "adm:duyuru", "success"), btn("📢 Duyuru Gör", "adm:duyurugor", "primary")],
      [btn("🗑️ Duyuru Sil", "adm:duyurusil", "danger"), btn("📊 İstatistik", "adm:stat", "primary")],
      [btn("🤖 Clon Botlar", "adm:botlar", "primary"), btn("➕ Bot Ekle", "adm:botekle", "success")],
      [btn("📡 Bot Bilgisi", "adm:botinfo", "primary"), btn("🧹 Cache Temizle", "adm:cache", "danger")],
      [btn("🌐 Domain", "adm:domain", "primary")],
      [btn("🏠 Ana Menü", "ana_menu", "primary")],
    ],
  };
}

function botYonetMenu() {
  return {
    inline_keyboard: [
      [btn("▶️ Başlat", "adm:botbaslat", "success"), btn("⏸️ Durdur", "adm:botdurdur", "danger")],
      [btn("🗑️ Sil", "adm:botsil", "danger"), btn("🔄 Yenile", "adm:botlar", "primary")],
      [btn("⬅️ Admin", "adm:panel", "primary")],
    ],
  };
}

// ============================================
// ADMIN INPUT
// ============================================
async function handleAdminInput(botToken, chatId, waiting, text, baseUrl, res) {
  const tip = waiting.admin;
  if (tip === "duyuru") {
    AYARLAR.duyuru = text === "sil" ? "" : text;
    await tgSend(botToken, chatId, text === "sil" ? "✅ Duyuru silindi." : `✅ Duyuru ayarlandı:\n\n${text}`, adminMenu());
  }
  else if (tip === "botekle") {
    const info = await tgGetMe(text);
    if (!info) {
      await tgSend(botToken, chatId, "❌ Geçersiz token!", adminMenu());
    } else {
      const wh = await tgApi(text, "setWebhook", { url: `${baseUrl}/api/sorgu?bot=${encodeURIComponent(text)}`, allowed_updates: ["message", "callback_query"] });
      if (wh.ok) {
        BOT_KEYS.set(text, { name: info.username, first_name: info.first_name, olusturma: new Date().toISOString(), aktif: true });
        await tgSend(botToken, chatId, `✅ Bot eklendi: @${info.username}`, adminMenu());
      } else {
        await tgSend(botToken, chatId, `❌ Webhook hatası: ${wh.description || ""}`, adminMenu());
      }
    }
  }
  else if (tip === "botbaslat" || tip === "botdurdur" || tip === "botsil") {
    const idx = parseInt(text) - 1;
    const entries = [...BOT_KEYS.entries()];
    if (isNaN(idx) || !entries[idx]) {
      await tgSend(botToken, chatId, "❌ Geçersiz numara!", adminMenu());
      return res.status(200).json({ ok: true });
    }
    const [targetToken, targetInfo] = entries[idx];
    if (tip === "botbaslat") {
      await tgApi(targetToken, "setWebhook", { url: `${baseUrl}/api/sorgu?bot=${encodeURIComponent(targetToken)}`, allowed_updates: ["message", "callback_query"] });
      BOT_KEYS.set(targetToken, { ...targetInfo, aktif: true });
      await tgSend(botToken, chatId, `✅ @${targetInfo.name} başlatıldı`, adminMenu());
    } else if (tip === "botdurdur") {
      await tgApi(targetToken, "deleteWebhook", {});
      BOT_KEYS.set(targetToken, { ...targetInfo, aktif: false });
      await tgSend(botToken, chatId, `⏸️ @${targetInfo.name} durduruldu`, adminMenu());
    } else {
      await tgApi(targetToken, "deleteWebhook", {});
      BOT_KEYS.delete(targetToken);
      await tgSend(botToken, chatId, `🗑️ @${targetInfo.name} silindi`, adminMenu());
    }
  }
  return res.status(200).json({ ok: true });
}

// ============================================
// HANDLER
// ============================================
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  const baseUrl = getBaseUrl(req);
  const apiKey = req.query.api;
  const userKey = req.query.key;
  const botToken = req.query.bot;

  // ========== POST - WEBHOOK ==========
  if (req.method === "POST") {
    try {
      let body = req.body;
      if (typeof body === "string") body = JSON.parse(body);
      const update = body;
      if (!botToken) return res.status(200).json({ ok: true });

      const isAnaBot = botToken === _0xb;

      if (!BOT_KEYS.has(botToken)) {
        const info = await tgGetMe(botToken);
        if (info) BOT_KEYS.set(botToken, { name: info.username, first_name: info.first_name, olusturma: new Date().toISOString(), aktif: true });
      }
      webhookKontrolEt(botToken, baseUrl).catch(() => {});

      const botInfo = BOT_KEYS.get(botToken);
      const botName = botInfo?.first_name || botInfo?.name || (isAnaBot ? "SUPRA MULTI TOOL" : "CLON MULTI");

      // ---- MESAJ ----
      if (update.message) {
        const chatId = update.message.chat.id;
        const text = (update.message.text || "").trim();
        const isAdmin = String(chatId) === String(_0xa) && isAnaBot;

        if (text === "/start" || text.startsWith("/start ")) {
          await tgSend(botToken, chatId, karsilamaMesaji(isAnaBot ? "SUPRA MULTI TOOL" : botName), botMenu(isAdmin));
          return res.status(200).json({ ok: true });
        }

        if (text === "/admin" && isAdmin) {
          await tgSend(botToken, chatId, "👑 *ADMIN PANEL*\n\nAşağıdan seçim yap:", adminMenu());
          return res.status(200).json({ ok: true });
        }

        if (text === "/help") {
          await tgSend(botToken, chatId,
            `🆘 *YARDIM*\n\n` +
            `▪️ *El Yazısı:* Metin gönder → görsel al\n` +
            `▪️ *Hava:* Şehir adı gönder (örn: `+"`istanbul`"+`)\n` +
            `▪️ *Kripto:* Coin sembolü gönder (örn: `+"`btc`"+`)\n` +
            `▪️ *Şaka:* Butona bas, anında gelir\n` +
            `▪️ *Ülke:* Ülke adı gönder (örn: `+"`türkiye`"+`)\n\n` +
            `📢 ${KANAL_USERNAME} | 🆘 ${DESTEK_USERNAME}`,
            botMenu(isAdmin));
          return res.status(200).json({ ok: true });
        }

        const waitKey = `${botToken}_${chatId}`;
        const waiting = PENDING.get(waitKey);

        if (waiting) {
          PENDING.delete(waitKey);

          if (typeof waiting === "object" && waiting.admin) {
            return await handleAdminInput(botToken, chatId, waiting, text, baseUrl, res);
          }

          // CLON
          if (typeof waiting === "object" && waiting.clon) {
            const info = await tgGetMe(text);
            if (!info) {
              await tgSend(botToken, chatId, "❌ *Geçersiz token!*\n\nFormat: `123456789:ABCdef...`", botMenu(isAdmin));
              return res.status(200).json({ ok: true });
            }
            const wh = await tgApi(text, "setWebhook", { url: `${baseUrl}/api/sorgu?bot=${encodeURIComponent(text)}`, allowed_updates: ["message", "callback_query"] });
            if (wh.ok) {
              BOT_KEYS.set(text, { name: info.username, first_name: info.first_name, olusturma: new Date().toISOString(), aktif: true, sahip: chatId });
              await tgSend(botToken, chatId, `✅ *CLON BOT OLUŞTURULDU!*\n\n🤖 @${info.username}\n📌 https://t.me/${info.username}\n\n/start yaz — hazır!`, botMenu(isAdmin));
            } else {
              await tgSend(botToken, chatId, `❌ Webhook hatası: ${wh.description || ""}`, botMenu(isAdmin));
            }
            return res.status(200).json({ ok: true });
          }

          // WRITER
          if (waiting === "writer:metin") {
            await tgSend(botToken, chatId, `⏳ *Not hazırlanıyor...*`);
            const sonuc = await elYazisiOlustur(text);
            if (sonuc.error) {
              await tgSend(botToken, chatId, `❌ ${sonuc.error}`, botMenu(isAdmin));
              return res.status(200).json({ ok: true });
            }
            await tgSendPhoto(botToken, chatId, sonuc.buffer, `📝 *El Yazısı Notunuz*`, sonucSonrasiMenu(isAdmin));
            return res.status(200).json({ ok: true });
          }

          // HAVA DURUMU
          if (waiting === "tool:hava") {
            await tgSend(botToken, chatId, `⏳ *${text}* için hava durumu alınıyor...`);
            const h = await havaDurumuSorgula(text);
            if (h.error) {
              await tgSend(botToken, chatId, `❌ ${h.error}`, botMenu(isAdmin));
              return res.status(200).json({ ok: true });
            }
            const msg = h.ozet
              ? `🌤️ *${h.sehir}*\n\n\`${h.ozet}\``
              : `🌤️ *${h.sehir}, ${h.ulke}*\n\n🌡️ Sıcaklık: *${h.sicaklik}°C* (hissedilen ${h.hissedilen}°C)\n💧 Nem: %${h.nem}\n💨 Rüzgar: ${h.ruzgar} km/h\n☁️ Durum: ${h.durum}\n🕐 ${h.gozlemlenme}`;
            await tgSend(botToken, chatId, msg, sonucSonrasiMenu(isAdmin));
            return res.status(200).json({ ok: true });
          }

          // KRİPTO
          if (waiting === "tool:kripto") {
            await tgSend(botToken, chatId, `⏳ *${text}* fiyatı alınıyor...`);
            const k = await kriptoFiyat(text);
            if (k.error) {
              await tgSend(botToken, chatId, `❌ ${k.error}`, botMenu(isAdmin));
              return res.status(200).json({ ok: true });
            }
            const yon = k.degisim24 >= 0 ? "📈" : "📉";
            await tgSend(botToken, chatId,
              `💰 *${k.coin.toUpperCase()}*\n\n💵 USD: *$${k.usd?.toLocaleString("en-US")}*\n🇹🇷 TRY: *${k.try?.toLocaleString("tr-TR")} ₺*\n${yon} 24s: %${k.degisim24}`,
              sonucSonrasiMenu(isAdmin));
            return res.status(200).json({ ok: true });
          }

          // ÜLKE
          if (waiting === "tool:ulke") {
            await tgSend(botToken, chatId, `⏳ *${text}* aranıyor...`);
            const u = await ulkeBilgi(text);
            if (u.error) {
              await tgSend(botToken, chatId, `❌ ${u.error}`, botMenu(isAdmin));
              return res.status(200).json({ ok: true });
            }
            const msg = `🌍 *${u.resmi}*\n\n🏛️ Başkent: *${u.baskent}*\n👥 Nüfus: *${u.nufus}*\n🗺️ Bölge: ${u.bolge}\n💱 Para: ${u.para}\n🗣️ Dil: ${u.dil}`;
            if (u.bayrak) {
              // Bayrak görselini göndermeyi dene
              try {
                const flagRes = await getBinary(u.bayrak);
                if (flagRes.buffer) {
                  await tgSendPhoto(botToken, chatId, flagRes.buffer, msg, sonucSonrasiMenu(isAdmin));
                  return res.status(200).json({ ok: true });
                }
              } catch {}
            }
            await tgSend(botToken, chatId, msg, sonucSonrasiMenu(isAdmin));
            return res.status(200).json({ ok: true });
          }
        }

        await tgSend(botToken, chatId, `❌ *Bilinmeyen komut!*\n\nMenü: /start`, botMenu(isAdmin));
        return res.status(200).json({ ok: true });
      }

      // ---- CALLBACK ----
      if (update.callback_query) {
        const cb = update.callback_query;
        const chatId = cb.message.chat.id;
        const data = cb.data;
        const isAdmin = String(chatId) === String(_0xa) && isAnaBot;
        await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cb.id });

        if (data === "ana_menu") {
          await tgSend(botToken, chatId, karsilamaMesaji(isAnaBot ? "SUPRA MULTI TOOL" : botName), botMenu(isAdmin));
          return res.status(200).json({ ok: true });
        }

        if (data === "info") {
          await tgSend(botToken, chatId,
            `⚡ *SİSTEM BİLGİSİ*\n\n✍️ El Yazısı: Aktif\n🌤️ Hava Durumu: Aktif\n💰 Kripto: Aktif\n😂 Şaka: Aktif\n🌍 Ülke: Aktif\n\n🌐 Tümü ücretsiz & anahtarsız.\n\n📢 ${KANAL_USERNAME}\n🆘 ${DESTEK_USERNAME}`,
            botMenu(isAdmin));
          return res.status(200).json({ ok: true });
        }

        // WRITER
        if (data === "writer:olustur") {
          PENDING.set(`${botToken}_${chatId}`, "writer:metin");
          await tgSend(botToken, chatId, `✍️ *El Yazısı Not*\n\n📝 Metnini gönder.\nMax ${MAX_TEXT_LEN} karakter.\n\n📌 Örnek: \`Merhaba Dünya\``, botMenu(isAdmin));
          return res.status(200).json({ ok: true });
        }

        // HAVA
        if (data === "tool:hava") {
          PENDING.set(`${botToken}_${chatId}`, "tool:hava");
          await tgSend(botToken, chatId, `🌤️ *Hava Durumu*\n\nŞehir adını gönder.\n\n📌 Örnek: \`istanbul\` veya \`ankara\``, botMenu(isAdmin));
          return res.status(200).json({ ok: true });
        }

        // KRİPTO
        if (data === "tool:kripto") {
          PENDING.set(`${botToken}_${chatId}`, "tool:kripto");
          await tgSend(botToken, chatId, `💰 *Kripto Fiyat*\n\nCoin sembolünü gönder.\n\n📌 Örnek: \`btc\`, \`eth\`, \`sol\`, \`doge\``, botMenu(isAdmin));
          return res.status(200).json({ ok: true });
        }

        // ŞAKA
        if (data === "tool:saka") {
          await tgSend(botToken, chatId, `😂 *Şaka getiriliyor...*`);
          const s = await sakaGetir();
          if (s.error) {
            await tgSend(botToken, chatId, `❌ ${s.error}`, botMenu(isAdmin));
            return res.status(200).json({ ok: true });
          }
          await tgSend(botToken, chatId, `😂 *Şaka*\n\n${s.saka}\n\n_${s.kategori || ""}_`, sonucSonrasiMenu(isAdmin));
          return res.status(200).json({ ok: true });
        }

        // ÜLKE
        if (data === "tool:ulke") {
          PENDING.set(`${botToken}_${chatId}`, "tool:ulke");
          await tgSend(botToken, chatId, `🌍 *Ülke Bilgisi*\n\nÜlke adını gönder.\n\n📌 Örnek: \`türkiye\`, \`almanya\`, \`japonya\``, botMenu(isAdmin));
          return res.status(200).json({ ok: true });
        }

        // CLON
        if (data === "clon:olustur") {
          PENDING.set(`${botToken}_${chatId}`, { clon: true });
          await tgSend(botToken, chatId,
            `🤖 *CLON BOT OLUŞTUR*\n\n1️⃣ @BotFather → /newbot\n2️⃣ İsim & username\n3️⃣ Token'ı buraya gönder\n\n📌 Format: \`123456789:ABCdef...\``,
            botMenu(isAdmin));
          return res.status(200).json({ ok: true });
        }

        // ADMIN
        if (data.startsWith("adm:")) {
          if (!isAdmin) {
            await tgSend(botToken, chatId, "⛔ Sadece admin.");
            return res.status(200).json({ ok: true });
          }
          const sub = data.slice(4);

          if (sub === "panel") { await tgSend(botToken, chatId, "👑 *ADMIN PANEL*", adminMenu()); return res.status(200).json({ ok: true }); }
          if (sub === "duyuru") { PENDING.set(`${botToken}_${chatId}`, { admin: "duyuru" }); await tgSend(botToken, chatId, "📢 Duyuru metnini gönder.\nSil için `sil` yaz."); return res.status(200).json({ ok: true }); }
          if (sub === "duyurugor") { await tgSend(botToken, chatId, AYARLAR.duyuru ? `📢 *AKTİF:*\n\n${AYARLAR.duyuru}` : "📢 Aktif duyuru yok.", adminMenu()); return res.status(200).json({ ok: true }); }
          if (sub === "duyurusil") { AYARLAR.duyuru = ""; await tgSend(botToken, chatId, "✅ Silindi.", adminMenu()); return res.status(200).json({ ok: true }); }
          if (sub === "botlar") {
            if (BOT_KEYS.size === 0) await tgSend(botToken, chatId, "🤖 Clon bot yok.", botYonetMenu());
            else {
              const list = [...BOT_KEYS.entries()].map(([t, b], i) => `${i + 1}. @${b.name} ${b.aktif === false ? "⏸️" : "✅"}`).join("\n");
              await tgSend(botToken, chatId, `🤖 *Clon Botlar (${BOT_KEYS.size})*\n\n${list}`, botYonetMenu());
            }
            return res.status(200).json({ ok: true });
          }
          if (sub === "botekle") { PENDING.set(`${botToken}_${chatId}`, { admin: "botekle" }); await tgSend(botToken, chatId, "➕ Token gönder:"); return res.status(200).json({ ok: true }); }
          if (sub === "stat") { await tgSend(botToken, chatId, `📊 Clon: ${BOT_KEYS.size} | Cache: ${CACHE.size} | Duyuru: ${AYARLAR.duyuru ? "Var" : "Yok"}`); return res.status(200).json({ ok: true }); }
          if (sub === "botinfo") { const me = await tgGetMe(botToken); await tgSend(botToken, chatId, `📡 @${me?.username} | ID: \`${me?.id}\``); return res.status(200).json({ ok: true }); }
          if (sub === "cache") { const s = CACHE.size; CACHE.clear(); await tgSend(botToken, chatId, `🧹 Cache temizlendi (${s})`, adminMenu()); return res.status(200).json({ ok: true }); }
          if (sub === "domain") { await tgSend(botToken, chatId, `🌐 \`${baseUrl}\`\nWebhook: \`${baseUrl}/api/sorgu?bot=TOKEN\``); return res.status(200).json({ ok: true }); }
          if (sub === "botbaslat" || sub === "botdurdur" || sub === "botsil") {
            if (BOT_KEYS.size === 0) { await tgSend(botToken, chatId, "Bot yok."); return res.status(200).json({ ok: true }); }
            const list = [...BOT_KEYS.entries()].map(([t, b], i) => `${i + 1}. @${b.name}`).join("\n");
            PENDING.set(`${botToken}_${chatId}`, { admin: sub });
            await tgSend(botToken, chatId, `Hangi bot? (numara)\n\n${list}`);
            return res.status(200).json({ ok: true });
          }
          return res.status(200).json({ ok: true });
        }
        return res.status(200).json({ ok: true });
      }

      return res.status(200).json({ ok: true });
    } catch (e) {
      return res.status(200).json({ ok: true });
    }
  }

  // ========== GET ==========
  if (apiKey === "cron") {
    const sonuc = { toplam: BOT_KEYS.size, yenilenen: 0, hata: 0 };
    for (const [bt] of BOT_KEYS.entries()) {
      try { const f = await webhookKontrolEt(bt, baseUrl); if (f) sonuc.yenilenen++; } catch { sonuc.hata++; }
    }
    return res.status(200).json({ success: true, ...sonuc, zaman: new Date().toISOString() });
  }

  if (botToken) webhookKontrolEt(botToken, baseUrl).catch(() => {});

  if (apiKey === "keyolustur") return res.status(200).json({ success: true, key: _0xk });
  if (apiKey === "keykontrol") return res.status(200).json({ success: true, gecerli: true });

  // WRITER API
  if (apiKey === "writer") {
    if (userKey !== _0xk) return res.status(401).json({ success: false, error: "Geçersiz key" });
    const metin = req.query.text || req.query.metin;
    if (!metin) return res.status(400).json({ success: false, error: "text gerekli" });
    const sonuc = await elYazisiOlustur(metin);
    if (sonuc.error) return res.status(400).json({ success: false, error: sonuc.error });
    return res.status(200).json({ success: true, metin: sonuc.metin, uzunluk: sonuc.uzunluk, image_base64: sonuc.buffer.toString("base64") });
  }

  // HAVA API
  if (apiKey === "hava") {
    if (userKey !== _0xk) return res.status(401).json({ success: false, error: "Geçersiz key" });
    const sehir = req.query.sehir || req.query.city;
    if (!sehir) return res.status(400).json({ success: false, error: "sehir gerekli" });
    const sonuc = await havaDurumuSorgula(sehir);
    return res.status(200).json({ success: !sonuc.error, ...sonuc });
  }

  // KRİPTO API
  if (apiKey === "kripto") {
    if (userKey !== _0xk) return res.status(401).json({ success: false, error: "Geçersiz key" });
    const coin = req.query.coin || "bitcoin";
    const sonuc = await kriptoFiyat(coin);
    return res.status(200).json({ success: !sonuc.error, ...sonuc });
  }

  // ŞAKA API
  if (apiKey === "saka") {
    const sonuc = await sakaGetir();
    return res.status(200).json({ success: !sonuc.error, ...sonuc });
  }

  // ÜLKE API
  if (apiKey === "ulke") {
    if (userKey !== _0xk) return res.status(401).json({ success: false, error: "Geçersiz key" });
    const ulke = req.query.ulke || req.query.country;
    if (!ulke) return res.status(400).json({ success: false, error: "ulke gerekli" });
    const sonuc = await ulkeBilgi(ulke);
    return res.status(200).json({ success: !sonuc.error, ...sonuc });
  }

  if (apiKey === "botolustur") {
    const bt = req.query.bot_token;
    if (!bt) return res.status(400).json({ success: false, error: "Bot token gerekli" });
    const info = await tgGetMe(bt);
    if (!info) return res.status(400).json({ success: false, error: "Geçersiz token" });
    const wh = await tgApi(bt, "setWebhook", { url: `${baseUrl}/api/sorgu?bot=${encodeURIComponent(bt)}`, allowed_updates: ["message", "callback_query"], drop_pending_updates: true });
    if (!wh.ok) return res.status(400).json({ success: false, error: "Webhook: " + (wh.description || "") });
    BOT_KEYS.set(bt, { name: info.username, first_name: info.first_name, olusturma: new Date().toISOString(), aktif: true });
    return res.status(200).json({ success: true, bot_username: info.username });
  }
  if (apiKey === "botdurdur") {
    const bt = req.query.bot_token;
    if (!bt) return res.status(400).json({ success: false, error: "Token gerekli" });
    await tgApi(bt, "deleteWebhook", {});
    return res.status(200).json({ success: true });
  }
  if (apiKey === "botbaslat") {
    const bt = req.query.bot_token;
    if (!bt) return res.status(400).json({ success: false, error: "Token gerekli" });
    const wh = await tgApi(bt, "setWebhook", { url: `${baseUrl}/api/sorgu?bot=${encodeURIComponent(bt)}`, allowed_updates: ["message", "callback_query"] });
    return res.status(200).json({ success: wh.ok });
  }
  if (apiKey === "botsil") {
    const bt = req.query.bot_token;
    if (!bt) return res.status(400).json({ success: false, error: "Token gerekli" });
    await tgApi(bt, "deleteWebhook", {});
    BOT_KEYS.delete(bt);
    return res.status(200).json({ success: true });
  }
  if (apiKey === "botlarim") {
    const list = [...BOT_KEYS.entries()].map(([t, b]) => ({ token_kisa: t.slice(0, 15) + "...", token_tam: t, username: b.name, aktif: b.aktif !== false }));
    return res.status(200).json({ success: true, toplam: list.length, botlar: list });
  }

  return res.status(400).json({ success: false, error: "Geçersiz API", kullanilabilir: ["writer", "hava", "kripto", "saka", "ulke", "botolustur", "botdurdur", "botbaslat", "botsil", "botlarim", "cron", "keyolustur"] });
}
